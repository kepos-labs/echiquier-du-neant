import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import {
  computeCodexCardPlacement,
  createDraftOverlays,
  formatAnomalyTag,
  formatPowerMeta,
  FORMATION_NOTES,
} from '../public/echiquier/draft-overlays.mjs';
import { FRAMES, FORMATIONS, FRAME_TIERS, anomalyFlags } from '../public/echiquier/engine.mjs';

const unitOnly = process.argv.includes('--unit-only');
const wait = ms => new Promise(r => setTimeout(r, ms));

// 1. Pure placement unit checks for Codex Warframe cards.
{
  // Wide desktop: room beside #tierRoster -> places right or left with zero overlap.
  const wideRight = computeCodexCardPlacement({
    tierRect: { top: 440, bottom: 680, left: 360, right: 1500, width: 1140, height: 240 },
    triggerRect: { top: 490, bottom: 526, left: 1120, right: 1300, width: 180, height: 36 },
    panelSize: { width: 420, height: 480 },
    viewport: { width: 1920, height: 1080 },
    tierPlacement: 'above',
  });
  assert.equal(wideRight.placement, 'right');
  assert.ok(wideRight.left >= 1508);
  assert.ok(wideRight.left + wideRight.width <= 1910);
  assert.ok(wideRight.top >= 10 && wideRight.top + Math.min(480, wideRight.maxHeight) <= 1070);

  const wideLeft = computeCodexCardPlacement({
    tierRect: { top: 440, bottom: 680, left: 420, right: 1560, width: 1140, height: 240 },
    triggerRect: { top: 490, bottom: 526, left: 440, right: 620, width: 180, height: 36 },
    panelSize: { width: 420, height: 480 },
    viewport: { width: 1920, height: 1080 },
    tierPlacement: 'above',
  });
  assert.equal(wideLeft.placement, 'left');
  assert.ok(wideLeft.left >= 10 && wideLeft.left + wideLeft.width <= 412);

  // Standard 1280x920 desktop: tier roster spans most width -> places above tier roster, aligned with trigger.
  const desktopAbove = computeCodexCardPlacement({
    tierRect: { top: 520, bottom: 660, left: 60, right: 1220, width: 1160, height: 140 },
    triggerRect: { top: 580, bottom: 616, left: 80, right: 440, width: 360, height: 36 },
    panelSize: { width: 420, height: 420 },
    viewport: { width: 1280, height: 920 },
    tierPlacement: 'above',
  });
  assert.equal(desktopAbove.placement, 'above');
  assert.equal(desktopAbove.left, 80);
  assert.ok(desktopAbove.top >= 10 && desktopAbove.top + Math.min(420, desktopAbove.maxHeight) <= 512);

  // Low viewport where tier flipped below #rosterTiers -> card places below tier roster.
  const shortBelow = computeCodexCardPlacement({
    tierRect: { top: 96, bottom: 260, left: 60, right: 1220, width: 1160, height: 164 },
    triggerRect: { top: 210, bottom: 246, left: 960, right: 1140, width: 180, height: 36 },
    panelSize: { width: 420, height: 460 },
    viewport: { width: 1280, height: 580 },
    tierPlacement: 'below',
  });
  assert.equal(shortBelow.placement, 'below');
  assert.ok(shortBelow.top >= 268);
  assert.ok(shortBelow.left >= 10 && shortBelow.left + shortBelow.width <= 1270);
  assert.ok(shortBelow.top + shortBelow.maxHeight <= 570);

  // Ultra-short viewport: neither above nor below has comfortable height -> overlay sheet fallback.
  const tightOverlay = computeCodexCardPlacement({
    tierRect: { top: 110, bottom: 320, left: 60, right: 1220, width: 1160, height: 210 },
    triggerRect: { top: 260, bottom: 296, left: 200, right: 380, width: 180, height: 36 },
    panelSize: { width: 420, height: 440 },
    viewport: { width: 1280, height: 430 },
    tierPlacement: 'above',
  });
  assert.equal(tightOverlay.placement, 'overlay');
  assert.ok(tightOverlay.top >= 10 && tightOverlay.top + Math.min(440, tightOverlay.maxHeight) <= 420);

  // Narrow mobile 390x844: full readable width, no horizontal overflow.
  const mobileCard = computeCodexCardPlacement({
    tierRect: { top: 140, bottom: 380, left: 8, right: 382, width: 374, height: 240 },
    triggerRect: { top: 320, bottom: 360, left: 16, right: 190, width: 174, height: 40 },
    panelSize: { width: 374, height: 460 },
    viewport: { width: 390, height: 844 },
    tierPlacement: 'above',
    margin: 8,
    gap: 6,
  });
  assert.equal(mobileCard.placement, 'below');
  assert.equal(mobileCard.left, 8);
  assert.equal(mobileCard.width, 374);
  assert.ok(mobileCard.top >= 386 && mobileCard.top + mobileCard.maxHeight <= 836);

  console.log('PASS A14 pure codex card placement geometry');
}

