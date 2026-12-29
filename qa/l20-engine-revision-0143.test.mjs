import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import * as E from '../public/echiquier/engine.mjs';
import {ENGINE_REVISION,CODEC_VERSION} from '../public/echiquier/match-schema.mjs';
import {PRIVATE_ENGINE_VERSION,encodeCanonical,decodeCanonical,replayJournal,applyIntent,stateDigest,projectPublic} from '../public/echiquier/match-codec.mjs';
import {AI_REPLAY_ENGINE_VERSION,AI_REPLAY_CODEC_VERSION,AI_REPLAY_VERSION,verifyAiReplay,verifyAiReplayBundle,sha256Hex} from '../public/echiquier/ai-replay-verifier.mjs';
import {AI_REPLAY_STORAGE_KEY,createAiReplaySession,createAiReplayStore,isReplayCompatible} from '../public/echiquier/ai-replay.mjs';
import {PROFILE_KEY,freshProfile} from '../public/echiquier/progression.mjs';
import {startPrivateServer} from '../server/private-server.mjs';
const rawFixture=await readFile(new URL('./fixtures/engine-0142-l20.json',import.meta.url),'utf8'),archive=JSON.parse(rawFixture),original=JSON.stringify(archive);
assert.equal(archive.sourceCommit,'29a1bb9592340816ec02daf9338b1f12bc29ffa1');
assert.equal(archive.appVersion,'0.19.0');assert.equal(archive.engineRevision,'0.14.2');assert.equal(archive.codecVersion,1);assert.deepEqual(archive.cases.map(c=>c.id),['ember','trinity']);
assert.equal(ENGINE_REVISION,'0.14.7');assert.equal(PRIVATE_ENGINE_VERSION,ENGINE_REVISION);assert.equal(AI_REPLAY_ENGINE_VERSION,ENGINE_REVISION);assert.equal(CODEC_VERSION,1);assert.equal(AI_REPLAY_CODEC_VERSION,1);assert.equal(AI_REPLAY_VERSION,1);
const now=()=> '2026-12-28T20:01:00.000Z',oldRaw=JSON.stringify(archive.aiStore),profile=JSON.stringify(freshProfile()),mem=new Map([[AI_REPLAY_STORAGE_KEY,oldRaw],[PROFILE_KEY,profile]]),writes=[];
const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>{writes.push(k);mem.set(k,String(v));},removeItem:k=>{writes.push(k);mem.delete(k);}};const store=createAiReplayStore(storage),oldMatches=archive.aiStore.matches;
const list=store.safeList();assert.equal(list.ok,true);assert.equal(list.incompatibleCount,2);assert.deepEqual(list.matches,oldMatches);
const fresh=E.newGame('ember','volt',undefined,{seed:42,rapid:true}),freshInitial=encodeCanonical(fresh);
assert.deepEqual(JSON.parse(freshInitial).slice(0,3),['echiquier.private-state',1,'0.14.7']);assert.equal(projectPublic(fresh).engineVersion,ENGINE_REVISION);
for(const c of archive.cases){
 for(const snap of [c.initial,c.afterFirst,c.final]){assert.deepEqual(JSON.parse(snap.canonical).slice(0,3),['echiquier.private-state',1,'0.14.2']);assert.equal(sha256Hex(snap.canonical),snap.digest);assert.throws(()=>decodeCanonical(snap.canonical),/Unsupported private snapshot version/);}
 assert.ok(c.entries.every(e=>e.engineVersion==='0.14.2'&&e.version===1));await assert.rejects(replayJournal(c.initial.canonical,c.entries),/Unsupported private snapshot version/);await assert.rejects(replayJournal(freshInitial,c.entries),/Unsupported journal version/);
 assert.equal(c.match.engineVersion,'0.14.2');assert.equal(isReplayCompatible(c.match),false);assert.deepEqual(JSON.parse(store.exportMatchJson(c.match.matchId)),c.match);
 const refused=verifyAiReplay(c.match);assert.equal(refused.ok,false);assert.equal(refused.checkedActions,0);assert.equal(refused.anomaly.code,'UNSUPPORTED_VERSION');
 const spoof=structuredClone(c.match);spoof.engineVersion=ENGINE_REVISION;const fake=verifyAiReplay(spoof);assert.equal(fake.ok,false);assert.equal(fake.checkedActions,0);assert.equal(fake.anomaly.code,'INITIAL_STATE_MISMATCH','no label-only migration of historical hashes');
 assert.equal(store.saveMatch(c.match).ok,false);
}
const exported=JSON.parse(store.exportAllJson(now));assert.equal(exported.engineVersion,ENGINE_REVISION);assert.deepEqual(exported.matches,oldMatches);assert.equal(verifyAiReplayBundle(archive.aiBundle).anomaly.code,'UNSUPPORTED_VERSION');assert.ok(verifyAiReplayBundle(exported).results.every(r=>r.anomaly.code==='UNSUPPORTED_VERSION'&&r.checkedActions===0));
assert.equal(mem.get(AI_REPLAY_STORAGE_KEY),oldRaw);assert.equal(mem.get(PROFILE_KEY),profile);assert.deepEqual(writes,[]);
console.log('PASS real 0.14.2 Ember Immolation/bonus and Trinity buff snapshots/actions refused; old IA list/export byte-preserved, no profile write/relabel');
// Record new matches under the current engine; do not compare against old rule outputs.
const currentMatches=[];
for(const c of archive.cases){const init=c.match.initial;let g=E.newGame(init.frames.w,init.frames.b,init.customFen?init.fen:undefined,{rapid:init.rapid,seed:init.rngSeed,kitLevels:init.kitLevels});const initial=encodeCanonical(g),entries=[],session=createAiReplaySession({game:g,mode:'cpu',track:'discovery',customFen:init.customFen,store,now,matchId:'current-0145-'+c.id});
 for(const old of c.entries){const res=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'new-'+c.id+'-'+entries.length,intent:old.intent});assert.ok(res.ok,c.id+' '+res.code);g=res.state;entries.push(res.entry);assert.equal(res.entry.engineVersion,ENGINE_REVISION);assert.ok(session.recordCommittedAction(g,{seat:res.entry.seat,intent:res.entry.intent}).ok);}
 session.markInterrupted();const current=session.getMatch();assert.equal(current.engineVersion,ENGINE_REVISION);const result=verifyAiReplay(current);assert.equal(result.ok,true);assert.equal(result.checkedActions,c.entries.length);assert.equal(encodeCanonical(await replayJournal(initial,entries)),encodeCanonical(g));assert.equal(await stateDigest(decodeCanonical(encodeCanonical(g))),await stateDigest(g));currentMatches.push(current);
}
const mixed=JSON.parse(store.exportAllJson(now)),verdict=verifyAiReplayBundle(mixed);assert.equal(mixed.matchCount,4);assert.equal(store.safeList().incompatibleCount,2);assert.equal(verdict.verifiedCount,2);assert.equal(verdict.totalCount,4);
for(const old of oldMatches){assert.deepEqual(mixed.matches.find(m=>m.matchId===old.matchId),old);const result=verdict.results.find(r=>r.matchId===old.matchId);assert.equal(result.anomaly.code,'UNSUPPORTED_VERSION');assert.equal(result.checkedActions,0);}
const collision=structuredClone(currentMatches[0]);collision.matchId=oldMatches[0].matchId;assert.equal(store.saveMatch(collision).ok,false);assert.deepEqual(JSON.parse(store.exportMatchJson(oldMatches[0].matchId)),oldMatches[0]);assert.equal(mem.get(PROFILE_KEY),profile);assert.ok(writes.every(k=>k===AI_REPLAY_STORAGE_KEY));assert.equal(JSON.stringify(archive),original);
console.log('PASS new 0.14.7 deterministic canonical/IA replay alongside historical 0.14.2, mixed export and collision guard');
// Actual loopback-only new private room; no persistent DB or real user data.
const app=await startPrivateServer({dbPath:':memory:'});
try{const post=async(path,body,token)=>{const r=await fetch(app.url+path,{method:'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
 const create=await post('/rooms',{version:1,preset:'standard'});assert.equal(create.status,201);const room='/rooms/'+create.body.roomCode,wt=create.body.seatToken;const join=await post(room+'/join',{version:1});assert.equal(join.status,201);const bt=join.body.seatToken;let state=join.body.state;
 const cmd=async(t,type,payload={})=>{const r=await post(room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type,...payload},t);assert.equal(r.status,200,JSON.stringify(r.body));state=r.body;};
 await cmd(wt,'SELECT_FRAME',{frame:'ember'});await cmd(bt,'SELECT_FRAME',{frame:'trinity'});await cmd(wt,'SET_READY',{ready:true});await cmd(bt,'SET_READY',{ready:true});assert.equal(state.status,'playing');assert.equal(state.game.engineVersion,ENGINE_REVISION);assert.equal(state.game.version,1);assert.equal(state.seq,0);
 await cmd(wt,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});assert.equal(state.seq,1);assert.equal(state.game.engineVersion,ENGINE_REVISION);assert.equal(state.game.version,1);assert.equal(state.turn,'b');
 console.log('PASS actual synthetic new room uses protocol 1 and engine 0.14.7, action committed');
}finally{await app.close();}
