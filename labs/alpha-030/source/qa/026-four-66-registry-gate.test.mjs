import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {FOUR_HELD_KITS} from '../public/echiquier/four-kits.mjs';
import {FOUR_FORMATION_REGISTRY} from '../public/echiquier/four-formation-registry.mjs';
const held=['atlas','caliban','grendel','jade','koumei','kullervo','nekros','nidus','oraxia','siriusorion','titania','zephyr'];
const starters=['mag','volt','excalibur'];
const sorted=v=>[...v].sort();
test('Native roster 67 modules exact; 55 historical registry candidates and 12 held descriptors',()=>{
 const registered=Object.keys(E.FOUR_KITS),fixtures=Object.keys(FOUR_HELD_KITS);assert.equal(registered.length,55);assert.deepEqual(sorted(fixtures),held);assert.equal(new Set([...registered,...fixtures]).size,67);assert.deepEqual(sorted([...registered,...fixtures]),sorted(Object.keys(FOUR_FORMATION_REGISTRY.frames)));assert.deepEqual(Object.keys(E.FOUR_STARTER_KITS),starters);
 assert.deepEqual(sorted(Object.keys(E.FOUR_EXPERIMENTAL_KITS)),sorted(registered.filter(k=>!starters.includes(k))));
 for(const frame of [...registered,...fixtures]){const descriptor=E.FOUR_KITS[frame]??FOUR_HELD_KITS[frame];const meta=descriptor.meta??descriptor;assert.ok(meta.name&&meta.passive);assert.equal(meta.spells.length,3,frame);assert.equal(new Set(meta.spells.map(s=>s.id)).size,3,frame);for(const s of meta.spells)assert.ok(s.desc?.length&&typeof s.name==='string',frame+':'+s.id);}
});
test('12 held kits never use normal constructor even with both experiment flags, nor 52 nonstarter default',()=>{
 const cfg=frame=>({kits:{s:frame,e:'mag',n:'volt',w:'excalibur'},topology:'cross',mode:'ffa'});
 for(const frame of held){assert.equal(E.FOUR_KITS[frame],undefined);assert.equal(E.FOUR_STARTER_KITS[frame],undefined);assert.equal(E.FOUR_EXPERIMENTAL_KITS[frame],undefined);assert.throws(()=>E.newFourGame({...cfg(frame),experimentalKits:true,heldKits:true}),frame);}
 for(const frame of Object.keys(E.FOUR_EXPERIMENTAL_KITS))assert.throws(()=>E.newFourGame(cfg(frame)),frame);
});
