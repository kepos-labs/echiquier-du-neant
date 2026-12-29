import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as E from '../public/echiquier/engine.mjs';
import {ENGINE_REVISION,CODEC_VERSION} from '../public/echiquier/match-schema.mjs';
import {PRIVATE_ENGINE_VERSION,encodeCanonical,decodeCanonical,replayJournal,applyIntent,stateDigest,projectPublic} from '../public/echiquier/match-codec.mjs';
import {AI_REPLAY_ENGINE_VERSION,AI_REPLAY_CODEC_VERSION,AI_REPLAY_VERSION,verifyAiReplay,verifyAiReplayBundle,sha256Hex} from '../public/echiquier/ai-replay-verifier.mjs';
import {AI_REPLAY_STORAGE_KEY,createAiReplaySession,createAiReplayStore,isReplayCompatible} from '../public/echiquier/ai-replay.mjs';

const legacy=JSON.parse(await readFile(new URL('./fixtures/engine-0140.json',import.meta.url),'utf8'));
assert.equal(legacy.sourceCommit,'1f6da29a96c43bbf1dd71067e4684c75d701a603');
assert.equal(legacy.appVersion,'0.16.6');assert.equal(legacy.engineRevision,'0.14.0');assert.equal(legacy.codecVersion,1);
assert.equal(ENGINE_REVISION,'0.14.7','rule change needs a distinct engine revision');
assert.equal(PRIVATE_ENGINE_VERSION,ENGINE_REVISION);assert.equal(AI_REPLAY_ENGINE_VERSION,ENGINE_REVISION);
assert.equal(CODEC_VERSION,1);assert.equal(AI_REPLAY_CODEC_VERSION,1);assert.equal(AI_REPLAY_VERSION,1);

const legacyBytes=JSON.stringify(legacy);
for(const group of [legacy.ep,legacy.venari]){
  const snapshots=[group.initial,group.afterFirst,group.afterCycle,group.final].filter(Boolean);
  for(const s of snapshots){
    const env=JSON.parse(s.canonical);
    assert.deepEqual(env.slice(0,3),['echiquier.private-state',1,'0.14.0']);
    assert.equal(sha256Hex(s.canonical),s.digest);
    assert.throws(()=>decodeCanonical(s.canonical),/Unsupported private snapshot version/,'explicit old revision rejection; not silent key migration');
  }
  assert.ok(group.entries.every(e=>e.engineVersion==='0.14.0'&&e.version===1));
  await assert.rejects(replayJournal(group.initial.canonical,group.entries),/Unsupported private snapshot version/);
}
assert.equal(legacy.ep.recordedVisits,2);assert.equal(legacy.ep.outcome,null);
assert.deepEqual(legacy.venari.outcome,{type:'draw',reason:'Rois seuls'});
const fresh=E.newGame('excalibur','excalibur',undefined,{rapid:true,seed:1});
const freshEncoded=encodeCanonical(fresh);
assert.deepEqual(JSON.parse(freshEncoded).slice(0,3),['echiquier.private-state',1,'0.14.7']);
assert.equal(projectPublic(fresh).engineVersion,'0.14.7');assert.equal(projectPublic(fresh).version,1);
await assert.rejects(replayJournal(freshEncoded,legacy.ep.entries),/Unsupported journal version/,'old action cannot be attached to a new snapshot');
assert.equal(JSON.stringify(legacy),legacyBytes,'no fixture mutation during refusal');
console.log('PASS real old 0.14.0 canonical snapshots and journals rejected by revision (new engine 0.14.7, codec 1)');

// A11-C preserves historical objects in the actual store and exports them
// without consulting the new replay rules. Reading/export is not a storage write.
const raw=JSON.stringify(legacy.aiStore),memory=new Map([[AI_REPLAY_STORAGE_KEY,raw]]);let writes=0,removals=0;
const storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>{writes++;memory.set(k,String(v));},removeItem:k=>{removals++;memory.delete(k);}};
const store=createAiReplayStore(storage),historical=legacy.aiStore.matches[0],listed=store.safeList();
assert.equal(listed.ok,true);assert.equal(listed.incompatibleCount,1);assert.equal(listed.matches.length,1);
assert.equal(isReplayCompatible(historical),false);
assert.deepEqual(listed.matches[0],historical);
const single=JSON.parse(store.exportMatchJson(historical.matchId));assert.deepEqual(single,historical);
const now=()=> '2026-12-28T16:00:00.000Z';
const historicalBundle=JSON.parse(store.exportAllJson(now));
assert.equal(historicalBundle.engineVersion,'0.14.7','export envelope may identify the current exporter');
assert.equal(historicalBundle.matches[0].engineVersion,'0.14.0','historical match version is authoritative');
assert.deepEqual(historicalBundle.matches,[historical]);
const rejection=verifyAiReplay(single);assert.equal(rejection.ok,false);assert.equal(rejection.checkedActions,0);assert.equal(rejection.anomaly.code,'UNSUPPORTED_VERSION');
assert.equal(verifyAiReplayBundle(legacy.aiBundle).anomaly.code,'UNSUPPORTED_VERSION');
assert.equal(verifyAiReplayBundle(historicalBundle).results[0].anomaly.code,'UNSUPPORTED_VERSION');
assert.equal(store.saveMatch(historical).ok,false,'exportable is not replayable or a new saved match');
assert.equal(writes,0);assert.equal(removals,0);assert.equal(memory.get(AI_REPLAY_STORAGE_KEY),raw,'no historical bytes rewritten during read/export/rejection');
console.log('PASS A11-C lists and exports genuine historical AI match unchanged, no verification or storage rewrite');

