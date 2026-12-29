import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {boardMap,protectionPurge} from '../public/echiquier/terrain.mjs';
const lab=op=>E.newGame('hildryn',op,undefined,{rapid:true,seed:9});
const move=(g,a,b)=>assert.equal(E.playMove(g,a,b),true,a+' '+b);
const moves=(g,seq)=>{for(const u of seq.split(' '))move(g,u.slice(0,2),u.slice(2));};
const cast=(g,a,b)=>assert.equal(E.playSpell(g,'pillage',a,b),true,a+' '+b);
const fx=(g,s)=>g.fx[g.ids[s]]||{};
const heavy=(g,s)=>fx(g,s).pillageHeavy>g.ply;
const strip=(g,s)=>protectionPurge(g,boardMap(g.chess),s,'w');

test('Pillage cannot steal the same Jade grace twice while the pawn and Seraph do not move',()=>{
 const g=lab('jade');moves(g,'d2d4 a7a6');cast(g,'d4','d6');
 assert.ok(heavy(g,'d4'));assert.equal(fx(g,'d6').stripJade,'d6');
 moves(g,'b7b6 h2h3 h7h6 g2g3 g7g6 f2f3 f7f6 a2a3 e7e6 b2b3 c7c6');
 assert.equal(fx(g,'d6').stripJade,'d6');assert.equal(g.ply,14);
 const beforeHeavy=fx(g,'d4').pillageHeavy;assert.ok(beforeHeavy<=g.ply);
 cast(g,'d4','d6');
 assert.equal(heavy(g,'d4'),false);
 assert.ok(fx(g,'d4').triumph>g.ply); // base Pillage protection still valid
});
test('Pillage cannot steal the same stationary Oraxia edge protection twice',()=>{
 const g=lab('oraxia');moves(g,'a2a4 b7b6');cast(g,'a4','a7');
 assert.ok(heavy(g,'a4'));assert.equal(fx(g,'a7').stripWeaver,'a7');
 moves(g,'c7c6 h2h3 g7g6 g2g3 f7f6 f2f3 d7d6 b2b3 e7e6 c2c3 d8d7');
 assert.equal(fx(g,'a7').stripWeaver,'a7');assert.ok(!heavy(g,'a4'));
 cast(g,'a4','a7');assert.equal(heavy(g,'a4'),false);assert.ok(fx(g,'a4').triumph>g.ply);
});
test('Pillage can steal a genuinely restored Weaver edge protection after the target moves away and returns',()=>{
 const g=lab('oraxia');moves(g,'a2a4 b7b6');cast(g,'a4','a7');
 moves(g,'a7a8 h2h3 a8a7 g2g3 g7g6 f2f3 f7f6 b2b3 e7e6 c2c3 d7d6');
 assert.equal(fx(g,'a7').stripWeaver,undefined);
 cast(g,'a4','a7');assert.ok(heavy(g,'a4'));assert.equal(fx(g,'a7').stripWeaver,'a7');
});
test('Protection-purge helper recognizes current Caliban Adaptation only before stripping this timer',()=>{
 const g=lab('caliban');moves(g,'e2e4 d7d5 e4d5 a7a6');
 const active=g.team.b.adaptUntil;
 assert.ok(active>g.ply);assert.deepEqual(strip(g,'c8'),{active:true,keys:[],extras:{stripAdapt:active}});
 // Isolated same-phase helper check: simulate the caller-applied strip marker.
 // No real sequential same-timer action is asserted for this synthetic case.
 g.fx[g.ids.c8]={...fx(g,'c8'),stripAdapt:active};
 assert.deepEqual(strip(g,'c8'),{active:false,keys:[],extras:{}});
 g.team.b.adaptUntil=active+2;
 assert.deepEqual(strip(g,'c8'),{active:true,keys:[],extras:{stripAdapt:active+2}});
});
