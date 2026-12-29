import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {newGame,playMove,playSpell,spellActions,normalMoves,cpuChoice,outcome} from '../public/echiquier/engine.mjs';
import {stateDigest} from '../public/echiquier/match-codec.mjs';
import {PROFILE_KEY,freshProfile} from '../public/echiquier/progression.mjs';
import {
  AI_REPLAY_SCHEMA,
  AI_REPLAY_BUNDLE_SCHEMA,
  AI_REPLAY_VERSION,
  AI_REPLAY_ENGINE_VERSION,
  sha256Hex,
  canonicalStateHash,
  verifyAiReplay,
  verifyAiReplayBundle
} from '../public/echiquier/ai-replay-verifier.mjs';
import {
  AI_REPLAY_STORAGE_KEY,
  DEFAULT_MAX_MATCHES,
  DEFAULT_MAX_BYTES,
  createAiReplayStore,
  createAiReplaySession
} from '../public/echiquier/ai-replay.mjs';

function memStorage(){
  const db=new Map();
  return {
    db,
    getItem:k=>db.has(k)?db.get(k):null,
    setItem:(k,v)=>{db.set(k,String(v));},
    removeItem:k=>{db.delete(k);}
  };
}

function commit(game,session,intent){
  const seat=game.chess.turn();
  const ok=intent.kind==='move'
    ? playMove(game,intent.from,intent.to,intent.promotion)
    : playSpell(game,intent.spellId,intent.from,intent.to);
  if(!ok)return false;
  session?.recordCommittedAction(game,{seat,intent});
  return true;
}

// 1. SHA-256 parity with Node crypto and match-codec stateDigest
{
  for(const sample of ['','abc','échiquier du néant 0.14.0','a'.repeat(1000)]){
    const expected=crypto.createHash('sha256').update(sample,'utf8').digest('hex');
    assert.equal(sha256Hex(sample),expected);
  }
  const g=newGame('mag','volt',undefined,{seed:42});
  assert.equal(canonicalStateHash(g),await stateDigest(g));
  console.log('PASS sha256Hex and canonicalStateHash parity');
}

// 2. Local duel and PvP modes are strictly excluded; progression profile untouched
{
  const storage=memStorage();
  const initialProfile=JSON.stringify(freshProfile());
  storage.setItem(PROFILE_KEY,initialProfile);
  const store=createAiReplayStore(storage);
  const gLocal=newGame('mag','volt',undefined,{seed:7});
  assert.equal(createAiReplaySession({game:gLocal,mode:'local',track:'discovery',store}),null);
  assert.equal(createAiReplaySession({game:gLocal,mode:'pvp',track:'discovery',store}),null);
  assert.equal(createAiReplaySession({game:gLocal,mode:'private',track:'discovery',store}),null);
  assert.equal(storage.getItem(AI_REPLAY_STORAGE_KEY),null);
  assert.equal(storage.getItem(PROFILE_KEY),initialProfile);
  assert.equal(store.saveMatch({schema:AI_REPLAY_SCHEMA,schemaVersion:1,mode:'local'}).ok,false);
  console.log('PASS local/PvP exclusion and profile isolation');
}

// 3. AI match in Discovery (human + CPU, checkmate terminal) + uncommitted action ignored
{
  const storage=memStorage();
  const store=createAiReplayStore(storage);
  const g=newGame('mag','volt',undefined,{seed:12});
  const session=createAiReplaySession({game:g,mode:'cpu',track:'discovery',store});
  assert.ok(session);
  // Attempt an illegal move first: must NOT be recorded
  assert.equal(commit(g,session,{kind:'move',from:'e2',to:'e5'}),false);
  assert.equal(session.getMatch().actions.length,0);
  assert.equal(storage.getItem(AI_REPLAY_STORAGE_KEY),null);

  // Fool's mate (w=human, b=cpu)
  for(const [from,to] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']]){
    assert.equal(commit(g,session,{kind:'move',from,to}),true);
  }
  const match=session.getMatch();
  assert.equal(match.schema,AI_REPLAY_SCHEMA);
  assert.equal(match.schemaVersion,AI_REPLAY_VERSION);
  assert.equal(match.engineVersion,AI_REPLAY_ENGINE_VERSION);
  assert.equal(match.mode,'cpu');
  assert.equal(match.track,'discovery');
  assert.equal(match.status,'finished');
  assert.equal(match.result.kind,'engine');
  assert.equal(match.result.winner,'b');
  assert.equal(match.actions.length,4);
  assert.deepEqual(match.actions.map(a=>a.actor),['human','cpu','human','cpu']);
  const verdict=verifyAiReplay(match);
  assert.equal(verdict.ok,true,JSON.stringify(verdict));
  assert.equal(verdict.verificationScope,'same-engine-replay');
  assert.equal(verdict.checkedActions,4);
  assert.equal(verdict.finalOutcome.winner,'b');
  assert.equal(verdict.anomaly,null);
  console.log('PASS Discovery AI match checkmate, uncommitted ignored, pure verifier green');
}

