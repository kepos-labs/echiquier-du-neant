# Audit indépendant alpha 0.9

Point de départ audité : `84565f27a46d423a1918a9c21ff948e296908aa1` (50 Warframes, 150 capacités principales). Hermès a examiné le moteur et reproduit des défauts sur des positions isolées. Une seconde vérification indépendante a ciblé les interactions des Anomalies. Aucun déploiement.

## Corrections et arbitrages

| Réf. | Point contrôlé | Résolution |
|---|---|---|
| H01 · bloquant | Le mat au 100e demi-coup pouvait être déclaré nul. | La fin de partie par mat/pat est prioritaire sur les nulles automatiques. |
| H02/H03 · majeur | Festin pouvait être exécuté par une source immobilisée ou dans la Faille. | Festin et Régurgitation exigent une source physique non royale capable d'agir. |
| H04 · majeur | Clash consommait les ressources sans effet lorsqu'un frère manquait. | Capacité indisponible si les deux frères ne sont pas présents. |
| H05 | Après Clash, le frère inactif effectue encore son pas automatique. | Conservé conformément à la règle « après tout pouvoir » ; ordre et sécurité explicités. |
| H06 | Fil d'Entrave de Koumei : capture en cours lors de la traversée. | Conservée ; l'interdiction s'applique au prochain tour personnel de la cible. |
| H07 | Le journal pouvait appeler l'interception d'Autoportrait un bouclier. | Motif d'interception distinct des boucliers, du Halo et de l'esquive. |
| H08 | Un mouvement normal de frère ne produit pas d'étoile. | Conservé : seules les capacités en produisent, Clash les consomme sans en créer. |
| H09 | Prévisualisation CPU sur état incomplet, départage non déterministe. | Simulation d'un état complet cloné, coût et tour inclus ; départage déterministe indépendant des dés de Koumei. |
| H10 | Snapshot incomplet ou non suffisamment isolé. | Copie détachée de l'état complet, historique de répétitions compris, FEN exacte. |
| I01 · interaction | Xaku copiait Sirius/Orion comme des Dames. | Géométries propres aux frères et plafond de Lohk. |
| I02 · interaction | Un rebond de Follie pouvait ignorer la glissade de Frost à l'arrivée. | Résolution du terrain après rebond et vérification de la véritable case finale ; un Roi ne peut terminer en échec. |

## Validation après correction

- 418 tests ciblés réussis, dont 14 nouveaux cas de régression dans `qa/review09.test.mjs`.
- Tests navigateur Chrome réussis : PC/mobile, sélection 50 Warframes, filtre Anomalies, capacités et interactions principales ; aucune exception JavaScript.
- Matrice des 2 500 appariements ordonnés réussie : 15 000 actions, 8 779 lancers de capacités et 1 action bonus (commit d071e1d).

## Limites

Il s'agit d'une validation d'alpha jouable, pas d'une preuve exhaustive de l'absence de bugs. La matrice explore six demi-coups en mode laboratoire par appariement ; elle ne remplace ni les cas ciblés de fin de partie ni les playtests humains du tempo, des délais et de l'équilibrage. Les interactions rares entre effets différés et empilements de statuts restent un axe de tests.

## Second audit — candidat de départ 4baa8fb

- H11 — Une même zone de Cataclysme revient en bloc. Si ce retour menace le Roi du joueur précédent, le groupe est reporté ensemble. Les Exils restent individuels. Le test compare deux historiques qui donnaient un faux mat selon l’ordre des pièces.
- H12 — Le retour des Ballons purge les boucliers expirés. Le Ventre décale d’abord les échéances pour conserver la durée restante.
- H13 — Pour une même source et destination de Perspective, le trajet direct légal est prioritaire, puis le rebond légal le plus court. Les destinations accessibles uniquement par rebond restent proposées.
- H14 — La matrice contrôle l’unicité des commandes de pouvoirs et les échéances des boucliers actifs. Les six régressions ciblées dans qa/review09.test.mjs couvrent également les cas tardifs, absents des six premiers demi-coups de la matrice.

Validation locale après correction — 424 tests ciblés, Chrome PC/mobile et 2 500 appariements réussis (15 000 actions, 8 779 lancers, une seule action bonus). La matrice ne suffit donc toujours pas à valider les actions gratuites.
