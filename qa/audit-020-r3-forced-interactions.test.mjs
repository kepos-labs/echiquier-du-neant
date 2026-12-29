import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {actionPreview} from '../public/echiquier/presentation.mjs';
import {encodeCanonical,applyIntent,replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';

const mirror=s=>s.replace(/[a-h][1-8]/g,x=>x[0]+(9-Number(x[1])));
const flipFen=fen=>{const [board,turn,...rest]=fen.split(' ');return [board.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()),turn==='w'?'b':'w',...rest].join(' ')};
const spell=(id,from,to=from)=>({kind:'spell',spellId:id,from,to});
const move=(from,to)=>({kind:'move',from,to});
async function play(g,intents,expected){
 const initial=encodeCanonical(g),entries=[];
 for(const raw of intents){
  const before=encodeCanonical(g),r=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'interaction-'+entries.length,intent:raw});
  assert.ok(r.ok,JSON.stringify(raw)+' '+r.code);assert.equal(encodeCanonical(g),before);
  g=r.state;entries.push(r.entry);
 }
 expected(g);assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
 return g;
}
for(const c of ['w','b'])for(const kind of ['ice','portal'])for(const adjacent of [false,true])test('Styanax Phalange is computed at actual entry, never counts the pawn itself: '+c+' / '+kind+' / '+adjacent,async()=>{
 const s=x=>c==='w'?x:mirror(x),enemyFrame=kind==='ice'?'frost':'nova';
 // d2 is adjacent before the voluntary move but not adjacent at its destination;
 // d3 is adjacent at destination only and should protect the pawn.
 const fen=adjacent?'7k/8/8/8/8/3P4/4P3/K7 b - - 0 1':'7k/8/8/8/8/8/3PP3/K7 b - - 0 1';
 const g=E.newGame(c==='w'?'styanax':enemyFrame,c==='w'?enemyFrame:'styanax',c==='w'?fen:flipFen(fen),{rapid:true,seed:123});
 const terrain=kind==='ice'?spell('freeze',s('e3')):spell('wormhole',s('e3'),s('g5'));
 const destination=adjacent?'e3':kind==='ice'?'e4':'g5';
 await play(g,[terrain,move(s('e2'),s('e3'))],g2=>{assert.equal(g2.chess.get(s(destination))?.color,c,'arrival determined by actual adjacent allied pawn');assert.equal(g2.ids[s(destination)],c+':'+s('e2'));});
});
for(const color of ['w','b'])test('Follie may stop on Frost ice if its automatic slide is blocked by a live Ballon reservation / '+color,async()=>{
 const s=x=>color==='w'?x:mirror(x),fen='7k/8/8/8/3p4/8/3R4/K7 w - - 0 1';
 const g=E.newGame(color==='w'?'follie':'frost',color==='w'?'frost':'follie',color==='w'?fen:flipFen(fen),{rapid:true,seed:123});
 await play(g,[spell('sketch','mode:spring',s('e4')),spell('freeze',s('d3')),spell('pleinair',s('d4')),move(s('h8'),s('g8')),move(s('d2'),s('d3'))],g2=>{
  assert.equal(g2.chess.get(s('d3'))?.type,'r');
  assert.equal(g2.chess.get(s('d3'))?.color,color);
  assert.equal(g2.chess.get(s('d4')),undefined);
  assert.ok(Object.values(g2.offboard).some(x=>x.square===s('d4')));
 });
});
for(const [frame,id,from,to,allowedFrom,allowedTo] of [
 ['frost','freeze','d4','d4','c4','c4'],
 ['frost','globe','d5','d5','b5','b5'],
 ['ember','fireball','d4','d4','c4','c4'],
 ['nova','wormhole','d4','h4','c4','h4'],
 ['nova','wormhole','h4','d4','c4','h4'],
 ['nova','antimatter','e5','d4','e5','f5'],
])test(frame+' '+id+' cannot place explicitly nonreserved terrain on a live Ballon reservation',async()=>{
 const initial=E.newGame('follie',frame,'7k/8/8/1p1pr3/3p4/8/3R4/K7 w - - 0 1',{rapid:true,seed:123});
 const g=await play(initial,[spell('sketch','mode:spring','e4'),move('h8','g8'),spell('pleinair','d4')],g2=>assert.ok(Object.values(g2.offboard).some(x=>x.square==='d4')));
 const before=encodeCanonical(g);
 assert.ok(E.spellActions(g,id,allowedFrom).some(a=>a.to===allowedTo),'unreserved alternative remains available');
 assert.ok(!E.spellActions(g,id,from).some(a=>a.to===to),'Codex forbids reserved square');
 const r=await applyIntent(g,{seat:'b',expectedSeq:g.log.length,actionId:'reserved-reject',intent:spell(id,from,to)});
 assert.equal(r.ok,false);assert.equal(encodeCanonical(g),before);
});
test('synthetic valid overlapping Portal and Ballon state: inaccessible exit leaves mover at entry',()=>{
 const g=E.newGame('follie','nova','7k/8/8/8/8/8/3R4/K7 w - - 0 1',{rapid:true,seed:123});
 const id='b:e4';g.offboard[id]={id,owner:'w',type:'balloon',square:'e4',p:{color:'b',type:'p'},fx:{},until:4};
 g.terrain.d3={kind:'portal',owner:'b',until:4,exit:'e4'};
 g.terrain.e4={kind:'portal',owner:'b',until:4,exit:'d3'};
 g.seen.clear();g.seen.set(E.privateRepetitionKey(g),1);assert.ok(encodeCanonical(g));
 const option=E.normalMoves(g,'d2').find(m=>m.to==='d3');assert.ok(option,'blocked linked exit is not refusal of entry');
 const p=actionPreview(g,option);assert.ok(p.markers.some(m=>m.kind==='arrival'&&m.square==='d3'));
 assert.ok(E.playMove(g,'d2','d3'));assert.equal(g.chess.get('d3')?.type,'r');assert.equal(g.chess.get('e4'),undefined);assert.ok(g.offboard[id]);
});
