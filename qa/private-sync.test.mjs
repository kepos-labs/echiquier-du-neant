import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createDeterministicClientEnv} from './private-sync-vm.mjs';
import {startPrivateServer} from '../server/private-server.mjs';


async function api(url, method, path, body, token) {
 const res = await fetch(url + path, {
  method,
  headers: {
   ...(body === undefined ? {} : {'content-type': 'application/json'}),
   ...(token ? {authorization: 'Bearer ' + token} : {})
  },
  ...(body === undefined ? {} : {body: JSON.stringify(body)})
 });
 return {status: res.status, body: await res.json()};
}

async function setupRoomInMatch(appUrl) {
 const created = await api(appUrl, 'POST', '/rooms', {version: 1, preset: 'intro'});
 const roomCode = created.body.roomCode;
 const wt = created.body.seatToken;
 const joined = await api(appUrl, 'POST', '/rooms/' + roomCode + '/join', {version: 1});
 const bt = joined.body.seatToken;
 let st = joined.body.state;
 const cmd = async (seatToken, type, payload = {}) => {
  const r = await api(appUrl, 'POST', '/rooms/' + roomCode + '/commands', {
   version: 1,
   actionId: randomUUID(),
   expectedVersion: st.roomVersion,
   type,
   ...payload
  }, seatToken);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  st = r.body;
  return st;
 };
 await cmd(wt, 'SELECT_FRAME', {frame: 'mag'});
 await cmd(bt, 'SELECT_FRAME', {frame: 'volt'});
 await cmd(wt, 'SET_READY', {ready: true});
 await cmd(bt, 'SET_READY', {ready: true});
 assert.equal(st.status, 'playing');
 assert.equal(st.turn, 'w');
 return {roomCode, wt, bt, state: st, cmd};
}

test('A06 intervals: idle entry stops polling, lobby waiting slows safely for 30s presence, full lobby tightens, finished slows for mutual rematch', async () => {
 const app = await startPrivateServer({dbPath: ':memory:', port: 0});
 try {
  // 1. Entry screen with roster loaded & no session: zero polling timers and zero room requests.
  const idle = createDeterministicClientEnv({origin: app.url});
  await idle.runClient();
  assert.equal(idle.activePollDelay(), null, 'Idle entry screen should not keep an active poll timer');
  const callsAfterBoot = idle.fetchCalls.length;
  await idle.advanceBy(30_000);
  assert.equal(idle.fetchCalls.length, callsAfterBoot, 'Idle entry screen must issue 0 requests over 30s');

  // 2. Host creates room -> waiting in empty lobby (1 seat): slower than 1.25s, safe for 30s presence TTL.
  const created = await api(app.url, 'POST', '/rooms', {version: 1, preset: 'intro'});
  const {roomCode, seatToken: wt} = created.body;
  const host = createDeterministicClientEnv({
   origin: app.url,
   initialSession: {code: roomCode, seat: 'w', token: wt}
  });
  await host.runClient();
  assert.equal(host.getEl('localSeat').textContent,'Ta place : Blancs');
  assert.match(host.getEl('lobbyHint').textContent,/30 s/);
  const waitLobbyDelay = host.activePollDelay();
  assert.ok(waitLobbyDelay >= 2500 && waitLobbyDelay <= 5000, `Waiting lobby delay should be 2.5s-5s (got ${waitLobbyDelay})`);

  // Verify >= 6 presence polls occur over 30s (well within 30s empty-lobby TTL) and < baseline 24 polls.
  const before30s = host.fetchCalls.filter(c => c.path === '/rooms/' + roomCode).length;
  await host.advanceBy(30_000);
  const waitLobbyPolls = host.fetchCalls.filter(c => c.path === '/rooms/' + roomCode).length - before30s;
  assert.ok(waitLobbyPolls >= 6 && waitLobbyPolls <= 12, `Expected 6-12 polls in 30s waiting lobby (got ${waitLobbyPolls})`);

  // 3. Opponent joins -> lobby with 2 seats tightens interval vs waiting lobby while still saving vs 1.25s.
  const joined = await api(app.url, 'POST', '/rooms/' + roomCode + '/join', {version: 1});
  const bt = joined.body.seatToken;
  await host.advanceBy(waitLobbyDelay);
  const fullLobbyDelay = host.activePollDelay();
  assert.ok(fullLobbyDelay >= 1500 && fullLobbyDelay < waitLobbyDelay, `Full lobby delay (${fullLobbyDelay}) should be faster than waiting lobby (${waitLobbyDelay}) and >= 1500ms`);

  // 4. Match starts (White's turn) -> White slows to local-turn cadence; then match finishes -> polling stops!
  let st = joined.body.state;
  const send = async (tok, type, extra = {}) => {
   const r = await api(app.url, 'POST', '/rooms/' + roomCode + '/commands', {
    version: 1, actionId: randomUUID(), expectedVersion: st.roomVersion, type, ...extra
   }, tok);
   assert.equal(r.status, 200);
   st = r.body;
  };
  await send(wt, 'SELECT_FRAME', {frame: 'mag'});
  await send(bt, 'SELECT_FRAME', {frame: 'volt'});
  await send(wt, 'SET_READY', {ready: true});
  await send(bt, 'SET_READY', {ready: true});
  await host.advanceBy(fullLobbyDelay);
  const localTurnDelay = host.activePollDelay();
  assert.ok(localTurnDelay >= 2500 && localTurnDelay <= 4000, `Local turn delay should be 2.5s-4s (got ${localTurnDelay})`);

  // Rematch invitations require bounded post-match polling, then normal polling resumes.
  await send(bt, 'RESIGN');
  await host.advanceBy(localTurnDelay);
  assert.equal(host.getEl('leaveMatch').hidden, false);
  assert.equal(host.getEl('rematchControls').hidden, false);
  assert.equal(host.getEl('localPlayer').classList.contains('active'),false);
  assert.equal(host.getEl('opponent').classList.contains('active'),false);
  const finishedDelay=host.activePollDelay();
  assert.ok(finishedDelay>=5000 && finishedDelay<=8000);
  const beforeFinished = host.fetchCalls.length;
  await host.advanceBy(60_000);
  assert.ok(host.fetchCalls.length-beforeFinished<=12);
  await send(bt,'SET_REMATCH',{accept:true});
  await host.advanceBy(finishedDelay);
  assert.match(host.getEl('rematchStatus').textContent,/adversaire/);
  const ready=await api(app.url,'GET','/rooms/'+roomCode,undefined,wt);
  st=ready.body;
  await send(wt,'SET_REMATCH',{accept:true});
  await host.advanceBy(finishedDelay);
  assert.equal(host.getEl('rematchControls').hidden,true);
  assert.ok(host.getEl('counter').textContent.includes('Action 0'));
  assert.ok(host.activePollDelay()<finishedDelay);

 } finally {
  await app.close();
 }
});