// 2. Synthetic-DOM verification: all 67 Warframes + state machine (hover, bridge, pin, Escape, touch, focus, tier switch).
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
      this._text = '';
      this.id = '';
      this.type = '';
      this.scrollTop = 0;
      this._rect = { top: 460, bottom: 640, left: 60, right: 1220, width: 1160, height: 180 };
      this.scrollHeight = 360;
      this.offsetHeight = 360;
    }
    get hidden() { return this._hidden; }
    set hidden(v) { const b = Boolean(v); if (!this._hidden && b) this._hideCount++; this._hidden = b; }
    get className() { return this._className; }
    set className(v) { this.classList.set = new Set(String(v).split(/\s+/).filter(Boolean)); this._className = [...this.classList.set].join(' '); }
    get textContent() { return this.children.length ? this.children.map(c => c.textContent).join('') : this._text; }
    set textContent(v) { this.children = []; this._text = String(v); }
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
    const rosterOverview = new MockEl('section');
    const rosterTiers = new MockEl('ul');
    rosterTiers._rect = { top: 680, bottom: 750, left: 60, right: 1160, width: 1100, height: 70 };
    const tierRoster = new MockEl('section');
    tierRoster.hidden = true;
    const tierHead = new MockEl('div');
    tierHead.className = 'tier-roster-head';
    const tierTitle = new MockEl('h4');
    const tierCount = new MockEl('span');
    const tierFrames = new MockEl('ul');
    tierHead.append(tierTitle, tierCount);
    tierRoster.append(tierHead, tierFrames);
    rosterOverview.append(rosterTiers, tierRoster);
    setupEl.append(rosterOverview);

    const overlays = createDraftOverlays({
      setupEl,
      rosterOverview,
      rosterTiers,
      tierRoster,
      tierTitle,
      tierCount,
      tierFrames,
      frames: FRAMES,
      tiers: FRAME_TIERS,
      formations: FORMATIONS,
      anomalyFlags,
      powerMeta: formatPowerMeta,
    });

    const tierBtns = rosterTiers.querySelectorAll('.tier-trigger');
    const card = rosterOverview.querySelector('#codexFrameCard');
    assert.ok(card, 'Codex frame card must be initialized inside .roster-overview');
    assert.equal(card.hidden, true);

    // A. Verify all 67 Warframes across all 5 tiers render exact authoritative data.
    let verifiedCount = 0;
    for (let t = 0; t < FRAME_TIERS.length; t++) {
      tierBtns[t].dispatch('pointerenter', { pointerType: 'mouse' });
      assert.equal(tierRoster.hidden, false);
      const frameBtns = tierFrames.querySelectorAll('.tier-frame-trigger');
      assert.equal(frameBtns.length, FRAME_TIERS[t].keys.length);

      for (const btn of frameBtns) {
        const key = btn.dataset.frame;
        const f = FRAMES[key];
        btn.dispatch('pointerenter', { pointerType: 'mouse' });
        assert.equal(card.hidden, false);
        assert.equal(card.dataset.frame, key);
        assert.equal(card.querySelector('.codex-card-title').textContent, f.name);
        assert.equal(card.querySelector('.codex-card-subtitle').textContent, `${f.role} · ${FRAME_TIERS[t].label}`);
        assert.equal(card.querySelector('.codex-card-passive').textContent, f.desc);
        const formSlots = card.querySelector('.codex-card-formation').children;
        assert.equal(formSlots.length, 8, `Formation for ${key} must have 8 slots`);
        const noteEl = card.querySelector('.codex-formation-note');
        if (FORMATION_NOTES[key]) {
          assert.equal(noteEl?.textContent, FORMATION_NOTES[key]);
        } else {
          assert.equal(noteEl, null);
        }
        const anomalyEl = card.querySelector('.codex-anomaly-tag');
        const expectedAnomaly = formatAnomalyTag(key, anomalyFlags);
        assert.equal(anomalyEl ? anomalyEl.textContent : '', expectedAnomaly);

        const spells = card.querySelectorAll('.codex-card-spell');
        assert.equal(spells.length, 3);
        for (let i = 0; i < 3; i++) {
          const sp = f.spells[i];
          assert.equal(spells[i].querySelector('strong').textContent, sp.name);
          assert.equal(spells[i].querySelector('small').textContent, sp.en);
          assert.equal(spells[i].querySelector('.codex-card-spell-meta').textContent, formatPowerMeta(sp));
          assert.equal(spells[i].querySelector('.codex-card-spell-desc').textContent, sp.desc);
        }

        // Only this trigger is expanded.
        const expanded = frameBtns.filter(b => b.getAttribute('aria-expanded') === 'true');
        assert.equal(expanded.length, 1);
        assert.equal(expanded[0], btn);
        assert.equal(mockDoc.activeElement, null, 'Hover must never steal focus');
        verifiedCount++;
      }
    }
    assert.equal(verifiedCount, 67, 'Must verify all 67 Warframes');

    // B. Hover Mag -> Volt -> Excalibur without flicker; moving mouse from name into card keeps both open.
    tierBtns[0].dispatch('pointerenter', { pointerType: 'mouse' });
    const [magBtn, voltBtn, excalBtn] = tierFrames.querySelectorAll('.tier-frame-trigger');
    magBtn.dispatch('pointerenter', { pointerType: 'mouse' });
    assert.equal(card.dataset.frame, 'mag');
    card._hideCount = 0;
    magBtn.dispatch('pointerleave', { pointerType: 'mouse' });
    voltBtn.dispatch('pointerenter', { pointerType: 'mouse' });
    assert.equal(card.dataset.frame, 'volt');
    voltBtn.dispatch('pointerleave', { pointerType: 'mouse' });
    excalBtn.dispatch('pointerenter', { pointerType: 'mouse' });
    assert.equal(card.dataset.frame, 'excalibur');
    assert.equal(card._hideCount, 0, 'Switching hovered frames must never flash hidden');

    // Move mouse from Excalibur trigger into #codexFrameCard -> stays open past leave grace delay.
    excalBtn.dispatch('pointerleave', { pointerType: 'mouse' });
    card.dispatch('pointerenter', { pointerType: 'mouse' });
    await wait(240);
    assert.equal(card.hidden, false, 'Card stays open while pointer is inside card');
    assert.equal(tierRoster.hidden, false, 'Tier list stays open while pointer is inside card');

    // Leave card and roster overview completely -> closes cleanly after grace delay.
    card.dispatch('pointerleave', { pointerType: 'mouse' });
    rosterOverview.dispatch('pointerleave', { pointerType: 'mouse' });
    await wait(240);
    assert.equal(card.hidden, true);
    assert.equal(tierRoster.hidden, true);

    // C. Hover-to-click pin has 0 hide transitions; switching tier closes card.
    tierBtns[0].dispatch('pointerenter', { pointerType: 'mouse' });
    const [mag2] = tierFrames.querySelectorAll('.tier-frame-trigger');
    mag2.dispatch('pointerenter', { pointerType: 'mouse' });
    card._hideCount = 0;
    mag2.dispatch('pointerdown', { pointerType: 'mouse', bubbles: true });
    mag2.focus();
    mag2.dispatch('click', { bubbles: true });
    assert.equal(card._hideCount, 0, 'Hover-to-click pin must never flicker');
    assert.equal(card.dataset.pinned, 'true');
    assert.equal(tierRoster.dataset.pinned, 'true');

    // Switching tier closes frame card cleanly.
    tierBtns[1].dispatch('click', { bubbles: true });
    assert.equal(card.hidden, true, 'Switching tier must close active frame card');
    assert.equal(tierRoster.hidden, false);
    assert.equal(tierFrames.children.length, 14);

    // D. Keyboard focus + 2-step Escape (first closes card, second closes tier, restores focus).
    const firstT2 = tierFrames.querySelectorAll('.tier-frame-trigger')[0];
    mockDoc.dispatch('keydown', { key: 'Tab' });
    firstT2.focus();
    assert.equal(card.hidden, false);
    assert.equal(card.dataset.frame, firstT2.dataset.frame);
    const closeCardBtn = card.querySelector('.codex-card-close');
    closeCardBtn.focus();
    closeCardBtn.dispatch('keydown', { key: 'Escape', bubbles: true });
    assert.equal(card.hidden, true, 'First Escape closes frame card only');
    assert.equal(tierRoster.hidden, false, 'Tier roster stays open after first Escape');
    assert.equal(mockDoc.activeElement, firstT2, 'Focus returns to frame trigger without re-opening');
    assert.equal(firstT2.getAttribute('aria-expanded'), 'false');

    firstT2.dispatch('keydown', { key: 'Escape', bubbles: true });
    assert.equal(tierRoster.hidden, true, 'Second Escape closes tier roster');
    assert.equal(mockDoc.activeElement, tierBtns[1], 'Focus returns to tier trigger');

    // E. Touch tap opens & pins on tap 1, close button returns to list, tap 2 toggles closed.
    tierBtns[2].dispatch('pointerdown', { pointerType: 'touch', bubbles: true });
    tierBtns[2].dispatch('click', { bubbles: true });
    const t3Btns = tierFrames.querySelectorAll('.tier-frame-trigger');
    t3Btns[0].dispatch('pointerenter', { pointerType: 'touch' });
    assert.equal(card.hidden, true, 'Touch pointerenter must never open card');
    t3Btns[0].dispatch('pointerdown', { pointerType: 'touch', bubbles: true });
    t3Btns[0].dispatch('click', { bubbles: true });
    assert.equal(card.hidden, false);
    assert.equal(card.dataset.pinned, 'true');
    closeCardBtn.dispatch('click', { bubbles: true });
    assert.equal(card.hidden, true);
    assert.equal(tierRoster.hidden, false, 'Closing card on mobile returns to tier list');

    overlays.closeAll();
    assert.equal(tierRoster.hidden, true);
    assert.equal(card.hidden, true);

    console.log('PASS A14 synthetic-DOM: all 67 Warframes exact + hover/bridge/pin/Escape/touch/tier-switch');
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
  }
}

