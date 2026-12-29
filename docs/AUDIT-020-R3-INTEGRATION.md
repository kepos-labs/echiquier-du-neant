# Alpha 0.20 - Troisième passe d'audit et lobby de revanche

Base précédente conservée : 170b2d93b8dd59c17e448d2534fafd4e3791afed (moteur 0.14.5). Candidat local : application 0.20.0, moteur 0.14.6, codec 1, cache 20.0. Aucun déploiement. La 0.19 reste en ligne.

## Couverture

Six auditeurs ont testé les pouvoirs en lots isolés puis trois contre-audits ont complété les interactions et la couverture. La vérification indépendante des identifiants de FRAME_TIERS/FRAMES atteint **201/201 pouvoirs distincts, 67/67 Warframes, zéro ID manquant, zéro inconnu**. Douze pouvoirs P2 ont été contre-testés deux fois, car le classement du roster avait évolué. Le complément Lavos/Gara/Nezha/Baruuk comble les douze IDs réellement manquants ; ils ne sont pas comptés deux fois. Chaque ID a au moins un test d'effet différencié, pas simplement un test de disponibilité du kit. Les principaux scénarios vérifient également cibles interdites, consommation, horloges, non-mutation et sécurité royale. P5 couvre plusieurs sous-options et quelques miroirs ; il ne prétend pas exercer chaque combinaison dans les deux orientations.

Détails par ID : [couverture indépendante](AUDIT-020-R3-COVERAGE.md), [P1/P2](AUDIT-020-R3-P1P2.md), [P3A](AUDIT-020-R3-P3A.md), [P3B](AUDIT-020-R3-P3B.md), [P4A](AUDIT-020-R3-P4A.md), [P4B](AUDIT-020-R3-P4B.md), [P5](AUDIT-020-R3-P5.md). La couverture n'implique ni tous les états possibles, ni les 4 489 paires de Warframes orientées, ni les 40 401 paires ordonnées de pouvoirs.

## Douze corrections mécaniques

1. Volt Vitesse : trajectoire réelle en deux étapes ; pièges et glace sur le chemin.
2. Volt Vitesse : refus si le premier pas avant est bloqué (Mag/Ash), même en revenant sur la rangée initiale.
3. Loki Transposition : échange exact même sur glace ou portail.
4. Vauban Vortex : ignorer la première pièce physiquement bloquée par la Cage de Khora, sélectionner la suivante.
5. Titania Razorwing : les sauts de Cavalier et la carte d'attaque respectent les malus de portée.
6. Zephyr Tornades : respecte Égide et immobilisation globale, pas seulement gel.
7. Inaros Sandstorm : ignore les cases incompatibles Pilier, Enclume, Ballon réservé, Barrage.
8. Octavia Résonateur : l'ennemi attiré près du Maillet subit son interdiction de capture.
9. Follie Plein Air : les deux retours originels sont jugés ensemble, indépendants de l'ordre des clics, sécurité des deux rois maintenue.
10. Styanax Phalange : les immunités de voisinage sont évaluées sur le plateau proposé, pas sur la case quittée.
11. Frost : une glissade vers une case réservée conserve l'arrivée sur glace, sans invalider le coup entier.
12. Nova : un portail dont la sortie est inaccessible conserve l'arrivée sur l'entrée (témoin canonique synthétique).

Interactions supplémentaires démontrées : Ventre suspend l'horloge Égide, Ballon non ; retour de Ventre malgré obstacle à la case libérée ; interdiction des terrains sur réservation Ballon. Voir les [trajectoires d'anomalies](AUDIT-020-R3-ANOMALY-INTERACTIONS.md) et [terrains](AUDIT-020-R3-FORCED-INTERACTIONS.md).

## Conclave

Création de salon avec camp Blanc ou Noir ; invité prend l'autre. Le créateur peut échanger les camps tant que le salon n'a pas démarré. L'échange conserve les participants, tokens, Warframes sélectionnées, code et invitation, annule les deux confirmations Prêt. Après double consentement à la revanche, retour au même salon, manche incrémentée, prêt remis à zéro ; départ seulement après les deux confirmations et état/rejeu neuf. L'identité stable de participant reste séparée du camp (claim et reçu de commande idempotents même après échange); anciennes salles gardent la revanche directe. Deux défauts de validation client corrigés lors du contre-audit indépendant : incohérence siège enveloppe/projection à admission et changement inattendu du rôle hôte/invité. Réseau local, deux navigateurs et relais neutre testés ; aucun token dans les URLs. [Contre-audit](AUDIT-020-R3-LOBBY-REVIEW.md).