test('A06 remote move & turn switch: opponent turn stays ~1.25s, local move tightens immediately to ~1.25s, remote move visible on next tick', async () => {
 const app = await startPrivateServer({dbPath: ':memory:', port: 0});
 try {
  const {roomCode, wt, bt} = await setupRoomInMatch(app.url);
  const white = createDeterministicClientEnv({origin: app.url, initialSession: {code: roomCode, seat: 'w', token: wt}});
  const black = createDeterministicClientEnv({origin: app.url, initialSession: {code: roomCode, seat: 'b', token: bt}});
  await white.runClient();
  await black.runClient();
  assert.match(white.getEl('counter').textContent,/Ton tour/);
  assert.match(black.getEl('counter').textContent,/Tour adverse/);
  assert.match(black.getEl('hint').textContent,/inspecter/);

  // White is on local turn (~3s), Black is waiting on opponent's turn (~1.25s).
  const whiteLocalDelay = white.activePollDelay();
  const blackOppDelay = black.activePollDelay();
  assert.ok(whiteLocalDelay >= 2500 && whiteLocalDelay <= 4000, `Expected white local-turn delay 2.5s-4s, got ${whiteLocalDelay}`);
  assert.ok(blackOppDelay >= 1000 && blackOppDelay <= 1500, `Expected black opponent-turn delay 1s-1.5s, got ${blackOppDelay}`);

  // White plays e2->e4 via UI: White must IMMEDIATELY switch to opponent-turn cadence (~1.25s).
  const e2 = white.getEl('board').querySelectorAll('.square').find(b => b.dataset.square === 'e2');
  const e4 = white.getEl('board').querySelectorAll('.square').find(b => b.dataset.square === 'e4');
  assert.ok(e2 && e4);
  e2.onclick();
  e4.onclick();
  await white.flushMicrotasks(20);
  // Wait briefly for real loopback POST /commands to complete.
  for (let i = 0; i < 40 && !white.getEl('counter').textContent.includes('Action 1'); i++) {
   await new Promise(r => setTimeout(r, 15));
  }
  assert.match(white.getEl('counter').textContent, /Action 1/);
  const whiteAfterMoveDelay = white.activePollDelay();
  assert.ok(whiteAfterMoveDelay >= 1000 && whiteAfterMoveDelay <= 1500, `After playing, white must poll at 1s-1.5s for opponent reply (got ${whiteAfterMoveDelay})`);

  // Black sees White's move within ONE opponent-turn poll (<= 1.5s) and immediately shifts to local-turn cadence!
  await black.advanceBy(blackOppDelay);
  assert.match(black.getEl('counter').textContent, /Action 1/, 'Black must see remote move within one ~1.25s poll');
  assert.ok(black.activePollDelay() >= 2500, `After becoming local turn, black should relax to >=2.5s (got ${black.activePollDelay()})`);

  // Black offers draw while it is Black's turn -> Black tightens polling so White's response is seen promptly.
  black.getEl('offerDraw').onclick();
  await black.waitForIdle();
  assert.equal(black.getEl('offerDraw').disabled, true, 'Draw offer should be persisted');
  assert.match(black.getEl('offerDraw').textContent,/Nulle proposée/);
  assert.ok(black.activePollDelay() <= 1500, `Player awaiting opponent draw response should poll <=1.5s (got ${black.activePollDelay()})`);
 } finally {
  await app.close();
 }
});

