import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import * as E from '../public/echiquier/engine.mjs';
const lab=(frame,fen,op='volt')=>E.newGame(frame,op,fen+' 0 1',{rapid:true,seed:9});
const has=(g,id,from,to=from)=>E.spellActions(g,id,from).some(a=>a.to===to);
const sp=(g,id,from,to=from)=>assert.ok(E.playSpell(g,id,from,to),id);
const fx=(g,s)=>g.fx[g.ids[s]]||{};
test('official P1-P3 audit has 123 existing test references and unchanged ability metadata outside approved Immolation',()=>{
 const tiers=E.FRAME_TIERS.slice(0,3);assert.deepEqual(tiers.map(t=>t.keys.length),[3,14,24]);
 const ids=tiers.flatMap(t=>t.keys),evidence=JSON.parse(readFileSync(new URL('./tactical-test-evidence.json',import.meta.url),'utf8'));
 const projection=ids.map(id=>[id,E.FRAMES[id].spells.map(({desc,...meta})=>meta)]);
 // Approved Alpha 0.19 Ember rebalance only; preserve the historical metadata digest.
 const immolate=projection.find(([id])=>id==='ember')[1].find(p=>p.id==='immolate');assert.equal(immolate.uses,3);assert.equal(immolate.unlock,8);immolate.uses=8;immolate.unlock=1;
 assert.equal(createHash('sha256').update(JSON.stringify(projection)).digest('hex'),'9ce7b371a669ceceafc18597d21a44b63ef569732aa6ea8fb6f4732aa983e9cc');
 let count=0;for(const id of ids)for(const spell of E.FRAMES[id].spells){assert.ok(spell.desc.length>0&&evidence[id+':'+spell.id],id+':'+spell.id);count++;}assert.equal(count,123);
});
test('Crush anchor excludes king; Blind permits blocked line from own nonroyal',()=>{
 let g=lab('mag','7k/8/8/3pp3/8/3K4/8/8 w - -');assert.equal(has(g,'crush','d5','e5'),false);
 g=lab('mag','7k/8/8/3pp3/R7/3K4/8/8 w - -');assert.equal(has(g,'crush','d5','e5'),true);
 g=lab('excalibur','7k/8/8/3n4/3P4/3R4/8/K7 w - -');assert.equal(has(g,'blind','d3','d5'),true);sp(g,'blind','d3','d5');assert.ok(E.stunnedAt(g,'d5'));
});
test('Inferno destination is restricted to first two rows, pawn to starting row',()=>{
 const g=lab('ember','7k/8/8/8/8/8/3P4/K7 w - -');g.flames.w=3;g.grave.w=[{type:'n',color:'w',id:'lost-n'},{type:'p',color:'w',id:'lost-p'}];
 const n=E.spellActions(g,'inferno','grave:lost-n'),p=E.spellActions(g,'inferno','grave:lost-p');
 assert.ok(n.length&&p.length);assert.ok(n.every(a=>['1','2'].includes(a.to[1])));assert.ok(p.every(a=>a.to[1]==='2'));
});
test('Protea Cadence free charge still consumes personal turn and starts cooldown',()=>{
 const g=lab('protea','7k/8/8/8/8/8/P7/K7 w - -');g.team.w.cadenceReady=true;g.slots.w.fan.remaining=0;
 sp(g,'fan','d4','e4');assert.equal(g.slots.w.fan.remaining,0);assert.equal(g.turns.w,1);assert.equal(g.chess.turn(),'b');assert.equal(g.slots.w.fan.readyAt,4);
});
test('Pillage protects through two opposing turns; Hakchum threshold is at least 3 Glaces',()=>{
 const g=lab('hildryn','7k/8/3r4/8/3R4/8/8/K7 w - -','rhino');g.fx[g.ids.d6]={shield:true,shieldUntil:10};
 sp(g,'pillage','d4','d6');assert.equal(fx(g,'d6').shield,undefined);assert.equal(fx(g,'d4').triumph,4);assert.equal(fx(g,'d4').pillageHeavy,4);
 const h=E.newGame('narin','volt');h.turns.w=9;h.team.w.ice=4;assert.equal(E.info(h,E.FRAMES.narin.spells[2]).wait,0);
});
test('Citrine extras are automatic and spend shards; Nokko refresh resets trigger, not charges',()=>{
 const g=lab('citrine','7k/8/8/8/2npn3/8/3R4/K7 w - -');g.team.w.shards=3;
 sp(g,'crystallize','d2','d4');assert.equal(g.team.w.shards,0);for(const s of ['c4','d4','e4'])assert.ok(E.stunnedAt(g,s)&&fx(g,s).crystallizedUntil>g.ply);
 const n=lab('nokko','7k/8/8/3np3/4N3/3R4/8/K7 w - -');n.fx[n.ids.e4]={token:'mushroom_amanite',expires:8,amaniteUsed:true};n.slots.w.amanite.remaining=1;
 sp(n,'sporesource','d3','d5');assert.equal(n.slots.w.amanite.remaining,1);assert.equal(fx(n,'e4').amaniteUsed,false);assert.equal(E.stunnedAt(n,'e5'),true);
});
test('Hydroid arrival strips ordinary shield and reduces enemy reach; Octavia active Mallet imposes Amp centre',()=>{
 const g=lab('hydroid','7k/8/4r3/8/8/3R4/8/K7 w - -');g.fx[g.ids.e6]={shield:true,shieldUntil:12};sp(g,'tempest','d4','e4');assert.ok(E.playMove(g,'e6','e4'));assert.equal(fx(g,'e4').shield,undefined);assert.ok(fx(g,'e4').floodSlow>g.turns.b);
 const o=lab('octavia','7k/8/3r4/8/3N4/8/8/K7 w - -');o.fx[o.ids.d4]={token:'mallet',expires:8};assert.equal(has(o,'amp','d4'),true);assert.equal(has(o,'amp','e4'),false);
});
