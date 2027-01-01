import {test} from 'node:test';import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_MAPS,newFourGame,createFourPosition,fourLegalActions,fourIsCheck,applyFourAction} from '../public/echiquier/four-engine.mjs';
const unit=(seat,type)=>({seat,type});const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')},tp=(from,to)=>({kind:'teleport',from,to}),m=(from,to)=>({kind:'move',from,to});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
const rot=s=>String.fromCharCode(97+14-Number(s.slice(1)))+(s.charCodeAt(0)-96);
test('experimental long gates fourfold, 176 playable squares, no overlap or initial threats',()=>{
 const desc=FOUR_MAPS.archipelago_links;assert.equal(desc.holes.length,20);assert.equal(desc.portals.length,8);assert.equal(desc.longPortals.length,4);assert.equal(new Set(desc.portals.flat()).size,16);
 for(const a of desc.portals)assert.ok(desc.portals.some(b=>a.map(rot).every(x=>b.includes(x))));
 for(const mode of ['ffa','teams'])for(const firstSeat of FOUR_SEATS){const g=newFourGame({topology:'archipelago_links',mode,firstSeat});assert.equal(Object.keys(g.board).length,64);assert.ok(desc.portals.flat().every(s=>!g.board[s]&&!desc.holes.includes(s)));assert.ok(FOUR_SEATS.every(c=>!fourIsCheck(g,c)));assert.ok(fourLegalActions(g).every(a=>a.kind!=='teleport'));}
});
test('long teleport is one consuming noncapture action, for rook/bishop/knight/queen, but not pawn/king',()=>{
 for(const [i,seat] of FOUR_SEATS.entries()){
  let from='e4',to='j10';for(let j=0;j<i;j++){from=rot(from);to=rot(to);}
  for(const type of ['r','b','n','q','p','k']){const k=Object.keys(K).find(s=>K[s].seat===seat),board={...K,[from]:unit(seat,type),...(type==='k'?{[k]:undefined}:{})};const g=createFourPosition({board,turn:seat,topology:'archipelago_links'});
   assert.equal(has(g,tp(from,to)),!['p','k'].includes(type));assert.equal(has(g,m(from,to)),false);
   if(['p','k'].includes(type))continue;const out=applyFourAction(g,tp(from,to));assert.ok(out.ok);assert.equal(out.state.board[to].type,type);assert.equal(out.state.board[from],undefined);assert.equal(out.state.turns[seat],1);assert.equal(out.state.ply,1);assert.equal(out.events.filter(e=>e.kind==='capture').length,0);
  }
 }
});
test('occupied destination prevents long teleport and a gate never conveys attack or exposes own or safe allied king',()=>{
 for(const victim of [unit('e','n'),unit('s','p')]){const g=createFourPosition({board:{...K,e4:unit('s','q'),j10:victim},topology:'archipelago_links'});assert.equal(has(g,tp('e4','j10')),false);}
 const check=createFourPosition({board:{...K,g14:undefined,j10:unit('n','k'),e4:unit('s','r')},topology:'archipelago_links'});assert.equal(fourIsCheck(check,'n'),false);
 // Existing pin across e-file: departure e4 would reveal own king e1 to e8 rook.
 const pin=createFourPosition({board:{...K,h1:undefined,e1:unit('s','k'),e4:unit('s','r'),e8:unit('e','r')},topology:'archipelago_links'});assert.equal(has(pin,tp('e4','j10')),false);
 const ally=createFourPosition({board:{...K,g14:undefined,e8:unit('n','k'),e4:unit('s','r'),e1:unit('e','r')},topology:'archipelago_links',mode:'teams'});assert.equal(fourIsCheck(ally,'n'),false);assert.equal(has(ally,tp('e4','j10')),false);
});