test('A06 visibility/focus/online: hidden <= 10s (lobby <= 8s for 30s presence), immediate sync on return, zero burst on visibilitychange+focus spam', async () => {
 const app = await startPrivateServer({dbPath: ':memory:', port: 0});
 try {
  const created = await api(app.url, 'POST', '/rooms', {version: 1, preset: 'intro'});
  const {roomCode, seatToken: wt} = created.body;
  const host = createDeterministicClientEnv({
   origin: app.url,
   initialSession: {code: roomCode, seat: 'w', token: wt}
  });
  await host.runClient();

  // Hide tab while in empty lobby -> slows to <= 8s (guarantees >= 3 polls per 30s presence TTL).
  await host.setVisibility(true);
  const hiddenLobbyDelay = host.activePollDelay();
  assert.ok(hiddenLobbyDelay >= 6000 && hiddenLobbyDelay <= 8000, `Hidden lobby delay should be 6s-8s for 30s TTL safety (got ${hiddenLobbyDelay})`);

  const countBeforeHidden = host.fetchCalls.filter(c => c.path === '/rooms/' + roomCode).length;
  await host.advanceBy(30_000);
  const hiddenPollsIn30s = host.fetchCalls.filter(c => c.path === '/rooms/' + roomCode).length - countBeforeHidden;
  assert.ok(hiddenPollsIn30s >= 3 && hiddenPollsIn30s <= 5, `Hidden lobby should send 3-5 presence polls in 30s (got ${hiddenPollsIn30s})`);

  // Opponent joins while host tab is hidden!
  await api(app.url, 'POST', '/rooms/' + roomCode + '/join', {version: 1});
  await host.advanceBy(1000); // not enough for next 8s hidden tick

  // Return to tab (visibilitychange -> visible) followed 5ms later by focus, then 4 rapid focus events (both during and after completion)!
  const beforeReturn = host.fetchCalls.filter(c => c.path === '/rooms/' + roomCode).length;
  await host.setVisibility(false);
  await host.advanceBy(5);
  await host.emitWindow('focus');
  await host.waitForIdle();
  await host.advanceBy(50);
  await host.emitWindow('focus');
  await host.advanceBy(50);
  await host.emitWindow('focus');
  await host.advanceBy(50);
  await host.emitWindow('focus');
  await host.waitForIdle();

  const returnSyncs = host.fetchCalls.filter(c => c.path === '/rooms/' + roomCode).length - beforeReturn;
  assert.equal(returnSyncs, 1, `visibilitychange + rapid focus bursts must trigger exactly 1 immediate sync (got ${returnSyncs})`);
  assert.match(host.getEl('lobbyHint').textContent, /deux places/, 'Immediate sync on tab return must reflect opponent join right away');

  // Verify hidden match delay is <= 10s.
  const {roomCode: mCode, wt: mWt} = await setupRoomInMatch(app.url);
  const player = createDeterministicClientEnv({origin: app.url, initialSession: {code: mCode, seat: 'w', token: mWt}});
  await player.runClient();
  await player.setVisibility(true);
  const hiddenMatchDelay = player.activePollDelay();
  assert.ok(hiddenMatchDelay >= 8000 && hiddenMatchDelay <= 10_000, `Hidden match delay must be 8s-10s (got ${hiddenMatchDelay})`);

  // Simulate offline -> online immediate reconnect sync (without waiting full hidden interval).
  await player.setVisibility(false);
  await player.waitForIdle();
  await player.advanceBy(1200);
  const beforeOnline = player.fetchCalls.filter(c => c.path === '/rooms/' + mCode).length;
  await player.emitWindow('offline');
  assert.equal(player.getEl('connection').classList.contains('offline'), true);
  await player.advanceBy(400);
  await player.emitWindow('online');
  await player.waitForIdle();
  const afterOnline = player.fetchCalls.filter(c => c.path === '/rooms/' + mCode).length;
  assert.equal(afterOnline - beforeOnline, 1, 'online event must trigger immediate reconnection sync');
  assert.equal(player.getEl('connection').classList.contains('offline'), false);
 } finally {
  await app.close();
 }
});

