import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {request} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,basename} from 'node:path';
import {startFourServer} from '../server/four-server.mjs';
import {FOUR_SEATS,FOUR_MAPS,FOUR_TOPOLOGIES,fourCell,fourSquareAt,newFourGame,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
const prefix='/api/four';
const id=()=>randomUUID(),claim=()=>randomBytes(32).toString('base64url');
function api(app){
 const call=async(method,path,body,token,headers={})=>{
  const r=await fetch(app.url+prefix+path,{method,headers:{...(body===null?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{}),...headers},...(body===null?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};
 };
 const ok=x=>{assert.ok([200,201].includes(x.http),JSON.stringify(x));return x;};
 const create=(mode='ffa',topology='cross',extra={})=>call('POST','/rooms',{mode,topology,...extra},null);
 const joinRoom=(r,extra={})=>call('POST','/rooms/'+r.roomCode+'/join',extra,null);
 const get=(r,token=r.seatToken)=>call('GET','/rooms/'+r.roomCode,null,token);
 const command=(r,state,type,extra={},actionId=id())=>call('POST','/rooms/'+r.roomCode+'/commands',{type,actionId,expectedVersion:state.roomVersion,...extra},r.seatToken);
 const fill=async(mode='ffa',topology='cross')=>{
  const host=ok(await create(mode,topology)),players=[host];for(let i=0;i<3;i++)players.push(ok(await joinRoom(host,{claim:claim()})));
  let s=players.at(-1).state;for(const p of players)s=ok(await command(p,s,'SET_READY',{ready:true}));
  return {host,players,state:s};
 };
 return {call,ok,create,joinRoom,get,command,fill};
}
function raw(app,path,body,headers={}){
 const u=new URL(app.url),data=body===null?null:JSON.stringify(body);
 return new Promise((ok,fail)=>{
  const req=request({hostname:u.hostname,port:u.port,path,method:data?'POST':'GET',headers:{...(data?{'content-type':'application/json','content-length':Buffer.byteLength(data)}:{}),...headers}},res=>{let text='';res.setEncoding('utf8');res.on('data',d=>text+=d);res.on('end',()=>ok({status:res.statusCode,text}));});req.on('error',fail);req.end(data||undefined);
 });
}
test('raw request targets cannot normalize unlisted paths into admission routes or accept foreign authority',async t=>{
 const app=await startFourServer({serveGame:true});t.after(()=>app.close());
 const b={mode:'ffa',topology:'cross'};
 for(const path of ['/api/four/rooms/../rooms','/not-api/../api/four/rooms','/api/four/%2e%2e/four/rooms','http://evil.invalid/api/four/rooms','//evil.invalid/api/four/rooms']){
  const r=await raw(app,path,b);assert.ok(r.status>=400,JSON.stringify({path,r}));
 }
 assert.equal((await raw(app,prefix+'/rooms',b,{Host:'attacker.invalid'})).status,403);
 assert.equal((await raw(app,prefix+'/rooms',b,{Origin:'https://attacker.invalid'})).status,403);
 assert.equal((await raw(app,prefix+'/rooms',b)).status,201);
 const html=await raw(app,'/echiquier/four/?room=0123456789ABCDEF',null);assert.equal(html.status,200);assert.match(html.text,/Conclave IV/);
});
test('admission replay survives actual SQLite reopen, seat isolation and exact expiry never resurrect old token',async t=>{
 let clock=1000000;const dir=await mkdtemp(join(tmpdir(),'four-audit-'));const dbPath=join(dir,'rooms.sqlite');let app=await startFourServer({dbPath,now:()=>clock});t.after(async()=>{await app.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('four-audit-'));await rm(dir,{recursive:true,force:true});});
 let f=api(app);const hc=claim(),gc=claim(),host=f.ok(await f.create('ffa','fortified',{claim:hc})),guest=f.ok(await f.joinRoom(host,{claim:gc}));
 const [sameGuestA,sameGuestB]=await Promise.all([f.joinRoom(host,{claim:gc}),f.joinRoom(host,{claim:gc})]);assert.equal(sameGuestA.seatToken,guest.seatToken);assert.equal(sameGuestB.seatToken,guest.seatToken);assert.equal(sameGuestB.state.seats.filter(s=>s.occupied).length,2);
 assert.equal((await f.joinRoom(host,{claim:hc})).http,409);
 await app.close();app=await startFourServer({dbPath,now:()=>clock});f=api(app);
 assert.equal(f.ok(await f.create('ffa','fortified',{claim:hc})).seatToken,host.seatToken);
 assert.equal(f.ok(await f.joinRoom(host,{claim:gc})).roomCode,host.roomCode);
 assert.equal((await f.create('teams','fortified',{claim:hc})).http,409);
 clock+=10*60000-1;assert.equal((await f.get(guest)).http,200);
 clock++;assert.equal((await f.get(guest)).http,404);
 const newHost=f.ok(await f.create('ffa','fortified',{claim:hc}));assert.notEqual(newHost.roomCode,host.roomCode);assert.notEqual(newHost.seatToken,host.seatToken);assert.equal((await f.get(newHost,host.seatToken)).http,401);assert.equal((await f.joinRoom(host,{claim:gc})).http,404);
});
test('all five maps have disjoint formations and rotational geometry; fortified shoulders take two server actions',async t=>{
 const app=await startFourServer({maxRequestsPerMinute:1000});t.after(()=>app.close());const f=api(app);
 assert.ok(['obstacles','cross','ring','archipelago','fortified'].every(x=>FOUR_TOPOLOGIES.includes(x)));
 const counts={obstacles:[36,0],cross:[0,36],ring:[0,52],archipelago:[0,20],fortified:[44,0]};
 for(const topology of Object.keys(counts)){
  const {players,state}=await f.fill('teams',topology);
  let s=state;assert.equal(Object.keys(s.game.board).length,64);assert.equal(s.status,'playing');
  const cells=Array.from({length:196},(_,i)=>'abcdefghijklmn'[i%14]+(Math.floor(i/14)+1));
  assert.deepEqual([cells.filter(q=>fourCell(s.game,q)==='obstacle').length,cells.filter(q=>fourCell(s.game,q)==='void').length],counts[topology]);
  for(const seat of FOUR_SEATS)for(let u=0;u<8;u++)for(let v=0;v<2;v++)assert.equal(s.game.board[fourSquareAt(seat,u,v)]?.seat,seat);
  if(topology!=='fortified')continue;
  const clusters=FOUR_MAPS.fortified.clusters,all=Object.values(clusters).flat();assert.equal(new Set(all).size,44);
  const rotate=q=>{const x='abcdefghijklmn'.indexOf(q[0]),y=Number(q.slice(1))-1;return 'abcdefghijklmn'[13-y]+(x+1);};
  for(let i=0;i<4;i++){const cs=['sw','se','ne','nw'];assert.deepEqual(clusters[cs[i]].map(rotate).sort(),[...clusters[cs[(i+1)%4]]].sort());}
  const actor=players.find(p=>p.seat===s.turn);s=f.ok(await f.get(actor));const breach=s.legal.find(i=>i.kind==='breach');assert.ok(breach);
  const corner=Object.keys(clusters).find(k=>clusters[k].includes(breach.to));
  s=f.ok(await f.command(actor,s,'SUBMIT_ACTION',{intent:breach,expectedSeq:s.seq}));
  assert.equal(s.game.obstacles[corner],1);assert.ok(clusters[corner].every(q=>fourCell(s.game,q)==='obstacle'));
  for(let n=0;n<3;n++){const p=players.find(p=>p.seat===s.turn);s=f.ok(await f.get(p));const move=s.legal.find(i=>i.kind==='move'&&s.game.board[i.from]?.type==='p');assert.ok(move);s=f.ok(await f.command(p,s,'SUBMIT_ACTION',{intent:move,expectedSeq:s.seq}));}
  s=f.ok(await f.get(actor));assert.ok(s.legal.some(i=>JSON.stringify(i)===JSON.stringify(breach)));
  s=f.ok(await f.command(actor,s,'SUBMIT_ACTION',{intent:breach,expectedSeq:s.seq}));
  assert.equal(s.game.obstacles[corner],0);assert.ok(clusters[corner].every(q=>fourCell(s.game,q)!=='obstacle'));assert.equal(s.seq,5);
 }
});
test('forfeit receipt conflicts, eliminated bearer can reconnect but not act, stale command cannot extend playing TTL',async t=>{
 let clock=1000000;const app=await startFourServer({now:()=>clock});t.after(()=>app.close());const f=api(app);
 const {host,players,state}=await f.fill();let s=state;const quitter=players.find(p=>p.seat!==s.turn);
 const actionId=id(),original=s;s=f.ok(await f.command(quitter,s,'ABANDON',{expectedSeq:0},actionId));
 assert.equal(s.seq,1);assert.equal(s.game.active.includes(quitter.seat),false);
 assert.equal(f.ok(await f.command(quitter,original,'ABANDON',{expectedSeq:0},actionId)).duplicate,true);
 assert.equal((await f.command(quitter,s,'ABANDON',{expectedSeq:1},actionId)).error,'ACTION_ID_CONFLICT');
 const view=f.ok(await f.get(quitter));assert.equal(view.localSeat,quitter.seat);assert.equal(view.legal.length,0);assert.equal(view.status,'playing');
 assert.equal((await f.command(quitter,s,'SUBMIT_ACTION',{expectedSeq:1,intent:{kind:'move',from:'e2',to:'e3'}})).http,403);
 clock+=24*60*60000-1;
 assert.equal((await f.get(host)).http,200);
 assert.equal((await f.command(quitter,original,'ABANDON',{expectedSeq:0},actionId)).duplicate,true);
 clock++;assert.equal((await f.get(host)).http,404);
});
test('terminal last-survivor snapshot never points at a removed current camp',()=>{
 let game=newFourGame({firstSeat:'s'});
 for(const seat of ['s','e','n']){const result=forfeitFourSeat(game,seat);assert.ok(result.ok);game=result.state;}
 assert.deepEqual(game.active,['w']);assert.equal(game.result.winner,'w');assert.equal(game.turn,'w');
});
test('incompatible persisted engine version fails closed on bearer and claim replay',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'four-audit-version-'));const dbPath=join(dir,'rooms.sqlite');let app=await startFourServer({dbPath});t.after(async()=>{await app.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('four-audit-version-'));await rm(dir,{recursive:true,force:true});});
 let f=api(app);const c=claim(),host=f.ok(await f.create('ffa','expedition',{claim:c})),gc=claim(),guest=f.ok(await f.joinRoom(host,{claim:gc}));
 await app.close();const db=new DatabaseSync(dbPath);const row=db.prepare('SELECT body FROM four_rooms WHERE code=?').get(host.roomCode);const room=JSON.parse(row.body);room.engineVersion='0.1.0';db.prepare('UPDATE four_rooms SET body=? WHERE code=?').run(JSON.stringify(room),host.roomCode);db.close();
 app=await startFourServer({dbPath});f=api(app);
 for(const r of [await f.get(host),await f.get(guest),await f.create('ffa','expedition',{claim:c}),await f.joinRoom(host,{claim:gc})]){assert.equal(r.http,409);assert.equal(r.error,'ENGINE_VERSION_CHANGED');assert.equal(r.seatToken,undefined);}
 assert.equal(f.ok(await f.create('ffa','expedition',{claim:claim()})).state.status,'lobby');
});
