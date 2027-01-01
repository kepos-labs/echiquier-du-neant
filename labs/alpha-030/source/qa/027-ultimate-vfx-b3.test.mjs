import {FOUR_VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-b-registry.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
import {snapshotDuelUltimate} from '../public/echiquier/ultimate-vfx-duel.mjs';
import {createVisualRegistry,observeDuelVisuals,deriveCommittedVisuals,VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-registry.mjs';
import {SLICE} from '../public/echiquier/ultimate-vfx-b3.mjs';
const registry=createVisualRegistry([SLICE]);
const defs=[{kit:'nidus',sp:'ravenous',terrain:'infested',duel:['c3','d3','e3','c4','d4','e4','c5','d5','e5'],four:['d4','e4','f4','d5','e5','f5','d6','e6','f6']},{kit:'khora',sp:'strangledome',terrain:'cage',duel:['d3','c4','e4','d5'],four:['e4','d5','f5','e6']}];
const cast=(sp,to)=>({kind:'spell',spellId:sp,from:to,to});
const projected=(g,intent)=>{const s=snapshotDuelUltimate(g);return {...s,observed:observeDuelVisuals(g,s,registry,intent)};};
function duel(def,seat){const g=D.newGame(seat==='w'?def.kit:'volt',seat==='b'?def.kit:'volt',`7k/8/8/3p4/${def.kit==='nidus'?'3P4':'8'}/8/8/K7 ${seat} - - 0 1`,{rapid:true}),intent=cast(def.sp,'d4'),before=projected(g,intent);assert.ok(D.playSpell(g,def.sp,'d4','d4'));const after=projected(g,intent);return {board:'duel',view:'live',committed:true,actor:seat,before,after,intent,previousSeq:before.seq,nextSeq:after.seq};}
function verify(ctx,def,cells){const saved=JSON.stringify(ctx),actual=deriveCommittedVisuals(ctx,registry);assert.deepEqual(deriveCommittedVisuals(ctx,FOUR_VISUAL_REGISTRY),actual);assert.equal(actual.length,1);const e=actual[0];assert.equal(e.seat,ctx.actor);assert.equal(e.spellId,def.sp);assert.equal(e.stage,'cast');assert.deepEqual(e.effects.map(x=>x.square).sort(),[...cells].sort());for(const x of e.effects){assert.equal(x.kind,'terrain');assert.equal(x.terrain,def.terrain);assert.equal(x.source,ctx.actor);assert.equal(x.change,'place');assert.deepEqual(Object.keys(x).filter(k=>!['kind','square','terrain','source','change','eventIndex'].includes(k)),[]);}assert.equal(JSON.stringify(ctx),saved);assert.deepEqual(deriveCommittedVisuals(ctx,VISUAL_REGISTRY),[]);for(const edit of [{view:'replay'},{committed:false},{nextSeq:ctx.nextSeq+1},{intent:cast(def.sp,ctx.board==='duel'?'f6':'g7')},{intent:{...ctx.intent,forged:true}},{before:{...ctx.before,result:{type:'win'}}},{intent:{kind:'move',from:'a1',to:'a2'}}])assert.deepEqual(deriveCommittedVisuals({...ctx,...edit},registry),[]);}
for(const def of defs)for(const seat of ['w','b'])test(`duel ${def.sp} ${seat}: true placement and exact source footprint`,()=>{
 const ctx=duel(def,seat);assert.deepEqual(ctx.before.pieces,ctx.after.pieces);verify(ctx,def,def.duel);
 const omit=structuredClone(ctx);omit.after.observed.b3.tiles.pop();assert.deepEqual(deriveCommittedVisuals(omit,registry),[]);
 const forged=structuredClone(ctx);forged.after.observed.b3.tiles[0].seat=seat==='w'?'b':'w';assert.deepEqual(deriveCommittedVisuals(forged,registry),[]);
 const stale=structuredClone(ctx);stale.before.observed.b3.occupied.push(def.duel[0]);assert.deepEqual(deriveCommittedVisuals(stale,registry),[]);
 const wrongEntry=structuredClone(ctx);wrongEntry.after.entry.id='dash';assert.deepEqual(deriveCommittedVisuals(wrongEntry,registry),[]);
 const wrongDuration=structuredClone(ctx);wrongDuration.after.observed.b3.tiles[0].until++;assert.deepEqual(deriveCommittedVisuals(wrongDuration,registry),[]);
 const wrongCenter=structuredClone(ctx);wrongCenter.after.observed.b3.tiles[0].center='f6';assert.deepEqual(deriveCommittedVisuals(wrongCenter,registry),[]);
 const refuse=D.newGame(seat==='w'?def.kit:'volt',seat==='b'?def.kit:'volt',`7k/8/8/8/8/8/8/K7 ${seat} - - 0 1`,{rapid:true}),intent=cast(def.sp,'a1'),before=projected(refuse,intent);assert.equal(!!D.playSpell(refuse,def.sp,'a1','a1'),false);assert.deepEqual(deriveCommittedVisuals({board:'duel',view:'live',committed:false,actor:seat,before,after:projected(refuse,intent),intent,previousSeq:before.seq,nextSeq:before.seq},registry),[]);
});
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const unit=(seat,type)=>({seat,type,moved:true}),kings={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')},seatAt=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
function four(def,i,mode){const seat=seatAt('s',i),pieces={...kings,e6:unit('e','p'),...(def.kit==='nidus'?{e5:unit('s','p')}:{f4:{...unit('s','n'),logical:'venari'}})},before=F.createFourPosition({board:Object.fromEntries(Object.entries(pieces).map(([s,p])=>[rot(s,i),{...p,seat:seatAt(p.seat,i)}])),topology:'cross',turn:seat,mode,kits:{[seat]:def.kit},experimentalKits:true,heldKits:true,rapid:true}),intent=cast(def.sp,rot('e5',i)),o=F.applyFourAction(before,intent);assert.ok(o.ok,JSON.stringify({def,mode,i,code:o.code}));return {board:'four',view:'live',committed:true,actor:seat,before,after:o.state,intent,events:o.events,previousSeq:0,nextSeq:1};}
for(const def of defs)for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`four ${def.sp} ${mode} ${i}: exact event and final zone cells`,()=>{
 const ctx=four(def,i,mode);assert.deepEqual(ctx.after.board,ctx.before.board);verify(ctx,def,def.four.map(s=>rot(s,i)));
 const kind=def.kit==='nidus'?'infested-placed':'cage-placed';const events=ctx.events.filter(e=>e.kind!==kind);assert.deepEqual(deriveCommittedVisuals({...ctx,events},registry),[]);
 const forged=structuredClone(ctx);forged.events.find(e=>e.kind===kind).seat=seatAt('e',i);assert.deepEqual(deriveCommittedVisuals(forged,registry),[]);
 const duplicate=structuredClone(ctx);duplicate.events.push(duplicate.events.find(e=>e.kind===kind));assert.deepEqual(deriveCommittedVisuals(duplicate,registry),[]);
 const finalBad=structuredClone(ctx);if(def.kit==='nidus')delete finalBad.after.infested[rot(def.four[0],i)];else finalBad.after.cages[0].cells.pop();assert.deepEqual(deriveCommittedVisuals(finalBad,registry),[]);
 const prior=structuredClone(ctx);if(def.kit==='nidus')prior.before.infested[rot(def.four[0],i)]={owner:ctx.actor,expiresAt:2};else prior.before.cages=structuredClone(prior.after.cages);assert.deepEqual(deriveCommittedVisuals(prior,registry),[]);
 const wrongClock=structuredClone(ctx);if(def.kit==='nidus')wrongClock.after.infested[rot(def.four[0],i)].expiresAt++;else wrongClock.after.cages[0].expiresAt++;assert.deepEqual(deriveCommittedVisuals(wrongClock,registry),[]);
 const wrongSlot=structuredClone(ctx);wrongSlot.after.powerSlots[ctx.actor][def.sp].remaining++;assert.deepEqual(deriveCommittedVisuals(wrongSlot,registry),[]);
 const invalid=cast(def.sp,rot('h1',i)),refused=F.applyFourAction(ctx.before,invalid);assert.equal(refused.ok,false);assert.deepEqual(deriveCommittedVisuals({...ctx,committed:false,intent:invalid,after:ctx.before,events:[]},registry),[]);
});
test('B3 never reads undeclared terrain details or accessor-backed source fields',()=>{
 let calls=0;const def=defs[0],g=D.newGame('nidus','volt','7k/8/8/8/3P4/8/8/K7 w - - 0 1',{rapid:true});assert.ok(D.playSpell(g,def.sp,'d4','d4'));
 Object.defineProperty(g.terrain.d4,'token',{enumerable:true,get(){calls++;throw Error('must not read');}});
 const s=snapshotDuelUltimate(g),view=observeDuelVisuals(g,s,registry,cast(def.sp,'d4'));
 assert.equal(view.b3.tiles.length,9);assert.equal(calls,0);assert.ok(!JSON.stringify(view).includes('token'));
 Object.defineProperty(g.terrain.d4,'until',{enumerable:true,get(){calls++;return 4;}});
 assert.deepEqual(observeDuelVisuals(g,s,registry,cast(def.sp,'d4')),{});assert.equal(calls,0);
 const fake={};Object.defineProperty(fake,'terrain',{get(){calls++;return {};}});
 assert.deepEqual(observeDuelVisuals(fake,s,registry,cast(def.sp,'d4')),{});assert.equal(calls,0);
});
test('B3 malformed duplicate board identities cannot reanimate a terrain footprint',()=>{
 for(const def of defs){const ctx=duel(def,'w'),bad=structuredClone(ctx);bad.after.pieces.push({...bad.after.pieces[0],square:'h7'});assert.deepEqual(deriveCommittedVisuals(bad,registry),[]);
  const f=four(def,0,'ffa'),invalid=structuredClone(f);invalid.after.board.h6={...invalid.after.board.h1};assert.deepEqual(deriveCommittedVisuals(invalid,registry),[]);}
});