// 4. Progression AI match (kitLevels locked, real CPU replies, abandon & interrupted & negotiated draw)
{
  const storage=memStorage();
  const store=createAiReplayStore(storage);
  const g=newGame('mag','volt',undefined,{rapid:false,seed:99,kitLevels:{w:1,b:1}});
  const session=createAiReplaySession({game:g,mode:'cpu',track:'progression',store});
  // Locked tier-2 spell polarize must fail and not be logged
  assert.equal(commit(g,session,{kind:'spell',spellId:'polarize',from:'d1',to:'c1'}),false);
  assert.equal(commit(g,session,{kind:'move',from:'e2',to:'e4'}),true);
  // Real CPU move
  const cpu=cpuChoice(g);
  assert.ok(cpu);
  const cpuIntent=cpu.type==='spell'
    ? {kind:'spell',spellId:cpu.id,from:cpu.from,to:cpu.to}
    : {kind:'move',from:cpu.from,to:cpu.to,...(cpu.promotion?{promotion:cpu.promotion}:{})};
  assert.equal(commit(g,session,cpuIntent),true);
  session.markInterrupted();
  const interrupted=session.getMatch();
  assert.equal(interrupted.status,'interrupted');
  assert.equal(interrupted.result,null);
  assert.deepEqual(interrupted.initial.kitLevels,{w:1,b:1});
  assert.equal(interrupted.initial.rapid,false);
  // No profile or identity fields
  const raw=JSON.stringify(interrupted);
  for(const forbidden of ['balance','vestiges','ledger','contracts','purchases','pseudo','email','fingerprint'])assert.ok(!raw.includes(forbidden));
  const vInt=verifyAiReplay(interrupted);
  assert.equal(vInt.ok,true,JSON.stringify(vInt));
  assert.equal(vInt.finalStatus,'interrupted');

  // Voluntary abandon
  const gAb=newGame('excalibur','mag',undefined,{rapid:false,seed:101,kitLevels:{w:1,b:1}});
  const sAb=createAiReplaySession({game:gAb,mode:'cpu',track:'progression',store});
  assert.equal(commit(gAb,sAb,{kind:'move',from:'d2',to:'d4'}),true);
  sAb.finishVoluntary('abandon',{type:'win',winner:'b',reason:'Abandon'});
  const vAb=verifyAiReplay(sAb.getMatch());
  assert.equal(vAb.ok,true,JSON.stringify(vAb));
  assert.equal(vAb.finalStatus,'abandoned');

  // Negotiated draw after 8 full rounds with even material (cpuAcceptsDraw === true)
  const gDraw=newGame('mag','volt',undefined,{rapid:false,seed:55,kitLevels:{w:3,b:3}});
  const sDraw=createAiReplaySession({game:gDraw,mode:'cpu',track:'discovery',store});
  const loop=[
    ['g1','f3'],['g8','f6'],['f3','g1'],['f6','g8'],
    ['b1','c3'],['b8','c6'],['c3','b1'],['c6','b8'],
    ['a2','a3'],['a7','a6'],['h2','h3'],['h7','h6'],
    ['g1','f3'],['g8','f6'],['f3','g1'],['f6','g8']
  ];
  for(const [from,to] of loop)assert.equal(commit(gDraw,sDraw,{kind:'move',from,to}),true);
  assert.equal(gDraw.turns.w,8);assert.equal(gDraw.turns.b,8);
  sDraw.finishVoluntary('draw_agreed',{type:'draw',reason:'Accord mutuel'});
  const drawMatch=sDraw.getMatch();
  assert.equal(verifyAiReplay(drawMatch).ok,true);

  // Tampered negotiated draw before 8 rounds must be rejected by verifier
  const badDraw=structuredClone(interrupted);
  badDraw.status='finished';
  badDraw.result={kind:'draw_agreed',type:'draw',reason:'Accord mutuel'};
  const vBadDraw=verifyAiReplay(badDraw);
  assert.equal(vBadDraw.ok,false);
  assert.equal(vBadDraw.anomaly.code,'DRAW_POLICY_MISMATCH');
  console.log('PASS Progression kit locks, interrupted, abandon, negotiated draw and draw-policy rejection');
}

