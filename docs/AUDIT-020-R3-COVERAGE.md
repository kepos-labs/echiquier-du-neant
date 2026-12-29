# Audit R3 — contre-vérification de couverture indépendante

Source du périmètre : `FRAME_TIERS` et `FRAMES` importés du moteur courant (base d'intégration 71bd5fe), et non d'une liste mémorisée. Les 67 Warframes contiennent exactement 201 IDs principaux, tous distincts. Les 225 entrées relevées incluent les répétitions : 12 tests de P2 refaits en P3B, 12 invocations de scénarios P5 supplémentaires pour des IDs déjà comptés (modes/variantes). Aucun bonus n'est compté comme pouvoir principal.

| Lot | IDs cibles | IDs distincts traités (dans son périmètre) | Remarques |
|---|---:|---:|---|
| P1/P2 | 51 | 51 | Tous les casts joués avec oracles spécifiques dans les deux couleurs. |
| P3A | 36 | 36 | Les douze premiers P3 courants ; deux couleurs par scénario. |
| P3B | 36 | 24 | 12 véritables P3B manquaient dans le fichier d'origine, et 12 P2 (Garuda, Hildryn, Revenant, Inaros) y ont été retestés indépendamment. |
| P4A | 33 | 33 | Deux couleurs et chemin de l'arbitre. |
| P4B | 30 | 30 | Deux couleurs et égalité local/arbitre/rejeu. |
| P5 | 15 | 15 | 27 appels primaires sur 15 IDs, modes supplémentaires, essentiellement laboratoires côté blanc sauf plusieurs interactions miroir. |
| Complément indépendant | 12 manquants | 12 | Lavos, Gara, Nezha, Baruuk ; deux couleurs et égalité local/arbitre/rejeu. |
| **Union** | **201** | **201** | **0 manquant, 0 inconnu, 12 doublons inter-lots transparents.** |

Exécution indépendante de `node tools/audit-020-r3-coverage.mjs --branches` : lit les SHA/versions des branches commits via git show, imprime chaque ID et numéro de ligne, liste manquants, inconnus, doublons, lots et versions exactes. Code de sortie 1 si un fichier requis ou ID manque. Après intégration, `node tools/audit-020-r3-coverage.mjs` examine directement les sept fichiers présents dans le checkout. Ne pas confondre l'inventaire statique avec l'exécution des tests.

## Contrôle qualitatif

Dans les tables P1/P2, P3A, P3B, P4A, P4B et complément, j'ai lu les assertions spécifiques aux lignes et l'appel effectif de leur callback après la réussite du cast. Chaque ID répertorié a au moins une assertion discriminante sur l'état ou le comportement, distincte du simple test de génération, de disponibilité ou de consommation. Le fichier P5 exécute les casts et vérifie directement les positions, jetons, effets, coûts et déplacements ; les bonus `balloonPop` et le cast adversaire `aegis` sont exclus du comptage P5.

Les assertions ne sont pas toutes de même profondeur : certains scénarios prouvent surtout l'installation d'un marqueur ou d'un terrain, sans en attendre le déclenchement dans la nouvelle suite :

- Slowva : marqueur de réduction et quelques déplacements, mais pas de test exact d'un rayon initial de 7 réduit à 6 dans la position P3A ; Speedva en complément. Le corpus préexistant a `qa/wave2.test.mjs` et `qa/balance.test.mjs` pour les modes et échéances.
- Réservoir Wisp : Hâte posée dans le nouveau fichier ; les deux options, le maximum et les effets effectifs sont testés dans `qa/wave3.test.mjs#L17-L19`.
- Mine/Photon/Voracité/Pacificateurs : les nouvelles lignes P4A vérifient placement, échéance ou marqueur ; les interactions matérielles de Photon et Voracité sont aussi présentes dans `qa/wave2.test.mjs` et `qa/audit.test.mjs` ; Pacificateurs en `qa/wave3.test.mjs#L25`. Les mines sont réellement déclenchées dans les nouveaux tests croisés Volt/Vauban.
- Nyx Bolts : purge et compteur du rayon dans P1/P2 ; réduction de portée glissante vérifiée dans `qa/wave7.test.mjs#L15`. Xaku Lost : mode Silence joué, Retraite refusée contre Ancrage, les deux modes figurent dans `qa/special.test.mjs#L11`.
- Koumei : les trois issues de Kumihimo et Bunraku sont abordées, mais le nouveau scénario Stase de Kumihimo montre surtout une traversée sans consommation ; Omikuji montre un objectif différé Réussite Pion, pas toutes les quatre conditions et trois décrets. Plusieurs cas existants couvrent le jet engagé et l'anti-relance.
- Les variantes et combinaisons par statut, toutes les permutations de terrain, toutes les échéances et une partie complète par chacun des 4 489 matchups orientés ne sont pas déduites des 201 IDs. Aucun résultat de QA navigateur ou soirée PvP réelle n'est déduit de ce seul contrôle.

## Complément : 12 pouvoirs et 32 tests (verts)

`node --test qa/audit-020-r3-coverage-complement.test.mjs` : 32 scénarios réussis (24 tests miroir des pouvoirs, 8 compléments). Chaque cast principal vérifie refus et non-mutation, sélecteur positif pur, épuisement, CD, silence, verrou initial standard, consommation exacte, sécurité du Roi, effet observé et égalité locale, arbitre et rejeu.

| Warframe | Mineur | Intermédiaire | Majeur |
|---|---|---|---|
| Lavos | Ophidien : silence (refus capture légale sans effet), CD Vial diminué | Vial : déplacement et deux terrains, arrêt réel d'une capture glissante | Probe : deux adversaires déplacés, CD réinitialisé et Ophidien récupéré ; mode rangée aussi |
| Gara | Splinter : refuse capture par pion, permet Tour | Vitrify : deux murs et blocage de la trajectoire, limite d'un set | Shatter : destruction pion, gel mineure, retrait murs ; branche virtuelle aussi |
| Nezha | Firewalker : déplacement et feu bloquant, pas de capture à travers | Chakram : téléportation composite, cible intacte et silence | Halo : absorption de capture, disparition, gel du preneur ; double pas et immunité feu en complément |
| Baruuk | Elude : refuse attaque proche, accepte Tour éloignée, consomme 1 Retenue | Lull : gel de 2 ennemis et Retenue -2 ; vrai cas immunité Ember ne coûte qu'une | Storm : repoussement, verrou de Retenue, immobilisation en cas de déplacement partiellement bloqué |

Aucun changement moteur, pas de publication. Les correctifs d'autres agents ne sont pas touchés ; une recette globale est nécessaire après intégration du complément.