test('A06 backoff & seat preservation: 429 (with Retry-After) and network/proxy errors back off boundedly, reset on success, never wipe seat', async () => {
 const app = await startPrivateServer({dbPath: ':memory:', port: 0});
 try {
  const {roomCode, wt} = await setupRoomInMatch(app.url);
  let mode = 'ok';
  const env = createDeterministicClientEnv({
   origin: app.url,
   initialSession: {code: roomCode, seat: 'w', token: wt},
   fetchHook: async (p, _o, run) => {
    if (p === '/rooms/' + roomCode) {
     if (mode === '429-arbiter') {
      return new Response(JSON.stringify({error: 'RATE_LIMIT'}), {
       status: 429,
       headers: {'content-type': 'application/json', 'x-private-arbiter': '1'}
      });
     }
     if (mode === '429-proxy-retry-after') {
      return new Response('Too Many Requests', {
       status: 429,
       headers: {'content-type': 'text/plain', 'retry-after': '7'}
      });
     }
     if (mode === '403-proxy') {
      return new Response('<html>403</html>', {status: 403, headers: {'content-type': 'text/html'}});
     }
     if (mode === 'network-down') {
      throw new TypeError('Failed to fetch');
     }
    }
    return run();
   }
  });
  await env.runClient();
  const savedSession = env.sessionStorage.getItem('void-chess.private.session.v1');
  const normalDelay = env.activePollDelay();

  // 1. Arbiter 429 backoff escalates and is bounded <= 15s, preserving seat.
  mode = '429-arbiter';
  const delays429 = [];
  for (let i = 0; i < 5; i++) {
   await env.advanceBy(env.activePollDelay());
   delays429.push(env.activePollDelay());
  }
  assert.ok(delays429[0] >= 3000, `First 429 backoff should be >= 3s (got ${delays429[0]})`);
  assert.ok(delays429[1] > delays429[0], `Second 429 backoff should grow (${delays429.join(', ')})`);
  assert.ok(delays429.at(-1) <= 15_000, `429 backoff must be bounded <= 15s (got ${delays429.at(-1)})`);
  assert.equal(env.sessionStorage.getItem('void-chess.private.session.v1'), savedSession, '429 must never erase seat');

  // Focus/visibility events cannot bypass the full adaptive 429 backoff.
  const beforeRateWake=env.fetchCalls.length;
  await env.advanceBy(3000);
  await env.emitWindow('focus');
  await env.emitWindow('online');
  await env.setVisibility(true);await env.setVisibility(false);
  await env.waitForIdle();
  assert.equal(env.fetchCalls.length,beforeRateWake,'focus/online/visibility must not shorten adaptive 429 backoff');

  // 2. Proxy 429 with Retry-After: 7 is respected, blocks premature focus wake, and preserves seat.
  mode = '429-proxy-retry-after';
  await env.advanceBy(env.activePollDelay());
  assert.ok(env.activePollDelay() >= 7000 && env.activePollDelay() <= 15_000, `Retry-After 7s should yield >=7s delay (got ${env.activePollDelay()})`);
  assert.equal(env.sessionStorage.getItem('void-chess.private.session.v1'), savedSession, 'Proxy 429 must never erase seat');
  const callsBeforeEarlyWake = env.fetchCalls.length;
  await env.advanceBy(2500);
  await env.emitWindow('focus');
  await env.waitForIdle();
  assert.equal(env.fetchCalls.length, callsBeforeEarlyWake, 'Focus wake must respect Retry-After during 429');

  // 3. Recovery on first success immediately resets delay back to normalDelay!
  mode = 'ok';
  await env.advanceBy(env.activePollDelay());
  assert.equal(env.getEl('connection').classList.contains('offline'), false);
  assert.equal(env.activePollDelay(), normalDelay, `Backoff must reliably reset to ${normalDelay}ms on success (got ${env.activePollDelay()})`);

  // 4. Network outage + proxy 403 backoff escalates cleanly, stays bounded <= 10s, preserves seat, resets on success.
  mode = 'network-down';
  const netDelays = [];
  for (let i = 0; i < 6; i++) {
   await env.advanceBy(env.activePollDelay());
   netDelays.push(env.activePollDelay());
  }
  assert.ok(netDelays[0] >= 2000, `First network backoff should be >= 2s (got ${netDelays[0]})`);
  assert.ok(netDelays.at(-1) > netDelays[0] && netDelays.at(-1) <= 10_000, `Network backoff must escalate and cap <= 10s (${netDelays.join(', ')})`);
  mode = '403-proxy';
  await env.advanceBy(env.activePollDelay());
  assert.equal(env.sessionStorage.getItem('void-chess.private.session.v1'), savedSession, 'Proxy 403 must never erase seat');

  mode = 'ok';
  await env.advanceBy(env.activePollDelay());
  assert.equal(env.activePollDelay(), normalDelay, 'Network/proxy backoff must reset on success');
 } finally {
  await app.close();
 }
});

test('A06 single-flight lock: slow in-flight sync blocks overlapping polls and visibility/focus/online triggers', async () => {
 const app = await startPrivateServer({dbPath: ':memory:', port: 0});
 try {
  const {roomCode, bt} = await setupRoomInMatch(app.url);
  let releaseSlowSync = null;
  let holdNextSync = false;
  const env = createDeterministicClientEnv({
   origin: app.url,
   initialSession: {code: roomCode, seat: 'b', token: bt},
   fetchHook: async (p, _o, run) => {
    if (p === '/rooms/' + roomCode && holdNextSync) {
     holdNextSync = false;
     await new Promise(resolve => { releaseSlowSync = resolve; });
    }
    return run();
   }
  });
  await env.runClient();

  holdNextSync = true;
  const before = env.fetchCalls.filter(c => c.path === '/rooms/' + roomCode).length;
  // Trigger a poll that stays pending in-flight.
  const pendingAdvance = env.advanceBy(env.activePollDelay());
  await env.flushMicrotasks(10);
  assert.ok(releaseSlowSync, 'Slow sync should now be in-flight');

  // While in-flight, fire visibilitychange, focus, and online: ZERO parallel syncs allowed!
  await env.setVisibility(true);
  await env.setVisibility(false);
  await env.emitWindow('focus');
  await env.emitWindow('online');

  const duringInFlight = env.fetchCalls.filter(c => c.path === '/rooms/' + roomCode).length - before;
  assert.equal(duringInFlight, 1, `Must not overlap sync requests while one is in-flight (got ${duringInFlight})`);
  assert.equal(env.getMaxConcurrentSyncs(), 1, 'Max concurrent room syncs must strictly be 1');

  releaseSlowSync();
  await pendingAdvance;
  assert.equal(env.getMaxConcurrentSyncs(), 1);
 } finally {
  await app.close();
 }
});

