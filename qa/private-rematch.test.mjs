import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';

test('consent, withdrawal, fresh canonical/journal, durable idempotence and stale commands',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'void-rematch-')),dbPath=path.join(dir,'rooms.sqlite');
 let now=1000000,app=await startPrivateServer({dbPath,now:()=>now,maxRooms:1,maxCommands:8});
 t.after(async()=>{await app.close();await rm(dir,{recursive:true,force:true});});
 const req=async(method,url,body,token)=>{const r=await fetch(app.url+url,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()};};
 const ok=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.body));return r.body;};
 const w=ok(await req('POST','/rooms',{version:1,preset:'intro'}),201);
 const room='/rooms/'+w.roomCode,b=ok(await req('POST',room+'/join',{version:1}),201),tokens={w:w.seatToken,b:b.seatToken};
 let st=b.state;
 const body=(type,p={})=>({version:1,actionId:randomUUID(),expectedVersion:st.roomVersion,type,...p});
 const send=(seat,cmd)=>req('POST',room+'/commands',cmd,tokens[seat]);
 const step=async(seat,type,p={})=>{const cmd=body(type,p);st=ok(await send(seat,cmd));return cmd;};
 const get=seat=>req('GET',room,undefined,tokens[seat]);
 for(const seat of ['w','b'])await step(seat,'SELECT_FRAME',{frame:seat==='w'?'mag':'volt'});
 for(const seat of ['w','b'])await step(seat,'SET_READY',{ready:true});
 assert.equal((await send('w',body('SET_REMATCH',{accept:true}))).status,409);
 const move=await step('w','SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});
 const resign=await step('b','RESIGN');
 const endVersion=st.roomVersion;
 assert.deepEqual(st.rematch,{w:false,b:false});
 assert.equal((await req('POST',room+'/commands',body('SET_REMATCH',{accept:true}),'A'.repeat(43))).status,401);
 assert.equal((await send('w',body('SET_REMATCH',{accept:'yes'}))).status,400);
 assert.equal((await send('w',{...body('SET_REMATCH',{accept:true}),extra:1})).status,400);
 const first=await step('w','SET_REMATCH',{accept:true});
 assert.equal(st.status,'finished');assert.deepEqual(st.rematch,{w:true,b:false});
 const retried=ok(await send('w',first));assert.equal(retried.duplicate,true);
 assert.equal((await send('w',body('SET_REMATCH',{accept:true}))).status,409);
 await step('w','SET_REMATCH',{accept:false});assert.deepEqual(st.rematch,{w:false,b:false});
 const again=await step('w','SET_REMATCH',{accept:true});
 await app.close();app=await startPrivateServer({dbPath,now:()=>now,maxRooms:1,maxCommands:8});
 st=ok(await get('b'));assert.deepEqual(st.rematch,{w:true,b:false});
 const second=body('SET_REMATCH',{accept:true});
 // Finished rooms do not count as active: the second vote must recheck capacity.
 const other=ok(await req('POST','/rooms',{version:1,preset:'intro'}),201);
 assert.equal((await send('b',second)).status,429);
 assert.deepEqual(ok(await get('b')).rematch,{w:true,b:false});
 now+=29000;
 assert.equal((await req('GET','/rooms/'+other.roomCode,undefined,other.seatToken)).status,200);
 now+=1000;
 assert.equal((await send('b',second)).status,429,'recently present lobby must count');
 now+=29000;
 // No GET to the empty lobby or create request: rematch admission must sweep it itself.
 const both=await Promise.all([send('b',second),send('b',second)]);
 assert.ok(both.every(r=>r.status===200));assert.equal(both.filter(r=>r.body.duplicate).length,1);
 assert.equal((await req('GET','/rooms/'+other.roomCode,undefined,other.seatToken)).status,404);
 st=both[0].body;
 assert.equal(st.status,'playing');assert.equal(st.round,2);assert.equal(st.seq,0);assert.equal(st.turn,'w');
 assert.ok(st.roomVersion>endVersion);assert.equal(st.result,null);assert.equal(st.drawOffer,null);assert.equal(st.lastEvent,null);
 assert.equal(st.game.log.length,0);assert.equal(st.seats.w.frame,'mag');assert.equal(st.seats.b.frame,'volt');assert.equal(st.preset,'intro');
 assert.equal(st.roomCode,w.roomCode);assert.equal((await req('POST',room+'/join',{version:1})).status,409);
 const secretFields=['tokenHash','seatToken','canonical','initialCanonical','creationHash','claim','actionId'];
 for(const key of secretFields)assert.ok(!JSON.stringify(st).includes('"'+key+'":'),key);
 const observed=ok(await get('w'));assert.equal(observed.round,2);assert.ok(observed.legal.some(i=>i.kind==='move'&&i.from==='e2'&&i.to==='e4'));
 for(const old of [move,resign,first])assert.equal((await send(old===resign?'b':'w',old)).status,409);
 assert.equal(ok(await send('w',again)).duplicate,true);assert.equal(ok(await send('b',second)).duplicate,true);
 let db=new DatabaseSync(dbPath,{readOnly:true});assert.equal(db.prepare('SELECT count(*) n FROM journal').get().n,0);db.close();
 await app.close();app=await startPrivateServer({dbPath,now:()=>now,maxRooms:1,maxCommands:8});
 st=ok(await get('w'));assert.equal(st.round,2);assert.equal(st.seq,0);
 await step('w','SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'d2',to:'d4'}});
 db=new DatabaseSync(dbPath,{readOnly:true});assert.equal(db.prepare('SELECT count(*) n FROM journal').get().n,1);db.close();
 assert.equal(ok(await send('b',second)).acceptedRound,2);
 assert.equal(ok(await get('w')).seq,1);
 // A finished-room vote must not prolong its expiry.
 await step('b','RESIGN');const finishedAt=now;
 // A playing room without recent polls still occupies capacity, and is never swept as an idle lobby.
 const ow=ok(await req('POST','/rooms',{version:1,preset:'intro'}),201),otherRoute='/rooms/'+ow.roomCode;
 const ob=ok(await req('POST',otherRoute+'/join',{version:1}),201);
 let os=ob.state;
 for(const [seat,type,extra] of [[ow,'SELECT_FRAME',{frame:'mag'}],[ob,'SELECT_FRAME',{frame:'volt'}],[ow,'SET_READY',{ready:true}],[ob,'SET_READY',{ready:true}]]){
  os=ok(await req('POST',otherRoute+'/commands',{version:1,actionId:randomUUID(),expectedVersion:os.roomVersion,type,...extra},seat.seatToken));
 }
 assert.equal(os.status,'playing');
 await step('w','SET_REMATCH',{accept:true});
 now+=35000;
 assert.equal((await send('b',body('SET_REMATCH',{accept:true}))).body.error,'ROOM_CAPACITY');
 const undisturbed=ok(await req('GET',otherRoute,undefined,ow.seatToken));
 assert.equal(undisturbed.status,'playing');assert.equal(undisturbed.roomVersion,os.roomVersion);
 now=finishedAt+14*60000;await step('w','SET_REMATCH',{accept:false});await step('b','SET_REMATCH',{accept:true});
 now=finishedAt+15*60000;assert.equal((await get('w')).status,404);
});
