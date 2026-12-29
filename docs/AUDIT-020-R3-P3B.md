# Audit alpha 0.20 — troisième passe P3B

Base `170b2d9` (moteur 0.14.5), 12 Warframes, 36 pouvoirs (24 pouvoirs de P3 actuels et 12 contre-tests indépendants de P2 : Garuda, Hildryn, Revenant, Inaros, anciennes spécialistes). Lavos, Gara, Nezha et Baruuk (12 pouvoirs de P3 actuels) sont pris en charge par le lot P4B, pas comptés ici une deuxième fois. Aucun changement de balance ni publication. Le fichier `qa/audit-020-r3-p3b.test.mjs` est autonome ; à intégrer dans le script de recette de la troisième passe.

## Couverture exécutée

72 tests d'activation fonctionnelle (36 × Blancs/Noirs), chaque fixture fixe le résultat attendu indépendamment du descripteur d'action : pièce déplacée/sacrifiée, durée/état, ressources, aura, état d'une cible ou capture autorisée/interdite. Chaque combinaison teste au moins deux commandes invalides, refus sans mutation, pureté de génération, charges épuisées, CD actif, pouvoirs désactivés, dépense d'une charge, horloge du CD, unique demi-tour consommé et sécurité du Roi. Deux tests additionnels parcourent les 36 pouvoirs en mode normal à T1 (aucune activation prématurée), un test impose l'inventaire exact. Les deux camps exercent encore une variante de chacun des 12 passifs. Les fixtures synthétiques sont signalées par `setup`, `mark`, `token` ou `terrain` ; elles ne sont pas assimilées à une partie partie du plateau standard.

| Warframe | Mineur | Intermédiaire | Majeur | Passif additionnel |
|---|---|---|---|---|
| Dante | lightverse Garde valeur | darkverse portée 2 | finalverse clair, deux cibles | 2 captures de pion = une charge |
| Garuda | mirror avancée/protection frontale | bloodletting sacrifice/saut | talons blocage approche | perte non-pion, T non réduit |
| Hildryn | balefire repousse | pillage retire bouclier, bloque Tour | aegis protège/borne Cavaliers | première traversée mineure, durée 3 |
| Revenant | thrall traverse sans capture derrière | reave traverse/silence | danse pousse loin puis proche, pion bloqué détruit | prise à domicile, pas à l'extérieur |
| Inaros | desiccate cône | devour attire/immobilise | sandstorm rotation horaire | Tour immunisée vs Cavalier sous Égide Hildryn |
| Narin | neote déplacement/givre/purge | naraemagi absorption/replacement bouclier | hakchum chargé détruit givré préalable | Hakchum non chargé plafonne à 4 |
| Citrine | fractured cône/purge/pousse | prismgem type et maximum | crystallize 3 cibles, consomme 3 Éclats | cible marquée près Prisme ne double pas le gain |
| Hydroid | tempest 2 inondations, arrivée purge | tidalsurge trace et poussée | tentacledeluge élimine pion déjà inondé | projection forcée sur ancien terrain purge et ralentit |
| Octavia | mallet type et silence à l'arrivée | resonator déplacement et attraction | amp Maillet incapturable | Temps fort rembourse, temps faible purge |
| Qorvex | chyrinka mur et irradiation | containment priorité Ouest | crucible résonance et destruction sélectionnée | irradiation à l'arrivée ennemie uniquement |
| Temple | pyrotechnics Sync 2 feux | ripper Sync protection/purge | templeSolo chargé ignore Tour comme victime | immunité feu, pas de Sync après pouvoir |
| Nokko | amanite déclenchement | dawncap immunité/CD | sporesource chaîne et réactivation | décomposition une fois et hors cimetière |

## Deux familles de bugs avec reproductions réelles en partie rapide

**Sandstorm Inaros : cases incompatibles omises du filtre de rotation.** Quatre obstacles issus de vrais lancements d'autres Warframes, chacun testé dans les deux camps : Pilier de Qorvex et Enclume de Follie rendaient le mouvement impossible alors que la case suivante était disponible ; une case réservée par un Ballon de Follie annulait aussi l'action ; le fil de Barrage béni de Koumei (graine déterministe 7) n'était pas ignoré et recevait le Cavalier. Le contrat de Tempête de sable exige de sauter les obstacles et terrains d'arrêt. Le filtre ignore maintenant explicitement `pillar`, `anvil`, les cases réservées et terrains d'arrêt de chacun des camps, sans toucher à la rotation ni au gel. La case suivante disponible est choisie, l'obstacle préservé ou expiré normalement (Enclume). 8 RED sur base puis 8 GREEN.

**Octavia Résonateur + Maillet : le déplacement forcé n'activait pas l'aura.** Partie rapide Octavia/Volt : Maillet a2, Roi h8→g8, Résonateur a2→a4 attire Tour a6→a5. La Tour pouvait capturer le Fou b5 immédiatement, malgré la fiche actuelle « Un ennemi autre que le Roi qui finit un déplacement orthogonalement voisin du Maillet ne peut pas capturer à son prochain tour ». Le hook ne traitait que les pièces du camp qui joue. Correction ciblée sur la projection ennemie du Résonateur (horloge du prochain tour adverse, pas du suivant) ; l'aura normale reste identique. 2 RED sur base puis 2 GREEN ; témoins sans Maillet et avec Tour d'Inaros (immunité effective) dans les deux camps. L'ancien roster 0.12 disait « terminant leur coup » ; la fiche actuelle et L19 sont plus explicites, interprétation suivie ici.

## Recette et limites

- RED isolé sur base exactement 10 tests d'interaction, 10 échecs. Nouveau lot 113/113 GREEN avec correctifs.
- Récettes existantes : wave4 50/50, wave7 38/38, wave11 35/35, wave12 32/32, full-roster-interactions 18/18.
- 36/36 pouvoirs vérifiés dans une variante représentative positive + refus. Des variants supplémentaires (ex. Final Verse sombre, Balefire bloqué, absence de Sync, protections directionnelles/conditionnelles, effet expiration détaillé) restent exercés partiellement par les anciennes suites ; aucune prétention à l'exhaustivité de toutes les combinaisons 201² ni de tous les matchs 67².
- Razorwing/Pillage déjà remonté comme arbitrage et non modifié. Périmètre canonique des purges Oberon/Octavia reste un HOLD historique. Pas de navigateur/Conclave dans ce lot ; à vérifier via intégration commune.
- Les deux changements altèrent les actions légales/résultats : nouvelle révision moteur et validation des empreintes historiques à gérer par l'intégrateur avec les autres lots, sans réécriture silencieuse des références.
