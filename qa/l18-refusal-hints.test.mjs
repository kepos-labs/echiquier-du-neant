import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,normalMoves,spellActions,snapshot} from '../public/echiquier/engine.mjs';
import {refusalHint} from '../public/echiquier/presentation.mjs';
import {references} from './fixtures/a16-reference-positions.mjs';

const build=(id)=>{const c=references.find(x=>x.id===id);return newGame(...c.frames,c.fen,{rapid:true,seed:12345,...c.options});};
const make=(fen,w='mag',b='volt',options={})=>newGame(w,b,fen,{rapid:true,seed:9,...options});
const normal=(g,a,b)=>normalMoves(g,a).some(m=>m.to===b);
const power=(g,id,a,b)=>spellActions(g,id,a).some(m=>m.to===b);
const hint=(g,...args)=>{const before=snapshot(g),h=refusalHint(g,...args);assert.deepEqual(snapshot(g),before,'refusal preserves complete snapshot including repetition and rolls');return h;};
const pin=/exposerait ton Roi/i, transit=/roque.*case traversée.*attaquée/i, ally=/Attraction.*pion adverse.*pas ton pion/i;

test('R01: pseudo-légal qui expose le Roi, diagnostic prouvé',()=>{
 const g=build('R01');assert.equal(normal(g,'e2','d2'),false);assert.match(hint(g,'d2','e2'),pin);
});
test('R01 voisins: impossibilité géométrique ou coup autorisé, pas de diagnostic de clouage',()=>{
 const g=build('R01');assert.equal(normal(g,'e2','d3'),false);assert.doesNotMatch(hint(g,'d3','e2'),pin);
 assert.equal(normal(g,'e2','e3'),true);assert.doesNotMatch(hint(g,'e3','e2'),pin);
 const h=make('k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1');h.terrain.d2={kind:'wall',owner:'b',until:5};
 assert.equal(normal(h,'e2','d2'),false);assert.doesNotMatch(hint(h,'d2','e2'),pin);
});
test('états complexes et géométrie variant: préserver le refus générique',()=>{
 const g=build('R01');g.terrain.a3={kind:'wall',owner:'b',until:5};
 assert.equal(normal(g,'e2','d2'),false);assert.doesNotMatch(hint(g,'d2','e2'),pin);
 const h=make('k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1','zephyr','volt');
 assert.equal(normal(h,'e2','d2'),false);assert.doesNotMatch(hint(h,'d2','e2'),pin);
});
test('R10: roque dont f1 traversée est attaquée',()=>{
 const g=build('R10');assert.equal(normal(g,'e1','g1'),false);
 const h=hint(g,'g1','e1');assert.match(h,transit);assert.match(h,/f1/i);
});
test('grand roque noir: case d8 traversée attaquée',()=>{
 const g=make('r3k3/8/8/8/8/8/8/3R3K b q - 0 1');
 assert.equal(normal(g,'e8','c8'),false);const h=hint(g,'c8','e8');assert.match(h,transit);assert.match(h,/d8/i);
});
test('R10 voisins: absence de droit, trajet occupé, roi en échec, arrivée seule attaquée',()=>{
 for(const fen of ['k4r2/8/8/8/8/8/8/4K2R w - - 0 1','k4r2/8/8/8/8/8/8/4KB1R w K - 0 1','k3r3/8/8/8/8/8/8/4K2R w K - 0 1','k5r1/8/8/8/8/8/8/4K2R w K - 0 1']){
  const g=make(fen);assert.equal(normal(g,'e1','g1'),false);assert.doesNotMatch(hint(g,'g1','e1'),transit);
 }
 const g=build('R10');g.fx[g.ids.h1]={hasMoved:true};assert.equal(normal(g,'e1','g1'),false);assert.doesNotMatch(hint(g,'g1','e1'),transit);
});
test('R16: Attraction, source alliée au premier clic et dans la commande complète',()=>{
 const g=build('R16');assert.equal(power(g,'pull','e4','e2'),false);
 assert.match(hint(g,'e4',null,'pull'),ally);assert.match(hint(g,'e2','e4','pull'),ally);
});
test('Attraction: pion adverse et arrivée occupée ou trajet bloqué ne sont pas un refus d’allégeance',()=>{
 const a=build('R13');assert.equal(power(a,'pull','e6','e4'),false);assert.doesNotMatch(hint(a,'e4','e6','pull'),ally);
 const b=make('4k3/8/4p3/8/4P3/8/8/4K3 w - - 0 1');assert.equal(power(b,'pull','e6','e4'),false);assert.doesNotMatch(hint(b,'e4','e6','pull'),ally);
 const c=make('4k3/8/4p3/8/4P3/8/8/4K3 w - - 0 1','mag','volt',{rapid:false});assert.doesNotMatch(hint(c,'e4',null,'pull'),ally);
});
test('Koumei: refus générique sans tirage, catégories ou indices futurs',()=>{
 const g=make('4k3/8/4p3/8/4P3/8/8/4K3 w - - 0 1','koumei','volt');
 const index=g.rollIndex;for(const spell of ['kumihimo','omikuji','bunraku']){
  assert.match(hint(g,'a1',null,spell),/cible indisponible/);
 }
 assert.equal(g.rollIndex,index);assert.equal(g.log.length,0);
});
