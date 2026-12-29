import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs?v=20.0';
import {lessons} from '../public/echiquier/academy-p12.mjs';
import {encodeCanonical,decodeCanonical} from '../public/echiquier/match-codec.mjs';

const identifiers=E.FRAME_TIERS.slice(0,2).flatMap(t=>t.keys);
const dispatch=(g,s)=>s.kind==='move'?E.playMove(g,s.from,s.to,s.promotion):E.playSpell(g,s.spellId,s.from,s.to);
test('P1/P2 roster et couverture exacte : 17 modules, 51 pouvoirs, 17 passifs, 17 exercices tactiques',()=>{
 assert.deepEqual(lessons.map(l=>l.id),identifiers);
 assert.equal(lessons.length,17);
 const ids=[];
 for(const l of lessons){
  assert.equal(l.isolated,true);assert.equal(l.steps.length,5);
  assert.deepEqual(l.steps.slice(0,3).map(s=>s.expectedSpell),E.FRAMES[l.id].spells.map(sp=>sp.id));
  assert.equal(l.steps[3].id,l.id+'-passive');assert.equal(l.steps[4].id,l.id+'-challenge');
  ids.push(...l.steps.map(s=>s.id));
 }
 assert.equal(new Set(ids).size,85);
});
for(const lesson of lessons)for(const step of lesson.steps)test(lesson.id+' / '+step.id,()=>{
 const g=step.createGame(),initial=E.snapshot(g),copy=step.createGame(),s=step.solution;
 assert.equal(g.frames.w,lesson.id);assert.equal(g.chess.turn(),step.learnerSide||'w');
 assert.notEqual(g,copy);assert.notEqual(g.chess,copy.chess);
 assert.deepEqual(E.snapshot(copy),initial);assert.deepEqual(E.snapshot(decodeCanonical(encodeCanonical(g))),initial);assert.equal(step.verify(g).ok,false);
 assert.equal(typeof step.objective,'string');assert.ok(step.objective.length>20);
 assert.ok(step.hint.length>15);assert.match(step.focusSquare,/^[a-h][1-8]$/);
 assert.equal(step.expectedMode,s.kind);assert.equal(step.expectedSpell,s.spellId);
 assert.equal(E.snapshot(g).fen,initial.fen);
 // Wrong legal action must be refused by teaching validation, without mutating game.
 const legalMoves=E.normalMoves(copy);
 const wrong=legalMoves.find(m=>s.kind==='spell'||m.from!==s.from);
 assert.ok(wrong,'alternative legal move to distinguish incorrect exercise');
 assert.ok(E.playMove(copy,wrong.from,wrong.to,wrong.promotion));const wrongSnapshot=E.snapshot(copy);
 assert.equal(step.verify(copy).ok,false);assert.deepEqual(E.snapshot(copy),wrongSnapshot);
 assert.equal(dispatch(g,{kind:'move',from:'a1',to:'a1'}),false);assert.deepEqual(E.snapshot(g),initial);
 assert.ok(dispatch(g,s),'solution légale '+JSON.stringify(s));const after=E.snapshot(g);assert.deepEqual(E.snapshot(decodeCanonical(encodeCanonical(g))),after);
 assert.equal(step.verify(g).ok,true,JSON.stringify(step.verify(g)));
 assert.deepEqual(E.snapshot(g),after,'validation is pure');
 assert.ok(step.successText(g).length>20);assert.deepEqual(E.snapshot(g),after);
 assert.deepEqual(E.snapshot(step.createGame()),initial,'reset déterministe après erreur et réussite');
});
const stepOf=(frame,step)=>lessons.find(x=>x.id===frame).steps.find(s=>s.id===frame+'-'+step);
for(const [frame,step,from,to] of [
 ['volt','speed','e2','f4'],['harrow','pact','d4','d4'],
 ['nyx','bolts','d6','d6'],['voruna','dynar','d3','c4'],
])test('Autre choix légal du même pouvoir ne vaut pas réussite / '+frame+'-'+step,()=>{
 const s=stepOf(frame,step),g=s.createGame();
 assert.ok(E.playSpell(g,s.expectedSpell,from,to));const snap=E.snapshot(g);
 assert.equal(s.verify(g).ok,false);assert.deepEqual(E.snapshot(g),snap);
});
test('Dernier rempart accepte une autre case de la même colonne si l’effet est identique',()=>{
 const s=stepOf('styanax','laststand'),g=s.createGame();assert.ok(E.playSpell(g,'laststand','d1','d1'));assert.equal(s.verify(g).ok,true);
});
test('Clés composites et bonus utilisent la source ou la première sélection réellement visible',()=>{
 assert.equal(stepOf('garuda','bloodletting').focusSquare,'a2');
 assert.equal(stepOf('voruna','raksh').focusSquare,'c3');
 assert.equal(stepOf('voruna','ulfrun').focusSquare,'d3');
 assert.equal(stepOf('chroma','challenge').focusSquare,'d3');
});
