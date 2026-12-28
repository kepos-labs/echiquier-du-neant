# Alpha 0.7 - sept nouveaux kits

Base immuable v0.6.0. Branche isolée, aucune publication sur Le Relais. Objectif 32 Warframes, 96 pouvoirs, paliers 3/13/16, sans progression.

## Plan
- [x] Registre de 21 pouvoirs, formations et tests de seuils.
- [x] Interactions Ash, Trinity, Sevagoth, Dante, Titania et Kullervo : effets identifiés par pièce, captures, horloge, carte d’attaques, simulation royale.
- [x] Zephyr : topologie cylindrique uniquement pour ses pièces, chemins explicites, 7 étapes max, roque classique, rotation bijective.
- [x] Interface : paliers, marqueurs, ressources et couture visible, sélection des paires et du sens.
- [x] Tests ciblés, matrice initiale des 1024 appariements, navigateur PC et mobile, documentation et checkpoint local.

Arbitrages : sur rotation, les cases bloquées pour une unité, ancrages, rois et pièces en Faille restent fixes ; simuler le cycle complet et rejeter si illégal. Pour les deux cibles facultatives, sélectionner deux cases ou cliquer de nouveau sur la première. Le compteur d’immobilité est lié à une identité de pièce, non à une case. Les effets qui changent la carte des attaques sont évalués sur le plateau simulé.

Premier lot : matrice 1024 appariements, 6144 actions, 3853 pouvoirs, sans défaut. Tests navigateur PC/mobile avec couture et rotation Zephyr réussis. Base de travail à conserver avant les ajustements de roster ultérieurs.

## Roster consolidé après arbitrage
Les quatre paliers sont officiels, tous accessibles en laboratoire : 3 Starters, 2 Directes, 13 Spécialistes, 16 Asymétriques. Conservation explicite de Sevagoth, Dante, Titania et Kullervo. Valkyr et Oberon ajoutés ; Ash et Trinity révisés, les règles antérieures ne sont plus actives. Les deux modifications remplacent Tempête de lames et le lien d’ancien Puits de vie ; elles conservent les autres capacités adaptées.

Les tests des règles abandonnées restent dans le checkpoint local initial (1054f65), et le test actif couvre les nouvelles variantes. Aucun déploiement sur Le Relais.

## Préparation de la publication (non effectuée)
Archive candidate construite à partir de la production 0.5 : 41 fichiers publics, 31 identiques, 6 fichiers de jeu modifiés et 4 nouveaux modules de jeu. Aucun changement dans le reste du site. SHA256 de l’archive candidate : `85916433e68b74ba784fa2ef39d728fd05d57128db7091881c90cc568acdf7bf`.

## Validation finale du roster à 34
- 274 tests moteur ciblés : suite complète verte (19 + 14 + 30 + 10 + 44 + 33 + 47 + 50 + 27).
- 1 156 appariements ordonnés, 6 936 actions, dont 4 335 pouvoirs et 2 actions gratuites. Après optimisation de la carte d’attaques, résultat identique sur la nouvelle matrice.
- Navigateur PC/mobile : quatre groupes 3/2/13/16, couture et rotation Zephyr, Ombre de Sevagoth, Sol béni Oberon, Hystérie Valkyr, sans exception JS ; aucun débordement mobile.
- Tests ciblés des captures/pions/promotion/en passant à travers la couture, roque classique, mines et glissade, rotation autour d’ancrages, ainsi que protections et malus des neuf kits. Ce sont des tests de légalité et de fumée, pas une certification d’équilibrage compétitif.
