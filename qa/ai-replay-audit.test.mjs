import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {
  newGame,
  playMove,
  playSpell,
  normalMoves,
  spellActions,
  cpuChoice,
  outcome,
  FRAMES,
  FRAME_TIERS
} from '../public/echiquier/engine.mjs';
import {
  AI_REPLAY_SCHEMA,
  AI_REPLAY_BUNDLE_SCHEMA,
  AI_REPLAY_VERSION,
  AI_REPLAY_ENGINE_VERSION,
  AI_REPLAY_CODEC_VERSION,
  canonicalStateHash,
  extractActionSnapshot,
  verifyAiReplay,
  verifyAiReplayBundle,
  findForbiddenPrivacyKey
} from '../public/echiquier/ai-replay-verifier.mjs';
import {createAiReplaySession} from '../public/echiquier/ai-replay.mjs';
import {
  AUDIT_CATEGORIES,
  AUDIT_SCOPE,
  DEFAULT_AUDIT_LIMITS,
  auditAiReplayMatch,
  auditAiReplayBatch,
  auditJsonInputs,
  generateSyntheticAiReplayBundle,
  detectPendingVenariDraw
} from '../tools/ai-replay-audit-lib.mjs';

function commit(game,session,intent){
  const seat=game.chess.turn();
  const ok=intent.kind==='move'
    ? playMove(game,intent.from,intent.to,intent.promotion)
    : playSpell(game,intent.spellId,intent.from,intent.to);
  if(!ok)return false;
  session.recordCommittedAction(game,{seat,intent});
  return true;
}

function buildValidClassicMatch(matchId='valid-classic-1'){
  // Ember vs Frost has no move-geometry passive when terrain is empty, so classic moves are strictly applicable.
  const g=newGame('ember','frost',undefined,{rapid:false,seed:42,kitLevels:{w:1,b:1}});
  const s=createAiReplaySession({
    game:g,
    mode:'cpu',
    track:'progression',
    matchId,
    now:()=>'2026-01-01T00:00:00.000Z'
  });
  for(const [from,to] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']]){
    assert.equal(commit(g,s,{kind:'move',from,to}),true);
  }
  return s.getMatch();
}

function buildVariantAndBonusMatch(matchId='valid-variant-bonus-1'){
  // Authorized variant moves & bonuses: Ember bonus fireball, Zephyr wrap, Nidus rank-6 mutation, Grendel offboard.
  const gEmber=newGame('ember','frost',undefined,{rapid:true,seed:17});
  const sEmber=createAiReplaySession({
    game:gEmber,
    mode:'cpu',
    track:'discovery',
    matchId,
    now:()=>'2026-01-01T00:01:00.000Z'
  });
  for(const intent of [
    {kind:'spell',spellId:'immolate',from:'a2',to:'a2'},
    {kind:'move',from:'a7',to:'a6'},
    {kind:'spell',spellId:'immolate',from:'b2',to:'b2'},
    {kind:'move',from:'b7',to:'b6'},
    {kind:'spell',spellId:'immolate',from:'c2',to:'c2'},
    {kind:'move',from:'c7',to:'c6'},
    {kind:'spell',spellId:'fireball',from:'e4',to:'e4'}, // authorized bonus action
    {kind:'move',from:'e2',to:'e3'}
  ]){
    assert.equal(commit(gEmber,sEmber,intent),true);
  }
  sEmber.markInterrupted();
  return sEmber.getMatch();
}

function buildZephyrWrapMatch(matchId='valid-zephyr-wrap-1'){
  const g=newGame('zephyr','mag','4k3/8/8/8/RP5p/8/8/4K3 w - - 0 1',{rapid:true,seed:13});
  const s=createAiReplaySession({
    game:g,
    mode:'cpu',
    track:'discovery',
    customFen:true,
    matchId,
    now:()=>'2026-01-01T00:02:00.000Z'
  });
  assert.equal(commit(g,s,{kind:'move',from:'a4',to:'h4'}),true);
  s.markInterrupted();
  return s.getMatch();
}

function buildNidusMutationMatch(matchId='valid-nidus-mut-1'){
  const g=newGame('nidus','volt','4k3/8/8/P7/8/8/8/4K3 w - - 0 1',{rapid:true,seed:14});
  const s=createAiReplaySession({
    game:g,
    mode:'cpu',
    track:'discovery',
    customFen:true,
    matchId,
    now:()=>'2026-01-01T00:03:00.000Z'
  });
  assert.equal(commit(g,s,{kind:'move',from:'a5',to:'a6',promotion:'n'}),true);
  s.markInterrupted();
  return s.getMatch();
}

