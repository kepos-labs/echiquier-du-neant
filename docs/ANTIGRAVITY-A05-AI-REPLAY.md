# Mission A05 — Journal local de rejeu IA et vérificateur pur

Branche dédiée : `feature/antigravity-ai-replay`.
Périmètre : enregistrement **strictement local** des matchs contre le Céphalon (Découverte et Progression), outil de vérification pure par rejeu déterministe, export JSON manuel et suppression locale.

Aucun fichier de `server/`, proxy, réseau, administration ou configuration Cloudflare n’est modifié. Aucune règle du jeu (`engine.mjs`, `chess.mjs`, `terrain.mjs`, `wave*.mjs`, `match-end.mjs`) ni le profil de progression (`progression.mjs`, `shop.mjs`, clé `echiquier-du-neant.profile.v1`) ne sont altérés.

---

## 1. Périmètre, exclusions et confidentialité

| Aspect | Choix implémenté |
|---|---|
| Matchs enregistrés | Uniquement `mode === 'cpu'` (Céphalon), sur les parcours **Découverte** et **Progression**. |
| Matchs exclus | **Duel local** (`mode === 'local'`) et **PvP / duels privés** (`server/`, `duels-prives/`). `createAiReplaySession` renvoie `null`, le store refuse `mode !== 'cpu'`, et le vérificateur rejette avec `NON_AI_MATCH`. |
| Collecte réseau / télémétrie | **Zéro.** Aucun appel `fetch`, `WebSocket`, `XMLHttpRequest`, `sendBeacon` ou `EventSource`. L’export JSON crée un `Blob` local téléchargé manuellement par l’utilisateur. |
| Identité / profil | Aucun compte, IP, email, fingerprint, ni champ de profil (`balance`, `ledger`, `contracts`, `purchases`). L’identifiant local `matchId` est un UUID aléatoire indépendant de l’identifiant du registre de progression (`progressMatch.id`). |
| Pseudonyme local | **Option conservatrice : non implémenté.** Un pseudonyme n’apporte aucune valeur technique au rejeu local contre le Céphalon et ajouterait une surface d’identité superflue dans les exports. |
| Horodatage | UTC ISO-8601 (`...Z`) uniquement, afin d’éviter d’exposer un fuseau horaire local. |
| Garde-fou vie privée | `findForbiddenPrivacyKey` vérifie et rejette tout champ interdit (`PRIVACY_FIELD_FORBIDDEN`) dans le store, l’export et le vérificateur. |

---

## 2. Architecture et fichiers ajoutés / modifiés

### Nouveaux modules (Node natif + ESM navigateur, zéro dépendance)
- `public/echiquier/ai-replay-verifier.mjs` : vérificateur pur (sans DOM, sans stockage, sans réseau), SHA-256 synchrone FIPS 180-4 (`sha256Hex`), empreinte canonique (`canonicalStateHash`, identique octet pour octet à `stateDigest` de `match-codec.mjs`), `verifyAiReplay`, `verifyAiReplayBundle`.
- `public/echiquier/ai-replay.mjs` : session d’enregistrement IA (`createAiReplaySession`) et stockage local borné/robuste (`createAiReplayStore`) sur la clé dédiée `echiquier-du-neant.ai-replay.v1`, plus export JSON manuel (`exportMatchJson`, `exportAllJson`).
- `public/echiquier/ai-replay-ui.mjs` : interface minimale locale (panneau dépliable sur l’écran de préparation + barre discrète en partie IA) pour lister, vérifier, exporter en JSON et supprimer un match ou tout le journal.
- `tools/verify-ai-replay.mjs` : utilitaire CLI Node natif pour Kêpos (`node tools/verify-ai-replay.mjs <fichier.json>`), acceptant un match unique ou un bundle exporté.
- `qa/ai-replay.test.mjs` : suite de tests de régression complète.

### Intégration minimale existante
- `public/echiquier/game.mjs` : enveloppement `commitMove` / `commitSpell` enregistrant **uniquement** les actions ayant retourné `true`, création de session IA au démarrage, marquage `finished` / `abandoned` / `interrupted` (y compris sur `pagehide`), et rétablissement en `in_progress` sur `pageshow` lorsque `event.persisted === true` (restauration bfcache).
- `public/echiquier/index.html` & `public/echiquier/game.css` : panneau `<details id="aiReplayPanel">` sur `#setup` et barre `#aiReplayBar` (masquée hors mode IA) sous `.hud-settings`.
- `package.json` : ajout des scripts `test:ai-replay`, `test:ai-replay-browser` et intégration de `qa/ai-replay.test.mjs` à `npm test`.

