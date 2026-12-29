import assert from 'node:assert/strict';
import {newGame,spellActions,outcome,normalMoves,privateRepetitionKey} from '../public/echiquier/engine.mjs';
import {applyIntent,privateIntents,projectPublic,encodeCanonical,decodeCanonical,replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';
import {rollFor} from '../public/echiquier/wave8-actions.mjs';
const row=(dice,challenge='pawn',rewardSeed=1)=>({dice,challenge,rewardSeed});
const tape=(head,tail=row([3,3,3]))=>[head,...Array.from({length:5},()=>structuredClone(tail))];
const cold=row([1,1,1]),blessed=row([6,6,2]),mid=row([3,3,3]);
const g2=(w,b,fen,wTape,bTape)=>newGame(w,b,fen,{rapid:true,seed:7,privateRollsV2:{w:wTape,b:bTape}});
const h29='r7/8/8/8/8/8/2k5/K7 w - - 0 1';
const local=newGame('koumei','volt',h29,{rapid:true,seed:7});
assert.deepEqual(rollFor(local).dice,[6,6,2]);assert.equal(spellActions(local,'kumihimo').length,36);assert.equal(normalMoves(local).length,0);assert.equal(outcome(local),null);
const a=g2('koumei','volt',h29,tape(blessed,cold),[]),aFuture=g2('koumei','volt',h29,tape(blessed,mid),[]),aLow=g2('koumei','volt',h29,tape(cold),[]);
assert.ok(Object.hasOwn(a,'privateRollsV2'),'engaged V2 tape stored before generating options');
assert.deepEqual(rollFor(a).dice,[6,6,2]);assert.equal(outcome(a),null);assert.equal(privateIntents(a).filter(i=>i.spellId==='kumihimo').length,36,'H29 legal defence preserved');
assert.deepEqual(privateIntents(a),privateIntents(aFuture));assert.deepEqual(projectPublic(a),projectPublic(aFuture));assert.deepEqual(outcome(a),outcome(aFuture));
assert.equal(outcome(aLow)?.type,'win');assert.equal(outcome(aLow)?.winner,'b');assert.deepEqual(privateIntents(aLow),[]); // allowed current-roll inference only
const aStart=encodeCanonical(a),defence=privateIntents(a).find(i=>i.spellId==='kumihimo');
const apply=(g,intent,actionId='action'+g.log.length)=>applyIntent(g,{seat:g.chess.turn(),actionId,expectedSeq:g.log.length,intent});
const result=await apply(a,defence);assert.ok(result.ok,result.code);assert.deepEqual(result.state.log[0].dice,[6,6,2]);assert.equal(result.state.rollIndex,1);assert.equal(encodeCanonical(a),aStart);assert.equal(await stateDigest(await replayJournal(aStart,[result.entry])),await stateDigest(result.state));
const pinned='7b/7k/8/8/3p4/8/3R4/K7 w - - 0 1';
const pinA=g2('koumei','volt',pinned,tape(cold),[]),pinB=g2('koumei','volt',pinned,tape(blessed),[]),pin={kind:'spell',spellId:'bunraku',from:'d4',to:'d4'};
assert.ok(privateIntents(pinA).some(i=>i.spellId==='bunraku'&&i.from==='d4'));assert.ok(!privateIntents(pinB).some(i=>i.spellId==='bunraku'&&i.from==='d4'));
const rejectedBefore=encodeCanonical(pinB);assert.equal((await apply(pinB,pin)).code,'ILLEGAL_ACTION');assert.equal(encodeCanonical(pinB),rejectedBefore);assert.deepEqual(rollFor(pinB).dice,[6,6,2]);assert.ok((await apply(pinA,pin)).ok);
// Both seats cannot inspect the next roll of the other seat simply by observing their own options.
let mirror=g2('koumei','koumei',undefined,tape(cold,mid),tape(blessed,cold));let mirrorAlt=g2('koumei','koumei',undefined,tape(cold,blessed),tape(blessed,mid));
assert.deepEqual(privateIntents(mirror),privateIntents(mirrorAlt));assert.deepEqual(projectPublic(mirror),projectPublic(mirrorAlt));
let m=await apply(mirror,{kind:'move',from:'e2',to:'e4'});assert.ok(m.ok);mirror=m.state;assert.deepEqual(rollFor(mirror).dice,[6,6,2]);let mm=await apply(mirrorAlt,{kind:'move',from:'e2',to:'e4'});assert.ok(mm.ok);mirrorAlt=mm.state;
// While black acts, changing white's unseen second roll or black's future roll gives same options.
assert.deepEqual(privateIntents(mirror),privateIntents(mirrorAlt));assert.deepEqual(projectPublic(mirror),projectPublic(mirrorAlt));
const blackSpell=privateIntents(mirror).find(i=>i.spellId==='omikuji');m=await apply(mirror,blackSpell);assert.ok(m.ok);mirror=m.state;mm=await apply(mirrorAlt,blackSpell);assert.ok(mm.ok);mirrorAlt=mm.state;
assert.deepEqual(mirror.log[1].dice,[6,6,2]);assert.deepEqual(rollFor(mirror).dice,[1,1,1],'white turn retained its first roll despite black power and white normal move');assert.deepEqual(privateIntents(mirror),privateIntents(mirrorAlt));
const whiteSpell=privateIntents(mirror).find(i=>i.spellId==='omikuji');m=await apply(mirror,whiteSpell);assert.ok(m.ok);mirror=m.state;assert.deepEqual(mirror.log[2].dice,[1,1,1]);assert.deepEqual(rollFor(mirror).dice,[1,1,1],'black second roll not shifted by white cast');
const normalBlack=privateIntents(mirror).find(i=>i.kind==='move');m=await apply(mirror,normalBlack);assert.ok(m.ok);mirror=m.state;assert.deepEqual(rollFor(mirror).dice,[3,3,3],'white next roll consumed only by own power');
// Deferred decree seed is private; same challenge/counter/current dice, both legal sets and projection stay identical until successful classic action.
const cf='7k/8/8/8/4P3/8/8/K7 w - - 0 1';
let c1=g2('koumei','volt',cf,tape(row([1,1,1],'pawn',1)),[]),c2=g2('koumei','volt',cf,tape(row([1,1,1],'pawn',2)),[]);
const spell={kind:'spell',spellId:'omikuji',from:'e4',to:'e4'};
for(const intent of [spell,{kind:'move',from:'h8',to:'g8'}]){const r1=await apply(c1,intent),r2=await apply(c2,intent);assert.ok(r1.ok,r1.code);assert.ok(r2.ok,r2.code);c1=r1.state;c2=r2.state;assert.deepEqual(projectPublic(c1),projectPublic(c2));assert.deepEqual(privateIntents(c1),privateIntents(c2));}
const advance={kind:'move',from:'e4',to:'e5'};const r1=await apply(c1,advance),r2=await apply(c2,advance);assert.ok(r1.ok,r1.code);assert.ok(r2.ok,r2.code);assert.deepEqual(r1.state.team.w.decrees,['silk']);assert.deepEqual(r2.state.team.w.decrees,['aegis']);assert.equal(r1.state.rollIndex,1);assert.equal(r2.state.rollIndex,1);
const raw=JSON.stringify([projectPublic(r1.state),r1.entry.visible,r1.entry.changes]);for(const secret of ['privateRollsV2','privateRollsV1','rngSeed','rollIndex','rewardSeed','seen'])assert.ok(!raw.includes(secret),secret);
const wrong=decodeCanonical(encodeCanonical(mirror));wrong.privateRollsV2.b[0].dice=[1,1,1];assert.throws(()=>encodeCanonical(wrong),/committed dice/);
const missing=g2('koumei','volt',undefined,tape(cold),[]);missing.privateRollsV2.w.pop();assert.throws(()=>encodeCanonical(missing),/privateRollsV2/);
const extraneous=g2('koumei','volt',undefined,tape(cold),tape(mid));assert.throws(()=>encodeCanonical(extraneous),/privateRollsV2/);
console.log('PASS H29 defence and current-terminal parity, future independence, seat-separated counters, classical/rejection invariance, deferred challenge/reward isolation, replay and strict snapshot');