// 1. Valid classic match: OK_NO_FINDING, classic check actually applied, no fake legality rate
{
  const match=buildValidClassicMatch();
  const res=auditAiReplayMatch(match);
  assert.equal(res.category,AUDIT_CATEGORIES.OK_NO_FINDING,JSON.stringify(res));
  assert.equal(res.sameEngineOk,true);
  assert.equal(res.independentFindings.length,0);
  assert.equal(res.classicChecks.applicable,4);
  assert.equal(res.classicChecks.inconclusive,0);
  assert.equal(res.scope,AUDIT_SCOPE);
  assert.equal('legalityRate' in res,false);
  console.log('PASS 1: valid classic match passes same-engine + independent invariants with classic applicability');
}

// 2. Authorized variants, bonuses, and transformations: NEVER falsely declared illegal; classic check marked inconclusive
{
  const emberRes=auditAiReplayMatch(buildVariantAndBonusMatch());
  assert.equal(emberRes.category,AUDIT_CATEGORIES.OK_NO_FINDING,JSON.stringify(emberRes));
  assert.equal(emberRes.independentFindings.length,0);
  assert.ok(emberRes.classicChecks.inconclusive>=4,'Spells and bonus/terrain actions must be marked inconclusive for strict classic check');

  const zephyrRes=auditAiReplayMatch(buildZephyrWrapMatch());
  assert.equal(zephyrRes.category,AUDIT_CATEGORIES.OK_NO_FINDING,JSON.stringify(zephyrRes));
  assert.equal(zephyrRes.independentFindings.length,0);
  assert.equal(zephyrRes.classicChecks.inconclusive,1,'Zephyr cylinder wrap must be inconclusive for strict classic check, not flagged illegal');

  const nidusRes=auditAiReplayMatch(buildNidusMutationMatch());
  assert.equal(nidusRes.category,AUDIT_CATEGORIES.OK_NO_FINDING,JSON.stringify(nidusRes));
  assert.equal(nidusRes.independentFindings.length,0);
  assert.equal(nidusRes.classicChecks.inconclusive,1,'Nidus rank-6 mutation must be inconclusive for strict classic check, not flagged illegal');

  const gF=newGame('follie','volt','4k3/8/3n4/8/3R4/8/8/K7 w - - 0 1',{rapid:true,seed:19});const sF=createAiReplaySession({game:gF,mode:'cpu',track:'discovery',customFen:true,matchId:'follie-offboard-qa'});
  for(const intent of [{kind:'spell',spellId:'sketch',from:'mode:spring',to:'c6'},{kind:'move',from:'e8',to:'f8'},{kind:'spell',spellId:'pleinair',from:'d6',to:'d6'},{kind:'move',from:'f8',to:'e8'},{kind:'spell',spellId:'balloonPop',from:'global',to:'global'},{kind:'move',from:'a1',to:'b1'}])assert.ok(commit(gF,sF,intent));
  assert.equal(verifyAiReplay(sF.getMatch()).ok,true);assert.equal(auditAiReplayMatch(sF.getMatch()).category,AUDIT_CATEGORIES.OK_NO_FINDING);
  const gG=newGame('grendel','volt','4k3/8/8/3n4/3R4/8/8/K7 w - - 0 1',{rapid:true,seed:23});const sG=createAiReplaySession({game:gG,mode:'cpu',track:'discovery',customFen:true,matchId:'grendel-offboard-qa'});
  assert.ok(commit(gG,sG,{kind:'spell',spellId:'feast',from:'d4',to:'d5'}));assert.ok(commit(gG,sG,{kind:'move',from:'e8',to:'f8'}));const r=spellActions(gG,'regurgitate')[0];assert.ok(commit(gG,sG,{kind:'spell',spellId:'regurgitate',from:r.from,to:r.to}));
  assert.equal(verifyAiReplay(sG.getMatch()).ok,true);assert.equal(auditAiReplayMatch(sG.getMatch()).category,AUDIT_CATEGORIES.OK_NO_FINDING);
  console.log('PASS 2: real Follie/Grendel offboard, bonuses, Zephyr wrap and Nidus mutation avoid false positives');
}

