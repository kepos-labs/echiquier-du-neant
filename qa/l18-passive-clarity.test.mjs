import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';

const game=(w,b,fen,rapid=true)=>E.newGame(w,b,fen&&fen+' 0 1',{rapid,seed:9});
const move=(g,a,b,p)=>assert.ok(E.playMove(g,a,b,p),`${a}→${b}`);
const cast=(g,id,a,b=a)=>assert.ok(E.playSpell(g,id,a,b),`${id} ${a}→${b}`);
const can=(g,a,b,p)=>E.normalMoves(g,a).some(m=>m.to===b&&(!p||m.promotion===p));
const fx=(g,s)=>g.fx[g.ids[s]]||{};
const patch=(g,s,v)=>g.fx[g.ids[s]]={...fx(g,s),...v};
const text=(id,rx)=>assert.match(E.FRAMES[id].desc,rx,`libellé ${id}`);
const cd=(g,side,id,n=8)=>g.slots[side][id].readyAt=n;

// Synthétiques : les marqueurs posés représentent un effet déjà présent,
// non une simulation de moteur ; les actions suivantes passent par son API publique.
test('Mag: au moins deux voisins orthogonaux, hors jetons',()=>{
 const g=game('volt','mag','7k/8/8/8/2rPr3/3n4/8/K7 w - -');
 assert.equal(can(g,'d4','d5'),false);
 patch(g,'c4',{token:'decoy'});assert.equal(can(g,'d4','d5'),false);
 patch(g,'e4',{token:'decoy'});assert.equal(can(g,'d4','d5'),true);
 text('mag',/au moins deux.*hors invocations/);
});

test('Ember: fin de tour personnel = une Flamme, troisième gain = bonus',()=>{
 const g=game('ember','volt');
 cast(g,'immolate','a2');move(g,'a7','a6');assert.equal(E.spellActions(g,'immolate','a2').length,0);
 assert.equal(E.spellActions(g,'immolate','b7').length,0);cast(g,'immolate','b2');move(g,'a6','a5');cast(g,'immolate','c2');
 assert.equal(g.flames.w,3);assert.equal(g.bonus.w,1);
 text('ember',/fin de chacun de tes tours.*1 Flamme.*3 gains cumulés.*bonus/);
});

test('Dagath: un preneur non royal subit la riposte, pas le Roi',()=>{
 const g=game('dagath','volt','7k/8/8/3r4/3N4/8/8/K7 b - -');
 move(g,'d5','d4');move(g,'a1','b1');assert.equal(E.stunnedAt(g,'d4'),true);
 const k=game('dagath','volt','8/8/8/4k3/3N4/8/8/K7 b - -');
 move(k,'e5','d4');assert.equal(E.stunnedAt(k,'d4'),false);
 text('dagath',/un de tes Cavaliers.*preneur autre que le Roi.*son prochain tour/);
});

test('Rhino: capture effectuée par une Tour et arrivée orthogonale',()=>{
 const g=game('rhino','volt','7k/8/8/3p4/3n4/3R4/8/K7 w - -');
 move(g,'d3','d4');assert.ok(E.stunnedAt(g,'d5'));
 text('rhino',/une de tes Tours capture.*orthogonalement.*prochain tour/);
});

test('Nekros: ta capture hors pion avance le seuil, pas la perte alliée',()=>{
 const a=game('nekros','volt','7k/8/8/3n4/3R4/8/8/K7 w - -',false);
 const n=a.slots.w.shadows.unlockAt;move(a,'d4','d5');assert.equal(a.slots.w.shadows.unlockAt,n-1);
 const b=game('nekros','volt','7k/8/8/3r4/3N4/8/8/K7 b - -',false);
 const m=b.slots.w.shadows.unlockAt;move(b,'d5','d4');assert.equal(b.slots.w.shadows.unlockAt,m);
 text('nekros',/capture effective.*hors pion, invocation, Golem, Ombre ou Venari.*Ombres des Morts.*pièce sauvée.*Décomposition de Nokko.*Immortel de Wukong.*ne compte pas/i);
});

