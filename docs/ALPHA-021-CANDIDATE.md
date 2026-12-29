# Alpha 0.21 — recette d'intégration locale

Ce rapport décrit la préparation locale de 0.21.0 après 0.20.0. Moteur 0.14.7 et codec 1, inchangés hors estampille de cache ; aucune économie ni règle de Conclave nouvelle.

## Parcours et contenu

- Accueil à trois portes distinctes : Solo (Découverte libre et Progression), Multijoueur (local et Conclave neutre), Académie (fondamentaux + modules).
- Les 3 fondamentaux existants restent jouables ; 67 modules individuels couvrent les 201 pouvoirs principaux, 140 exercices complémentaires (passifs/formation, défis, variantes), soit 341 exercices moteur. 24 exercices réactifs permettent de jouer l'adversaire et observer le déclenchement du passif.
- Les exercices reposent sur des positions déterministes, éventuellement préparées et signalées. La validation requiert le résultat effectivement obtenu, pas une lecture ni le simple choix d'un pouvoir. Résultat conservé à l'écran jusqu'à l'étape suivante explicite ; erreur, réinitialisation et reprise, remise à zéro du seul module confirmée.
- Aucune écriture du profil économique, de journal IA ou du réseau. Les réussites pédagogiques restent dans un stockage local dédié. Les choix strictement symétriques ou pédagogiquement équivalents validés par contre-audit sont acceptés.

## Répartition

| Lot | Warframes | Exercices |
|---|---:|---:|
| P1/P2 | 17 | 85 |
| P3 | 24 | 120 |
| P4 | 21 | 105 |
| P5 | 5 | 31 |
| Total | 67 | 341 |

## Vérifications

- Suite de base npm test et 839 tests d'audit 0.20 PASS ; codec/rejeux historiques/autorité préservés.
- Suite Académie 717/717 PASS, incluant la couverture indépendante exhaustive des 341 intentions légales et effets, pureté et reset, sélection équivalente, refus et progression.
- Garde historique L18/R1-R4/L20 5/5 PASS ; delta de l'interface game.mjs archivé séparément, réversible exactement vers f48fe77. Les 245 fichiers produit préexistants inchangés et les 33 variations de cache/version sont distingués des quatre modifications UI. Aucun changement de règle.
- Recette Chrome de l'accueil (desktop/mobile/clavier/accessibilité), fondamentaux historiques, progression locale et Conclave PASS. La recette renforcée couvre le profil d’autorité IndexedDB indépendant non modifié, les commandes Abandon/Nulle neutralisées et le retour Académie. CPU Worker, IDB pending, profil multi-onglet, AI replay, Profile Settlement A23f et Profile Authority Concurrency A24G PASS sur recettes par portes ; aucun changement produit requis. Recettes de modules : P1/P2 85/85, P3 120/120, P4 105/105 desktop + contrôles mobiles atypiques/réactifs, P5 31/31 (souris et tactile). Les 341 exercices ont été joués sur plateau via les contrôles du navigateur ; les libellés français Nova/Xaku et leurs nouvelles ancres data-mode sont vérifiés séparément sur 4ff1d9e (Nova 5/5, Xaku Retraite 2/2 souris/tactile).
- La suite de lisibilité historique ressort 12 PASS / 32 REVIEW sur son oracle sémantique ancien, sans échec exécutable ni changement des descriptions moteur.

Les six agents ont livré les lots et contre-audits ; les corrections valides ont été intégrées et les variantes équivalentes acceptées. La branche et le contenu local ne constituent pas une publication. Le déploiement, s'il est demandé, doit passer par le packaging et les vérifications de production habituels.

Rejouer les tests des modules : `npm run test:academy` ; navigation rapide : `npm run test:academy-browser` ; exhaustive : `npm run test:academy-browser-all`.
