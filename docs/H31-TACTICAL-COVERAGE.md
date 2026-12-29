# H31 — Revue des 67 Warframes et 201 pouvoirs

Échantillon obtenu · 67 Warframes, 201 pouvoirs, 178 aperçus observés, 110 notes courtes, 3 avertissements de hasard, 201 preuves par tests existants, 0 pouvoirs sans preuve. Les compteurs décrivent ces seules positions.

Le passif et les descriptions viennent du registre du moteur. L’inspecteur affiche le passif de la pièce consultée. Les conséquences sont issues de la simulation locale. Les lignes ci-dessous indiquent une preuve par pouvoir. Les références qa indiquent une action acceptée dans un test de règles existant, observée avant son exécution. Les passifs sont décrits depuis le registre, leur déclenchement reste à vérifier dans chaque interaction. Elles couvrent un échantillon de cibles et ne certifient pas toutes les interactions.

Positions de référence dans qa/tactical-coverage.mjs, indices 0 (formation initiale), 1 et 2 (positions synthétiques). Mode laboratoire, graine 9. Relancer avec `node qa/tactical-matrix-report.mjs`. Pour renouveler les preuves des tests existants, exécuter `node qa/tactical-test-evidence.mjs` et enregistrer son JSON dans `qa/tactical-test-evidence.json`.

Statuts : aperçu observé, partiel si aucune note courte dédiée, hasard si seul un avertissement est affiché, à vérifier si aucune action utilisable dans ces positions. Le texte du pouvoir reste accessible dans sa fiche.

## mag

Passif · Polarité : un pion ennemi adjacent orthogonalement à deux de tes pièces ne peut pas avancer (il peut capturer).

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| pull | Attire un pion adverse de deux cases vers ton camp, si les deux cases sont libres. Pas de promotion par pouvoir. | qa/audit.test.mjs:6 · e7 → e5 · Pion e7 → e5 | Preuve de test · aperçu partiel |
| polarize | Échange deux pièces alliées non royales voisines orthogonalement. | qa/audit.test.mjs:6 · a1 → b1 · Tour a1 → b1 · Cavalier b1 → a1 | Preuve de test · aperçu partiel |
| crush | Échange deux pièces adverses non royales voisines orthogonalement, l’une à portée 3 de tes pièces. | qa/engine.test.mjs:6 · c6 → d6 · Cavalier c6 → d6 · Tour d6 → c6 | Preuve de test · aperçu partiel |

## volt

Passif · Surcharge : une tour peut traverser un pion allié lors d’un déplacement sans capture.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| speed | Avance un pion d’une case libre, puis d’une case dans n’importe quelle direction. Pas de capture, d’en passant ni de promotion. | qa/engine.test.mjs:6 · e2 → d4 · Pion e2 → d4 | Preuve de test · aperçu partiel |
| shield | Déplace une tour alliée d’une case diagonale vide. Le roque avec cette tour est perdu. | qa/engine.test.mjs:6 · a1 → b2 · Tour a1 → b2 | Preuve de test · aperçu partiel |
| discharge | Déplace une pièce alliée non royale de deux cases orthogonales vers une case vide, même en sautant une pièce. | qa/engine.test.mjs:6 · c1 → c3 · Cavalier c1 → c3 | Preuve de test · aperçu partiel |

## excalibur

Passif · Parade : la pièce non royale ayant capturé est protégée des pions au prochain tour adverse.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| dash | Un pion allié effectue un dash de trois cases en avant, toutes libres. Pas de capture, d’en passant ni de promotion. | qa/engine.test.mjs:6 · e2 → e5 · Pion e2 → e5 | Preuve de test · aperçu partiel |
| blind | Immobilise une pièce adverse non royale à portée 2 pendant son prochain tour (elle contrôle toujours ses cases). | qa/audit.test.mjs:6 · f4 → e3 · Immobilisation en e3 | Preuve de test + note |
| blade | Une pièce alliée non royale élimine à distance une pièce adverse hors Roi et Dame à 2 cases maximum, en ligne droite et sans obstacle. | qa/engine.test.mjs:6 · c4 → d5 · Retrait en d5 · Parade en c4 | Preuve de test · aperçu partiel |

## ember

Passif · Passif : ses pièces ignorent les cases en feu. Embrase les pièces pour alimenter Inferno.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| fireball | Clique une case vide : elle bloque les pièces et les lignes d’attaque jusqu’à ton prochain tour. Tous les 3 embrasements distincts : 1 lancer bonus gratuit. | qa/terrain.test.mjs:6 · e2 → e2 · Feu en e2 | Preuve de test + note |
| immolate | Embrase une pièce non royale (alliée ou ennemie) une seule fois : +1 flamme. Toutes les 3 nouvelles pièces, gagne un lancer bonus. | qa/terrain.test.mjs:6 · a2 → a2 · Immolation · Charges restantes après usage : 7 | Preuve de test · aperçu partiel |
| inferno | Ressuscite une pièce alliée capturée sur une case libre de ton camp. Pion 1, cavalier 2, fou 3, tour 4, reine 5 flammes. | qa/terrain.test.mjs:6 · grave:w:e2 → e2 · Pion en e2 | Preuve de test · aperçu partiel |

## frost

Passif · Passif : ses pièces ne glissent pas sur la glace. Les murs restent des obstacles physiques.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| freeze | Clique une case vide : pendant 2 tours complets, toute pièce hors cavalier entrant dessus glisse d’une case dans sa direction si possible. | qa/terrain.test.mjs:6 · e6 → e6 · Glace en e6 | Preuve de test + note |
| globe | Clique un pion allié : crée 3 cases de mur libres devant lui (gauche, centre, droite) pendant 2 tours complets. | qa/terrain.test.mjs:6 · e2 → e2 · Mur en d3, e3, f3 · 2 tours | Preuve de test + note |
| avalanche | Clique une pièce alliée non royale : immobilise les pièces non royales, même alliées, autour d’elle pendant leur prochain tour. Leurs attaques restent actives. | qa/terrain.test.mjs:6 · d3 → d3 · Gel allié : c2 · Gel adverse : c4, d4 | Preuve de test + note |

## dagath

Passif · Destinée funeste : capturer un de ses cavaliers immobilise le preneur au prochain tour adverse.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| wyrd | Une pièce adverse à portée 2 d’un cavalier ne peut plus capturer jusqu’à ton prochain tour. | qa/wave2.test.mjs:4 · d5 → d5 · Début : Capture interdite en d5 | Preuve de test + note |
| doom | Marque une pièce ennemie non royale 3 tours. Une autre capture ennemie limite la cible à 1 case pendant 2 tours. | qa/wave2.test.mjs:4 · e6 → e6 · Début : Marque en e6 | Preuve de test + note |
| rakhali | Choisis un cavalier puis une case de sa rangée ou colonne. Repousse les pions et pièces mineures ennemis de cette ligne ; les bloqués sont immobilisés. | qa/audit.test.mjs:6 · e4 → e7 · Pion e6 → e7 · Pion e5 → e6 | Preuve de test · aperçu partiel |

## loki

Passif · Adhésion murale : les pièces sur les colonnes a/h sont protégées des captures de pions.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| decoy | Place un leurre immobile, capturable et bloquant, pendant 2 tours. | qa/engine.test.mjs:24 · d5 → d5 · Leurre en d5 | Preuve de test · aperçu partiel |
| transposition | Échange deux pièces alliées non royales ; aucun pion en première ou dernière rangée. | qa/wave2.test.mjs:4 · a1 → b2 · Cavalier b2 → a1 · Tour a1 → b2 | Preuve de test · aperçu partiel |
| disarm | Portée des dames, tours et fous ennemis plafonnée à 2 cases durant leurs 2 prochains tours. | qa/wave2.test.mjs:4 · global → global · Noirs : Désarmement | Preuve de test · aperçu partiel |

## rhino

Passif · Impact lourd : une capture de tour immobilise les pions ennemis orthogonalement adjacents à l’arrivée.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| rhinocharge | Pion/cavalier se déplace orthogonalement de 1–3 cases, sans capture, et pousse le premier obstacle non royal si l’arrière est libre. | qa/audit.test.mjs:6 · d2 → d5 · Fin : Mine en d3 | Preuve de test + note |
| ironskin | Protège une pièce alliée hors Roi et Dame pendant 3 tours, un seul bouclier actif. La prochaine capture échoue et consomme le tour adverse si légal. | qa/full-roster-interactions.test.mjs:2 · e4 → e4 · Début : Bouclier en e4 | Preuve de test + note |
| stomp | Fige les pièces adverses non royales dans un rayon de 2 cases d’une pièce alliée pour leur prochain tour. | qa/wave2.test.mjs:4 · e2 → e2 · Immobilisation en c3 | Preuve de test + note |

## nova

