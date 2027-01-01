import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {newFourGame,FOUR_SEATS,FOUR_MAPS,fourLegalActions,fourIsCheck,applyFourAction,fourOutcome} from '../public/echiquier/four-engine.mjs';
function rough(g,i){const board={...g.board},p=board[i.from];assert.ok(['move','teleport'].includes(i.kind));
 delete board[i.from];if(i.enPassant){const entry=Object.entries(board).find(([,p])=>p.id===i.enPassant);assert.ok(entry);delete board[entry[0]];}
 board[i.to]={...p,type:i.promotion??p.type,moved:true};return {...g,board};}
const rot=(s,n)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let i=0;i<n;i++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const normalized=g=>Object.entries(g.board).map(([s,p])=>[s,p.seat,p.type,p.moved]).sort((a,b)=>a[0].localeCompare(b[0]));
test('the split first-three-ply safety oracle covers each cyclic starting seat by exact rotational symmetry',()=>{
 for(const topology of ['expedition','island_deployment'])for(const mode of ['teams','ffa']){
  const base=newFourGame({topology,mode,firstSeat:'s'}),actions=fourLegalActions(base);
  for(const [n,seat] of FOUR_SEATS.entries()){
   const g=newFourGame({topology,mode,firstSeat:seat}),rotated=normalized(base).map(([s,c,type,moved])=>[rot(s,n),FOUR_SEATS[(FOUR_SEATS.indexOf(c)+n)%4],type,moved]).sort((a,b)=>a[0].localeCompare(b[0]));
   assert.deepEqual(normalized(g),rotated);
   assert.deepEqual(fourLegalActions(g).map(a=>JSON.stringify(a)).sort(),actions.map(a=>JSON.stringify({...a,from:rot(a.from,n),to:rot(a.to,n)})).sort());
   assert.deepEqual(FOUR_MAPS[topology].holes.map(s=>rot(s,n)).sort(),FOUR_MAPS[topology].holes.slice().sort());
   const pairs=p=>p.map(a=>a.slice().sort().join(':')).sort();assert.deepEqual(pairs(FOUR_MAPS[topology].portals.map(p=>p.map(s=>rot(s,n)))),pairs(FOUR_MAPS[topology].portals));
  }
 }
});
test('all classic first-three action lines: no mat or royal check on a never-played camp at the third action',()=>{
 for(const topology of ['expedition','island_deployment'])for(const mode of ['teams','ffa']){
  const first=newFourGame({topology,mode,firstSeat:'s'});let examined=[0,0,0],checked=0;
  for(const a of fourLegalActions(first)){examined[0]++;const x=applyFourAction(first,a).state;assert.equal(x.active.length,4);assert.equal(x.result,null);
   for(const b of fourLegalActions(x)){examined[1]++;const y=applyFourAction(x,b).state;assert.equal(y.active.length,4);assert.equal(y.result,null);
    for(const c of fourLegalActions(y)){examined[2]++;
     // No castles/obstacles/spells on these classical starts; this board delta
     // matches the exact attacks oracle. Only inspect the expensive actual
     // settlement if a never-played camp is in check; otherwise mat is impossible.
     const z=rough(y,c),unplayed=z.active.filter(s=>z.turn!==s&&z.turns[s]===0);
     if(!unplayed.some(s=>fourIsCheck(z,s)))continue;checked++;
     const r=applyFourAction(y,c).state;assert.equal(r.active.length,4);assert.equal(r.result,null);
    }
   }
  }
  assert.deepEqual(examined,topology==='expedition'?[29,842,24447]:[20,394,7760]);assert.equal(checked,0);
 }
});
const stable=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const hash=v=>createHash('sha256').update(stable(v)).digest('hex');
const publicState=g=>{const {seen,...p}=g;return p;};
test('four independent real HTTP clients: corrected split map archived matches reproduce all 691 actions',async()=>{
 const d=new URL('./replays/four-split-corrected/',import.meta.url),names=await readdir(d);assert.equal(names.length,4);let total=0;
 for(const name of names){const r=JSON.parse(await readFile(new URL(name,d),'utf8'));let g=newFourGame({topology:r.topology,mode:r.mode,firstSeat:r.firstSeat});assert.equal(hash(publicState(g)),r.verified.initialHash);
  for(const a of r.sequence){assert.equal(g.turn,a.seat);assert.equal(g.ply+1,a.seq);const n=applyFourAction(g,a.intent);assert.ok(n.ok);assert.deepEqual(n.events,a.events);g=n.state;assert.equal(hash(publicState(g)),a.hash);total++;}
  assert.deepEqual(fourOutcome(g),r.summary.result);assert.equal(!fourOutcome(g),r.summary.censored);assert.equal(hash(publicState(g)),r.summary.finalHash);
  assert.ok(FOUR_SEATS.every(c=>r.metrics.seatActions[c]>0));
  if(r.topology==='island_deployment')assert.equal(r.metrics.reserveMoved.length,8);
 }
 assert.equal(total,691);
});
