import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,createFourPosition,fourLegalActions,applyFourAction} from '../public/echiquier/four-engine.mjs';
const role={A:0,B:1,C:2,D:3};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(r,i)=>FOUR_SEATS[(role[r]+i)%4];
const unit=(r,type)=>({role:r,type});
const a=t=>unit('A',t),b=t=>unit('B',t),c=t=>unit('C',t),d=t=>unit('D',t);
const kings={h1:a('k'),n8:b('k'),g14:c('k'),a7:d('k')};
function setup(i,mode){
 const positions={...kings,f5:a('n'),f8:b('n'),g6:mode==='teams'?a('p'):d('p'),e6:d('n')};
 const board=Object.fromEntries(Object.entries(positions).map(([s,p])=>[rot(s,i),{id:p.role+':'+s,seat:seat(p.role,i),type:p.type}]));
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'gara',[seat('B',i)]:'valkyr'},experimentalKits:true,rapid:true});
}
const spell=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
const status=(g,id,kind)=>g.statusBook?.[id]?.some(row=>row.kind===kind)??false;
function action(g,intent){
 const immutable=JSON.stringify(g),out=applyFourAction(g,intent);
 assert.equal(JSON.stringify(g),immutable);assert.ok(out.ok,JSON.stringify({intent,code:out.code,turn:g.turn}));
 return out.state;
}
function tickKing(g){
 const candidate=fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);
 assert.ok(candidate);
 return action(g,candidate);
}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Fury blocks actual Shatter freeze and passive '+mode+' '+i,()=>{
  let g=setup(i,mode);
  g=action(g,spell(i,'vitrify','f6','g5'));g=action(g,move(i,'f8','g6'));
  assert.ok(status(g,'B:f8','fury'));g=tickKing(g);g=tickKing(g);
  const walls=g.glassWalls.map(w=>w.square).sort();
  const confirm=walls[0];
  g=action(g,{kind:'spell',spellId:'shatter',from:confirm,to:confirm});
  assert.equal(g.glassWalls.length,0);assert.equal(status(g,'B:f8','immobile'),false);assert.equal(status(g,'B:f8','noCapture'),false);
  assert.ok(status(g,'D:e6','immobile'));assert.ok(status(g,'D:e6','noCapture'));
 });
 test('Fury blocks actual wall expiry passive, collateral nonimmune receives it '+mode+' '+i,()=>{
  let g=setup(i,mode);
  g=action(g,spell(i,'vitrify','f6','g5'));for(let j=0;j<4;j++)g=tickKing(g);
  g=action(g,move(i,'f8','g6'));assert.ok(status(g,'B:f8','fury'));g=tickKing(g);g=tickKing(g);
  assert.equal(g.glassWalls.length,0);assert.equal(status(g,'B:f8','noCapture'),false);assert.ok(status(g,'D:e6','noCapture'));
 });
}
