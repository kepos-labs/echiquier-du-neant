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
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'baruuk'},experimentalKits:true,rapid:true,...opts});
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


const restraint=(g,i)=>g.restraints[seat('A',i)];
test('Baruuk native metadata and resource gates',()=>{
 assert.ok(FOUR_KITS.baruuk);assert.equal(FOUR_STARTER_KITS.baruuk,undefined);
 assert.throws(()=>newFourGame({kits:{s:'baruuk'}}));
 assert.deepEqual(FOUR_KITS.baruuk.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['elude',3,2,3],['lull',2,5,5],['serenestorm',1,8,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Baruuk Elude geometry and expiry '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('n'),f7:b('r'),h5:d('r'),f9:b('q'),h4:a('q')});
  assert.equal(restraint(g,i),4);denied(g,spell(i,'elude','h4'));denied(g,spell(i,'elude','h1'));
  const out=action(g,spell(i,'elude','f5'));assert.equal(restraint(out,i),3);
  assert.ok(status(out,i,'f5','elude'));denied(out,move(i,'f7','f5'));
  let expire=out;for(let j=0;j<7;j++)expire=tickKing(expire);assert.equal(status(expire,i,'f5','elude'),undefined);
 });
 test('Baruuk Lull local priority and hostile clocks '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('n'),f6:b('n'),f4:d('n'),g5:c('n'),e5:b('p')});
  const out=action(g,spell(i,'lull','f5'));assert.equal(restraint(out,i),2);
  assert.ok(status(out,i,'f6','immobile'));assert.ok(status(out,i,'f4','immobile'));assert.equal(status(out,i,'g5','immobile'),undefined);assert.equal(status(out,i,'e5','immobile'),undefined);
  const next=tickKing(out);assert.equal(status(next,i,'f6','immobile'),undefined);assert.ok(status(next,i,'f4','immobile'));
 });
 test('Baruuk Serene own-target retreat orientation and incomplete freeze '+mode+' '+i,()=>{
  let g=setup(i,mode,{f5:a('n'),f6:b('p'),f7:c('n'),f8:d('n'),g6:a('p')});
  const m=spell(i,'serenestorm','f5','f6');denied(g,m);g.restraints[seat('A',i)]=0;
  const out=action(g,m);assert.equal(at(out,i,'d8').id,'D:f8');
  assert.equal(at(out,i,'f6').id,'B:f6');assert.ok(status(out,i,'f6','immobile'));
  assert.equal(status(out,i,'f6','immobile').until,2);
  if(mode==='teams')assert.equal(at(out,i,'f7').id,'C:f7');else assert.equal(at(out,i,'f9').id,'C:f7');
  assert.equal(restraint(out,i),0);assert.equal(ready(out,i,'serenestorm').remaining,0);
 });
 test('Baruuk restraint decrements actual hostile capture only '+mode+' '+i,()=>{
  let g=setup(i,mode,{f5:a('p'),f6:b('r')},{turn:seat('B',i)});
  let out=action(g,move(i,'f6','f5'));assert.equal(restraint(out,i),3);
  g.statusBook=putStatus(g.statusBook,g,{pieceId:'A:f5',source:seat('A',i),kind:'absorb',clock:'source-start',duration:3,value:true});
  out=action(g,move(i,'f6','f5'));assert.equal(restraint(out,i),4);assert.equal(at(out,i,'f5').id,'A:f5');
 });
}
import {FOUR_TOPOLOGIES,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Resource gate opens zero through real Elude, Lull and hostile capture; floor 0',()=>{
 let g=setup(0,'ffa',{f5:a('n'),f6:b('n'),e5:d('p'),j4:a('p'),j5:b('r')});
 g=action(g,spell(0,'elude','f5'));g=action(g,move(0,'j5','j4'));assert.equal(restraint(g,0),2);
 g=tickKing(g);g=tickKing(g);
 g=action(g,spell(0,'lull','f5'));assert.equal(restraint(g,0),0);
 for(let j=0;j<3;j++)g=tickKing(g);
 assert.ok(fourLegalActions(g).some(i=>i.spellId==='serenestorm'));
 assert.equal(ready(g,0,'serenestorm').restraintBlocked,false);
});
test('Elude blocks remote close capture, allows long and royal; Sonar bypass and Nyx purge',()=>{
 for(const kit of ['excalibur','banshee','nyx']){
  let g=setup(0,'ffa',{f5:a('n'),g6:b('p'),f9:b('r')},{kits:{s:'baruuk',e:kit}});
  g=action(g,spell(0,'elude','f5'));denied(g,move(0,'g6','f5'));assert.ok(has(g,move(0,'f9','f5')));
  if(kit==='excalibur'){denied(g,spell(0,'blade','g6','f5'));continue;}
  g=action(g,spell(0,kit==='nyx'?'bolts':'sonar','f5'));while(g.turn!=='e')g=tickKing(g);
  assert.ok(has(g,move(0,'g6','f5')));assert.equal(Boolean(status(g,0,'f5','elude')),kit==='banshee');
  g=action(g,move(0,'g6','f5'));assert.equal(restraint(g,0),2);
 }
 let royal=setup(0,'ffa',{f5:a('n'),n8:null,g6:b('k')});royal=action(royal,spell(0,'elude','f5'));assert.ok(has(royal,move(0,'g6','f5')));
});
test('Adverse remote capture costs restraint, explicit destruction and own loss do not',()=>{
 for(const kit of ['excalibur','ivara']){
  const g=setup(0,'ffa',{f5:a('p'),g6:b('n')},{kits:{s:'baruuk',e:kit},turn:'e'});
  const out=action(g,spell(0,kit==='ivara'?'artemis':'blade','g6','f5'));
  assert.equal(restraint(out,0),kit==='ivara'?4:3);
 }
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Lull filters true Fury and Trinity immunity before quota '+mode+' '+i,()=>{
 let g=setup(i,mode,{f5:a('r'),f6:a('p'),e8:b('n'),f4:d('p'),a7:null,e3:d('k'),g5:b('n'),e5:b('n'),d6:d('n')},{kits:{[seat('A',i)]:'baruuk',[seat('B',i)]:'valkyr',[seat('D',i)]:'trinity'},turn:seat('B',i)});
 g=action(g,move(i,'e8','f6'));assert.ok(status(g,i,'f6','fury'));g=tickKing(g);g=action(g,move(i,'d6','f7'));
 const out=action(g,spell(i,'lull','f5'));
 assert.equal(restraint(out,i),1);assert.equal(status(out,i,'f6','immobile'),undefined);assert.equal(status(out,i,'f4','immobile'),undefined);
 assert.ok(status(out,i,'g5','immobile'));assert.ok(status(out,i,'e5','immobile'));
});
test('Serene cannot be a no-op on immune Trinity pawn/royal, cannot pierce glass/void',()=>{
 let g=setup(0,'ffa',{f5:a('n'),f6:b('p'),n8:null,g7:b('k')},{kits:{s:'baruuk',e:'trinity'}});
 g.restraints.s=0;denied(g,spell(0,'serenestorm','f5','f6'));denied(g,spell(0,'lull','f5'));
 const royal=setup(0,'ffa',{f5:a('n'),n8:null,f7:b('k')});royal.restraints.s=0;denied(royal,spell(0,'serenestorm','f5','f6'));
 let wall=setup(0,'ffa',{f4:a('n'),e6:b('n'),f7:b('n')},{kits:{s:'baruuk',e:'gara'},turn:'e'});
 wall.restraints.s=0;wall=action(wall,spell(0,'vitrify','f6','e5'));while(wall.turn!=='s')wall=tickKing(wall);
 denied(wall,spell(0,'serenestorm','f4','f5'));
 const ring=setup(0,'ffa',{e7:a('n'),j7:b('n')},{topology:'ring'});ring.restraints.s=0;denied(ring,spell(0,'serenestorm','e7','f7'));
});
for(let i=0;i<4;i++)test('Serene cannot expose own sovereign or previously safe partner '+i,()=>{
 for(const mode of ['ffa','teams']){const own=setup(i,mode,{h1:null,h4:a('k'),h8:b('r'),h6:b('p'),f6:a('n')});own.restraints[seat('A',i)]=0;denied(own,spell(i,'serenestorm','f6','g6'));}
 const partner=setup(i,'teams',{g5:b('r'),g7:b('p'),e7:a('n')});partner.restraints[seat('A',i)]=0;denied(partner,spell(i,'serenestorm','e7','f7'));
});
test('All Baruuk starts exact registry and mixed resource only on own seat',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'baruuk'])),{s:'baruuk',e:'trinity',n:'valkyr',w:'gara'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='baruuk'?FOUR_SEATS:['s']){
  let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});
  assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);
  assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  assert.deepEqual(g.restraints,Object.fromEntries(FOUR_SEATS.filter(s=>kits[s]==='baruuk').map(s=>[s,4])));
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);
 }
 const g=setup(0,'ffa',{}),out=forfeitFourSeat(g,'s');assert.ok(out.ok);assert.deepEqual(out.state.restraints,{});
});
test('Serene blocked Fury target creates no gratuitous action and freeze lasts two victim turns',()=>{
 let g=setup(0,'ffa',{f5:a('n'),f6:a('p'),e8:b('n'),g6:a('p')},{kits:{s:'baruuk',e:'valkyr'},turn:'e'});
 g.restraints.s=0;g=action(g,move(0,'e8','f6'));assert.ok(status(g,0,'f6','fury'));g=tickKing(g);g=tickKing(g);
 denied(g,spell(0,'serenestorm','f5','f6'));
 let freeze=setup(0,'ffa',{f5:a('n'),f6:b('n'),g6:a('p')});freeze.restraints.s=0;
 freeze=action(freeze,spell(0,'serenestorm','f5','f6'));assert.ok(status(freeze,0,'f6','immobile'));
 freeze=tickKing(freeze);assert.ok(status(freeze,0,'f6','immobile'));
 for(let j=0;j<3;j++)freeze=tickKing(freeze);
 assert.equal(freeze.turn,'e');assert.ok(status(freeze,0,'f6','immobile'));
 freeze=tickKing(freeze);assert.equal(status(freeze,0,'f6','immobile'),undefined);
});
test('Retenue floor and owner-specific values across several Baruuks',()=>{
 let g=setup(0,'ffa',{f5:a('p'),f6:b('r')},{kits:{s:'baruuk',e:'baruuk'},turn:'e'});
 g.restraints.s=0;g=action(g,move(0,'f6','f5'));assert.equal(restraint(g,0),0);assert.equal(g.restraints.e,4);
});
test('Sonar protection bypass cannot override attacker Chaos noCapture on Elude',()=>{
 let g=setup(0,'ffa',{f5:a('n'),g6:b('p'),h6:b('p')},{kits:{s:'baruuk',e:'banshee',n:'nyx'}});
 g=action(g,spell(0,'elude','f5'));g=action(g,spell(0,'sonar','f5'));
 g=action(g,spell(0,'chaos','g14'));g=tickKing(g);g=tickKing(g);
 assert.equal(g.turn,'e');assert.ok(status(g,0,'f5','elude'));assert.ok(status(g,0,'f5','sonar'));assert.ok(status(g,0,'g6','noCapture'));
 denied(g,move(0,'g6','f5'));assert.equal(restraint(g,0),3);
 const control=structuredClone(g);delete control.statusBook['B:g6'];
 const out=action(control,move(0,'g6','f5'));assert.equal(restraint(out,0),2);
});
test('Eliminated Baruuk resource deleted without touching other seats or resurrecting on statue capture',()=>{
 const g=setup(0,'ffa',{f5:a('p'),f6:b('r')},{kits:{s:'baruuk',e:'baruuk'},turn:'e'});g.restraints.s=2;g.restraints.e=3;
 const out=forfeitFourSeat(g,'s');assert.ok(out.ok);assert.deepEqual(out.state.restraints,{e:3});assert.deepEqual(g.restraints,{s:2,e:3});
 assert.deepEqual(fourPowerStatus(out.state,'s'),[]);assert.equal(out.state.board.f5.seat,null);
 const next=action(out.state,move(0,'f6','f5'));assert.deepEqual(next.restraints,{e:3});assert.equal(next.board.f5.id,'B:f6');
});
