import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_STARTER_KITS,FOUR_KITS,FOUR_TOPOLOGIES,createFourPosition,fourLegalActions,applyFourAction,fourPowerStatus,fourIsCheck} from '../public/echiquier/four-engine.mjs';
const role={A:0,B:1,C:2,D:3};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(r,i)=>FOUR_SEATS[(role[r]+i)%4];
const unit=(r,type)=>({role:r,type});
const a=t=>unit('A',t),b=t=>unit('B',t),c=t=>unit('C',t),d=t=>unit('D',t);
const kings={h1:a('k'),n8:b('k'),g14:c('k'),a7:d('k')};
function setup(i,mode,pieces,opts={}){
 const positions={...kings,...pieces};
 const board=Object.fromEntries(Object.entries(positions).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.role+':'+s,seat:seat(p.role,i),type:p.type}]));
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'nyx'},experimentalKits:true,rapid:true,...opts});
}
const spell=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
const has=(g,intent)=>fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
const at=(g,i,s)=>g.board[rot(s,i)];
const status=(g,i,s,id)=>Object.fromEntries((g.statusBook?.[at(g,i,s)?.id]||[]).filter(row=>row.kind===id).map(row=>[row.source,row.until]));
const removeStatus=(g,id,kind)=>{g.statusBook[id]=(g.statusBook[id]||[]).filter(row=>row.kind!==kind);};