Passif · Étoile vide : la pièce qui capture une pièce de Nova hors pion ne peut pas capturer à son prochain tour.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| wormhole | Lie deux cases libres 2 tours. Une pièce qui termine son coup sur l’une est transportée sur l’autre si libre. | qa/wave2.test.mjs:4 · e3 → h4 · Portail en e3, h4 | Preuve de test + note |
| antimatter | Place un orbe adjacent à une pièce alliée. Au prochain tour, déplace-le gratuitement d’une case ; un pion ennemi percuté disparaît avec lui. | qa/wave2.test.mjs:4 · e3 → f3 · Orbe en f3 | Preuve de test + note |
| molecular | Pendant deux tours : Slowva réduit la portée maximale adverse d’une case (hors roi/cavaliers), Speedva permet les doubles pas de pion. | qa/wave2.test.mjs:4 · mode:slow → mode:slow · Adversaire · Ralentissement : encore 2 tours personnels | Preuve de test + note |

## nekros

Passif · Profanation : les captures ennemies hors pion avancent la disponibilité, puis réduisent le CD d’Ombres des Morts d’un tour.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| terror | Repousse une pièce ennemie non royale à 2 cases d’une pièce alliée d’une case vers son camp. | qa/audit.test.mjs:6 · d4 → e3 · Pion e3 → e2 | Preuve de test · aperçu partiel |
| soulpunch | Sacrifie un de tes pions non cloué pour repousser de deux cases un ennemi non royal de sa colonne à 3 cases ou moins, chemin libre. | qa/wave2.test.mjs:4 · d4 → d5 · Cavalier d5 → d7 · Retrait en d4 | Preuve de test · aperçu partiel |
| shadows | Ressuscite la dernière pièce alliée capturée hors reine sur les deux premières rangées ; disparaît après 4 tours. | qa/audit.test.mjs:6 · grave:lost-rook → a1 · Tour en a1 | Preuve de test · aperçu partiel |

## limbo

Passif · Deux plans : les pièces ne capturent que dans leur plan ; les pièces glissantes hors Faille traversent les cases des pièces dans la Faille.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| banish | Envoie une pièce non royale dans la Faille 3 tours, jusqu’au début du tour de son propriétaire. | qa/audit.test.mjs:6 · d5 → d5 · Entrée dans la Faille : d5 · Début : Faille en d5 | Preuve de test + note |
| stasis | Immobilise les pièces adverses de la Faille pendant 2 tours. | qa/wave2.test.mjs:4 · global → global · Immobilisation en d5 | Preuve de test + note |
| cataclysm | Zone 3×3 sans roi : les pièces présentes passent dans la Faille pendant 3 tours. | qa/review09.test.mjs:5 · d5 → d5 · Entrée dans la Faille : d6, d5 · Début : Faille en d6, d5 | Preuve de test + note |

## saryn

Passif · Venin persistant : une case de capture est corrodée 2 tours ; les pions ennemis ne peuvent pas s’y arrêter.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| spores | Infecte une pièce ennemie non royale. Après 1 tour immobile elle contamine une voisine ; 2 spores empêchent une capture 1 tour. | qa/wave2.test.mjs:4 · d5 → d5 · Spores en d5 | Preuve de test · aperçu partiel |
| molt | Décale une pièce alliée d’une case orthogonale vide et laisse une mue capturable 2 tours, contaminant son preneur. | qa/engine.test.mjs:24 · d7 → d6 · Pion d7 → d6 · Mue en d7 | Preuve de test · aperçu partiel |
| miasma | Immobilise les ennemis infectés non royaux 1 tour ; les pions à 2 spores sont détruits. | qa/wave2.test.mjs:4 · global → global · Retrait en d5 · Retrait en e5 | Preuve de test · aperçu partiel |

## vauban

Passif · Ancrage tactique : les pièces ignorent les déplacements forcés adverses. Les tours et cavaliers échangent leur position de départ.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| mine | Un piège sur case vide stoppe la première pièce adverse qui y entre ou la traverse ; 2 mines actives maximum. | qa/wave2.test.mjs:4 · d3 → d3 · Mine en d3 | Preuve de test + note |
| photon | Cible une case : au début de ton prochain tour, détruit le pion ennemi qui y demeure, sauf si sa disparition met son Roi en échec. | qa/audit.test.mjs:6 · e7 → e7 · Photon en e7 | Preuve de test + note |
| bastille | Zone 3×3 sans roi. Bastille interdit l’entrée adverse 2 tours ; Vortex attire vers le centre la première pièce éligible : Nord, Sud, Est, Ouest puis diagonales. | qa/audit.test.mjs:6 · mode:vortex → d4 · Cavalier d5 → d4 | Preuve de test · aperçu partiel |

## nidus

Passif · Mutation : un pion qui atteint la sixième rangée peut se transformer en cavalier. Nidus commence sans Dame, avec 3 Tours et 12 Pions.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| virulence | Avance d’une case libre jusqu’à deux pions alliés de la même colonne. Sélectionne deux pions (ou deux fois le même pour un seul). | qa/wave2.test.mjs:4 · a3 → a5 · Pion a5 → a6 · Pion a3 → a4 | Preuve de test · aperçu partiel |
| larva | Cible une case vide : attire un pion adjacent libre de se déplacer, priorité orthogonale puis diagonale ; immobilise un pion adverse attiré 1 tour. | qa/wave2.test.mjs:4 · d3 → d3 · Pion c3 → d3 | Preuve de test · aperçu partiel |
| ravenous | Infeste une zone 3×3 sans Roi pendant deux tours : les pions alliés à l’intérieur peuvent capturer droit devant eux. | qa/wave2.test.mjs:4 · d4 → d4 · Infestation en c5, d5, e5, c4, d4, e4, c3, d3, e3 | Preuve de test + note |

## equinox

Passif · Métamorphose : tes pièces de Jour (a–d) ne peuvent être immobilisées ; celles de Nuit (e–h) ne peuvent être déplacées de force.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| rest | Immobilise un ennemi non royal en Nuit pour un tour, ou force un pion ennemi en Jour à avancer d’une case libre. | qa/wave2.test.mjs:4 · e5 → e5 · Immobilisation en e5 | Preuve de test + note |
| pacify | Échange deux pièces alliées non royales, l’une de Jour et l’autre de Nuit. | qa/wave2.test.mjs:4 · a2 → h2 · Pion a2 → h2 · Cavalier h2 → a2 | Preuve de test · aperçu partiel |
| mend | Si davantage d’alliés en Jour, détruis un pion ou une pièce mineure adverse à portée 2 ; sinon protège les pièces en Nuit des captures par pions et pièces mineures jusqu’au prochain tour. | qa/wave2.test.mjs:4 · d4 → d4 · Retrait en d4 | Preuve de test · aperçu partiel |

## mirage

Passif · Galerie des glaces : deux clones commencent en c3/f3. Après un déplacement de Dame, les clones suivent d’une case si possible. Ils n’attaquent ni ne promeuvent.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| sleight | Piège un clone pendant 2 tours. Le preneur est immobilisé au prochain tour. | qa/wave2.test.mjs:4 · d4 → d4 · Piège en d4 | Preuve de test · aperçu partiel |
| eclipse | Un clone ne peut plus être capturé jusqu’à ton prochain tour. | qa/wave2.test.mjs:4 · d4 → d4 · Éclipse en d4 | Preuve de test · aperçu partiel |
| prism | Échange ta Dame avec un de tes clones en jeu. | qa/wave2.test.mjs:4 · d1 → c3 · Clone c3 → d1 · Dame d1 → c3 | Preuve de test · aperçu partiel |

## khora

Passif · Lien de Venari : si capturé, Venari revient une fois après trois de tes tours, sur une case libre près du Roi à la fin de ton 3e tour ; sinon reporté.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| whip | Repousse d’une case un ennemi non royal à 2 cases en ligne droite de Venari ou de ta Dame. | qa/special.test.mjs:4 · d4 → d5 · Pion d5 → d6 | Preuve de test · aperçu partiel |
| ensnare | Immobilise un ennemi non royal et un voisin adverse orthogonal, un tour. | qa/special.test.mjs:4 · d5 → d5 · Immobilisation en d5, e5 | Preuve de test + note |
| strangledome | Sur une case vide sans Roi adjacent, crée une cage de quatre cases orthogonales : les ennemis ne peuvent y entrer ni en sortir pendant 2 tours. | qa/special.test.mjs:4 · d4 → d4 · Cage en d5, d3, e4, c4 | Preuve de test + note |

## atlas

Passif · Gravats : à sa première capture, chaque Golem gagne un bouclier annulant la prochaine capture. Un Golem se déplace comme un Roi non royal.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| landslide | Déplace un Golem ou Pion de 2 cases libres en ligne droite et immobilise un ennemi non royal une case devant son arrivée. | qa/special.test.mjs:4 · d4 → d6 · Immobilisation en d7 | Preuve de test + note |
| tectonics | Mur de pierre sur deux cases vides orthogonales adjacentes, pendant deux tours. | qa/special.test.mjs:4 · d3 → e3 · Mur en d3, e3 | Preuve de test + note |
| petrify | Ennemi non royal à portée 2 d’une pièce alliée : immobilisé et incapturable pour ses deux prochains tours. | qa/audit.test.mjs:6 · e3 → e3 · Début : Pétrification en e3 · Immobilisation en e3 | Preuve de test + note |

## xaku

