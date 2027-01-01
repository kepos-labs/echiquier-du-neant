import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {createFourPosition,applyFourAction,fourLegalActions,fourIsCheck,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
const u=(seat,type)=>({seat,type});
const kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fixture=(extra,kits,mode='ffa',turn='s')=>createFourPosition({board:{...kings,...extra},kits,mode,turn,topology:'cross',rapid:true,experimentalKits:true});
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const mv=(from,to)=>({kind:'move',from,to});
const run=(g,a)=>{const prior=JSON.stringify(g),out=applyFourAction(g,a);assert.equal(out.ok,true,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),prior);return out;};
const reject=(g,a)=>{const prior=JSON.stringify(g);assert.ok(!fourLegalActions(g).some(x=>JSON.stringify(x)===JSON.stringify(a)));assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),prior);};
const source=(w,b,fen)=>E.newGame(w,b,fen,{rapid:true});
test('1v1: Rhino rook capture of a real pawn freezes adjacent enemy pawn, but Decoy does not; charge cannot push token',()=>{
 let g=source('loki','rhino','4k3/8/8/8/3r4/2P5/8/4K3 w - - 0 1');
 assert.ok(E.playSpell(g,'decoy','d3','d3'));assert.ok(E.playMove(g,'d4','d3'));assert.equal(g.grave.w.length,0);assert.ok(!g.frozen[g.ids.c3]);
 g=source('loki','rhino','4k3/8/8/8/3r4/2PP4/8/4K3 b - - 0 1');assert.ok(E.playMove(g,'d4','d3'));assert.ok(g.frozen[g.ids.c3]);
 g=source('loki','rhino','4k3/8/8/3n4/8/8/8/4K3 w - - 0 1');assert.ok(E.playSpell(g,'decoy','d3','d3'));assert.equal(E.playSpell(g,'rhinocharge','d5','d3'),false);
});
test('four-seat: a king may capture a decoy only if landing square remains safe; no reward',()=>{
 let g=fixture({n8:undefined,g8:u('e','k'),g5:u('s','r')},{s:'loki',e:'excalibur'});g=run(g,sp('decoy','g7')).state;
 reject(g,mv('g8','g7'));
 g=fixture({n8:undefined,g8:u('e','k')},{s:'loki',e:'excalibur'});g=run(g,sp('decoy','g7')).state;const out=run(g,mv('g8','g7'));
 assert.equal(out.state.board.g7.type,'k');assert.equal(out.events.filter(e=>e.kind==='token-captured').length,1);assert.ok(!out.events.some(e=>e.kind==='capture'||e.effect==='parade'));
});
test('four-seat: swap cannot be used to dodge check without altering occupancy, and cannot move own or allied king',()=>{
 let g=fixture({f5:u('s','n'),g6:u('s','r'),h5:u('e','r')},{s:'loki'},'teams');
 assert.equal(fourIsCheck(g,'s'),true);reject(g,sp('transposition','f5','g6'));reject(g,sp('transposition','h1','f5'));
 g=fixture({f5:u('s','n'),g6:u('n','r')},{s:'loki'},'teams');reject(g,sp('transposition','f5','g6'));reject(g,sp('transposition','f5','g14'));
});
test('four-seat: disarm reduces ordinary ray, not fixed-range Blade; token death remains not a capture hook',()=>{
 let g=fixture({g6:u('e','r'),g4:u('s','n'),g3:u('s','n')},{s:'loki',e:'excalibur'});
 g=run(g,sp('disarm','h1')).state;reject(g,mv('g6','j6')); assert.ok(fourLegalActions(g).some(a=>a.kind==='move'&&a.from==='g6'&&a.to==='i6'));
 const out=run(g,sp('blade','g6','g4'));assert.ok(out.events.some(e=>e.kind==='capture'));assert.ok(out.events.some(e=>e.effect==='parade'));
});

test('four-seat: Ivara reverse-diagonal pawn capture respects Loki guard, including a real marker capture off the guard',()=>{
 let g=fixture({c7:u('e','p')},{s:'loki',e:'ivara'});g=run(g,sp('decoy','d8')).state;reject(g,mv('c7','d8'));
 g=fixture({d7:u('e','p')},{s:'loki',e:'ivara'});g=run(g,sp('decoy','e8')).state;const out=run(g,mv('d7','e8'));assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(!out.events.some(e=>e.kind==='capture'));
});
test('four-seat: normal promotion by capturing an unguarded Decoy retains promotion but not Parade/reward',()=>{
 let g=fixture({f5:u('n','p')},{s:'loki',n:'excalibur'});g=run(g,sp('decoy','e4')).state;g=run(g,mv('n8','m8')).state;
 const out=run(g,{kind:'move',from:'f5',to:'e4',promotion:'q'});assert.equal(out.state.board.e4.type,'q');assert.equal(out.state.board.e4.id,g.board.f5.id);assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.effect==='parade'));
});
test('1v1: Nyx strips Loki edge protection by square, truly relocating restores',()=>{
 let g=source('nyx','loki','4k3/8/8/r7/1P6/8/8/4K3 w - - 0 1');
 assert.ok(!E.normalMoves(g,'b4').some(m=>m.to==='a5'));assert.ok(E.playSpell(g,'bolts','a5','a5'));assert.equal(g.fx[g.ids.a5].stripLoki,'a5');assert.ok(E.playMove(g,'e8','f8'));assert.ok(E.normalMoves(g,'b4').some(m=>m.to==='a5'));
 g=source('nyx','loki','4k3/8/8/r7/1P6/1P6/8/4K3 w - - 0 1');assert.ok(E.playSpell(g,'bolts','a5','a5'));assert.ok(E.playMove(g,'a5','a4'));assert.notEqual(g.fx[g.ids.a4]?.stripLoki,'a4');assert.ok(!E.normalMoves(g,'b3').some(m=>m.to==='a4'));
});
test('FFA owner forfeit removes decoy immediately rather than making a permanent statue, potentially unveiling a third-camp check',()=>{
 let g=fixture({g8:u('e','r')},{s:'loki'});assert.equal(fourIsCheck(g,'n'),true);
 g=run(g,sp('decoy','g10')).state;assert.equal(fourIsCheck(g,'n'),false);
 const out=forfeitFourSeat(g,'s');assert.equal(out.ok,true);assert.equal(out.state.board.g10,undefined);assert.equal(fourIsCheck(out.state,'n'),true);assert.ok(out.events.some(e=>e.kind==='decoy-expired'&&e.reason==='eliminated'));
});
test('1v1: Excalibur Blade erases Decoy without grave or Parade',()=>{
 const g=source('loki','excalibur','4k3/8/8/3r4/8/8/8/4K3 w - - 0 1');
 assert.ok(E.playSpell(g,'decoy','d3','d3'));assert.ok(E.playSpell(g,'blade','d5','d3'));assert.equal(g.chess.get('d3'),undefined);assert.equal(g.grave.w.length,0);assert.ok(!g.fx[g.ids.d5]?.parade);
});