test('A06 idempotence & A04 recovery: lost create claim recovers with same claim, command retry reuses actionId, command 429 avoids immediate sync storm', async () => {
 const app = await startPrivateServer({dbPath: ':memory:', port: 0});
 try {
  // 1. Lost create response -> pending claim recovered on backed-off retry with exact same claim.
  let droppedCreate = false;
  const claimsSeen = [];
  const env = createDeterministicClientEnv({
   origin: app.url,
   fetchHook: async (p, o, run) => {
    if (p === '/rooms' && o?.method === 'POST') {
     claimsSeen.push(JSON.parse(o.body).claim);
     const res = await run();
     if (res.ok && !droppedCreate) {
      droppedCreate = true;
      throw new TypeError('offline');
     }
     return res;
    }
    return run();
   }
  });
  await env.runClient();
  env.getEl('createForm').onsubmit({preventDefault() {}});
  for (let i = 0; i < 40 && !droppedCreate; i++) await new Promise(r => setTimeout(r, 15));
  assert.equal(droppedCreate, true);
  assert.ok(env.sessionStorage.getItem('void-chess.private.session.v1.pending'));
  const retryDelay = env.activePollDelay();
  assert.ok(retryDelay >= 2000 && retryDelay <= 4000, `Dropped create should schedule backed-off recovery (got ${retryDelay})`);

  await env.advanceBy(retryDelay);
  assert.equal(env.getEl('lobby').hidden, false, 'Claim recovery must restore lobby');
  assert.equal(claimsSeen.length, 2);
  assert.equal(claimsSeen[0], claimsSeen[1], 'Claim recovery must reuse exact original claim');
  assert.equal(env.sessionStorage.getItem('void-chess.private.session.v1.pending'), null);

  // 1b. Lost join response -> pending claim recovered with exact same join claim.
  const hostCode = JSON.parse(env.sessionStorage.getItem('void-chess.private.session.v1')).code;
  let droppedJoin = false;
  const joinClaimsSeen = [];
  const joiner = createDeterministicClientEnv({
   origin: app.url,
   initialPath: '/?room=' + hostCode,
   fetchHook: async (p, o, run) => {
    if (p === '/rooms/' + hostCode + '/join' && o?.method === 'POST') {
     joinClaimsSeen.push(JSON.parse(o.body).claim);
     const res = await run();
     if (res.ok && !droppedJoin) {
      droppedJoin = true;
      throw new TypeError('offline');
     }
     return res;
    }
    return run();
   }
  });
  await joiner.runClient();
  joiner.getEl('joinForm').onsubmit({preventDefault() {}});
  await joiner.waitForIdle();
  assert.equal(droppedJoin, true);
  assert.ok(joiner.sessionStorage.getItem('void-chess.private.session.v1.pending'));
  await joiner.advanceBy(joiner.activePollDelay());
  assert.equal(joiner.getEl('lobby').hidden, false, 'Join claim recovery must restore lobby');
  assert.equal(joinClaimsSeen.length, 2);
  assert.equal(joinClaimsSeen[0], joinClaimsSeen[1], 'Join claim recovery must reuse exact original claim');
  assert.equal(JSON.parse(joiner.sessionStorage.getItem('void-chess.private.session.v1')).seat, 'b');

  // 2. Command network retry reuses exact original actionId; command 429 does NOT immediately pile on GET /rooms/:code!
  const {roomCode, wt} = await setupRoomInMatch(app.url);
  let dropFirstCommand = true;
  let forceCommand429 = false;
  const cmdActionIds = [];
  const p = createDeterministicClientEnv({
   origin: app.url,
   initialSession: {code: roomCode, seat: 'w', token: wt},
   fetchHook: async (path, o, run) => {
    if (path === '/rooms/' + roomCode + '/commands') {
     cmdActionIds.push(JSON.parse(o.body).actionId);
     if (forceCommand429) {
      return new Response(JSON.stringify({error: 'RATE_LIMIT'}), {
       status: 429,
       headers: {'content-type': 'application/json', 'x-private-arbiter': '1'}
      });
     }
     if (dropFirstCommand) {
      dropFirstCommand = false;
      throw new TypeError('transient drop');
     }
    }
    return run();
   }
  });
  await p.runClient();

  // Trigger SELECT/move (e2 -> e4): first POST fails transiently, retry succeeds with SAME actionId.
  p.getEl('board').querySelectorAll('.square').find(b => b.dataset.square === 'e2').onclick();
  p.getEl('board').querySelectorAll('.square').find(b => b.dataset.square === 'e4').onclick();
  for (let i = 0; i < 40 && !p.getEl('counter').textContent.includes('Action 1'); i++) {
   await new Promise(r => setTimeout(r, 15));
  }
  assert.equal(cmdActionIds.length, 2, 'Transient network failure should retry command once');
  assert.equal(cmdActionIds[0], cmdActionIds[1], 'Command retry MUST reuse original actionId');

  // Trigger OFFER_DRAW under 429 -> must NOT immediately trigger GET /rooms/:code and must enter 429 backoff.
  forceCommand429 = true;
  const syncsBefore429 = p.fetchCalls.filter(c => c.method === 'GET' && c.path === '/rooms/' + roomCode).length;
  p.getEl('offerDraw').onclick();
  for (let i = 0; i < 40 && !p.getEl('message').textContent.includes('Trop de requêtes'); i++) {
   await new Promise(r => setTimeout(r, 15));
  }
  const syncsAfter429 = p.fetchCalls.filter(c => c.method === 'GET' && c.path === '/rooms/' + roomCode).length;
  assert.equal(syncsAfter429, syncsBefore429, 'Command 429 must NOT immediately issue GET /rooms/:code');
  assert.ok(p.activePollDelay() >= 3000, `Command 429 should engage >=3s poll backoff (got ${p.activePollDelay()})`);
  const callsAt429=p.fetchCalls.length;
  p.getEl('offerDraw').onclick();
  await p.emitWindow('focus');
  await p.waitForIdle();
  assert.equal(p.fetchCalls.length,callsAt429,'command throttling blocks repeated commands and premature focus wake');

 } finally {
  await app.close();
 }
});

