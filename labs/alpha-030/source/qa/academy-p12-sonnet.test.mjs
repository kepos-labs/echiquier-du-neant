import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs?v=22.0';
import {lessons} from '../public/echiquier/academy-p12.mjs';

const step=id=>lessons.flatMap(l=>l.steps).find(s=>s.id===id);
const fx=(g,s)=>g.fx[g.ids[s]]||{};
const can=(g,from,to)=>E.normalMoves(g,from).some(a=>a.to===to);
const complete=(s,g=s.createGame(),a=s.solution)=>{
 assert.ok(a.kind==='move'?E.playMove(g,a.from,a.to):E.playSpell(g,a.spellId,a.from,a.to));
 assert.ok(s.verify(g).ok,s.id);return g;
};
test('Banshee: d5 réellement vide, taxation sur le voisinage initial',()=>{
 const sonic=step('banshee-sonicboom'),g=complete(sonic);
 assert.equal(g.chess.get('d5'),undefined);assert.equal(g.chess.get('d6').type,'p');assert.equal(g.chess.get('d7').type,'n');
 assert.match(sonic.successText(g),/libéré d5/);
 const passive=step('banshee-passive'),p=complete(passive);
 assert.equal(p.chess.get('e4').type,'p');assert.equal(p.slots.b.pull.readyAt,5);assert.match(passive.objective,/déjà voisin/);
});
test('Volt: intention d4 et arrêt réellement en e3, Mine consommée',()=>{
 const s=step('volt-challenge'),g=s.createGame();assert.equal(g.terrain.e3.kind,'mine');
 complete(s,g);assert.equal(g.chess.get('e3').type,'p');assert.equal(g.chess.get('d4'),undefined);assert.equal(g.terrain.e3,undefined);
 assert.match(s.hint,/e2 puis d4.*arrêtera en e3.*Mine sera consommée/);
});
test('Harrow : seul e4 menacé par f6, deux protections et sacrifice exclusivement pion',()=>{
 const s=step('harrow-pact'),g=s.createGame();assert.equal(g.chess.isAttacked('d4','b'),false);assert.equal(g.chess.isAttacked('e4','b'),true);
 complete(s,g);assert.ok(fx(g,'d4').defy>g.ply&&fx(g,'e4').defy>g.ply);assert.ok(!can(g,'f6','e4'));assert.match(s.objective,/Cavalier e4 menacé/);
 const p=step('harrow-penance'),h=p.createGame();assert.ok(!E.spellActions(h,'penance','d4').length);complete(p,h);assert.ok(!h.chess.get('a2'));assert.equal(h.slots.w.condemn.remaining,2);assert.match(p.hint,/qu’un pion allié/);
});
test('Excalibur : Lame sans mouvement, alternative du Roi légale mais autre objectif, Parade automatique',()=>{
 const s=step('excalibur-blade'),g=s.createGame();assert.equal(can(g,'d4','d5'),true);complete(s,g);assert.equal(g.chess.get('d4').type,'r');assert.equal(g.chess.get('d5'),undefined);
 const challenge=step('excalibur-challenge'),h=challenge.createGame();assert.ok(can(h,'e1','e2'));complete(challenge,h);assert.equal(h.chess.get('e1').type,'k');
 const parade=step('excalibur-passive'),p=complete(parade);assert.ok(!can(p,'e6','d5'));assert.ok(can(p,'d7','d5'));assert.match(parade.objective,/Parade protégera alors/);
});
test('Styanax : 8 sélections colonne d, Phalange sans aucun sacrifice',()=>{
 const s=step('styanax-laststand');for(let r=1;r<=8;r++)complete(s,s.createGame(),{...s.solution,from:'d'+r,to:'d'+r});assert.match(s.hint,/n’importe quelle case de la colonne d/);
 const p=step('styanax-passive'),g=complete(p);assert.ok(g.chess.get('d4')&&g.chess.get('e4'));assert.ok(!E.spellActions(g,'pull','d4').some(a=>a.to==='d6'));assert.doesNotMatch(p.hint,/sacrifi/);
});
test('Immunité Furie, Danse macabre face au mur, sablier Inaros hors zone',()=>{
 const v=complete(step('valkyr-challenge'));assert.ok(!E.stunnedAt(v,'d5')&&can(v,'d5','f4'));
 const r=complete(step('revenant-danse'));assert.ok(!r.chess.get('d5'));assert.equal(r.terrain.d6.kind,'wall');assert.equal(r.chess.get('f4').type,'n');assert.equal(r.chess.get('g4').type,'r');
 const s=step('inaros-challenge'),g=complete(s);assert.equal(g.chess.get('e3').type,'n');assert.equal(g.chess.get('f4').type,'p');assert.equal(g.chess.get('e5').type,'p');assert.equal(g.terrain.e4.kind,'wall');assert.match(s.objective,/pion f4 est hors de la zone/);
});
test('Chroma : protection mineure ne bloque pas la Tour; portée du Cavalier, reset sans déblocage',()=>{
 const thorns=step('chroma-thorns'),t=complete(thorns);assert.ok(fx(t,'d3').triumph>t.ply);assert.ok(can(t,'d5','d3'));assert.match(thorns.objective,/pas contre la Tour d5/);
 const spectral=step('chroma-spectral'),g=complete(spectral);assert.ok(fx(g,'d5').slow>g.turns.b);assert.equal(E.normalMoves(g,'d5').length,0);fx(g,'d5').slow=0;assert.ok(E.normalMoves(g,'d5').length>0);
 const passive=step('chroma-passive'),p=passive.createGame();p.slots.w.effigy.unlockAt=4;p.slots.w.effigy.readyAt=8;complete(passive,p);
 assert.equal(p.slots.w.effigy.readyAt,4);assert.equal(p.slots.w.spectral.readyAt,0);assert.equal(fx(p,'d2').slow,p.turns.b+2);assert.match(passive.successText(p),/Ta Tour, désormais en d2/);
});
test('Hildryn et Cyte-09 : expiration, puis vrai test du bonus de la capture suivante',()=>{
 const h=step('hildryn-passive'),g=complete(h);assert.equal(fx(g,'e6').shieldUntil,6);assert.match(h.successText(g),/trois tours/);
 const cyte=step('cyte09-resupply'),c=complete(cyte);assert.ok(!E.stunnedAt(c,'c5')&&fx(c,'d5').shield);assert.ok(E.playMove(c,'h8','g8'));assert.ok(E.playMove(c,'d2','d5'));assert.ok(E.stunnedAt(c,'c5'));assert.equal(c.chess.get('d5').type,'r');assert.match(cyte.successText(c),/pions ennemis orthogonalement voisins/);
});
test('Gyre : visible sur d6, pas e5, sans prétendre avoir empêché une capture effective',()=>{
 const s=step('gyre-passive'),g=complete(s);assert.ok(fx(g,'d6').silence>g.turns.b);assert.ok(!(fx(g,'e5').silence>g.turns.b));assert.match(s.successText(g),/Cavalier d6.*pion e5 ne reçoit pas/);
});
test('Voruna : Dynar bloque la prise réelle, Rhino porte bien le bouclier, Ulfrun non isolé sans garde',()=>{
 const d=step('voruna-dynar'),g=complete(d);assert.ok(fx(g,'e4').dynarGuard>g.ply);assert.ok(!can(g,'e5','e4'));fx(g,'e4').dynarGuard=0;assert.ok(can(g,'e5','e4'));
 const p=step('voruna-passive'),h=p.createGame();assert.equal(fx(h,'d5').shield,true);complete(p,h);assert.equal(h.chess.get('d5').type,'n');assert.ok(h.grave.b.some(x=>x.type==='b'));
 const c=step('voruna-challenge'),j=complete(c);assert.ok(!(fx(j,'d5').defy>j.ply));assert.equal(j.chess.get('f5').type,'p');assert.match(c.successText(j),/aucune invulnérabilité/);
});
