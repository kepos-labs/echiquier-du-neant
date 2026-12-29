import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {encodeCanonical, decodeCanonical, stateDigest, applyIntent, replayJournal} from '../public/echiquier/match-codec.mjs';

const options={rapid:true,seed:1};
function lastVenari({used=false,side='w'}={}) {
  const g=side==='w'
    ? E.newGame('khora','excalibur','8/8/8/3k4/3N4/8/8/K7 b - - 0 1',options)
    : E.newGame('excalibur','khora','7k/8/8/3n4/3K4/8/8/8 w - - 0 1',options);
  g.fx[g.ids[side==='w'?'d4':'d5']]={venari:true};
  if(used)g.team[side].venariUsed=true;
  // Synthetic canonical baseline: the role is normally attached by newGame's full formation.
  g.seen=new Map([[E.privateRepetitionKey(g),1]]);
  return g;
}
function move(g,from,to) { assert.ok(E.playMove(g,from,to),`${from}-${to}`); }
function venariSquares(g) { return Object.keys(g.ids).filter(s=>g.fx[g.ids[s]]?.venari); }

// Documented passive: the first capture schedules one return after three personal turns.
// A pending return is not a two-kings draw. An already-spent return is.
for(const side of ['w','b']) {
  const g=lastVenari({side});
  move(g,...(side==='w'?['d5','d4']:['d4','d5']));
  assert.equal(g.team[side].venariPending,3);
  assert.equal(E.outcome(g),null,`Khora ${side}: pending Venari prevents premature two-kings draw`);
  const spent=lastVenari({side,used:true});
  move(spent,...(side==='w'?['d5','d4']:['d4','d5']));
  assert.equal(spent.team[side].venariPending,undefined);
  assert.equal(E.outcome(spent).reason,'Rois seuls',`Khora ${side}: no second passive resurrection`);
}
console.log('PASS Khora pending/consumed Venari, both sides');

const initial=lastVenari();
const baseline=encodeCanonical(initial);
let state=initial;
const entries=[];
for(const [from,to] of [['d5','d4'],['a1','a2'],['d4','e4'],['a2','a1'],['e4','d4'],['a1','b1']]){
  const result=await applyIntent(state,{seat:state.chess.turn(),expectedSeq:entries.length,actionId:`venari-${entries.length}`,intent:{kind:'move',from,to}});
  assert.ok(result.ok,`${from}-${to}: ${result.code||'unknown'}`);
  entries.push(result.entry);
  state=result.state;
  assert.deepEqual(E.snapshot(decodeCanonical(encodeCanonical(state))),E.snapshot(state));
  assert.equal(E.outcome(state),null,'No premature draw while awaiting Venari or once it returned');
  if(state.turns.w<3)assert.equal(venariSquares(state).length,0,'No return before third personal turn');
}
assert.equal(state.turns.w,3);
assert.equal(venariSquares(state).length,1);
assert.equal(state.team.w.venariPending,undefined);
assert.equal(state.team.w.venariUsed,true);
assert.equal(await stateDigest(await replayJournal(baseline,entries)),await stateDigest(state));
assert.ok(E.normalMoves(state).length);
console.log('PASS Venari returns after exactly 3 personal turns, stable codec and replay');

// A manual Takedown before the scheduled passive Laika return cancels that return;
// the same identity must not occupy both a grave and a board, nor reappear twice.
const laika=E.newGame('brysko','volt','7k/8/8/3r4/8/3N4/7P/K7 b - - 0 1',options);
const laikaId=laika.ids.d3;
laika.fx[laikaId]={special:'laika'};
move(laika,'d5','d3');
assert.equal(laika.team.w.laikaPending,2);
assert.ok(laika.grave.w.some(p=>p.id===laikaId));
assert.ok(E.playSpell(laika,'takedown','summon:b2:b2','b2'));
assert.equal(laika.ids.b2,laikaId);
assert.equal(laika.team.w.laikaPending,0);
for(const pair of [['h8','g8'],['a1','b1'],['g8','h8'],['b1','a1']])move(laika,...pair);
assert.equal(Object.values(laika.ids).filter(id=>id===laikaId).length,1);
assert.ok(!laika.grave.w.some(p=>p.id===laikaId));
assert.ok(!laika.offboard[laikaId]);
console.log('PASS Laika early manual return cancels pending automatic return and preserves identity');

// A standard FEN helper is not a safe en-passant oracle for every Warframe.
for(const [frame,fen,from,to,replyFrom,replyTo,libraryEP] of [
  ['excalibur','4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1','d7','d5','e5','d6','d6'],
  ['zephyr','4k3/7p/8/P7/8/8/8/4K3 b - - 0 1','h7','h5','a5','h6','-']
]) {
  const g=E.newGame(frame,'excalibur',fen,options);
  move(g,from,to);
  assert.equal(g.chess.fen().split(' ')[3],libraryEP);
  assert.equal(g.chess.fen({forceEnpassantSquare:true}).split(' ')[3],replyTo);
  move(g,replyFrom,replyTo);
  assert.equal(g.chess.get(to),undefined,`${frame}: captured pawn en passant`);
  assert.equal(g.chess.get(replyTo)?.color,'w');
}
console.log('PASS actual standard and wrapped Zephyr en-passant; library FEN alone would erase wrapped right');
