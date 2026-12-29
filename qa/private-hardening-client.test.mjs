import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createServer as createHttpServer, request as httpRequest} from 'node:http';
import {runPrivateClientModule} from './private-client-module-vm.mjs';
import vm from 'node:vm';
import {createMutationObserverHarness} from './private-dom-vm.mjs';
import {startPrivateServer} from '../server/private-server.mjs';

const wait = ms => new Promise(r => setTimeout(r, ms));

function createDomEnv({origin, initialPath = '/', initialSession = null, cookieJar = new Map(), fetchHook = null}) {
 const storage = new Map();
 if (initialSession) storage.set('void-chess.private.session.v1', JSON.stringify(initialSession));

 const {MutationObserver,notify}=createMutationObserverHarness();
 const makeClassList = () => {
  const set = new Set();
  return {
   add: c => set.add(c),
   remove: c => set.delete(c),
   contains: c => set.has(c),
   toggle: (c, force) => {
    if (force === undefined) { if (set.has(c)) { set.delete(c); return false; } set.add(c); return true; }
    if (force) { set.add(c); return true; } set.delete(c); return false;
   }
  };
 };

 const makeEl = (tag = 'div', id = '') => {
  const node = {
   tagName: tag.toUpperCase(),
   id,
   textContent: '',
   value: '',
   className: '',
   hidden: false,
   disabled: false,
   checked: false,
   dataset: {},
   children: [],
   parentElement: null,
   validity: {valid: true},
   classList: makeClassList(),
   style: {setProperty() {},removeProperty() {}},
   attributes: new Map(),
   listeners: new Map(),
   setAttribute(k, v) { this.attributes.set(k, String(v)); },
  getAttribute(k) { return this.attributes.get(k) ?? null; },
  removeAttribute(k) { this.attributes.delete(k); },
  contains(node) { for(let p=node;p;p=p.parentElement)if(p===this)return true;return false; },
  get isConnected() {return body.contains(this);},
  append(...items) {
   for(const item of items){
    if(item.parentElement)item.remove();
    item.parentElement=this;this.children.push(item);
   }
   if(items.length)notify(this,items);
  },
  prepend(...items) {
   for(const item of items){if(item.parentElement)item.remove();item.parentElement=this;}
   this.children.unshift(...items);if(items.length)notify(this,items);
  },
  remove() {
   const parent=this.parentElement;if(!parent)return;
   parent.children=parent.children.filter(item=>item!==this);this.parentElement=null;
   notify(parent,[],[this]);
  },
  replaceChildren(...items) {
   const removed=this.children;for(const item of removed)item.parentElement=null;
   this.children=[];if(removed.length)notify(this,[],removed);this.append(...items);
  },
  addEventListener(ev, fn) { this.listeners.set(ev, fn); },
   closest() { return makeEl('section'); },
   querySelector() { return null; },
   querySelectorAll() { return []; },
   getAnimations() { return []; },
   matches() { return false; },
   select() {}
  };
  return node;
 };

 const elements = new Map();
 const getEl = id => {
  if (!elements.has(id)) {
   const e = makeEl('div', id);
   if (id === 'preset') e.value = 'intro';
   if (id === 'entry') e.hidden = false;
   if (id === 'lobby' || id === 'match' || id === 'resignConfirm' || id === 'turnTransmission') e.hidden = true;
   elements.set(id, e);body.append(e);
  }
  return elements.get(id);
 };

 const body = makeEl('body');
 const location = {origin, href: origin + initialPath};
 const history = {
  replaceState(_s, _t, nextUrl) {
   location.href = new URL(nextUrl, origin).href;
  }
 };
 const sessionStorage = {
  getItem: k => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: k => storage.delete(k)
 };

 const intervals = [];
 const fetchCalls = [];

 const browserFetch = async (pathOrUrl, options = {}) => {
  const fullUrl = new URL(pathOrUrl, origin).href;
  const creds = options.credentials ?? 'same-origin';
  const headers = new Headers(options.headers || {});
  if (creds === 'same-origin' && new URL(fullUrl).origin === origin && cookieJar.size > 0) {
   headers.set('cookie', [...cookieJar.entries()].map(([k, v]) => `${k}=${v}`).join('; '));
  }
  if (options.method === 'POST') headers.set('origin', origin);
  fetchCalls.push({
   path: pathOrUrl,
   method: options.method || 'GET',
   credentials: options.credentials,
   redirect: options.redirect,
   sentCookie: headers.has('cookie')
  });
  const run = async () => {
   const res = await fetch(fullUrl, {
    method: options.method || 'GET',
    headers,
    body: options.body,
    redirect: 'manual',
    signal: options.signal
   });
   if (res.status >= 300 && res.status < 400) {
    if (options.redirect === 'manual') {
     return {type: 'opaqueredirect', status: 0, ok: false, headers: new Headers(), json: async () => { throw new SyntaxError('opaqueredirect'); }};
    }
    const loc = res.headers.get('location');
    if (loc) return fetch(new URL(loc, fullUrl).href, {headers});
   }
   return res;
  };
  return fetchHook ? fetchHook(pathOrUrl, options, run) : run();
 };

 const document = {
  body,
  getElementById: getEl,
  createElement: tag => makeEl(tag),
  createTextNode: text => ({textContent:String(text),parentElement:null,remove(){const parent=this.parentElement;if(parent){parent.children=parent.children.filter(item=>item!==this);this.parentElement=null;notify(parent,[],[this]);}}}),
  addEventListener() {}
 };
 const windowObj = {
  fetch: browserFetch,
  location,
  history,
  sessionStorage,
  document,
  confirm: () => true,
  addEventListener() {}
 };

 const context = vm.createContext({
  window: windowObj,
  document,
  MutationObserver,
  location,
  history,
  sessionStorage,
  fetch: browserFetch,
  URL,
  Headers,
  AbortSignal,
  crypto: globalThis.crypto,
  btoa: globalThis.btoa,
  Option: class Option { constructor(text, value) { this.text = text; this.value = value; this.style = {setProperty() {}}; } },
  matchMedia: () => ({matches: true}),
  confirm: () => true,
  setTimeout,
  clearTimeout,
  setInterval: fn => { intervals.push(fn); return intervals.length; },
  clearInterval: () => {},
  console
 });

 const runClient = async () => {
  await runPrivateClientModule(context);
 };

 const tick = async () => {
  for (const fn of intervals) await fn();
 };

 return {getEl, sessionStorage, location, fetchCalls, runClient, tick};
}

