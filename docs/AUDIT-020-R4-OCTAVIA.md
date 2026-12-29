# R4 — arbitrage Maillet d'Octavia

Base `374c484`, vote collégial unanime. La cible arrivant au voisinage du Maillet perd sa prochaine **occasion de capture par action principale**, une seule. Le joueur conserve ses autres actions légales. Trois cas :

- déplacement choisi gratuit, sans consommation du tour (`desc.bonus === true`) : échéance `turns[adversaire]+1`, couvre l'action principale encore à jouer pendant ce tour ;
- déplacement par action payante : échéance `turns[adversaire]+2` avant la consommation du tour, couvre son prochain tour personnel ;
- déplacement forcé par Résonateur d'Octavia : échéance `turns[cible]+1`, couvre le tour adverse imminent (correctif R3 inchangé).

Le calcul ne raccourcit pas une interdiction de capture indépendante plus longue (`Math.max`). Aura orthogonale normale, diagonales sous Ampli, immunités et statut/projection existants demeurent inchangés. Le texte du pouvoir précise explicitement la prochaine action principale et la distinction bonus/coup consommé. Aucun changement appliqué aux autres sources de silence ou au gel.

## RED → GREEN

`node --test qa/audit-020-r4-octavia.test.mjs` : base 374c484, 8 RED sémantiques (Rappel temporel Protea, Feu follet Wisp, Pas d'épines Chroma, Wisp diagonal sous Ampli, chaque couleur), 12 témoins déjà verts. Correctif 20/20 GREEN.

- 18 vraies trajectoires `applyIntent`/`replayJournal` depuis positions d'échecs construites manuellement, sans manipulation des effets. Égalité du digest de relecture pour chaque trajectoire. Les 6 trajectoires à bonus orthogonal vérifient aussi : log bonus +1, aucun incrément de ply ou de tour, même camp, statut public de durée 1, capture refusée explicitement par l'arbitre sans changement canonique, attente légale, disparition du statut et capture acceptée au prochain tour.
- 2 contrôles synthétiques d'un silence antérieur plus long via Wisp : durée maximale conservée.
- Témoins dans les deux orientations : déplacement classique, projection Résonateur, absence d'Ampli (pas d'effet diagonal), immunités Immolation Ember et Armure d'Inaros exercées en jeu et à la projection publique.

Régessions complémentaires : `qa/audit-020-r3-p3b.test.mjs` 113/113, `qa/wave12.test.mjs` 32/32, `qa/audit-020-round2-core.test.mjs` 5/5. `git diff --check` propre. Pas de recette UI exhaustive ou déploiement. La nouvelle règle modifie l'état/rejeu ; révision moteur, empreintes historiques, suite npm/paquet gérés dans l'intégration R4. Les textes de référence historiques ne sont pas altérés ici.