// 3. Discriminating mutation: Corrupt inputs (schema, privacy key, non-AI match) -> CORRUPT_INPUT
{
  const base=buildValidClassicMatch('corrupt-base');

  const badSchema={...base,actions:'not-an-array'};
  const rSchema=auditAiReplayMatch(badSchema);
  assert.equal(rSchema.category,AUDIT_CATEGORIES.CORRUPT_INPUT);
  assert.equal(rSchema.primaryCode,'INVALID_SCHEMA');

  const withPrivacy={...base,email:'player@example.invalid'};
  const rPriv=auditAiReplayMatch(withPrivacy);
  assert.equal(rPriv.category,AUDIT_CATEGORIES.CORRUPT_INPUT);
  assert.equal(rPriv.primaryCode,'PRIVACY_FIELD_FORBIDDEN');

  const nonAi={...base,mode:'pvp'};
  const rNonAi=auditAiReplayMatch(nonAi);
  assert.equal(rNonAi.category,AUDIT_CATEGORIES.CORRUPT_INPUT);
  assert.equal(rNonAi.primaryCode,'NON_AI_MATCH');

  console.log('PASS 3: corrupt inputs (schema, privacy, non-AI) classified as CORRUPT_INPUT');
}

// 4. Discriminating mutation: Incompatible version -> UNSUPPORTED_VERSION
{
  const base=buildValidClassicMatch('compat-base');
  const badEngine={...base,engineVersion:'0.13.0'};
  const rVer=auditAiReplayMatch(badEngine);
  assert.equal(rVer.category,AUDIT_CATEGORIES.UNSUPPORTED_VERSION);
  assert.equal(rVer.primaryCode,'UNSUPPORTED_VERSION');
  console.log('PASS 4: incompatible version classified as UNSUPPORTED_VERSION');
}

// 5. Discriminating mutation: Verifier divergence (tampered move / stateHash) -> VERIFIER_DIVERGENCE
{
  const base=buildValidClassicMatch('div-base');
  const badHash=structuredClone(base);
  badHash.actions[1].stateHash='f'.repeat(64);
  const rHash=auditAiReplayMatch(badHash);
  assert.equal(rHash.category,AUDIT_CATEGORIES.VERIFIER_DIVERGENCE);
  assert.equal(rHash.primaryCode,'STATE_HASH_MISMATCH');
  assert.equal(rHash.actionIndex,1);
  assert.equal(rHash.seq,2);

  const badMove=structuredClone(base);
  badMove.actions[2].intent={kind:'move',from:'g2',to:'g6'};
  const rMove=auditAiReplayMatch(badMove);
  assert.equal(rMove.category,AUDIT_CATEGORIES.VERIFIER_DIVERGENCE);
  assert.equal(rMove.primaryCode,'ILLEGAL_ACTION');
  assert.equal(rMove.actionIndex,2);
  console.log('PASS 5: verifier divergences distinguished cleanly with exact actionIndex and seq');
}

// 6. Discriminating mutations: Independent invariant violations EVEN WHEN same-engine replay passes!
{
  const base=buildValidClassicMatch('inv-base');

  // 6a. Mutated state hook injecting duplicate piece ID into state.ids at actionIndex 1
  const rDupId=auditAiReplayMatch(base,{
    onAfterStep:({actionIndex,afterState})=>{
      if(actionIndex===1){
        const squares=Object.keys(afterState.ids);
        afterState.ids[squares[0]]=afterState.ids[squares[1]];
      }
    }
  });
  assert.equal(rDupId.sameEngineOk,true,'Same-engine verifier did not see the injected invariant defect');
  assert.equal(rDupId.category,AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT);
  assert.ok(rDupId.independentFindings.some(f=>f.code==='INV_PIECE_IDENTITY_BIJECTION'&&f.actionIndex===1),JSON.stringify(rDupId.independentFindings));

  // 6b. Mutated state hook injecting board/grave ID overlap (conservation/disjointness breach) at actionIndex 2
  const rOverlap=auditAiReplayMatch(base,{
    onAfterStep:({actionIndex,afterState})=>{
      if(actionIndex===2){
        const liveSq=Object.keys(afterState.ids).find(sq=>afterState.chess.get(sq)?.type==='p'&&afterState.chess.get(sq)?.color==='w');
        afterState.grave.w.push({id:afterState.ids[liveSq],type:'p',color:'w'});
      }
    }
  });
  assert.equal(rOverlap.sameEngineOk,true);
  assert.equal(rOverlap.category,AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT);
  assert.ok(rOverlap.independentFindings.some(f=>f.code==='INV_OFFBOARD_GRAVE_DISJOINT'&&f.actionIndex===2),JSON.stringify(rOverlap.independentFindings));

  // 6c. Mutated state hook injecting a classic-chess illegal board outcome on an unambiguous classic move
  const rClassic=auditAiReplayMatch(base,{
    onAfterStep:({actionIndex,afterState})=>{
      if(actionIndex===0){
        // Move f3 pawn illegally to f4 while keeping IDs/kings/schema otherwise consistent
        const p=afterState.chess.remove('f3');
        afterState.chess.put(p,'f4');
        afterState.ids.f4=afterState.ids.f3;
        delete afterState.ids.f3;
      }
    }
  });
  assert.equal(rClassic.sameEngineOk,true);
  assert.equal(rClassic.category,AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT);
  assert.ok(rClassic.independentFindings.some(f=>f.code==='INV_CLASSIC_MOVE_LEGALITY'&&f.actionIndex===0),JSON.stringify(rClassic.independentFindings));

  // 6d. Mutated state hook violating turn/ply clock invariant
  const rClock=auditAiReplayMatch(base,{
    onAfterStep:({actionIndex,afterState})=>{
      if(actionIndex===1){
        afterState.ply+=1;
      }
    }
  });
  assert.equal(rClock.sameEngineOk,true);
  assert.equal(rClock.category,AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT);
  assert.ok(rClock.independentFindings.some(f=>f.code==='INV_TURN_AND_CLOCK'&&f.actionIndex===1),JSON.stringify(rClock.independentFindings));

  // 6e. Mutated state hook violating piece conservation (vanishing pawn without grave entry)
  const rConserve=auditAiReplayMatch(base,{
    onAfterStep:({actionIndex,afterState})=>{
      if(actionIndex===0){
        afterState.chess.remove('a2');
        delete afterState.ids.a2;
      }
    }
  });
  assert.equal(rConserve.sameEngineOk,true);
  assert.equal(rConserve.category,AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT);
  assert.ok(rConserve.independentFindings.some(f=>f.code==='INV_IDENTITY_CONSERVATION'&&f.actionIndex===0),JSON.stringify(rConserve.independentFindings));

  // 6f. Recorded replay with corrupted FEN (pawn on rank 8) also reports independent recorded invariant alongside divergence
  const badRank8=structuredClone(base);
  badRank8.actions[0].fen='4k2P/pppppppp/8/8/8/5P2/PPPPP1PP/RNBQKBNR b KQkq - 0 1';
  const rRank8=auditAiReplayMatch(badRank8);
  assert.equal(rRank8.category,AUDIT_CATEGORIES.VERIFIER_DIVERGENCE);
  assert.ok(rRank8.independentFindings.some(f=>f.code==='INV_PAWN_RANK'&&f.actionIndex===0),JSON.stringify(rRank8.independentFindings));

  console.log('PASS 6: independent invariants catch duplicate IDs, board/grave overlap, classic move defect, clock break, and rank-8 pawn');
}

