# H34 · Contre-lecture indépendante des pouvoirs

**HOLD sur la clarté du choix en Conclave** pour Voruna et Gara. Deux intentions légales de conséquences différentes portent exactement le même libellé et le plateau ne décompose pas leur source. Ne pas modifier le moteur pour résoudre ce problème. **Aucun P0 mécanique nouveau démontré.** Aucun avis de mise en production.

Candidat local `fe7071dbff740291b34957155d0533e1a93356d1` sur `feature/post-018-playtest-integration`, propre au relevé initial. Rapport sur `docs/h34-player-review`, dans un worktree distinct sur le disque D. Lecture seule du jeu. La [première passe](H34-LECTURE.md) a été figée dans `2ea95ee3f9158f904ca36268eef016f30485b504` avant accès au code, aux matrices et au glossaire.

## Ce que le joueur peut décider

La lecture des **201 fiches de 67 Warframes** donne 150 comprises, 48 ambiguïtés gênantes et 3 séquences que je n’aurais pas su terminer avec le seul guide. Ces trois dernières se séparent après examen.

- Inferno (54) est résolu par les boutons de rappel du cimetière.
- Lame brisée (96) expose deux coupes différentes sous le même nom. Le problème est réel.
- Mise à terre (185) permet le rappel seul, mais la liste répète trois fois la même coordonnée sans expliquer qu’aucun lien ne sera formé.

Après confrontation, une seule classe principale par pouvoir est retenue. Un défaut partagé est compté sur chaque fiche concernée. **21 P1 ne signifient donc pas 21 bugs indépendants.**

| Première lecture | Sans correction retenue | P1 | P2 | Arbitrage historique | Total |
|---|---:|---:|---:|---:|---:|
| C | 134 | 8 | 8 | 0 | 150 |
| A | 22 | 11 | 14 | 1 | 48 |
| B | 1 | 2 | 0 | 0 | 3 |
| Total | 157 | 21 | 22 | 1 | 201 |

P1 désigne une décision de jeu, une activation ou une validation susceptible d’échouer ou d’induire en erreur. P2 améliore l’aide ou lève un doute sans bloquer la séquence principale. Une fiche sans correction retenue ne certifie pas les interactions du moteur. « Compris » peut masquer une méprise, comme le choix des cibles de Voruna.

## Ordre de traitement proposé

1. **Rendre les intentions distinctes avant de confirmer.** Dans `server/ui/private-client.mjs`, ajouter à `pairNames` les formes connues `hunt` et `cut`, avec libellés de lanceur, victime ou direction. Garder la protection des formes inconnues. Montrer le libellé complet de l’intention retenue près du bouton de confirmation. Le test de `qa/private-sync.test.mjs` vers 699–715 vérifie notamment un couple `copy` et le repli inconnu. Y ajouter les trois paires réelles de la preuve I et vérifier aussi le journal. Critère de sortie, les deux choix de chaque paire se distinguent sans exposer la clé interne et chacun sélectionne exactement la bonne action.
2. **Rendre le parcours réellement jouable au plateau.** La même cause touche 11 pouvoirs, 29, 50, 51, 96, 98, 105, 117, 151, 169, 179 et 185, selon la branche. En solo, `game.mjs` 125,193,298 décompose les couples. En Conclave, U317,324–336 compare la case à la source entière. U356–375 reconnaît cimetière, global et modes. U377–388 traite le Ventre séparément. La liste « Actions autorisées (liste alternative) » de `server/ui/private.html` 11 reste disponible via U590,598. **Défaut de parcours, pas absence de coup.** À court terme, nommer cette liste dans l’aide quand il n’y a pas de source surlignable. Ensuite guider les étapes à partir des seules intentions de l’arbitre, sans recalculer la légalité. Tester une sélection complète, l’annulation et l’absence d’envoi avant confirmation pour chaque préfixe, y compris les formes sans victime et sans lien.
3. **Corriger les indications actives.** Aligner les trois rappels et bonus de Chroma, Protea et Wisp avec les boutons du Conclave, décrire la case source de l’orbe de Nova et le bouton imposé de Nekros. Corriger le défi de Koumei en solo et en Conclave. Tester un retour au tour actif, une option sans arrivée légale et une option légale. Ne pas présenter « aucune cible légale » comme un défaut d’activation.
4. **Préciser les prérequis puis mutualiser le vocabulaire.** Styanax, Qorvex et Dagath peuvent ne proposer aucune action dans une zone pourtant correctement dessinée. À l’inverse, Explosion de creuset peut viser une ligne vide. Ne pas ajouter de règle globale exigeant une victime. Pour Follie, montrer la case finale d’un rebond. Dans l’aide commune, ajouter « À portée 2, tu peux aller jusqu’à deux cases dans chaque axe, même en diagonale, sauf géométrie précisée. Un CD de 3 lancé à T2 laisse passer T3, T4 et T5 avant T6, hors modificateurs. » Voir W2.6, E96,575 et le [glossaire](L18-GLOSSAIRE-CANONIQUE.md).
5. **Isoler l’unique décision de règle ci-dessous.** Le cas Nokko était déjà connu. Les autres réserves historiques des six lots ne sont ni déclarées corrigées ni transformées en défauts nouveaux.

## Preuves ciblées

**I · Même libellé, résultats distincts.** Positions synthétiques, Blancs au trait face à Volt, mode rapide. Les intentions proviennent de `match-codec.mjs` 29 et E496–501. La fonction de libellé du client a été exécutée isolément avec le nom remplacé par l’identifiant constant du pouvoir. Aucune soumission à un salon. Les deux options de chaque paire ont le même préfixe, le même texte « Source non identifiée » et la même destination.

| Fiche | Choix distincts | Conséquence comparée |
|---|---|---|
| 50 · Crocs de Raksh | D4 vise E5 ou F4, arrive E4 | Les interdictions de capture ne portent pas sur le même pion. |
| 51 · Descente d’Ulfrun | Même choix | La victime est E5 ou F4. |
| 96 · Lame brisée | Depuis D4, première case D5 ou E4, victime E5 | Seule la coupe passant par D5 immobilise le Cavalier C6. |

**II · Jeton sur l’eau.** Formation initiale rapide, Hydroid joue Barrage tempête D4–E4, Octavia pose le Maillet D6, A2–A3, Résonateur D6–D4. Les quatre actions réussissent, D4 reste Inondée et le Maillet n’a pas de réduction de portée. Aligner la fiche sur l’exception du passif.

**III · Défi de pion.** Jet de test fourni, Omikuji sur D5, H8–G8, D5–D6. Le défi disparaît et Soie est attribuée. Le texte du pouvoir est meilleur que les deux libellés en cours de jeu. Aucun jet futur de partie n’est consulté.

**IV · Arbitrage connu, Destin et Décomposition.** Reprise du cas synthétique du [lot D](L18-POWER-AUDIT-D.md). Le Cavalier D6 survit en C6, le cimetière reste vide, mais F5 perd la marque et reçoit le ralentissement. La règle doit-elle comptabiliser la tentative de prise sauvée ou uniquement la perte effective de la pièce ? Le rapport ne change ni l’une ni l’autre.

<details>
<summary>Reproduire I à IV depuis la racine du candidat, avec Node en mode module (v24.20.0 utilisée)</summary>

Le script vérifie l’état observé aujourd’hui. Pour un futur test de correction, inverser l’égalité des libellés et vérifier les coordonnées affichées. L’extraction de la fonction d’affichage est volontairement liée aux lignes de ce SHA, pas destinée à la CI.

```js
import * as E from './public/echiquier/engine.mjs';
import {privateIntents as pi} from './public/echiquier/match-codec.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const game=(w,fen,b='volt')=>E.newGame(w,b,fen+' w - - 0 1',{rapid:true,seed:9});
const src=readFileSync('server/ui/private-client.mjs','utf8').split(/\r?\n/);
// Extrait du client de ce seul SHA. Seul le nom du pouvoir est remplacé par son ID.
const label=Function('actionName','state','session',src.slice(400,423).join('\n')+
  '\nreturn displayIntent')(id=>id,{game:{players:{w:{}}}},{seat:'w'});
for(const [w,id,fen,to] of [
 ['gara','shatter','7k/8/2n5/4p3/3R4/8/8/K7','e5'],
 ['voruna','raksh','7k/8/8/4p3/3N1p2/8/8/K7','e4'],
 ['voruna','ulfrun','7k/8/8/4p3/3N1p2/8/8/K7','e4']]){
 const g=game(w,fen);
 const pair=pi(g).filter(i=>i.spellId===id&&i.to===to);
 assert.equal(pair.length,2);
 assert.notEqual(pair[0].from,pair[1].from);
 assert.equal(label(pair[0]),label(pair[1])); // reproduction du défaut actuel
 const outcomes=pair.map(i=>{
   const a=E.spellActions(g,id,i.from).find(a=>a.to===to);
   const effect=[a.destroy,a.freeze,a.fx];
   console.log(label(i),i.from,a.destroy,a.freeze);
   return effect;
 });
 assert.notDeepEqual(outcomes[0],outcomes[1]);
}
const v=E.newGame('hydroid','octavia',undefined,{rapid:true,seed:9});
assert(E.playSpell(v,'tempest','d4','e4'));
assert(E.playSpell(v,'mallet','d6'));
assert(E.playMove(v,'a2','a3'));
assert(E.playSpell(v,'resonator','d6','d4'));
assert.equal(v.terrain.d4.kind,'flood');
assert.equal(v.fx[v.ids.d4].token,'mallet');
assert.equal(v.fx[v.ids.d4].floodSlow,undefined);
const roll={dice:[2,3,4],challenge:'pawn',rewardSeed:1};
const k=E.newGame('koumei','volt','7k/8/8/3P4/8/8/8/K7 w - - 0 1',
 {rapid:true,seed:9,privateRollsV2:{w:Array.from({length:6},()=>({...roll})),b:[]}});
assert(E.playSpell(k,'omikuji','d5'));
assert.equal(k.team.w.challenge.id,'pawn');
assert(E.playMove(k,'h8','g8'));
assert(E.playMove(k,'d5','d6'));
assert.deepEqual(k.team.w.decrees,['silk']);
assert.equal(k.team.w.challenge,undefined);
const q=game('dagath','7k/8/2nn4/5p2/3R4/8/8/K7','nokko');
q.fx[q.ids.c6]={token:'mushroom_dawn',expires:20};
assert(E.playSpell(q,'doom','f5','f5'));
assert(E.playMove(q,'h8','g8'));
assert(E.playMove(q,'d4','d6'));
assert.equal(q.ids.c6,'b:d6');
assert.deepEqual(q.grave.b,[]);
assert.equal(q.team.b.decompositionUsed,true);
assert.equal(q.fx[q.ids.f5].slow,3);
assert.equal(q.fx[q.ids.f5].mark,undefined);
console.log('H34 reproduit');
```

</details>

## Portée et traçabilité

- Lecture à l’aveugle de chaque fiche, puis comparaison automatisée des noms FR/EN, identifiants, charges, T, CD et textes avec le registre `FRAMES` chargé depuis le candidat. Les 201 correspondent, ainsi que les 67 textes passifs de contexte. Les 200 entrées nouvelles du [manifeste](L19-POWER-AUDIT-MANIFEST.json) correspondent au registre. La seule fiche hors de ces 200 est Aqualames. Les six matrices liées dans la [synthèse](L19-POWER-AUDIT-SUMMARY.md) servent de contexte après gel.
- Historique local vérifié. Les SHA de lots A, B, C et F du manifeste ne sont pas des ancêtres de ce candidat, D et E ne sont pas résolus dans ce dépôt. Ce sont des références de travail, pas une preuve de filiation de l’assemblage. Le contenu consolidé fait foi. Aucune récupération distante.
- Lecture des générateurs, du client, du glossaire et de la QA ciblée. Sondes Node sur positions artificielles et formation initiale. **Aucune campagne de 201 exécutions**, aucun test graphique, réseau, salon réel ou déploiement. Ni la suite générale ni le contrôle du hash masqué n’ont été relancés. Pas de conclusion sur les autres versions.
- Codes de lecture dans les tableaux suivants. E = `public/echiquier/engine.mjs`, T = `public/echiquier/terrain.mjs`, Wn = `public/echiquier/waveN-actions.mjs`, U = `server/ui/private-client.mjs`. Le nombre final est la ligne du candidat. Les repères du registre ci-dessous sont des points d’entrée de code, pas des preuves d’exécution individuelles.