Passif · Esquive du Néant : la première tentative de capture classique d’une pièce mineure alliée échoue et consomme le tour adverse, sauf si elle donne échec.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| grasp | Choisis un pion allié, une pièce adverse non royale à portée 2, puis imite son mouvement vers une case vide à 3 cases maximum. | qa/special.test.mjs:4 · copy:d3:d4 → f4 · Pion d3 → f4 | Preuve de test · aperçu partiel |
| lost | Ennemi non royal à portée 2 d’une pièce alliée : choisis capture interdite au prochain tour ou recul d’une case libre. | qa/special.test.mjs:4 · mode:silence → d5 · Début : Capture interdite en d5 | Preuve de test + note |
| vast | Réduit la portée ennemie non royale (hors pions) d’une case pendant deux de ses tours et tes CD en cours de 2 tours. | qa/special.test.mjs:4 · global → global · Le Vaste Temps Intemporel · Charges restantes après usage : 0 | Preuve de test · aperçu partiel |

## protea

Passif · Cadence : après 3 capacités payantes, la prochaine mineure/intermédiaire est gratuite en charge, CD conservé. La majeure ne dépense pas le bonus ; le lancer gratuit ne compte pas.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| fan | Deux cases libres orthogonalement adjacentes : arrêt adverse interdit, traversée autorisée, 2 tours. | qa/wave3.test.mjs:5 · d5 → e5 · Cadence : 1 · Passage interdit en d5, e5 | Preuve de test + note |
| artillery | Tourelle capturable adjacente à un allié, 2 tours. Élimine le premier pion adverse terminant son coup sur sa ligne orthogonale dégagée à portée 3, puis disparaît. | qa/engine.test.mjs:24 · c7 → d6 · Cadence : 1 | Preuve de test + note |
| anchor | Mémorise la case d’un allié non royal. Rappel gratuit vers cette case vide durant tes 3 prochains tours, purge des malus ; sécurité des deux Rois. | qa/wave3.test.mjs:5 · e2 → e2 · Cadence : 1 · Début : Ancre en e2 | Preuve de test + note |

## ivara

Passif · Maraude : les pions dans la moitié adverse capturent aussi en diagonale arrière.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| sleep | Immobilise un ennemi non royal sur une diagonale dégagée à portée 3 d’un allié durant son prochain tour. | qa/wave3.test.mjs:5 · d4 → f6 · Immobilisation en f6 | Preuve de test + note |
| zipline | Relie deux cases vides sur une ligne ou colonne à portée 4. Pendant tes deux prochains tours, un pion allié peut rejoindre l’autre entrée libre par un coup classique sans capture ni en passant. | qa/wave3.test.mjs:5 · a4 → a7 · Tyrolienne en a4, a7 | Preuve de test + note |
| artemis | Élimine un pion ou une pièce mineure adverse, diagonale dégagée à portée 3 d’un allié non royal. | qa/engine.test.mjs:24 · b7 → e4 · Retrait en e4 | Preuve de test · aperçu partiel |

## wisp

Passif · Phasing : tes Cavaliers peuvent sortir d’une cage adverse vers une case légale hors cage. Les pièges s’appliquent à l’arrivée.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| reservoir | Hâte (portée sans capture +1, pion double pas sans en passant) ou Vitalité (protège des captures de pions). Deux réservoirs permanents max dans ton camp, le plus ancien est remplacé. | qa/wave3.test.mjs:5 · mode:haste → a3 · Réservoir en a3 | Preuve de test + note |
| willo | Projette un marqueur intangible deux cases devant un allié non royal. Au prochain tour, téléportation gratuite si la case est libre et les Rois en sécurité. | qa/wave3.test.mjs:5 · e2 → e2 · Feu follet · Charges restantes après usage : 1 | Preuve de test · aperçu partiel |
| solar | Marque la colonne d’un allié non royal, sans Roi adverse ; les ennemis non royaux restant sur cette colonne à la fin de leur tour sont immobilisés pour leur prochain tour. | qa/wave3.test.mjs:5 · e2 → e2 · Ligne solaire : e · Fin du signal solaire : terminé | Preuve de test + note |

## mesa

Passif · Tir réflexe : tes Fous restés immobiles lors de ton dernier tour peuvent capturer une case orthogonale adjacente.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| ballistic | Une pièce alliée non royale traverse une seule pièce alliée lors de son prochain déplacement sans capture. Pas d’en passant. | qa/wave3.test.mjs:5 · a1 → a1 · Batterie balistique · Charges restantes après usage : 2 | Preuve de test · aperçu partiel |
| gallery | Une pièce adverse sous le contrôle d’un de tes Fous ou de ta Dame ne peut pas capturer à son prochain tour. | qa/wave3.test.mjs:5 · d4 → f6 · Début : Capture interdite en f6 | Preuve de test + note |
| peacemaker | Marque un Fou ou la Dame : les ennemis non royaux terminant leur coup sur une de ses cases attaquées sont immobilisés pour leur prochain tour. | qa/wave3.test.mjs:5 · d3 → d3 · Cible de Tranquillité : w:d3 | Preuve de test + note |

## gauss

Passif · Batterie cinétique : un coup classique de distance de Chebyshev ≥ 3 réduit les CD en cours de 1, jamais les seuils initiaux.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| sonic | Avance un pion ou Cavalier de 2 ou 3 cases libres en ligne droite vers le camp adverse, sans capture ni en passant. | qa/wave3.test.mjs:5 · d3 → d6 · Pion d3 → d6 | Preuve de test · aperçu partiel |
| kinetic | Protège un allié hors Roi/Dame des captures à distance Chebyshev > 2 jusqu’au prochain tour (Cavaliers exclus). | qa/wave3.test.mjs:5 · e4 → e4 · Blindage en e4 | Preuve de test · aperçu partiel |
| redline | Deux prochains tours : double pas libre des pions, sans en passant ni promotion ; déviation diagonale finale des Tours sans capture. | qa/wave3.test.mjs:5 · global → global · Blancs : Redline · Échec | Preuve de test · aperçu partiel |

## wukong

Passif · Immortel : une fois, un Jumeau capturé revient à côté de ton Roi si une case libre et légale existe ; l’attaquant occupe normalement sa case.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| cloud | Un Jumeau se déplace exactement deux cases en ligne ou diagonale vers une case vide, saut permis. | qa/wave3.test.mjs:5 · d2 → d4 · Jumeau d2 → d4 | Preuve de test · aperçu partiel |
| defy | Un Jumeau est incapturable jusqu’au prochain tour, puis ne peut pas capturer durant ce tour. Il conserve son contrôle des cases. | qa/wave3.test.mjs:5 · d4 → d4 · Début : Capture interdite en d4 · Début : Défi en d4 | Preuve de test + note |
| staff | Élimine un pion ou une pièce mineure adverse à exactement 2 cases d’un Jumeau, en ligne dégagée. | qa/wave3.test.mjs:5 · d4 → d6 · Retrait en d6 | Preuve de test · aperçu partiel |

## ash

Passif · Hémorragie : un ennemi non royal qui commence son tour attaqué et reste immobile ne peut pas capturer à son tour suivant.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| shuriken | Pion adverse à portée 3 en ligne dégagée : ne peut pas avancer pendant 2 tours, mais peut capturer. | qa/wave5.test.mjs:5 · d4 → d6 · Shuriken · Charges restantes après usage : 2 | Preuve de test · aperçu partiel |
| smoke | Allié hors Roi et Dame : ne peut être capturé que par une pièce adjacente jusqu’à ton prochain tour. | qa/wave4.test.mjs:5 · e4 → e4 · Camouflage en e4 · Échec | Preuve de test · aperçu partiel |
| fatalteleport | Téléporte un allié hors Roi/Dame sur la case libre derrière un ennemi non royal à portée 3 et immobilise cet ennemi 1 tour. | qa/wave5.test.mjs:5 · d4 → d6 · Immobilisation en d6 | Preuve de test + note |

## trinity

Passif · Lien vital : tes pions sur les huit cases autour du Roi ignorent les immobilisations et déplacements forcés adverses.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| well | Protège un pion allié des captures par pion jusqu’à ton prochain tour. | qa/wave5.test.mjs:5 · e3 → e3 · Puits de vie · Charges restantes après usage : 2 | Preuve de test · aperçu partiel |
| vampire | Marque un ennemi 2 tours personnels : sa capture réduit les CD de 2 et rend une charge de Puits de vie (max 3). | qa/wave4.test.mjs:5 · d6 → d6 · Vampire d’énergie en d6 | Preuve de test · aperçu partiel |
| blessing | Jusqu’à ton prochain tour, tes pièces dans ta moitié du plateau ne peuvent pas être capturées par les pions ou pièces mineures. | qa/wave4.test.mjs:5 · global → global · Bénédiction : encore 1 demi-coups | Preuve de test + note |

## valkyr

