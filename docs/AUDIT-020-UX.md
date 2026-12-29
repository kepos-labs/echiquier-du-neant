# Audit 0.20 – UX Conclave (28 décembre)

Base auditée : `e276296e44198bee63871b0bd3767284b10f3b85`. Tests exclusivement locaux, Chrome headless, arbitre synthétique. Aucun accès aux duels réels ni déploiement.

## Défauts reproduits et corrigés

- **Focus perdu après sélection d'une source** : Entrée en `a2` lance `renderMatch`, qui recrée le plateau et supprime le bouton actif. RED `undefined !== a2`. GREEN : focus conservé, une entrée Tab pour la grille accessible 8×8, navigation fléchée dans l'orientation affichée (Blancs `a2→a3`, Noirs `a7→a6`), action classique confirmée par vrai arbitre, historique intact.
- **Arsenal reconstruit lors d'un choix simple** : Entrée sur Progeny de Caliban détruisait la carte focusée (RED `undefined !== progeny`). GREEN : la même carte reste connectée, `aria-pressed` évolue, le ciblage/annulation n'émet aucune action. Les changements d'état visibles peuvent refaire les cartes, avec restauration ciblée si toujours focusable.
- **Plateau desktop rogné** : `qa/private-browser.test.mjs` échouait car viewport Chrome réel 1424×905, plateau carré 633px, bord inférieur 923,5px (18,5px hors écran). Réserve CSS verticale `17rem→19rem`, sans changement de la grille mobile ni redimensionnement à chaque survol. L'assertion existante passe, le programme poursuit les scénarios réels.

## Contrôles

- `qa/l20-sidebar-layout.test.mjs` : PASS, bureau/mobile, focus clavier, carte stable, couleurs/sprite, journal/inspecteur, historique sans déformation.
- `node --test --test-concurrency=1 qa/private-sync.test.mjs qa/private-maintenance-client.test.mjs` : 12/12.
- `qa/h35-composite-board.test.mjs` : 17 cas PASS, dont absence de commande lors d'un choix partiel et historique lecture seule.
- `qa/h35-composite-browser.test.mjs` : 4 trajectoires réelles, sélection physique/liste alternative sur Blancs et Noirs.
- `qa/private-history-browser.test.mjs` : PASS, 16+ actions, snapshots/ghost/capture/pouvoir, délai, annulation et cache, touch, aucune commande depuis historique, rematch.
- `qa/preview-regression-browser.test.mjs` : PASS, H28/H30 solo, transmission, souris, clavier et touch.

L'ancien parcours `private-browser` contenait en outre une hypothèse obsolète (Immolation d'Ember au T1, alors que le design validé déverrouille au T8). Le scénario est actualisé pour jouer les 14 actions classiques jusqu'au T8, tester le verrouillage avant T8 et vérifier l'effet via le vrai serveur sans contourner les règles. Aucun changement de moteur. Le parcours complet `node qa/private-browser.test.mjs` passe alors de bout en bout : navigation site, séparation stockage/origines, duel privé, déconnexion/reconnexion et redémarrage, offres de nulle/revanche, VFX réels et fallback d’asset, zéro erreur JS.

Modern Web Guidance consultée : `spatial-navigation` ("The active item has tabindex=0" ; flèches limitées à la grille, limite laissée au défilement natif), `accessibility` ("Manage focus correctly to and from updated content" ; restauration ciblée), `responsive-design` ("Use dynamic viewport units" ; réserve `dvh` ajustée sans dimension figée). Tests lecteur d'écran physique et navigateurs autres que Chrome non exécutés.
