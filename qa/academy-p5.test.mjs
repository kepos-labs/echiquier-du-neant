import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {lessons} from '../public/echiquier/academy-p5.mjs';
const expected=E.FRAME_TIERS.at(-1).keys;
const state=g=>JSON.stringify(E.snapshot(g));
const play=(g,i)=>i.kind==='move'?E.playMove(g,i.from,i.to,i.promotion):E.playSpell(g,i.spellId,i.from,i.to);
const legal=(g,i)=>i.kind==='move'?E.normalMoves(g,i.from).some(a=>a.to===i.to&&(a.promotion??null)===(i.promotion??null)):E.spellActions(g,i.spellId,i.from).some(a=>a.to===i.to);
function alternate(g,i){const moves=E.normalMoves(g).map(m=>({kind:'move',from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})}));const diff=m=>JSON.stringify(m)!==JSON.stringify(i);
 return moves.find(m=>i.kind==='spell'||m.from!==i.from)||moves.find(diff)||E.availableSpells(g).flatMap(sp=>E.spellActions(g,sp.id).map(a=>({kind:'spell',spellId:sp.id,from:a.from,to:a.to}))).find(m=>i.kind!=='spell'||m.spellId!==i.spellId||m.from!==i.from);
}
test('P5 academy covers all five anomaly kits and exactly 15 canonical powers',()=>{
 assert.deepEqual(lessons.map(l=>l.id),expected);
 const ids=[];
 for(const lesson of lessons){assert.equal(lesson.isolated,true);assert.ok(lesson.tagline&&lesson.cooldownNote);assert.ok(lesson.steps.length>=5);assert.equal(new Set(lesson.steps.map(s=>s.id)).size,lesson.steps.length);
  const known=new Set(E.FRAMES[lesson.id].spells.map(sp=>sp.id));const taught=new Set(lesson.steps.flatMap(s=>known.has(s.expectedSpell)?[s.expectedSpell]:[]));assert.deepEqual([...taught].sort(),[...known].sort());ids.push(...taught);
  assert.ok(lesson.steps.some(s=>s.expectedMode==='move'||s.id.includes('passive')));assert.ok(lesson.steps.some(s=>s.id.includes('challenge')));
 }
 assert.equal(new Set(ids).size,15);
});
for(const lesson of lessons)for(const step of lesson.steps)test(`${lesson.id}: ${step.id}`,()=>{
 assert.ok(step.title&&step.objective&&step.hint&&/^[a-h][1-8]$/.test(step.focusSquare));assert.equal(step.expectedMode,step.solution.kind);if(step.expectedMode==='spell')assert.equal(step.expectedSpell,step.solution.spellId);
 const a=step.createGame(),b=step.createGame(),initial=state(a);assert.equal(a.chess.turn(),'w');assert.equal(a.frames.w,lesson.id);assert.equal(state(b),initial,'reset determinism');assert.notEqual(a,b);assert.equal(step.verify(a).ok,false,'exercise not completed by reading');assert.equal(state(a),initial,'validation pure');assert.equal(legal(a,step.solution),true,'solution from normal UI engine intents');assert.equal(state(a),initial,'legal discovery pure');
 const wrong=alternate(b,step.solution);assert.ok(wrong,'independent wrong legal option');assert.ok(play(b,wrong),'wrong choice is still a real action');const wrongState=state(b);assert.equal(step.verify(b).ok,false,'wrong action must not validate');assert.equal(state(b),wrongState);
 assert.ok(play(a,step.solution));const after=state(a);assert.deepEqual(step.verify(a),{ok:true});assert.equal(state(a),after);assert.ok(step.successText(a));assert.equal(state(a),after);assert.equal(state(step.createGame()),initial,'restart fresh after success');
});
for(const [id,from,to] of [['zephyr-tailwind','a4','g4'],['follie-sketch-anvil','mode:anvil','d3'],['sirius-sanctuary','mode:light','d2'],['grendel-nourish','d4','d4'],['koumei-kumihimo','c4','e4']])test(`Same spell and source but wrong effect: ${id}`,()=>{const s=lessons.flatMap(l=>l.steps).find(x=>x.id===id),g=s.createGame(),i={kind:'spell',spellId:s.expectedSpell,from,to};assert.ok(legal(g,i));assert.ok(play(g,i));assert.equal(s.verify(g).ok,false);});
for(const id of ['follie-pleinair','grendel-nourish'])test(`Unordered equivalent two-target command accepted: ${id}`,()=>{const s=lessons.flatMap(l=>l.steps).find(x=>x.id===id),g=s.createGame(),i={...s.solution,from:s.solution.to,to:s.solution.from};assert.ok(legal(g,i));assert.ok(play(g,i));assert.equal(s.verify(g).ok,true);});
