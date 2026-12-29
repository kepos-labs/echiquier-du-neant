// Reproducible, small synthetic benchmark. Usage: node qa/cpu-strategy.bench.mjs normal|all [output]
import {performance} from 'node:perf_hooks';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {cpuChoice,snapshot} from '../public/echiquier/engine.mjs?v=20.0';
import {TACTICAL_CASES,COST_CASES,SEEDS,position,actionId,resolveChoice,measureTactical,meetsGoal} from './cpu-strategy-fixtures.mjs';
const mode=process.argv[2]||'all';assert.ok(['normal','all'].includes(mode));
const strategy=mode==='all'?await import('../public/echiquier/cpu-strategy.mjs'):null;
const profiles=mode==='all'?['normal','easy','hard']:['normal'];
const results=[];
for(const profile of profiles){
 for(const f of [...TACTICAL_CASES,...COST_CASES])for(const mirror of f.fen?[false,true]:[false])for(const seed of SEEDS){
  const g=position(f,mirror,seed),before=snapshot(g);const start=performance.now();
  const picked=profile==='normal'?cpuChoice(g):strategy.chooseCpuAction(g,{track:'discovery',difficulty:profile});
  const ms=Math.round((performance.now()-start)*100)/100;
  assert.ok(resolveChoice(g,picked),`${f.id}: illegal selection`);assert.deepEqual(snapshot(g),before,`${f.id}: chooser mutated state`);
  const metrics=f.fen?measureTactical(g,picked):null;
  results.push({profile,fixture:f.id,mirror,seat:g.chess.turn(),seed,choice:actionId(picked),ms,...(metrics?{goal:f.goal,success:meetsGoal(f.goal,metrics),...metrics}:{})});
 }
}
const serialized=JSON.stringify({seedSet:SEEDS,limits:'Tactical fixed fixtures only; no real matches or bonus-chain oracle. Timings are local single-run samples.',results},null,2)+'\n';
if(process.argv[3])await writeFile(process.argv[3],serialized,'utf8');else process.stdout.write(serialized);
