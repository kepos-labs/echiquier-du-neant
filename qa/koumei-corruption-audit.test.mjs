import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,privateRepetitionKey,playSpell,playMove,spellActions,outcome} from '../public/echiquier/engine.mjs';
import {encodeCanonical,decodeCanonical,applyIntent,privateIntents,projectPublic,replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';
import {rollFor} from '../public/echiquier/wave8-actions.mjs';
import {decodePrivateNetwork} from '../server/private-rng.mjs';
const row=(dice,challenge='pawn',rewardSeed=1)=>({dice,challenge,rewardSeed});
const tape=(head,tail=row([3,3,3]))=>[head,...Array.from({length:5},()=>structuredClone(tail))];
const start=()=>newGame('koumei','volt','7k/8/8/8/4P3/8/8/K7 w - - 0 1',{rapid:true,seed:7,privateRollsV2:{w:tape(row([1,1,1])),b:[]}});
const cast=g=>{assert.ok(playSpell(g,'omikuji','e4','e4'));return g;};
function alterWithCurrentKey(g,mutate){const old=privateRepetitionKey(g),count=g.seen.get(old);assert.ok(count);mutate(g);const next=privateRepetitionKey(g);if(old!==next){g.seen.delete(old);assert.ok(!g.seen.has(next));g.seen.set(next,count);}return g;}
test('canonical V2 rejects missing/foreign real cast instead of reusing a committed seat roll',()=>{
 const authentic=cast(start());assert.ok(playMove(authentic,'h8','g8'));assert.deepEqual(rollFor(authentic).dice,[3,3,3]);
 const omitted=alterWithCurrentKey(decodeCanonical(encodeCanonical(authentic)),g=>{delete g.log[0].dice;g.rollIndex=0;});
 assert.deepEqual(rollFor(omitted).dice,[1,1,1],'forged omission reused previous roll if decoder admits it');
 assert.throws(()=>encodeCanonical(omitted),/privateRollsV2.*cast/);
 const foreign=decodeCanonical(encodeCanonical(authentic));foreign.log[0].id='speed';assert.throws(()=>encodeCanonical(foreign),/privateRollsV2.*cast/);
 const wrongCharge=alterWithCurrentKey(decodeCanonical(encodeCanonical(authentic)),g=>g.slots.w.omikuji.remaining++);assert.throws(()=>encodeCanonical(wrongCharge),/privateRollsV2.*cast/);
});
test('canonical V2 rejects altered active Omikuji commitment (reward, challenge ID or deadline)',()=>{
 const authentic=cast(start());assert.equal(authentic.team.w.challenge.rewardSeed,1);assert.equal(authentic.team.w.challenge.id,'pawn');assert.equal(authentic.team.w.challenge.until,5);
 for(const [key,value] of [['rewardSeed',2],['id','center'],['until',6]]){
  const changed=alterWithCurrentKey(decodeCanonical(encodeCanonical(authentic)),g=>g.team.w.challenge[key]=value);
  assert.throws(()=>encodeCanonical(changed),/privateRollsV2.*challenge/,key);
 }
});
test('genuine deferred challenge survives an opponent turn then completes; profile and replay remain separate',async()=>{
 const initial=start(),encoded=encodeCanonical(initial);let g=initial;const entries=[];
 for(const intent of [{kind:'spell',spellId:'omikuji',from:'e4',to:'e4'},{kind:'move',from:'h8',to:'g8'},{kind:'move',from:'e4',to:'e5'}]){const r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:g.log.length,actionId:'auditV2-'+g.log.length,intent});assert.ok(r.ok,r.code);g=r.state;entries.push(r.entry);}
 assert.deepEqual(g.team.w.decrees,['silk']);assert.equal(g.team.w.challenge,undefined);assert.equal(await stateDigest(await replayJournal(encoded,entries)),await stateDigest(g));
 const local=newGame('koumei','volt',undefined,{rapid:true,seed:7});assert.ok(!Object.hasOwn(local,'privateRollsV2'));assert.equal(encodeCanonical(decodeCanonical(encodeCanonical(local))),encodeCanonical(local));assert.throws(()=>decodePrivateNetwork(encodeCanonical(local)),/Legacy Koumei/);
 const mixed=start();mixed.privateRollsV1=Array.from({length:12},()=>row([1,1,1]));assert.throws(()=>encodeCanonical(mixed),/privateRollsV2/);
});
test('all twelve real casts in mirror consume distinct per-seat rows exactly, then remain playable',async()=>{
 const make=d=>Array.from({length:6},(_,i)=>row(d[i%d.length],['pawn','minor','center','check'][i%4],i));const tapes={w:make([[1,1,1],[6,6,2],[3,3,3]]),b:make([[6,6,6],[1,1,1],[2,3,4]])};
 let g=newGame('koumei','koumei',undefined,{rapid:true,seed:42,privateRollsV2:tapes}),initial=encodeCanonical(g);const entries=[],consumed={w:0,b:0};
 while(entries.length<70&&!outcome(g)&&g.rollIndex<12){const c=g.chess.turn(),opts=privateIntents(g);let i=['bunraku','omikuji','kumihimo'].flatMap(id=>opts.filter(x=>x.spellId===id))[0];if(!i){const all=opts.filter(x=>x.kind==='move');i=all.find(x=>x.from===(c==='w'?'e2':'e7')&&x.to===(c==='w'?'e4':'e5'))||all.find(x=>x.from===(c==='w'?'d2':'d7')&&x.to===(c==='w'?'d4':'d5'))||all.find(x=>g.chess.get(x.from)?.type==='p'&&g.chess.get(x.to)===undefined)||all[0];}assert.ok(i);
 const r=await applyIntent(g,{seat:c,expectedSeq:entries.length,actionId:'full'+entries.length,intent:i});assert.ok(r.ok,r.code);g=r.state;entries.push(r.entry);if(i.kind==='spell'){assert.deepEqual(g.log.at(-1).dice,tapes[c][consumed[c]].dice);consumed[c]++;}}
 assert.deepEqual(consumed,{w:6,b:6});assert.equal(entries.length,23);assert.equal(g.rollIndex,12);assert.equal(outcome(g),null);assert.ok(privateIntents(g).every(i=>i.kind==='move'));assert.ok(privateIntents(g).length);assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
});
