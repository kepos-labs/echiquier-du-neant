import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}), kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const r=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,opts={}){return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[r(s,i),{...p,seat:p.seat===null?null:seat(p.seat,i)}])), mode,topology:'cross',turn:seat('s',i),kits:{[seat('s',i)]:'saryn',[seat('e',i)]:'rhino',[seat('n',i)]:'saryn',[seat('w',i)]:'classic'},experimentalKits:true,rapid:true,...opts});}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function guard(g,s,kind='absorb',source='s'){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,clock:'source-start',duration:2,value:true});}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),B=seat('e',i),N=seat('n',i),W=seat('w',i),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from:R(from),to:R(to)}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)});
 test(mode+' '+i+' corroded pawn nominal landing rejects absorption attempt, own/team exemption remains',()=>{
  let g=fixture(i,mode,{h6:u('s','r'),i7:u('e','p')},{turn:B});
  guard(g,R('h6'),'absorb',S);g.corrosion[R('h6')]={owner:S,expiresAt:2};
  const a=m('i7','h6'),before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);assert.equal(rows(g,R('h6'),'absorb').length,1);
  // Same camp corrosion (and partner in teams) does not prevent attempt.
  g.corrosion[R('h6')].owner=B;assert.ok(has(g,a));const out=act(g,a);assert.equal(out.state.board[R('i7')].seat,B);assert.equal(rows(out.state,R('h6'),'absorb').length,0);
  g.corrosion[R('h6')].owner=W;assert.equal(has(g,a),mode==='teams');
 });
 test(mode+' '+i+' en passant checks true landing before shield absorption, not victim square',()=>{
  let g=fixture(i,mode,{k5:u('s','p'),m6:u('e','p',false)},{turn:B,kits:{[S]:'saryn',[B]:'saryn',[N]:'classic',[W]:'classic'}});
  g=act(g,m('m6','k6')).state;g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;
  guard(g,R('k6'),'absorb',B);const a={...m('k5','l6'),enPassant:g.board[R('k6')].id};assert.ok(has(g,a));
  g.corrosion[R('l6')]={owner:B,expiresAt:2};const before=JSON.stringify(g);assert.ok(!has(g,a));assert.ok(!E.applyFourAction(g,a).ok);assert.equal(JSON.stringify(g),before);assert.equal(rows(g,R('k6'),'absorb').length,1);
  delete g.corrosion[R('l6')];g.corrosion[R('k6')]={owner:B,expiresAt:2};const out=act(g,a);assert.equal(out.state.board[R('k5')].seat,S);assert.equal(rows(out.state,R('k6'),'absorb').length,0);
 });
 test(mode+' '+i+' stationary competing owner spores deterministic and immutability siblings',()=>{
  let g=fixture(i,mode,{e5:u('e','n'),f5:u('e','p'),g5:u('e','n')},{turn:B});
  const a=g.board[R('e5')].id,b=g.board[R('f5')].id,c=g.board[R('g5')].id;
  g.spores[a]={owner:S,count:1};g.spores[c]={owner:N,count:1};
  const move=m('n8','n9'),out=act(g,move),other=act(g,m('n8','n7'));
  const first=[R('e5'),R('g5')].sort((a,b)=>a.localeCompare(b))[0]===R('e5')?S:N;
  // Target can be infected twice by distinct emitters in deterministic order;
  // the last owns the single spore and no accidental count two.
  assert.equal(out.state.spores[b].owner,first===S?N:S);assert.equal(out.state.spores[b].count,1);
  out.state.spores[a].count=99;assert.equal(g.spores[a].count,1);assert.equal(other.state.spores[a].count,1);
 });
 test(mode+' '+i+' Mue captured by King never infects or rewards; Miasma destroys guarded pawn with owner identity',()=>{
  let g=fixture(i,mode,{n8:undefined,g6:u('e','k'),f6:u('s','n')});
  g=act(g,sp('molt','f6','f5')).state;const out=act(g,m('g6','f6'));
  assert.equal(out.state.spores[out.state.board[R('f6')].id],undefined);assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(!out.events.some(e=>e.kind==='capture'));
  g=fixture(i,mode,{e6:u('e','p'),g6:u('e','n')});const id=g.board[R('e6')].id, nid=g.board[R('g6')].id;
  g.spores[id]={owner:S,count:2};g.spores[nid]={owner:N,count:2};guard(g,R('e6'),'invulnerable',B);
  const h=act(g,sp('miasma','h1'));assert.equal(h.state.board[R('e6')],undefined);assert.ok(h.state.board[R('g6')]);assert.equal(h.state.spores[nid].owner,N);
  assert.equal(h.events.filter(x=>x.kind==='destroy').length,1);assert.ok(!h.events.some(x=>x.kind==='capture'));
 });
}
test('source 1v1 corroded target shield intact and EP destination restriction',()=>{
 const g=C.newGame('saryn','mag','7k/8/8/4p3/3R4/8/8/K7 b - - 0 1',{rapid:true});g.corrosion.d4={owner:'w',until:4};g.fx[g.ids.d4]={shield:true,shieldUntil:4};
 assert.ok(!C.normalMoves(g,'e5').some(x=>x.to==='d4'));assert.equal(!!C.playMove(g,'e5','d4'),false);assert.equal(g.fx[g.ids.d4].shield,true);
 const ep=C.newGame('mag','saryn','7k/8/8/3pP3/8/8/8/K7 w - d6 0 1',{rapid:true});ep.corrosion.d6={owner:'b',until:4};assert.ok(!C.normalMoves(ep,'e5').some(x=>x.to==='d6'));
 delete ep.corrosion.d6;ep.corrosion.d5={owner:'b',until:4};assert.ok(C.normalMoves(ep,'e5').some(x=>x.to==='d6'));
});
test('source forced fallback: physical obstruction freezes Chroma victim; corrosion invalidates nominal transfer, not freeze fallback',()=>{
 const source=C.newGame('chroma','volt','7k/8/8/8/3Rp3/8/8/K7 w - - 0 1',{rapid:true});source.corrosion.f4={owner:'w',until:10};
 assert.ok(!C.spellActions(source,'effigy','d4').length);delete source.corrosion.f4;source.terrain.f4={kind:'wall',owner:'w',until:10};
 assert.ok(C.playSpell(source,'effigy','d4'));assert.equal(source.chess.get('e4').type,'p');assert.ok(C.frozenAt(source,'e4'));
 const g=fixture(0,'ffa',{e4:u('s','r'),f4:u('e','p')},{kits:{s:'chroma',e:'saryn',w:'saryn'}});
 g.corrosion.g4={owner:'w',expiresAt:2};const a={kind:'spell',spellId:'effigy',from:'e4',to:'e4'};
 assert.equal(has(g,a),false);delete g.corrosion.g4;assert.ok(has(g,a));
 const h=fixture(0,'ffa',{e4:u('s','r'),f4:u('e','p'),g4:u('s','p')},{kits:{s:'chroma',e:'saryn'}});const out=act(h,a);assert.equal(out.state.board.f4.seat,'e');assert.ok(rows(out.state,'f4','immobile').length);
});
test('forced pass waits for real unlock, grows spores exactly once each pass, no stale canonical state',()=>{
 const board={d1:u('s','k'),e1:u('s','p'),d2:u('s','p'),e2:u('s','p'),n4:u('e','k'),m4:u('e','p'),m5:u('e','p'),n5:u('e','p'),f8:u('s','r'),f6:u('e','p')};
 let g=E.createFourPosition({board,mode:'ffa',topology:'cross',turn:'s',active:['s','e'],kits:{s:'saryn'},experimentalKits:true,rapid:true});g.powerSlots.s.spores.readyAt=3;g.powerSlots.s.molt.remaining=0;g.powerSlots.s.miasma.remaining=0;
 for(const p of Object.values(g.board))if(p.type!=='k')g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:p.seat==='s'?'e':'s',kind:'immobile',clock:'victim-end',duration:5,value:true});
 const id=g.board.m4.id;g.spores[id]={owner:'s',count:1};g.ready=false;g.seen={};assert.equal(E.fourLegalActions(g).length,0);
 const before=JSON.stringify(g),out=E.settleFourTurn(g);assert.equal(JSON.stringify(g),before);assert.equal(out.state.result,null);assert.equal(out.state.turns.s,3);assert.equal(out.state.turns.e,3);assert.equal(out.events.filter(e=>e.kind==='pass').length,6);
 assert.ok(out.state.spores[g.board.m5.id]);assert.ok(E.fourLegalActions(out.state).some(a=>a.spellId==='spores'));
});
test('source Oberon reciprocity: Hallowed removes hostile corrosion, Renewal purges infection, hostile blessed suppresses new corrosion',()=>{
 const g=C.newGame('oberon','saryn','7k/8/8/8/8/3N4/8/K7 w - - 0 1',{rapid:true});g.corrosion.e4={owner:'b',until:10};g.fx[g.ids.d3]={spores:2,sporeOwner:'b',idle:1};
 assert.ok(C.playSpell(g,'hallowed','e4'));assert.equal(g.corrosion.e4,undefined);assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.playMove(g,'d3','f4'));assert.equal(g.fx[g.ids.f4].spores,undefined);
 const s=C.newGame('saryn','oberon','7k/8/8/3p4/8/3R4/8/K7 w - - 0 1',{rapid:true});s.terrain.d5={kind:'blessed',owner:'b',until:10};assert.ok(C.playMove(s,'d3','d5'));assert.equal(s.corrosion.d5,undefined);
});
