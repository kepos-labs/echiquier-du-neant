import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_TOPOLOGIES,newFourGame,fourLegalActions,fourPowerStatus,applyFourAction,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
for(const combo of [['harrow','rhino','trinity','banshee'],['harrow','loki','nyx','ivara']])test('mixed native opening keeps exact formation, clocks and four actions '+combo.join('/'),()=>{
 for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const kits=Object.fromEntries(FOUR_SEATS.map((c,j)=>[c,combo[(i+j)%4]])),firstSeat=FOUR_SEATS[i];let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});const expected=prepareRosterFormation(kits,topology).board;if(combo.includes('rhino'))assert.deepEqual(g.board,expected);else{const geometry=board=>Object.fromEntries(Object.entries(board).map(([square,{seat,type,moved}])=>[square,{seat,type,moved}]));assert.deepEqual(geometry(g.board),geometry(expected));assert.equal(new Set(Object.values(g.board).map(p=>p.id)).size,Object.keys(g.board).length);}assert.deepEqual(g.kits,kits);assert.ok(FOUR_SEATS.every(c=>!fourIsCheck(g,c)&&fourPowerStatus(g,c).length===3));assert.deepEqual(g.statusBook,{});
  for(let turn=0;turn<4;turn++){const a=fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);const old=g.turn,raw=JSON.stringify(g),out=applyFourAction(g,a);assert.ok(out.ok);assert.equal(JSON.stringify(g),raw);assert.notEqual(out.state.turn,old);g=out.state;}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);assert.equal(g.result,null);assert.equal(g.active.length,4);
 }
});
