import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { computeOverlayPlacement, createDraftOverlays } from '../public/echiquier/draft-overlays.mjs';
import { FRAMES, FRAME_TIERS } from '../public/echiquier/engine.mjs';

const unitOnly = process.argv.includes('--unit-only');

// 1. Pure placement unit checks (works without browser).
{
  const below = computeOverlayPlacement({
    anchorRect: { top: 200, bottom: 340, left: 60, width: 500 },
    panelSize: { width: 500, height: 140 },
    viewport: { width: 1280, height: 920 },
    preferredSide: 'below',
  });
  assert.equal(below.placement, 'below');
  assert.equal(below.top, 346);
  assert.equal(below.left, 60);
  assert.equal(below.width, 500);

  const flipAbove = computeOverlayPlacement({
    anchorRect: { top: 760, bottom: 900, left: 60, width: 500 },
    panelSize: { width: 500, height: 150 },
    viewport: { width: 1280, height: 920 },
    preferredSide: 'below',
  });
  assert.equal(flipAbove.placement, 'above');
  assert.ok(flipAbove.top >= 10 && flipAbove.top + 150 <= 760);

  const tierAbove = computeOverlayPlacement({
    anchorRect: { top: 680, bottom: 750, left: 60, width: 1100 },
    panelSize: { width: 1100, height: 220 },
    viewport: { width: 1280, height: 920 },
    preferredSide: 'above',
  });
  assert.equal(tierAbove.placement, 'above');
  assert.equal(tierAbove.top, 454);

  const tierFlipBelow = computeOverlayPlacement({
    anchorRect: { top: 40, bottom: 110, left: 20, width: 350 },
    panelSize: { width: 350, height: 260 },
    viewport: { width: 390, height: 844 },
    preferredSide: 'above',
  });
  assert.equal(tierFlipBelow.placement, 'below');
  assert.ok(tierFlipBelow.left >= 10 && tierFlipBelow.left + tierFlipBelow.width <= 380);
  assert.ok(tierFlipBelow.top >= 116 && tierFlipBelow.top + Math.min(260, tierFlipBelow.maxHeight) <= 834);

  const clampedShort = computeOverlayPlacement({
    anchorRect: { top: 200, bottom: 260, left: 320, width: 340 },
    panelSize: { width: 340, height: 420 },
    viewport: { width: 390, height: 480 },
    preferredSide: 'above',
  });
  assert.ok(clampedShort.left >= 10 && clampedShort.left + clampedShort.width <= 380);
  assert.ok(clampedShort.top >= 10 && clampedShort.top + clampedShort.maxHeight <= 470);
  console.log('PASS A08 pure overlay placement geometry');
}