test('Nidus: sixième rangée du camp noir = rangée 3',()=>{
 const g=game('volt','nidus','k7/8/8/8/3p4/8/8/7K b - -');
 assert.ok(can(g,'d4','d3','n'));move(g,'d4','d3','n');assert.equal(g.chess.get('d3').type,'n');
 text('nidus',/rangée 6 pour les Blancs, 3 pour les Noirs/);
});

test('Mirage: clones dans les deux orientations',()=>{
 const g=game('mirage','mirage');
 for(const s of ['c3','f3','c6','f6'])assert.equal(fx(g,s).token,'clone');
 text('mirage',/c3\/f3 en Blanc, c6\/f6 en Noir/);
});

test('Atlas: première capture par chaque Golem, et non du Golem',()=>{
 const a=game('atlas','volt','7k/8/8/3n4/3N4/8/8/K7 w - -');
 patch(a,'d4',{golem:true});move(a,'d4','d5');assert.equal(fx(a,'d5').shield,true);assert.equal(fx(a,'d5').golemUsed,true);
 const b=game('atlas','volt','7k/8/8/3r4/3N4/8/8/K7 b - -');
 patch(b,'d4',{golem:true});move(b,'d5','d4');assert.equal(fx(b,'d4').shield,undefined);
 text('atlas',/première capture effectuée par chaque Golem/);
});

test('Banshee: diagonale et Fou/Dame directement ciblés, un seul CD',()=>{
 const g=game('mag','banshee','3q3k/2bp4/8/8/8/8/8/K7 w - -');
 const a=game('mag','volt','3q3k/2bp4/8/8/8/8/8/K7 w - -');
 cast(g,'pull','d7','d5');cast(a,'pull','d7','d5');
 assert.equal(g.slots.w.pull.readyAt,a.slots.w.pull.readyAt+1);
 const x=game('excalibur','banshee','7k/3b4/3P4/8/8/8/8/K7 w - -');
 const y=game('excalibur','volt','7k/3b4/3P4/8/8/8/8/K7 w - -');
 cast(x,'blind','d6','d7');cast(y,'blind','d6','d7');assert.equal(x.slots.w.blind.readyAt,y.slots.w.blind.readyAt+1);
 text('banshee',/Fou ou une Dame.*huit cases voisines.*\+1 CD/);
});

test('Hildryn: entrée dans la moitié adverse, pas déplacement interne',()=>{
 const g=game('hildryn','volt','7k/8/8/8/8/2N5/8/K7 w - -');
 move(g,'c3','d5');assert.equal(g.team.w.frontierShield,true);assert.ok(fx(g,'d5').shield);
 const h=game('hildryn','volt','7k/8/8/2N5/8/8/8/K7 w - -');
 move(h,'c5','d7');assert.equal(h.team.w.frontierShield,undefined);
 text('hildryn',/première pièce mineure.*de ta moitié vers la moitié ennemie/);
});

test('Grendel: une seule proie suffit à protéger sa moitié',()=>{
 const f='7k/8/8/3n1p2/3R2R1/8/8/K7 w - -';
 const g=game('grendel','volt',f);cast(g,'feast','d4','d5');
 assert.equal(Object.keys(g.offboard).length,1);assert.equal(can(g,'f5','g4'),false);
 const h=game('grendel','volt','7k/8/8/5p2/6R1/8/8/K7 b - -');assert.equal(can(h,'f5','g4'),true);
 text('grendel',/dès une proie/i);
});

test('Koumei: défi temporaire et un décompte par lancer validé',()=>{
 const g=game('koumei','volt');const start=g.rollIndex;cast(g,'omikuji','a2');
 assert.equal(g.rollIndex,start+1);assert.equal(g.log.at(-1).dice.length,3);
 assert.equal(g.team.w.challenge.until-g.turns.w,4);assert.deepEqual(g.team.w.decrees,[]);
 text('koumei',/3 dés à six faces.*Défi.*4 tours personnels.*Décrets.*permanents/i);
 assert.doesNotMatch(E.FRAMES.koumei.desc,/seed/i);
});