Passif · Furie : un Cavalier/Fou qui vient de capturer ignore les immobilisations et interdictions de capture jusqu’à ton prochain tour.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| ripline | Propulse un allié non royal en ligne droite, sur la dernière case libre avant la première pièce rencontrée, à 3 cases libres maximum. | qa/wave5.test.mjs:5 · d3 → d4 · Tour d3 → d4 | Preuve de test · aperçu partiel |
| warcry | Autour d’un allié non royal, limite à 1 la portée des ennemis non royaux orthogonalement adjacents à leur prochain tour. | qa/wave5.test.mjs:5 · d4 → d4 · Début : Portée réduite en d5 | Preuve de test + note |
| hysteria | Un allié hors Roi/Dame fait un pas libre, puis devient incapturable jusqu’à ton prochain tour. | qa/wave5.test.mjs:5 · d4 → e5 · Début : Défi en e5 | Preuve de test + note |

## oberon

Passif · Renouveau : un allié qui termine un coup classique sur Sol béni purge immédiatement ses malus.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| smite | Repousse un ennemi non royal à portée 2 d’un allié d’une case libre vers son camp. Les pions adverses orthogonalement adjacents à son arrivée ne peuvent plus capturer au prochain tour. | qa/wave5.test.mjs:5 · d5 → d5 · Début : Capture interdite en e6 | Preuve de test + note |
| hallowed | Consacre 3 cases horizontales consécutives sans Roi adverse, 3 tours, une zone maximum. Supprime et bloque feu, glace, corrosion et mine adverses ; alliés immunisés contre immobilisation et déplacement forcé. | qa/wave5.test.mjs:5 · e4 → e4 · Sol béni en d4, e4, f4 | Preuve de test + note |
| reckoning | Immobilise les ennemis non royaux sur Sol béni ou voisins orthogonaux d’un allié sur Sol béni. Sans zone active, choisis un allié pour immobiliser ses voisins ennemis orthogonaux. | qa/wave5.test.mjs:5 · d4 → d4 · Immobilisation en d5 | Preuve de test + note |

## sevagoth

Passif · Puits des âmes : chaque capture non-pion, alliée ou adverse, hors invocations, donne une Âme (max 4). À 4, Ombre disponible avant T13.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| reap | Marque une case vide à portée 3 d’un allié. Le premier ennemi non royal qui y finit son coup ne peut plus capturer au prochain tour. | qa/wave4.test.mjs:5 · f5 → f5 · Fauchage en f5 | Preuve de test + note |
| gloom | Aura mobile 2 tours autour d’un allié non royal : portée ennemie non royale sur les huit cases voisines limitée à 2. | qa/wave4.test.mjs:5 · e4 → e4 · Début : Sombre en e4 | Preuve de test + note |
| summonshadow | Invoque une Ombre (cavalier non royal) adjacente au Roi, durant 4 tours personnels. Disponible T13 ou à 4 Âmes. | qa/wave4.test.mjs:5 · d2 → d2 · Ombre en d2 | Preuve de test · aperçu partiel |

## dante

Passif · Noctua : les captures classiques effectuées par tes pions rapportent chacune une Page. Toutes les deux Pages, récupère une charge du Verset le moins chargé, clair en cas d’égalité, dans la limite de ses charges initiales.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| lightverse | Pion ou Cavalier allié : Garde contre la capture par une pièce de valeur égale ou inférieure jusqu’au prochain tour. | qa/wave4.test.mjs:5 · e4 → e4 · Verset : Clair · Début : Garde en e4 | Preuve de test + note |
| darkverse | Ennemi hors Roi/Dame à portée 3 : portée limitée à 2 pendant ses 2 prochains tours, hors Cavaliers. | qa/wave4.test.mjs:5 · d6 → d6 · Verset : Sombre | Preuve de test + note |
| finalverse | Dépend du dernier Verset : Triomphe protège 1/2 alliés hors Roi/Dame contre pions et mineures ; Tragédie immobilise ennemis sous Verset sombre ou immobiles depuis 2 tours. | qa/wave4.test.mjs:5 · e4 → a2 · Début : Triomphe en e4, a2 | Preuve de test + note |

## titania

Passif · Lévitation : tes Fous traversent un pion allié en déplacement sans capture (pas d’attaque à travers).

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| enchant | Décale un ennemi non royal à portée 3 d’un allié d’une case libre et lui interdit la capture à son prochain tour. | qa/wave4.test.mjs:5 · d6 → e6 · Début : Capture interdite en e6 | Preuve de test + note |
| lantern | Transforme un pion adverse en Lanterne immobile 2 tours : ses voisins ennemis non royaux doivent terminer leurs coups dans la zone, portée d’attaque incluse. | qa/wave4.test.mjs:5 · d5 → d5 · Immobilisation en d5 | Preuve de test + note |
| razorwing | Ta Dame devient hybride Roi/Cavalier pendant 2 tours personnels et ne peut pas être capturée par des pions. | qa/wave4.test.mjs:5 · d4 → d4 · Ailes rasoirs · Charges restantes après usage : 0 | Preuve de test · aperçu partiel |

## kullervo

Passif · Soif de combat : une capture de pièce non-pion par un Cavalier/Fou allié réduit les CD en cours de 1, sans raccourcir T.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| wrath | Téléporte ton Cavalier/Fou à côté d’un ennemi non royal à portée 3. | qa/wave4.test.mjs:5 · d4 → e6 · Cavalier d4 → e6 | Preuve de test · aperçu partiel |
| recompense | Sacrifie un pion pour protéger un Cavalier/Fou par un bouclier 3 tours (un actif maximum). | qa/wave4.test.mjs:5 · a2 → d4 · Début : Bouclier en d4 | Preuve de test + note |
| curse | Lie deux ennemis hors Roi/Dame distants de 2 max. Pendant 3 tours personnels, capturer l’un détruit l’autre si sa valeur est inférieure ou égale, sinon l’immobilise 2 tours. | qa/wave4.test.mjs:5 · d6 → f6 · Malédiction en d6, f6 | Preuve de test · aperçu partiel |

## zephyr

Passif · Courant-jet : colonnes a et h reliées pour toutes tes pièces ; la couture est incluse dans les attaques, mais le roque reste classique.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| tailwind | Déplace un allié non royal de 1 à 3 cases horizontalement, chemin libre, couture a/h incluse. | qa/wave4.test.mjs:5 · a4 → g4 · Couture a/h franchie | Preuve de test + note |
| airburst | Repousse un ennemi non royal sur la rangée à portée 3 d’un allié, de 1 ou 2 cases libres dans le même sens, couture incluse. | qa/wave4.test.mjs:5 · a4 → h4 · Cavalier h4 → g4 | Preuve de test · aperçu partiel |
| tornado | Choisis gauche/droite et une rangée sans Roi : rotation des pièces mobiles dans le cycle des cases libres de contraintes. | qa/wave4.test.mjs:5 · mode:right → a4 · Couture a/h franchie | Preuve de test + note |

## banshee

Passif · Onde sourde : une capacité adverse ciblant directement un allié situé à portée 1 de tes Fous ou Dame reçoit +1 CD.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| sonicboom | Choisis un allié non royal et une direction orthogonale. Repousse d’une case les ennemis non royaux sur les deux cases devant, du plus éloigné au plus proche. | qa/wave6.test.mjs:5 · d4 → d5 · Cavalier d6 → d7 · Pion d5 → d6 | Preuve de test · aperçu partiel |
| sonar | Marque un ennemi non royal pendant 2 tours. Tes captures classiques ignorent ses protections ; sa capture réduit tes CD de 1. | qa/wave6.test.mjs:5 · d6 → d6 · Début : Sonar en d6 | Preuve de test + note |
| silence | L’adversaire ne peut lancer aucun pouvoir pendant ses deux prochains tours. Ses CD continuent de décroître. | qa/wave6.test.mjs:5 · global → global · Adversaire · Pouvoirs bloqués : encore 1 demi-coups | Preuve de test + note |

## harrow

Passif · Surbouclier de foi : un allié non royal qui capture un ennemi immobilisé est protégé des pions et mineures au prochain tour adverse.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| condemn | Immobilise le premier ennemi non royal rencontré sur une ligne orthogonale de 3 cases depuis un allié non royal. | qa/wave6.test.mjs:5 · d4 → d6 · Immobilisation en d6 | Preuve de test + note |
| penance | Sacrifie un pion allié non cloué. CD en cours -2, T de Pacte -2 si verrouillé, +1 charge de Condamnation (max 3). | qa/wave6.test.mjs:5 · a2 → a2 · Retrait en a2 | Preuve de test · aperçu partiel |
| pact | Protège une ou deux pièces alliées hors Roi/Dame et distantes de 2 max. Incapturables jusqu’à ton prochain tour, elles ne peuvent pas capturer à ce tour. | qa/wave6.test.mjs:5 · d4 → e4 · Début : Capture interdite en d4, e4 · Début : Défi en d4, e4 | Preuve de test + note |

## lavos

