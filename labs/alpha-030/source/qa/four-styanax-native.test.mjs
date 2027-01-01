import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_STARTER_KITS,FOUR_KITS,createFourPosition,newFourGame,fourLegalActions,applyFourAction,fourPowerStatus,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
const role={A:0,B:1,C:2,D:3};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(r,i)=>FOUR_SEATS[(role[r]+i)%4];
const unit=(r,type)=>({role:r,type});
const a=t=>unit('A',t),b=t=>unit('B',t),c=t=>unit('C',t),d=t=>unit('D',t);
const kings={h1:a('k'),n8:b('k'),g14:c('k'),a7:d('k')};
function setup(i,mode,pieces,opts={}){
 const positions={...kings,...pieces};
 const board=Object.fromEntries(Object.entries(positions).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.role+':'+s,seat:seat(p.role,i),type:p.type}]));
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'styanax'},experimentalKits:true,rapid:true,...opts});
}
const spell=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
const has=(g,intent)=>fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
const at=(g,i,s)=>g.board[rot(s,i)];
const status=(g,i,s,id)=>g.statusBook?.[at(g,i,s)?.id]?.find(row=>row.kind===id);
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



test('Styanax metadata and closed normal gate',()=>{
 assert.ok(FOUR_KITS.styanax);assert.equal(FOUR_STARTER_KITS.styanax,undefined);
 assert.throws(()=>newFourGame({kits:{s:'styanax'}}));
 assert.deepEqual(FOUR_KITS.styanax.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['axios',3,2,3],['tharros',2,5,4],['laststand',1,11,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Styanax Axios clear ray victim orientation + blocked freeze '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('r'),h5:b('n'),f7:d('p'),g6:c('n'),i5:a('p')});
  const m=spell(i,'axios','f5','h5');assert.ok(has(g,m));
  denied(g,spell(i,'axios','f5','j5'));const out=action(g,m);
  assert.equal(at(out,i,'h5').id,'B:h5');assert.ok(status(out,i,'h5','immobile'));
  assert.equal(ready(out,i,'axios').remaining,2);
  const push=setup(i,mode,{f5:a('r'),h5:b('n'),f7:d('p')});
  const p=action(push,m);assert.equal(at(p,i,'i5').id,'B:h5');
  const q=action(push,spell(i,'axios','f5','f7'));assert.equal(at(q,i,'e7').id,'D:f7');
 });
 test('Styanax Tharros strips, retreat or silence '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('p'),f6:b('n'),g6:a('n')});
  const target=at(g,i,'f6');g.statusBook=putStatus(g.statusBook,g,{pieceId:target.id,source:seat('B',i),kind:'absorb',clock:'source-start',duration:3,value:true});
  const m=spell(i,'tharros','f6');const out=action(g,m);
  assert.equal(status(out,i,'f6','absorb'),undefined);assert.ok(status(out,i,'f6','noCapture'));assert.equal(ready(out,i,'tharros').remaining,1);
  const push=setup(i,mode,{f5:a('p'),f6:b('n')});
  const result=action(push,m);assert.equal(at(result,i,'g6').id,'B:f6');assert.equal(status(result,i,'g6','noCapture'),undefined);
 });
 test('Styanax Last Stand canonical file, destroys one visible pawn, pushes others '+mode+' '+i,()=>{
  const g=setup(i,mode,{f4:a('r'),f2:a('p'),f6:b('p'),f7:d('n'),f9:c('n')});
  const m=spell(i,'laststand','f1');assert.ok(has(g,m));denied(g,spell(i,'laststand','f2'));
  const out=applyFourAction(g,m);assert.ok(out.ok);assert.equal(at(out.state,i,'f6'),undefined);
  assert.ok(out.events.some(e=>e.kind==='destroy'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));
  assert.equal(at(out.state,i,'e7').id,'D:f7');
  assert.equal(at(out.state,i,mode==='ffa'?'f10':'f9').id,'C:f9');
 });
 test('Styanax Phalanx blocks forced transfer, not freeze '+mode+' '+i,()=>{
  let g=setup(i,mode,{f5:a('p'),f6:a('p'),h5:b('n')},{kits:{[seat('A',i)]:'styanax',[seat('B',i)]:'styanax'},turn:seat('B',i)});
  const out=action(g,spell(i,'axios','h5','f5'));assert.equal(at(out,i,'f5').id,'A:f5');assert.ok(status(out,i,'f5','immobile'));
  const alone=setup(i,mode,{f5:a('p'),h5:b('n')},{kits:{[seat('A',i)]:'styanax',[seat('B',i)]:'styanax'},turn:seat('B',i)});
  const moved=action(alone,spell(i,'axios','h5','f5'));assert.equal(at(moved,i,'f4').id,'A:f5');
 });
}
import {FOUR_TOPOLOGIES} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Styanax uses real Fury and Trinity immunity, purge still useful '+mode+' '+i,()=>{
 let g=setup(i,mode,{f5:a('r'),f6:a('p'),e8:b('n'),g6:a('p')},{kits:{[seat('A',i)]:'styanax',[seat('B',i)]:'valkyr'},turn:seat('B',i)});
 g=action(g,move(i,'e8','f6'));assert.ok(status(g,i,'f6','fury'));g=tickKing(g);g=tickKing(g);
 denied(g,spell(i,'axios','f5','f6'));denied(g,spell(i,'tharros','f6'));
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:e8',source:seat('B',i),kind:'absoluteGuard',clock:'source-start',duration:1,value:true});
 const purge=action(g,spell(i,'tharros','f6'));assert.equal(status(purge,i,'f6','absoluteGuard'),undefined);assert.equal(status(purge,i,'f6','noCapture'),undefined);
 const t=setup(i,mode,{f5:a('r'),f6:b('p'),n8:null,g7:b('k')},{kits:{[seat('A',i)]:'styanax',[seat('B',i)]:'trinity'}});
 denied(t,spell(i,'axios','f5','f6'));const out=action(t,spell(i,'tharros','f6'));assert.equal(at(out,i,'f6').id,'B:f6');assert.ok(status(out,i,'f6','noCapture'));
});
test('Styanax retreat respects victim-specific Nezha fire and solid glass',()=>{
 for(const [kit,tag,from,to,role] of [['nezha','firewalker','g6','g8','B'],['nezha','firewalker','e6','e8','D'],['gara','vitrify','g6','h5','B']]){
  const pieces=kit==='gara'?{f5:a('r'),f6:b('n'),g5:b('n')}:{f5:a('r'),f6:role==='B'?b('p'):d('p'),[from]:b('n')};
  let g=setup(0,'ffa',pieces,{kits:{s:'styanax',e:kit},turn:'e'});g=action(g,spell(0,tag,from,to));while(g.turn!=='s')g=tickKing(g);
  const out=action(g,spell(0,'axios','f5','f6'));
  if(role==='B'&&kit==='nezha'){assert.equal(out.board.g6.id,'B:f6');assert.equal(status(out,0,'g6','immobile'),undefined);}
  else{assert.ok(status(out,0,'f6','immobile'));}
 }
});
test('Last Stand full-column hostile royal veto beyond ring void, partner royal not veto',()=>{
 for(const mode of ['ffa','teams']){
  const g=setup(0,mode,{f2:a('p'),f4:a('r'),f5:b('p'),g14:null,f12:c('k')},{topology:'ring'});
  const m=spell(0,'laststand','f1');if(mode==='ffa')denied(g,m);else assert.ok(has(g,m));
 }
 const side=setup(0,'ffa',{a4:a('r'),a6:a('p'),c8:d('k'),a7:b('p')});
 const m=spell(0,'laststand','a4');assert.ok(has(side,m));denied(side,spell(0,'laststand','a1'));denied(side,spell(0,'laststand','a6'));
});
for(let i=0;i<4;i++)test('Styanax actual royal safety own/partner '+i,()=>{
 for(const mode of ['ffa','teams']){
  const g=setup(i,mode,{h1:null,h4:a('k'),h8:b('r'),h6:b('p'),f6:a('n')});
  denied(g,spell(i,'axios','f6','h6'));
  const t=setup(i,mode,{h1:null,h4:a('k'),h8:b('r'),h6:b('p'),g6:a('n')});denied(t,spell(i,'tharros','h6'));
  const l=setup(i,mode,{h1:null,h4:a('k'),h2:a('p'),h6:b('p'),h8:b('r'),i8:a('p')});denied(l,spell(i,'laststand','h1'));
 }
 const p=setup(i,'teams',{g14:null,e8:c('k'),k8:b('r'),h8:b('p'),h6:a('p'),h4:a('n')});denied(p,spell(i,'laststand','h1'));
});
test('Phalanx excludes partner pawn from grouping',()=>{
 const g=setup(0,'teams',{f5:a('p'),f6:c('p'),h5:b('n')},{kits:{s:'styanax',e:'styanax'},turn:'e'});
 const out=action(g,spell(0,'axios','h5','f5'));assert.equal(out.board.f4.id,'A:f5');
});
test('Tharros strips real Nezha Halo without triggering absorption',()=>{
 let g=setup(0,'ffa',{f5:a('r'),f6:b('n'),g6:a('p')},{kits:{s:'styanax',e:'nezha'},turn:'e'});
 g=action(g,spell(0,'halo','f6'));while(g.turn!=='s')g=tickKing(g);
 const out=action(g,spell(0,'tharros','f6'));assert.equal(status(out,0,'f6','halo'),undefined);assert.ok(status(out,0,'f6','noCapture'));
});
test('Banshee taxes direct Axios and Tharros, not Last Stand destruction',()=>{
 const g=setup(0,'ffa',{f4:a('r'),f5:a('p'),f6:b('p'),g6:b('b')},{kits:{s:'styanax',e:'banshee'}});
 assert.equal(ready(action(g,spell(0,'axios','f5','f6')),0,'axios').wait,4);
 assert.equal(ready(action(g,spell(0,'tharros','f6')),0,'tharros').wait,5);
 assert.equal(ready(action(g,spell(0,'laststand','f1')),0,'laststand').wait,0);
});
test('Styanax native opening exact on 8 maps, rotations/modes, mixed with Nezha/Gara/Trinity',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'styanax'])),{s:'styanax',e:'nezha',n:'gara',w:'trinity'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='styanax'?FOUR_SEATS:['s']){
  let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});
  assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);
 }
});

