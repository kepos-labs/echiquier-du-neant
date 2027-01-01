import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons} from '../public/echiquier/academy-p4.mjs';
import * as E from '../public/echiquier/engine.mjs?v=22.0';
const byId=id=>lessons.flatMap(l=>l.steps).find(s=>s.id===id);
const can=(g,from,to)=>E.normalMoves(g,from).some(m=>m.to===to);
const solved=id=>{const s=byId(id),g=s.createGame(),i=s.solution;assert.ok(i.kind==='spell'?E.playSpell(g,i.spellId,i.from,i.to):E.playMove(g,i.from,i.to,i.promotion),id);assert.equal(s.verify(g).ok,true,id);return {s,g};};
test('Rakhali describes the pawn actually blocked, not the untouched bishop',()=>{
 const {s,g}=solved('dagath-rakhali');
 assert.equal(g.chess.get('b4').type,'p');assert.ok(E.stunnedAt(g,'b4'));
 assert.equal(g.chess.get('b5').type,'b');assert.equal(E.stunnedAt(g,'b5'),false);assert.equal(g.chess.get('c5').type,'n');
 assert.match(s.successText(g),/pion.*b4.*immobilis/i);assert.doesNotMatch(s.successText(g),/Fou neutralisé/);
});
test('Lanterne teaching assertion distinguishes blocked path from real denied capture',()=>{
 const s=byId('titania-lantern'),control=s.createGame();
 assert.ok(E.playMove(control,'a1','a2'));assert.equal(can(control,'d4','d2'),false);assert.equal(can(control,'d4','d3'),true);
 const {g}=solved(s.id);assert.equal(can(g,'d4','d3'),false);assert.equal(can(g,'d4','e4'),true);assert.ok(E.stunnedAt(g,'d5'));
 assert.match(s.successText(g),/captur.*d3/i);assert.doesNotMatch(s.successText(g),/d2/);
});
test('Mirage challenge exploits frozen tempo to threaten a rook without immediate recapture',()=>{
 const s=byId('mirage-challenge'),before=s.createGame();
 assert.equal(E.stunnedAt(before,'d4'),true);assert.equal(before.chess.get('a3')?.type,'r');
 assert.deepEqual(s.solution,{kind:'move',from:'a3',to:'a4'});
 const {g}=solved(s.id);assert.equal(g.chess.get('a4')?.color,'w');assert.equal(g.chess.get('d4')?.color,'b');assert.equal(can(g,'d4','a4'),false);
 delete g.frozen[g.ids.d4];assert.equal(can(g,'d4','a4'),true,'counterfactual identical board without trap');
});
test('Yareli challenge exploits silence already applied by enemy landing, not unrelated advance',()=>{
 const s=byId('yareli-challenge'),before=s.createGame();
 assert.ok(before.fx[before.ids.d4].silence>before.turns.b);assert.equal(before.chess.get('c2')?.type,'r');
 assert.deepEqual(s.solution,{kind:'move',from:'c2',to:'c4'});
 const {g}=solved(s.id);assert.equal(g.chess.get('c4')?.color,'w');assert.equal(g.chess.get('d4')?.color,'b');assert.equal(can(g,'d4','c4'),false);
 delete g.fx[g.ids.d4].silence;assert.equal(can(g,'d4','c4'),true,'counterfactual identical board without capture interdiction');
 assert.match(s.objective,/déjà/);
});
test('Tectonique explicitly demonstrates symmetric blocked movement',()=>{
 const s=byId('atlas-tectonics'),control=s.createGame();
 assert.ok(E.playMove(control,'a1','a2'));assert.equal(can(control,'d5','d2'),true);
 const {g}=solved(s.id);assert.equal(can(g,'d5','d2'),false);assert.equal(can(g,'d5','d4'),true);
 assert.ok(E.playMove(g,'h8','g8'));assert.equal(can(g,'e1','e4'),false);
 assert.match(s.hint,/Tectonique.*d3.*e3/i);assert.match(s.successText(g),/d2.*e4/);
});
test('uncertain observations actually match engine: Equinox, Xaku, Wukong, Brysko, Nekros',()=>{
 const eq=byId('equinox-passive').createGame();assert.equal(E.stunnedAt(eq,'f4'),true);assert.equal(E.stunnedAt(eq,'d4'),false);assert.equal(E.normalMoves(eq,'f4').length,0);assert.ok(can(eq,'d4','d5'));solved('equinox-passive');
 const xaku=byId('xaku-grasp').createGame();assert.equal(E.normalMoves(xaku,'d3').length,0);assert.equal(E.stunnedAt(xaku,'d3'),false);assert.equal(solved('xaku-grasp').g.chess.get('f4').type,'p');
 const wu=solved('wukong-passive');assert.equal(wu.g.ids.d2,'w:d3');assert.match(wu.s.successText(wu.g),/d2/);
 const br=solved('brysko-passive');assert.equal(br.g.ids.a2,'w:d3');assert.match(br.s.successText(br.g),/a2/);
 const ne=solved('nekros-challenge').g;assert.equal(ne.ids.b6,'b:d5');assert.equal(ne.slots.w.shadows.unlockAt,13);
});
test('Nidus and other small pedagogical corrections match real state',()=>{
 const vir=solved('nidus-virulence');assert.equal(vir.g.chess.get('a6').type,'p');assert.match(vir.s.hint,/Virulence.*a3.*a5/i);assert.match(vir.s.successText(vir.g),/Mutation/);
 const lar=solved('nidus-larva');assert.equal(lar.g.ids.d3,'w:c3');assert.equal(lar.g.ids.d4,'b:d4');assert.match(lar.s.hint,/Larve.*coordonnées/i);
 const rav=solved('nidus-ravenous');assert.equal(Object.keys(rav.g.terrain).length,9);assert.match(rav.s.hint,/Voracité.*d4/i);solved('nidus-challenge');
 const rh=solved('rhino-ironskin');assert.equal(rh.g.fx[rh.g.ids.d4].shield,true);assert.match(rh.s.hint,/Peau de fer.*d4/i);
 const eq=solved('equinox-pacify');assert.equal(eq.g.chess.get('a2').type,'n');assert.equal(eq.g.chess.get('h2').type,'p');assert.match(eq.s.successText(eq.g),/Jour.*Nuit/);
 const ga=solved('gauss-passive');assert.equal(ga.g.slots.w.redline.unlockAt,10);assert.match(ga.s.successText(ga.g),/T11/);
 const or=solved('oraxia-silky');assert.deepEqual(Object.keys(or.g.terrain).sort(),['d3','d5']);assert.match(or.s.successText(or.g),/d5.*d3/);
 const ja=solved('jade-judgment');assert.equal(ja.g.terrain.d4.until,4);assert.match(ja.s.successText(ja.g),/Puits.*d4/);
 assert.match(byId('uriel-sulfur').hint,/centre.*Démon.*8 cases/);
 assert.match(byId('xaku-challenge').hint,/Retraite.*d5/);
 assert.match(byId('titania-challenge').objective,/Ailes rasoirs/);
 assert.doesNotMatch(byId('khora-challenge').objective,/Traverse/);
});
