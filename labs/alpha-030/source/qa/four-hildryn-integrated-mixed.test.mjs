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

test('actual frontier absorption consumes bounce without corrosion, then genuine Saryn capture creates it',()=>{
 let g=fix({f7:u('s','n'),g11:u('e','r')},{s:'hildryn',e:'saryn',n:'oberon',w:'sevagoth'});
 g=play(g,m('f7','g9')).state;assert.ok(g.frontierShield.s);assert.ok(rows(g,'g9','absorb').length);
 const bounce=play(g,m('g11','g9'));assert.equal(bounce.state.board.g9.seat,'s');assert.equal(bounce.state.corrosion.g9,undefined);assert.equal(rows(bounce.state,'g9','absorb').length,0);
 g=walk(bounce.state,[m('g14','h14'),m('a7','a8'),m('h1','h2')]);const cap=play(g,m('g11','g9'));assert.equal(cap.state.board.g9.seat,'e');assert.equal(cap.state.corrosion.g9.owner,'e');assert.ok(cap.events.some(e=>e.kind==='capture'));
});
test('genuine Balefire retreat of hostile pawn onto corrosion forbidden atomically',()=>{
 let g=fix({e5:u('s','n'),f5:u('e','p'),g4:u('w','r'),g5:u('n','n')},{s:'hildryn',e:'volt',n:'oberon',w:'saryn'},'w');
 g=play(g,m('g4','g5')).state;g=walk(g,[m('h1','h2'),m('n8','n9'),m('g14','h14'),m('g5','g6')]);assert.equal(g.corrosion.g5.owner,'w');refused(g,sp('balefire','e5','f5'));
});
test('real Hildryn cap composes with Gloom, then zero remaining cap while Gloom persists',()=>{
 let g=fix({e5:u('s','n'),f5:u('e','r'),f6:u('n','n')},{s:'hildryn',e:'volt',n:'sevagoth',w:'saryn'},'n');
 g=play(g,sp('gloom','f6')).state;g=walk(g,[m('a7','a8'),sp('aegis','e5')]);assert.ok(rows(g,'f5','aegisCap').length);assert.ok(!has(g,m('f5','f3')));g=play(g,m('n8','n9')).state;assert.equal(rows(g,'f5','aegisCap').length,0);assert.ok(g.gloom[g.board.f6.id]);g=walk(g,[m('g14','h14'),m('a8','a9'),m('h1','h2')]);assert.ok(has(g,m('f5','f3')));assert.ok(!has(g,m('f5','f2')));
});
