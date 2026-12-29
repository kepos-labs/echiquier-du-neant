import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {encodeCanonical, decodeCanonical, stateDigest, applyIntent, replayJournal} from '../public/echiquier/match-codec.mjs';

const options={rapid:true,seed:1};
const play=(g,from,to)=>assert.ok(E.playMove(g,from,to),`${from}-${to}`);
const forcedEP=g=>g.chess.fen({forceEnpassantSquare:true}).split(' ')[3];
const repetitionEP=g=>E.privateRepetitionKey(g).split('|')[0].split(' ')[3];
const epActions=g=>E.normalMoves(g).filter(m=>m.flags.includes('e')).map(m=>m.from+m.to).sort();
function keyCheck(g,raw,normalized){
  const before=E.snapshot(g);
  assert.equal(forcedEP(g),raw,'actual FEN EP untouched');
  assert.equal(repetitionEP(g),normalized,'effective EP in repetition key');
  assert.deepEqual(E.snapshot(g),before,'key computation must not mutate state');
}

// RED: the e3 field cannot affect either Excalibur's actual options.
// A knight cycle revisits that position twice (same resource state in rapid mode).
const repeat=E.newGame('excalibur','excalibur',undefined,options);
play(repeat,'e2','e4');
keyCheck(repeat,'e3','-');
const first=E.privateRepetitionKey(repeat),moves=E.normalMoves(repeat).map(m=>m.from+m.to+(m.promotion||'')).sort();
const powers=E.availableSpells(repeat).flatMap(sp=>E.spellActions(repeat,sp.id).map(a=>`${sp.id}:${a.from}:${a.to}`)).sort();
for(let i=0;i<2;i++){
  for(const [a,b] of [['g8','f6'],['g1','f3'],['f6','g8'],['f3','g1']])play(repeat,a,b);
  assert.equal(E.privateRepetitionKey(repeat),first);
  assert.deepEqual(E.normalMoves(repeat).map(m=>m.from+m.to+(m.promotion||'')).sort(),moves);
  assert.deepEqual(E.availableSpells(repeat).flatMap(sp=>E.spellActions(repeat,sp.id).map(a=>`${sp.id}:${a.from}:${a.to}`)).sort(),powers);
}
assert.match(E.outcome(repeat)?.reason||'',/Triple/);
// The normalized third occurrence must also be terminal through the actual
// private codec, not merely when the local playMove path is called directly.
const replayInitial=E.newGame('excalibur','excalibur',undefined,options),replayStart=encodeCanonical(replayInitial);
let replayState=replayInitial;const replayEntries=[];
for(const [from,to] of [['e2','e4'],['g8','f6'],['g1','f3'],['f6','g8'],['f3','g1'],['g8','f6'],['g1','f3'],['f6','g8'],['f3','g1']]){
  const r=await applyIntent(replayState,{seat:replayState.chess.turn(),expectedSeq:replayEntries.length,actionId:`repeat-${replayEntries.length}`,intent:{kind:'move',from,to}});
  assert.ok(r.ok,r.code);replayState=r.state;replayEntries.push(r.entry);
}
assert.match(E.outcome(replayState)?.reason||'',/Triple/);
assert.equal(await stateDigest(await replayJournal(replayStart,replayEntries)),await stateDigest(replayState));
console.log('PASS inert EP does not hide third equivalent position (local and codec replay)');

// The physical EP flag must be retained for all actual actions, not only chess.js
// standard geometry. The mirror tests both directions of the active pawn.
for(const [w,b,fen,setup,reply,raw] of [
  ['excalibur','excalibur','4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1',['d7','d5'],['e5','d6'],'d6'],
  ['excalibur','excalibur','4k3/8/8/8/4p3/8/3P4/4K3 w - - 0 1',['d2','d4'],['e4','d3'],'d3'],
  ['zephyr','excalibur','4k3/7p/8/P7/8/8/8/4K3 b - - 0 1',['h7','h5'],['a5','h6'],'h6'],
  ['excalibur','zephyr','4k3/8/8/8/p7/8/7P/4K3 w - - 0 1',['h2','h4'],['a4','h3'],'h3'],
  ['ember','nezha','4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1',['d7','d5'],['e5','d6'],'d6']
]){
  const g=E.newGame(w,b,fen,options);
  play(g,...setup);keyCheck(g,raw,raw);
  assert.ok(epActions(g).includes(reply.join('')));
  if(w==='zephyr'||b==='zephyr')assert.equal(g.chess.fen().split(' ')[3],'-','standard chess.js omits seam EP');
  play(g,...reply);
  assert.equal(g.chess.get(setup[1]),undefined,'captured pawn removed');
  assert.equal(forcedEP(g),'-');
}
console.log('PASS legal standard and Zephyr EP both camps, and Ember crossing Nezha fire');

// A geometrically plausible capture that would expose the king, or an active
// obstacle from Nezha, is not a legal right. The raw FEN nevertheless remains.
for(const [b,fen,setup,raw] of [
  ['excalibur','4k3/5p2/8/r5PK/8/8/8/8 b - - 0 1',['f7','f5'],'f6'],
  ['nezha','4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1',['d7','d5'],'d6']
]){
  const g=E.newGame('excalibur',b,fen,options);
  play(g,...setup);assert.deepEqual(epActions(g),[]);keyCheck(g,raw,'-');
}
console.log('PASS royal exposure and Nezha fire block otherwise nominal EP');

// A free action can make EP legal after the position is recorded. Do not equate
// no EP *yet* to no EP right. No manual effect mutation: use actual power and turns.
for(const [w,b,fen,thorn,double,bonus,reply,ep] of [
  ['chroma','excalibur','4k3/3p4/8/8/4P3/8/8/4K3 w - - 0 1','e4',['d7','d5'],['e4','e5'],['e5','d6'],'d6'],
  ['excalibur','chroma','4k3/8/8/4p3/8/8/3P4/4K3 b - - 0 1','e5',['d2','d4'],['e5','e4'],['e4','d3'],'d3']
]){
  const initial=E.newGame(w,b,fen,options),encoded=encodeCanonical(initial);let g=initial;
  const entries=[];
  for(const [i,intent] of [{kind:'spell',spellId:'thorns',from:thorn,to:thorn},{kind:'move',from:double[0],to:double[1]},{kind:'spell',spellId:'thornstep',from:bonus[0],to:bonus[1]},{kind:'move',from:reply[0],to:reply[1]}].entries()){
    const result=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:`latent-${i}`,intent});assert.ok(result.ok,result.code);entries.push(result.entry);g=result.state;
    if(entries.length===2){ assert.deepEqual(epActions(g),[]);keyCheck(g,ep,ep); }
    if(entries.length===3){ assert.ok(epActions(g).includes(reply.join('')));keyCheck(g,ep,ep); }
    assert.deepEqual(E.snapshot(decodeCanonical(encodeCanonical(g))),E.snapshot(g));
  }
  assert.equal(g.chess.get(double[1]),undefined);
  assert.equal(await stateDigest(await replayJournal(encoded,entries)),await stateDigest(g));
}
console.log('PASS latent Chroma EP preserved across real bonus and deterministic replay, both camps');
