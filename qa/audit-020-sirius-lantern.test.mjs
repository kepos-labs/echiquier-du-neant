import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
const base='7k/8/6p1/8/3PQ3/8/1Q6/K7';
const mirror=b=>b.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
const dist=(a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(Number(a[1])-Number(b[1])));
for(const color of ['w','b'])test(`Sirius and Orion: Titania Lantern constrains autonomous step (${color})`,()=>{
 const w=color==='w',op=w?'b':'w',sq=s=>w?s:s[0]+(9-Number(s[1]));
 const g=E.newGame(w?'siriusorion':'titania',w?'titania':'siriusorion',(w?base:mirror(base))+' '+op+' - - 0 1',{rapid:true,seed:1});
 const orion=g.ids[sq('e4')],lantern=sq('d4');g.fx[g.ids[sq('b2')]]={brother:'sirius'};g.fx[orion]={brother:'orion'};
 assert.ok(E.playSpell(g,'lantern',lantern,lantern));
 const origin=sq('e4');assert.equal(dist(origin,lantern),1);
 const before=JSON.stringify(E.snapshot(g)),moves=E.normalMoves(g,sq('b2'));
 assert.ok(moves.some(m=>m.to===sq('b3')));assert.equal(JSON.stringify(E.snapshot(g)),before);
 assert.ok(E.playMove(g,sq('b2'),sq('b3')));
 const actual=Object.keys(g.ids).find(s=>g.ids[s]===orion);assert.ok(actual,'Orion identity retained');
 assert.ok(dist(actual,lantern)<=1,`Orion cannot leave Lantern area: ${origin} → ${actual}`);
 assert.equal(actual,origin,'no permitted score-improving candidate here: no autonomous move');assert.equal(E.isCheck(g,color),false);assert.equal(E.isCheck(g,op),false);
});
test('no Lantern preserves earlier autonomous destination',()=>{
 const g=E.newGame('siriusorion','titania',base+' w - - 0 1',{rapid:true,seed:1});const orion=g.ids.e4;g.fx[g.ids.b2]={brother:'sirius'};g.fx[orion]={brother:'orion'};
 assert.ok(E.playMove(g,'b2','b3'));assert.equal(g.ids.f5,orion);
});
