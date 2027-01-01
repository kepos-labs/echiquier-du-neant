import assert from 'node:assert/strict';
import {test} from 'node:test';
import {maps,evaluate,rotate} from '../tools/four-map-lab.mjs';
test('all maps have four symmetric formations and geometry',()=>{
 for(const m of maps){const r=evaluate(m);assert.equal(r.spawnSquares,64,m.id);assert.equal(r.symmetric,true,m.id);assert.equal(r.componentsWithPortals,1,m.id);assert.equal(r.portalEndpointInSpawn,false,m.id);assert.equal(r.initialGeometricKingThreats,0,m.id);}
});
test('cross and obstacles share initial topology, then open 36 cells',()=>{
 const a=evaluate(maps[0]),b=evaluate(maps[1]);assert.equal(a.initial,160);assert.equal(b.initial,160);assert.equal(b.open,196);assert.deepEqual(a.adjacentFront,b.adjacentFront);assert.ok(b.openAdjacentFront<=b.adjacentFront);
});
test('islands require their designated teleport, ring has no portal',()=>{
 const i=evaluate(maps.find(m=>m.id==='archipel')),r=evaluate(maps.find(m=>m.id==='anneau'));assert.equal(i.componentsWalking,5);assert.equal(i.componentsWithPortals,1);assert.equal(i.portals,8);assert.equal(r.portals,0);assert.ok(r.orthOppositeFront>evaluate(maps[0]).orthOppositeFront);
});
test('rotation returns to origin',()=>{let p=[3,8];for(let j=0;j<4;j++)p=rotate(p,14);assert.deepEqual(p,[3,8]);});