// 5. Bonus actions, special spells, promotions, anomalies & Koumei deterministic replay
{
  const store=createAiReplayStore(memStorage());

  // 5a. Ember bonus fireball (free action keeps turn and ply)
  const gEmber=newGame('ember','volt',undefined,{rapid:true,seed:17});
  const sEmber=createAiReplaySession({game:gEmber,mode:'cpu',track:'discovery',store});
  for(const intent of [
    {kind:'spell',spellId:'immolate',from:'a2',to:'a2'},
    {kind:'move',from:'a7',to:'a6'},
    {kind:'spell',spellId:'immolate',from:'b2',to:'b2'},
    {kind:'move',from:'b7',to:'b6'},
    {kind:'spell',spellId:'immolate',from:'c2',to:'c2'},
    {kind:'move',from:'c7',to:'c6'},
    {kind:'spell',spellId:'fireball',from:'e4',to:'e4'}, // bonus!
    {kind:'move',from:'e2',to:'e3'} // same seat 'w'
  ])assert.equal(commit(gEmber,sEmber,intent),true);
  const mEmber=sEmber.getMatch();
  assert.equal(mEmber.actions[6].bonus,true);
  assert.equal(mEmber.actions[6].seat,'w');
  assert.equal(mEmber.actions[7].seat,'w');
  assert.equal(mEmber.actions[6].ply,6);
  assert.equal(mEmber.actions[7].ply,7);
  assert.equal(verifyAiReplay(mEmber).ok,true);

  // 5b. Follie sketch (mode anchor) + pleinair + free balloonPop (global anchor)
  const fFen='4k3/8/3n4/8/3R4/8/8/K7 w - - 0 1';
  const gFollie=newGame('follie','volt',fFen,{rapid:true,seed:19});
  const sFollie=createAiReplaySession({game:gFollie,mode:'cpu',track:'discovery',customFen:true,store});
  for(const intent of [
    {kind:'spell',spellId:'sketch',from:'mode:spring',to:'c6'},
    {kind:'move',from:'e8',to:'f8'},
    {kind:'spell',spellId:'pleinair',from:'d6',to:'d6'},
    {kind:'move',from:'f8',to:'e8'},
    {kind:'spell',spellId:'balloonPop',from:'global',to:'global'},
    {kind:'move',from:'a1',to:'b1'}
  ])assert.equal(commit(gFollie,sFollie,intent),true);
  assert.equal(sFollie.getMatch().actions[4].bonus,true);
  assert.equal(verifyAiReplay(sFollie.getMatch()).ok,true);

  // 5c. Grendel feast + regurgitate (belly anchor)
  const gGrendel=newGame('grendel','volt','4k3/8/8/3n4/3R4/8/8/K7 w - - 0 1',{rapid:true,seed:23});
  const sGrendel=createAiReplaySession({game:gGrendel,mode:'cpu',track:'discovery',customFen:true,store});
  assert.equal(commit(gGrendel,sGrendel,{kind:'spell',spellId:'feast',from:'d4',to:'d5'}),true);
  assert.equal(commit(gGrendel,sGrendel,{kind:'move',from:'e8',to:'f8'}),true);
  const reg=spellActions(gGrendel,'regurgitate')[0];
  assert.ok(reg);
  assert.equal(commit(gGrendel,sGrendel,{kind:'spell',spellId:'regurgitate',from:reg.from,to:reg.to}),true);
  assert.equal(verifyAiReplay(sGrendel.getMatch()).ok,true);

  // 5d. Koumei deterministic dice + challenge + decree
  const gKoumei=newGame('koumei','volt',undefined,{rapid:true,seed:12345679});
  const sKoumei=createAiReplaySession({game:gKoumei,mode:'cpu',track:'discovery',store});
  assert.equal(commit(gKoumei,sKoumei,{kind:'spell',spellId:'omikuji',from:'e2',to:'e2'}),true);
  assert.equal(commit(gKoumei,sKoumei,{kind:'move',from:'a7',to:'a6'}),true);
  assert.equal(commit(gKoumei,sKoumei,{kind:'spell',spellId:'kumihimo',from:'a3',to:'c3'}),true);
  const mKoumei=sKoumei.getMatch();
  assert.equal(mKoumei.actions[0].dice.length,3);
  assert.equal(mKoumei.actions[0].rollIndex,1);
  assert.equal(mKoumei.actions[2].dice.length,3);
  assert.equal(mKoumei.actions[2].rollIndex,2);
  assert.equal(verifyAiReplay(mKoumei).ok,true);

  // 5e. Explicit promotion
  const gPromo=newGame('mag','volt','7k/P7/8/8/8/8/8/4K3 w - - 0 1',{rapid:false,seed:31});
  const sPromo=createAiReplaySession({game:gPromo,mode:'cpu',track:'discovery',customFen:true,store});
  assert.equal(commit(gPromo,sPromo,{kind:'move',from:'a7',to:'a8',promotion:'n'}),true);
  assert.equal(verifyAiReplay(sPromo.getMatch()).ok,true);

  console.log('PASS bonus spells, Follie, Grendel, Koumei dice, and explicit promotion replay');
}

// 6. Invalidities and explicit anomaly reporting with exact move index
{
  const g=newGame('mag','volt',undefined,{seed:12});
  const s=createAiReplaySession({game:g,mode:'cpu',track:'discovery'});
  for(const [from,to] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']]){
    assert.equal(commit(g,s,{kind:'move',from,to}),true);
  }
  const base=s.getMatch();

  // 6a. Illegal move at index 2 (seq 3)
  const illegal=structuredClone(base);
  illegal.actions[2].intent={kind:'move',from:'g2',to:'g6'};
  const rIllegal=verifyAiReplay(illegal);
  assert.equal(rIllegal.ok,false);
  assert.equal(rIllegal.anomaly.code,'ILLEGAL_ACTION');
  assert.equal(rIllegal.anomaly.actionIndex,2);
  assert.equal(rIllegal.anomaly.seq,3);

  // 6b. Wrong seat at index 1 (seq 2)
  const wrongSeat=structuredClone(base);
  wrongSeat.actions[1].seat='w';
  const rSeat=verifyAiReplay(wrongSeat);
  assert.equal(rSeat.ok,false);
  assert.equal(rSeat.anomaly.code,'WRONG_SEAT');
  assert.equal(rSeat.anomaly.actionIndex,1);

  // 6c. Sequence gap at index 2
  const badSeq=structuredClone(base);
  badSeq.actions[2].seq=9;
  const rSeq=verifyAiReplay(badSeq);
  assert.equal(rSeq.ok,false);
  assert.equal(rSeq.anomaly.code,'INVALID_SEQ');
  assert.equal(rSeq.anomaly.actionIndex,2);

  // 6d. State hash tampering (divergence detection) at index 1
  const badHash=structuredClone(base);
  badHash.actions[1].stateHash='0'.repeat(64);
  const rHash=verifyAiReplay(badHash);
  assert.equal(rHash.ok,false);
  assert.equal(rHash.anomaly.code,'STATE_HASH_MISMATCH');
  assert.equal(rHash.anomaly.actionIndex,1);
  assert.equal(rHash.anomaly.seq,2);

  // 6e. Transition mismatch (FEN altered) at index 0
  const badFen=structuredClone(base);
  badFen.actions[0].fen=base.initial.fen;
  const rFen=verifyAiReplay(badFen);
  assert.equal(rFen.ok,false);
  assert.equal(rFen.anomaly.code,'TRANSITION_MISMATCH');
  assert.equal(rFen.anomaly.actionIndex,0);

  // 6f. Action after terminal checkmate at index 4 (seq 5)
  const postMate=structuredClone(base);
  postMate.actions.push({
    seq:5,seat:'w',actor:'human',intent:{kind:'move',from:'a2',to:'a3'},
    bonus:false,ply:5,turns:{w:3,b:2},fen:base.actions[3].fen,rollIndex:0,stateHash:'0'.repeat(64)
  });
  const rPost=verifyAiReplay(postMate);
  assert.equal(rPost.ok,false);
  assert.equal(rPost.anomaly.code,'TERMINAL_BEFORE_END');
  assert.equal(rPost.anomaly.actionIndex,4);

  // 6g. Superfluous promotion on non-promotion move
  const extraPromo=structuredClone(base);
  extraPromo.actions[0].intent={kind:'move',from:'f2',to:'f3',promotion:'q'};
  const rPromo=verifyAiReplay(extraPromo);
  assert.equal(rPromo.ok,false);
  assert.equal(rPromo.anomaly.code,'ILLEGAL_ACTION');
  assert.equal(rPromo.anomaly.actionIndex,0);

  // 6h. Tampered initial seed
  const badSeed=structuredClone(base);
  badSeed.initial.rngSeed=999999;
  const rSeed=verifyAiReplay(badSeed);
  assert.equal(rSeed.ok,false);
  assert.equal(rSeed.anomaly.code,'INITIAL_STATE_MISMATCH');
  assert.equal(rSeed.anomaly.actionIndex,null);

  // 6i. Wrong terminal claim (claiming white won when black mated)
  const badOutcome=structuredClone(base);
  badOutcome.result={kind:'engine',type:'win',winner:'w',reason:'Échec et mat'};
  const rOut=verifyAiReplay(badOutcome);
  assert.equal(rOut.ok,false);
  assert.equal(rOut.anomaly.code,'TERMINAL_STATE_MISMATCH');

  // 6j. Non-AI mode rejected
  const nonAi=structuredClone(base);
  nonAi.mode='local';
  const rNonAi=verifyAiReplay(nonAi);
  assert.equal(rNonAi.ok,false);
  assert.equal(rNonAi.anomaly.code,'NON_AI_MATCH');

  // 6k. Unsupported version rejected
  const badVer=structuredClone(base);
  badVer.schemaVersion=99;
  const rVer=verifyAiReplay(badVer);
  assert.equal(rVer.ok,false);
  assert.equal(rVer.anomaly.code,'UNSUPPORTED_VERSION');

  // 6l. Forbidden PII / profile field rejected
  const withPii=structuredClone(base);
  withPii.pseudo='TennoPlayer';
  const rPii=verifyAiReplay(withPii);
  assert.equal(rPii.ok,false);
  assert.equal(rPii.anomaly.code,'PRIVACY_FIELD_FORBIDDEN');

  console.log('PASS all invalidity checks with explicit anomaly codes and exact move index');
}

