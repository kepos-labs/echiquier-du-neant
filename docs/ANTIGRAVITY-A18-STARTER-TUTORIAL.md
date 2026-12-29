# Mission A18 — Tutoriel interactif court : Mag, Volt et Excalibur

Branche : `feature/a18-antigravity-starter-tutorial` (depuis `bba7f10`) · Travail local uniquement.

## Comportements livrés

### 1. Parcours solo / Découverte uniquement (zéro progression, zéro réseau)
- Bandeau d’entrée dédié `#tutorialEntry` dans `#setup` permettant de lancer le parcours complet (`#openTutorial`) ou d’ouvrir directement **Mag**, **Volt** ou **Excalibur**.
- **Strictement réservé au mode Découverte / solo** :
  - En mode **Progression**, les boutons de lancement sont désactivés avec message explicite (`#tutorialEntryHint`), et `startLesson()` refuse toute exécution.
  - Aucune écriture dans `localStorage` (`echiquier-du-neant.profile.v1` et `echiquier-du-neant.ai-replay.v1` restent intacts).
  - Aucun appel à `cpuChoice`, aucune session `aiReplay`, aucune touche au Conclave, au moteur, à la progression ou à la preview tactique.
  - Zéro dépendance externe, zéro télémétrie, zéro requête réseau.

### 2. Explication des pouvoirs, délais (`T`) et temps de recharge (`CD`) + exercices vérifiés par `engine.mjs`
Chaque starter dispose d’un mémo repliable (`#tutorialMemo`) généré dynamiquement depuis `FRAMES` (passif, `T`, `CD`, charges et état temps réel) et d’un exercice concret en 2 étapes vérifié exclusivement via les API existantes (`newGame`, `playMove`, `playSpell`, `normalMoves`, `spellActions`, `info`, `isCheck`, `stunnedAt`) :

1. **Mag · Contrôle** (`rapid: false`, FEN `4k3/p2p4/8/2P1P3/8/8/3P4/4K3 w - - 0 1`)
   - *Étape 1* : constate **Attraction** verrouillée (`Disponible T2`), joue un coup classique (`d2→d3` ou `d2→d4`), réponse noire déterministe `a7→a6` → passage au Tour 2 et déblocage réel dans le HUD.
   - *Étape 2* : lance **Attraction** (`d7→d5`), vérifie `2/3` charges, recharge **CD 3**, et blocage effectif de l’avance `d5→d4` par le passif **Polarité** (`c5`/`e5`).
2. **Volt · Mobilité** (`rapid: false`, FEN `4k3/p7/8/4q3/8/8/P2P4/R3K3 w Q - 0 1`)
   - *Étape 1* : Roi blanc `e1` en échec par `Qe5` ; utilise **Vitesse** (disponible dès **T1**, pendant que *Bouclier* attend **T5** et *Décharge* **T10**) sur `d2→e3` ou `d2→e4` pour parer l’échec → passage à `2/3` charges et **CD 3**, réponse noire `e5→h5`.
   - *Étape 2* : pendant **CD 3**, utilise le passif **Surcharge** pour faire traverser le pion allié `a2` à la Tour `a1` sans capture (`a1→a3..a6`) et vérifie la diminution de la recharge vers **CD 2**.
3. **Excalibur · Offensive** (`rapid: true` avec explication explicite du mode *Test rapide* levant `T2/T5/T12` tout en conservant charges et `CD`, FEN `4k3/p7/3r4/8/3N4/8/3P4/4K3 w - - 0 1`)
   - *Étape 1* : immobilise la Tour noire menaçante `d6` avec **Aveuglement radial** (`d4→d6`) → vérifie `stunnedAt(g, 'd6') === true`, `normalMoves(g, 'd6').length === 0`, `1/2` charges et **CD 4**, réponse noire `a7→a6`.
   - *Étape 2* : élimine `d6` à distance sans déplacer le Cavalier avec l’Ultime **Lame exaltée** (`d4→d6`) → vérifie `0/1` (`Épuisé`) et diminution du CD d’**Aveuglement radial** à **CD 3**.

