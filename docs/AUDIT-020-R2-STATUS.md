# Audit alpha 0.20 — seconde passe contrôle, immunités et protections

Base intégrée `34d9ef5ba6aaf89a3d83ab42ccaedeb81c03ee04`. Lot borné, sans nouvelle balance. Ne répète pas les correctifs Banshee/Berceuse de la première passe.

## Correctif : protection déjà retirée ne peut pas être à nouveau volée

Dans `terrain.mjs::protectionPurge`, les marqueurs `stripJade`, `stripWeaver`, `stripAdapt` n'étaient pas consultés au moment de déclarer `active:true`, contrairement à la vérification effective au moment d'une capture dans `captureAllowed`. En conséquence, Hildryn recevait la protection contre les Tours de Pillage, alors qu'aucune protection n'était effectivement retirée.

- Partie standard Hildryn/Jade en rapide : d2d4 a7a6, Pillage d4→d6 (pion voisin du Séraphin d7). Après cinq coups personnels d'attente et la réponse de chaque camp, sans mouvement du pion ou du Séraphin, deuxième Pillage à ply14 : `stripJade=d6` persistait, `pillageHeavy=18` était recréé illicitement. La fiche de Pillage limite cette protection supplémentaire à la présence d'une protection réellement retirée.
- Partie standard Hildryn/Oraxia : a2a4 b7b6, Pillage a4→a7 sur une Tisseuse de bord ; même défaut au deuxième Pillage, à ply14. Cas témoin avec a7a8 puis a8a7 : son déplacement rétablit légitimement la protection, donc deuxième Pillage doit réellement recevoir le bonus.
- Idempotence du helper sur Adaptation de Caliban : établir une Adaptation par e2e4 d7d5 e4d5 a7a6, puis simuler, dans le même état, le marqueur appliqué par l'appelant. Ce test unitaire est explicitement synthétique ; aucune double action réelle sur cette fenêtre d'Adaptation n'est affirmée. Le même marqueur ne compte pas ; une nouvelle échéance est éligible.

Trois clauses alignent `protectionPurge` avec `captureAllowed` : `f.stripJade!==s`, `f.stripWeaver!==s`, `f.stripAdapt!==g.team[p.color].adaptUntil`. Pas de nouveau statut, pas d'effet sur la première purge ou sur la protection mineure de base de Pillage. Commit `c603963ced499c7eea18de8c85725d4ebd1be8e6`.

`node --test qa/audit-020-repeat-purge.test.mjs`: 3 RED, 1 témoin vert → 4/4 GREEN. `qa/l20-p1-p2-buffs.test.mjs`: 14/14 ; `qa/wave7.test.mjs`: 38/38 ; `qa/full-roster-interactions.test.mjs`: 18/18. Pas de changement d'empreinte ancienne/version moteur par ce lot.

## Défaut supplémentaire caractérisé, non corrigé

Pillage ne retire pas la protection anti-pion de Razorwing (Titania). FEN `7k/8/8/4q3/3P4/8/8/K7 b - - 0 1`, rapide Hildryn/Titania : Razorwing e5, Pillage d4→e5, puis Roi h8→g8. À ply3, `razor:4` actif, pion d4 ne peut pas capturer e5 et Pillage n'a octroyé que `triumph`. Le contrat « retire les protections » et celui de Razorwing (transformation géométrique et protection) révèlent une représentation couplée. Ne pas supprimer simplement `razor`, car cela changerait aussi la géométrie ; décision du root requise pour un marqueur distinct et ses implications de schéma/codec/répétition/affichage, ou une exception de design documentée. Cas réel moteur, aucun accès production.

Les HOLD historiques de périmètre des purges Oberon/Octavia, Volt et Equinox demeurent intacts. Pas de certification exhaustive par lecture statique.
