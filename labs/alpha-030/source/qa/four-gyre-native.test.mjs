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
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'gyre'},experimentalKits:true,rapid:true,...opts});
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




test('Gyre exact metadata and closed normal gate',()=>{
 assert.ok(FOUR_KITS.gyre);assert.equal(FOUR_STARTER_KITS.gyre,undefined);
 assert.throws(()=>newFourGame({kits:{s:'gyre'}}));
 assert.deepEqual(FOUR_KITS.gyre.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['coil',3,2,3],['cathode',2,5,4],['rotor',1,11,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Gyre Coil clear aligned anchor and identity '+mode+' '+i,()=>{
  const g=setup(i,mode,{f4:a('r'),g6:b('n'),e6:c('n')});
  const m=spell(i,'coil','f6','g6');assert.ok(has(g,m));
  assert.equal(has(g,spell(i,'coil','f6','e6')),mode==='ffa');
  denied(g,spell(i,'coil','g7','g6'));const out=action(g,m);
  assert.equal(at(out,i,'f6').id,'B:g6');assert.equal(at(out,i,'f4').id,'A:f4');assert.equal(ready(out,i,'coil').remaining,2);
  const blocked=setup(i,mode,{f4:a('r'),f5:b('p'),g6:b('n')});denied(blocked,m);
 });
 test('Gyre Cathode capture on first next turn refunds once '+mode+' '+i,()=>{
  let g=setup(i,mode,{f4:a('n'),g7:b('p'),h4:a('q')});
  g.powerSlots[seat('A',i)].coil.remaining=1;g.powerSlots[seat('A',i)].coil.readyAt=5;
  denied(g,spell(i,'cathode','h4','h5'));
  g=action(g,spell(i,'cathode','f4','f5'));assert.ok(status(g,i,'f5','cathode'));
  for(let n=0;n<3;n++)g=tickKing(g);
  const out=action(g,move(i,'f5','g7'));
  assert.equal(ready(out,i,'coil').remaining,2);assert.equal(out.powerSlots[seat('A',i)].coil.readyAt,3);
  assert.equal(status(out,i,'g7','cathode'),undefined);assert.equal(at(out,i,'g7').id,'A:f4');
 });
 test('Gyre Rotor deterministic chain and independent victim clocks '+mode+' '+i,()=>{
  const g=setup(i,mode,{f4:a('r'),f6:b('n'),f7:d('p'),g6:b('p'),h6:c('n'),f8:d('n')});
  const out=action(g,spell(i,'rotor','f6'));
  assert.ok(status(out,i,'f6','immobile'));assert.ok(status(out,i,'f7','noCapture'));assert.ok(status(out,i,'f8','noCapture'));
  assert.equal(status(out,i,'g6','noCapture'),undefined);assert.equal(status(out,i,'h6','noCapture'),undefined);
  const next=tickKing(out);assert.equal(status(next,i,'f6','immobile'),undefined);assert.ok(status(next,i,'f7','noCapture'));
 });
 test('Gyre Arc first hostile orthogonal after true capture '+mode+' '+i,()=>{
  const g=setup(i,mode,{e4:a('n'),f6:b('p'),f7:d('n'),g6:b('n'),e6:c('p')});
  const out=action(g,move(i,'e4','f6'));assert.ok(status(out,i,'f7','noCapture'));
  assert.equal(status(out,i,'g6','noCapture'),undefined);assert.equal(status(out,i,'e6','noCapture'),undefined);
 });
}
import {FOUR_TOPOLOGIES} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Cathode remains through second next own turn and expires after it '+mode+' '+i,()=>{
 let g=setup(i,mode,{f4:a('n'),g7:b('p')});
 g.powerSlots[seat('A',i)].coil.remaining=1;
 g=action(g,spell(i,'cathode','f4','f5'));for(let n=0;n<3;n++)g=tickKing(g);
 g=tickKing(g);for(let n=0;n<3;n++)g=tickKing(g);
 assert.ok(status(g,i,'f5','cathode'));
 const out=action(g,move(i,'f5','g7'));assert.equal(ready(out,i,'coil').remaining,2);
 g=tickKing(g);assert.equal(status(g,i,'f5','cathode'),undefined);for(let n=0;n<3;n++)g=tickKing(g);
 const late=action(g,move(i,'f5','g7'));assert.equal(ready(late,i,'coil').remaining,1);
});
test('Cathode no refund or consumption on absorbed capture, then legitimate second capture consumes once',()=>{
 let g=setup(0,'ffa',{f4:a('n'),g7:b('p'),g8:b('n')},{kits:{s:'gyre',e:'rhino'}});
 g.powerSlots.s.coil.remaining=1;
 g=action(g,spell(0,'cathode','f4','f5'));g=action(g,spell(0,'ironskin','g7'));g=tickKing(g);g=tickKing(g);
 const bounce=applyFourAction(g,move(0,'f5','g7'));assert.ok(bounce.ok);assert.ok(!bounce.events.some(e=>e.kind==='refund'||e.kind==='capture'));
 g=bounce.state;assert.ok(status(g,0,'f5','cathode'));assert.equal(status(g,0,'g8','noCapture'),undefined);
 for(let n=0;n<3;n++)g=tickKing(g);
 const out=applyFourAction(g,move(0,'f5','g7'));assert.ok(out.ok);assert.equal(out.events.filter(e=>e.effect==='cathodeRefund').length,1);
 assert.equal(ready(out.state,0,'coil').remaining,2);assert.equal(status(out.state,0,'g7','cathode'),undefined);assert.ok(status(out.state,0,'g8','noCapture'));
});
test('Cathode decoy capture, forced movement and destruction do not refund',()=>{
 let g=setup(0,'ffa',{f4:a('n'),g8:b('p')},{kits:{s:'gyre',e:'loki'}});
 g.powerSlots.s.coil.remaining=1;g=action(g,spell(0,'cathode','f4','f5'));g=action(g,spell(0,'decoy','g7'));g=tickKing(g);g=tickKing(g);
 const out=applyFourAction(g,move(0,'f5','g7'));assert.ok(out.ok);assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(!out.events.some(e=>e.kind==='refund'));
 assert.ok(status(out.state,0,'g7','cathode'));assert.equal(ready(out.state,0,'coil').remaining,1);assert.equal(status(out.state,0,'g8','noCapture'),undefined);
 let forced=setup(0,'ffa',{f4:a('p')},{kits:{s:'gyre',e:'nyx'}});
 forced.powerSlots.s.coil.remaining=1;forced=action(forced,spell(0,'cathode','f4','f5'));forced=action(forced,spell(0,'mindcontrol','f5','g5'));
 assert.equal(at(forced,0,'g5').id,'A:f4');assert.ok(status(forced,0,'g5','cathode'));assert.equal(ready(forced,0,'coil').remaining,1);
 let destroyed=setup(0,'ffa',{f4:a('p'),g6:b('n')},{kits:{s:'gyre',e:'ivara'}});
 destroyed.powerSlots.s.coil.remaining=1;destroyed=action(destroyed,spell(0,'cathode','f4','f5'));destroyed=action(destroyed,spell(0,'artemis','g6','f5'));
 assert.equal(ready(destroyed,0,'coil').remaining,1);assert.equal(destroyed.statusBook['A:f4'],undefined);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Arc immunity does not retarget from first real Fury neighbor '+mode+' '+i,()=>{
 let g=setup(i,mode,{e3:a('n'),f5:d('p'),f6:a('p'),e8:b('n'),g5:b('n')},{kits:{[seat('A',i)]:'gyre',[seat('B',i)]:'valkyr'},turn:seat('B',i)});
 g=action(g,move(i,'e8','f6'));assert.ok(status(g,i,'f6','fury'));g=tickKing(g);g=tickKing(g);
 const out=action(g,move(i,'e3','f5'));assert.equal(status(out,i,'f6','noCapture'),undefined);assert.equal(status(out,i,'g5','noCapture'),undefined);
});
test('Gyre Coil cannot force Styanax Phalange or Trinity link, cannot expose royal or partner',()=>{
 const p=setup(0,'ffa',{f4:a('r'),g6:b('p'),g7:b('p')},{kits:{s:'gyre',e:'styanax'}});denied(p,spell(0,'coil','f6','g6'));
 const t=setup(0,'ffa',{f4:a('r'),g6:b('p'),n8:null,h7:b('k')},{kits:{s:'gyre',e:'trinity'}});denied(t,spell(0,'coil','f6','g6'));
 const r=setup(0,'ffa',{h1:null,h4:a('k'),h8:b('r'),h6:b('p'),f6:a('n')});denied(r,spell(0,'coil','g6','h6'));
 const partner=setup(0,'teams',{g14:null,e8:c('k'),k8:b('r'),h8:b('p'),h6:a('n')});denied(partner,spell(0,'coil','h7','h8'));
});
test('Rotor retained chain through immune primary, no-op if no useful recipient',()=>{
 const g=setup(0,'ffa',{f4:a('r'),f6:b('p'),n8:null,g7:b('k'),f7:d('n')},{kits:{s:'gyre',e:'trinity'}});
 const out=action(g,spell(0,'rotor','f6'));assert.equal(status(out,0,'f6','immobile'),undefined);assert.ok(status(out,0,'f7','noCapture'));
 const alone=setup(0,'ffa',{f4:a('r'),f6:b('p'),n8:null,g7:b('k')},{kits:{s:'gyre',e:'trinity'}});denied(alone,spell(0,'rotor','f6'));
});
test('Banshee tax Coil and Rotor primary direct only, never incidental neighbor',()=>{
 const g=setup(0,'ffa',{f4:a('r'),g6:b('p'),h6:b('b'),f6:d('n')},{kits:{s:'gyre',e:'banshee'}});
 assert.equal(ready(action(g,spell(0,'rotor','g6')),0,'rotor').wait,1);
 assert.equal(ready(action(g,spell(0,'rotor','f6')),0,'rotor').wait,0);
 const coil=setup(0,'ffa',{f4:a('r'),g6:b('p'),h6:b('b')},{kits:{s:'gyre',e:'banshee'}});assert.equal(ready(action(coil,spell(0,'coil','f6','g6')),0,'coil').wait,4);
});
test('Gyre native exact openings across 8 maps, rotations/modes, mixed Gyre/Rhino/Styanax/Valkyr',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'gyre'])),{s:'gyre',e:'rhino',n:'styanax',w:'valkyr'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='gyre'?FOUR_SEATS:['s']){
  let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});
  assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);
 }
});
test('Cathode cooldown floor and charge cap remain exact, no early ultimate unlock',()=>{
 let g=setup(0,'ffa',{f4:a('n'),g7:b('p')});
 g.powerSlots.s.rotor.unlockAt=10;g.powerSlots.s.rotor.readyAt=10;
 g=action(g,spell(0,'cathode','f4','f5'));for(let n=0;n<3;n++)g=tickKing(g);
 const out=action(g,move(0,'f5','g7'));
 assert.equal(ready(out,0,'coil').remaining,3);assert.equal(out.powerSlots.s.rotor.unlockAt,10);assert.equal(out.powerSlots.s.rotor.readyAt,10);
});
test('Gyre Coil clear ray and Rotor terrain range stop at real Gara glass',()=>{
 let g=setup(0,'ffa',{f4:a('r'),e5:b('n'),g6:b('n')},{kits:{s:'gyre',e:'gara'},turn:'e'});
 g=action(g,spell(0,'vitrify','f5','e6'));while(g.turn!=='s')g=tickKing(g);
 denied(g,spell(0,'coil','f6','g6'));
 const control=structuredClone(g);control.glassWalls=[];assert.ok(has(control,spell(0,'coil','f6','g6')));
 let r=setup(0,'ffa',{b4:a('n'),d2:b('n')},{kits:{s:'gyre',e:'gara'},turn:'e',topology:'ring'});
 r=action(r,spell(0,'vitrify','d3','e2'));while(r.turn!=='s')r=tickKing(r);
 denied(r,spell(0,'rotor','d2'));const empty=structuredClone(r);empty.glassWalls=[];assert.ok(has(empty,spell(0,'rotor','d2')));
});
for(let i=0;i<4;i++)test('Gyre royal safety and control cannot fake parry '+i,()=>{
 for(const mode of ['ffa','teams']){
  const coil=setup(i,mode,{h1:null,h4:a('k'),h8:b('r'),h6:b('p'),f6:a('n')});denied(coil,spell(i,'coil','g6','h6'));
  const step=setup(i,mode,{h1:null,h4:a('k'),h8:b('r'),h6:a('b')});denied(step,spell(i,'cathode','h6','g6'));
  const rotor=setup(i,mode,{h1:null,h4:a('k'),f5:b('n'),f4:a('r')});assert.ok(fourIsCheck(rotor,seat('A',i)));denied(rotor,spell(i,'rotor','f5'));
 }
 const coil=setup(i,'teams',{g14:null,e8:c('k'),k8:b('r'),h8:b('p'),h6:a('n')});denied(coil,spell(i,'coil','h7','h8'));
 const step=setup(i,'teams',{g14:null,e8:c('k'),k8:b('r'),h8:a('b')});denied(step,spell(i,'cathode','h8','h7'));
});
test('Gyre Cathode refuses genuinely immobilized own source',()=>{
 const g=setup(0,'ffa',{f4:a('n')});
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'A:f4',source:'e',kind:'immobile',clock:'victim-end',duration:1,value:true});
 denied(g,spell(0,'cathode','f4','f5'));
});
