import test from 'node:test';
import assert from 'node:assert/strict';
import {createFourPosition,fourLegalActions,fourIsCheck,applyFourAction,settleFourTurn,fourOutcome} from '../public/echiquier/four-engine.mjs';
const unit=(seat,type)=>({seat,type});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const m=(from,to,extra={})=>({kind:'move',from,to,...extra});
const play=(g,a)=>{const before=JSON.stringify(g),out=applyFourAction(g,a);assert.ok(out.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return out.state;};
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(x)===JSON.stringify(a));
test('terminal mixed experimental FFA follows existing final survivor oracle, neutral statue and no later action',()=>{
 const g=createFourPosition({topology:'cross',turn:'n',active:['s','n'],board:{h1:unit('s','k'),d14:unit('n','k'),d12:unit('s','r'),e12:unit('s','r'),k13:unit('n','n')},kits:{s:'trinity',n:'nyx'},experimentalKits:true});
 assert.ok(fourIsCheck(g,'n'));assert.equal(fourLegalActions(g).length,0);const out=settleFourTurn(g);
 assert.deepEqual(out.state.active,['s']);assert.deepEqual(fourOutcome(out.state),{type:'win',winner:'s',reason:'last-survivor'});assert.equal(out.state.board.k13.seat,null);assert.deepEqual(fourLegalActions(out.state),[]);assert.equal(applyFourAction(out.state,m('h1','h2')).code,'TERMINAL');
});
test('terminal mixed experimental 2v2 follows existing checkmate oracle on actual legal commit',()=>{
 const g=createFourPosition({mode:'teams',topology:'cross',turn:'e',board:{...K,g14:undefined,d14:unit('n','k'),d12:unit('w','r'),e12:unit('w','r')},kits:{s:'banshee',e:'ivara',n:'rhino',w:'loki'},experimentalKits:true});
 const after=play(g,m('n8','n9'));assert.equal(fourOutcome(after).type,'win');assert.deepEqual(fourOutcome(after).team,['e','w']);assert.equal(fourLegalActions(after).length,0);assert.equal(applyFourAction(after,m('h1','h2')).code,'TERMINAL');
});
test('long-play reproduction: another camp can occupy EP passed square via relay; no phantom en passant',()=>{
 let g=createFourPosition({topology:'archipelago_links',mode:'ffa',turn:'e',board:{...K,m5:unit('e','p'),n2:unit('w','n'),k4:unit('s','p')},kits:{s:'trinity',e:'loki',n:'mag',w:'excalibur'},experimentalKits:true});
 g=play(g,m('m5','k5'));const ep=g.ep.e;assert.equal(ep.passed,'l5');g=play(g,m('g14','g13'));
 const free=play(g,m('a7','b7'));assert.equal(free.turn,'s');assert.ok(has(free,m('k4','l5',{enPassant:ep.pawnId})));
 const occupied=play(g,{kind:'teleport',from:'n2',to:'l5'});assert.equal(occupied.turn,'s');assert.deepEqual(occupied.ep.e,ep);assert.equal(occupied.board.l5.seat,'w');assert.ok(!has(occupied,m('k4','l5',{enPassant:ep.pawnId})));assert.equal(applyFourAction(occupied,m('k4','l5',{enPassant:ep.pawnId})).code,'ILLEGAL_ACTION');
 assert.ok(has(occupied,m('k4','l5')),'ordinary capture remains distinct');
});
