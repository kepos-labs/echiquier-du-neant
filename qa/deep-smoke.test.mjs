import assert from 'node:assert/strict';import * as E from '../public/echiquier/engine.mjs';
let seed=0x9e3779b9,actions=0,casts=0,bonuses=0,finished=0;
const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
const frames=Object.keys(E.FRAMES);
for(let index=0;index<frames.length;index++){
 const white=frames[index],black=frames[(index*11+23)%frames.length],g=E.newGame(white,black,undefined,{seed:0x507EED+index});
 for(let i=0;i<32;i++){
  const c=g.chess.turn(),enemy=c==='w'?'b':'w';
  const normals=E.normalMoves(g),powers=E.availableSpells(g).flatMap(s=>E.spellActions(g,s.id).map(a=>({id:s.id,from:a.from,to:a.to,bonus:a.bonus})));
  if(E.outcome(g)){finished++;break;}
  const free=powers.filter(p=>p.bonus),cast=!!(free.length||powers.length&&(!normals.length||i%3!==2)),a=free.length?free[rnd(free.length)]:cast?powers[rnd(powers.length)]:normals[rnd(normals.length)];
  assert.ok(a,white+'/'+black+' no action in active game');
  try{assert.ok(cast?E.playSpell(g,a.id,a.from,a.to):E.playMove(g,a.from,a.to,a.promotion));}catch(e){throw Error(white+'/'+black+' ply '+i+' '+JSON.stringify({id:a.id,from:a.from,to:a.to})+': '+e.message)}
  assert.equal(E.isCheck(g,c),false,white+'/'+black+' previous mover in check');
  if(g.chess.turn()===c){assert.equal(E.isCheck(g,enemy),false,white+'/'+black+' bonus gave check before action');bonuses++;}
  const pieces=g.chess.board().flat().filter(Boolean);for(const side of ['w','b'])assert.equal(pieces.filter(p=>p.type==='k'&&p.color===side).length,1);
  assert.equal(new Set(Object.values(g.ids)).size,pieces.length);assert.equal(Object.keys(g.ids).length,pieces.length);
  assert.equal(pieces.filter(p=>p.type==='p'&&['1','8'].includes(p.square[1])).length,0);
  for(const slots of Object.values(g.slots))for(const slot of Object.values(slots))assert.ok(slot.remaining>=0,'negative charge');
  for(const [id,x] of Object.entries(g.offboard||{})){assert.ok(!Object.values(g.ids).includes(id),'offboard duplicate');assert.notEqual(x.p.type,'k');}
  actions++;if(cast)casts++;
 }
}
console.log('PASS '+frames.length+' normal-gate matches, up to 32 actions each; '+actions+' actions, '+casts+' casts, '+bonuses+' bonus actions, '+finished+' finished matches');