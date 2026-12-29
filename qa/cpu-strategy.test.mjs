import assert from 'node:assert/strict';
import {cpuChoice,snapshot,newGame} from '../public/echiquier/engine.mjs?v=20.0';
import {chooseCpuAction,STRATEGY_BUDGET} from '../public/echiquier/cpu-strategy.mjs';
import {TACTICAL_CASES,COST_CASES,position,actionId,resolveChoice,measureTactical,meetsGoal} from './cpu-strategy-fixtures.mjs';

// Progression must NOT change difficulty/rewards merely because a caller requests it.
const progression=position(TACTICAL_CASES[0],false,1),original=snapshot(progression);
const expected=actionId(cpuChoice(progression));
for(const difficulty of ['easy','normal','hard','unexpected'])assert.equal(actionId(chooseCpuAction(progression,{track:'progression',difficulty})),expected);
assert.equal(actionId(chooseCpuAction(progression,{track:'discovery',difficulty:'normal'})),expected);
assert.equal(actionId(chooseCpuAction(progression,{track:'unknown',difficulty:'hard'})),expected);
assert.deepEqual(snapshot(progression),original);
console.log('PASS Normal preserved and alternate difficulty restricted to explicit Discovery');

let baselineScore=0,hardScore=0,easyDistinct=0;
for(const f of TACTICAL_CASES)for(const mirror of [false,true])for(const seed of [1,42]){
  const g=position(f,mirror,seed),before=snapshot(g);
  const baseline=cpuChoice(g),hard=chooseCpuAction(g,{track:'discovery',difficulty:'hard'}),easy=chooseCpuAction(g,{track:'discovery',difficulty:'easy'});
  assert.ok(resolveChoice(g,hard),`${f.id}: hard legal`);assert.ok(resolveChoice(g,easy),`${f.id}: easy legal`);
  assert.equal(actionId(chooseCpuAction(g,{track:'discovery',difficulty:'hard'})),actionId(hard),`${f.id}: reproducible hard`);
  assert.equal(actionId(chooseCpuAction(g,{track:'discovery',difficulty:'easy'})),actionId(easy),`${f.id}: reproducible easy`);
  assert.deepEqual(snapshot(g),before,`${f.id}: observational only`);
  baselineScore+=Number(meetsGoal(f.goal,measureTactical(g,baseline)));
  const m=measureTactical(g,hard);hardScore+=Number(meetsGoal(f.goal,m));
  if(f.goal==='mate')assert.equal(m.mate,true,`${f.id}/${mirror}/${seed}: choose verified immediate mate`);
  if(f.goal==='safe')assert.equal(m.opponentMateReplies.length,0,`${f.id}/${mirror}/${seed}: avoid verified immediate mate reply`);
  if(f.goal==='power-loss')assert.ok(m.maxPowerLoss<=1,`${f.id}/${mirror}/${seed}: avoid losing major material to an opponent power`);
  easyDistinct+=Number(actionId(easy)!==actionId(baseline));
}
assert.ok(hardScore>baselineScore,`fixed tactical cohort: hard=${hardScore}, baseline=${baselineScore}`);
assert.ok(easyDistinct>0,'Easy is a distinct policy, not an alias');
console.log(`PASS fixed tactical cohort: Hard ${hardScore}/24 vs Normal ${baselineScore}/24; Easy different choice ${easyDistinct}/24 (not proof of global strength)`);

for(const f of COST_CASES){const g=position(f,false,1),before=snapshot(g);assert.ok(resolveChoice(g,chooseCpuAction(g,{track:'discovery',difficulty:'hard'})));assert.ok(resolveChoice(g,chooseCpuAction(g,{track:'discovery',difficulty:'easy'})));assert.deepEqual(snapshot(g),before);}
// Actual free-action state: Chroma can retain the turn while moving toward an
// en-passant start. Search must not consume resources or the RNG while previewing
// continuations (regardless of which legal intent the difficulty selects).
const bonus=newGame('chroma','excalibur','4k3/3p4/8/8/4P3/8/8/4K3 w - - 0 1',{rapid:true,seed:1});
const {playSpell,playMove,spellActions}=await import('../public/echiquier/engine.mjs?v=20.0');
assert.ok(playSpell(bonus,'thorns','e4'));assert.ok(playMove(bonus,'d7','d5'));
assert.ok(spellActions(bonus,'thornstep').some(a=>a.to==='e5'));
const bonusBefore=snapshot(bonus);
for(const difficulty of ['easy','hard'])assert.ok(resolveChoice(bonus,chooseCpuAction(bonus,{track:'discovery',difficulty})));
assert.deepEqual(snapshot(bonus),bonusBefore);
console.log('PASS actual bonus state safe to inspect without consuming it');
assert.ok(STRATEGY_BUDGET.rootStates>0&&STRATEGY_BUDGET.replyMateChecksPerRoot>0&&STRATEGY_BUDGET.rootStates<=24&&STRATEGY_BUDGET.replyMateChecksPerRoot<=6);
const terminal=newGame('excalibur','excalibur','7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',{rapid:true,seed:1});
assert.equal(chooseCpuAction(terminal,{track:'discovery',difficulty:'hard'}),null);
assert.equal(chooseCpuAction(terminal,{track:'discovery',difficulty:'easy'}),null);
console.log('PASS opening legality, fixed deterministic budget, and no move after terminal state');

// A23e: the highest material capture can be stalemate. Both seats and seeds
// must prefer a non-terminal position with a material advantage instead.
const stalemateFixture={white:'excalibur',black:'excalibur',fen:'7k/8/4K1n1/8/8/8/6Q1/8 w - - 0 1'};
const {simulateLegalOption,outcome}=await import('../public/echiquier/engine.mjs?v=20.0');
for(const mirror of [false,true])for(const seed of [1,42]){
 const g=position(stalemateFixture,mirror,seed),before=snapshot(g);
 const trap=resolveChoice(g,{type:'move',from:mirror?'g7':'g2',to:mirror?'g3':'g6'});
 assert.equal(outcome(simulateLegalOption(g,trap.a,trap.id))?.reason,'Pat','engine verifies the capture as a genuine stalemate');
 const picked=chooseCpuAction(g,{track:'discovery',difficulty:'hard'}),assessment=measureTactical(g,picked);
 assert.notEqual(assessment.terminal,'draw','Hard should not squander a material advantage with stalemate');
 assert.ok(assessment.materialAfter>0,'non-drawing move keeps a material advantage');
 assert.deepEqual(snapshot(g),before,'no mutation while scoring the draw');
 assert.deepEqual(chooseCpuAction(g,{track:'progression',difficulty:'hard'}),cpuChoice(g),'Progression unchanged');
}
console.log('PASS Hard avoids genuine stalemate from material advantage, both seats and seeds');
