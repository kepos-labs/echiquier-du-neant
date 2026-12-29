# Audit alpha 0.20 — IA, rejeux et progression locale

Base : `e276296e44198bee63871b0bd3767284b10f3b85` (moteur 0.14.3). Toutes les données ci-dessous sont synthétiques, sans accès à un profil réel ni au service en production.

## Anomalies reproduites et corrigées

1. **Rejeu malformé — exception non structurée (P2).** Une FEN syntaxiquement recevable par Chess (`4k3/8/8/8/8/8/8/4K3 w K - 0 1`) annonce un droit de petit roque sans tour h1. `newGame` réussissait, puis le hachage canonique hors du bloc `try` levait `Invalid private snapshot: castling rights`. Un lot de replays pouvait ainsi être intégralement interrompu. Le calcul FEN et hash initial est désormais couvert par le même garde d'erreur : refus `INITIAL_STATE_MISMATCH`, séquence 0, aucune action validée. Un autre match sain du lot reste vérifié. Aucun assouplissement du codec.
2. **Identifiant dupliqué dans un bundle (P2).** Dupliquer un match valide et incrémenter `matchCount` produisait 2/2 vérifiés alors que le store interdit cet identifiant en double. Le vérificateur de bundle refuse explicitement `DUPLICATE_MATCH_ID` avant de compter les parties ; le fichier et les archives ne sont pas modifiés.
3. **Sélection IA après partie terminée (P2, API).** `chooseCpuAction` sur deux rois seuls, position nulle terminale mais proposant encore des déplacements géométriques, retournait un coup en Normal et en Progression. Le garde terminal précède désormais toutes les politiques. Les choix en positions non terminales restent identiques. L'interface de jeu avait déjà un garde terminal ; il s'agit d'une incohérence d'API et non d'une preuve de coup effectué après la fin au navigateur.

Les trois cas sont couverts par `qa/audit-020-ai-replays.test.mjs` (4 tests indépendants, RED avant correction/GREEN après).

## Contrôles de non-régression

- `node qa/ai-replay.test.mjs` : PASS, dont bonus, anomalies, promotion, dés, stockage borné/corrompu, exports de diagnostic et anciennes révisions.
- `node qa/ai-replay-audit.test.mjs` : PASS, dont CLI hors-ligne, évaluateur indépendant d'invariants, historique et isolation des chemins.
- `node qa/l20-engine-revision-0143.test.mjs` : PASS, anciens 0.14.2 préservés et non rejoués, nouveau 0.14.3 valide.
- `node qa/cpu-worker.test.mjs` : PASS, révision, snapshot, annulation, réponse obsolète, indisponibilité, timeout ; pas de décision de puissance nouvelle.
- `node qa/cpu-strategy.test.mjs` : PASS, stratégie historique Normal inchangée, scénario tactique fixe 24/24 Difficile contre 8/24 Normal, légalité et état non muté ; pas d'estimation de force générale.
- `node qa/profile-transfer.test.mjs` et `node qa/profile-settlement.test.mjs` : 5/5 et 5/5, rejet sans mutation, import/confirmation, correction d'une copie brute corrompue, récompense idempotente et conflit de révision.
- `node qa/profile-authority-browser.test.mjs` : PASS sur Chromium headless avec IndexedDB réel, deux onglets synthétiques, CAS et ABA, transaction concurrente et annulée, migration historique et récupération. Aucun défaut de progression confirmé dans ce périmètre, pas de réécriture du profil.
- `node qa/audit-020-ai-canonical-matrix.test.mjs` : chaque Warframe en Blanc contre Volt, kit rapide, six actions privilégiant les pouvoirs, graine fixe ; 67 trajectoires, 402 actions dont 296 pouvoirs, codec aller-retour et rejeu complet sur chaque trajectoire : PASS. Contrôle borné, pas exhaustif des paires et pouvoirs.

## Limites

La vérification du même moteur peut détecter une divergence et une corruption, pas établir la légalité au sens externe du jeu. Ce lot ne certifie pas tous les états possibles, toutes interactions entre 67 frames, toutes consignes métier et tous les navigateurs. Les tests de force de l'IA sont une cohorte tactique fixe ; la progression locale n'est pas un système anti-triche. Aucun changement de règles, balance, protocole, version du moteur ou déploiement.