test('A06 deterministic quota simulation: measurable req/min savings across realistic scenarios without slowing opponent turn', async () => {
 const app = await startPrivateServer({dbPath: ':memory:', port: 0});
 try {
  // Baseline fixed polling at 1250ms = 48 req/min/client (96 req/min/duel = 5760 req/h/duel).
  const BASELINE_PER_CLIENT_PER_MIN = 60_000 / 1250; // 48

  // Scenario A: 1 minute of active duel (2 visible clients: 1 local turn, 1 opponent turn).
  const {roomCode, wt, bt} = await setupRoomInMatch(app.url);
  const w = createDeterministicClientEnv({origin: app.url, initialSession: {code: roomCode, seat: 'w', token: wt}});
  const b = createDeterministicClientEnv({origin: app.url, initialSession: {code: roomCode, seat: 'b', token: bt}});
  await w.runClient();
  await b.runClient();
  const w0 = w.fetchCalls.length;
  const b0 = b.fetchCalls.length;
  await w.advanceBy(60_000);
  await b.advanceBy(60_000);
  const activeDuelReqPerMin = (w.fetchCalls.length - w0) + (b.fetchCalls.length - b0);
  const baselineDuelPerMin = BASELINE_PER_CLIENT_PER_MIN * 2; // 96
  assert.ok(
   activeDuelReqPerMin <= 72,
   `Active 2-player duel should be <= 72 req/min vs 96 baseline (got ${activeDuelReqPerMin})`
  );

  // Scenario B: 1 minute of waiting in empty lobby (1 visible client).
  const created = await api(app.url, 'POST', '/rooms', {version: 1, preset: 'intro'});
  const solo = createDeterministicClientEnv({
   origin: app.url,
   initialSession: {code: created.body.roomCode, seat: 'w', token: created.body.seatToken}
  });
  await solo.runClient();
  const s0 = solo.fetchCalls.length;
  await solo.advanceBy(60_000);
  const soloLobbyReqPerMin = solo.fetchCalls.length - s0;
  assert.ok(
   soloLobbyReqPerMin <= 24,
   `Solo waiting lobby should be <= 24 req/min vs 48 baseline (got ${soloLobbyReqPerMin})`
  );

  // Scenario C: 1 minute hidden tab during match (1 hidden client).
  await b.setVisibility(true);
  const h0 = b.fetchCalls.length;
  await b.advanceBy(60_000);
  const hiddenMatchReqPerMin = b.fetchCalls.length - h0;
  assert.ok(
   hiddenMatchReqPerMin >= 6 && hiddenMatchReqPerMin <= 8,
   `Hidden match client should be 6-8 req/min vs 48 baseline (got ${hiddenMatchReqPerMin})`
  );

  // Scenario D: 1 minute sustained 429 rate limit vs baseline 48 req/min.
  const rlClient = createDeterministicClientEnv({
   origin: app.url,
   initialSession: {code: roomCode, seat: 'b', token: bt},
   fetchHook: async (p, _o, run) => p === '/rooms/' + roomCode
    ? new Response(JSON.stringify({error: 'RATE_LIMIT'}), {status: 429, headers: {'content-type': 'application/json', 'x-private-arbiter': '1'}})
    : run()
  });
  await rlClient.runClient();
  const r0 = rlClient.fetchCalls.length;
  await rlClient.advanceBy(60_000);
  const rateLimitedReqPerMin = rlClient.fetchCalls.length - r0;
  assert.ok(
   rateLimitedReqPerMin <= 8,
   `Sustained 429 backoff should emit <= 8 req/min vs 48 baseline (got ${rateLimitedReqPerMin})`
  );

  // Scenario E: 1 minute full lobby (2 visible clients selecting Warframes).
  const fullLobby = await api(app.url, 'POST', '/rooms', {version: 1, preset: 'intro'});
  const fullLobbyJoin = await api(app.url, 'POST', '/rooms/' + fullLobby.body.roomCode + '/join', {version: 1});
  const lw = createDeterministicClientEnv({origin: app.url, initialSession: {code: fullLobby.body.roomCode, seat: 'w', token: fullLobby.body.seatToken}});
  const lb = createDeterministicClientEnv({origin: app.url, initialSession: {code: fullLobby.body.roomCode, seat: 'b', token: fullLobbyJoin.body.seatToken}});
  await lw.runClient();
  await lb.runClient();
  const lw0 = lw.fetchCalls.length, lb0 = lb.fetchCalls.length;
  await lw.advanceBy(60_000);
  await lb.advanceBy(60_000);
  const fullLobbyReqPerMin = (lw.fetchCalls.length - lw0) + (lb.fetchCalls.length - lb0);
  assert.ok(
   fullLobbyReqPerMin <= 64,
   `Full 2-player lobby should emit <= 64 req/min vs 96 baseline (got ${fullLobbyReqPerMin})`
  );

  const reductionActivePct = ((baselineDuelPerMin - activeDuelReqPerMin) / baselineDuelPerMin) * 100;
  assert.ok(reductionActivePct >= 25, `Expected >=25% active duel reduction (got ${reductionActivePct.toFixed(1)}%)`);
  console.log(JSON.stringify({
   simulationPerMin: {
    baselineSingleClient: BASELINE_PER_CLIENT_PER_MIN,
    baselineDuel2Clients: baselineDuelPerMin,
    activeDuel2Clients: activeDuelReqPerMin,
    soloWaitingLobby1Client: soloLobbyReqPerMin,
    fullLobby2Clients: fullLobbyReqPerMin,
    hiddenMatch1Client: hiddenMatchReqPerMin,
    sustained429SingleClient: rateLimitedReqPerMin
   }
  }));
 } finally {
  await app.close();
 }
});

