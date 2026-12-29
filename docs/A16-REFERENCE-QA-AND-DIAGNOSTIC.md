# A16 — QA de référence indépendante et signalement local volontaire

Base `bba7f10` (Alpha 0.16.7). Aucun changement moteur, règles, codec, profil ou serveur. Aucune donnée de joueur réel.

## Corpus

Les 34 positions sont saisies à la main dans `qa/fixtures/a16-reference-positions.mjs` **avant exécution**. Cette source ne peut pas appeler le moteur : aucun import, génération de coup, replay ou calcul d'état attendu. Chaque cas comporte une FEN fixe, les actions explicites, la décision acceptée/refusée, les champs de résultat attendus, la règle et le raisonnement. Références : règles orthodoxes (géométrie des pièces, sécurité royale, roque, promotion/en passant) et spécifications déclarées dans `docs/ROSTER-0.12.md`, sections Règles système et fiches des Warframes concernées. Les résultats ne sont pas des empreintes golden générées par le moteur.

- R01–R12 : sécurité royale, interposition, roque, promotion, EP classique et épinglé, couture Zephyr uniquement camp actif.
- R13–R24 : pouvoirs Mag, Volt, Excalibur, contraintes de cible/obstacle/charges, passif de Surcharge.
- R25–R30 : bouclier Rhino, glace Frost, Ventre Grendel, Ballon Follie, action gratuite Ember, Inferno.
- R31–R34 : rois seuls, absence de mutation prévisionnelle des dés Koumei, CD en laboratoire, Silence Banshee.

Le runner utilise les vrais `playMove`/`playSpell` uniquement comme système sous test. Il vérifie la décision et les champs attendus indépendamment écrits (identités, cases, camp, tours, charges, grave/hors plateau, terrain, droit EP/roque, état terminal), et l'identité de la sérialisation canonique avant/après un refus. Le filtre d'identifiant permet de reproduire un cas précis. **34/34 PASS, aucun nouveau défaut moteur démontré.** Les positions discriminantes ne certifient ni exhaustivité, ni toutes les interactions de 67 kits, ni équilibre. Certains invariants recoupent les régressions existantes ; ce corpus constitue une spécification manuelle séparée plutôt qu'un oracle généré par le moteur.

```powershell
npm run test:references
node qa/reference-positions.test.mjs R07 R08 R09
```

La suite est aussi incluse dans `npm test`. Un futur FAIL indique l'identifiant, la FEN et le raisonnement de l'oracle ; corriger le moteur dans une branche séparée seulement après confirmation de la règle et reproduction du défaut. Ne pas modifier le résultat attendu pour faire passer artificiellement le test.

## Signalement sans identité

Un bouton « Signalement sans identité (JSON) » est disponible pendant une partie contre le Céphalon (même avant le premier coup) et pour les parties compatibles du journal local. Il télécharge sur action explicite un fichier `echiquier-signalement.json`, reprenant exactement le format de rejeu existant. Les identifiants locaux de match sont remplacés par un UUID frais indépendant à chaque export ; les deux horodatages réels par une date neutre (1970-01-01 UTC). Le fichier ne contient ni compte, pseudo, e-mail, IP, profil/progression, commentaire libre ajouté ni identité originale. Les coups, graines, empreintes, version, états, formations et résultat sont conservés sans recalcul : ils sont nécessaires à une reproduction. Leur combinaison peut identifier une partie si quelqu'un dispose déjà de la même partie ; il ne s'agit pas d'une garantie d'anonymat absolu face à des données auxiliaires. Aucun envoi automatique ni requête réseau, pas de nouveau stockage. Le joueur choisit ensuite à qui transmettre le fichier et décrit le symptôme par lui-même.

La partie reste enregistrée uniquement selon les règles existantes du journal IA. Un refus de coup ne crée pas d'entrée : le joueur peut cependant exporter la position de départ ou le dernier état commis pour signaler le refus. L'export est autorisé même quand la vérification d'une action échoue (ce serait contre-productif de supprimer les preuves d'une anomalie). Les versions incompatibles gardent leur export historique original et vérification désactivée ; pour un signalement sans identité, utiliser le checkout exact de l'ancien moteur. Le PvP et le duel local restent hors collecte et hors export pour ce lot.

Vérifier sur la révision exacte indiquée dans le fichier : `node tools/verify-ai-replay.mjs <echiquier-signalement.json>`. Une vérification verte au même moteur ne prouve pas l'absence de défaut déterministe ; utiliser le corpus et une analyse indépendante en complément.

## Validation

- `npm run test:references` : 34/34.
- `node qa/ai-replay.test.mjs` : PASS, nouveaux tests d'export sans identifiant/date d'origine, ID frais, action anormale conservée, aucun changement local, limites d'accès et rejection PII.
- `node qa/ai-replay-browser.test.mjs` : PASS Chrome headless, profil temporaire, serveur loopback éphémère, activation explicite de l'export à partir de la partie initiale, partie en cours et journal archivé ; capture du Blob sans téléchargement réel ; aucun POST/PUT/DELETE ; absence de débordement à 390 px et non-régression historique.

Guide Modern Web Guidance : contrôles natifs `<button type="button">`, noms visibles et descriptions associées (« Prefer HTML elements and attributes to ARIA »), message de confirmation local dans les zones de statut déjà présentes (les actions ponctuelles « run once and have no on/off state »). Aucun widget ni dépendance ajoutés.
