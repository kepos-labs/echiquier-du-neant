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
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'gara'},experimentalKits:true,rapid:true,...opts});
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

const cut=(i,from,direction,to)=>({...spell(i,'shatter',from,to),direction:rot(direction,i)});
test('Gara metadata and non-experimental gate',()=>{
 assert.ok(FOUR_KITS.gara);assert.equal(FOUR_STARTER_KITS.gara,undefined);
 assert.throws(()=>newFourGame({kits:{s:'gara'}}));
 assert.deepEqual(FOUR_KITS.gara.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['splinter',3,2,3],['vitrify',2,5,4],['shatter',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Gara Splinter '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('n'),g6:b('p'),h4:a('q')});
  denied(g,spell(i,'splinter','h4'));denied(g,spell(i,'splinter','h1'));
  const out=action(g,spell(i,'splinter','f5'));assert.ok(status(out,i,'f5','typedGuard'));
  denied(out,move(i,'g6','f5'));assert.equal(ready(out,i,'splinter').remaining,2);
  let expire=out;for(let j=0;j<7;j++)expire=tickKing(expire);assert.equal(status(expire,i,'f5','typedGuard'),undefined);
 });
 test('Gara Vitrify two opaque cells, no second pair, expiration and passive '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('n'),g4:b('p'),f7:c('p'),e6:d('n')});
  const m=spell(i,'vitrify','f6','g5');assert.ok(has(g,m));
  denied(g,spell(i,'vitrify','f6','h5'));const out=action(g,m);
  assert.equal(out.glassWalls.length,2);assert.equal(ready(out,i,'vitrify').remaining,1);
  assert.ok(!fourLegalActions(out).some(a=>a.to===rot('g5',i)&&a.kind==='move'));
  const clone=structuredClone(out);clone.turn=seat('A',i);clone.powerSlots[seat('A',i)].vitrify.readyAt=0;assert.ok(!fourLegalActions(clone).some(a=>a.spellId==='vitrify'));
  let expire=out;for(let j=0;j<7;j++)expire=tickKing(expire);
  assert.equal(expire.glassWalls.length,0);
  assert.ok(status(expire,i,'g4','noCapture'));assert.ok(status(expire,i,'e6','noCapture'));
  assert.equal(Boolean(status(expire,i,'f7','noCapture')),mode==='ffa');
 });
 test('Gara Shatter wall destruction not capture, area hostile independent clocks '+mode+' '+i,()=>{
  let g=setup(i,mode,{f5:a('n'),g4:b('p'),f7:c('n'),e6:d('r'),h5:b('p')});
  g=action(g,spell(i,'vitrify','f6','g5'));for(let j=0;j<3;j++)g=tickKing(g);
  assert.ok(has(g,spell(i,'shatter','g4')));assert.ok(has(g,spell(i,'shatter','h5')));
  const out=action(g,spell(i,'shatter','g4'));
  assert.equal(out.glassWalls.length,0);assert.equal(at(out,i,'g4'),undefined);assert.ok(status(out,i,'h5','immobile'));assert.ok(status(out,i,'h5','noCapture'));
  assert.ok(status(out,i,'e6','immobile'));assert.equal(Boolean(status(out,i,'f7','immobile')),mode==='ffa');assert.equal(ready(out,i,'shatter').remaining,0);
 });
 test('Gara Shatter cut requires explicit direction; all collateral correct '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('n'),f6:b('p'),g7:d('n'),e6:c('p'),h5:b('p')});
  const m=cut(i,'f5','f6','f6');assert.ok(has(g,m));
  denied(g,spell(i,'shatter','f5','f6'));denied(g,cut(i,'f5','g5','f6'));
  const out=action(g,m);assert.equal(at(out,i,'f6'),undefined);assert.ok(status(out,i,'g7','immobile'));
  assert.equal(Boolean(status(out,i,'e6','immobile')),mode==='ffa');assert.equal(status(out,i,'g7','noCapture'),undefined);
 });
}
test('Gara Vitrify can interpose a wall, but Shatter cannot expose own sovereign',()=>{
 let g=setup(0,'ffa',{h1:null,h4:a('k'),h8:b('r'),g6:a('n')});
 assert.ok(fourIsCheck(g,'s'));
 const out=action(g,spell(0,'vitrify','h6','g5'));assert.equal(fourIsCheck(out,'s'),false);
 let next=out;for(let j=0;j<3;j++)next=tickKing(next);
 denied(next,spell(0,'shatter','h6'));
});
import {FOUR_TOPOLOGIES,fourCell,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Two cuts sharing a pawn have distinct typed directions and collateral',()=>{
 const g=setup(0,'ffa',{f5:a('n'),g6:b('p'),e7:d('n'),h6:d('n')});
 const north=cut(0,'f5','f6','g6'),east=cut(0,'f5','g5','g6');
 assert.ok(has(g,north));assert.ok(has(g,east));
 const n=action(g,north),e=action(g,east);
 assert.ok(status(n,0,'e7','immobile'));assert.equal(status(n,0,'h6','immobile'),undefined);
 assert.ok(status(e,0,'h6','immobile'));assert.equal(status(e,0,'e7','immobile'),undefined);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Gara atomic wall expiry and safety '+mode+' '+i,()=>{
 let g=setup(i,mode,{h1:null,h4:a('k'),h8:b('r'),g6:a('n'),i6:d('p')});
 g=action(g,spell(i,'vitrify','h6','g5'));
 for(let j=0;j<3;j++)g=tickKing(g);
 denied(g,spell(i,'shatter','h6'));
 g=action(g,move(i,'h4','h3'));for(let j=0;j<3;j++)g=tickKing(g);
 assert.equal(g.turn,seat('A',i));assert.equal(g.glassWalls.length,2);assert.equal(status(g,i,'i6','noCapture'),undefined);
 g=action(g,move(i,'h3','g3'));for(let j=0;j<3;j++)g=tickKing(g);
 assert.equal(g.glassWalls.length,0);assert.ok(status(g,i,'i6','noCapture'));
});
test('Knight leaps over glass, cannot land on it; rays and forced pushes cannot pass',()=>{
 let g=setup(0,'ffa',{g6:a('n'),f7:b('n'),h8:b('p')});
 g=action(g,spell(0,'vitrify','f6','g7'));assert.equal(fourCell(g,'f6'),'glass');
 assert.ok(has(g,move(0,'f7','h6'))); // either L route crosses one glass cell
 // A knight on e5 could otherwise land on f6 only if it were a valid L;
 // concrete f7→g5 destination wall uses separate construction.
 const blocked=setup(0,'ffa',{f5:a('n'),f7:b('n')});
 const w2=action(blocked,spell(0,'vitrify','f6','g5'));denied(w2,move(0,'f7','g5'));
 const q=setup(0,'ffa',{f5:a('n'),f8:b('r')});
 const w=action(q,spell(0,'vitrify','f6','g5'));denied(w,move(0,'f8','f5'));denied(w,move(0,'f8','f6'));
});
test('Gara placement avoids portal, dynamic zipline endpoint, intact rempart and void',()=>{
 const p=setup(0,'ffa',{e4:a('n')},{topology:'archipelago_links'});
 denied(p,spell(0,'vitrify','e3','f4'));denied(p,spell(0,'vitrify','e5','f4'));
 const f=setup(0,'ffa',{d4:a('n')},{topology:'fortified'});
 denied(f,spell(0,'vitrify','d3','e4'));denied(f,spell(0,'vitrify','c4','e4'));
 const r=setup(0,'ffa',{e6:a('n')},{topology:'ring'});
 denied(r,spell(0,'vitrify','f6','e5'));
 const z=setup(0,'ffa',{f5:a('n')},{kits:{s:'gara',e:'ivara'},turn:'e'});
 let out=action(z,spell(0,'zipline','f6','f9'));while(out.turn!=='s')out=tickKing(out);
 denied(out,spell(0,'vitrify','f6','g5'));
});
test('Gara Shatter destruction bypasses Rhino and Harrow guards, no capture event or reward',()=>{
 for(const [kit,id] of [['rhino','ironskin'],['harrow','pact']]){
  let g=setup(0,'ffa',{f5:a('n'),f6:b('p')},{kits:{s:'gara',e:kit},turn:'e'});
  g=action(g,spell(0,id,'f6'));while(g.turn!=='s')g=tickKing(g);
  assert.ok(status(g,0,'f6',kit==='rhino'?'absorb':'absoluteGuard'));
  const out=applyFourAction(g,cut(0,'f5','f6','f6'));assert.ok(out.ok);
  assert.equal(out.state.board.f6,undefined);assert.ok(out.events.some(e=>e.kind==='destroy'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));
 }
});
test('Banshee tax only Shatter target, not collateral; Trinity linked pawn immune to freeze',()=>{
 const g=setup(0,'ffa',{f5:a('n'),f6:b('p'),g6:b('b'),e6:d('p'),a7:null,d7:d('k')},{kits:{s:'gara',e:'banshee',w:'trinity'}});
 const out=action(g,cut(0,'f5','f6','f6'));
 assert.ok(ready(out,0,'shatter').wait===1);assert.equal(status(out,0,'e6','immobile'),undefined);
 const control=action(g,cut(0,'f5','f6','e6'));assert.equal(ready(control,0,'shatter').wait,0);
});
test('Gara owner forfeits removes only its walls, no passive',()=>{
 let g=setup(0,'ffa',{f5:a('n'),g4:b('p')});
 g=action(g,spell(0,'vitrify','f6','g5'));
 const out=forfeitFourSeat(g,'s');assert.ok(out.ok);assert.equal(out.state.glassWalls.length,0);assert.equal(status(out.state,0,'g4','noCapture'),undefined);
});
test('All Gara formation configurations exact; mixed Gara-Harrow-Rhino-Banshee in both modes',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'gara'])),{s:'gara',e:'harrow',n:'rhino',w:'banshee'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of (kits.e==='gara'?FOUR_SEATS:['s'])){
  const g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});
  assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
 }
});
test('Nyx terrain path cannot route through glass in the ring corridor',()=>{
 let g=setup(0,'ffa',{d2:a('n'),b4:b('n')},{kits:{s:'gara',e:'nyx'},topology:'ring'});
 g=action(g,spell(0,'vitrify','d3','e2'));
 const target=spell(0,'bolts','d2','d2');denied(g,target);
 const control=structuredClone(g);control.glassWalls=[];assert.ok(has(control,target));
});
test('Rhino and Banshee cannot push a hostile through glass or treat it as a static rempart',()=>{
 for(const [kit,id] of [['rhino','rhinocharge'],['banshee','sonicboom']]){
  let g=setup(0,'ffa',{f5:a('n'),f7:a('p'),f8:b('n')},{kits:{s:'gara',e:kit}});
  g=action(g,spell(0,'vitrify','f6','g5'));
  denied(g,spell(0,id,'f8','f7'));
  assert.ok(!fourLegalActions(g).some(i=>i.kind==='breach'&&i.to==='f6'));
 }
});
test('Splinter is typed: blocks pawn capture and remote pawn Blade, Sonar bypasses and Nyx purges',()=>{
 for(const kit of ['banshee','nyx','excalibur']){
  let g=setup(0,'ffa',{f5:a('n'),g6:b('p'),g5:b('r')},{kits:{s:'gara',e:kit}});
  g=action(g,spell(0,'splinter','f5'));
  denied(g,move(0,'g6','f5'));assert.ok(has(g,move(0,'g5','f5')));
  if(kit==='excalibur'){denied(g,spell(0,'blade','g6','f5'));continue;}
  g=action(g,spell(0,kit==='nyx'?'bolts':'sonar','f5'));
  while(g.turn!=='e')g=tickKing(g);
  assert.ok(has(g,move(0,'g6','f5')));
  assert.equal(kit==='banshee',Boolean(status(g,0,'f5','typedGuard')));
  g=action(g,move(0,'g6','f5'));assert.equal(g.board.f5.id,'B:g6');
 }
});
