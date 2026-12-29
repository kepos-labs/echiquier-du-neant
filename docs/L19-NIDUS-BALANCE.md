# L19 — Équilibrage de la formation Nidus

Base : `43d10067db51c7e62df2b3db3582195036776e67`. Demande d'Alex : remplacer la Tour supplémentaire par un Cavalier et deux pions, à matériel égal.

| | Avant | Après |
|---|---|---|
| Rangée de fond (Blancs) | `RNBRKBNR` | `RNBNKBNR` |
| Pions avancés (Blancs) | b3/d3/e3/g3 | a3/b3/d3/e3/g3/h3 |
| Rangée avancée (FEN) | `1P1PP1P1` | `PP1PP1PP` |
| Tours / Cavaliers / Fous / pions / Dame | 3 / 2 / 2 / 12 / 0 | 2 / 3 / 2 / 14 / 0 |
| Matériel hors Roi (P=1, C/F=3, T=5, D=9) | 39 | 39 |

Côté Noir : miroir d8 et six pions en rangée 6. Les huit pions de la rangée de départ et tous les autres emplacements restent identiques. Droits de roque inchangés. Tous les pions avancés sont initialisés avec `hasMoved=true` et n'ont pas de double pas classique. La Mutation reste optionnelle à la sixième rangée du camp (rangée 6 blanche, rangée 3 noire), uniquement par déplacement classique. Aucun changement de pouvoir, de coût, de CD, de déblocage, de règle de déplacement ou de ressources. La valeur matérielle est conservée ; cela ne démontre pas à lui seul un équilibre compétitif (densité de pions, structure et Mutation ont un effet stratégique).

## Présentation

Les archives de sélection et la fiche Codex montrent la nouvelle rangée de fond via `FORMATIONS`, et leur note commune textuelle précise les 6 cases avancées, 14 pions, 2 Tours, 3 Cavaliers et aucune Dame. Le passif affiche la même composition. L'exporteur du roster est mis à jour ; les documents historiques et le dossier d'audit aveugle Hermès ne sont pas réécrits.

## Compatibilité des parties historiques

Le format canonique stocke FEN, identités et effets initiaux explicites, donc les anciens états et journaux PvP Nidus restent vérifiables sans migration. Les nouveaux duels utilisent la nouvelle formation ; une revanche créée après le changement adoptera la nouvelle formation. Aucune ancienne partie n'est remaniée.

Le vérificateur de rejeu IA recréait l'état initial par `newGame` avec FEN par défaut et comparait empreinte et FEN. Après modification de Nidus, un ancien journal standard échouait donc à tort avec `INITIAL_STATE_MISMATCH` dès l'action 0 (RED reproduit). Seule exception ajoutée : le vérificateur reconnaît l'exact FEN initial historique reconstruit par `startFen(w,b,true)` pour une rencontre impliquant Nidus et `customFen:false`. Il choisit alors la variante d'initialisation historique dans `newGame`, sans passer un FEN arbitraire et sans perdre les effets initiaux des deux camps. Empreinte initiale, chaque action et empreinte finale restent strictement contrôlées. Les FEN personnalisés explicites continuent d'être traités comme tels. Aucun nouveau champ persistant, changement de codec, protocole, `ENGINE_REVISION` (0.14.1) ou réécriture brute des journaux.

`qa/fixtures/nidus-pre-balance.json` contient exclusivement des parties synthétiques générées et vérifiées sur le SHA de base exact avant le patch, avec FEN/empreintes et actions (4 par groupe), pour Nidus/Atlas, Mirage/Nidus et Nidus/Nidus. Vérification du canonique final octet par octet. Nouveaux replays pour les mêmes trois appariements vérifiés ; faux FEN, empreinte incorrecte, position arbitraire revendiquée comme défaut avec empreinte recalculée refusés. Les vrais FEN custom restent acceptés par la voie existante.

## Recette

- `qa/nidus-balance.test.mjs` RED puis GREEN : inventaire, 39 points, miroir, 134 appariements (67 adversaires × 2 camps, contrôle des deux Rois à l'initialisation), pas de double pas avancé, Mutation des deux camps et Virulence distincte, notes sélection/Codex vérifiées par leur source. Replays anciens/nouveaux et faux FEN/hash. Ajouté à `npm test`.
- `qa/l18-normalisation.test.mjs` : garde SHA d'origine inchangée, seules les cinq chaînes exactes autorisées de formation/initialisation Nidus sont inversées avant le masque des 268 descriptions ; chaque chaîne doit être présente une fois. Hash des métadonnées toujours identique.
- Suites `wave2`, `balance`, `h32-passives` (67/67), `full-roster-interactions`, `ai-replay`, `engine-revision`, `private-codec` (134 initiaux, 121 premiers pouvoirs), `private-rematch` vertes. Aucun profil ou jeu réel consulté, aucun réseau/production.

Limite : cette recette prouve la composition et la compatibilité des replays, pas l'équilibre statistique en partie ni l'absence de tout avantage émergent.
