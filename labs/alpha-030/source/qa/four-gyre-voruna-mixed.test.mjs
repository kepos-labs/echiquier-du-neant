import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology:'cross',experimentalKits:true,rapid:true});
const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from,target)=>({kind:'spell',spellId,from,to,...(target?{target}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
test('real Voruna Ulfrun absolute guard refuses charged Gyre, expiry permits exactly one true Cathode+Arc',()=>{
 let g=fix({e3:u('s','n'),e5:u('e','n'),f7:u('n','p'),g6:u('w','p')},{s:'gyre',e:'voruna',n:'styanax',w:'chroma'},'e');
 g.powerSlots.s.coil.remaining=1;
 g=play(g,sp('ulfrun','e5','f6','f7')).state;
 g=walk(g,[m('g14','g13'),m('a7','a8'),sp('cathode','e3','e4'),m('n8','n9'),m('g13','g12'),m('a8','a7')]);
 assert.ok(rows(g,'f6','invulnerable').length);assert.ok(rows(g,'e4','cathode').length);refused(g,m('e4','f6'));assert.equal(g.powerSlots.s.coil.remaining,1);assert.equal(rows(g,'g6','noCapture').length,0);
 g=walk(g,[m('h1','h2'),m('n9','n8'),m('g12','g13'),m('a7','a8')]);
 assert.equal(rows(g,'f6','invulnerable').length,0);assert.ok(rows(g,'e4','cathode').length);
 const out=play(g,m('e4','f6'));assert.equal(out.state.board.f6.seat,'s');assert.equal(rows(out.state,'f6','cathode').length,0);assert.equal(out.state.powerSlots.s.coil.remaining,2);assert.equal(out.events.filter(e=>e.effect==='cathodeRefund').length,1);assert.ok(rows(out.state,'g6','noCapture').length);assert.ok(!out.events.some(e=>e.effect==='chromaReset'));
});
for(const mode of ['ffa','teams'])for(const supporter of ['e','w'])test(`real Coil reposition changes Voruna isolation by victim seat, not team ${mode}/${supporter}`,()=>{
 let g=fix({f3:u('s','r'),e6:u('e','n'),g6:u(supporter,'p'),e8:u('n','n')},{s:'gyre',e:'nezha',n:'voruna',w:'styanax'},'e',mode);
 const id=g.board.e6.id;g=play(g,sp('halo','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a8')]);
 const forced=play(g,sp('coil','f6','e6'));g=forced.state;assert.equal(g.board.f6.id,id);assert.ok(rows(g,'f6','halo').length);assert.ok(!forced.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.effect==='haloConsumed'));
 g=play(g,m('n8','n9')).state;const out=play(g,m('e8','f6'));
 assert.equal(out.state.board.f6.seat,supporter==='e'?'e':'n');assert.equal(out.events.some(e=>e.kind==='capture'),supporter==='w');assert.equal(out.events.some(e=>e.effect==='haloConsumed'),supporter==='e');assert.ok(!out.events.some(e=>e.effect==='cathodeRefund'));
});
test('real Raksh noCapture locks charged Gyre knight, expires before second next turn without false arc or refund',()=>{
 let g=fix({e3:u('s','n'),f6:u('w','n'),g4:u('e','n')},{s:'gyre',e:'voruna',n:'chroma',w:'baruuk'});
 g.powerSlots.s.coil.remaining=1;
 g=play(g,sp('cathode','e3','e4')).state;g=play(g,sp('raksh','g4','f4','e4')).state;
 g=walk(g,[m('g14','g13'),m('a7','a8')]);assert.ok(rows(g,'e4','noCapture').length&&rows(g,'e4','cathode').length);refused(g,m('e4','f6'));assert.equal(g.powerSlots.s.coil.remaining,1);
 g=walk(g,[m('h1','h2'),m('n8','n9'),m('g13','g12'),m('a8','a7')]);assert.equal(rows(g,'e4','noCapture').length,0);assert.ok(rows(g,'e4','cathode').length);const out=play(g,m('e4','f6'));assert.equal(out.state.powerSlots.s.coil.remaining,2);assert.equal(out.state.restraints.w,3);assert.equal(out.events.filter(e=>e.effect==='cathodeRefund').length,1);
});
