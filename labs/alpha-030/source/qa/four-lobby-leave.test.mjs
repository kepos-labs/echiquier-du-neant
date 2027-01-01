import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {startFourServer} from '../server/four-server.mjs';
const claim=()=>randomBytes(32).toString('base64url');
async function fixture(t,opts={}){
 const app=await startFourServer(opts);t.after(()=>app.close());
 const call=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body===null?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===null?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};};
 const ok=x=>{assert.ok(x.http===200||x.http===201,JSON.stringify(x));return x;};
 const host=ok(await call('POST','/rooms',{mode:'teams',topology:'cross'},null));
 const join=c=>call('POST',`/rooms/${host.roomCode}/join`,{claim:c},null);
 const get=p=>call('GET',`/rooms/${host.roomCode}`,null,p.seatToken);
 const command=(p,version,type,extra={},actionId=randomUUID())=>call('POST',`/rooms/${host.roomCode}/commands`,{type,actionId,expectedVersion:version,...extra},p.seatToken);
 return {host,join,get,command,ok};
}

test('guest explicitly releases ready lobby seat and old bearer/claim/receipt cannot resurrect',async t=>{
 const {host,join,get,command,ok}=await fixture(t);const oldClaim=claim(),guest=ok(await join(oldClaim)),other=ok(await join(claim()));
 assert.equal(guest.seat,'e');assert.equal(other.seat,'n');
 const oldReadyId=randomUUID();let s=ok(await get(guest));s=ok(await command(guest,s.roomVersion,'SET_READY',{ready:true},oldReadyId));
 s=ok(await get(other));s=ok(await command(other,s.roomVersion,'SET_READY',{ready:true}));
 const before=ok(await get(host));const event=ok(await command(guest,before.roomVersion,'LEAVE_LOBBY'));
 assert.equal(event.roomVersion,before.roomVersion+1);assert.equal(event.status,'lobby');assert.equal(event.roomCode,before.roomCode);assert.equal(event.round,before.round);assert.equal(event.firstSeat,before.firstSeat);
 const after=ok(await get(host));assert.deepEqual(after.seats.find(x=>x.seat==='e'),{seat:'e',occupied:false,ready:false,rematch:false});assert.equal(after.seats.find(x=>x.seat==='n').ready,true);
 assert.equal((await get(guest)).http,401);assert.equal((await join(oldClaim)).http,409);
 const replacement=ok(await join(claim()));assert.equal(replacement.seat,'e');assert.notEqual(replacement.seatToken,guest.seatToken);
 s=ok(await get(replacement));s=ok(await command(replacement,s.roomVersion,'SET_READY',{ready:true},oldReadyId));assert.equal(s.seats.find(x=>x.seat==='e').ready,true);assert.equal(s.status,'lobby');
 assert.equal((await get(guest)).http,401);
});

test('leave is guest lobby only, version checked, and cannot forfeit a playing match',async t=>{
 const {host,join,get,command,ok}=await fixture(t);const guest=ok(await join(claim()));let s=ok(await get(host));
 assert.equal((await command(host,s.roomVersion,'LEAVE_LOBBY')).http,403);
 assert.equal((await command(guest,s.roomVersion-1,'LEAVE_LOBBY')).http,409);
 assert.equal(ok(await get(guest)).seats.find(x=>x.seat===guest.seat).occupied,true);
 const p3=ok(await join(claim())),p4=ok(await join(claim()));for(const p of [host,guest,p3,p4]){s=ok(await get(p));s=ok(await command(p,s.roomVersion,'SET_READY',{ready:true}));}
 assert.equal(s.status,'playing');const before=ok(await get(guest));assert.equal((await command(guest,before.roomVersion,'LEAVE_LOBBY')).http,409);assert.equal(ok(await get(guest)).roomVersion,before.roomVersion);
});
import {mkdtemp,rm} from 'node:fs/promises';import {join as pathJoin,dirname,resolve,basename} from 'node:path';import {tmpdir} from 'node:os';
test('released admission claim survives SQLite restart and release never extends lobby expiry',async t=>{
 let clock=1000000;const dir=await mkdtemp(pathJoin(tmpdir(),'four-lobby-leave-')),dbPath=pathJoin(dir,'rooms.sqlite');
 let app=await startFourServer({dbPath,now:()=>clock});t.after(async()=>{await app.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('four-lobby-leave-'));await rm(dir,{recursive:true,force:true});});
 const call=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body===null?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===null?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};};
 const host=await call('POST','/rooms',{mode:'ffa',topology:'cross'},null),oldClaim=claim(),room='/rooms/'+host.roomCode,guest=await call('POST',room+'/join',{claim:oldClaim},null);assert.equal(host.http,201);assert.equal(guest.http,201);
 clock+=10*60000-100;const leave=await call('POST',room+'/commands',{type:'LEAVE_LOBBY',actionId:randomUUID(),expectedVersion:guest.state.roomVersion},guest.seatToken);assert.equal(leave.http,200);
 await app.close();app=await startFourServer({dbPath,now:()=>clock});assert.equal((await call('GET',room,null,guest.seatToken)).http,401);assert.equal((await call('POST',room+'/join',{claim:oldClaim},null)).http,409);
 assert.equal((await call('GET',room,null,host.seatToken)).http,200);clock+=100;assert.equal((await call('GET',room,null,host.seatToken)).http,404);
});
test('starter guest release clears selection and readiness; replacement must choose one of the same three starters',async t=>{
 const app=await startFourServer({enableStarters:true});t.after(()=>app.close());
 const call=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body===null?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===null?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};};
 const host=await call('POST','/rooms',{mode:'teams',topology:'cross',ruleset:'starters'},null),room='/rooms/'+host.roomCode,guest=await call('POST',room+'/join',{claim:claim()},null);assert.equal(host.http,201);assert.equal(guest.http,201);
 const cmd=(p,v,type,extra={})=>call('POST',room+'/commands',{type,actionId:randomUUID(),expectedVersion:v,...extra},p.seatToken);
 let s=await cmd(guest,guest.state.roomVersion,'SET_KIT',{kit:'volt'});assert.equal(s.http,200);s=await cmd(guest,s.roomVersion,'SET_READY',{ready:true});assert.equal(s.http,200);s=await cmd(guest,s.roomVersion,'LEAVE_LOBBY');assert.equal(s.http,200);
 const replacement=await call('POST',room+'/join',{claim:claim()},null);assert.equal(replacement.http,201);assert.deepEqual(replacement.state.seats.find(x=>x.seat===replacement.seat),{seat:'e',occupied:true,ready:false,rematch:false,kit:null});assert.equal((await cmd(replacement,replacement.state.roomVersion,'SET_READY',{ready:true})).http,422);assert.equal((await cmd(replacement,replacement.state.roomVersion,'SET_KIT',{kit:'siriusorion'})).http,422);
});
test('voluntary releases have a finite room lifetime bound without dropping a live seat',async t=>{
 const {host,join,get,command,ok}=await fixture(t);let guest;
 for(let i=0;i<64;i++){guest=ok(await join(claim()));ok(await command(guest,guest.state.roomVersion,'LEAVE_LOBBY'));}
 guest=ok(await join(claim()));const refusing=await command(guest,guest.state.roomVersion,'LEAVE_LOBBY');assert.equal(refusing.http,429);assert.equal(refusing.error,'LEAVE_LIMIT');const state=ok(await get(guest));assert.equal(state.seats.find(x=>x.seat===guest.seat).occupied,true);assert.equal(ok(await get(host)).roomVersion,state.roomVersion);
});