const ready=(g,i,id)=>fourPowerStatus(g,seat('A',i)).find(p=>p.id===id);
function action(g,intent){
 const immutable=JSON.stringify(g),out=applyFourAction(g,intent);
 assert.equal(JSON.stringify(g),immutable,'transaction pure');assert.ok(out.ok,JSON.stringify({intent,code:out.code,turn:g.turn}));
 return out.state;
}
function tickKing(g){
 const candidate=fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);
 assert.ok(candidate,'legal quiet king move');return action(g,candidate);
}
function denied(g,intent){const before=JSON.stringify(g);assert.equal(has(g,intent),false);assert.equal(applyFourAction(g,intent).ok,false);assert.equal(JSON.stringify(g),before);}
test('Nyx admitted only in explicit native experimental laboratory, no starter/network roster change',()=>{
 assert.ok(FOUR_KITS.nyx);assert.equal(FOUR_STARTER_KITS.nyx,undefined);
 const g=setup(0,'ffa',{});assert.equal(g.kits.s,'nyx');
 const board=Object.fromEntries(Object.entries(g.board).map(([s,p])=>[s,p]));
 assert.throws(()=>createFourPosition({board,kits:{s:'nyx'}}));
 assert.deepEqual(FOUR_KITS.nyx.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['mindcontrol',3,2,3],['bolts',2,5,4],['chaos',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Nyx Mind Control/passive '+mode+' rotation '+i,()=>{
  const g=setup(i,mode,{g6:b('p'),e5:a('n'),e7:d('n'),j8:c('p'),e8:b('p')});
  const m=spell(i,'mindcontrol','g6','f6');assert.ok(has(g,m));
  assert.ok(has(g,spell(i,'mindcontrol','g6','g5')));assert.ok(has(g,spell(i,'mindcontrol','g6','g7')));
  denied(g,spell(i,'mindcontrol','g6','h6'));
  denied(g,spell(i,'mindcontrol','e8','d8')); // target pawn would be promoted.
  if(mode==='teams')denied(g,spell(i,'mindcontrol','j8','j7'));else assert.ok(has(g,spell(i,'mindcontrol','j8','j7')));
  let out=action(g,m);
  assert.equal(at(out,i,'g6'),undefined);assert.equal(at(out,i,'f6').id,'B:g6');
  assert.equal(at(out,i,'f6').moved,true);assert.equal(out.ply,1);assert.equal(out.turn,seat('B',i));
  assert.equal(ready(out,i,'mindcontrol').remaining,2);assert.equal(ready(out,i,'mindcontrol').wait,3);
  assert.ok(Object.keys(status(out,i,'f6','noCapture')).length);
  assert.ok(!has(out,move(i,'f6','e5'))&&!has(out,move(i,'f6','e7')));assert.ok(has(out,move(i,'f6','e6')));
  // Royal attack must still exist. Read-only synthetic alternate position,
  // not a legal mutation: replace A knight e5 with A sovereign.
  const attackView=structuredClone(out);attackView.board[rot('e5',i)]=attackView.board[rot('h1',i)];delete attackView.board[rot('h1',i)];
  assert.equal(fourIsCheck(attackView,seat('A',i)),true);
  const control=structuredClone(out);removeStatus(control,at(control,i,'f6').id,'noCapture');assert.ok(has(control,move(i,'f6','e5')));
  // Let B/C/D/A each play. Only B's own action clears its capture ban.
  out=tickKing(out);assert.equal(Object.keys(status(out,i,'f6','noCapture')).length,0);
  for(let n=0;n<3;n++)out=tickKing(out);
  assert.equal(out.turn,seat('B',i));assert.ok(has(out,move(i,'f6','e5')));
  // A true local hole stops movement (not treated as a portal).
  const hole=setup(i,mode,{j6:b('p')},{topology:'ring'});
  denied(hole,spell(i,'mindcontrol','j6','i6'));
 });
 test('Nyx Bolts strip, dual hostile camps, range and own King anchor '+mode+' rotation '+i,()=>{
  const g=setup(i,mode,{a7:null,b7:d('k'),a6:b('r'),c4:d('n'),d5:a('n'),f5:c('n')});
  const id=at(g,i,'a6').id;g.effects[id]={parade:{[seat('A',i)]:g.turns[seat('A',i)]+1}};
  const m=spell(i,'bolts','a6','c4');assert.ok(has(g,m));assert.ok(has(g,spell(i,'bolts','c4','a6')));assert.ok(has(g,spell(i,'bolts','a6')));
  denied(g,spell(i,'bolts','a6','n8'));
  if(mode==='teams')denied(g,spell(i,'bolts','a6','f5'));
  let out=action(g,m);
  assert.equal(at(out,i,'a6').id,id);assert.equal(Object.keys(out.effects[id]?.parade||{}).length,0);
  assert.ok(Object.keys(status(out,i,'a6','rangeReduction')).length);
  assert.ok(Object.keys(status(out,i,'c4','rangeReduction')).length||at(out,i,'c4').type==='n');
  // Full 14×14 line: one fewer square, not a reduction of attacks to zero.
  assert.ok(!has(out,move(i,'a6','n6')));assert.ok(has(out,move(i,'a6','m6')));
  const control=structuredClone(out);removeStatus(control,id,'rangeReduction');assert.ok(has(control,move(i,'a6','n6')));
  out=tickKing(out);out=tickKing(out);assert.equal(out.turn,seat('D',i));assert.ok(has(out,move(i,'c4','e5')),'knight retains jump');
  const kingAnchor=setup(i,mode,{f3:b('r'),j3:d('n')});
  assert.ok(has(kingAnchor,spell(i,'bolts','f3','j3')),'king is eligible own common anchor');
  const withoutAnchor=setup(i,mode,{a7:null,b7:d('k'),a6:b('r'),c4:d('n')});denied(withoutAnchor,m);
 });
 test('Nyx Chaos same-seat adjacency, canonical global token and independent victim clocks '+mode+' rotation '+i,()=>{
  const g=setup(i,mode,{e6:b('n'),f6:b('p'),i5:d('n'),i6:d('p'),h8:c('n'),i8:c('p'),d4:a('p'),e5:a('p'),g4:a('p'),f7:a('p'),m8:b('p'),k10:b('n'),l10:d('n')});
  const m=spell(i,'chaos','h1');assert.ok(has(g,m));denied(g,spell(i,'chaos','d4'));
  const out=action(g,m);
  for(const s of ['e6','f6','i5','i6','m8'])assert.ok(Object.keys(status(out,i,s,'noCapture')).length,s);
  for(const s of ['h8','i8'])assert.equal(Boolean(Object.keys(status(out,i,s,'noCapture')).length),mode==='ffa',s);
  for(const s of ['d4','k10','l10','n8'])assert.equal(Object.keys(status(out,i,s,'noCapture')).length,0,s);
  assert.ok(!has(out,move(i,'f6','e5')));
  const afterB=tickKing(out);assert.equal(Object.keys(status(afterB,i,'f6','noCapture')).length,0);
  assert.ok(Object.keys(status(afterB,i,'i5','noCapture')).length);
  let afterD=tickKing(afterB);afterD=tickKing(afterD);assert.equal(Object.keys(status(afterD,i,'i5','noCapture')).length,0);
  const differentOnly=setup(i,mode,{e6:b('n'),f6:d('p')});denied(differentOnly,m);
 });
}

test('Nyx royal safety, partner check, source stacking and JSON projection',()=>{
 for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const pinned=setup(i,mode,{h5:b('r'),h3:b('p')});
  denied(pinned,spell(i,'mindcontrol','h3','g3'));
  assert.ok(has(pinned,spell(i,'mindcontrol','h3','h4')));
  const allyPinned=setup(i,mode,{g10:b('r'),g12:b('p')});
  if(mode==='teams')denied(allyPinned,spell(i,'mindcontrol','g12','f12'));else assert.ok(has(allyPinned,spell(i,'mindcontrol','g12','f12')));
  const g=setup(i,mode,{g6:b('p'),e5:a('n')});
  const id=at(g,i,'g6').id,aSeat=seat('A',i),bSeat=seat('B',i),dSeat=seat('D',i);
  g.statusBook[id]=[[aSeat,2],[dSeat,3]].map(([source,duration])=>({pieceId:id,source,kind:'noCapture',clock:'victim-end',until:g.turns[bSeat]+duration,value:true}));
  const out=action(g,spell(i,'mindcontrol','g6','f6'));
  assert.equal(status(out,i,'f6','noCapture')[aSeat],g.turns[bSeat]+2,'recast cannot shorten a source effect');
  assert.equal(status(out,i,'f6','noCapture')[dSeat],g.turns[bSeat]+3,'other sources persist');
  const {seen,...publicView}=JSON.parse(JSON.stringify(out));
  assert.deepEqual(publicView.effects,out.effects);assert.deepEqual(publicView.statusBook,out.statusBook);assert.deepEqual(publicView.powerSlots,out.powerSlots);
  for(const s of FOUR_SEATS){assert.deepEqual(fourPowerStatus(publicView,s),fourPowerStatus(out,s));assert.equal(fourIsCheck(publicView,s),fourIsCheck(out,s));}
  assert.deepEqual(fourLegalActions(publicView),fourLegalActions(out));
  const slow=setup(i,mode,{g6:b('p')},{rapid:false});
  assert.equal(ready(slow,i,'mindcontrol').unlockWait,1);denied(slow,spell(i,'mindcontrol','g6','f6'));
  let warmed=slow;for(let n=0;n<4;n++)warmed=tickKing(warmed);
  assert.equal(warmed.turn,aSeat);assert.equal(ready(warmed,i,'mindcontrol').unlockWait,0);
  assert.ok(has(warmed,spell(i,'mindcontrol','g6','f6')));
 }
});