Passif · Catalyseur universel : chaque capture classique de pièce hors pion réduit les CD en cours de 1, sans raccourcir T.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| ophidian | Ennemi non royal en diagonale dégagée à portée 2 d’un allié : interdit la capture à son prochain tour, CD de Ruée de fiole -1. | qa/wave6.test.mjs:5 · d4 → f6 · Début : Capture interdite en f6 | Preuve de test + note |
| vial | Déplace un allié hors Roi/Dame de 2 cases orthogonales libres, laisse deux cases Alchimiques pendant 2 tours : tout ennemi les traversant est stoppé. | qa/wave6.test.mjs:5 · d4 → f4 · Zone alchimique en d4, e4 | Preuve de test + note |
| probe | Choisis une ligne ou colonne contenant un allié non royal sans Roi adverse : repousse les ennemis d’une case vers leur camp. CD en cours à 0, +1 charge de Morsure si vide. | qa/wave6.test.mjs:5 · mode:file → d4 · Cavalier d6 → d7 · Pion d5 → d6 | Preuve de test · aperçu partiel |

## gara

Passif · Éclat de verre : quand un mur de verre expire ou se brise, les ennemis non royaux orthogonalement voisins ne peuvent pas capturer à leur prochain tour.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| splinter | Protège un allié hors Roi/Dame contre les captures de pion pendant 2 tours. | qa/wave6.test.mjs:5 · e4 → e4 · Tempête d’éclats en e4 · Échec | Preuve de test · aperçu partiel |
| vitrify | Pose deux murs de verre sur des cases vides orthogonalement adjacentes au même allié pendant 2 tours. Deux murs actifs max, bloquent les deux camps. | qa/wave6.test.mjs:5 · c4 → e4 · Verre en c4, e4 | Preuve de test + note |
| shatter | Brise tous tes murs ou trace une coupe sur deux cases vides/ennemies devant un allié. Élimine un pion adjacent choisi, immobilise les ennemis voisins non royaux pendant 1 tour. | qa/engine.test.mjs:24 · cut:e7:e6 → e4 · Retrait en e4 | Preuve de test · aperçu partiel |

## nezha

Passif · Sillage : tes pièces ignorent le feu. Un double pas initial de pion classique enflamme la case traversée jusqu’à ton prochain tour.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| firewalker | Déplace un allié hors Roi/Dame de 2 cases orthogonales libres. Enflamme départ et case traversée jusqu’à ton prochain tour. | qa/wave6.test.mjs:5 · d4 → f4 · Feu en d4, e4 | Preuve de test + note |
| chakram | Choisis allié hors Roi/Dame, ennemi non royal à portée 3 en ligne dégagée, puis une case orthogonale libre adjacente. Téléporte l’allié et interdit la capture à la cible. | qa/wave6.test.mjs:5 · chakra:d4:d6 → e6 · Début : Capture interdite en d6 | Preuve de test + note |
| halo | Un allié hors Roi/Dame reçoit un anneau 3 tours. La prochaine capture classique échoue ; l’attaquant non royal est immobilisé 1 tour. | qa/wave6.test.mjs:5 · d4 → d4 · Début : Bouclier en d4 | Preuve de test + note |

## baruuk

Passif · Retenue : commence à 4. Chaque capture adverse d’un allié hors invocation et chaque Esquive/Berceuse diminue la jauge de 1 (min 0).

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| elude | Protège un allié hors Roi/Dame des captures à distance Chebyshev ≤2, hors Roi, jusqu’à ton prochain tour. Retenue -1. | qa/wave6.test.mjs:5 · e4 → e4 · Retenue : 3 | Preuve de test + note |
| lull | Immobilise jusqu’à 2 ennemis non royaux orthogonalement adjacents à un allié, priorité N/S/E/O, 1 tour. Retenue -1, encore -1 si deux endormis. | qa/wave6.test.mjs:5 · d4 → d4 · Retenue : 2 · Immobilisation en d5, c4 | Preuve de test + note |
| serenestorm | Retenue 0 requise. Depuis un allié non royal, choisis une direction droite/diagonale. Les ennemis sur 3 cases reculent de 2 vers leur camp, du plus éloigné au plus proche ; les bloqués sont immobilisés 2 tours. | qa/wave6.test.mjs:5 · d4 → d5 · Cavalier d5 → d7 | Preuve de test · aperçu partiel |

## styanax

Passif · Phalange : un pion orthogonalement voisin d’un autre pion allié ignore les déplacements forcés adverses.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| axios | Ennemi non royal à 3 cases en ligne dégagée d’un allié : repousse d’une case vers son camp ; si bloqué, immobilise 1 tour. | qa/wave7.test.mjs:5 · d4 → d6 · Cavalier d6 → d7 | Preuve de test · aperçu partiel |
| tharros | Ennemi non royal orthogonalement adjacent à un allié : détruit sa protection anti-capture et le repousse d’une case vers son camp ; si bloqué, interdit sa capture au prochain tour. | qa/wave7.test.mjs:5 · d5 → d5 · Fin : Bouclier en d6 | Preuve de test + note |
| laststand | Choisis une colonne contenant deux alliés ou plus et aucun Roi adverse. Élimine le premier pion adverse visible à 3 cases d’un allié, puis repousse les autres ennemis non royaux d’une case vers leur camp. | qa/wave7.test.mjs:5 · d4 → d4 · Cavalier d7 → d8 · Retrait en d6 | Preuve de test · aperçu partiel |

## nyx

Passif · Brouillage mental : chaque ennemi non royal déplacé de force par tes pouvoirs ne peut pas capturer au prochain tour adverse.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| mindcontrol | Force un pion adverse à avancer ou se décaler latéralement d’une case libre, sans capture ni promotion. | qa/wave7.test.mjs:5 · d6 → e6 · Début : Capture interdite en e6 | Preuve de test + note |
| bolts | Choisis 1 ou 2 ennemis non royaux à portée 3 d’un allié. Retire leurs protections actives et réduit leur portée de 1 au prochain tour (min 1, hors Cavaliers). | qa/wave7.test.mjs:5 · d6 → f6 · Fin : Bouclier en d6 | Preuve de test + note |
| chaos | Tous les ennemis non royaux orthogonalement adjacents à une autre pièce ennemie ne peuvent capturer au prochain tour. | qa/wave7.test.mjs:5 · global → global · Début : Capture interdite en d6, e6 | Preuve de test + note |

## garuda

Passif · Soif de sang : chaque capture classique de l’un de tes alliés hors pion réduit tes CD en cours de 1, sans raccourcir T.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| mirror | Avance un allié hors Roi/Dame de 1 ou 2 cases libres. Jusqu’à ton prochain tour, il ne peut être capturé depuis une rangée plus avancée. | qa/wave7.test.mjs:5 · d4 → d5 · Tour d4 → d5 · Miroir frontal en d5 | Preuve de test · aperçu partiel |
| bloodletting | Sacrifie un pion, puis déplace un autre allié non royal selon une direction classique, à 1 ou 2 cases libres (saut de Cavalier autorisé). | qa/wave7.test.mjs:5 · blood:a2:d4 → f5 · Cavalier d4 → f5 · Retrait en a2 | Preuve de test · aperçu partiel |
| talons | Marque 1 ou 2 ennemis non royaux sur des cases attaquées par tes pièces hors Roi pendant 2 tours. Ils ne peuvent pas se rapprocher de ta première rangée. | qa/wave7.test.mjs:5 · d6 → d6 · Serres en d6 | Preuve de test · aperçu partiel |

## hildryn

Passif · Garde de bouclier : une seule fois par partie, la première mineure atteignant la moitié ennemie par un coup classique gagne un bouclier 3 tours.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| balefire | Ennemi non royal à portée 2 en ligne dégagée d’un allié : recul d’une case vers son camp, ou interdiction de capture s’il est bloqué. | qa/wave7.test.mjs:5 · d4 → d6 · Cavalier d6 → d7 | Preuve de test · aperçu partiel |
| pillage | Choisis un allié hors Roi/Dame et un ennemi non royal à portée 3. Retire ses protections actives et protège ton allié contre pions/mineures ; aussi Tours si une protection a été retirée. | qa/wave7.test.mjs:5 · d4 → d6 · Fin : Bouclier en d6 · Début : Triomphe en d4 | Preuve de test + note |
| aegis | Allié hors Roi/Dame immobilisé et incapturable jusqu’à ton prochain tour ; ennemis non royaux à portée 2 limités à 1 case à leur prochain tour. | qa/wave7.test.mjs:5 · d4 → d4 · Début : Portée réduite en d6 · Début : Égide en d4 · Début : Défi en d4 | Preuve de test + note |

## revenant

Passif · Peau de Mesmer : capturer une de tes pièces sur tes deux premières rangées immobilise l’attaquant non royal à son prochain tour.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| thrall | Marque un pion ennemi à portée 2 d’un allié pendant 2 tours. Tes pièces glissantes peuvent traverser ce pion une fois sans capture. | qa/wave7.test.mjs:5 · d5 → d5 · Servitude en d5 | Preuve de test · aperçu partiel |
| reave | Allié hors Roi/Dame : traverse une pièce non royale orthogonalement adjacente, atterrit derrière. Si ennemi traversé, interdit sa capture au prochain tour. | qa/wave7.test.mjs:5 · d4 → d6 · Début : Capture interdite en d5 | Preuve de test + note |
| danse | Depuis un allié hors Roi/Dame, repousse les ennemis sur même rangée/colonne à 2 cases max, loin du centre, du plus éloigné au proche. Élimine les pions bloqués. | qa/wave7.test.mjs:5 · d4 → d4 · Retrait en d5 | Preuve de test · aperçu partiel |

