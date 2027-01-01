import {test} from 'node:test';
import assert from 'node:assert/strict';
import {P2_CASES} from './fixtures/four-p2-cases.mjs';
import {FRAMES,FRAME_TIERS} from '../public/echiquier/engine.mjs?v=22.0';
import {FOUR_SEATS,createFourPosition,fourIsCheck,fourCell} from '../public/echiquier/four-engine.mjs';
const roleIndex={A:0,B:1,C:2,D:3};
const kings=[{square:'h1',role:'A',type:'k'},{square:'n8',role:'B',type:'k'},{square:'g14',role:'C',type:'k'},{square:'a7',role:'D',type:'k'}];
const coordinate=/^[a-n](?:[1-9]|1[0-4])$/;
const rotate=(s,i)=>{assert.match(s,coordinate);let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(role,i)=>FOUR_SEATS[(roleIndex[role]+i)%4];
function fixture(c,rotation,mode,negative=false){
 const pieces=new Map([...kings,...c.pieces].map(p=>[p.square,p]));
 if(negative)for(const p of c.refusal.patch||[])p.remove?pieces.delete(p.square):pieces.set(p.square,p);
 const board=Object.fromEntries([...pieces.values()].map(({square,role,type})=>[rotate(square,rotation),{id:role+':'+square,seat:seat(role,rotation),type}]));
 return createFourPosition({board,mode,topology:'cross',turn:seat(c.turn,rotation)});
}
function rotateIntent(intent,i){
 const rotateKey=s=>s.split(':').map(p=>coordinate.test(p)?rotate(p,i):p).join(':');
 return {...intent,from:rotateKey(intent.from),to:rotateKey(intent.to)};
}
test('P2 manifest covers actual 14 Directes and exact 42 costs from the verified original kit',()=>{
 const ids=FRAME_TIERS[1].keys;
 assert.equal(ids.length,14);assert.equal(P2_CASES.length,56);
 assert.deepEqual([...new Set(P2_CASES.map(c=>c.kit))],ids);
 for(const frame of ids){
  const cases=P2_CASES.filter(c=>c.kit===frame),meta=FRAMES[frame];
  assert.equal(cases.filter(c=>c.id==='passive').length,1);
  assert.deepEqual(cases.filter(c=>c.meta).map(c=>[c.id,...c.meta]),meta.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]));
 }
 for(const c of P2_CASES)assert.ok(c.oracle.length&&c.control.length&&Object.keys(c.refusal).length,c.kit+'-'+c.id);
});
test('P2 independent geometry catalog: 56 positive/negative 14×14 fixtures × four rotations × two modes; not a native ability test',()=>{
 let checked=0;
 for(const c of P2_CASES)for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const g=fixture(c,i,mode),negative=fixture(c,i,mode,true),intent=rotateIntent(c.intent,i),refusal=rotateIntent(c.refusal.intent??c.intent,i);
  for(const [position,action] of [[g,intent],[negative,refusal]]){
   assert.equal(position.mode,mode);assert.equal(position.turn,seat(c.turn,i));
   assert.equal(position.active.length,4);assert.equal(Object.values(position.board).filter(p=>p.type==='k').length,4);
   for(const anchor of [action.from,action.to].flatMap(s=>s.split(':')).filter(s=>coordinate.test(s)))assert.notEqual(fourCell(position,anchor),'void',c.kit+'-'+c.id+' '+anchor);
   // All ordinary cases begin with safe royals; dedicated check/refusal variants
   // use their own positions later in the native transaction tests.
   for(const camp of FOUR_SEATS)assert.equal(fourIsCheck(position,camp),false,c.kit+'-'+c.id+' '+mode+' '+i+' '+camp);
   checked++;
  }
 }
 assert.equal(checked,896);
});
