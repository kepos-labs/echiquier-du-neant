import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join as pathJoin,dirname,resolve,basename} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {startFourServer} from '../server/four-server.mjs';
import {FOUR_SEATS,createFourPosition,fourOutcome,applyFourAction} from '../public/echiquier/four-engine.mjs';
const PREFIX='/api/four';
const claim=()=>randomBytes(32).toString('base64url');
function api(app){
 const call=async(method,path,body,token,headers={})=>{
  const r=await fetch(app.url+PREFIX+path,{method,headers:{...(body===null?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{}),...headers},...(body===null?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};
 };
 const ok=x=>{assert.ok([200,201].includes(x.http),JSON.stringify(x));return x;};
 const create=(mode='ffa',topology='cross',extra={})=>call('POST','/rooms',{mode,topology,...extra},null);
 const join=(r,extra={})=>call('POST','/rooms/'+r.roomCode+'/join',extra,null);
 const get=(r,token=r.seatToken)=>call('GET','/rooms/'+r.roomCode,null,token);
 const command=(r,state,type,extra={},id=randomUUID())=>call('POST','/rooms/'+r.roomCode+'/commands',{type,actionId:id,expectedVersion:state.roomVersion,...extra},r.seatToken);
 const fill=async(mode='ffa',topology='cross')=>{
  const host=ok(await create(mode,topology)),players=[host];for(let i=0;i<3;i++)players.push(ok(await join(host)));
  return {host,players,state:players.at(-1).state};
 };
 const ready=async(players,state)=>{let s=state;for(const p of players)s=ok(await command(p,s,'SET_READY',{ready:true}));return s;};
 return {call,ok,create,join,get,command,fill,ready};
}
test('four independent bearer seats; all ready required, FFA moves, strict sequence, concurrent duplicate, no forgery',async t=>{
 const app=await startFourServer();t.after(()=>app.close());const {call,ok,create,join,get,command,ready}=api(app);
 const c=claim(),host=ok(await create('ffa','obstacles',{claim:c})),retry=ok(await create('ffa','obstacles',{claim:c}));assert.equal(retry.seatToken,host.seatToken);
 assert.equal((await create('teams','obstacles',{claim:c})).http,409);
 const gc=claim(),east=ok(await join(host,{claim:gc}));assert.equal(ok(await join(host,{claim:gc})).seatToken,east.seatToken);
 const north=ok(await join(host)),west=ok(await join(host)),players=[host,east,north,west];
 assert.deepEqual(players.map(p=>p.seat),FOUR_SEATS);assert.equal(new Set(players.map(p=>p.seatToken)).size,4);
 assert.equal((await join(host)).http,409);assert.equal((await get(host,null)).http,401);assert.equal((await get(host,claim())).http,401);
 let s=west.state;assert.equal(s.status,'lobby');
 for(const p of players.slice(0,3))s=ok(await command(p,s,'SET_READY',{ready:true}));
 assert.equal(s.status,'lobby');s=ok(await command(west,s,'SET_READY',{ready:true}));assert.equal(s.status,'playing');assert.equal(Object.keys(s.game.board).length,64);
 const other=players.find(p=>p.seat!==s.turn),actor=players.find(p=>p.seat===s.turn);s=ok(await get(actor));
 const intent=s.legal.find(i=>i.kind==='move');assert.ok(intent);
 assert.equal((await command(other,s,'SUBMIT_ACTION',{intent,expectedSeq:0})).http,403);
 assert.equal((await command(actor,s,'SUBMIT_ACTION',{intent,expectedSeq:0,state:{board:{}}})).http,400);
 assert.equal((await command(actor,s,'SUBMIT_ACTION',{intent,expectedSeq:1})).http,409);
 assert.equal((await command(actor,s,'SUBMIT_ACTION',{intent:{kind:'move',from:'a1',to:'n14'},expectedSeq:0})).http,422);
 const actionId=randomUUID(),results=await Promise.all([command(actor,s,'SUBMIT_ACTION',{intent,expectedSeq:0},actionId),command(actor,s,'SUBMIT_ACTION',{intent,expectedSeq:0},actionId),command(actor,s,'SUBMIT_ACTION',{intent,expectedSeq:0})]);
 assert.deepEqual(results.map(x=>x.http).sort(),[200,200,409]);assert.equal(results.filter(x=>x.duplicate).length,1);
 s=ok(await get(actor));assert.equal(s.seq,1);assert.equal(s.game.ply,1);assert.equal(s.legal.length,0);assert.ok(!JSON.stringify(s).includes(actor.seatToken));
 assert.equal((await command(actor,s,'ABANDON')).http,400);
 const outsider=ok(await create());assert.equal((await get(host,outsider.seatToken)).http,401);
});
test('2v2 actual authoritative checkmate, four consents keep seats and rotate first, old receipts cannot act',async t=>{
 const dir=await mkdtemp(pathJoin(tmpdir(),'void-four-server-'));const dbPath=pathJoin(dir,'four.sqlite');let app=await startFourServer({dbPath});t.after(async()=>{await app.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('void-four-server-'));await rm(dir,{recursive:true,force:true});});
 let f=api(app);const {host,players,state}=await f.fill('teams','cross');
 let s=await f.ready(players,state),first=s.firstSeat;
 const board={h1:{seat:'s',type:'k'},n8:{seat:'e',type:'k'},d14:{seat:'n',type:'k'},a7:{seat:'w',type:'k'},d12:{seat:'w',type:'r'},e12:{seat:'w',type:'r'}};
 const game=createFourPosition({board,mode:'teams',topology:'cross',turn:'e'}),intent={kind:'move',from:'n8',to:'n9'};
 assert.deepEqual(fourOutcome(applyFourAction(game,intent).state).team,['e','w']);
 // Test-only trusted persisted position, never a client route.
 await app.close();const db=new DatabaseSync(dbPath);const row=db.prepare('SELECT body FROM four_rooms WHERE code=?').get(host.roomCode);const room=JSON.parse(row.body);room.game=game;db.prepare('UPDATE four_rooms SET body=? WHERE code=?').run(JSON.stringify(room),host.roomCode);db.close();app=await startFourServer({dbPath});f=api(app);
 const east=players.find(p=>p.seat==='e');s=f.ok(await f.get(east));const oldId=randomUUID(),oldState=s;
 s=f.ok(await f.command(east,s,'SUBMIT_ACTION',{intent,expectedSeq:0},oldId));assert.equal(s.status,'finished');assert.deepEqual(s.result.team,['e','w']);
 assert.equal(s.seq,1);
 let rematchReceipt=null;
 for(const p of players){const before=s,id=randomUUID();s=f.ok(await f.command(p,s,'SET_REMATCH',{accept:true},id));if(p===players[0])rematchReceipt={p,before,id};}
 assert.equal(s.status,'lobby');assert.equal(s.round,2);assert.equal(s.firstSeat,FOUR_SEATS[(FOUR_SEATS.indexOf(first)+1)%4]);assert.equal(s.seq,0);assert.equal(s.game,null);
 assert.equal(f.ok(await f.command(rematchReceipt.p,rematchReceipt.before,'SET_REMATCH',{accept:true},rematchReceipt.id)).duplicate,true);
 assert.equal((await f.command(east,oldState,'SUBMIT_ACTION',{intent,expectedSeq:0},oldId)).http,409);
 s=await f.ready(players,s);assert.equal(s.status,'playing');assert.equal(s.turn,s.firstSeat);assert.equal(s.mode,'teams');
 await app.close();app=await startFourServer({dbPath});f=api(app);assert.deepEqual(f.ok(await f.get(host)).game,s.game);
});
test('bounded room slots, idle expiry, strict origin, host-only cancellation',async t=>{
 let time=1000000;const app=await startFourServer({now:()=>time,maxRooms:1});t.after(()=>app.close());const f=api(app);
 const host=f.ok(await f.create()),guest=f.ok(await f.join(host));let s=guest.state;
 assert.equal((await f.create()).http,429);
 assert.equal((await f.command(guest,s,'CANCEL_LOBBY')).http,403);
 assert.equal((await f.call('POST','/rooms',{mode:'ffa',topology:'cross'},null,{origin:'https://evil.invalid'})).http,403);
 s=f.ok(await f.command(host,s,'CANCEL_LOBBY'));assert.equal(s.status,'cancelled');assert.equal((await f.join(host)).http,409);
 const next=f.ok(await f.create());time+=10*60000;assert.equal((await f.get(next)).http,404);assert.equal(f.ok(await f.create()).state.status,'lobby');
});
test('validated ring and archipelago maps over API; relay action consumes one turn and cannot be forged on ring',async t=>{
 const app=await startFourServer();t.after(()=>app.close());const f=api(app);
 const ring=await f.fill('ffa','ring');let rs=await f.ready(ring.players,ring.state);let actor=ring.players.find(p=>p.seat===rs.turn);rs=f.ok(await f.get(actor));
 assert.equal((await f.command(actor,rs,'SUBMIT_ACTION',{expectedSeq:rs.seq,intent:{kind:'teleport',from:'e3',to:'b1'}})).http,422);
 const arch=await f.fill('teams','archipelago');let s=await f.ready(arch.players,arch.state);
 const {fourSquareAt}=await import('../public/echiquier/four-engine.mjs');
 const otherTurn=async()=>{
  const player=arch.players.find(p=>p.seat===s.turn);s=f.ok(await f.get(player));
  const n=s.game.turns[s.turn],from=fourSquareAt(s.turn,n,1),to=fourSquareAt(s.turn,n,2);
  assert.ok(s.legal.some(i=>i.kind==='move'&&i.from===from&&i.to===to));
  s=f.ok(await f.command(player,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:{kind:'move',from,to}}));
 };
 while(s.turn!=='s')await otherTurn();
 const south=arch.host;
 s=f.ok(await f.get(south));s=f.ok(await f.command(south,s,'SUBMIT_ACTION',{expectedSeq:s.seq,intent:{kind:'move',from:'e2',to:'e3'}}));
 for(let i=0;i<3;i++)await otherTurn();
 s=f.ok(await f.get(south));const relay={kind:'teleport',from:'e3',to:'b1'};
 assert.ok(s.legal.some(i=>JSON.stringify(i)===JSON.stringify(relay)));
 const seq=s.seq,unitId=s.game.board.e3.id;
 s=f.ok(await f.command(south,s,'SUBMIT_ACTION',{expectedSeq:seq,intent:relay}));assert.equal(s.seq,seq+1);assert.equal(s.turn,'e');assert.equal(s.game.board.b1.id,unitId);assert.ok(!s.game.board.e3);assert.ok(s.lastEvent.events.some(e=>e.kind==='teleport'));
});
test('technical bound does not award a fabricated winner, and query/auth errors fail closed',async t=>{
 const app=await startFourServer({maxActions:1});t.after(()=>app.close());const f=api(app);
 const {host,players,state}=await f.fill();let s=await f.ready(players,state);const actor=players.find(p=>p.seat===s.turn);s=f.ok(await f.get(actor));
 assert.equal((await f.call('GET','/rooms/'+host.roomCode+'?token='+host.seatToken,null,null)).http,400);
 assert.equal((await f.call('POST','/rooms/'+host.roomCode+'/commands',{type:'SET_READY',actionId:'bad-valid-id',expectedVersion:s.roomVersion,ready:'yes'},host.seatToken)).http,400);
 const big=await f.create('ffa','cross',{junk:'x'.repeat(5000)});assert.equal(big.http,413);
 s=f.ok(await f.command(actor,s,'SUBMIT_ACTION',{expectedSeq:0,intent:s.legal[0]}));assert.equal(s.status,'finished');assert.deepEqual(s.result,{type:'cancelled',reason:'technical-limit'});assert.equal(s.legal.length,0);
});
test('four bearer seats can explicitly forfeit outside their turn; FFA statues/last survivor and 2v2 team loss; no disconnect inference',async t=>{
 let clock=1000000;const app=await startFourServer({now:()=>clock});t.after(()=>app.close());const f=api(app);
 const {host,players,state}=await f.fill();let s=await f.ready(players,state),current=s.turn;
 clock+=120000;s=f.ok(await f.get(host));assert.equal(s.status,'playing');assert.equal(s.game.active.length,4);assert.equal(s.result,null);
 const noncurrent=players.find(p=>p.seat!==current),id=randomUUID(),old=s;
 assert.equal((await f.command(noncurrent,s,'ABANDON',{expectedSeq:0,seat:current})).http,400);
 assert.equal((await f.command(noncurrent,s,'ABANDON',{expectedSeq:1})).http,409);
 const duplicate=await Promise.all([f.command(noncurrent,s,'ABANDON',{expectedSeq:0},id),f.command(noncurrent,s,'ABANDON',{expectedSeq:0},id)]);
 assert.deepEqual(duplicate.map(x=>x.http),[200,200]);assert.equal(duplicate.filter(x=>x.duplicate).length,1);s=f.ok(await f.get(host));
 assert.equal(s.seq,1);assert.equal(s.game.ply,0);assert.equal(s.turn,current);assert.ok(!s.game.active.includes(noncurrent.seat));assert.equal(Object.values(s.game.board).filter(p=>p.seat===null).length,15);
 assert.equal((await f.command(noncurrent,s,'ABANDON',{expectedSeq:1})).http,403);
 assert.equal((await f.command(noncurrent,old,'ABANDON',{expectedSeq:0},id)).duplicate,true);
 const currentActor=players.find(p=>p.seat===current),remaining=players.find(p=>p.seat!==current&&p.seat!==noncurrent.seat);
 const race=await Promise.all([f.command(currentActor,s,'ABANDON',{expectedSeq:1}),f.command(remaining,s,'ABANDON',{expectedSeq:1})]);assert.deepEqual(race.map(x=>x.http).sort(),[200,409]);
 s=f.ok(await f.get(host));assert.equal(s.game.active.length,2);const pending=[currentActor,remaining].find(p=>s.game.active.includes(p.seat));s=f.ok(await f.command(pending,s,'ABANDON',{expectedSeq:2}));
 assert.equal(s.status,'finished');assert.equal(s.seq,3);assert.equal(s.game.ply,0);assert.equal(s.result.reason,'last-survivor');assert.equal(s.result.winner,s.game.active[0]);assert.equal(s.legal.length,0);
 const teams=await f.fill('teams','cross');s=await f.ready(teams.players,teams.state);const quitter=teams.players.find(p=>p.seat!==s.turn);
 const token=quitter.seatToken;assert.ok(token);
 s=f.ok(await f.command(quitter,s,'ABANDON',{expectedSeq:0}));assert.equal(s.status,'finished');assert.equal(s.result.loser,quitter.seat);assert.equal(s.result.reason,'forfeit');assert.deepEqual(s.result.team,FOUR_SEATS.filter(c=>FOUR_SEATS.indexOf(c)%2!==FOUR_SEATS.indexOf(quitter.seat)%2));assert.equal(s.game.ply,0);assert.equal(s.seq,1);
});
test('opt-in same-origin dev assets only, strict content types, no arbitrary file or API fallback',async t=>{
 const off=await startFourServer();t.after(()=>off.close());
 assert.equal((await fetch(off.url+'/echiquier/four-engine.mjs?v=25.0')).status,400);
 const on=await startFourServer({serveGame:true});t.after(()=>on.close());
 let r=await fetch(on.url+'/echiquier/four-engine.mjs?v=25.0');assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/^text\/javascript/);assert.equal(r.headers.get('cache-control'),'no-store');assert.match(await r.text(),/FOUR_ENGINE_VERSION/);
 r=await fetch(on.url+'/favicon.svg');assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/^image\/svg/);
 assert.equal((await fetch(on.url+'/echiquier/game.mjs')).status,404);
 assert.equal((await fetch(on.url+'/server/four-server.mjs')).status,404);
 assert.equal((await fetch(on.url+'/echiquier/four-engine.mjs?file=bad')).status,400);
 assert.equal((await fetch(on.url+'/api/four/rooms/ZZZZZZZZZZZZZZZZ')).status,404);
 assert.equal((await fetch(on.url+'/echiquier/four-engine.mjs',{headers:{origin:'https://evil.invalid'}})).status,403);
 assert.equal((await fetch(on.url+'/echiquier/four-engine.mjs',{method:'POST'})).status,405);
 const f=api(on);assert.equal(f.ok(await f.create()).state.status,'lobby');
});
test('local HTTP rate cannot be bypassed via attacker supplied proxy/IP headers',async t=>{
 const app=await startFourServer({maxRequestsPerMinute:2});t.after(()=>app.close());const f=api(app);
 f.ok(await f.create());f.ok(await f.create());
 const third=await f.call('POST','/rooms',{mode:'ffa',topology:'cross'},null,{'x-forwarded-for':'203.0.113.1','x-real-ip':'203.0.113.2'});
 assert.equal(third.http,429);
});
