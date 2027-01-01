import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_KITS,FOUR_STARTER_KITS,createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,applyFourAction,fourIsCheck,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
const role={A:0,B:1,C:2,D:3};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(r,i)=>FOUR_SEATS[(role[r]+i)%4];
const unit=(r,type)=>({role:r,type}),a=t=>unit('A',t),b=t=>unit('B',t),c=t=>unit('C',t),d=t=>unit('D',t);
const kings={h1:a('k'),n8:b('k'),g14:c('k'),a7:d('k')};
function setup(i,mode,pieces,opts={}){
 const positions={...kings,...pieces};
 const board=Object.fromEntries(Object.entries(positions).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.role+':'+s,seat:seat(p.role,i),type:p.type}]));
 const kits=Object.fromEntries(Object.entries({A:'trinity',...(opts.otherKits||{})}).map(([r,k])=>[seat(r,i),k]));
 return createFourPosition({board,mode,topology:'cross',turn:seat(opts.turn||'A',i),kits,experimentalKits:true,rapid:opts.rapid??true});
}
const spell=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
const has=(g,intent)=>fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
const at=(g,i,s)=>g.board[rot(s,i)];
const rows=(g,i,s,kind)=>g.statusBook?.[at(g,i,s)?.id]?.filter(r=>r.kind===kind)||[];
const ready=(g,i,id)=>fourPowerStatus(g,seat('A',i)).find(p=>p.id===id);
function action(g,intent){
 const immutable=JSON.stringify(g),out=applyFourAction(g,intent);
 assert.equal(JSON.stringify(g),immutable,'transaction pure');assert.ok(out.ok,JSON.stringify({intent,code:out.code,turn:g.turn}));
 return out.state;
}
function denied(g,intent){const before=JSON.stringify(g);assert.equal(has(g,intent),false);assert.equal(applyFourAction(g,intent).ok,false);assert.equal(JSON.stringify(g),before);}
function tick(g){
 const choice=fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);
 assert.ok(choice,'quiet king turn');return action(g,choice);
}
function toTurn(g,target){for(let n=0;n<4&&g.turn!==target;n++)g=tick(g);assert.equal(g.turn,target);return g;}
function add(g,i,s,kind,source,duration,value,clock='victim-end'){
 g.statusBook=putStatus(g.statusBook,g,{pieceId:at(g,i,s).id,source:seat(source,i),kind,duration,value,clock});
}
test('Trinity experimental only, exact original costs',()=>{
 assert.ok(FOUR_KITS.trinity);assert.equal(FOUR_STARTER_KITS.trinity,undefined);
 assert.throws(()=>newFourGame({kits:{s:'trinity'}}));
 assert.deepEqual(FOUR_KITS.trinity.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['well',3,2,3],['vampire',2,5,4],['blessing',1,11,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Trinity linked pawn passive cross-kit + dynamic control '+mode+' '+i,()=>{
  const g=setup(i,mode,{g2:a('p'),g4:b('n')},{turn:'B',otherKits:{B:'excalibur'}});
  let out=action(g,spell(i,'blind','g4','g2'));assert.equal(out.effects[at(out,i,'g2').id]?.blind,undefined);
  out=toTurn(out,seat('A',i));assert.ok(has(out,move(i,'g2','g3')));
  const distant=setup(i,mode,{g3:a('p'),g5:b('n')},{turn:'B',otherKits:{B:'excalibur'}});
  let h=action(distant,spell(i,'blind','g5','g3'));assert.ok(h.effects[at(h,i,'g3').id].blind);h=toTurn(h,seat('A',i));denied(h,move(i,'g3','g4'));
  const mag=setup(i,mode,{g2:a('p'),g3:a('p'),f2:a('n'),f3:a('n'),i3:b('n')},{turn:'B',otherKits:{B:'mag'}});
  denied(mag,spell(i,'pull','g2','i2'));denied(mag,spell(i,'crush','g2','f2'));assert.ok(has(mag,spell(i,'crush','g3','f3')));
  const mobile=setup(i,mode,{g3:a('p')},{turn:'B',otherKits:{B:'mag'}});assert.ok(has(mobile,spell(i,'pull','g3','i3')));
  const nyx=setup(i,mode,{g2:a('p'),g3:a('p')},{turn:'B',otherKits:{B:'nyx'}});
  denied(nyx,spell(i,'mindcontrol','g2','f2'));assert.ok(has(nyx,spell(i,'mindcontrol','g3','g4')));
  const f=setup(i,mode,{h1:null,h2:a('k'),g3:a('p'),h4:b('p')});
  add(f,i,'g3','immobile','B',1,true);assert.ok(has(f,move(i,'g3','g4')));
  add(f,i,'g3','noCapture','B',1,true);denied(f,move(i,'g3','h4'));assert.ok(has(f,move(i,'g3','g4')));
  const royalView=structuredClone(f);royalView.board[rot('h4',i)]=royalView.board[rot('n8',i)];delete royalView.board[rot('n8',i)];assert.equal(fourIsCheck(royalView,seat('B',i)),true);
  const away=structuredClone(f);away.board[rot('h1',i)]=away.board[rot('h2',i)];delete away.board[rot('h2',i)];denied(away,move(i,'g3','g4'));
  // An unrelated camp's pawn next to Trinity's King is not linked.
  const partner=setup(i,mode,{g2:c('p'),g4:b('n')},{turn:'B',otherKits:{B:'excalibur'}});
  const p=action(partner,spell(i,'blind','g4','g2'));assert.ok(p.effects[at(p,i,'g2').id].blind);
 });
 test('Trinity Well: typed protection, remote pawn capture, cooldown, duration '+mode+' '+i,()=>{
  const g=setup(i,mode,{e4:a('p'),g4:a('n'),f5:b('p'),e6:d('r'),h5:c('p')},{otherKits:{B:'excalibur'}});
  denied(g,spell(i,'well','g4'));denied(g,spell(i,'well','h5'));denied(g,spell(i,'well','h1'));
  const h=action(g,spell(i,'well','e4'));const protectedId=at(h,i,'e4').id;
  assert.equal(ready(h,i,'well').remaining,2);assert.equal(ready(h,i,'well').wait,3);
  assert.equal(rows(h,i,'e4','typedGuard')[0].until,g.turns[seat('A',i)]+2);
  denied(h,move(i,'f5','e4'));denied(h,spell(i,'blade','f5','e4'));
  const control=structuredClone(h);delete control.statusBook[protectedId];assert.ok(has(control,move(i,'f5','e4'))&&has(control,spell(i,'blade','f5','e4')));
  let r=toTurn(h,seat('D',i));assert.ok(has(r,move(i,'e6','e4')),'rook still captures');
  r=toTurn(r,seat('A',i));assert.equal(rows(r,i,'e4','typedGuard').length,1);r=tick(r);r=toTurn(r,seat('A',i));
  assert.equal(rows(r,i,'e4','typedGuard').length,0);
 });
 test('Trinity Vampire: actual source capture refunds charge/CD, not T or other captor '+mode+' '+i,()=>{
  const g=setup(i,mode,{e4:a('r'),e6:b('n'),...(mode==='teams'?{f6:c('r')}:{d6:d('r')})});
  const A=seat('A',i),third=seat(mode==='teams'?'C':'D',i),slots=g.powerSlots[A];
  slots.well.remaining=1;slots.well.readyAt=5;slots.blessing.readyAt=6;slots.blessing.unlockAt=6;
  denied(g,spell(i,'vampire','n8'));denied(g,spell(i,'vampire','e4'));
  let v=action(g,spell(i,'vampire','e6'));assert.equal(rows(v,i,'e6','vampire')[0].source,A);
  assert.equal(rows(v,i,'e6','vampire')[0].until,g.turns[A]+2);
  let p=toTurn(v,A);p=action(p,move(i,'e4','e6'));
  assert.equal(p.powerSlots[A].well.remaining,2);assert.equal(p.powerSlots[A].well.readyAt,3);assert.equal(p.powerSlots[A].vampire.readyAt,3);
  assert.equal(p.powerSlots[A].blessing.unlockAt,6);assert.equal(p.powerSlots[A].blessing.readyAt,6);assert.equal(at(p,i,'e6').id,'A:e4');
  assert.equal(Object.keys(p.statusBook).length,0);
  let non=toTurn(v,third);non=action(non,move(i,mode==='teams'?'f6':'d6','e6'));
  assert.equal(non.powerSlots[A].well.remaining,1);assert.equal(non.powerSlots[A].well.readyAt,5);assert.equal(Object.keys(non.statusBook).length,0);
  let expired=toTurn(v,A);expired=tick(expired);expired=toTurn(expired,A);
  assert.equal(rows(expired,i,'e6','vampire').length,0);const stale=action(expired,move(i,'e4','e6'));assert.equal(stale.powerSlots[A].well.remaining,1);
  const x=setup(i,mode,{e4:a('r'),e6:b('n')});let h=action(x,spell(i,'vampire','e6'));h=toTurn(h,A);h=action(h,move(i,'e4','e6'));assert.equal(h.powerSlots[A].well.remaining,3,'max charge cap');
 });
 test('Trinity Blessing dynamic own half aura, typed guards and royal refusal '+mode+' '+i,()=>{
  const g=setup(i,mode,{e7:a('n'),e8:a('n'),f8:b('p'),f9:b('p'),f5:d('n'),g7:d('n'),h7:c('p')});
  const h=action(g,spell(i,'blessing','h1'));
  denied(h,move(i,'f8','e7'));assert.ok(has(h,move(i,'f9','e8')));assert.equal(rows(h,i,'h7','halfGuard').length,0);
  denied(g,spell(i,'blessing','e7'));
  const g2=setup(i,mode,{e7:a('n'),e8:a('n'),f7:b('n'),f5:d('n'),g7:d('n')},{otherKits:{B:'mag'}});
  let r=action(g2,spell(i,'blessing','h1'));r=action(r,spell(i,'crush','e7','e8'));
  assert.equal(at(r,i,'e7').id,'A:e8');assert.equal(at(r,i,'e8').id,'A:e7');
  r=toTurn(r,seat('D',i));denied(r,move(i,'f5','e7'));assert.ok(has(r,move(i,'g7','e8')));
  r=toTurn(r,seat('A',i));assert.equal(rows(r,i,'e7','halfGuard').length,0);assert.equal(rows(r,i,'e8','halfGuard').length,0);
  const pinned=setup(i,mode,{h4:b('r')});assert.equal(fourIsCheck(pinned,seat('A',i)),true);denied(pinned,spell(i,'blessing','h1'));
 });
}

test('Trinity multi-source Vampire, Nyx protection purge, no resource cloning',()=>{
 for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const A=seat('A',i),secondRole=mode==='teams'?'C':'D',S=seat(secondRole,i);
  const two=setup(i,mode,{e4:a('r'),e6:b('n')},{otherKits:{[secondRole]:'trinity'}});
  two.powerSlots[A].well.remaining=1;two.powerSlots[S].well.remaining=1;
  let g=action(two,spell(i,'vampire','e6'));g=toTurn(g,S);g=action(g,spell(i,'vampire','e6'));
  assert.deepEqual(new Set(rows(g,i,'e6','vampire').map(r=>r.source)),new Set([A,S]));
  g=toTurn(g,A);const secondSlots=structuredClone(g.powerSlots[S]);g=action(g,move(i,'e4','e6'));
  assert.equal(g.powerSlots[A].well.remaining,2);assert.deepEqual(g.powerSlots[S],secondSlots);
  assert.equal(Object.keys(g.statusBook).length,0);
  // Nyx may purge both the direct guard and the dynamic Blessing guard;
  // removal is per piece, never the entire team aura.
  let p=setup(i,mode,{e4:a('p'),e5:a('n'),f5:b('p'),g5:b('n')},{otherKits:{B:'nyx'}});
  add(p,i,'e4','typedGuard','A',2,['p'],'source-start');
  p=action(p,spell(i,'blessing','h1'));assert.equal(rows(p,i,'e4','halfGuard').length,1);
  p=action(p,spell(i,'bolts','e4'));assert.equal(rows(p,i,'e4','typedGuard').length,0);assert.equal(rows(p,i,'e4','halfGuard').length,0);
  assert.equal(rows(p,i,'e5','halfGuard').length,1);
  if(mode==='ffa'){
   const gone=forfeitFourSeat(p,A);assert.ok(gone.ok);
   assert.ok(Object.values(gone.state.statusBook).flat().every(r=>r.source!==A));
  }
 }
});

test('Trinity normal T, royal safety and projected clocks',()=>{
 for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const g=setup(i,mode,{e4:a('p'),e6:b('n')},{rapid:false});
  assert.deepEqual(fourPowerStatus(g,seat('A',i)).map(p=>p.unlockWait),[1,4,10]);
  denied(g,spell(i,'well','e4'));let next=tick(g);next=toTurn(next,seat('A',i));
  assert.ok(has(next,spell(i,'well','e4')));next=action(next,spell(i,'well','e4'));
  const {seen,...projected}=JSON.parse(JSON.stringify(next));assert.deepEqual(projected.statusBook,next.statusBook);
  assert.deepEqual(fourPowerStatus(projected,seat('A',i)),fourPowerStatus(next,seat('A',i)));
  assert.deepEqual(fourLegalActions(projected),fourLegalActions(next));
  const checked=setup(i,mode,{h4:b('r'),e4:a('p')});denied(checked,spell(i,'well','e4'));denied(checked,spell(i,'vampire','h4'));
 }
});
