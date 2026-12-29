# Alpha 0.17 – intégration en cours

Base publique : 0.16.7, correctif site Orokin inclus (cf. `RELAIS-OROKIN-HOTFIX.md`). Branche de recette : `feature/alpha-017-integration` ; aucun déploiement 0.17.

| Lot | Commit source | Intégration | Preuve / limite |
|---|---|---|---|
| A15a | b56bc06 | afec3f8 | Promotion explicite, Grendel/Nekros/Ember hors-plateau, Wisp/Follie, statut connexion ; Chrome réel headless et API réunis avec A15b. |
| A15b | baf7c98 | 56b6d02 | Revanche consentie, rollback/restart, temps de vie et anciennes commandes ; duels privés de test sur localhost, pas de WAN. |
| A16 | 933c375 | 673b1b5 | 34 positions de référence indépendantes, export volontaire JSON sans identifiant initial/date réelle ; pas de télémétrie, pas de certification exhaustive. |
| H28 / A16a | 0dbca72 | 83dfd6f | Aperçu des effets, motifs fiables, confirmation tactile, aucune divulgation des dés ; Chrome headless. |
| A19 | eac54ca | 106e11e | Export/import profil local avec confirmation et backup ; 5/5 tests, Chrome en combinaison. |
| A18 | 031163d | 6684190 | 6 étapes réelles sur Mag, Volt, Excalibur, reset/exit, contrôle isolation progression/replay ; Chrome headless intégré. |
| A17 | d9f0f57 | bfd6314 | 24/24 Difficile vs 8/24 Normal et 4/24 Facile sur cohorte ciblée, pas de certification générale. |
| H30 | 3453fa3 | 3086478 | Six kits approfondis dans l’inspecteur, tests présentation et Chrome intégrés. |
| A17b | 7abb1d3 | 46306df | Choix difficultés en Découverte, Worker local annulable, Normal/Progression préservés ; tests exacts et Chrome intégrés. |

Conflits résolus en préservant les deux côtés : sélection et revanche, prévisualisation et tutorial lock, CSS des blocs autonomes, scripts de tests. Les tests intégrés ciblés (private-comfort, private-browser, private-rematch, shop-overlay, profile-transfer, presentation, browser, ai-replay-browser, tutorial, cpu-strategy et références) sont passés. La suite intégrale et la recette finale seront relancées après tous les lots.

En cours : H31 grand lot lisibilité confié à Hermès, A21 neutralisation URL publique (1c41e74, stage 0.16.7 local prêt, publication à valider), A22 revue Antigravity. H29 contre-audit Koumei a confirmé l’incompatibilité des cibles universellement légales et de la parité solo ; Alex a retenu le tirage engagé, préservé jusqu’au pouvoir accepté. A20b en cours; exclusion publique jusqu’à recette. Aucun déploiement ni reprise de services sans recette intégrée et autorisation. Reste WAN sur deux réseaux réels.