// 7. Mixed batch aggregation: valid + corrupt + incompatible + divergence + independent defect
{
  const validMatch=buildValidClassicMatch('mix-valid');
  const variantMatch=buildVariantAndBonusMatch('mix-variant');
  const corruptMatch={...buildValidClassicMatch('mix-corrupt'),pseudo:'HiddenPlayer'};
  const incompatibleMatch={...buildValidClassicMatch('mix-incompat'),schemaVersion:99};
  const divergentMatch=structuredClone(buildValidClassicMatch('mix-divergent'));
  divergentMatch.actions[2].intent={kind:'move',from:'g2',to:'g6'};
  const defectMatch=buildValidClassicMatch('mix-defect');

  const report=auditAiReplayBatch(
    [
      {sourceFile:'valid.json',match:validMatch},
      {sourceFile:'variant.json',match:variantMatch},
      {sourceFile:'corrupt.json',match:corruptMatch},
      {sourceFile:'incompat.json',match:incompatibleMatch},
      {sourceFile:'divergent.json',match:divergentMatch},
      {sourceFile:'defect.json',match:defectMatch}
    ],
    {
      onAfterStep:({matchId,actionIndex,afterState})=>{
        if(matchId==='mix-defect'&&actionIndex===1){
          const sq=Object.keys(afterState.ids)[0];
          afterState.ids[sq]=Object.values(afterState.ids)[1];
        }
      }
    }
  );

  assert.equal(report.ok,false);
  assert.equal(report.summary.matchesEvaluated,6);
  assert.equal(report.summary.byCategory[AUDIT_CATEGORIES.OK_NO_FINDING],2);
  assert.equal(report.summary.byCategory[AUDIT_CATEGORIES.CORRUPT_INPUT],1);
  assert.equal(report.summary.byCategory[AUDIT_CATEGORIES.UNSUPPORTED_VERSION],1);
  assert.equal(report.summary.byCategory[AUDIT_CATEGORIES.VERIFIER_DIVERGENCE],1);
  assert.equal(report.summary.byCategory[AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT],1);
  // Aggregations must exist and be non-empty
  assert.ok(report.aggregations.byAnomalyCode.PRIVACY_FIELD_FORBIDDEN===1);
  assert.ok(report.aggregations.byAnomalyCode.UNSUPPORTED_VERSION===1);
  assert.ok(report.aggregations.byAnomalyCode.ILLEGAL_ACTION===1);
  assert.ok(report.aggregations.byAnomalyCode.INV_PIECE_IDENTITY_BIJECTION===1);
  assert.ok(Object.keys(report.aggregations.byVersion).length>=2);
  assert.ok(report.aggregations.byWarframe.ember.matches>=2);
  assert.ok(report.aggregations.bySpell.move.actions>=4);
  assert.ok(report.aggregations.bySpell.immolate.actions>=3);
  assert.ok(report.minimizedExamples.length===4);
  // Check minimized example structure & slice
  const divEx=report.minimizedExamples.find(e=>e.code==='ILLEGAL_ACTION');
  assert.ok(divEx);
  assert.equal(divEx.actionIndex,2);
  assert.equal(divEx.seq,3);
  assert.ok(!('minimalReplay' in divEx)&&!('preFen' in divEx)&&!('postFen' in divEx)&&!('matchId' in divEx));
  assert.match(divEx.sourceFile,/^lot#\d+$/);
  // Must NEVER fabricate a legality rate
  const jsonText=JSON.stringify(report);
  assert.doesNotMatch(jsonText,/legalityRate|tauxDeLegalite/i);
  assert.ok(report.epistemicDisclaimer.length>20);

  console.log('PASS 7: mixed batch aggregation, reproducer minimization, and epistemic disclaimer');
}

// 8. Synthetic QA generator: deterministic, bounded, multi-tier, non-private, verifiable by existing verifier AND auditor
{
  const bundleA=generateSyntheticAiReplayBundle({seed:20260411,matchCount:6,maxActions:12});
  const bundleB=generateSyntheticAiReplayBundle({seed:20260411,matchCount:6,maxActions:12});
  assert.deepEqual(bundleA,bundleB,'Synthetic bundle must be strictly deterministic for the same seed');
  assert.equal(bundleA.schema,AI_REPLAY_BUNDLE_SCHEMA);
  assert.equal(bundleA.matchCount,6);
  assert.equal(findForbiddenPrivacyKey(bundleA),null);

  // Must cover all 5 tiers
  const tiersCovered=new Set();
  for(const m of bundleA.matches){
    for(const side of ['w','b']){
      const tierIdx=FRAME_TIERS.findIndex(t=>t.keys.includes(m.initial.frames[side]));
      if(tierIdx>=0)tiersCovered.add(tierIdx+1);
    }
  }
  assert.equal(tiersCovered.size,5,`Expected all 5 tiers covered, got ${[...tiersCovered].join(',')}`);

  // Must exercise at least some spells AND normal moves
  const totalSpells=bundleA.matches.reduce((n,m)=>n+m.actions.filter(a=>a.intent.kind==='spell').length,0);
  const totalMoves=bundleA.matches.reduce((n,m)=>n+m.actions.filter(a=>a.intent.kind==='move').length,0);
  assert.ok(totalSpells>0,'Synthetic batch should exercise at least some Warframe powers');
  assert.ok(totalMoves>0,'Synthetic batch should exercise normal moves');

  // Existing verifier must accept the synthetic bundle cleanly
  const existingVerdict=verifyAiReplayBundle(bundleA);
  assert.equal(existingVerdict.ok,true,JSON.stringify(existingVerdict));

  // New auditor must also report 0 findings on synthetic bundle
  const auditReport=auditAiReplayBatch(bundleA.matches.map((match,i)=>({sourceFile:`synthetic#${i}`,match})));
  assert.equal(auditReport.ok,true,JSON.stringify(auditReport.minimizedExamples,null,2));
  assert.equal(auditReport.summary.byCategory[AUDIT_CATEGORIES.OK_NO_FINDING],6);

  // Exceeding synthetic upper bounds must fail closed
  assert.throws(()=>generateSyntheticAiReplayBundle({seed:1,matchCount:999,maxActions:10}),/limit|borne|max/i);
  assert.throws(()=>generateSyntheticAiReplayBundle({seed:1,matchCount:2,maxActions:999}),/limit|borne|max/i);

  console.log(`PASS 8: synthetic QA bundle deterministic, 5 tiers covered, ${totalMoves} moves, ${totalSpells} spells, verified by both tools`);
}

// 9. CLI end-to-end: mixed folder of exported JSONs + corrupt JSON file + limits + synthetic mode + zero-network static guard
{
  const tmpDir=await fs.mkdtemp(path.join(os.tmpdir(),'echiquier-a11-audit-'));
  try{
    const validFile=path.join(tmpDir,'01-valid.json');
    const corruptJsonFile=path.join(tmpDir,'02-corrupt.json');
    const incompatFile=path.join(tmpDir,'03-incompat.json');
    const divFile=path.join(tmpDir,'04-divergent.json');

    await fs.writeFile(validFile,JSON.stringify(buildValidClassicMatch('cli-valid')),'utf8');
    await fs.writeFile(corruptJsonFile,'{broken json','utf8');
    await fs.writeFile(incompatFile,JSON.stringify({...buildValidClassicMatch('cli-incompat'),engineVersion:'0.12.0'}),'utf8');
    const div=structuredClone(buildValidClassicMatch('cli-div'));
    div.actions[0].stateHash='0'.repeat(64);
    await fs.writeFile(divFile,JSON.stringify(div),'utf8');

    // 9a. Single valid file -> exit 0
    const okRun=spawnSync(process.execPath,['tools/audit-ai-replays.mjs',validFile,'--json'],{encoding:'utf8'});
    assert.equal(okRun.status,0,okRun.stderr);
    const okOut=JSON.parse(okRun.stdout);
    assert.equal(okOut.ok,true);
    assert.equal(okOut.summary.byCategory[AUDIT_CATEGORIES.OK_NO_FINDING],1);

    // 9b. Mixed explicit directory -> exit 1 with all categories cleanly distinguished
    const mixRun=spawnSync(process.execPath,['tools/audit-ai-replays.mjs',tmpDir,'--json'],{encoding:'utf8'});
    assert.equal(mixRun.status,1,mixRun.stderr);
    const mixOut=JSON.parse(mixRun.stdout);
    assert.equal(mixOut.ok,false);
    assert.equal(mixOut.summary.byCategory[AUDIT_CATEGORIES.OK_NO_FINDING],1);
    assert.equal(mixOut.summary.byCategory[AUDIT_CATEGORIES.CORRUPT_INPUT],1);
    assert.equal(mixOut.summary.byCategory[AUDIT_CATEGORIES.UNSUPPORTED_VERSION],1);
    assert.equal(mixOut.summary.byCategory[AUDIT_CATEGORIES.VERIFIER_DIVERGENCE],1);

    // 9c. CLI synthetic mode with bundle export -> exit 0, exported bundle verifiable by tools/verify-ai-replay.mjs
    const exportedBundle=path.join(tmpDir,'synth-bundle.json');
    const synthRun=spawnSync(
      process.execPath,
      ['tools/audit-ai-replays.mjs','--synthetic','--seed','77','--matches','5','--max-actions','10','--export-bundle',exportedBundle,'--json'],
      {encoding:'utf8'}
    );
    assert.equal(synthRun.status,0,synthRun.stderr+synthRun.stdout);
    const synthOut=JSON.parse(synthRun.stdout);
    assert.equal(synthOut.ok,true);
    assert.equal(synthOut.summary.matchesEvaluated,5);

    const legacyVerify=spawnSync(process.execPath,['tools/verify-ai-replay.mjs',exportedBundle],{encoding:'utf8'});
    assert.equal(legacyVerify.status,0,legacyVerify.stderr+legacyVerify.stdout);

    // 9d. Bounds enforcement (max-files exceeded fails closed)
    const limitRes=await auditJsonInputs([validFile,incompatFile],{limits:{maxFiles:1}});
    assert.equal(limitRes.ok,false);
    assert.equal(limitRes.summary.byCategory[AUDIT_CATEGORIES.CORRUPT_INPUT],1);
    assert.equal(limitRes.aggregations.byAnomalyCode.INPUT_LIMIT_EXCEEDED,1);

    const saved=await fs.readFile(validFile,'utf8');
    const overwrite=spawnSync(process.execPath,['tools/audit-ai-replays.mjs',validFile,'--out',validFile],{encoding:'utf8'});assert.equal(overwrite.status,2);assert.equal(await fs.readFile(validFile,'utf8'),saved);
    const alias=path.join(tmpDir,'alias.json');
    try{await fs.symlink(validFile,alias,'file');}catch(e){if(!['EPERM','EACCES','ENOTSUP'].includes(e.code))throw e;}
    try{const info=await fs.lstat(alias);if(info.isSymbolicLink()){const denied=await auditJsonInputs([alias]);assert.equal(denied.aggregations.byAnomalyCode.INPUT_UNREADABLE,1);const aliasOut=spawnSync(process.execPath,['tools/audit-ai-replays.mjs',validFile,'--out',alias],{encoding:'utf8'});assert.equal(aliasOut.status,2);assert.equal(await fs.readFile(validFile,'utf8'),saved);}}catch(e){if(e.code!=='ENOENT')throw e;}
    const junction=path.join(tmpDir,'parent-junction');
    try{await fs.symlink(tmpDir,junction,process.platform==='win32'?'junction':'dir');
      for(const linked of [junction,path.join(junction,path.basename(validFile))]){const denied=await auditJsonInputs([linked]);assert.equal(denied.aggregations.byAnomalyCode.INPUT_UNREADABLE,1);}
      const junctionOut=spawnSync(process.execPath,['tools/audit-ai-replays.mjs',validFile,'--out',path.join(junction,path.basename(validFile))],{encoding:'utf8'});assert.equal(junctionOut.status,2);assert.equal(await fs.readFile(validFile,'utf8'),saved);
      console.log('PASS actual directory link and ancestor rejected; linked output cannot overwrite input');
    }finally{try{await fs.unlink(junction);}catch(e){if(e.code!=='ENOENT')throw e;}}
    const synthOverwrite=spawnSync(process.execPath,['tools/audit-ai-replays.mjs','--synthetic','--matches','1','--max-actions','1','--export-bundle',validFile],{encoding:'utf8'});assert.equal(synthOverwrite.status,2);assert.equal(await fs.readFile(validFile,'utf8'),saved);
    const tiny=await auditJsonInputs([validFile],{limits:{maxFileBytes:10}});assert.equal(tiny.aggregations.byAnomalyCode.INPUT_LIMIT_EXCEEDED,1);
    assert.equal(JSON.stringify(mixOut).includes(tmpDir),false);
    // 9e. Missing args -> exit 2
    const noArgRun=spawnSync(process.execPath,['tools/audit-ai-replays.mjs'],{encoding:'utf8'});
    assert.equal(noArgRun.status,2);
  }finally{
    assert.equal(path.dirname(path.resolve(tmpDir)),path.resolve(os.tmpdir()));assert.ok(path.basename(tmpDir).startsWith('echiquier-a11-audit-'));await fs.rm(tmpDir,{recursive:true,force:true});
  }

  // 9f. Static zero-network / zero-profile-scan guard
  for(const rel of ['tools/ai-replay-audit-lib.mjs','tools/audit-ai-replays.mjs']){
    const src=await fs.readFile(rel,'utf8');
    assert.doesNotMatch(src,/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource|http\.request|https\.request)\b/,`Network API forbidden in ${rel}`);
    assert.doesNotMatch(src,/localStorage|echiquier-du-neant\.profile\.v1|AppData|Chrome\\User Data/i,`Profile/storage access forbidden in ${rel}`);
  }

  console.log('PASS 9: CLI single/mixed/synthetic/bounds and static privacy/network guards');
}

