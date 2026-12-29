import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {newGame,outcome,normalMoves} from '../public/echiquier/engine.mjs';
import {ENGINE_REVISION,CODEC_VERSION} from '../public/echiquier/match-schema.mjs';
import {encodeCanonical,decodeCanonical,replayJournal,applyIntent,stateDigest,projectPublic} from '../public/echiquier/match-codec.mjs';
import {verifyAiReplay,verifyAiReplayBundle,sha256Hex} from '../public/echiquier/ai-replay-verifier.mjs';
import {createAiReplaySession,createAiReplayStore,AI_REPLAY_STORAGE_KEY,isReplayCompatible} from '../public/echiquier/ai-replay.mjs';
import {PROFILE_KEY,freshProfile} from '../public/echiquier/progression.mjs';
const raw=await readFile(new URL('./fixtures/engine-0146-audit020-round4.json',import.meta.url),'utf8');
assert.equal(sha256Hex(raw),'e5f4c0cdc151bbbd6ee4a7765efdc86a6b54489e4747ee0420fd544e868fe314','frozen historical fixture bytes');
const archive=JSON.parse(raw);
assert.equal(archive.sourceCommit,'374c484247fde269a14c9403d2ef3641c8b17d58');assert.equal(archive.appVersion,'0.20.0');assert.equal(archive.engineRevision,'0.14.6');assert.equal(CODEC_VERSION,1);
assert.equal(ENGINE_REVISION,'0.14.7','fourth audit must have a distinct rule revision');
const [{initial,afterFirst,final,entries,match}]=archive.cases;
const now=()=> '2026-12-29T00:00:00.000Z',oldRaw=JSON.stringify(archive.aiStore),profile=JSON.stringify(freshProfile()),mem=new Map([[AI_REPLAY_STORAGE_KEY,oldRaw],[PROFILE_KEY,profile]]),writes=[];
const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>{writes.push(k);mem.set(k,String(v));},removeItem:k=>{writes.push(k);mem.delete(k);}};
const store=createAiReplayStore(storage);assert.equal(store.safeList().incompatibleCount,1);assert.deepEqual(JSON.parse(store.exportMatchJson(match.matchId)),match);
for(const s of [initial,afterFirst,final]){assert.deepEqual(JSON.parse(s.canonical).slice(0,3),['echiquier.private-state',1,'0.14.6']);assert.equal(sha256Hex(s.canonical),s.digest);assert.throws(()=>decodeCanonical(s.canonical),/Unsupported private snapshot version/);}
assert.ok(entries.every(e=>e.engineVersion==='0.14.6'));await assert.rejects(replayJournal(initial.canonical,entries),/Unsupported private snapshot version/);
assert.equal(isReplayCompatible(match),false);const rejected=verifyAiReplay(match);assert.equal(rejected.anomaly.code,'UNSUPPORTED_VERSION');assert.equal(rejected.checkedActions,0);
const spoof=structuredClone(match);spoof.engineVersion=ENGINE_REVISION;const fake=verifyAiReplay(spoof);assert.equal(fake.ok,false);assert.equal(fake.checkedActions,0);assert.equal(fake.anomaly.code,'INITIAL_STATE_MISMATCH');
assert.equal(verifyAiReplayBundle(archive.aiBundle).anomaly.code,'UNSUPPORTED_VERSION');assert.equal(mem.get(AI_REPLAY_STORAGE_KEY),oldRaw);assert.deepEqual(writes,[]);
// Re-record identical intentions from a standard initial position. Neither old
// journal nor old AI record is relabelled to manufacture a successful verification.
const init=match.initial;let g=newGame(init.frames.w,init.frames.b,undefined,{rapid:init.rapid,seed:init.rngSeed,kitLevels:init.kitLevels});
const currentInitial=encodeCanonical(g),newEntries=[],session=createAiReplaySession({game:g,mode:'cpu',track:'discovery',customFen:false,store,now,matchId:'audit-020-current-0147-titania'});
assert.equal(projectPublic(g).engineVersion,ENGINE_REVISION);await assert.rejects(replayJournal(currentInitial,entries),/Unsupported journal version/);
for(const old of entries){const res=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:newEntries.length,actionId:'fixed-audit4-'+newEntries.length,intent:old.intent});assert.ok(res.ok,res.code);g=res.state;newEntries.push(res.entry);assert.ok(session.recordCommittedAction(g,{seat:res.entry.seat,intent:res.entry.intent}).ok);}
assert.equal(outcome(g),null);assert.equal(g.ids.f5,'w:d1');assert.equal(g.fx[g.ids.f5].razor,10,'Pillage preserves the transformed geometry');assert.ok(g.fx[g.ids.e6].pillageHeavy>g.ply,'stripping actual pawn immunity grants heavy defence');assert.ok(normalMoves(g,'e6').some(a=>a.to==='f5'),'Pillage removes pawn immunity without cancelling Razorwing');
session.markInterrupted();const current=session.getMatch();assert.equal(current.engineVersion,ENGINE_REVISION);assert.equal(verifyAiReplay(current).ok,true);assert.equal(verifyAiReplay(current).checkedActions,9);
assert.equal(encodeCanonical(await replayJournal(currentInitial,newEntries)),encodeCanonical(g));assert.equal(await stateDigest(decodeCanonical(encodeCanonical(g))),await stateDigest(g));
const mixed=JSON.parse(store.exportAllJson(now)),verdict=verifyAiReplayBundle(mixed);assert.equal(mixed.matchCount,2);assert.equal(verdict.verifiedCount,1);assert.deepEqual(mixed.matches.find(m=>m.matchId===match.matchId),match);assert.equal(mem.get(PROFILE_KEY),profile);assert.ok(writes.every(k=>k===AI_REPLAY_STORAGE_KEY));
console.log('PASS 0.14.6 archive exact, rejected without executing; 0.14.7 replay validates independent Razorwing geometry and guard');
