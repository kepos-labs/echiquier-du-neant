import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as E from '../public/echiquier/engine.mjs?v=22.0';
import {lessons} from '../public/echiquier/academy-p4.mjs';
import {FOUR_SEATS,FOUR_MAPS,FOUR_STARTER_KITS,newFourGame,fourSquareAt} from '../public/echiquier/four-engine.mjs';
import {P4_PLAN} from './fixtures/four-p4-native-plan.mjs';
const selected=E.FRAME_TIERS[3].keys;
const getStep=(frame,id)=>lessons.find(l=>l.id===frame).steps.find(s=>s.id===frame+'-'+id);
const state=g=>JSON.stringify(E.snapshot(g));
const hash=g=>createHash('sha256').update(state(g)).digest('hex');
const pinned=JSON.parse(readFileSync(new URL('./fixtures/four-p4-baseline-witnesses.json',import.meta.url),'utf8'));
const play=(g,i)=>i.kind==='spell'?E.playSpell(g,i.spellId,i.from,i.to):E.playMove(g,i.from,i.to,i.promotion);
const square=(s,c)=>fourSquareAt(c,s.charCodeAt(0)-97,Number(s[1])-1);
const terrainContains=(top,q)=>FOUR_MAPS[top].holes.includes(q)||Object.values(FOUR_MAPS[top].clusters).some(c=>c.includes(q));
const formationPositions=id=>{const g=E.newGame(id,'volt');return Object.keys(g.ids).filter(s=>g.chess.get(s)?.color==='w');};

test('P4 plan covers exactly 21 real frames, 63 abilities and 21 passive oracle pairs',()=>{
 assert.deepEqual(P4_PLAN.map(f=>f.id),selected);
 assert.equal(new Set(P4_PLAN.flatMap(f=>f.spells.map(s=>f.id+':'+s.id))).size,63);
 assert.equal(pinned.witnesses.length,63);assert.equal(new Set(pinned.witnesses.map(w=>w.frame+':'+w.spell)).size,63);
 for(const f of P4_PLAN){
  assert.equal(f.spells.length,3);assert.equal(E.FORMATIONS[f.id],f.formation);assert.ok(f.passivePositive.length>25&&f.passiveNegative.length>20&&f.passiveOps.length>0);
  assert.deepEqual(f.spells.map(x=>x.id),E.FRAMES[f.id].spells.map(x=>x.id));
  assert.equal(formationPositions(f.id).length,f.pieces);
  for(const s of f.spells)assert.ok(s.positive.length>20&&s.negative.length>20&&s.ops.length>0, f.id+':'+s.id);
 }
});
for(const f of P4_PLAN){
 test(f.id+' passive historical demonstration and unrelated/illegal counterexample',()=>{
  const step=getStep(f.id,'passive'),g=step.createGame(),i=step.solution,before=state(g);
  assert.equal(step.verify(g).ok,false);assert.equal(state(g),before);
  assert.ok(play(g,i));assert.equal(step.verify(g).ok,true);assert.equal(E.isCheck(g,step.learnerSide??'w'),false);
  const control=step.createGame(),alternate=Object.keys(control.ids).flatMap(from=>E.normalMoves(control,from).map(m=>({from,to:m.to,promotion:m.promotion}))).find(m=>m.from!==i.from||m.to!==i.to||m.promotion!==i.promotion);
  if(alternate){assert.ok(E.playMove(control,alternate.from,alternate.to,alternate.promotion));assert.equal(step.verify(control).ok,false);}
  else{const before=state(control);assert.equal(E.playMove(control,i.from,i.from),false);assert.equal(state(control),before);}
 });
 for(const s of f.spells)test(f.id+':'+s.id+' exact metadata, legal witness and motor rejection',()=>{
  const sp=E.FRAMES[f.id].spells.find(x=>x.id===s.id);
  assert.deepEqual([sp.uses,sp.unlock||1,sp.cd],[s.uses,s.t,s.cd]);
  const normal=E.newGame(f.id,'volt',undefined,{rapid:false});
  assert.equal(normal.slots.w[s.id].remaining,s.uses);assert.equal(normal.slots.w[s.id].unlockAt,s.t-1);assert.equal(normal.slots.w[s.id].readyAt,s.t-1);
  // All P4 powers are locked at turn 1 under canonical rules, with the
  // explicit Uriel Soufre early resource exception only at later turns.
  assert.ok(E.info(normal,sp).wait>0);
  assert.equal(E.spellActions(normal,s.id).length,0);
  const step=getStep(f.id,s.id),g=step.createGame(),intent=step.solution,side=step.learnerSide??'w';
  assert.equal(intent.kind,'spell');assert.equal(intent.spellId,s.id);assert.equal(g.chess.turn(),side);assert.equal(step.verify(g).ok,false);
  const w=pinned.witnesses.find(w=>w.frame===f.id&&w.spell===s.id);assert.ok(w&&w.sourceRefs.length>0);
  assert.deepEqual(w.params,[s.uses,s.t,s.cd]);assert.deepEqual(intent,w.positive);assert.equal(g.chess.fen(),w.fenBefore);assert.equal(hash(g),w.beforeDigest);
  const {remaining}=g.slots[side][s.id],ply=g.ply,log=g.log.length;
  assert.ok(E.spellActions(g,s.id,intent.from).some(a=>a.to===intent.to),'actual generator offers tutorial intent');
  assert.ok(play(g,intent));assert.equal(step.verify(g).ok,true);assert.equal(E.isCheck(g,side),false);assert.equal(g.chess.fen(),w.fenAfter);assert.equal(hash(g),w.afterDigest);
  assert.equal(g.slots[side][s.id].remaining,remaining-1,'one charge, no phantom repeat');assert.equal(g.ply,ply+1);assert.equal(g.log.length,log+1);assert.notEqual(g.chess.turn(),side);assert.equal(Boolean(g.log.at(-1).bonus),false);
  // Same real source, but a destination NOT in that source's actual legal
  // set. Prefer sovereign squares, then ordinary coordinate alternatives.
  // This is a motor refusal, not merely the guided tutorial verifier.
  const control=step.createGame(),legal=E.spellActions(control,s.id,intent.from).map(a=>a.to);
  const to=w.negative.to;assert.equal(w.negative.from,intent.from);assert.ok(to&&!legal.includes(to)&&to!==intent.to,'pinned negative remains illegal');
  const before=state(control);assert.equal(E.playSpell(control,s.id,intent.from,to),false,'counterexample illegal');
  assert.equal(state(control),before,'illegal attempt no charge, turn, state or RNG mutation');
 });
}

