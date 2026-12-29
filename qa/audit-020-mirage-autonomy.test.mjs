import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
const mirror=b=>b.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
for(const color of ['w','b'])for(const mode of ['freeze','lantern'])test(`Mirage clone cannot ignore ${mode} on autonomous follow (${color})`,()=>{
 const w=color==='w',op=w?'b':'w',sq=s=>w?s:s[0]+(9-Number(s[1]));
 const base=mode==='freeze'?'7k/8/8/8/1n6/2N5/8/K2Q4':'7k/8/8/8/8/2N5/2P5/K2Q4',enemy=mode==='freeze'?'frost':'titania';
 const g=E.newGame(w?'mirage':enemy,w?enemy:'mirage',(w?base:mirror(base))+' '+op+' - - 0 1',{rapid:true,seed:1});
 const origin=sq('c3'),id=g.ids[origin];g.fx[id]={token:'clone'};
 const target=mode==='freeze'?sq('b4'):sq('c2');assert.ok(E.playSpell(g,mode==='freeze'?'avalanche':'lantern',target,target));
 if(mode==='freeze')assert.ok(E.stunnedAt(g,origin));else assert.ok(g.fx[g.ids[target]].lantern>g.ply);
 assert.ok(E.playMove(g,sq('d1'),sq('d2')));assert.equal(g.ids[origin],id,'clone remains at original square when move prohibited');
 assert.equal(g.chess.get(sq('c4')),undefined);assert.equal(E.isCheck(g,color),false);
});
test('Mirage clone follows queen normally without control',()=>{
 const g=E.newGame('mirage','titania','7k/8/8/8/8/2N5/2P5/K2Q4 w - - 0 1',{rapid:true,seed:1});const id=g.ids.c3;g.fx[id]={token:'clone'};
 assert.ok(E.playMove(g,'d1','d2'));assert.equal(g.ids.c4,id);
});
test('Mirage clone still respects an actual Khora Cage',()=>{
 const g=E.newGame('mirage','khora','7k/8/8/8/8/2N5/8/K2Q4 b - - 0 1',{rapid:true,seed:1});const id=g.ids.c3;g.fx[id]={token:'clone'};
 assert.ok(E.playSpell(g,'strangledome','c4','c4'));assert.ok(E.playMove(g,'d1','d2'));assert.equal(g.ids.c3,id);
});
test('Mirage clone is not frozen by mere Capture interdite',()=>{
 const g=E.newGame('mirage','volt','7k/8/8/8/8/2N5/8/K2Q4 w - - 0 1',{rapid:true,seed:1});const id=g.ids.c3;g.fx[id]={token:'clone',silence:2};
 assert.equal(E.stunnedAt(g,'c3'),false);assert.ok(E.playMove(g,'d1','d2'));assert.equal(g.ids.c4,id);
});