test('Gyre: capture par un Fou/Cavalier allié, voisin du capturé',()=>{
 const g=game('gyre','volt','7k/8/3p4/3n4/3p4/2N5/8/K7 w - -');
 move(g,'c3','d5');assert.ok(fx(g,'d6').silence>g.turns.b);assert.equal(fx(g,'d4').silence,undefined);
 text('gyre',/un de tes Fous ou Cavaliers.*capture classique.*voisin.*case capturée/);
});

test('Caliban: capture classique par un type non royal, pas par le Roi',()=>{
 const g=game('caliban','volt','7k/8/8/3r4/3P4/3B4/8/K7 b - -');
 patch(g,'d3',{special:'sentient'});move(g,'d5','d4');assert.equal(g.team.w.adaptKind,'r');
 const h=game('caliban','volt','8/8/8/4k3/3P4/8/8/K7 b - -');
 move(h,'e5','d4');assert.equal(h.team.w.adaptKind,undefined);
 text('caliban',/type de pièce autre que le Roi.*capture classique.*allié.*prochain tour adverse/);
});

test('Uriel: capture par un Démon ou d’une cible marquée par toi',()=>{
 const a=game('uriel','volt','7k/8/8/3p4/3N4/8/8/K7 w - -');
 patch(a,'d4',{special:'demon'});cd(a,'w','infernalis');move(a,'d4','d5');
 assert.equal(a.team.w.sulfur,1);assert.equal(a.slots.w.infernalis.readyAt,7);
 const b=game('uriel','volt','7k/8/8/3r4/3N4/8/8/K7 b - -');
 patch(b,'d4',{special:'demon'});move(b,'d5','d4');assert.equal(b.team.w.sulfur,0);
 const c=game('uriel','volt','7k/8/8/3p4/3R4/8/8/K7 w - -');
 patch(c,'d5',{sulfurMark:4,sulfurOwner:'w'});move(c,'d4','d5');assert.equal(c.team.w.sulfur,1);
 text('uriel',/capture classique par un Démon ou.*ennemi que tu as marqué/);
});

test('Narin: Neote, absorption, Hakchum non chargé et chargé',()=>{
 const f='7k/8/8/3n4/8/3R4/8/K7 w - -';
 const n=game('narin','volt',f);n.team.w.ice=4;patch(n,'d5',{shield:true,shieldUntil:4});cast(n,'neote','d3','d4');
 assert.equal(n.team.w.ice,4);assert.ok(fx(n,'d5').givre>n.ply);assert.equal(fx(n,'d5').shield,undefined);
 const a=game('narin','volt',f);patch(a,'d5',{givre:4,givreOwner:'w'});cast(a,'naraemagi','d3','d5');
 assert.equal(a.team.w.ice,1);assert.equal(fx(a,'d5').givre,undefined);
 const b=game('narin','volt','7k/8/8/3n4/2p1p3/3R4/8/K7 w - -');
 b.team.w.ice=2;cast(b,'hakchum','frost:d3:d4','d4');assert.equal(b.team.w.ice,4);
 const c=game('narin','volt',f);c.team.w.ice=3;cast(c,'hakchum','frost:d3:d4','d4');
 assert.equal(c.team.w.ice,0);assert.ok(fx(c,'d5').givre>c.ply);
 text('narin',/Neote.*\+1.*Naraemagi.*\+1.*Hakchum.*\+1 par ennemi.*3 Glaces.*vide.*même/i);
});

test('Citrine: ancien Cristal marqué et capture dans les 2 cases du Prisme',()=>{
 const a=game('citrine','volt','7k/8/8/3n4/3R4/8/8/K7 w - -');
 patch(a,'d5',{crystalUntil:4,crystalOwner:'w'});cd(a,'w','fractured');move(a,'d4','d5');
 assert.equal(a.team.w.shards,1);assert.equal(a.slots.w.fractured.readyAt,7);
 const b=game('citrine','volt','7k/8/8/8/2n1N3/2R5/8/K7 w - -');
 patch(b,'e4',{token:'prism',expires:8});move(b,'c3','c4');assert.equal(b.team.w.shards,1);
 text('citrine',/capture classique.*à 2 cases.*Prisme.*cible marquée Cristal.*2 Éclats.*huit cases voisines/);
});