test('rotated formation geometry: cross arms fit, fortified shoulders block three P4 kits; split maps are not silently reused',()=>{
 const conflicts=[];
 for(const f of P4_PLAN){
  const original=formationPositions(f.id),all=FOUR_SEATS.flatMap(c=>original.map(s=>square(s,c)));
  assert.equal(new Set(all).size,f.pieces*4,f.id);
  for(const topology of ['cross','obstacles','ring','archipelago'])assert.ok(all.every(s=>!terrainContains(topology,s)),f.id+' '+topology);
  const blocked=all.filter(q=>terrainContains('fortified',q));
  if(blocked.length)conflicts.push([f.id,blocked.length]);
 }
 assert.deepEqual(conflicts,[['nidus',8],['xaku',8],['oraxia',8]]);
 // This is only spawn geometry. Special attacks, check, promotion,
 // roque and split placement remain separate acceptance gates.
 assert.ok(FOUR_MAPS.expedition&&FOUR_MAPS.island_deployment);
});

test('all P4 Academy anchor coordinates transform to real four-arm cross geometry, four rotations',()=>{
 for(const f of P4_PLAN)for(const step of lessons.find(l=>l.id===f.id).steps){
  const positions=Object.keys(step.createGame().ids);
  const anchors=[...positions,...step.solution.from.matchAll(/[a-h][1-8]/g),...step.solution.to.matchAll(/[a-h][1-8]/g)].map(x=>typeof x==='string'?x:x[0]);
  for(const c of FOUR_SEATS)for(const a of anchors){
   const q=square(a,c);assert.match(q,/^[a-n](?:[1-9]|1[0-4])$/);assert.equal(terrainContains('cross',q),false,step.id+' '+c+' '+a);
  }
 }
});

test('P4 remains closed in current native four-seat engine; coverage is not admission',()=>{
 assert.deepEqual(Object.keys(FOUR_STARTER_KITS).sort(),['excalibur','mag','volt']);
 for(const f of P4_PLAN){
  assert.ok(!Object.hasOwn(FOUR_STARTER_KITS,f.id));
  for(const seat of FOUR_SEATS)assert.throws(()=>newFourGame({topology:'cross',kits:{[seat]:f.id}}),undefined,f.id+' '+seat);
 }
});
