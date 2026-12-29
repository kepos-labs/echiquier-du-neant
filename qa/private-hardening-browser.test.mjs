import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createServer as createHttpServer, request as httpRequest} from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {startPrivateServer} from '../server/private-server.mjs';
import {privateArtCatalogPath} from '../public/echiquier/art-catalog.mjs';

const wait = ms => new Promise(r => setTimeout(r, ms));
const base = await fs.mkdtemp(path.join(os.tmpdir(), 'void-hardening-browser-'));
const chromePath = process.env.CHROME_PATH || (process.platform === 'win32'
 ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
 : '/usr/bin/google-chrome');

const browsers = [];
const apps = [];
const proxies = [];

async function openBrowser(label) {
 const profile = path.join(base, label);
 await fs.mkdir(profile);
 const child = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--disable-background-networking',
  '--no-first-run',
  '--no-default-browser-check',
  '--remote-debugging-port=0',
  '--user-data-dir=' + profile,
  '--window-size=1280,900',
  'about:blank'
 ], {windowsHide: true, stdio: 'ignore'});
 let port;
 for (let i = 0; i < 80; i++) {
  try {
   port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
   break;
  } catch {
   await wait(100);
  }
 }
 assert.ok(port, 'Chrome DevToolsActivePort unavailable');
 const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
 const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
 await new Promise((ok, fail) => {ws.onopen = ok; ws.onerror = fail;});
 let serial = 0;
 const pending = new Map();
 const errors = [];
 ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
   const [ok, fail] = pending.get(m.id);
   pending.delete(m.id);
   m.error ? fail(Error(JSON.stringify(m.error))) : ok(m.result);
  } else if (m.method === 'Runtime.exceptionThrown') {
   errors.push(m.params.exceptionDetails.text);
  }
 };
 const cdp = (method, params = {}) => new Promise((ok, fail) => {
  const id = ++serial;
  pending.set(id, [ok, fail]);
  ws.send(JSON.stringify({id, method, params}));
 });
 const ev = async expression => {
  const r = await cdp('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
  if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
 };
 const until = async (expr, maxTicks = 120) => {
  for (let i = 0; i < maxTicks; i++) {
   if (await ev(expr)) return;
   await wait(75);
  }
  const diag = await ev(`({conn:document.getElementById('connection')?.textContent,msg:document.getElementById('message')?.textContent,entry:!document.getElementById('entry')?.hidden,lobby:!document.getElementById('lobby')?.hidden,createDis:document.getElementById('create')?.disabled,joinDis:document.getElementById('join')?.disabled,session:sessionStorage.getItem('void-chess.private.session.v1'),pending:sessionStorage.getItem('void-chess.private.session.v1.pending')})`);
  throw Error(`${label} timeout waiting for ${expr} :: state=${JSON.stringify(diag)}`);
 };
 const click = id => ev('document.getElementById(' + JSON.stringify(id) + ').click()');
 const nav = url => cdp('Page.navigate', {url});
 browsers.push({ws, child});
 await cdp('Page.enable');
 await cdp('Runtime.enable');
 return {cdp, ev, until, click, nav, errors};
}

