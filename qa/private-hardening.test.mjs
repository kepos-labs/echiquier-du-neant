import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes, randomUUID, generateKeyPairSync, sign as cryptoSign} from 'node:crypto';
import {createServer as createHttpsServer, request as httpsRequest} from 'node:https';
import {request as httpRequest} from 'node:http';
import {mkdtemp, rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {startPrivateServer} from '../server/private-server.mjs';

function makeLocalTlsCert() {
 const {privateKey, publicKey} = generateKeyPairSync('ec', {namedCurve: 'P-256'});
 const len = n => n < 128 ? Buffer.from([n]) : n < 256 ? Buffer.from([0x81, n]) : Buffer.from([0x82, n >> 8, n & 255]);
 const tlv = (tag, body) => Buffer.concat([Buffer.from([tag]), len(body.length), body]);
 const seq = (...parts) => tlv(0x30, Buffer.concat(parts));
 const set = (...parts) => tlv(0x31, Buffer.concat(parts));
 const oid = bytes => tlv(0x06, Buffer.from(bytes));
 const utc = d => tlv(0x17, Buffer.from(d.toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z', 'ascii'));
 const serial = Buffer.concat([Buffer.from([0x01]), randomBytes(7)]);
 const alg = seq(oid([0x2a, 0x86, 0x48, 0xce, 0x3d, 0x04, 0x03, 0x02])); // ecdsa-with-SHA256
 const name = seq(set(seq(oid([0x55, 0x04, 0x03]), tlv(0x0c, Buffer.from('localhost', 'utf8')))));
 const spki = publicKey.export({type: 'spki', format: 'der'});
 const nowMs = Date.now();
 const basicConstraints = seq(oid([0x55, 0x1d, 0x13]), Buffer.from([0x01, 0x01, 0xff]), tlv(0x04, seq(Buffer.from([0x01, 0x01, 0xff]))));
 const sanVal = seq(tlv(0x82, Buffer.from('localhost', 'ascii')), tlv(0x87, Buffer.from([127, 0, 0, 1])));
 const sanExt = seq(oid([0x55, 0x1d, 0x11]), tlv(0x04, sanVal));
 const exts = tlv(0xa3, seq(basicConstraints, sanExt));
 const tbs = seq(
  tlv(0xa0, tlv(0x02, Buffer.from([0x02]))),
  tlv(0x02, serial),
  alg,
  name,
  seq(utc(new Date(nowMs - 3600_000)), utc(new Date(nowMs + 86400_000))),
  name,
  spki,
  exts
 );
 const sig = cryptoSign('sha256', tbs, privateKey);
 const der = seq(tbs, alg, tlv(0x03, Buffer.concat([Buffer.from([0x00]), sig])));
 const cert = `-----BEGIN CERTIFICATE-----\n${der.toString('base64').match(/.{1,64}/g).join('\n')}\n-----END CERTIFICATE-----\n`;
 const key = privateKey.export({type: 'pkcs8', format: 'pem'});
 return {cert, key};
}

const proxyToken = randomBytes(32).toString('base64url');

function makeCmd(state, type, payload = {}) {
 return {version: 1, actionId: randomUUID(), expectedVersion: state.roomVersion, type, ...payload};
}

async function jsonReq(baseUrl, method, route, {body, token, headers = {}} = {}) {
 const res = await fetch(baseUrl + route, {
  method,
  headers: {
   ...(body === undefined ? {} : {'content-type': 'application/json'}),
   ...(token ? {authorization: 'Bearer ' + token} : {}),
   ...headers
  },
  ...(body === undefined ? {} : {body: JSON.stringify(body)})
 });
 const ct = (res.headers.get('content-type') || '').split(';', 1)[0].trim().toLowerCase();
 const parsed = ct === 'application/json' ? await res.json() : await res.text();
 return {status: res.status, headers: res.headers, body: parsed};
}

async function createAndFinishRoom(baseUrl, headers, endBy = 'resign') {
 const created = await jsonReq(baseUrl, 'POST', '/rooms', {body: {version: 1, preset: 'intro'}, headers});
 assert.equal(created.status, 201, `create failed: ${created.status} ${JSON.stringify(created.body)}`);
 const roomCode = created.body.roomCode;
 const wt = created.body.seatToken;
 const joined = await jsonReq(baseUrl, 'POST', `/rooms/${roomCode}/join`, {body: {version: 1}, headers});
 assert.equal(joined.status, 201, `join failed: ${joined.status} ${JSON.stringify(joined.body)}`);
 const bt = joined.body.seatToken;
 let st = joined.body.state;
 const send = async (side, type, extra = {}) => {
  const r = await jsonReq(baseUrl, 'POST', `/rooms/${roomCode}/commands`, {
   body: makeCmd(st, type, extra),
   token: side === 'w' ? wt : bt,
   headers
  });
  assert.equal(r.status, 200, `${type} failed: ${r.status} ${JSON.stringify(r.body)}`);
  st = r.body;
  return st;
 };
 await send('w', 'SELECT_FRAME', {frame: 'mag'});
 await send('b', 'SELECT_FRAME', {frame: 'volt'});
 await send('w', 'SET_READY', {ready: true});
 await send('b', 'SET_READY', {ready: true});
 assert.equal(st.status, 'playing');
 if (endBy === 'draw') {
  await send('w', 'OFFER_DRAW');
  await send('b', 'RESPOND_DRAW', {accept: true});
 } else {
  await send('w', 'RESIGN');
 }
 assert.equal(st.status, 'finished');
 return {roomCode, wt, bt, state: st};
}

test('H1: rate limit counts only admitted requests toward global quota, normalizes IPv4-mapped and canonical IPv6 /64', async () => {
 let t = 60_000;
 const origin = 'https://hardening.test';
 const app = await startPrivateServer({
  dbPath: ':memory:',
  now: () => t,
  publicOrigin: origin,
  proxyToken,
  maxRequestsPerMinute: 3,
  maxGlobalRequestsPerMinute: 5
 });
 try {
  const hit = ip => jsonReq(app.url, 'GET', '/roster', {
   headers: {'x-private-proxy-token': proxyToken, 'x-private-client-ip': ip}
  });

  // 1A: Client A uses its 3 admitted requests, then sends 10 rejected 429s.
  // Rejected requests must NOT consume global slots.
  assert.equal((await hit('198.51.100.10')).status, 200);
  assert.equal((await hit('198.51.100.10')).status, 200);
  assert.equal((await hit('198.51.100.10')).status, 200);
  for (let i = 0; i < 10; i++) {
   assert.equal((await hit('198.51.100.10')).status, 429);
  }
  // Client B must still get 2 admitted requests (total admitted: 3 + 2 = 5).
  assert.equal((await hit('203.0.113.42')).status, 200, 'H1: rejected requests from IP A must not starve IP B');
  assert.equal((await hit('203.0.113.42')).status, 200, 'H1: 5th global admitted request should succeed');
  // 6th global admitted request must now be rejected.
  assert.equal((await hit('203.0.113.43')).status, 429, 'H1: global limit must still enforce after 5 admitted requests');

  // Next minute resets cleanly.
  t += 60_000;

  // 1B: IPv4-mapped IPv6 variants share the exact same bucket as plain IPv4.
  assert.equal((await hit('198.51.100.20')).status, 200);
  assert.equal((await hit('::ffff:198.51.100.20')).status, 200);
  assert.equal((await hit('0:0:0:0:0:FFFF:c633:6414')).status, 200);
  assert.equal((await hit('::FFFF:198.51.100.20')).status, 429, 'H1: IPv4-mapped IPv6 must share bucket with IPv4');
  assert.equal((await hit('198.51.100.20')).status, 429, 'H1: plain IPv4 must see quota consumed by mapped IPv6');

  // Next minute: IPv6 /64 canonical bucketing & 1024-entry table exhaustion immunity.
  t += 60_000;
  for (let i = 1; i <= 3; i++) {
   assert.equal((await hit(`2001:db8:cafe:1::${i.toString(16)}`)).status, 200);
  }
  assert.equal(
   (await hit('2001:0DB8:CAFE:0001:ffff:1234:5678:9abc')).status,
   429,
   'H1: all addresses in same IPv6 /64 must share one bucket'
  );
  // Flood 1100 distinct addresses inside the same /64: must NOT fill the 1024-entry table.
  for (let i = 4; i <= 1103; i++) {
   assert.equal((await hit(`2001:db8:cafe:1::${i.toString(16)}`)).status, 429);
  }
  // A different IPv6 /64 and a third-party IPv4 must still be admitted (global admitted = 3 < 5).
  assert.equal((await hit('2001:db8:cafe:2::1')).status, 200, 'H1: different IPv6 /64 must not be blocked');
  assert.equal((await hit('203.0.113.99')).status, 200, 'H1: IPv4 client must not be blocked by IPv6 /64 flood');
 } finally {
  await app.close();
 }
});

test('H2: active capacity separated from finished retention, bounded total ceiling, lobby/finished TTL, creation quota & claim recovery', async () => {
 let t = 1_000_000;
 const origin = 'https://hardening.test';
 const app = await startPrivateServer({
  dbPath: ':memory:',
  now: () => t,
  publicOrigin: origin,
  proxyToken,
  maxRooms: 2,
  maxTotalRooms: 4,
  maxRoomCreatesPerWindow: 6,
  maxRequestsPerMinute: 1000,
  maxGlobalRequestsPerMinute: 5000
 });
 try {
  const hdr = ip => ({origin, 'x-private-proxy-token': proxyToken, 'x-private-client-ip': ip});

  // 2A + 2B: Finish 4 rooms (> maxRooms=2). Active capacity remains free, finished rooms
  // remain readable within TTL_FINISHED, and creating a 5th room evicts oldest finished room.
  const finished = [];
  for (let i = 0; i < 4; i++) {
   t += 1000;
   finished.push(await createAndFinishRoom(app.url, hdr(`198.51.100.${10 + i}`), i % 2 ? 'draw' : 'resign'));
  }
  for (const r of finished) {
   const v = await jsonReq(app.url, 'GET', `/rooms/${r.roomCode}`, {token: r.wt, headers: hdr('198.51.100.50')});
   assert.equal(v.status, 200, 'H2: recently finished room should remain readable');
   assert.equal(v.body.status, 'finished');
  }
  t += 1000;
  const fifth = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro'},
   headers: hdr('198.51.100.50')
  });
  assert.equal(fifth.status, 201, `H2: finished rooms must not block active room creation (${JSON.stringify(fifth.body)})`);
  const evictedCheck = await jsonReq(app.url, 'GET', `/rooms/${finished[0].roomCode}`, {
   token: finished[0].wt,
   headers: hdr('198.51.100.50')
  });
  assert.equal(evictedCheck.status, 404, 'H2: oldest finished room must be evicted to respect maxTotalRooms ceiling');
  const newerCheck = await jsonReq(app.url, 'GET', `/rooms/${finished[3].roomCode}`, {
   token: finished[3].wt,
   headers: hdr('198.51.100.50')
  });
  assert.equal(newerCheck.status, 200, 'H2: most recent finished room should still be retained');

  // 2C: Occupied unjoined lobby TTL (10 min, not refreshed indefinitely by host-only edits).
  // Empty lobbies have a separate 30s TTL tested in private-lobby-presence.test.mjs.
  const keepPresent=async(room,ip,duration)=>{
   for(let ms=0;ms<duration;ms+=20_000){
    t+=Math.min(20_000,duration-ms);
    const v=await jsonReq(app.url,'GET','/rooms/'+room.roomCode,{token:room.seatToken,headers:hdr(ip)});
    assert.equal(v.status,200,'H2: actively occupied lobby stays available before hard TTL');
   }
  };
  await keepPresent(fifth.body,'198.51.100.50',5*60_000);
  const sel = await jsonReq(app.url, 'POST', `/rooms/${fifth.body.roomCode}/commands`, {
   body: makeCmd(fifth.body.state, 'SELECT_FRAME', {frame: 'mag'}),
   token: fifth.body.seatToken,
   headers: hdr('198.51.100.50')
  });
  assert.equal(sel.status, 200);
  await keepPresent(fifth.body,'198.51.100.50',5*60_000-20_000);
  t += 20_000; // exact 10 min since creation
  const expiredLobby = await jsonReq(app.url, 'GET', `/rooms/${fifth.body.roomCode}`, {
   token: fifth.body.seatToken,
   headers: hdr('198.51.100.50')
  });
  assert.equal(expiredLobby.status, 404, 'H2: abandoned unjoined lobby must expire within 10 min');

  // Finished rooms expire after short TTL (15 min), NOT 24 hours.
  t += 10 * 60_000;
  const expiredFinished = await jsonReq(app.url, 'GET', `/rooms/${finished[3].roomCode}`, {
   token: finished[3].wt,
   headers: hdr('198.51.100.50')
  });
  assert.equal(expiredFinished.status, 404, 'H2: finished rooms must expire under short TTL (15 min), not 24h');

  // Actively occupied joined lobby stays alive at 15 min and expires after 30 min.
  const joinedLobby = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro'},
   headers: hdr('198.51.100.60')
  });
  assert.equal(joinedLobby.status, 201);
  assert.equal((await jsonReq(app.url, 'POST', `/rooms/${joinedLobby.body.roomCode}/join`, {
   body: {version: 1},
   headers: hdr('198.51.100.61')
  })).status, 201);
  await keepPresent(joinedLobby.body,'198.51.100.60',15*60_000);
  assert.equal((await jsonReq(app.url, 'GET', `/rooms/${joinedLobby.body.roomCode}`, {
   token: joinedLobby.body.seatToken,
   headers: hdr('198.51.100.60')
  })).status, 200, 'H2: joined lobby should still be alive at 15 min');
  await keepPresent(joinedLobby.body,'198.51.100.60',15*60_000-20_000);
  t += 20_000;
  assert.equal((await jsonReq(app.url, 'GET', `/rooms/${joinedLobby.body.roomCode}`, {
   token: joinedLobby.body.seatToken,
   headers: hdr('198.51.100.60')
  })).status, 404, 'H2: joined lobby should expire after 30 min');

  // Active capacity (maxRooms=2) blocks 3rd active room with 429 ROOM_CAPACITY,
  // while idempotent claim recovery still succeeds!
  const claimA = randomBytes(32).toString('base64url');
  const active1 = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro', claim: claimA},
   headers: hdr('203.0.113.10')
  });
  assert.equal(active1.status, 201);
  const active2 = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro'},
   headers: hdr('203.0.113.11')
  });
  assert.equal(active2.status, 201);
  const capHit = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro'},
   headers: hdr('203.0.113.12')
  });
  assert.equal(capHit.status, 429);
  assert.equal(capHit.body.error, 'ROOM_CAPACITY');
  const recoveredAtCap = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro', claim: claimA},
   headers: hdr('203.0.113.10')
  });
  assert.equal(recoveredAtCap.status, 201, 'H2: claim recovery must succeed even when active capacity is full');
  assert.equal(recoveredAtCap.body.roomCode, active1.body.roomCode);
  assert.equal(recoveredAtCap.body.seatToken, active1.body.seatToken);

  // 2D: Per-client room creation quota (6 / 10 min) shared across IPv4-mapped & IPv6 /64,
  // claim recovery bypasses creation quota, and other IPs are unaffected.
  t += 11 * 60_000;
  let lastClaim = null;
  let lastCreated = null;
  for (let i = 0; i < 6; i++) {
   const ipVariant = i % 2 === 0 ? '203.0.113.70' : '::ffff:203.0.113.70';
   const claim = randomBytes(32).toString('base64url');
   const c = await jsonReq(app.url, 'POST', '/rooms', {
    body: {version: 1, preset: 'intro', claim},
    headers: hdr(ipVariant)
   });
   assert.equal(c.status, 201, `H2: creation ${i + 1}/6 should succeed`);
   lastClaim = claim;
   lastCreated = c.body;
   const j = await jsonReq(app.url, 'POST', `/rooms/${c.body.roomCode}/join`, {body: {version: 1}, headers: hdr('203.0.113.71')});
   let st = j.body.state;
   const step = async (side, type, extra = {}) => {
    const r = await jsonReq(app.url, 'POST', `/rooms/${c.body.roomCode}/commands`, {
     body: makeCmd(st, type, extra),
     token: side === 'w' ? c.body.seatToken : j.body.seatToken,
     headers: hdr(side === 'w' ? ipVariant : '203.0.113.71')
    });
    st = r.body;
   };
   await step('w', 'SELECT_FRAME', {frame: 'mag'});
   await step('b', 'SELECT_FRAME', {frame: 'volt'});
   await step('w', 'SET_READY', {ready: true});
   await step('b', 'SET_READY', {ready: true});
   await step('w', 'RESIGN');
  }
  const quotaHit = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro'},
   headers: hdr('203.0.113.70')
  });
  assert.equal(quotaHit.status, 429, 'H2: 7th creation in 10 min from same IP must fail');
  assert.equal(quotaHit.body.error, 'ROOM_CREATE_LIMIT');
  const recoveredAtQuota = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro', claim: lastClaim},
   headers: hdr('203.0.113.70')
  });
  assert.equal(recoveredAtQuota.status, 201, 'H2: claim recovery must bypass creation quota');
  assert.equal(recoveredAtQuota.body.roomCode, lastCreated.roomCode);
  const otherClient = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro'},
   headers: hdr('203.0.113.72')
  });
  assert.equal(otherClient.status, 201, 'H2: creation quota must be scoped per client');
  t += 11 * 60_000;
  const afterWindow = await jsonReq(app.url, 'POST', '/rooms', {
   body: {version: 1, preset: 'intro'},
   headers: hdr('203.0.113.70')
  });
  assert.equal(afterWindow.status, 201, 'H2: creation quota must reset after window');
 } finally {
  await app.close();
 }
});

