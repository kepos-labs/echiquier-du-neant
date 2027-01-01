import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
import * as C from '../public/echiquier/engine.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}), kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const m=(from,to)=>({kind:'move',from,to}), sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const set=(pieces,opts={})=>E.createFourPosition({board:{...kings,...pieces},topology:'cross',kits:{s:'gyre',e:'chroma',n:'mag',w:'nezha'},experimentalKits:true,rapid:true,...opts});
function act(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const r=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,opts={}){return set({}, {board:Object.fromEntries(Object.entries({...kings,...pieces}).map(([s,p])=>[r(s,i),{...p,seat:seat(p.seat,i)}])), mode,turn:seat('s',i),kits:Object.fromEntries([['s','gyre'],['e','chroma'],['n','mag'],['w','nezha']].map(([s,k])=>[seat(s,i),k])),...opts});}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),w=(a,b)=>m(R(a),R(b)),cast=(id,from,to=from)=>sp(id,R(from),R(to));
 test(mode+' '+i+' marked pawn actually captures en passant and refunds only once',()=>{
  let g=fixture(i,mode,{k4:u('s','p'),m6:u('e','p',false)});
  g.powerSlots[S].coil.remaining=0;g=act(g,cast('cathode','k4','k5')).state;
  g=act(g,w('m6','k6')).state;g=act(g,w('g14','h14')).state;g=act(g,w('a7','a8')).state;
  const ep={...w('k5','l6'),enPassant:g.board[R('k6')].id};assert.ok(has(g,ep));const out=act(g,ep);assert.equal(out.state.board[R('k6')],undefined);
  assert.equal(out.state.board[R('l6')].seat,S);assert.equal(out.state.powerSlots[S].coil.remaining,1);
  assert.equal(out.events.filter(e=>e.effect==='cathodeRefund').length,1);assert.equal(rows(out.state,R('l6'),'cathode').length,0);
 });
 test(mode+' '+i+' Coil legal king anchor, target forced moved/no capture; no promotion',()=>{
  let g=fixture(i,mode,{h3:u('e','p')});let h=act(g,cast('coil','h2','h3')).state;assert.equal(h.board[R('h2')].seat,seat('e',i));assert.equal(h.board[R('h2')].moved,true);
  g=fixture(i,mode,{e3:u('s','r'),e4:u('e','p')});assert.ok(!has(g,cast('coil','d4','e4'))); // e pawn at rank10 -> d4 rank11, cannot ability-promote
 });
 test(mode+' '+i+' Rotor respects local diagonal ties and never targets royal/partner',()=>{
  const g=fixture(i,mode,{e5:u('s','r'),f5:u('e','p'),g6:u('e','p'),e6:u('w','p'),f4:u('n','b'),g4:u('w','p')});
  const h=act(g,cast('rotor','f5')).state;assert.ok(rows(h,R('f5'),'immobile').length);
  // FFA partner is hostile: behind f4 wins before diagonals. Teams skips it then NE.
  assert.equal(rows(h,R('f4'),'noCapture').length,mode==='ffa'?1:0);
  assert.equal(rows(h,R('g6'),'noCapture').length,mode==='teams'?1:0);
 });
}
test('source 1v1 actual Cathode after steps, token-free and exact cap',()=>{
 const g=C.newGame('gyre','volt','7k/8/8/4p3/8/2N5/8/K7 w - - 0 1',{rapid:true});g.slots.w.coil.remaining=1;
 assert.ok(C.playSpell(g,'cathode','c3','d3'));assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.playMove(g,'d3','e5'));assert.equal(g.slots.w.coil.remaining,2);
});
test('Cathode invalid capture retains marker/charge; direct noCapture and absolute protection cannot be bypassed',()=>{
 let g=set({e3:u('s','n'),f6:u('e','b')});g.powerSlots.s.coil.remaining=1;
 g=act(g,sp('cathode','e3','e4')).state;
 for(const a of [m('n8','n9'),m('g14','h14'),m('a7','a8')])g=act(g,a).state;
 for(const kind of ['noCapture','invulnerable']){
  const h=structuredClone(g),target=kind==='noCapture'?'e4':'f6';
  h.statusBook=putStatus(h.statusBook,h,{pieceId:h.board[target].id,source:'e',kind,clock:'victim-end',duration:1,value:true});
  const pre=JSON.stringify(h);assert.equal(E.applyFourAction(h,m('e4','f6')).ok,false);assert.equal(JSON.stringify(h),pre);assert.equal(rows(h,'e4','cathode').length,1);assert.equal(h.powerSlots.s.coil.remaining,1);
 }
});
