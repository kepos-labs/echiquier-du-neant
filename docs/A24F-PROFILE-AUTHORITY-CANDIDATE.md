# A24f — candidat câblage IDB et import sécurisé 0.17

Base prototype f81f0ac + normalisation erreurs 62b1af6 (cherry-pick f586eb8). Ce candidat isolé active les deux gates statiques uniquement dans sa branche. 0.17 RC2 export-only reste distinct, non modifié. Aucun déploiement.

- Migration explicite si une sauvegarde legacy existe ; mode probe avorte l'upgrade sans consentement, puis confirm compare byte-exact le raw aperçu. Une sauvegarde antérieure peut être téléchargée avant migration. Legacy absent : profil IDB frais, sans écriture localStorage.
- Les accès progression (lecture, achats, renouvellements, lancement et règlement, export/import) utilisent l'instance IndexedDB après gate authority. Les boutons capturent la révision affichée, le match celle du départ ; CAS au commit. En cas de conflit, pas de réexécution automatique. En cas de reçu déjà présent et cohérent, lecture du registre uniquement. Aucune fallback d'écriture localStorage en erreur IDB. Découverte ne dépend pas de la disponibilité de l'autorité.
- Modal native de migration/import, focus Annuler et reset du returnValue ; sauvegardes courante, historique initiale et ancienne actuelle distinctes ; historique immuable, aucune fusion. Warning divergence legacy. Les événements BroadcastChannel/focus servent uniquement à relire l'autorité, pas à autoriser l'écriture. Les vieux onglets non coopérants doivent être fermés avant migration.
- Versionchange/blocked ou stockage indisponible : progression désactivée sans profil neuf de secours. Le validateur A19 et les bornes restent inchangés. Corruption legacy conservée brute, import valide explicitement confirmé répare l'autorité sans toucher legacy.

## Garde de rollback statique

**Après migration IDB, ne jamais réactiver un écrivain localStorage 0.16.7/RC2.** Un rollback doit conserver PROFILE_AUTHORITY_ENABLED=true et l'adapter IDB ; seul PROFILE_IMPORT_ENABLED peut passer à false. Si un retour complet à l'ancien binaire est indispensable, bloquer explicitement toutes les écritures de progression de cette ancienne version, conserver DB et legacy immuables, permettre export autoritaire via un outil compatible. Ne pas supprimer la DB ni recopier automatiquement le profil courant dans legacy. Aucun cache, gate ou basculement par URL ne remplace cette condition.

## Recette candidate

- node qa/profile-authority-browser.test.mjs : prototype A24a + normalisation quota sync/async + consentement migration probe/confirm/stale + fresh.
- node qa/profile-authority-ui-browser.test.mjs : vrai Chrome, deux onglets même origine, gates réellement servies par ce candidat (aucun override) ; annulation migration et import, snapshot migration périmé, sauvegarde migration téléchargée, import invalide, deux ordres CAS réels avec notification bloquée côté duel, 8 tours IA +85, achat -60, renouvellement, quota natif sans write confirmé, téléchargement JSON de l'autorité, exports legacy initial/courant distincts, reload sans remigration, versionchange et IDB indisponible, Découverte jouable, corruption legacy brute/repair explicite, ancien raw intact. Origines loopback / profils Chrome temporaires synthétiques.
- node qa/browser.test.mjs : parcours complet avec gates actives, seed valide via UI import et lecture IDB réelle ; 8 tours IA +85, crédits uniques, achats et mastery lock, reload, tous modes/roster et contrôles du duel. PASS.
- qa/shop-overlay.test.mjs et qa/profile-settlement-browser.test.mjs conservent explicitement la recette historique export-only RC2 via gate false dans leurs seuls serveurs de test ; le test A24f réel ci-dessus couvre le nouveau parcours d'autorité/import. Tests purs A19/A23a conservés.

Le corpus hostile indépendant A24b a validé le moteur d'autorité corrigé ; A24g UI indépendant doit contre-tester ce candidat exact avant toute publication.