// 1b. Synthetic-DOM state machine unit checks (no Chrome required).
{
  const listenersOf = target => (target._listeners ||= new Map());
  class MockClassList {
    constructor(el) { this.el = el; this.set = new Set(); }
    add(...cls) { for (const c of cls) if (c) this.set.add(c); this.el._className = [...this.set].join(' '); }
    remove(...cls) { for (const c of cls) this.set.delete(c); this.el._className = [...this.set].join(' '); }
    toggle(c, force) { const on = force === undefined ? !this.set.has(c) : Boolean(force); on ? this.set.add(c) : this.set.delete(c); this.el._className = [...this.set].join(' '); return on; }
    contains(c) { return this.set.has(c); }
  }
  class MockEl {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.children = [];
      this.parentElement = null;
      this.attributes = new Map();
      this.dataset = {};
      this.style = { setProperty(k, v) { this[k] = v; } };
      this.classList = new MockClassList(this);
      this._className = '';
      this._hidden = false;
      this._hideCount = 0;
      this.textContent = '';
      this.id = '';
      this.type = '';
      this._rect = { top: 300, bottom: 440, left: 60, right: 560, width: 500, height: 140 };
      this.scrollHeight = 140;
      this.offsetHeight = 140;
    }
    get hidden() { return this._hidden; }
    set hidden(v) { const b = Boolean(v); if (!this._hidden && b) this._hideCount++; this._hidden = b; }
    get className() { return this._className; }
    set className(v) { this.classList.set = new Set(String(v).split(/\s+/).filter(Boolean)); this._className = [...this.classList.set].join(' '); }
    setAttribute(k, v) { this.attributes.set(k, String(v)); if (k === 'id') this.id = String(v); }
    getAttribute(k) { return this.attributes.get(k) ?? null; }
    append(...nodes) { for (const n of nodes) { if (n.parentElement) n.parentElement.children = n.parentElement.children.filter(c => c !== n); n.parentElement = this; this.children.push(n); } }
    replaceChildren(...nodes) { for (const c of this.children) c.parentElement = null; this.children = []; this.append(...nodes); }
    contains(node) { let cur = node; while (cur) { if (cur === this) return true; cur = cur.parentElement; } return false; }
    matches(sel) {
      if (sel.startsWith('.')) return this.classList.contains(sel.slice(1));
      if (sel.startsWith('#')) return this.id === sel.slice(1);
      return this.tagName === sel.toUpperCase();
    }
    closest(sel) { let cur = this; while (cur) { if (cur.matches(sel)) return cur; cur = cur.parentElement; } return null; }
    querySelectorAll(sel) {
      const out = [];
      const walk = el => {
        for (const c of el.children) {
          if (c.matches(sel)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    getBoundingClientRect() { return this._rect; }
    addEventListener(type, fn, capture = false) {
      const key = `${type}:${Boolean(capture)}`;
      const map = listenersOf(this);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(fn);
    }
    dispatch(type, props = {}) {
      const ev = { type, target: this, defaultPrevented: false, _stopped: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this._stopped = true; }, ...props };
      const chain = [];
      let cur = this;
      while (cur) { chain.unshift(cur); cur = cur.parentElement; }
      for (const fn of listenersOf(globalThis.document).get(`${type}:true`) || []) fn(ev);
      for (const node of chain) {
        if (ev._stopped) break;
        for (const fn of listenersOf(node).get(`${type}:true`) || []) fn(ev);
      }
      for (const node of [...chain].reverse()) {
        if (ev._stopped) break;
        for (const fn of listenersOf(node).get(`${type}:false`) || []) fn(ev);
        if (!ev.bubbles && node === this) break;
      }
      if (!ev._stopped && ev.bubbles) {
        for (const fn of listenersOf(globalThis.document).get(`${type}:false`) || []) fn(ev);
      }
      return ev;
    }
    focus() {
      const prev = globalThis.document.activeElement;
      if (prev && prev !== this) prev.dispatch('focusout', { relatedTarget: this, bubbles: true });
      if (prev && prev !== this) prev.dispatch('blur', { relatedTarget: this, bubbles: false });
      globalThis.document.activeElement = this;
      this.dispatch('focus', { relatedTarget: prev, bubbles: false });
    }
  }

  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  const mockDoc = {
    activeElement: null,
    documentElement: { clientWidth: 1280 },
    createElement: tag => new MockEl(tag),
    querySelector: () => null,
    addEventListener(type, fn, capture = false) {
      const key = `${type}:${Boolean(capture)}`;
      const map = listenersOf(this);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(fn);
    },
    dispatch(type, props = {}) {
      const ev = { type, target: mockDoc, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...props };
      for (const fn of listenersOf(this).get(`${type}:true`) || []) fn(ev);
      for (const fn of listenersOf(this).get(`${type}:false`) || []) fn(ev);
      return ev;
    },
  };
  const mockWin = {
    innerWidth: 1280,
    innerHeight: 920,
    addEventListener(type, fn) {
      const map = listenersOf(this);
      if (!map.has(type)) map.set(type, []);
      map.get(type).push(fn);
    },
  };
  globalThis.document = mockDoc;
  globalThis.window = mockWin;

  try {
    const setupEl = new MockEl('section');
    const previewW = new MockEl('div'); previewW.id = 'previewW';
    const previewB = new MockEl('div'); previewB.id = 'previewB';
    const rosterOverview = new MockEl('section');
    const rosterTiers = new MockEl('ul');
    rosterTiers._rect = { top: 680, bottom: 750, left: 60, right: 1160, width: 1100, height: 70 };
    const tierRoster = new MockEl('section'); tierRoster.hidden = true;
    const tierHead = new MockEl('div'); tierHead.className = 'tier-roster-head';
    const tierTitle = new MockEl('h4');
    const tierCount = new MockEl('span');
    const tierFrames = new MockEl('ul');
    tierHead.append(tierTitle, tierCount);
    tierRoster.append(tierHead, tierFrames);
    rosterOverview.append(rosterTiers, tierRoster);
    setupEl.append(previewW, previewB, rosterOverview);

    const overlays = createDraftOverlays({
      setupEl, rosterOverview, rosterTiers, tierRoster, tierTitle, tierCount, tierFrames,
      frames: FRAMES, tiers: FRAME_TIERS,
    });
    const meta = sp => `${sp.uses} charge`;
    const spellsW = overlays.buildArchiveSpells(previewW, FRAMES.mag, 3, meta);
    const spellsB = overlays.buildArchiveSpells(previewB, FRAMES.volt, 3, meta);
    previewW.append(spellsW);
    previewB.append(spellsB);

    const wTriggers = previewW.querySelectorAll('.preview-spell-trigger');
    const wPanels = previewW.querySelectorAll('.archive-spell-panel');
    const bTriggers = previewB.querySelectorAll('.preview-spell-trigger');
    const bPanels = previewB.querySelectorAll('.archive-spell-panel');
    assert.equal(wTriggers.length, 3);
    assert.equal(bTriggers.length, 3);

    // Hover White 0 -> opens; hover White 1 -> switches; hover Black 0 -> switches across camps.
    wTriggers[0].dispatch('pointerenter', { pointerType: 'mouse' });
    assert.equal(wPanels[0].hidden, false);
    assert.equal(wPanels[1].hidden, true);
    wTriggers[1].dispatch('pointerenter', { pointerType: 'mouse' });
    assert.equal(wPanels[0].hidden, true);
    assert.equal(wPanels[1].hidden, false);
    bTriggers[0].dispatch('pointerenter', { pointerType: 'mouse' });
    assert.equal(wPanels[1].hidden, true);
    assert.equal(bPanels[0].hidden, false);

    // Click hovered Black 0 -> pins with ZERO hide transitions!
    bPanels[0]._hideCount = 0;
    bTriggers[0].dispatch('pointerdown', { pointerType: 'mouse', bubbles: true });
    bTriggers[0].focus();
    bTriggers[0].dispatch('pointerup', { pointerType: 'mouse', bubbles: true });
    bTriggers[0].dispatch('click', { bubbles: true });
    assert.equal(bPanels[0]._hideCount, 0, 'Hover-to-click pin must never hide/flicker');
    assert.equal(bPanels[0].hidden, false);
    assert.equal(bPanels[0].dataset.pinned, 'true');

    // Stray hover on Black 1 while Black 0 is pinned does not hijack Black 0.
    bTriggers[1].dispatch('pointerenter', { pointerType: 'mouse' });
    assert.equal(bPanels[0].hidden, false);
    assert.equal(bPanels[1].hidden, true);

    // Click Black 1 switches pin to Black 1; Escape closes and returns focus if inside panel.
    bTriggers[1].dispatch('click', { bubbles: true });
    assert.equal(bPanels[0].hidden, true);
    assert.equal(bPanels[1].hidden, false);
    const closeB1 = bPanels[1].querySelector('.overlay-close');
    closeB1.focus();
    mockDoc.dispatch('keydown', { key: 'Escape' });
    assert.equal(bPanels[1].hidden, true);
    assert.equal(mockDoc.activeElement, bTriggers[1]);

    // Touch tap opens & pins on tap 1, closes on tap 2 (never opens on touch pointerenter).
    wTriggers[2].dispatch('pointerenter', { pointerType: 'touch' });
    assert.equal(wPanels[2].hidden, true);
    wTriggers[2].dispatch('pointerdown', { pointerType: 'touch', bubbles: true });
    wTriggers[2].focus();
    wTriggers[2].dispatch('click', { bubbles: true });
    assert.equal(wPanels[2].hidden, false);
    assert.equal(wPanels[2].dataset.pinned, 'true');
    wTriggers[2].dispatch('pointerdown', { pointerType: 'touch', bubbles: true });
    wTriggers[2].dispatch('click', { bubbles: true });
    assert.equal(wPanels[2].hidden, true);

    // Codex tiers: 5 triggers, hover all 5, click pins with 0 hide transitions, cross-overlay exclusivity.
    const tierBtns = rosterTiers.querySelectorAll('.tier-trigger');
    assert.equal(tierBtns.length, 5);
    tierBtns[2].dispatch('pointerenter', { pointerType: 'mouse' });
    assert.equal(tierRoster.hidden, false);
    assert.equal(tierFrames.children.length, 24);
    assert.equal(tierRoster.dataset.placement, 'above');
    tierRoster._hideCount = 0;
    tierBtns[2].dispatch('pointerdown', { pointerType: 'mouse', bubbles: true });
    tierBtns[2].focus();
    tierBtns[2].dispatch('click', { bubbles: true });
    assert.equal(tierRoster._hideCount, 0, 'Tier hover-to-click pin must never hide/flicker');
    assert.equal(tierRoster.dataset.pinned, 'true');

    // Cross-overlay exclusivity: opening spell closes tier, opening tier closes spell.
    wTriggers[0].dispatch('click', { bubbles: true });
    assert.equal(tierRoster.hidden, true);
    assert.equal(wPanels[0].hidden, false);
    tierBtns[0].dispatch('click', { bubbles: true });
    assert.equal(wPanels[0].hidden, true);
    assert.equal(tierRoster.hidden, false);
    assert.equal(tierFrames.children.length, 3);
    overlays.closeAll();
    assert.equal(tierRoster.hidden, true);
    console.log('PASS A08 synthetic-DOM state machine: archive spells, codex tiers, no click flicker, touch/keyboard/exclusivity');
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
  }
}

if (unitOnly) process.exit(0);

// 2. Headless Chrome E2E verification on ephemeral local loopback port.
const root = path.resolve('public');
const wait = ms => new Promise(r => setTimeout(r, ms));
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    let p = path.resolve(root, '.' + u.pathname);
    if (!p.startsWith(root + path.sep) && p !== root) {
      res.writeHead(403);
      res.end();
      return;
    }
    if ((await fs.stat(p)).isDirectory()) p = path.join(p, 'index.html');
    res.setHeader('content-type', mime[path.extname(p)] || 'application/octet-stream');
    res.end(await fs.readFile(p));
  } catch {
    res.writeHead(404);
    res.end();
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'relais-a08-qa-'));
const candidates = [
  process.env.CHROME_PATH,
  process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
      : '/usr/bin/google-chrome',
  process.platform === 'linux' ? '/usr/bin/chromium' : null,
].filter(Boolean);

