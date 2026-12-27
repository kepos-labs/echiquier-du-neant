# Vague 2 — laboratoire tactique

Tous les personnages sont sélectionnables sans compte, monnaie, progression ni déblocage de roster. Les disponibilités des pouvoirs sont des tours **personnels dans la partie**, numérotés à partir de 1. Les charges ne se régénèrent pas. Un pouvoir consomme normalement un tour, sauf exceptions décrites. Les valeurs sont des hypothèses d'équilibrage d'Alex.

## Dagath — L'escadron maudit
Formation : 4 cavaliers, aucun fou.
- Destinée funeste (passif) : la pièce adverse capturant un cavalier allié est maudite, immobilisée au prochain tour adverse.
- Faux de Wyrd (2 charges, tour 3) : une pièce ennemie à 2 cases d'un cavalier allié ne peut pas capturer jusqu'au prochain tour du lanceur.
- Destin (2 charges, tour 6) : marque une pièce ennemie non royale 3 tours ; si une autre pièce ennemie est capturée, la cible voit son déplacement limité à une case pendant 2 tours.
- Cavalerie de Rakhali (1, tour 12) : choisir une rangée ou colonne contenant un cavalier allié et pas le roi adverse. Pions, cavaliers et fous ennemis de cette ligne sont repoussés vers leur camp d'une case ; bloqués, ils sont immobilisés un tour.

## Loki — Le maître de la tromperie
Formation standard.
- Adhésion murale : les pièces sur a/h ne peuvent pas être capturées par des pions.
- Leurre (2, tour 2) : pion de décor immobile sur case vide, bloque lignes et cases, peut être capturé ; expire après 2 tours.
- Transposition (2, tour 5) : échange deux pièces alliées, pas un roi en échec.
- Désarmement radial (1, tour 12) : dame, tours, fous ennemis limités à 2 cases pendant leurs 2 prochains tours.

## Rhino — Le mur d'acier
Formation : retirer les fous c1/f1 ; ajouter une tour c1 et un pion f3 (symétrie noire).
- Impact lourd : après capture par une tour alliée, pions ennemis orthogonalement adjacents à l'arrivée immobilisés 1 tour.
- Charge Rhino (2, tour 3) : pion/cavalier se déplace orthogonalement de 1–3 cases sans capture, repousse d'une case le premier obstacle non royal si l'arrière est libre.
- Peau de Fer (2, tour 5) : bouclier sur une pièce alliée non-Dame et non-Roi ; prochaine capture échoue, l'attaquant reste sur place et perd son tour.
- Piétinement (1, tour 14) : immobilise les pièces adverses non royales à 2 cases d'une pièce alliée, au prochain tour adverse.

## Nova — La géométrie instable
Formation standard.
- Étoile vide : la pièce ennemie ayant capturé une pièce alliée ne peut pas capturer au prochain tour.
- Trou de ver (3, tour 2) : relie deux cases vides pendant 2 tours ; téléportation bidirectionnelle à l'arrivée si sortie libre.
- Lâcher d'antimatière (2, tour 6) : orbe adjacent à une pièce alliée, déplaçable gratuitement au début du prochain tour ; si collision avec un pion adverse, orbe et pion disparaissent.
- Amorce moléculaire (1, tour 12) : Slowva réduit d'une case la portée ennemie (hors cavaliers/roi) ; Speedva permet aux pions alliés d'avancer de deux cases à tout moment. Durée 3 tours.

## Nekros — Nécromancie
Formation : retirer un cavalier, ajouter pions avancés c3/f3 (symétrie noire).
- Profanation : réduire d'un tour la disponibilité de la majeure par capture ennemie hors pion.
- Terreur (2, tour 4) : ennemi non-Roi à 2 cases d'une pièce alliée, recule d'une case libre vers son camp.
- Poing de l'Âme (2, tour 6) : sacrifier un pion allié pour repousser d'une case vers son camp un ennemi non-Roi sur la même colonne, à 3 cases maximum.
- Ombres des Morts (3, tour 15, cooldown 15) : ressusciter la dernière pièce alliée capturée hors-Dame, sur une case libre des rangées 1/2 ; l'ombre disparaît après 4 tours.

