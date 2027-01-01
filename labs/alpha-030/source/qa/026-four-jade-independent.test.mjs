import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {statusAt,putStatus} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),ser=seat=>({...u(seat,'q'),logical:'seraph'});
const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fix(i,mode,pieces,kits,turn='s',topology='cross'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...K,f5:ser('s'),...pieces}).filter(([,p])=>p).map(([s,p])=>[rotate(s,i),{...p,seat:c(p.seat,i)}])),mode,turn:c(turn,i),topology,kits:Object.fromEntries(Object.entries({s:'jade',e:'nyx',n:'mag',w:'rhino',...kits}).map(([s,k])=>[c(s,i),k])),experimentalKits:true,heldKits:true,rapid:true});}
const sp=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);

test('duel real Nyx individual silence purged by own Jade well, but freshly applied after same force remains',()=>{
 for(const direct of [false,true]){
  const g=C.newGame('jade','nyx','7k/8/8/8/8/2PQ4/8/K7 w - - 0 1',{rapid:true});const id=g.ids.c3;g.fx[g.ids.d3]={special:'seraph'};
  const well=direct?'c4':'c5';assert.ok(C.playSpell(g,'judgment',well));assert.ok(C.playSpell(g,'mindcontrol','c3','c4'));
  assert.ok(g.fx[id].silence>g.turns.w);
  if(!direct){assert.ok(C.playMove(g,'c4','c5'));assert.equal(g.fx[id]?.silence,undefined);}
 }
});
test('duel real spore spread from stationary unit after well cleanse reinfects arrival',()=>{
 const g=C.newGame('jade','saryn','7k/8/4P3/3P4/5Q2/8/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.f4]={special:'seraph'};const id=g.ids.d5;
 assert.ok(C.playSpell(g,'judgment','d6'));assert.ok(C.playSpell(g,'spores','e6'));assert.ok(C.playMove(g,'d5','d6'));assert.equal(g.fx[id].spores,1);
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from,extra={})=>sp(id,r(from),r(to),extra),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': actual Nyx old silence then third Mag force into own well purges before victim turn',()=>{
  let g=fix(i,mode,{f5:null,f4:ser('s'),e5:u('s','p')},{w:'mag'});
  g=play(g,cast('judgment','c6')).state;g=play(g,cast('mindcontrol','e5','e6')).state;assert.ok(rows(g,r('e6'),'noCapture').length);
  g=play(g,mv('g14','g13')).state;const id=g.board[r('e6')].id;const out=play(g,cast('pull','e6','c6'));assert.equal(out.state.board[r('c6')].id,id);assert.equal(rows(out.state,r('c6'),'noCapture').length,0);assert.ok(out.events.some(e=>e.kind==='jade-cleanse'));
 });
 test(mode+' rotation '+i+': same-action Nyx fresh silence remains after well cleanse',()=>{
  let g=fix(i,mode,{e5:u('s','p')},{});g=play(g,cast('judgment','e6')).state;
  const out=play(g,cast('mindcontrol','e5','e6'));assert.ok(rows(out.state,r('e6'),'noCapture').length);assert.ok(out.events.some(e=>e.kind==='jade-cleanse'));
 });
 test(mode+' rotation '+i+': real Saryn spore contagion after Jade cleanse remains on arrival',()=>{
  let g=fix(i,mode,{f5:null,f4:ser('s'),d5:u('s','p'),e6:u('s','p')},{e:'saryn'});
  g=play(g,cast('judgment','d6')).state;g=play(g,cast('spores','e6')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
  const id=g.board[r('d5')].id;const out=play(g,mv('d5','d6'));assert.equal(out.state.spores[id]?.count,1);assert.ok(out.events.some(e=>e.kind==='jade-cleanse'));assert.ok(out.events.some(e=>e.kind==='spore'&&e.pieceId===id));
 });
}
test('duel Devour forced arrival on well retains newly generated freeze',()=>{
 const g=C.newGame('jade','inaros','7k/8/8/3r4/5Q2/3P4/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.f4]={special:'seraph'};
 assert.ok(C.playSpell(g,'judgment','d4'));assert.ok(C.playSpell(g,'devour','d5','d3'));assert.ok(C.frozenAt(g,'d4'));
});
test('duel Excalibur capture on hostile well strips old protection then grants fresh Parade',()=>{
 const g=C.newGame('jade','excalibur','7k/8/3r4/8/5Q2/3P4/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.f4]={special:'seraph'};const id=g.ids.d6;
 assert.ok(C.playSpell(g,'judgment','d4'));assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.playMove(g,'d3','d4'));assert.ok(C.playMove(g,'d6','d4'));assert.equal(g.ids.d4,id);assert.ok(g.fx[id].parade>g.turns.w);
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from,extra={})=>sp(id,r(from),r(to),extra),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': actual Devour forced arrival retains newly generated freeze after own well',()=>{
  let g=fix(i,mode,{e5:u('s','p'),e7:u('e','r')},{e:'inaros'});g=play(g,cast('judgment','e6')).state;
  const out=play(g,cast('devour','e7','e5'));assert.ok(rows(out.state,r('e6'),'immobile').length);assert.ok(out.events.some(e=>e.kind==='jade-cleanse'));
 });
 test(mode+' rotation '+i+': actual capture hostile well removes old protection but grants fresh Excal Parade',()=>{
  let g=fix(i,mode,{f5:null,f4:ser('s'),d5:u('s','p'),d8:u('e','r')},{e:'excalibur'});
  g=play(g,cast('judgment','d6')).state;g=play(g,mv('n8','n9')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a6')).state;g=play(g,mv('d5','d6')).state;
  const id=g.board[r('d8')].id;g.statusBook=putStatus(g.statusBook,g,{pieceId:id,source:seat('e'),kind:'absorb',clock:'source-start',duration:3,value:true});
  const out=play(g,mv('d8','d6'));assert.equal(out.state.board[r('d6')].id,id);assert.equal(rows(out.state,r('d6'),'absorb').length,0);assert.ok(out.state.effects[id]?.parade?.[seat('s')]);assert.ok(out.events.some(e=>e.kind==='capture'));
 });
}
test('duel Nova fresh postcapture silence survives Jade own well; Hildryn fresh frontier guard survives hostile well',()=>{
 let g=C.newGame('jade','nova','7k/8/8/5n2/5Q2/3R4/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.f4]={special:'seraph'};const id=g.ids.d3;
 assert.ok(C.playSpell(g,'judgment','d4'));assert.ok(C.playMove(g,'f5','d4'));assert.ok(C.playMove(g,'d3','d4'));assert.ok(g.fx[id].silence>g.turns.w);
 g=C.newGame('jade','hildryn','7k/8/8/5n2/5Q2/8/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.f4]={special:'seraph'};const knight=g.ids.f5;
 assert.ok(C.playSpell(g,'judgment','d4'));assert.ok(C.playMove(g,'f5','d4'));assert.ok(g.fx[knight].shield);assert.ok(g.team.b.frontierShield);
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from,extra={})=>sp(id,r(from),r(to),extra),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': real Nova enters own Jade well and loss induces fresh silence on Jade capturer',()=>{
  let g=fix(i,mode,{f5:null,f4:ser('s'),d5:u('s','r'),f7:u('e','n')},{e:'nova'});
  g=play(g,cast('judgment','d6')).state;g=play(g,mv('f7','d6')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
  const out=play(g,mv('d5','d6'));assert.ok(rows(out.state,r('d6'),'noCapture').length);assert.ok(out.events.some(e=>e.kind==='jade-cleanse'));
 });
 test(mode+' rotation '+i+': actual Hildryn frontier arrival on hostile Jade well retains fresh one-use shield',()=>{
  let g=fix(i,mode,{h7:u('e','n')},{e:'hildryn'});g=play(g,cast('judgment','f6')).state;
  const out=play(g,mv('h7','f6'));assert.ok(out.state.frontierShield[seat('e')]);assert.ok(rows(out.state,r('f6'),'absorb').length);
 });
}
test('duel true Symphony crosses one own ally, Fury Knight bypasses Rhino shield',()=>{
 const g=C.newGame('jade','rhino','7k/8/4p3/2N5/3P4/3Q4/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.d3]={special:'seraph'};
 assert.ok(C.playSpell(g,'symphony','d3','d5'));assert.equal(g.team.w.jadeSong,'fury');assert.ok(C.playSpell(g,'ironskin','e6'));assert.ok(C.playMove(g,'c5','e6'));assert.equal(g.chess.get('e6')?.color,'w');
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from,extra={})=>sp(id,r(from),r(to),extra),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': actual Symphony then Rhino guard, exact own Knight Fury bypass but no pawn bypass',()=>{
  for(const type of ['n','p']){
   const target=type==='n'?'g8':'f8';
   let g=fix(i,mode,{f6:u('s','p'),e7:u('s',type),[target]:u('e','p')},{e:'rhino'});
   g=play(g,cast('symphony','f5','f7')).state;assert.equal(g.jade.songs[seat('s')],'fury');g=play(g,cast('ironskin',target)).state;
   g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;const out=play(g,mv('e7',target));
   assert.equal(out.state.board[r(target)].seat,type==='n'?seat('s'):seat('e'));
   assert.equal(out.events.some(e=>e.kind==='capture'),type==='n');
  }
 });
 test(mode+' rotation '+i+': well third placement FIFO fixture, expiry actual turns and partner arrival neutral',()=>{
  let g=fix(i,mode,{g7:u('n','r')},{e:'nyx'});
  // FIFO can be reached with future cooldown reductions; seed two live wells to test the cap itself.
  g.jade.wells=[{owner:seat('s'),square:r('e6'),expiresAt:2},{owner:seat('s'),square:r('g6'),expiresAt:3}];
  g=play(g,cast('judgment','f7')).state;assert.deepEqual(g.jade.wells.map(w=>w.square),[r('g6'),r('f7')]);
  const id=g.board[r('g7')].id;g.statusBook=putStatus(g.statusBook,g,{pieceId:id,source:seat('n'),kind:'absorb',clock:'source-start',duration:4,value:true});
  g=play(g,mv('n8','n9')).state;g=play(g,mv('g7','f7')).state;
  assert.equal(rows(g,r('f7'),'absorb').length,mode==='teams'?1:0);
  g=play(g,mv('a7','a8')).state;assert.ok(g.jade.wells.some(w=>w.square===r('f7')));
  g=play(g,mv('h1','i1')).state;g=play(g,mv('n9','n8')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a8','a9')).state;
  assert.equal(g.turns[seat('s')],2);assert.ok(!g.jade.wells.some(w=>w.square===r('f7')));assert.ok(g.jade.wells.some(w=>w.square===r('g6')));
 });
 test(mode+' rotation '+i+': actual Gara glass in Ophanim line, stationary frozen source allowed and no terrain damage',()=>{
  let g=fix(i,mode,{e6:u('e','p'),f8:u('e','r')},{e:'gara'},'e');
  g=play(g,cast('vitrify','f6','e5')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a6')).state;
  g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[r('f5')].id,source:seat('e'),kind:'immobile',clock:'victim-end',duration:2,value:true});
  const guard=structuredClone(g.glassWalls);refused(g,cast('symphony','f5','g5'));const out=play(g,cast('ophanim','f5','f8'));
  assert.ok(rows(out.state,r('f8'),'ophanimCap').length);assert.deepEqual(out.state.glassWalls,guard);
 });
}