test('H2 client: 429 ROOM_CAPACITY clears pending, unlocks Create/Join, avoids retry loop and lets user join existing room', async () => {
 let postRoomsCount = 0;
 const app = await startPrivateServer({dbPath: ':memory:', maxRooms: 1});
 const pre = await (await fetch(app.url + '/rooms', {
  method: 'POST',
  headers: {'content-type': 'application/json'},
  body: JSON.stringify({version: 1, preset: 'intro'})
 })).json();

 const proxy = createHttpServer((req, res) => {
  if (req.method === 'POST' && req.url === '/rooms') postRoomsCount++;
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
 const origin = 'http://127.0.0.1:' + proxy.address().port;

 try {
  const env = createDomEnv({origin});
  await env.runClient();
  assert.equal(env.getEl('connection').textContent, 'Arbitre connecté');
  assert.equal(env.getEl('create').disabled, false);

  env.getEl('createForm').onsubmit({preventDefault() {}});
  await wait(80);
  // Run 3 polling ticks: must NOT retry POST /rooms!
  await env.tick();
  await env.tick();
  await env.tick();

  assert.equal(postRoomsCount, 1, `H2 client: must not retry POST /rooms on ROOM_CAPACITY (got ${postRoomsCount})`);
  assert.equal(env.sessionStorage.getItem('void-chess.private.session.v1.pending'), null, 'H2 client: pending must be cleared');
  assert.equal(env.getEl('connection').classList.contains('offline'), false, 'H2 client: must stay online on ROOM_CAPACITY');
  assert.equal(env.getEl('create').disabled, false, 'H2 client: create button must unlock');
  assert.equal(env.getEl('join').disabled, false, 'H2 client: join button must remain usable');
  assert.match(env.getEl('message').textContent, /Capacité|salon/i);

  // User can immediately join the existing room.
  env.getEl('code').value = pre.roomCode;
  env.getEl('joinForm').onsubmit({preventDefault() {}});
  await wait(80);
  assert.equal(env.getEl('lobby').hidden, false, 'H2 client: user must be able to join existing room after ROOM_CAPACITY');
 } finally {
  await new Promise(r => {proxy.close(r); proxy.closeAllConnections();});
  await app.close();
 }
});

test('H2 client: 429 ROOM_CREATE_LIMIT also clears pending and unlocks buttons without retry loop', async () => {
 let postRoomsCount = 0;
 const app = await startPrivateServer({dbPath: ':memory:', maxRooms: 4, maxRoomCreatesPerWindow: 1});
 const pre = await (await fetch(app.url + '/rooms', {
  method: 'POST',
  headers: {'content-type': 'application/json'},
  body: JSON.stringify({version: 1, preset: 'intro'})
 })).json();
 assert.match(pre.roomCode, /^[A-F0-9]{16}$/);

 const proxy = createHttpServer((req, res) => {
  if (req.method === 'POST' && req.url === '/rooms') postRoomsCount++;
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
 const origin = 'http://127.0.0.1:' + proxy.address().port;

 try {
  const env = createDomEnv({origin});
  await env.runClient();
  env.getEl('createForm').onsubmit({preventDefault() {}});
  await wait(80);
  await env.tick();
  await env.tick();
  assert.equal(postRoomsCount, 1, 'H2 client: must not retry POST /rooms on ROOM_CREATE_LIMIT');
  assert.equal(env.sessionStorage.getItem('void-chess.private.session.v1.pending'), null);
  assert.equal(env.getEl('connection').classList.contains('offline'), false);
  assert.equal(env.getEl('create').disabled, false);
  assert.equal(env.getEl('join').disabled, false);
  assert.match(env.getEl('message').textContent, /Trop de salons créés/i);
 } finally {
  await new Promise(r => {proxy.close(r); proxy.closeAllConnections();});
  await app.close();
 }
});

test('H3 client: same-origin cookies transmitted, HTML/JSON/302/502 proxy errors handled without SyntaxError and NEVER forget active seat, while genuine arbiter 401 forgets invalid seat', async () => {
 const app = await startPrivateServer({dbPath: ':memory:', maxRooms: 4});
 let gateMode = 'require-cookie';
 const proxy = createHttpServer((req, res) => {
  const hasCookie = (req.headers.cookie || '').includes('g3_gate=authorized');
  if (gateMode === '401-html') {
   res.writeHead(401, {'content-type': 'text/html; charset=utf-8'});
   res.end('<!doctype html><html><body>401 Gate expired</body></html>');
   return;
  }
  if (gateMode === '403-html') {
   res.writeHead(403, {'content-type': 'text/html; charset=utf-8'});
   res.end('<!doctype html><html><body>403 Gate denied</body></html>');
   return;
  }
  if (gateMode === '401-json-proxy') {
   // Proxy JSON 401 WITHOUT x-private-arbiter header!
   res.writeHead(401, {'content-type': 'application/json; charset=utf-8'});
   res.end(JSON.stringify({error: 'UNAUTHENTICATED'}));
   return;
  }
  if (gateMode === '302-login') {
   res.writeHead(302, {location: '/gate-login'});
   res.end();
   return;
  }
  if (gateMode === '502-html') {
   res.writeHead(502, {'content-type': 'text/html; charset=utf-8'});
   res.end('<!doctype html><html><body>502 Bad Gateway</body></html>');
   return;
  }
  if (gateMode === '404-html') {
   res.writeHead(404, {'content-type': 'text/html; charset=utf-8'});
   res.end('<!doctype html><html><body>404 Proxy Not Routed</body></html>');
   return;
  }
  if (gateMode === '200-html') {
   res.writeHead(200, {'content-type': 'text/html; charset=utf-8'});
   res.end('<!doctype html><html><body>Login form</body></html>');
   return;
  }
  if (gateMode === 'require-cookie' && !hasCookie) {
   res.writeHead(403, {'content-type': 'text/html; charset=utf-8'});
   res.end('<!doctype html><html><body>Access denied: cookie required</body></html>');
   return;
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
 const origin = 'http://127.0.0.1:' + proxy.address().port;

 try {
  // 1. Without cookie -> /roster receives 403 HTML -> clean barrier message, NO JSON SyntaxError.
  {
   const envNoCookie = createDomEnv({origin, cookieJar: new Map()});
   await envNoCookie.runClient();
   assert.equal(envNoCookie.fetchCalls[0].credentials, 'same-origin', 'H3 client: fetch must use credentials: same-origin');
   const msg = envNoCookie.getEl('message').textContent;
   assert.equal(msg.includes('Unexpected token'), false, `H3 client: must not show raw JSON SyntaxError (${msg})`);
   assert.match(msg, /Accès privé|passerelle/i);
  }

  // 2. With HttpOnly cookie -> /roster, POST /rooms (including dropped-response claim recovery),
  //    GET /rooms/:code, POST /commands all send same-origin cookie and succeed!
  const jar = new Map([['g3_gate', 'authorized']]);
  let droppedOnce = false;
  const env = createDomEnv({
   origin,
   cookieJar: jar,
   fetchHook: async (p, o, run) => {
    const res = await run();
    if (p === '/rooms' && o?.method === 'POST' && res.ok && !droppedOnce) {
     droppedOnce = true;
     throw new TypeError('offline');
    }
    return res;
   }
  });
  await env.runClient();
  assert.equal(env.getEl('connection').textContent, 'Arbitre connecté');
  assert.equal(env.fetchCalls[0].sentCookie, true, 'H3 client: cookie must be transmitted to /roster');

  // Create room with first response dropped -> pending stored -> next tick recovers via claim!
  env.getEl('createForm').onsubmit({preventDefault() {}});
  await wait(80);
  assert.equal(droppedOnce, true);
  assert.ok(env.sessionStorage.getItem('void-chess.private.session.v1.pending'), 'claim pending preserved after dropped create response');
  await env.tick();
  assert.equal(env.getEl('lobby').hidden, false, 'H3 client: claim recovery must succeed with same-origin cookie');
  const savedSession = env.sessionStorage.getItem('void-chess.private.session.v1');
  assert.ok(savedSession);

  // 3. Mid-session proxy barrier failures MUST NEVER forget the active seat!
  for (const mode of ['401-html', '403-html', '401-json-proxy', '302-login', '502-html', '404-html', '200-html']) {
   gateMode = mode;
   await env.tick();
   assert.equal(
    env.sessionStorage.getItem('void-chess.private.session.v1'),
    savedSession,
    `H3 client: proxy mode ${mode} must NEVER wipe active seat token`
   );
   assert.equal(env.getEl('lobby').hidden, false, `H3 client: proxy mode ${mode} must preserve lobby screen`);
   assert.equal(env.getEl('connection').classList.contains('offline'), true, `H3 client: proxy mode ${mode} should mark offline`);
   const msg = env.getEl('message').textContent;
   assert.equal(msg.includes('Unexpected token'), false, `H3 client: proxy mode ${mode} must not show SyntaxError (${msg})`);
  }

  // Restore cookie gate -> next tick reconnects, then verify command() under barrier 401 also preserves seat!
  gateMode = 'require-cookie';
  await env.tick();
  assert.equal(env.getEl('connection').textContent, 'Arbitre connecté');
  gateMode = '401-html';
  env.getEl('frame').value = 'mag';
  env.getEl('frame').onchange();
  await wait(80);
  assert.equal(env.sessionStorage.getItem('void-chess.private.session.v1'), savedSession, 'H3 client: command() hitting barrier 401 must preserve seat');
  assert.equal(env.getEl('connection').classList.contains('offline'), true);
  assert.match(env.getEl('message').textContent, /Accès privé|passerelle/i);

  // Restore cookie gate -> reconnect and execute SELECT_FRAME cleanly.
  gateMode = 'require-cookie';
  await env.tick();
  assert.equal(env.getEl('connection').textContent, 'Arbitre connecté');
  env.getEl('frame').value = 'mag';
  env.getEl('frame').onchange();
  await wait(80);
  assert.equal(env.getEl('frame').value, 'mag');
  assert.equal(env.getEl('ready').disabled, false);

  // 3b. Second client joins with dropped-response claim recovery + same-origin cookie!
  const parsed = JSON.parse(savedSession);
  let joinDropped = false;
  const envBlack = createDomEnv({
   origin,
   initialPath: '/?room=' + parsed.code,
   cookieJar: jar,
   fetchHook: async (p, o, run) => {
    const res = await run();
    if (p.endsWith('/join') && o?.method === 'POST' && res.ok && !joinDropped) {
     joinDropped = true;
     throw new TypeError('offline');
    }
    return res;
   }
  });
  await envBlack.runClient();
  envBlack.getEl('joinForm').onsubmit({preventDefault() {}});
  await wait(80);
  assert.equal(joinDropped, true);
  assert.ok(envBlack.sessionStorage.getItem('void-chess.private.session.v1.pending'));
  await envBlack.tick();
  assert.equal(envBlack.getEl('lobby').hidden, false, 'H3 client: join claim recovery must succeed with same-origin cookie');
  assert.equal(JSON.parse(envBlack.sessionStorage.getItem('void-chess.private.session.v1')).seat, 'b');

  // 4. Genuine arbiter 401 UNAUTHENTICATED (with x-private-arbiter: 1) MUST still forget an invalid seat!
  const envBadSeat = createDomEnv({
   origin,
   cookieJar: jar,
   initialSession: {code: parsed.code, seat: 'w', token: randomBytes(32).toString('base64url')}
  });
  await envBadSeat.runClient();
  assert.equal(envBadSeat.sessionStorage.getItem('void-chess.private.session.v1'), null, 'H3 client: genuine arbiter 401 must forget invalid seat');
  assert.equal(envBadSeat.getEl('entry').hidden, false);
  assert.match(envBadSeat.getEl('message').textContent, /siège n’est plus disponible/i);
 } finally {
  await new Promise(r => {proxy.close(r); proxy.closeAllConnections();});
  await app.close();
 }
});
