import assert from 'node:assert/strict';
import {newGame,spellActions,playMove,playSpell} from '../public/echiquier/engine.mjs';
import {actionPreview,zoneEdges} from '../public/echiquier/presentation.mjs';
import {encodeCanonical} from '../public/echiquier/match-codec.mjs';
import {references} from './fixtures/a16-reference-positions.mjs';
const base=()=>newGame('octavia','volt','4k3/8/8/8/3R4/8/8/K7 w - - 0 1',{rapid:true});
function preview(g,id,from,to=from){const before=encodeCanonical(g);const a=spellActions(g,id).find(x=>x.from===from&&x.to===to);assert.ok(a,id);const p=actionPreview(g,{action:a,spellId:id,to});assert.equal(encodeCanonical(g),before);return p;}
function reference(id,n){const c=references.find(x=>x.id===id);const g=newGame(...c.frames,c.fen,{rapid:true,seed:12345,...c.options});for(const a of c.steps.slice(0,n))assert.equal(a.kind==='move'?playMove(g,a.from,a.to,a.promotion):playSpell(g,a.spellId,a.from,a.to),a.ok);const a=c.steps[n];return preview(g,a.spellId,a.from,a.to);}
const cases={
 freeze(){const p=reference('R26',0);assert.match(p.summary,/2 tours.*3 demi-coups/);assert.deepEqual(p.zones.find(z=>z.kind==='ice').squares,['d6']);},
 avalanche(){const g=newGame('frost','mag','4k3/8/8/3n4/2PR4/8/8/K7 w - - 0 1',{rapid:true});const p=preview(g,'avalanche','d4');assert.match(p.focus,/Immobilisation alliée : c4.*1 tour personnel/);assert.match(p.focus,/Immobilisation adverse : d5.*1 tour personnel/);assert.ok(!p.markers.some(m=>m.square==='d4'&&m.kind==='root'));},
 bonus(){const p=reference('R29',6);assert.match(p.summary,/Action gratuite/);assert.match(p.summary,/charge normale conservée/i);assert.match(p.summary,/bonus consommé/i);assert.match(p.summary,/tour conservé/i);},
 inferno(){const p=reference('R30',4);assert.match(p.summary,/Ressuscite.*Pion.*e2/i);assert.match(p.summary,/1 Flamme/);assert.equal(p.markers.find(m=>m.square==='e2').id,'w:e2');},
 mallet(){const p=preview(base(),'mallet','a7');assert.match(p.summary,/Maillet.*3 tours.*5 demi-coups/);},
 ampli(){const p=preview(base(),'amp','b7');const z=p.zones.find(z=>z.kind==='amp');assert.deepEqual([...z.squares].sort(),['a6','a7','a8','b6','b7','b8','c6','c7','c8']);assert.equal(zoneEdges(z.squares).length,12);assert.match(p.summary,/Centre Ampli : b7/);},
 cage(){const g=newGame('khora','volt','4k3/8/8/8/3R4/8/8/K7 w - - 0 1',{rapid:true});const p=preview(g,'strangledome','b7');assert.deepEqual(p.zones.find(z=>z.kind==='cage').squares.sort(),['a7','b6','b8','c7']);assert.match(p.summary,/2 tours.*3 demi-coups/);}
};
let fails=0;for(const [id,fn] of Object.entries(cases)){try{fn();console.log('PASS',id);}catch(e){fails++;console.log('FAIL',id,e.message);}}assert.equal(fails,0,'strict readability contracts');
