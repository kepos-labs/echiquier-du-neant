import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}), kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const r=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,kits,pieces,turn='s',topology='cross'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[r(s,i),{...p,seat:seat(p.seat,i)}])), mode,topology,turn:seat(turn,i),kits:Object.fromEntries(E.FOUR_SEATS.map((s,j)=>[seat(s,i),kits[j]])),experimentalKits:true,rapid:true});}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),B=seat('e',i),N=seat('n',i),W=seat('w',i),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from:R(from),to:R(to)}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)});
 test(mode+' '+i+' Rhino Impact uses actual landing not captured square, Cyte Ammo uses captured square',()=>{
  let g=fixture(i,mode,['rhino','frost','classic','classic'],{e4:u('s','r'),e6:u('e','n'),f6:u('e','p'),f7:u('e','p')});
  g.ice[R('e6')]={owner:B,expiresAt:2};
  let out=act(g,m('e4','e6'));assert.equal(out.state.board[R('e7')].seat,S);assert.equal(rows(out.state,R('f6'),'immobile').length,0);assert.equal(rows(out.state,R('f7'),'immobile').length,1);
  assert.ok(out.events.some(e=>e.kind==='capture'&&e.square===R('e6')));assert.ok(out.events.some(e=>e.kind==='move'&&e.landing===R('e7')));
  g=fixture(i,mode,['cyte09','frost','classic','classic'],{e4:u('s','r'),e6:u('e','n'),f6:u('e','p'),f7:u('e','p')});
  g.ice[R('e6')]={owner:B,expiresAt:2};g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[R('e4')].id,source:S,kind:'ammo',clock:'victim-end',duration:3,value:true});
  out=act(g,m('e4','e6'));assert.equal(out.state.board[R('e7')].seat,S);assert.equal(rows(out.state,R('f6'),'immobile').length,1);assert.equal(rows(out.state,R('f7'),'immobile').length,0);
 });
 test(mode+' '+i+' actual Nezha double pawn plus slip clears en passant but still leaves initial fire and no second slip',()=>{
  let g=fixture(i,mode,['frost','nezha','classic','classic'],{m6:u('e','p',false)});
  g=act(g,sp('freeze','k6')).state;g.ice[R('j6')]={owner:S,expiresAt:2};
  const out=act(g,m('m6','k6'));assert.equal(out.state.board[R('j6')].seat,B);assert.equal(out.state.board[R('i6')],undefined);
  assert.equal(out.state.ep[B],undefined);assert.equal(out.state.fires[R('l6')].owner,B);assert.equal(out.events.filter(e=>e.kind==='ice-slide').length,1);
 });
 test(mode+' '+i+' actual Chroma bonus physically slides but keeps turn, single consumption and immutable siblings',()=>{
  let g=fixture(i,mode,['frost','chroma','classic','classic'],{e4:u('e','r'),e6:u('s','r')},'e');
  g=act(g,sp('thorns','e4')).state;g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;g=act(g,sp('freeze','f4')).state;
  const before=JSON.stringify(g),a={kind:'bonus',bonusId:'thornstep',from:R('e4'),to:R('f4')};
  const out=act(g,a),again=act(g,a);assert.equal(out.state.board[R('g4')].seat,B);assert.equal(out.state.ply,g.ply);assert.equal(out.state.turn,B);
  assert.deepEqual(out.state.powerSlots,g.powerSlots);assert.equal(rows(out.state,R('g4'),'thornReady').length,0);
  assert.equal(out.events.filter(e=>e.kind==='ice-slide').length,1);out.state.ice[R('f4')].expiresAt=99;assert.equal(JSON.stringify(g),before);assert.equal(again.state.ice[R('f4')].expiresAt,2);
 });
 test(mode+' '+i+' Lavos Probe simultaneous converging ice slips cancel symmetrically; no bonus propagation',()=>{
  let g=fixture(i,mode,['frost','classic','lavos','classic'],{g14:undefined,h14:u('n','k'),f6:u('e','r'),j6:u('w','b'),e6:u('n','n')},'n');
  g.ice[R('g6')]={owner:S,expiresAt:2};g.ice[R('i6')]={owner:S,expiresAt:2};const a={...sp('probe','e6'),mode:i%2?'file':'rank'};
  const out=act(g,a);assert.equal(out.state.board[R('g6')].id,g.board[R('f6')].id);assert.equal(out.state.board[R('i6')].id,g.board[R('j6')].id);
  assert.equal(out.state.board[R('h6')],undefined);assert.ok(!out.events.some(e=>e.kind==='ice-slide'));
 });
 test(mode+' '+i+' Cyte piercing an icy wall is capture-only, actual icy arrival slide preserves wall and target identity',()=>{
  let g=fixture(i,mode,['frost','cyte09','classic','classic'],{e3:u('e','r'),e6:u('s','n')},'e');
  g.iceWalls.push({square:R('e4'),owner:S,expiresAt:2,group:'wall'});
  g.ice[R('e6')]={owner:S,expiresAt:2};g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[R('e6')].id,source:B,kind:'cyteMark',clock:'source-start',duration:2,value:true});
  const out=act(g,m('e3','e6'));assert.equal(out.state.board[R('e7')].seat,B);assert.equal(out.state.iceWalls.length,1);assert.ok(out.events.some(e=>e.kind==='capture'&&e.square===R('e6')));
  const blocked=structuredClone(g);blocked.iceWalls.push({square:R('e5'),owner:S,expiresAt:2,group:'wall'});assert.ok(!has(blocked,m('e3','e6')));
 });
 test(mode+' '+i+' Styanax phalanx assessed after nominal move, vacated source cannot self-provide force immunity',()=>{
  let g=fixture(i,mode,['frost','styanax','classic','classic'],{h6:u('e','p')});g=act(g,sp('freeze','g6')).state;
  const out=act(g,m('h6','g6'));assert.equal(out.state.board[R('f6')].seat,B);
  g=fixture(i,mode,['frost','styanax','classic','classic'],{h6:u('e','p'),g7:u('e','p')});g=act(g,sp('freeze','g6')).state;
  const immune=act(g,m('h6','g6'));assert.equal(immune.state.board[R('g6')].seat,B);assert.ok(!immune.events.some(e=>e.kind==='ice-slide'));
 });
}
test('source 1v1 actual Rhino arrival, Cyte capture-square malus and Nezha double ice fire',()=>{
 let g=C.newGame('rhino','frost','7k/8/4p3/3npp2/3R4/8/8/K7 w - - 0 1',{rapid:true});g.terrain.d5={kind:'ice',owner:'b',until:10};assert.ok(C.playMove(g,'d4','d5'));assert.equal(g.chess.get('d6').type,'r');assert.ok(C.frozenAt(g,'e6'));assert.equal(C.frozenAt(g,'e5'),false);
 g=C.newGame('cyte09','frost','7k/8/4p3/3np3/3R4/8/8/K7 w - - 0 1',{rapid:true});g.terrain.d5={kind:'ice',owner:'b',until:10};g.fx[g.ids.d4]={ammoUntil:10};assert.ok(C.playMove(g,'d4','d5'));assert.equal(g.chess.get('d6').type,'r');assert.ok(C.frozenAt(g,'e5'));assert.equal(C.frozenAt(g,'e6'),false);
 g=C.newGame('frost','nezha','7k/4p3/8/8/8/8/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'freeze','e5'));assert.ok(C.playMove(g,'e7','e5'));assert.equal(g.chess.get('e4').type,'p');assert.equal(g.terrain.e6.kind,'fire');
});
test('source future Saryn merge: ordinary nominal and final corrosion both veto, voluntary power only final landing',()=>{
 let g=C.newGame('mag','frost','7k/8/8/8/4P3/8/8/K7 w - - 0 1',{rapid:true});g.terrain.e5={kind:'ice',owner:'b',until:10};g.corrosion.e5={owner:'b',until:10};
 assert.ok(!C.normalMoves(g,'e4').some(a=>a.to==='e5'));delete g.corrosion.e5;g.corrosion.e6={owner:'b',until:10};assert.ok(!C.normalMoves(g,'e4').some(a=>a.to==='e5'));
 g=C.newGame('excalibur','frost','7k/8/8/8/8/8/4P3/K7 w - - 0 1',{rapid:true});g.terrain.e5={kind:'ice',owner:'b',until:10};g.corrosion.e5={owner:'b',until:10};
 assert.ok(C.spellActions(g,'dash','e2').some(a=>a.to==='e5'&&a.land==='e6'));delete g.corrosion.e5;g.corrosion.e6={owner:'b',until:10};assert.ok(!C.spellActions(g,'dash','e2').some(a=>a.to==='e5'));
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),B=seat('e',i),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from:R(from),to:R(to)}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)});
 test(mode+' '+i+' fortified intact cluster blocks physical slip; temporary wall can be pierced once by Neutralize',()=>{
  let g=fixture(i,mode,['frost','cyte09','classic','classic'],{f3:u('e','r')},'s','fortified');
  assert.equal(E.fourCell(g,R('d3')),'obstacle');g=act(g,sp('freeze','e3')).state;const out=act(g,m('f3','e3'));assert.equal(out.state.board[R('e3')].seat,B);assert.ok(!out.events.some(e=>e.kind==='ice-slide'));
  g=fixture(i,mode,['frost','cyte09','classic','classic'],{e3:u('e','n'),e6:u('s','n')},'e');
  g.iceWalls.push({square:R('e4'),owner:S,expiresAt:2,group:'wall'});const intent=sp('neutralize','e3','e6');assert.ok(has(g,intent));const hit=act(g,intent);assert.equal(hit.state.board[R('e6')],undefined);assert.equal(hit.state.iceWalls.length,1);assert.ok(hit.events.some(e=>e.kind==='destroy'));assert.ok(!hit.events.some(e=>e.kind==='capture'));
  g.iceWalls.push({square:R('e5'),owner:S,expiresAt:2,group:'wall'});assert.ok(!has(g,intent));
 });
}
test('source mobile Shadow does receive Avalanche immobilization (unlike inert invocation adaptation)',()=>{
 const g=C.newGame('frost','sevagoth','8/8/5k2/8/3N4/8/8/K7 b - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'summonshadow','e5'));assert.ok(C.playSpell(g,'avalanche','d4'));assert.ok(C.frozenAt(g,'e5'));
});