test('Hydroid: arrivée ennemie, perte de protection et portée, pas sur tes pièces',()=>{
 const a=game('rhino','hydroid','7k/8/8/8/3R4/8/8/K7 w - -');
 a.terrain.d5={kind:'flood',owner:'b',until:4};patch(a,'d4',{shield:true,shieldUntil:4});move(a,'d4','d5');
 assert.equal(fx(a,'d5').shield,undefined);assert.ok(fx(a,'d5').floodSlow>a.turns.w);
 const b=game('hydroid','hydroid','7k/8/8/8/3R4/8/8/K7 w - -');
 b.terrain.d5={kind:'flood',owner:'b',until:4};patch(b,'d4',{shield:true,shieldUntil:4});move(b,'d4','d5');
 assert.equal(fx(b,'d5').shield,true);assert.equal(fx(b,'d5').floodSlow,undefined);
 text('hydroid',/tes cases Inondées.*ennemi autre que le Roi.*portée.*Cavaliers.*Tes pièces/i);
});

test('Qorvex: ennemi non royal termine adjacent à ton Pilier',()=>{
 const a=game('volt','qorvex','7k/8/8/8/3N4/8/8/K7 w - -');
 a.terrain.g5={kind:'pillar',owner:'b',until:6};move(a,'d4','f5');assert.ok(fx(a,'f5').radiationUntil>a.ply);
 const b=game('qorvex','volt','7k/8/8/8/3N4/8/8/K7 w - -');
 b.terrain.g5={kind:'pillar',owner:'w',until:6};move(b,'d4','f5');assert.equal(fx(b,'f5').radiationUntil,undefined);
 text('qorvex',/ennemi autre que le Roi.*termine.*orthogonalement.*tes Piliers/);
});

test('Temple: Sync réduit le CD du pouvoir lancé, pas les autres',()=>{
 const g=game('temple','volt');move(g,'a2','a3');move(g,'a7','a6');cd(g,'w','pyrotechnics');cast(g,'ripper','a3');
 assert.equal(g.team.w.lizzie,1);assert.equal(g.slots.w.pyrotechnics.readyAt,8);
 assert.equal(g.slots.w.ripper.readyAt,g.turns.w+3);
 text('temple',/ton tour précédent.*leur propre CD.*1 Charge/);
});

test('Nokko: capture classique et champignon consommé',()=>{
 const g=game('nokko','volt','7k/8/8/3r4/3N4/5N2/8/K7 b - -');patch(g,'f3',{token:'mushroom_amanite',expires:6});
 move(g,'d5','d4');assert.equal(g.ids.f3,'w:d4');assert.equal(g.team.w.decompositionUsed,true);assert.equal(fx(g,'f3').token,undefined);
 text('nokko',/capture classique.*champignon actif le plus proche.*consommé/);
});

test('Sirius & Orion: seul le frère inactif est verrouillé; étoile par pouvoir coloré',()=>{
 const g=game('siriusorion','volt');assert.equal(E.normalMoves(g,'d3').length,0);assert.ok(E.normalMoves(g,'a2').length);
 cast(g,'sanctuary','mode:blackhole','e5');assert.equal(g.team.w.activeBrother,'orion');assert.deepEqual(g.team.w.stars,['orion']);
 text('siriusorion',/seul le frère actif peut jouer un coup classique.*autres pièces.*pouvoir coloré.*étoile/i);
});

test('Garuda : la perte classique d’un allié hors pion réduit ses CD',()=>{
 const a=game('garuda','volt','7k/8/8/3r4/3N4/8/8/K7 b - -');
 const id=E.FRAMES.garuda.spells[0].id;cd(a,'w',id);move(a,'d5','d4');assert.equal(a.slots.w[id].readyAt,7);
 const b=game('garuda','volt','7k/8/8/3n4/3R4/8/8/K7 w - -');cd(b,'w',id);move(b,'d4','d5');assert.equal(b.slots.w[id].readyAt,8);
 text('garuda',/tu perds.*hors pion.*capture classique adverse/);
});