### Autres positions discriminantes

Pour les sondes suivantes, compléter les positions par `w - - 0 1` et utiliser Volt en face, mode rapide avec graine 9. Les états ajoutés à la main ne prouvent pas qu’une position est atteignable depuis l’ouverture.

| Cas | Position et action | Résultat relevé |
|---|---|---|
| 24 | `7k/8/8/8/3N4/3R4/8/K7`, Dernier rempart sur la colonne D | Aucune intention malgré deux alliés. |
| 44 | `3r3k/8/8/8/3N4/8/8/K7`, Armure d’épines D4, H8–G8 | Huit Pas d’épines proposés au demi-coup 2. |
| 62 | `7k/8/8/8/3N4/8/8/K7`, orbe D4 vers E4, H8–G8 | Le bonus part de E4, par exemple vers D5. |
| 72 et 77 | Même position, repère sur D4, H8–G8 | Wisp D4 vers D6. Pour Protea, jouer encore D4–C6 et G8–H8, puis rappel C6 vers D4. |
| 89 | `7k/8/8/4n3/3P4/8/8/K7`, Verset sombre E5 | Le dernier verset est sombre et les huit sauts subsistent. |
| 101 | `7k/8/8/3p4/3Np3/8/8/K7`, Berceuse D4 | Retenue 2. |
| 111 | `7k/8/8/8/8/2N5/8/K7`, Déluge E5 | Neuf cases Inondées. |
| 116, 117 et 126 | `7k/8/8/8/3N4/8/8/K7`, Qorvex puis Dagath séparément | Zéro Mur de confinement, quatre faisceaux de Creuset et zéro Cavalerie. |
| 132 | `7k/8/8/8/8/8/8/K6R`, ajouter au cimetière blanc un Fou d’identifiant `w:c1` | La première source de rappel est `grave:w:c1`, vers A2. |
| 185 | `7k/8/8/8/8/3pp3/8/K6R`, sans Laika, rappel D2 | Les deux ordres de lien D3 et E3 ainsi que le rappel seul sont proposés. |
| 190 | `7k/8/8/8/3N4/8/8/K7`, ajouter un terrain `spring` blanc F5 jusqu’au demi-coup 4 | Depuis D4, G6 est direct, H7 est un rebond de deux via F5. |
| 193 | `7k/8/8/8/3P4/3Q4/8/K2Q4`, affecter aux identités D1 et D3 les propriétés `brother` sirius et orion, trou noir blanc D6 jusqu’au demi-coup 6 | Orion déplace le trou noir en D8 malgré D4 occupée. Nouvelle échéance au demi-coup 8. |

## Index des 201 pouvoirs

C, A et B renvoient à la première passe. OK indique qu’aucune correction n’est retenue. Les 51 questions initiales et les cas supplémentaires détectés au contrôle sont détaillés après cet index.

