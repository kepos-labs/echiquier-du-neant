import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as E from '../public/echiquier/engine.mjs';
import {Chess} from '../public/echiquier/chess.mjs';
import {encodeCanonical, decodeCanonical, stateDigest, applyIntent, replayJournal} from '../public/echiquier/match-codec.mjs';

// Expected positions and clocks are handwritten. Repetition compares the actual legal
// choices as well as key identity so that a different right cannot be erased by the fix.
const options={rapid:true,seed:1};
const normalIntents=g=>E.normalMoves(g).map(m=>[m.from,m.to,m.promotion??'']).map(x=>JSON.stringify(x)).sort();
const spellIntents=g=>E.availableSpells(g).flatMap(sp=>E.spellActions(g,sp.id).map(a=>[sp.id,a.from,a.to])).map(x=>JSON.stringify(x)).sort();
const halfmove=g=>Number(g.chess.fen().split(' ')[4]);
const ranks=(side,s)=>side==='w'?s:s[0]+(9-Number(s[1]));
const move=(from,to)=>({kind:'move',from,to});
const spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
async function submit(g,intent,entries,prefix){
 const result=await applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:prefix+'-'+entries.length,intent});
 assert.ok(result.ok,`${JSON.stringify(intent)}: ${result.code??'unknown'}`);
 entries.push(result.entry);
 assert.deepEqual(E.snapshot(decodeCanonical(encodeCanonical(result.state))),E.snapshot(result.state),'canonical round trip');
 return result.state;
}
for(const side of ['w','b']){
 const s=x=>ranks(side,x);
 const fen=side==='w'?'4k3/8/8/8/8/8/8/4K2R w - - 0 1':'4k2r/8/8/8/8/8/8/4K3 b - - 0 1';
 test(`${side}: moving an uncastlable king/rook and returning does not hide third equivalent position`,async()=>{
  let g=E.newGame('excalibur','excalibur',fen,options);
  const initial=encodeCanonical(g),entries=[],first=E.privateRepetitionKey(g),expectedMoves=normalIntents(g),expectedSpells=spellIntents(g);
  for(let i=0;i<2;i++){
   for(const [a,b] of [['h1','h2'],['e8','e7'],['h2','h1'],['e7','e8']])g=await submit(g,move(s(a),s(b)),entries,`cycle-${side}`);
   assert.deepEqual(normalIntents(g),expectedMoves,'same normal actions');
   assert.deepEqual(spellIntents(g),expectedSpells,'same powers');
   assert.equal(E.privateRepetitionKey(g),first,'inert historical flag cannot split equivalent positions');
   assert.equal(g.seen.get(first),i+2);
   if(!i)assert.equal(E.outcome(g),null);
  }
  assert.match(E.outcome(g)?.reason??'',/Triple/);
  assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
 });
 test(`${side}: genuine castling and initial pawn double-step possibilities remain distinguished`,()=>{
  const right=side==='w'?'K':'k';
  const castle=E.newGame('volt','volt',fen.replace(' - - ',' '+right+' - '),options);
  const first=E.privateRepetitionKey(castle);
  assert.ok(E.normalMoves(castle,s('e1')).some(m=>m.flags.includes('k')));
  for(const [a,b] of [['h1','h2'],['e8','e7'],['h2','h1'],['e7','e8']])assert.ok(E.playMove(castle,s(a),s(b)));
  assert.notEqual(E.privateRepetitionKey(castle),first,'lost right remains distinguishable');
  assert.ok(!E.normalMoves(castle,s('e1')).some(m=>m.flags.includes('k')));
  const pawnFen=side==='w'?'4k3/8/8/8/8/8/4P3/4K3 w - - 0 1':'4k3/4p3/8/8/8/8/8/4K3 b - - 0 1';
  const pawn=E.newGame('excalibur','excalibur',pawnFen,options),fresh=E.privateRepetitionKey(pawn),origin=s('e2'),double=s('e4');
  assert.ok(E.normalMoves(pawn,origin).some(m=>m.to===double));
  pawn.fx[pawn.ids[origin]]={hasMoved:true};
  assert.notEqual(E.privateRepetitionKey(pawn),fresh);
  assert.ok(!E.normalMoves(pawn,origin).some(m=>m.to===double));
 });
 test(`${side}: actual free pawn movement resets the fifty-move clock without consuming the turn`,async()=>{
  const [w,b]=side==='w'?['chroma','excalibur']:['excalibur','chroma'];
  const fen=side==='w'?'4k3/8/8/r7/4P3/8/8/4K3 w - - 96 1':'4k3/8/8/4p3/R7/8/8/4K3 b - - 96 1';
  let g=E.newGame(w,b,fen,options);const initial=encodeCanonical(g),entries=[];
  g=await submit(g,spell('thorns',s('e4')),entries,`clock-${side}`);assert.equal(halfmove(g),97);
  g=await submit(g,move(s('a5'),s('a4')),entries,`clock-${side}`);assert.equal(halfmove(g),98);
  const turn=g.ply,personal={...g.turns},fullmove=g.chess.fen().split(' ')[5];
  g=await submit(g,spell('thornstep',s('e4'),s('e5')),entries,`clock-${side}`);
  assert.equal(g.chess.get(s('e5'))?.type,'p');assert.equal(g.chess.turn(),side);assert.equal(g.ply,turn);assert.deepEqual(g.turns,personal);assert.equal(g.chess.fen().split(' ')[5],fullmove);
  assert.equal(halfmove(g),0,'actual pawn movement is irreversible even when free');
  g=await submit(g,move(s('e1'),s('f1')),entries,`clock-${side}`);assert.equal(halfmove(g),1);
  g=await submit(g,move(s('e8'),s('f8')),entries,`clock-${side}`);assert.equal(halfmove(g),2);
  assert.equal(E.outcome(g),null,'no premature automatic draw');
  assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
 });
 test(`${side}: free non-pawn movement preserves the clock exactly`,()=>{
  const [w,b]=side==='w'?['chroma','excalibur']:['excalibur','chroma'];
  const fen=side==='w'?'4k3/8/8/r7/4N3/8/8/4K3 w - - 96 1':'4k3/8/8/4n3/R7/8/8/4K3 b - - 96 1';
  const g=E.newGame(w,b,fen,options);
  assert.ok(E.playSpell(g,'thorns',s('e4')));assert.ok(E.playMove(g,s('a5'),s('a4')));
  assert.ok(E.playSpell(g,'thornstep',s('e4'),s('e5')));assert.equal(halfmove(g),98);
 });
}
for(const side of ['w','b']){
 const s=x=>ranks(side,x);
 test(`${side}: breaking a promoted queen's shield on an ordinary square never offers promotions`,async()=>{
  const [w,b]=side==='w'?['excalibur','rhino']:['rhino','excalibur'];
  const fen=side==='w'?'7k/8/8/8/3P4/8/K3p3/8 b - - 0 1':'8/k3P3/8/3p4/8/8/8/7K w - - 0 1';
  let g=E.newGame(w,b,fen,options);const initial=encodeCanonical(g),entries=[];
  const promotedId=g.ids[s('e2')],pawnId=g.ids[s('d4')];
  for(const a of [spell('ironskin',s('e2')),move(s('a2'),s('a3')),{...move(s('e2'),s('e1')),promotion:'q'},move(s('a3'),s('b3')),move(s('e1'),s('e5'))])g=await submit(g,a,entries,`shield-${side}`);
  assert.equal(g.chess.get(s('e5'))?.type,'q');assert.equal(g.ids[s('e5')],promotedId);assert.equal(g.fx[promotedId].shield,true);
  const actions=E.normalMoves(g,s('d4')).filter(m=>m.to===s('e5'));
  assert.deepEqual(actions.map(m=>m.promotion),[undefined],'a shield bounce is one attempted capture, not four promotions');
  assert.equal(actions[0].action.captureResolution,'shield');
  g=await submit(g,move(s('d4'),s('e5')),entries,`shield-${side}`);
  assert.equal(g.ids[s('d4')],pawnId);assert.equal(g.ids[s('e5')],promotedId);assert.equal(g.fx[promotedId].shield,undefined);
  assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
 });
 test(`${side}: Nidus cannot mutate a pawn whose capture bounces on a shield`,async()=>{
  const [w,b]=side==='w'?['nidus','rhino']:['rhino','nidus'];
  const fen=side==='w'?'7k/8/4n3/3P4/8/8/K7/8 b - - 0 1':'8/k7/8/8/3p4/4N3/8/7K w - - 0 1';
  let g=E.newGame(w,b,fen,options);const initial=encodeCanonical(g),entries=[];
  const victim=g.ids[s('e6')],pawn=g.ids[s('d5')];
  g=await submit(g,spell('ironskin',s('e6')),entries,`mutation-${side}`);
  const actions=E.normalMoves(g,s('d5')).filter(m=>m.to===s('e6'));
  assert.deepEqual(actions.map(m=>m.promotion),[undefined],'no actual arrival on personal sixth rank');
  g=await submit(g,move(s('d5'),s('e6')),entries,`mutation-${side}`);
  assert.equal(g.ids[s('d5')],pawn);assert.equal(g.chess.get(s('d5'))?.type,'p');assert.equal(g.ids[s('e6')],victim);assert.equal(g.fx[victim].shield,undefined);
  assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
  // Ordinary mutation still offers the two deliberate choices after a real arrival.
  const real=E.newGame(w,b,side==='w'?'7k/8/8/3P4/8/8/K7/8 w - - 0 1':'8/k7/8/8/3p4/8/8/7K b - - 0 1',options);
  assert.deepEqual(E.normalMoves(real,s('d5')).filter(m=>m.to===s('d6')).map(m=>m.promotion).sort(),['n','p']);
 });
}