// 7. Bounded storage retention (match count, byte limit, quota recovery, corruption, delete, clear, export)
{
  assert.equal(DEFAULT_MAX_MATCHES,20);
  assert.ok(DEFAULT_MAX_BYTES>0&&DEFAULT_MAX_BYTES<=1024*1024);

  const storage=memStorage();
  const store=createAiReplayStore(storage,{maxMatches:3,maxBytes:256*1024});
  const ids=[];
  for(let i=0;i<5;i++){
    const g=newGame('mag','volt',undefined,{seed:100+i});
    const s=createAiReplaySession({game:g,mode:'cpu',track:'discovery',store,matchId:`match-${i}`});
    assert.equal(commit(g,s,{kind:'move',from:'e2',to:'e4'}),true);
    ids.push(s.getMatch().matchId);
  }
  const listed=store.read().matches;
  assert.equal(listed.length,3);
  // Newest 3 retained, oldest 2 evicted
  assert.deepEqual(listed.map(m=>m.matchId),['match-4','match-3','match-2']);

  // Export single match & export bundle
  const oneJson=store.exportMatchJson('match-4');
  assert.equal(verifyAiReplay(JSON.parse(oneJson)).ok,true);
  const bundleJson=store.exportAllJson();
  const bundle=JSON.parse(bundleJson);
  assert.equal(bundle.schema,AI_REPLAY_BUNDLE_SCHEMA);
  assert.equal(bundle.matchCount,3);
  const bundleVerdict=verifyAiReplayBundle(bundle);
  assert.equal(bundleVerdict.ok,true);
  assert.equal(bundleVerdict.verifiedCount,3);

  // Local delete single match & clear all
  assert.equal(store.deleteMatch('match-3').ok,true);
  assert.deepEqual(store.read().matches.map(m=>m.matchId),['match-4','match-2']);
  assert.equal(store.clear().ok,true);
  assert.equal(store.read().matches.length,0);

  // Byte limit eviction
  const byteStorage=memStorage();
  const oneSampleGame=newGame('mag','volt',undefined,{seed:1});
  const oneSampleSession=createAiReplaySession({game:oneSampleGame,mode:'cpu',track:'discovery'});
  assert.equal(commit(oneSampleGame,oneSampleSession,{kind:'move',from:'e2',to:'e4'}),true);
  const singleSize=new TextEncoder().encode(JSON.stringify(oneSampleSession.getMatch())).length;
  const tightStore=createAiReplayStore(byteStorage,{maxMatches:20,maxBytes:Math.floor(singleSize*2.4)});
  for(let i=0;i<4;i++){
    const g=newGame('mag','volt',undefined,{seed:200+i});
    const s=createAiReplaySession({game:g,mode:'cpu',track:'discovery',store:tightStore,matchId:`byte-${i}`});
    assert.equal(commit(g,s,{kind:'move',from:'e2',to:'e4'}),true);
  }
  const kept=tightStore.read().matches;
  assert.ok(kept.length<=2&&kept.length>=1);
  assert.equal(kept[0].matchId,'byte-3');

  // QuotaExceeded recovery: evicts oldest until write succeeds
  const quotaDb=new Map();
  const quotaLimit=Math.floor(singleSize*2.2);
  const quotaStorage={
    getItem:k=>quotaDb.has(k)?quotaDb.get(k):null,
    setItem:(k,v)=>{if(new TextEncoder().encode(v).length>quotaLimit)throw new Error('QuotaExceededError');quotaDb.set(k,v);},
    removeItem:k=>quotaDb.delete(k)
  };
  const qStore=createAiReplayStore(quotaStorage,{maxMatches:20,maxBytes:512*1024});
  for(let i=0;i<3;i++){
    const g=newGame('mag','volt',undefined,{seed:300+i});
    const s=createAiReplaySession({game:g,mode:'cpu',track:'discovery',store:qStore,matchId:`q-${i}`});
    assert.equal(commit(g,s,{kind:'move',from:'e2',to:'e4'}),true);
  }
  assert.ok(qStore.read().matches.length<=2);
  assert.equal(qStore.read().matches[0].matchId,'q-2');

  // Corrupted storage does not crash or silently overwrite raw value
  const badStorage=memStorage();
  badStorage.setItem(AI_REPLAY_STORAGE_KEY,'{corrupt-json');
  const badStore=createAiReplayStore(badStorage);
  assert.throws(()=>badStore.read(),/illisible/i);
  const safeList=badStore.safeList();
  assert.equal(safeList.ok,false);
  assert.equal(badStorage.getItem(AI_REPLAY_STORAGE_KEY),'{corrupt-json');

  // CLI verifier test on exported JSON files (valid and tampered)
  const tmpDir=await fs.mkdtemp(path.join(os.tmpdir(),'echiquier-ai-replay-'));
  try{
    const validFile=path.join(tmpDir,'bundle.json');
    await fs.writeFile(validFile,bundleJson,'utf8');
    const okRun=spawnSync(process.execPath,['tools/verify-ai-replay.mjs',validFile],{encoding:'utf8'});
    assert.equal(okRun.status,0,okRun.stderr);
    assert.match(okRun.stdout,/OK/i);

    const badObj=JSON.parse(oneJson);
    badObj.actions[0].intent={kind:'move',from:'e2',to:'e6'};
    const badFile=path.join(tmpDir,'tampered.json');
    await fs.writeFile(badFile,JSON.stringify(badObj),'utf8');
    const failRun=spawnSync(process.execPath,['tools/verify-ai-replay.mjs',badFile],{encoding:'utf8'});
    assert.equal(failRun.status,1);
    assert.match(failRun.stdout+failRun.stderr,/ILLEGAL_ACTION/);
  }finally{
    await fs.rm(tmpDir,{recursive:true,force:true});
  }

  console.log('PASS bounded retention, byte limit, quota eviction, corruption safety, delete/clear, export and CLI verifier');
}

