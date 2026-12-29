import assert from 'node:assert/strict';
import {newGame,normalMoves,spellActions} from '../public/echiquier/engine.mjs';
import {actionPreview,pieceStatuses,terrainToken} from '../public/echiquier/presentation.mjs';
import {encodeCanonical} from '../public/echiquier/match-codec.mjs';
const lab=(w,fen,b='volt')=>newGame(w,b,fen+' 0 1',{rapid:true});
function power(g,id,from,to=from){const a=spellActions(g,id).find(x=>x.from===from&&x.to===to);assert.ok(a,id);const old=encodeCanonical(g);const p=actionPreview(g,{action:a,spellId:id,to});assert.equal(encodeCanonical(g),old);return p;}
const text=p=>[p.summary,p.focus].join(' · ');
const frost=lab('frost','4k3/8/8/3n4/2PR4/8/8/K7 w - -');
const avalanche=power(frost,'avalanche','d4');assert.match(text(avalanche),/Immobilisation alliée : c4/);assert.match(text(avalanche),/Immobilisation adverse : d5/);assert.doesNotMatch(text(avalanche),/Gel allié|Gel adverse/);assert.ok(avalanche.markers.some(m=>m.square==='c4'&&m.kind==='root'));
const rook=lab('volt','7k/8/8/3n4/3R4/8/8/K7 w - -');const take=actionPreview(rook,normalMoves(rook,'d4').find(x=>x.to==='d5'));assert.match(take.summary,/Capture en d5/);assert.ok(take.markers.some(m=>m.kind==='removed'&&m.square==='d5'));
const bry=lab('brysko','7k/8/8/3n4/3R4/8/8/K7 w - -');const kill=power(bry,'corebreaker','d4','d5');assert.match(kill.summary,/Retrait en d5/);assert.doesNotMatch(kill.summary,/Capture en d5/);
const gr=lab('grendel','7k/8/8/3n4/3R4/8/8/K7 w - -');const eat=power(gr,'feast','d4','d5');assert.match(eat.summary,/Stockage : Ventre en d5/);assert.match(eat.focus,/Compteurs suspendus/);assert.ok(eat.markers.some(m=>m.kind==='stored'&&m.square==='d5'));
const banshee=lab('banshee','7k/8/8/3n4/3R4/8/8/K7 w - -');const block=power(banshee,'silence','global','global');assert.match(text(block),/Pouvoirs bloqués/);assert.doesNotMatch(text(block),/Capture interdite/);
const g=lab('volt','7k/8/8/3n4/3R4/8/8/K7 w - -');g.fx[g.ids.d4]={silence:2,slow:2,nyxRange:2,darkVerse:2,floodSlow:2,shield:true,shieldUntil:4};const labels=pieceStatuses(g,'d4').map(x=>x.label);assert.ok(labels.includes('Capture interdite'));assert.ok(labels.includes('Portée limitée à 1 case'));assert.ok(labels.includes('Portée réduite d’une case'));assert.ok(labels.includes('Portée limitée à 2 cases (Verset sombre)'));assert.ok(labels.includes('Portée réduite d’une case (eau)'));assert.ok(labels.includes('Bouclier absorbant'));
const ice=power(lab('frost','7k/8/8/8/3R4/8/8/K7 w - -'),'freeze','d6');assert.ok(text(ice).includes(terrainToken({kind:'ice',owner:'w',until:4},1).label));assert.doesNotMatch(ice.focus||'',/^Glace en/);
const random=power(lab('koumei','7k/8/8/8/3R4/8/8/K7 w - -'),'kumihimo','d6','f6');assert.deepEqual(random,{legal:true,trigger:'f6',segments:[],markers:[],zones:[],summary:'Effet déterminé par les dés après validation.'});
console.log('PASS L18 effect lexicon and unchanged identity/preview semantics');
