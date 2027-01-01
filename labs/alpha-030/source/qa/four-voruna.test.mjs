import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type)=>({seat,type,moved:true}), K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
const pos=(pieces,opts={})=>E.createFourPosition({board:{...K,...pieces},topology:'cross',kits:{s:'voruna',e:'chroma',n:'mag',w:'nezha'},experimentalKits:true,rapid:true,...opts});
function fixture(i,mode,pieces){return pos({}, {board:Object.fromEntries(Object.entries({...K,...pieces}).map(([s,p])=>[rotate(s,i),{...p,seat:c(p.seat,i)}])), mode,turn:c('s',i),kits:Object.fromEntries([['s','voruna'],['e','chroma'],['n','mag'],['w','nezha']].map(([s,k])=>[c(s,i),k]))});}
const sp=(spellId,from,to,target)=>({kind:'spell',spellId,from,to,...(target?{target}:{})}), m=(from,to)=>({kind:'move',from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function run(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function status(g,s,kind,value=true,source='e',clock='source-start',duration=2){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,clock,duration,value});}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=s=>rotate(s,i), seat=c('s',i), enemy=c('e',i), cast=(id,from,to,target)=>sp(id,r(from),r(to),target&&r(target));
 test(mode+' rotation '+i+' Dynar identity and clock',()=>{
  const g=fixture(i,mode,{e3:u('s','n')});const out=run(g,cast('dynar','e3','f4'));assert.equal(out.state.board[r('f4')].id,g.board[r('e3')].id);
  assert.deepEqual(rows(out.state,r('f4'),'typedGuard').map(x=>[x.source,x.until,x.value]),[[seat,g.turns[seat]+2,['q','r']]]);
 });
 test(mode+' rotation '+i+' Raksh two exact victim clocks and local priority',()=>{
  const g=fixture(i,mode,{e3:u('s','n'),f5:u('e','p'),f6:u('e','p'),g5:u('e','p'),e5:u('n','p')});
  const out=run(g,cast('raksh','e3','f4','f5')),h=out.state;
  assert.equal(h.board[r('f4')].seat,seat);assert.equal(rows(h,r('f5'),'noCapture')[0].until,g.turns[enemy]+1);
  assert.equal(rows(h,r('f6'),'noCapture').length,1);assert.equal(rows(h,r('g5'),'noCapture').length,0);assert.equal(rows(h,r('e5'),'noCapture').length,0);
 });
 test(mode+' rotation '+i+' Ulfrun destroys without capture callback, own isolation guard',()=>{
  const g=fixture(i,mode,{e3:u('s','n'),f5:u('e','n'),g5:u('n','p')});
  status(g,r('f5'),'absorb',true,enemy);
  const out=run(g,cast('ulfrun','e3','f4','f5')),h=out.state;
  assert.equal(h.board[r('f5')],undefined);assert.equal(rows(h,r('f4'),'invulnerable')[0].until,g.turns[seat]+2);
  assert.ok(out.events.some(x=>x.kind==='destroy'));assert.ok(!out.events.some(x=>['capture','bonus','refund'].includes(x.kind)));
  assert.equal(E.applyFourAction(g,{...cast('ulfrun','e3','f4','f5'),target:r('g5')}).ok,false);
 });
 test(mode+' rotation '+i+' isolated knight bypasses real absorption, not absolute',()=>{
  const g=fixture(i,mode,{e3:u('s','n'),f5:u('e','b')});status(g,r('f5'),'absorb',true,enemy);
  const out=run(g,m(r('e3'),r('f5')));assert.equal(out.state.board[r('f5')].seat,seat);assert.ok(out.events.some(e=>e.kind==='capture'));
  const protectedGame=structuredClone(g);status(protectedGame,r('f5'),'invulnerable',true,enemy);assert.ok(!has(protectedGame,m(r('e3'),r('f5'))));
  const nonisolated=fixture(i,mode,{e3:u('s','n'),f5:u('e','b'),g5:u('e','p')});status(nonisolated,r('f5'),'absorb',true,enemy);
  const absorb=run(nonisolated,m(r('e3'),r('f5')));assert.equal(absorb.state.board[r('f5')].seat,enemy);assert.ok(!absorb.events.some(e=>e.kind==='capture'));
 });
}
test('all maps modes rotations start and maintain legal play in mixed four-seat laboratory; public gate closed',()=>{
 let count=0;for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){
  const kits=Object.fromEntries(E.FOUR_SEATS.map((s,i)=>[s,['voruna','chroma','nezha','banshee'][(i-E.FOUR_SEATS.indexOf(firstSeat)+4)%4]]));
  let g=E.newFourGame({topology,mode,firstSeat,kits,experimentalKits:true,rapid:true});
  assert.equal(g.active.length,4);assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)));
  for(let i=0;i<4;i++){const legal=E.fourLegalActions(g);const a=legal.find(a=>a.spellId==='dynar')??legal.find(a=>a.kind==='spell')??legal[0];assert.ok(a);g=run(g,a).state;count++;}
 }
 assert.equal(count,256);assert.throws(()=>E.newFourGame({kits:{s:'voruna'}}),/kit/i);
});
test('source start and victim end expiry during real rotations; same-seat adjacency disables Ulfrun guard',()=>{
 let g=pos({e3:u('s','n'),f5:u('e','p'),f6:u('e','p')});
 g=run(g,sp('raksh','e3','f4','f5')).state;assert.ok(rows(g,'f5','noCapture').length);
 g=run(g,m('n8','n9')).state;assert.equal(rows(g,'f5','noCapture').length,0);
 g=run(g,m('g14','h14')).state;g=run(g,m('a7','a8')).state;assert.equal(g.turn,'s');
 g=run(g,sp('dynar','f4','e3')).state;
 for(const a of [m('n9','n8'),m('h14','g14'),m('a8','a7')])g=run(g,a).state;
 assert.ok(rows(g,'e3','typedGuard').length);
 for(const a of [m('h1','h2'),m('n8','n9'),m('g14','h14'),m('a7','a8')])g=run(g,a).state;
 assert.equal(rows(g,'e3','typedGuard').length,0);
 const h=run(pos({e3:u('s','n'),f5:u('e','n'),f6:u('e','p')}),sp('ulfrun','e3','f4','f5')).state;assert.equal(rows(h,'f4','invulnerable').length,0);
});
test('both kings, terrain and source restrictions: no illegal jump, king removal or fallback while a knight exists',()=>{
 const own=pos({h3:u('s','n'),h5:u('e','r'),g4:u('e','p')});
 assert.equal(E.fourIsCheck(own,'s'),false);assert.ok(!has(own,sp('ulfrun','h3','g3','g4')));assert.ok(!has(own,sp('dynar','h3','g4')));
 const ally=pos({g10:u('e','r'),g12:u('s','n'),f12:u('w','p')},{mode:'teams'});
 assert.equal(E.fourIsCheck(ally,'n'),false);assert.ok(!has(ally,sp('ulfrun','g12','f11','f12')));
 const ring=pos({e6:u('s','n'),f5:u('e','p')},{topology:'ring'});assert.ok(!has(ring,sp('ulfrun','e6','f6','f5')));
 const fallback=pos({e3:u('s','b'),f5:u('e','n')});assert.ok(has(fallback,sp('ulfrun','e3','f4','f5')));
 const knight=pos({e3:u('s','b'),d3:u('s','n'),f5:u('e','n')});status(knight,'d3','immobile',true,'e','victim-end',1);assert.ok(!has(knight,sp('ulfrun','e3','f4','f5')));
 const forbidden=pos({e3:u('s','n'),f5:u('e','q')});assert.ok(!has(forbidden,sp('ulfrun','e3','f4','f5')));
 const attacker=pos({e3:u('s','n'),f5:u('e','b')});status(attacker,'e3','noCapture',true,'e','victim-end',1);assert.ok(!has(attacker,m('e3','f5')));
 const tax=pos({e3:u('s','n'),f5:u('e','b')},{kits:{s:'voruna',e:'banshee'}});const out=run(tax,sp('ulfrun','e3','f4','f5'));assert.equal(out.state.powerSlots.s.ulfrun.readyAt,tax.turns.s+2);
});
