import test from 'node:test';
import assert from 'node:assert/strict';
import {FRAMES,FRAME_TIERS,newGame,playMove,playSpell} from '../public/echiquier/engine.mjs';
import {canonicalStateHash,verifyAiReplay} from '../public/echiquier/ai-replay-verifier.mjs';
import {createAiReplaySession,createAiReplayStore} from '../public/echiquier/ai-replay.mjs';
import {decodeCanonical} from '../public/echiquier/match-codec.mjs';

test('stratified schedule reaches every distinct pair and balances color swaps with fixed seeds',async()=>{
 const {balancePairs,createBalanceSchedule}=await import('../tools/balance-observatory.mjs');
 const pairs=balancePairs();
 assert.equal(pairs.length,67*66/2);
 assert.equal(new Set(pairs.map(p=>[p.a,p.b].sort().join('|'))).size,pairs.length);
 assert.equal(new Set(pairs.flatMap(p=>[p.a,p.b])).size,Object.keys(FRAMES).length);
 assert.equal(new Set(pairs.slice(0,15).map(p=>p.stratum)).size,15);
 const games=createBalanceSchedule({offset:14,pairCount:2,seeds:[17,42]});
 assert.equal(games.length,8);
 for(let i=0;i<games.length;i+=2){
  const [a,b]=games.slice(i,i+2);
  assert.equal(a.seed,b.seed);assert.equal(a.white,b.black);assert.equal(a.black,b.white);assert.equal(a.stratum,b.stratum);
 }
 assert.throws(()=>createBalanceSchedule({pairCount:20}),/limite/i);
 assert.throws(()=>createBalanceSchedule({seeds:[1,1]}),/graine/i);
 assert.throws(()=>createBalanceSchedule({offset:pairs.length}),/offset/i);
});

test('same IA policy and fixed seed replay deterministically, action cap is not a draw',async()=>{
 const {createBalanceSchedule,runBalanceGame,summarizeBalance,verifyBalanceGame}=await import('../tools/balance-observatory.mjs');
 const game=createBalanceSchedule({offset:0,pairCount:1,seeds:[17]})[0];
 const a=runBalanceGame(game,{maxActions:2,difficulty:'easy'}),b=runBalanceGame(game,{maxActions:2,difficulty:'easy'});
 assert.deepEqual(a,b);assert.equal(a.status,'action_cap');assert.equal(a.outcome,null);assert.equal(a.actions.length,2);
 assert.equal(verifyBalanceGame(a).ok,true);
 const tampered=structuredClone(a);tampered.finalStateHash='0'.repeat(64);assert.equal(verifyBalanceGame(tampered).ok,false);
 const r=summarizeBalance([a]);assert.equal(r.sample.games,1);assert.equal(r.sample.capped,1);assert.equal(r.sample.terminal,0);assert.equal(r.sample.draws,0);assert.equal(r.whiteWinInterval,null);
 assert.equal(r.sample.actions,2);
 assert.throws(()=>runBalanceGame(game,{maxActions:0}));
});

test('real terminal wins, draws, caps and anomalies use separate denominators',async()=>{
 const {summarizeBalance}=await import('../tools/balance-observatory.mjs');
 const games=[
  {white:'mag',black:'volt',stratum:'1-1',status:'terminal',outcome:{type:'win',winner:'w',reason:'mat'},actions:[{side:'w',intent:{kind:'spell',spellId:'pull'}}],plies:1},
  {white:'volt',black:'mag',stratum:'1-1',status:'terminal',outcome:{type:'draw',reason:'Pat'},actions:[],plies:0},
  {white:'mag',black:'volt',stratum:'1-1',status:'action_cap',outcome:null,actions:[],plies:0},
  {white:'volt',black:'mag',stratum:'1-1',status:'anomaly',outcome:null,actions:[],plies:0}
 ];
 const report=summarizeBalance(games);
 assert.deepEqual({terminal:report.sample.terminal,draws:report.sample.draws,capped:report.sample.capped,anomalies:report.sample.anomalies,whiteWins:report.sample.whiteWins},{terminal:2,draws:1,capped:1,anomalies:1,whiteWins:1});
 assert.deepEqual(report.frameStats.mag.powerUses,{pull:1});
 assert.equal(report.frameStats.mag.winInterval.n,2);
 assert.ok(report.frameStats.mag.winInterval.low<0.5&&report.frameStats.mag.winInterval.high>0.5);
 assert.equal(report.unobservedFrames.length,65);
});