test('Loki : protection des pièces non royales de Loki, pas de l’autre camp',()=>{
 const a=game('loki','volt','7k/8/8/8/1p6/R7/8/K7 b - -');
 assert.equal(can(a,'b4','a3'),false);
 const b=game('volt','loki','7k/8/8/8/1p6/R7/8/K7 b - -');assert.equal(can(b,'b4','a3'),true);
 text('loki',/tes pièces \(sauf le Roi\).*colonnes a\/h/i);
});

test('Nova : seul le preneur non royal reçoit la sanction',()=>{
 const g=game('nova','volt','7k/8/8/3r4/3N4/8/8/K7 b - -');move(g,'d5','d4');
 assert.ok(fx(g,'d4').silence>g.turns.b);
 const k=game('nova','volt','8/8/8/4k3/3N4/8/8/K7 b - -');move(k,'e5','d4');assert.equal(fx(k,'d4').silence,undefined);
 text('nova',/ennemi autre que le Roi.*capture une de tes pièces.*hors pion/);
});

test('Saryn : en passant, corrosion sur la case d’arrivée de la capture',()=>{
 const g=E.newGame('saryn','volt','7k/8/8/3pP3/8/8/8/K7 w - d6 0 1',{rapid:true,seed:9});
 move(g,'e5','d6');assert.equal(g.corrosion.d6.owner,'w');assert.equal(g.corrosion.d5,undefined);
 text('saryn',/tes captures.*case d’arrivée.*2 tours/);
});

test('Follie : capture classique d’une cible non-pion encrée par toi',()=>{
 const f='7k/8/8/3n4/3R4/8/8/K7 w - -';
 const a=game('follie','volt',f);patch(a,'d5',{ink:4,inkOwner:'w'});a.slots.w.sketch.remaining=2;move(a,'d4','d5');assert.equal(a.slots.w.sketch.remaining,3);
 const b=game('follie','volt',f);patch(b,'d5',{ink:4,inkOwner:'b'});b.slots.w.sketch.remaining=2;move(b,'d4','d5');assert.equal(b.slots.w.sketch.remaining,2);
 text('follie',/capture classique.*ennemi hors pion.*ton Encre/);
});

test('Brysko : perte de Laika elle-même compte comme sa présence avant la capture classique',()=>{
 const g=game('brysko','volt','7k/8/8/3r4/3N4/8/8/K7 b - -',false);
 patch(g,'d4',{special:'laika'});cd(g,'w','takedown',8);const t=g.slots.w.takedown.unlockAt;move(g,'d5','d4');
 assert.equal(g.slots.w.takedown.readyAt,t);assert.equal(g.team.w.laikaPending,2);
 text('brysko',/capture classique adverse.*hors pion.*Laika.*elle-même.*sans avancer T/);
});

test('HOLD Xaku : exception si la mineure ciblée donne déjà échec',()=>{
 const a=game('volt','xaku','k7/8/8/8/8/5n2/7K/5R2 w - -');
 assert.ok(E.isCheck(a));move(a,'f1','f3');assert.equal(a.ids.f3,'w:f1');assert.equal(a.team.b.evadeUsed,undefined);
 const b=game('volt','xaku','5k2/8/8/8/8/5n2/8/5R1K w - -');
 assert.equal(E.isCheck(b),false);move(b,'f1','f3');assert.equal(b.ids.f3,'b:f3');assert.equal(b.team.b.evadeUsed,true);
});
test('HOLD Oberon : la purge ne retire pas toutes les marques',()=>{
 const g=game('oberon','qorvex','7k/8/8/8/3R4/8/8/K7 w - -');
 patch(g,'d4',{silence:2,radiationUntil:6});g.terrain.d5={kind:'blessed',owner:'w',until:5};
 move(g,'d4','d5');assert.equal(fx(g,'d5').silence,undefined);assert.equal(fx(g,'d5').radiationUntil,6);
});
test('HOLD Octavia : temps faible conserve Lanterne',()=>{
 const g=game('octavia','titania','7k/8/8/8/3N4/8/8/K7 w - -');
 move(g,'a1','b1');move(g,'h8','g8');patch(g,'d4',{silence:3,lantern:8});
 move(g,'d4','f5');assert.equal(fx(g,'f5').silence,undefined);assert.equal(fx(g,'f5').lantern,8);
});
