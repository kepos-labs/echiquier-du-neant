import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {pieceStatuses} from '../public/echiquier/presentation.mjs';
import {captureAllowed,boardMap,other} from '../public/echiquier/terrain.mjs';
const mirror=s=>s[0]+(9-Number(s[1]));
function fen(pieces,c){return Array.from({length:8},(_,i)=>{let row='',n=0;for(const f of 'abcdefgh'){const p=pieces[f+(8-i)];if(p){if(n)row+=n;n=0;row+=p;}else n++;}return row+(n||'');}).join('/')+' '+c+' - - 0 1';}
function lab(frame,c,target,attacker,from='f5'){
 const raw={a1:'K',h8:'k',d4:target,[from]:attacker.toLowerCase()},pieces=c==='w'?raw:Object.fromEntries(Object.entries(raw).map(([s,p])=>[mirror(s),p===p.toUpperCase()?p.toLowerCase():p.toUpperCase()]));
 return E.newGame(c==='w'?frame:'volt',c==='b'?frame:'volt',fen(pieces,c),{rapid:true,seed:9});
}
const play=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+' -> '+b);
const spell=(g,id,a,b=a)=>assert.ok(E.playSpell(g,id,a,b),id+' '+a+' '+b);
const can=(g,a,b)=>E.normalMoves(g,a).some(x=>x.to===b);
const fx=(g,s)=>g.fx[g.ids[s]]||{};
function testDuration(frame,power,key,target,attacker,from='f5',sync=false){
 for(const c of ['w','b']){const g=lab(frame,c,target,attacker,from),sq=c==='w'?'d4':mirror('d4'),atk=c==='w'?from:mirror(from),ownKings=c==='w'?['a1','b1']:['a8','b8'],enemyKings=c==='w'?['h8','g8']:['h1','g1'];let a=0,b=0;
  if(sync){play(g,ownKings[a],ownKings[1-a]);a=1-a;play(g,enemyKings[b],enemyKings[1-b]);b=1-b;g.frozen[g.ids[sq]]={color:c,until:20};g.fx[g.ids[sq]]={silence:20};}
  const slot=g.slots[c][power],charges=slot.remaining,sp=E.FRAMES[frame].spells.find(x=>x.id===power);spell(g,power,sq);assert.equal(slot.remaining,charges-1,frame+' charge');
  assert.equal(fx(g,sq)[key]-g.ply,3,frame+' '+c+' three half-moves after cast');assert.equal(g.chess.turn(),other(c));assert.ok(pieceStatuses(g,sq).some(s=>s.turns===2),frame+' visible duration 2');
  if(frame==='baruuk')assert.equal(g.team[c].restraint,3);if(frame==='dante')assert.equal(g.team[c].lastVerse,'light');if(frame==='temple'){assert.equal(g.team[c].lizzie,sync?1:0);assert.equal(slot.readyAt-g.turns[c],sp.cd-(sync?1:0));if(sync){assert.equal(g.frozen[g.ids[sq]],undefined);assert.equal(fx(g,sq).silence,undefined);}}
  assert.equal(can(g,atk,sq),false,frame+' first opponent turn');play(g,enemyKings[b],enemyKings[1-b]);b=1-b;assert.equal(fx(g,sq)[key]-g.ply,2);play(g,ownKings[a],ownKings[1-a]);a=1-a;
  assert.equal(fx(g,sq)[key]-g.ply,1);assert.ok(pieceStatuses(g,sq).some(s=>s.turns===1));assert.equal(can(g,atk,sq),false,frame+' second opponent turn');play(g,enemyKings[b],enemyKings[1-b]);b=1-b;assert.ok(!(fx(g,sq)[key]>g.ply));play(g,ownKings[a],ownKings[1-a]);a=1-a;assert.ok(can(g,atk,sq),frame+' capture legal third response');
 }
}
test('Ash Smoke protects exactly two opposing turns, both seats',()=>testDuration('ash','smoke','smoke','R','n'));
test('Dante Light Verse guards equal material exactly two opposing turns, both seats',()=>testDuration('dante','lightverse','guard','N','n'));
test('Baruuk Elude protects range-two capture for two turns without extra Retenue cost',()=>testDuration('baruuk','elude','elude','R','r','d6'));
test('Temple Ripper normal protects pawn capture for two turns without Sync',()=>testDuration('temple','ripper','triumph','R','p','e5'));
test('Temple Ripper Sync defy lasts two turns; purge, CD and Lizzie remain instantaneous',()=>testDuration('temple','ripper','defy','R','r','d6',true));
test('conditional protections keep their exclusions and do not become absolute',()=>{
 for(const [f,id,t,a,from]of[['ash','smoke','R','p','e5'],['dante','lightverse','N','r','d6'],['baruuk','elude','R','r','d7'],['temple','ripper','R','r','d6']]){const g=lab(f,'w',t,a,from);spell(g,id,'d4');assert.ok(captureAllowed(g,boardMap(g.chess),from,'d4',true),f+' permitted contrasting capture');assert.ok(can(g,from,'d4'));}
});
test('multi-target Dante Final Verse keeps existing one-cycle clock even when choosing one piece',()=>{for(const both of [false,true]){const g=E.newGame('dante','volt','7k/8/8/8/3N4/2R1P3/8/K7 w - - 0 1',{rapid:true,seed:9});spell(g,'lightverse','e3');play(g,'h8','g8');spell(g,'finalverse','d4',both?'c3':'d4');assert.equal(fx(g,'d4').triumph-g.ply,1);if(both)assert.equal(fx(g,'c3').triumph-g.ply,1);}});
