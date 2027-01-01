import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology:'cross',experimentalKits:true,rapid:true});
const m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);

test('Saryn real capture sliding onto final land lays corrosion there, not captured square',()=>{
 let g=fix({e4:u('s','r'),f8:u('e','n')},{s:'saryn',e:'volt',n:'frost',w:'hildryn'},'n');g=walk(g,[sp('freeze','e6'),m('a7','a8'),m('h1','h2'),m('f8','e6'),m('g14','h14'),m('a8','a9')]);const out=play(g,m('e4','e6'));
 assert.equal(out.state.board.e7.seat,'s');assert.equal(out.state.corrosion.e7.owner,'s');assert.equal(out.state.corrosion.e6,undefined);assert.ok(out.events.some(e=>e.kind==='capture'&&e.square==='e6'));
});
test('source-compatible corrosion nominal and final veto ordinary pawn, ability only final',()=>{
 for(const tile of ['e5','e6']){
  let g=fix({e4:u('s','p')},{s:'volt',e:'saryn',n:'frost',w:'excalibur'});g.ice.e5={owner:'n',expiresAt:2};g.corrosion[tile]={owner:'e',expiresAt:2};refused(g,m('e4','e5'));
  g=fix({e2:u('s','p')},{s:'excalibur',e:'saryn',n:'frost',w:'volt'});g.ice.e5={owner:'n',expiresAt:2};g.corrosion[tile]={owner:'e',expiresAt:2};if(tile==='e5'){const o=play(g,sp('dash','e2','e5'));assert.equal(o.state.board.e6.seat,'s');}else refused(g,sp('dash','e2','e5'));
 }
});
test('actual Revenant home capture Mesmer resolves only after the actual Frost slip',()=>{
 let g=fix({m5:u('s','r'),l5:u('e','n')},{s:'volt',e:'revenant',n:'frost',w:'saryn'},'n');
 g=walk(g,[sp('freeze','m7'),m('a7','a8'),m('h1','h2'),m('l5','m7'),m('g14','h14'),m('a8','a9')]);const out=play(g,m('m5','m7'));assert.equal(out.state.board.m8.seat,'s');assert.ok(rows(out.state,'m8','immobile').length);assert.ok(out.events.some(e=>e.kind==='ice-slide'));
});
test('Frost Avalanche freezes real mobile Shadow, not inert Mue',()=>{
 let g=fix({n8:undefined,f6:u('e','k'),e5:u('s','n'),f5:u('n','n')},{s:'frost',e:'sevagoth',n:'saryn',w:'hildryn'},'e');
 g=walk(g,[sp('summonshadow','e6'),sp('molt','f5','g5'),m('a7','a8')]);assert.equal(g.board.e6.token,'shadow');assert.equal(g.board.f5.token,'molt');
 const o=play(g,sp('avalanche','e5'));assert.ok(rows(o.state,'e6','immobile').length);assert.equal(rows(o.state,'f5','immobile').length,0);
});
