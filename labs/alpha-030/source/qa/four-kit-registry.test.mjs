import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as E from '../public/echiquier/four-engine.mjs';
import {FOUR_KITS,FOUR_KIT_RULES,defineFourKit,FOUR_EFFECT_RULES} from '../public/echiquier/four-kits.mjs';
import {FRAMES} from '../public/echiquier/engine.mjs';

test('closed registry includes only native complete kits, missing/bonus/unsupported mechanics fail at definition',()=>{
 assert.deepEqual(Object.keys(FOUR_KITS),['mag','volt','excalibur','nyx','ivara','trinity','rhino','loki','banshee','harrow','valkyr','gara','nezha','baruuk','chroma','styanax','cyte09','voruna','gyre','lavos','oberon','ash','sevagoth','garuda','revenant','saryn','hildryn','frost','ember','nova','dante','inaros','hydroid','wisp','khora','citrine','qorvex','temple','protea','nokko','octavia','limbo','narin','dagath','mirage','gauss','wukong','xaku','equinox','mesa','yareli','vauban','uriel','brysko','follie']);assert.deepEqual(FOUR_EFFECT_RULES,{blind:{clock:'piece',blocksMovement:true},parade:{clock:'key',blocksPawnCapture:true}});assert.deepEqual(Object.keys(E.FOUR_STARTER_KITS),['mag','volt','excalibur']);assert.deepEqual(Object.keys(E.FOUR_EXPERIMENTAL_KITS),['nyx','ivara','trinity','rhino','loki','banshee','harrow','valkyr','gara','nezha','baruuk','chroma','styanax','cyte09','voruna','gyre','lavos','oberon','ash','sevagoth','garuda','revenant','saryn','hildryn','frost','ember','nova','dante','inaros','hydroid','wisp','khora','citrine','qorvex','temple','protea','nokko','octavia','limbo','narin','dagath','mirage','gauss','wukong','xaku','equinox','mesa','yareli','vauban','uriel','brysko','follie']);
 for(const [id,meta] of Object.entries(FOUR_KITS)){
  assert.ok(Object.isFrozen(meta)&&Object.isFrozen(meta.spells));
  assert.deepEqual(meta.spells.map(p=>[p.id,p.uses,p.cd,p.unlock]),FRAMES[id].spells.map(p=>[p.id,p.uses,p.cd,p.unlock]));
  assert.deepEqual(Object.keys(FOUR_KIT_RULES[id].casts),meta.spells.map(p=>p.id));
 }
 for(const id of Object.keys(FRAMES).filter(k=>!Object.hasOwn(E.FOUR_STARTER_KITS,k)))assert.throws(()=>E.newFourGame({kits:{s:id}}),/kit/i);
 const meta={name:'Fixture',passive:'None',spells:[{id:'p',name:'P',uses:1,cd:0,unlock:1,desc:'Fixture'}]};
 for(const casts of [{},{p:{generate:()=>[],operations:['bonus']}},{p:{operations:['transfer']}},{p:{generate:()=>[],operations:['transfer']},foreign:{generate:()=>[],operations:['transfer']}}])assert.throws(()=>defineFourKit({meta,casts}),/kit/i);
 assert.throws(()=>defineFourKit({meta,casts:{p:{generate:()=>[],operations:['transfer']}},features:['rng']}),/kit/i);
});
test('512 actions across all maps, modes, rotations and mixed starters preserve exact baseline 2f5ac28',()=>{
 const h=createHash('sha256');let count=0;
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){
  const rotation=E.FOUR_SEATS.indexOf(firstSeat),kits=Object.fromEntries(E.FOUR_SEATS.map((c,i)=>[c,['mag','volt','excalibur','classic'][(i+rotation)%4]]));
  let g=E.newFourGame({topology,mode,firstSeat,kits,rapid:true});h.update(JSON.stringify(g));
  for(let k=0;k<8&&!E.fourOutcome(g);k++){const legal=E.fourLegalActions(g),powers=E.fourPowerStatus(g);h.update(JSON.stringify([legal,powers]));const spells=legal.filter(a=>a.kind==='spell'),intent=(spells.length?spells:legal)[(k+rotation)%(spells.length||legal.length)];const result=E.applyFourAction(g,intent);assert.ok(result.ok);h.update(JSON.stringify(result));g=result.state;count++;}
 }
 assert.equal(count,512);assert.equal(h.digest('hex'),'ace3c2039da972ab3c72e13702e472be36cfe3be8a88800820341152fd8cbe18');
});
