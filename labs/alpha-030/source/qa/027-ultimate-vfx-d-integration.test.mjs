import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshotDuelUltimate} from '../public/echiquier/ultimate-vfx-duel.mjs';
import {observeDuelVisuals,deriveCommittedVisuals,createVisualRegistry} from '../public/echiquier/ultimate-vfx-registry.mjs';
import {DUEL_VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-d-duel-registry.mjs';
import {FOUR_VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-d-registry.mjs';
import {DUEL_VISUAL_REGISTRY as C_REGISTRY} from '../public/echiquier/ultimate-vfx-c-duel-registry.mjs';
import {playSpell,playMove} from '../public/echiquier/engine.mjs';
import {lessons as A12} from '../public/echiquier/academy-p12.mjs';
import {lessons as A3} from '../public/echiquier/academy-p3.mjs';
import {lessons as A4} from '../public/echiquier/academy-p4.mjs';
import {lessons as A5} from '../public/echiquier/academy-p5.mjs';
const D={harrow:'pact',nezha:'halo',mesa:'peacemaker',wisp:'solar',protea:'anchor',kullervo:'curse',octavia:'amp',brysko:'corebreaker',follie:'pleinair',grendel:'regurgitate',nekros:'shadows',sevagoth:'summonshadow',siriusorion:'clash',koumei:'bunraku',lavos:'probe',narin:'hakchum',nova:'molecular',temple:'templeSolo',uriel:'sulfur',xaku:'vast'};
const expectedKinds={"harrow":[["guard","guard"]],"nezha":[["guard"]],"mesa":[["anchor"]],"wisp":[["seat-status"]],"protea":[["anchor"],["transfer"]],"kullervo":[["link"]],"octavia":[["terrain","terrain","terrain","terrain","terrain","terrain","terrain","terrain","terrain","guard"]],"brysko":[["summon","status"]],"follie":[["store","store"],["return","return"]],"grendel":[["status"],["return","status","status"]],"nekros":[["revive"]],"sevagoth":[["summon"]],"siriusorion":[["transfer","transfer","resource"]],"koumei":[["roll","transfer","status"]],"lavos":[["transfer","transfer","cooldown","resource"],["transfer"]],"narin":[["transfer","resource","status","status"],["transfer","resource","status","status","status","status","status","status"]],"nova":[["seat-status"]],"temple":[["resource","terrain","status"]],"uriel":[["resource","terrain","terrain","terrain","terrain","terrain","terrain","terrain","terrain","terrain","status"]],"xaku":[["seat-status"]]};
const bonuses={protea:'anchorRecall',follie:'balloonPop'};
const lessons=[...A12,...A3,...A4,...A5];
const snapshot=(g,i)=>{const s=snapshotDuelUltimate(g);return {...s,observed:observeDuelVisuals(g,s,DUEL_VISUAL_REGISTRY,i)};};
const sigs=Object.values(DUEL_VISUAL_REGISTRY.signatures);
test('D central registry has exactly 67 unique signatures, both modes preserve all 47 C/A/B',()=>{for(const r of [DUEL_VISUAL_REGISTRY,FOUR_VISUAL_REGISTRY])assert.deepEqual(Object.keys(r.signatures).sort(),[...Object.keys(C_REGISTRY.signatures),...Object.values(D)].sort());assert.equal(new Set(Object.values(DUEL_VISUAL_REGISTRY.signatures).map(s=>s.appearance.motif)).size,67);});
function verify(batch,ctx){
 const before=ctx.before,after=ctx.after,old=new Map(before.pieces.map(p=>[p.id,p])),now=new Map(after.pieces.map(p=>[p.id,p])),moves=new Set();
 for(const row of batch){assert.ok(sigs.some(s=>s.spellId===row.spellId&&s.kitId===before.frames[row.seat]));if(row.stage==='cast')assert.equal(row.seat,ctx.actor);if(row.stage==='bonus'){assert.equal(after.entry.bonus,true);assert.equal(before.ply,after.ply);assert.equal(row.seat,ctx.actor);}
  for(const e of row.effects){switch(e.kind){
   case 'transfer':assert.ok(old.get(e.id)?.square===e.from&&now.get(e.id)?.square===e.to);assert.ok(!moves.has(e.id));moves.add(e.id);break;
   case 'store':assert.equal(old.get(e.id)?.square,e.from);assert.ok(!now.has(e.id)&&after.offboard.includes(e.id));break;
   case 'return':assert.ok(before.offboard.includes(e.id)&&!after.offboard.includes(e.id));assert.equal(now.get(e.id)?.square,e.to);assert.ok(!moves.has(e.id));moves.add(e.id);break;
   case 'revive':assert.ok(before.grave.some(x=>x.id===e.graveId));assert.equal(now.get(e.id)?.square,e.to);assert.ok(!moves.has(e.id));moves.add(e.id);break;
   case 'summon':assert.ok(!old.has(e.id)&&!before.offboard.includes(e.id));assert.equal(now.get(e.id)?.square,e.to);assert.ok(!moves.has(e.id));moves.add(e.id);break;
   case 'destroy':case 'remote-capture':assert.ok(old.has(e.id));assert.ok(!now.has(e.id)&&!after.offboard.includes(e.id));break;
   case 'link':assert.ok(e.ids.every(id=>now.has(id)));break;
   case 'status':case 'guard':case 'form':case 'anchor':case 'absorbed':assert.equal(now.get(e.id)?.square,e.square);break;
   case 'resource':assert.ok(Number.isInteger(e.before)&&Number.isInteger(e.after)&&e.before!==e.after);if(e.change==='spent')assert.ok(e.before>e.after);if(e.change==='gained')assert.ok(e.after>e.before);break;
   case 'cooldown':assert.ok(Number.isInteger(e.before)&&Number.isInteger(e.after)&&e.before!==e.after);break;
   case 'roll':assert.equal(e.dice.length,3);assert.ok(e.dice.every(n=>Number.isInteger(n)&&n>=1&&n<=6));break;
  }}
 }
}
for(const [kitId,spellId] of Object.entries(D))test('D independent Academy '+kitId+' '+spellId,()=>{
 const l=lessons.find(x=>x.id===kitId),steps=l.steps.filter(s=>s.solution?.spellId===spellId||(bonuses[kitId]&&s.solution?.spellId===bonuses[kitId]));assert.ok(steps.length);
 assert.equal(steps.length,expectedKinds[kitId].length);for(const [index,step] of steps.entries()){const intent=step.solution,g=step.createGame(),before=snapshot(g,intent);assert.ok(playSpell(g,intent.spellId,intent.from,intent.to));const after=snapshot(g,intent),ctx={board:'duel',view:'live',committed:true,actor:before.seat,previousSeq:before.seq,nextSeq:after.seq,before,after,intent},batch=deriveCommittedVisuals(ctx,DUEL_VISUAL_REGISTRY);verify(batch,ctx);
 const slice=DUEL_VISUAL_REGISTRY.slices.find(s=>s.kitIds.includes(kitId)),single=createVisualRegistry([{...slice,signatures:sigs.filter(s=>slice.kitIds.includes(s.kitId))}]);assert.deepEqual(batch.filter(e=>slice.kitIds.includes(before.frames[e.seat])),deriveCommittedVisuals(ctx,single).filter(e=>slice.kitIds.includes(before.frames[e.seat])));
 assert.deepEqual(deriveCommittedVisuals({...ctx,committed:false},DUEL_VISUAL_REGISTRY),[]);assert.deepEqual(deriveCommittedVisuals({...ctx,view:'replay'},DUEL_VISUAL_REGISTRY),[]);assert.deepEqual(deriveCommittedVisuals({...ctx,nextSeq:ctx.nextSeq+1},DUEL_VISUAL_REGISTRY),[]);
 assert.deepEqual(batch.flatMap(e=>e.effects).map(e=>e.kind).sort(),[...expectedKinds[kitId][index]].sort());
 }
});
import {createFourPosition,applyFourAction} from '../public/echiquier/four-engine.mjs';
import {createUltimateBatchCursor} from '../public/echiquier/ultimate-vfx-batch-cursor.mjs';
const u=(seat,type)=>({seat,type,moved:true}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
function native(kit,pieces){return createFourPosition({board:{...K,...pieces},mode:'teams',topology:'cross',turn:'s',kits:{s:kit},rapid:true,experimentalKits:true,heldKits:true});}
function commit(before,intent,seq){const outcome=applyFourAction(before,intent);assert.ok(outcome.ok,JSON.stringify({intent,code:outcome.code}));const ctx={board:'four',view:'live',committed:true,actor:before.turn,previousSeq:seq-1,nextSeq:seq,before,after:outcome.state,intent,events:outcome.events};return {ctx,batch:deriveCommittedVisuals(ctx,FOUR_VISUAL_REGISTRY)};}
test('D transversal actual native Harrow: cast not early expiry, source seat differs actor on exact eventual boundary, cursor no duplicate',()=>{
 let state=native('harrow',{e5:u('s','n')}),seq=0;const id=state.board.e5.id,cur=createUltimateBatchCursor({signatures:FOUR_VISUAL_REGISTRY.signatures});cur.reset({session:1,round:0,seq:0});
 for(const intent of [{kind:'spell',spellId:'pact',from:'e5',to:'e5'},{kind:'move',from:'n8',to:'m8'},{kind:'move',from:'g14',to:'g13'},{kind:'move',from:'a7',to:'b7'}]){
  const {ctx,batch}=commit(state,intent,++seq),stamp={session:1,round:0,seq,committed:true,actor:state.turn};assert.deepEqual(cur.acceptBatch(stamp,batch),batch);assert.deepEqual(cur.acceptBatch(stamp,batch),[]);
  if(seq===1){assert.ok(batch.some(e=>e.spellId==='pact'&&e.stage==='cast'&&e.effects.some(f=>f.kind==='guard'&&f.id===id)));assert.ok(!batch.flatMap(e=>e.effects).some(f=>f.kind==='status'&&f.status==='noCapture'));}
  if(seq===2||seq===3)assert.ok(!batch.some(e=>e.spellId==='pact'&&e.stage==='expiry'));
  if(seq===4){assert.equal(ctx.actor,'w');assert.equal(ctx.after.turn,'s');const causes=batch.filter(e=>e.spellId==='pact'&&['expiry','trigger'].includes(e.stage));assert.ok(causes.every(e=>e.seat==='s'&&e.effects.every(f=>f.kind==='status'&&f.id===id&&f.status==='noCapture')));if(FOUR_VISUAL_REGISTRY.signatures.pact.stateStages?.includes('expiry'))assert.ok(causes.length);}
  state=ctx.after;
 }
});
test('D transversal actual native Protea: same-ply recall, explicit ordinal, source identity, one accepted bonus only',()=>{
 const state=native('protea',{e5:u('s','n')}),id=state.board.e5.id;state.proteaState.s.anchor={pieceId:id,square:'d5',expiresAt:state.turns.s+4};
 const {ctx,batch}=commit(state,{kind:'bonus',bonusId:'anchorRecall',from:'e5',to:'d5'},1);assert.equal(ctx.before.ply,ctx.after.ply);assert.equal(ctx.after.board.d5.id,id);const row=batch.find(e=>e.spellId==='anchor'&&e.stage==='bonus');assert.ok(row);assert.ok(row.effects.some(e=>e.kind==='transfer'&&e.id===id&&e.from==='e5'&&e.to==='d5'&&Number.isInteger(e.eventIndex)));assert.ok(row.effects.every(e=>e.eventIndex>=0&&e.eventIndex<ctx.events.length));assert.deepEqual(deriveCommittedVisuals({...ctx,events:[]},FOUR_VISUAL_REGISTRY),[]);
 const cur=createUltimateBatchCursor({signatures:FOUR_VISUAL_REGISTRY.signatures}),stamp={session:1,round:0,seq:1,committed:true,actor:'s'};cur.reset({...stamp,seq:0});assert.deepEqual(cur.acceptBatch(stamp,batch),batch);assert.deepEqual(cur.acceptBatch(stamp,batch),[]);
});