## inaros

Passif · Armure de scarabées : tes Tours et Dame ignorent les réductions de portée et interdictions de capture adverses.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| desiccate | Choisis un allié non royal ; les ennemis non royaux sur les trois cases directement devant lui ne peuvent plus capturer au prochain tour. | qa/wave7.test.mjs:5 · d4 → d4 · Début : Capture interdite en c5, d5, e5 | Preuve de test + note |
| devour | Attire un ennemi non royal à exactement 2 cases orthogonales libres d’un allié d’une case vers cet allié et immobilise 1 tour. | qa/wave7.test.mjs:5 · d4 → d6 · Immobilisation en d5 | Preuve de test + note |
| sandstorm | Choisis un allié hors Roi/Dame en rangée 3 à 6. Les ennemis autour pivotent simultanément d’une case dans le sens horaire, en sautant les cases fixes, puis sont immobilisés. | qa/wave7.test.mjs:5 · d4 → d4 · Immobilisation en e5 | Preuve de test + note |

## follie

Passif · Encre vivante : les ennemis touchés par tes capacités sont encrés 2 tours. Capturer un non-pion encré rend 1 charge de Carnet (max 4).

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| perspective | Téléporte un allié non royal à 3 cases libres max, sans capture ni promotion. Encre et interdit la capture des ennemis non royaux orthogonalement adjacents à l’arrivée. | qa/review09.test.mjs:5 · a4 → d4 · Tour a4 → d4 | Preuve de test · aperçu partiel |
| sketch | Roue de trois croquis : Autoportrait redirige une capture voisine ; Tremplin permet un rebond de 1 ou 2 cases ; Enclume bloque et immobilise un pion voisin à la disparition. Deux croquis actifs max, 2 tours. | qa/engine.test.mjs:24 · mode:effigy → d5 · Autoportrait en d5 | Preuve de test · aperçu partiel |
| pleinair | Attache 1 ou 2 ennemis hors Roi/Dame encrés ou voisins d’un croquis à des ballons. Hors du plateau pendant 2 tours, case réservée ; éclatement gratuit avant ton coup, ou automatique, et immobilisation des voisins ennemis. | qa/review09.test.mjs:5 · d4 → d4 · Case réservée : d4 | Preuve de test + note |

## siriusorion

Passif · Duel perpétuel : seul le frère actif est jouable. Après son coup ou un sort, l’autre fait un pas autonome sûr. Constellations : chaque pouvoir coloré, pas un coup classique, donne +1 étoile. Max 4, jamais trois identiques à la suite.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| ejection | Sirius attire dans sa diagonale à portée 3 ; Orion repousse en ligne à portée 3 et retire les protections. Les deux peuvent déplacer leur trou noir de 2 cases et le prolonger. | qa/wave8.test.mjs:5 · mode:sirius → f6 · Sirius actif · Étoiles 1/4 · Pas auto b3 → c4 | Preuve de test + note |
| sanctuary | Sirius pose une lumière 3 tours : protection anti-pion centrale puis croix. Orion pose un trou noir 3 tours : attire un ennemi adjacent selon l’ordre déterministe. | qa/wave8.test.mjs:5 · mode:light → e4 · Sirius actif · Étoiles 1/4 | Preuve de test + note |
| clash | Deux frères en jeu et au moins 2 Étoiles : les consomme sans en créer, échange les frères et immobilise les ennemis sur le segment. Le pas autonome habituel suit si légal. Si les deux couleurs ont été consommées, choisis un pion ou mineure sur la ligne à éliminer. | qa/review09.test.mjs:5 · global → global · Sirius actif · 2 étoiles consommées · Pas auto d4 → d5 | Preuve de test + note |

## grendel

Passif · Glouton : Ventre de deux ennemis max, états gelés pendant 3 tours personnels. Si rempli, tes non-royaux de ta moitié sont protégés des captures de pion.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| feast | Un allié non royal avale un pion ou mineure ennemie adjacente orthogonalement, hors Faille/Pétrification. Deux pièces max. | qa/full-roster-interactions.test.mjs:2 · d4 → d5 · Ventre 1/2 · d5 libre · Compteurs gelés | Preuve de test + note |
| nourish | Ventre non vide : CD des autres pouvoirs -2, T de Régurgitation -2 si verrouillé. Protège 1 ou 2 alliés hors Roi/Dame par une aura : leur preneur non royal est immobilisé. | qa/wave9.test.mjs:6 · d4 → f4 · Riposte en d4, f4 · Festin −2 t | Preuve de test + note |
| regurgitate | Choisis une proie du Ventre, allié et direction, jusqu’à 4 cases libres. Pion sur impact ennemi : détruit, purge la cible, immobilise 2 tours. Mineure : atterrit devant, immobilisée 1 tour, repousse cible ou la fige si bloquée. | qa/wave9.test.mjs:6 · belly:b%3Ad5:d4 → d5 · Ventre 0/2 · Proie en d8 | Preuve de test + note |

## koumei

Passif · Dés du Destin : chaque pouvoir lance 3d6 seedés. Béni si somme ≥14 ou ≥2 six ; mauvais présage si ≥2 un (+1 CD). Défis et Décrets permanents uniques.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| kumihimo | Fil de 3 cases vides en ligne, 2 tours, un fil actif. 3–8 : traversée autorisée, interdit de capturer au prochain tour adverse ; 9–13 : stase à l’arrêt ; Béni : barrage, stoppe et immobilise. Disparaît au premier ennemi non royal touché. | qa/review09.test.mjs:5 · c5 → e5 · Effet déterminé par les dés après validation. | Hasard masqué |
| omikuji | Charme Omamori : allié hors Roi/Dame protégé des pions ; tire un défi de 4 tours personnels. Béni : réussi immédiatement. Décret de Fortune (-1 CD futurs min 2), Soie (mineures ancrées), Égide (centre protégé des pions). | qa/wave9.test.mjs:6 · e3 → e3 · Effet déterminé par les dés après validation. | Hasard masqué |
| bunraku | Zone 3×3 sans Roi, centre à portée 3 d’un allié. Immobilise les ennemis non royaux 1 tour ; 9–13 ou Béni repousse les pions, Béni donne aussi un Décret unique. | qa/wave9.test.mjs:6 · d4 → d4 · Effet déterminé par les dés après validation. | Hasard masqué |

## cyte09

Passif · Tir d'embuscade : chaque capture classique à distance de Chebyshev ≥ 3 réduit tous les CD en cours de 1, sans raccourcir T.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| seek | Marque pendant 2 tours un ennemi non royal à portée 4 en ligne droite ou diagonale d'un allié, même derrière un obstacle. Dame, Tours et Fous peuvent le capturer à travers un obstacle (pièce ou mur), sans attaque traversante sur le Roi. | qa/full-roster-interactions.test.mjs:2 · d2 → d5 · Début : Repérage en d5 | Preuve de test + note |
| resupply | Charge un allié hors Roi/Dame jusqu'à la fin de ton prochain tour : sa prochaine capture classique ignore les protections non absolues (hors Faille) et immobilise 1 tour les pions ennemis orthogonalement voisins de la capture. | qa/wave10.test.mjs:2 · d2 → d2 · Début : Ravitaillement en d2 | Preuve de test + note |
| neutralize | Depuis un allié non royal à portée 4 alignée et au plus un obstacle, élimine un pion ou une mineure ennemie sans déplacement ; une Tour perd ses protections et est immobilisée 2 tours. Roi et Dame exclus. | qa/engine.test.mjs:24 · a8 → e4 · Retrait en e4 | Preuve de test · aperçu partiel |

## chroma

Passif · Écailles draconiques : quand une Tour ou Dame alliée est capturée classiquement, réinitialise tous tes CD en cours ; l'attaquant non royal est limité à 1 case pendant ses 2 prochains tours.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| spectral | Depuis un allié non royal, limite à une case les ennemis non royaux sur les deux cases devant lui, au prochain tour adverse. | qa/wave10.test.mjs:2 · d3 → d3 · Début : Portée réduite en d5, d4 | Preuve de test + note |
| thorns | Protège un allié hors Roi/Dame des pions et mineures jusqu'à ton prochain tour. S'il commence ce tour attaqué, un pas libre gratuit et sûr est disponible avant le coup. | qa/wave10.test.mjs:2 · d3 → d3 · Début : Triomphe en d3 | Preuve de test + note |
| effigy | Choisis une Tour ou Dame : repousse les ennemis non royaux voisins d'une case, immobilise ceux bloqués 1 tour. Pendant tes 2 prochains tours, l'allié ignore les immobilisations et traverse une pièce alliée seulement sans capture. | qa/wave10.test.mjs:2 · d4 → d4 · Début : Effigie en d4 | Preuve de test + note |

## gyre

