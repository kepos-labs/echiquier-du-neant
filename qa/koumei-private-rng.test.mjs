import assert from 'node:assert/strict';
import {newGame,spellActions,normalMoves,outcome,playSpell,privateRepetitionKey} from '../public/echiquier/engine.mjs';
import {privateIntents,applyIntent,projectPublic,encodeCanonical,decodeCanonical,replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';
import {rollFor} from '../public/echiquier/wave8-actions.mjs';
const fen='4k3/8/8/8/4P3/8/8/K7 w - - 0 1';
const mk=(dice,rewardSeed=0xfedcbabc,challenge='check')=>Array.from({length:12},()=>({dice:[...dice],challenge,rewardSeed}));
const cold=mk([1,1,1]),blessed=mk([6,6,6]);
const net=(tape,board=fen)=>newGame('koumei','volt',board,{rapid:true,seed:3,privateRollsV1:tape});
// Existing local behavior intentionally different, exposing upcoming blessed bit in legal anchors.
const local0=newGame('koumei','volt',fen,{rapid:true,seed:0}),local1=newGame('koumei','volt',fen,{rapid:true,seed:1});
assert.ok(spellActions(local0,'bunraku').length>0);
assert.equal(spellActions(local1,'bunraku').length,0);
const a=net(cold),b=net(blessed);
assert.deepEqual(rollFor(b).dice,[6,6,6],'network tape must determine actual committed roll');
assert.deepEqual(rollFor(a).dice,[1,1,1]);
assert.deepEqual(projectPublic(a),projectPublic(b));
assert.deepEqual(privateIntents(a),privateIntents(b));
assert.equal(privateIntents(b).filter(x=>x.spellId==='bunraku').length,0,'empty blessed-only anchors cannot be published');
const attempt={seat:'w',actionId:'probeNet01',expectedSeq:0,intent:{kind:'spell',spellId:'bunraku',from:'d4',to:'d4'}};
const before=encodeCanonical(b);
assert.deepEqual(await applyIntent(a,attempt),{ok:false,code:'ILLEGAL_ACTION'});
assert.deepEqual(await applyIntent(b,attempt),{ok:false,code:'ILLEGAL_ACTION'});
assert.equal(playSpell(b,'bunraku','d4','d4'),false,'internal path must reject same blind-illegal anchor');
assert.equal(encodeCanonical(b),before,'failed requests must never consume dice');
const valid=privateIntents(b).find(x=>x.spellId==='omikuji');assert.ok(valid);
const commit=await applyIntent(b,{...attempt,actionId:'validNet01',intent:valid});assert.ok(commit.ok,commit.code);
assert.equal(commit.state.rollIndex,1);assert.deepEqual(projectPublic(commit.state).log[0].dice,[6,6,6]);
assert.equal(encodeCanonical(b),before,'input state must be unmodified');
assert.equal(encodeCanonical(decodeCanonical(encodeCanonical(commit.state))),encodeCanonical(commit.state));
assert.equal(await stateDigest(await replayJournal(before,[commit.entry])),await stateDigest(commit.state));
const secret=JSON.stringify([projectPublic(commit.state),commit.entry.visible,commit.entry.changes]);for(const token of ['privateRollsV1','rngSeed','rollIndex','rewardSeed','seen','4275878588'])assert.ok(!secret.includes(token),token);
// Known terminal oracle: frozen own pawn cannot move, white K is stalemated; only a blessed empty Bunraku exists offline.
const stalemate='8/8/8/8/8/2k4P/2q5/K7 w - - 0 1';
function freeze(g){g.frozen[g.ids.h3]={color:'w',until:1};g.slots.w.kumihimo.remaining=0;g.slots.w.omikuji.remaining=0;g.seen=new Map([[privateRepetitionKey(g),1]]);return g;}
const oldMate0=freeze(newGame('koumei','volt',stalemate,{rapid:true,seed:0})),oldMate1=freeze(newGame('koumei','volt',stalemate,{rapid:true,seed:1}));assert.equal(normalMoves(oldMate0).length,0);assert.equal(outcome(oldMate0),null);assert.equal(outcome(oldMate1)?.type,'draw');
const ma=freeze(net(cold,stalemate)),mb=freeze(net(blessed,stalemate));assert.deepEqual(outcome(ma),outcome(mb));assert.equal(outcome(mb)?.type,'draw');assert.deepEqual(privateIntents(ma),[]);assert.deepEqual(privateIntents(mb),[]);
// Corrupt/fabricated network tapes must fail closed (legacy states have no added field).
const malformed=net(blessed);malformed.privateRollsV1.pop();assert.throws(()=>encodeCanonical(malformed),/privateRollsV1/);
const noK=newGame('mag','volt',undefined,{seed:1,privateRollsV1:cold});assert.throws(()=>encodeCanonical(noK),/privateRollsV1/);
console.log('PASS Koumei private tape, blind legal set, rejected probe, commit, deterministic replay and terminal non-oracle');
// A ground-truth king-safety divergence: low freezes d4, mid/blessed force d4-d5
// uncovering h8 bishop's diagonal to white a1. Neither hidden result may alter
// advertised legality or rejection behavior in private mode.
const pinned='7b/7k/8/8/3p4/8/3R4/K7 w - - 0 1';
assert.equal(spellActions(newGame('koumei','volt',pinned,{rapid:true,seed:9}),'bunraku','d4').length,1);
assert.equal(spellActions(newGame('koumei','volt',pinned,{rapid:true,seed:1}),'bunraku','d4').length,0);
const pinA=net(cold,pinned),pinB=net(blessed,pinned);
assert.deepEqual(privateIntents(pinA),privateIntents(pinB));
for(const g of [pinA,pinB]){assert.ok(!privateIntents(g).some(i=>i.spellId==='bunraku'&&i.from==='d4'));assert.equal((await applyIntent(g,attempt)).code,'ILLEGAL_ACTION');}
// All three classes actually resolve for an unconditional target: no reduction
// of effect power or consumption when the target is valid under every roll.
const safeFen='7k/8/8/8/3p4/8/3R4/K7 w - - 0 1';
for(const [dice,landing] of [[[1,1,1],'d4'],[[3,3,3],'d5'],[[6,6,6],'d5']]){const g=net(mk(dice),safeFen);assert.ok(privateIntents(g).some(i=>i.spellId==='bunraku'&&i.from==='d4'));const chosen=await applyIntent(g,attempt);assert.ok(chosen.ok,chosen.code);assert.equal(chosen.state.ids[landing],'b:d4');assert.deepEqual(chosen.state.log[0].dice,dice);assert.equal(chosen.state.slots.w.bunraku.remaining,0);assert.equal(chosen.state.team.w.decrees.length,dice[0]===6?1:0);}
// Enumerate all 216 actual dice triples against a narrowed source for each
// spell, all reward remainders for blessed branches. Compute independent
// intersections from actual descriptors, not from blindRollCases itself.
const {legalSpellAnchors}=await import('../public/echiquier/engine.mjs');
for(const [id,from,board] of [['kumihimo','f4',safeFen],['omikuji','d2',safeFen],['bunraku','d4',safeFen],['bunraku','d4',pinned]]){
 let intersection=null;const blind=net(cold,board);const keys=xs=>xs.map(a=>a.from+':'+a.to).sort();
 for(let x=1;x<=6;x++)for(let y=1;y<=6;y++)for(let z=1;z<=6;z++)for(const r of x+y+z>=14||[x,y,z].filter(n=>n===6).length>=2?[0,1,2]:[0]){
  const g=net(mk([x,y,z],r,'center'),board),actual=new Set(keys(spellActions(g,id,from)));intersection=intersection===null?actual:new Set([...intersection].filter(k=>actual.has(k)));
 }
 assert.deepEqual(keys(legalSpellAnchors(blind,id,from)),[...intersection].sort(),id+' exhaustive roll-class intersection');
}
const bad=net(cold);bad.privateRollsV1[0].dice=[1,1,7];assert.throws(()=>encodeCanonical(bad),/privateRollsV1/);
const wrongLog=decodeCanonical(encodeCanonical(commit.state));wrongLog.privateRollsV1[0].dice=[1,1,1];assert.throws(()=>encodeCanonical(wrongLog),/committed dice/);
const {newPrivateGame,decodePrivateNetwork}=await import('../server/private-rng.mjs');
assert.throws(()=>decodePrivateNetwork(encodeCanonical(local0)),/Legacy Koumei/);
const ordinary=newPrivateGame('mag','volt');assert.equal(encodeCanonical(ordinary),encodeCanonical(newGame('mag','volt',undefined,{seed:ordinary.rngSeed,kitLevels:{w:3,b:3}})));
console.log('PASS exact 216-triple roll-class intersections per source (incl. blessed reward remainders), pinned-royal divergence, actual three outcomes, malformed tape and legacy factory');
