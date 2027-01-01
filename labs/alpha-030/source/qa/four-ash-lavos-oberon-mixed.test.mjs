import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology:'cross',experimentalKits:true,rapid:true});
const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
test('source and four-seat actual Shuriken noAdvance purge on classical pawn capture to own sanctuary',()=>{
 const source=C.newGame('ash','oberon','7k/8/5p2/4R3/8/5N2/8/K7 b - - 0 1',{rapid:true});
 assert.ok(C.playSpell(source,'hallowed','f5'));assert.ok(C.playSpell(source,'shuriken','f3','f6'));assert.ok(source.fx[source.ids.f6]?.noAdvanceUntil);assert.ok(C.playMove(source,'f6','e5'));assert.equal(source.fx[source.ids.e5]?.noAdvanceUntil,undefined);
 let g=fix({f3:u('s','n'),e5:u('s','r'),f6:u('e','p')},{s:'ash',e:'oberon',n:'lavos',w:'chroma'},'e');
 g=play(g,sp('hallowed','e5')).state;g=walk(g,[m('g14','g13'),m('a7','a8'),sp('shuriken','f3','f6')]);assert.ok(rows(g,'f6','noAdvance').length);
 const out=play(g,m('f6','e5'));assert.equal(out.state.board.e5.seat,'e');assert.equal(rows(out.state,'e5','noAdvance').length,0);assert.ok(out.events.some(e=>e.effect==='renewal'));assert.ok(!out.events.some(e=>e.reason==='ashThreat'));
});
test('real Hémorragie snapshot and active silence clear on classical landing into sanctuary without re-applying marker',()=>{
 let g=fix({f3:u('s','r'),f6:u('e','n')},{s:'ash',e:'oberon',n:'lavos',w:'chroma'},'e');
 assert.ok(rows(g,'f6','ashThreat').length);g=play(g,sp('hallowed','e5')).state;g=walk(g,[m('g14','g13'),m('a7','a8'),m('h1','h2')]);assert.ok(rows(g,'f6','ashThreat').length&&rows(g,'f6','noCapture').length);
 const out=play(g,m('f6','e4'));assert.equal(rows(out.state,'e4','ashThreat').length,0);assert.equal(rows(out.state,'e4','noCapture').length,0);assert.ok(out.events.some(e=>e.effect==='renewal'));assert.ok(!out.events.some(e=>e.reason==='ashThreat'));
});
test('real Lavos Probe forces Shuriken-marked pawn into own sanctuary without Renewal, and zone keeps its separate expiry',()=>{
 let g=fix({f3:u('s','n'),f6:u('e','p'),f8:u('n','n')},{s:'ash',e:'oberon',n:'lavos',w:'chroma'},'e');
 g=play(g,sp('hallowed','g6')).state;g=walk(g,[m('g14','g13'),m('a7','a8'),sp('shuriken','f3','f6'),m('n8','n9')]);
 assert.ok(rows(g,'f6','noAdvance').length);const out=play(g,sp('probe','f8','f8',{mode:'file'}));g=out.state;assert.equal(g.board.g6.id,'e:f6');assert.ok(rows(g,'g6','noAdvance').length);assert.ok(g.blessedZones.some(z=>z.square==='g6'));assert.ok(!out.events.some(e=>e.effect==='renewal'));
 g=walk(g,[m('a8','a7'),m('h1','h2')]);assert.equal(g.turn,'e');assert.ok(rows(g,'g6','noAdvance').length);assert.equal(g.blessedZones.length,3);
 g=walk(g,[m('n9','n8'),m('g13','g12'),m('a7','a8'),m('h2','h1')]);assert.equal(g.turn,'e');assert.equal(rows(g,'g6','noAdvance').length,0);assert.equal(g.blessedZones.length,0);
});
test('partner Chroma bonus into real allied Sol béni does not purge active Hémorragie silence',()=>{
 let g=fix({g3:u('s','r'),g6:u('e','n')},{s:'ash',e:'chroma',n:'lavos',w:'oberon'},'e','teams');
 g=play(g,sp('thorns','g6')).state;g=walk(g,[m('g14','g13'),sp('hallowed','f6'),m('h1','h2')]);assert.ok(rows(g,'g6','noCapture').length&&rows(g,'g6','ashThreat').length);
 const out=play(g,{kind:'bonus',bonusId:'thornstep',from:'g6',to:'f6'});assert.equal(out.state.turn,'e');assert.equal(rows(out.state,'f6','ashThreat').length,0);assert.ok(rows(out.state,'f6','noCapture').length);assert.ok(!out.events.some(e=>e.effect==='renewal'));assert.deepEqual(out.state.turns,g.turns);
});
test('real hostile Vial blocks Shuriken ray beyond tile, not teleport or allied tile; actual pawn on tile remains targetable',()=>{
 const pieces={f2:u('s','r'),e4:u('e','n'),f5:u('e','p'),e3:u('n','r')};
 let g=fix(pieces,{s:'ash',e:'lavos',n:'gyre',w:'oberon'},'e');
 g=play(g,sp('vial','e4','g4')).state;g=walk(g,[m('g14','g13'),m('a7','a8')]);assert.ok(g.alchemical.f4);
 refused(g,sp('shuriken','f2','f5'));const jump=sp('fatalteleport','f2','f5');assert.ok(has(g,jump));const jumped=play(g,jump);assert.equal(jumped.state.board.f6.id,g.board.f2.id);assert.ok(jumped.state.alchemical.f4);
 const round=play(g,m('h1','i1'));assert.equal(round.state.turn,'e');assert.equal(rows(round.state,'f5','ashThreat').length,0);assert.ok(round.state.alchemical.f4);
 g=walk(round.state,[m('n8','n9'),m('g13','g12'),m('a8','a7'),m('i1','h1')]);assert.equal(g.turn,'e');assert.equal(g.alchemical.f4,undefined);assert.ok(rows(g,'f5','ashThreat').length);
 g=fix(pieces,{s:'ash',e:'lavos',n:'gyre',w:'oberon'},'e');
 g=play(g,sp('vial','e4','g4')).state;g=play(g,sp('coil','f4','f5')).state;g=play(g,m('a7','a8')).state;const on=play(g,sp('shuriken','f2','f4'));assert.ok(rows(on.state,'f4','noAdvance').length);assert.ok(on.state.alchemical.f4);
 g=fix({f2:u('s','r'),e4:u('n','n'),f5:u('e','p')},{s:'ash',e:'oberon',n:'lavos',w:'chroma'},'n','teams');g=play(g,sp('vial','e4','g4')).state;g=play(g,m('a7','a8')).state;
 assert.ok(g.alchemical.f4);const allied=play(g,sp('shuriken','f2','f5'));assert.ok(rows(allied.state,'f5','noAdvance').length);
});