const fixture=()=>{
 const g=newGame('mag','volt',undefined,{seed:12});
 const session=createAiReplaySession({game:g,mode:'cpu',matchId:'private-source-id',now:()=> '2026-01-01T10:00:00.000Z'});
 const hashes=[canonicalStateHash(g)];
 for(const [from,to] of [['f2','f3'],['e7','e5'],['g2','g4'],['d8','h4']]){
  const seat=g.chess.turn();assert.ok(playMove(g,from,to));session.recordCommittedAction(g,{seat,intent:{kind:'move',from,to}});hashes.push(canonicalStateHash(g));
 }
 return {match:session.getMatch(),hashes};
};

test('diagnostic report preserves anonymized legacy replay and exact canonical focus before/after',async()=>{
 const {buildAiDiagnostic,verifyAiDiagnostic}=await import('../public/echiquier/ai-diagnostic.mjs');
 const {match,hashes}=fixture();
 const store=createAiReplayStore(null);
 const clean=JSON.parse(store.exportDiagnosticMatchJson(match));
 const doc=buildAiDiagnostic(clean,{focusSeq:2});
 assert.equal(doc.replay.matchId,clean.matchId);assert.notEqual(clean.matchId,match.matchId);assert.equal(doc.replay.startedAt,'1970-01-01T00:00:00.000Z');
 assert.equal(doc.focus.seq,2);assert.equal(doc.focus.status,'verified');
 assert.equal(canonicalStateHash(decodeCanonical(doc.focus.before)),hashes[1]);
 assert.equal(canonicalStateHash(decodeCanonical(doc.focus.after)),hashes[2]);
 assert.equal(verifyAiDiagnostic(doc).ok,true);assert.equal(verifyAiReplay(doc.replay).ok,true);
 assert.equal(JSON.stringify(doc).includes('private-source-id'),false);
 assert.equal(JSON.stringify(doc).includes('2026-01-01T10:00:00'),false);
 assert.equal(doc.verdict.checkedActions,4);
 assert.throws(()=>buildAiDiagnostic(match),/anonym/i);
 const forged=structuredClone(doc);forged.focus.before=doc.focus.after;assert.equal(verifyAiDiagnostic(forged).ok,false);
 const unknown=structuredClone(doc);unknown.extra='unexpected';assert.equal(verifyAiDiagnostic(unknown).ok,false);
 const privateField=structuredClone(doc);privateField.replay.actions[0].email='x';assert.equal(verifyAiDiagnostic(privateField).ok,false);
 const stale=structuredClone(doc);stale.replay.engineVersion='0.1.0';assert.equal(verifyAiDiagnostic(stale).ok,false);
 assert.throws(()=>buildAiDiagnostic(clean,{focusSeq:5}));
});

