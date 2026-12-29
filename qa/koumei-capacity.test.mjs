import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {startPrivateServer} from '../server/private-server.mjs';
const dir=await mkdtemp(path.join(tmpdir(),'void-koumei-capacity-'));
let app;const forbidden=['privateRollsV1','privateRollsV2','rngSeed','rollIndex','seen','rewardSeed','canonical','initialCanonical','stateDigest','beforeDigest','afterDigest','tokenHash'];
const noSecrets=x=>{if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){assert.ok(!forbidden.includes(k),k);noSecrets(v);}};
try {
 app=await startPrivateServer({dbPath:path.join(dir,'rooms.sqlite'),maxRooms:4,enableKoumei:true});
 const call=async(method,url,body,token)=>{const r=await fetch(app.url+url,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();return {status:r.status,data};};
 const ok=(r,code=200)=>{assert.equal(r.status,code,JSON.stringify(r.data));noSecrets(r.data);return r.data;};
 const matches=[];for(let i=0;i<4;i++){const w=ok(await call('POST','/rooms',{version:1,preset:'all-safe'}),201);const room='/rooms/'+w.roomCode;const b=ok(await call('POST',room+'/join',{version:1}),201);matches.push({room,tokens:{w:w.seatToken,b:b.seatToken},state:b.state});}
 assert.equal((await call('POST','/rooms',{version:1,preset:'all-safe'})).status,429);
 const send=async(r,seat,type,p={})=>{r.state=ok(await call('POST',r.room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:r.state.roomVersion,type,...p},r.tokens[seat]));return r.state;};
 const move=(r,seat,from,to)=>send(r,seat,'SUBMIT_ACTION',{expectedSeq:r.state.seq,intent:{kind:'move',from,to}});
 const cast=async(r,seat)=>{const state=ok(await call('GET',r.room,undefined,r.tokens[seat]));const intent=state.legal.find(i=>i.spellId==='kumihimo');assert.ok(intent);await send(r,seat,'SUBMIT_ACTION',{expectedSeq:r.state.seq,intent});assert.equal(r.state.game.log.at(-1).dice.length,3);};
 const start=performance.now();await Promise.all(matches.map(async r=>{for(const seat of ['w','b'])await send(r,seat,'SELECT_FRAME',{frame:'koumei'});for(const seat of ['w','b'])await send(r,seat,'SET_READY',{ready:true});await move(r,'w','e2','e4');await move(r,'b','e7','e5');await cast(r,'w');await cast(r,'b');assert.equal(r.state.seq,4);assert.equal(r.state.roster.length,67);}));
 const elapsed=performance.now()-start;
 for(let j=0;j<4;j++)await Promise.all(matches.flatMap(r=>['w','b'].map(async seat=>{const state=ok(await call('GET',r.room,undefined,r.tokens[seat]));assert.equal(state.seq,4);assert.equal(state.status,'playing');})));
 console.log(JSON.stringify({result:'PASS',rooms:4,seats:8,committedRolls:8,syntheticConcurrentSequenceMs:Math.round(elapsed),peakObservedRssMiB:Math.round(process.memoryUsage().rss/1048576),unexpected:0}));
} finally {await app?.close();assert.equal(path.dirname(path.resolve(dir)),path.resolve(tmpdir()));assert.ok(path.basename(dir).startsWith('void-koumei-capacity-'));await rm(dir,{recursive:true,force:true});}