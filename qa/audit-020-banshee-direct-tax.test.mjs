import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
const lab=(w,b,fen)=>E.newGame(w,b,fen+' w - - 0 1',{rapid:true,seed:9});
const cast=(g,id,a,b=a)=>assert.equal(E.playSpell(g,id,a,b),true,id+' '+a+' '+b);
const move=(g,a,b)=>assert.equal(E.playMove(g,a,b),true,a+' '+b);
for(const [fen,extra] of [
 ['7k/8/8/3b4/8/3R4/8/K7',1], // directly targeted bishop
 ['7k/8/8/2bp4/8/3R4/8/K7',1], // directly targeted pawn next to bishop
 ['7k/8/4q3/2bp4/8/3R4/8/K7',1],// two protecting pieces still impose only one CD
 ['7k/8/8/3p4/8/3R4/8/K7',0], // isolated pawn
])test('Repérage obeys Banshee direct targeting tariff '+fen,()=>{
 for(const opponent of ['banshee','volt']){
  const g=lab('cyte09',opponent,fen);cast(g,'seek','d3','d5');
  assert.equal(g.slots.w.seek.readyAt,4+(opponent==='banshee'?extra:0));
 }
});
test('Neutralisation pays the same tariff on directly eliminated enemy',()=>{
 const g=lab('cyte09','banshee','7k/8/8/3b4/8/3R4/8/K7');
 cast(g,'neutralize','d3','d5');
 assert.equal(g.chess.get('d5'),undefined);
 assert.equal(g.slots.w.neutralize.readyAt,2);
});
test('Rotor pays for the chosen enemy',()=>{
 const direct=lab('gyre','banshee','7k/8/8/3b4/8/3R4/8/K7');
 cast(direct,'rotor','d5');assert.equal(direct.slots.w.rotor.readyAt,2);
});
test('Rotor does not pay for incidental chain members',()=>{
 const incidental=lab('gyre','banshee','7k/8/8/3r1b2/8/3R4/8/K7');
 cast(incidental,'rotor','d5');assert.equal(incidental.slots.w.rotor.readyAt,1);
 assert.ok(incidental.fx[incidental.ids.f5].silence>incidental.turns.b);
});
test('Naraemagi directly targets the enemy marked by Givre, unlike Neote auto targeting',()=>{
 const g=lab('narin','banshee','7k/8/8/3b4/8/3R4/8/K7');
 cast(g,'neote','d3','d4');assert.equal(g.slots.w.neote.readyAt,4);
 move(g,'h8','g8');
 assert.ok(g.fx[g.ids.d5].givre>g.ply);
 cast(g,'naraemagi','d4','d5');
 assert.equal(g.slots.w.naraemagi.readyAt,7);
});
