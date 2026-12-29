# Mission A14 — Codex avant duel : fiches complètes des Warframes en superposition

Branche : `feature/antigravity-codex-frame-cards` · Alpha `0.16.6`

## Comportements livrés

### 1. Fiche complète Warframe dans la liste flottante du palier (`#tierRoster`)
- Chaque entrée de `#tierFrames` conserve son `<li class="tier-frame">` et expose un déclencheur natif `<button type="button" class="tier-frame-trigger" data-frame="…" aria-expanded="false" aria-controls="codexFrameCard">`.
- Le survol souris/stylet, le focus clavier ou le tap tactile ouvre une **unique fiche flottante Orokin** (`#codexFrameCard`, `position: fixed`, hors flux) présentant exclusivement les données existantes de `FRAMES`, `FORMATIONS`, `FRAME_TIERS`, `anomalyFlags`, `FORMATION_NOTES` et `powerMeta` :
  - **En-tête Orokin fixe** : index `◆ ARCHIVE CODEX // P1..P5`, sigle, nom, rôle et palier (`role · Palier X · …`), badge `Épinglée` si épinglée, bouton de fermeture accessible `✕` (avec mention `← Liste` sur écran étroit / mode superposition).
  - **Corps défilable (`overflow-y: auto; overscroll-behavior: contain`)** :
    - badge `ANOMALIE · …` si la Warframe porte des drapeaux d’anomalie ;
    - `01 // PASSIF` : texte exact `FRAMES[id].desc` ;
    - `02 // FORMATION` : rendu visuel exact des 8 cases issu de `FORMATIONS[id]` (incluant `◈` Wukong, `☀` Sirius & Orion, cases vides `·`) + note de formation existante si applicable ;
    - `03 // CAPACITÉS` : les 3 véritables capacités (`name`, `en`, `powerMeta` charges / tour de déblocage `T` / `CD` / `Ultime` / `Sans CD`, et `desc`).
- **Lecture seule stricte** : aucune action de sélection, déverrouillage ou achat ; `#whiteFrame`, `#blackFrame`, le profil local et le duel ne sont jamais modifiés. Les **67 Warframes** restent consultables dans le Codex y compris en mode **Progression** ou lorsque **Autoriser les Anomalies** est décoché.

### 2. Ergonomie souris, clavier, tactile & placement viewport
- **Souris & pont de survol** :
  - Passage direct d’une Warframe à une autre (ex. `Mag → Volt → Excalibur`) met à jour la fiche en place sans repasser `hidden=true` (zéro flash).
  - Pont CSS `::before` entre `#tierRoster` et `#codexFrameCard` + délai de grâce court (200 ms) permettant de déplacer la souris du nom de la Warframe vers le panneau pour lire ou défiler sans effondrer la liste du palier.
  - Clic sur une fiche déjà survolée l’épingle en place (ainsi que le palier) sans clignotement ; un 2e clic referme uniquement la fiche.
- **Changement de palier & exclusivité** : changer de palier, ouvrir une fiche de pouvoir d’archive, changer de mode ou lancer le duel ferme immédiatement la fiche active.
- **Clavier & accessibilité (Modern Web Guidance `hovercard` / `viewport-aware-dropdowns`)** :
  - `aria-expanded` synchronisé sur les déclencheurs, aucun `aria-haspopup` ni `role="menu"`, aucune région `aria-live`.
  - Le simple survol ou focus du déclencheur ne déplace jamais le focus clavier (pas de piège focus).
  - `Échap` en deux temps : le 1er ferme uniquement `#codexFrameCard` (avec restauration du focus sur le déclencheur de la Warframe si le focus était dans la fiche, sans réouverture) tout en gardant `#tierRoster` ouvert ; le 2e ferme `#tierRoster` et rend le focus au déclencheur du palier.
  - Respect de `@media (prefers-reduced-motion: reduce)` et `@media (forced-colors: active)`.
  - Aucune dépendance externe, aucun CDN ni recours exclusif à `interestfor` / CSS Anchor Positioning (compatibilité multi-navigateurs assurée via `computeCodexCardPlacement`).
