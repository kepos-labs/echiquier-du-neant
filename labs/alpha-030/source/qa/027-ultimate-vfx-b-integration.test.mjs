import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createUltimateBatchMotion} from '../public/echiquier/ultimate-vfx-batch-motion.mjs';
const publicFile=name=>readFile(new URL('../public/echiquier/'+name,import.meta.url),'utf8');
test('B integration exposes 21 exact cast signatures to local and four contexts without duel engine in four registry',async()=>{
 const {DUEL_VISUAL_REGISTRY}=await import('../public/echiquier/ultimate-vfx-b-duel-registry.mjs');
 const {FOUR_VISUAL_REGISTRY}=await import('../public/echiquier/ultimate-vfx-b-registry.mjs');
 const spells=['crush','discharge','blade','inferno','tornado','avalanche','disarm','stomp','reckoning','silence','chaos','talons','redline','blessing','aegis','petrify','razorwing','cataclysm','finalverse','ravenous','strangledome'];
 for(const r of [DUEL_VISUAL_REGISTRY,FOUR_VISUAL_REGISTRY])assert.deepEqual(Object.keys(r.signatures).sort(),spells.sort());
 assert.ok(!/engine\.mjs|duel-observer/.test(await publicFile('ultimate-vfx-b1.mjs')));
});
test('entry points accept a single committed batch and establish final DOM identity',async()=>{
 for(const name of ['game.mjs','four/four-ui.mjs']){const code=await publicFile(name);assert.match(code,/createUltimateBatchCursor\(/);assert.match(code,/deriveCommittedVisuals\(/);assert.match(code,/createUltimateBatchMotion\(/);assert.match(code,/dataset\.vfxPieceId/);assert.match(code,/dataset\.vfxSeat/);assert.doesNotMatch(code,/createUltimateCursor\(/);}
});
test('B presentation rejects a later occupant or an incorrectly identified seat before marking',()=>{
 const win={matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),addEventListener(){},removeEventListener(){}};const doc={defaultView:win,createElement:()=>({dataset:{},style:{},setAttribute(){},remove(){},animate(){return {finished:new Promise(()=>{}),cancel(){}}}}),addEventListener(){},removeEventListener(){}};const board={ownerDocument:doc,isConnected:true,dataset:{},getBoundingClientRect:()=>({left:0,top:0,width:40,height:40})};const piece={dataset:{vfxPieceId:'different'}};const square={parentElement:{isConnected:true,append(){}}};const card={isConnected:true,dataset:{vfxSeat:'e'},append(){}};
 const {playBatch}=createUltimateBatchMotion(board,{getSquare:()=>square,getPiece:()=>piece,getSeatBadge:()=>card,signatures:{avalanche:{limits:{status:8},appearance:{duration:360,motif:'ice',color:'#ffffff'}},disarm:{limits:{'seat-status':3},appearance:{duration:360,motif:'radialRange',color:'#ffffff'}}}});
 assert.equal(playBatch([{seat:'w',spellId:'avalanche',effects:[{kind:'status',id:'expected',square:'a1',status:'immobile'}]}]),false);
 assert.equal(playBatch([{seat:'w',spellId:'disarm',effects:[{kind:'seat-status',seat:'n',status:'rangeCap'}]}]),false);
});import {snapshotDuelUltimate} from '../public/echiquier/ultimate-vfx-duel.mjs';
import {observeDuelVisuals,deriveCommittedVisuals,createVisualRegistry} from '../public/echiquier/ultimate-vfx-registry.mjs';
import {DUEL_VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-b-duel-registry.mjs';
import {playSpell} from '../public/echiquier/engine.mjs';
import {lessons as A12} from '../public/echiquier/academy-p12.mjs';
import {lessons as A3} from '../public/echiquier/academy-p3.mjs';
import {lessons as A4} from '../public/echiquier/academy-p4.mjs';
import {lessons as A5} from '../public/echiquier/academy-p5.mjs';
const Bsig=Object.values(DUEL_VISUAL_REGISTRY.signatures).filter(s=>!['crush','discharge','blade','inferno','tornado'].includes(s.spellId));
for(const {kitId,spellId} of Bsig)test('B integrated actual Academy: '+kitId+' '+spellId,()=>{
 const step=[...A12,...A3,...A4,...A5].find(l=>l.id===kitId).steps.find(s=>s.solution?.spellId===spellId),intent=step.solution,g=step.createGame();
 const snapshot=()=>{const base=snapshotDuelUltimate(g);return {...base,observed:observeDuelVisuals(g,base,DUEL_VISUAL_REGISTRY,intent)};};
 const before=snapshot();assert.ok(playSpell(g,spellId,intent.from,intent.to));const after=snapshot(),ctx={board:'duel',view:'live',committed:true,actor:before.seat,previousSeq:before.seq,nextSeq:after.seq,before,after,intent},batch=deriveCommittedVisuals(ctx,DUEL_VISUAL_REGISTRY);
 assert.equal(batch.length,1);assert.equal(batch[0].spellId,spellId);assert.ok(batch[0].effects.length);
 for(const e of batch[0].effects)if(e.id)assert.ok(after.pieces.some(p=>p.id===e.id&&p.square===e.square));
 const sliceRegistry=createVisualRegistry(DUEL_VISUAL_REGISTRY.slices.filter(s=>s.kitIds.includes(kitId)).map(s=>({...s,signatures:[...Bsig.filter(sig=>s.kitIds.includes(sig.kitId))]})));assert.deepEqual(batch,deriveCommittedVisuals(ctx,sliceRegistry));
});
