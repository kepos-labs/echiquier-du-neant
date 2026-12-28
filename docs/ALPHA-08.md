# Alpha 0.8 - Quarante Warframes

Base candidate 0.7 (15d41d1), aucune publication. 40 Warframes, 120 pouvoirs, paliers 3/4/17/16. Banshee et Harrow en Directes, Lavos/Gara/Nezha/Baruuk en Spécialistes.

Plan : registre exact, tests red/green, effets de capture et CD sur identités, Silence avant toute invocation de pouvoir, Sonar sans contourner les règles de Faille/roi/terrain, murs de verre et interception persistante, ressources et interface. Matrice 1600 appariements, navigateur PC/mobile, branche candidate seulement.

Arbitrages : direction orthogonale choisie par une case dans la ligne ; Pacte peut sélectionner une seule pièce par second clic sur celle-ci ; découpe de Gara à trois clics (source, direction, cible) si aucun mur. Le terrain reste non superposable : préserve une case spéciale existante lorsque le feu automatique ne peut s’y ajouter ; Sol béni reste protégé.

## Deuxième vague (roster 46)
Styanax, Nyx, Garuda, Hildryn, Revenant et Inaros ajoutés au palier Directes. Formation standard, aucun terrain persistant ni invocation propre. 46 Warframes / 138 pouvoirs ; 3/10/17/16.

Primitives communes : purge ciblée des protections (effets conditionnels supprimés pour la pièce concernée, terrain intact), immunités, interdictions de rangée, réduction de CD côté victime, traversée d’un pion marqué, rotation annulaire. Saignée et Chakram utilisent trois sélections. Garde de bouclier Hildryn est une seule activation par partie.

Tests ciblés : 351 cas moteur passés ; tests navigateur PC/mobile avec Silence, verre, Chakram, Retenue, Saignée, quatre groupes et 46 personnages. Pas de publication ni de progression ; balance compétitive à tester.

## Archive candidate, non publiée
45 fichiers publics : 31 identiques à la production, 6 fichiers de jeu modifiés et 8 modules de jeu ajoutés. SHA256 `8c74c81e51d05ae9188a5b3bc8d13880b123668ea96db643b28567c1c07acea8`. Aucun changement sur le site en production.

## Validation finale
- 351 tests moteur ciblés réussis.
- 2 116 appariements ordonnés, 12 695 actions légales exécutées et 7 706 pouvoirs. Matrice rejouée après correction de purge conditionnelle et des immunités : résultat identique. Un appariement se termine avant les six actions prévues.
- Navigateur PC/mobile : 46 personnages en quatre groupes, Silence de Banshee, verre de Gara, Chakram de Nezha, Retenue de Baruuk, Saignée de Garuda, et régressions des versions précédentes ; aucune exception JS.
- Les tests vérifient la légalité et le fonctionnement, pas le niveau de puissance relatif des kits.