- **Placement adaptatif (`computeCodexCardPlacement`) & zéro reflow** :
  - Préfère **à côté** (`right` / `left`) de `#tierRoster` lorsque l’espace latéral est suffisant (écrans larges), sinon **au-dessus** ou **au-dessous** selon l’espace disponible sans couvrir `#tierRoster`, avec alignement horizontal sur la Warframe survolée et hauteur bornée dans le viewport.
  - En viewport très bas ou sur écran étroit (`<= 580 px`), utilise un panneau lisible borné au viewport (ou repli `overlay` centré si haut et bas sont trop serrés) avec défilement interne et retour explicite `← Liste ✕` vers la liste du palier.
  - Zéro reflow et zéro déplacement de `#previewW`, `#previewB`, `.roster-overview` ou `#start`.

## Périmètre des fichiers

- Modifié : `public/echiquier/draft-overlays.mjs` (placement pur `computeCodexCardPlacement`, helpers partagés `FORMATION_NOTES`, `formatPowerMeta`, `renderFormationSquares`, `formatAnomalyTag`, déclencheurs de Warframes dans `#tierFrames`, gestion complète de `#codexFrameCard` et `Échap` en deux temps).
- Modifié : `public/echiquier/game.mjs` (passage de `formations: FORMATIONS`, `anomalyFlags`, `powerMeta` à `createDraftOverlays` — 1 ligne).
- Modifié : `public/echiquier/game.css` (bloc dédié `/* === A14: Codex Warframe floating archive card === */`).
- Ajouté : `qa/codex-frame-cards.test.mjs` (tests purs de placement, vérification synthétique exhaustive des 67 fiches + automate d’états, et suite E2E Chrome headless complète).
- Ajouté : `docs/ANTIGRAVITY-A14-CODEX-FRAME-CARDS.md` (ce rapport).
- Non modifiés : `public/echiquier/index.html`, `engine.mjs`, `hud.mjs`, `shop.mjs`, `progression.mjs`, `server/*`, `worker/*`.

## Tests exécutés et état du sandbox

Exécutés avec succès dans le sandbox :
- `node --check public/echiquier/draft-overlays.mjs` — **PASS**
- `node --check public/echiquier/game.mjs` — **PASS**
- `node --check qa/codex-frame-cards.test.mjs` — **PASS**
- `node qa/codex-frame-cards.test.mjs --unit-only` — **PASS** (placement pur large/desktop/viewport bas/très bas/mobile + vérification exacte des **67 Warframes** et de leurs 201 capacités/formations/anomalies + automate d’états : survol `Mag → Volt → Excalibur` sans flash, pont nom→panneau, épinglage sans flash, changement de palier, clavier + `Échap` en 2 temps, tactile mobile).
- `node qa/draft-overlays.test.mjs --unit-only` — **PASS** (non-régression A08).
- `node qa/engine.test.mjs` — **PASS** (19 cas).
- `node qa/presentation.test.mjs` — **PASS**.
- `node qa/progression.test.mjs` — **PASS**.

Blocage exact du sandbox pour Chrome headless :
- Commande testée : `node qa/codex-frame-cards.test.mjs`
- Résultat : les vérifications unitaires et DOM synthétique réussissent (`PASS A14 pure codex card placement geometry` et `PASS A14 synthetic-DOM: all 67 Warframes exact + hover/bridge/pin/Escape/touch/tier-switch`), puis le démarrage de Chrome headless échoue dans le sandbox Windows avec `Error: CDP not ready` (ligne 479 de `qa/codex-frame-cards.test.mjs`).
- Aucun contournement n’a été tenté. Les suites Chrome headless prêtes pour exécution par le parent hors sandbox :
  ```powershell
  node qa/codex-frame-cards.test.mjs
  node qa/draft-overlays.test.mjs
  ```
