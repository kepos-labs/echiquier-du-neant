# Audit 0.20 - intégration de la première vague (28/12/2026)

Base `e276296e44198bee63871b0bd3767284b10f3b85` ; produit local audité `34d9ef5ba6aaf89a3d83ab42ccaedeb81c03ee04` ; moteur `0.14.4`, application `0.20.0`, cache `20.0`, codec/protocole `1`. Six branches d'audit séparées, intégrées dans `audit/020-integration`, sans déploiement. Premier lot en lecture/tests/correctifs uniquement ; 0.19 demeure publique. Les changements de règles sont des corrections de comportements démontrés, pas de rééquilibrage décidé sans Alex.

## 18 familles de défauts reproduites (dont plusieurs manifestations)

| Lot | Correctifs |
| --- | --- |
| Moteur (4) | Triple répétition avec roque déjà impossible ; compteur des 50 coups après déplacement bonus de pion ; choix de promotion/mutation fantôme au rebond ; droit en passant fantôme si le pion doubleur est détruit par la tourelle de Protea (bloqueur codec/arbitre). |
| Pouvoirs (4) | Baruuk ignore les deux protections immunitaires avant le quota de Berceuse ; Banshee applique +1 CD aux 11 pouvoirs à ancre directe et Takedown composite oubliés (sans taxer le collatéral) ; Zephyr Tornades traverse le cycle des cases éligibles malgré murs/verre/enclume/pilier ou réservation de ballon ; Nidus Larve saute une cible physiquement interdite par Cage avant tie-break. |
| Conclave (4) | GET tardif ne peut plus effacer un nouveau siège ; retry de commande lié strictement à son salon ; réponse 2xx ambiguë conserve le claim d'admission ; journal affiche la vraie capture en passant, y compris au bord cylindrique. |
| IA et archives (3) | Un rejeu invalide produit un refus structuré et n'interrompt pas les autres ; doublons d'identité refusés dans le bundle ; Normal/Progression ne proposent plus de coup en état terminal. |
| UX (3) | Focus du plateau conservé et navigation fléchée dans l'orientation propre ; cartes de pouvoir stables lors de sélection ; plateau entièrement visible dans le viewport desktop précédemment rogné. |

Chaque famille possède un test de reproduction ou un cas navigateur RED→GREEN. Le test H35 synthétique valide porte maintenant explicitement le marqueur d'arbitre, comme le vrai serveur. L'ancien scénario Ember au T1 a été remis à T8, avec 14 véritables coups joués et preuve de verrouillage avant T8. Pas de modification des règles historiques pour satisfaire les tests. La recette de normalisation conserve les empreintes antérieures et le fixture L20 intact, via 14 hunks réversibles exacts et SHA de la source pré-audit. Nouvelle archive authentique 0.14.3 figée avant correction, refus de replay ancien et faux relabel, export exact intact, nouvelle suite 0.14.4 atteint la nulle sur même séquence.

## Vérifications intégrées

- `npm test` PASS ; nouveau groupe de 96 tests anti-régression et vérifications relai/drain, plus preuve historique 0.14.4 et matrice 67 trajectoires × 6 actions (402 actions dont 296 pouvoirs) ; anciennes suites et 39 scénarios/201 assertions de buffs PASS.
- 10 FEN manuelles et 320 positions orthodoxes seedées comparées à Chess.js ; 34 positions de référence indépendantes ; zéro écart.
- `npm run test:audit-020-fuzz` PASS sur moteur intégré : 67 paires croisées, chaque frame 1× Blanc / 1× Noir, 935 actions dont 308 pouvoirs et 5 bonus, 218 captures, 67 replays complets. La sécurité du Roi y est testée via le moteur, pas oracle externe. Aucun état incohérent dans ces trajectoires bornées, aucune prétention de couverture exhaustive 4489 appariements.
- `npm run test:readability` PASS avec 32 REVIEW lexicaux antérieurs et refus P2 générique partiel déjà documenté ; `npm run test:readability-browser` PASS ; `npm run test:post-018-playtest` PASS ; `node qa/browser.test.mjs` PASS. `node qa/private-browser.test.mjs` PASS complet (navigation, origines, duel, redémarrage réel, nulle/Revanche, VFX), aucun JS error.
- 12 nouveaux sprites classiques passent par les deux modules relais réels et l'arbitre local, empreintes exactes, chemins invalides refusés, no-store et pas de redirection vers le domaine nominatif. 28 fichiers hors jeu exacts ; aucune donnée de partie réelle.

## Candidat local préparé (pas une autorisation de publier)

Stage `stage-alpha020-34d9ef5-51F505` ; Pages 302 fichiers (274 jeu +28 hors-jeu), serveur 282. Manifest Pages `b42ab3fbc0b9d1e2d3c1548a8cf48bab022bc616a9cbd3d42c6184700dda0eb5`, non-jeu `d1f4d8aa7a9fa3c7256def797b71b725f33f89c51bc576b01f6ae02790d53a78`, serveur `27268f8a7c798f5a54951fce6fd7559a969f091e223f8add6ae4cfaf0fa2cd68`, archive serveur `6ff01eb34623f7ea69f6480e04eb8b7799d821057a2b62f0c1d1041c3597cff5`, archive QA `7fde0073020ab9321f29d2f4feb735253b6737d8a556255e5ec051b93989dd62`, relais source `8fdd7d13976e65828aec0d855b541044245cb96beb399c9daf8f33548be02232`. Packager exact `5e9faeeaf6b12262091603a0167f182930e231d7`, refuse encore la révision 0.14.3 et valide seulement 0.14.4. Deux relais à reconstruire distinctement comme déjà décrit (catalogue art modifié), aucun upload Cloudflare, no workers.dev / previews. Publication uniquement sur nouveau feu vert, drainage et vérification ARM, puis validation deux réseaux.

## Arbitrages non tranchés

Purges Oberon/Octavia (listes de statuts), trajet intermédiaire Vitesse de Volt/mine, Pétrification et Equinox, Rois seuls Ember et potentiel de Flammes futures, Xaku Grasp qui copie sans cibler au sens d'Onde sourde. Pas de nouvelle règle implicite. Relancer la deuxième passe ciblée demandée par Alex à 23h48 depuis ce produit gelé, ne pas présenter un audit borné comme garantie de zéro bug.
