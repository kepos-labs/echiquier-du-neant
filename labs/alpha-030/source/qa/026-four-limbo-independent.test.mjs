import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved});
const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fix(i,mode,pieces,kits,turn='s',topology='cross'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rotate(s,i),{...p,seat:c(p.seat,i)}])),mode,turn:c(turn,i),topology,kits:Object.fromEntries(Object.entries({s:'limbo',e:'nyx',n:'mag',w:'rhino',...kits}).map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);

test('duel real Cataclysm: same-plane ammo and Voruna cannot bypass shield; Sonar still bypasses',()=>{
 for(const [kit,fen,from] of [['cyte09','7k/8/8/8/3N1r2/8/8/K7 w - - 0 1','f4'],['voruna','7k/8/8/8/3N4/5n2/8/K7 w - - 0 1','f3'],['banshee','7k/8/8/8/3N1r2/8/8/K7 w - - 0 1','f4']]){
  const g=C.newGame('limbo',kit,fen,{rapid:true}),att=g.ids[from],vict=g.ids.d4;
  g.fx[vict]={shield:true,shieldUntil:20,...(kit==='banshee'?{sonar:20,sonarOwner:'b'}:{})};if(kit==='cyte09')g.fx[att]={ammoUntil:20};
  assert.ok(C.playSpell(g,'cataclysm','e4'));assert.ok(g.fx[att].rift&&g.fx[vict].rift);
  assert.ok(C.playMove(g,from,'d4'));
  if(kit==='banshee'){assert.equal(g.ids.d4,att);assert.equal(g.ids[from],undefined);}
  else{assert.equal(g.ids.d4,vict);assert.equal(g.ids[from],att);assert.equal(g.fx[vict]?.shield,undefined);if(kit==='cyte09')assert.ok(g.fx[att].ammoUntil);}
 }
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b)=>m(r(a),r(b));
 for(const kit of ['cyte09','voruna','banshee'])test(mode+' rotation '+i+': '+kit+' true same-plane phase vs protection',()=>{
  const from=kit==='voruna'?'f5':'f6',vict='h6';
  // In teams, E and W are partners: place Rhino north, with proper rotation.
  const owner=mode==='teams'?'n':'w',kits={e:kit,[owner]:'rhino'};
  let g=fix(i,mode,{[from]:u('e',kit==='voruna'?'n':'r'),[vict]:u(owner,'n')},kits,'e');
  g=play(g,kit==='cyte09'?cast('resupply',from):kit==='banshee'?cast('sonar',vict):mv('n8','n9')).state;
  if(owner==='n'){g=play(g,cast('ironskin',vict)).state;g=play(g,mv('a7','a6')).state;}
  else{g=play(g,mv('g14','g13')).state;g=play(g,cast('ironskin',vict)).state;}
  g=play(g,cast('cataclysm','g6')).state;
  const att=g.board[r(from)].id,target=g.board[r(vict)].id;assert.ok(g.rifts[att]&&g.rifts[target]);
  const out=play(g,mv(from,vict));g=out.state;
  if(kit==='banshee'){assert.equal(g.board[r(vict)].id,att);assert.equal(g.rifts[target],undefined);assert.ok(out.events.some(x=>x.kind==='capture'));}
  else{assert.equal(g.board[r(vict)].id,target);assert.equal(g.board[r(from)].id,att);assert.ok(out.events.some(x=>x.effect==='absorbConsumed'));assert.ok(!out.events.some(x=>x.kind==='capture'));if(kit==='cyte09')assert.ok(rows(g,r(from),'ammo').length);}
 });
}
test('duel Temple Sync Ripper purges own rift, boosted Solo skips phased minor for destruction',()=>{
 let g=C.newGame('limbo','temple','7k/8/8/3n4/8/8/8/K7 w - - 0 1',{rapid:true});g.team.b.lastActionWasMove=true;const id=g.ids.d5;
 assert.ok(C.playSpell(g,'banish','d5'));assert.ok(g.fx[id].rift);assert.ok(C.playSpell(g,'ripper','d5'));assert.ok(!g.fx[id].rift);
 g=C.newGame('limbo','temple','7k/3r4/3P4/3N4/8/8/8/K7 w - - 0 1',{rapid:true});g.team.b.lizzie=3;
 assert.ok(C.playSpell(g,'banish','d6'));assert.ok(C.playSpell(g,'templeSolo','d7','d6'));assert.equal(g.chess.get('d6')?.type,'p');assert.ok(C.frozenAt(g,'d6'));assert.equal(g.chess.get('d5'),undefined);
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b)=>m(r(a),r(b));
 test(mode+' rotation '+i+': actual Cataclysm expiry deferred for whole cohort until safe turn',()=>{
  let g=fix(i,mode,{h6:u('e','r'),f5:u('e','n'),f2:u('s','p')},{e:'mag'});
  assert.ok(E.fourIsCheck(g,seat('s')));
  const ids=['h6','f5'].map(x=>g.board[r(x)].id);
  g=play(g,cast('cataclysm','g5')).state;assert.ok(ids.every(id=>g.rifts[id]));assert.ok(!E.fourIsCheck(g,seat('s')));
  for(const [a,b] of [['n8','n9'],['g14','g13'],['a7','a6'],['f2','f3'],['n9','n8'],['g13','g14'],['a6','a7'],['f3','f4'],['n8','n9'],['g14','g13']])g=play(g,mv(a,b)).state;
  const delayed=play(g,mv('a7','a8'));g=delayed.state;assert.equal(g.turn,seat('s'));assert.ok(ids.every(id=>g.rifts[id]?.deferred));assert.ok(delayed.events.some(e=>e.kind==='rift-expiry-deferred'&&e.pieceIds.length===2));assert.ok(!E.fourIsCheck(g,seat('s')));
  const released=play(g,mv('h1','i1'));g=released.state;assert.ok(ids.every(id=>!g.rifts[id]));assert.equal(released.events.filter(e=>e.kind==='rift-exit').length,2);
  assert.ok(!E.fourIsCheck(g,seat('s')));
 });
 test(mode+' rotation '+i+': cohort includes partner but not future visitor; canonical group exits identity not tile',()=>{
  let g=fix(i,mode,{f5:u('s','n'),g5:u('e','n'),h5:u('n','n'),j7:u('e','n')},{e:'mag'});
  const ids=['f5','g5','h5'].map(x=>g.board[r(x)].id),visitor=g.board[r('j7')].id;
  g=play(g,cast('cataclysm','g5')).state;assert.ok(ids.every(id=>g.rifts[id]));assert.equal(new Set(ids.map(id=>g.rifts[id].group)).size,1);
  // A nonphased newcomer enters a vacated square in the original zone.
  g=play(g,mv('g5','f7')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a6')).state;g=play(g,mv('h1','i1')).state;
  g=play(g,mv('j7','h6')).state;assert.equal(g.board[r('h6')].id,visitor);assert.equal(g.rifts[visitor],undefined);assert.equal(g.board[r('f7')].id,ids[1]);assert.ok(g.rifts[ids[1]]);
 });
}
import {putStatus} from '../public/echiquier/four-status.mjs';
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b)=>m(r(a),r(b));
 test(mode+' rotation '+i+': phase not general force immunity, but actual immunity status prevails',()=>{
  let g=fix(i,mode,{g6:u('s','p')},{e:'mag'});
  g=play(g,cast('banish','g6')).state;const id=g.board[r('g6')].id;
  const immune=structuredClone(g);immune.statusBook=putStatus(immune.statusBook,immune,{pieceId:id,source:seat('s'),kind:'forceImmune',clock:'source-start',duration:2,value:true});
  refused(immune,cast('pull','g6','i6'));
  const out=play(g,cast('pull','g6','i6'));assert.equal(out.state.board[r('i6')].id,id);assert.ok(out.state.rifts[id]);
 });
 test(mode+' rotation '+i+': Renouveau actual blessed classical arrival removes identity phase only on arrival',()=>{
  let g=fix(i,mode,{f5:u('e','r')},{e:'oberon'});
  g=play(g,cast('banish','f5')).state;const id=g.board[r('f5')].id;
  g=play(g,cast('hallowed','g5')).state;assert.ok(g.rifts[id]);
  g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a6')).state;g=play(g,mv('h1','i1')).state;
  const out=play(g,mv('f5','g5'));assert.equal(out.state.board[r('g5')].id,id);assert.equal(out.state.rifts[id],undefined);assert.ok(out.events.some(e=>e.kind==='rift-exit'&&e.reason==='renewal'&&e.pieceId===id));
 });
}
test('eight maps, two modes and each starting seat, no initial rift or royal-check, replay canonical',()=>{
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){
  const g=E.newFourGame({topology,mode,firstSeat,kits:{[firstSeat]:'limbo'},experimentalKits:true});
  assert.deepEqual(g.rifts,{});assert.ok(E.FOUR_SEATS.every(x=>!E.fourIsCheck(g,x)));
  const move=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(move);assert.deepEqual(play(g,move),play(JSON.parse(JSON.stringify(g)),move));
 }
});
test('ammo remains spendable on a genuine same-plane capture without a guard, not on the bounce',()=>{
 let g=fix(0,'ffa',{f6:u('e','r'),h6:u('w','n')},{e:'cyte09',w:'mag'},'e');
 g=play(g,sp('resupply','f6')).state;g=play(g,m('g14','g13')).state;g=play(g,m('a7','a8')).state;g=play(g,sp('cataclysm','g6')).state;
 const id=g.board.f6.id,other=g.board.h6.id;const out=play(g,m('f6','h6'));assert.equal(out.state.board.h6.id,id);assert.ok(out.state.rifts[id]);assert.equal(out.state.rifts[other],undefined);assert.equal(rows(out.state,'h6','ammo').length,0);assert.ok(out.events.some(e=>e.effect==='ammoConsumed'));
});
