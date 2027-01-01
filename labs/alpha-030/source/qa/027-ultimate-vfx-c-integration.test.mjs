import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshotDuelUltimate} from '../public/echiquier/ultimate-vfx-duel.mjs';
import {observeDuelVisuals,deriveCommittedVisuals,createVisualRegistry} from '../public/echiquier/ultimate-vfx-registry.mjs';
import {DUEL_VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-c-duel-registry.mjs';
import {FOUR_VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-c-registry.mjs';
import {playSpell} from '../public/echiquier/engine.mjs';
import {lessons as A12} from '../public/echiquier/academy-p12.mjs';
import {lessons as A3} from '../public/echiquier/academy-p3.mjs';
import {lessons as A4} from '../public/echiquier/academy-p4.mjs';
import {lessons as A5} from '../public/echiquier/academy-p5.mjs';
const C={dagath:'rakhali',mirage:'prism',ash:'fatalteleport',valkyr:'hysteria',revenant:'danse',inaros:'sandstorm',chroma:'effigy',yareli:'riptide',oraxia:'silky',baruuk:'serenestorm',styanax:'laststand',vauban:'bastille',saryn:'miasma',equinox:'mend',ivara:'artemis',wukong:'staff',cyte09:'neutralize',voruna:'ulfrun',caliban:'fusionstrike',jade:'ophanim',gara:'shatter',hydroid:'tentacledeluge',gyre:'rotor',citrine:'crystallize',qorvex:'crucible',nokko:'sporesource'};
const expectedKinds={"dagath":[["status","transfer"]],"mirage":[["transfer","transfer"]],"ash":[["status","transfer"]],"valkyr":[["transfer","guard"]],"revenant":[[]],"inaros":[["transfer","status","transfer","status"],["transfer","status"]],"chroma":[["transfer","status"]],"yareli":[["transfer","status"]],"oraxia":[["transfer","terrain","terrain"]],"baruuk":[["transfer"]],"styanax":[["transfer"]],"vauban":[["terrain","terrain","terrain","terrain","terrain","terrain","terrain","terrain","terrain"],["transfer"]],"saryn":[["status"]],"equinox":[[]],"ivara":[[]],"wukong":[[]],"cyte09":[[]],"voruna":[["transfer","guard"],["transfer"]],"caliban":[["status","terrain"]],"jade":[["status","status"]],"gara":[["status","terrain","terrain"],[]],"hydroid":[["status","terrain","terrain","terrain","terrain","terrain","terrain"]],"gyre":[["status","status","status"]],"citrine":[["status","status","status","status","status","status"]],"qorvex":[[]],"nokko":[["status","status"]]};
const prior=['crush','discharge','blade','inferno','tornado','avalanche','disarm','stomp','reckoning','silence','chaos','talons','redline','blessing','aegis','petrify','razorwing','cataclysm','finalverse','ravenous','strangledome'];
test('C registry integrates exactly 47 unique signatures in both contexts',()=>{for(const r of [DUEL_VISUAL_REGISTRY,FOUR_VISUAL_REGISTRY])assert.deepEqual(Object.keys(r.signatures).sort(),[...prior,...Object.values(C)].sort());});
for(const [kitId,spellId] of Object.entries(C))test('C independent real Academy '+kitId+' '+spellId,()=>{
 const lesson=[...A12,...A3,...A4,...A5].find(l=>l.id===kitId),steps=lesson.steps.filter(s=>s.solution?.spellId===spellId);assert.ok(steps.length);
 assert.equal(steps.length,expectedKinds[kitId].length);for(const [index,step] of steps.entries()){const intent=step.solution,g=step.createGame(),snapshot=()=>{const p=snapshotDuelUltimate(g);return {...p,observed:observeDuelVisuals(g,p,DUEL_VISUAL_REGISTRY,intent)};},before=snapshot();assert.ok(playSpell(g,spellId,intent.from,intent.to));const after=snapshot(),ctx={board:'duel',view:'live',committed:true,actor:before.seat,previousSeq:before.seq,nextSeq:after.seq,before,after,intent},batch=deriveCommittedVisuals(ctx,DUEL_VISUAL_REGISTRY);
 const kitSlice=DUEL_VISUAL_REGISTRY.slices.find(s=>s.kitIds.includes(kitId)),single=createVisualRegistry([{...kitSlice,signatures:Object.values(DUEL_VISUAL_REGISTRY.signatures).filter(s=>kitSlice.kitIds.includes(s.kitId))}]);assert.deepEqual(batch,deriveCommittedVisuals(ctx,single));
 assert.equal(deriveCommittedVisuals({...ctx,committed:false},DUEL_VISUAL_REGISTRY).length,0);assert.equal(deriveCommittedVisuals({...ctx,view:'replay'},DUEL_VISUAL_REGISTRY).length,0);assert.equal(deriveCommittedVisuals({...ctx,nextSeq:ctx.nextSeq+1},DUEL_VISUAL_REGISTRY).length,0);
 for(const row of batch){assert.equal(row.spellId,spellId);assert.equal(row.seat,before.seat);for(const e of row.effects){if(e.kind==='transfer'){assert.ok(before.pieces.some(p=>p.id===e.id&&p.square===e.from));assert.ok(after.pieces.some(p=>p.id===e.id&&p.square===e.to));}else if(['destroy','remote-capture'].includes(e.kind)){assert.ok(before.pieces.some(p=>p.id===e.id));assert.ok(!after.pieces.some(p=>p.id===e.id));}else if(e.id)assert.ok(after.pieces.some(p=>p.id===e.id&&p.square===e.square));if(e.kind==='link')assert.ok(e.ids.every(id=>after.pieces.some(p=>p.id===id)));}}
 assert.deepEqual(batch.flatMap(row=>row.effects).map(e=>e.kind).sort(),[...expectedKinds[kitId][index]].sort());
 }
});
