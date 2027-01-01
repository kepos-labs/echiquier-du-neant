import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved});
const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fix(i,mode,pieces,kits,turn='s',topology='cross'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rotate(s,i),{...p,seat:c(p.seat,i)}])),mode,turn:c(turn,i),topology,kits:Object.fromEntries(Object.entries({s:'dagath',e:'nyx',n:'mag',w:'rhino',...kits}).map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);

test('duel: line effect crosses dynamic glass without attack or destruction and physical retreat blocked by wall',()=>{
 const g=C.newGame('dagath','gara','7k/8/8/3n4/Np1n4/8/8/K7 w - - 0 1',{rapid:true});
 g.terrain.c4={kind:'glass',owner:'b',until:20};
 g.terrain.b5={kind:'glass',owner:'b',until:20};
 assert.ok(C.playSpell(g,'rakhali','a4','d4'));
 assert.equal(g.chess.get('d4')?.type,'n'); // blocked by actual d5 knight
 assert.ok(C.frozenAt(g,'d4'));assert.ok(C.frozenAt(g,'b4'));
 assert.equal(g.terrain.c4.kind,'glass');assert.equal(g.terrain.b5.kind,'glass');
 const open=C.newGame('dagath','gara','7k/8/8/8/N2n4/8/8/K7 w - - 0 1',{rapid:true});
 open.terrain.c4={kind:'glass',owner:'b',until:20};assert.ok(C.playSpell(open,'rakhali','a4','d4'));assert.equal(open.chess.get('d5')?.type,'n');
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b)=>m(r(a),r(b));
 test(mode+' rotation '+i+': actual Gara glass splits attack, not Rakhali static segment',()=>{
  let g=fix(i,mode,{e5:u('s','n'),f4:u('e','p'),g5:u('e','n'),j5:u('e','p'),k4:u('e','p')},{e:'gara'},'e');
  g=play(g,cast('vitrify','f5','e4')).state;
  g=play(g,mv('g14','f14')).state;g=play(g,mv('a7','a6')).state;
  assert.equal(g.turn,seat('s'));const wall=structuredClone(g.glassWalls),id=g.board[r('g5')].id;
  const out=play(g,cast('rakhali','e5','g5'));assert.equal(out.state.board[r('h5')].id,id);assert.deepEqual(out.state.glassWalls,wall);
  const controlled=structuredClone(g);controlled.glassWalls.push({owner:seat('e'),square:r('h5'),expiresAt:4});
  const blocked=play(controlled,cast('rakhali','e5','g5')).state;assert.equal(blocked.board[r('g5')].id,id);assert.ok(rows(blocked,r('g5'),'immobile').length);
  assert.equal(blocked.board[r('k5')].seat,seat('e'));
  const royal=structuredClone(g);royal.board[r('g5')]=royal.board[r('n8')];delete royal.board[r('n8')];refused(royal,cast('rakhali','e5','f5'));
 });
 test(mode+' rotation '+i+': Doom owner, real other capture and full victim clocks, Inaros heavy immunity',()=>{
  let g=fix(i,mode,{e5:u('s','r'),e6:u('w','p'),g7:u('e','r')},{e:'inaros'});
  g=play(g,cast('doom','g7')).state;
  assert.deepEqual(rows(g,r('g7'),'doomMark').map(x=>[x.source,x.until]),[[seat('s'),3]]);
  g=play(g,mv('g7','g6')).state;g=play(g,mv('g14','f14')).state;g=play(g,mv('a7','a6')).state;
  const cap=play(g,mv('e5','e6'));g=cap.state;
  assert.equal(cap.events.filter(x=>x.kind==='capture').length,1);assert.equal(rows(g,r('g6'),'doomMark').length,0);assert.equal(rows(g,r('g6'),'doomSlow')[0].until,g.turns[seat('e')]+2);
  assert.ok(has(g,mv('g6','g3')));g=play(g,mv('g6','g3')).state;assert.ok(rows(g,r('g3'),'doomSlow').length);
  g=play(g,mv('f14','f13')).state;g=play(g,mv('a6','a7')).state;g=play(g,mv('h1','i1')).state;
  g=play(g,mv('g3','g4')).state;assert.equal(rows(g,r('g4'),'doomSlow').length,0);
 });
 test(mode+' rotation '+i+': retreat into ice then portal final identity, no capture or additional movement',()=>{
  let g=fix(i,mode,{e5:u('s','n'),g5:u('e','p')},{e:'nyx',n:'frost',w:'nova'});
  g.ice[r('h5')]={owner:seat('n'),expiresAt:4};
  g.novaPortals=[{owner:seat('w'),a:r('i5'),b:r('f8'),expiresAt:4}];
  const id=g.board[r('g5')].id;const out=play(g,cast('rakhali','e5','g5'));
  assert.equal(out.state.board[r('f8')].id,id);assert.ok(out.events.some(x=>x.kind==='ice-slide'&&x.pieceId===id));assert.ok(out.events.some(x=>x.kind==='wormhole-transfer'&&x.pieceId===id));
  assert.ok(!out.events.some(x=>x.kind==='capture'||x.kind==='destroy'));assert.equal(out.state.board[r('h5')],undefined);
 });
}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b)=>m(r(a),r(b));
 test(mode+' rotation '+i+': Wyrd static behind glass, no capture on next victim turn only',()=>{
  let g=fix(i,mode,{e5:u('s','n'),g5:u('e','r'),g4:u('s','p')},{w:'gara'});g.glassWalls=[{owner:seat('w'),square:r('f5'),expiresAt:4}];
  const out=play(g,cast('wyrd','g5'));g=out.state;assert.ok(rows(g,r('g5'),'noCapture').length);refused(g,mv('g5','g4'));
  g=play(g,mv('g5','g6')).state;assert.equal(rows(g,r('g6'),'noCapture').length,0);
 });
 test(mode+' rotation '+i+': two Doom sources and real turn sequence retain only untriggered source',()=>{
  let g=fix(i,mode,{e5:u('s','r'),e6:u('e','p'),g7:u('e','n'),f5:u('w','n')},{w:'dagath',n:'dagath'});
  g=play(g,cast('doom','g7')).state;
  g=play(g,mv('g7','h9')).state;const second=mode==='teams'?'n':'w';if(second==='n'){g=play(g,cast('doom','h9')).state;g=play(g,mv('a7','a6')).state;}else{g=play(g,mv('g14','f14')).state;g=play(g,cast('doom','h9')).state;}
  assert.equal(rows(g,r('h9'),'doomMark').length,2);
  const out=play(g,mv('e5','e6'));g=out.state;assert.deepEqual(rows(g,r('h9'),'doomMark').map(x=>x.source),[seat(second)]);assert.deepEqual(rows(g,r('h9'),'doomSlow').map(x=>x.source),[seat('s')]);refused(g,mv('h9','i11'));
  assert.ok(!out.events.some(x=>x.kind==='destroy'));
 });
 test(mode+' rotation '+i+': same destination contention does not teleport or destroy either identity',()=>{
  let g=fix(i,mode,{e5:u('s','n'),g5:u('e','p'),i5:u('w','n')},{n:'lavos'});
  g.alchemical[r('h5')]={owner:seat('n'),expiresAt:4};
  const ids=['g5','i5'].map(x=>g.board[r(x)].id);const out=play(g,cast('rakhali','e5','g5'));g=out.state;
  assert.equal(g.board[r('h5')],undefined);assert.deepEqual(['g5','i5'].map(x=>g.board[r(x)].id),ids);
  assert.ok(rows(g,r('g5'),'immobile').length);assert.ok(rows(g,r('i5'),'immobile').length);assert.ok(g.alchemical[r('h5')]);
  assert.ok(!out.events.some(x=>x.kind==='capture'||x.kind==='destroy'));
 });
}
test('eight maps, two modes and each starting seat: exact four knights, eight pawns, no bishop, canonical opening safety',()=>{
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){
  const g=E.newFourGame({topology,mode,firstSeat,kits:{[firstSeat]:'dagath'},experimentalKits:true});
  const local=Object.values(g.board).filter(x=>x.seat===firstSeat);assert.equal(local.length,16);assert.equal(local.filter(x=>x.type==='n').length,4);assert.equal(local.filter(x=>x.type==='p').length,8);assert.ok(!local.some(x=>x.type==='b'));assert.ok(E.FOUR_SEATS.every(x=>!E.fourIsCheck(g,x)));
  const move=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(move);play(g,move);
 }
});
