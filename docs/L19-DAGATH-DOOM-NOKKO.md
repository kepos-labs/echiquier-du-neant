# L19 — Destin : uniquement une perte effective

Décision validée par Alex à la suite de H34 §IV. Base exacte `2d22f14df62665d96a8f92133f39a329c205647a`, moteur 0.14.2 non déployé. Aucun bump additionnel, aucune modification de Décomposition ni des autres effets de capture/sauvetage.

## RED → GREEN

Position blanche H34 : `7k/8/2nn4/5p2/3R4/8/8/K7 w - - 0 1`, rapide, c6 champignon Dawn synthétique (`token:'mushroom_dawn',expires:20`, clé initiale recalculée par moteur). Destin f5, h8-g8, d4×d6. Même Cavalier `b:d6` survit sur c6, `decompositionUsed=true`, cimetière noir vide. Avant correction le marqueur f5 est supprimé et `slow=3` malgré `cap.saved=true`; test rouge explicite `undefined !== 6`. Après correction, f5 conserve marque et propriétaire, sans slow. La prise réellement destructive suivante du même Cavalier (g8-h8, d6×c6) retire la marque et limite la portée du pion pendant ses deux prochains tours.

Correction minimale dans la seule boucle `markOwner` de `engine.mjs` : ajout de `!cap.saved` entre identité différente et exclusions historiques `!cap.token&&!cap.golem`. **Ne pas substituer `actual`** : ce prédicat exclut aussi Venari/Ombres et d'autres cas qui étaient éligibles à Destin et dont l'interaction n'a pas été changée par la décision. Le cas sauvé (quelle que soit la mécanique qui produit `saved`) n'est pas une perte ; l'admissibilité de toutes les autres captures reste identique.

Texte Destin : perte effective, exclusions jetons/Golems et Décomposition explicités ; passif Décomposition indique que la pièce ne rejoint pas le cimetière et ne déclenche pas Destin. Les descriptions n'affirment pas qu'une prise sauvée ne déclenche aucun autre effet. La garde de normalisation remasque exactement un fragment nouveau vers l'ancien avant de comparer l'empreinte d'origine (chaîne présente une seule fois) ; tout autre changement reste interdit.

## Tests

`node qa/l19-dagath-doom.test.mjs` : 12 cas PASS sur les deux camps (perte sauvée puis perte réelle, perte directe, token, Golem, Venari éligible préservée, capture absorbée par bouclier) ; pour chaque, vrais intents, canonique, rejeu déterministe et empreintes exactes. Intégré à `npm test`. `qa/l18-normalisation.test.mjs` 2/2 PASS, `qa/wave2.test.mjs` 30, `qa/wave12.test.mjs` 32, `qa/engine-revision.test.mjs` et `qa/l18-passive-clarity.test.mjs` 31 PASS. Aucun profil, réseau, Chrome ni déploiement.