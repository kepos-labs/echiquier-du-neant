# Mission A07 — Boutique : fiche Warframe en superposition sans reflow

Branche dédiée : `feature/antigravity-shop-overlay` (base `0.16.5`, aucun push, aucun déploiement, aucun accès réseau).

## 1. Problème observé

Dans la boutique (`#shopCards`), chaque carte `.shop-card` utilisait un `<details class="shop-detail">` en flux normal à l'intérieur d'une grille CSS (`grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr))`).
Lorsqu'une fiche de pouvoirs était ouverte (par exemple **Mag**), la hauteur de la carte augmentait fortement, ce qui :
- étirait toute la ligne de la grille CSS et créait un grand vide vertical dans les cartes voisines (**Volt**, **Excalibur**),
- décalait verticalement toutes les lignes situées en dessous.

## 2. Solution implémentée

Implémentation sobre et native, alignée sur les conventions déjà présentes dans le projet (cf. divulgation des paliers `.tier-trigger` / `aria-expanded` / `aria-controls` et thème Orokin) :

- **`public/echiquier/shop.mjs`** :
  - Remplacement de `<details class="shop-detail">` par un déclencheur `<button type="button" class="shop-detail-trigger" aria-expanded aria-controls>` et un panneau flottant `<div class="shop-detail-panel" role="region" hidden>` contenant un en-tête fixe avec bouton de fermeture accessible (`×`, `aria-label="Fermer la fiche de <Nom>"`) et un corps scrollable (`.shop-detail-body`) regroupant le passif et les trois pouvoirs.
  - **Une seule fiche active** : état module centralisé (`activeCard`, `activeMode`, `dismissedHoverId`, `lastTouchAt`). L'ouverture d'une carte ferme immédiatement toute carte précédente, sans reconstruire la grille `#shopCards` (aucun clignotement ni recréation de nœuds DOM).
  - **Survol desktop souris** : `pointerenter` / `pointerleave` filtrés strictement sur `pointerType === 'mouse'` (avec garde anti-événements synthétiques après un contact tactile). Survoler une carte A puis une carte B replie A et déplie B.
  - **Tactile / mobile** : tap explicite uniquement sur `.shop-detail-trigger` (aucune ouverture sur `pointerenter` tactile ni sur un tap ailleurs sur la carte). Tap extérieur ou deuxième tap sur le déclencheur ou sur `×` referme la fiche.
  - **Clavier & accessibilité** : focus sur `.shop-detail-trigger` ouvre la fiche (`focus`), `Entrée`/`Espace` l'épingle (`pinned`), `Escape` la ferme (sans interférer quand `#shop` est masqué), le bouton `×` ferme et rend le focus au déclencheur sans réouverture intempestive.
  - **Sécurité bord bas / viewport étroit** (`positionPanel`) : calcul de l'espace disponible sous et au-dessus de la carte à l'ouverture, au `scroll` et au `resize` :
    - `data-placement="bottom"` par défaut (se déplie sous la carte, au-dessus de la ligne inférieure, laissant le bouton `.shop-buy` de la carte active totalement découvert et cliquable),
    - `data-placement="top"` si l'espace inférieur est insuffisant et l'espace supérieur meilleur (ex. dernière ligne en bord bas),
    - `data-placement="sheet"` en secours fixe dans le viewport si la hauteur utile des deux côtés est trop faible,
    - hauteur bornée via `--shop-overlay-max-h` + `overflow-y: auto; overscroll-behavior: contain` avec en-tête/bouton `×` toujours visibles.
  - **Filtres, fermeture boutique & achats** : `drawShop()` et `#closeShop` nettoient l'état d'overlay (`closeDetail()`). La logique de progression, de solde, de contrats et d'achat (`progression.mjs`, `profileTransaction`, `purchase`) reste strictement inchangée.

- **`public/echiquier/game.css`** :
  - Ajout d'un bloc dédié `/* A07: Shop card non-reflow contextual detail overlay. */` en fin de feuille :
    - `.shop-card { position: relative; z-index: 0 }` et élévation `.shop-card.is-detail-open { z-index: 15 }` (en conservant la bordure gauche `var(--frame)` et la palette Orokin),
    - `.shop-detail-panel` en `position: absolute; left: -3px; right: -1px; top: 100%` (alignement exact sur les bords de la carte, zéro reflow et zéro débordement horizontal), variantes `top` et `sheet`,
    - cibles tactiles ≥ 40 px sous `760px`, focus visible net sur `×` sans rognage, transition d'opacité respectant `prefers-reduced-motion`.

