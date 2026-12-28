# Alpha 0.5 — audit de stabilisation

Référence : roster alpha 0.5 d'Alex, [règles actuelles](ROSTER-0.5.md). 19 Warframes conservées, 57 pouvoirs recalibrés, aucun compte ni progression. Ancien tag v0.4.0 et déploiement précédent préservés.

## Invariants et arbitrages

- Validation unique par simulation : les pouvoirs, mouvements classiques, rebonds, glissades, portails et effets différés vérifient la sécurité du Roi du joueur qui agit. Les actions gratuites ne peuvent pas donner échec avant le coup principal. Le pat tient compte des pouvoirs encore légaux.
- Menaces royales : gel et silence conservent leur contrôle des cases ; Pétrification et Faille le modifient. Surcharge ne donne pas échec à travers un pion. Le rebond Xaku est neutralisé si la pièce visée donne elle-même échec.
- Horloge : obstacles, Ombres et Faille expirent au tour prévu. Un retrait automatique donnant échec au joueur qui vient de jouer est décalé à la fin du tour du propriétaire ; le retrait reste soumis à la sécurité royale. Frappe à photons épargne le pion cloué. Venari revient en fin de troisième tour personnel, ou plus tard si aucune case légale ne convient.
- Roque : historiques de déplacement, mines, sécurité de traversée, portail et glace. Equinox ne roque plus. Nekros a le trou g1/g8. Promotion, en passant et pions avancés respectent leurs règles respectives.
- Invocations : un type logique spécifique est superposé à l'encodage FEN de chess.js ; aucun faux cavalier ne doit déclencher les règles propres aux pions ou aux pièces mineures par erreur.
- Déplacements en groupe : Vortex/Larve à résolution déterministe, Rakhali du bord vers le centre, clones cloués immobiles, une glissade et une téléportation au maximum. Les mines interceptent aussi les charges avant le repoussement.

## Validation locale

- 73 cas existants conservés, adaptés uniquement aux nouveaux contrats ; 44 cas d'audit et 33 cas de recalibrage, dont les métadonnées des 57 pouvoirs : 150 tests au total.
- Matrice déterministe de 361 appariements ordonnés : 2 166 actions, 1 357 lancers, intégrité des identités, des pièces et des deux Rois à chaque coup. Parcours de six demi-tours en laboratoire, pas de certification de tous les cas de fin de partie.
- Bonus gratuits, promotions, répétition, captures, cas limites et droits de roque couverts séparément. Test navigateur local desktop/mobile, clavier, sélecteurs 19 Warframes/3 paliers, mode rapide, verrou T/CD, terrain, résurrection et unités spéciales.
- Aucun équilibrage statistique ou exhaustivité des combinaisons revendiqué. Les parties réelles restent nécessaires, notamment les interactions longues et les effets simultanés.

Commandes : `npm test`, `npm run test:matrix`, `npm run test:browser`.
