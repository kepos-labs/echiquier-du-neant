import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {applyIntent,encodeCanonical,decodeCanonical,replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';

const opts={rapid:true,seed:1};
const mirror=(camp,s)=>camp==='w'?s:s[0]+(9-Number(s[1]));
const move=(from,to)=>({kind:'move',from,to});
const spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
async function submit(g,i,entries){const result=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'r2-'+entries.length,intent:i});assert.ok(result.ok,JSON.stringify(i)+': '+result.code);entries.push(result.entry);return result.state;}
const legal=g=>[E.normalMoves(g).map(m=>JSON.stringify([m.from,m.to,m.promotion])).sort(),E.availableSpells(g).flatMap(s=>E.spellActions(g,s.id).map(a=>JSON.stringify([s.id,a.from,a.to]))).sort()];

for(const camp of ['w','b'])test(`${camp}: exhausted irreversible cooldown cannot hide a third equivalent position`,async()=>{
 const s=x=>mirror(camp,x),fen=camp==='w'?'7k/8/8/8/8/8/3PP3/KN6 w - - 0 1':'kn6/3pp3/8/8/8/8/8/7K b - - 0 1';
 let g=E.newGame('excalibur','excalibur',fen,opts);const initial=encodeCanonical(g),entries=[];
 g=await submit(g,spell('dash',s('e2'),s('e5')),entries);
 for(const a of [['h8','h7'],['b1','c3'],['h7','h8'],['c3','b1'],['h8','g8'],['b1','c3'],['g8','h8'],['c3','b1'],['h8','h7']])g=await submit(g,move(s(a[0]),s(a[1])),entries);
 g=await submit(g,spell('dash',s('d2'),s('d5')),entries);
 assert.equal(g.slots[camp].dash.remaining,0);assert.equal(g.slots[camp].dash.readyAt-g.turns[camp],4);
 const key=E.privateRepetitionKey(g),expectedLegal=legal(g);
 for(let i=0;i<2;i++){
  for(const a of [['h7','h8'],['b1','c3'],['h8','h7'],['c3','b1']])g=await submit(g,move(s(a[0]),s(a[1])),entries);
  assert.deepEqual(legal(g),expectedLegal,'same current options, no way to regain exhausted charge');
  assert.equal(E.privateRepetitionKey(g),key,'spent dash CD is mechanically inert');
  assert.equal(g.seen.get(key),i+2);
 }
 assert.match(E.outcome(g)?.reason??'',/Triple/);assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
});

for(const camp of ['w','b'])test(`${camp}: Octavia tempo phase is part of position equivalence, including future cooldown effects`,async()=>{
 const s=x=>mirror(camp,x),[w,b]=camp==='w'?['octavia','volt']:['volt','octavia'];
 const fen=camp==='w'?'4k3/8/8/8/8/8/8/K6R w - - 0 1':'k6r/8/8/8/8/8/8/4K3 b - - 0 1';
 let g=E.newGame(w,b,fen,opts);const initial=encodeCanonical(g),entries=[],key=E.privateRepetitionKey(g),originalLegal=legal(g);
 const cycle=[['h1','h2'],['e8','d8'],['h2','h3'],['d8','d7'],['h3','h1'],['d7','e8']];
 for(let i=1;i<=4;i++){
  for(const a of cycle)g=await submit(g,move(s(a[0]),s(a[1])),entries);
  assert.deepEqual(legal(g),originalLegal);
  if(i===1){
   // Two actual continuations from identical board and offered commands: only metronome phase differs.
   const first=decodeCanonical(initial),second=decodeCanonical(encodeCanonical(g));
   for(const branch of [first,second]){
    assert.ok(E.playSpell(branch,'mallet',s('b2')));assert.ok(E.playMove(branch,s('e8'),s('d8')));assert.ok(E.playSpell(branch,'resonator',s('b2'),s('b4')));
   }
   assert.equal(first.slots[camp].mallet.readyAt-first.turns[camp],2,'weak beat does not reduce other cooldown');
   assert.equal(second.slots[camp].mallet.readyAt-second.turns[camp],1,'strong beat reduces the other cooldown');
   assert.notEqual(E.privateRepetitionKey(g),key,'different future transitions cannot share repetition key');
  }else if(i%2===0)assert.equal(E.privateRepetitionKey(g),key,'same parity and actual options');
  if(i<4)assert.equal(E.outcome(g),null,'must not draw on mixed-phase occurrence');
 }
 assert.equal(g.seen.get(key),3);assert.match(E.outcome(g)?.reason??'',/Triple/);assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
});

test('remaining zero with a genuine recharge or free-use route retains its relevant clock',()=>{
 const recharge=['well','lightverse','darkverse','sketch','coil','condemn','ophidian','fan','artillery','fireball'];
 for(const id of recharge){const frame=Object.keys(E.FRAMES).find(k=>E.FRAMES[k].spells.some(s=>s.id===id));assert.ok(frame,id);const a=E.newGame(frame,'volt',undefined,opts),b=E.newGame(frame,'volt',undefined,opts);a.slots.w[id].remaining=b.slots.w[id].remaining=0;a.slots.w[id].readyAt=1;assert.notEqual(E.privateRepetitionKey(a),E.privateRepetitionKey(b),frame+': '+id);}
 const a=E.newGame('protea','volt',undefined,opts),b=E.newGame('protea','volt',undefined,opts);a.slots.w.fan.remaining=b.slots.w.fan.remaining=0;a.team.w.cadenceReady=b.team.w.cadenceReady=true;a.slots.w.fan.readyAt=1;
 assert.equal(E.spellActions(a,'fan').length,0);assert.ok(E.spellActions(b,'fan').length>0,'free exhausted slot is usable when CD reaches zero');
});