test('A23b: rematch capacity preserves connected state and vote until explicit retry; actual rate limit still backs off', async () => {
 let clock=1000000;
 const app=await startPrivateServer({dbPath:':memory:',port:0,maxRooms:1,now:()=>clock});
 try {
  const match=await setupRoomInMatch(app.url);
  await match.cmd(match.bt,'RESIGN');
  await match.cmd(match.wt,'SET_REMATCH',{accept:true});
  const other=await api(app.url,'POST','/rooms',{version:1,preset:'intro'});
  assert.equal(other.status,201);
  let rate=false;
  const black=createDeterministicClientEnv({origin:app.url,initialSession:{code:match.roomCode,seat:'b',token:match.bt},fetchHook:async(path,options,run)=>{
   if(rate&&options.method==='POST')return new Response(JSON.stringify({error:'RATE_LIMIT'}),{status:429,headers:{'content-type':'application/json','x-private-arbiter':'1','retry-after':'10'}});
   return run();
  }});
  await black.runClient();
  black.getEl('rematch').onclick(); await black.waitForIdle();
  assert.match(black.getEl('connection').textContent,/Arbitre connect/);
  assert.equal(black.getEl('rematch').disabled,false);
  assert.match(black.getEl('message').textContent,/Capacit/);
  const postCount=()=>black.fetchCalls.filter(c=>c.method==='POST').length;
  assert.equal(postCount(),1);
  await black.advanceBy(black.activePollDelay());
  assert.match(black.getEl('message').textContent,/Capacit/,'capacity feedback must survive normal sync');
  assert.match(black.getEl('connection').textContent,/Arbitre connect/);
  assert.equal(postCount(),1,'polling must not resend a refused vote');
  assert.deepEqual((await api(app.url,'GET','/rooms/'+match.roomCode,undefined,match.bt)).body.rematch,{w:true,b:false});
  rate=true;black.getEl('rematch').onclick();await black.waitForIdle();
  assert.match(black.getEl('connection').textContent,/satur/);
  assert.equal(black.getEl('rematch').disabled,true);
  assert.ok(black.activePollDelay()>=10000);
  await black.advanceBy(5000);
  assert.equal(postCount(),2);
  rate=false;clock+=35000;await black.advanceBy(10000);
  assert.equal(postCount(),2,'recovery does not resend vote');
  assert.match(black.getEl('connection').textContent,/Arbitre connect/);
  black.getEl('rematch').onclick();await black.waitForIdle();
  assert.equal(postCount(),3);
  assert.equal(black.getEl('rematchControls').hidden,true);
  assert.match(black.getEl('counter').textContent,/Action 0/);
  assert.equal((await api(app.url,'GET','/rooms/'+match.roomCode,undefined,match.bt)).body.round,2);
 } finally {await app.close();}
});

test('A24d: room command budget is a permanent business refusal, not recovering rate limit', async () => {
 const app=await startPrivateServer({dbPath:':memory:',port:0,maxCommands:8});
 try {
  const match=await setupRoomInMatch(app.url);
  await match.cmd(match.bt,'RESIGN'); // five accepted commands
  for(let i=0;i<20;i++)await match.cmd(match.wt,'SET_REMATCH',{accept:i%2===0});
  const black=createDeterministicClientEnv({origin:app.url,initialSession:{code:match.roomCode,seat:'b',token:match.bt}});
  await black.runClient();
  black.getEl('rematch').onclick();await black.waitForIdle();
  assert.match(black.getEl('connection').textContent,/Arbitre connect/);
  assert.match(black.getEl('message').textContent,/Limite de commandes atteinte/);
  assert.equal(black.getEl('leaveMatch').hidden,false);
  await black.advanceBy(black.activePollDelay());
  assert.match(black.getEl('message').textContent,/Limite de commandes atteinte/);
  assert.equal(black.fetchCalls.filter(c=>c.method==='POST').length,1);
  assert.deepEqual((await api(app.url,'GET','/rooms/'+match.roomCode,undefined,match.bt)).body.rematch,{w:false,b:false});
 } finally {await app.close();}
});

