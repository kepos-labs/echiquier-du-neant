# A17 — IA tactique pour Découverte (candidat 0.17)

Base `bba7f104d1ff2445153e91bd96b6feafc3aed46c`. Aucun changement des règles, de l'arbitre, des coûts, de la progression, des Vestiges, des récompenses, du schéma de journal ou de la révision moteur. Aucun journal joueur lu. Aucun déploiement.

## API et conception

`public/echiquier/cpu-strategy.mjs` expose `chooseCpuAction(g, {track,difficulty,random})` (retourne une intention déjà générée légalement ou `null`).

- **Normal** : délègue strictement à `cpuChoice(g,random)` existant et conserve son comportement. La Progression (ou un track inexistant/inconnu) appelle toujours Normal, même si on fournit `difficulty:'easy'` ou `'hard'`.
- **Facile** (`easy`, uniquement `track:'discovery'`) : évaluation heuristique à un coup, choix parmi les six meilleurs candidats à moins d'un point du sommet, tirage déterministe depuis la graine et les compteurs d'action (ou source aléatoire explicitement fournie). Pas d'anticipation adverse. Ne fabrique pas d'actions illégales.
- **Difficile** (`hard`, uniquement Découverte) : sélection tactique bornée. Évalue les candidats légaux, réserve des places aux échecs estimés et aux meilleurs scores, diversifie par pièce et capacité. Les échecs estimés servent uniquement au tri. Le mat annoncé est vérifié sur l'état réellement simulé avec le moteur, jamais inféré de la géométrie seule. Considère aussi les dégâts matériels potentiels produits par les réponses adverses par capacité, pas seulement captures classiques, puis sanctionne les réponses de mat immédiat vérifiées. Un bonus propre gardant le tour est évalué avec une continuation consommant le tour ; le camp actif n'est pas confondu avec l'adversaire.

Budget de travail déterministe : 18 états racines maximum, dont réserve initiale de 6 candidats d'échec et 12 positions classées au total avant diversification ; 4 vérifications exactes de réponses de mat par racine, au plus une continuation additionnelle après un bonus propre. La génération légale brute de l'état inspecté reste celle du moteur avec toutes ses capacités disponibles : ce n'est pas une borne de temps réelle ni un arbre minimax profond. Pas d'exploration exhaustive de chaînes de bonus adverses ou de mats à plusieurs coups ; pas de garantie que tout mat ou toute menace sera inclus dans le shortlist. Les effets non matériels complexes restent imparfaitement évalués. Une menace manquée par la borne ne vaut pas preuve de sécurité de l'action.

Les simulations utilisent `simulateLegalOption` sur copies, n'avancent pas l'aléa réel, ne modifient ni partie ni sauvegarde et ne communiquent pas sur le réseau.

### Raccord UI (hors lot A17 pur)

Dans le mode solo Découverte contre le Céphalon, appeler `chooseCpuAction(game, {track:matchTrack,difficulty:matchDifficulty})` à la place de l'appel direct à `cpuChoice`. Capturer la difficulté lors du lancement, afficher/enregistrer le choix uniquement pour Découverte solo ; duels privés et locaux inchangés. Le mode Progression doit rester Normal à l'écran comme dans l'API. Les journaux de rejeu actuellement définis contiennent les actions effectivement engagées et la version moteur ; ce lot n'ajoute pas de champ de difficulté ou de télémétrie au schéma persistant. Rien ne nécessite de modifier l'économie tant que les niveaux ne sont pas validés en usage réel.

Le calcul est synchrone dans ce module. Une exécution hors thread UI (Worker web local, pas de réseau) avec annulation de recherche/identifiant de tour serait une amélioration utile avant d'exposer Difficile sur mobile ; les temps mesurés ci-dessous ne constituent pas une garantie de réactivité pour chaque kit ou appareil. Le raccord de l'import doit suivre les paramètres de cache cohérents de la release 0.17.

## Baseline et benchmark reproductibles

