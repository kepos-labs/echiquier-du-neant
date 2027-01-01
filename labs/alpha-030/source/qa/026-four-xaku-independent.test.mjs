import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {statusAt,putStatus} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved});
const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fix(i,mode,pieces,kits,turn='s',topology='cross'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rotate(s,i),{...p,seat:c(p.seat,i)}])),mode,turn:c(turn,i),topology,kits:Object.fromEntries(Object.entries({s:'xaku',e:'nyx',n:'mag',w:'rhino',...kits}).map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
const sp=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);

test('duel true ammo capture against Xaku evades and preserves ammunition/no grave; later capture removes victim',()=>{
 const g=C.newGame('xaku','cyte09','7k/4r3/8/4N3/8/8/8/K7 b - - 0 1',{rapid:true});const victim=g.ids.e5,att=g.ids.e7;
 assert.ok(C.playSpell(g,'resupply','e7'));assert.ok(C.playMove(g,'a1','a2'));assert.ok(C.playMove(g,'e7','e5'));
 assert.equal(g.ids.e5,victim);assert.equal(g.ids.e7,att);assert.ok(g.team.w.evadeUsed);assert.ok(g.fx[att].ammoUntil);assert.ok(!g.grave.w.some(p=>p.id===victim));
 assert.ok(C.playMove(g,'a2','a1'));assert.ok(C.playMove(g,'e7','e5'));assert.equal(g.ids.e5,att);assert.ok(g.grave.w.some(p=>p.id===victim));
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from,extra={})=>sp(id,r(from),r(to),extra),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': actual Cyte resupply then Xaku evade no Ammo or CD/reward or motion, second capture true',()=>{
  let g=fix(i,mode,{e5:u('s','n'),e8:u('e','r')},{e:'cyte09',n:'ember',w:'sevagoth'},'e');const a=g.board[r('e8')].id,v=g.board[r('e5')].id;
  g=play(g,cast('resupply','e8')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a6')).state;g=play(g,mv('h1','i1')).state;
  const cd=g.powerSlots[seat('e')].resupply.readyAt,evade=play(g,mv('e8','e5'));g=evade.state;
  assert.equal(g.board[r('e8')].id,a);assert.equal(g.board[r('e5')].id,v);assert.ok(g.xakuUsed[seat('s')]);assert.ok(rows(g,r('e8'),'ammo').length);assert.equal(g.powerSlots[seat('e')].resupply.readyAt,cd);assert.equal(g.graves[seat('s')].length,0);assert.equal(g.souls[seat('w')],0);assert.ok(!evade.events.some(e=>['move','capture','ice-slide','wormhole-transfer'].includes(e.kind)));assert.ok(evade.events.some(e=>e.effect==='xakuEvade'));
  g=play(g,mv('g13','g14')).state;g=play(g,mv('a6','a7')).state;g=play(g,mv('i1','h1')).state;
  const taken=play(g,mv('e8','e5'));assert.equal(taken.state.board[r('e5')].id,a);assert.equal(taken.state.graves[seat('s')].length,1);assert.equal(taken.state.souls[seat('w')],1);
 });
 test(mode+' rotation '+i+': actual Sonar bypasses first evade but shield priority remains without sonar',()=>{
  let g=fix(i,mode,{e5:u('s','n'),e8:u('e','r')},{e:'banshee'},'e');
  g=play(g,cast('sonar','e5')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a6')).state;g=play(g,mv('h1','i1')).state;
  const out=play(g,mv('e8','e5'));assert.equal(out.state.board[r('e5')].seat,seat('e'));assert.equal(out.state.xakuUsed[seat('s')],false);
  g=fix(i,mode,{e5:u('s','n'),e8:u('e','r')},{e:'nyx'},'e');
  g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[r('e5')].id,source:seat('s'),kind:'absorb',clock:'source-start',duration:3,value:true});
  const bounce=play(g,mv('e8','e5'));assert.equal(bounce.state.xakuUsed[seat('s')],false);assert.ok(!rows(bounce.state,r('e5'),'absorb').length);assert.ok(bounce.events.some(e=>e.effect==='absorbConsumed'));
 });
 test(mode+' rotation '+i+': real promotion-attempt evade is nonmovement, no promotion, EP or rewards',()=>{
  let g=fix(i,mode,{d5:u('s','n'),e6:u('e','p')},{e:'dante',n:'sevagoth',w:'ember'},'e');
  const id=g.board[r('e6')].id;assert.ok(has(g,mv('e6','d5')));for(const type of ['q','r','b','n'])refused(g,mv('e6','d5',type));
  const out=play(g,mv('e6','d5'));g=out.state;assert.equal(g.board[r('e6')].id,id);assert.equal(g.board[r('e6')].type,'p');assert.equal(g.ep[seat('e')],undefined);assert.equal(g.danteState[seat('e')].pages,0);assert.equal(g.souls[seat('n')],0);assert.equal(g.graves[seat('s')].length,0);assert.ok(!out.events.some(e=>e.kind==='capture'||e.promotion));
 });
}
test('duel real Vast slows slider by one and Knight leap but excludes ordinary pawn',()=>{
 const g=C.newGame('xaku','volt','7k/4p3/8/8/r2n4/8/8/7K w - - 0 1',{rapid:true});
 assert.ok(C.playSpell(g,'vast','global','global'));assert.ok(!C.normalMoves(g,'d4').length);assert.ok(C.normalMoves(g,'e7').some(a=>a.to==='e5'));
 // The Knight must not be a physical blocker on the long orthogonal ray.
 const clear=C.newGame('xaku','volt','7k/8/8/8/r7/8/8/7K w - - 0 1',{rapid:true});
 assert.ok(C.playSpell(clear,'vast','global','global'));assert.ok(C.normalMoves(clear,'a4').some(a=>a.to==='g4'));assert.ok(!C.normalMoves(clear,'a4').some(a=>a.to==='h4'));
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from,extra={})=>sp(id,r(from),r(to),extra),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': two genuine Vast casts, independent victim clocks and no stacked penalty',()=>{
  const second=mode==='teams'?'n':'w';
  let g=fix(i,mode,{a7:u('e','r'),m6:u('e','p',false),b9:K.a7},{[second]:'xaku'},'s','obstacles');
  g=play(g,cast('vast','h1')).state;assert.ok(has(g,mv('a7','m7')));refused(g,mv('a7','n7'));assert.ok(has(g,mv('m6','k6')));
  g=play(g,mv('n8','n9')).state;
  if(second==='n'){g=play(g,cast('vast','g14')).state;g=play(g,mv('b9','b8')).state;}
  else{g=play(g,mv('g14','g13')).state;g=play(g,cast('vast','b9')).state;}
  g=play(g,mv('h1','i1')).state;assert.equal(rows(g,r('n9'),'xakuSlow').length,2);assert.ok(has(g,mv('a7','m7')));refused(g,mv('a7','n7'));
  g=play(g,mv('n9','n8')).state;
  g=play(g,mv(second==='n'?'g14':'g13',second==='n'?'g13':'g14')).state;
  g=play(g,mv(second==='n'?'b8':'b9',second==='n'?'b9':'b8')).state;g=play(g,mv('i1','h1')).state;
  assert.deepEqual(rows(g,r('n8'),'xakuSlow').map(x=>x.source),[seat(second)]);assert.ok(has(g,mv('a7','m7')));refused(g,mv('a7','n7'));
  g=play(g,mv('n8','n9')).state;
  g=play(g,mv(second==='n'?'g13':'g14',second==='n'?'g14':'g13')).state;
  g=play(g,mv(second==='n'?'b9':'b8',second==='n'?'b8':'b9')).state;g=play(g,mv('h1','i1')).state;
  assert.equal(rows(g,r('n9'),'xakuSlow').length,0);assert.ok(has(g,mv('a7','n7')));
 });
 test(mode+' rotation '+i+': actual mobile Shadow summon models Grasp and accepts Lost retreat despite invocation gate',()=>{
  let g=fix(i,mode,{e5:u('s','p'),n8:null,g4:K.n8},{e:'sevagoth'},'e');g.souls[seat('e')]=4;
  g=play(g,cast('summonshadow','f5')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
  const shadow=g.board[r('f5')],pawn=g.board[r('e5')].id;assert.equal(shadow.token,'shadow');
  const copied=play(g,cast('grasp','e5','g6',{model:r('f5')}));assert.equal(copied.state.board[r('g6')].id,pawn);assert.equal(copied.state.board[r('f5')].id,shadow.id);assert.equal(copied.state.ep[seat('s')],undefined);
  const a=cast('lost','f5','f5',{mode:'retreat'}),retreated=play(g,a);assert.equal(retreated.state.board[r('g5')].id,shadow.id);assert.equal(retreated.state.board[r('g5')].expiresAt,shadow.expiresAt);
  const immune=structuredClone(g);immune.statusBook=putStatus(immune.statusBook,immune,{pieceId:shadow.id,source:seat('e'),kind:'forceImmune',clock:'source-start',duration:2,value:true});
  refused(immune,a);const silenced=play(immune,cast('lost','f5','f5',{mode:'silence'}));assert.ok(rows(silenced.state,r('f5'),'noCapture').length);
 });
 test(mode+' rotation '+i+': real Ember fire and actual model enters while Grasp model Chebyshev ignores tile',()=>{
  let g=fix(i,mode,{e5:u('s','p'),g7:u('e','n')},{e:'ember'},'e');
  g=play(g,cast('fireball','f5')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;g=play(g,mv('h1','i1')).state;
  g=play(g,mv('g7','f5')).state;g=play(g,mv('g13','g14')).state;g=play(g,mv('a8','a7')).state;
  assert.ok(g.fires[r('f5')]);const victim=g.board[r('f5')].id;
  const out=play(g,cast('grasp','e5','g6',{model:r('f5')}));assert.equal(out.state.board[r('f5')].id,victim);assert.equal(out.state.board[r('g6')].type,'p');
  refused(g,cast('grasp','e5','g4',{model:r('e7')}));
  // Lost has a native topological range contract, unlike the model-only Chebyshev read.
  refused(g,cast('lost','f5','f5',{mode:'silence'}));
 });
}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from,extra={})=>sp(id,r(from),r(to),extra),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': checking victim bypasses dodge; unrelated unresolved check refuses atomically',()=>{
  let g=fix(i,mode,{n8:null,g6:K.n8,e5:u('s','n'),e7:u('e','r')},{e:'nyx'},'e');
  assert.ok(E.fourIsCheck(g,seat('e')));const out=play(g,mv('e7','e5'));assert.equal(out.state.xakuUsed[seat('s')],false);assert.equal(out.state.board[r('e5')].seat,seat('e'));assert.ok(!E.fourIsCheck(out.state,seat('e')));assert.ok(out.events.some(e=>e.kind==='capture'));
  g=fix(i,mode,{h8:u('s','r'),e5:u('s','n'),e7:u('e','r')},{e:'nyx'},'e');assert.ok(E.fourIsCheck(g,seat('e')));refused(g,mv('e7','e5'));assert.equal(g.xakuUsed[seat('s')],false);
 });
 test(mode+' rotation '+i+': actual Ember Immolation preserves knight leap under Vast, Inaros heavy ray unchanged',()=>{
  let g=fix(i,mode,{e5:u('e','n')},{e:'ember'},'e');g=play(g,cast('immolate','e5')).state;
  g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;g=play(g,cast('vast','h1')).state;
  assert.ok(rows(g,r('n8'),'xakuSlow').length);assert.ok(has(g,mv('e5','g6')));
  g=fix(i,mode,{a7:u('e','r'),b9:K.a7},{e:'inaros'},'s','obstacles');g=play(g,cast('vast','h1')).state;assert.ok(has(g,mv('a7','n7')));
 });
}
test('source formation exactly 18 real IDs/types; 16 individually PASS and 48 explicit HOLD, replay canonical',()=>{
 assert.equal(C.startFen('xaku','xaku'),'1nbqkbn1/pppppppp/p2nb2p/8/8/P2NB2P/PPPPPPPP/1NBQKBN1 w - - 0 1');
 const source=C.newGame('xaku','xaku',undefined,{rapid:true}),sourceUnits=Object.entries(source.ids).filter(([sq])=>source.chess.get(sq)?.color==='w').map(([sq])=>[sq,source.chess.get(sq).type]).sort();assert.equal(sourceUnits.length,18);let pass=0,hold=0;
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){
  const opts={topology,mode,firstSeat,kits:{[firstSeat]:'xaku'},experimentalKits:true};
  if(!['expedition','island_deployment'].includes(topology)){assert.throws(()=>E.newFourGame(opts),/FORMATION_HOLD/);hold++;continue;}
  const g=E.newFourGame(opts),local=Object.values(g.board).filter(x=>x.seat===firstSeat);
  assert.deepEqual(local.map(p=>[p.id.split(':').at(-1),p.type]).sort(),sourceUnits);
  assert.ok(E.FOUR_SEATS.every(x=>!E.fourIsCheck(g,x)));
  const move=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(move);assert.deepEqual(play(g,move),play(JSON.parse(JSON.stringify(g)),move));pass++;
 }
 assert.equal(pass,16);assert.equal(hold,48);
});