// 8. Additional coverage: Chroma thornstep bonus, Zephyr wrap, Nidus rank-6 mutation, Koumei decree, and zero-network static guard
{
  const store=createAiReplayStore(memStorage());

  // Chroma thornstep bonus (en passant + free bonus)
  const gChroma=newGame('chroma','volt',undefined,{seed:9,kitLevels:{w:3,b:3}});
  const sChroma=createAiReplaySession({game:gChroma,mode:'cpu',track:'discovery',store});
  const chromaSteps=[
    {kind:'move',from:'e2',to:'e4'},{kind:'move',from:'e7',to:'e6'},
    {kind:'move',from:'e4',to:'e5'},{kind:'move',from:'b8',to:'c6'},
    {kind:'move',from:'g1',to:'f3'},{kind:'move',from:'a7',to:'a6'},
    {kind:'move',from:'b1',to:'c3'},{kind:'move',from:'h7',to:'h6'},
    {kind:'spell',spellId:'thorns',from:'e5',to:'e5'},{kind:'move',from:'d7',to:'d5'},
    {kind:'spell',spellId:'thornstep',from:'e5',to:'d6'}
  ];
  for(const intent of chromaSteps)assert.equal(commit(gChroma,sChroma,intent),true);
  assert.equal(sChroma.getMatch().actions.at(-1).bonus,true);
  assert.equal(verifyAiReplay(sChroma.getMatch()).ok,true);

  // Zephyr cylinder wrap across a/h seam
  const gZephyr=newGame('zephyr','mag','4k3/8/8/8/RP5p/8/8/4K3 w - - 0 1',{rapid:true,seed:13});
  const sZephyr=createAiReplaySession({game:gZephyr,mode:'cpu',track:'discovery',customFen:true,store});
  assert.equal(commit(gZephyr,sZephyr,{kind:'move',from:'a4',to:'h4'}),true);
  assert.equal(verifyAiReplay(sZephyr.getMatch()).ok,true);

  // Nidus rank-6 mutation ('n' and 'p')
  const gNidus=newGame('nidus','volt','4k3/8/8/P7/8/8/8/4K3 w - - 0 1',{rapid:true,seed:14});
  const sNidus=createAiReplaySession({game:gNidus,mode:'cpu',track:'discovery',customFen:true,store});
  assert.equal(commit(gNidus,sNidus,{kind:'move',from:'a5',to:'a6',promotion:'p'}),true);
  assert.equal(verifyAiReplay(sNidus.getMatch()).ok,true);

  // Koumei omikuji + completing a challenge ('minor': capture by knight/bishop) to trigger decree recording & verification
  const gKDec=newGame('koumei','volt','4k3/8/8/4p3/8/3N4/8/4K3 w - - 0 1',{rapid:true,seed:12345679});
  const sKDec=createAiReplaySession({game:gKDec,mode:'cpu',track:'discovery',customFen:true,store});
  assert.equal(commit(gKDec,sKDec,{kind:'spell',spellId:'omikuji',from:'d3',to:'d3'}),true);
  assert.equal(gKDec.team.w.challenge?.id,'minor');
  assert.equal(commit(gKDec,sKDec,{kind:'move',from:'e8',to:'f8'}),true);
  assert.equal(commit(gKDec,sKDec,{kind:'move',from:'d3',to:'e5'}),true);
  assert.ok(sKDec.getMatch().actions[2].decree,'Expected Koumei decree on challenge completion');
  assert.equal(verifyAiReplay(sKDec.getMatch()).ok,true);

  // Multi-turn simulated human-vs-CPU match using cpuChoice for black (12 plies)
  const gSim=newGame('mag','excalibur',undefined,{rapid:false,seed:777,kitLevels:{w:3,b:3}});
  const sSim=createAiReplaySession({game:gSim,mode:'cpu',track:'discovery',store});
  for(let step=0;step<12&&!outcome(gSim);step++){
    const pick=cpuChoice(gSim);
    assert.ok(pick);
    const intent=pick.type==='spell'
      ? {kind:'spell',spellId:pick.id,from:pick.from,to:pick.to}
      : {kind:'move',from:pick.from,to:pick.to,...(pick.promotion?{promotion:pick.promotion}:{})};
    assert.equal(commit(gSim,sSim,intent),true);
  }
  if(!outcome(gSim))sSim.markInterrupted();
  assert.equal(verifyAiReplay(sSim.getMatch()).ok,true);

  // Zero-network static guard on all new AI replay modules
  for(const rel of ['public/echiquier/ai-replay.mjs','public/echiquier/ai-replay-verifier.mjs','public/echiquier/ai-replay-ui.mjs','tools/verify-ai-replay.mjs']){
    const src=await fs.readFile(rel,'utf8');
    assert.doesNotMatch(src,/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource)\b/,`Network API forbidden in ${rel}`);
  }

  // UI & wiring static integrity checks (DOM-free)
  const html=await fs.readFile('public/echiquier/index.html','utf8');
  for(const id of ['aiReplayPanel','aiReplaySummary','aiReplayExportAll','aiReplayClear','aiReplayNotice','aiReplayList','aiReplayBar','aiReplayBarStatus','aiReplayVerifyCurrent','aiReplayExportCurrent']){
    assert.ok(html.includes(`id="${id}"`),`Missing UI element #${id} in index.html`);
  }
  const gameSrc=await fs.readFile('public/echiquier/game.mjs','utf8');
  // Every playMove/playSpell call in game.mjs must go through commitMove/commitSpell (1 import + 1 call inside helper each)
  assert.equal((gameSrc.match(/\bplayMove\(/g)||[]).length,1,'All playMove calls in game.mjs must pass through commitMove');
  assert.equal((gameSrc.match(/\bplaySpell\(/g)||[]).length,1,'All playSpell calls in game.mjs must pass through commitSpell');
  // Syntax check of ai-replay-ui.mjs via node --check
  const syntax=spawnSync(process.execPath,['--check','public/echiquier/ai-replay-ui.mjs'],{encoding:'utf8'});
  assert.equal(syntax.status,0,syntax.stderr);

  console.log('PASS Chroma bonus, Zephyr wrap, Nidus mutation, Koumei decree, multi-turn CPU sim, UI wiring and zero-network guard');
}

// 9. Counter-review regressions: corrupt store entries (matches:[null] etc.), bfcache pagehide/pageshow resume, and browser test readiness guard
{
  // 9a. Valid envelope with corrupt match entries must fail closed without overwriting localStorage
  const corruptPayloads=[
    JSON.stringify({schema:'echiquier.ai-replay.store',schemaVersion:1,matches:[null]}),
    JSON.stringify({schema:'echiquier.ai-replay.store',schemaVersion:1,matches:[{}]}),
    JSON.stringify({schema:'echiquier.ai-replay.store',schemaVersion:1,matches:['not-an-object']}),
    JSON.stringify({schema:'echiquier.ai-replay.store',schemaVersion:1,matches:[{schema:AI_REPLAY_SCHEMA,schemaVersion:1,mode:'cpu',matchId:'bad-init',track:'discovery',status:'in_progress',initial:null,actions:[],updatedAt:'2026-12-28T14:00:00.000Z'}]}),
    JSON.stringify({schema:'echiquier.ai-replay.store',schemaVersion:1,matches:[{schema:AI_REPLAY_SCHEMA,schemaVersion:1,mode:'local',matchId:'non-cpu',track:'discovery',status:'in_progress',initial:{frames:{w:'mag',b:'volt'}},actions:[],updatedAt:'2026-12-28T14:00:00.000Z'}]})
  ];
  for(const raw of corruptPayloads){
    const st=memStorage();
    st.setItem(AI_REPLAY_STORAGE_KEY,raw);
    const store=createAiReplayStore(st);
    assert.throws(()=>store.read(),/illisible/i,`Expected corrupt rejection for ${raw}`);
    const listed=store.safeList();
    assert.equal(listed.ok,false);
    assert.equal(listed.code,'AI_REPLAY_CORRUPT');
    assert.deepEqual(listed.matches,[]);
    // Attempt to save a valid match must fail cleanly and NOT overwrite corrupt storage
    const g=newGame('mag','volt',undefined,{seed:401});
    const s=createAiReplaySession({game:g,mode:'cpu',track:'discovery',store});
    assert.equal(commit(g,s,{kind:'move',from:'e2',to:'e4'}),true);
    assert.ok(s.lastStorageError().length>0);
    assert.equal(st.getItem(AI_REPLAY_STORAGE_KEY),raw,'Corrupt raw data must remain intact until explicit clear');
    // Explicit clear recovers cleanly
    assert.equal(store.clear().ok,true);
    assert.equal(store.safeList().ok,true);
  }

  // Structurally plausible match with a malformed result must never reach UI string coercion.
  const malformedResultStorage=memStorage();
  const malformedResultStore=createAiReplayStore(malformedResultStorage);
  const malformedResultGame=newGame('mag','volt',undefined,{seed:402});
  const malformedResultSession=createAiReplaySession({game:malformedResultGame,mode:'cpu',track:'discovery',store:malformedResultStore});
  assert.equal(commit(malformedResultGame,malformedResultSession,{kind:'move',from:'e2',to:'e4'}),true);
  const malformedResultEnvelope=malformedResultStore.read();
  malformedResultEnvelope.matches[0].status='finished';
  malformedResultEnvelope.matches[0].result={kind:'engine',type:'win',winner:'b',reason:{toString:null,valueOf:null}};
  const malformedResultRaw=JSON.stringify(malformedResultEnvelope);
  malformedResultStorage.setItem(AI_REPLAY_STORAGE_KEY,malformedResultRaw);
  assert.equal(malformedResultStore.safeList().code,'AI_REPLAY_CORRUPT');
  assert.equal(malformedResultStorage.getItem(AI_REPLAY_STORAGE_KEY),malformedResultRaw);

  // 9b. bfcache lifecycle: pagehide -> markInterrupted -> pageshow(persisted) -> resumeInterrupted -> continue playing
  const bfStorage=memStorage();
  const bfStore=createAiReplayStore(bfStorage);
  const gBf=newGame('mag','volt',undefined,{seed:505});
  const sBf=createAiReplaySession({game:gBf,mode:'cpu',track:'discovery',store:bfStore,matchId:'bfcache-1'});
  assert.equal(commit(gBf,sBf,{kind:'move',from:'e2',to:'e4'}),true);
  assert.equal(sBf.getMatch().status,'in_progress');
  // Page enters bfcache (pagehide)
  assert.equal(sBf.markInterrupted().ok,true);
  assert.equal(sBf.getMatch().status,'interrupted');
  assert.equal(bfStore.read().matches[0].status,'interrupted');
  assert.equal(verifyAiReplay(sBf.getMatch()).ok,true);
  // Page restored from bfcache (pageshow with persisted:true)
  assert.equal(typeof sBf.resumeInterrupted,'function');
  assert.equal(sBf.resumeInterrupted().ok,true);
  assert.equal(sBf.getMatch().status,'in_progress');
  assert.equal(bfStore.read().matches[0].status,'in_progress');
  assert.equal(verifyAiReplay(sBf.getMatch()).ok,true);
  // Continuing the match after restoration keeps consistent status and verifies cleanly
  assert.equal(commit(gBf,sBf,{kind:'move',from:'e7',to:'e5'}),true);
  assert.equal(sBf.getMatch().status,'in_progress');
  assert.equal(verifyAiReplay(sBf.getMatch()).ok,true);
  // Subsequent move directly after markInterrupted (defense in depth) also restores in_progress
  assert.equal(sBf.markInterrupted().ok,true);
  assert.equal(commit(gBf,sBf,{kind:'move',from:'g1',to:'f3'}),true);
  assert.equal(sBf.getMatch().status,'in_progress');
  assert.equal(verifyAiReplay(sBf.getMatch()).ok,true);
  // Terminal match cannot be resumed back to in_progress
  sBf.finishVoluntary('abandon');
  assert.equal(sBf.getMatch().status,'abandoned');
  assert.equal(sBf.resumeInterrupted().ok,false);
  assert.equal(sBf.getMatch().status,'abandoned');

  // 9c. Wiring check: game.mjs handles pageshow bfcache restore & browser test waits for dynamic readiness
  const gameSrc=await fs.readFile('public/echiquier/game.mjs','utf8');
  assert.match(gameSrc,/pageshow/);
  assert.match(gameSrc,/resumeInterrupted/);
  const browserSrc=await fs.readFile('qa/ai-replay-browser.test.mjs','utf8');
  assert.match(browserSrc,/previewW.*Attraction|Kio/);
  assert.match(browserSrc,/matches:\[null\]/);

  console.log('PASS counter-review regressions: corrupt store entries, bfcache resume, and browser readiness wiring');
}

// A11-C: preserved opaque historical records, mixed versions & bounded retention.
{
  const storage=memStorage(),store=createAiReplayStore(storage,{maxMatches:4});
  const game=newGame('mag','volt',undefined,{seed:601});
  const session=createAiReplaySession({game,mode:'cpu',track:'discovery',matchId:'historical-v1'});
  assert.ok(commit(game,session,{kind:'move',from:'e2',to:'e4'}));
  const historical=session.getMatch();historical.engineVersion='0.13.9';
  const incompatibleCodec={...structuredClone(historical),matchId:'historical-codec',codecVersion:9};
  const incompatibleSchema={...structuredClone(historical),matchId:'historical-schema',schemaVersion:9};
  const envelope={schema:'echiquier.ai-replay.store',schemaVersion:1,matches:[historical,incompatibleCodec,incompatibleSchema]};
  const raw=JSON.stringify(envelope);
  storage.setItem(AI_REPLAY_STORAGE_KEY,raw);
  const listed=store.safeList();assert.equal(listed.ok,true);assert.equal(listed.incompatibleCount,3);
  assert.deepEqual(listed.matches,envelope.matches);assert.equal(storage.getItem(AI_REPLAY_STORAGE_KEY),raw);
  for(const old of listed.matches){
    const verdict=verifyAiReplay(old);assert.equal(verdict.ok,false);assert.equal(verdict.anomaly.code,'UNSUPPORTED_VERSION');assert.equal(verdict.checkedActions,0);
    assert.deepEqual(JSON.parse(store.exportMatchJson(old.matchId)),old);
  }
  const newGameState=newGame('mag','volt',undefined,{seed:602});
  const next=createAiReplaySession({game:newGameState,mode:'cpu',track:'discovery',store,matchId:'new-match'});
  assert.ok(commit(newGameState,next,{kind:'move',from:'d2',to:'d4'}));
  assert.ok(next.hasPersisted());assert.equal(store.safeList().incompatibleCount,3);
  assert.deepEqual(store.read().matches.slice(1),envelope.matches);
  const all=JSON.parse(store.exportAllJson());assert.equal(all.matchCount,4);assert.deepEqual(all.matches.slice(1),envelope.matches);
  const mixed=verifyAiReplayBundle(all);assert.equal(mixed.verifiedCount,1);assert.equal(mixed.ok,false);assert.equal(mixed.results.filter(v=>v.anomaly?.code==='UNSUPPORTED_VERSION').length,3);
  const collision=createAiReplaySession({game:newGame('mag','volt',undefined,{seed:603}),mode:'cpu',track:'discovery',store,matchId:historical.matchId});
  assert.equal(store.saveMatch(collision.getMatch()).ok,false,'Do not silently overwrite an incompatible historical ID');
  assert.ok(store.deleteMatch(incompatibleCodec.matchId).ok);assert.equal(store.safeList().incompatibleCount,2);
  const extra=createAiReplaySession({game:newGame('mag','volt',undefined,{seed:604}),mode:'cpu',track:'discovery',store,matchId:'extra'});
  assert.ok(store.saveMatch(extra.getMatch()).ok);
  const overflow=createAiReplaySession({game:newGame('mag','volt',undefined,{seed:605}),mode:'cpu',track:'discovery',store,matchId:'overflow'});
  const retention=store.saveMatch(overflow.getMatch());assert.ok(retention.ok);assert.equal(retention.evictedCount,1);assert.equal(store.read().matches.length,4);assert.equal(store.read().matches.at(-1).matchId,historical.matchId);
  // Incompatible revisions do not weaken structural/PII validation or permit unknown row shapes.
  for(const bad of [{...historical,actions:[null]},{...historical,actions:[{}]},{...historical,pseudo:'not allowed'},{...historical,schemaVersion:9,unknownPayload:'unknown'},{...historical,engineVersion:''},{...historical,engineVersion:{tag:'bad'}},{...historical,initial:null}]){
    const broken=JSON.stringify({...envelope,matches:[bad]});storage.setItem(AI_REPLAY_STORAGE_KEY,broken);
    assert.equal(store.safeList().code,'AI_REPLAY_CORRUPT');assert.equal(storage.getItem(AI_REPLAY_STORAGE_KEY),broken);
  }
  // Unknown store-envelope version with exactly the supported shape is not relabelled.
  const validFutureEnvelope={...envelope,schemaVersion:99};
  storage.setItem(AI_REPLAY_STORAGE_KEY,JSON.stringify(validFutureEnvelope));
  assert.equal(store.safeList().ok,true);assert.equal(store.read().schemaVersion,99);
  assert.ok(store.saveMatch(next.getMatch()).ok);assert.equal(store.read().schemaVersion,99);
  assert.deepEqual(store.read().matches.slice(1),envelope.matches);
  assert.ok(store.deleteMatch(historical.matchId).ok);assert.equal(store.read().schemaVersion,99);

  // Unrecognized *store envelope* shape is never silently relabelled or overwritten.
  const futureEnvelope=JSON.stringify({...envelope,schemaVersion:99,extra:'unknown'});storage.setItem(AI_REPLAY_STORAGE_KEY,futureEnvelope);
  assert.equal(store.safeList().ok,false);assert.equal(store.saveMatch(next.getMatch()).ok,false);assert.equal(storage.getItem(AI_REPLAY_STORAGE_KEY),futureEnvelope);
  console.log('PASS A11-C compatibility, mixed export, historical collision protection, bounded retention, structural failures');
}

// A16: a manual diagnostic export is a standalone replay without source identity or wall-clock timestamps.
{
  const storage=memStorage(),store=createAiReplayStore(storage),g=newGame('mag','volt',undefined,{seed:909});
  const dates=['2026-12-28T15:00:00.000Z','2026-12-28T15:10:00.000Z','2026-12-28T15:11:00.000Z'];
  const s=createAiReplaySession({game:g,mode:'cpu',track:'discovery',store,matchId:'private-source-id',now:()=>dates.shift()});
  assert.ok(commit(g,s,{kind:'move',from:'e2',to:'e4'}));
  const source=s.getMatch(),originalStorage=storage.getItem(AI_REPLAY_STORAGE_KEY);
  const report=JSON.parse(store.exportDiagnosticMatchJson(source.matchId));
  assert.notEqual(report.matchId,source.matchId);assert.notEqual(report.matchId,JSON.parse(store.exportDiagnosticMatchJson(source.matchId)).matchId);
  assert.equal(report.startedAt,'1970-01-01T00:00:00.000Z');assert.equal(report.updatedAt,report.startedAt);
  assert.deepEqual(report,{...source,matchId:report.matchId,startedAt:report.startedAt,updatedAt:report.updatedAt});
  assert.equal(verifyAiReplay(report).ok,true,'redaction must not change rule replay');
  assert.equal(storage.getItem(AI_REPLAY_STORAGE_KEY),originalStorage);assert.deepEqual(s.getMatch(),source);
  const activeReport=JSON.parse(store.exportDiagnosticMatchJson(source));assert.deepEqual(activeReport.actions,source.actions);
  assert.throws(()=>store.exportDiagnosticMatchJson({...source,pseudo:'identity'}));
  assert.throws(()=>store.exportDiagnosticMatchJson({...source,mode:'local'}));
  assert.throws(()=>store.exportDiagnosticMatchJson({...source,engineVersion:'0.0.1'}),/incompatible/i);
  // An anomalous well-shaped action still exports: diagnostic is not conditional on a successful replay.
  const bad=structuredClone(source);bad.actions[0].intent.to='e6';
  const badReport=JSON.parse(store.exportDiagnosticMatchJson(bad));assert.equal(verifyAiReplay(badReport).anomaly.code,'ILLEGAL_ACTION');
  assert.equal(storage.getItem(AI_REPLAY_STORAGE_KEY),originalStorage);
  console.log('PASS A16 voluntary diagnostic export without original ID/timestamp, preserves replay and invalidity evidence');
}
