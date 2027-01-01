import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology:'cross',experimentalKits:true,rapid:true});
const m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
test('real Garuda Mirror guard survives capture on Revenant home, but is no immunity to deferred Mesmer',()=>{
 let g=fix({h4:u('e','n'),f2:u('s','p')},{s:'revenant',e:'garuda',n:'oberon',w:'sevagoth'},'e');
 g=play(g,sp('mirror','h4','g4')).state;g=walk(g,[m('g14','g13'),m('a7','a8'),m('h1','i1')]);assert.ok(rows(g,'g4','frontGuard').length);
 const out=play(g,m('g4','f2'));assert.equal(out.state.board.f2.id,g.board.g4.id);assert.ok(rows(out.state,'f2','frontGuard').length);assert.ok(rows(out.state,'f2','immobile').length);assert.ok(!out.events.some(e=>e.effect==='bloodThirst'));
 g=walk(out.state,[m('g13','g12'),m('a8','a7'),m('i1','i2')]);assert.equal(rows(g,'f2','frontGuard').length,0);assert.ok(rows(g,'f2','immobile').length);
 refused(g,m('f2','g4'));
});
test('real Talons denies voluntary Revenant home capture in forbidden direction, valid opposite capture produces Mesmer once',()=>{
 let g=fix({g4:u('e','n'),g6:u('w','r'),f2:u('s','p'),h2:u('s','p')},{s:'revenant',e:'volt',n:'oberon',w:'garuda'},'w');
 g=play(g,sp('talons','g4')).state;g=play(g,m('h1','i1')).state;assert.ok(rows(g,'g4','talons').length);
 refused(g,m('g4','f2'));assert.equal(g.board.f2.seat,'s');assert.equal(rows(g,'g4','immobile').length,0);
 const out=play(g,m('g4','h2'));assert.equal(out.state.board.h2.id,g.board.g4.id);assert.ok(rows(out.state,'h2','immobile').length&&rows(out.state,'h2','talons').length);assert.equal(out.events.filter(e=>e.effect==='immobile').length,1);
});
test('source and four-seat actual Mesmer checks final own Sol béni; Thrall is not in explicit Renewal purge list',()=>{
 for(const landing of [true,false]){
  let source=C.newGame('revenant','oberon','7k/8/8/8/8/4p3/3P4/K7 b - - 0 1',{rapid:true});
  assert.ok(C.playSpell(source,'hallowed',landing?'d2':'e3'));assert.ok(C.playSpell(source,'thrall','e3'));assert.ok(C.playMove(source,'e3','d2'));
  assert.equal(!!source.frozen[source.ids.d2],!landing);assert.ok(source.fx[source.ids.d2].thrallOwner==='w');
  let g=fix({g3:u('e','p'),f2:u('s','p')},{s:'revenant',e:'oberon',n:'sevagoth',w:'garuda'},'e');
  g=play(g,sp('hallowed',landing?'f2':'g3')).state;g=walk(g,[m('g14','g13'),m('a7','a8'),sp('thrall','g3')]);assert.ok(rows(g,'g3','thrall').length);
  const out=play(g,m('g3','f2'));assert.equal(out.state.board.f2.id,g.board.g3.id);assert.equal(rows(out.state,'f2','immobile').length,landing?0:1);assert.ok(rows(out.state,'f2','thrall').length);assert.ok(!out.events.some(e=>e.effect==='renewal'));assert.ok(out.events.some(e=>e.kind==='capture'));
 }
});
test('real Danse does not destroy pawn blocked by own sanctuary force immunity, other ray still pushes',()=>{
 let g=fix({f5:u('s','r'),g5:u('e','p'),h5:u('s','n'),f6:u('w','n')},{s:'revenant',e:'oberon',n:'sevagoth',w:'garuda'},'e');
 g=play(g,sp('hallowed','g5')).state;g=walk(g,[m('g14','g13'),m('a7','a8')]);assert.ok(g.blessedZones.some(z=>z.square==='g5'));
 const out=play(g,sp('danse','f5'));assert.equal(out.state.board.g5.id,g.board.g5.id);assert.equal(out.state.board.f7.id,g.board.f6.id);assert.ok(!out.events.some(e=>e.kind==='destroy'||e.kind==='capture'||e.kind==='refund'||e.kind==='resource'));assert.deepEqual(out.state.souls,g.souls);
});
test('actual Sevagoth shadow captures a real Revenant minor on home rank without any hook/resource or Mesmer',()=>{
 let g=fix({n8:undefined,e4:u('e','k'),g1:u('s','r')},{s:'revenant',e:'sevagoth',n:'oberon',w:'garuda'},'e');
 g=play(g,sp('summonshadow','f3')).state;g=walk(g,[m('g14','h14'),m('a7','a8'),m('h1','i1')]);const id=g.board.f3.id;
 const out=play(g,m('f3','g1'));assert.equal(out.state.board.g1.id,id);assert.equal(out.state.board.g1.token,'shadow');assert.equal(rows(out.state,'g1','immobile').length,0);assert.deepEqual(out.state.souls,g.souls);assert.ok(out.events.some(e=>e.kind==='capture'));assert.ok(!out.events.some(e=>e.kind==='refund'||e.kind==='resource'));
});