test('H3 (server + verified local TLS reverse proxy): cookie gate ignored by arbiter, strict Origin/Host, x-private-arbiter marker, anti-replay preserved', async () => {
 const dir = await mkdtemp(path.join(os.tmpdir(), 'void-chess-hardening-tls-'));
 let edge = null;
 let app = null;
 try {
  const {cert, key} = makeLocalTlsCert();

  edge = createHttpsServer({cert, key, minVersion: 'TLSv1.2'}, (req, res) => {
   if (req.headers.cookie !== 'g3_gate=authorized') {
    res.writeHead(403, {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'});
    res.end('<!doctype html><html><body>Access denied by proxy gate</body></html>');
    return;
   }
   const u = new URL(app.url);
   const upstream = httpRequest({
    hostname: u.hostname,
    port: u.port,
    path: req.url,
    method: req.method,
    headers: {
     ...req.headers,
     host: u.host,
     'x-private-proxy-token': proxyToken,
     'x-private-client-ip': req.socket.remoteAddress
    }
   }, incoming => {
    res.writeHead(incoming.statusCode, incoming.headers);
    incoming.pipe(res);
   });
   upstream.on('error', () => {res.writeHead(502, {'content-type': 'text/html'}); res.end('<h1>502</h1>');});
   req.pipe(upstream);
  });
  await new Promise(resolve => edge.listen(0, '127.0.0.1', resolve));
  const origin = 'https://127.0.0.1:' + edge.address().port;
  app = await startPrivateServer({
   dbPath: path.join(dir, 'tls-h3.sqlite'),
   publicOrigin: origin,
   proxyToken
  });

  const via = (route, {method, body, originHeader = origin, headers = {}} = {}) => new Promise((resolve, reject) => {
   const m = method || (body === undefined ? 'GET' : 'POST');
   const req = httpsRequest(origin + route, {
    ca: cert,
    method: m,
    headers: {
     ...(body === undefined ? {} : {'content-type': 'application/json'}),
     ...(originHeader ? {origin: originHeader} : {}),
     ...headers
    }
   }, res => {
    let buf = '';
    const tls = res.socket.authorized;
    const protocol = res.socket.getProtocol();
    res.setEncoding('utf8');
    res.on('data', d => buf += d);
    res.on('end', () => {
     const ct = (res.headers['content-type'] || '').split(';', 1)[0].trim().toLowerCase();
     resolve({
      status: res.statusCode,
      headers: res.headers,
      body: ct === 'application/json' ? JSON.parse(buf) : buf,
      tls,
      protocol
     });
    });
   });
   req.on('error', reject);
   req.end(body === undefined ? undefined : JSON.stringify(body));
  });

  const blocked = await via('/roster', {originHeader: null});
  assert.equal(blocked.status, 403);
  assert.equal(blocked.tls, true);
  assert.match(blocked.protocol, /^TLSv1\.[23]$/);
  assert.equal(blocked.headers['x-private-arbiter'], undefined);

  const gate = {cookie: 'g3_gate=authorized'};
  const rRoster = await via('/roster', {originHeader: null, headers: gate});
  assert.equal(rRoster.status, 200);
  assert.equal(rRoster.headers['x-private-arbiter'], '1', 'H3: arbiter JSON replies must carry x-private-arbiter: 1');
  assert.equal(rRoster.headers['set-cookie'], undefined, 'H3: arbiter must never set cookies');

  // Strict Origin/Host enforcement even when valid gate cookie is present.
  const crossPost = await via('/rooms', {body: {version: 1, preset: 'intro'}, originHeader: 'https://evil.invalid', headers: gate});
  assert.equal(crossPost.status, 403);
  assert.equal(crossPost.body.error, 'INVALID_ORIGIN');
  assert.equal(crossPost.headers['x-private-arbiter'], '1');

  const noOriginPost = await via('/rooms', {body: {version: 1, preset: 'intro'}, originHeader: null, headers: gate});
  assert.equal(noOriginPost.status, 403);
  assert.equal(noOriginPost.body.error, 'INVALID_ORIGIN');

  const crossGet = await via('/roster', {originHeader: 'https://evil.invalid', headers: gate});
  assert.equal(crossGet.status, 403);
  assert.equal(crossGet.body.error, 'INVALID_ORIGIN');

  const badHost = await jsonReq(app.url, 'GET', '/roster', {
   headers: {host: 'evil.invalid', 'x-private-proxy-token': proxyToken, 'x-private-client-ip': '127.0.0.1', ...gate}
  });
  // Note: Node fetch forbids overriding Host directly; test raw httpRequest for Host verification.
  const badHostRaw = await new Promise((resolve, reject) => {
   const u = new URL(app.url);
   const r = httpRequest({
    hostname: u.hostname,
    port: u.port,
    path: '/roster',
    method: 'GET',
    headers: {host: 'evil.invalid', 'x-private-proxy-token': proxyToken, 'x-private-client-ip': '127.0.0.1', ...gate}
   }, res => {
    let b = '';
    res.setEncoding('utf8');
    res.on('data', d => b += d);
    res.on('end', () => resolve({status: res.statusCode, body: JSON.parse(b)}));
   });
   r.on('error', reject);
   r.end();
  });
  assert.equal(badHostRaw.status, 403);
  assert.equal(badHostRaw.body.error, 'INVALID_HOST');
  assert.equal(badHost.status, 200); // fetch kept genuine host

  const claim = randomBytes(32).toString('base64url');
  const w = await via('/rooms', {body: {version: 1, preset: 'intro', claim}, headers: gate});
  assert.equal(w.status, 201);
  assert.equal(w.headers['x-private-arbiter'], '1');
  const roomPath = `/rooms/${w.body.roomCode}`;

  // Arbiter never authenticates a seat from Cookie headers.
  const directCookieSeat = await jsonReq(app.url, 'GET', roomPath, {
   headers: {
    'x-private-proxy-token': proxyToken,
    'x-private-client-ip': '127.0.0.1',
    cookie: `seatToken=${w.body.seatToken}; authorization=Bearer ${w.body.seatToken}`
   }
  });
  assert.equal(directCookieSeat.status, 401);
  assert.equal(directCookieSeat.body.error, 'UNAUTHENTICATED');
  assert.equal(directCookieSeat.headers.get('x-private-arbiter'), '1');

  // Full duel flow + anti-replay idempotence with valid gate cookie over verified TLS.
  const b = await via(roomPath + '/join', {body: {version: 1}, headers: gate});
  assert.equal(b.status, 201);
  let st = b.body.state;
  const cmd = async (side, type, extra = {}) => {
   const payload = makeCmd(st, type, extra);
   const r = await via(roomPath + '/commands', {
    body: payload,
    headers: {...gate, authorization: 'Bearer ' + (side === 'w' ? w.body.seatToken : b.body.seatToken)}
   });
   assert.equal(r.status, 200);
   st = r.body;
   return payload;
  };
  await cmd('w', 'SELECT_FRAME', {frame: 'mag'});
  await cmd('b', 'SELECT_FRAME', {frame: 'volt'});
  await cmd('w', 'SET_READY', {ready: true});
  await cmd('b', 'SET_READY', {ready: true});
  const mv = await cmd('w', 'SUBMIT_ACTION', {expectedSeq: 0, intent: {kind: 'move', from: 'e2', to: 'e4'}});
  const replay = await via(roomPath + '/commands', {
   body: mv,
   headers: {...gate, authorization: 'Bearer ' + w.body.seatToken}
  });
  assert.equal(replay.status, 200);
  assert.equal(replay.body.duplicate, true);
  assert.equal(replay.body.seq, 1);
 } finally {
  await app?.close();
  if (edge) await new Promise(r => {edge.close(r); edge.closeAllConnections();});
  assert.equal(path.dirname(path.resolve(dir)), path.resolve(os.tmpdir()));
  assert.ok(path.basename(dir).startsWith('void-chess-hardening-tls-'));
  await rm(dir, {recursive: true, force: true});
 }
});
