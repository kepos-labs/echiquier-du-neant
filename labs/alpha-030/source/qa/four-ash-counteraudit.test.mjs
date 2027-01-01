import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved});
const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa',topology='cross')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology,experimentalKits:true,rapid:true});
const m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),b=(from,to)=>({kind:'bonus',bonusId:'thornstep',from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
const source=(w,b,fen)=>C.newGame(w,b,fen,{rapid:true});
test('source and four-seat sample at victim start, not at end after a blocker moves',()=>{
 let g=source('ash','volt','7k/8/3n4/8/3b4/3R4/8/K7 b - - 0 1');
 assert.equal(g.fx[g.ids.d6]?.ashThreatTurn,undefined);assert.ok(C.playMove(g,'d4','e5'));assert.equal(g.fx[g.ids.d6]?.silence,undefined);assert.ok(C.playMove(g,'a1','a2'));assert.equal(g.fx[g.ids.d6]?.ashThreatTurn,g.turns.b);
 let h=fix({e3:u('s','r'),e4:u('e','b'),e6:u('e','n')},{s:'ash',e:'volt',n:'styanax',w:'chroma'},'e');
 assert.equal(rows(h,'e6','ashThreat').length,0);h=play(h,m('e4','f5')).state;assert.equal(rows(h,'e6','noCapture').length,0);
 h=walk(h,[m('g14','g13'),m('a7','a8'),m('h1','h2')]);assert.ok(rows(h,'e6','ashThreat').length);assert.equal(rows(h,'e6','noCapture').length,0);
});
test('noncurrent forfeit removes blocking royal but cannot retroactively mark current victim; next genuine turn samples exposed line',()=>{
 let g=fix({a7:undefined,e4:u('w','k'),e3:u('s','r'),e6:u('e','n')},{s:'ash',e:'volt',n:'chroma',w:'nyx'},'e');
 assert.equal(rows(g,'e6','ashThreat').length,0);
 const pre=JSON.stringify(g),out=E.forfeitFourSeat(g,'w');assert.ok(out.ok);assert.equal(JSON.stringify(g),pre);g=out.state;assert.equal(g.turn,'e');assert.equal(g.board.e4,undefined);assert.equal(rows(g,'e6','ashThreat').length,0);assert.ok(!out.events.some(e=>e.effect==='ashThreat'));
 g=walk(g,[m('n8','n9'),m('g14','g13'),m('h1','h2')]);assert.ok(rows(g,'e6','ashThreat').length);assert.equal(rows(g,'e6','noCapture').length,0);
});
test('current-victim forfeit removes snapshot and its origins; next active Ash sample is independent',()=>{
 let g=fix({e3:u('s','r'),e6:u('e','n'),g5:u('w','b'),f6:u('n','p')},{s:'ash',e:'ash',n:'volt',w:'ash'},'e');
 const id=g.board.e6.id;assert.ok(rows(g,'e6','ashThreat').some(r=>r.source==='s'));
 const out=E.forfeitFourSeat(g,'e');assert.ok(out.ok);g=out.state;assert.equal(g.active.includes('e'),false);assert.equal(g.board.e6.seat,null);assert.equal(g.statusBook[id],undefined);assert.ok(Object.values(g.statusBook).flat().every(r=>r.source!=='e'));assert.equal(g.turn,'n');assert.equal(g.ashSample.seat,'n');assert.ok(rows(g,'f6','ashThreat').some(r=>r.source==='w'));
});
test('real Chroma bonus clears only moved identity; stationary sampled neighbor still converts exactly once',()=>{
 let g=fix({e3:u('s','r'),f3:u('s','r'),e6:u('e','n'),f6:u('e','n')},{s:'ash',e:'chroma',n:'volt',w:'nyx'},'e');
 g=play(g,sp('thorns','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a8'),m('h1','h2')]);assert.ok(rows(g,'e6','ashThreat').length&&rows(g,'f6','ashThreat').length);
 const out=play(g,b('e6','d6'));g=out.state;assert.equal(rows(g,'d6','ashThreat').length,0);assert.ok(rows(g,'f6','ashThreat').length);assert.ok(!out.events.some(e=>e.effect==='ashThreat'));
 const done=play(g,m('n8','n9'));assert.equal(rows(done.state,'d6','noCapture').length,0);assert.ok(rows(done.state,'f6','noCapture').length);assert.equal(done.events.filter(e=>e.reason==='ashThreat').length,1);
});
const lockedBoard={d14:u('s','k'),e14:u('s','p'),d13:u('s','p'),e13:u('s','p'),a7:u('e','k'),a5:u('e','p'),a6:u('e','p'),a8:u('e','p'),b6:u('e','p'),b7:u('e','p'),b8:u('e','p'),a4:u('s','r'),b4:u('e','r'),b5:u(null,'n'),c4:u(null,'n')};
for(const unlockAt of [0,3])test(`forced recurrence waits for a future usable charge even when relative unlock and CD differ (${unlockAt})`,()=>{
 let g=E.createFourPosition({board:lockedBoard,mode:'ffa',topology:'cross',turn:'s',active:['s','e'],kits:{s:'ash',e:'ash'},experimentalKits:true,rapid:true});
 for(const c of ['s','e'])for(const slot of Object.values(g.powerSlots[c]))slot.remaining=0;
 Object.assign(g.powerSlots.s.shuriken,{remaining:1,readyAt:3,unlockAt});
 for(const [sq,source] of [['a4','e'],['b4','s']])g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[sq].id,source,kind:'noCapture',clock:'victim-end',duration:1,value:true});
 g.ready=false;g.seen={};assert.equal(E.fourLegalActions(g).length,0);const before=JSON.stringify(g);const out=E.settleFourTurn(g);assert.equal(JSON.stringify(g),before);
 assert.equal(out.state.result,null);assert.equal(out.state.turn,'s');assert.equal(out.state.turns.s,3);assert.equal(out.state.turns.e,3);assert.equal(out.events.filter(e=>e.kind==='pass').length,6);assert.ok(has(out.state,sp('shuriken','a4','a5')));
});
test('real repeated quiet cycle is distinguished by first snapshot/noCapture then converges canonical repetition',()=>{
 const board={h1:u('s','k'),n8:u('e','k'),e3:u('s','r'),e6:u('e','n')};
 let g=E.createFourPosition({board,mode:'ffa',topology:'cross',turn:'s',active:['s','e'],kits:{s:'ash',e:'volt'},experimentalKits:true,rapid:true});
 // Exhausted slots are deliberate fixture setup, not an actual prior battle.
 for(const c of ['s','e'])for(const slot of Object.values(g.powerSlots[c]))slot.remaining=0;
 g.seen={};const cycle=[m('h1','h2'),m('n8','n9'),m('h2','h1'),m('n9','n8')];let count=0;
 while(!g.result&&count<16){g=play(g,cycle[count%4]).state;count++;if(count===4){assert.equal(g.result,null);assert.ok(rows(g,'e6','noCapture').length);assert.ok(Object.values(g.seen).every(n=>n===1));}}
 assert.equal(g.result?.reason,'repetition');assert.ok(count>=9&&count<=13);assert.ok(Object.values(g.seen).includes(3));
});
test('source real Smoke denies distant Excal Blade; nearby Blade allowed and true capture not replacement',()=>{
 let g=source('ash','excalibur','7k/8/3r4/8/3N4/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'smoke','d4'));assert.equal(C.playSpell(g,'blade','d6','d4'),false);
 g=source('ash','excalibur','7k/8/8/3r4/3N4/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'smoke','d4'));assert.ok(C.playSpell(g,'blade','d5','d4'));assert.equal(g.chess.get('d4'),undefined);
});
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function rotateFix(extra,i,topology,mode='ffa'){
 const board=Object.fromEntries(Object.entries({...K,...extra}).map(([s,p])=>[rot(s,i),{...p,seat:seat(p.seat,i)}]));
 return E.createFourPosition({board,mode,topology,turn:seat('s',i),kits:{[seat('s',i)]:'ash'},experimentalKits:true,rapid:true});
}
test('fatal teleport never uses void or portal graph to escape islands, all island maps and rotations',()=>{
 for(const topology of ['archipelago','island_deployment','archipelago_links'])for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const g=rotateFix({b1:u('s','n'),d1:u('e','p')},i,topology,mode);
  assert.equal(E.fourCell(g,rot('c1',i)),'void');refused(g,sp('fatalteleport',rot('b1',i),rot('d1',i)));
 }
});
test('fatal teleport preserves non-ray route around ordinary corner but intact fortified shoulders deny range, across eight maps/rotations',()=>{
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const g=rotateFix({d2:u('s','n'),b4:u('e','p')},i,topology,mode);
  const a=sp('fatalteleport',rot('d2',i),rot('b4',i));
  if(topology==='fortified'){refused(g,a);continue;}
  assert.ok(has(g,a),JSON.stringify({topology,mode,i}));const out=play(g,a);assert.equal(out.state.board[rot('b5',i)].id,g.board[rot('d2',i)].id);assert.equal(out.state.board[rot('b4',i)].id,g.board[rot('b4',i)].id);
 }
});
test('actual Gara glass and ordinary blocking unit do not negate fatal teleport through a statically connected route',()=>{
 let g=fix({e3:u('s','n'),e4:u('s','p'),e6:u('e','n'),f5:u('n','n')},{s:'ash',e:'volt',n:'gara',w:'chroma'},'n');
 g=play(g,sp('vitrify','e5','f6')).state;g=play(g,m('a7','a8')).state;assert.ok(g.glassWalls.some(w=>w.square==='e5'));
 const a=sp('fatalteleport','e3','e6');assert.ok(has(g,a));const out=play(g,a);assert.equal(out.state.board.e7.id,g.board.e3.id);assert.equal(out.state.board.e4.id,g.board.e4.id);assert.ok(out.state.glassWalls.some(w=>w.square==='e5'));assert.equal(out.state.board.e6.id,g.board.e6.id);
});
test('two actual rempart breaches open the geographic route without weakening teleport landing constraints',()=>{
 let g=fix({d2:u('s','r'),b4:u('e','p')},{s:'ash',e:'volt',n:'styanax',w:'chroma'},'s','ffa','fortified');
 const a=sp('fatalteleport','d2','b4'),breach={kind:'breach',from:'d2',to:'d3'};refused(g,a);
 g=play(g,breach).state;g=walk(g,[m('n8','n9'),m('g14','g13'),m('a7','a8')]);assert.equal(E.fourCell(g,'d3'),'obstacle');refused(g,a);
 g=play(g,breach).state;g=walk(g,[m('n9','n8'),m('g13','g14'),m('a8','a7')]);assert.equal(E.fourCell(g,'d3'),'empty');assert.ok(has(g,a));const out=play(g,a);assert.equal(out.state.board.b5.id,g.board.d2.id);
});