### 3. Contrôles simples : rejouer, réinitialiser, quitter
- **Réinitialiser l’étape** (`#tutorialResetStep`) : rejoue proprement l’historique validé de la leçon depuis `createTutorialGame` (mis en avant automatiquement si un coup légal hors objectif est joué).
- **Rejouer** (`#tutorialReplay`) : relance la Warframe courante depuis l’étape 1/2.
- **Tout réinitialiser** (`#tutorialResetAll`) : remet à zéro les validations de session (en mémoire uniquement) et redémarre depuis Mag.
- **Quitter** (`#tutorialExit` ou `#restart`) : sort immédiatement sans boîte modale de perte de duel, masque `#tutorialBar`, retire `body.tutorial-active` et rend le focus clavier à `#openTutorial`.
- **Navigation directe** : onglets `Mag / Volt / Excalibur` (`[data-tutorial-switch]`) et bouton `#tutorialNext` vers la prochaine Warframe non terminée.

## Périmètre des fichiers

- Ajouté : `public/echiquier/tutorial.mjs` (catalogue des 3 leçons, vérification par règles existantes, contrôleur UI dédié).
- Modifié : `public/echiquier/index.html` (`#tutorialEntry` dans `#setup` et `#tutorialBar` masqué par défaut dans `#game`).
- Modifié : `public/echiquier/game.mjs` (petites attaches : instanciation contrôleur, verrou d’entrée temporaire, hook `afterAction`, `syncTrack`, `back`, libellé cible tutoriel).
- Modifié : `public/echiquier/game.css` (bloc dédié `/* === A18: Starter interactive tutorial === */`, responsive mobile 390 px, `pointer: coarse`, `forced-colors`).
- Ajouté : `qa/tutorial.test.mjs` (tests unitaires règles réelles + contrat HTML + DOM synthétique + recette E2E Chrome headless complète).
- Ajouté : `docs/ANTIGRAVITY-A18-STARTER-TUTORIAL.md` (ce rapport).
- Non modifiés : `engine.mjs`, `terrain.mjs`, `chess.mjs`, `progression.mjs`, `shop.mjs`, `hud.mjs`, `presentation.mjs`, `ai-replay*.mjs`, `server/*`, `worker/*`, `package.json`.

## Tests exécutés et limites constatées

Exécutés avec succès dans le sandbox :
- `node --check public/echiquier/tutorial.mjs` — **PASS**
- `node --check public/echiquier/game.mjs` — **PASS**
- `node --check qa/tutorial.test.mjs` — **PASS**
- `node qa/tutorial.test.mjs --unit-only` — **PASS** (métadonnées `FRAMES`, 3 exercices complets vérifiés par `engine.mjs`, coups hors objectif + reset étape, contrat DOM `index.html`, contrôleur DOM synthétique complet).
- `node qa/engine.test.mjs` — **PASS** (19 cas).
- `node qa/progression.test.mjs` — **PASS**.
- `node qa/presentation.test.mjs` — **PASS**.
- `node qa/ai-replay.test.mjs` — **PASS**.
- `node qa/site-private-entry.test.mjs` — **PASS**.
- `node qa/engine-invariants.test.mjs` — **PASS**.
- `node qa/impact-events.test.mjs` — **PASS**.
- `node qa/codex-frame-cards.test.mjs --unit-only` — **PASS**.
- `node qa/draft-overlays.test.mjs --unit-only` — **PASS**.

Limites / blocages constatés :
- **Skill `modern-web-guidance`** : non installée dans la liste des skills de cet environnement ; les bonnes pratiques web modernes (HTML sémantique natif, focus clavier préservé, `aria-live="polite"`, cibles tactiles `>= 42px`, responsive mobile sans débordement horizontal, `prefers-reduced-motion`, `forced-colors`, zéro dépendance) ont été appliquées directement.
- **Chrome headless dans le sandbox Windows** : l’exécution de `node qa/tutorial.test.mjs` (mode complet avec CDP) échoue dans le sandbox sur `Error: CDP not ready` (ligne 354 de `qa/tutorial.test.mjs`, même restriction que pour A14). Aucun contournement n’a été tenté ; la recette headless complète est prête à être exécutée hors sandbox :
  ```powershell
  node qa/tutorial.test.mjs
  ```
- **Persistance volontairement absente** : les coches `✓` des 3 starters vivent uniquement en mémoire pour la session afin de garantir zéro écriture `localStorage` et zéro interaction avec le profil de progression.
