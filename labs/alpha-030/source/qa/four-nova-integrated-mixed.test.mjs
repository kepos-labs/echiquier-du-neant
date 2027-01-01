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
test('real Wormhole and Freeze compose once, ice first; actual final Saryn capture corrosion at exit',()=>{
 let g=fix({e4:u('s','r'),f7:u('w','n')},{s:'saryn',e:'nova',n:'frost',w:'ember'},'e');
 g=walk(g,[worm('e6','g6'),sp('freeze','e5'),m('f7','e5')]);
 const out=play(g,m('e4','e5'));assert.equal(out.state.board.g6.seat,'s');assert.equal(out.state.corrosion.g6.owner,'s');assert.equal(out.state.corrosion.e5,undefined);
 assert.equal(out.events.filter(e=>e.kind==='ice-slide').length,1);assert.equal(out.events.filter(e=>e.kind==='wormhole-transfer').length,1);assert.ok(out.events.findIndex(e=>e.kind==='ice-slide')<out.events.findIndex(e=>e.kind==='wormhole-transfer'));
});
test('real Frost nominal slide then Nova exit corrosion veto pawn but not occupancy changes',()=>{
 let g=fix({e4:u('s','p')},{s:'volt',e:'nova',n:'frost',w:'saryn'},'e');g=walk(g,[worm('e6','g6'),sp('freeze','e5'),m('a7','a8')]);
 const good=play(g,m('e4','e5'));assert.equal(good.state.board.g6.id,g.board.e4.id);g.corrosion.g6={owner:'w',expiresAt:g.turns.w+2};refused(g,m('e4','e5'));
});
test('real inactive infection returns through Wormhole: moved event prevents Saryn spread',()=>{
 let g=fix({f5:u('e','r'),g7:u('e','n')},{s:'saryn',e:'volt',n:'nova',w:'frost'},'n');g=walk(g,[worm('f6','f7'),m('a7','a8'),sp('spores','f5'),m('f5','f6'),m('g14','h14'),m('a8','a9'),m('h1','h2')]);
 const id=g.board.f7.id,neighbor=g.board.g7.id;assert.ok(g.spores[id]);assert.equal(g.spores[neighbor],undefined);
 const out=play(g,m('f7','f6'));assert.equal(out.state.board.f7.id,id);assert.ok(out.events.some(e=>e.kind==='wormhole-transfer'));assert.equal(out.state.spores[neighbor],undefined);
});
test('Ember real Inferno on Nova endpoint does not teleport and keeps fresh identity',()=>{
 let g=fix({e4:u('s','p'),e5:u('e','r'),d3:u('s','n')},{s:'ember',e:'volt',n:'nova',w:'frost'},'e');g=walk(g,[m('e5','e4'),worm('e2','g5'),m('a7','a8'),sp('immolate','d3'),m('n8','n9'),m('g14','h14'),m('a8','a9')]);
 const old=g.graves.s[0].id,out=play(g,{...sp('inferno','e2'),graveId:old});assert.equal(out.state.board.e2.type,'p');assert.notEqual(out.state.board.e2.id,old);assert.equal(out.state.board.g5,undefined);assert.ok(!out.events.some(e=>e.kind==='wormhole-transfer'));
});

test('actual Slowva retains timer, immolated pawn regains double advance and hostile portal force immunity',()=>{
 let g=fix({e2:u('s','p',false)},{s:'ember',e:'nova',n:'frost',w:'saryn'},'e');
 g=walk(g,[{...sp('molecular','n8'),mode:'slow'},m('g14','h14'),m('a7','a8')]);refused(g,m('e2','e4'));g=play(g,sp('immolate','e2')).state;g=walk(g,[worm('e4','g6'),m('h14','g14'),m('a8','a9')]);assert.ok(g.novaSlow.s.e>g.turns.s);
 const out=play(g,m('e2','e4'));assert.equal(out.state.board.e4.seat,'s');assert.ok(out.state.ep.s);assert.ok(!out.events.some(e=>e.kind==='wormhole-transfer'));
});