// Record the identical move sequence under the new rules. This match is now an
// actual third-equivalent-position draw, not the historical interrupted match.
let g=fresh;const session=createAiReplaySession({game:g,mode:'cpu',track:'discovery',store,now,matchId:'fixture-0143-ep-cycle'});assert.ok(session);
const entries=[];
for(const old of legacy.ep.entries){
  const r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:`new-${entries.length}`,intent:old.intent});assert.ok(r.ok,r.code);g=r.state;entries.push(r.entry);
  assert.equal(r.entry.engineVersion,'0.14.7');assert.equal(r.entry.version,1);
  const rec=session.recordCommittedAction(g,{seat:r.entry.seat,intent:r.entry.intent});assert.ok(rec.ok);assert.ok(rec.storageResult.ok);
}
assert.equal(g.seen.get(E.privateRepetitionKey(g)),3);assert.match(E.outcome(g)?.reason||'',/Triple/);
assert.equal(await stateDigest(await replayJournal(freshEncoded,entries)),await stateDigest(g));
const newMatch=session.getMatch();assert.equal(newMatch.engineVersion,'0.14.7');assert.equal(newMatch.status,'finished');assert.equal(newMatch.result.kind,'engine');assert.equal(newMatch.result.type,'draw');
assert.equal(verifyAiReplay(newMatch).ok,true);assert.equal(verifyAiReplay(newMatch).checkedActions,9);
const both=store.safeList();assert.equal(both.incompatibleCount,1);assert.equal(both.matches.length,2);
assert.equal(JSON.stringify(both.matches.find(m=>m.matchId===historical.matchId)),JSON.stringify(historical),'history retained without changing its hashes, verdict or revision while saving new match');
const mixed=JSON.parse(store.exportAllJson(now));assert.equal(mixed.matchCount,2);
const verdict=verifyAiReplayBundle(mixed);assert.equal(verdict.verifiedCount,1);assert.equal(verdict.totalCount,2);
assert.ok(verdict.results.some(v=>v.ok&&v.matchId===newMatch.matchId));assert.ok(verdict.results.some(v=>!v.ok&&v.matchId===historical.matchId&&v.checkedActions===0&&v.anomaly.code==='UNSUPPORTED_VERSION'));
assert.equal(JSON.stringify(legacy),legacyBytes);
console.log('PASS new 0.14.7 AI/private replay reaches triple draw and mixed export distinctly preserves old 0.14.0 match');