// Chess.js is an independent legal-move implementation; use Excalibur vs Excalibur
// pristine custom FENs so no terrain or prior passive changes the current geometry.
// Each state is generated by the orthodox oracle, not the variant engine.
test('orthodox geometry: curated edges and 320 seeded positions match chess.js',()=>{
 const curated=[
  'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
  'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1',
  '4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1',
  'r3k2r/8/8/8/8/8/8/4KR2 b kq - 0 1',
  '4k3/8/8/r4pPK/8/8/8/8 w - f6 0 1',
  '8/8/8/8/R4Ppk/8/8/4K3 b - f3 0 1',
  '1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1',
  '4k3/8/8/8/8/8/p7/1R2K3 b - - 0 1',
  '7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',
  '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1',
 ];
 const compare=chess=>{
  const fen=chess.fen({forceEnpassantSquare:true}),g=E.newGame('excalibur','excalibur',fen,options),before=encodeCanonical(g);
  assert.deepEqual(normalIntents(g),chess.moves({verbose:true}).map(m=>JSON.stringify([m.from,m.to,m.promotion??''])).sort(),fen);
  assert.equal(E.isCheck(g),chess.isCheck(),fen);
  assert.equal(encodeCanonical(g),before,'queries are observational');
 };
 curated.forEach(fen=>compare(new Chess(fen)));
 let rng=0x5ca7a;const pick=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng%n;};
 let count=0;
 for(let run=0;run<8;run++){
  const chess=new Chess();
  for(let turn=0;turn<40;turn++){compare(chess);count++;const moves=chess.moves({verbose:true});if(!moves.length)break;chess.move(moves[pick(moves.length)]);}
 }
 assert.equal(count,320);
});
for(const side of ['w','b'])test(`${side}: Protea turret removes the double-step pawn and its impossible en-passant right`,async()=>{
 const s=x=>ranks(side,x);
 const [w,b]=side==='w'?['protea','volt']:['volt','protea'];
 const fen=side==='w'?'k7/4p3/8/8/8/8/4P3/4K3 w - - 0 1':'4k3/4p3/8/8/8/8/4P3/K7 b - - 0 1';
 const initialGame=E.newGame(w,b,fen,options),local=E.newGame(w,b,fen,options),entries=[];
 const initial=encodeCanonical(initialGame);
 assert.ok(E.playSpell(local,'artillery',s('e2'),s('e3')));
 assert.ok(E.playMove(local,s('e7'),s('e5')));
 assert.equal(local.chess.get(s('e5')),undefined,'pawn removed by turret');
 assert.equal(local.chess.get(s('e3')),undefined,'turret spent');
 assert.equal(local.chess.fen({forceEnpassantSquare:true}).split(' ')[3],'-','no right to take nonexistent pawn');
 let g=await submit(initialGame,spell('artillery',s('e2'),s('e3')),entries,`ep-turret-${side}`);
 g=await submit(g,move(s('e7'),s('e5')),entries,`ep-turret-${side}`);
 assert.equal(encodeCanonical(g),encodeCanonical(local));
 assert.equal(await stateDigest(await replayJournal(initial,entries)),await stateDigest(g));
 assert.equal(E.outcome(g),null);
});
