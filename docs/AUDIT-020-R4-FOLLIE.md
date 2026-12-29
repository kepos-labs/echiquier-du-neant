# Alpha 0.20 — arbitrage R4 Plein Air

Base intacte 374c484, branche audit/020-r4-follie. Décision : bonus volontaire ne peut pas téléporter un ennemi dont l'origine libre donne échec ; les deux origines ensemble sont évaluées en priorité. À expiration automatique, la sécurité du Roi du joueur précédent reste impérative ; le prochain joueur peut être mis en échec. La recherche d'une alternative proche est obligatoire avant le report, même si l'origine est physiquement libre. Pas de modification du Ventre, de schéma, de version, de package ni de production.

## Implémentation

- Les Ballons arrivés à échéance du même propriétaire (2 max par Plein Air) sont ordonnés par origine puis ID, indépendant de l'ordre des clics. L'ordre relatif des entrées Ventre est préservé.
- Retours atomiques sur les deux origines s'ils sont physiquement autorisés et sûrs au terme de l'action. Le bonus volontaire protège les deux Rois ; à échéance, seulement le Roi du joueur précédent. Aucune alternative de sécurité royale proposée par le bonus ; le fallback historique des origines **physiquement indisponibles** est maintenu.
- En automatique seulement, si la paire d'origines ne convient pas, construire les listes de cases physiquement admissibles, enlever les seules réservations de la paire, évaluer les paires distinctes par somme minimale des distances de Chebyshev. Départage : pièce d'origine/ID puis distance de la première pièce, Nord/Sud/Est/Ouest, diagonales NE/NO/SE/SO, ordre lexical. Le groupe est validé ensemble sur une copie de pos/ids/fx/offboard, puis commis ensemble ; le statut et l'identité de chaque pièce sont conservés.
- Maximum théorique 64² paires (moins en pratique, même domaine de fallback historique : l'origine, puis les rangées intermédiaires pour un Ballon ; pas de changement des cases autorisées). Un test des deux origines est tenté avant toute construction de listes. Huit buckets de distances 0…7, chaque paire au plus une fois, abandon immédiat si l'une des listes est vide ; arrêt au premier couple sûr. Si aucune paire sûre, retour maximal d'une pièce par le parcours individuel stable ; les pièces non retournées reportent leur échéance d'un demi-coup. Aucun changement de comportement des entrées Ventre.
- La fiche française actuelle de Plein Air explicite désormais le contraste bonus/expiration, la priorité aux origines, la sécurité royale et le retour alternatif/report.

## Preuves

`node --test qa/audit-020-r4-follie.test.mjs`: 22/22. RED initial sur huit variantes discriminantes (quatre refus de retour originaire ou alternatif, quatre placements conjoints disponibles) puis GREEN. Six trajectoires authentiques sur FEN de laboratoire : Carnet, deux ordres de Plein Air, déplacement puis expiration réelle, dans les deux orientations ; refus pur de Pop sur origine dangereuse malgré retour auto naturel ultérieur mettant le Roi du prochain joueur en échec.

Seize continuations à échéance décalée utilisent des fixtures canoniques explicitement dérivées d'une vraie séquence de commandes : le délai normal d'un Ballon expire du côté opposé au lanceur, donc le délai est transposé d'un demi-coup pour simuler un retour déjà reporté. Ces continuations ne sont pas présentées comme des cas atteints naturellement en jeu standard. Elles exercent :
- Relocalisation nécessaire d'une origine libre dangereuse, candidat NE déterministe si N/S dangereux et E occupé ; deux orientations.
- Groupe sur origines alternativement illégal à mi-placement, légal ensemble ; deux ordres × deux orientations.
- Groupe d'origines réellement illégal, alternative de la seconde pièce bloque la première ; placement conjoint minimal identique pour deux ordres × deux orientations.
- Aucune case sûre pour une proie seule, report maintenu ; deux orientations.
- Aucun couple sûr, mais un Cavalier sûr : retour maximal seul et report de Tour ; deux orientations.
- Nombreuses cases physiques mais toutes les paires de Tours sont dangereuses sur la croix ouverte : report des deux, deux orientations.

Chaque continuation testée par applyIntent/replayJournal depuis son snapshot exact ; empreintes finales égales. Aperçus normalMoves purs comparés aux placements commis. Refus de Pop sans mutation. Régressions `node --test qa/audit-020-r3-anomaly-interactions.test.mjs qa/audit-020-r3-p5.test.mjs qa/audit-020-r4-follie.test.mjs` = 69/69 ; wave8 27/27, wave9 26/26, L18-P4/P5 10/10.

## Coût mesuré

`node qa/audit-020-r4-follie.bench.mjs [chemin moteur base]` : 30 chauffes, 250 mesures intercalées sur le PC local par scénario/variante ; temps de production de tous les coups légaux du Roi de la position ciblée, pas d'effet réseau ni de test navigateur. Millisecondes, mesures de cette exécution seulement :

| Scénario | Base médiane / p95 / max | Candidat médiane / p95 / max | Retours base → candidat |
|---|---:|---:|---:|
| Plateau clair, paire alternative proche | 1,134 / 1,779 / 2,274 | 1,055 / 1,618 / 2,234 | 1 → 2 |
| Croix contrainte, nombreuses cases physiques, aucun couple sûr | 0,900 / 1,445 / 1,917 | 1,972 / 2,711 / 3,537 | 0 → 0 |

Ce n'est pas une borne mesurée sur toutes les positions possibles ; le garde théorique 64² et l'arrêt anticipé s'appliquent indépendamment du benchmark. Le cas fréquent « origines conjointes sûres » ne construit pas les listes. Divergence de comportement motorisée : intégrateur gère nouvelle révision/archives et enregistrement de la suite `qa/audit-020-r4-follie.test.mjs`.