- **Invalidation de cache minimale** :
  - `public/echiquier/game.mjs` : `./shop.mjs?v=16.5-shop-overlay1` (ligne d'import boutique uniquement).
  - `public/echiquier/index.html` : `./game.css?v=16.5-shop-overlay1` et `./game.mjs?v=16.5-shop-overlay1` (aucune autre modification, version `0.16.5` conservée).

- **Tests géométriques & interactions** :
  - `qa/shop-overlay.test.mjs` : suite Chrome headless (port éphémère `127.0.0.1:0`, `--headless=new`, `windowsHide: true`, aucune fenêtre visible) vérifiant :
    1. conservation des rectangles (`top`, `left`, `width`, `height`, `buyTop`) de Mag, Volt, Excalibur et ligne 2 avant/pendant ouverture,
    2. survol desktop Mag → Volt (une seule fiche active, mêmes nœuds DOM sans recréation de grille, fermeture sur `pointerleave`),
    3. achat `[data-purchase="mag:2"]` par clic réel aux coordonnées du bouton pendant l'ouverture de la fiche (solde `500 → 440`, `kits.mag === 2`, persistance `localStorage`),
    4. clavier (`focus`, `Enter` pour épingler, `Escape`, bouton `×` avec retour de focus),
    5. bord bas de viewport `1280×720` sur la dernière carte (panneau et `×` dans le viewport),
    6. mobile/tactile `390×844` (aucune ouverture sur `pointerenter` tactile ni tap hors déclencheur, tap explicite sans reflow ni débordement horizontal `scrollWidth <= innerWidth`, bascule Mag → Volt → fermeture),
    7. filtres palier / recherche / « Mes Warframes » et fermeture/réouverture de la boutique.

## 3. Vérifications exécutées et blocage sandbox

### Exécuté avec succès dans le sandbox
- `node --check public/echiquier/shop.mjs` / `game.mjs` / `qa/shop-overlay.test.mjs` : OK.
- `node qa/progression.test.mjs` : **PASS** (économie, verrouillage kits, contrats, sauvegarde).
- `node qa/site-private-entry.test.mjs` : **PASS**.
- Harnais de vérification DOM pur Node (10 scénarios : survol Mag → Volt → `pointerleave`, focus + `Enter` + `Escape`, bouton `×` + retour focus, placement `bottom` / `top` / `sheet`, garde tactile + tap explicite + tap extérieur, achat pendant ouverture, filtres et fermeture boutique) : **PASS**.
- `npm test` (suite unitaire complète du dépôt, 24 fichiers de test) : **PASS** (code 0, 57 s).

### Blocage exact Chrome headless dans le sandbox
- Dans le sandbox standard Windows, le binaire `C:\Program Files\Google\Chrome\Application\chrome.exe` répond à `--version` (`Google Chrome 159.0.8154.113`), mais le lancement en mode `--headless=new --remote-debugging-port=0` échoue immédiatement avec le code de sortie `2147483651` (`0x80000003` / `STATUS_BREAKPOINT` lors de l'initialisation interne du sandbox Chrome dans le conteneur restreint), produisant `Error: CDP not ready`.
- La demande d'exécution hors sandbox (`node qa/shop-overlay.test.mjs`) a été refusée par la politique de permission ; conformément aux règles de mission, aucun contournement n'a été tenté et la commande n'a pas été relancée.
- Commande prête pour validation indépendante hors sandbox :
  ```powershell
  node qa/shop-overlay.test.mjs
  # Option captures PNG dans qa/ :
  $env:A07_SCREENSHOTS='1'; node qa/shop-overlay.test.mjs
  ```

### État Git
- Branche : `feature/antigravity-shop-overlay` (aucun push, aucun accès réseau).
- Écriture dans `.git/index.lock` refusée par le sandbox (`Permission denied`) ; le diff complet et les fichiers créés sont laissés propres dans le worktree pour commit local hors sandbox (`AGENTS.md` inchangé/non suivi).
