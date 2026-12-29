import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import path from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';

const claim=()=>randomBytes(32).toString('base64url');
async function fixture(t,fn,opts={}){
 let time=0,app=await startPrivateServer({now:()=>time,maxRooms:1,...opts});
 const advance=ms=>{time+=ms;};
 const req=async(method,route,body,token)=>{
  const response=await fetch(app.url+route,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,body:await response.json()};
 };
 const create=(c)=>req('POST','/rooms',{version:1,preset:'intro',...(c?{claim:c}:{})});
 const get=(r,token=r.seatToken)=>req('GET','/rooms/'+r.roomCode,null,token);
 const join=(r,c)=>req('POST','/rooms/'+r.roomCode+'/join',{version:1,...(c?{claim:c}:{})});
 const cmd=(r,s,type,extra={})=>req('POST','/rooms/'+r.roomCode+'/commands',{version:1,actionId:randomUUID(),expectedVersion:s.roomVersion,type,...extra},r.seatToken);
 const restart=async()=>{await app.close();app=await startPrivateServer({now:()=>time,maxRooms:1,...opts});};
 try{await fn({advance,create,get,join,cmd,restart});}finally{await app.close();}
}
const ok=r=>{assert.ok(r.status===200||r.status===201,JSON.stringify(r));return r.body;};
test('empty lobby frees capacity at 30 seconds; rejected auth cannot revive it',t=>fixture(t,async({advance,create,get,join})=>{
 const c=claim(),r=ok(await create(c));
 advance(29_999);
 assert.equal((await create()).body.error,'ROOM_CAPACITY');
 assert.equal((await get(r,claim())).status,401);
 advance(1);
 assert.equal((await get(r)).status,404);
 assert.equal((await join(r)).status,404);
 const newRoom=ok(await create(c));
 assert.notEqual(newRoom.roomCode,r.roomCode);
}));
test('polling one valid seat refreshes lobby without changing state; hard 10-minute waiting bound remains',t=>fixture(t,async({advance,create,get})=>{
 const r=ok(await create());
 for(let elapsed=20_000;elapsed<600_000;elapsed+=20_000){
  advance(20_000);
  assert.equal(ok(await get(r)).roomVersion,0);
  assert.equal((await create()).body.error,'ROOM_CAPACITY');
 }
 advance(20_000);
 assert.equal((await get(r)).status,404);
 assert.equal((await create()).status,201);
}));
test('admission replay, commands, and either joined seat can maintain presence',t=>fixture(t,async({advance,create,get,join,cmd})=>{
 const c=claim(),j=claim(),w=ok(await create(c));
 advance(25_000);
 assert.equal(ok(await create(c)).roomCode,w.roomCode);
 advance(25_000);
 const ws=ok(await cmd(w,w.state,'SELECT_FRAME',{frame:'mag'}));
 advance(25_000);
 const b=ok(await join(w,j));
 advance(25_000);
 assert.equal(ok(await join(w,j)).seatToken,b.seatToken);
 advance(25_000);
 assert.equal(ok(await get(b)).roomVersion,ws.roomVersion+1);
 advance(29_999);
 assert.equal((await create()).body.error,'ROOM_CAPACITY');
 advance(1);
 assert.equal((await create()).status,201);
 assert.equal((await get(w)).status,404);
}));
test('started and finished games keep their established TTL despite no polls',t=>fixture(t,async({advance,create,get,join,cmd})=>{
 const w=ok(await create()),b=ok(await join(w));
 let s=ok(await cmd(w,b.state,'SELECT_FRAME',{frame:'mag'}));
 s=ok(await cmd(b,s,'SELECT_FRAME',{frame:'volt'}));
 s=ok(await cmd(w,s,'SET_READY',{ready:true}));
 s=ok(await cmd(b,s,'SET_READY',{ready:true}));
 assert.equal(s.status,'playing');
 advance(23*60*60_000);
 s=ok(await get(w)); assert.equal(s.status,'playing');
 s=ok(await cmd(w,s,'RESIGN')); assert.equal(s.status,'finished');
 advance(15*60_000-1);
 assert.equal(ok(await get(b)).status,'finished');
 advance(1);
 assert.equal((await get(b)).status,404);
}));
test('restart grants existing lobbies only a 30-second reconnect grace',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'void-chess-presence-'));
 try{
 await fixture(t,async({advance,create,get,restart})=>{
  const r=ok(await create());
  const observer=new DatabaseSync(path.join(dir,'rooms.sqlite'),{readOnly:true});
  try{
   const version=()=>observer.prepare('PRAGMA data_version').get().data_version;
   const before=version();
   advance(1000);assert.equal(ok(await get(r)).roomVersion,0);
   advance(1000);assert.equal(ok(await get(r)).roomVersion,0);
   assert.equal(version(),before,'presence polls must not write database');
  }finally{observer.close();}
  advance(1000);await restart();
  advance(29_999);assert.equal((await create()).body.error,'ROOM_CAPACITY');
  advance(1);assert.equal((await get(r)).status,404);
  assert.equal((await create()).status,201);
 },{dbPath:path.join(dir,'rooms.sqlite')});
 }finally{assert.equal(path.dirname(path.resolve(dir)),path.resolve(tmpdir()));assert.ok(path.basename(dir).startsWith('void-chess-presence-'));await rm(dir,{recursive:true,force:true});}
});