**Rollback** : anciens arbitres ne connaissent pas ce nouveau format. Drainer les salles modernes actives ou encore réouvrables avant rollback vers ancienne version. Ne jamais modifier/réétiqueter les archives de matchs antérieurs.

## Arbitrages à conserver distincts des bugs

- Ember, Rois seuls : cinq Flammes et dame au cimetière permettent Inferno b2+, Rg8, Dg7# ; déjà permis. Avec quatre Flammes et Roi sur feu, possibilité future de gagner une Flamme mais nulle immédiate. Définir la condition de potentiel de résurrection qui empêche la nulle.
- Pillage/Razorwing : choisir si Pillage retire uniquement immunité anti-pions et non géométrie de transformation ; changement de statut explicite nécessaire si oui.
- Koumei : moteur béni si somme >=14 ou deux six, texte somme =14 ou deux six. 15/16 hors texte ; recommander clarification du texte après décision.
- Nekros/Nokko : Profanation compte une capture restaurée par Décomposition, sans cimetière ; texte actuel ne tranche pas clairement.
- Follie : lorsque le retour originel libre serait illégal, choisir si l'action doit tenter systématiquement un retour sur une autre case sûre. Le fix groupé n'élargit pas ce fallback.
- Octavia : arrivée bonus Protea près du Maillet interdit capture maintenant et au prochain tour ; « prochain tour » est ambigu pour un bonus qui ne consomme pas le tour. À préciser avant de changer la durée.

## Révision / preuves

Archive 0.14.5 générée depuis la base intacte, réelle trajectoire de 5 actions Loki/Nova. Export historique exact, relecture sous 0.14.6 refusée sans mutation ni relabel, mêmes intentions rejouées sous 0.14.6 avec échange correct. 22 empreintes sources de base gelées, 12 hunks exacts inversibles sur 6 sources, vérification des périmètres historiques antérieurs conservée. [Garde historique](AUDIT-020-R3-REVISION.md).

## Recette intégrée finale (29 décembre, locale)

Candidat exact testé et emballé : `0be1fe8eba5b311a237ceeb9655bc583629a6822`. `npm test` PASS complet (677/677 tests du groupe d'audit, dont 561 nouveaux, et matrice canonique 67 trajectoires / 402 actions), `test:readability`, `test:readability-browser`, `test:post-018-playtest`, `qa/browser.test.mjs`, `qa/private-browser.test.mjs` PASS. Les 32 REVIEW de l'oracle lexical et le refus générique P2 restent des réserves historiques déjà connues, pas de nouveau défaut UI constaté. Le premier passage npm avait échoué sur un témoin historique HOLD Volt qui fixait expressément le comportement erroné de la mine ; il a été converti en régression du comportement corrigé et le parcours complet relancé, vert sans exception.

`test:audit-020-fuzz` PASS : rotation 17 = 67 trajectoires / 935 actions, 14 longues = 714. `test:audit-020-r3-cross` PASS : rotation 1 = 67/1072, rotation 33 = 67/1072, rotation 50 = 67/938. Toutes sur le moteur 0.14.6. Avec les 67/402 de la matrice canonique : **349 trajectoires, 5 133 actions jouées et rejouées** ; preuves de non-mutation, sécurité royale, cohérence d'identité/horloge, journal et sérialisation. Les cooccurrences ordonnées de pouvoirs sont mesurées séparément (326/362/381/358 selon rotation) ; ce ne sont pas autant de combinaisons causalement prouvées. Le contrôle démontré des interactions ciblées figure dans les dossiers des lots.

Paquet local `stage-alpha020-0be1fe8-RKa01p`, outil `0aa8e3ef4ff59610209ab92b17d9b8cf2d5e3c37`, PASS_LOCAL_ONLY (302 Pages = 274 jeu + 28 hors-jeu strictement conservés, 282 serveur, 187 QA, 10 relay). Manifestes et archives vérifiés indépendamment : Pages `324a180385cc8204c5c538ef515a6969f4909259ca444adfae31e0057f9ef02e`, serveur `50c83372067b087e11cdf7227b0cb59d267d6f7d29a7508712c3576697088df6`, archive serveur `fa597a2696ffaf3b256ef03f94dd7ede0fef7ade179ccd3a6355dc7dfe56ab51`, QA `f10ab000eeae7cecd2b253991d9072d7bf2c699bf3fb3a48d232bbeec3b78d3d`, relay `e2de72b66b44fb1de5a154799f8d3649ca3661942b00089d6a54bc56ff8a89ab`. Relais à reconstruire séparément, recette ARM, deux réseaux et drainage total avant feu vert. Pas de publication ni accès production. La 0.19 reste en ligne selon l'état précédent ; aucune modification live effectuée.
