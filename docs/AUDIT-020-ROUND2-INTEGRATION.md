# Audit 0.20 - deuxième passe (28 décembre)

Alex a demandé de poursuivre les recherches après la première vague. Base reproductible : `34d9ef5ba6aaf89a3d83ab42ccaedeb81c03ee04` (moteur 0.14.4), six nouveaux worktrees isolés. Nouveau candidat `3b984d09fc4bc81ed04ce2fcb4e4f7c9a52f3e89` (moteur 0.14.5), 0.20.0 application, cache 20.0, codec/protocole 1. Pas de déploiement. La 0.19 demeure publique.

## Onze nouvelles familles corrigées (29 sur les deux vagues)

- **Moteur et répétition (2)** : une charge de pouvoir définitivement épuisée ne fait plus artificiellement varier le CD dans la clé (les pouvoirs rechargeables/gratuits restent distingués) ; Octavia distingue parité de Métronome (fausse nulle après alternance du temps fort et du temps faible).
- **Pouvoirs (3)** : Hildryn ne peut plus voler une protection Jade/Oraxia/Caliban déjà dépouillée (le buff de base reste applicable), Sirius & Orion ne peuvent plus sortir de la Lanterne lors du mouvement autonome, les clones Mirage respectent gel/immobilisation et Lanterne lors de leur déplacement automatique ; une simple interdiction de capture ne les immobilise pas.
- **Conclave (3)** : la dernière action est maintenant étiquetée en passant en temps réel autant qu'au chargement de l'historique ; une réponse historique antérieure à la séquence connue au départ ne peut plus générer une boucle de requêtes immédiates ; une projection live tronquée ne remplace plus l'état validé ni n'empoisonne sa version.
- **UX (3)** : retour de l'historique réactive arsenal et détails des pouvoirs ; annulation promotion réactivée ; Échap annule promotion ou pouvoir en cours (sans envoyer de commande), garde priorité sortie mode historique.

Reproductions et limites détaillées : `docs/AUDIT-020-R2-CORE.md`, `docs/AUDIT-020-R2-STATUS.md`, `docs/AUDIT-020-PRIVATE.md`. Les positions nouvelles ont des tests RED→GREEN. Révision 0.14.5 : archive réelle pré-audit 0.14.4 (15 intentions Hildryn/Jade, ancien faux bouclier lourd) gelée, listable/exportable byte-exact, rejet vérification sous 0.14.5 et rejet relabel ; mêmes intentions rejouées sous 0.14.5 sans seconde protection fantôme. Les deux gardes historiques des vagues antérieures restent intacts ; six hunks de correction source engine/terrain exacts et réversibles avant vérification ancienne.

## Contrôles

- Vague 2 isolée : tests ciblés des six lots PASS ; 14 paires longues non-rapid, 714 actions (157 pouvoirs, 26 majeurs, 77 pouvoirs distincts, 4 bonus, 241 actions de capture), 14 rejeux ; 4 salons/8 sièges, simulation locale bornée 125 s, 515 requêtes, 496 réponses HTTP, injection 429/502, véritable redémarrage SQLite, zéro erreur backend inattendue. Ce soak caractérise la base de deuxième vague, pas le WAN ni la charge de production.
- Recette intégrée moteur 0.14.5 : `npm test` PASS (116 tests dans le groupe audit, nouvelles archives compatibles en lecture, 39 scénarios/201 checks buffs et 34 références). `npm run test:audit-020-fuzz` PASS : 67 paires/935 actions et 14 longues/714 mêmes métriques. Avec le lot 67×6/402 actions validé dans npm test, 148 trajectoires / 2051 actions et replays complets, pas une certification de chaque état possible. `test:readability`, `test:readability-browser` et `test:post-018-playtest` PASS (32 REVIEW lexicaux et refus P2 générique déjà connus). Les gardes de compatibilité et le packaging exact passent. Navigations intégrales `node qa/browser.test.mjs` solo et `node qa/private-browser.test.mjs` Conclave PASS, sans erreur JavaScript. Toutes les recettes finales réussies.

## Questions de règle à trancher, pas de correction arbitraire

1. Ember « Rois seuls » : Fireball alliée en a2, dernier pion d'Ember capturé, Roi a1 peut atteindre sa zone de feu et générer une Flamme pour Inferno. La partie se termine actuellement immédiatement (0 Flammes). Définir si les possibilités futures de résurrection empêchent la nulle, et sous quelles limites ; garder la règle actuelle jusque validation d'Alex.
2. Pillage contre Razorwing : Titania garde sa protection anti-pions après Pillage ; retirer seulement cette protection sans défaire la transformation géométrique demande le périmètre d'une nouvelle marque et revue codec/UX. Ne pas supprimer la forme entière par erreur. Cas reproduit et isolé.
3. Les réserves préexistantes Volt/mine intermédiaire, Equinox/Pétrification, purges Oberon/Octavia, Grasp comme modèle (Banshee), restent distinctes des bugs corrigés. Pas d'affirmation « zéro bug ».

## Paquet préparé sans publication

Stage `stage-alpha020-3b984d0-fi4qQa`, 302 Pages (274 jeu + 28 hors-jeu identiques), 282 serveur, outil `b65d710d09085d535b249a97b6e06780516c18c1`. Manifest Pages `a73f7202b679f359a3911126e7b96a0870edb029020d1567996d4e15e98bdf8e`, server `94559fb3c3884a7207285220d0a724d6f70f5ba47432cda99c3d7d5fa5a65bc2`, archive server `1f4c38ac2b2a2836ec809e819d105cf21b4d972915f97b151893c5b71c7ade50`, QA archive `7ac5afc5ace1df1e80102b582d11d86bcdab6cf8d7aebb5856dc65e7edfd1554`, relay source `58743420a6452af05b2d0a0977df03b0aa4717858d7fea3e62a532f3991890bb`. Relais Worker/Pages à reconstruire comme déjà prévu, garde nom neutre, workers.dev/preview désactivés, contrôle ARM+drainage+deux réseaux avant publication seulement autorisée. Anciennes versions et paquets intacts.