---

## 3. Format du journal local et rétention bornée

Clé `localStorage` dédiée : `echiquier-du-neant.ai-replay.v1`.

### Enveloppe de match (`echiquier.ai-replay.match`, version `1`)
- Métadonnées versionnées : `schema`, `schemaVersion: 1`, `engineVersion: "0.14.0"`, `codecVersion: 1`, `matchId`, `mode: "cpu"`, `track: "discovery" | "progression"`, `status: "in_progress" | "interrupted" | "finished" | "abandoned"`, `startedAt`, `updatedAt`.
- `initial` (état initial déterministe) : `frames: { w, b }`, `rapid`, `kitLevels: { w, b }`, `rngSeed`, `fen`, `customFen`, `stateHash`.
- `actions[]` (uniquement les actions **réellement commises**, jamais les survols, prévisualisations ou coups refusés) :
  - `seq` (1-based), `seat` (`"w" | "b"`), `actor` (`"human" | "cpu"`),
  - `intent` (`{ kind: "move", from, to, promotion? }` ou `{ kind: "spell", spellId, from, to }`),
  - `bonus`, `ply`, `turns: { w, b }`, `fen`, `rollIndex`, `dice?` (Koumei), `decree?` (Koumei), `stateHash` (SHA-256 de `encodeCanonical(game)`).
- `result` :
  - `null` pour `in_progress` / `interrupted`,
  - `{ kind: "engine", type, winner?, reason }` pour une fin moteur (mat, pat, rois seuls, 50 coups, triple répétition),
  - `{ kind: "draw_agreed", type: "draw", reason: "Accord mutuel" }` pour une nulle acceptée par le Céphalon,
  - `{ kind: "abandon", type: "win", winner: "b", resignedBy: "w", reason: "Abandon" }` pour un abandon volontaire.

### Rétention bornée, validation stricte et robustesse stockage
- Limites par défaut : **20 matchs** (`DEFAULT_MAX_MATCHES = 20`) et **512 Kio** UTF-8 (`DEFAULT_MAX_BYTES = 524288`).
- Éviction FIFO automatique des matchs les plus anciens lorsque le nombre de matchs ou la limite d’octets est dépassée.
- En cas d’erreur d’écriture navigateur (`QuotaExceededError`), le store évince progressivement les anciens matchs pour tenter de sauvegarder le match courant ; si le match seul ne tient pas, il renvoie une erreur propre sans planter la partie ni corrompre les matchs précédents.
- **Validation stricte de l’enveloppe et de chaque entrée** : `validateStoreEnvelope` rejette aussi bien le JSON invalide qu’une enveloppe JSON valide contenant des entrées malformées (ex. `matches: [null]`, `{}` ou match non-`cpu`, doublon de `matchId`, champ privé interdit, `initial` manquant ou `actions` corrompu) avec le code `AI_REPLAY_CORRUPT`.
- **Dégradation non intrusive et sans effacement silencieux** : si le journal stocké est corrompu ou illisible, les données brutes de `localStorage` sont laissées intactes (aucun écrasement silencieux), `ai-replay-ui.mjs` protège son rendu (`try/catch`) pour ne jamais bloquer le démarrage du jeu ni aucun duel local ou IA, et le bouton « Tout supprimer » permet à l’utilisateur une réinitialisation explicite du seul journal IA.
- **Cycle de vie `pagehide` / `pageshow` (bfcache)** : `pagehide` marque une partie IA en cours (avec ≥ 1 action) comme `interrupted` afin que la partie reste correctement classée si l’onglet est fermé ou si le bfcache est évincé silencieusement par le navigateur ; si la page est ensuite restaurée depuis le bfcache (`pageshow` avec `event.persisted === true`) alors que le match est encore actif, `resumeInterrupted()` rétablit le statut `in_progress` et met à jour l’interface (et `recordCommittedAction` bascule également `interrupted` → `in_progress` / `finished` par défense en profondeur). Les matchs déjà `finished` ou `abandoned` restent immuables.
- Une partie lancée puis quittée avec **0 action** (sans abandon explicite) n’est pas persistée afin de ne pas consommer inutilement la fenêtre de 20 matchs.

---

## 4. Vérificateur pur : détection de divergence vs preuve indépendante

