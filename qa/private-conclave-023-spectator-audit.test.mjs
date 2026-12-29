import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {startPrivateServer} from '../server/private-server.mjs';
import {createDeterministicClientEnv} from './private-sync-vm.mjs';
const token=()=>randomBytes(32).toString('base64url');
function fixture(app,proxy=null){
 const call=async(method,route,body,secret,ip='192.0.2.1',headers={})=>{
  const r=await fetch(app.url+route,{method,headers:{...(proxy?{'x-private-proxy-token':proxy.secret,'x-private-client-ip':ip,...(method==='POST'?{origin:proxy.origin}:{})}:{}),...(body?{'content-type':'application/json'}:{}),...(secret?{authorization:'Bearer '+secret}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,body:await r.json(),retryAfter:r.headers.get('retry-after')};
 };
 const ok=r=>{assert.ok(r.status===200||r.status===201,JSON.stringify(r));return r.body;};
 const create=(extra={})=>call('POST','/rooms',{version:1,preset:'all-safe',hostColor:'w',...extra});
 const cmd=(p,s,type,extra={},id=randomUUID())=>call('POST','/rooms/'+p.roomCode+'/commands',{version:1,expectedVersion:s.roomVersion,actionId:id,type,...extra},p.seatToken);
 const get=(p,secret=p.seatToken)=>call('GET','/rooms/'+p.roomCode,null,secret);
 const join=p=>call('POST','/rooms/'+p.roomCode+'/join',{version:1});
 return {call,ok,create,cmd,get,join};
}
test('missing guest must not be shown consenting after host switches camps',async t=>{
 const app=await startPrivateServer();t.after(()=>app.close());const {ok,create,cmd,join,get}=fixture(app);
 const host=ok(await create());let s=ok(await cmd(host,host.state,'SET_SPECTATOR',{accept:true}));
 assert.deepEqual(s.spectator,{w:true,b:false,token:null});
 s=ok(await cmd(host,s,'SET_SIDE',{color:'b'}));assert.equal(s.seats.w,null);assert.equal(s.presence.w,'waiting');
 assert.deepEqual(s.spectator,{w:false,b:true,token:null},'empty white seat cannot consent');
});
test('spectator should not poll again before explicit server Retry-After',async()=>{
 const code='ABCDEF0123456789',secret=token();const stamps=[];
 const env=createDeterministicClientEnv({origin:'http://local.invalid',initialPath:'/?room='+code+'#spectator='+secret,fetchHook:async(input,init,run,now)=>{
  if(input==='/roster')return new Response('{}',{headers:{'content-type':'application/json','x-private-arbiter':'1'}});
  stamps.push(now);return new Response('{"error":"SPECTATOR_RATE_LIMIT"}',{status:429,headers:{'content-type':'application/json','retry-after':'59','x-private-arbiter':'1'}});
 }});
 await env.runClient();await env.advanceBy(58999);
 assert.equal(stamps.length,1,'server asked to wait 59 seconds');await env.advanceBy(1);assert.deepEqual(stamps.map(x=>x-stamps[0]),[0,59000]);
});
test('proxy global spectator cap cannot drain allocated player quota, even across many client IPs',async t=>{
 const proxy={secret:token(),origin:'https://example.invalid'};const app=await startPrivateServer({publicOrigin:proxy.origin,proxyToken:proxy.secret,maxRequestsPerMinute:20,maxGlobalRequestsPerMinute:20,maxSpectatorRequestsPerMinute:10,maxGlobalSpectatorRequestsPerMinute:2});t.after(()=>app.close());
 const {ok,create,join,cmd,get,call}=fixture(app,proxy);const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_SPECTATOR',{accept:true}));s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));const secret=s.spectator.token,route='/rooms/'+w.roomCode+'/spectate';
 for(let i=1;i<=12;i++){const r=await call('GET',route,null,secret,'192.0.2.'+(i+100));assert.equal(r.status,i<=2?200:429);if(i>2)assert.ok(Number(r.retryAfter)>=1);}
 assert.equal((await get(w)).status,200);assert.equal((await get(b)).status,200);s=ok(await cmd(w,s,'SET_SPECTATOR',{accept:false}));assert.equal(s.spectator.token,null);
});
test('legacy protocol remains untimed, no observation and no presence extension',async t=>{
 const app=await startPrivateServer();t.after(()=>app.close());const {ok,call,join,cmd,get}=fixture(app);
 const w=ok(await call('POST','/rooms',{version:1,preset:'intro'})),b=ok(await join(w));const s=ok(await get(w));for(const key of ['presence','spectator','clock','clockPreset','hostSeat'])assert.equal(Object.hasOwn(s,key),false,key);
 assert.equal((await cmd(w,s,'SET_SPECTATOR',{accept:true})).status,409);assert.equal((await cmd(w,s,'SET_CLOCK',{preset:'5+3'})).status,409);
 assert.equal((await call('GET','/rooms/'+w.roomCode+'/spectate',null,w.seatToken)).status,401);
});
test('private Koumei spectator projection does not expose private future randomness, seats, legal actions, canonical or token',async t=>{
 const app=await startPrivateServer({enableKoumei:true});t.after(()=>app.close());const {ok,create,join,cmd,get,call}=fixture(app);
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_SPECTATOR',{accept:true}));s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));const secret=s.spectator.token;
 for(const [p,frame] of [[w,'koumei'],[b,'volt']])s=ok(await cmd(p,s,'SELECT_FRAME',{frame}));s=ok(await cmd(w,s,'SET_READY',{ready:true}));s=ok(await cmd(b,s,'SET_READY',{ready:true}));
 const view=ok(await call('GET','/rooms/'+w.roomCode+'/spectate',null,secret));assert.equal(view.game.players.w.frame,'koumei');assert.equal(view.game.log.length,0);
 const forbidden=/^(?:token|spectatorToken|seatToken|localSeat|hostSeat|identity|legal|freeActions|rngSeed|rollIndex|rewardSeed|tokenHash|canonical|initialCanonical|creationHash|claim|stateDigest|beforeDigest|afterDigest|nonce|presence|seen|actionVersion)$/i;
 const scan=x=>{if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){assert.equal(forbidden.test(k),false,k);assert.notEqual(v,w.seatToken);assert.notEqual(v,b.seatToken);assert.notEqual(v,secret);scan(v)}};scan(view);
 const base='/rooms/'+w.roomCode;
 assert.equal((await call('GET',base,null,secret)).status,401);assert.equal((await call('GET',base+'/history/1/list',null,secret)).status,401);assert.equal((await call('GET',base+'/spectate?token=x',null,secret)).status,400);
 assert.equal((await call('POST',base+'/commands',{version:1,actionId:randomUUID(),expectedVersion:s.roomVersion,type:'RESIGN'},secret)).status,401);
});
test('a malformed newer spectator projection must not poison the next valid sample at the same version',async t=>{
 const app=await startPrivateServer();t.after(()=>app.close());const {ok,create,join,cmd,call}=fixture(app);
 const w=ok(await create()),b=ok(await join(w));let s=ok(await cmd(w,b.state,'SET_SPECTATOR',{accept:true}));s=ok(await cmd(b,s,'SET_SPECTATOR',{accept:true}));const secret=s.spectator.token;
 for(const [p,frame] of [[w,'mag'],[b,'volt']])s=ok(await cmd(p,s,'SELECT_FRAME',{frame}));s=ok(await cmd(w,s,'SET_READY',{ready:true}));s=ok(await cmd(b,s,'SET_READY',{ready:true}));
 const route='/rooms/'+w.roomCode+'/spectate',start=ok(await call('GET',route,null,secret));s=ok(await cmd(w,s,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}}));const next=ok(await call('GET',route,null,secret));
 const bad=structuredClone(next);delete bad.game.board[0].statuses;let requests=0;
 const env=createDeterministicClientEnv({origin:'http://local.invalid',initialPath:'/?room='+w.roomCode+'#spectator='+secret,fetchHook:async input=>{
  if(input==='/roster')return new Response('{}',{headers:{'content-type':'application/json','x-private-arbiter':'1'}});
  const result=[start,bad,next][Math.min(2,requests++)];return new Response(JSON.stringify(result),{headers:{'content-type':'application/json','x-private-arbiter':'1'}});
 }});
 const occupied=sq=>env.getEl('spectatorBoard').children.find(e=>e.dataset.square===sq)?.classList.contains('occupied');
 await env.runClient();assert.equal(occupied('e2'),true);await env.advanceBy(5000);assert.match(env.getEl('spectatorStatus').textContent,/Dernière/);
 await env.advanceBy(5000);assert.match(env.getEl('spectatorStatus').textContent,/Action 1/);
 assert.equal(occupied('e4'),true,'valid newer projection must render after a malformed same-version response');assert.equal(occupied('e2'),false);
});
import {FRAMES,newGame,playMove,playSpell,isCheck} from '../public/echiquier/engine.mjs';
import {projectPublic} from '../public/echiquier/match-codec.mjs';
test('spectator validator accepts every Warframe initial board and Academy effect position',async()=>{
 const code='ABCDEF0123456789',secret=token();let v;
 const env=createDeterministicClientEnv({origin:'http://local.invalid',initialPath:'/?room='+code+'#spectator='+secret,fetchHook:async input=>new Response(input==='/roster'?'{}':JSON.stringify(v),{headers:{'content-type':'application/json','x-private-arbiter':'1'}})});
 let version=0;const set=g=>{v={version:1,roomCode:code,roomVersion:version++,round:1,status:'playing',turn:g.chess.turn(),check:isCheck(g),result:null,seats:{w:{frame:g.frames.w,ready:true},b:{frame:g.frames.b,ready:true}},game:projectPublic(g),clockPreset:'unlimited',clock:null};delete v.game.freeActions;};
 const verify=label=>{assert.equal(env.getEl('connection').textContent,'Spectateur connecté · lecture seule',label);assert.equal(env.getEl('spectatorBoard').children.length,64,label);};
 const ids=Object.keys(FRAMES);set(newGame(ids[0],'volt'));await env.runClient();verify(ids[0]);for(const id of ids.slice(1)){set(newGame(id,'volt'));await env.advanceBy(5000);verify(id);}
 for(const pack of ['p12','p3','p4','p5']){const {lessons}=await import('../public/echiquier/academy-'+pack+'.mjs');for(const l of lessons)for(const step of l.steps){const g=step.createGame(),a=step.solution;if(a.kind==='move')assert.ok(playMove(g,a.from,a.to,a.promotion));else assert.ok(playSpell(g,a.spellId,a.from,a.to));set(g);await env.advanceBy(5000);verify(step.id);}}
});
test('a spectating clocked duel rejects a projection missing its clock contract and recovers at the same version',async()=>{
 const code='ABCDEF0123456789',secret=token(),g=newGame('mag','volt');
 const make=(version,remaining,active)=>({version:1,roomCode:code,roomVersion:version,round:1,status:'playing',turn:g.chess.turn(),check:isCheck(g),result:null,seats:{w:{frame:'mag',ready:true},b:{frame:'volt',ready:true}},game:projectPublic(g),clockPreset:'5+3',clock:{remaining,active}});
 const first=make(5,{w:300000,b:300000},'w');
 assert.ok(playMove(g,'e2','e4'));const next=make(6,{w:302000,b:300000},'b');delete first.game.freeActions;delete next.game.freeActions;
 const bad=structuredClone(next);delete bad.clockPreset;delete bad.clock;let n=0;
 const env=createDeterministicClientEnv({origin:'http://local.invalid',initialPath:'/?room='+code+'#spectator='+secret,fetchHook:async input=>new Response(input==='/roster'?'{}':JSON.stringify([first,bad,next][Math.min(2,n++)]),{headers:{'content-type':'application/json','x-private-arbiter':'1'}})});
 const occupied=sq=>env.getEl('spectatorBoard').children.find(e=>e.dataset.square===sq)?.classList.contains('occupied');
 await env.runClient();assert.equal(env.getEl('spectatorClock').hidden,false);assert.equal(occupied('e2'),true);
 await env.advanceBy(5000);assert.equal(env.getEl('spectatorClock').hidden,false,'invalid sample cannot remove the accepted clock');assert.equal(occupied('e2'),true);assert.match(env.getEl('spectatorStatus').textContent,/Dernière/);
 await env.advanceBy(5000);assert.equal(env.getEl('spectatorClock').hidden,false);assert.equal(occupied('e4'),true);assert.equal(occupied('e2'),false);assert.match(env.getEl('spectatorClockStatus').textContent,/Noirs/);assert.match(env.getEl('spectatorStatus').textContent,/Action 1/);
});