// Independent safety review: no raw replay or caller-controlled strings in report.
{
 const base=buildValidClassicMatch('private-marker-123');
 const bad={...base,email:'secret-person@example.invalid',initial:{...base.initial,frames:{w:'__proto__',b:'private-marker-456'}}};
 const report=auditAiReplayBatch([{sourceFile:'C:/Private/secret-export.json',match:bad}]);
 const serialized=JSON.stringify(report);
 for(const value of ['private-marker-123','private-marker-456','secret-person@example.invalid','secret-export.json','C:/Private','__proto__',base.initial.fen])assert.ok(!serialized.includes(value),'Raw data must not appear in audit');
 assert.equal(report.summary.byCategory.CORRUPT_INPUT,1);
 const bounded=auditAiReplayBatch([{sourceFile:'x',match:base}],{limits:{maxActionsPerMatch:1}});
 assert.equal(bounded.summary.totalActionsAudited,0);assert.equal(bounded.summary.byCategory.CORRUPT_INPUT,1);
 const capped=auditAiReplayBatch([{match:base},{match:base}],{limits:{maxTotalActions:base.actions.length}});assert.equal(capped.summary.totalActionsAudited,base.actions.length);assert.equal(capped.summary.byCategory.CORRUPT_INPUT,1);
 const divergent=structuredClone(base);divergent.actions[0].stateHash='0'.repeat(64);const clean=JSON.stringify(auditAiReplayMatch(divergent));assert.ok(!clean.includes(base.matchId)&&!clean.includes(base.initial.fen)&&!clean.includes(divergent.actions[0].fen));
 assert.throws(()=>auditAiReplayBatch([], {limits:{maxMatches:DEFAULT_AUDIT_LIMITS.maxMatches+1}}),/limit/i);
}