`node qa/cpu-strategy.bench.mjs normal` permet de reproduire la politique Normal sans utiliser le nouveau module. Avant l'implémentation, le résultat a été enregistré dans `docs/A17-baseline-normal.json`. Les six positions synthétiques sont définies dans `qa/cpu-strategy-fixtures.mjs`, chacune sur deux couleurs et graines 1 et 42 (24 cas), avec deux contrôles coût d'ouverture supplémentaires sur deux graines (quatre décisions). Positions choisies délibérément pour discriminer mat en un, capacité et défense tactique ; elles ne sont pas un échantillon de parties réelles. Un oracle exhaustif de **réponse immédiate** sur les petites fixtures évalue le vrai résultat moteur et les pertes matérielles par capacité, sans rechercher de chaînes de bonus ou de combinaisons à plusieurs coups. Ce n'est pas une preuve indépendante de légalité des règles ni un Elo.

Exécution après modification : `node qa/cpu-strategy.bench.mjs all docs/A17-benchmark.json`. Les 28 choix Normal et leurs verdicts sont exactement les mêmes qu'avant le changement. Les résultats tactiques constatés (quatre cas par ligne) :

| Scénario | Normal | Facile | Difficile |
|---|---:|---:|---:|
| Mat classique en un | 0/4 | 0/4 | 4/4 |
| Mat par Lame exaltée | 4/4 | 0/4 | 4/4 |
| Éviter mat de couloir classique | 0/4 | 0/4 | 4/4 |
| Éviter mat de couloir par Décharge Volt | 0/4 | 0/4 | 4/4 |
| Éviter perte de Fou > 1 par Lame exaltée adverse | 0/4 | 0/4 | 4/4 |
| Contrôle d'une capture sûre | 4/4 | 4/4 | 4/4 |
| **Total fixé** | **8/24** | **4/24** | **24/24** |

Exemples Normal avant A17 : ne choisit pas g6-g7 mat ; préfère a3xa7 puis est mat sur c8-c1 ; préfère a4xa7 puis est mat sur Décharge c3-c1 ; choisit e4xf5 puis Lame exaltée f4-d4 peut emporter le Fou (3,3). Le candidat Difficile évite ces erreurs sur les fixtures retenues. Facile choisit une politique distincte, mais ce petit test ne suffit pas à démontrer un niveau de difficulté adapté à tous les joueurs.

Temps locaux Node (échantillon individuel, pendant la démarche de recette ; médiane/max sur la série, pas un benchmark navigateur ou mobile) :

| Profil | 24 décisions tactiques médiane / max | Mag vs Volt ouverture, max de 2 | Follie vs Grendel rapide, max de 2 |
|---|---:|---:|---:|
| Normal | 18,23 / 43,89 ms | 105,07 ms | 331,61 ms |
| Facile | 4,47 / 6,43 ms | 7,91 ms | 54,43 ms |
| Difficile | 55,34 / 113,91 ms | 253,20 ms | 142,73 ms |

Difficile consomme davantage de temps sur certaines positions ; ce relevé ne prouve pas qu'il est plus rapide sur les Anomalies dans l'ensemble. Facile/Normal/Difficile affichent une différence de politique et de résultats sur cette cohorte **tactique choisi**, pas une preuve de difficulté globale ou d'équilibrage des 67 Warframes. Un futur jeu de positions gelé tenu à l'écart et des paires de duels miroir sur plusieurs matchups seront nécessaires avant toute allégation de progression générale.

Contrôle de légalité/pureté supplémentaire, hors score tactique (ouvertures rapides, graine 42, un appel Difficile chacune) : Koumei/Zephyr ~654 ms, Sirius & Orion/Grendel ~179 ms, Brysko/Nokko ~365 ms, Hydroid/Qorvex ~415 ms, Nidus/Chroma ~237 ms. 5/5 choix légaux, aucun snapshot changé ; ces positions ne démontrent pas un gain de force. Koumei/Zephyr confirme la nécessité de ne pas promettre un blocage inférieur à 250 ms sur tous les kits et de privilégier le calcul hors thread d'interface avant la mise à disposition de Difficile.

## Vérification

Le module absent a d'abord manifesté l'absence de fonctionnalité ; avec un adaptateur temporaire renvoyant l'ancien Normal, `qa/cpu-strategy.test.mjs` a correctement échoué au premier mat classique en un. Après le module, le test passe : 24/24 cas tactiques Difficile contre 8/24 Normal, légalité et déterminisme sur les graines/couleurs, état d'entrée inchangé, Normal/progression inchangés, deux ouvertures et état avec bonus réel. `npm test` inclut désormais ces régressions. Aucun traitement UI ou réseau, aucun score joueur.
