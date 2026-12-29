# Mission A08 — Écran de choix des Warframes : panneaux flottants (Archives & Codex)

Branche : `feature/antigravity-draft-overlays`

## Comportements livrés

### 1. Archives avant duel (détails des pouvoirs en superposition)
- Les 3 capacités d’une archive (`#previewW` / `#previewB`) restent affichées en liste compacte avec leurs **noms et métadonnées visibles en permanence** (`charges · T · CD` / `🔒 Boutique · ...`).
- Le détail d’un pouvoir s’ouvre dans un **panneau flottant (`position: fixed`)** au **survol souris/stylet** ou au **focus clavier**, ancré hors flux sous (ou au-dessus près du bord bas) la liste `.preview-spells` :
  - **Aucune variation de hauteur** de l’archive, **aucun décalage** de l’archive adverse ni des sections suivantes.
  - **Une seule fiche active** à la fois sur l’ensemble de l’écran de choix (Blancs, Noirs et paliers du Codex coordonnés).
  - **Épinglage sans clignotement ni disparition au clic** : les déclencheurs sont des `<button type="button">` dédiés (plus de conflit de bascule native `<details>`), et cliquer une fiche déjà affichée au survol bascule son état `pinned` en place sans jamais repasser `hidden=true` ni relancer d’animation.
  - **Survol robuste** : pont de survol CSS `::before` entre la liste et le panneau, délai de grâce court (130 ms) pour passer du déclencheur au panneau, et un survol accidentel sur une capacité voisine ne vole pas une fiche épinglée.
  - **Accessibilité & tactile** : tap tactile explicite (ouvre/épingle au 1er tap, ferme au 2e), bouton de fermeture `✕` dédié avec restauration du focus, `Échap`, clic extérieur, et fermeture automatique au changement de Warframe, mode ou lancement du duel.
  - **Progression** : les pouvoirs verrouillés conservent leur badge `🔒 Boutique` et leur opacité atténuée sur le déclencheur tout en gardant un panneau flottant pleinement opaque et lisible.

### 2. Palier du Codex (liste flottante par catégorie)
- Le panneau `#tierRoster` conserve son ancrage DOM dans `.roster-overview` et passe en **panneau flottant réservé (`position: fixed`)** via la classe `.a08-tier-overlay`.
- **Aucun déplacement du bouton « Lancer le duel » (`#start`)** ni de `.roster-overview`.
- **Placement lisible avec gestion des bords du viewport** :
  - Préfère s’ouvrir **au-dessus** de `#rosterTiers` sur bureau (laissant `#rosterTiers` et `#start` visibles et cliquables), puis bascule automatiquement **en dessous** près du bord haut.
  - Largeur, position et `max-height` sont bornés dans le viewport (`computeOverlayPlacement`) avec défilement interne de `.tier-frames` tout en gardant l’en-tête et le bouton `✕` accessibles sur petits écrans (390 px / faibles hauteurs).
- **Un seul panneau actif** à la fois (ouvre/ferme en exclusivité avec les fiches de pouvoirs des archives), accessible au survol souris, clavier (`Tab`/`Enter`/`Escape`) et tactile.

## Périmètre des fichiers

- Ajouté : `public/echiquier/draft-overlays.mjs` (calcul pur de placement viewport + contrôleur unifié des overlays archives et paliers du Codex).
- Modifié : `public/echiquier/game.mjs` (intégration du module `draft-overlays.mjs` dans `preview()`, nettoyage à la bascule de mode/boutique/lancement, suppression de l’ancienne gestion inline de `#tierRoster`).
- Modifié : `public/echiquier/game.css` (ajout du bloc CSS dédié `/* === A08: Draft floating overlays (archives & codex tiers) === */`).
- Ajouté : `qa/draft-overlays.test.mjs` (tests unitaires purs de géométrie + automate d’états DOM synthétique + suite E2E Chrome headless complète).
- Non modifiés : `public/echiquier/index.html`, `shop.mjs`, `hud.mjs`, `engine.mjs`, `progression.mjs`, `server/*`, `worker/*`.

## Tests exécutés et état du sandbox

Exécutés avec succès dans le sandbox :
- `node --check public/echiquier/draft-overlays.mjs` — **PASS**
- `node --check public/echiquier/game.mjs` — **PASS**
- `node --check qa/draft-overlays.test.mjs` — **PASS**
- `node qa/draft-overlays.test.mjs --unit-only` — **PASS** (placement viewport + bords/bascule haut-bas/mobile + automate d’états complet : survol, zéro disparition au clic, épinglage, non-détournement d’une fiche épinglée, tactile, clavier/Échap, exclusivité archives/Codex).
- `node qa/engine.test.mjs` — **PASS** (19 cas)
- `node qa/presentation.test.mjs` — **PASS**
- `node qa/progression.test.mjs` — **PASS**

Blocage exact du sandbox pour Chrome headless :
- Commande testée : `node qa/draft-overlays.test.mjs`
- Résultat : la section unitaire réussit (`PASS A08 pure overlay placement geometry`), puis le lancement de Chrome headless échoue avec `Error: CDP not ready` (`C:\Program Files\Google\Chrome\Application\chrome.exe --headless=new ...` retourne immédiatement le code de sortie `1` sans sortie dans le sandbox Windows).
- Aucun contournement n’a été tenté ; la suite E2E Chrome headless complète dans `qa/draft-overlays.test.mjs` est prête pour exécution par le parent hors sandbox :
  ```powershell
  node qa/draft-overlays.test.mjs
  ```

## Note de compatibilité sur `qa/browser.test.mjs`

`qa/browser.test.mjs` n’a pas été modifié afin de respecter strictement le périmètre A08. Ses lignes 50–52 testaient l’ancien comportement multi-ouverture inline des balises `<details>` (`.preview-spell summary` et `document.querySelectorAll('#previewW .preview-spell[open]').length === 2`), qui est remplacé par la règle validée A08 d’une **seule fiche flottante active** déclenchée par `.preview-spell-trigger`. Les assertions sur `#rosterTiers`, `#tierRoster`, `#tierFrames` et `.archive-spell-description` restent quant à elles compatibles.
