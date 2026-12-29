import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
for(const color of ['w','b'])test(`Nidus ${color} Larva takes first physically eligible pawn`,()=>{
 const w=color==='w',op=w?'b':'w',sq=s=>w?s:s[0]+(9-Number(s[1]));
 const g=E.newGame(w?'nidus':'khora',w?'khora':'nidus',w?'7k/8/8/8/3P4/4p3/8/K7 b - - 0 1':'k7/8/4P3/3p4/8/8/8/7K w - - 0 1',{rapid:true,seed:1});
 const blocked=sq('d4'),second=sq('e3'),center=sq('e4'),blockedId=g.ids[blocked],secondId=g.ids[second];
 assert.ok(E.playSpell(g,'strangledome',center,center));
 assert.equal(g.terrain[blocked].owner,op);assert.equal(g.terrain[second].owner,op);
 const before=JSON.stringify(E.snapshot(g));
 assert.ok(E.spellActions(g,'larva',center).some(x=>x.to===center),'must skip earlier pawn unable to exit hostile cage');
 assert.equal(JSON.stringify(E.snapshot(g)),before);
 assert.ok(E.playSpell(g,'larva',center,center)); assert.equal(g.ids[blocked],blockedId);assert.equal(g.ids[center],secondId);assert.equal(g.chess.get(second),undefined);assert.equal(g.chess.get(center).color,op);assert.ok(E.stunnedAt(g,center));assert.equal(E.isCheck(g,color),false);
});
test('Nidus Larva retains coordinate tie-break without cage',()=>{
 const g=E.newGame('nidus','volt','7k/8/8/8/3P4/4p3/8/K7 w - - 0 1',{rapid:true,seed:1});
 const a=g.ids.d4,b=g.ids.e3;assert.ok(E.playSpell(g,'larva','e4','e4'));assert.equal(g.ids.e4,a);assert.equal(g.ids.e3,b);
});
