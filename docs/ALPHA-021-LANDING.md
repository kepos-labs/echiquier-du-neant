# Alpha 0.21 — Portes du Relais

Le premier écran propose trois portes natives : Solo, Multijoueur, Académie. Solo sépare les pistes Découverte et Progression; le réglage de la difficulté IA reste en Découverte, le profil et l'atelier en Progression. Multijoueur propose le duel local ou un lien neutre explicite vers le Conclave; aucun salon n'est créé automatiquement. L'Académie regroupe les trois fondamentaux existants et les contrôles du catalogue de modules fournis au contrôleur.

La navigation est sans historique serveur ni requête de création; Retour remonte d'un niveau, une partie revient à son parcours. Les sélecteurs de draft et contrats de profil/queue/IA/Conclave sont conservés. Une leçon conserve son camp d'apprentissage et son orientation; abandon et nulle ne sont pas des actions d'Académie.

Les portes sont des boutons, les panneaux non pertinents utilisent `hidden`, le focus suit les changements de contexte, et les cibles tactiles dépassent 44 px. La mise en page passe à une colonne au mobile; modes contraste forcé et mouvement réduit sont respectés. L'art reprend les ressources du jeu.

Tests Chrome headless réels : `node qa/alpha-021-landing-browser.test.mjs` (trois portes, navigation clavier et mobile, paramètres pertinents, Conclave sans appel, profil/atelier, local et retour, fondamentaux sans progression); `node qa/l18-codex-atelier-browser.test.mjs` (Codex, atelier et mémo mobile). Les recettes existantes browser/private-browser empruntent les portes avant leur parcours. Aucun changement de moteur ni publication.
