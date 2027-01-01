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
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'rhino'},experimentalKits:true,rapid:true,...opts});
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
test('Rhino experimental only; exact source metadata',()=>{
 assert.ok(FOUR_KITS.rhino);assert.equal(FOUR_STARTER_KITS.rhino,undefined);
 assert.throws(()=>newFourGame({kits:{s:'rhino'}}));
 assert.deepEqual(FOUR_KITS.rhino.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['rhinocharge',3,3,3],['ironskin',2,5,5],['stomp',1,14,0]]);
 const g=setup(0,'ffa',{});assert.throws(()=>createFourPosition({board:g.board,kits:{s:'rhino'}}));
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Rhino Charge atomic '+mode+' '+i,()=>{
  const g=setup(i,mode,{f4:a('p'),f6:b('n'),h4:a('n'),h6:c('n'),j4:a('n'),j6:a('p')});
  const m=spell(i,'rhinocharge','f4','f6');assert.ok(has(g,m));
  denied(g,spell(i,'rhinocharge','f4','f7'));denied(g,spell(i,'rhinocharge','f4','g5'));
  assert.equal(has(g,spell(i,'rhinocharge','h4','h6')),mode==='ffa');
  assert.ok(has(g,spell(i,'rhinocharge','j4','j6')));
  const out=action(g,m);
  assert.equal(at(out,i,'f6').id,'A:f4');assert.equal(at(out,i,'f7').id,'B:f6');
  assert.equal(at(out,i,'f7').moved,true);assert.equal(ready(out,i,'rhinocharge').remaining,2);assert.equal(ready(out,i,'rhinocharge').wait,3);
  assert.equal(out.ply,1);
  const immune=structuredClone(g);immune.statusBook=putStatus(immune.statusBook,immune,{pieceId:'B:f6',source:seat('B',i),kind:'forceImmune',clock:'source-start',duration:2,value:true});denied(immune,m);
 });
 test('Rhino Iron Skin absorbs classical capture only '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('p'),h4:a('n'),f6:b('r')});
  const out=action(g,spell(i,'ironskin','f5'));
  assert.equal(status(out,i,'f5','absorb').until,3);
  assert.equal(ready(out,i,'ironskin').remaining,1);
  const attempt=move(i,'f6','f5');assert.ok(has(out,attempt));
  const next=action(out,attempt);
  assert.equal(at(next,i,'f5').id,'A:f5');assert.equal(at(next,i,'f6').id,'B:f6');
  assert.equal(status(next,i,'f5','absorb'),undefined);assert.equal(next.ply,2);
  let expire=out;for(let j=0;j<11;j++)expire=tickKing(expire);
  assert.equal(expire.turn,seat('A',i));assert.equal(expire.turns[seat('A',i)],3);
  assert.equal(status(expire,i,'f5','absorb'),undefined);
 });
 test('Rhino Stomp and Impact timing '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('r'),f6:b('n'),f7:b('p'),g6:d('p'),e6:c('p'),g5:a('p')});
  let out=action(g,move(i,'f5','f6'));
  assert.ok(status(out,i,'f7','immobile'));assert.ok(status(out,i,'g6','immobile'));
  assert.equal(Boolean(status(out,i,'e6','immobile')),mode==='ffa');
  assert.equal(status(out,i,'g5','immobile'),undefined);
  out=tickKing(out);assert.equal(status(out,i,'f7','immobile'),undefined);assert.ok(status(out,i,'g6','immobile'));
  const stomp=setup(i,mode,{f5:a('p'),d6:b('n'),h6:d('p'),f7:c('p'),f8:b('n')});
  const next=action(stomp,spell(i,'stomp','f5'));
  assert.ok(status(next,i,'d6','immobile'));assert.ok(status(next,i,'h6','immobile'));
  assert.equal(Boolean(status(next,i,'f7','immobile')),mode==='ffa');
  assert.equal(status(next,i,'f8','immobile'),undefined);assert.equal(ready(next,i,'stomp').remaining,0);
 });
}
test('Rhino bounce cannot evade check, force cannot expose own sovereign',()=>{
 const g=setup(0,'ffa',{h1:null,h4:a('k'),h5:a('n'),h8:b('r')});
 denied(g,spell(0,'rhinocharge','h5','g5'));
 const p=setup(0,'ffa',{h1:null,h4:a('k'),h6:b('r')});
 p.statusBook=putStatus(p.statusBook,p,{pieceId:'B:h6',source:'e',kind:'absorb',clock:'source-start',duration:3,value:true});
 assert.equal(fourIsCheck(p,'s'),true);
 // King's legal approach to a shielded checker cannot leave the check unresolved.
 const q=setup(0,'ffa',{h1:null,h5:a('k'),h6:b('r')});
 q.statusBook=putStatus(q.statusBook,q,{pieceId:'B:h6',source:'e',kind:'absorb',clock:'source-start',duration:3,value:true});
 denied(q,move(0,'h5','h6'));
});
test('Rhino protection single shield per owner, cooldown and no recast while active',()=>{
 let g=setup(0,'ffa',{f5:a('p'),h4:a('n'),f6:b('r')});
 g=action(g,spell(0,'ironskin','f5'));
 const copy=structuredClone(g);copy.turn='s';copy.powerSlots.s.ironskin.readyAt=0;
 denied(copy,spell(0,'ironskin','h4'));
 assert.equal(ready(g,0,'ironskin').wait,5);
});
test('Excalibur remote bypasses Rhino absorb, while Nyx strips it',()=>{
 for(const [kit,id,from,to] of [['excalibur','blade','f6','f5'],['nyx','bolts','f5','f5']]){
  let g=setup(0,'ffa',{f5:a('p'),f6:b('r'),h4:a('n')},{kits:{s:'rhino',e:kit}});
  g=action(g,spell(0,'ironskin','f5'));
  const out=action(g,spell(0,id,from,to));
  assert.equal(Boolean(at(out,0,'f5')),kit==='nyx');
  assert.equal(status(out,0,'f5','absorb'),undefined);
 }
});
test('rhino cannot use shield on sovereign/queen, cannot charge through occupied cell or force statue/king',()=>{
 const g=setup(0,'ffa',{f5:a('q'),h4:a('n'),h5:b('p'),h6:d('n')});
 denied(g,spell(0,'ironskin','f5'));denied(g,spell(0,'ironskin','h1'));
 denied(g,spell(0,'rhinocharge','h4','h5'));denied(g,spell(0,'rhinocharge','h4','h6'));
});
test('Rhino Stomp immobilized knight still controls royal squares',()=>{
 const g=setup(0,'ffa',{f5:a('p'),g6:b('n'),h5:a('r')});
 const out=action(g,spell(0,'stomp','f5'));
 assert.ok(status(out,0,'g6','immobile'));
 assert.ok(!fourLegalActions(out).some(i=>i.kind==='move'&&i.from==='g6'));
 const view=structuredClone(out);view.board.h4=view.board.h1;delete view.board.h1;
 assert.ok(fourIsCheck(view,'s'));
});
test('absorption cancels promotion intent rather than offering four phantom promotions',()=>{
 const g=setup(0,'ffa',{f10:a('p'),g11:b('r')});
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:g11',source:'e',kind:'absorb',clock:'source-start',duration:3,value:true});
 const target=fourLegalActions(g).filter(i=>i.kind==='move'&&i.from==='f10'&&i.to==='g11');
 assert.deepEqual(target,[{kind:'move',from:'f10',to:'g11'}]);
 const out=action(g,target[0]);assert.equal(out.board.f10.type,'p');assert.equal(out.board.g11.type,'r');
 const noShield=structuredClone(g);noShield.statusBook={};
 assert.equal(fourLegalActions(noShield).filter(i=>i.kind==='move'&&i.from==='f10'&&i.to==='g11').length,4);
});
test('absorption consumes en passant capture without removing or moving either pawn',()=>{
 const g=setup(0,'ffa',{g6:a('p'),g7:b('p')},{ep:{e:{owner:'e',pawnId:'B:g7',square:'g7',passed:'h7'}}});
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:g7',source:'e',kind:'absorb',clock:'source-start',duration:3,value:true});
 const m={kind:'move',from:'g6',to:'h7',enPassant:'B:g7'};
 const out=action(g,m);assert.equal(out.board.g6.id,'A:g6');assert.equal(out.board.g7.id,'B:g7');assert.equal(out.board.h7,undefined);assert.equal(out.ep.e,undefined);
 assert.equal(status(out,0,'g7','absorb'),undefined);
});
test('absorption is a replacement not a capture: no hostile Impact and no royal escape',()=>{
 const g=setup(0,'ffa',{f5:a('p'),f4:a('p'),f6:b('r')},{kits:{s:'rhino',e:'rhino'}});
 let out=action(g,spell(0,'ironskin','f5'));
 out=action(out,move(0,'f6','f5'));
 assert.equal(status(out,0,'f4','immobile'),undefined);
});
