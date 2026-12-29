import assert from 'node:assert/strict';
import {FRAMES,newGame} from '../public/echiquier/engine.mjs?v=20.0';
import {pieceCategoryText,readableTacticalText} from '../public/echiquier/art-catalog.mjs?v=20.0';
import {minorKind} from '../public/echiquier/terrain.mjs?v=20.0';
import {projectPublic} from '../public/echiquier/match-codec.mjs?v=20.0';
import {terrainToken,geometryInfo} from '../public/echiquier/presentation.mjs?v=20.0';
const desc=Object.values(FRAMES).flatMap(f=>[f.desc,...f.spells.map(p=>p.desc)]);assert.equal(desc.length,268);
for(const s of desc)assert.doesNotMatch(s,/\bnon[- ]roy(?:al\w*|aux)\b|\bhors Roi\b/i);
for(const [kind,text] of [['p','Pion'],['n','Pièce mineure (Cavalier/Fou)'],['b','Pièce mineure (Cavalier/Fou)'],['r','Pièce majeure (Tour/Dame)'],['q','Pièce majeure (Tour/Dame)'],['k','Roi']])assert.equal(pieceCategoryText(kind),'Catégorie : '+text);
assert.equal(pieceCategoryText('invalid'),null);
for(const k of ['p','n','b','golem','venari','shadow','sentient','demon','laika'])assert.equal(minorKind(k),true);
for(const k of ['r','q','k','merulina','weaver','seraph','sirius','orion','twin'])assert.equal(minorKind(k),false);
const game=newGame('caliban','yareli',undefined,{rapid:true,seed:42});const view=projectPublic(game);
for(const p of view.board){
 const text=pieceCategoryText(p.type,p.logicalKind);
 if(p.logicalKind===p.type)assert.match(text,/^Catégorie :/);
 else assert.match(text,/^Unité spéciale · forme de base : .*Les règles de son type propre s’appliquent\.$/);
 assert.equal(Object.hasOwn(p,'category'),false,'must not add public fields');
}
const terrain=terrainToken({kind:'web',owner:'w',until:3},0);assert.match(terrain.rule,/non royale/);assert.match(readableTacticalText(terrain.rule),/\(sauf le Roi\)/);assert.match(terrain.rule,/non royale/,'no mutation of projection text');
const samples=['Un ennemi non royal','Les ennemis non royaux','pièce non royale','pièces non royales','sans être royal'];
for(const s of samples)assert.doesNotMatch(readableTacticalText(s),/non royal|non royaux|être royal/);
console.log('PASS 268 descriptions, base categories and special-unit disclaimer, preserved projection structure and exact original rule text');