// Documented Venari rule: isolate the detector from the engine's corrected verdict.
{
 const game=newGame('khora','volt','4k3/8/8/8/8/8/4R3/K7 w - - 0 1',{rapid:true,seed:17});
 const session=createAiReplaySession({game,mode:'cpu',track:'discovery',customFen:true,matchId:'venari-detector-qa'});
 assert.ok(commit(game,session,{kind:'move',from:'e2',to:'e3'}));
 const fakeDraw={type:'draw',reason:'Rois seuls'};
 assert.equal(detectPendingVenariDraw(game,fakeDraw),false,'non-kings position must not be flagged');
 let observed=0;
 const result=auditAiReplayMatch(session.getMatch(),{onAfterStep:({afterState})=>{
   afterState.chess.remove('e3');delete afterState.ids.e3;afterState.team.w.venariPending=3;
   const actual=outcome(afterState);
   assert.notDeepEqual(actual,fakeDraw,'0.14.7 correctly keeps the pending return out of kings-only draw');
   assert.equal(detectPendingVenariDraw(afterState,actual),false);
   assert.equal(detectPendingVenariDraw(afterState,fakeDraw),true,'mutated wrong verdict still detected');
   assert.equal(detectPendingVenariDraw(afterState,{type:'draw',reason:'Pat'}),false,'other terminal rules unaffected');
   delete afterState.team.w.venariPending;
   assert.equal(detectPendingVenariDraw(afterState,fakeDraw),false,'no pending return, no finding');
   afterState.team.w.venariPending=3;observed++;
 }});
 assert.equal(observed,1);
 assert.ok(!result.independentFindings.some(f=>f.code==='INV_PENDING_VENARI_DRAW'),JSON.stringify(result));
 console.log('PASS Venari pending terminal detector rejects only a false kings-only verdict; current engine has no false alert');
}

