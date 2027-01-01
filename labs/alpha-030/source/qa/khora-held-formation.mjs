// Test-only formation adapter: the same historical oracle that generated the
// static registry; no runtime fallback, no public logical admission.
import assert from 'node:assert/strict';
import {FOUR_SEATS} from '../public/echiquier/four-engine.mjs';
import {FOUR_FORMATION_REGISTRY as registry} from '../public/echiquier/four-formation-registry.mjs';
import {transposedFormation,assemble} from '../tools/four-formation-oracle.mjs';
export function prepareKhoraHeldFormation(kits,topology){
 const index=registry.topologies.indexOf(topology);assert.ok(index>=0);
 const forms=Object.fromEntries(FOUR_SEATS.map(seat=>{
  const id=kits[seat],data=registry.frames[id],row=data.maps[index];assert.equal(row[1],'PASS_CLASSICAL_FORMATION');
  const form=transposedFormation(id,topology);assert.equal(form.source.fen,data.fen);assert.equal(form.placements.length,data.count);assert.deepEqual(form.logicalUnsupported.map(u=>[u.source,u.kind]),data.logic);
  assert.ok(form.logicalUnsupported.every(u=>id==='khora'&&u.source==='d3'&&u.kind==='venari'));return [seat,form];
 }));
 const {board,manifest}=assemble(forms);
 for(const [id,p] of Object.entries(manifest))if(p.logicalKind!==p.type){assert.equal(p.id,'w:d3');board[p.square].logical='venari';p.logical='venari';p.sourceId=p.id;}
 return {board,manifest};
}