Passif · Arc critique : une capture classique de Fou ou Cavalier interdit la capture à un ennemi non royal orthogonalement voisin (priorité N/S/E/O) au prochain tour adverse.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| coil | Choisis une case vide alignée à portée 3 d'un allié, ligne libre, puis un ennemi non royal adjacent orthogonalement à cette case : attire-le dessus. | qa/wave10.test.mjs:2 · d4 → d5 · Cavalier d5 → d4 | Preuve de test · aperçu partiel |
| cathode | Déplace un pion, Cavalier ou Fou d'une case orthogonale libre. Si cette pièce capture classiquement avant la fin de ton prochain tour, réduit les CD en cours de 2 et restitue une charge d'Horizon (max 3). | qa/wave10.test.mjs:2 · d3 → e3 · Fou d3 → e3 · Grâce cathodique en e3 | Preuve de test · aperçu partiel |
| rotor | Immobilise un ennemi non royal à portée 3 d'un allié, puis interdit la capture à jusqu'à deux autres ennemis non royaux à portée 2 du précédent ; priorité distance, N/S/E/O puis diagonales. | qa/wave10.test.mjs:2 · d5 → d5 · Début : Capture interdite en e6, f5 · Immobilisation en d5 | Preuve de test + note |

## voruna

Passif · Instinct de meute : tes Cavaliers ignorent les protections non absolues contre une cible isolée (aucun autre ennemi dans ses 8 cases voisines), hors Faille.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| dynar | Déplace un pion ou Cavalier d'une case diagonale libre ; il est protégé des Tours et Dames jusqu'à ton prochain tour. | qa/wave10.test.mjs:2 · d3 → e4 · Début : Voile de Dynar en e4 | Preuve de test + note |
| raksh | Choisis un allié hors Roi/Dame, un ennemi non royal à portée 2 puis une case orthogonale libre voisine de cet ennemi. Bondit ; la cible et un voisin adverse orthogonal ne peuvent capturer au prochain tour. | qa/wave10.test.mjs:2 · hunt:c3:e4 → d4 · Début : Capture interdite en e5, e4 | Preuve de test + note |
| ulfrun | Cavalier allié (Fou si aucun Cavalier) : bondit à portée 2 sur une case libre orthogonalement adjacente à un pion ou mineure ennemie et élimine cette cible. Si isolée, ton allié est incapturable jusqu'au prochain tour. | qa/wave10.test.mjs:2 · hunt:d3:e5 → d5 · Début : Défi en d5 | Preuve de test + note |

## caliban

Passif · Adaptation : les Conculystes (Fou 3 cases ou pas orthogonal) résistent au type de pièce qui vient de capturer un allié, pendant le prochain tour adverse ; un type actif.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| razorwhirl | Déplace un Conculyste de deux cases libres, orthogonales ou diagonales, et repousse un ennemi non royal orthogonalement voisin de l'arrivée si possible. | qa/wave11.test.mjs:2 · whirl:c3:c5 → d5 · Cavalier d5 → e5 · Conculyste c3 → c5 | Preuve de test · aperçu partiel |
| progeny | Ressuscite un Conculyste capturé sur une case libre des deux premières rangées (max 2) ; si aucun n'est capturé, protège un Conculyste contre pions et mineures jusqu'au prochain tour. | qa/wave11.test.mjs:2 · b1 → b1 · Conculyste en b1 | Preuve de test · aperçu partiel |
| fusionstrike | Depuis un Conculyste, choisis une ligne sans Roi adverse : détruit ses murs et protections, élimine un pion adverse ou immobilise une mineure 2 tours à portée 4 après destruction. | qa/full-roster-interactions.test.mjs:2 · d2 → d5 · Immobilisation en d5 · Fin : Pilier en d4 | Preuve de test + note |

## yareli

Passif · Monture aquatique : Méruline (3 cases dans toutes les directions, ignore la glace) remplace la Tour a. La première capture classique échoue ; elle devient un Cavalier sur sa case.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| seasnares | Ennemi non royal à portée 3 de Méruline, ou d'un allié si la monture est dissipée : immobilise 1 tour et retire les protections. | qa/wave11.test.mjs:2 · d5 → d5 · Fin : Bouclier en d5 · Immobilisation en d5 | Preuve de test + note |
| aquablades | Entoure Méruline, ou un allié hors Roi/Dame après dissipation. Les ennemis terminant leur coup orthogonalement voisins ne peuvent capturer à leur tour suivant. | qa/wave11.test.mjs:2 · d3 → d3 · Début : Aqualames en d3 | Preuve de test + note |
| riptide | Case vide à portée 3 de Méruline, zone 3×3 sans Roi : attire vers le centre et immobilise 1 tour les ennemis non royaux déplacés, priorité N/S/E/O puis diagonales. | qa/wave11.test.mjs:2 · d4 → d4 · Immobilisation en d4 | Preuve de test + note |

## jade

Passif · Chœur : Séraphin (Dame portée 4, traverse un allié sans capture). Grâce protège ses pions voisins orthogonaux des pions ; Fureur permet aux mineures voisines d'ignorer les boucliers non absolus.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| judgment | Puits de lumière sur une case vide à portée 3 du Séraphin, 2 tours, max 2 : allié qui y termine son coup purgé de malus, ennemi non royal dépouillé de ses protections. | qa/wave11.test.mjs:2 · d4 → d4 · Puits de Jade en d4 | Preuve de test + note |
| symphony | Bascule Grâce/Fureur et déplace le Séraphin d'une ou deux cases libres, traversée d'un allié autorisée sans capture. | qa/wave11.test.mjs:2 · d3 → c4 · Chant : Fureur | Preuve de test + note |
| ophanim | Projette trois cases alignées depuis le Séraphin sans Roi adverse : dépouille les ennemis non royaux et limite leur portée à 1 case pendant leurs 2 prochains tours. | qa/wave11.test.mjs:2 · d3 → d6 · Fin : Bouclier en d5 · Début : Portée réduite en d5 | Preuve de test + note |

## oraxia

Passif · Menace du prédateur : les Tisseuses (Tour portée 4, pas diagonal, immunité aux toiles) sur a/h ne peuvent être capturées à distance supérieure à 2.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| web | Toile sur une case vide à portée 3 d'une Tisseuse (3 tours, max 2). Stoppe et immobilise 1 tour le premier ennemi non royal qui y entre/passe. | qa/wave11.test.mjs:2 · d4 → d4 · Toile en d4 | Preuve de test + note |
| mercy | Tisseuse ou Cavalier : bondit orthogonalement près d'un ennemi hors Roi/Dame immobilisé ou interdit de capture à portée 3. Élimine pion/mineure ; Tour dépouillée et immobilisée 1 tour de plus. | qa/wave11.test.mjs:2 · mercy:d3:e5 → d5 · Retrait en e5 · Tisseuse d3 → d5 | Preuve de test · aperçu partiel |
| silky | Téléporte une Tisseuse sur case vide a/h, rangs 2–7, et crée jusqu'à deux toiles sur ses cases de départ voisines orthogonales libres (2 tours). | qa/wave11.test.mjs:2 · d4 → h5 · Toile en d5, d3 | Preuve de test + note |

## uriel

Passif · Pacte de Soufre : Démons (diagonale 2 ou orthogonal 1, immunité au feu). Capture de Démon ou d'ennemi marqué : +1 Soufre (max 3) et CD en cours -1.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| infernalis | Propulse un Démon de deux cases libres en ligne droite, incendie le départ jusqu'au prochain tour et marque 2 tours les ennemis non royaux orthogonalement voisins de l'arrivée. | qa/wave11.test.mjs:2 · d3 → d5 · Feu en d3 | Preuve de test + note |
| remedium | Ressuscite un Démon capturé sur les deux premières rangées (max 3) ; sinon purge les malus des Démons, marque et interdit la capture d'un ennemi non royal à portée 2. | qa/wave11.test.mjs:2 · d5 → d5 · Début : Capture interdite en d5 · Fin : Capture interdite en d3 | Preuve de test + note |
| sulfur | Disponible T10 avec 3 Soufres, sinon T14. Consomme le Soufre ; zone 3×3 sans Roi centrée sur/près d'un Démon, feu 2 tours, immobilisation ennemie 1 tour, élimine les pions marqués. | qa/wave11.test.mjs:2 · d4 → d4 · Soufre : 0 · Feu en d4, d5, d3, e4, c4, e5, c5, e3, c3 · Immobilisation en e5 | Preuve de test + note |

## brysko

Passif · Récupérateur : Laika, Cavalier Sentient, revient une fois à la fin du 2e tour personnel après capture, près d'une pièce lourde ou du Roi, sans échec prématuré ; capture d'un allié hors pion avec Laika présente réinitialise Mise à terre.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| deadhand | Depuis un allié non royal à 3 cases alignées libres : cible ennemie non royale et un voisin orthogonal ne peuvent capturer au prochain tour. | qa/wave11.test.mjs:2 · d3 → d5 · Début : Capture interdite en d5, e5 | Preuve de test + note |
| takedown | Laika lie deux ennemis non royaux à portée 2 pendant deux tours : la capture classique de l'un dépouille et immobilise l'autre. Si absente, réinvoque Laika dans les deux premières rangées. | qa/wave11.test.mjs:2 · d5 → e5 · Lien de Laika en d5, e5 | Preuve de test · aperçu partiel |
| corebreaker | Depuis un allié non royal, élimine un pion ou mineure en ligne droite/diagonale libre à portée 3. Une Oversphère occupe sa case 2 tours et réduit au silence les pions ennemis orthogonalement voisins. | qa/engine.test.mjs:24 · b7 → e4 · Retrait en e4 · Oversphère en e4 | Preuve de test · aperçu partiel |

