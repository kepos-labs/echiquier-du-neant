import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
let configurations=0,locked=0,unlocked=0;
for(const id of Object.keys(E.FRAMES))for(const level of [1,2,3]){
 const g=E.newGame(id,id,undefined,{rapid:true,seed:123,kitLevels:{w:level,b:level}});
 for(const c of ['w','b']){
  if(g.chess.turn()!==c){const m=E.normalMoves(g)[0];assert.ok(m,id);assert.ok(E.playMove(g,m.from,m.to,m.promotion),id);}
  const before=E.snapshot(g);
  for(const [i,sp] of E.FRAMES[id].spells.entries()){
   const context=`${id}/${c}/kit ${level}/${sp.id}`;
   const actions=E.spellActions(g,sp.id); assert.equal(E.spellUnlocked(g,sp.id),i<level,context);
   if(i>=level){assert.equal(actions.length,0,context);assert.equal(E.info(g,sp).lockedShop,true,context);locked++;}
   else{assert.equal(E.info(g,sp).lockedShop,false,context);unlocked++;}
  }
  assert.deepEqual(E.snapshot(g),before,`${id}/${c}/kit ${level}: mutated by generation`);
 }
 configurations++;
}
assert.equal(configurations,201);assert.equal(locked,402);assert.equal(unlocked,804);
console.log(`PASS ${configurations} frame/kit configurations, both colors, ${locked} locked slots, ${unlocked} unlocked slots, pure generation`);