try {
 // =========================================================================
 // H2 Client UI: 429 ROOM_CAPACITY must NOT lock Create/Join buttons or
 // spin in a 5-minute retry loop, and user must still be able to join.
 // =========================================================================
 {
  let postRoomHits = 0;
  const app = await startPrivateServer({dbPath: ':memory:', maxRooms: 1});
  apps.push(app);
  // Occupy the single active room slot.
  const pre = await (await fetch(app.url + '/rooms', {
   method: 'POST',
   headers: {'content-type': 'application/json'},
   body: JSON.stringify({version: 1, preset: 'intro'})
  })).json();
  assert.match(pre.roomCode, /^[A-F0-9]{16}$/);

  const proxy = createHttpServer((req, res) => {
   if (req.method === 'POST' && req.url === '/rooms') postRoomHits++;
   const u = new URL(app.url);
   const upstream = httpRequest({
    hostname: u.hostname,
    port: u.port,
    path: req.url,
    method: req.method,
    headers: {...req.headers, host: u.host, ...(req.headers.origin ? {origin: app.url} : {})}
   }, incoming => {
    res.writeHead(incoming.statusCode, incoming.headers);
    incoming.pipe(res);
   });
   upstream.on('error', () => {res.writeHead(502); res.end();});
   req.pipe(upstream);
  });
  await new Promise(r => proxy.listen(0, '127.0.0.1', r));
  proxies.push(proxy);
  const url = 'http://127.0.0.1:' + proxy.address().port;

  const page = await openBrowser('h2-capacity');
  await page.nav(url);
  await page.until("document.getElementById('connection').textContent==='Arbitre connecté'&&!document.getElementById('create').disabled");
  await page.click('create');
  await page.until("document.getElementById('message').textContent.length>0");
  // Wait > 2 polling cycles (2.8s) to prove there is NO retry loop.
  await wait(2800);
  assert.equal(postRoomHits, 1, `H2 UI: expected exactly 1 POST /rooms on ROOM_CAPACITY, got ${postRoomHits}`);
  const stateAfterCap = await page.ev(`({
   conn: document.getElementById('connection').textContent,
   offline: document.getElementById('connection').classList.contains('offline'),
   msg: document.getElementById('message').textContent,
   createDisabled: document.getElementById('create').disabled,
   joinDisabled: document.getElementById('join').disabled,
   pending: sessionStorage.getItem('void-chess.private.session.v1.pending')
  })`);
  assert.equal(stateAfterCap.offline, false, 'H2 UI: ROOM_CAPACITY must not mark arbiter offline');
  assert.equal(stateAfterCap.createDisabled, false, 'H2 UI: create button must unlock after ROOM_CAPACITY');
  assert.equal(stateAfterCap.joinDisabled, false, 'H2 UI: join button must remain usable after ROOM_CAPACITY');
  assert.equal(stateAfterCap.pending, null, 'H2 UI: pending claim must be cleared on ROOM_CAPACITY');
  assert.match(stateAfterCap.msg, /Capacité|salon/i);

  // Prove the user can immediately join the existing room!
  await page.ev(`(()=>{const i=document.getElementById('code');i.value=${JSON.stringify(pre.roomCode)};i.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await page.click('join');
  await page.until("!document.getElementById('lobby').hidden");
  assert.deepEqual(page.errors, []);
 }

 // =========================================================================
 // H3 Client UI: Same-origin HttpOnly cookie gate, HTML/JSON barrier errors
 // handled cleanly without SyntaxError, and active seat NEVER forgotten on
 // proxy 401/403/302/502 — while genuine arbiter 401 still forgets seat.
 // =========================================================================
 {
  const app = await startPrivateServer({dbPath: ':memory:', maxRooms: 4});
  apps.push(app);
  let gateMode = 'require-cookie'; // 'require-cookie' | '401-html' | '403-html' | '401-json' | '302-login' | '502-html'
  const apiCookieLog = [];
  let barrierHits = 0;

  const proxy = createHttpServer((req, res) => {
   if (req.url === '/gate-login') {
    res.writeHead(302, {
     'set-cookie': 'g3_gate=authorized; HttpOnly; SameSite=Lax; Path=/',
     location: '/',
     'cache-control': 'no-store'
    });
    res.end();
    return;
   }
   const isStatic = req.url === '/' || req.url.startsWith('/?room=') || req.url === '/private.css' || req.url === '/private-client.mjs' || req.url === privateArtCatalogPath;
   const hasCookie = (req.headers.cookie || '').includes('g3_gate=authorized');
   if (!isStatic) {
    apiCookieLog.push({method: req.method, url: req.url, hasCookie, mode: gateMode});
    if (gateMode === '401-html') {
     barrierHits++;
     res.writeHead(401, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'});
     res.end('<!doctype html><html><body>401 Gate session expired</body></html>');
     return;
    }
    if (gateMode === '403-html') {
     barrierHits++;
     res.writeHead(403, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'});
     res.end('<!doctype html><html><body>403 Gate denied</body></html>');
     return;
    }
    if (gateMode === '401-json') {
     barrierHits++;
     // Proxy JSON 401 mimicking arbiter error name, but WITHOUT x-private-arbiter header!
     res.writeHead(401, {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'});
     res.end(JSON.stringify({error: 'UNAUTHENTICATED'}));
     return;
    }
    if (gateMode === '302-login') {
     barrierHits++;
     res.writeHead(302, {location: '/gate-login', 'cache-control': 'no-store'});
     res.end();
     return;
    }
    if (gateMode === '502-html') {
     barrierHits++;
     res.writeHead(502, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'});
     res.end('<!doctype html><html><body>502 Bad Gateway</body></html>');
     return;
    }
    if (gateMode === 'require-cookie' && !hasCookie) {
     barrierHits++;
     res.writeHead(403, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'});
     res.end('<!doctype html><html><body>Access denied: cookie required</body></html>');
     return;
    }
   }
   const u = new URL(app.url);
   const upstream = httpRequest({
    hostname: u.hostname,
    port: u.port,
    path: req.url,
    method: req.method,
    headers: {...req.headers, host: u.host, ...(req.headers.origin ? {origin: app.url} : {})}
   }, incoming => {
    res.writeHead(incoming.statusCode, incoming.headers);
    incoming.pipe(res);
   });
   upstream.on('error', () => {res.writeHead(502, {'content-type': 'text/html'}); res.end('<h1>502</h1>');});
   req.pipe(upstream);
  });
  await new Promise(r => proxy.listen(0, '127.0.0.1', r));
  proxies.push(proxy);
  const proxyUrl = 'http://127.0.0.1:' + proxy.address().port;

  const page = await openBrowser('h3-cookie-gate');

  // 3B-1: Visit without cookie -> /roster gets 403 HTML -> clean error message, no JSON SyntaxError.
  await page.nav(proxyUrl);
  await page.until("document.getElementById('message').textContent.length>0");
  const blockedMsg = await page.ev("document.getElementById('message').textContent");
  assert.equal(blockedMsg.includes('Unexpected token'), false, 'H3 UI: must never display raw JSON SyntaxError on HTML proxy response');
  assert.equal(blockedMsg.includes('JSON'), false, 'H3 UI: 403 HTML barrier should show access barrier message');
  assert.match(blockedMsg, /Accès privé|passerelle/i);

  // 3B-2: Acquire HttpOnly cookie via /gate-login -> same-origin fetch must send cookie on /roster, /rooms, /rooms/:code!
  apiCookieLog.length = 0;
  await page.nav(proxyUrl + '/gate-login');
  await page.until("document.getElementById('connection').textContent==='Arbitre connecté'&&!document.getElementById('create').disabled");
  assert.ok(apiCookieLog.some(e => e.url === '/roster' && e.hasCookie), 'H3 UI: /roster must transmit same-origin HttpOnly cookie');

  // Also verify creation claim-recovery works with same-origin cookie!
  await page.ev(`(()=>{const original=window.fetch;window.fetch=async(u,o)=>{const r=await original(u,o);if(u==='/rooms'&&o?.method==='POST'&&r.ok){window.createDropped=true;throw new TypeError('offline');}return r;};})()`);
  await page.click('create');
  await page.until('window.createDropped===true');
  await page.cdp('Page.reload', {ignoreCache: true});
  await page.until("!document.getElementById('lobby').hidden");
  assert.ok(apiCookieLog.some(e => e.url === '/rooms' && e.method === 'POST' && e.hasCookie), 'H3 UI: POST /rooms must transmit same-origin cookie');

  const savedSessionBefore = await page.ev("sessionStorage.getItem('void-chess.private.session.v1')");
  assert.ok(savedSessionBefore, 'Session must be persisted');
  const parsedBefore = JSON.parse(savedSessionBefore);

  // 3B-3: Simulate every barrier / proxy failure while seated in lobby — seat MUST NEVER be forgotten!
  for (const mode of ['401-html', '403-html', '401-json', '302-login', '502-html']) {
   barrierHits = 0;
   gateMode = mode;
   const deadline = Date.now() + 4000;
   while (barrierHits < 1 && Date.now() < deadline) await wait(100);
   assert.ok(barrierHits >= 1, `Expected poll to hit proxy mode ${mode}`);
   await wait(200);
   const snap = await page.ev(`({
    session: sessionStorage.getItem('void-chess.private.session.v1'),
    lobbyHidden: document.getElementById('lobby').hidden,
    offline: document.getElementById('connection').classList.contains('offline'),
    msg: document.getElementById('message').textContent
   })`);
   assert.equal(snap.session, savedSessionBefore, `H3 UI: proxy mode ${mode} must NEVER erase seat token!`);
   assert.equal(snap.lobbyHidden, false, `H3 UI: proxy mode ${mode} must keep user in lobby view`);
   assert.equal(snap.offline, true, `H3 UI: proxy mode ${mode} must indicate offline/barrier state`);
   assert.equal(snap.msg.includes('Unexpected token'), false, `H3 UI: proxy mode ${mode} must not show JSON SyntaxError`);
  }

  // Restore cookie gate -> polling must reconnect automatically and seat still works!
  gateMode = 'require-cookie';
  await page.until("document.getElementById('connection').textContent==='Arbitre connecté'");
  assert.equal(await page.ev("sessionStorage.getItem('void-chess.private.session.v1')"), savedSessionBefore);
  // Submit a real command (SELECT_FRAME) to prove seat is 100% functional after barrier outage.
  await page.ev(`(()=>{const e=document.getElementById('frame');e.value='mag';e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
  await page.until("document.getElementById('frame').value==='mag'&&!document.getElementById('ready').disabled");
  assert.ok(apiCookieLog.some(e => e.url.endsWith('/commands') && e.hasCookie), 'H3 UI: POST /commands must transmit same-origin cookie');

  // 3B-4: Genuine arbiter 401 UNAUTHENTICATED (with x-private-arbiter: 1) MUST still forget an invalid seat.
  const badToken = randomBytes(32).toString('base64url');
  assert.notEqual(badToken, parsedBefore.token);
  await page.ev(`sessionStorage.setItem('void-chess.private.session.v1', JSON.stringify({code:${JSON.stringify(parsedBefore.code)},seat:'w',token:${JSON.stringify(badToken)}}))`);
  await page.cdp('Page.reload', {ignoreCache: true});
  await page.until("sessionStorage.getItem('void-chess.private.session.v1')===null&&!document.getElementById('entry').hidden");
  const seatLostMsg = await page.ev("document.getElementById('message').textContent");
  assert.match(seatLostMsg, /siège n’est plus disponible/i);
  assert.deepEqual(page.errors, []);
 }

 console.log('PASS H2 & H3 Chrome headless: ROOM_CAPACITY non-locking, same-origin HttpOnly cookie gate, HTML/JSON/302/502 barrier errors never lose seat, genuine arbiter 401 forgets invalid seat');
} finally {
 for (const {ws, child} of browsers) {
  try {ws.close();} catch {}
  try {child.kill();} catch {}
 }
 for (const p of proxies) {
  await new Promise(r => {p.close(r); p.closeAllConnections();});
 }
 for (const a of apps) {
  try {await a.close();} catch {}
 }
 assert.equal(path.dirname(path.resolve(base)), path.resolve(os.tmpdir()));
 assert.ok(path.basename(base).startsWith('void-hardening-browser-'));
 await wait(300);
 try {await fs.rm(base, {recursive: true, force: true});} catch {}
}