### Contrôles effectués par `verifyAiReplay(match)`
1. Schéma strict, versions (`schemaVersion`, `engineVersion`, `codecVersion`), absence de clés privées/profil interdites (`PRIVACY_FIELD_FORBIDDEN`), et mode strictement égal à `"cpu"` (`NON_AI_MATCH`).
2. Reconstruction déterministe de l’état initial via `newGame(...)` et comparaison de `fen` + `stateHash` (`INITIAL_STATE_MISMATCH`).
3. Rejeu strict de chaque action `i` (`actionIndex: i`, `seq: i + 1`) :
   - Vérification de la séquence (`INVALID_SEQ`),
   - Position non déjà terminale (`TERMINAL_BEFORE_END`),
   - Camp au trait (`WRONG_SEAT`) et acteur (`WRONG_ACTOR`),
   - Forme exacte de l’intention (`INVALID_INTENT`),
   - Présence dans les intentions légales du moteur avant commit (`normalMoves` avec correspondance exacte de `promotion`, ou `spellActions`) (`ILLEGAL_ACTION`),
   - Exécution dans le moteur et vérification de tous les champs de transition (`bonus`, `ply`, `turns`, `fen`, `rollIndex`, `dice`, `decree`) (`TRANSITION_MISMATCH`),
   - Vérification de l’empreinte canonique complète `stateHash` (qui couvre terrain, `fx`, `offboard`, `frozen`, `slots`, `team`, `seen`) (`STATE_HASH_MISMATCH`).
4. Vérification de l’état terminal : correspondance exacte avec `outcome(state)` pour `kind: "engine"`, vérification de `cpuAcceptsDraw(state) === true` pour `kind: "draw_agreed"` (`DRAW_POLICY_MISMATCH`), et absence de résultat moteur pour `abandoned` / `interrupted` / `in_progress` (`TERMINAL_STATE_MISMATCH`).

### Distinction importante (`verificationScope: "same-engine-replay"`)
- **Ce que le vérificateur établit (détection de divergence)** : il prouve que la suite d’actions enregistrée est strictement légale et reproductible sans divergence dans **cette révision du même moteur (`0.14.0`)**, et détecte toute corruption, altération d’état, coup illégal, désynchronisation de bonus/tours ou fausse revendication de résultat avec l’index exact du coup fautif.
- **Ce qu’il n’établit pas (preuve indépendante / anti-triche)** : exécutant le même moteur `engine.mjs`, il ne prouve pas indépendamment l’absence d’un bogue dans les règles du moteur lui-même (un bogue déterministe se reproduirait à l’identique). De plus, s’agissant d’un journal local modifiable par l’utilisateur, il ne constitue pas une attestation cryptographique anti-triche ni une preuve d’authenticité d’une partie jouée en direct.

### Utilisation CLI (pour Kêpos)
```bash
node tools/verify-ai-replay.mjs chemin/vers/echiquier-ai-replay.json
```
Retourne le code de sortie `0` si aucune divergence n’est détectée, `1` en cas d’anomalie (avec `code`, `actionIndex`, `seq` et détails en JSON), `2` en cas d’erreur d’argument ou de fichier illisible.

---

## 5. Actions spéciales, Koumei et limites documentées

- **Pouvoirs spéciaux, ancres et bonus** : entièrement journalisés et rejoués sans modifier `engine.mjs`. Les variantes (`mode:*`), résurrections (`grave:*`), Ventre de Grendel (`belly:*`), actions globales (`global`), ciblage multi-étapes, actions gratuites/bonus (`fireball` bonus d’Ember, `orbmove`, `anchorRecall`, `willoRecall`, `balloonPop`, `thornstep`), promotions explicites (dont Mutation rang 6 de Nidus `'n'`/`'p'`) et coutures topologiques (Zephyr) passent par le même contrat d’intentions vérifié.
- **Koumei** : journalisée et rejouée de manière déterministe **en local** sans modifier le moteur grâce à `initial.rngSeed` et au compteur `rollIndex` (`dice` et `decree` vérifiés coup par coup). **Limite connue** : la graine 32 bits reste visible dans le stockage et l’export local (comme le HUD Découverte l’affiche déjà) ; ce mécanisme ne répond donc pas aux exigences cryptographiques d’un PvP adversarial (cf. `docs/ALPHA-15A-CODEC.md`), mais suffit pour un journal solo local contre le Céphalon.
- **Multi-onglets** : comme pour la progression locale, deux onglets jouant simultanément contre le Céphalon partagent `localStorage` sans verrou distribué ; utiliser un seul onglet actif évite toute course d’écriture.
- **Rejeu visuel pas-à-pas** : non inclus dans ce plus petit incrément utilisable (le lot livre l’enregistrement local borné, la vérification pure, la suppression locale et l’export JSON manuel).

---

## 6. Validation