test('A24d: same-seat duplicated tabs cannot cast conflicting rematch votes or replay a prior round move',async()=>{
 const app=await startPrivateServer({dbPath:':memory:',port:0,maxRooms:4});
 try{
  const match=await setupRoomInMatch(app.url);
  await match.cmd(match.bt,'RESIGN');
  const initialSession={code:match.roomCode,seat:'w',token:match.wt};
  const first=createDeterministicClientEnv({origin:app.url,initialSession});
  const second=createDeterministicClientEnv({origin:app.url,initialSession});
  await Promise.all([first.runClient(),second.runClient()]);
  first.getEl('rematch').onclick();second.getEl('rematch').onclick();
  await Promise.all([first.waitForIdle(),second.waitForIdle()]);
  const path='/rooms/'+match.roomCode;
  const voted=(await api(app.url,'GET',path,undefined,match.wt)).body;
  assert.deepEqual(voted.rematch,{w:true,b:false});
  assert.equal(first.fetchCalls.filter(c=>c.method==='POST').length,1);
  assert.equal(second.fetchCalls.filter(c=>c.method==='POST').length,1);
  const oldVersion=voted.roomVersion;
  const refilled=await api(app.url,'POST',path+'/commands',{version:1,actionId:randomUUID(),expectedVersion:oldVersion,type:'SET_REMATCH',accept:true},match.bt);
  assert.equal(refilled.status,200);assert.equal(refilled.body.round,2);
  await Promise.all([first.advanceBy(first.activePollDelay()),second.advanceBy(second.activePollDelay())]);
  assert.equal(first.getEl('rematchControls').hidden,true);assert.equal(second.getEl('rematchControls').hidden,true);
  assert.match(first.getEl('counter').textContent,/Action 0/);
  const stale=await api(app.url,'POST',path+'/commands',{version:1,actionId:randomUUID(),expectedVersion:oldVersion,type:'SUBMIT_ACTION',expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}},match.wt);
  assert.equal(stale.status,409);assert.equal(stale.body.error,'STALE_STATE');
  assert.equal((await api(app.url,'GET',path,undefined,match.wt)).body.seq,0);
 }finally{await app.close();}
});

test('L18 display-only intent labels: opaque unknown anchors and absent historical evidence fall back safely',async()=>{
 const app=await startPrivateServer({dbPath:':memory:',port:0});
 try{
  const match=await setupRoomInMatch(app.url),path='/rooms/'+match.roomCode;
  const samples=[
   ['grave:QA-GRAVE-MISSING','a2',/Pièce capturée \(détail indisponible\).*A2/i],
   ['belly:QA-PREY-MISSING:d4','d5',/Proie non identifiée.*lanceur D4.*direction D5/i],
   ['mode:__proto__','a4',/Mode non identifié.*A4/i],
   ['unknown:QA-ANCHOR','unknown:QA-TARGET',/Source non identifiée.*Cible non identifiée/i],
   ['grave:QA-DUP-ONE','a2',/Rappeler Pion · 1\/2.*A2/i],
   ['grave:QA-DUP-TWO','a2',/Rappeler Pion · 2\/2.*A2/i],
   ['copy:a1:b2','c3',/Source A1.*Modèle B2.*C3/i],
   ['mode:slow','mode:slow',/Mode Ralentir/i]
  ];
  const sampleIntents=samples.map(([from,to])=>({kind:'spell',spellId:'pull',from,to}));
  const host=createDeterministicClientEnv({origin:app.url,initialSession:{code:match.roomCode,seat:'w',token:match.wt},fetchHook:async(url,options,run)=>{
   const response=await run();
   if(url!==path||options.method!=='GET'||!response.ok)return response;
   const projection=await response.json();
   projection.legal.push(...sampleIntents); // synthetic display-only boundary examples; none are submitted
   projection.game.players.w.grave=[{id:'QA-DUP-ONE',type:'p',color:'w'},{id:'QA-DUP-TWO',type:'p',color:'w'}];
   projection.lastEvent={seat:'w',seq:0,intent:sampleIntents[4]}; // no before delta; current matching grave must not be used for history
   return new Response(JSON.stringify(projection),{status:200,headers:response.headers});
  }});
  await host.runClient();
  const power=host.getEl('powers').children.map(w=>w.children[0]).find(card=>card?.dataset.spell==='pull');
  assert.ok(power&&!power.disabled);power.onclick();
  const options=host.getEl('intents').children;
  for(let n=0;n<sampleIntents.length;n++){
   const option=options.find(o=>o.value===JSON.stringify(sampleIntents[n]));
   assert.ok(option,'Opaque value remains unchanged');
   assert.match(option.text,samples[n][2]);
   assert.doesNotMatch(option.text,/QA-|grave:|belly:|mode:|__proto__/);
  }
  assert.match(host.getEl('lastEvent').textContent,/Pièce capturée \(détail indisponible\)/);
  assert.doesNotMatch(host.getEl('lastEvent').textContent,/Rappeler Pion|QA-/);
  assert.equal(host.fetchCalls.filter(c=>c.method==='POST').length,0);
 }finally{await app.close();}
});
