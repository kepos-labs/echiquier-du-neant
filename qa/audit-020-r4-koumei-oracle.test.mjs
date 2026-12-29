import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FRAMES,newGame,spellActions,playSpell} from '../public/echiquier/engine.mjs';
import {rollFor} from '../public/echiquier/wave8-actions.mjs';
import {applyIntent,encodeCanonical,replayJournal,projectPublic,privateIntents} from '../public/echiquier/match-codec.mjs';
// Enumerated sorted triples, independent of production's >=14 / count-six formula.
// Includes 166, which is the only blessed sum below 14.
const blessedTriples=new Set(['166','266','356','366','446','455','456','466','555','556','566','666']);
const classify=dice=>{
 const sorted=[...dice].sort(),blessed=blessedTriples.has(sorted.join('')),bad=sorted[1]===1;
 const sum=dice[0]+dice[1]+dice[2];return {sum,blessed,bad,mode:blessed?'barrage':sum<9?'slow':'stasis'};
};
const all=[];for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)for(let c=1;c<=6;c++)all.push([a,b,c]);
const row=(dice,challenge='pawn',rewardSeed=1)=>({dice,challenge,rewardSeed});
test('all 216 ordered faces: exact classes and bad-omen counts in both private tape formats',()=>{
 const counts={slow:0,stasis:0,barrage:0,bad:0};
 for(const dice of all){
  const wanted=classify(dice);counts[wanted.mode]++;counts.bad+=Number(wanted.bad);
  for(const seat of ['w','b']){
   const tape=[row(dice)];for(const g of [{chess:{turn:()=>seat},log:[],privateRollsV2:{[seat]:tape}},{rollIndex:0,privateRollsV1:tape}]){
    const before=JSON.stringify(g),actual=rollFor(g);
    assert.deepEqual(actual,{dice,sum:wanted.sum,blessed:wanted.blessed,bad:wanted.bad,challenge:'pawn',rewardSeed:1});
    actual.dice.reverse();assert.equal(JSON.stringify(g),before,'query and returned copy must not mutate committed tape');
   }
  }
 }
 assert.deepEqual(counts,{slow:56,stasis:122,barrage:38,bad:16});
});
test('published French passif and Kumihimo use a real Unicode greater-than-or-equal sign',()=>{
 for(const [text,pattern] of [[FRAMES.koumei.desc,/total\s+(.)14/u],[FRAMES.koumei.spells.find(x=>x.id==='kumihimo').desc,/somme\s+(.)14/u]]){
  const actual=text.match(pattern)?.[1];assert.equal(actual?.codePointAt(0),0x2265,'U+2265, not ASCII equals or lossy terminal display');
 }
});
const boundary=[[1,1,1],[1,1,6],[1,2,6],[4,4,5],[1,6,6],[3,5,6],[5,5,5],[5,5,6],[6,6,6]];
const seedByRoll=new Map();const needed=new Set(boundary.map(d=>d.join()));
for(let seed=0;seed<20000&&seedByRoll.size<needed.size;seed++){
 const r=rollFor({rngSeed:seed,rollIndex:0});if(needed.has(r.dice.join())&&!seedByRoll.has(r.dice.join()))seedByRoll.set(r.dice.join(),seed);
}
assert.equal(seedByRoll.size,needed.size);
const board='7k/8/8/8/r7/8/4P3/4K3';
const mirrored=board.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
const fen=c=>(c==='w'?board:mirrored)+' '+c+' - - 0 1';
const sq=(c,s)=>c==='w'?s:s[0]+(9-Number(s[1]));
const tape=(dice,future=[2,2,2])=>[row(dice),...Array.from({length:5},()=>row(future,'minor',2))];
const forbidden=['privateRollsV1','privateRollsV2','rngSeed','rollIndex','rewardSeed','seen'];
for(const dice of boundary)for(const c of ['w','b'])test('boundary '+dice.join('-')+' '+c+' actual local and private Kumihimo',async()=>{
 const expected=classify(dice),enemy=c==='w'?'b':'w',w=c==='w'?'koumei':'volt',b=c==='b'?'koumei':'volt';
 const local=newGame(w,b,fen(c),{rapid:true,seed:seedByRoll.get(dice.join())});
 const g=newGame(w,b,fen(c),{rapid:true,seed:9,privateRollsV2:{[c]:tape(dice),[enemy]:[]}});
 const alternate=newGame(w,b,fen(c),{rapid:true,seed:9,privateRollsV2:{[c]:tape(dice,[6,6,6]),[enemy]:[]}});
 assert.deepEqual(rollFor(local).dice,dice);assert.deepEqual(rollFor(g).dice,dice);
 assert.deepEqual(projectPublic(g),projectPublic(alternate));assert.deepEqual(privateIntents(g),privateIntents(alternate));
 const initial=encodeCanonical(g),intent={kind:'spell',spellId:'kumihimo',from:sq(c,'c4'),to:sq(c,'c6')};
 assert.equal(g.log.length,0);assert.ok(spellActions(g,intent.spellId,intent.from).some(a=>a.to===intent.to));assert.equal(encodeCanonical(g),initial);
 const invalid=await applyIntent(g,{seat:c,expectedSeq:0,actionId:'bad-'+dice.join('-'),intent:{...intent,to:sq(c,'d5')}});
 assert.equal(invalid.ok,false);assert.equal(encodeCanonical(g),initial);assert.deepEqual(rollFor(g).dice,dice);
 const r=await applyIntent(g,{seat:c,expectedSeq:0,actionId:'good-'+dice.join('-'),intent});assert.ok(r.ok,r.code);
 assert.ok(playSpell(local,intent.spellId,intent.from,intent.to));
 for(const state of [local,r.state]){
  assert.equal(state.rollIndex,1);assert.deepEqual(state.log[0].dice,dice);
  for(const s of ['c4','c5','c6'])assert.equal(state.terrain[sq(c,s)].mode,expected.mode);
  assert.equal(state.slots[c].kumihimo.readyAt,4+Number(expected.bad));
 }
 assert.equal(encodeCanonical(g),initial);
 assert.equal(encodeCanonical(await replayJournal(initial,[r.entry])),encodeCanonical(r.state));
 assert.deepEqual(r.entry.visible.dice,dice);assert.deepEqual(projectPublic(r.state).log.at(-1).dice,dice);
 const publicJson=JSON.stringify([projectPublic(r.state),r.entry.visible,r.entry.changes]);
 for(const secret of forbidden)assert.ok(!publicJson.includes(secret),secret);
});