- **Phase rouge → verte (`qa/ai-replay.test.mjs`)** :
  - Lot initial : échec `ERR_MODULE_NOT_FOUND` avant implémentation, puis passage au vert (groupes 1 à 8).
  - Contre-revue (groupe 9) : échec initial reproduit sur `{schema:'echiquier.ai-replay.store',schemaVersion:1,matches:[null]}` (`Missing expected exception`), puis passage au vert complet (`npm run test:ai-replay`, **9 groupes PASS**) :
    1. Parité `sha256Hex` / `canonicalStateHash` avec `node:crypto` et `stateDigest` (`match-codec.mjs`).
    2. Exclusion stricte des modes `local`, `pvp`, `private` et isolation de `echiquier-du-neant.profile.v1`.
    3. Match IA en Découverte jusqu’à l’échec et mat, actions refusées non enregistrées, vérification pure `same-engine-replay`.
    4. Match IA en Progression (verrous `kitLevels`, `rapid: false`, coups CPU réels, absence de champs de profil), statut `interrupted`, `abandoned`, nulle négociée `draw_agreed` après 8 tours et rejet `DRAW_POLICY_MISMATCH` avant 8 tours.
    5. Actions bonus / pouvoirs spéciaux / anomalies / Koumei : Ember `fireball` bonus, Follie `sketch` (`mode:spring`) + `pleinair` + `balloonPop` (`global`), Grendel `feast` + `regurgitate` (`belly:*`), Koumei `omikuji` + `kumihimo` + complétion de défi avec décret, Chroma `thornstep`, Zephyr traversée de couture a/h, Nidus mutation rang 6 (`'p'`), promotions explicites, simulation multi-tours CPU.
    6. Invalidités et index explicite : coup illégal (`ILLEGAL_ACTION`), mauvais camp (`WRONG_SEAT`), trou de séquence (`INVALID_SEQ`), empreinte altérée (`STATE_HASH_MISMATCH`), transition FEN divergente (`TRANSITION_MISMATCH`), action après mat (`TERMINAL_BEFORE_END`), promotion superflue (`ILLEGAL_ACTION`), graine initiale altérée (`INITIAL_STATE_MISMATCH`), faux résultat terminal (`TERMINAL_STATE_MISMATCH`), mode non-IA (`NON_AI_MATCH`), version inconnue (`UNSUPPORTED_VERSION`), champ PII/profil injecté (`PRIVACY_FIELD_FORBIDDEN`).
    7. Rétention bornée (plafond nombre de matchs + plafond d’octets), reprise sur `QuotaExceededError`, tolérance au JSON corrompu sans écrasement silencieux, suppression unitaire et globale, export JSON unitaire et bundle, validation CLI `tools/verify-ai-replay.mjs` (code 0 sur valide, code 1 sur falsifié).
    8. Garde-fou statique zéro réseau sur tous les modules ajoutés et contrôle de câblage `game.mjs` / `index.html` / `ai-replay-ui.mjs`.
    9. Régressions contre-revue : rejet `AI_REPLAY_CORRUPT` des entrées corrompues dans une enveloppe valide (`matches:[null]`, `matches:[{}]`, primitive, `initial:null`, `mode:'local'`) sans écrasement silencieux de `localStorage`, reprise bfcache `pagehide` → `markInterrupted` → `pageshow(persisted)` → `resumeInterrupted` → poursuite du match sans divergence (et immutabilité des matchs terminaux), et vérification du marqueur dynamique de prêt + cas `matches:[null]` dans `qa/ai-replay-browser.test.mjs`.
- **Non-régression complète (`npm test`)** : les 25 suites du dépôt passent avec le code de sortie `0` dans le sandbox.
- **Test navigateur headless (`qa/ai-replay-browser.test.mjs`, port éphémère `0`, `--headless=new`) — corrigé et blocage sandbox noté** :
  - Correction de la condition d’attente initiale : attend désormais un marqueur dynamique réel (`previewW` contenant `Attraction` et `#aiReplaySummary` contenant `Kio`) au lieu du texte HTML statique `0 / 20`.
  - Couvre désormais le cas corrompu `matches:[null]` (aucune exception JS, données brutes intactes, duel local pleinement jouable, puis nettoyage explicite par `#aiReplayClear`) ainsi que `pagehide`/`pageshow` (`persisted: true`).
  - L’exécution de Chrome headless reste bloquée dans cet environnement sandbox (`Error: CDP not ready`, aucun contournement tenté) ; le script est vérifié syntaxiquement (`node --check`) et prêt pour exécution hors sandbox via `npm run test:ai-replay-browser`.
- **État Git** : commit local bloqué par les permissions sandbox sur `.git/index.lock` (`Permission denied`, aucun contournement tenté) ; diff local propre et révisable sur `feature/antigravity-ai-replay`.
