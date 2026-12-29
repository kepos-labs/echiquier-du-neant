# Alpha 0.17.0 — mise en production 28/12/2026, 18h12 Europe/Paris

Alex a autorisé explicitement « Publier dès que les contrôles sont verts » à 18h07. Produit gelé `19cd8b7e85fdcbcc0495cebded904f63515f49ec`. Candidat final et rollback : `ALPHA-0170-IMPORT-RELEASE-FINAL.md`. Les 288 fichiers Pages, 28 hors jeu et 267 app ARM avaient été validés. A24g indépendante Chrome 2 renderers, npm test final et ARM 9/9 PASS. H31–H33 restent hors release.

## Bascule contrôlée effectuée

1. Zéro salon non expiré (lobby/playing/finished/other/total) avant pause. Worker pré-drain version `[identifiant de déploiement non publié]`. Deux passes séparées de 20s : création invalide 503 des deux origines, roster 200. Aucun nouveau salon créé.
2. Recompte zéro, stop service arbitre, recompte zéro, backup SQLite API `integrity_check OK`, recompte backup zéro, swap exact stage `[chemin serveur non publié]` et drop-in non secret `PRIVATE_ENABLE_KOUMEI=1`, arbiter et tunnel actifs, total zéro. Backup `[chemin serveur non publié]` ; ne jamais restaurer la DB sur de nouvelles écritures. Relay neutre `https://echiquier-du-neant-duels.pages.dev/` 200 et version `0.17.0p`, 67 roster, Koumei disponible ; création toujours 503.
3. Pages principale deployment `https://104d23ee.archimedean.pages.dev` (production alias `https://archimedean.pages.dev/echiquier/`). Après propagation, les 10 fichiers critiques (y compris index du Relais, Orokin JS, index jeu, profil, shop, CSS, moteur) concordent en SHA256 avec manifest exact sur alias et deployment ; gate autorité/import true.
4. Zéro salon avant fermeture ancienne adresse. Worker privé-paused version `[identifiant de déploiement non publié]`, Workers.dev et preview désactivés, service binding neutre 200/503, ancienne adresse HTTP 404. Worker private-open version `[identifiant de déploiement non publié]`. Après propagation neutre POST version invalide 400 BAD_VERSION arbitre, cross-origin 403, ancienne adresse 404. Aucune modification du domaine du compte ni des autres sites/services.
5. Recette réelle WAN script `verify-v17-wan.mjs` exit 0 : HTTPS public depuis PC et VPS (deux réseaux indépendants), 67 frames, duel mirror Koumei, mouvements et deux vrais tirages engagés, absence champs RNG privés, nulle acceptée, revanche mutuelle même siège, premier coup round 2 et abandon synthétique. Le salon de test fini expirera normalement ; aucun accès aux parties des personnes.

## Retour arrière / suite

Si nécessaire, rollback statique RB1 testé et packagé (autorité IDB=true, import=false, cache distinct) ; jamais 0.16.7/RC2 writer legacy. Ne pas supprimer IDB, ni écraser legacy. Pour une urgence réseau, garde neutre paused et corriger sans réexposer l'adresse ancienne ni faire revenir l'UI vers un écrivain localStorage. Fermer/recharger anciens onglets avant migration ; un cache-bust ne révoque pas JS déjà chargé. Les anciens liens directs de Conclave ne fonctionnent plus (drain préalable). A24f/A24g consentement et backup raw, divergence legacy signalée. Aucun compte/identité requis.

H31–H33 `40d2e0459fd50faf9787815630d77d214862cff8` rebasés en branche séparée sur exact produit ; recette ciblée PASS. Publication future nécessite une nouvelle version cache, Chrome et contrôle final. Hermès au repos ; aucune consommation supplémentaire. Git local uniquement (aucun push).
