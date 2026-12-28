import assert from 'node:assert/strict';
import {newGame,normalMoves,spellActions,snapshot,playSpell} from '../public/echiquier/engine.mjs';
import {actionPreview,zoneEdges,checkPaths} from '../public/echiquier/presentation.mjs';
const g=newGame('mag','frost',undefined,{rapid:true}); const before=snapshot(g);
const m=normalMoves(g,'e2').find(a=>a.to==='e4');
const preview=actionPreview(g,m);
assert.equal(preview.trigger,'e4');assert.ok(preview.markers.some(x=>x.square==='e4'&&x.kind==='arrival'));
assert.equal(preview.segments[0].from,'e2');assert.equal(preview.segments[0].to,'e4');
assert.deepEqual(snapshot(g),before);
const a=spellActions(g,'pull','e7').find(a=>a.to==='e5');assert.ok(actionPreview(g,a).segments.some(x=>x.kind==='push'));
assert.deepEqual(snapshot(g),before);
assert.equal(zoneEdges(['d4','e4','d5','e5']).length,8);
assert.equal(actionPreview(g,null),null);
console.log('Preview: pure, exact arrival, forced movement and perimeter');

const frost=newGame('frost','mag','4k3/4p3/8/8/8/8/8/4K2R w - - 0 1',{rapid:true});assert.ok(playSpell(frost,'freeze','e6','e6'));const cold=normalMoves(frost,'e7').find(a=>a.to==='e6');const ice=actionPreview(frost,cold);assert.equal(ice.trigger,'e6');assert.ok(ice.markers.some(x=>x.square==='e5'&&x.kind==='arrival'));assert.ok(ice.segments.some(x=>x.kind==='slide'&&x.to==='e5'));
const rhino=newGame('rhino','mag','4k3/8/8/8/4r3/8/4P3/4K3 w - - 0 1',{rapid:true});assert.ok(playSpell(rhino,'ironskin','e2','e2'));const hit=normalMoves(rhino,'e4').find(a=>a.to==='e2');const shield=actionPreview(rhino,hit);assert.ok(shield.markers.some(x=>x.kind==='shield'));assert.ok(!shield.markers.some(x=>x.kind==='removed'));assert.ok(shield.segments.some(x=>x.kind==='bounce'&&x.to==='e4'));
const zephyr=newGame('mag','zephyr','4k3/8/8/8/r2P3K/8/8/8 w - - 0 1',{rapid:true});assert.ok(checkPaths(zephyr).some(x=>x.kind==='wrap'&&x.from==='a4'&&x.to==='h4'));
console.log('Preview: ice landing, shield return, cylindrical check');
