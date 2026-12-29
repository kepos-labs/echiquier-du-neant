import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {freshProfile,settleMatch,beginMatch,purchase,PROFILE_KEY} from '../public/echiquier/progression.mjs';
import {newGame} from '../public/echiquier/engine.mjs?v=20.0';
import {exportProfile} from '../public/echiquier/profile-transfer.mjs';

const root = path.resolve('public');
const wait = ms => new Promise(r => setTimeout(r, ms));
const saveScreenshots = process.env.A07_SCREENSHOTS === '1';

const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    // Historical A07/A23f export-only fixture. Authority UI has its own real-browser suite.
    if(u.pathname==='/echiquier/profile-gates.mjs'){res.setHeader('content-type','text/javascript');res.end('export const PROFILE_AUTHORITY_ENABLED=false;export const PROFILE_IMPORT_ENABLED=false;');return;}

    let p = path.resolve(root, '.' + u.pathname);
    if (!p.startsWith(root + path.sep) && p !== root) {
      res.writeHead(403);
      res.end();
      return;
    }
    if ((await fs.stat(p)).isDirectory()) p = path.join(p, 'index.html');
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
    res.setHeader('content-type', mime[path.extname(p)] || 'application/octet-stream');
    res.end(await fs.readFile(p));
  } catch {
    res.writeHead(404);
    res.end();
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'relais-shop-overlay-qa-'));
const candidates = [
  process.env.CHROME_PATH,
  process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' : null,
  process.platform === 'win32' ? 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe' : null,
  process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : null,
  process.platform === 'linux' ? '/usr/bin/google-chrome' : null,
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

const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--disable-gpu',
    '--disable-background-networking',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    '--user-data-dir=' + profile,
    '--window-size=1280,920',
    'about:blank',
  ],
  {windowsHide: true, stdio: 'ignore'}
);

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
  await new Promise((ok, fail) => {
    socket.onopen = ok;
    socket.onerror = fail;
  });

  let id = 0;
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

  const cdp = (method, params = {}) =>
    new Promise((ok, fail) => {
      const n = ++id;
      pending.set(n, [ok, fail]);
      socket.send(JSON.stringify({id: n, method, params}));
    });

  const ev = async expression => {
    const r = await cdp('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };

  async function until(expr) {
    for (let i = 0; i < 100; i++) {
      if (await ev(expr)) return;
      await wait(50);
    }
    throw Error('Timeout: ' + expr);
  }

  const screen = async fname => {
    if (!saveScreenshots) return;
    const ss = await cdp('Page.captureScreenshot', {format: 'png'});
    await fs.writeFile(path.join('qa', fname), Buffer.from(ss.data, 'base64'));
  };

  const getCardRects = () =>
    ev(`(() => {
      const cards = [...document.querySelectorAll('#shopCards .shop-card')].slice(0, 6);
      return cards.map(c => {
        const r = c.getBoundingClientRect();
        const buy = c.querySelector('.shop-buy, .shop-complete')?.getBoundingClientRect();
        return {
          id: c.dataset.frame,
          top: Math.round(r.top * 10) / 10,
          left: Math.round(r.left * 10) / 10,
          width: Math.round(r.width * 10) / 10,
          height: Math.round(r.height * 10) / 10,
          buyTop: buy ? Math.round(buy.top * 10) / 10 : null,
        };
      });
    })()`);

  const assertRectsUnchanged = (before, after, label) => {
    assert.equal(after.length, before.length, `${label}: card count changed`);
    for (let i = 0; i < before.length; i++) {
      const a = before[i];
      const b = after[i];
      assert.equal(b.id, a.id, `${label}: card order changed at ${i}`);
      assert.ok(Math.abs(b.top - a.top) <= 0.6, `${label}: ${a.id} top shifted ${a.top} -> ${b.top}`);
      assert.ok(Math.abs(b.left - a.left) <= 0.6, `${label}: ${a.id} left shifted ${a.left} -> ${b.left}`);
      assert.ok(Math.abs(b.width - a.width) <= 0.6, `${label}: ${a.id} width shifted ${a.width} -> ${b.width}`);
      assert.ok(Math.abs(b.height - a.height) <= 0.6, `${label}: ${a.id} height shifted ${a.height} -> ${b.height}`);
      if (a.buyTop !== null && b.buyTop !== null) {
        assert.ok(Math.abs(b.buyTop - a.buyTop) <= 0.6, `${label}: ${a.id} buy button shifted ${a.buyTop} -> ${b.buyTop}`);
      }
    }
  };

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Page.navigate', {url: origin + '/echiquier/'});
  await until("document.getElementById('previewW')?.textContent.includes('Attraction')");

  // Seed deterministic progression balance for purchase verification.
  await ev(`import('/echiquier/progression.mjs?v=20.0').then(m => {
    const p = m.freshProfile();
    p.balance = 500;
    localStorage.setItem(m.PROFILE_KEY, JSON.stringify(p));
  })`);
  await ev("document.getElementById('openShop').click()");
  await until("document.querySelectorAll('#shopCards .shop-card').length === 67");
  await ev("document.querySelector('.shop-card[data-frame=\"mag\"]').scrollIntoView({block:'center'})");
  await wait(80);

  // Baseline measurement helper: check current state before interactions.
  const rectsBefore = await getCardRects();
  assert.equal(rectsBefore[0].id, 'mag');
  assert.equal(rectsBefore[1].id, 'volt');
  assert.equal(rectsBefore[2].id, 'excalibur');
  // Verify 3-column desktop grid so row-1 neighbors (Mag, Volt, Excalibur) share a row and card[3] is below.
  assert.ok(Math.abs(rectsBefore[0].top - rectsBefore[1].top) <= 1, 'Mag and Volt must share row 1 on 1280px');
  assert.ok(Math.abs(rectsBefore[0].top - rectsBefore[2].top) <= 1, 'Mag and Excalibur must share row 1 on 1280px');
  assert.ok(rectsBefore[3].top > rectsBefore[0].top + rectsBefore[0].height, 'Card 4 must be on row 2');

  // Record exact DOM node identity to guarantee no full-grid rebuild/flicker on hover.
  await ev("window.__a07Cards = [...document.querySelectorAll('#shopCards .shop-card')]");

  // 1. Desktop hover on Mag opens Mag's overlay with zero reflow on Mag, Volt, Excalibur, or Row 2.
  await ev("document.querySelector('.shop-card[data-frame=\"mag\"]').dispatchEvent(new PointerEvent('pointerenter', {pointerType:'mouse', bubbles:false}))");
  await wait(50);

  const openAfterHoverMag = await ev(`(() => {
    const open = [...document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])')];
    const magCard = document.querySelector('.shop-card[data-frame="mag"]');
    const magPanel = magCard?.querySelector('.shop-detail-panel');
    const cardRect = magCard?.getBoundingClientRect();
    const panelRect = magPanel?.getBoundingClientRect();
    const buyRect = magCard?.querySelector('.shop-buy')?.getBoundingClientRect();
    return {
      count: open.length,
      ids: open.map(p => p.closest('.shop-card')?.dataset.frame),
      expanded: magCard?.querySelector('.shop-detail-trigger')?.getAttribute('aria-expanded'),
      panelText: magPanel?.textContent || '',
      panelVisible: panelRect ? panelRect.height > 80 && panelRect.width > 200 : false,
      panelBelowCard: panelRect && cardRect ? panelRect.top >= cardRect.bottom - 4 : false,
      buyUncovered: buyRect && panelRect ? panelRect.top >= buyRect.bottom - 2 : false,
      zIndex: magCard ? Number(getComputedStyle(magCard).zIndex) || 0 : 0,
    };
  })()`);
  assert.equal(openAfterHoverMag.count, 1, `Hover Mag should open 1 overlay, got: ${JSON.stringify(openAfterHoverMag)}`);
  assert.deepEqual(openAfterHoverMag.ids, ['mag']);
  assert.equal(openAfterHoverMag.expanded, 'true');
  assert.ok(openAfterHoverMag.panelVisible, 'Mag overlay panel must be visibly sized');
  assert.ok(openAfterHoverMag.panelText.includes('Attraction') && openAfterHoverMag.panelText.includes('Polarité'), 'Mag overlay must show full powers');
  assert.ok(openAfterHoverMag.panelBelowCard, 'Mag overlay should unfold below Mag card when space permits');
  assert.ok(openAfterHoverMag.buyUncovered, 'Mag overlay must not cover Mag buy button');
  assert.ok(openAfterHoverMag.zIndex > 0, 'Active card must elevate stacking context above siblings');

  const rectsDuringMag = await getCardRects();
  assertRectsUnchanged(rectsBefore, rectsDuringMag, 'Hover Mag');
  await screen('a07-shop-hover-mag.png');

  // Use real mouse hit-testing and traverse the boundary into the overlay itself.
  const hoverPoints = await ev(`(() => {
    const card = document.querySelector('.shop-card[data-frame="mag"]');
    const panel = card.querySelector('.shop-detail-panel');
    const c=card.getBoundingClientRect(), p=panel.getBoundingClientRect();
    const next=document.querySelectorAll('#shopCards .shop-card')[3].getBoundingClientRect();
    const x=(p.left+p.right)/2, y=Math.max(p.top+2,next.top+2);
    return {x, cardY:c.bottom-3, panelY:y, coversBelow:y<Math.min(p.bottom,next.bottom), hitsPanel:panel.contains(document.elementFromPoint(x,y))};
  })()`);
  assert.ok(hoverPoints.coversBelow && hoverPoints.hitsPanel,'Floating Mag overlay must physically cover the card below');
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:hoverPoints.x,y:hoverPoints.cardY});
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:hoverPoints.x,y:hoverPoints.panelY});
  await wait(50);
  assert.deepEqual(await ev("[...document.querySelectorAll('.shop-card.is-detail-open')].map(e=>e.dataset.frame)"),['mag'],'Moving mouse from card into panel must not close it');

  // 2. Desktop hover from Mag -> Volt closes Mag and opens ONLY Volt, with zero reflow and no DOM rebuild.
  const voltCenter=await ev(`(() => {const r=document.querySelector('.shop-card[data-frame="volt"]').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...voltCenter});
  await wait(50);

  const openAfterHoverVolt = await ev(`(() => {
    const open = [...document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])')];
    return {
      count: open.length,
      ids: open.map(p => p.closest('.shop-card')?.dataset.frame),
      magExpanded: document.querySelector('.shop-card[data-frame="mag"] .shop-detail-trigger')?.getAttribute('aria-expanded'),
      voltExpanded: document.querySelector('.shop-card[data-frame="volt"] .shop-detail-trigger')?.getAttribute('aria-expanded'),
      sameNodes: window.__a07Cards.every((el, idx) => el === document.querySelectorAll('#shopCards .shop-card')[idx]),
    };
  })()`);
  assert.equal(openAfterHoverVolt.count, 1, 'Hovering Volt must keep only 1 overlay open');
  assert.deepEqual(openAfterHoverVolt.ids, ['volt']);
  assert.equal(openAfterHoverVolt.magExpanded, 'false');
  assert.equal(openAfterHoverVolt.voltExpanded, 'true');
  assert.equal(openAfterHoverVolt.sameNodes, true, 'Grid cards must not be re-created on hover switch');

  const rectsDuringVolt = await getCardRects();
  assertRectsUnchanged(rectsBefore, rectsDuringVolt, 'Hover Volt');

  // Pointer leave on Volt closes hover-opened overlay.
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:0,y:0});
  await wait(50);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 0, 'Mouse leave must close hover overlay');

  // 3. Opening detail overlay does NOT block purchasing on that card (using real CDP mouse click at button coords).
  await ev("document.querySelector('.shop-card[data-frame=\"mag\"]').dispatchEvent(new PointerEvent('pointerenter', {pointerType:'mouse', bubbles:false}))");
  await wait(50);
  const buyCenter = await ev(`(() => {
    const b = document.querySelector('[data-purchase="mag:2"]');
    const r = b.getBoundingClientRect();
    const topEl = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {x: r.left + r.width / 2, y: r.top + r.height / 2, hitIsBuy: topEl === b || b.contains(topEl)};
  })()`);
  assert.equal(buyCenter.hitIsBuy, true, 'Mag buy button must be the topmost hit target while Mag overlay is open');
  await cdp('Input.dispatchMouseEvent', {type: 'mousePressed', x: buyCenter.x, y: buyCenter.y, button: 'left', clickCount: 1});
  await cdp('Input.dispatchMouseEvent', {type: 'mouseReleased', x: buyCenter.x, y: buyCenter.y, button: 'left', clickCount: 1});
  await until("document.getElementById('shopBalance').textContent === '440'");
  assert.ok(await ev("document.getElementById('shopNotice').textContent.includes('Mag') && document.querySelector('.shop-card[data-frame=\"mag\"] .shop-kit-state').textContent.includes('Kit 2/3')"));
  assert.equal(await ev("JSON.parse(localStorage.getItem('echiquier-du-neant.profile.v1')).kits.mag"), 2);

  // 4. Keyboard accessibility: focus opens, Enter/Space pins, Escape closes, close button closes & restores focus.
  await cdp('Page.bringToFront');
  await ev("document.activeElement?.blur(); document.querySelector('.shop-card[data-frame=\"mag\"] .shop-detail-trigger').focus({preventScroll:true})");
  await wait(50);
  assert.deepEqual(
    await ev("[...document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])')].map(p => p.closest('.shop-card')?.dataset.frame)"),
    ['mag'],
    'Keyboard focus on trigger must open Mag detail overlay'
  );
  // Activate with Enter to pin, verify mouse leave does not close pinned panel.
  await cdp('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13});
  await cdp('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13});
  await wait(40);
  await ev("document.querySelector('.shop-card[data-frame=\"mag\"]').dispatchEvent(new PointerEvent('pointerleave', {pointerType:'mouse', bubbles:false}))");
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 1, 'Pinned overlay must stay open on mouse leave');

  // Escape must close the open overlay.
  await cdp('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27});
  await cdp('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27});
  await wait(40);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 0, 'Escape must close open overlay');

  // Close button inside panel must close and return focus to trigger without reopening.
  await ev("document.querySelector('.shop-card[data-frame=\"volt\"] .shop-detail-trigger').click()");
  await wait(40);
  assert.deepEqual(
    await ev("[...document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])')].map(p => p.closest('.shop-card')?.dataset.frame)"),
    ['volt']
  );
  await ev("document.querySelector('.shop-card[data-frame=\"volt\"] .shop-detail-close').click()");
  await wait(40);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 0, 'Close button must close overlay');
  assert.equal(
    await ev("document.activeElement === document.querySelector('.shop-card[data-frame=\"volt\"] .shop-detail-trigger')"),
    true,
    'Close button should return focus to trigger without reopening'
  );

  // 5. Bottom-edge viewport safety: scroll to last row at 1280x720 and open last card.
  await cdp('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await ev("window.scrollTo(0, document.documentElement.scrollHeight)");
  await wait(80);
  await ev("document.querySelector('#shopCards .shop-card:last-child .shop-detail-trigger').click()");
  await wait(60);
  const bottomEdgeCheck = await ev(`(() => {
    const card = document.querySelector('#shopCards .shop-card:last-child');
    const panel = card.querySelector('.shop-detail-panel');
    const closeBtn = card.querySelector('.shop-detail-close');
    const pr = panel.getBoundingClientRect();
    const cr = closeBtn.getBoundingClientRect();
    return {
      hidden: panel.hidden,
      placement: panel.dataset.placement,
      inViewport: pr.top >= -1 && pr.bottom <= window.innerHeight + 1 && pr.left >= -1 && pr.right <= window.innerWidth + 1,
      closeReachable: cr.top >= 0 && cr.bottom <= window.innerHeight && cr.height >= 28 && cr.width >= 28,
      height: Math.round(pr.height),
    };
  })()`);
  assert.equal(bottomEdgeCheck.hidden, false);
  assert.equal(bottomEdgeCheck.inViewport, true, `Bottom-edge overlay must stay inside viewport: ${JSON.stringify(bottomEdgeCheck)}`);
  assert.equal(bottomEdgeCheck.closeReachable, true, `Bottom-edge close button must be reachable: ${JSON.stringify(bottomEdgeCheck)}`);
  await screen('a07-shop-bottom-edge.png');
  await ev("document.querySelector('#shopCards .shop-card:last-child .shop-detail-close').click()");

  // 6. Touch / Mobile (390x844): explicit tap only, zero hover open, zero horizontal overflow, zero reflow.
  await cdp('Input.dispatchMouseEvent', {type:'mouseMoved', x:0, y:0});
  await cdp('Emulation.setTouchEmulationEnabled', {enabled:true, maxTouchPoints:1});
  await cdp('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
  await ev("document.querySelector('.shop-card[data-frame=\"mag\"]').scrollIntoView({block:'center'})");
  await wait(80);

  const mobileRectsBefore = await getCardRects();
  // Touch pointerenter must NOT open overlay.
  await ev("document.querySelector('.shop-card[data-frame=\"mag\"]').dispatchEvent(new PointerEvent('pointerenter', {pointerType:'touch', bubbles:false}))");
  await wait(40);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 0, 'Touch pointerenter must NOT open overlay');

  // Tap on card title (not trigger) must NOT open overlay.
  await ev(`(() => {
    const title = document.querySelector('.shop-card[data-frame="mag"] .shop-card-title');
    title.dispatchEvent(new PointerEvent('pointerdown', {pointerType:'touch', bubbles:true}));
    title.click();
  })()`);
  await wait(40);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 0, 'Touch tap outside trigger must NOT open overlay');

  // Explicit real touch tap on Mag trigger opens without moving other cards.
  const magTap=await ev(`(() => {const r=document.querySelector('.shop-card[data-frame="mag"] .shop-detail-trigger').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()`);
  await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[magTap]});
  await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await wait(60);

  const mobileOpenCheck = await ev(`(() => {
    const open = [...document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])')];
    const panel = open[0];
    const pr = panel?.getBoundingClientRect();
    return {
      count: open.length,
      id: panel?.closest('.shop-card')?.dataset.frame,
      noHorizOverflow: document.documentElement.scrollWidth <= window.innerWidth,
      inViewport: pr ? pr.left >= -1 && pr.right <= window.innerWidth + 1 && pr.top >= -1 && pr.bottom <= window.innerHeight + 1 : false,
    };
  })()`);
  assert.equal(mobileOpenCheck.count, 1);
  assert.equal(mobileOpenCheck.id, 'mag');
  assert.equal(mobileOpenCheck.noHorizOverflow, true, 'Mobile overlay must not cause horizontal overflow');
  assert.equal(mobileOpenCheck.inViewport, true, `Mobile overlay must stay in viewport: ${JSON.stringify(mobileOpenCheck)}`);
  assertRectsUnchanged(mobileRectsBefore, await getCardRects(), 'Mobile tap Mag');
  await screen('a07-shop-mobile-open.png');

  // Explicit tap on Volt's trigger closes Mag and opens ONLY Volt.
  await ev(`(() => {
    const btn = document.querySelector('.shop-card[data-frame="volt"] .shop-detail-trigger');
    btn.scrollIntoView({block:'center'});
    btn.dispatchEvent(new PointerEvent('pointerdown', {pointerType:'touch', bubbles:true}));
    btn.click();
  })()`);
  await wait(50);
  assert.deepEqual(
    await ev("[...document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])')].map(p => p.closest('.shop-card')?.dataset.frame)"),
    ['volt'],
    'Mobile tap on Volt must close Mag and open only Volt'
  );
  // Tap trigger again closes Volt.
  await ev(`(() => {
    const btn = document.querySelector('.shop-card[data-frame="volt"] .shop-detail-trigger');
    btn.dispatchEvent(new PointerEvent('pointerdown', {pointerType:'touch', bubbles:true}));
    btn.click();
  })()`);
  await wait(40);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 0, 'Second tap on trigger must close overlay');

  // 7. Filters & search reset stale overlays cleanly and keep overlay working.
  await cdp('Emulation.setTouchEmulationEnabled', {enabled:false});
  await wait(650); // The product intentionally suppresses compatibility mouse events after touch.
  await cdp('Emulation.setDeviceMetricsOverride', {width: 1280, height: 920, deviceScaleFactor: 1, mobile: false});
  await ev("document.querySelector('.shop-card[data-frame=\"mag\"] .shop-detail-trigger').click()");
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 1);

  await ev("(() => { const s = document.getElementById('shopTier'); s.value = '1'; s.dispatchEvent(new Event('change', {bubbles:true})); })()");
  await wait(40);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-card').length"), 3);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 0, 'Tier filter must clear open overlay');

  const tier1Before = await getCardRects();
  const tier1ScrollBefore = await ev("({y:scrollY,height:document.documentElement.scrollHeight})");
  await ev("document.querySelector('.shop-card[data-frame=\"excalibur\"]').dispatchEvent(new PointerEvent('pointerenter', {pointerType:'mouse', bubbles:false}))");
  await wait(40);
  assert.deepEqual(
    await ev("[...document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])')].map(p => p.closest('.shop-card')?.dataset.frame)"),
    ['excalibur']
  );
  assertRectsUnchanged(tier1Before, await getCardRects(), 'Filtered tier 1 hover Excalibur');
  assert.deepEqual(await ev("({y:scrollY,height:document.documentElement.scrollHeight})"), tier1ScrollBefore, 'Filtered last row overlay must not shift viewport or extend document');

  await ev("(() => { const q = document.getElementById('shopSearch'); q.value = 'Mag'; q.dispatchEvent(new Event('input', {bubbles:true})); })()");
  await wait(40);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-card').length"), 1);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 0);

  await ev("(() => { const q = document.getElementById('shopSearch'); q.value = ''; q.dispatchEvent(new Event('input', {bubbles:true})); const s = document.getElementById('shopTier'); s.value = 'all'; s.dispatchEvent(new Event('change', {bubbles:true})); })()");
  await ev("document.getElementById('shopOwned').click()");
  await wait(40);
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-card').length"), 3);
  await ev("document.querySelector('.shop-card[data-frame=\"mag\"] .shop-detail-trigger').click()");
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 1);

  // Closing shop clears overlay cleanly.
  await ev("document.getElementById('closeShop').click()");
  await ev("document.getElementById('openShop').click()");
  assert.equal(await ev("document.querySelectorAll('#shopCards .shop-detail-panel:not([hidden])').length"), 0, 'Re-opening shop must start with no open overlay');

  // A23f release containment: genuine generated profile, actual local download, no import binding.
  let incoming=freshProfile();
  const g=newGame('mag','volt','7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',{kitLevels:{w:1,b:1}});
  incoming=settleMatch(incoming,beginMatch(incoming,'mag',{id:'browser-win'}),g,'finished','2026-12-28');
  incoming=purchase(incoming,'mag',2,'2026-12-28');
  const valid=exportProfile({getItem:()=>JSON.stringify(incoming)});
  const backupDir=path.join(profile,'qa-downloads');await fs.mkdir(backupDir);
  await cdp('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:backupDir});
  const old=JSON.stringify(incoming);
  await ev('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+','+JSON.stringify(old)+')');
  await ev("document.getElementById('closeShop').click();document.getElementById('openShop').click()");
  assert.ok(await ev("document.getElementById('profileImportUnavailable').disabled&&!document.getElementById('profileImportFile')&&!document.getElementById('profileImportDialog')&&document.getElementById('profileImportAvailability').textContent.includes('sécurisation')"));
  // Instrument actual writes, then attempt click, forced DOM dispatch and injection of old input/dialog IDs.
  await ev("window.profileWrites=0;window.originalSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==="+JSON.stringify(PROFILE_KEY)+")window.profileWrites++;return window.originalSetItem.call(this,k,v)}");
  await ev("(async()=>{const btn=document.getElementById('profileImportUnavailable');btn.click();btn.disabled=false;btn.click();btn.disabled=true;const input=document.createElement('input');input.type='file';input.id='profileImportFile';document.body.append(input);const dt=new DataTransfer();dt.items.add(new File(["+JSON.stringify(valid)+"],'profile.json',{type:'application/json'}));input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));const dialog=document.createElement('dialog');dialog.id='profileImportDialog';dialog.returnValue='replace';document.body.append(dialog);dialog.dispatchEvent(new Event('close'));await new Promise(r=>setTimeout(r,100));input.remove();dialog.remove();})()");
  assert.equal(await ev("window.profileWrites"),0);
  assert.equal(await ev('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),old);
  await ev("document.getElementById('profileExport').click()");
  const backup=path.join(backupDir,'echiquier-profil-v1.json');
  for(let i=0;i<100;i++){try{await fs.access(backup);break;}catch{await wait(50);}}
  assert.deepEqual(JSON.parse(await fs.readFile(backup,'utf8')).profile,incoming);
  assert.equal(await ev("window.profileWrites"),0);
  // Mobile and corrupt profile: raw export remains byte-exact and non-mutating.
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await ev("Storage.prototype.setItem=window.originalSetItem;localStorage.setItem("+JSON.stringify(PROFILE_KEY)+",'broken-json');window.profileWrites=0;Storage.prototype.setItem=function(k,v){if(k==="+JSON.stringify(PROFILE_KEY)+")window.profileWrites++;return window.originalSetItem.call(this,k,v)}");
  await ev("document.getElementById('closeShop').click();document.getElementById('openShop').click()");
  assert.ok(await ev("document.getElementById('profileImportUnavailable').disabled&&document.getElementById('profileImportAvailability').getBoundingClientRect().width<=innerWidth"));
  await ev("document.getElementById('profileExport').click()");
  const rawBackup=path.join(backupDir,'echiquier-profil-brut.txt');
  for(let i=0;i<100;i++){try{await fs.access(rawBackup);break;}catch{await wait(50);}}
  assert.equal(await fs.readFile(rawBackup,'utf8'),'broken-json');
  assert.equal(await ev("window.profileWrites"),0);
  assert.equal(await ev('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),'broken-json');
  await ev("Storage.prototype.setItem=window.originalSetItem");
  console.log('PASS A23f A19 release export and raw backup; import absent even after DOM injection; zero profile writes');
  assert.deepEqual(errors, [], 'No uncaught runtime errors');
  console.log('PASS A07 shop overlay geometry, hover, tap, keyboard, viewport safety, filters and purchase');
} finally {
  socket?.close();
  chrome.kill();
  server.close();
  await fs.rm(profile, {recursive: true, force: true}).catch(() => {});
}