test('Styanax Last Stand refuses file with neither pawn destruction nor possible push',()=>{
 const g=setup(0,'ffa',{f2:a('p'),f4:a('n'),f6:b('q'),g6:d('n')});denied(g,spell(0,'laststand','f1'));
});

test('Styanax Last Stand bypasses true Rhino/Baruuk protection without capture or resource reward',()=>{
 for(const [kit,id] of [['rhino','ironskin'],['baruuk','elude']]){
  let g=setup(0,'ffa',{f4:a('r'),f2:a('p'),f6:b('p')},{kits:{s:'styanax',e:kit},turn:'e'});
  g=action(g,spell(0,id,'f6'));while(g.turn!=='s')g=tickKing(g);
  assert.ok(status(g,0,'f6',kit==='rhino'?'absorb':'elude'));
  const out=applyFourAction(g,spell(0,'laststand','f1'));assert.ok(out.ok);assert.equal(out.state.board.f6,undefined);
  assert.ok(out.events.some(e=>e.kind==='destroy'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.kind==='resource'));
  if(kit==='baruuk')assert.equal(out.state.restraints.e,3);
 }
});
test('Tharros only emits strip event when there is actual active protection',()=>{
 const g=setup(0,'ffa',{f5:a('p'),f6:b('n')});const out=applyFourAction(g,spell(0,'tharros','f6'));assert.ok(out.ok);
 assert.ok(!out.events.some(e=>e.effect==='stripProtection'));assert.equal(out.state.board.g6.id,'B:f6');
});
test('Axios freeze and Tharros noCapture expire after the victim personal action only',()=>{
 for(const id of ['axios','tharros']){
  let g=setup(0,'ffa',{f5:a('r'),f6:b('n'),g6:a('p')});
  g=action(g,id==='axios'?spell(0,id,'f5','f6'):spell(0,id,'f6'));
  const kind=id==='axios'?'immobile':'noCapture';assert.ok(status(g,0,'f6',kind));
  g=tickKing(g);assert.equal(status(g,0,'f6',kind),undefined);
 }
});
for(let i=0;i<4;i++)test('Last Stand deterministic mixed-victim ordering and nearest visible pawn '+i,()=>{
 const g=setup(i,'ffa',{f2:a('p'),f4:a('r'),f3:b('p'),f5:b('p'),f7:c('n'),f8:b('n')});
 const out=action(g,spell(i,'laststand','f1'));assert.equal(at(out,i,'f3'),undefined);assert.equal(at(out,i,'g5').id,'B:f5');
 // C f7 has personal rank 8 and B f8 personal rank 9. C is attempted
 // before B vacates f8, so no second pass or opportunistic retry.
 assert.equal(at(out,i,'f7').id,'C:f7');assert.equal(at(out,i,'g8').id,'B:f8');
});
