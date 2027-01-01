import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs?v=22.0';
import {lessons} from '../public/echiquier/academy-p5.mjs';
const step=id=>lessons.flatMap(l=>l.steps).find(s=>s.id===id);
const play=(g,i)=>i.kind==='move'?E.playMove(g,i.from,i.to,i.promotion):E.playSpell(g,i.spellId,i.from,i.to);
function solve(id){const s=step(id),g=s.createGame();assert.ok(play(g,s.solution));assert.equal(s.verify(g).ok,true);return g;}
const can=(g,from,to)=>E.normalMoves(g,from).some(m=>m.to===to);
test('Sirius classical geometry vs autonomous step; safety means royal safety not tactical immunity',()=>{
 const g=step('sirius-passive').createGame();
 assert.ok(can(g,'d4','e4'));assert.equal(can(g,'d4','f4'),false);assert.ok(can(g,'d4','g7'));assert.equal(E.normalMoves(g,'b3').length,0);
 assert.ok(play(g,step('sirius-passive').solution));
 assert.equal(g.ids.c4,'w:b3');assert.equal(g.ids.e4,'w:d4');assert.equal(E.isCheck(g,'b'),false);assert.equal(E.isCheck(g,'w'),false);
 const sanctuary=solve('sirius-sanctuary');
 assert.equal(sanctuary.ids.c4,'w:b3');assert.equal(can(sanctuary,'d5','e4'),false);assert.ok(can(sanctuary,'d5','c4'));
});
test('Perspective demonstrates real capture denial without a distracting check',()=>{
 const s=step('follie-perspective'),g=s.createGame();
 const comparison=E.newGame('follie','volt',g.chess.fen().replace(' w ',' b '),{rapid:true});
 assert.ok(can(comparison,'d6','c4'),'the knight could capture the pawn without the ink');
 assert.ok(play(g,s.solution));assert.equal(s.verify(g).ok,true);assert.equal(E.isCheck(g,'b'),false);
 assert.equal(g.ids.c4,'w:c4');assert.equal(can(g,'d6','c4'),false);assert.ok(can(g,'d6','f5'),'non-capture still legal');
});
test('Autoportrait saves a rook when opponent has a real recapture behind it',()=>{
 const s=step('follie-sketch-effigy'),exchange=s.createGame();
 assert.ok(E.playMove(exchange,'d4','d6'));assert.ok(E.playMove(exchange,'e7','d6'));assert.ok(exchange.grave.w.some(p=>p.id==='w:d4'));
 const g=solve(s.id);assert.ok(E.playMove(g,'d6','d4'));assert.equal(g.ids.d4,'w:d4');assert.equal(g.ids.d6,'b:d6');assert.equal(g.ids.e4,undefined);
});
test('Kumihimo: identical board, different real future captures and stasis',()=>{
 const weak=step('koumei-kumihimo'),medium=step('koumei-stasis');
 assert.equal(weak.createGame().chess.fen(),medium.createGame().chess.fen());
 for(const [s,enabled,dice] of [[weak,false,[4,1,1]],[medium,true,[3,3,3]]]){
  const g=solve(s.id);assert.deepEqual(g.log.at(-1).dice,dice);assert.equal(g.ids.f5,'w:f5');
  assert.ok(E.playMove(g,'a4','f4'));assert.ok(E.playMove(g,'e1','d1'));assert.equal(can(g,'f4','f5'),enabled);
 }
 const stop=solve(medium.id);assert.ok(E.playMove(stop,'a4','c4'));assert.ok(E.playMove(stop,'e1','d1'));assert.ok(E.stunnedAt(stop,'c4'));assert.equal(E.normalMoves(stop,'c4').length,0);
});
test('Previously uncertain claims verified in actual initial/committed states',()=>{
 const formation=E.newGame('zephyr','volt');assert.equal(formation.chess.get('a3')?.type,'p');assert.equal(formation.chess.get('h3')?.type,'p');assert.equal(formation.chess.get('a2'),undefined);assert.equal(formation.chess.get('h2'),undefined);
 const grendel=step('grendel-nourish').createGame(),cd=grendel.slots.w.feast.readyAt;
 assert.equal(cd,4);assert.ok(play(grendel,step('grendel-nourish').solution));assert.equal(grendel.slots.w.feast.readyAt,cd-2);
 const koumei=solve('koumei-passive');assert.deepEqual(koumei.team.w.decrees,['aegis']);assert.equal(koumei.rollIndex,1);
 const pop=step('follie-challenge-pop').createGame(),ply=pop.ply;assert.ok(play(pop,step('follie-challenge-pop').solution));assert.equal(pop.ids.a3,'b:a3');assert.equal(pop.ids.a5,'b:a5');assert.equal(pop.ply,ply);assert.equal(pop.chess.turn(),'w');assert.equal(E.isCheck(pop,'w'),false);assert.equal(E.isCheck(pop,'b'),false);
});