test('Nyx all native map geometries and existing starter capture restriction',()=>{
 for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const g=setup(i,mode,{j5:b('p'),e4:a('r'),e6:b('n'),e7:b('p'),d6:d('n')},{topology});
  const m=spell(i,'mindcontrol','j5','i5');
  const moved=action(g,m);
  assert.equal(at(moved,i,'i5').id,'B:j5');assert.equal(at(moved,i,'j5'),undefined);
  assert.equal(moved.turn,seat('B',i));assert.equal(moved.ply,1); // a relay never fires implicitly.
  const paired=action(g,spell(i,'bolts','e6','d6'));assert.equal(at(paired,i,'e6').id,'B:e6');assert.equal(paired.ply,1);
  const global=action(g,spell(i,'chaos','h1'));assert.ok(Object.keys(status(global,i,'e6','noCapture')).length);assert.ok(Object.keys(status(global,i,'e7','noCapture')).length);
 }
 for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const g=setup(i,mode,{e6:b('r'),f6:b('p'),e4:a('p')},{kits:{[seat('A',i)]:'nyx',[seat('B',i)]:'excalibur'}});
  const out=action(g,spell(i,'chaos','h1'));
  const blade=spell(i,'blade','e6','e4');denied(out,blade);
  const control=structuredClone(out);removeStatus(control,at(control,i,'e6').id,'noCapture');assert.ok(has(control,blade),'same Excalibur blade legal without capture ban');
 }
});
