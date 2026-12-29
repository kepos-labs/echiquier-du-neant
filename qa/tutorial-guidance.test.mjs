import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {loadAcademyRegistry,evaluateAcademyStep,createAcademyRegistry} from '../public/echiquier/academy-core.mjs';
import {createTutorialController,TUTORIAL_LESSONS,evaluateTutorialStep} from '../public/echiquier/tutorial.mjs';
const registry=await loadAcademyRegistry();
function harness(registryArg=registry,{delayed=false}={}){
 let game=null;
 const controller=createTutorialController({
  isDiscoveryTrack:()=>true,isAcademyTrack:()=>true,academyRegistry:registryArg,academyStorage:null,
  getGame:()=>game,loadGame:g=>game=g,applyReply:i=>E.playMove(game,i.from,i.to,i.promotion),onExit:()=>{game=null;},
  doc:null,reducedMotion:()=>!delayed,replyDelayMs:1000,
 });
 return {controller,game:()=>game};
}
const intentions=(g,kind,id)=>kind==='move'?E.normalMoves(g):E.spellActions(g,id);
const key=a=>[a.from,a.to,a.promotion??''].join('|');
const play=(g,i,a)=>i.kind==='move'?E.playMove(g,a.from,a.to,a.promotion):E.playSpell(g,i.spellId,a.from,a.to);
// Independent acceptance inventory from all legal same-mode intents verified
// with fixture outcomes, not from UI click heuristics or controller internals.
const acceptedAlternatives={
 'mag-polarize':['e3|d3|'],'mag-crush':['d6|c6|'],'harrow-pact':['e4|d4|'],'nyx-bolts':['f6|d6|'],
 'styanax-laststand':['d8|d8|','d7|d7|','d6|d6|','d5|d5|','d3|d3|','d2|d2|','d1|d1|'],
 'saryn-defi':['h8|h7|','h8|g7|'],'ash-passif':['h8|h7|','h8|g7|'],'ash-defi':['d6|f6|','d6|g6|','d6|h6|','d6|c6|','d6|b6|','d6|a6|'],'gara-passif':['a1|a2|','a1|b2|'],
 'lavos-probe':['d8','d7','d6','d5','d3','d2','d1'].map(s=>'mode:file|'+s+'|'),
 'lavos-defi':['a4','b4','c4','e4','f4','g4','h4'].map(s=>'mode:rank|'+s+'|'),
 'zephyr-tornado':['b4','c4','d4','e4','f4','g4','h4'].map(s=>'mode:right|'+s+'|'),
 'zephyr-challenge-aegis':['b4','c4','d4','e4','f4','g4','h4'].map(s=>'mode:right|'+s+'|'),
 'follie-pleinair':['a3|a5|'],'grendel-nourish':['f4|d4|'],'koumei-kumihimo':['c6|c4|'],'koumei-stasis':['c6|c4|'],'koumei-challenge-barrage':['a5|a3|'],
};
for(const lesson of registry.list)test('guided module '+lesson.id,()=>{
 const {controller:c,game}=harness();
 assert.ok(c.startModule(lesson.id));
 for(const [index,s] of lesson.steps.entries()){
  const g=game(),i=s.solution,id=i.spellId??null,legal=intentions(g,i.kind,id),before=E.snapshot(g),allowed=c.allowedActions(i.kind,id,legal);
  const expected=[key(i),...(acceptedAlternatives[s.id]??[])].sort();
  assert.deepEqual(allowed.map(key).sort(),expected,s.id+' exact guided intentions');
  assert.ok(allowed.every(a=>legal.includes(a)),s.id+' preserves original object identity');
  assert.deepEqual(E.snapshot(g),before,s.id+' guidance is pure');
  assert.deepEqual(c.allowedActions(i.kind==='move'?'spell':'move',i.kind==='move'?'pull':null,legal),[],s.id+' rejects wrong mode');
  if(i.kind==='spell')assert.deepEqual(c.allowedActions('spell','unrelated',legal),[],s.id+' rejects wrong spell');
  if(legal.length>allowed.length)assert.ok(legal.some(a=>!allowed.includes(a)),s.id+' rejects legal action outside guidance');
  for(const a of allowed){const h=s.createGame();assert.ok(play(h,i,a),s.id+' legal guided action');assert.equal(evaluateAcademyStep(s,h).ok,true,s.id+' actual effect for every offered alternative');}
  const a=allowed.find(a=>key(a)===key(i));assert.ok(play(g,i,a));c.onActionCommitted(g);
  assert.equal(c.getState().status,index===lesson.steps.length-1?'module_done':'step_done');
  assert.deepEqual(c.allowedActions(i.kind,id,legal),[],s.id+' locks after commit');
  if(index<lesson.steps.length-1)assert.ok(c.goNext());
 }
 assert.equal(c.getAcademyProgress()[lesson.id].length,lesson.steps.length);
 c.cleanup();
});
test('all 341 academy exercises plus six fundamentals constrained to exact legal intentions; alternatives preserve effect',()=>{
 assert.equal(registry.list.reduce((n,l)=>n+l.steps.length,0),341);
 const firsts={mag:['d3','d4'],volt:['e3','e4'],excalibur:['d6']};
 const seconds={mag:['d5'],volt:['a3','a4','a5','a6'],excalibur:['d6']};
 for(const lesson of TUTORIAL_LESSONS)for(const first of firsts[lesson.id]){
  const {controller:c,game}=harness();assert.ok(c.startLesson(lesson.id));
  const sources={mag:['d2','d7'],volt:['d2','a1'],excalibur:['d4','d4']}[lesson.id];
  for(const [idx,destinations] of [firsts[lesson.id],seconds[lesson.id]].entries()){
   const s=lesson.steps[idx],g=game(),kind=s.expectedMode,id=s.expectedSpell??null,legal=intentions(g,kind,id),allowed=c.allowedActions(kind,id,legal);
   assert.deepEqual(allowed.map(key).sort(),destinations.map(t=>[sources[idx],t,''].join('|')).sort());
   for(const a of allowed){ // test each effect on reconstructed isolated history
    const copy=harness();copy.controller.startLesson(lesson.id);
    if(idx){const p=lesson.steps[0];assert.ok(play(copy.game(),{kind:p.expectedMode,spellId:p.expectedSpell},{from:sources[0],to:first}));copy.controller.onActionCommitted(copy.game());}
    assert.ok(play(copy.game(),{kind,spellId:id},a));assert.notEqual(evaluateTutorialStep(lesson,idx,copy.game()).outcome,'retry');
   }
   assert.ok(play(g,{kind,spellId:id},allowed.find(a=>a.to===(idx?destinations[0]:first))));c.onActionCommitted(g);
  }
  assert.equal(c.getState().status,'lesson_done');
 }
});
test('outside lesson unchanged by identity, no solution fails closed, waiting/retry locks, post-commit remains authoritative',()=>{
 const {controller:c,game}=harness();let arr=Object.freeze([{from:'a1',to:'a2'}]);
 assert.strictEqual(c.allowedActions('move',null,arr),arr);
 c.startLesson('mag');
 const g=game();assert.ok(E.playMove(g,'c5','c6'));c.onActionCommitted(g);assert.equal(c.getState().status,'retry');assert.deepEqual(c.allowedActions('move',null,arr),[]);
 c.cleanup();assert.strictEqual(c.allowedActions('move',null,arr),arr);
 const d=harness(registry,{delayed:true});d.controller.startLesson('mag');assert.ok(E.playMove(d.game(),'d2','d3'));d.controller.onActionCommitted(d.game());assert.equal(d.controller.getState().status,'waiting_reply');assert.deepEqual(d.controller.allowedActions('move',null,arr),[]);d.controller.cleanup();
 const mag=registry.get('mag');const noSolution=createAcademyRegistry([{...mag,steps:mag.steps.map(s=>({...s,solution:undefined}))}],{requireFull:false});const synthetic=harness(noSolution);assert.ok(synthetic.controller.startModule('mag'));assert.deepEqual(synthetic.controller.allowedActions('spell','pull',arr),[]);
});
test('specific interception/direction choices remain guided even when effect-only verifier accepts another click',()=>{
 for(const [frame,stepId,to] of [['volt','volt-challenge','e4'],['dagath','dagath-rakhali','b4']]){
  const lesson=registry.get(frame),step=lesson.steps.find(s=>s.id===stepId),i=step.solution,g=step.createGame();
  const legals=E.spellActions(g,i.spellId),alternate=legals.find(a=>a.from===i.from&&a.to===to);
  assert.ok(alternate,'alternate is a genuine engine action');
  assert.ok(play(g,i,alternate));assert.equal(evaluateAcademyStep(step,g).ok,true,'same resolution alone is not the explicit objective');
  const {controller:c,game}=harness();c.startModule(frame);
  while(c.getState().stepIndex<lesson.steps.indexOf(step)){
   const s=lesson.steps[c.getState().stepIndex];assert.ok(play(game(),s.solution,s.solution));c.onActionCommitted(game());c.goNext();
  }
  assert.deepEqual(c.allowedActions('spell',i.spellId,legals).map(key),[key(i)]);
 }
});
test('Nidus mutation exposes only selected promotion, not other legal forms',()=>{
 const lesson=registry.get('nidus'),step=lesson.steps.find(s=>s.solution.promotion),g=step.createGame();
 const legal=E.normalMoves(g,step.solution.from).filter(a=>a.to===step.solution.to);
 assert.ok(legal.some(a=>a.promotion!==step.solution.promotion),'different legal promotion exists');
 const {controller:c,game}=harness();c.startModule('nidus');
 while(c.getState().stepIndex<lesson.steps.indexOf(step)){
  const s=lesson.steps[c.getState().stepIndex];assert.ok(play(game(),s.solution,s.solution));c.onActionCommitted(game());c.goNext();
 }
 assert.deepEqual(c.allowedActions('move',null,legal).map(key),[key(step.solution)]);
});
