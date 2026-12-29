# Audit alpha 0.20 passe 3 — interactions supplémentaires Anomalies

Base `6753214`, branche `audit/020-r3-anomaly-interactions` ; aucun déploiement. Douze scénarios sont des trajectoires entièrement jouées par commandes authentiques via `applyIntent` sur positions-labo FEN (pas injection d'état). Rejeu canonique contrôlé sur les trajectoires acceptées et état identique avant/après commandes refusées.

## Bug reproduit : retour simultané Plein Air dépendait de l'ordre des clics

Follie vs Volt, FEN `7k/8/8/r7/8/n7/7P/K7 w - - 0 1`, rapide. Carnet/Autoportrait b4 ; Noir h8-g8 ; Plein Air a5+a3 (les deux ennemis sont réellement voisins du Croquis) ; Noir g8-f8 ; Éclater les ballons. Avant : si tour sélectionnée avant cavalier, refus de bonus parce que le retour de la tour a5 met temporairement le Roi a1 en échec. Si cavalier sélectionné avant tour, bonus accepté et position finale légale. Reproduction dans les deux orientations, avec un cas témoin de retour simple réellement illégal : capturer le ballon de la tour seule, déplacer le Cavalier a3-b5, bonus reste refusé.

Contrat : l'action bonus fait revenir les pièces si les **deux Rois** restent en sécurité ; c'est une seule action groupée, aucun déplacement intermédiaire d'une pièce du plateau. Les deux pièces originales bloquent légalement le rayon final. Correction bornée dans `returnBalloons` : sur bonus de deux ballons, valider d'abord ensemble les retours sur cases originelles, avec statut, terrain, disponibilité et sécurité des deux rois sur une copie. Autoriser le retour groupé uniquement s'il est légal ; tous les autres cas et le mécanisme historique de retour alternatif restent inchangés. Le retour simple réellement illégal demeure bloqué, sans mutation. Deux RED authentiques avant correction, 5/5 verts ensuite. Le rejeu reproduit les deux orientations et deux ordres. **Divergence mécanique à inclure dans la révision moteur intégrée.**

## Autres interactions vérifiées (pas de changement)

- Grendel/Hildryn (deux camps) : Aegis réellement lancé, puis Festin. Les compteurs `aegisUntil`, `defy` sont stockés ; l'horloge Égide 4 devient 10 après stockage de six demi-coups, préservant les trois demi-coups restants. La cible ne peut jouer lorsque le compteur court, retrouve ses coups à expiration. Identité inchangée, pas de duplication, rejeu identique.
- Follie/Hildryn (deux camps) : Carnet puis Aegis adverse réel et Plein Air. Contrairement au Ventre, l'horloge Égide expire normalement pendant les Ballons ; la même identité revient sans nouvelle immobilisation Égide. Rejeu identique.
- Grendel/Atlas (deux camps) : le Ventre libère d5, Atlas pose Tectonics d5/e5 au bon tempo ; au retour la case est encore murée. La proie retourne sur une case voisine légale, sans écraser un mur ni changer d'identité ; rejouable.
- Follie/Atlas : même position, vraie réservation Plein Air d5. Tectonics d5/c5 est refusé, tandis que c4/c5 est autorisé et réellement joué ; aucune fuite de réservation, bonus retourne la proie d5 ; rejeu canonique.

`node --test qa/audit-020-r3-anomaly-interactions.test.mjs` : 12/12. `node qa/wave8.test.mjs` : 27/27 ; `node qa/wave9.test.mjs` : 26/26 ; `node --test qa/audit-020-r3-p5.test.mjs` : 35/35. Pas de modification de `package.json` pour éviter conflit inter-lots : ajouter cette suite au script global en intégration. Le correctif ne prétend pas résoudre les cas hypothétiques où le retour de groupe nécessiterait de chercher simultanément deux carrés alternatifs ; comportement préexistant conservé dans ce cas. Pas de mise en production.
