# Académie 0.21 — lot P5 (Anomalies)

Base 6c086fa, branche feature/021-academy-p5. `public/echiquier/academy-p5.mjs` exporte cinq modules selon le contrat partagé ; 31 exercices indépendants, 15/15 pouvoirs canoniques, 5/5 Warframes de P5. Aucun moteur, contrôleur, HTML, package, économie, réseau, replay IA ou déploiement modifié.

| Module | Exercices | Pouvoirs canoniques | Variantes et défi |
|---|---:|---|---|
| Zephyr | 5 | Tail Wind, Airburst, Tornado | capture classique par couture, déplacement court, obstacle, rotation deux camps, défi Égide Hildryn |
| Follie | 8 | Perspective, Sketch, Plein Air | remboursement Encre, roue Autoportrait/Tremplin/Enclume, vrai rebond, stockage de deux Ballons, défi Pop groupé gratuit |
| Sirius & Orion | 7 | Ejection, Sanctuary, Clash | actif/autonomie, modes Sirius et Orion d'Éjection ainsi que de Sanctuaire, Clash mixte, déplacement du Trou noir |
| Grendel | 5 | Feast, Nourish, Regurgitate | protection anti-pion Ventre, stockage identitaire, deux alliés et CD, projectile pion purge, défi mineure contre Vauban ancré |
| Koumei | 6 | Kumihimo, Omikuji, Bunraku | Défi/décret sans nouveau jet, slow+CD mauvais présage, stase, béni Omamori/Soie, recul+gel, défi parer l'échec par barrage béni |

Tous les setups sont de vraies instances du moteur, mode rapide avec charges et CD effectifs, graines déterministes locales (aucun tape privé ni réseau). 11 exercices nécessitent une suite de vrais coups/pouvoirs antérieurs ; les seuls marqueurs artificiels nécessaires sont les positions typées des frères (et leurs étoiles ou trou noir dans les deux exercices concernés), explicitement signalés dans chaque objectif. Tous les scénarios sont annoncés comme positions préparées/mode rapide. Les lanceurs et cibles sont identifiés par coordonnées. Pour Plein Air et Nourrir, deux sélections équivalentes dans l'ordre inverse sont acceptées ; effets précis requis dans tous les cas.

## Qualification moteur et intentions

`node --test qa/academy-p5.test.mjs` : 39/39. Un test contrôle FRAME_TIERS/FRAMES et 15 IDs distincts ; 31 tests mettent en œuvre individuellement toutes les solutions, vérifient l'effet attendu, refusent un autre vrai coup légal, contrôlent pureté de création/requête/validation/succès et réinitialisation déterministe ; 5 tests jouent le même pouvoir depuis la même source avec mauvaise destination et refusent l'effet incorrect ; 2 tests vérifient que l'ordre de sélection équivalent est reconnu. Le test manque initialement de module (RED puis GREEN).

Mode de sélection UI existant vérifié par lecture de `game.mjs` : `mode:right` pour Tornades, `mode:effigy/spring/anvil` pour Carnet, `mode:sirius/orion` et `mode:light/blackhole` pour les deux frères ; Clash mixte a une cible unique ; bonus `balloonPop/global/global` doit rester visible dans availableSpells malgré son absence des quinze IDs canoniques ; Régurgitation utilise la proie encodée dans `belly:<id>:d4`, puis direction d5. Lecture statique des routes seulement, aucune prétention de validation navigateur par ce lot ; la recette commune doit jouer au moins les modes/bonus/intentions composites depuis le contrôleur Académie effectif. Aucun appel de la solution automatique par le contenu (solution sert au QA uniquement).
