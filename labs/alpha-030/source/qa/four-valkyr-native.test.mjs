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
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'valkyr'},experimentalKits:true,rapid:true,...opts});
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

test('Valkyr laboratory metadata and strict non-experimental gate',()=>{
 assert.ok(FOUR_KITS.valkyr);assert.equal(FOUR_STARTER_KITS.valkyr,undefined);
 assert.throws(()=>newFourGame({kits:{s:'valkyr'}}));
 assert.deepEqual(FOUR_KITS.valkyr.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['ripline',3,2,3],['warcry',2,5,4],['hysteria',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Valkyr Ripline '+mode+' '+i,()=>{
  const g=setup(i,mode,{f4:a('r'),f7:b('n'),h4:a('n'),j6:a('p')});
  assert.ok(has(g,spell(i,'ripline','f4','f6')));
  denied(g,spell(i,'ripline','f4','f5'));denied(g,spell(i,'ripline','f4','f7'));
  const out=action(g,spell(i,'ripline','f4','f6'));assert.equal(at(out,i,'f6').id,'A:f4');assert.equal(at(out,i,'f7').id,'B:f7');assert.equal(ready(out,i,'ripline').remaining,2);
 });
 test('Valkyr Warcry cap and hostile clocks '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('r'),f6:b('n'),g5:d('r'),e5:c('n')});
  let out=action(g,spell(i,'warcry','f5'));assert.ok(status(out,i,'f6','warcryCap'));assert.ok(status(out,i,'g5','warcryCap'));
  assert.equal(Boolean(status(out,i,'e5','warcryCap')),mode==='ffa');
  assert.ok(!fourLegalActions(out).some(m=>m.kind==='move'&&m.from===rot('f6',i)));
  out=tickKing(out);assert.equal(status(out,i,'f6','warcryCap'),undefined);assert.ok(status(out,i,'g5','warcryCap'));
  out=tickKing(out);assert.equal(out.turn,seat('D',i));denied(out,move(i,'g5','g8'));assert.ok(has(out,move(i,'g5','g6')));
 });
 test('Valkyr Hysteria protected transfer '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('p'),g7:b('r'),h4:a('q')});
  denied(g,spell(i,'hysteria','h4','h5'));const out=action(g,spell(i,'hysteria','f5','g5'));
  assert.equal(at(out,i,'g5').id,'A:f5');assert.ok(status(out,i,'g5','invulnerable'));denied(out,move(i,'g7','g5'));
  let next=out;for(let j=0;j<7;j++)next=tickKing(next);
  assert.equal(next.turn,seat('A',i));assert.equal(status(next,i,'g5','invulnerable'),undefined);
 });
 test('Valkyr Fury only effective classical hostile minor capture '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('n'),h6:d('p'),h7:b('p'),g7:b('n'),g6:b('p')},{kits:{[seat('A',i)]:'valkyr',[seat('B',i)]:'excalibur'}});
  const out=action(g,move(i,'f5','h6'));assert.ok(status(out,i,'h6','fury'));
  const next=action(out,spell(i,'blind','g7','h6'));
  assert.equal(next.effects[at(next,i,'h6').id]?.blind,undefined);
  let expire=next;for(let j=0;j<2;j++)expire=tickKing(expire);
  assert.equal(expire.turn,seat('A',i));assert.equal(status(expire,i,'h6','fury'),undefined);
 });
}
test('Valkyr native warcry can remove a knight check, ordinary immobilization cannot',()=>{
 const g=setup(0,'ffa',{h1:null,h4:a('k'),f5:b('n'),f4:a('r')});
 assert.equal(fourIsCheck(g,'s'),true);
 const out=action(g,spell(0,'warcry','f4'));assert.equal(fourIsCheck(out,'s'),false);
});
import {FOUR_TOPOLOGIES} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Hysteria blocks remote capture but not explicit destruction; Sonar bypass and Nyx purge',()=>{
 for(const [kit,id,from,to,allowed] of [['excalibur','blade','g7','g5',false],['ivara','artemis','e7','g5',true],['banshee','sonar','g5','g5',true],['nyx','bolts','g5','g5',true]]){
  let g=setup(0,'ffa',{f5:a('p'),g7:b('r'),e7:b('b')},{kits:{s:'valkyr',e:kit}});
  g=action(g,spell(0,'hysteria','f5','g5'));
  const m=spell(0,id,from,to);
  assert.equal(has(g,m),allowed);
  if(!allowed){denied(g,m);continue;}
  g=action(g,m);
  if(kit==='ivara'){assert.equal(g.board.g5,undefined);continue;}
  if(kit==='nyx'){assert.equal(status(g,0,'g5','invulnerable'),undefined);continue;}
  while(g.turn!=='e')g=tickKing(g);
  assert.ok(status(g,0,'g5','invulnerable'));assert.ok(has(g,move(0,'g7','g5')));
  g=action(g,move(0,'g7','g5'));assert.equal(g.board.g5.id,'B:g7');
 }
});
test('Rhino absorb and Loki decoy do not award Fury; Banshee silence remains effective',()=>{
 let g=setup(0,'ffa',{f5:a('n'),h6:b('p')},{kits:{s:'valkyr',e:'rhino'}});
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:h6',source:'e',kind:'absorb',clock:'source-start',duration:3,value:true});
 g=action(g,move(0,'f5','h6'));assert.equal(status(g,0,'f5','fury'),undefined);assert.equal(g.board.h6.id,'B:h6');
 let decoy=setup(0,'ffa',{f5:a('n')},{kits:{s:'valkyr',e:'loki'},turn:'e'});
 decoy=action(decoy,spell(0,'decoy','h6'));while(decoy.turn!=='s')decoy=tickKing(decoy);
 decoy=action(decoy,move(0,'f5','h6'));assert.equal(status(decoy,0,'h6','fury'),undefined);
 let sil=setup(0,'ffa',{f5:a('n'),h6:d('p')},{kits:{s:'valkyr',e:'banshee'}});
 sil=action(sil,move(0,'f5','h6'));sil=action(sil,spell(0,'silence','n8'));
 assert.ok(status(sil,0,'h6','fury'));assert.ok(status(sil,0,'h1','silence'));
 while(sil.turn!=='s')sil=tickKing(sil);
 assert.ok(!fourLegalActions(sil).some(i=>i.kind==='spell'));
});
test('Fury immune to Nyx Chaos and not to Warcry range cap; expired knight attack returns',()=>{
 let g=setup(0,'ffa',{f5:a('n'),h6:d('p'),h7:a('p')},{kits:{s:'valkyr',e:'nyx'}});
 g=action(g,move(0,'f5','h6'));
 g=action(g,spell(0,'chaos','n8'));assert.equal(status(g,0,'h6','noCapture'),undefined);
 assert.ok(status(g,0,'h7','noCapture'));
 const original=setup(0,'ffa',{h1:null,h4:a('k'),f5:b('n'),f4:a('r')});
 let out=action(original,spell(0,'warcry','f4'));assert.equal(fourIsCheck(out,'s'),false);
 out=tickKing(out);assert.equal(fourIsCheck(out,'s'),true);
});
test('All eight maps and two modes use exact Valkyr formation gate, four orientations',()=>{
 const kits=Object.fromEntries(FOUR_SEATS.map(s=>[s,'valkyr']));
 for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of FOUR_SEATS){
  const g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});
  assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);
  assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
 }
});
test('Fury does not ignore a range cap, and Warcry limits pawn starting double',()=>{
 let g=setup(0,'ffa',{f5:a('n'),h6:d('p'),g6:b('r')},{kits:{s:'valkyr',e:'valkyr'}});
 g=action(g,move(0,'f5','h6'));g=action(g,spell(0,'warcry','g6'));
 assert.ok(status(g,0,'h6','fury'));assert.ok(status(g,0,'h6','warcryCap'));
 while(g.turn!=='s')g=tickKing(g);
 assert.equal(status(g,0,'h6','fury'),undefined);
 assert.ok(!fourLegalActions(g).some(i=>i.kind==='move'&&i.from==='h6'));
 const pawn=setup(0,'ffa',{m6:b('p'),m5:a('r')});
 const out=action(pawn,spell(0,'warcry','m5'));
 assert.ok(has(out,move(0,'m6','l6')));denied(out,move(0,'m6','k6'));
});
test('Hysteria and Ripline still cannot leave own sovereign exposed',()=>{
 const g=setup(0,'ffa',{h1:null,h4:a('k'),h5:a('r'),h8:b('r'),e5:d('n')});
 denied(g,spell(0,'hysteria','h5','g5'));denied(g,spell(0,'ripline','h5','f5'));
});
test('Mixed Valkyr-Rhino-Loki-Banshee exact registry across eight maps and modes',()=>{
 const kits={s:'valkyr',e:'rhino',n:'loki',w:'banshee'};
 for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams']){
  const g=newFourGame({topology,mode,kits,experimentalKits:true});
  assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);
  assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
 }
});
