import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {startPrivateServer} from '../server/private-server.mjs';
const dir=await mkdtemp(path.join(os.tmpdir(),'void-chess-private-'));const dbPath=path.join(dir,'rooms.sqlite');
let app;const call=async(method,url,body,token)=>{const response=await fetch(app.url+url,{method,headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:response.status,body:await response.json()}};
const ok=r=>{assert.equal(r.status,200,JSON.stringify(r.body));return r.body};
const post=(url,body,token)=>call('POST',url,body,token);const get=(url,token)=>call('GET',url,undefined,token);
const command=(state,type,payload={})=>({version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type,...payload});
function noSecrets(x){const forbidden=new Set(['rngSeed','rollIndex','seen','rewardSeed','tokenHash','canonical','initialCanonical','stateDigest','beforeDigest','afterDigest','seatToken']);const visit=y=>{if(y&&typeof y==='object')for(const [k,v] of Object.entries(y)){assert.ok(!forbidden.has(k),'Public leak: '+k);visit(v)}};visit(x)}
try {
 app=await startPrivateServer({dbPath});
 const hostile=await fetch(app.url+'/rooms',{method:'POST',headers:{'content-type':'application/json',origin:'https://example.invalid'},body:JSON.stringify({version:1,preset:'intro'})});assert.equal(hostile.status,403);
 const created=await post('/rooms',{version:1,preset:'intro'});assert.equal(created.status,201);const {roomCode,seatToken:wt,state:s0}=created.body;assert.equal(created.body.seat,'w');assert.match(wt,/^[A-Za-z0-9_-]{43}$/);assert.equal(s0.roster.length,17);noSecrets(s0);
 const room='/rooms/'+roomCode;
 assert.equal((await get(room,roomCode)).status,401);assert.equal((await get(room,'A'.repeat(43))).status,401);assert.equal((await post('/rooms',{version:1,preset:'intro',junk:'x'.repeat(5000)})).status,413);
 const joined=await post(room+'/join',{version:1});assert.equal(joined.status,201);const bt=joined.body.seatToken;assert.notEqual(bt,wt);assert.equal(joined.body.seat,'b');assert.equal((await post(room+'/join',{version:1})).status,409);
 let state=ok(await get(room,wt));assert.equal(state.roomVersion,1);assert.equal(state.seq,0);noSecrets(state);
 // The invitation is not a seat token; wrong seat, stale version, and unknown fields do not change state.
 let r=await post(room+'/commands',command(state,'SET_CONFIG',{preset:'standard'}),bt);assert.equal(r.status,403);
 r=await post(room+'/commands',command(state,'SELECT_FRAME',{frame:'koumei'}),wt);assert.equal(r.status,422);
 r=await post(room+'/commands',{...command(state,'SELECT_FRAME',{frame:'mag'}),admin:true},wt);assert.equal(r.status,400);
 state=ok(await post(room+'/commands',command(state,'SELECT_FRAME',{frame:'mag'}),wt));
 state=ok(await post(room+'/commands',command(state,'SELECT_FRAME',{frame:'volt'}),bt));
 state=ok(await post(room+'/commands',command(state,'SET_READY',{ready:true}),wt));
 state=ok(await post(room+'/commands',command(state,'SET_READY',{ready:true}),bt));assert.equal(state.status,'playing');assert.equal(state.turn,'w');assert.equal(state.seq,0);noSecrets(state);
 const white=ok(await get(room,wt));const black=ok(await get(room,bt));assert.ok(white.legal.some(x=>x.kind==='move'&&x.from==='e2'&&x.to==='e4'));assert.equal(black.legal.length,0);
 const arrayType={...command(white,'SUBMIT_ACTION',{expectedSeq:-1,intent:null}),type:['SUBMIT_ACTION']};assert.equal((await post(room+'/commands',arrayType,bt)).status,400);assert.equal(ok(await get(room,wt)).roomVersion,white.roomVersion);
 const malformed=command(white,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:{x:'e2'},to:'e4'}});assert.equal((await post(room+'/commands',malformed,wt)).status,400);
 const illegal=command(white,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e5'}});assert.equal((await post(room+'/commands',illegal,wt)).status,422);
 const move=command(white,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});assert.equal((await post(room+'/commands',move,bt)).status,403);
 const concurrent=await Promise.all([post(room+'/commands',move,wt),post(room+'/commands',move,wt)]);assert.ok(concurrent.every(x=>x.status===200));assert.equal(concurrent[0].body.seq,1);assert.equal(concurrent[1].body.seq,1);assert.equal(concurrent.filter(x=>x.body.duplicate).length,1);noSecrets(concurrent[0].body);
 state=ok(await get(room,bt));assert.equal(state.seq,1);assert.equal(state.turn,'b');assert.equal((await post(room+'/commands',{...move, intent:{kind:'move',from:'d2',to:'d4'}},wt)).status,409);
 const stale=command(state,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'spell',spellId:'speed',from:'g7',to:'h5'}});assert.equal((await post(room+'/commands',stale,bt)).status,409);
 const volt=state.legal.find(x=>x.kind==='spell'&&x.spellId==='speed'&&x.from==='g7'&&x.to==='h5');assert.ok(volt);
 state=ok(await post(room+'/commands',command(state,'SUBMIT_ACTION',{expectedSeq:1,intent:volt}),bt));assert.equal(state.seq,2);assert.equal(state.turn,'w');noSecrets(state);const beforeRestart=ok(await get(room,wt));
 await app.close();app=await startPrivateServer({dbPath});const restored=ok(await get(room,wt));assert.deepEqual(restored,beforeRestart);const replayedReceipt=ok(await post(room+'/commands',move,wt));assert.equal(replayedReceipt.seq,2);assert.equal(replayedReceipt.acceptedSeq,1);assert.equal(replayedReceipt.duplicate,true);assert.equal(ok(await get(room,wt)).seq,2);
 state=ok(await post(room+'/commands',command(restored,'OFFER_DRAW'),wt));assert.equal(state.drawOffer,'w');assert.equal((await post(room+'/commands',command(state,'RESPOND_DRAW',{accept:true}),wt)).status,403);
 state=ok(await post(room+'/commands',command(state,'RESPOND_DRAW',{accept:true}),bt));assert.equal(state.status,'finished');assert.equal(state.result.type,'draw');assert.equal((await post(room+'/commands',command(state,'SUBMIT_ACTION',{expectedSeq:2,intent:{kind:'move',from:'d2',to:'d4'}}),wt)).status,409);
 noSecrets(state);assert.equal((await post('/rooms',{version:1,preset:'full'})).status,422); // explicit HOLD until network RNG is hardened
 await app.close();let t=0;app=await startPrivateServer({dbPath:':memory:',now:()=>t,maxRooms:1});const lobby=await post('/rooms',{version:1,preset:'all-safe'});assert.equal(lobby.status,201);assert.equal(lobby.body.state.roster.length,66);assert.ok(!lobby.body.state.roster.includes('koumei'));assert.equal((await post('/rooms',{version:1,preset:'intro'})).status,429);t=31*60_000;assert.equal((await get('/rooms/'+lobby.body.roomCode,lobby.body.seatToken)).status,404);assert.equal((await post('/rooms',{version:1,preset:'intro'})).status,201);
 console.log('Private rooms: 2 seat credentials, validated 17-frame lobby, concurrency/idempotence, move+power, restart/reconnect, draw, no secret projection');
} finally {await app?.close();assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-chess-private-'));await rm(dir,{recursive:true,force:true})}
