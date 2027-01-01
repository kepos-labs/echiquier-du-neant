import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved});
const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fix(i,mode,pieces,kits,turn='s',topology='cross'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rotate(s,i),{...p,seat:c(p.seat,i)}])),mode,turn:c(turn,i),topology,kits:Object.fromEntries(Object.entries({s:'gauss',e:'nyx',n:'mag',w:'rhino',...kits}).map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);

test('duel real Redline + Nyx Bolts forbids extra pawn step until victim-end',()=>{
 const g=C.newGame('gauss','nyx','7k/8/8/6n1/4P3/8/8/K7 w - - 0 1',{rapid:true});
 assert.ok(C.playSpell(g,'redline','global','global'));assert.ok(C.playSpell(g,'bolts','e4','e4'));
 assert.ok(g.team.w.gaussOver>g.turns.w);assert.ok(C.normalMoves(g,'e4').some(a=>a.to==='e5'));assert.ok(!C.normalMoves(g,'e4').some(a=>a.to==='e6'));
 assert.ok(C.playMove(g,'a1','a2'));assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.normalMoves(g,'e4').some(a=>a.to==='e6'));
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': actual Redline Nyx range reduction vetoes double but not single, expires next victim end',()=>{
  let g=fix(i,mode,{e5:u('s','p'),g6:u('e','n')},{e:'nyx'});
  g=play(g,cast('redline','h1')).state;g=play(g,cast('bolts','e5')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
  assert.ok(rows(g,r('h1'),'redline').length);assert.ok(rows(g,r('e5'),'rangeReduction').length);
  assert.ok(has(g,mv('e5','e6')));refused(g,mv('e5','e7'));
  g=play(g,mv('h1','i1')).state;g=play(g,mv('n8','n9')).state;g=play(g,mv('g13','g14')).state;g=play(g,mv('a8','a7')).state;
  assert.ok(has(g,mv('e5','e7')));assert.equal(rows(g,r('e5'),'rangeReduction').length,0);
 });
}
test('duel Redline chooses an actual nominal endpoint over same intent straight slide',()=>{
 const g=C.newGame('gauss','frost','7k/8/2p1p3/8/3R4/8/8/K7 w - - 0 1',{rapid:true});
 g.team.w.gaussOver=3;g.terrain.d5={kind:'ice',owner:'b',until:20};
 const options=C.normalMoves(g,'d4').filter(a=>a.to==='d5');assert.equal(options.length,1);assert.equal(options[0].action.land,'d5');
 assert.ok(C.playMove(g,'d4','d5'));assert.equal(g.chess.get('d5')?.type,'r');
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': actual Redline ambiguous ice endpoint prefers non-deviated shortest path',()=>{
  let g=fix(i,mode,{f5:u('s','r'),e7:u('e','p'),g7:u('e','p')},{e:'frost'});
  g=play(g,cast('redline','h1')).state;g=play(g,cast('freeze','f6')).state;
  g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
  const a=mv('f5','f6'),id=g.board[r('f5')].id;
  assert.equal(E.fourLegalActions(g).filter(x=>JSON.stringify(a)===JSON.stringify(x)).length,1);
  const out=play(g,a);assert.equal(out.state.board[r('f6')]?.id,id);assert.ok(!out.events.some(e=>e.kind==='ice-slide'));
  assert.deepEqual(out,play(JSON.parse(JSON.stringify(g)),a));
  refused(g,{...a,bendFrom:r('e5')});
 });
}
test('duel real Redline + Frost: no direct double promotion, but physical ice final promotion',()=>{
 const g=C.newGame('gauss','frost','7k/8/5P2/4P3/8/8/8/K7 w - - 0 1',{rapid:true});
 assert.ok(C.playSpell(g,'redline','global','global'));assert.ok(C.playSpell(g,'freeze','e7'));
 assert.ok(!C.normalMoves(g,'f6').some(a=>a.to==='f8'));
 const ids=C.normalMoves(g,'e5').filter(a=>a.to==='e7').map(a=>a.promotion).sort();assert.deepEqual(ids,['b','n','q','r']);
 assert.ok(C.playMove(g,'e5','e7','n'));assert.equal(g.chess.get('e8')?.type,'n');
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': actual Redline Frost promotion choices, direct promo barred and no EP',()=>{
  let g=fix(i,mode,{f8:u('s','p'),g9:u('s','p')},{e:'frost'});
  g=play(g,cast('redline','h1')).state;g=play(g,cast('freeze','f10')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
  const id=g.board[r('f8')].id;
  for(const p of ['q','r','b','n'])assert.ok(has(g,mv('f8','f10',p)));
  refused(g,mv('g9','g11','q'));refused(g,mv('f8','f10'));
  const out=play(g,mv('f8','f10','b'));assert.equal(out.state.board[r('f11')].id,id);assert.equal(out.state.board[r('f11')].type,'b');assert.equal(out.state.ep[seat('s')],undefined);
  assert.ok(out.events.some(e=>e.kind==='ice-slide'));
 });
 test(mode+' rotation '+i+': Battery long castle rook actual movement three, short does not earn',()=>{
  for(const [to,expected] of [['f1',7],['j1',8]]){
   let g=fix(i,mode,{h1:u('s','k',false),d1:u('s','r',false),k1:u('s','r',false)},{});
   g.powerSlots[seat('s')].sonic.readyAt=8;const out=play(g,mv('h1',to));
   assert.ok(out.events.some(e=>e.kind==='castle'));assert.equal(out.state.powerSlots[seat('s')].sonic.readyAt,expected);
   assert.equal(out.events.some(e=>e.resource==='batteryCD'&&e.spellId==='sonic'),to==='f1');
  }
 });
 test(mode+' rotation '+i+': genuine Kinetic then Nyx purge removes guard without Redline side effect',()=>{
  let g=fix(i,mode,{e5:u('s','p'),e8:u('e','r')},{e:'nyx'});
  g=play(g,cast('kinetic','e5')).state;assert.ok(rows(g,r('e5'),'kinetic').length);
  refused(g,mv('e8','e5'));g=play(g,cast('bolts','e5')).state;assert.equal(rows(g,r('e5'),'kinetic').length,0);
  g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a6')).state;g=play(g,cast('redline','h1')).state;
  assert.ok(has(g,mv('e8','e5')));assert.ok(rows(g,r('h1'),'redline').length);const out=play(g,mv('e8','e5'));
  assert.ok(out.events.some(e=>e.kind==='capture'));assert.equal(out.state.board[r('e5')].seat,seat('e'));
 });
 test(mode+' rotation '+i+': actual Sonic alchemy stop with valid terrain fixture, no Battery refund',()=>{
  let g=fix(i,mode,{e5:u('s','p'),f4:u('e','n')},{e:'lavos'},'e');
  // Terrain fixture in a valid slot; actual Sonic action demonstrates canonical stop.
  g.alchemical[r('e6')]={owner:seat('e'),expiresAt:4};
  g=play(g,mv('n8','n9')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
  assert.ok(has(g,cast('sonic','e5','e6')));refused(g,cast('sonic','e5','e7'));refused(g,cast('sonic','e5','e8'));
  g.powerSlots[seat('s')].kinetic.readyAt=8;const out=play(g,cast('sonic','e5','e6'));assert.equal(out.state.board[r('e6')].type,'p');assert.equal(out.state.powerSlots[seat('s')].kinetic.readyAt,8);assert.ok(!out.events.some(e=>e.resource==='batteryCD'));assert.equal(out.state.ep[seat('s')],undefined);
 });
}
test('source formation exact IDs and types; 48 individually admitted contexts / 16 explicit HOLD, canonical replay',()=>{
 assert.equal(C.startFen('gauss','gauss'),'rnbqkbnr/ppp2ppp/3pp3/8/8/3PP3/PPP2PPP/RNBQKBNR w KQkq - 0 1');
 const source=C.newGame('gauss','gauss',undefined,{rapid:true});
 const sourceUnits=Object.entries(source.ids).filter(([sq])=>source.chess.get(sq)?.color==='w').map(([sq])=>[sq,source.chess.get(sq).type]).sort();let pass=0,hold=0;
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){
  const opts={topology,mode,firstSeat,kits:{[firstSeat]:'gauss'},experimentalKits:true};
  if(['expedition','island_deployment'].includes(topology)){assert.throws(()=>E.newFourGame(opts),/FORMATION_HOLD/);hold++;continue;}
  const g=E.newFourGame(opts),local=Object.values(g.board).filter(x=>x.seat===firstSeat);
  assert.deepEqual(local.map(p=>[p.id.split(':').at(-1),p.type]).sort(),sourceUnits);
  assert.ok(E.FOUR_SEATS.every(x=>!E.fourIsCheck(g,x)));
  const move=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(move);assert.deepEqual(play(g,move),play(JSON.parse(JSON.stringify(g)),move));pass++;
 }
 assert.equal(pass,48);assert.equal(hold,16);
});
