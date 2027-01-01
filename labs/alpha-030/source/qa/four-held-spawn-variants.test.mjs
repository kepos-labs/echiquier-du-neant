import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FOUR_FORMATION_REGISTRY as registry} from '../public/echiquier/four-formation-registry.mjs';
import {FOUR_SEATS,FOUR_TOPOLOGIES,FOUR_MAPS,createFourPosition,fourLegalActions} from '../public/echiquier/four-engine.mjs';
import {transposedFormation,seatFormation,assemble} from '../tools/four-formation-oracle.mjs';
import {variantFromChanges,precheck,verifyVariant,validateInvariant,search} from '../tools/four-held-spawn-variants.mjs';
const a=JSON.parse(await readFile(new URL('./oracles/four-held-spawn-candidates-1d053f9.json',import.meta.url),'utf8'));
const get=(frame,topology)=>a.rows.find(v=>v.frame===frame&&v.topology===topology);
test('independent held registry covers all 116 static HOLDs and does not alter any native formation admission',()=>{
 assert.equal(a.registrySha,registry.manifestSha);assert.equal(a.rows.length,116);assert.equal(new Set(a.rows.map(v=>v.frame+':'+v.topology)).size,116);
 for(const v of a.rows){const gate=registry.frames[v.frame].maps[registry.topologies.indexOf(v.topology)];assert.equal(gate[0],v.priorGate);assert.equal(gate[2],null);assert.equal(v.publicAdmission,'UNCHANGED_HOLD');}
 assert.deepEqual(a.summary,{HOLD_SPAWN:16,HOLD_LOGICAL:88,HOLD_TOPOLOGY_CYLINDER:6,REVIEWABLE_CLASSICAL_FORMATION_ONLY:6});
});
test('all proposed and retained audited variants preserve identity/ranks/group/rights and verify in four rotations and two modes',()=>{
 let starts=0,acts=0;
 for(const v of a.rows.filter(v=>v.verification)){
  const source=transposedFormation(v.frame,v.topology),candidate=variantFromChanges(source,v.changes),classic=transposedFormation('mag',v.topology);
  validateInvariant(source,candidate);
  const proof=verifyVariant(candidate,classic);
  assert.deepEqual(proof,v.verification);starts+=proof.starts;acts+=proof.firstActions;
  if(v.recommendation==='REVIEWABLE_CLASSICAL_FORMATION_ONLY')assert.equal(proof.geometry,'NATIVE_CLASSICAL');
  if(v.recommendation==='HOLD_LOGICAL')assert.equal(proof.geometry,'SOURCE_ENVELOPE_ONLY');
 }
 assert.equal(starts,1680);assert.equal(acts,11512);
});
test('all new variant placement slots remain disjoint across every pair of camp unions on all eight maps',()=>{
 for(const topology of FOUR_TOPOLOGIES){
  const union=Object.fromEntries(FOUR_SEATS.map(s=>[s,new Set()]));
  for(const frame of Object.keys(registry.frames)){
   const f=transposedFormation(frame,topology),v=get(frame,topology);
   for(const form of [f,...(v?.verification?[variantFromChanges(f,v.changes)]:[])])for(const seat of FOUR_SEATS)for(const p of seatFormation(form,seat))union[seat].add(p.square);
  }
  for(const [i,s] of FOUR_SEATS.entries())for(const t of FOUR_SEATS.slice(i+1))assert.ok([...union[s]].every(p=>!union[t].has(p)),topology+' '+s+'/'+t);
 }
});
test('Wukong, Sirius and Jade standard false proxy captures are not a reason to relocate native source units',()=>{
 for(const frame of ['wukong','siriusorion','jade'])for(const topology of ['cross','fortified','ring','obstacles','archipelago','archipelago_links']){
  const f=transposedFormation(frame,topology),c=transposedFormation('mag',topology),v=get(frame,topology);
  assert.equal(v.verdict,'RETAIN_HOLD_LOGICAL');assert.deepEqual(v.changes,{});
  const all=assemble(Object.fromEntries(FOUR_SEATS.map(s=>[s,f]))),g=createFourPosition({board:all.board,mode:'ffa',topology,turn:'s'});
  assert.ok(fourLegalActions(g).some(i=>i.kind==='move'&&g.board[i.to]),'proxy Queen captures must still exist '+frame+' '+topology);
  assert.ok(precheck(f,c).ok,'source envelope remains clear '+frame+' '+topology);
 }
});
test('bounded HOLDs are reproducible; Nidus insertion capacity and failed group shifts remain explicit',()=>{
 for(const [frame,topology,attempts] of [['xaku','cross',726],['kullervo','cross',157],['nidus','island_deployment',83]]){
  const f=transposedFormation(frame,topology),c=transposedFormation('mag',topology),res=search(f,c);
  assert.equal(res.verdict,'HOLD_NO_BOUNDED_VARIANT');assert.equal(res.attempts,attempts);
 }
 const n=transposedFormation('nidus','island_deployment'),u=n.placements.filter(p=>p.group==='main'&&p.xy[1]===2);
 const free=Array.from({length:8},(_,i)=>String.fromCharCode(100+i)+'3').filter(s=>!FOUR_MAPS.island_deployment.portals.some(p=>p.includes(s)));
 assert.deepEqual(u.map(p=>p.localSquare).sort(),free.sort());assert.equal(u.length,6);assert.ok(u.every(p=>p.type==='p'&&p.moved));
 for(const r of a.expanded.filter(v=>v.kind==='whole-detachment-lateral-shift')){
  const f=transposedFormation(r.frame,r.topology),c=transposedFormation('mag',r.topology),v=variantFromChanges(f,r.changes);validateInvariant(f,v);assert.equal(precheck(v,c).ok,false);assert.equal(r.verdict,'HOLD_GROUP_SHIFT');
 }
 for(const r of a.expanded.filter(v=>v.kind==='rank3-exhaustive-fixed-back-and-pawns'))assert.equal(r.passed.length,0);
});
test('Gauss Insertion mobility alternatives and Kullervo tradeoff remain separate review options, no auto admission',()=>{
 const gauss=a.mobility.find(v=>v.frame==='gauss'),kullervo=a.mobility.find(v=>v.frame==='kullervo');
 assert.equal(gauss.screenedSafe,37);assert.equal(kullervo.screenedSafe,7);assert.equal(gauss.options.length,2);assert.equal(kullervo.options.length,1);
 assert.deepEqual(gauss.options.map(v=>v.range),[[16,16],[33,33]]);assert.deepEqual(kullervo.options[0].range,[34,34]);
 for(const r of a.mobility)for(const option of r.options){const f=transposedFormation(r.frame,r.topology),c=transposedFormation('mag',r.topology),v=variantFromChanges(f,option.changes);validateInvariant(f,v);assert.deepEqual(verifyVariant(v,c),option.verification);}
 assert.equal(get('gauss','island_deployment').reviewRequired,'MOBILITY_TRADEOFF');assert.equal(get('kullervo','expedition').reviewRequired,'MOBILITY_TRADEOFF');
});
