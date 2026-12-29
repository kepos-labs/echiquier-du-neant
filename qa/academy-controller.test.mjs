import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {ACADEMY_STORAGE_KEY,ACADEMY_FRAME_IDS,createAcademyRegistry,createAcademyProgress,evaluateAcademyStep} from '../public/echiquier/academy-core.mjs';
import {createTutorialController,tutorialLockPresentation} from '../public/echiquier/tutorial.mjs';
const lab=(f,fen='7k/8/8/8/8/8/3P4/K7 w - - 0 1')=>E.newGame(f,'volt',fen,{rapid:true,seed:9});
function step(id,kind,createGame,verify,expectedSpell,learnerSide){return {id,title:id,objective:'Objectif '+id,hint:'Indice '+id,focusSquare:'d2',expectedMode:kind,expectedSpell,learnerSide,createGame,verify:g=>({ok:verify(g),reason:'Effet attendu absent'}),successText:()=>`Effet vérifié : ${id}`};}
const mag={id:'mag',isolated:true,tagline:'Contrôle',cooldownNote:'Scénario préparé',steps:[
 step('mag-passive','move',()=>lab('mag'),g=>g.chess.get('d3')?.type==='p'),
 step('mag-pull','spell',()=>lab('mag','7k/3p4/8/8/8/8/3P4/K7 w - - 0 1'),g=>g.chess.get('d5')?.color==='b','pull'),
 step('mag-polarize','spell',()=>lab('mag','7k/8/8/8/8/8/8/KNB5 w - - 0 1'),g=>g.chess.get('b1')?.type==='b'&&g.chess.get('c1')?.type==='n','polarize'),
 step('mag-crush','spell',()=>lab('mag','7k/8/2nr4/8/2P5/8/8/K7 w - - 0 1'),g=>g.chess.get('c6')?.type==='r'&&g.chess.get('d6')?.type==='n','crush'),
 step('mag-observer','move',()=>lab('mag','7k/8/8/8/8/8/3P4/K7 b - - 0 1'),g=>g.chess.get('g8')?.color==='b',undefined,'b'),
]};
// Metadata-only QA stubs are intentionally not shipped in the public roster.
const fake=id=>({id,isolated:true,tagline:E.FRAMES[id].role,cooldownNote:'Fixture de contrat',steps:[step(id+'-p','move',()=>lab(id),()=>true),...E.FRAMES[id].spells.map(sp=>step(id+'-'+sp.id,'spell',()=>lab(id),()=>true,sp.id))]});
const reg=createAcademyRegistry([mag,fake('koumei')],{requireFull:false});
function db(raw=null){let value=raw;const writes=[];return {writes,store:{getItem:k=>{assert.equal(k,ACADEMY_STORAGE_KEY);return value;},setItem:(k,v)=>{writes.push(k);value=v;}},read:()=>value};}
function harness({storage=db(),registry=reg,allowed=true}={}){
 let game=null,exits=0,loads=0,lockChanges=0,route=allowed;const focus=[];
 const ctrl=createTutorialController({isDiscoveryTrack:()=>false,isAcademyTrack:()=>route,academyRegistry:registry,academyStorage:storage.store,loadGame:g=>{loads++;game=g;},applyReply:()=>{throw Error('isolated step attempted scripted reply');},onExit:()=>{exits++;game=null;},onLockChange:()=>lockChanges++,getGame:()=>game,focusOn:s=>focus.push(s),doc:null});
 return {ctrl,storage,game:()=>game,stats:()=>({exits,loads,lockChanges}),route:v=>route=v,move:(a,b)=>{assert.ok(E.playMove(game,a,b));ctrl.onActionCommitted(game);},spell:(id,a,b)=>{assert.ok(E.playSpell(game,id,a,b));ctrl.onActionCommitted(game);}};
}
test('registry derives exact 67 IDs, tiers and principal powers from engine; unknown/partial/duplicate fail closed',()=>{
 const complete=createAcademyRegistry(ACADEMY_FRAME_IDS.map(id=>id==='mag'?mag:fake(id)));assert.equal(complete.list.length,67);assert.equal(complete.list.flatMap(l=>E.FRAMES[l.id].spells).length,201);assert.deepEqual(complete.list.map(l=>l.id),ACADEMY_FRAME_IDS);
 assert.equal(complete.filter('5','kouméi')[0].id,'koumei');assert.equal(complete.filter('1').length,3);assert.equal(complete.filter('2').length,14);assert.deepEqual(complete.filter('5').map(l=>l.id),E.FRAME_TIERS[4].keys);
 assert.throws(()=>createAcademyRegistry([mag]),/roster incomplet/);assert.throws(()=>createAcademyRegistry([mag,mag],{requireFull:false}),/dupliqué/);assert.throws(()=>createAcademyRegistry([{...mag,steps:mag.steps.filter(s=>s.id!=='mag-pull')}],{requireFull:false}),/non couverts/);
});
test('module starts independently of Discovery/profile, validates only committed effects, holds result until explicit next',()=>{
 const x=harness(),{ctrl,storage}=x;assert.equal(ctrl.startLesson('mag'),false);assert.equal(ctrl.startModule('mag'),true);assert.equal(ctrl.getState().stepIndex,0);assert.equal(ctrl.getLearnerSide(),'w');
 const before=E.snapshot(x.game());ctrl.onActionCommitted(x.game());assert.equal(ctrl.getState().status,'retry');assert.deepEqual(E.snapshot(x.game()),before);assert.equal(storage.writes.length,0);
 ctrl.resetCurrentStep();x.move('a1','b1');assert.equal(ctrl.getState().status,'retry');assert.equal(ctrl.isInputLocked(),true);assert.equal(ctrl.goNext(),false);assert.equal(storage.writes.length,0);
 ctrl.resetCurrentStep();assert.equal(x.game().chess.get('a1').type,'k');x.move('d2','d3');assert.equal(ctrl.getState().status,'step_done');assert.equal(ctrl.getState().stepIndex,0);assert.equal(ctrl.isInputLocked(),true);assert.equal(x.game().chess.get('d3').type,'p');assert.equal(storage.writes.length,1);
 ctrl.onActionCommitted(x.game());assert.equal(storage.writes.length,1,'duplicate callbacks do not grant progress');assert.match(tutorialLockPresentation('step_done')[1],/étape suivante/);
 ctrl.goNext();assert.equal(ctrl.getState().stepIndex,1);assert.equal(x.game().chess.get('d7').color,'b');assert.equal(x.game().log.length,0);x.spell('pull','d7','d5');assert.equal(ctrl.getState().status,'step_done');
 ctrl.goNext();x.spell('polarize','b1','c1');assert.equal(ctrl.getState().status,'step_done');ctrl.goNext();x.spell('crush','c6','d6');assert.equal(ctrl.getState().status,'step_done');
 ctrl.goNext();assert.equal(ctrl.getLearnerSide(),'b');assert.equal(x.game().chess.turn(),'b');x.move('h8','g8');assert.equal(ctrl.getState().status,'module_done');assert.deepEqual(ctrl.getState().completed,['mag']);assert.deepEqual(JSON.parse(storage.read()).modules.mag,mag.steps.map(s=>s.id));assert.equal(storage.writes.every(k=>k===ACADEMY_STORAGE_KEY),true);
 ctrl.goNext();assert.equal(ctrl.isActive(),false);assert.equal(x.stats().exits,1);assert.equal(ctrl.getLearnerSide(),'w');
});
test('resume after recreation, replay/reset and route restriction preserve correct progress semantics',()=>{
 const storage=db(JSON.stringify({version:1,modules:{koumei:['koumei-p']}})),x=harness({storage});x.ctrl.startModule('mag');x.move('d2','d3');x.ctrl.exit();const y=harness({storage});y.route(false);assert.equal(y.ctrl.startModule('mag'),false);y.route(true);assert.equal(y.ctrl.startModule('mag'),true);assert.equal(y.ctrl.getState().stepIndex,1);
 y.ctrl.replayCurrentLesson();assert.equal(y.ctrl.getState().stepIndex,0);const retained={mag:['mag-passive'],koumei:['koumei-p']};assert.deepEqual(y.ctrl.getAcademyProgress(),retained);const writes=storage.writes.length;assert.equal(y.ctrl.resetAll(),false);assert.equal(y.ctrl.getState().resetConfirmation,true);assert.deepEqual(y.ctrl.getAcademyProgress(),retained);assert.equal(storage.writes.length,writes);y.ctrl.resetCurrentStep();assert.equal(y.ctrl.getState().resetConfirmation,false);assert.equal(y.ctrl.resetAll(),false);assert.equal(y.ctrl.resetAll(),true);assert.deepEqual(y.ctrl.getAcademyProgress(),{koumei:['koumei-p']});assert.equal(y.ctrl.getState().stepIndex,0);assert.ok(storage.writes.every(k=>k===ACADEMY_STORAGE_KEY));
});
test('only correct kind of committed action can pass even if a fixture predicate already holds; verifier exceptions refuse',()=>{
 const game=lab('mag');assert.equal(evaluateAcademyStep(mag.steps[0],game).ok,false);assert.ok(E.playMove(game,'d2','d3'));assert.equal(evaluateAcademyStep({...mag.steps[0],expectedMode:'spell',expectedSpell:'pull'},game).ok,false);assert.equal(evaluateAcademyStep({...mag.steps[0],verify:()=>{throw Error('failed');}},game).ok,false);
});
test('local progress filters unknown values and survives storage failure without modifying unrelated keys',()=>{
 const storage=db(JSON.stringify({version:1,modules:{mag:['mag-passive','fake','mag-passive'],attacker:['unknown']}}));const p=createAcademyProgress(reg,storage.store);assert.deepEqual(p.snapshot(),{mag:['mag-passive']});assert.equal(p.firstUnfinished('mag'),1);assert.equal(p.mark('mag','fake'),false);assert.equal(storage.writes.length,0);
 const unavailable=createAcademyProgress(reg,{getItem(){throw Error();},setItem(){throw Error();}});assert.equal(unavailable.mark('mag','mag-passive'),true);assert.deepEqual(unavailable.snapshot(),{mag:['mag-passive']});assert.equal(unavailable.summary().storageIssue,true);
});
