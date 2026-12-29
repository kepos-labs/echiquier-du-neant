// Opt-in known-issue reproduction. Not part of npm test until the repetition
// semantics and persisted-key migration have been approved.
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
const g=E.newGame('excalibur','excalibur',undefined,{rapid:true,seed:1});
function play(from,to){assert.ok(E.playMove(g,from,to),`${from}-${to}`);}
function rulesView(){
  const moves=E.normalMoves(g).map(m=>`${m.from}:${m.to}:${m.promotion||''}`).sort();
  const powers=E.availableSpells(g).flatMap(s=>E.spellActions(g,s.id).map(a=>`${s.id}:${a.from}:${a.to}`)).sort();
  const fen=g.chess.fen({forceEnpassantSquare:true}).split(' ');
  return {board:fen[0],active:fen[1],rights:fen[2],moves,powers,
    resourceState:Object.fromEntries(['w','b'].map(c=>[c,Object.fromEntries(Object.entries(g.slots[c]).map(([id,s])=>[id,[s.remaining,Math.max(0,s.readyAt-g.turns[c]),Math.max(0,s.unlockAt-g.turns[c])]]))])),
    terrain:structuredClone(g.terrain),fx:Object.fromEntries(Object.entries(g.fx).filter(([,v])=>Object.keys(v).length)),team:structuredClone(g.team),grave:structuredClone(g.grave)};
}
play('e2','e4');
const baseline=rulesView(),keys=[E.privateRepetitionKey(g)];
assert.equal(g.chess.fen().split(' ')[3],'-','No black pawn can capture e3');
assert.equal(g.chess.fen({forceEnpassantSquare:true}).split(' ')[3],'e3');
for(let i=0;i<2;i++){
  for(const [a,b] of [['g8','f6'],['g1','f3'],['f6','g8'],['f3','g1']])play(a,b);
  assert.deepEqual(rulesView(),baseline,'Board, mover, rights, actual legal options, resources and terrain unchanged');
  keys.push(E.privateRepetitionKey(g));
}
console.log(JSON.stringify({sameRulesView:true,sameKey:keys.every(k=>k===keys[0]),recordedVisits:g.seen.get(keys.at(-1)),outcome:E.outcome(g)}));
assert.match(E.outcome(g)?.reason||'',/Triple/, 'Known issue: the third equivalent position should draw despite an inert en-passant field');