## narin

Passif · Jauge de Glace : +1 par ennemi touché, max 4. Neote/Hakchum Givrent 2 tours et retirent les protections anti-capture.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| neote | Avance un allié hors Roi/Dame d'une ou deux cases libres devant ; Givre et interdit la capture du premier ennemi non royal à portée 2 devant son arrivée. | qa/wave11.test.mjs:2 · d3 → d4 · Glace : 1 · Début : Capture interdite en d5 · Début : Givre en d5 | Preuve de test + note |
| naraemagi | Absorbe le Givre d'un ennemi à portée 2 d'un allié hors Roi/Dame (+1 Glace) : un bouclier 2 tours, un actif max. | qa/wave11.test.mjs:2 · d3 → d5 · Glace : 1 · Fin : Givre en d5 · Début : Bouclier en d3 | Preuve de test + note |
| hakchum | T10 avec 3 Glaces, sinon T13. Téléporte un allié hors Roi/Dame à portée 3 et Givre/immobilise 1 tour les ennemis orthogonalement voisins. À 3 Glaces, consomme toute la jauge et élimine un pion/mineure déjà Givré à portée 2 de l'arrivée, au choix. | qa/wave11.test.mjs:2 · frost:d3:d4 → e5 · Glace : 0 | Preuve de test + note |

## citrine

Passif · Géoluminescence : capture près du Prisme ou d'un Cristal : CD -1, +1 Éclat (max 3). Avec 2 Éclats, les alliés proches du Prisme sont protégés des pions.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| fractured | Les 3 cases devant un allié non royal : Cristal 2 tours, retire protections ; repousse le pion ennemi central. | qa/wave12.test.mjs:2 · d3 → d3 · Fin : Bouclier en c4 · Début : Cristal en c4, d5 | Preuve de test + note |
| prismgem | Invoque un Prisme immobile et capturable à portée 3, 4 tours, max 1. Une capture à portée 2 réduit au silence un ennemi proche du Prisme. | qa/engine.test.mjs:24 · d5 → d5 · Prisme en d5 | Preuve de test · aperçu partiel |
| crystallize | Depuis un allié non royal ou le Prisme, immobilise et cristallise jusqu'à deux ennemis à portée 3 (trois si 3 Éclats consommés). Capturer une cible ainsi cristallisée protège des pions au prochain tour adverse. | qa/wave12.test.mjs:2 · d2 → d4 · Éclats : 0 · Fin : Bouclier en c4 · Début : Cristal en c4, d4, e4 | Preuve de test + note |

## hydroid

Passif · Pillage corrosif : à l'arrivée sur une case Inondée, un ennemi non royal perd ses protections anti-capture ; tes pièces ignorent ces malus.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| tempest | Inonde deux cases vides orthogonalement voisines à portée 3 d’un allié, 3 tours, max 4. Les ennemis arrêtés dessus perdent une case de portée (hors Cavaliers). | qa/full-roster-interactions.test.mjs:2 · f4 → f5 · Inondation en f4, f5 | Preuve de test + note |
| tidalsurge | Déplace un allié hors Roi/Dame de deux cases orthogonales libres, inonde départ et passage 2 tours, repousse le premier ennemi directement devant l’arrivée. | qa/full-roster-interactions.test.mjs:2 · d4 → f4 · Inondation en d4, e4 | Preuve de test + note |
| tentacledeluge | Zone 3×3 sans Roi à portée 3 : inonde les cases vides 2 tours, immobilise les ennemis un tour et détruit les pions déjà sur case Inondée. | qa/wave12.test.mjs:2 · d4 → d4 · Pions détruits : d5 · Gel : e5 | Preuve de test + note |

## octavia

Passif · Métronome : Temps fort (tours impairs), lancer un pouvoir réduit les autres CD de 1. Temps faible (tours pairs), un déplacement sans capture de pion/mineure purge les malus.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| mallet | Maillet immobile capturable à portée 3 d’un allié, 3 tours, max 1. Les ennemis terminant leur coup à côté ne peuvent capturer ; son preneur non royal est immobilisé. | qa/engine.test.mjs:24 · d5 → d5 · Maillet en d5 | Preuve de test · aperçu partiel |
| resonator | Déplace le Maillet (ou un allié hors Roi/Dame) de 2 cases libres puis attire un ennemi à exactement 2 cases alignées de son arrivée. | qa/wave12.test.mjs:2 · a2 → a4 · Cavalier a6 → a5 · Maillet a2 → a4 | Preuve de test · aperçu partiel |
| amp | Zone 3×3 sans Roi centrée sur le Maillet ou une case libre à portée 3, 2 tours : Maillet incapturable, aura diagonale ; alliés non royaux qui y commencent leur tour ignorent réduction de portée et interdiction de capture. | qa/wave12.test.mjs:2 · d4 → d4 · Centre Ampli : d4 · Fin Ampli : encore 3 demi-coups | Preuve de test + note |

## qorvex

Passif · Rayonnement résiduel : terminer son coup orthogonalement près d'un Pilier Chyrinka applique Radiation 2 tours, bloque les protections non absolues (hors Faille).

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| chyrinka | Mur incapturable, 3 tours, max 2, à portée 3. À la pose : Radiation aux ennemis non royaux orthogonalement voisins. | qa/full-roster-interactions.test.mjs:2 · d4 → d4 · Pilier en d4 | Preuve de test + note |
| containment | Choisis un allié et un couloir orthogonal de 3 cases, bande 3×3 sans Roi. Attire les ennemis des flancs vers le centre et applique Radiation. | qa/wave12.test.mjs:2 · d3 → d4 · Début : Radiation en d5 | Preuve de test + note |
| crucible | Faisceau orthogonal de 4 cases : immobilise les ennemis non royaux. Si touche un Pilier, résonance vers le second aligné ou à portée 3 ; gèle les voisins orthogonaux des deux et choisit un pion irradié voisin à éliminer. | qa/wave12.test.mjs:2 · creuset:d3:d4 → e5 · Retrait en e5 | Preuve de test · aperçu partiel |

## temple

Passif · Contre-Temps après un coup classique au tour précédent : Pyrotechnie/Cri activent Sync, CD -1 et +1 Charge de Lizzie (max 3). Tes pièces ignorent le feu.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| pyrotechnics | Pilier de feu sur case libre à portée 3 jusqu’à ton prochain tour ; un ennemi non royal voisin orthogonal ne peut capturer. Sync : deuxième pilier à portée 2 du premier. | qa/wave12.test.mjs:2 · d4 → e4 · Lizzie : 1 · Contre-Temps : non · Feu en d4, e4 | Preuve de test + note |
| ripper | Allié hors Roi/Dame protégé des pions et mineures jusqu’au prochain tour. Sync : incapturable et purge des malus. | qa/wave12.test.mjs:2 · d4 → d4 · Lizzie : 1 · Contre-Temps : non · Fin : Capture interdite en d4 | Preuve de test + note |
| templeSolo | T10 avec 3 Charges de Lizzie, sinon T13. Consomme les charges : 3 cases devant un allié, sans Roi adverse, feu sur les cases vides, purge les protections ennemies et immobilise. À 3 Charges, élimine la première cible pion/mineure. | qa/wave12.test.mjs:2 · d3 → d4 · Lizzie : 0 · Feu en d6 · Immobilisation en d4 | Preuve de test + note |

## nokko

Passif · Décomposition vitale : une fois, un allié hors Roi/Dame capturé survit sur le champignon actif le plus proche s’il ne met pas le Roi adverse en échec.

| Pouvoir | Description | Preuve locale | État |
|---|---|---|---|
| amanite | Champignon immobile capturable, portée 3, 3 tours, max 2 tous types. Endort le premier ennemi non royal terminant orthogonalement voisin (une fois). | qa/engine.test.mjs:24 · d5 → d5 · Amanite en d5 | Preuve de test · aperçu partiel |
| dawncap | Champignon immobile capturable, portée 3, 3 tours, max 2. Alliés commençant leur tour orthogonalement voisins : ignorent réduction de portée/interdiction de capture ; première capture depuis une case voisine : CD -1. | qa/wave12.test.mjs:2 · e3 → e3 · Bonnet de l’Aube en e3 | Preuve de test · aperçu partiel |
| sporesource | Depuis un allié non royal, ennemi non royal portée 3 : silence. Rebond déterministe sur 2 autres ennemis/champignons alliés à portée 2 ; immobilise les ennemis (pion déjà immobilisé éliminé), régénère les champignons et recharge l’Amanite. | qa/wave12.test.mjs:2 · d3 → d5 · Début : Capture interdite en d5 · Immobilisation en e5 | Preuve de test + note |
