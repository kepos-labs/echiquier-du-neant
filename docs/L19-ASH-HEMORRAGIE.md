# Ash — Hémorragie par catégorie (L19)

Base `350c4b9`. Décision Alex : Pion (0) < Cavalier/Fou (1) < Tour/Dame (2) < Roi (3). Une pièce ennemie non royale est marquée au début de son tour si au moins une pièce d’Ash de catégorie égale ou supérieure l’attaque. Si elle reste immobile pendant son tour, elle ne peut pas capturer à son prochain tour personnel. Si elle se déplace, y compris via une action bonus, la marque est retirée comme auparavant. Une menace née pendant le tour adverse ne compte qu’au prochain échantillonnage.

## Portée exacte

- `engine.mjs` : `ashThreatens` filtre par type de base `p.type` puis utilise la carte réelle via `attacked(..., only=source)`. Ni `attacked`, ni `minorKind`, ni `royal` ne changent. Roi attaquant = catégorie maximale, Roi adverse jamais cible. Les unités spéciales prennent leur type de base (Golem `n`, Jumeau `q`, etc.), leur géométrie effective reste celle de `attacked`.
- Les deux points d’échantillonnage (initialisation `newGame`, passage de tour après une action d’Ash) utilisent ce prédicat. Conditions de durée, résolution, immobilité, purge, immunités et renouvellement restent identiques. Une pièce immobile peut être à nouveau sanctionnée si elle reste menacée au début du tour suivant.
- Asymétrie préexistante conservée : la boucle d’initialisation ne filtrait pas explicitement les jetons cibles, celle pendant la partie les exclut. Les seuls clones jetons initiaux du roster standard ne sont pas atteints à l’ouverture par Ash ; aucun changement de filtre ni de comportement général des jetons. `attacked` continue d’exclure les jetons attaquants.
- La catégorie du Roi est testée en positions synthétiques d’attaque (y compris face à une Dame, sans présumer une position de jeu légale). Les tests de résolution utilisent de vrais coups légaux, notamment Roi contre Pion et Pion contre Dame. Aucune modification du schéma ni de la version moteur dans ce lot ; la décision de compatibilité/révision appartient à l’intégration.

## Preuves

- `qa/ash-hemorrhage-tier.test.mjs` : RED seuil faible→fort pré-correctif, GREEN 8 groupes, 60 couples d’initialisation dans les deux orientations, 10 couples après un véritable coup d’Ash, cibles Roi exclues et attaquant qualifiant parmi plusieurs. Début de tour contre changements de ligne en cours du tour ; mouvement classique/bonus, immobilité, durée et capture interdite sans immobilisation, Golem/Jumeau base, jeton et immunité Inaros. La capture par une Dame après attaque par un Pion demeure possible ; le Roi d’Ash peut marquer un Pion.
- `qa/wave5.test.mjs` 27/27 ; `qa/h32-passives.test.mjs` 67/67 ; garde L18 2/2 (exactes trois substitutions autorisées pour retrouver l’ancien hash, aucune modification de digest ni métadonnées). Aucune partie utilisateur, prod, Chrome ou réseau.
