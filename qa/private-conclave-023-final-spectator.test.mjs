import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';
import {startPrivateServer} from '../server/private-server.mjs';
import {createDeterministicClientEnv} from './private-sync-vm.mjs';
import {newGame,playMove,isCheck,FRAME_TIERS,outcome} from '../public/echiquier/engine.mjs';
import {newPrivateGame} from '../server/private-rng.mjs';
import {projectPublic,privateIntents,applyIntent} from '../public/echiquier/match-codec.mjs';
const token=()=>randomBytes(32).toString('base64url'),code='ABCDEF0123456789';
function view(g,version,preset='unlimited',clock=null){const game=projectPublic(g);delete game.freeActions;return {version:1,roomCode:code,roomVersion:version,round:1,status:'playing',turn:g.chess.turn(),check:isCheck(g),result:null,seats:{w:{frame:g.frames.w,ready:true},b:{frame:g.frames.b,ready:true}},game,clockPreset:preset,clock};}
function spectator(samples){let n=0;return createDeterministicClientEnv({origin:'http://local.invalid',initialPath:'/?room='+code+'#spectator='+token(),fetchHook:async input=>new Response(input==='/roster'?'{}':JSON.stringify(samples[Math.min(samples.length-1,n++)]),{headers:{'content-type':'application/json','x-private-arbiter':'1'}})});}
test('oversized duplicate terrain cannot poison the accepted spectator board version',async()=>{
 const g=newGame('mag','volt'),first=view(g,1);assert.ok(playMove(g,'e2','e4'));const next=view(g,2),bad=structuredClone(next);
 // The producer can project at most two terrain DTOs per square (terrain + corrosion).
 bad.game.terrain=Array.from({length:129},()=>({square:'e4',terrainKind:'fire',mode:null,group:null,kind:'hazard',icon:'!',label:'TERRAIN IMPOSSIBLE',rule:'',owner:'b',turns:1,exit:null}));
 const env=spectator([first,bad,next]);const square=()=>env.getEl('spectatorBoard').children.find(e=>e.dataset.square==='e4');
 await env.runClient();await env.advanceBy(5000);const stale=env.getEl('spectatorStatus').textContent;await env.advanceBy(5000);
 console.log('oversized_terrain_result',JSON.stringify({stale,finalStatus:env.getEl('spectatorStatus').textContent,terrain:square().dataset.terrain,extraLabel:square().getAttribute('aria-label')?.includes('TERRAIN IMPOSSIBLE')}));
 assert.match(stale,/Dernière/);assert.notEqual(square().dataset.terrain,'hazard');assert.equal(square().getAttribute('aria-label')?.includes('TERRAIN IMPOSSIBLE'),false);
});
test('a same-round malformed format switch does not remove a running spectator clock',async()=>{
 const g=newGame('mag','volt'),first=view(g,1,'5+3',{remaining:{w:300000,b:300000},active:'w'});assert.ok(playMove(g,'e2','e4'));const next=view(g,2,'5+3',{remaining:{w:302000,b:300000},active:'b'}),bad={...next,clockPreset:'unlimited',clock:null};
 const env=spectator([first,bad,next]);await env.runClient();await env.advanceBy(5000);const hidden=env.getEl('spectatorClock').hidden,stale=env.getEl('spectatorStatus').textContent;await env.advanceBy(5000);
 console.log('format_switch_result',JSON.stringify({hidden,stale,finalHidden:env.getEl('spectatorClock').hidden}));
 assert.equal(hidden,false);assert.match(stale,/Dernière/);assert.equal(env.getEl('spectatorClock').hidden,false);
});
test('actual anomaly matches accept public projections across consecutive moves and powers',async()=>{
 const ids=FRAME_TIERS[4].keys;let count=0,powers=0,longest=0;
 for(let i=0;i<ids.length;i++){
  let g=newPrivateGame(ids[i],ids[(i+1)%ids.length]),samples=[view(g,0)];
  for(let n=0;n<36&&!outcome(g);n++){
   const all=privateIntents(g),spells=all.filter(a=>a.kind==='spell'),moves=all.filter(a=>a.kind==='move');if(!all.length)break;
   const options=spells.length&&n%3!==0?spells:moves.length?moves:all;
   const a=options[(n*17+i*7)%options.length],r=await applyIntent(g,{seat:g.chess.turn(),actionId:randomUUID(),expectedSeq:g.log.length,intent:a});
   assert.ok(r.ok,JSON.stringify({frame:ids[i],n,a,code:r.code}));g=r.state;count++;if(a.kind==='spell')powers++;longest=Math.max(longest,g.log.length);const v=view(g,n+1);
   const end=outcome(g);if(end){v.status='finished';v.result=end;}samples.push(v);
  }
  const env=spectator(samples);await env.runClient();for(let n=1;n<samples.length;n++){await env.advanceBy(5000);assert.equal(env.getEl('connection').textContent,'Spectateur connecté · lecture seule',ids[i]+' seq '+n);assert.equal(env.getEl('spectatorBoard').children.length,64);}
 }
 console.log('anomaly_sequences',JSON.stringify({matches:ids.length,actions:count,powers,longest}));assert.ok(count>=90);assert.ok(powers>0);
});
test('in-flight player sync cannot erase seat after hash-only spectator navigation',async t=>{
 const app=await startPrivateServer();t.after(()=>app.close());const res=await fetch(app.url+'/rooms',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({version:1,preset:'intro',hostColor:'w'})});const w=await res.json();
 let getCount=0,release,started;const pending=new Promise(r=>release=r),entered=new Promise(r=>started=r);
 const env=createDeterministicClientEnv({origin:app.url,initialPath:'/?room='+w.roomCode,initialSession:{code:w.roomCode,seat:w.seat,token:w.seatToken},fetchHook:async(input,init,run)=>{
  if(input==='/rooms/'+w.roomCode&&++getCount===2){started();await pending;return new Response('{"error":"UNAUTHENTICATED"}',{status:401,headers:{'content-type':'application/json','x-private-arbiter':'1'}});}return run();
 }});
 await env.runClient();let reloads=0;env.location.reload=()=>reloads++;const saved=env.sessionStorage.getItem('void-chess.private.session.v1'),tick=env.advanceBy(3000);await entered;
 env.location.href+='#spectator='+token();await env.emitWindow('hashchange');release();await tick;await env.advanceBy(30000);
 assert.equal(reloads,1);assert.equal(env.sessionStorage.getItem('void-chess.private.session.v1'),saved);assert.equal(getCount,2);assert.equal(env.getEl('lobby').hidden,true);
});
test('abrupt SQLite restart preserves observation consent, committed board and idempotent revocation',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'void-023-final-crash-'));let child,url;
 async function boot(){
  child=spawn(process.execPath,['server/private-server.mjs'],{env:{...process.env,PRIVATE_DB:path.join(dir,'rooms.sqlite'),PRIVATE_PORT:'0'},windowsHide:true,stdio:['ignore','pipe','pipe']});
  url=await new Promise((ok,fail)=>{let buf='';const timer=setTimeout(()=>fail(Error('server boot timeout')),8000);child.stdout.on('data',d=>{buf+=d.toString();const m=buf.match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timer);ok(m[0]);}});child.once('exit',c=>{clearTimeout(timer);fail(Error('server exited '+c));});});
 }
 async function crash(){if(child.exitCode!==null||child.signalCode)return;await new Promise(r=>{child.once('exit',r);child.kill('SIGKILL');});}
 const call=async(method,route,body,secret)=>{const r=await fetch(url+route,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(secret?{authorization:'Bearer '+secret}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()};};
 const ok=r=>{assert.ok(r.status===200||r.status===201,JSON.stringify(r));return r.body;};
 try{
  await boot();const w=ok(await call('POST','/rooms',{version:1,preset:'intro',hostColor:'w'})),room='/rooms/'+w.roomCode,b=ok(await call('POST',room+'/join',{version:1}));let s=b.state;
  const cmd=async(p,type,extra={},id=randomUUID())=>{s=ok(await call('POST',room+'/commands',{version:1,expectedVersion:s.roomVersion,actionId:id,type,...extra},p.seatToken));return s;};
  await cmd(w,'SET_SPECTATOR',{accept:true});await cmd(b,'SET_SPECTATOR',{accept:true});const secret=s.spectator.token;
  await cmd(w,'SELECT_FRAME',{frame:'mag'});await cmd(b,'SELECT_FRAME',{frame:'volt'});await cmd(w,'SET_READY',{ready:true});await cmd(b,'SET_READY',{ready:true});await cmd(w,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});
  const seen=ok(await call('GET',room+'/spectate',null,secret));assert.equal(seen.game.seq,1);await crash();await boot();
  const restored=ok(await call('GET',room+'/spectate',null,secret));assert.deepEqual(restored,seen);assert.equal(ok(await call('GET',room,null,w.seatToken)).spectator.token,secret);
  // Revocation may or may not have reached COMMIT at process death. Exact
  // idempotent retry must leave one authoritative revoked state either way.
  const revoke={version:1,expectedVersion:s.roomVersion,actionId:randomUUID(),type:'SET_SPECTATOR',accept:false};
  const uncertain=call('POST',room+'/commands',revoke,w.seatToken).catch(()=>null);await new Promise(r=>setTimeout(r,2));await crash();await uncertain;await boot();
  s=ok(await call('POST',room+'/commands',revoke,w.seatToken));assert.equal(s.roomVersion,seen.roomVersion+1);assert.equal(s.spectator.token,null);assert.equal((await call('GET',room+'/spectate',null,secret)).status,401);
  await cmd(w,'SET_SPECTATOR',{accept:true});assert.notEqual(s.spectator.token,secret);assert.equal((await call('GET',room+'/spectate',null,s.spectator.token)).status,200);assert.equal((await call('GET',room+'/spectate',null,secret)).status,401);
 }finally{await crash();assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-023-final-crash-'));await rm(dir,{recursive:true,force:true});}
});
test('spectator accepts a cadence change while preparing a round and a new lobby after a finished round',async()=>{
 const g=newGame('mag','volt'),initial=view(g,1),lobby={...initial,status:'lobby',turn:null,game:null,clock:null};
 const prepare={...lobby,roomVersion:2,clockPreset:'5+3'},playing=view(g,3,'5+3',{remaining:{w:300000,b:300000},active:'w'});
 const finished={...playing,roomVersion:4,status:'finished',result:{type:'win',winner:'b',reason:'Temps écoulé'},clock:{remaining:{w:0,b:300000},active:null}};
 const rematch={...lobby,roomVersion:5,round:2,clockPreset:'15+10'};
 const env=spectator([lobby,prepare,playing,finished,rematch]);await env.runClient();assert.match(env.getEl('spectatorStatus').textContent,/attente/i);
 await env.advanceBy(5000);assert.match(env.getEl('spectatorStatus').textContent,/attente/i);
 await env.advanceBy(5000);assert.equal(env.getEl('spectatorClock').hidden,false);assert.equal(env.getEl('spectatorBoard').children.length,64);
 await env.advanceBy(5000);assert.match(env.getEl('spectatorStatus').textContent,/Temps écoulé/);
 await env.advanceBy(5000);assert.match(env.getEl('spectatorStatus').textContent,/attente/i);assert.equal(env.getEl('spectatorBoard').children.length,0);assert.equal(env.getEl('spectatorClock').hidden,true);
});
test('oversized chunked spectator response is rejected before parsing and the valid retry is rendered',async()=>{
 const g=newGame('mag','volt'),start=view(g,1);assert.ok(playMove(g,'e2','e4'));const next=view(g,2);
 let n=0,cancelled=false;const headers={'content-type':'application/json','x-private-arbiter':'1'};
 const env=createDeterministicClientEnv({origin:'http://local.invalid',initialPath:'/?room='+code+'#spectator='+token(),fetchHook:async input=>{
  if(input==='/roster')return new Response('{}',{headers});
  n++;if(n===2){let i=0;return new Response(new ReadableStream({pull(controller){i++;controller.enqueue(new Uint8Array(1024*1024));if(i===20)controller.close();},cancel(){cancelled=true;}}),{headers});}
  return new Response(JSON.stringify(n===1?start:next),{headers});
 }});
 await env.runClient();await env.advanceBy(5000);assert.equal(cancelled,true);assert.match(env.getEl('spectatorStatus').textContent,/Dernière/);
 await env.advanceBy(5000);assert.match(env.getEl('spectatorStatus').textContent,/Action 1/);assert.equal(env.getEl('spectatorBoard').children.find(e=>e.dataset.square==='e4').classList.contains('occupied'),true);
});
