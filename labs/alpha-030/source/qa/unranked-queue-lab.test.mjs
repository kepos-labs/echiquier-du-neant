import test from 'node:test';import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';
import {startUnrankedLab} from '../server/unranked-queue-lab.mjs';
const prefix='/lab/unranked';
test('isolated HTTP entry, synthetic bearer reconnection, exact FIFO/cancel/confirm and expiry',async t=>{
 let now=1000;const app=await startUnrankedLab({queueOptions:{now:()=>now}});t.after(()=>app.close());assert.match(app.url,/^http:\/\/127\.0\.0\.1:\d+$/);
 const request=async(method,suffix,body,token)=>{const r=await fetch(app.url+prefix+suffix,{method,headers:{...(body===null?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===null?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};};
 const entry=await fetch(app.url+prefix+'/');assert.equal(entry.status,200);assert.match(await entry.text(),/Matchmaking non classé 1v1/);
 assert.equal((await request('GET','/queue',null)).http,401);const a=(await request('POST','/session',{})).token,b=(await request('POST','/session',{})).token,c=(await request('POST','/session',{})).token;assert.notEqual(a,b);
 const x=await request('POST','/join',{actionId:'action-0001',mode:'1v1',format:'5+3'},a);assert.equal(x.status,'queued');
 const y=await request('POST','/join',{actionId:'action-0002',mode:'1v1',format:'15+10'},c);assert.equal(y.status,'queued');
 const z=await request('POST','/join',{actionId:'action-0003',mode:'1v1',format:'5+3'},b);assert.equal(z.status,'reserved');const reconnect=await request('GET','/queue',null,a);assert.equal(reconnect.pairId,z.pairId);assert.equal(JSON.stringify(reconnect).includes(b),false);
 const accepted=await request('POST','/confirm',{actionId:'action-0004',pairId:z.pairId},a);assert.equal(accepted.confirmed,true);
 const replay=await request('POST','/confirm',{actionId:'action-0004',pairId:z.pairId},a);assert.deepEqual(replay,accepted);
 const aborted=await request('POST','/cancel',{actionId:'action-0005',ticketId:z.ticketId},b);assert.equal(aborted.status,'idle');assert.equal((await request('GET','/queue',null,a)).status,'queued');
 now+=120000;assert.equal((await request('GET','/queue',null,a)).status,'idle');assert.equal((await request('GET','/queue',null,c)).status,'idle');
 const old=await request('POST','/join',{actionId:'action-0001',mode:'1v1',format:'5+3'},a);assert.equal(old.status,'idle');
 assert.equal((await fetch(app.url+'/api/private/rooms')).status,404);assert.equal((await fetch(app.url+prefix+'/session',{method:'POST',headers:{origin:'https://example.invalid','content-type':'application/json'},body:'{}'})).status,403);
});

test('double confirmation provisions one locked duel, provides one seat per session and restores its journal',async t=>{
 const directory=await mkdtemp(join(tmpdir(),'echiquier-030-duel-'));
 const dbPath=join(directory,'room.sqlite');
 let app=await startUnrankedLab({dbPath});
 t.after(async()=>{await app.close();await rm(directory,{recursive:true,force:true});});

 const call=async(path,{body,token}={})=>{
  const response=await fetch(app.url+path,{
   method:body===undefined?'GET':'POST',
   headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},
   body:JSON.stringify(body)
  });
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(response.headers.get('referrer-policy'),'no-referrer');
  return {http:response.status,body:await response.json()};
 };
 const queue=(name,token,body)=>call(prefix+'/'+name,{token,body});
 assert.equal((await call('/rooms',{body:{version:1,preset:'intro'}})).http,404);
 assert.equal((await call('/echiquier/api/auth/session')).http,404);
 assert.equal((await call('/?room=invalid-name')).http,400);
 assert.equal((await call(prefix+'/?alias=invalid-name')).http,400);
 const [a,b,c]=await Promise.all([0,1,2].map(async()=> (await queue('session',null,{})).body.token));
 const [ticketA,ticketB]=await Promise.all([a,b].map(token=>queue('join',token,{mode:'1v1',format:'5+3',actionId:randomUUID()})));
 const pairId=ticketA.body.pairId??ticketB.body.pairId;
 const confirmA={actionId:randomUUID(),pairId},confirmB={actionId:randomUUID(),pairId};
 const first=await queue('confirm',a,confirmA);
 assert.equal(first.body.status,'reserved');
 assert.equal(first.body.duel,undefined);
 const [last,retry]=await Promise.all([queue('confirm',b,confirmB),queue('confirm',b,confirmB)]);
 assert.equal(last.body.status,'ready');
 assert.deepEqual(retry.body.duel,last.body.duel);
 const seatA=(await queue('queue',a)).body.duel,seatB=last.body.duel;
 assert.equal(seatA.roomCode,seatB.roomCode);
 assert.notEqual(seatA.seatToken,seatB.seatToken);
 assert.notEqual(seatA.seat,seatB.seat);
 assert.deepEqual(Object.keys(seatA).sort(),['roomCode','seat','seatToken']);
 assert.equal(JSON.stringify(last.body).includes(seatA.seatToken),false);
 assert.deepEqual((await queue('queue',c)).body,{status:'idle'});

 const path='/rooms/'+seatA.roomCode;
 const [white,black]=[seatA,seatB].sort((a,b)=>b.seat.localeCompare(a.seat));
 const get=seat=>call(path,{token:seat.seatToken});
 const command=async(seat,type,fields={})=>{
  const current=(await get(seat)).body;
  return call(path+'/commands',{token:seat.seatToken,body:{
   version:1,actionId:randomUUID(),expectedVersion:current.roomVersion,type,...fields
  }});
 };
 assert.equal((await call(path,{token:c})).http,401);
 assert.equal((await call(path+'/join',{body:{version:1}})).http,409);
 assert.equal((await call(path+'/spectate',{token:black.seatToken})).http,401);
 const lobby=(await get(white)).body;
 assert.equal(lobby.clockPreset,'5+3');
 assert.equal(lobby.unranked,true);
 assert.equal(lobby.status,'lobby');
 assert.deepEqual(lobby.seats,{w:{frame:null,ready:false},b:{frame:null,ready:false}});
 assert.equal((await command(white,'SET_CLOCK',{preset:'unlimited'})).body.error,'QUEUE_SETTINGS_LOCKED');
 assert.equal((await command(black,'SET_SIDE',{color:'w'})).http,403);
 assert.equal((await command(white,'SET_CONFIG',{preset:'all-safe'})).http,403);
 assert.equal((await command(white,'SELECT_FRAME',{frame:'koumei'})).http,422);
 assert.equal((await command(white,'SELECT_FRAME',{frame:'mag'})).http,200);
 assert.equal((await command(black,'SELECT_FRAME',{frame:'volt'})).http,200);
 assert.equal((await command(white,'SET_READY',{ready:true})).body.error,'CLOCK_CONFIRM_REQUIRED');
 assert.equal((await command(white,'SET_READY',{ready:true,clockPreset:'5+3'})).body.status,'lobby');
 assert.equal((await command(black,'SET_READY',{ready:true,clockPreset:'5+3'})).body.status,'playing');
 const intent={kind:'move',from:'e2',to:'e4'};
 assert.equal((await command(black,'SUBMIT_ACTION',{intent,expectedSeq:0,clockPreset:'5+3'})).body.error,'NOT_YOUR_TURN');
 assert.equal((await command(white,'SUBMIT_ACTION',{intent,expectedSeq:0,clockPreset:'5+3'})).body.seq,1);
 const firstState=(await get(black)).body;
 assert.equal((await call(path+'/history/1/1',{token:c})).http,401);
 assert.equal((await call(path+'/history/1/1',{token:black.seatToken})).body.seq,1);

 await app.close();
 app=await startUnrankedLab({dbPath});
 assert.equal((await queue('queue',a)).http,401);
 const restored=(await get(black)).body;
 assert.equal(restored.seq,1);
 assert.deepEqual(restored.game.board,firstState.game.board);
 assert.equal(restored.clockPreset,'5+3');
 assert.equal((await command(black,'RESIGN')).body.status,'finished');
 assert.equal((await command(white,'SET_REMATCH',{accept:true})).body.status,'finished');
 const rematch=(await command(black,'SET_REMATCH',{accept:true})).body;
 assert.equal(rematch.round,2);
 assert.equal(rematch.status,'lobby');
 assert.equal(rematch.clockPreset,'5+3');
 assert.equal(rematch.seats.w.ready,false);
 assert.equal(rematch.seats.b.ready,false);
 assert.equal((await call(path+'/history/1/1',{token:black.seatToken})).http,409);
 assert.equal((await get(white)).body.round,2);
});

test('other Conclave instances keep the queue route closed',async t=>{
 const app=await startPrivateServer();
 t.after(()=>app.close());
 assert.equal((await fetch(app.url+prefix+'/')).status,404);
 assert.equal((await fetch(app.url+'/rooms',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({version:1,preset:'intro'})})).status,201);
 await assert.rejects(startUnrankedLab({publicOrigin:'https://example.invalid'}),/isolated loopback/);
});
