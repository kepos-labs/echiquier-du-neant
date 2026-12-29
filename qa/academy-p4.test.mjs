import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {lessons} from '../public/echiquier/academy-p4.mjs';
assert.deepEqual(lessons.map(l=>l.id),E.FRAME_TIERS[3].keys);
assert.ok(lessons.every(l=>l.steps.length===5));
assert.equal(new Set(lessons.flatMap(l=>l.steps.map(s=>s.id))).size,105);
const demonstrated=[];
let rejectedSameSource=0,rejectedWrongMove=0;
for(const lesson of lessons)for(const step of lesson.steps)test(step.id,()=>{
 const g=step.createGame(),before=JSON.stringify(E.snapshot(g)),i=step.solution;
 assert.equal(g.frames.w,lesson.id);assert.equal(g.chess.turn(),step.learnerSide??'w');assert.equal(E.isCheck(g,'w'),false,'initial king not in check');assert.equal(E.isCheck(g,'b'),false,'opponent not already in check');
 assert.deepEqual(E.snapshot(step.createGame()),E.snapshot(g),'deterministic isolated reset');
 assert.equal(step.verify(g).ok,false,'not already completed');assert.equal(JSON.stringify(E.snapshot(g)),before,'pure rejection');
 const result=i.kind==='spell'?E.playSpell(g,i.spellId,i.from,i.to):E.playMove(g,i.from,i.to,i.promotion);
 assert.ok(result,'solution is actually legal');
 const after=JSON.stringify(E.snapshot(g)),verified=step.verify(g);assert.equal(verified.ok,true,JSON.stringify({verified,last:g.last,log:g.log.at(-1),solution:i}));
 assert.equal(JSON.stringify(E.snapshot(g)),after,'verify pure');assert.ok(step.successText(g).length);assert.deepEqual(JSON.stringify(E.snapshot(step.createGame())),before,'reset after solving');
 if(i.kind==='spell')demonstrated.push(lesson.id+':'+i.spellId);
 const other=step.createGame(),alts=i.kind==='spell'?E.spellActions(other,i.spellId,i.from):E.normalMoves(other,i.from);
 const alternative=alts.find(a=>a.to!==i.to);
 if(alternative){
  const played=i.kind==='spell'?E.playSpell(other,i.spellId,i.from,alternative.to):E.playMove(other,i.from,alternative.to,alternative.promotion);
  assert.ok(played);
  const state=JSON.stringify(E.snapshot(other)),v=step.verify(other);
  // Rakhali clicks b4 and c4 select an equivalent line and resolve identically.
  if(step.id==='dagath-rakhali'&&alternative.to==='b4')assert.equal(v.ok,true);
  else{assert.equal(v.ok,false,'reject alternative target');rejectedSameSource++;}
  assert.equal(JSON.stringify(E.snapshot(other)),state);
 }
 const wrong=step.createGame();
 const w=Object.keys(wrong.ids).flatMap(from=>E.normalMoves(wrong,from).map(m=>({from,...m}))).find(m=>i.kind==='spell'||m.from!==i.from);
 if(w){assert.ok(E.playMove(wrong,w.from,w.to,w.promotion));assert.equal(step.verify(wrong).ok,false,'reject another ordinary move');rejectedWrongMove++;}
});
test('all 63 P4 powers have a played exercise, each lesson has formation/passive and challenge',()=>{
 const expected=E.FRAME_TIERS[3].keys.flatMap(f=>E.FRAMES[f].spells.map(sp=>f+':'+sp.id));
 assert.equal(expected.length,63);assert.deepEqual([...new Set(demonstrated)].sort(),expected.sort());
 assert.ok(lessons.every(l=>l.steps.some(s=>s.id===l.id+'-passive')&&l.steps.some(s=>s.id===l.id+'-challenge')));
 assert.equal(rejectedSameSource,49);assert.ok(rejectedWrongMove>=95,`${rejectedWrongMove} wrong moves rejected`);
 console.log(`${rejectedSameSource} alternative targets rejected, ${rejectedWrongMove} unrelated ordinary moves rejected; one equivalent Rakhali line accepted.`);
});
test('réactifs P4 : le joueur Noir déclenche réellement le passif sans réponse préparée',()=>{
 for(const [id,from,to,assertEffect] of [
  ['dagath','d5','d4',g=>E.stunnedAt(g,'d4')&&g.grave.w.some(p=>p.id==='w:d4')],
  ['xaku','d5','d4',g=>g.ids.d4==='w:d4'&&g.ids.d5==='b:d5'&&g.team.w.evadeUsed&&!g.grave.w.length],
  ['wukong','d5','d3',g=>g.ids.d3==='b:d5'&&g.ids.d2==='w:d3'&&g.team.w.immortalUsed&&!g.grave.w.length],
  ['caliban','d6','d4',g=>g.ids.d4==='b:d6'&&g.ids.d3==='w:d3'&&g.team.w.adaptKind==='r'&&g.team.w.adaptUntil>g.ply],
 ]){
  const step=lessons.find(l=>l.id===id).steps.find(s=>s.id===id+'-passive'),g=step.createGame();
  assert.equal(step.learnerSide,'b',id);assert.equal(g.chess.turn(),'b');assert.equal(g.log.length,0);
  assert.equal(step.verify(g).ok,false);assert.equal(Boolean(assertEffect(g)),false);
  assert.ok(E.normalMoves(g,from).some(m=>m.to===to));assert.ok(E.playMove(g,from,to));assert.equal(g.log.length,1);
  assert.ok(assertEffect(g),id);assert.equal(step.verify(g).ok,true);
  const wrong=step.createGame();assert.ok(E.playMove(wrong,'h8','g8'));assert.equal(step.verify(wrong).ok,false);assert.equal(Boolean(assertEffect(wrong)),false);
 }
});
