import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type)=>({seat,type,moved:true}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology:'cross',experimentalKits:true,rapid:true});
const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
test('real Cyte marked capture of Chroma rook triggers both independent refunds, preserves range penalty and consumes ammo',()=>{
 let g=fix({e3:u('s','r'),e4:u('s','p'),e6:u('e','r'),f6:u('e','p')},{s:'cyte09',e:'chroma',n:'styanax',w:'baruuk'});
 g=play(g,sp('resupply','e3')).state;g=play(g,sp('thorns','e6')).state;
 g=walk(g,[m('g14','g13'),m('a7','a8')]);
 g=play(g,sp('seek','e3','e6')).state;g=walk(g,[m('n8','n9'),m('g13','g12'),m('a8','a7')]);
 assert.ok(rows(g,'e3','ammo').length);assert.ok(rows(g,'e6','cyteMark').length);assert.ok(has(g,m('e3','e6')));
 const out=play(g,m('e3','e6'));assert.equal(out.state.board.e6.seat,'s');assert.equal(out.state.board.e4.seat,'s');
 assert.equal(out.events.filter(e=>e.effect==='cyteRefund').length,1);assert.equal(out.events.filter(e=>e.effect==='chromaReset').length,1);
 assert.ok(rows(out.state,'e6','chromaSlow').length);assert.ok(rows(out.state,'f6','immobile').length);assert.equal(rows(out.state,'e6','ammo').length,0);
 assert.equal(out.state.powerSlots.e.thorns.readyAt,g.turns.e);assert.equal(out.state.powerSlots.s.seek.readyAt,g.powerSlots.s.seek.readyAt-1);
});
test('real Cyte capture with Ammo bypasses Elude and decreases only true Baruuk resources; Chroma bonus remains independent',()=>{
 let g=fix({e3:u('s','r'),e5:u('e','n'),f5:u('e','p'),h10:u('n','n'),f8:u('w','b')},{s:'cyte09',e:'baruuk',n:'chroma',w:'styanax'});
 g=play(g,sp('resupply','e3')).state;g=play(g,sp('elude','e5')).state;g=play(g,sp('thorns','h10')).state;g=walk(g,[m('f8','g9')]);
 assert.equal(g.restraints.e,3);assert.ok(rows(g,'e5','elude').length);
 const out=play(g,m('e3','e5'));assert.equal(out.state.restraints.e,2);assert.equal(out.state.board.e5.seat,'s');assert.ok(rows(out.state,'f5','immobile').length);assert.ok(!out.events.some(e=>e.effect==='cyteRefund'||e.effect==='chromaReset'));
 g=walk(out.state,[m('n8','n9')]);const bonus={kind:'bonus',bonusId:'thornstep',from:'h10',to:'i10'};
 assert.ok(has(g,bonus));const step=play(g,bonus);assert.equal(step.state.ply,g.ply);assert.deepEqual(step.state.turns,g.turns);assert.deepEqual(step.state.powerSlots,g.powerSlots);assert.deepEqual(step.state.restraints,g.restraints);assert.equal(step.state.turn,'n');
});
test('shared real Styanax and Cyte purge preserve hostile debuffs, no false rewards nor protective remnants',()=>{
 let g=fix({e3:u('s','r'),e6:u('e','r'),f6:u('n','n'),g6:u('n','p')},{s:'cyte09',e:'chroma',n:'styanax',w:'baruuk'},'e');
 g=play(g,sp('thorns','e6')).state;
 const purged=play(g,sp('tharros','e6'));assert.ok(purged.events.some(e=>e.effect==='stripProtection'));
 assert.ok(purged.state.board.e6);assert.ok(rows(purged.state,'e6','noCapture').length);assert.equal(rows(purged.state,'e6','typedGuard').length,0);
 g=walk(purged.state,[m('a7','a8')]);const out=play(g,sp('neutralize','e3','e6'));
 assert.ok(rows(out.state,'e6','immobile').length);assert.ok(out.events.some(e=>e.effect==='stripProtection'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.kind==='resource'));assert.equal(out.state.restraints.w,g.restraints.w);
});
test('actual Serene Storm unlocked by two Lull victims, Elude and genuine capture displaces Cyte supplied shooter without deleting ammo',()=>{
 let g=fix({f3:u('s','r'),f7:u('e','p'),h7:u('e','n'),h6:u('s','p'),g7:u('w','p'),i8:u('e','b')},{s:'cyte09',e:'baruuk',n:'styanax',w:'chroma'},'e');
 g=play(g,sp('lull','h7')).state;
 assert.equal(g.restraints.e,2);
 g=walk(g,[m('g14','g13'),m('a7','a8'),m('f3','f7')]);assert.equal(g.restraints.e,1);
 g=play(g,sp('elude','i8')).state;assert.equal(g.restraints.e,0);
 g=walk(g,[m('g13','g12'),m('a8','a9'),sp('resupply','f7')]);
 const out=play(g,sp('serenestorm','h7','g7'));
 // Storm scans left from h7, pushing S shooter f7 toward its home camp.
 assert.ok(out.events.some(e=>e.kind==='move'&&e.spellId==='serenestorm'));
 assert.equal(out.state.board.f5.id,g.board.f7.id);assert.equal(out.state.restraints.e,0);assert.ok(rows(out.state,'f5','ammo').length);
});
