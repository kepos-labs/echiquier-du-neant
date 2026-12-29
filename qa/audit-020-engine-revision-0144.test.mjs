import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {newGame,outcome} from '../public/echiquier/engine.mjs';
import {ENGINE_REVISION,CODEC_VERSION} from '../public/echiquier/match-schema.mjs';
import {encodeCanonical,decodeCanonical,replayJournal,applyIntent,stateDigest,projectPublic} from '../public/echiquier/match-codec.mjs';
import {verifyAiReplay,verifyAiReplayBundle,sha256Hex} from '../public/echiquier/ai-replay-verifier.mjs';
import {createAiReplaySession,createAiReplayStore,AI_REPLAY_STORAGE_KEY,isReplayCompatible} from '../public/echiquier/ai-replay.mjs';
import {PROFILE_KEY,freshProfile} from '../public/echiquier/progression.mjs';
const archive=JSON.parse(await readFile(new URL('./fixtures/engine-0143-audit020.json',import.meta.url),'utf8'));
assert.equal(archive.sourceCommit,'e276296e44198bee63871b0bd3767284b10f3b85');
assert.equal(archive.appVersion,'0.20.0');assert.equal(archive.engineRevision,'0.14.3');assert.equal(CODEC_VERSION,1);
assert.equal(ENGINE_REVISION,'0.14.7','rule-changing audit must not reuse pre-audit engine identifier');
const [{initial,afterFirst,final,entries,match}]=archive.cases;
const now=()=> '2026-12-28T22:42:00.000Z',oldRaw=JSON.stringify(archive.aiStore),profile=JSON.stringify(freshProfile()),mem=new Map([[AI_REPLAY_STORAGE_KEY,oldRaw],[PROFILE_KEY,profile]]),writes=[];
const storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>{writes.push(k);mem.set(k,String(v));},removeItem:k=>{writes.push(k);mem.delete(k);}};
const store=createAiReplayStore(storage);assert.equal(store.safeList().incompatibleCount,1);assert.deepEqual(JSON.parse(store.exportMatchJson(match.matchId)),match);
for(const s of [initial,afterFirst,final]){assert.deepEqual(JSON.parse(s.canonical).slice(0,3),['echiquier.private-state',1,'0.14.3']);assert.equal(sha256Hex(s.canonical),s.digest);assert.throws(()=>decodeCanonical(s.canonical),/Unsupported private snapshot version/);}
assert.ok(entries.every(e=>e.engineVersion==='0.14.3'));await assert.rejects(replayJournal(initial.canonical,entries),/Unsupported private snapshot version/);
assert.equal(isReplayCompatible(match),false);const rejected=verifyAiReplay(match);assert.equal(rejected.anomaly.code,'UNSUPPORTED_VERSION');assert.equal(rejected.checkedActions,0);
const spoof=structuredClone(match);spoof.engineVersion=ENGINE_REVISION;const fake=verifyAiReplay(spoof);assert.equal(fake.ok,false);assert.equal(fake.checkedActions,0);assert.equal(fake.anomaly.code,'INITIAL_STATE_MISMATCH');
assert.equal(verifyAiReplayBundle(archive.aiBundle).anomaly.code,'UNSUPPORTED_VERSION');assert.equal(mem.get(AI_REPLAY_STORAGE_KEY),oldRaw);assert.deepEqual(writes,[]);
// Re-record the same eight intentions on the fixed engine instead of relabelling.
const init=match.initial;let g=newGame(init.frames.w,init.frames.b,init.fen,{rapid:init.rapid,seed:init.rngSeed,kitLevels:init.kitLevels});
const currentInitial=encodeCanonical(g),newEntries=[],session=createAiReplaySession({game:g,mode:'cpu',track:'discovery',customFen:true,store,now,matchId:'audit-020-current-0145-repetition'});
assert.equal(projectPublic(g).engineVersion,ENGINE_REVISION);await assert.rejects(replayJournal(currentInitial,entries),/Unsupported journal version/);
for(const old of entries){const res=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:newEntries.length,actionId:'fixed-audit-'+newEntries.length,intent:old.intent});assert.ok(res.ok,res.code);g=res.state;newEntries.push(res.entry);assert.ok(session.recordCommittedAction(g,{seat:res.entry.seat,intent:res.entry.intent}).ok);}
assert.equal(outcome(g)?.type,'draw','same eight legal moves now reach the actual 3-fold draw');const current=session.getMatch();assert.equal(current.engineVersion,ENGINE_REVISION);assert.equal(current.status,'finished');assert.equal(verifyAiReplay(current).ok,true);
assert.equal(encodeCanonical(await replayJournal(currentInitial,newEntries)),encodeCanonical(g));assert.equal(await stateDigest(decodeCanonical(encodeCanonical(g))),await stateDigest(g));
const mixed=JSON.parse(store.exportAllJson(now)),verdict=verifyAiReplayBundle(mixed);assert.equal(mixed.matchCount,2);assert.equal(verdict.verifiedCount,1);assert.deepEqual(mixed.matches.find(m=>m.matchId===match.matchId),match);assert.equal(mem.get(PROFILE_KEY),profile);assert.ok(writes.every(k=>k===AI_REPLAY_STORAGE_KEY));
console.log('PASS 0.14.3 archives untouched and rejected by 0.14.7; new canonical and AI replay reaches correct repetition draw');