## Limbo — Le maître de la Faille
Formation standard.
- Plan de la Faille : pas de captures entre plans ; pièces glissantes hors Faille traversent les cases des pièces dans la Faille.
- Exil (3, tour 2) : placer pièce non-Roi, alliée ou ennemie, dans la Faille 2 tours.
- Stase (2, tour 7) : immobilise tous les ennemis dans la Faille 2 tours.
- Cataclysme (1, tour 12) : zone 3×3 ne contenant aucun Roi ; toutes les pièces présentes passent dans la Faille pendant 3 tours.

## Saryn — La pression toxique
Formation standard.
- Venin persistant : cases de capture corrodées 2 tours ; les pions ennemis ne peuvent pas s'y arrêter.
- Spores (3, tour 2) : infecte une pièce ennemie non-Roi ; après 2 tours immobile elle transmet une spore à une voisine ; à 2 spores, pas de capture pendant 1 tour.
- Mue (2, tour 5) : déplacement orthogonal allié d'une case vide, laisse une mue 2 tours ; celui qui la capture reçoit une spore.
- Miasme (1, tour 14) : immobilise les ennemis infectés non-Roi 1 tour ; les pions à 2 spores sont détruits.

## Vauban — L'ingénieur positionnel
Formation : cavaliers sur a/h et tours b/g.
- Ancrage tactique : immunité aux déplacements forcés/repoussements adverses.
- Mine entravante (3, tour 2) : piège sur case vide, première pièce adverse qui l'atteint ou la traverse stoppée dessus.
- Frappe à photons (1, tour 8) : cible une case, détruit un pion adverse présent au début du prochain tour du lanceur.
- Bastille / Vortex (1, tour 13) : centre sans roi dans zone 3×3 ; Bastille interdit l'entrée ennemie 2 tours ; Vortex attire immédiatement d'une case vers le centre toutes les pièces non royales ayant une case libre.

## Conventions de prototype / arbitrages à tester
- Rayon au sens de Chebyshev (distance maximale des axes), sauf colonne/ligne/adjacence orthogonale explicitée. Déplacements vers son camp : une blanche vers rang 1, une noire vers rang 8.
- Le roi ne reçoit ni immobilisation, ni déplacement forcé, ni protection altérant les cases menacées. Tous les pouvoirs et effets doivent préserver la sécurité royale, y compris les expirations.
- Les objets de décor n'attaquent pas et ne rejoignent pas le cimetière des pièces ; une ombre ne crée pas une nouvelle pièce ressuscitable.
- Une pièce hors Faille traverse une pièce dans la Faille mais ne termine pas sur une case occupée, même d'un autre plan.
- Pour les collisions de déplacement collectif : seules les destinations libres avant déplacement sont admissibles ; deux prétendants à la même case ne bougent pas.
- Les seuils de dispo n'ajoutent pas de progression hors partie, pas de matchmaking ou comptes.

## Passifs des starters validés
- Mag, Polarité : un pion ennemi adjacent orthogonalement à deux pièces alliées de Mag ne peut avancer (les captures restent possibles).
- Volt, Surcharge : les tours peuvent franchir un unique pion allié lors d'un déplacement sans capture.
- Excalibur, Parade : une pièce non royale venant de capturer ne peut être capturée par un pion au tour adverse suivant.

## Nidus — La marée infestée
Formation sans Dame : Tour d1, 4 Pions avancés b3/d3/e3/g3 ; miroir noir. Passif Mutation : pion qui atteint la 6e rangée peut se muter en cavalier (choix sur coup classique ; les pouvoirs ne promeuvent pas encore).
- Virulence (3, CD3) : un ou deux pions d'une même colonne avancent d'une case libre.
- Larve (2, CD5) : attire un pion adjacent vers le centre vide ; priorité orthogonale, puis diagonale, puis coordonnées (une seule pièce peut occuper la case).
- Voracité (1) : zone 3×3 sans roi, 2 tours, pions alliés dedans peuvent capturer droit devant.

