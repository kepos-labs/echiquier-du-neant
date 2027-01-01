import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import * as T from '../public/echiquier/terrain.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}), kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const m=(from,to)=>({kind:'move',from,to}), sp=(spellId,from,to=from,mode)=>({kind:'spell',spellId,from,to,...(mode?{mode}:{})});
const pos=(pieces,opts={})=>E.createFourPosition({board:{...kings,...pieces},topology:'cross',kits:{s:'lavos',e:'volt',n:'mag',w:'trinity'},experimentalKits:true,rapid:true,...opts});
function act(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
const r=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,opts={}){return pos({}, {board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[r(s,i),{...p,seat:seat(p.seat,i)}])), mode,turn:seat('s',i),kits:Object.fromEntries([['s','lavos'],['e','volt'],['n','mag'],['w','trinity']].map(([s,k])=>[seat(s,i),k])),...opts});}
const tile=(g,s,owner,expiresAt=2)=>{g.alchemical[s]={owner,expiresAt};};
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),N=seat('n',i),B=seat('e',i),W=seat('w',i),w=(a,b)=>m(R(a),R(b)),cast=(id,from,to=from,kind)=>sp(id,R(from),R(to),kind);
 test(mode+' '+i+' Probe collision opposite tie order, alternate line anchor and exact immutability',()=>{
  const rank=i%2?'file':'rank';
  const g=fixture(i,mode,{e5:u('s','n'),j5:u('s','p'),g5:u('e','p'),i5:u('w','p')});
  const a=cast('probe','e5','e5',rank);assert.ok(has(g,a));assert.ok(!has(g,cast('probe','j5','j5',rank)));
  const out=act(g,a),h=out.state;
  // east victim starts closer to own camp than west; both aim h5, east wins.
  assert.equal(h.board[R('h5')].seat,B);assert.equal(h.board[R('i5')].seat,W);assert.equal(h.board[R('g5')],undefined);
  assert.equal(out.events.filter(e=>e.kind==='move'&&e.spellId==='probe').length,1);
  assert.equal(E.applyFourAction(g,{...a,mode:'diagonal'}).ok,false);
 });
 test(mode+' '+i+' alchemy roque both sides and owner/partner exemption',()=>{
  const g=fixture(i,mode,{h1:u('s','k',false),d1:u('s','r',false),k1:u('s','r',false)},{kits:{[S]:'volt',[B]:'lavos',[N]:'lavos'}});
  assert.ok(has(g,w('h1','j1'))&&has(g,w('h1','f1')));
  tile(g,R('i1'),B);tile(g,R('e1'),B);
  assert.ok(!has(g,w('h1','j1'))&&!has(g,w('h1','f1')));
  tile(g,R('i1'),N);tile(g,R('e1'),N);
  assert.equal(has(g,w('h1','j1')),mode==='teams');assert.equal(has(g,w('h1','f1')),mode==='teams');
 });
 test(mode+' '+i+' expiring two serial tiles removes exactly one, prevents opening previously safe sovereign',()=>{
  const g=fixture(i,mode,{h5:u('e','r')});
  tile(g,R('h3'),S,0);tile(g,R('h4'),S,0);g.ready=false;
  const before=JSON.stringify(g),o=E.settleFourTurn(g);
  assert.equal(JSON.stringify(g),before);assert.equal(E.fourIsCheck(o.state,S),false);
  assert.equal(o.state.alchemical[R('h3')],undefined);assert.ok(o.state.alchemical[R('h4')]);
  assert.ok(o.events.some(e=>e.kind==='alchemical-expiry-deferred'&&e.square===R('h4')));
  let h=act(o.state,w('h1','g1')).state;
  for(const a of [w('n8','n9'),w('g14','g13'),w('a7','a8')])h=act(h,a).state;
  assert.equal(h.alchemical[R('h4')],undefined);
 });
 test(mode+' '+i+' canonical finite path refuses far capture and fake aliases, one charge',()=>{
  const g=fixture(i,mode,{e4:u('s','p')},{kits:{[S]:'excalibur',[B]:'lavos'}});tile(g,R('e5'),B);
  const a=cast('dash','e4','e5');assert.ok(has(g,a));assert.equal(E.applyFourAction(g,cast('dash','e4','e7')).ok,false);
  const out=act(g,a);assert.equal(out.state.board[R('e5')].id,g.board[R('e4')].id);
  assert.equal(out.state.powerSlots[S].dash.remaining,g.powerSlots[S].dash.remaining-1);assert.equal(out.events.filter(x=>x.kind==='spell').length,1);
 });
}
test('source 1v1 castling cannot cross enemy alchemical, own tile exempt; retimed capture avoids false remote capture',()=>{
 const castle=C.newGame('volt','lavos','4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1',{rapid:true});
 const legal=()=>C.normalMoves(castle,'e1').map(x=>x.to);
 assert.ok(legal().includes('g1')&&legal().includes('c1'));
 castle.terrain.f1={kind:'alchemical',owner:'b',until:10};castle.terrain.b1={kind:'alchemical',owner:'b',until:10};assert.ok(!legal().includes('g1')&&!legal().includes('c1'));
 castle.terrain.f1.owner='w';castle.terrain.b1.owner='w';assert.ok(legal().includes('g1')&&legal().includes('c1'));
 const g=C.newGame('volt','lavos','7k/8/3n4/8/8/3R4/8/K7 w - - 0 1',{rapid:true});g.terrain.d4={kind:'alchemical',owner:'b',until:10};
 const a=C.normalMoves(g,'d3').find(x=>x.to==='d6');assert.equal(a.action.land,'d4');assert.ok(C.playMove(g,'d3','d6'));assert.equal(g.chess.get('d4').type,'r');assert.equal(g.chess.get('d6').type,'n');
});
test('source 1v1 Voruna jumpPath unaffected by hostile intermediate stopping tile, destination allowed; Gyre anchor ray stops',()=>{
 const v=C.newGame('voruna','lavos','7k/8/8/3p4/8/3N4/8/K7 w - - 0 1',{rapid:true});
 v.terrain.d4={kind:'alchemical',owner:'b',until:10};v.terrain.e5={kind:'alchemical',owner:'b',until:10};
 const ul=C.spellActions(v,'ulfrun','hunt:d3:d5').find(a=>a.to==='e5');assert.ok(ul);assert.ok(C.playSpell(v,'ulfrun','hunt:d3:d5','e5'));assert.equal(v.chess.get('e5').type,'n');assert.equal(v.chess.get('d5'),undefined);
 const g=C.newGame('gyre','lavos','7k/8/8/4n3/8/3R4/8/K7 w - - 0 1',{rapid:true});
 g.terrain.d4={kind:'alchemical',owner:'b',until:10};assert.equal(T.rayClear(g,T.boardMap(g.chess),'d3','d5','w'),false);assert.ok(!C.spellActions(g,'coil','d5').some(x=>x.to==='e5'));
 delete g.terrain.d4;g.terrain.d5={kind:'alchemical',owner:'b',until:10};assert.ok(C.spellActions(g,'coil','d5').some(x=>x.to==='e5'));
});
