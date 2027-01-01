import {test} from 'node:test';import assert from 'node:assert/strict';
import {newFourGame,FOUR_SEATS,FOUR_MAPS,FOUR_STARTER_KITS,fourLegalActions,fourIsCheck,applyFourAction,fourCell,fourOutcome} from '../public/echiquier/four-engine.mjs';
const rot=([x,y])=>[13-y,x],sq=([x,y])=>String.fromCharCode(97+x)+(y+1),orbit=(p,i)=>{for(let j=0;j<i;j++)p=rot(p);return sq(p);};
const outpost=(topology,i)=>topology==='expedition'?Array.from({length:6},(_,j)=>orbit([3+j%3,3+Math.floor(j/3)],i)):[orbit([1,0],i),orbit([0,1],i)];
const roster=['b','b','k','n','n','p','p','p','p','p','p','p','p','q','r','r'];
test('corrected split spawns keep full material, no initial check/capture, no first-action royal threat under every rotation and mode',()=>{
 for(const topology of ['expedition','island_deployment'])for(const mode of ['ffa','teams'])for(const [i,seat] of FOUR_SEATS.entries()){
  const g=newFourGame({topology,mode,firstSeat:seat}),pieces=Object.values(g.board).filter(p=>p.seat===seat);
  assert.deepEqual(pieces.map(p=>p.type).sort(),roster);assert.equal(Object.keys(g.board).length,64);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  const a=fourLegalActions(g);assert.equal(a.length,topology==='expedition'?29:20);assert.ok(a.every(x=>!g.board[x.to]));
  assert.equal(g.board[orbit([6,0],i)].type,'k');assert.equal(g.board[orbit([6,0],i)].moved,true);
  for(const intent of a){const r=applyFourAction(g,intent);assert.ok(r.ok);assert.equal(fourOutcome(r.state),null);assert.equal(r.state.active.length,4);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(r.state,s)),JSON.stringify({topology,mode,seat,intent}));}
 }
});
test('split groups have 10+6 and 14+2, correct terrain, no roque, and every relay reserve can deploy immediately',()=>{
 for(const topology of ['expedition','island_deployment'])for(const [i,seat] of FOUR_SEATS.entries()){
  const g=newFourGame({topology,firstSeat:seat}),det=outpost(topology,i);
  assert.ok(det.every(s=>g.board[s]?.seat===seat&&g.board[s].moved));assert.equal(Object.values(g.board).filter(p=>p.seat===seat).length-det.length,topology==='expedition'?10:14);
  const a=fourLegalActions(g);assert.ok(!a.some(x=>x.castle));
  if(topology==='expedition'){
   assert.equal(FOUR_MAPS[topology].holes.length,36);assert.equal(Object.keys(FOUR_MAPS[topology].clusters).length,0);assert.ok(!a.some(x=>x.kind==='breach'||x.kind==='teleport'));
   assert.ok(det.some(s=>a.some(x=>x.from===s)),'detachment can act immediately');
  }else{
   assert.equal(a.filter(x=>x.kind==='teleport').length,2);
   for(const s of det){const t=a.find(x=>x.kind==='teleport'&&x.from===s);assert.ok(t);assert.equal(fourCell(g,t.to),'empty');const n=applyFourAction(g,t).state;assert.equal(n.board[t.to].id,g.board[s].id);assert.equal(n.turns[seat],1);}
   const corners=Array.from({length:4},(_,j)=>orbit([j%2,Math.floor(j/2)],i));
   assert.deepEqual(corners.filter(s=>g.board[s]?.seat===seat).sort(),det.slice().sort());
  }
 }
});
test('starter first-turn actions cannot mate or check any camp before they play on either corrected map',()=>{
 for(const topology of ['expedition','island_deployment'])for(const mode of ['ffa','teams'])for(const seat of FOUR_SEATS)for(const kit of Object.keys(FOUR_STARTER_KITS)){
  const g=newFourGame({topology,mode,firstSeat:seat,kits:Object.fromEntries(FOUR_SEATS.map(c=>[c,c===seat?kit:'classic']))});
  for(const a of fourLegalActions(g)){const n=applyFourAction(g,a).state;assert.equal(n.active.length,4);assert.equal(n.result,null);assert.ok(n.active.every(c=>!fourIsCheck(n,c)),JSON.stringify({topology,mode,seat,kit,a}));}
 }
});
