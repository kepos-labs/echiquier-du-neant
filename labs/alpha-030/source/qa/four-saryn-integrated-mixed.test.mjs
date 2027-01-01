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
test('real Saryn hostile capture on Sol béni lays no corrosion; real Hallowed purges hostile but not partner overlay',()=>{
 let g=fix({e3:u('s','r'),e6:u('e','n')},{s:'saryn',e:'oberon',n:'lavos',w:'sevagoth'},'e');g=play(g,sp('hallowed','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a8')]);
 const out=play(g,m('e3','e6'));assert.equal(out.state.corrosion.e6,undefined);assert.ok(out.state.blessedZones.some(z=>z.square==='e6'));assert.ok(!out.events.some(e=>e.kind==='corrosion-placed'));assert.ok(out.events.some(e=>e.kind==='capture'));
 for(const mode of ['ffa','teams']){
  g=fix({e3:u('s','r'),e6:u('e','n')},{s:'saryn',e:'volt',n:'oberon',w:'sevagoth'},'s',mode);g=play(g,m('e3','e6')).state;g=play(g,m('n8','n9')).state;assert.ok(g.corrosion.e6);
  const zone=play(g,sp('hallowed','e6'));assert.equal(!!zone.state.corrosion.e6,mode==='teams');assert.ok(zone.state.blessedZones.some(z=>z.square==='e6'));
 }
});
test('real Mue cannot place token/landing on composed slot (alchemy, sanctuary, Moisson)',()=>{
 let g=fix({f5:u('s','n'),g5:u('e','n')},{s:'saryn',e:'lavos',n:'oberon',w:'sevagoth'},'e');g=play(g,sp('vial','g5','i5')).state;g=walk(g,[m('g14','g13'),m('a7','a8')]);assert.ok(g.alchemical.g5);refused(g,sp('molt','f5','g5'));assert.ok(has(g,sp('molt','f5','e5')));
 g=fix({f5:u('s','n')},{s:'saryn',e:'lavos',n:'oberon',w:'sevagoth'},'n','teams');g=play(g,sp('hallowed','f5')).state;g=play(g,m('a7','a8')).state;assert.ok(g.blessedZones.some(z=>z.square==='f5'));refused(g,sp('molt','f5','f4'));
 g=fix({f5:u('s','n'),g6:u('w','r')},{s:'saryn',e:'lavos',n:'oberon',w:'sevagoth'},'w');g=play(g,sp('reap','g5')).state;assert.ok(g.reaps.g5);refused(g,sp('molt','f5','g5'));
});
test('source and four-seat Renewal purges infection after spread from stationary neighbor on actual sanctuary arrival',()=>{
 const source=C.newGame('saryn','oberon','7k/8/8/3pn3/8/8/8/K7 b - - 0 1',{rapid:true});assert.ok(C.playSpell(source,'hallowed','d4'));assert.ok(C.playSpell(source,'spores','e5'));assert.ok(C.playMove(source,'d5','d4'));assert.equal(source.fx[source.ids.d4]?.spores,undefined);
 let g=fix({f4:u('e','p'),f5:u('e','n')},{s:'saryn',e:'oberon',n:'lavos',w:'sevagoth'},'e');
 g=play(g,sp('hallowed','e4')).state;g=walk(g,[m('g14','g13'),m('a7','a8'),sp('spores','f5')]);const movingId=g.board.f4.id;
 const out=play(g,m('f4','e4'));assert.equal(out.state.board.e4.id,movingId);assert.ok(out.state.spores[g.board.f5.id]);assert.equal(out.state.spores[movingId],undefined);assert.ok(out.events.some(e=>e.kind==='spore'&&e.pieceId===movingId));assert.ok(out.events.some(e=>e.effect==='renewal'&&e.pieceId===movingId));
});
test('actual Saryn infection and Ash snapshot both resolve in one genuine forced pass, no early draw',()=>{
 let g=fix({g14:undefined,d14:u('n','k'),d13:u('n','n'),e14:u('n','p'),e11:u('s','r'),f11:u('s','b')},{s:'ash',e:'volt',n:'classic',w:'saryn'},'w');
 for(const sq of ['d13','e14'])g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[sq].id,source:'w',kind:'immobile',clock:'victim-end',duration:1,value:true});
 g=play(g,sp('spores','d13')).state;g=play(g,m('h1','h2')).state;const out=play(g,m('n8','n9'));
 assert.equal(out.state.result,null);assert.equal(out.state.turn,'w');assert.ok(out.events.some(e=>e.kind==='pass'&&e.seat==='n'));assert.ok(rows(out.state,'d13','noCapture').some(r=>r.source==='s'));assert.equal(out.state.spores[out.state.board.e14.id].owner,'w');assert.ok(out.events.some(e=>e.kind==='spore'&&e.pieceId===out.state.board.e14.id));
});
test('actual Mue token and mobile Ombre coexist; Ombre capture of Mue grants neither infection nor souls',()=>{
 let g=fix({n8:undefined,e4:u('e','k'),g5:u('s','r')},{s:'saryn',e:'sevagoth',n:'oberon',w:'ash'},'e');g=play(g,sp('summonshadow','f3')).state;g=walk(g,[m('g14','h14'),m('a7','a8'),sp('molt','g5','g6')]);assert.equal(g.board.g5.token,'molt');assert.equal(g.board.f3.token,'shadow');const id=g.board.f3.id;
 const out=play(g,m('f3','g5'));assert.equal(out.state.board.g5.id,id);assert.equal(out.state.board.g5.token,'shadow');assert.equal(out.state.spores[id],undefined);assert.deepEqual(out.state.souls,g.souls);assert.ok(out.events.some(e=>e.kind==='token-captured'));
});
