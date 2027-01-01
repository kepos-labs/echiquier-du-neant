import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import {FOUR_SEATS,FOUR_TOPOLOGIES,createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,applyFourAction,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {statusAt,putStatus} from '../public/echiquier/four-status.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
const u=(seat,type)=>({seat,type});const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,mode='ffa',turn='s')=>createFourPosition({board:{...K,...extra},kits,mode,turn,topology:'cross',experimentalKits:true,rapid:true});
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),out=applyFourAction(g,a);assert.equal(out.ok,true,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){assert.equal(has(g,a),false);const before=JSON.stringify(g);assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
for(const mode of ['ffa','teams'])test(`Harrow Condemn is consumed versus Fury, not a latent freeze, nor passive capture reward ${mode}`,()=>{
 let g=fix({f5:u('s','n'),h6:u('w','p'),h8:u('e','r')},{s:'valkyr',e:'harrow',n:'ivara',w:'nyx'},mode);
 g=play(g,m('f5','h6')).state;assert.ok(rows(g,'h6','fury').length);
 const immune=play(g,sp('condemn','h8','h6'));assert.equal(immune.state.powerSlots.e.condemn.remaining,2);assert.equal(rows(immune.state,'h6','immobile').length,0);assert.ok(!immune.events.some(e=>e.effect==='immobile'));
 // A dormant synthetic freeze marker does not make an active Fury target actually frozen.
 const control=structuredClone(g);control.statusBook=putStatus(control.statusBook,control,{pieceId:control.board.h6.id,source:'e',kind:'immobile',clock:'victim-end',duration:1,value:true});
 const taken=play(control,m('h8','h6'));assert.ok(taken.events.some(e=>e.kind==='capture'));assert.equal(rows(taken.state,'h6','typedGuard').length,0);
 const expired=structuredClone(control);expired.statusBook[expired.board.h6.id]=expired.statusBook[expired.board.h6.id].filter(r=>r.kind!=='fury');const genuine=play(expired,m('h8','h6'));assert.equal(rows(genuine.state,'h6','typedGuard').length,1);
});
test('1v1 source Condemn cast at active Fury is consumed without frozen marker',()=>{
 const g=C.newGame('valkyr','harrow','4k3/8/5r2/5p2/3N4/8/8/4K3 w - - 0 1',{rapid:true});assert.ok(C.playMove(g,'d4','f5'));assert.ok(C.playSpell(g,'condemn','f6','f5'));assert.equal(g.slots.b.condemn.remaining,2);assert.equal(g.frozen[g.ids.f5],undefined);assert.ok(C.normalMoves(g,'f5').length);
});
test('Nyx paired purge removes Hysteria and Pacte independently, retains Pacte capture drawback and does not change sovereign geometry',()=>{
 let g=fix({f5:u('s','n'),g7:u('e','r'),f6:u('n','n'),g8:u('w','p')},{s:'valkyr',e:'harrow',n:'nyx',w:'ivara'});
 g=play(g,sp('hysteria','f5','g5')).state;g=play(g,sp('pact','g7')).state;assert.ok(rows(g,'g5','invulnerable').length);assert.ok(rows(g,'g7','absoluteGuard').length);assert.ok(rows(g,'g7','noCapture').length);
 const out=play(g,sp('bolts','g5','g7'));assert.equal(rows(out.state,'g5','invulnerable').length,0);assert.equal(rows(out.state,'g7','absoluteGuard').length,0);assert.equal(rows(out.state,'g7','noCapture').length,1);assert.ok(rows(out.state,'g5','rangeReduction').length&&rows(out.state,'g7','rangeReduction').length);
 assert.equal(fourIsCheck(out.state,'n'),false);
});
test('Actual Sonar cast before Hysteria or Pacte enables classical capture while guard remains active',()=>{
 for(const [seat,spell,target] of [['s','hysteria','f5'],['e','pact','f5']]){
  const kits={s:seat==='s'?'valkyr':'harrow',e:seat==='e'?'harrow':'valkyr',n:'nyx',w:'banshee'};
  // Mark before Hysteria, then the identity moves to f6. Mark follows.
  let g=fix({n8:undefined,n9:u('e','k'),f5:u(seat,'n'),f8:u('w','r')},kits,'ffa','w');g=play(g,sp('sonar',target)).state;
  if(seat==='s'){g=play(g,sp(spell,'f5','f6')).state;g=play(g,m('n9','n10')).state;}
  else{g=play(g,m('h1','h2')).state;g=play(g,sp(spell,'f5')).state;}
  g=play(g,m('g14','g13')).state;const at=seat==='s'?'f6':'f5';assert.ok(rows(g,at,seat==='s'?'invulnerable':'absoluteGuard').length);assert.ok(rows(g,at,'sonar').length);
  const blocked=structuredClone(g);blocked.statusBook[blocked.board[at].id]=blocked.statusBook[blocked.board[at].id].filter(r=>r.kind!=='sonar');refused(blocked,m('f8',at));
  const result=play(g,m('f8',at));assert.equal(result.state.board[at].seat,'w');assert.ok(result.events.some(e=>e.kind==='refund'&&e.effect==='sonar'));
 }
});
test('Valkyr/Harrow mixed native formation, all maps/modes/rotations and four actual opening moves',()=>{
 for(const ids of [['valkyr','harrow','rhino','banshee'],['valkyr','harrow','nyx','ivara']])for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const kits=Object.fromEntries(FOUR_SEATS.map((c,j)=>[c,ids[(i+j)%4]])),firstSeat=FOUR_SEATS[i];let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.deepEqual(g.kits,kits);assert.ok(FOUR_SEATS.every(c=>!fourIsCheck(g,c)&&fourPowerStatus(g,c).length===3));
  for(let turn=0;turn<4;turn++){const a=fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=play(g,a).state;}assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);assert.equal(g.result,null);
 }
});
test('Hysteria cannot abandon a safe allied king; Pacte is not an escape from an existing royal ray',()=>{
 let g=fix({g12:u('s','r'),g10:u('e','r')},{s:'valkyr',e:'harrow',n:'ivara',w:'nyx'},'teams');assert.equal(fourIsCheck(g,'n'),false);refused(g,sp('hysteria','g12','f12'));
 g=fix({g12:u('s','r'),g10:u('e','r')},{s:'valkyr',e:'harrow',n:'ivara',w:'nyx'},'ffa');const out=play(g,sp('hysteria','g12','f12'));assert.equal(fourIsCheck(out.state,'n'),true);
 g=fix({j8:u('s','r'),j5:u('e','n')},{s:'valkyr',e:'harrow'},'ffa','e');assert.equal(fourIsCheck(g,'e'),true);refused(g,sp('pact','j5'));
});