| N° | Warframe | Fiche | Avant | Après | Repère |
|---:|---|---|---|---|---|
| 1 | Mag | [Attraction](L19-POWERS-PLAYER-REVIEW.md#L13) | C | OK | E433 |
| 2 | Mag | [Polarisation](L19-POWERS-PLAYER-REVIEW.md#L17) | C | OK | E434 |
| 3 | Mag | [Écrasement](L19-POWERS-PLAYER-REVIEW.md#L21) | C | OK | E435 |
| 4 | Volt | [Vitesse](L19-POWERS-PLAYER-REVIEW.md#L29) | C | OK | E436 |
| 5 | Volt | [Bouclier électrique](L19-POWERS-PLAYER-REVIEW.md#L33) | C | OK | E437 |
| 6 | Volt | [Décharge](L19-POWERS-PLAYER-REVIEW.md#L37) | C | OK | E438 |
| 7 | Excalibur | [Élan tranchant](L19-POWERS-PLAYER-REVIEW.md#L45) | C | OK | E439 |
| 8 | Excalibur | [Aveuglement radial](L19-POWERS-PLAYER-REVIEW.md#L49) | C | OK | E440 |
| 9 | Excalibur | [Lame exaltée](L19-POWERS-PLAYER-REVIEW.md#L53) | A | OK | E441 |
| 10 | Trinity | [Puits de vie](L19-POWERS-PLAYER-REVIEW.md#L63) | C | OK | W4.29 |
| 11 | Trinity | [Vampire d’énergie](L19-POWERS-PLAYER-REVIEW.md#L67) | C | OK | W4.35 |
| 12 | Trinity | [Bénédiction](L19-POWERS-PLAYER-REVIEW.md#L71) | C | OK | W4.13 |
| 13 | Valkyr | [Ligne de déchirure](L19-POWERS-PLAYER-REVIEW.md#L79) | C | OK | W4.49 |
| 14 | Valkyr | [Cri de guerre](L19-POWERS-PLAYER-REVIEW.md#L83) | C | OK | W4.30 |
| 15 | Valkyr | [Hystérie](L19-POWERS-PLAYER-REVIEW.md#L87) | C | OK | W4.50 |
| 16 | Banshee | [Boom sonique](L19-POWERS-PLAYER-REVIEW.md#L95) | C | OK | W5.42 |
| 17 | Banshee | [Sonar](L19-POWERS-PLAYER-REVIEW.md#L99) | C | OK | W5.31 |
| 18 | Banshee | [Silence](L19-POWERS-PLAYER-REVIEW.md#L103) | C | OK | W5.16 |
| 19 | Harrow | [Condamnation](L19-POWERS-PLAYER-REVIEW.md#L111) | C | OK | W5.43 |
| 20 | Harrow | [Pénitence](L19-POWERS-PLAYER-REVIEW.md#L115) | C | OK | W5.32 |
| 21 | Harrow | [Pacte](L19-POWERS-PLAYER-REVIEW.md#L119) | C | P2 UI | W5.44 |
| 22 | Styanax | [Javelot d’Axios](L19-POWERS-PLAYER-REVIEW.md#L127) | C | OK | W6.32 |
| 23 | Styanax | [Frappe de Tharros](L19-POWERS-PLAYER-REVIEW.md#L131) | C | OK | W6.16 |
| 24 | Styanax | [Dernier rempart](L19-POWERS-PLAYER-REVIEW.md#L135) | A | P1 texte | W6.17 |
| 25 | Nyx | [Contrôle mental](L19-POWERS-PLAYER-REVIEW.md#L143) | C | OK | W6.33 |
| 26 | Nyx | [Carreaux psychiques](L19-POWERS-PLAYER-REVIEW.md#L147) | C | P2 UI | W6.34 |
| 27 | Nyx | [Chaos](L19-POWERS-PLAYER-REVIEW.md#L151) | C | OK | W6.9 |
| 28 | Garuda | [Miroir d’effroi](L19-POWERS-PLAYER-REVIEW.md#L159) | C | OK | W6.35 |
| 29 | Garuda | [Saignée](L19-POWERS-PLAYER-REVIEW.md#L163) | A | P1 UI | W6.10 |
| 30 | Garuda | [Serres chercheuses](L19-POWERS-PLAYER-REVIEW.md#L167) | C | P2 UI | W6.36 |
| 31 | Hildryn | [Incandescence](L19-POWERS-PLAYER-REVIEW.md#L175) | C | OK | W6.32 |
| 32 | Hildryn | [Pillage](L19-POWERS-PLAYER-REVIEW.md#L179) | C | OK | W6.37 |
| 33 | Hildryn | [Tempête d’Égide](L19-POWERS-PLAYER-REVIEW.md#L183) | C | OK | W6.21 |
| 34 | Revenant | [Servitude](L19-POWERS-PLAYER-REVIEW.md#L191) | A | OK | W6.22 |
| 35 | Revenant | [Pillage spectral](L19-POWERS-PLAYER-REVIEW.md#L195) | C | OK | W6.38 |
| 36 | Revenant | [Danse macabre](L19-POWERS-PLAYER-REVIEW.md#L199) | C | OK | W6.23 |
| 37 | Inaros | [Dessiccation](L19-POWERS-PLAYER-REVIEW.md#L207) | C | OK | W6.26 |
| 38 | Inaros | [Dévoration](L19-POWERS-PLAYER-REVIEW.md#L211) | C | OK | W6.39 |
| 39 | Inaros | [Tempête de sable](L19-POWERS-PLAYER-REVIEW.md#L215) | C | OK | W6.27 |
| 40 | Cyte-09 | [Repérage](L19-POWERS-PLAYER-REVIEW.md#L223) | A | P2 texte | W9.30 |
| 41 | Cyte-09 | [Ravitaillement](L19-POWERS-PLAYER-REVIEW.md#L227) | C | OK | W9.21 |
| 42 | Cyte-09 | [Neutralisation](L19-POWERS-PLAYER-REVIEW.md#L231) | A | P2 texte | W9.31 |
| 43 | Chroma | [Souffle spectral](L19-POWERS-PLAYER-REVIEW.md#L239) | C | OK | W9.22 |
| 44 | Chroma | [Armure d'épines](L19-POWERS-PLAYER-REVIEW.md#L243) | A | P1 UI | W9.23 |
| 45 | Chroma | [Effigie déchaînée](L19-POWERS-PLAYER-REVIEW.md#L247) | C | OK | W9.24 |
| 46 | Gyre | [Horizon de bobine](L19-POWERS-PLAYER-REVIEW.md#L255) | C | OK | W9.33 |
| 47 | Gyre | [Grâce cathodique](L19-POWERS-PLAYER-REVIEW.md#L259) | A | OK | W9.34 |
| 48 | Gyre | [Onde de rotor](L19-POWERS-PLAYER-REVIEW.md#L263) | A | OK | W9.25 |
| 49 | Voruna | [Voile de Dynar](L19-POWERS-PLAYER-REVIEW.md#L271) | C | OK | W9.35 |
| 50 | Voruna | [Crocs de Raksh](L19-POWERS-PLAYER-REVIEW.md#L275) | C | P1 UI | W9.11 |
| 51 | Voruna | [Descente d'Ulfrun](L19-POWERS-PLAYER-REVIEW.md#L279) | C | P1 UI | W9.11 |
| 52 | Ember | [Boule de feu](L19-POWERS-PLAYER-REVIEW.md#L289) | C | OK | E454 |
| 53 | Ember | [Immolation](L19-POWERS-PLAYER-REVIEW.md#L293) | C | OK | E460 |
| 54 | Ember | [Inferno](L19-POWERS-PLAYER-REVIEW.md#L297) | B | OK | E484 |
| 55 | Frost | [Gel](L19-POWERS-PLAYER-REVIEW.md#L305) | C | OK | E454 |
| 56 | Frost | [Boule de neige](L19-POWERS-PLAYER-REVIEW.md#L309) | C | OK | E456 |
| 57 | Frost | [Avalanche](L19-POWERS-PLAYER-REVIEW.md#L313) | C | OK | E462 |
| 58 | Loki | [Leurre](L19-POWERS-PLAYER-REVIEW.md#L321) | C | OK | W2.67 |
| 59 | Loki | [Transposition](L19-POWERS-PLAYER-REVIEW.md#L325) | C | OK | W2.96 |
| 60 | Loki | [Désarmement radial](L19-POWERS-PLAYER-REVIEW.md#L329) | C | OK | W2.21 |
| 61 | Nova | [Trou de ver](L19-POWERS-PLAYER-REVIEW.md#L337) | C | OK | W2.101 |
| 62 | Nova | [Lâcher d’antimatière](L19-POWERS-PLAYER-REVIEW.md#L341) | A | P1 texte | W2.102 |
| 63 | Nova | [Amorce moléculaire](L19-POWERS-PLAYER-REVIEW.md#L345) | C | OK | W2.26 |
| 64 | Limbo | [Exil](L19-POWERS-PLAYER-REVIEW.md#L353) | C | OK | W2.70 |
| 65 | Limbo | [Stase](L19-POWERS-PLAYER-REVIEW.md#L357) | C | OK | W2.22 |
| 66 | Limbo | [Cataclysme](L19-POWERS-PLAYER-REVIEW.md#L361) | C | OK | W2.71 |
| 67 | Saryn | [Spores](L19-POWERS-PLAYER-REVIEW.md#L369) | A | OK | W2.72 |
| 68 | Saryn | [Mue](L19-POWERS-PLAYER-REVIEW.md#L373) | C | OK | W2.110 |
| 69 | Saryn | [Miasme](L19-POWERS-PLAYER-REVIEW.md#L377) | C | OK | W2.23 |
| 70 | Protea | [Éventail de grenades](L19-POWERS-PLAYER-REVIEW.md#L385) | C | OK | W3.42 |
| 71 | Protea | [Artillerie incendiaire](L19-POWERS-PLAYER-REVIEW.md#L389) | C | OK | W3.43 |
| 72 | Protea | [Ancre temporelle](L19-POWERS-PLAYER-REVIEW.md#L393) | C | P1 UI | W3.30 |
| 73 | Ivara | [Flèche de sommeil](L19-POWERS-PLAYER-REVIEW.md#L401) | C | OK | W3.45 |
| 74 | Ivara | [Fil de tyrolienne](L19-POWERS-PLAYER-REVIEW.md#L405) | C | OK | W3.46 |
| 75 | Ivara | [Arc d’Artémis](L19-POWERS-PLAYER-REVIEW.md#L409) | C | OK | W3.47 |
| 76 | Wisp | [Réservoirs](L19-POWERS-PLAYER-REVIEW.md#L417) | A | P2 texte | W3.16 |
| 77 | Wisp | [Feu follet](L19-POWERS-PLAYER-REVIEW.md#L421) | C | P1 UI | W3.31 |
| 78 | Wisp | [Porte solaire](L19-POWERS-PLAYER-REVIEW.md#L425) | C | OK | W3.32 |
| 79 | Ash | [Shuriken](L19-POWERS-PLAYER-REVIEW.md#L433) | C | OK | W4.47 |
| 80 | Ash | [Écran de fumée](L19-POWERS-PLAYER-REVIEW.md#L437) | C | OK | W4.28 |
| 81 | Ash | [Téléportation fatale](L19-POWERS-PLAYER-REVIEW.md#L441) | C | OK | W4.48 |
| 82 | Oberon | [Châtiment](L19-POWERS-PLAYER-REVIEW.md#L449) | C | OK | W4.31 |
| 83 | Oberon | [Sol béni](L19-POWERS-PLAYER-REVIEW.md#L453) | A | OK | W4.32 |
| 84 | Oberon | [Jugement](L19-POWERS-PLAYER-REVIEW.md#L457) | C | OK | W4.8 |
| 85 | Sevagoth | [Moisson](L19-POWERS-PLAYER-REVIEW.md#L465) | C | OK | W4.36 |
| 86 | Sevagoth | [Linceul](L19-POWERS-PLAYER-REVIEW.md#L469) | C | OK | W4.37 |
| 87 | Sevagoth | [Ombre de Sevagoth](L19-POWERS-PLAYER-REVIEW.md#L473) | A | OK | E96, W4.38 |
| 88 | Dante | [Verset clair](L19-POWERS-PLAYER-REVIEW.md#L481) | C | OK | W4.39 |
| 89 | Dante | [Verset sombre](L19-POWERS-PLAYER-REVIEW.md#L485) | A | P2 texte | W4.40 |
| 90 | Dante | [Verset final](L19-POWERS-PLAYER-REVIEW.md#L489) | C | P2 UI | W4.14 |
| 91 | Lavos | [Morsure ophidienne](L19-POWERS-PLAYER-REVIEW.md#L497) | C | OK | W5.45 |
| 92 | Lavos | [Ruée de fiole](L19-POWERS-PLAYER-REVIEW.md#L501) | A | OK | W5.46 |
| 93 | Lavos | [Sonde de transmutation](L19-POWERS-PLAYER-REVIEW.md#L505) | C | OK | W5.17 |
| 94 | Gara | [Tempête d’éclats](L19-POWERS-PLAYER-REVIEW.md#L513) | C | OK | W5.33 |
| 95 | Gara | [Vitrification de masse](L19-POWERS-PLAYER-REVIEW.md#L517) | C | OK | W5.47 |
| 96 | Gara | [Lame brisée](L19-POWERS-PLAYER-REVIEW.md#L521) | B | P1 UI | W5.21 |
| 97 | Nezha | [Marcheur de feu](L19-POWERS-PLAYER-REVIEW.md#L529) | C | OK | W5.46 |
| 98 | Nezha | [Chakram flamboyant](L19-POWERS-PLAYER-REVIEW.md#L533) | C | P1 UI | W5.26 |
| 99 | Nezha | [Halo protecteur](L19-POWERS-PLAYER-REVIEW.md#L537) | C | OK | W5.34 |
| 100 | Baruuk | [Esquive](L19-POWERS-PLAYER-REVIEW.md#L545) | A | OK | W5.35 |
| 101 | Baruuk | [Berceuse](L19-POWERS-PLAYER-REVIEW.md#L549) | A | P2 texte | W5.36 |
| 102 | Baruuk | [Tempête sereine](L19-POWERS-PLAYER-REVIEW.md#L553) | A | P2 texte | E96, W5.40 |
| 103 | Narin | [Neote](L19-POWERS-PLAYER-REVIEW.md#L561) | C | OK | W10.53 |
| 104 | Narin | [Naraemagi](L19-POWERS-PLAYER-REVIEW.md#L565) | C | OK | W10.54 |
| 105 | Narin | [Hakchum / Nurinarim](L19-POWERS-PLAYER-REVIEW.md#L569) | A | P1 UI | E96, W10.27 |
| 106 | Citrine | [Explosion fracturée](L19-POWERS-PLAYER-REVIEW.md#L577) | C | OK | W11.27 |
| 107 | Citrine | [Gemme prismatique](L19-POWERS-PLAYER-REVIEW.md#L581) | A | OK | W11.28 |
| 108 | Citrine | [Cristallisation](L19-POWERS-PLAYER-REVIEW.md#L585) | A | P2 texte | W11.49 |
| 109 | Hydroid | [Barrage tempête](L19-POWERS-PLAYER-REVIEW.md#L593) | A | P2 texte | W11.50 |
| 110 | Hydroid | [Raz-de-marée](L19-POWERS-PLAYER-REVIEW.md#L597) | C | OK | W11.51 |
| 111 | Hydroid | [Déluge de tentacules](L19-POWERS-PLAYER-REVIEW.md#L601) | A | OK | W11.29 |
| 112 | Octavia | [Maillet](L19-POWERS-PLAYER-REVIEW.md#L609) | C | OK | W11.30 |
| 113 | Octavia | [Résonateur](L19-POWERS-PLAYER-REVIEW.md#L613) | C | OK | W11.52 |
| 114 | Octavia | [Ampli](L19-POWERS-PLAYER-REVIEW.md#L617) | A | P2 texte | W11.31 |
| 115 | Qorvex | [Pilier Chyrinka](L19-POWERS-PLAYER-REVIEW.md#L625) | C | OK | W11.32 |
| 116 | Qorvex | [Mur de confinement](L19-POWERS-PLAYER-REVIEW.md#L629) | C | P1 texte | W11.53 |
| 117 | Qorvex | [Explosion de creuset](L19-POWERS-PLAYER-REVIEW.md#L633) | A | P1 UI | W11.38 |
| 118 | Temple | [Pyrotechnie](L19-POWERS-PLAYER-REVIEW.md#L641) | C | OK | W11.54 |
| 119 | Temple | [Cri du Ripper](L19-POWERS-PLAYER-REVIEW.md#L645) | A | OK | W11.33 |
| 120 | Temple | [Solo Exalté](L19-POWERS-PLAYER-REVIEW.md#L649) | C | OK | E96, W11.55 |
| 121 | Nokko | [Amanite](L19-POWERS-PLAYER-REVIEW.md#L657) | C | OK | W11.34 |
| 122 | Nokko | [Bonnet de l’Aube](L19-POWERS-PLAYER-REVIEW.md#L661) | C | OK | W11.34 |
| 123 | Nokko | [Source de Spores](L19-POWERS-PLAYER-REVIEW.md#L665) | C | OK | W11.45 |
| 124 | Dagath | [Faux de Wyrd](L19-POWERS-PLAYER-REVIEW.md#L675) | C | OK | W2.65 |
| 125 | Dagath | [Destin](L19-POWERS-PLAYER-REVIEW.md#L679) | A | HOLD règle | W2.66 |
| 126 | Dagath | [Cavalerie de Rakhali](L19-POWERS-PLAYER-REVIEW.md#L683) | C | P1 texte | W2.91 |
| 127 | Rhino | [Charge Rhino](L19-POWERS-PLAYER-REVIEW.md#L691) | C | OK | W2.97 |
| 128 | Rhino | [Peau de fer](L19-POWERS-PLAYER-REVIEW.md#L695) | C | OK | W2.68 |
| 129 | Rhino | [Piétinement Rhino](L19-POWERS-PLAYER-REVIEW.md#L699) | C | OK | W2.69 |
| 130 | Nekros | [Terreur](L19-POWERS-PLAYER-REVIEW.md#L707) | C | OK | W2.103 |
| 131 | Nekros | [Poing de l’âme](L19-POWERS-PLAYER-REVIEW.md#L711) | A | OK | W2.104 |
| 132 | Nekros | [Ombres des morts](L19-POWERS-PLAYER-REVIEW.md#L715) | A | P1 UI | W2.48 |
| 133 | Vauban | [Mine entravante](L19-POWERS-PLAYER-REVIEW.md#L723) | C | OK | W2.73 |
| 134 | Vauban | [Frappe à photons](L19-POWERS-PLAYER-REVIEW.md#L727) | C | OK | W2.74 |
| 135 | Vauban | [Bastille / Vortex](L19-POWERS-PLAYER-REVIEW.md#L731) | C | OK | W2.27 |
| 136 | Nidus | [Virulence](L19-POWERS-PLAYER-REVIEW.md#L739) | A | OK | W2.55 |
| 137 | Nidus | [Larve](L19-POWERS-PLAYER-REVIEW.md#L743) | C | OK | W2.75 |
| 138 | Nidus | [Voracité](L19-POWERS-PLAYER-REVIEW.md#L747) | C | OK | W2.78 |
| 139 | Equinox | [Repos & Rage](L19-POWERS-PLAYER-REVIEW.md#L755) | C | OK | W2.79 |
| 140 | Equinox | [Pacification & Provocation](L19-POWERS-PLAYER-REVIEW.md#L759) | C | OK | W2.108 |
| 141 | Equinox | [Réparation & Mutilation](L19-POWERS-PLAYER-REVIEW.md#L763) | C | OK | W2.54 |
| 142 | Mirage | [Tour de passe-passe](L19-POWERS-PLAYER-REVIEW.md#L771) | C | OK | W2.84 |
| 143 | Mirage | [Éclipse](L19-POWERS-PLAYER-REVIEW.md#L775) | C | OK | W2.84 |
| 144 | Mirage | [Prisme](L19-POWERS-PLAYER-REVIEW.md#L779) | C | OK | W2.109 |
| 145 | Khora | [Fouet acéré](L19-POWERS-PLAYER-REVIEW.md#L787) | C | OK | W2.105 |
| 146 | Khora | [Rets](L19-POWERS-PLAYER-REVIEW.md#L791) | C | OK | W2.81 |
| 147 | Khora | [Cage de Strangledôme](L19-POWERS-PLAYER-REVIEW.md#L795) | A | OK | W2.82 |
| 148 | Atlas | [Éboulement](L19-POWERS-PLAYER-REVIEW.md#L803) | C | OK | W2.106 |
| 149 | Atlas | [Tectonique](L19-POWERS-PLAYER-REVIEW.md#L807) | C | OK | W2.107 |
| 150 | Atlas | [Pétrification](L19-POWERS-PLAYER-REVIEW.md#L811) | C | OK | W2.83 |
| 151 | Xaku | [Étreinte de Lohk](L19-POWERS-PLAYER-REVIEW.md#L819) | A | P1 UI | W2.37 |
| 152 | Xaku | [Les Égarés](L19-POWERS-PLAYER-REVIEW.md#L823) | C | OK | W2.36 |
| 153 | Xaku | [Le Vaste Temps Intemporel](L19-POWERS-PLAYER-REVIEW.md#L827) | C | OK | W2.20 |
| 154 | Mesa | [Batterie balistique](L19-POWERS-PLAYER-REVIEW.md#L835) | C | OK | W3.33 |
| 155 | Mesa | [Salle de tir](L19-POWERS-PLAYER-REVIEW.md#L839) | C | OK | W3.48 |
| 156 | Mesa | [Pacificateurs](L19-POWERS-PLAYER-REVIEW.md#L843) | A | OK | W3.34 |
| 157 | Gauss | [Supersonique](L19-POWERS-PLAYER-REVIEW.md#L851) | C | OK | W3.49 |
| 158 | Gauss | [Blindage cinétique](L19-POWERS-PLAYER-REVIEW.md#L855) | C | OK | W3.35 |
| 159 | Gauss | [Hors-limites](L19-POWERS-PLAYER-REVIEW.md#L859) | A | OK | W3.15 |
| 160 | Wukong | [Marcheur nuageux](L19-POWERS-PLAYER-REVIEW.md#L867) | C | OK | W3.50 |
| 161 | Wukong | [Défi](L19-POWERS-PLAYER-REVIEW.md#L871) | C | OK | W3.36 |
| 162 | Wukong | [Bâton de fer](L19-POWERS-PLAYER-REVIEW.md#L875) | C | OK | W3.51 |
| 163 | Titania | [Enchantement](L19-POWERS-PLAYER-REVIEW.md#L883) | C | OK | W4.52 |
| 164 | Titania | [Lanterne](L19-POWERS-PLAYER-REVIEW.md#L887) | A | OK | W4.41 |
| 165 | Titania | [Ailes rasoirs](L19-POWERS-PLAYER-REVIEW.md#L891) | C | OK | W4.42 |
| 166 | Kullervo | [Avancée furieuse](L19-POWERS-PLAYER-REVIEW.md#L899) | C | OK | W4.53 |
| 167 | Kullervo | [Récompense](L19-POWERS-PLAYER-REVIEW.md#L903) | C | OK | W4.54 |
| 168 | Kullervo | [Malédiction collective](L19-POWERS-PLAYER-REVIEW.md#L907) | A | P2 aide | W4.55 |
| 169 | Caliban | [Tourbillon rasoir](L19-POWERS-PLAYER-REVIEW.md#L915) | A | P1 UI | W10.27 |
| 170 | Caliban | [Progéniture létale](L19-POWERS-PLAYER-REVIEW.md#L919) | C | OK | W10.13 |
| 171 | Caliban | [Frappe de fusion](L19-POWERS-PLAYER-REVIEW.md#L923) | C | OK | W10.46 |
| 172 | Yareli | [Pièges marins](L19-POWERS-PLAYER-REVIEW.md#L931) | C | OK | W10.36 |
| 173 | Yareli | [Aqualames](L19-POWERS-PLAYER-REVIEW.md#L935) | C | OK | W10.37 |
| 174 | Yareli | [Courant de marée](L19-POWERS-PLAYER-REVIEW.md#L939) | C | OK | W10.38 |
| 175 | Jade | [Jugement de Lumière](L19-POWERS-PLAYER-REVIEW.md#L947) | A | OK | W10.39 |
| 176 | Jade | [Symphonie de miséricorde](L19-POWERS-PLAYER-REVIEW.md#L951) | A | P2 texte | W10.47 |
| 177 | Jade | [Yeux d'Ophanim](L19-POWERS-PLAYER-REVIEW.md#L955) | C | OK | W10.48 |
| 178 | Oraxia | [Étreinte de la Toile](L19-POWERS-PLAYER-REVIEW.md#L963) | C | OK | W10.40 |
| 179 | Oraxia | [Baiser de Miséricorde](L19-POWERS-PLAYER-REVIEW.md#L967) | C | P1 UI | W10.27 |
| 180 | Oraxia | [Foulée Soyeuse](L19-POWERS-PLAYER-REVIEW.md#L971) | C | OK | W10.49 |
| 181 | Uriel | [Infernalis](L19-POWERS-PLAYER-REVIEW.md#L979) | C | OK | W10.50 |
| 182 | Uriel | [Remedium](L19-POWERS-PLAYER-REVIEW.md#L983) | A | OK | W10.13 |
| 183 | Uriel | [Soufre](L19-POWERS-PLAYER-REVIEW.md#L987) | C | OK | E96, W10.41 |
| 184 | Brysko | [Main du mort](L19-POWERS-PLAYER-REVIEW.md#L995) | C | OK | W10.51 |
| 185 | Brysko | [Mise à terre](L19-POWERS-PLAYER-REVIEW.md#L999) | B | P1 UI | W10.20 |
| 186 | Brysko | [Brise-noyau](L19-POWERS-PLAYER-REVIEW.md#L1003) | C | OK | W10.52 |
| 187 | Zephyr | [Vent arrière](L19-POWERS-PLAYER-REVIEW.md#L1013) | C | OK | W4.56 |
| 188 | Zephyr | [Rafale](L19-POWERS-PLAYER-REVIEW.md#L1017) | C | OK | W4.57 |
| 189 | Zephyr | [Tornades](L19-POWERS-PLAYER-REVIEW.md#L1021) | C | OK | W4.18 |
| 190 | Follie | [Perspective forcée](L19-POWERS-PLAYER-REVIEW.md#L1029) | A | P1 texte | W7.11 |
| 191 | Follie | [Carnet de croquis](L19-POWERS-PLAYER-REVIEW.md#L1033) | C | P2 UI | W7.21 |
| 192 | Follie | [Plein Air](L19-POWERS-PLAYER-REVIEW.md#L1037) | A | P2 texte | W7.25 |
| 193 | Sirius & Orion | [Éjection coronale / Taillade gravitique](L19-POWERS-PLAYER-REVIEW.md#L1045) | C | P2 texte | W7.37 |
| 194 | Sirius & Orion | [Sanctuaire de Lumière / Ergosphère](L19-POWERS-PLAYER-REVIEW.md#L1049) | C | P2 UI | W7.31 |
| 195 | Sirius & Orion | [Clash Céleste](L19-POWERS-PLAYER-REVIEW.md#L1053) | A | P2 aide | W7.46 |
| 196 | Grendel | [Festin](L19-POWERS-PLAYER-REVIEW.md#L1061) | A | OK | W8.17 |
| 197 | Grendel | [Nourrir](L19-POWERS-PLAYER-REVIEW.md#L1065) | C | P2 UI | W8.20 |
| 198 | Grendel | [Régurgitation](L19-POWERS-PLAYER-REVIEW.md#L1069) | A | OK | W8.21 |
| 199 | Koumei | [Kumihimo](L19-POWERS-PLAYER-REVIEW.md#L1077) | A | P2 texte | W8.28 |
| 200 | Koumei | [Omikuji](L19-POWERS-PLAYER-REVIEW.md#L1081) | A | P1 UI | W8.31 |
| 201 | Koumei | [Bunraku](L19-POWERS-PLAYER-REVIEW.md#L1085) | C | OK | W8.34 |

## Décisions et formulations proposées

### 9 · Excalibur · Lame exaltée · OK

> Choisis un allié non royal puis un ennemi hors Roi/Dame à portée 2, sur une ligne droite ou diagonale dégagée. Élimine la cible sans déplacer l’allié. Les interdictions de capture s’appliquent ; les boucliers absorbant une capture classique n’arrêtent pas ce pouvoir.

**Lecture possible** — Quelles interdictions de capture empêchent cette élimination, notamment entre plans ?

**Constat** — La Lame exige captureAllowed, notamment même plan et source autorisée à capturer, puis un rayon libre. L’effet est une élimination distante. (E441, T69–72,93)

**Suite** — Conserver. « Les interdictions de capture s’appliquent » est exact.

### 21 · Harrow · Pacte · P2 UI

> Choisis deux alliés hors Roi/Dame distants de 2 cases au plus, ou reclique le même pour un seul. Ils deviennent incapturables jusqu’à ton prochain tour, sauf contournement de protection ; à ce prochain tour, ils ne peuvent pas capturer, sauf immunité.

**Lecture possible** — Le second clic pourrait être nécessaire même sans second allié.

**Constat** — Si les seuls choix sont doubles sur la même case, un clic suffit en Conclave. Exemple D4 seul. Sinon le second clic désigne l’autre pièce ou la même. (W5.44, U321–334)

**Suite** — Dans le guide, préciser « Si une seconde sélection est proposée, reclique pour ne garder qu’une pièce. »

### 24 · Styanax · Dernier rempart · P1 texte

> Choisis une colonne avec au moins deux alliés et aucun Roi adverse. Parmi les pions ennemis visibles à portée 3 d’un allié de cette colonne, élimine celui le plus proche de ta première rangée, s’il existe. Repousse les autres ennemis non royaux d’une case vers leur camp, du plus proche de leur première rangée au plus éloigné, si possible.

**Lecture possible** — Où cliquer pour la colonne et quels ennemis sont réellement repoussés ?

**Constat** — Une case désigne toute sa colonne. Le pion doit être sur cette colonne et en ligne dégagée. Sans élimination ni recul possible, aucun choix, même avec deux alliés. (W6.15–19,28)

**Suite** — « Choisis une case de la colonne. Seuls ses ennemis sont concernés. Il faut pouvoir éliminer un pion visible ou repousser au moins un ennemi. »

### 26 · Nyx · Carreaux psychiques · P2 UI

> Choisis deux ennemis non royaux à portée 3 du même allié (sans ligne dégagée requise), ou reclique le même pour un seul. Retire leurs protections et réduit leur portée de 1 à leur prochain tour (min 1, hors Cavaliers et immunités).

**Lecture possible** — Une cible unique pourrait exiger deux clics.

**Constat** — Même exception au double clic que 21 lorsque toutes les options sont simples. (W6.34, U321–334)

**Suite** — Même règle commune que 21.

### 29 · Garuda · Saignée · P1 UI

> Choisis un pion allié à sacrifier, puis un autre allié non royal et sa destination libre à portée 2 selon ses déplacements classiques sans capture (saut du Cavalier autorisé). Ni promotion ni téléportation ; ton Roi doit rester en sécurité.

**Lecture possible** — La voie est-elle vérifiée avant ou après le sacrifice ?

**Constat** — Les déplacements sont calculés avant retrait du pion. Le plateau Conclave ne compose pas blood. La liste donne le sacrifice, l’allié et l’arrivée. (W6.10–12, U324–336,402)

**Suite** — « Le trajet doit être possible avant le sacrifice. » Guider les trois sélections comme en solo.

### 30 · Garuda · Serres chercheuses · P2 UI

> Choisis deux ennemis non royaux sur des cases attaquées par tes pièces hors Roi, ou reclique le même pour un seul. Pendant leurs deux prochains tours, ils ne peuvent pas se rapprocher de ta première rangée par un déplacement volontaire, même en diagonale.

**Lecture possible** — Le même ennemi doit toujours être recliqué.

**Constat** — Même limite du double clic que 21. (W6.36, U321–334)

**Suite** — Appliquer la phrase commune.

### 34 · Revenant · Servitude · OK

> Choisis un pion ennemi non invoqué à portée 2 d’une pièce alliée. Jusqu’au début de ton deuxième prochain tour, tes pièces glissantes peuvent le capturer ou le traverser sur leur trajet sans capturer aucune pièce après lui. Cette traversée ne prolonge pas leur ligne d’attaque.

**Lecture possible** — Quelles pièces sont glissantes ?

**Constat** — Le trajet glissant de Tour, Fou ou Dame autorise la prise du pion ou sa traversée sans prise derrière lui. (T155–157)

**Suite** — Conserver. Illustrer « glissante » par Tour, Fou et Dame dans le glossaire.

### 40 · Cyte-09 · Repérage · P2 texte

> Choisis un allié puis un ennemi non royal à portée 4, alignés sur une rangée, colonne ou diagonale, même avec obstacle. La cible reste repérée jusqu’au début de ton deuxième prochain tour. Tes Tours, Fous et Dame peuvent alors la capturer à travers un obstacle franchissable au maximum (jamais un Roi), sans prolonger leur ligne d’attaque ; leur portée reste applicable.

**Lecture possible** — Quel obstacle peut être franchi, pièce ou mur ?

**Constat** — Repérage possible malgré l’écran. Pour la prise, un seul écran franchissable. Le Roi et un terrain d’arrêt bloquent. (W9.30, T92,153)

**Suite** — Définir en commun « Un écran peut être une pièce non royale du même plan, un mur, du verre, une enclume ou un Pilier. » La prise doit respecter les plans.

### 42 · Cyte-09 · Neutralisation · P2 texte

> Choisis un allié non royal pouvant agir hors Faille, puis un ennemi hors Faille à portée 4 en ligne droite ou diagonale, avec au plus un obstacle franchissable (jamais un Roi). Élimine sans déplacer le lanceur un pion, Cavalier, Fou ou assimilé mineur. Si la cible est une Tour, retire ses protections et immobilise-la pendant ses deux prochains tours. Roi et Dame exclus.

**Lecture possible** — Même doute sur la nature de l’obstacle franchissable.

**Constat** — Même filtre de trajet, appliqué dès le tir. Le tireur et la cible sont hors Faille. (W9.3,31, T92)

**Suite** — Renvoyer à la même définition que 40. Préciser les assimilés admis, dont le Golem, à la différence de 75.

### 44 · Chroma · Armure d'épines · P1 UI

> Choisis un allié hors Roi/Dame : protège-le contre les captures par pions et pièces mineures jusqu’au début de ton prochain tour. À ce tour uniquement, s’il est attaqué, sélectionne Pas d’épines, la pièce puis une de ses huit cases voisines libres. Ce pas est une action bonus sans charge ni tour, et les deux Rois doivent rester en sécurité.

**Lecture possible** — Le pas se joue-t-il au tour de pose ou au tour suivant, une fois la protection expirée ?

**Constat** — L’attaque est testée au tour suivant, après expiration de la protection. Le Conclave appelle le bonus « Pas épineux » et le registre « Pas d’épines ». (W9.5–6,23,32, U179,562)

**Suite** — « À ton prochain tour seulement, si la pièce est alors attaquée, choisis Pas d’épines, la pièce puis sa destination. » Aligner le bouton sur le registre.

### 47 · Gyre · Grâce cathodique · OK

> Choisis un pion, Cavalier ou Fou allié puis une case orthogonalement voisine libre : déplace-le sur cette case. Si cette pièce réussit une capture classique à ton prochain tour (hors jetons, Ombres, Golems et Venari), réduit les CD en cours de 2 et restitue une charge d’Horizon (max 3), sans avancer les T. L’effet est consommé par la capture ou expire à la fin de ce tour.

**Lecture possible** — Les exclusions concernent-elles la pièce qui capture ou la victime ?

**Constat** — Le lanceur reçoit la marque. Les exclusions du test de capture effective portent ici sur la victime, la charge est plafonnée à trois. (W9.34, E228,244,550–551)

**Suite** — Conserver. Variante facultative « Si elle capture une pièce autre qu’un jeton, une Ombre, un Golem ou Venari… »

### 48 · Gyre · Onde de rotor · OK

> Choisis un ennemi non royal à portée 3 d’un allié : immobilise-le à son prochain tour. Le courant rebondit automatiquement sur jusqu’à deux autres ennemis non royaux distincts à portée 2 du précédent ; ils ne peuvent pas capturer à leur prochain tour. Priorité au plus proche, puis N/S/E/O, NE/NO/SE/SO, et ordre alphabétique des cases en cas d’égalité.

**Lecture possible** — Comment départager deux rebonds à portée égale hors des axes ?

**Constat** — Distance puis signes des deux écarts, puis coordonnées. Une cible décalée de deux colonnes et une rangée vers le nord-est relève de NE. (W9.2,25)

**Suite** — Conserver. Le terme direction suffit avec un exemple de secteur dans le guide.

### 50 · Voruna · Crocs de Raksh · P1 UI

> Choisis un allié hors Roi/Dame pouvant agir, puis un ennemi non royal hors Faille à portée 2 et une case libre orthogonalement voisine de la cible. Ton allié bondit sur la case choisie sans exiger de ligne dégagée. La cible et son premier voisin ennemi non royal hors Faille (N/S/E/O) ne peuvent pas capturer à leur prochain tour.

**Lecture possible** — Je peux sélectionner les trois cases sur le plateau.

**Constat** — Le couple lanceur et ennemi est codé dans hunt, inconnu du libellé. Deux cibles différentes peuvent partager la même arrivée E4. (W9.11–16, U402–422)

**Suite** — Afficher « Lanceur D4 · Cible E5 → E4 ». Voir preuve I.

### 51 · Voruna · Descente d'Ulfrun · P1 UI

> Choisis un Cavalier allié pouvant agir (un Fou seulement s’il ne reste aucun Cavalier allié), puis un pion, Cavalier, Fou ou assimilé mineur ennemi hors Faille. Choisis une case libre orthogonalement voisine de cette cible, à portée 2 du lanceur : il bondit et élimine la cible. Si elle était isolée (aucune autre pièce de son camp sur ses huit cases voisines), le lanceur est incapturable jusqu’au début de ton prochain tour, hors exceptions explicites comme Sonar.

**Lecture possible** — La case d’arrivée suffit à distinguer la victime dans la liste.

**Constat** — Même collision que 50. À arrivée identique, la victime de l’élimination change. (W9.11–16, U402–422)

**Suite** — Afficher séparément la victime et la destination avant confirmation.

### 54 · Ember · Inferno · OK

> Choisis une pièce de ton cimetière, puis une case vide accessible sans glace sur tes deux premières rangées (pion sur sa rangée de départ uniquement). Ressuscite-la sur cette case en dépensant des Flammes selon son type de base : Pion 1, Cavalier 2, Fou 3, Tour 4, Dame 5. Il faut disposer du coût.

**Lecture possible** — Où choisir la victime au cimetière en Conclave ?

**Constat** — Un bouton de rappel est généré pour chaque pièce disposant d’une arrivée légale. La liste des captures est informative. (E484–488, U350–375,564)

**Suite** — Conserver. Le bouton de rappel résout le doute initial.

### 62 · Nova · Lâcher d’antimatière · P1 texte

> Choisis un allié puis une de ses huit cases voisines vides, non réservées et sans terrain posé : place un orbe (un seul actif). À ton prochain tour uniquement, sélectionne Déplacer l’orbe puis une case voisine sans terrain, vide ou occupée par un pion ennemi. Ce mouvement bonus ne consomme ni charge ni tour ; il élimine le pion percuté et fait disparaître l’orbe, même sans victime. Le bonus doit laisser les deux Rois en sécurité ; l’orbe expire à la fin du tour si inutilisé.

**Lecture possible** — La seconde case doit-elle être voisine de l’orbe ou du lanceur ?

**Constat** — Le bonus demande comme source la case de l’orbe avant la destination. L’activation seule ne la présélectionne pas. (W2.53, E93, U179,324–336)

**Suite** — « À ton prochain tour uniquement, choisis Déplacer l’orbe, la case de l’orbe puis une de ses huit voisines. »

### 67 · Saryn · Spores · OK

> Choisis un ennemi non royal hors jetons d’invocation, sans limite de portée. Infecte-le d’une Spore (max 2) ; atteindre 2 Spores l’empêche de capturer à son prochain tour. À chaque fin de son tour où il n’a pas bougé, il transmet une Spore à une pièce non royale de son propre camp hors jetons d’invocation sur ses huit cases voisines, choisi automatiquement par ordre des coordonnées (moins de 2 Spores), si elle existe.

**Lecture possible** — La transmission déplace-t-elle la Spore ou en crée-t-elle une autre ?

**Constat** — La transmission ajoute une Spore sans retirer celle du porteur. Le destinataire ne retransmet pas immédiatement. (E224–226,300–303)

**Suite** — Conserver, ou « ajoute une Spore à… ».

### 72 · Protea · Ancre temporelle · P1 UI

> Choisis un allié non royal : mémorise sa case actuelle. Durant tes 3 prochains tours, le Rappel temporel est une action bonus : sélectionne cette pièce pour la téléporter sur sa case mémorisée si elle est libre et accessible. Retire notamment l’immobilisation, l’interdiction de capture, les Spores et la Faille ; les deux Rois doivent rester en sécurité. Le rappel ne consomme pas le tour et efface l’ancre.

**Lecture possible** — Un clic sur la pièce suffit à rappeler l’allié.

**Constat** — Le bouton « Retour à l’ancre » attend la pièce puis la case mémorisée si elle est libre. L’ancre est créée sur la case occupée, ce qui explique son indisponibilité tant qu’elle y reste. (W3.7,20–24, U179,562)

**Suite** — « Choisis Rappel temporel, la pièce puis sa case mémorisée libre. » Aligner le nom du bouton.

### 76 · Wisp · Réservoirs · P2 texte

> Choisis Hâte ou Vitalité, puis une case vide sans terrain dans ta moitié du plateau. Hâte : une Tour, un Fou ou une Dame alliée qui y commence son tour gagne +1 case de portée de déplacement sans capture ; un pion qui y commence son tour peut avancer de deux cases libres sans en passant ni promotion. Vitalité : protège l’allié présent contre les captures par pions ennemis. Deux réservoirs permanents max ; le plus ancien est remplacé.

**Lecture possible** — Que gagne une Tour déjà capable de parcourir toute la colonne ?

**Constat** — La portée de déplacement est majorée après calcul du plafond. Sans réduction de portée, une Tour couvrant déjà sept cases n’atteint rien de plus. (T127,155–157, E381)

**Suite** — « Pour une Tour, un Fou ou une Dame, Hâte permet de regagner une case de déplacement sans capture si la portée est réduite. »

### 77 · Wisp · Feu follet · P1 UI

> Choisis un allié non royal : mémorise un repère intangible deux cases devant lui, même si occupé. À ton prochain tour seulement, sélectionne cet allié pour le téléporter sur le repère s’il est libre et accessible, par une action bonus. Le rappel ne consomme pas le tour et les deux Rois doivent rester en sécurité.

**Lecture possible** — Le marqueur est choisi automatiquement après la pièce.

**Constat** — « Rappel du leurre » en Conclave au lieu de « Rappel du feu follet ». La destination mémorisée reste une sélection explicite. (W3.8,20–24, U179,562)

**Suite** — « À ton prochain tour seulement, choisis Rappel du feu follet, l’allié puis le repère libre. » Harmoniser le bouton.

### 83 · Oberon · Sol béni · OK

> Choisis la case centrale de trois cases horizontales consécutives, sans Roi adverse ; terrain interdit sauf feu, glace ou mine adverses, ou ton ancien Sol béni. Remplace la zone précédente et retire ces terrains et la corrosion adverse des trois cases. Jusqu’au début de ton troisième prochain tour, protège les alliés présents contre l’immobilisation et les déplacements forcés adverses, et empêche la corrosion adverse de s’y installer.

**Lecture possible** — La corrosion empêche-t-elle la pose avant sa purge ?

**Constat** — La corrosion est stockée séparément du terrain. Sa présence seule ne bloque pas la pose, la corrosion adverse est retirée. (W4.32–33)

**Suite** — Conserver.

### 87 · Sevagoth · Ombre de Sevagoth · OK

> Choisis une des huit cases voisines de ton Roi, libre et accessible. Invoque une Ombre mobile qui se déplace et capture comme un Cavalier, sans alimenter le Puits des âmes. Elle disparaît au début de ton quatrième prochain tour, ou plus tard si sa disparition mettrait prématurément un Roi en échec. Disponible dès 4 Âmes, même avant T13.

**Lecture possible** — Quatre Âmes débloquent-elles seulement ou sont-elles consommées ?

**Constat** — Les quatre Âmes annulent l’attente. Seule la charge du pouvoir est débitée. (E96,253,575, W4.38)

**Suite** — Conserver « Disponible dès 4 Âmes ».

### 89 · Dante · Verset sombre · P2 texte

> Choisis un ennemi hors Roi/Dame à portée 3 d’au moins un allié, sans sélectionner la source. Limite sa portée à 2 cases pendant ses deux prochains tours, sauf les Cavaliers, assimilés et immunités. Le Verset sombre devient le dernier Verset prononcé.

**Lecture possible** — Peut-on choisir un Cavalier malgré son exemption ?

**Constat** — Un Cavalier peut être ciblé et le Verset est enregistré malgré l’absence de réduction. Il peut donc préparer le Verset final. (W4.40, T88)

**Suite** — « Un Cavalier peut recevoir le Verset sans perdre de portée. »

### 90 · Dante · Verset final · P2 UI

> Il faut avoir prononcé un Verset clair ou sombre. Dernier Verset clair : choisis 1 ou 2 alliés hors Roi/Dame (même case deux fois pour un seul), sans limite de distance ; protège-les contre les captures par pions et pièces mineures jusqu’au début de ton prochain tour. Dernier Verset sombre : activation globale, immobilise à leur prochain tour les ennemis non royaux sous Verset sombre actif ou immobiles depuis deux de leurs tours (au moins une cible requise).

**Lecture possible** — Même pour un choix unique, il faut deux clics.

**Constat** — Pour la branche claire, même exception au double clic que 21. (W4.14–17,51, U321–334)

**Suite** — Appliquer la phrase commune.

### 92 · Lavos · Ruée de fiole · OK

> Choisis un allié hors Roi/Dame puis une case libre exactement deux cases plus loin en direction orthogonale, trajet libre. Le départ et la case traversée doivent être sans terrain. Déplace l’allié et laisse deux cases Alchimiques sur le départ et le passage jusqu’au début de ton deuxième prochain tour : elles arrêtent les ennemis qui y entrent ou les traversent et interrompent leurs lignes d’attaque au-delà.

**Lecture possible** — Un coup traversant est-il interdit ou raccourci ?

**Constat** — Quand le trajet est contrôlé, la première case d’arrêt devient la destination et une prise prévue plus loin est annulée. (W5.46, T44, E145–150)

**Suite** — Conserver. Ne pas promettre un arrêt pour les sauts sans trajet.

### 96 · Gara · Lame brisée · P1 UI

> Si tes murs de verre sont présents, brise-les tous : choisis un pion ennemi orthogonalement voisin d’un mur, ou le mur proposé si aucun pion n’est éligible. Sans mur, choisis un allié puis une direction orthogonale : les deux cases devant lui doivent être vides ou ennemies, sans Roi ni obstacle. Élimine un pion ennemi orthogonalement voisin des murs ou de la coupe au choix, s’il existe (sinon confirme la case proposée). Immobilise les autres ennemis non royaux orthogonalement voisins des murs ou de la coupe à leur prochain tour. Briser tes murs déclenche aussi Éclat de verre.

**Lecture possible** — Comment matérialiser la direction puis confirmer une coupe sans pion ?

**Constat** — Avec mur, cible directe. Sans mur, cut combine source et première case. La liste ne décode pas ce couple. Sans pion la dernière case à valider est la première de la coupe. (W5.21–24, U402–422)

**Suite** — « Sans mur, choisis l’allié puis la première case de la coupe. Choisis ensuite le pion ou, à défaut, confirme la première case. » Afficher la direction même à victime identique.

### 98 · Nezha · Chakram flamboyant · P1 UI

> Choisis un allié hors Roi/Dame puis un ennemi non royal à portée 3, sur une ligne droite ou diagonale dégagée. Choisis ensuite une case libre orthogonalement voisine de cet ennemi. Téléporte l’allié sur cette case ; la cible ne peut pas capturer à son prochain tour.

**Lecture possible** — Je sélectionne trois cases successives sur le plateau.

**Constat** — La liste décode chakra, le plateau ne compose pas le couple source et cible. (W5.26–27, U324–336,402)

**Suite** — Conserver le texte. Guider source, ennemi puis arrivée sur le plateau.

### 100 · Baruuk · Esquive · OK

> Choisis un allié hors Roi/Dame. Protège-le contre les captures effectuées à portée 2, sauf par un Roi ou contournement de protection, jusqu’à ton prochain tour. Retenue −1 (minimum 0).

**Lecture possible** — Exactement deux cases ou jusqu’à deux, diagonales comprises ?

**Constat** — La distance est inférieure ou égale à deux, en comptant les diagonales. (T80)

**Suite** — Conserver si la portée est définie dans le guide.

### 101 · Baruuk · Berceuse · P2 texte

> Choisis un allié voisin d’au moins un ennemi non royal éligible. Immobilise jusqu’à 2 de ses voisins ennemis orthogonaux à leur prochain tour, automatiquement dans l’ordre Nord, Sud, Est, Ouest. Retenue −1, ou −2 si deux cibles sont immobilisées (minimum 0).

**Lecture possible** — Le passif annonce −1 même quand le pouvoir annonce −2. Les deux réductions se cumulent-elles ?

**Constat** — Deux immobilisations font passer Retenue de 4 à 2. La phrase du passif « chaque Esquive/Berceuse diminue la jauge de 1 » omet l’exception. Pas de double débit. (W5.36, E248,558)

**Suite** — Conserver la fiche. Dans le passif « Berceuse réduit la Retenue de 1 par cible retenue, au plus 2. »

### 102 · Baruuk · Tempête sereine · P2 texte

> Retenue 0 requise. Choisis un allié non royal puis une case voisine pour indiquer une direction orthogonale ou diagonale : vise les ennemis non royaux sur les trois premières cases de cette ligne. Du plus éloigné au plus proche sur la ligne, repousse chacun jusqu’à 2 cases vers son propre camp ; s’il n’a pas reculé de 2 cases, immobilise-le pendant ses 2 prochains tours.

**Lecture possible** — Une pièce interposée arrête-t-elle la ligne ?

**Constat** — Le balayage prend les ennemis des trois cases même avec un écran. Le recul exige des cases accessibles. (W5.14–15,48)

**Suite** — « Sur les trois cases de la direction choisie, même derrière une pièce… » Ne pas confondre axe de visée et recul vers le camp.

### 105 · Narin · Hakchum / Nurinarim · P1 UI

> T10 dès 3 Glaces, sinon T13. Choisis un allié hors Roi/Dame puis une case libre à portée 3 pour le téléporter ; retire les protections des ennemis non royaux orthogonalement voisins de son arrivée, applique Givre jusqu’au début de ton deuxième prochain tour et immobilise-les à leur prochain tour. Avec moins de 3 Glaces, gagne 1 par ennemi touché (max 4). Dès 3 Glaces, consomme toute la jauge et, si une cible éligible existe, choisis un pion ou une pièce mineure ennemie portant déjà ton Givre à portée 2 de la case choisie pour l’éliminer.

**Lecture possible** — L’élimination exige-t-elle trois Glaces avant le saut ou après les gains du saut ?

**Constat** — La jauge est lue avant saut, seules les cibles déjà givrées comptent. Le couple frost comprend source et arrivée même sans victime. (W10.28–31, U324–336,402)

**Suite** — « Avec au moins 3 Glaces avant le saut… » Guider les deux sélections et rendre la troisième conditionnelle, sans redemander l’arrivée.

### 107 · Citrine · Gemme prismatique · OK

> Choisis une case vide sans terrain à portée 3 d’un allié. Invoque un Prisme immobile et capturable jusqu’au début de ton quatrième prochain tour, un actif max. Quand tu réalises une capture classique effective à portée 2 du Prisme, gagne 1 Éclat (max 3), réduis tes CD en cours de 1 et le premier ennemi non royal dans ce rayon ne peut pas capturer à son prochain tour (plus proche, puis priorité N/S/E/O et diagonales).

**Lecture possible** — La récompense du Prisme se cumule-t-elle avec celle du passif ?

**Constat** — Une prise près du Prisme et sur cible marquée ne donne qu’une fois le gain de Géoluminescence. L’interdiction voisine est propre à la proximité. (W11.77–81)

**Suite** — Conserver, ou « déclenche Géoluminescence ».

### 108 · Citrine · Cristallisation · P2 texte

> Choisis un allié non royal ou ton Prisme, puis un ennemi non royal à portée 3. La cible et l’autre ennemi non royal éligible le plus proche de la source (s’il existe ; départage N/S/E/O, diagonales) perdent leurs protections, reçoivent Cristal et Cristallisation jusqu’au début de ton deuxième prochain tour et sont immobilisés à leur prochain tour. Dès 3 Éclats, consomme-les pour affecter jusqu’à 2 autres ennemis au lieu d’un. Une capture classique effective d’une cible cristallisée donne 1 Éclat et réduit tes CD de 1 ; elle protège le preneur non royal contre les captures par pions au prochain tour adverse.

**Lecture possible** — L’autre ennemi doit-il aussi être à portée 3 ? Cumul des gains avec le passif ?

**Constat** — Toutes les cibles sont à portée 3 de la source. Une prise remplissant les deux critères ne double pas le gain. La protection du preneur est distincte. (W11.49,77–81)

**Suite** — « Parmi les autres ennemis non royaux à portée 3 de la source, affecte le plus proche… La prise déclenche Géoluminescence une seule fois. »

### 109 · Hydroid · Barrage tempête · P2 texte

> Choisis deux cases vides sans terrain, orthogonalement voisines, chacune à portée 3 d’un allié ; au plus 2 cases Inondées alliées déjà actives. Inonde-les jusqu’au début de ton troisième prochain tour (max 4 pour ce pouvoir). Tout ennemi non royal qui y arrive, même par déplacement forcé, perd ses protections et subit une portée réduite de 1 case à son prochain tour (hors Cavalier et assimilés pour la portée, immunités et Hydroid).

**Lecture possible** — Le passif exclut les invocations. La fiche de la zone dit tout ennemi non royal.

**Constat** — Un jeton comme le Maillet est exclu par tokenAt, conformément au passif. La fiche dit « Tout ennemi non royal ». Voir séquence II. (W11.87–94, T29)

**Suite** — « Tout ennemi non royal hors jetons d’invocation qui y arrive… » Conserver les autres immunités.

### 111 · Hydroid · Déluge de tentacules · OK

> Choisis le centre d’une zone complète 3×3 sans Roi à portée 3 d’un allié. Inonde les cases vides sans terrain jusqu’au début de ton deuxième prochain tour et immobilise les ennemis non royaux de la zone à leur prochain tour. Élimine à la place les pions ennemis déjà sur tes cases Inondées, hors Faille.

**Lecture possible** — La limite de quatre cases des autres inondations vaut-elle ici ?

**Constat** — Déluge appelle flood sans plafond. La zone vide de l’exemple en donne neuf. Les deux autres pouvoirs précisent leur propre limite. (W11.23,29,50–51)

**Suite** — Conserver. Pas de plafond universel à ajouter.

### 114 · Octavia · Ampli · P2 texte

> Choisis ton Maillet comme centre ; s’il est absent, choisis une case vide sans terrain à portée 3 d’un allié. La zone doit être une 3×3 complète sans Roi, valable jusqu’au début de ton deuxième prochain tour. Pendant l’effet, Maillet incapturable et son interdiction de capture s’étend aux voisins diagonaux. Les alliés non royaux qui commencent leur tour dans la zone ignorent la réduction de portée et l’interdiction de capture durant ce tour.

**Lecture possible** — Le centre suit-il le Maillet si on le déplace ?

**Constat** — Le centre de zone est une case mémorisée. Les propriétés du Maillet dépendent de la durée d’Ampli. Ces deux références sont distinctes. (W11.31,52,103,112, T73)

**Suite** — « La zone reste centrée sur la case choisie. » Ne pas promettre un déplacement du Maillet pendant cette fenêtre.

### 116 · Qorvex · Mur de confinement · P1 texte

> Choisis un allié non royal puis une case orthogonalement voisine pour indiquer la direction. La bande de 3 cases de long sur 3 de large devant l’allié doit être complète et sans Roi. En partant du plus proche, attire d’une case les ennemis non royaux déplaçables des flancs vers les cases centrales libres, un seul par case centrale (Ouest avant Est si couloir vertical, Nord avant Sud si horizontal). Applique Radiation jusqu’au début de ton deuxième prochain tour aux ennemis déplacés.

**Lecture possible** — Même sans déplacement possible, la bande sans Roi suffit.

**Constat** — Une bande complète et sans Roi ne suffit pas. Sans transfert possible depuis un flanc, l’action n’est pas proposée. (W11.53)

**Suite** — « Au moins un ennemi non royal d’un flanc doit pouvoir rejoindre une case centrale libre. »

### 117 · Qorvex · Explosion de creuset · P1 UI

> Choisis un allié non royal puis une case orthogonalement voisine pour orienter le faisceau : jusqu’à 4 cases, sans Roi adverse, immobilise les ennemis non royaux à leur prochain tour. Si la ligne touche un Pilier allié, elle résonne aussi vers ton autre Pilier s’il est aligné ou à portée 3 du premier. Immobilise également leurs voisins ennemis orthogonaux ; si un pion ennemi irradié hors Faille est voisin d’un de ces Piliers, choisis-le pour l’éliminer à la place.

**Lecture possible** — Le faisceau traverse-t-il les obstacles ? Faut-il choisir un pion diagonalement voisin aussi ?

**Constat** — La ligne est énumérée sans arrêt sur un écran. Seuls les pions irradiés orthogonalement voisins d’un Pilier concerné sont proposés. creuset combine source et direction. Sans victime la destination technique répète la première case. (W11.10,38–43, U402)

**Suite** — Guider source, direction puis victime éventuelle. « Le faisceau traverse les obstacles. Seul un pion irradié hors Faille orthogonalement voisin d’un de ces Piliers peut être éliminé. »

### 119 · Temple · Cri du Ripper · OK

> Choisis un allié hors Roi/Dame : protège-le contre les captures par pions et pièces mineures jusqu’à ton prochain tour. Sync si ton tour précédent était un coup classique : à la place, rends-le incapturable et purge ses malus, immobilisation comprise. Sync réduit le CD de ce pouvoir de 1 et donne 1 Charge de Lizzie (max 3).

**Lecture possible** — La protection de Sync expire-t-elle au même instant que la protection ordinaire ?

**Constat** — Les deux protections prennent fin au même instant, deux demi-coups après la pose. Sync ajoute une purge immédiate. (W11.33)

**Suite** — Conserver.

### 125 · Dagath · Destin · HOLD règle

> Choisis un ennemi non royal : marque-le jusqu’au début de ton troisième prochain tour. Si tu prends une autre pièce ennemie éligible avant l’expiration de la marque, celle-ci est consommée et la portée de la cible marquée est limitée à 1 case pendant ses 2 prochains tours.

**Lecture possible** — Quelle autre prise est éligible pour déclencher la marque ?

**Constat** — La prise d’une autre pièce que jeton ou Golem dépense la marque, même en cas de sauvetage par Nokko. Cas historique reproduit, voir séquence IV. La boucle ne vérifie pas saved. (E227–228,270–271, lot D)

**Suite** — Alex doit trancher si une prise annulée par sauvetage dépense la marque. Conserver « éligible » en attendant. Aucun nouveau défaut revendiqué.

### 126 · Dagath · Cavalerie de Rakhali · P1 texte

> Choisis un Cavalier allié puis une autre case de sa rangée ou colonne, ligne entière sans Roi adverse. Repousse d’une case vers leur propre camp les pions, Cavaliers, Fous, Conculystes, Démons et Laika ennemis sur cette ligne, en commençant par ceux les plus proches de leur camp. Immobilise les cibles bloquées à leur prochain tour.

**Lecture possible** — Toute ligne sans Roi adverse passant par le Cavalier convient.

**Constat** — Une ligne sans ennemi admissible ne produit ni transfert ni immobilisation et donc aucune intention. (W2.89–95)

**Suite** — « La ligne doit contenir au moins une des cibles indiquées. » Ne pas promettre une action si la sécurité royale l’interdit.

### 131 · Nekros · Poing de l’âme · OK

> Choisis un pion allié puis un ennemi non royal sur la même colonne, à portée 3. Sacrifie ton pion et repousse l’ennemi de deux cases vers son propre camp : les deux cases derrière doivent être libres, ton Roi doit rester en sécurité.

**Lecture possible** — Un écran entre le pion et la cible empêche-t-il le sacrifice ?

**Constat** — L’écran entre pion et cible est permis. Les deux cases au-delà doivent être libres. L’absence de condition de trajet a le sens canonique. (W2.104, qa/l18-power-anomalies.test.mjs, premier cas)

**Suite** — Conserver.

### 132 · Nekros · Ombres des morts · P1 UI

> La dernière pièce alliée capturée éligible (hors Roi/Dame) est sélectionnée automatiquement dans ton cimetière. Choisis une case vide sans terrain sur tes deux premières rangées, ou la rangée de départ des pions pour un pion. Ressuscite-la comme Ombre jusqu’au début de ton quatrième prochain tour ; elle disparaît ensuite et ne retourne pas au cimetière si capturée.

**Lecture possible** — L’Ombre conserve-t-elle le mouvement du défunt ou prend-elle celui de Sevagoth ?

**Constat** — La pièce est imposée, garde son type et reçoit un délai d’Ombre. Le Conclave attend tout de même un clic sur « Rappeler… » avant la case, contrairement à ce que suggère « sélectionnée automatiquement ». (W2.49–50, U350–375)

**Suite** — « La dernière pièce éligible est imposée. Dans le Conclave, choisis son bouton Rappeler puis la case de retour. » Ou présélectionner la source unique.

### 136 · Nidus · Virulence · OK

> Choisis un pion allié puis un autre pion allié de la même colonne, ou le même deux fois pour un seul. Chaque pion choisi avance d’une case libre vers le camp ennemi ; les deux doivent pouvoir avancer. Pas de capture, d’en passant ni de promotion ou Mutation.

**Lecture possible** — Deux pions consécutifs peuvent-ils avancer en file ?

**Constat** — Les deux avancées sont vérifiées sur le plateau initial. Un pion derrière l’autre ne peut donc pas compter sur la libération de la case. Virulence garde son second clic. (W2.55–60, U321–322,577–579)

**Suite** — Conserver le texte et l’aide dédiée.

### 147 · Khora · Cage de Strangledôme · OK

> Choisis une case vide sans terrain, avec ses quatre voisines orthogonales sans terrain et aucun Roi dans les huit cases voisines. Les quatre cases orthogonales forment une Cage : les pièces ennemies ne peuvent ni y entrer ni en sortir jusqu’au début de ton deuxième prochain tour. Un Cavalier de Wisp peut en sortir.

**Lecture possible** — Un ennemi peut-il traverser la Cage sans y finir son coup ?

**Constat** — Un rayon glissant extérieur ne traverse pas une case de Cage. Un saut sans trajet est une question différente. La sortie de Wisp est explicitement traitée. (T39,93,156, E164–165)

**Suite** — Conserver. Ne pas généraliser l’interdiction aux sauts par-dessus.

### 151 · Xaku · Étreinte de Lohk · P1 UI

> Choisis un pion allié pouvant se déplacer, puis un ennemi non royal à portée 2 de ce pion. Choisis une case libre à portée 3 pour y déplacer le pion selon la géométrie de mouvement de la cible : les trajets glissants doivent être dégagés. Le pion conserve sa forme ; pas de capture, d’en passant ni de promotion.

**Lecture possible** — Si la cible est un pion, dans quel sens et sur combien de cases avance-t-on ?

**Constat** — Avec un pion modèle, un pas droit dans le sens du joueur. Le couple copy regroupe le pion et le modèle dans la liste. (W2.38–44, U402)

**Suite** — Guider les trois sélections. « Si le modèle est un pion, avance d’une case dans ton sens. »

### 156 · Mesa · Pacificateurs · OK

> Choisis un de tes Fous ou ta Dame. À la fin du prochain coup adverse consommant son tour, toute pièce ennemie non royale déplacée et arrivée sur une case attaquée par cette pièce est immobilisée à son prochain tour. Le marquage cesse alors ; si la pièce marquée a disparu, aucun effet.

**Lecture possible** — Une arrivée forcée ou un échange compte-t-il aussi ?

**Constat** — Le contrôle porte sur les entrées de moving du camp qui termine son tour encore à leur arrivée, même si plusieurs pièces ont été déplacées. Il exclut les Rois et les actions bonus. (W3.34, E273,293–297)

**Suite** — Conserver. Ne pas l’étendre à toute apparition sur le plateau.

### 159 · Gauss · Hors-limites · OK

> Activation globale, pour tes deux prochains tours personnels. Tes pions peuvent avancer de deux cases libres même hors de leur rangée de départ, sans promotion ni en passant avec ce double pas. Tes Tours peuvent prolonger un déplacement orthogonal sans capture par un dernier pas diagonal libre, sans capturer.

**Lecture possible** — Les quatre diagonales ou seulement les deux vers l’avant ?

**Constat** — Les quatre pas diagonaux sont considérés après un trajet orthogonal, sous réserve d’une case disponible. (T158)

**Suite** — Conserver.

### 164 · Titania · Lanterne · OK

> Choisis un pion ennemi, à n’importe quelle distance : immobilise-le pendant ses deux prochains tours et fais-en le centre de la Lanterne. Jusqu’au début de ton deuxième prochain tour, les ennemis non royaux se trouvant dans ses huit cases voisines doivent y rester (ou atteindre le centre), même pour attaquer. Le pion reste capturable.

**Lecture possible** — La zone survit-elle à la prise du pion ?

**Constat** — L’aura dépend du pion porteur encore présent. Une fois capturé, il ne délimite plus de zone. (W4.41, T42)

**Suite** — Conserver. « Tant que le pion est présent » est une précision facultative.

### 168 · Kullervo · Malédiction collective · P2 aide

> Choisis deux ennemis hors Roi/Dame à portée 2 l’un de l’autre. Jusqu’au début de ton 3e prochain tour, si tu captures effectivement l’un par un coup classique, l’autre est détruit si sa valeur est inférieure ou égale à celle du capturé ; sinon il est immobilisé pendant ses 2 prochains tours.

**Lecture possible** — Comment comparer les valeurs des unités spéciales ?

**Constat** — La comparaison porte sur la valeur logique, par exemple Golem 3, Jumeau 5, Séraphin 9. (T41, E258)

**Suite** — Afficher les deux valeurs dans le détail de sélection. Éviter de recopier la table sur la fiche.

### 169 · Caliban · Tourbillon rasoir · P1 UI

> Choisis un Conculyste capable d’agir, puis une arrivée libre à 2 cases en ligne droite ou diagonale dégagée. Si un ennemi non royal est orthogonalement voisin de l’arrivée, sélectionne-en un : il est repoussé d’une case dans la direction qui l’éloigne du Conculyste, si possible. Sinon, valide l’arrivée seule.

**Lecture possible** — Faut-il sélectionner aussi un voisin qu’on ne peut pas repousser ?

**Constat** — Avec voisin admissible, le choix reste requis même si le recul sera impossible. Sans voisin, la liste répète l’arrivée après le couple whirl. (W10.29, U402)

**Suite** — Guider source et arrivée, puis « Choisis le voisin même s’il est bloqué » ou « Valider l’arrivée seule ».

### 175 · Jade · Jugement de Lumière · OK

> Choisis une case vide sans terrain à portée 3 du Séraphin : un Puits de lumière y reste jusqu’au début de ton 2e prochain tour. Lorsqu’une pièce non royale y termine un déplacement, il purge certains malus et l’immobilisation d’un allié, ou retire les protections d’un ennemi. Deux puits actifs maximum : un troisième remplace le plus ancien.

**Lecture possible** — Quels malus précis sont purgés ?

**Constat** — La purge alliée suit une liste fermée incluant notamment Spores, Givre et Faille. Ce n’est pas une suppression de tout statut. (W10.3,39,58, E222)

**Suite** — Conserver « certains malus ». Rendre la liste accessible dans le détail partagé avec 182.

### 176 · Jade · Symphonie de miséricorde · P2 texte

> Choisis le Séraphin puis une arrivée libre à 1 ou 2 cases en ligne droite ou diagonale. Le trajet peut traverser un seul allié, pas un ennemi ni un obstacle ; aucune capture. Bascule alors le Chant de Grâce à Fureur ou inversement.

**Lecture possible** — Dans quel Chant commence-t-on ?

**Constat** — Le Chant commence en Grâce. Le passif présente les deux états sans annoncer l’état de départ. (E82, W10.47)

**Suite** — « Tu commences en Grâce. » Ajouter cette phrase au passif.

### 179 · Oraxia · Baiser de Miséricorde · P1 UI

> Choisis une Tisseuse ou un Cavalier capable d’agir, puis un pion, une pièce mineure ou une Tour ennemie à portée 3, immobilisée ou qui ne peut pas capturer, hors Faille. Choisis une arrivée libre orthogonalement voisine de la cible : ton allié bondit sans trajet à dégager. Élimine le pion ou la pièce mineure ; retire les protections de la Tour et l’immobilise pendant ses 2 prochains tours.

**Lecture possible** — Les trois cases sont directement cliquables en Conclave.

**Constat** — La liste représente mercy par source et cible puis arrivée. Pas de première source directement sélectionnable sur une case dans ce parcours. (W10.28,30, U402)

**Suite** — Conserver le texte et guider les trois sélections du plateau.

### 182 · Uriel · Remedium · OK

> Si un Démon a été capturé et que tu en as moins de 3 présents ou stockés hors plateau, choisis une case libre de tes 2 rangées de départ pour ressusciter le dernier capturé. Sinon, choisis un ennemi non royal à portée 2 d’un Démon présent : purge certains malus et l’immobilisation de tes Démons présents, marque la cible de Soufre jusqu’au début de ton 2e prochain tour et lui interdit la capture à son prochain tour.

**Lecture possible** — Quels malus précis sont purgés ?

**Constat** — Dans la branche sans résurrection, les Démons présents reçoivent la même liste de purge que le Puits. L’immobilisation est traitée séparément. (W10.3,13–17)

**Suite** — Conserver avec la même aide que 175.

### 185 · Brysko · Mise à terre · P1 UI

> Si Laika est présente, choisis deux ennemis non royaux différents à portée 2 d’elle. Jusqu’au début de ton 2e prochain tour, capturer classiquement l’un retire les protections de l’autre et l’immobilise à son prochain tour. Si Laika est absente et non stockée hors plateau, choisis une case libre de tes 2 rangées de départ pour la faire revenir ; tu peux alors lier deux cibles à portée 2 ou valider le rappel seul.

**Lecture possible** — Comment terminer le rappel seul quand deux cibles sont disponibles ?

**Constat** — Le rappel seul existe même avec deux cibles. Dans la liste « Invocation D2 · Repère de lien D2 → D2 » ne dit pas que le lien est absent. Hors rappel, les deux cases ennemies sont directement sélectionnables. (W10.20–24, U402–422)

**Suite** — Afficher « Rappeler Laika en D2 sans lien » ou « Rappeler en D2 et lier D3 à E3 ». Donner un choix explicite sans lien.

### 190 · Follie · Perspective forcée · P1 texte

> Choisis un allié non royal puis une arrivée libre à portée 3 : téléportation sans capture ni promotion. Si tu choisis un Tremplin allié, un rebond de 1 ou 2 cases peut prolonger l’arrivée. Encre jusqu’au début de ton 2e prochain tour les ennemis non royaux orthogonalement voisins de l’arrivée réelle ; ils ne peuvent pas capturer à leur prochain tour.

**Lecture possible** — Quelle direction pour un rebond après téléportation non alignée ?

**Constat** — La commande vise l’arrivée finale. La direction prend le signe de chaque écart. Depuis D4 via F5, le rebond de deux donne H7. Vers G6 le trajet direct est prioritaire. (W7.11–18, E168–169)

**Suite** — « Pour rebondir, choisis l’arrivée finale proposée au-delà du Tremplin. Si l’arrivée est accessible directement, la téléportation directe est prioritaire. » Montrer le trajet retenu.

### 191 · Follie · Carnet de croquis · P2 UI

> Choisis un Croquis dans la roue, puis une case vide sans terrain (2 croquis actifs maximum, jusqu’au début de ton 2e prochain tour). Autoportrait : invoque un Autoportrait immobile et capturable qui se sacrifie à la place d’un allié hors Roi/Dame voisin dans les 8 directions lors d’une tentative de capture classique, sans déplacement de l’attaquant, qu’il encre s’il est non royal. Tremplin : propose un rebond allié de 1 ou 2 cases libres dans le même sens lors d’un coup classique ou de Perspective. Enclume : mur bloquant ; à sa disparition immobilise le premier pion ennemi orthogonalement voisin à son prochain tour (Nord, Sud, Est, Ouest) et l’encre pendant 4 demi-coups.

**Lecture possible** — Une roue doit s’ouvrir aussi en Conclave.

**Constat** — Le texte demande la roue. Dans le Conclave ce sont des boutons de mode pour Autoportrait, Tremplin ou Enclume. (W7.4,21–24, U348,356–375)

**Suite** — « Choisis Autoportrait, Tremplin ou Enclume, puis une case vide sans terrain. » Garder les indications propres à la roue dans l’aide solo.

### 192 · Follie · Plein Air · P2 texte

> Choisis 1 ou 2 ennemis hors Roi/Dame encrés par toi ou voisins d’un de tes Croquis dans les 8 directions (même cible deux fois pour une seule), non immunisés aux déplacements forcés. Stocke-les dans des Ballons hors plateau, cases réservées, jusqu’au début de ton 2e prochain tour. Action bonus Éclater les ballons : retour avant ton coup si les deux Rois restent en sécurité ; sinon retour automatique lorsque possible. À leur retour, immobilise à leur prochain tour et encre les ennemis non royaux orthogonalement voisins.

**Lecture possible** — Les voisins de qui sont affectés et pendant combien de temps sont-ils encrés ?

**Constat** — Les voisins sont calculés autour des cases de retour effectives. L’Encre dure quatre demi-coups à partir du retour. Double clic conditionnel comme 21. (W7.26–27, E318–322)

**Suite** — « À leur retour, chaque ennemi non royal orthogonalement voisin d’une case de retour est immobilisé à son prochain tour et encré pendant quatre demi-coups. »

### 193 · Sirius & Orion · Éjection coronale / Taillade gravitique · P2 texte

> Choisis Sirius ou Orion présent (pas 3 Étoiles consécutives du même frère), puis la cible non royale ennemie à portée 3, chemin dégagé. Sirius attire d’une case sur sa diagonale vers lui ; Orion repousse d’une case sur une ligne droite ou diagonale et retire les protections. Ton trou noir peut aussi être ciblé : déplacement de 2 cases libres dans le sens du pouvoir, durée prolongée d’un tour et attraction d’un ennemi voisin. Active le frère choisi et ajoute son Étoile (max 4), puis l’autre peut faire son pas autonome si légal.

**Lecture possible** — Un obstacle empêche aussi de cibler le trou noir.

**Constat** — La ligne dégagée s’applique aux pièces. Pour son propre trou noir, le test de ligne est levé mais les deux cases du déplacement doivent être libres. Une attraction nécessite une cible admissible. En Conclave, le frère est un bouton de mode. (W7.37–42)

**Suite** — « Ton trou noir peut être ciblé même derrière un obstacle. Les deux cases de son déplacement doivent être libres. Il attire un ennemi voisin si possible. » Si l’écran devait bloquer aussi, arbitrer avant tout changement de règle.

### 194 · Sirius & Orion · Sanctuaire de Lumière / Ergosphère · P2 UI

> Choisis Sirius ou Orion présent (pas 3 Étoiles consécutives du même frère), puis une case sans terrain. Sirius : lumière sur une case libre ou alliée, protège les alliés non royaux contre les captures par pions au centre, puis en croix orthogonale dès ton prochain tour. Orion : trou noir sur case vide, un actif max ; attire aussitôt le premier ennemi non royal éligible parmi les 8 voisins (Nord, Sud, Est, Ouest puis diagonales). Durée jusqu’au début de ton 3e prochain tour ; active le frère et ajoute son Étoile (max 4), puis pas autonome de l’autre si légal.

**Lecture possible** — Il faut cliquer sur un frère sur le plateau avant la case.

**Constat** — Le guide nomme les frères. Les boutons de mode demandent « Sanctuaire » ou « Ergosphère », sans sélection de la pièce du frère. (W7.29–35, U348,356–374)

**Suite** — « Choisis Sanctuaire (Sirius) ou Ergosphère (Orion), puis une case sans terrain. »

### 195 · Sirius & Orion · Clash Céleste · P2 aide

> Les deux frères doivent être présents et tu dois avoir au moins 2 Étoiles. Consomme toutes les Étoiles sans en créer, échange les frères et immobilise à leur prochain tour les ennemis non royaux sur le segment entre eux. Si les deux couleurs d’Étoiles sont présentes et qu’un pion ou une pièce mineure éligible est sur ce segment, choisis-en un à éliminer ; sinon activation globale. Le pas autonome habituel suit si légal.

**Lecture possible** — Que devient le segment si les deux frères ne sont pas alignés ?

**Constat** — Aucun alignement obligatoire. Le segment intermédiaire est discrétisé par arrondi. B2 vers E4 passe par C3 et D3. Une seule case à éliminer peut être proposée sans que tous les autres effets soient visibles. (W7.7,46)

**Suite** — « Les frères peuvent être désalignés. » Montrer les cases du segment calculé avant confirmation au lieu de détailler l’arrondi.

### 196 · Grendel · Festin · OK

> Choisis un allié non royal capable d’agir puis un pion ou une pièce mineure ennemie orthogonalement voisine, hors Faille/Pétrification. Avale la cible dans le Ventre (2 proies maximum) : sa case est libérée et ses compteurs d’état suspendus hors plateau. Retour automatique prévu au début de ton 3e prochain tour, sur la case de départ ou une autre case autorisée si nécessaire ; report si aucun retour légal.

**Lecture possible** — Quelle case de retour l’emporte si l’origine est occupée ?

**Constat** — Origine d’abord. Si occupée, recherche par distance puis secteur puis coordonnées, avec vérification de sécurité. Dans certaines configurations de sécurité un report reste possible. (E318–320)

**Suite** — Conserver. « Ou une autre case autorisée » évite une promesse de retour systématique.

### 197 · Grendel · Nourrir · P2 UI

> Le Ventre doit contenir au moins une proie, sans la consommer. Choisis 1 ou 2 alliés hors Roi/Dame (même pièce deux fois pour une seule). Jusqu’à ton prochain tour, toute capture effective de l’un d’eux immobilise son preneur non royal à son prochain tour. Réduit de 2 tours personnels les CD des autres pouvoirs et avance de 2 tours l’ouverture de Régurgitation si encore verrouillée, sans la rendre disponible avant ton prochain tour.

**Lecture possible** — Le second clic reste requis même avec une seule pièce éligible.

**Constat** — Même exception au double clic que 21 lorsque les seules options utilisent une case unique. (W8.20, U321–334)

**Suite** — Appliquer la phrase commune.

### 198 · Grendel · Régurgitation · OK

> Choisis une proie du Ventre, un allié non royal capable d’agir, puis une case voisine pour indiquer la direction (orthogonale ou diagonale). Projette la proie jusqu’à 4 cases libres, avec au moins 1 case d’arrivée possible. Si un pion percute un ennemi non royal, seule la proie est détruite ; retire les protections de la cible et l’immobilise pendant ses 2 prochains tours. Sinon la proie revient immobilisée à son prochain tour. Si une pièce mineure percute un ennemi, elle le repousse d’une case si possible, sinon l’immobilise pendant ses 2 prochains tours.

**Lecture possible** — Peut-on viser un ennemi adjacent sans case libre, et une mineure est-elle immobilisée après impact ?

**Constat** — Il faut une première case libre. Une mineure revient immobilisée même si elle percute. Le panneau Ventre propose la proie, puis le plateau le lanceur et la direction. (W8.21–25, U377–388)

**Suite** — Conserver. L’exigence d’au moins une arrivée est explicite.

### 199 · Koumei · Kumihimo · P2 texte

> Choisis les 2 extrémités d’un fil droit de 3 cases vides sans terrain, orthogonal ou diagonal. Le fil reste jusqu’au début de ton 2e prochain tour ; remplace le précédent. Somme 3–8 : ne stoppe pas le déplacement, mais la première pièce ennemie non royale touchée ne peut pas capturer à son prochain tour ; 9–13 : immobilise à son prochain tour la première qui s’y arrête ; Béni (somme ≥14 ou au moins 2 six, prioritaire) : arrête et immobilise la première qui entre ou traverse à son prochain tour. Le fil disparaît à son premier déclenchement.

**Lecture possible** — Pour 3–8, toucher signifie-t-il traverser ou finir sur le fil ?

**Constat** — Le fil faible réagit sur le trajet effectivement parcouru ou à l’arrivée. Le fil intermédiaire réagit à l’arrêt. Un saut n’a pas les cases intermédiaires d’un glissement. (W8.29, E142–146,306–307)

**Suite** — « Somme 3–8, la première pièce ennemie non royale qui entre sur le fil ou le traverse poursuit son déplacement mais ne peut pas capturer à son prochain tour. »

### 200 · Koumei · Omikuji · P1 UI

> Choisis un allié hors Roi/Dame, protégé des captures par pions jusqu’à ton prochain tour. Tire un nouveau Défi à réussir par un coup classique dans tes 4 prochains tours personnels : pion dans la moitié adverse, capture par Cavalier/Fou, pièce non pion au centre, ou donner échec. Béni : réussite immédiate ; sinon le Défi expire s’il n’est pas accompli. En cas de réussite, un Décret permanent non possédé est accordé : Fortune (CD futurs non nuls −1, min. 2), Soie (tes Cavaliers/Fous ancrés contre les déplacements forcés ennemis), Égide (tes non-royaux au centre protégés des captures par pions).

**Lecture possible** — Quelles cases font partie du centre ?

**Constat** — Centre D4, E4, D5, E5. La fiche dit correctement « moitié adverse ». Les deux interfaces disent « Pion en 5e rangée », trop restrictif. D5→D6 valide aussi le prédicat. (W8.2,14, T36, U394,398, game.mjs 123)

**Suite** — Utiliser « Finir un coup classique de pion dans la moitié adverse » aux deux endroits. Définir les quatre cases du centre une seule fois.