// Real historical 0.14.0 fixture generated before the rule change, and the same
// intents recorded afresh with 0.14.7. No revision/hash rewriting.
{
 const legacy=JSON.parse(await fs.readFile(new URL('./fixtures/engine-0140.json',import.meta.url),'utf8'));
 const originalBytes=JSON.stringify(legacy),historical=legacy.aiStore.matches[0];
 assert.equal(historical.engineVersion,'0.14.0');
 assert.equal(AI_REPLAY_ENGINE_VERSION,'0.14.7');
 let oldSteps=0;
 const old=auditAiReplayMatch(historical,{onAfterStep:()=>oldSteps++});
 assert.equal(old.category,AUDIT_CATEGORIES.UNSUPPORTED_VERSION);assert.equal(old.actionsAudited,0);assert.equal(oldSteps,0);

 const game=newGame('excalibur','excalibur',undefined,{rapid:true,seed:1});
 const session=createAiReplaySession({game,mode:'cpu',track:'discovery',matchId:'batch-fixture-0143'});
 for(const entry of historical.actions)assert.ok(commit(game,session,entry.intent));
 const current=session.getMatch();
 assert.equal(current.engineVersion,'0.14.7');assert.equal(current.status,'finished');
 assert.match(outcome(game)?.reason||'',/Triple/);
 assert.equal(verifyAiReplay(current).ok,true);
 let newSteps=0;
 const report=auditAiReplayBatch([{match:historical},{match:current}],{onAfterStep:()=>newSteps++});
 assert.equal(report.summary.byCategory.UNSUPPORTED_VERSION,1);
 assert.equal(report.summary.byCategory.OK_NO_FINDING,1);
 assert.equal(report.summary.totalActionsAudited,current.actions.length);
 assert.equal(newSteps,current.actions.length,'only the current revision is audited');
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'a11-revision-qa-')),oldBundle=path.join(tmp,'old.json'),mixedBundle=path.join(tmp,'mixed.json');
 try{
   await fs.writeFile(oldBundle,JSON.stringify(legacy.aiBundle),{flag:'wx'});
   const mixed={...legacy.aiBundle,engineVersion:AI_REPLAY_ENGINE_VERSION,matches:[historical,current],matchCount:2};
   await fs.writeFile(mixedBundle,JSON.stringify(mixed),{flag:'wx'});
   const archived=await auditJsonInputs([oldBundle]);assert.equal(archived.summary.byCategory.UNSUPPORTED_VERSION,1);
   assert.equal(archived.summary.totalActionsAudited,0);
   const fromFile=await auditJsonInputs([mixedBundle]);assert.equal(fromFile.summary.byCategory.UNSUPPORTED_VERSION,1);
   assert.equal(fromFile.summary.byCategory.OK_NO_FINDING,1);assert.equal(fromFile.summary.totalActionsAudited,current.actions.length);
 }finally{for(const file of [oldBundle,mixedBundle])try{await fs.unlink(file);}catch(e){if(e.code!=='ENOENT')throw e;}await fs.rmdir(tmp);}

 assert.equal(JSON.stringify(legacy),originalBytes,'historical fixture remains intact');
 assert.ok(!JSON.stringify(report).includes(historical.matchId));
 console.log('PASS real historical 0.14.0 fixture rejected without replay; identical new 0.14.7 intents verify and audit');
}
