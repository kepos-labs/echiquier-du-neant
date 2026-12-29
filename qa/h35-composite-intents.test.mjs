import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../public/echiquier/engine.mjs';
import {privateIntents} from '../public/echiquier/match-codec.mjs';
const src=readFileSync(new URL('../server/ui/private-client.mjs',import.meta.url),'utf8');const section=src.slice(src.indexOf('const coordLabel='),src.indexOf('// Private journal stays independent'));
const label=Function('actionName','state','session',section+'\nreturn displayIntent')(id=>id,{game:{players:{w:{grave:[]}},offboard:[]}},{seat:'w'});
const game=(w,fen)=>E.newGame(w,'volt',fen+' w - - 0 1',{rapid:true,seed:9});
for(const [w,id,fen,to] of [['gara','shatter','7k/8/2n5/4p3/3R4/8/8/K7','e5'],['voruna','raksh','7k/8/8/4p3/3N1p2/8/8/K7','e4'],['voruna','ulfrun','7k/8/8/4p3/3N1p2/8/8/K7','e4']]){
 const g=game(w,fen),pair=privateIntents(g).filter(i=>i.spellId===id&&i.to===to);assert.equal(pair.length,2);assert.notEqual(pair[0].from,pair[1].from);
 assert.notEqual(label(pair[0]),label(pair[1]));for(const i of pair){const [,a,b]=i.from.split(':');assert.ok(label(i).includes(a.toUpperCase())&&label(i).includes(b.toUpperCase())&&label(i).includes(to.toUpperCase()));assert.doesNotMatch(label(i),/hunt:|cut:|Source non identifiée/);assert.equal(label(i,{seat:'w'}),label(i));}
 const results=pair.map(i=>{const a=E.spellActions(g,id,i.from).find(a=>a.to===to);return [a.destroy,a.freeze,a.fx];});assert.notDeepEqual(results[0],results[1]);
}
const cases=[['blood:a2:d4','f5',/Sacrifice A2.*Source D4.*Arrivée F5/],['copy:a1:b2','c3',/Source A1.*Modèle B2.*Arrivée C3/],['chakra:a1:b2','c3',/Source A1.*Cible B2.*Arrivée C3/],['frost:a1:b2','c3',/Source A1.*Arrivée B2.*Cible C3/],['frost:a1:b2','b2',/Sans cible/],['creuset:a1:b2','c3',/Source A1.*Premier repère \(direction\) B2.*Victime C3/],['whirl:a1:b2','c3',/Source A1.*Arrivée B2.*Cible C3/],['whirl:a1:b2','b2',/Sans cible/],['mercy:a1:b2','c3',/Source A1.*Cible B2.*Arrivée C3/],['summon:a1:b2','c3',/Rappel A1.*Première cible B2.*Seconde cible C3/],['summon:a1:a1','a1',/Rappel seul.*A1/]];
for(const [from,to,pattern] of cases){const i={kind:'spell',spellId:'test',from,to};assert.match(label(i),pattern);assert.doesNotMatch(label(i),/blood:|copy:|chakra:|frost:|creuset:|whirl:|mercy:|summon:/);assert.equal(label(i,{seat:'w'}),label(i));}
assert.match(label({kind:'spell',spellId:'test',from:'weird:PRIVATE',to:'bad:PRIVATE'}),/Source non identifiée.*Cible non identifiée/);assert.doesNotMatch(label({kind:'spell',spellId:'test',from:'weird:PRIVATE',to:'bad:PRIVATE'}),/PRIVATE/);
console.log('PASS H35-A 3 real collisions distinguished, 11 composite label variants and safe fallback');
