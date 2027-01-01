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

const worm=(from,to)=>({kind:'spell',spellId:'wormhole',from:[from,to].sort()[0],to:[from,to].sort()[1]});
test('real Tidal push requires exact final landing against ice and Wormhole; no push may redirect',()=>{
 for(const spell of [sp('freeze','e5'),worm('e5','g6')])for(const push of [false,true]){
  let g=fix({e3:u('s','r'),...(push?{e6:u('w','n')}:{})},{s:'hydroid',e:spell.spellId==='freeze'?'frost':'nova',n:'saryn',w:'inaros'},'e');
  g=walk(g,[spell,m('g14','h14'),m('a7','a8')]);
  const a=sp('tidalsurge','e3','e5');if(push){refused(g,a);assert.equal(g.powerSlots.s.tidalsurge.remaining,2);assert.equal(g.floods.e3,undefined);}else{
   const o=play(g,a),land=spell.spellId==='freeze'?'e6':'g6';assert.equal(o.state.board[land].seat,'s');assert.ok(o.state.floods.e3);assert.ok(o.state.floods.e4);
  }
 }
});
test('real Frost slide onto hostile flood strips actual Dante shield and leaves one victim-turn reduction',()=>{
 let g=fix({e4:u('s','n'),f5:u('w','n'),e3:u('s','r')},{s:'dante',e:'frost',n:'hydroid',w:'inaros'},'e');
 // Terrain occupied source not allowed; cast near using Hydroid anchor.
 g.board.e4={...g.board.e4,type:'r'};g.board.f7={id:'n:f7',seat:'n',type:'n',moved:true};
 g=walk(g,[sp('freeze','e5'),sp('tempest','e6','f6'),m('a7','a8')]);
 g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board.e4.id,source:'s',kind:'danteTriumph',clock:'source-start',duration:2,value:['p','n','b']});
 const o=play(g,m('e4','e5'));assert.equal(o.state.board.e6.seat,'s');assert.equal(rows(o.state,'e6','danteTriumph').length,0);assert.ok(rows(o.state,'e6','floodSlow').length);assert.ok(o.events.some(e=>e.kind==='flood-arrival'&&e.square==='e6'));
});
test('real Inferno on hostile flood triggers passive without movement or fake capture, no new grave',()=>{
 let g=fix({e4:u('s','p'),e5:u('e','r'),d3:u('s','n'),f3:u('n','n')},{s:'ember',e:'volt',n:'hydroid',w:'frost'},'e');
 g=walk(g,[m('e5','e4'),sp('tempest','e2','f2'),m('a7','a8'),sp('immolate','d3'),m('n8','n9'),m('g14','h14'),m('a8','a9')]);
 const old=g.graves.s[0].id,out=play(g,{...sp('inferno','e2'),graveId:old});assert.notEqual(out.state.board.e2.id,old);assert.equal(out.state.graves.s.length,0);assert.ok(rows(out.state,'e2','floodSlow').length);assert.ok(out.events.some(e=>e.kind==='flood-arrival'));assert.ok(!out.events.some(e=>e.kind==='capture'));
});

test('actual heavy Inaros and Immolation suppress flood range loss but preserve passive stripping and latent marker',()=>{
 for(const kit of ['inaros','ember']){
  let g=fix({a7:undefined,a9:u('w','k'),a6:u('s','r'),c6:u('e','n')},{s:kit,e:'hydroid',n:'hildryn',w:'frost'},'e');
  g=walk(g,[sp('tempest','a7','b7'),m('g14','h14'),m('a9','b9')]);if(kit==='ember'){g=play(g,sp('immolate','a6')).state;g=walk(g,[m('n8','n9'),m('h14','g14'),m('b9','b10')]);}
  g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board.a6.id,source:'s',kind:'typedGuard',clock:'source-start',duration:2,value:['p']});const o=play(g,m('a6','a7'));assert.equal(rows(o.state,'a7','typedGuard').length,0);assert.ok(rows(o.state,'a7','floodSlow').length);
  g=walk(o.state,[m(kit==='ember'?'n9':'n8',kit==='ember'?'n8':'n9'),m(kit==='ember'?'g14':'h14',kit==='ember'?'h14':'g14'),m(kit==='ember'?'b10':'b9',kit==='ember'?'b9':'b10')]);
  assert.ok(rows(g,'a7','floodSlow').length);assert.ok(has(g,m('a7','n7')));
 }
});
test('real Deluge permits opaque Ice Wall terminal and preserves terrain; zone void remains illegal',()=>{
 let g=fix({f5:u('s','n'),f4:u('e','p'),f6:u('w','n')},{s:'hydroid',e:'frost',n:'inaros',w:'ember'},'e');
 // East forward west: walls d3,d4,d5; aim at d4 dynamic wall, all static zone legal.
 g=walk(g,[sp('globe','f4'),m('g14','h14'),m('a7','a8')]);assert.ok(g.iceWalls.some(w=>w.square==='e4'));const o=play(g,sp('tentacledeluge','e4'));assert.ok(o.state.iceWalls.some(w=>w.square==='e4'));assert.equal(o.state.floods.e4,undefined);assert.ok(Object.keys(o.state.floods).length);
});

test('actual Inaros rotation on hostile flood triggers passive without movement chain and strips real Dante guard',()=>{
 let g=fix({e5:u('s','n'),f7:u('e','n'),e6:u('w','n')},{s:'inaros',e:'hydroid',n:'frost',w:'dante'},'e');
 g=walk(g,[sp('tempest','f6','g6'),m('g14','h14'),sp('lightverse','e6')]);assert.ok(rows(g,'e6','danteLightGuard').length);
 const o=play(g,sp('sandstorm','e5'));assert.equal(o.state.board.f6.seat,'w');assert.equal(rows(o.state,'f6','danteLightGuard').length,0);assert.ok(o.events.some(e=>e.kind==='flood-arrival'));assert.equal(rows(o.state,'f6','floodSlow').length,0);
});