// L19: genuine last 0.14.1 rule-history evidence. Do not label old games as legal
// under the current 0.14.7 rules.
const last=JSON.parse(await readFile(new URL('./fixtures/engine-0141-l19.json',import.meta.url),'utf8'));
assert.equal(last.sourceCommit,'350c4b9ab44001140b3d0d313ef06afe3a5ce536');assert.equal(last.engineRevision,'0.14.1');assert.equal(last.codecVersion,1);assert.deepEqual(last.cases.map(c=>c.id),['ember','ash','nidus']);
const lastBytes=JSON.stringify(last);const oldMatches=[historical,...last.aiStore.matches];assert.equal(oldMatches.length,4);const oldDoc={...last.aiStore,matches:oldMatches};const oldRaw=JSON.stringify(oldDoc);
const profileKey='echiquier-du-neant.profile.v1',profileSentinel='synthetic-profile-untouched';const mem=new Map([[AI_REPLAY_STORAGE_KEY,oldRaw],[profileKey,profileSentinel]]),written=[];
const archives=createAiReplayStore({getItem:k=>mem.get(k)??null,setItem:(k,v)=>{written.push(k);mem.set(k,String(v));},removeItem:k=>{written.push(k);mem.delete(k);}});
const listedOld=archives.safeList();assert.equal(listedOld.ok,true);assert.equal(listedOld.incompatibleCount,4);assert.deepEqual(listedOld.matches,oldMatches);
for(const c of last.cases){
 for(const snap of [c.initial,c.final]){assert.deepEqual(JSON.parse(snap.canonical).slice(0,3),['echiquier.private-state',1,'0.14.1']);assert.equal(sha256Hex(snap.canonical),snap.digest);assert.throws(()=>decodeCanonical(snap.canonical),/Unsupported private snapshot version/);}
 await assert.rejects(replayJournal(c.initial.canonical,c.entries),/Unsupported private snapshot version/);await assert.rejects(replayJournal(freshEncoded,c.entries),/Unsupported journal version/);assert.ok(c.entries.every(e=>e.engineVersion==='0.14.1'&&e.version===1));
 assert.equal(c.match.engineVersion,'0.14.1');assert.equal(isReplayCompatible(c.match),false);assert.deepEqual(JSON.parse(archives.exportMatchJson(c.match.matchId)),c.match);
 const refused=verifyAiReplay(c.match);assert.equal(refused.ok,false);assert.equal(refused.checkedActions,0);assert.equal(refused.anomaly.code,'UNSUPPORTED_VERSION');
 const relabelled=structuredClone(c.match);relabelled.engineVersion=ENGINE_REVISION;const fake=verifyAiReplay(relabelled);assert.equal(fake.ok,false);assert.equal(fake.checkedActions,0);assert.equal(fake.anomaly.code,'INITIAL_STATE_MISMATCH','changing version label cannot validate stored old hashes');
 assert.equal(archives.saveMatch(c.match).ok,false);
}
assert.deepEqual(JSON.parse(archives.exportAllJson(now)).matches,oldMatches);assert.equal(mem.get(AI_REPLAY_STORAGE_KEY),oldRaw);assert.equal(mem.get(profileKey),profileSentinel);assert.deepEqual(written,[],'listing/export/refusal preserve historical bytes and profile');assert.equal(verifyAiReplayBundle(last.aiBundle).anomaly.code,'UNSUPPORTED_VERSION');
console.log('PASS 0.14.1 Ember/Ash/Nidus old canonical, action and AI journals explicitly refused by 0.14.7, no bytes or profile written');
// Record new matches under current rules, preserving old objects in the same store.
const freshMatches=[];
for(const c of last.cases){const init=c.match.initial;let game=E.newGame(init.frames.w,init.frames.b,init.customFen?init.fen:undefined,{rapid:init.rapid,seed:init.rngSeed,kitLevels:init.kitLevels});const initial=encodeCanonical(game),actions=[],session=createAiReplaySession({game,mode:'cpu',track:'discovery',customFen:init.customFen,store:archives,now,matchId:'fixture-0143-'+c.id});
 for(const prev of c.entries){const result=await applyIntent(game,{seat:game.chess.turn(),expectedSeq:actions.length,actionId:'new-0143-'+actions.length,intent:prev.intent});assert.ok(result.ok,c.id+' '+result.code);game=result.state;actions.push(result.entry);assert.equal(result.entry.engineVersion,ENGINE_REVISION);assert.equal(session.recordCommittedAction(game,{seat:result.entry.seat,intent:result.entry.intent}).ok,true);}
 session.markInterrupted();const match=session.getMatch();assert.equal(match.engineVersion,ENGINE_REVISION);assert.equal(verifyAiReplay(match).ok,true);assert.equal(verifyAiReplay(match).checkedActions,c.entries.length);assert.equal(encodeCanonical(await replayJournal(initial,actions)),encodeCanonical(game));freshMatches.push(match);
}
const mixedLast=JSON.parse(archives.exportAllJson(now));assert.equal(mixedLast.engineVersion,ENGINE_REVISION);assert.equal(mixedLast.matchCount,7);assert.equal(archives.safeList().incompatibleCount,4);
for(const old of oldMatches)assert.deepEqual(mixedLast.matches.find(m=>m.matchId===old.matchId),old);const mixedVerdict=verifyAiReplayBundle(mixedLast);assert.equal(mixedVerdict.verifiedCount,3);assert.equal(mixedVerdict.totalCount,7);for(const old of oldMatches){const result=mixedVerdict.results.find(r=>r.matchId===old.matchId);assert.equal(result.anomaly.code,'UNSUPPORTED_VERSION');assert.equal(result.checkedActions,0);}
const replayCollision=structuredClone(freshMatches[0]);replayCollision.matchId=last.cases[0].match.matchId;assert.equal(archives.saveMatch(replayCollision).ok,false);assert.deepEqual(JSON.parse(archives.exportMatchJson(last.cases[0].match.matchId)),last.cases[0].match);assert.equal(mem.get(profileKey),profileSentinel);assert.ok(written.every(k=>k===AI_REPLAY_STORAGE_KEY));assert.equal(JSON.stringify(last),lastBytes);
console.log('PASS mixed 0.14.0/0.14.1/0.14.7 local archives coexist; only current entries verified, profile untouched, collision refused');