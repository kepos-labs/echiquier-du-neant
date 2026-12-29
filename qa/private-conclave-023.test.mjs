import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';
const token=()=>randomBytes(32).toString('base64url');
async function fixture(t,fn,opts={}){
 let time=1_000,app=await startPrivateServer({now:()=>time,...opts});
 const advance=ms=>{time+=ms;};
 const call=async(method,url,body,secret)=>{const res=await fetch(app.url+url,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(secret?{authorization:'Bearer '+secret}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:res.status,body:await res.json()};};
 const ok=r=>{assert.ok(r.status===200||r.status===201,JSON.stringify(r));return r.body;};
 const create=(extra={})=>call('POST','/rooms',{version:1,preset:'intro',hostColor:'w',...extra});
 const get=(r,secret=r.seatToken)=>call('GET','/rooms/'+r.roomCode,null,secret);
 const join=(r,extra={})=>call('POST','/rooms/'+r.roomCode+'/join',{version:1,...extra});
 const cmd=(r,s,type,extra={},id=randomUUID())=>call('POST','/rooms/'+r.roomCode+'/commands',{version:1,actionId:id,expectedVersion:s.roomVersion,type,...(s.clockPreset&&s.clockPreset!=='unlimited'&&['SET_READY','SUBMIT_ACTION'].includes(type)?{clockPreset:s.clockPreset}:{}),...extra},r.seatToken);
 const restart=async()=>{await app.close();app=await startPrivateServer({now:()=>time,...opts});};
 const play=async(w,b,state)=>{let s=ok(await cmd(w,state,'SELECT_FRAME',{frame:'mag'}));s=ok(await cmd(b,s,'SELECT_FRAME',{frame:'volt'}));s=ok(await cmd(w,s,'SET_READY',{ready:true}));s=ok(await cmd(b,s,'SET_READY',{ready:true}));assert.equal(s.status,'playing');return s;};
 try{await fn({advance,call,ok,create,get,join,cmd,restart,play});}finally{await app.close();}
}
test('presence follows authenticated seats without mutating match version, including reconnect and swap',t=>fixture(t,async({advance,ok,create,get,join,cmd,play})=>{
 const w=ok(await create()), b=ok(await join(w));let s=ok(await get(w));
 assert.deepEqual(s.presence,{w:'connected',b:'connected'});
 advance(20_001);
 const old=s.roomVersion;s=ok(await get(w));assert.equal(s.roomVersion,old);assert.equal(s.presence.b,'reconnecting');
 assert.equal((await get(b,token())).status,401);assert.equal(ok(await get(w)).presence.b,'reconnecting');
 advance(5000);s=ok(await cmd(w,s,'SET_SIDE',{color:'b'}));assert.deepEqual(s.presence,{w:'reconnecting',b:'connected'});
 assert.deepEqual(ok(await get(b)).presence,{w:'connected',b:'connected'});
 s=await play(b,w,s);advance(60_001);s=ok(await get(w));assert.equal(s.presence.w,'away');assert.equal(s.status,'playing');assert.equal(s.result,null);
 const resumed=ok(await get(b));assert.equal(resumed.seq,s.seq);assert.equal(resumed.roomVersion,s.roomVersion);assert.equal(resumed.presence.w,'connected');
}));
test('restart has reconnect grace but does not award loss on disconnection',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'void-023-conclave-'));try{
 await fixture(t,async({advance,ok,create,get,join,play,restart})=>{
  const w=ok(await create()),b=ok(await join(w));const initial=await play(w,b,b.state);await restart();
  const resumed=ok(await get(w));assert.equal(resumed.presence.b,'reconnecting');assert.equal(resumed.roomVersion,initial.roomVersion);
  advance(60001);const away=ok(await get(w));assert.equal(away.presence.b,'away');assert.equal(away.status,'playing');assert.equal(away.result,null);
  assert.equal(ok(await get(b)).presence.b,'connected');
 },{dbPath:path.join(dir,'rooms.sqlite')});
 }finally{assert.equal(path.dirname(path.resolve(dir)),path.resolve(tmpdir()));assert.ok(path.basename(dir).startsWith('void-023-conclave-'));await rm(dir,{recursive:true,force:true});}
});
import {createDeterministicClientEnv} from './private-sync-vm.mjs';
test('client updates advisory presence even when roomVersion is identical',async t=>{
 let time=1000;const app=await startPrivateServer({now:()=>time});t.after(()=>app.close());
 const post=async(path,body)=>{const res=await fetch(app.url+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return res.json();};
 const w=await post('/rooms',{version:1,preset:'intro',hostColor:'w'}),b=await post('/rooms/'+w.roomCode+'/join',{version:1});
 const host=createDeterministicClientEnv({origin:app.url,initialSession:{code:w.roomCode,seat:'w',token:w.seatToken}});
 await host.runClient();assert.match(host.getEl('opponentPresence').textContent,/répond/);
 time+=21000;await host.advanceBy(3000);assert.match(host.getEl('opponentPresence').textContent,/reconnexion/i);
 time+=20000;await host.advanceBy(3000);time+=20000;await host.advanceBy(3000);assert.match(host.getEl('opponentPresence').textContent,/absent/i);
 const back=await fetch(app.url+'/rooms/'+w.roomCode,{headers:{authorization:'Bearer '+b.seatToken}});assert.equal(back.status,200);await host.advanceBy(3000);assert.match(host.getEl('opponentPresence').textContent,/répond/);
});
test('mutual consent grants a separate read-only token, revocable and scoped to one room and round',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'void-023-conclave-'));try{
 await fixture(t,async({advance,call,ok,create,get,join,cmd,play,restart})=>{
  const w=ok(await create()),b=ok(await join(w)),room='/rooms/'+w.roomCode;
  const spectate=(secret,path=room)=>call('GET',path+'/spectate',null,secret);
  assert.equal((await spectate(w.seatToken)).status,401);
  let s=ok(await cmd(w,b.state,'SET_SPECTATOR',{accept:true}));assert.deepEqual(s.spectator,{w:true,b:false,token:null});
  assert.equal((await spectate(token())).status,401);
  s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));const secret=s.spectator.token;
  assert.match(secret,/^[A-Za-z0-9_-]{43}$/);assert.notEqual(secret,w.seatToken);assert.notEqual(secret,b.seatToken);
  assert.equal(ok(await get(w)).spectator.token,secret);
  const viewer=ok(await spectate(secret));assert.equal(viewer.game,null);assert.equal(viewer.status,'lobby');
  const unrelated=ok(await create());assert.equal((await spectate(secret,'/rooms/'+unrelated.roomCode)).status,401);
  assert.equal((await call('POST',room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:s.roomVersion,type:'SET_READY',ready:true},secret)).status,401);
  assert.equal((await get(w,secret)).status,401);
  assert.equal((await spectate(w.seatToken)).status,401);
  assert.equal((await call('POST',room+'/spectate',{version:1},secret)).status,405);
  s=await play(w,b,s);let v=ok(await spectate(secret));
  assert.equal(v.status,'playing');assert.equal(v.turn,'w');assert.equal(v.game.board.length,32);
  const forbidden=new Set(['token','spectatorToken','seatToken','localSeat','hostSeat','identity','legal','rngSeed','rollIndex','seen','rewardSeed','tokenHash','canonical','initialCanonical','creationHash','claim','stateDigest','beforeDigest','afterDigest','nonce','presence']);
  const check=x=>{if(x&&typeof x==='object')for(const [k,val] of Object.entries(x)){assert.ok(!forbidden.has(k),k);assert.notEqual(val,secret);assert.notEqual(val,w.seatToken);assert.notEqual(val,b.seatToken);check(val);}};
  check(v);
  await restart();v=ok(await spectate(secret));assert.equal(v.game.seq,0);
  advance(60001);ok(await spectate(secret));s=ok(await get(w));assert.equal(s.presence.b,'away','spectators never refresh seat presence');
  s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:false}));assert.equal(s.spectator.token,null);assert.equal((await spectate(secret)).status,401);
  s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));const fresh=s.spectator.token;assert.notEqual(fresh,secret);assert.equal((await spectate(secret)).status,401);assert.equal((await spectate(fresh)).status,200);
  s=ok(await cmd(w,s,'RESIGN'));s=ok(await cmd(w,s,'SET_REMATCH',{accept:true}));s=ok(await cmd(b,s,'SET_REMATCH',{accept:true}));assert.equal(s.round,2);assert.equal(s.spectator.token,null);assert.equal((await spectate(fresh)).status,401);
  const old=ok(await create());advance(25000);assert.equal((await spectate(secret,'/rooms/'+old.roomCode)).status,401);advance(5000);assert.equal((await get(old)).status,404);
 },{dbPath:path.join(dir,'rooms.sqlite')});
 }finally{assert.equal(path.dirname(path.resolve(dir)),path.resolve(tmpdir()));assert.ok(path.basename(dir).startsWith('void-023-conclave-'));await rm(dir,{recursive:true,force:true});}
});
test('spectator consent/revocation cannot spend the gameplay budget or win a race against a revoked link',t=>fixture(t,async({call,ok,create,get,join,cmd,play})=>{
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_SPECTATOR',{accept:true}));
 s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));const secret=s.spectator.token;
 s=await play(w,b,s);assert.equal(s.status,'playing');
 const simultaneous=await Promise.all([cmd(w,s,'SET_SPECTATOR',{accept:false}),cmd(b,s,'SET_SPECTATOR',{accept:false})]);assert.deepEqual(simultaneous.map(x=>x.status).sort(),[200,409]);
 assert.equal((await call('GET','/rooms/'+w.roomCode+'/spectate',null,secret)).status,401);
 const current=ok(await get(w));assert.equal(current.result,null);
},{maxCommands:6}));
test('spectator browser mode never uses an existing player seat and clears revoked projections',t=>fixture(t,async({ok,create,get,join,cmd,play,call})=>{
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_SPECTATOR',{accept:true}));s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));s=await play(w,b,s);const secret=s.spectator.token;
 const url='/rooms/'+w.roomCode;
 const env=createDeterministicClientEnv({origin:'http://local.invalid',initialPath:'/?room='+w.roomCode+'#spectator='+secret,initialSession:{code:w.roomCode,seat:'w',token:w.seatToken},fetchHook:async(input,init)=>{
  const raw=typeof input==='string'?input:input.url;const path=new URL(raw,'http://local.invalid').pathname;
  if(path==='/roster')return new Response('{}',{status:200,headers:{'content-type':'application/json','x-private-arbiter':'1'}});
  const auth=new Headers(init.headers).get('authorization');
  assert.equal(auth,'Bearer '+secret,'read-only client must never send cached seat credential');
  assert.equal(init.method,'GET');assert.equal(path,url+'/spectate');
  const r=await call('GET',path,null,secret);return new Response(JSON.stringify(r.body),{status:r.status,headers:{'content-type':'application/json','x-private-arbiter':'1'}});
 }});
 await env.runClient();assert.equal(env.getEl('spectatorPanel').hidden,false);assert.equal(env.getEl('entry').hidden,true);assert.equal(env.getEl('match').hidden,true);assert.equal(env.getEl('spectatorBoard').children.length,64);
 await cmd(w,s,'SET_SPECTATOR',{accept:false});await env.advanceBy(5000);assert.equal(env.getEl('spectatorBoard').children.length,0);assert.match(env.getEl('spectatorStatus').textContent,/révoqué/i);
}));
import {route as relayRoute} from '../worker/private-relay-protocol.mjs';
test('edge allowlist accepts only credential-header GET spectate, never mutation or query token',()=>{
 const url='https://example.pages.dev/rooms/ABCDEF0123456789/spectate';
 assert.equal(relayRoute(new URL(url),'GET'),true);assert.equal(relayRoute(new URL(url),'POST'),false);
 assert.equal(relayRoute(new URL(url+'?token=forbidden'),'GET'),false);
 assert.equal(relayRoute(new URL(url+'/extra'),'GET'),false);
});
test('host chooses a lobby clock, server charges elapsed time and increments only the ending turn',t=>fixture(t,async({advance,ok,create,get,join,cmd,play})=>{
 const w=ok(await create()),b=ok(await join(w));let s=b.state;
 assert.equal(s.clockPreset,'unlimited');assert.equal(s.clock,null);
 assert.equal((await cmd(b,s,'SET_CLOCK',{preset:'5+3'})).status,403);
 assert.equal((await cmd(w,s,'SET_CLOCK',{preset:'1+0'})).status,422);
 s=ok(await cmd(w,s,'SELECT_FRAME',{frame:'mag'}));s=ok(await cmd(w,s,'SET_READY',{ready:true}));
 s=ok(await cmd(w,s,'SET_CLOCK',{preset:'5+3'}));assert.equal(s.seats.w.ready,false);assert.equal(s.clockPreset,'5+3');
 s=await play(w,b,s);assert.deepEqual(s.clock,{remaining:{w:300000,b:300000},active:'w'});
 advance(1000);s=ok(await get(w));assert.deepEqual(s.clock,{remaining:{w:299000,b:300000},active:'w'});
 const original=s.roomVersion;
 s=ok(await cmd(w,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}}));assert.deepEqual(s.clock,{remaining:{w:302000,b:300000},active:'b'});
 assert.equal(s.roomVersion,original+1);
 advance(2000);s=ok(await cmd(b,s,'SUBMIT_ACTION',{expectedSeq:1,intent:{kind:'move',from:'e7',to:'e5'}}));assert.deepEqual(s.clock,{remaining:{w:302000,b:301000},active:'w'});
}));
test('bonus actions charge elapsed clock but cannot manufacture increments',t=>fixture(t,async({advance,ok,create,get,join,cmd})=>{
 const w=ok(await create()),b=ok(await join(w));let s=b.state;
 s=ok(await cmd(w,s,'SET_CLOCK',{preset:'15+10'}));
 s=ok(await cmd(w,s,'SELECT_FRAME',{frame:'chroma'}));s=ok(await cmd(b,s,'SELECT_FRAME',{frame:'volt'}));s=ok(await cmd(w,s,'SET_READY',{ready:true}));s=ok(await cmd(b,s,'SET_READY',{ready:true}));
 for(const step of ['e2e4','e7e6','e4e5','b8c6','g1f3','a7a6','b1c3','h7h6']){
  const side=s.turn==='w'?w:b;advance(1000);s=ok(await cmd(side,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:{kind:'move',from:step.slice(0,2),to:step.slice(2)}}));
 }
 assert.equal(s.turn,'w');const before=s.clock.remaining.w;advance(2000);
 s=ok(await cmd(w,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:{kind:'spell',spellId:'thorns',from:'e5',to:'e5'}}));
 assert.equal(s.turn,'b');assert.equal(s.clock.remaining.w,before-2000+10000);
 advance(1000);s=ok(await cmd(b,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:{kind:'move',from:'d7',to:'d5'}}));
 s=ok(await get(w));assert.equal(s.turn,'w');const bonus=s.legal.find(a=>a.kind==='spell'&&a.spellId==='thornstep'&&a.to==='d6');assert.ok(bonus);
 const wBefore=s.clock.remaining.w;advance(3000);s=ok(await cmd(w,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:bonus}));
 assert.equal(s.turn,'w');assert.equal(s.clock.active,'w');assert.equal(s.clock.remaining.w,wBefore-3000);
}));
test('timeout persists exactly once at the deadline, rejects concurrent move and survives restart/rematch',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'void-023-conclave-'));try{
 await fixture(t,async({advance,ok,create,get,join,cmd,play,restart})=>{
  const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_CLOCK',{preset:'5+3'}));s=await play(w,b,s);
  const started=s;advance(299999);await restart();s=ok(await get(w));assert.equal(s.status,'playing');assert.equal(s.clock.remaining.w,1);assert.equal(s.roomVersion,started.roomVersion);
  advance(1);const attempt=cmd(w,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});
  const [move,finished]=await Promise.all([attempt,get(b)]);assert.equal(move.status,409);
  const final=ok(finished);assert.equal(final.roomVersion,started.roomVersion+1);assert.equal(final.seq,0);assert.equal(final.status,'finished');assert.equal(final.result.winner,'b');assert.match(final.result.reason,/temps/i);
  assert.deepEqual(final.clock,{remaining:{w:0,b:300000},active:null});assert.deepEqual(ok(await get(w)).result,final.result);
  await restart();let next=ok(await get(w));assert.equal(next.roomVersion,final.roomVersion);assert.deepEqual(next.clock,final.clock);
  next=ok(await cmd(w,next,'SET_REMATCH',{accept:true}));next=ok(await cmd(b,next,'SET_REMATCH',{accept:true}));assert.equal(next.round,2);assert.equal(next.status,'lobby');assert.equal(next.clockPreset,'5+3');assert.equal(next.clock,null);
  next=await play(w,b,next);assert.deepEqual(next.clock,{remaining:{w:300000,b:300000},active:'w'});
 },{dbPath:path.join(dir,'rooms.sqlite')});
 }finally{assert.equal(path.dirname(path.resolve(dir)),path.resolve(tmpdir()));assert.ok(path.basename(dir).startsWith('void-023-conclave-'));await rm(dir,{recursive:true,force:true});}
});
test('a timed match requires both clients to acknowledge the visible clock format',t=>fixture(t,async({call,ok,create,get,join,cmd})=>{
 const w=ok(await create()),b=ok(await join(w)),room='/rooms/'+w.roomCode;
 let s=ok(await cmd(w,b.state,'SET_CLOCK',{preset:'5+3'}));s=ok(await cmd(w,s,'SELECT_FRAME',{frame:'mag'}));s=ok(await cmd(b,s,'SELECT_FRAME',{frame:'volt'}));
 const old=(player,type,payload)=>call('POST',room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:s.roomVersion,type,...payload},player.seatToken);
 let r=await old(w,'SET_READY',{ready:true});assert.equal(r.status,409);assert.equal(r.body.error,'CLOCK_CONFIRM_REQUIRED');assert.equal(ok(await get(w)).seats.w.ready,false);
 s=ok(await cmd(w,s,'SET_READY',{ready:true,clockPreset:'5+3'}));s=ok(await cmd(b,s,'SET_READY',{ready:true,clockPreset:'5+3'}));
 r=await old(w,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});assert.equal(r.status,409);assert.equal(r.body.error,'CLOCK_CONFIRM_REQUIRED');assert.equal(ok(await get(w)).seq,0);
}));
test('timed player UI shows both clocks, opts in to the visible format and refreshes without a move',t=>fixture(t,async({advance,ok,create,get,join,cmd,play,call})=>{
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_CLOCK',{preset:'5+3'}));
 s=ok(await cmd(w,s,'SELECT_FRAME',{frame:'mag'}));s=ok(await cmd(b,s,'SELECT_FRAME',{frame:'volt'}));s=ok(await cmd(b,s,'SET_READY',{ready:true}));
 const env=createDeterministicClientEnv({origin:'http://local.invalid',initialSession:{code:w.roomCode,seat:'w',token:w.seatToken},fetchHook:async(input,init)=>{
  if(input==='/roster'){const r=await call('GET','/roster');return new Response(JSON.stringify(r.body),{status:200,headers:{'content-type':'application/json','x-private-arbiter':'1'}});}
  const r=await call(init.method,input,init.body?JSON.parse(init.body):null,w.seatToken);return new Response(JSON.stringify(r.body),{status:r.status,headers:{'content-type':'application/json','x-private-arbiter':'1'}});
 }});
 await env.runClient();assert.equal(env.getEl('clockPreset').value,'5+3');assert.match(env.getEl('ready').textContent,/5\+3/);
 await env.getEl('ready').onclick();await env.advanceBy(3500);
 assert.equal(env.getEl('matchClock').hidden,false);assert.equal(env.getEl('clockW').textContent,'05:00');assert.equal(env.getEl('clockB').textContent,'05:00');
 advance(1000);await env.advanceBy(1000);assert.equal(env.getEl('clockW').textContent,'04:59');assert.equal(env.getEl('clockB').textContent,'05:00');
 assert.ok(env.fetchCalls.some(x=>x.body?.type==='SET_READY'&&x.body.clockPreset==='5+3'));
}));
test('a retried timed move is idempotent and a draw offer never pauses the clock',t=>fixture(t,async({advance,ok,create,get,join,cmd,play})=>{
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_CLOCK',{preset:'5+3'}));s=await play(w,b,s);const start=s,id=randomUUID(),intent={expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}};
 advance(1000);s=ok(await cmd(w,start,'SUBMIT_ACTION',intent,id));assert.equal(s.clock.remaining.w,302000);
 advance(2000);const retry=ok(await cmd(w,start,'SUBMIT_ACTION',intent,id));assert.equal(retry.duplicate,true);assert.equal(retry.clock.remaining.w,302000);assert.equal(retry.clock.remaining.b,298000);
 s=ok(await cmd(w,retry,'OFFER_DRAW'));assert.equal(s.clock.active,'b');
 advance(1000);s=ok(await cmd(b,s,'RESPOND_DRAW',{accept:true}));assert.deepEqual(s.clock,{remaining:{w:302000,b:297000},active:null});assert.equal(s.status,'finished');
 advance(10000);assert.deepEqual(ok(await get(w)).clock,s.clock);
}));
test('authorized spectators do not prolong the lobby and token follows the participants on camp exchange',t=>fixture(t,async({advance,call,ok,create,get,join,cmd})=>{
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_SPECTATOR',{accept:true}));s=ok(await cmd(w,s,'SET_SIDE',{color:'b'}));assert.deepEqual(s.spectator,{w:false,b:true,token:null});s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));const secret=s.spectator.token;
 s=ok(await cmd(w,s,'SET_SIDE',{color:'w'}));assert.equal(s.spectator.token,secret);
 advance(25000);assert.equal((await call('GET','/rooms/'+w.roomCode+'/spectate',null,secret)).status,200);
 advance(5000);assert.equal((await call('GET','/rooms/'+w.roomCode+'/spectate',null,secret)).status,404);assert.equal((await get(w)).status,404);
}));
test('spectator rate limit is independent of the reserved gameplay quota',t=>fixture(t,async({call,ok,create,get,join,cmd})=>{
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_SPECTATOR',{accept:true}));s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));const secret=s.spectator.token;
 const poll=()=>call('GET','/rooms/'+w.roomCode+'/spectate',null,secret);
 assert.equal((await poll()).status,200);assert.equal((await poll()).status,200);
 for(let i=0;i<30;i++)assert.equal((await poll()).status,429);
 s=ok(await get(w));assert.equal(s.status,'lobby');s=ok(await cmd(w,s,'SET_SPECTATOR',{accept:false}));assert.equal(s.spectator.token,null);
},{maxRequestsPerMinute:20,maxGlobalRequestsPerMinute:20,maxSpectatorRequestsPerMinute:2,maxGlobalSpectatorRequestsPerMinute:2}));
test('spectator polling respects Retry-After and slows when hidden',async()=>{
 const code='ABCDEF0123456789',secret=token();let requests=0;
 const env=createDeterministicClientEnv({origin:'http://local.invalid',initialPath:'/?room='+code+'#spectator='+secret,fetchHook:async(input)=>{
  if(input==='/roster')return new Response('{}',{headers:{'content-type':'application/json','x-private-arbiter':'1'}});
  requests++;if(requests===1)return new Response('{"error":"RATE_LIMIT"}',{status:429,headers:{'content-type':'application/json','x-private-arbiter':'1','retry-after':'15'}});
  return new Response(JSON.stringify({version:1,roomCode:code,roomVersion:0,round:1,status:'lobby',turn:null,seats:{w:null,b:null},game:null,clockPreset:'unlimited',clock:null}),{headers:{'content-type':'application/json','x-private-arbiter':'1'}});
 }});
 await env.runClient();assert.equal(requests,1);await env.advanceBy(5000);assert.equal(requests,1);
 await env.setVisibility(true);await env.advanceBy(15000);assert.equal(requests,2);await env.advanceBy(5000);assert.equal(requests,2);
 await env.advanceBy(15000);assert.equal(requests,3);
});
test('hash-only spectator navigation suspends player controls until reload',t=>fixture(t,async({call,ok,create,get,join,cmd})=>{
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SELECT_FRAME',{frame:'mag'}));
 const env=createDeterministicClientEnv({origin:'http://local.invalid',initialPath:'/?room='+w.roomCode,initialSession:{code:w.roomCode,seat:'w',token:w.seatToken},fetchHook:async(input,init)=>{
  const r=await call(init.method,input,init.body?JSON.parse(init.body):null,input==='/roster'?null:w.seatToken);return new Response(JSON.stringify(r.body),{status:r.status,headers:{'content-type':'application/json','x-private-arbiter':'1'}});
 }});
 await env.runClient();assert.equal(env.getEl('lobby').hidden,false);let reloads=0;env.location.reload=()=>{reloads++;};const before=env.fetchCalls.length;
 env.location.href+=' #spectator='+token();env.location.href=env.location.href.replace(' #','#');await env.emitWindow('hashchange');
 assert.equal(reloads,1);assert.equal(env.getEl('lobby').hidden,true);await env.getEl('ready').onclick();await env.advanceBy(5000);assert.equal(env.fetchCalls.length,before);
}));
test('a control-only version change cannot steal a timed move at the final millisecond',t=>fixture(t,async({advance,ok,create,get,join,cmd,play})=>{
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_CLOCK',{preset:'5+3'}));s=await play(w,b,s);const before=s;
 advance(299999);s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));s=ok(await cmd(b,s,'OFFER_DRAW'));assert.equal(s.seq,0);assert.equal(s.clock.remaining.w,1);
 s=ok(await cmd(w,before,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}}));assert.equal(s.seq,1);assert.equal(s.clock.remaining.w,3001);assert.equal(s.status,'playing');assert.equal(s.drawOffer,null);
 const illegalStale=await cmd(b,before,'SUBMIT_ACTION',{expectedSeq:1,intent:{kind:'move',from:'e7',to:'e5'}});assert.equal(illegalStale.status,409);
 const roundOneVersion=s.roomVersion;
 s=ok(await cmd(w,s,'RESIGN'));s=ok(await cmd(w,s,'SET_REMATCH',{accept:true}));s=ok(await cmd(b,s,'SET_REMATCH',{accept:true}));s=await play(w,b,s);
 assert.equal(s.round,2);const staleRound=await cmd(w,{...s,roomVersion:roundOneVersion},'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});assert.equal(staleRound.status,409);assert.equal(ok(await get(w)).seq,0);
}));
import {DatabaseSync} from 'node:sqlite';
test('startup settles an elapsed deadline in SQLite before any player read',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'void-023-conclave-'));const dbPath=path.join(dir,'rooms.sqlite');try{
 await fixture(t,async({advance,ok,create,get,join,cmd,play,restart})=>{
  const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_CLOCK',{preset:'5+3'}));s=await play(w,b,s);const started=s.roomVersion;
  advance(300000);await restart();const db=new DatabaseSync(dbPath,{readOnly:true});
  try{const row=db.prepare('SELECT version,body FROM rooms WHERE code=?').get(w.roomCode),saved=JSON.parse(row.body);assert.equal(row.version,started+1);assert.equal(saved.status,'finished');assert.equal(saved.result.winner,'b');assert.equal(saved.clock.active,null);assert.equal(saved.clock.remaining.w,0);}
  finally{db.close();}
  assert.equal(ok(await get(w)).roomVersion,started+1);
 },{dbPath});
 }finally{assert.equal(path.dirname(path.resolve(dir)),path.resolve(tmpdir()));assert.ok(path.basename(dir).startsWith('void-023-conclave-'));await rm(dir,{recursive:true,force:true});}
});
test('explicit clock acknowledgement must match even unlimited; absent legacy format stays valid',t=>fixture(t,async({create,join,cmd,get,ok,call})=>{
 const w=ok(await create()),b=ok(await join(w));let s=b.state;
 s=ok(await cmd(w,s,'SET_CLOCK',{preset:'5+3'}));
 s=ok(await cmd(w,s,'SELECT_FRAME',{frame:'mag'}));s=ok(await cmd(b,s,'SELECT_FRAME',{frame:'volt'}));
 s=ok(await cmd(w,s,'SET_READY',{ready:true}));
 const rejectWrong=await cmd(w,s,'SET_READY',{ready:false,clockPreset:'unlimited'});
 assert.equal(rejectWrong.status,409);assert.equal(rejectWrong.body.error,'CLOCK_CONFIRM_REQUIRED');
 assert.equal(ok(await get(w)).seats.w.ready,true);
 // A legacy client can cancel readiness without asserting a cadence.
 const cancel=ok(await call('POST','/rooms/'+w.roomCode+'/commands',{version:1,actionId:randomUUID(),expectedVersion:s.roomVersion,type:'SET_READY',ready:false},w.seatToken));
 assert.equal(cancel.seats.w.ready,false);s=ok(await cmd(w,cancel,'SET_CLOCK',{preset:'unlimited'}));
 const wrong=await cmd(w,s,'SET_READY',{ready:true,clockPreset:'5+3'});
 assert.equal(wrong.status,409);assert.equal(wrong.body.error,'CLOCK_CONFIRM_REQUIRED');
 let current=ok(await get(w));assert.equal(current.roomVersion,s.roomVersion);assert.equal(current.seats.w.ready,false);
 // Both absent (legacy) and explicitly matching unlimited are accepted.
 current=ok(await cmd(w,current,'SET_READY',{ready:true,clockPreset:'unlimited'}));current=ok(await cmd(b,current,'SET_READY',{ready:true}));
 assert.equal(current.status,'playing');assert.equal(current.clock,null);
 const intent={expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}};
 const contradiction=await cmd(w,current,'SUBMIT_ACTION',{...intent,clockPreset:'15+10'});
 assert.equal(contradiction.status,409);assert.equal(contradiction.body.error,'CLOCK_CONFIRM_REQUIRED');
 const unchanged=ok(await get(w));assert.equal(unchanged.roomVersion,current.roomVersion);assert.equal(unchanged.seq,0);
 const move=ok(await cmd(w,unchanged,'SUBMIT_ACTION',intent));assert.equal(move.seq,1);assert.equal(move.clock,null);
 const move2=ok(await cmd(b,move,'SUBMIT_ACTION',{expectedSeq:1,intent:{kind:'move',from:'e7',to:'e5'},clockPreset:'unlimited'}));assert.equal(move2.seq,2);assert.equal(move2.clock,null);
}));
test('live game clock follows monotonic elapsed time despite wall rollback/forward jump; deadline remains exact',t=>{
 let wall=1_000_000,mono=0;
 return fixture(t,async({create,join,cmd,get,ok,play})=>{
  const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_CLOCK',{preset:'5+3'}));s=await play(w,b,s);const started=s.roomVersion;
  mono+=100000;wall+=100000;s=ok(await get(w));assert.equal(s.clock.remaining.w,200000);
  wall-=50000;mono+=1000;s=ok(await get(w));assert.equal(s.clock.remaining.w,199000,'wall rollback must not refund 50s');
  assert.equal(s.roomVersion,started);
  wall+=600000;mono+=1000;s=ok(await get(w));assert.equal(s.clock.remaining.w,198000,'wall forward jump must not flag out');
  assert.equal(s.status,'playing');assert.equal(s.presence.b,'away','presence still follows wall-time policy');
  mono+=197999;s=ok(await get(w));assert.equal(s.status,'playing');assert.equal(s.clock.remaining.w,1);
  mono+=1;const [attempt,poll]=await Promise.all([cmd(w,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}}),get(b)]);
  assert.equal(attempt.status,409);const final=ok(poll);assert.equal(final.roomVersion,started+1);assert.equal(final.seq,0);assert.equal(final.status,'finished');assert.equal(final.result.winner,'b');assert.equal(final.clock.remaining.w,0);
 },{now:()=>wall,monotonicNow:()=>mono});
});
test('monotonic bonus action charges elapsed time exactly once across wall jumps',t=>{
 let wall=1_000_000,mono=0;const advanceBoth=ms=>{wall+=ms;mono+=ms;};
 return fixture(t,async({create,join,cmd,get,ok})=>{
  const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_CLOCK',{preset:'5+3'}));
  s=ok(await cmd(w,s,'SELECT_FRAME',{frame:'chroma'}));s=ok(await cmd(b,s,'SELECT_FRAME',{frame:'volt'}));s=ok(await cmd(w,s,'SET_READY',{ready:true}));s=ok(await cmd(b,s,'SET_READY',{ready:true}));
  for(const step of ['e2e4','e7e6','e4e5','b8c6','g1f3','a7a6','b1c3','h7h6']){
   advanceBoth(1000);s=ok(await cmd(s.turn==='w'?w:b,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:{kind:'move',from:step.slice(0,2),to:step.slice(2)}}));
  }
  s=ok(await cmd(w,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:{kind:'spell',spellId:'thorns',from:'e5',to:'e5'}}));
  s=ok(await cmd(b,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:{kind:'move',from:'d7',to:'d5'}}));
  s=ok(await get(w));const bonus=s.legal.find(a=>a.kind==='spell'&&a.spellId==='thornstep'&&a.to==='d6');assert.ok(bonus);const before=s.clock.remaining.w;
  mono+=3000;wall-=30000;s=ok(await cmd(w,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:bonus}));
  assert.equal(s.turn,'w');assert.equal(s.clock.remaining.w,before-3000);assert.equal(s.clock.active,'w');
  mono+=1000;wall+=200000;const legal=s.legal.find(a=>a.kind==='move');assert.ok(legal);
  s=ok(await cmd(w,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:legal}));assert.equal(s.turn,'b');assert.equal(s.clock.remaining.w,before-4000+3000);
 },{now:()=>wall,monotonicNow:()=>mono});
});
test('monotonic clock reanchors to trusted UTC on normal SQLite restart; legacy unlimited envelope unchanged',async t=>{
 let wall=1_000_000,mono=0;
 const dir=await mkdtemp(path.join(tmpdir(),'void-023-conclave-'));try{
  await fixture(t,async({create,join,cmd,get,ok,play,restart,call})=>{
   const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_CLOCK',{preset:'5+3'}));s=await play(w,b,s);const version=s.roomVersion;
   wall+=10000;mono+=10000;assert.equal(ok(await get(w)).clock.remaining.w,290000);
   wall+=10000;mono=0;await restart();s=ok(await get(b));assert.equal(s.clock.remaining.w,280000);assert.equal(s.roomVersion,version);
   const legacy=ok(await call('POST','/rooms',{version:1,preset:'intro'}));const guest=ok(await join(legacy));
   const ls=await play(legacy,guest,guest.state);assert.equal(Object.hasOwn(ls,'clock'),false);assert.equal(Object.hasOwn(ls,'clockPreset'),false);
   wall+=600000;mono+=1000;const l=ok(await get(legacy));assert.equal(l.status,'playing');assert.equal(l.roomVersion,ls.roomVersion);assert.equal(Object.hasOwn(l,'clock'),false);
  },{dbPath:path.join(dir,'rooms.sqlite'),now:()=>wall,monotonicNow:()=>mono});
 }finally{assert.equal(path.dirname(path.resolve(dir)),path.resolve(tmpdir()));assert.ok(path.basename(dir).startsWith('void-023-conclave-'));await rm(dir,{recursive:true,force:true});}
});
