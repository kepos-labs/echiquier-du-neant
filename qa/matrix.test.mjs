import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
let seed=0x5EED,duels=0,actions=0,casts=0,bonuses=0;
const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
const frames=Object.keys(E.FRAMES);
for(const white of frames)for(const black of frames){
 const g=E.newGame(white,black,undefined,{rapid:true,seed:0x507EED});
 for(let i=0;i<6;i++){
  const c=g.chess.turn(),other=c==='w'?'b':'w';
  const before=JSON.stringify({...g,chess:g.chess.fen({forceEnpassantSquare:true}),seen:[...g.seen]});
  const normals=E.normalMoves(g),powers=E.availableSpells(g).flatMap(s=>E.spellActions(g,s.id).map(a=>({id:s.id,from:a.from,to:a.to})));
  assert.equal(JSON.stringify({...g,chess:g.chess.fen({forceEnpassantSquare:true}),seen:[...g.seen]}),before,white+'/'+black+' generation mutated state');
  assert.equal(new Set(powers.map(a=>JSON.stringify([a.id,a.from,a.to]))).size,powers.length,white+'/'+black+' ambiguous spell');
  if(E.outcome(g))break;
  const spell=powers.length&&(!normals.length||i%3!==2);
  const a=spell?powers[rand(powers.length)]:normals[rand(normals.length)];
  assert.ok(a,white+'/'+black+' no action in active game');
  try{assert.ok(spell?E.playSpell(g,a.id,a.from,a.to):E.playMove(g,a.from,a.to,a.promotion));}catch(e){throw Error(white+'/'+black+' ply '+i+' '+JSON.stringify({id:a.id,from:a.from,to:a.to})+': '+e.message)}
  assert.equal(E.isCheck(g,c),false,white+'/'+black+' previous mover in check');
  if(g.chess.turn()===c){assert.equal(E.isCheck(g,other),false,white+'/'+black+' bonus gave check before action');bonuses++;}
  const pieces=g.chess.board().flat().filter(Boolean);
  for(const color of ['w','b'])assert.equal(pieces.filter(p=>p.type==='k'&&p.color===color).length,1);
  assert.equal(pieces.filter(p=>p.type==='p'&&['1','8'].includes(p.square[1])).length,0);
  assert.equal(new Set(Object.values(g.ids)).size,pieces.length);
  assert.equal(Object.keys(g.ids).length,pieces.length);
  for(const slots of Object.values(g.slots))for(const slot of Object.values(slots))assert.ok(slot.remaining>=0,'negative charge');
  for(const [id,x] of Object.entries(g.offboard||{})){assert.ok(!Object.values(g.ids).includes(id),'offboard id duplicated');assert.notEqual(x.p.type,'k');}
  for(const id of Object.values(g.ids)){
   const f=g.fx[id];
   if(f?.shield&&f.shieldUntil!==undefined)assert.ok(f.shieldUntil>g.ply,'expired shield on board');
  }
  actions++;if(spell)casts++;
 }
 duels++;
}
console.log('PASS '+duels+' ordered pairings, '+actions+' actions, '+casts+' casts, '+bonuses+' bonus actions');