## Equinox — Dualité Jour / Nuit
Formation RR N Q K BBB : 2 Tours, Cavalier, Dame, Roi, 3 Fous ; roque côté Dame seul si légal. Passif Métamorphose : pièces de Jour a–d immunisées aux immobilisations, Nuit e–h immunisées aux déplacements forcés.
- Repos & Rage (3, CD3) : immobilise une pièce adverse non-Roi en Nuit un tour, ou force un pion ennemi Jour à avancer d'une case libre.
- Pacification & Provocation (2, CD5) : échange deux pièces alliées non royales de zones opposées.
- Réparation & Mutilation (1) : si pièces Jour > Nuit, détruit un pion adverse à portée 2 ; sinon, protège les pièces alliées en Nuit des captures par pions durant le prochain tour adverse.

## Mirage — Palais des glaces
Formation standard avec deux clones c3/f3 (c6/f6 pour les noirs) : faux pions, bloquent les lignes et avancent d'une case, ne capturent ni ne promeuvent. Passif Galerie des glaces : Dame se déplace, les clones suivent d'une case normalisée si libre.
- Tour de passe-passe (3, CD2) : piège un clone pour deux tours, le preneur non-Roi est immobilisé un tour.
- Éclipse (2, CD4) : un clone est incapturable jusqu'au prochain tour.
- Prisme (1) : échange la Dame et un clone. Le second clone peut suivre la Dame, celui échangé ne se déplace pas deux fois.

## Khora — Dompteuse d’acier
Formation : deux Cavaliers b1/c1, Fou f1 et Venari (déplacement cavalier) d3, g1 vide ; miroir noir. Lien de Venari : un seul retour automatique après trois tours personnels achevés, sur première case adjacente libre et légale du Roi (si aucune, remise au prochain tour disponible). Venari ne rejoint pas le cimetière de résurrection.
- Fouet acéré (3, CD3) : repousse ennemi non-Roi à 2 cases en ligne droite de Venari ou de la Dame.
- Rets (2, CD4) : immobilise une cible et un ennemi orthogonalement voisin (priorité par coordonnées), 1 tour personnel.
- Cage de Strangledôme (1) : centre vide sans Roi voisin (8 cases), trap de quatre cases orthogonales pendant deux tours ; un ennemi peut circuler à l'intérieur si légal, pas passer le bord (y compris les lignes d'attaque).

## Atlas — Colosse tellurique
Formation sans cavaliers b/g ; Golems c3/f3 (c6/f6), non royaux, se déplacent/capturent à une case dans les huit directions. Passif Gravats : première capture de chacun donne un bouclier annulant la prochaine tentative de capture classique.
- Éboulement (3, CD3) : Golem de 2 cases en ligne droite libre (pion en avant) sans capture ; immobilise 1 tour l'ennemi non royal juste après la case d'arrivée.
- Tectonique (2, CD4) : deux cases vides orthogonales adjacentes, murs 2 tours.
- Pétrification (1) : une pièce ennemie non royale à portée 2, immobilisée et incapturable pour ses deux prochains tours. Le contrôle des cases reste actif conformément aux règles du gel.

## Xaku — Assemblage du Néant
Formation sans tours a/h, + Cavalier d3, Fou e3, Pions a3/h3 (miroir noir), pas de roque. Esquive du Néant : première tentative de capture classique d'un Cavalier ou Fou allié échoue, l'attaquant ne quitte pas sa case, le tour est consommé si le roi reste en sécurité.
- Étreinte de Lohk (3, CD3) : trois clics, pion allié, modèle adverse non royal à portée 2, destination vide selon la géométrie du modèle. Pas de capture, ni promotion par ce pouvoir.
- Les Égarés (2, CD4) : mode silence (capture interdite au prochain tour adverse) ou recul d'une case libre de l'ennemi vers son camp ; cible à portée 2 d'un allié, non-Roi.
- Le Vaste Temps Intemporel (1) : portée ennemie non royale hors Pions réduite d'une case (minimum 1) pendant 2 tours adverses, propre cooldown en cours réduit de 2 (seuil initial inchangé). Les Cavaliers ne peuvent plus effectuer leur déplacement en L pendant l'effet.

**Alpha 0.4 :** 19 Warframes, toutes sélectionnables sans aucune économie de compte. Les valeurs sont expérimentales. Les testeurs peuvent activer la disponibilité immédiate des pouvoirs pour accélérer les duels.
