# A23f – garde de sortie Alpha 0.17 : export seul

**IMPORT HOLD jusqu'à 0.17.1.** L'export JSON du profil et la sauvegarde brute d'un profil illisible restent disponibles sans modification des données. Dans la boutique, le bouton d'import est désactivé avec une explication visible. Le champ fichier, le dialogue de confirmation et les liaisons événementielles d'import sont absents. Aucune option cachée de réactivation. Les fonctions pures A19 (validation, préparation, commit) et leurs tests restent dans le dépôt pour le prochain jalon ; elles ne sont pas appelées par l'interface 0.17.

## Motif vérifié, pas un simple timeout

Base f6f516c, Chrome headless, deux onglets réels de même origine loopback, profil synthétique neuf. Test initial en isolation reproduit l'échec de recette sur l'ordre règlement puis import. Le test instrumenté observe navigator.locks.query() avant libération du verrou artificiel détenu dans B : un verrou exclusif détenu, les demandes exclusives en attente identifiées par clientId, exactement [A règlement, B import]. L'ordre inverse [B import, A règlement] est également observé. Pourtant après libération dans l'ordre A puis B :
- A indique +0 Vestiges (abandon normal, ligne de registre ajoutée).
- B indique « Profil importé. Le solde et les kits ont été restaurés. » au lieu de refuser l'aperçu devenu périmé.
- Le stockage final observé contient balance=0, entries=0, soit l'import qui a remplacé le registre récemment écrit.

Conclusion : l'ordre des Web Locks est prouvé mais la seule relecture de localStorage dans un autre contexte ne garantit pas la visibilité immédiate de l'écriture précédente. Le résultat est compatible avec un cache de stockage inter-contexte retardé. Ne pas augmenter les délais ni remplacer l'assertion par une simple vérification du DOM.

Le fichier docs/evidence/A23F-profile-import-race-repro.mjs.txt archive la recette instrumentée exacte qui a échoué avant confinement. Pour reproduire strictement, créer un worktree isolé du commit f6f516c, copier ce fichier dans qa/profile-settlement-browser-repro.mjs, exécuter node qa/profile-settlement-browser-repro.mjs. Ce n'est pas un test vert de la release ni un accès à des profils réels. Il utilise un serveur loopback et un profil Chrome temporaire synthétique.

## Validation du confinement

- qa/shop-overlay.test.mjs : export JSON réellement téléchargé, contenu exact d'un profil généré, export brut en cas de corruption, absence des anciens contrôles, essai de clic même après retrait forcé de disabled, injection DOM des anciens IDs fichier/dialogue avec un fichier complet et événements change/close ; instrumentation de Storage.setItem = zéro écriture sur la clé profil ; profil intact.
- qa/profile-settlement-browser.test.mjs : deux vrais onglets, remplacement externe explicitement simulé pour continuer de tester la garde A23a (avec et sans événement storage), import UI indisponible. Verrou contrôlé et file observée, seul le règlement légitime est en attente ; aucun import ajouté à la file. Le règlement normal se termine et l'export reste valide.
- Tests purs A19/A23a conservés. Aucun changement de gains, kit, format de fichier, schéma, moteur ni stockage serveur.

## Suite 0.17.1

Autorité transactionnelle réellement partagée (par exemple IndexedDB avec une seule source de vérité et migration sûres) ou propriétaire exclusif du document : un seul onglet peut gérer la progression et importer, les autres en lecture seule/Découverte, reprise après rechargement. Prouver la cohérence de toutes les écritures, l'ancien document encore chargé, la récupération après crash et l'ordre réel dans les deux sens avant de rétablir l'import. Un Web Lock éphémère autour de localStorage n'est pas une transaction inter-onglets. Pour 0.17, continuer d'utiliser un seul onglet de progression ; le confinement supprime le nouvel écrivain d'import mais ne prétend pas résoudre les modifications concurrentes historiques.
