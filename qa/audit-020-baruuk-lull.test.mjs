import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
const lab=(w,fen)=>E.newGame(w,'baruuk',fen+' w - - 0 1',{rapid:true,seed:9});
const cast=(g,id,s)=>assert.equal(E.playSpell(g,id,s),true,id+' '+s);
const move=(g,a,b)=>assert.equal(E.playMove(g,a,b),true,a+' '+b);
const has=(g,s)=>E.spellActions(g,'lull',s).length>0;

test('Berceuse refuses an anchor with only an immolated enemy (no charge or restraint spent)',()=>{
 const g=lab('ember','7k/8/8/3N4/3b4/8/8/7K');
 cast(g,'immolate','d5');
 const before={...g.slots.b.lull};
 assert.equal(has(g,'d4'),false);
 assert.equal(E.playSpell(g,'lull','d4'),false);
 assert.equal(g.team.b.restraint,4);
 assert.deepEqual(g.slots.b.lull,before);
});
test('Berceuse counts one susceptible enemy rather than the adjacent Immolation',()=>{
 const g=lab('ember','7k/8/8/3N4/3bP3/8/8/7K');
 cast(g,'immolate','d5');cast(g,'lull','d4');
 assert.equal(g.team.b.restraint,3);
 assert.equal(E.normalMoves(g,'e4').length,0);
 assert.ok(E.normalMoves(g,'d5').length>0);
 assert.equal(g.frozen[g.ids.d5],undefined);
});
test('Berceuse fills its two-target quota after skipping the immune north neighbor',()=>{
 const g=lab('ember','7k/8/8/3N4/3bP3/3P4/8/7K');
 cast(g,'immolate','d5');cast(g,'lull','d4');
 assert.equal(g.team.b.restraint,2);
 assert.equal(E.frozenAt(g,'d3'),true);
 assert.equal(E.frozenAt(g,'e4'),true);
 assert.equal(E.frozenAt(g,'d5'),false);
 assert.ok(E.normalMoves(g,'d5').length>0);
});
test('Berceuse refuses an anchor with only a currently Effigy-protected enemy',()=>{
 const g=lab('chroma','7k/8/8/3R4/5b2/8/8/7K');
 cast(g,'effigy','d5');move(g,'f4','e5');move(g,'h1','g1');
 assert.equal(g.ply,3);
 assert.ok(g.fx[g.ids.d5].chromaEffigy>g.ply);
 assert.equal(has(g,'e5'),false);
 assert.equal(E.playSpell(g,'lull','e5'),false);
 assert.equal(g.team.b.restraint,4);
});