test('initial/illegal action reports preserve useful evidence without inventing post-state',async()=>{
 const {buildAiDiagnostic,verifyAiDiagnostic}=await import('../public/echiquier/ai-diagnostic.mjs');
 const {match,hashes}=fixture(),store=createAiReplayStore(null);
 const clean=JSON.parse(store.exportDiagnosticMatchJson(match));
 const initial=buildAiDiagnostic(clean,{focusSeq:0});assert.equal(initial.focus.status,'initial');assert.equal(initial.focus.before,null);assert.equal(canonicalStateHash(decodeCanonical(initial.focus.after)),hashes[0]);
 const bad=structuredClone(clean);bad.actions[1].intent={kind:'move',from:'e7',to:'e4'};
 const diag=buildAiDiagnostic(bad);
 assert.equal(diag.verdict.code,'ILLEGAL_ACTION');assert.equal(diag.focus.seq,2);assert.equal(diag.focus.status,'refused');
 assert.equal(diag.focus.after,null);assert.equal(canonicalStateHash(decodeCanonical(diag.focus.before)),hashes[1]);assert.equal(verifyAiDiagnostic(diag).ok,true);
 const hashBad=structuredClone(clean);hashBad.actions[1].stateHash='0'.repeat(64);
 const diff=buildAiDiagnostic(hashBad);assert.equal(diff.focus.status,'divergent');assert.equal(canonicalStateHash(decodeCanonical(diff.focus.after)),hashes[2]);assert.equal(verifyAiDiagnostic(diff).ok,true);
 const badInit=structuredClone(clean);badInit.initial.stateHash='0'.repeat(64);
 const noState=buildAiDiagnostic(badInit);assert.equal(noState.focus.status,'unavailable');assert.equal(noState.focus.before,null);assert.equal(noState.focus.after,null);
});
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
test('offline replay CLI recognizes focused diagnostics and refuses tampered evidence',async()=>{
 const {buildAiDiagnostic}=await import('../public/echiquier/ai-diagnostic.mjs');
 const {match}=fixture();
 const replay=JSON.parse(createAiReplayStore(null).exportDiagnosticMatchJson(match));
 const doc=buildAiDiagnostic(replay,{focusSeq:3});
 const dir=mkdtempSync(join(tmpdir(),'echiquier-diagnostic-test-'));
 try{
  const path=join(dir,'diag.json');writeFileSync(path,JSON.stringify(doc));
  const ok=spawnSync(process.execPath,['tools/verify-ai-replay.mjs',path],{encoding:'utf8'});assert.equal(ok.status,0,ok.stderr);assert.match(ok.stdout,/diagnostic/i);
  doc.focus.after=doc.focus.before;writeFileSync(path,JSON.stringify(doc));
  assert.equal(spawnSync(process.execPath,['tools/verify-ai-replay.mjs',path]).status,1);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('batch auditor accepts focused diagnostic only after checking focus evidence and budget',async()=>{
 const {buildAiDiagnostic}=await import('../public/echiquier/ai-diagnostic.mjs');
 const {auditJsonInputs}=await import('../tools/ai-replay-audit-lib.mjs');
 const {match}=fixture();
 const replay=JSON.parse(createAiReplayStore(null).exportDiagnosticMatchJson(match));
 const doc=buildAiDiagnostic(replay,{focusSeq:3});
 const dir=mkdtempSync(join(tmpdir(),'echiquier-diagnostic-audit-test-'));
 try{
  const path=join(dir,'diag.json');writeFileSync(path,JSON.stringify(doc));
  const ok=await auditJsonInputs([path]);assert.equal(ok.summary.byCategory.OK_NO_FINDING,1);assert.equal(ok.summary.totalActionsAudited,4);
  const bounded=await auditJsonInputs([path],{limits:{maxActionsPerMatch:1}});assert.equal(bounded.aggregations.byAnomalyCode.INPUT_LIMIT_EXCEEDED,1);
  doc.focus.after=doc.focus.before;writeFileSync(path,JSON.stringify(doc));
  const bad=await auditJsonInputs([path]);assert.equal(bad.summary.byCategory.CORRUPT_INPUT,1);assert.equal(bad.summary.totalActionsAudited,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('CLI rejects a missing seed segment rather than silently inserting zero; explicit uint32 bounds work',()=>{
 const run=(...args)=>spawnSync(process.execPath,['tools/balance-observatory.mjs',...args],{encoding:'utf8'});
 for(const args of [
  ['--seeds=1,,2','--max-actions=1'],
  ['--seeds=,2','--max-actions=1'],
  ['--offset= ','--max-actions=1'],
  ['--max-actions=1e0'],
 ])assert.equal(run(...args).status,2,JSON.stringify(args));
 const valid=run('--seeds=0,4294967295','--max-actions=1');
 assert.equal(valid.status,0,valid.stderr);
 const doc=JSON.parse(valid.stdout);
 assert.deepEqual(doc.parameters.seeds,[0,4294967295]);
 assert.equal(doc.sample.capped,4);assert.equal(doc.sample.draws,0);
 assert.deepEqual(doc.games.map(g=>g.seed),[0,0,4294967295,4294967295]);
 for(const f of Object.values(doc.frameStats)){
  assert.equal(f.byColor.w.games,2);assert.equal(f.byColor.b.games,2);
 }
});
test('diagnostic bonus before/after preserves action identity and ply; forged post-terminal and oversized prefix fail closed',async()=>{
 const {buildAiDiagnostic,verifyAiDiagnostic}=await import('../public/echiquier/ai-diagnostic.mjs');
 const {MAX_REPLAY_ACTIONS}=await import('../public/echiquier/ai-replay-verifier.mjs');
 const {createReplayLab}=await import('../public/echiquier/replay-lab.mjs');
 const g=newGame('ember','volt',undefined,{rapid:true,seed:0xffffffff});
 const session=createAiReplaySession({game:g,mode:'cpu',matchId:'bonus-probe'});
 const move=(from,to)=>({kind:'move',from,to}),spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
 for(const intent of [spell('immolate','a2'),move('a7','a6'),spell('immolate','b2'),move('b7','b6'),spell('immolate','c2'),move('c7','c6'),spell('fireball','e4'),move('e2','e3')]){
  const seat=g.chess.turn();
  assert.ok(intent.kind==='move'?playMove(g,intent.from,intent.to):playSpell(g,intent.spellId,intent.from,intent.to));
  session.recordCommittedAction(g,{seat,intent});
 }
 session.markInterrupted();
 const bonus=JSON.parse(createAiReplayStore(null).exportDiagnosticMatchJson(session.getMatch()));
 const d=buildAiDiagnostic(bonus,{focusSeq:7});
 const before=decodeCanonical(d.focus.before),after=decodeCanonical(d.focus.after);
 assert.equal(before.ply,after.ply);assert.equal(before.chess.turn(),after.chess.turn());
 assert.equal(canonicalStateHash(before),bonus.actions[5].stateHash);assert.equal(canonicalStateHash(after),bonus.actions[6].stateHash);assert.ok(verifyAiDiagnostic(d).ok);
 const {match,hashes}=fixture(),forged=JSON.parse(createAiReplayStore(null).exportDiagnosticMatchJson(match));
 const last=structuredClone(forged.actions[3]);last.seq=5;last.seat='w';last.actor='human';last.intent=move('e2','e3');forged.actions.push(last);
 assert.equal(verifyAiReplay(forged).anomaly.code,'TERMINAL_BEFORE_END');
 assert.throws(()=>createReplayLab(forged));
 const terminal=buildAiDiagnostic(forged);
 assert.equal(terminal.focus.status,'refused');assert.equal(terminal.focus.after,null);
 assert.equal(canonicalStateHash(decodeCanonical(terminal.focus.before)),hashes[4]);
 assert.ok(verifyAiDiagnostic(terminal).ok);
 terminal.focus.after=terminal.focus.before;assert.equal(verifyAiDiagnostic(terminal).ok,false);
 const oversized={...bonus,actions:Array(MAX_REPLAY_ACTIONS+1).fill(bonus.actions[0])};
 assert.equal(verifyAiReplay(oversized).anomaly.code,'INVALID_SCHEMA');
 assert.throws(()=>createReplayLab(oversized));assert.throws(()=>buildAiDiagnostic(oversized),/actions/i);
});