if (unitOnly) process.exit(0);

// 3. Headless Chrome E2E verification on ephemeral local loopback port.
const root = path.resolve('public');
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
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'relais-a14-qa-'));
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
      return { top: r.top, left: r.left, width: r.width, height: r.height };
    };
    return {
      previewW: pick('#previewW'),
      previewB: pick('#previewB'),
      overview: pick('.roster-overview'),
      tiers: pick('#rosterTiers'),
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

  const centerOf = sel => ev(`(() => {
    const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
  })()`);

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Page.bringToFront');
  await cdp('Page.navigate', { url: origin + '/echiquier/' });
  await until("document.querySelectorAll('#rosterTiers .tier-trigger').length === 5");

  // Scroll codex into view cleanly so tier & card have room.
  await ev("document.getElementById('rosterTiers').scrollIntoView({ block: 'end' })");
  await wait(80);

  const baseline = await ev(rectsExpr);
  const initialSelection = await ev("({ w: document.getElementById('whiteFrame').value, b: document.getElementById('blackFrame').value })");

  // --- PART 1: Real mouse Mag -> Volt -> Excalibur & name -> panel bridge ---
  const t1Pt = await centerOf('#rosterTiers .roster-tier:nth-of-type(1) .tier-trigger');
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...t1Pt });
  await until("!document.getElementById('tierRoster').hidden && document.querySelectorAll('#tierFrames .tier-frame-trigger').length === 3");

  const magPt = await centerOf('#tierFrames .tier-frame-trigger[data-frame="mag"]');
  const voltPt = await centerOf('#tierFrames .tier-frame-trigger[data-frame="volt"]');
  const excalPt = await centerOf('#tierFrames .tier-frame-trigger[data-frame="excalibur"]');

  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...magPt });
  await until("!document.getElementById('codexFrameCard').hidden && document.getElementById('codexFrameCard').dataset.frame === 'mag'");
  assertSameRects(baseline, await ev(rectsExpr), 'Hover Mag codex card');
  assert.deepEqual(await ev("({ w: document.getElementById('whiteFrame').value, b: document.getElementById('blackFrame').value })"), initialSelection);
  assert.equal(await ev("document.getElementById('codexFrameCard').contains(document.activeElement)"), false, 'Hover must not move focus into card');

  // Move mouse smoothly from Mag across the gap into #codexFrameCard and verify both stay open.
  const cardPt = await centerOf('#codexFrameCard');
  const gapPt = await ev(`(() => {
    const tr = document.getElementById('tierRoster').getBoundingClientRect();
    const cr = document.getElementById('codexFrameCard').getBoundingClientRect();
    const x = Math.round(Math.max(cr.left + 12, Math.min(cr.right - 12, ${magPt.x})));
    const y = cr.bottom <= tr.top ? Math.round((cr.bottom + tr.top) / 2) : Math.round((tr.bottom + cr.top) / 2);
    return { x, y };
  })()`);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...gapPt });
  await wait(30);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...cardPt });
  await wait(280);
  assert.equal(await ev("!document.getElementById('codexFrameCard').hidden && document.getElementById('codexFrameCard').dataset.frame === 'mag'"), true, 'Card stays open when mouse moves from name to panel');
  assert.equal(await ev("!document.getElementById('tierRoster').hidden"), true, 'Tier list stays open when mouse moves into card');

  // Watch hidden mutations while moving Mag -> Volt -> Excalibur.
  await ev(`(() => {
    const c = document.getElementById('codexFrameCard');
    window.__cardHides = 0;
    window.__cardMo = new MutationObserver(records => { window.__cardHides += records.length; });
    window.__cardMo.observe(c, { attributes: true, attributeFilter: ['hidden'] });
  })()`);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...magPt });
  await wait(30);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...voltPt });
  await until("document.getElementById('codexFrameCard').dataset.frame === 'volt'");
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', ...excalPt });
  await until("document.getElementById('codexFrameCard').dataset.frame === 'excalibur'");
  assert.equal(await ev('window.__cardMo.disconnect(); window.__cardHides'), 0, 'Mag -> Volt -> Excalibur hover must never flicker');
  assert.equal(await ev("document.querySelectorAll('#codexFrameCard:not([hidden])').length"), 1);
  assert.equal(await ev("document.querySelectorAll('#tierFrames .tier-frame-trigger[aria-expanded=\"true\"]').length"), 1);
  assertSameRects(baseline, await ev(rectsExpr), 'Hover Mag -> Volt -> Excalibur');

  // Click hovered Excalibur -> pins with 0 hide transitions, selection still untouched.
  await ev(`(() => {
    const c = document.getElementById('codexFrameCard');
    window.__pinHides = 0;
    window.__pinMo = new MutationObserver(records => { window.__pinHides += records.length; });
    window.__pinMo.observe(c, { attributes: true, attributeFilter: ['hidden'] });
  })()`);
  await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', ...excalPt, button: 'left', clickCount: 1 });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...excalPt, button: 'left', clickCount: 1 });
  await wait(50);
  assert.equal(await ev('window.__pinMo.disconnect(); window.__pinHides'), 0);
  assert.equal(await ev("document.getElementById('codexFrameCard').dataset.pinned"), 'true');
  assert.deepEqual(await ev("({ w: document.getElementById('whiteFrame').value, b: document.getElementById('blackFrame').value })"), initialSelection);

  // Switch to Tier 2 -> closes Excalibur card immediately.
  const t2Pt = await centerOf('#rosterTiers .roster-tier:nth-of-type(2) .tier-trigger');
  await cdp('Input.dispatchMouseEvent', { type: 'mousePressed', ...t2Pt, button: 'left', clickCount: 1 });
  await cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...t2Pt, button: 'left', clickCount: 1 });
  await until("document.querySelectorAll('#tierFrames .tier-frame-trigger').length === 14");
  assert.equal(await ev("document.getElementById('codexFrameCard').hidden"), true, 'Changing tier closes previous frame card');
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
  await ev("document.querySelector('#tierRoster .overlay-close').click()");

  // Pinned card & tier close after an actual pointer click outside the complete codex.
  await ev("document.querySelectorAll('#rosterTiers .tier-trigger')[0].click(); document.querySelector('#tierFrames .tier-frame-trigger[data-frame=mag]').click()");
  assert.equal(await ev("!document.getElementById('codexFrameCard').hidden && !document.getElementById('tierRoster').hidden"),true);
  assert.equal(await ev("document.querySelector('.roster-overview').contains(document.elementFromPoint(1,1))"),false);
  await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x:1,y:1,button:'left',clickCount:1});
  await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:1,y:1,button:'left',clickCount:1});
  assert.equal(await ev("document.getElementById('codexFrameCard').hidden && document.getElementById('tierRoster').hidden"),true);
  assertSameRects(baseline,await ev(rectsExpr),'Outside click closes without layout shift');

  // --- PART 2: All 67 Warframes exact in Progression mode (even with restricted selection & Anomalies off) ---
  await ev(`(() => {
    const track = document.getElementById('playTrack');
    track.value = 'progression';
    track.dispatchEvent(new Event('change', { bubbles: true }));
    const anom = document.getElementById('allowAnomalies');
    anom.checked = false;
    anom.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await wait(60);

  const restrictedSelection = await ev("({ opts: document.querySelectorAll('#whiteFrame option').length, w: document.getElementById('whiteFrame').value, b: document.getElementById('blackFrame').value, bal: document.getElementById('profileBalance').textContent })");
  assert.equal(restrictedSelection.opts, 3, 'Progression selection must remain restricted to starters');

  const all67Result = await ev(`(async () => {
    const { FRAMES, FORMATIONS, FRAME_TIERS, anomalyFlags } = await import('./engine.mjs?v=20.0');
    const { formatPowerMeta, formatAnomalyTag, FORMATION_NOTES } = await import('./draft-overlays.mjs?v=20.0');
    const tierBtns = [...document.querySelectorAll('#rosterTiers .tier-trigger')];
    let count = 0;
    for (let t = 0; t < FRAME_TIERS.length; t++) {
      tierBtns[t].click();
      const btns = [...document.querySelectorAll('#tierFrames .tier-frame-trigger')];
      if (btns.length !== FRAME_TIERS[t].keys.length) return 'tier-count:' + t;
      for (const btn of btns) {
        const key = btn.dataset.frame;
        const f = FRAMES[key];
        btn.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
        const card = document.getElementById('codexFrameCard');
        if (card.hidden || card.dataset.frame !== key) return 'open:' + key;
        if (card.querySelector('.codex-card-title')?.textContent !== f.name) return 'name:' + key;
        if (card.querySelector('.codex-card-subtitle')?.textContent !== f.role + ' · ' + FRAME_TIERS[t].label) return 'sub:' + key;
        if (card.querySelector('.codex-card-passive')?.textContent !== f.desc) return 'passive:' + key;
        if (card.querySelectorAll('.codex-card-formation span').length !== 8) return 'form:' + key;
        if ((card.querySelector('.codex-formation-note')?.textContent || '') !== (FORMATION_NOTES[key] || '')) return 'note:' + key;
        if ((card.querySelector('.codex-anomaly-tag')?.textContent || '') !== formatAnomalyTag(key, anomalyFlags)) return 'anom:' + key;
        const spells = [...card.querySelectorAll('.codex-card-spell')];
        if (spells.length !== 3) return 'spells:' + key;
        for (let i = 0; i < 3; i++) {
          const sp = f.spells[i];
          if (spells[i].querySelector('strong')?.textContent !== sp.name) return 'spname:' + key + ':' + i;
          if (spells[i].querySelector('small')?.textContent !== sp.en) return 'spen:' + key + ':' + i;
          if (spells[i].querySelector('.codex-card-spell-meta')?.textContent !== formatPowerMeta(sp)) return 'spmeta:' + key + ':' + i;
          if (spells[i].querySelector('.codex-card-spell-desc')?.textContent !== sp.desc) return 'spdesc:' + key + ':' + i;
        }
        count++;
      }
    }
    document.querySelector('#tierRoster .overlay-close')?.click();
    return count === 67 ? '67 OK' : 'count:' + count;
  })()`);
  assert.equal(all67Result, '67 OK');
  assert.deepEqual(
    await ev("({ opts: document.querySelectorAll('#whiteFrame option').length, w: document.getElementById('whiteFrame').value, b: document.getElementById('blackFrame').value, bal: document.getElementById('profileBalance').textContent })"),
    restrictedSelection,
    'Consulting all 67 codex cards must never alter selection or progression',
  );

  // Restore Discovery + Anomalies.
  await ev(`(() => {
    const track = document.getElementById('playTrack');
    track.value = 'discovery';
    track.dispatchEvent(new Event('change', { bubbles: true }));
    const anom = document.getElementById('allowAnomalies');
    anom.checked = true;
    anom.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await wait(50);

  // --- PART 3: Keyboard focus & 2-step Escape (card first, then tier) ---
  await ev("document.activeElement?.blur(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); document.querySelectorAll('#rosterTiers .tier-trigger')[0].focus({ preventScroll: true })");
  await until("!document.getElementById('tierRoster').hidden");
  await ev("document.querySelector('#tierFrames .tier-frame-trigger[data-frame=\"mag\"]').focus({ preventScroll: true })");
  await until("!document.getElementById('codexFrameCard').hidden && document.getElementById('codexFrameCard').dataset.frame === 'mag'");
  assert.equal(await ev("document.activeElement?.dataset.frame"), 'mag', 'Focus stays on frame trigger (no focus trap)');
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  assert.equal(await ev("document.getElementById('codexFrameCard').hidden"), true, 'Escape 1 closes card');
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), false, 'Escape 1 keeps tier open');
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), true, 'Escape 2 closes tier');
  assert.equal(await ev("document.activeElement === document.querySelectorAll('#rosterTiers .tier-trigger')[0]"), true, 'Escape 2 restores focus to tier trigger');

  // --- PART 4: First & Last row of Tier 3 (24 frames) on low viewport (1280x560) + wide desktop (1680x900) ---
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 560, deviceScaleFactor: 1, mobile: false });
  await wait(80);
  await ev("document.getElementById('rosterTiers').scrollIntoView({ block: 'start' })");
  await wait(50);
  const lowStartTop = await ev("document.getElementById('start').getBoundingClientRect().top");
  await ev("document.querySelectorAll('#rosterTiers .tier-trigger')[2].click()");
  await until("document.querySelectorAll('#tierFrames .tier-frame-trigger').length === 24");

  for (const [label, idx] of [['first row', 0], ['last row', 23]]) {
    const check = await ev(`(() => {
      const btns = [...document.querySelectorAll('#tierFrames .tier-frame-trigger')];
      const b = btns[${idx}];
      const list = document.getElementById('tierFrames');
      list.scrollTop = ${idx} === 0 ? 0 : list.scrollHeight;
      const beforeStartTop = document.getElementById('start').getBoundingClientRect().top;
      b.click();
      const c = document.getElementById('codexFrameCard');
      const r = c.getBoundingClientRect();
      const closeR = c.querySelector('.codex-card-close').getBoundingClientRect();
      const body = c.querySelector('.codex-card-body');
      return {
        hidden: c.hidden,
        frame: c.dataset.frame,
        expected: b.dataset.frame,
        withinVp: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1,
        closeVisible: closeR.width >= 24 && closeR.top >= 0 && closeR.bottom <= innerHeight + 1,
        scrollable: body.scrollHeight >= body.clientHeight,
        beforeStartTop,
        afterStartTop: document.getElementById('start').getBoundingClientRect().top,
      };
    })()`);
    assert.equal(check.hidden, false, `Low viewport ${label} opens card`);
    assert.equal(check.frame, check.expected);
    assert.ok(check.withinVp, `Low viewport ${label} card stays inside viewport`);
    assert.ok(check.closeVisible, `Low viewport ${label} close button stays accessible`);
    assert.ok(check.scrollable);
    assert.ok(Math.abs(check.afterStartTop - check.beforeStartTop) < 0.5, `Low viewport ${label} must not shift #start`);
    assert.ok(Math.abs(check.afterStartTop - lowStartTop) < 0.5, `Low viewport ${label} must preserve baseline #start`);
  }
  await ev("document.querySelector('#tierRoster .overlay-close').click()");

  // --- PART 4b: Actual internal scroll clipping, and Escape from within a card ---
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 560, deviceScaleFactor: 1, mobile: false });
  await wait(80);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1, y: 1 });
  await ev("document.getElementById('rosterTiers').scrollIntoView({ block: 'center' })");
  await wait(50);
  const clippedBaseline=await ev(rectsExpr);
  const clipSelection=await ev("({w:document.getElementById('whiteFrame').value,b:document.getElementById('blackFrame').value})");
  for (const [tierIndex,count] of [[2,24],[3,21]]) {
    await ev("document.querySelectorAll('#rosterTiers .tier-trigger')["+tierIndex+"].click()");
    await until("document.querySelectorAll('#tierFrames .tier-frame-trigger').length === "+count);
    const first=await ev(`(() => {
      const list=document.getElementById('tierFrames'),button=list.querySelector('.tier-frame-trigger');
      list.scrollTop=0;
      const a=button.getBoundingClientRect(),r=list.getBoundingClientRect();
      button.click();
      return {key:button.dataset.frame,visible:a.bottom>r.top&&a.top<r.bottom,scrollable:list.scrollHeight>list.clientHeight};
    })()`);
    assert.ok(first.visible&&first.scrollable,'Small viewport must genuinely scroll inside the tier list');
    await until("!document.getElementById('codexFrameCard').hidden");
    assert.equal(await ev("document.getElementById('codexFrameCard').dataset.frame"),first.key);
    // A partially clipped row remains inspectable; focus in the detail must not be stranded on full clipping.
    await ev("document.getElementById('tierFrames').scrollTop=Math.max(1,Math.floor(document.querySelector('#tierFrames .tier-frame-trigger').getBoundingClientRect().height/2))");
    await wait(60);
    assert.equal(await ev("document.getElementById('codexFrameCard').hidden"),false,'A partially visible anchor keeps its detail');
    await ev("document.querySelector('#codexFrameCard .codex-card-close').focus({preventScroll:true})");
    assert.equal(await ev("document.getElementById('codexFrameCard').contains(document.activeElement)"),true);
    await ev("document.getElementById('tierFrames').scrollTop=document.getElementById('tierFrames').scrollHeight");
    await wait(100);
    const clipped=await ev(`(() => {
      const list=document.getElementById('tierFrames'),button=list.querySelector('.tier-frame-trigger');
      const a=button.getBoundingClientRect(),r=list.getBoundingClientRect(),card=document.getElementById('codexFrameCard');
      return {scrollTop:list.scrollTop,clipped:a.bottom<=r.top||a.top>=r.bottom,hidden:card.hidden,
        tierHidden:document.getElementById('tierRoster').hidden,expanded:button.getAttribute('aria-expanded'),frame:card.dataset.frame||null};
    })()`);
    assert.ok(clipped.scrollTop>0&&clipped.clipped,'The first trigger must be fully outside the actual scrollport');
    assert.equal(clipped.hidden,true,'Tier '+(tierIndex+1)+': a fully clipped trigger must not leave an orphaned floating card: '+JSON.stringify(clipped));
    assert.equal(clipped.tierHidden,false,'Internal scroll must not close the whole tier');
    assert.equal(clipped.expanded,'false');
    assert.equal(await ev("document.activeElement===document.querySelector('#tierRoster .overlay-close')"),true,'Clipped card returns focus to visible tier control');
    assertSameRects(clippedBaseline,await ev(rectsExpr),'Internal tier scroll '+(tierIndex+1));

    // Reopen a visible last-row frame and focus the real close control inside the card.
    const last=await ev(`(() => {
      const list=document.getElementById('tierFrames'),b=[...list.querySelectorAll('.tier-frame-trigger')].at(-1);
      const a=b.getBoundingClientRect(),r=list.getBoundingClientRect();
      b.click();
      document.querySelector('#codexFrameCard .codex-card-close').focus({preventScroll:true});
      return {key:b.dataset.frame,visible:a.bottom>r.top&&a.top<r.bottom,scrollTop:list.scrollTop,inCard:document.getElementById('codexFrameCard').contains(document.activeElement)};
    })()`);
    assert.ok(last.visible&&last.inCard);assert.equal(await ev("document.getElementById('codexFrameCard').hidden"),false);
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    assert.equal(await ev("document.getElementById('codexFrameCard').hidden"),true,'Escape from focused detail closes detail');
    assert.equal(await ev("document.getElementById('tierRoster').hidden"),false,'First Escape must retain tier');
    assert.equal(await ev("document.activeElement?.dataset.frame"),last.key,'Focus returns to visible last-row trigger');
    assert.equal(await ev("document.getElementById('tierFrames').scrollTop"),last.scrollTop,'Focus restoration must not jump internal scroll');
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
    assert.equal(await ev("document.getElementById('tierRoster').hidden"),true,'Second Escape closes tier');
    assert.equal(await ev("document.activeElement===document.querySelectorAll('#rosterTiers .tier-trigger')["+tierIndex+"]"),true);
    assert.deepEqual(await ev("({w:document.getElementById('whiteFrame').value,b:document.getElementById('blackFrame').value})"),clipSelection);
    assertSameRects(clippedBaseline,await ev(rectsExpr),'Internal scroll + Escape '+(tierIndex+1));
  }

  // Wide desktop 1680x900: confirms side placement beside #tierRoster when space exists.
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1680, height: 900, deviceScaleFactor: 1, mobile: false });
  await wait(80);
  await ev("document.getElementById('rosterTiers').scrollIntoView({ block: 'center' })");
  await wait(50);
  await ev("document.querySelectorAll('#rosterTiers .tier-trigger')[0].click()");
  await ev("document.querySelector('#tierFrames .tier-frame-trigger[data-frame=\"mag\"]').click()");
  const wideCheck = await ev(`(() => {
    const c = document.getElementById('codexFrameCard');
    const cr = c.getBoundingClientRect();
    const tr = document.getElementById('tierRoster').getBoundingClientRect();
    return {
      placement: c.dataset.placement,
      withinVp: cr.top >= 0 && cr.left >= 0 && cr.bottom <= innerHeight + 1 && cr.right <= innerWidth + 1,
      clearsTier: cr.right <= tr.left + 1 || cr.left >= tr.right - 1 || cr.bottom <= tr.top + 1 || cr.top >= tr.bottom - 1,
    };
  })()`);
  assert.ok(wideCheck.withinVp);
  assert.ok(wideCheck.clearsTier, 'Desktop card should not cover tier roster');
  await ev("document.querySelector('#tierRoster .overlay-close').click()");

  // --- PART 5: Mobile 390x844 touch tap & return to list ---
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await wait(100);
  await ev("document.getElementById('rosterTiers').scrollIntoView({ block: 'center' })");
  await wait(60);
  const mobileStartTop = await ev("document.getElementById('start').getBoundingClientRect().top");
  const mobileTierPt = await centerOf('#rosterTiers .roster-tier:nth-of-type(3) .tier-trigger');
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [mobileTierPt] });
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await until("!document.getElementById('tierRoster').hidden && document.querySelectorAll('#tierFrames .tier-frame-trigger').length === 24");

  const mobileFramePt = await centerOf('#tierFrames .tier-frame-trigger');
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [mobileFramePt] });
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await until("!document.getElementById('codexFrameCard').hidden");

  const mobileCheck = await ev(`(() => {
    const c = document.getElementById('codexFrameCard');
    const r = c.getBoundingClientRect();
    const closeR = c.querySelector('.codex-card-close').getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth > innerWidth,
      withinVp: r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1,
      closePt: { x: Math.round(closeR.left + closeR.width / 2), y: Math.round(closeR.top + closeR.height / 2) },
      startTop: document.getElementById('start').getBoundingClientRect().top,
    };
  })()`);
  assert.equal(mobileCheck.overflow, false, 'Mobile codex card must cause zero horizontal overflow');
  assert.ok(mobileCheck.withinVp, 'Mobile codex card must fit within viewport');
  assert.ok(Math.abs(mobileCheck.startTop - mobileStartTop) < 0.5, 'Mobile codex card must not shift #start');

  // Tap close button -> returns cleanly to tier list.
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [mobileCheck.closePt] });
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await until("document.getElementById('codexFrameCard').hidden");
  assert.equal(await ev("document.getElementById('tierRoster').hidden"), false, 'Mobile close returns to tier list');

  // --- PART 6: Reduced motion respected ---
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  await ev("document.querySelector('#tierFrames .tier-frame-trigger').click()");
  assert.equal(await ev("getComputedStyle(document.getElementById('codexFrameCard')).animationName"), 'none');
  await cdp('Emulation.setEmulatedMedia', { features: [] });

  assert.deepEqual(errors, []);
  console.log('PASS A14 codex frame cards E2E: 67 exact cards, real mouse Mag->Volt->Excalibur & bridge, tier switch, touch mobile, focus/Escape, first/last row, clipped internal scroll, low viewport, zero layout shift');
} finally {
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  server.close();
  await fs.rm(profile, { recursive: true, force: true }).catch(() => {});
}