let chromePath;
for (const p of candidates) {
  try {
    await fs.access(p);
    chromePath = p;
    break;
  } catch {}
}
if (!chromePath) throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--disable-background-networking',
  '--no-first-run',
  '--no-default-browser-check',
  '--remote-debugging-port=0',
  '--user-data-dir=' + profile,
  '--window-size=1280,920',
  'about:blank',
], { windowsHide: true, stdio: 'ignore' });

let socket;
try {
  let port;
  for (let i = 0; i < 80; i++) {
    try {
      port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
      break;
    } catch {
      await wait(100);
    }
  }
  if (!port) throw Error('CDP not ready');
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });

  let seq = 0;
  const pending = new Map();
  const errors = [];
  socket.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const [ok, fail] = pending.get(m.id);
      pending.delete(m.id);
      m.error ? fail(Error(JSON.stringify(m.error))) : ok(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    }
  };

  const cdp = (method, params = {}) => new Promise((ok, fail) => {
    const n = ++seq;
    pending.set(n, [ok, fail]);
    socket.send(JSON.stringify({ id: n, method, params }));
  });

  const ev = async expression => {
    const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };

  const until = async expr => {
    for (let i = 0; i < 100; i++) {
      if (await ev(expr)) return;
      await wait(50);
    }
    throw Error('Timeout: ' + expr);
  };

  const rectsExpr = `(() => {
    const pick = q => {
      const r = document.querySelector(q).getBoundingClientRect();
      return { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom, right: r.right };
    };
    return {
      previewW: pick('#previewW'),
      previewB: pick('#previewB'),
      draftW: pick('.draft:nth-of-type(1)'),
      draftB: pick('.draft:nth-of-type(2)'),
      overview: pick('.roster-overview'),
      start: pick('#start'),
    };
  })()`;

  const assertSameRects = (before, after, label) => {
    for (const key of Object.keys(before)) {
      for (const prop of ['top', 'left', 'width', 'height']) {
        assert.ok(
          Math.abs(before[key][prop] - after[key][prop]) < 0.5,
          `${label}: ${key}.${prop} shifted from ${before[key][prop]} to ${after[key][prop]}`,
        );
      }
    }
  };

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Page.bringToFront');
  await cdp('Page.navigate', { url: origin + '/echiquier/' });
  await until("document.querySelectorAll('#previewW .preview-spell-trigger').length === 3");

  // --- PART 1: Archives before duel ---
  const baseline = await ev(rectsExpr);

  // Hover White spell 0 -> floating panel opens, zero layout shift, names/meta unobstructed, opponent untouched.
  await ev("document.querySelectorAll('#previewW .preview-spell-trigger')[0].dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))");
  const afterHoverW0 = await ev(rectsExpr);
  assertSameRects(baseline, afterHoverW0, 'Hover White spell 0');

  const hoverCheck = await ev(`(() => {
    const openPanels = [...document.querySelectorAll('.archive-spell-panel:not([hidden])')];
    const panel = openPanels[0];
    const pr = panel.getBoundingClientRect();
    const sr = document.querySelector('#previewW .preview-spells').getBoundingClientRect();
    const opp = document.querySelector('#previewB').getBoundingClientRect();
    const triggers = [...document.querySelectorAll('#previewW .preview-spell-trigger')];
    return {
      openCount: openPanels.length,
      text: panel.textContent,
      withinViewport: pr.top >= 0 && pr.left >= 0 && pr.bottom <= innerHeight && pr.right <= innerWidth,
      clearsSpellsList: pr.top >= sr.bottom - 1 || pr.bottom <= sr.top + 1,
      clearsOpponent: pr.right <= opp.left + 1 || pr.left >= opp.right - 1,
      allNamesVisible: triggers.every(t => t.querySelector('.preview-spell-name')?.textContent.length > 0 && t.querySelector('.preview-spell-meta')?.textContent.length > 0),
    };
  })()`);
  assert.equal(hoverCheck.openCount, 1);
  assert.ok(hoverCheck.text.includes('Attraction'));
  assert.ok(hoverCheck.withinViewport, 'Spell overlay must stay inside viewport');
  assert.ok(hoverCheck.clearsSpellsList, 'Spell overlay must keep spell names and metadata visible');
  assert.ok(hoverCheck.clearsOpponent, 'Spell overlay must not cover opponent archive');
  assert.ok(hoverCheck.allNamesVisible);

  // Hover White spell 1 -> replaces spell 0, strictly one active.
  await ev("document.querySelectorAll('#previewW .preview-spell-trigger')[1].dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))");
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 1);
  assert.ok(await ev("document.querySelector('.archive-spell-panel:not([hidden])').textContent.includes('Polarisation')"));

  // Hover Black spell 0 -> closes White spell 1, opens Black spell 0, strictly one active.
  await ev("document.querySelectorAll('#previewB .preview-spell-trigger')[0].dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))");
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 1);
  assert.ok(await ev("document.querySelector('.archive-spell-panel:not([hidden])').closest('#previewB') !== null"));
  assertSameRects(baseline, await ev(rectsExpr), 'Hover Black spell 0');

  // Click while hovered -> pins WITHOUT disappearing or flickering for even one mutation!
  const noFlicker = await ev(`(() => {
    const trigger = document.querySelectorAll('#previewB .preview-spell-trigger')[0];
    const panel = document.querySelector('#previewB .archive-spell-panel:not([hidden])');
    let hidCount = 0;
    const mo = new MutationObserver(() => { if (panel.hidden) hidCount++; });
    mo.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    trigger.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }));
    trigger.focus({ preventScroll: true });
    trigger.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'mouse', bubbles: true }));
    trigger.click();
    mo.disconnect();
    return {
      hidCount,
      stillVisible: !panel.hidden,
      pinned: panel.dataset.pinned === 'true',
      animName: getComputedStyle(trigger.closest('.preview-spell')).animationName,
    };
  })()`);
  assert.equal(noFlicker.hidCount, 0, 'Clicking hovered spell must never hide/flicker the panel');
  assert.equal(noFlicker.stillVisible, true);
  assert.equal(noFlicker.pinned, true);
  assert.equal(noFlicker.animName, 'none');

  // Leaving with mouse keeps pinned panel open, and stray hover on sibling does not hijack pinned panel.
  await ev("document.querySelectorAll('#previewB .preview-spell-trigger')[0].dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))");
  await wait(180);
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 1);
  await ev("document.querySelectorAll('#previewB .preview-spell-trigger')[1].dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))");
  assert.ok(await ev("document.querySelector('.archive-spell-panel:not([hidden])').textContent.includes('Vitesse')"), 'Stray hover must not hijack pinned spell');

  // Clicking sibling switches pin cleanly; clicking again closes.
  await ev("document.querySelectorAll('#previewB .preview-spell-trigger')[1].click()");
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 1);
  assert.ok(await ev("document.querySelector('.archive-spell-panel:not([hidden])').textContent.includes('Bouclier')"));
  await ev("document.querySelectorAll('#previewB .preview-spell-trigger')[1].click()");
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 0);

  // Keyboard focus opens; Escape closes.
  await ev("document.activeElement?.blur(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); document.querySelectorAll('#previewW .preview-spell-trigger')[2].focus({ preventScroll: true })");
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 1);
  assert.ok(await ev("document.querySelector('.archive-spell-panel:not([hidden])').textContent.includes('Écrasement')"));
  await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 0);

  // Touch tap opens & pins on first tap, closes on second tap; close button works & restores focus.
  await ev("var t = document.querySelectorAll('#previewW .preview-spell-trigger')[0]; t.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true })); t.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', bubbles: true })); t.click();");
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 1);
  assert.equal(await ev("document.querySelector('.archive-spell-panel:not([hidden])').dataset.pinned"), 'true');
  await ev("const c = document.querySelector('.archive-spell-panel:not([hidden]) .overlay-close'); c.focus({ preventScroll: true }); c.click();");
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 0);
  assert.equal(await ev("document.activeElement === document.querySelectorAll('#previewW .preview-spell-trigger')[0]"), true);

  // --- PART 2: Codex Tiers floating panel ---
  const tierBaseline = await ev(rectsExpr);
  const tierCounts = [3, 14, 24, 21, 5];
  for (let idx = 0; idx < tierCounts.length; idx++) {
    await ev(`document.querySelectorAll('#rosterTiers .tier-trigger')[${idx}].dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }))`);
    assert.equal(await ev("document.querySelectorAll('#tierFrames li').length"), tierCounts[idx]);
    assert.equal(await ev("document.getElementById('tierRoster').hidden"), false);
    assertSameRects(tierBaseline, await ev(rectsExpr), `Hover codex tier ${idx + 1}`);
    const bounds = await ev(`(() => {
      const r = document.getElementById('tierRoster').getBoundingClientRect();
      var s = document.getElementById('start').getBoundingClientRect();
      return {
        withinViewport: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth,
        clearsStart: r.bottom <= s.top + 1 || r.top >= s.bottom - 1,
      };
    })()`);
    assert.ok(bounds.withinViewport, `Tier ${idx + 1} panel must fit inside viewport`);
    assert.ok(bounds.clearsStart, `Tier ${idx + 1} panel should not cover Start button on desktop`);
  }

  // Hover -> click pins tier without flickering; mouse leave keeps pinned; Escape closes.
  const tierNoFlicker = await ev(`(() => {
    const btn = document.querySelectorAll('#rosterTiers .tier-trigger')[2];
    const panel = document.getElementById('tierRoster');
    btn.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
    let hidCount = 0;
    const mo = new MutationObserver(() => { if (panel.hidden) hidCount++; });
    mo.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    btn.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }));
    btn.focus({ preventScroll: true });
    btn.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'mouse', bubbles: true }));
    btn.click();
    mo.disconnect();
    return { hidCount, visible: !panel.hidden, pinned: panel.dataset.pinned === 'true', count: document.querySelectorAll('#tierFrames li').length };
  })()`);
  assert.equal(tierNoFlicker.hidCount, 0);
  assert.equal(tierNoFlicker.visible, true);
  assert.equal(tierNoFlicker.pinned, true);
  assert.equal(tierNoFlicker.count, 24);

  await ev("document.querySelector('.roster-overview').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))");
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), false);
  await ev("document.querySelectorAll('#rosterTiers .tier-trigger')[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), true);

  // Cross-overlay exclusivity: opening spell closes tier, opening tier closes spell.
  await ev("document.querySelectorAll('#rosterTiers .tier-trigger')[0].click()");
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), false);
  await ev("document.querySelectorAll('#previewW .preview-spell-trigger')[0].click()");
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), true);
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 1);
  await ev("document.querySelectorAll('#rosterTiers .tier-trigger')[1].click()");
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 0);
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), false);
  await ev("document.querySelector('#tierRoster .overlay-close').click()");
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), true);

  // Real pointer hit-testing: hover and click the same ability, then close with Escape.
  await ev("document.querySelector('#previewW .preview-spells').scrollIntoView({block:'center'})");
  await wait(100);
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  const realSpell=await ev(`(() => {const t=document.querySelectorAll('#previewW .preview-spell-trigger')[0];const r=t.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  const realSpellBaseline=await ev(rectsExpr);
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...realSpell});
  await until("document.querySelector('#previewW .archive-spell-panel:not([hidden])')?.textContent.includes('Attraction')");
  await ev(`(() => {const p=document.querySelector('#previewW .archive-spell-panel:not([hidden])');window.__changes=[];window.__watch=new MutationObserver(records=>window.__changes.push(...records.map(r=>r.attributeName)));window.__watch.observe(p,{attributes:true,attributeFilter:['hidden']});})()`);
  await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...realSpell,button:'left',clickCount:1});
  await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...realSpell,button:'left',clickCount:1});
  await wait(100);
  assert.deepEqual(await ev('window.__watch.disconnect();window.__changes'),[],'Real hover-to-click must never toggle hidden');
  assert.equal(await ev("document.querySelector('#previewW .archive-spell-panel:not([hidden])').dataset.pinned"),'true');
  assertSameRects(realSpellBaseline,await ev(rectsExpr),'Real archive hover-to-click');
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"),0);
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});

  // Real tier hover and pin must also preserve the duel button's position and remain one panel.
  await ev("document.getElementById('rosterTiers').scrollIntoView({block:'center'})");
  await wait(100);
  const realTier=await ev(`(() => {const r=document.querySelectorAll('#rosterTiers .tier-trigger')[2].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  const realTierBaseline=await ev(rectsExpr);
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...realTier});
  await until("!document.getElementById('tierRoster').hidden && document.querySelectorAll('#tierFrames li').length===24");
  await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...realTier,button:'left',clickCount:1});
  await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...realTier,button:'left',clickCount:1});
  assert.equal(await ev("document.getElementById('tierRoster').dataset.pinned"),'true');
  assertSameRects(realTierBaseline,await ev(rectsExpr),'Real codex tier hover-to-click');
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  assert.equal(await ev("document.getElementById('tierRoster').hidden"),true);
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});

  // --- PART 3: Viewport edges, short desktop, mobile 390x844 ---
  // Short desktop 1280x600: scroll tier near top -> flips below; scroll spells near bottom -> flips above.
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 600, deviceScaleFactor: 1, mobile: false });
  await wait(80);
  await ev("document.getElementById('rosterTiers').scrollIntoView({ block: 'start' })");
  await wait(50);
  await ev("document.querySelectorAll('#rosterTiers .tier-trigger')[2].click()");
  const shortTier = await ev(`(() => {
    const r = document.getElementById('tierRoster').getBoundingClientRect();
    return { placement: document.getElementById('tierRoster').dataset.placement, top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: innerHeight, w: innerWidth };
  })()`);
  assert.equal(shortTier.placement, 'below');
  assert.ok(shortTier.top >= 0 && shortTier.bottom <= shortTier.h + 1 && shortTier.left >= 0 && shortTier.right <= shortTier.w + 1);
  await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");

  await ev("document.querySelector('#previewW .preview-spells').scrollIntoView({ block: 'end' })");
  await wait(50);
  await ev("document.querySelectorAll('#previewW .preview-spell-trigger')[0].click()");
  const shortSpell = await ev(`(() => {
    const p = document.querySelector('.archive-spell-panel:not([hidden])');
    const r = p.getBoundingClientRect();
    return { placement: p.dataset.placement, top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: innerHeight, w: innerWidth };
  })()`);
  assert.equal(shortSpell.placement, 'above');
  assert.ok(shortSpell.top >= 0 && shortSpell.bottom <= shortSpell.h + 1 && shortSpell.left >= 0 && shortSpell.right <= shortSpell.w + 1);
  await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))");

  // Mobile 390x844: touch tap spell & tier, zero horizontal overflow, zero layout shift on #start.
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await wait(100);
  await ev("document.querySelector('#previewW .preview-spells').scrollIntoView({ block: 'center' })");
  await wait(50);
  const mobileBaseStart = await ev("document.getElementById('start').getBoundingClientRect().top");
  const mobileSpellTap=await ev(`(() => {const r=document.querySelectorAll('#previewW .preview-spell-trigger')[1].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[mobileSpellTap]});
  await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await until("document.querySelectorAll('.archive-spell-panel:not([hidden])').length===1");
  const mobileSpell = await ev(`(() => {
    const p = document.querySelector('.archive-spell-panel:not([hidden])');
    const r = p.getBoundingClientRect();
    return { overflow: document.documentElement.scrollWidth > innerWidth, top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: innerHeight, w: innerWidth, startTop: document.getElementById('start').getBoundingClientRect().top };
  })()`);
  assert.equal(mobileSpell.overflow, false);
  assert.ok(Math.abs(mobileSpell.startTop - mobileBaseStart) < 0.5);
  assert.ok(mobileSpell.top >= 0 && mobileSpell.bottom <= mobileSpell.h + 1 && mobileSpell.left >= 0 && mobileSpell.right <= mobileSpell.w + 1);
  await ev("document.querySelector('.archive-spell-panel:not([hidden]) .overlay-close').click()");

  await ev("document.getElementById('rosterTiers').scrollIntoView({ block: 'center' })");
  await wait(50);
  const mobileTierStart = await ev("document.getElementById('start').getBoundingClientRect().top");
  const mobileTierTap=await ev(`(() => {const r=document.querySelectorAll('#rosterTiers .tier-trigger')[2].getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[mobileTierTap]});
  await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await until("!document.getElementById('tierRoster').hidden");
  const mobileTier = await ev(`(() => {
    const r = document.getElementById('tierRoster').getBoundingClientRect();
    return { overflow: document.documentElement.scrollWidth > innerWidth, top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: innerHeight, w: innerWidth, startTop: document.getElementById('start').getBoundingClientRect().top, count: document.querySelectorAll('#tierFrames li').length };
  })()`);
  assert.equal(mobileTier.overflow, false);
  assert.equal(mobileTier.count, 24);
  assert.ok(Math.abs(mobileTier.startTop - mobileTierStart) < 0.5);
  assert.ok(mobileTier.top >= 0 && mobileTier.bottom <= mobileTier.h + 1 && mobileTier.left >= 0 && mobileTier.right <= mobileTier.w + 1);

  // Progression mode: locked spells remain readable & fully opaque in floating panel.
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 920, deviceScaleFactor: 1, mobile: false });
  await wait(80);
  await ev("var s = document.getElementById('playTrack'); s.value = 'progression'; s.dispatchEvent(new Event('change', { bubbles: true }));");
  await wait(50);
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), true, 'Changing track closes open tier overlay');
  await ev("document.querySelectorAll('#previewW .preview-spell-trigger')[1].click()");
  const lockedCheck = await ev(`(() => {
    const p = document.querySelector('.archive-spell-panel:not([hidden])');
    return {
      text: p.textContent,
      opacity: getComputedStyle(p).opacity,
      rowLocked: p.closest('.preview-spell').classList.contains('preview-locked'),
    };
  })()`);
  assert.ok(lockedCheck.rowLocked);
  assert.ok(lockedCheck.text.includes('Boutique'));
  assert.equal(lockedCheck.opacity, '1', 'Locked spell floating panel must stay fully opaque');

  // Switch back to discovery and verify all 67 Warframes render cleanly & duel starts with zero errors.
  await ev("var s = document.getElementById('playTrack'); s.value = 'discovery'; s.dispatchEvent(new Event('change', { bubbles: true }));");
  const coverage = await ev(`(async () => {
    const { FRAMES } = await import('./engine.mjs?v=20.0');
    const sel = document.getElementById('whiteFrame');
    for (const [id, f] of Object.entries(FRAMES)) {
      sel.value = id;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      const p = document.getElementById('previewW');
      if (p.querySelector('h3')?.textContent !== f.name) return 'name:' + id;
      if ([...p.querySelectorAll('.archive-spell-description')].map(e => e.textContent).join('|') !== f.spells.map(x => x.desc).join('|')) return 'desc:' + id;
    }
    sel.value = 'mag';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    return '67 OK';
  })()`);
  assert.equal(coverage, '67 OK');

  // Start match while a spell overlay is pinned -> closes overlay and launches board cleanly.
  await ev("document.querySelectorAll('#previewW .preview-spell-trigger')[0].click()");
  await ev("document.getElementById('start').click()");
  await until("document.querySelectorAll('.square').length === 64");
  assert.equal(await ev("document.getElementById('setup').hidden"), true);
  assert.equal(await ev("document.querySelectorAll('.archive-spell-panel:not([hidden])').length"), 0);
  assert.deepEqual(errors, []);

  console.log('PASS A08 draft overlays E2E: archive floating spells, codex floating tiers, zero layout shift, no click flicker, touch/keyboard/viewport edges');
} finally {
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  server.close();
  await fs.rm(profile, { recursive: true, force: true }).catch(() => {});
}
