# Alpha 0.7 - sept nouveaux kits

Base immuable v0.6.0. Branche isolée, aucune publication sur Le Relais. Objectif 32 Warframes, 96 pouvoirs, paliers 3/13/16, sans progression.

## Plan
- [ ] Registre de 21 pouvoirs, formations et tests de seuils.
- [ ] Interactions Ash, Trinity, Sevagoth, Dante, Titania et Kullervo : effets identifiés par pièce, captures, horloge, carte d’attaques, simulation royale.
- [ ] Zephyr : topologie cylindrique uniquement pour ses pièces, chemins explicites, 7 étapes max, roque classique, rotation bijective.
- [ ] Interface : paliers, marqueurs, ressources et couture visible, sélection des paires et du sens.
- [ ] Tests ciblés, matrice des 1024 appariements, navigateur PC et mobile, documentation et dépôt.

Arbitrages : sur rotation, les cases bloquées pour une unité, ancrages, rois et pièces en Faille restent fixes ; simuler le cycle complet et rejeter si illégal. Pour les deux cibles facultatives, sélectionner deux cases ou cliquer de nouveau sur la première. Le compteur d’immobilité est lié à une identité de pièce, non à une case. Les effets qui changent la carte des attaques sont évalués sur le plateau simulé.

Premier lot : matrice 1024 appariements, 6144 actions, 3853 pouvoirs, sans défaut. Tests navigateur PC/mobile avec couture et rotation Zephyr réussis. Base de travail à conserver avant les ajustements de roster ultérieurs.
