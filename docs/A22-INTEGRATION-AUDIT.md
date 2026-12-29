# A22 — Audit d’intégration indépendant (candidat partiel Alpha 0.17 @ `bfd6314`)

- **Branche / commit audité** : `review/a22-integration-alpha017` à `bfd6314`, diff `bba7f10..HEAD` (41 fichiers modifiés).
- **Périmètre inclus** :
  - **A15a + A15b** (`56b6d02`, `afec3f8`) : confort Conclave (promotion directe, hors-plateau/sources spéciales, statut connexion) + revanche mutuelle anonyme avec rollover atomique.
  - **H28 / A16a** (`83dfd6f`) : aperçus tactiques locaux, refus explicites et confirmation tactile sans révéler les dés.
  - **A16** (`673b1b5`) : corpus indépendant de 34 positions de référence + signalement local volontaire sans identifiant/dates.
  - **A19** (`106e11e`) : export/import local validé du profil de progression.
  - **A18** (`6684190`) : tutoriel interactif court Mag / Volt / Excalibur (solo Découverte).
  - **A17** (`bfd6314`) : politiques IA pures Découverte (`easy` / `hard`, sans raccord UI).
- **Hors périmètre** : branches en cours A20 Koumei, A21 domaine, A17b worker ; aucun benchmark relancé ; aucun fichier produit modifié ; zéro réseau externe, zéro Chrome visible, aucun vrai log ni secret.

---

## Verdict : **GO LIMITÉ (0 P0 · 3 P1 · 4 P2)**

- **Aucun P0** détecté sur l’isolation sécurité, l’authentification Conclave, la non-corruption sur refus/annulation d’import profil, l’étanchéité du tutoriel vis-à-vis de la Progression et du journal IA, la confidentialité du signalement JSON ou la légalité/pureté de l’IA A17.
- **GO limité uniquement** : **3 défauts P1** concrets et reproductibles touchent le cycle de rendu / tactile des aperçus globaux (H28), l’intégration visuelle du tutoriel dans `game.mjs` (collision A18 × `game.mjs`/H28) et la cohérence export/progression après import d’un profil de niveau inférieur (collision A19 × `progression.mjs`). Ils doivent être corrigés avant la sortie 0.17 complète.

---

## Preuves exécutées

1. **Suite ciblée existante** :
   - `node --test qa/private-rematch.test.mjs qa/private-sync.test.mjs qa/private-maintenance-client.test.mjs qa/profile-transfer.test.mjs` — **14/14 PASS** (`qa/private-comfort.test.mjs` bloqué par Chrome CDP dans le sandbox Windows : `AssertionError: assert.ok(port)` ligne 78).
   - `node qa/presentation.test.mjs` — **PASS** (121+ pouvoirs sur 67 Warframes).
   - `node qa/ai-replay.test.mjs` — **PASS** (inclut signalement diagnostique A16).
   - `node qa/reference-positions.test.mjs` — **34/34 PASS**.
   - `node qa/cpu-strategy.test.mjs` — **PASS**.
   - `node qa/tutorial.test.mjs --unit-only` — **PASS**.
2. **Sondage exhaustif 67 Warframes (lecture seule)** :
   - `actionPreview()` sur les 67 Warframes (`rapid: true`, tous pouvoirs disponibles + 7 pouvoirs globaux) : **0 erreur, 0 résumé vide, 0 mutation d’état**.
   - `chooseCpuAction(..., {track:'discovery', difficulty:'easy'|'hard'})` sur les 67 Warframes + état bonus Follie `balloonPop` : **0 exception, 0 coup illégal, 0 mutation d’état**.
   - Cohérence des imports ES modules dans `public/echiquier/*.mjs` : tous les modules internes utilisent `?v=16.7` de manière homogène (aucune double instance de module).
3. **Test de reproduction synthétique isolé ajouté (aucun fichier produit modifié)** :
   - `node --test qa/a22-integration-repro.test.mjs` — **6/6 PASS** (reproduit chaque P1 et P2 ci-dessous).

---

## Findings prioritaires (P0 / P1)

### [P1-1] H28 / A16a — `bindPowerPreview` : crash possible sur `game === null`, contournement tactile sur `click.pointerType` et occlusion de `#boardHint` par `#turnTransmission`
- **Fichiers** : `public/echiquier/game.mjs` (`bindPowerPreview`, lignes 110–127) ; `public/echiquier/game.css` (lignes 402, 425–426).
- **Symptômes vérifiés** :
  1. **Absence de garde `if (!game) return;`** : contrairement aux cases du plateau (`game.mjs:88` : `if(game&&touchConfirmed!==s)drawPreview(...)` et `hoverSquare` ligne 199), `show()` et `clear()` dans `bindPowerPreview` appellent `drawPreview(game, ...)` sans tester `game`. Si `blur` ou `pointerleave` survient après `back()` (`game = null`), `drawPreview(null, null, flipped)` appelle `checkPaths(null)` et lève `TypeError: Cannot read properties of null (reading 'chess')`.
  2. **Détection tactile via `click` (`e.pointerType !== 'touch'`) au lieu de `pointerdown`** : contrairement aux cases du plateau (`game.mjs:87` qui mémorisent `touchCandidate` sur `pointerdown`), `bindPowerPreview` vérifie `e.pointerType !== 'touch'` dans `click` (ligne 118). Sur WebKit / Safari iOS (< 18.2) ou tout environnement où `click` est un `MouseEvent` (`pointerType === undefined`), le garde échoue et **déclenche un pouvoir global irréversible dès le premier tap** (`Silence` Banshee, `Redline` Gauss, `Chaos` Nyx, `Bénédiction` Trinity, `Désarmement` Loki, `Soin` Equinox, `Vaste Temps` Xaku) sans aperçu ni confirmation. De plus, `#powers` et `#quickbar` (mobile `<=760px`) possèdent chacun leur propre variable locale `armed`.
  3. **Occlusion visuelle de l’aperçu par `#turnTransmission`** : `game.css:402` place `.turn-transmission` (`z-index: 8`, fond opaque) directement au-dessus de `.board-surround` (`top: -.1rem; transform: translate(-50%, -100%)`), c’est-à-dire exactement sur la rangée de `#boardHint`. A16a a forcé `.board-zone #boardHint[data-tactical]{visibility:visible}` (`game.css:426`), mais `bindPowerPreview` n’appelle jamais `dismissTurn()`. En début de tour (avant clic sur le plateau), survoler, focuser au clavier ou effectuer le 1er tap tactile sur un pouvoir global rend visible `"Aperçu · ... · Retouche pour confirmer."` **derrière** le bandeau `#turnTransmission`.
- **Preuve** : `node --test qa/a22-integration-repro.test.mjs` (`P1-1`).
- **Patch proposé court** (`public/echiquier/game.mjs`, dans `bindPowerPreview`) :
```js
function bindPowerPreview(button,id){
 if(button.disabled)return;
 const action=spellOptions(id).find(a=>a.from==='global'&&a.to==='global');
 if(!action)return;
 const show=()=>{if(!game)return;if(!isCpu())dismissTurn();drawPreview(game,{action,spellId:id},flipped);};
 let armed=false,touchPending=false;
 const clear=()=>{armed=false;touchPending=false;if(game)drawPreview(game,null,flipped);};
 button.addEventListener('pointerdown',e=>{touchPending=e.pointerType==='touch';});
 button.addEventListener('click',e=>{
  const isTouch=touchPending||e.pointerType==='touch';touchPending=false;
  if(!isTouch||armed)return;
  e.stopImmediatePropagation();
  button.focus({preventScroll:true});show();armed=true;
  $('boardHint').textContent+=' · Retouche pour confirmer.';
 });
 button.addEventListener('focus',show);
 button.addEventListener('pointerenter',show);
 button.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')clear();});
 button.addEventListener('blur',clear);
}
```

---

### [P1-2] Collision A18 Tutoriel × `game.mjs` / H28 — Bascule du dock d’arsenal vers les Noirs et bandeau « Noirs · … » persistant sur chaque erreur et fin de leçon
- **Fichiers** : `public/echiquier/game.mjs` (`showTurn` ligne 71, `drawPowers` ligne 139, `drawStatus` ligne 181, `render` ligne 209, `afterAction` ligne 211).
- **Symptôme vérifié** :
  - `afterAction()` appelle `render(true)` **avant** `tutorial.onActionCommitted(game)`, et `drawPowers()`, `showTurn()`, `drawStatus()`, `player()` lisent `game.chess.turn()` sans tenir compte de `mode === 'tutorial'`.
  - Après tout coup hors objectif (`status === 'retry'`) **et** après la validation de l’étape 2 de chacune des 3 leçons (Mag, Volt, Excalibur : `status === 'lesson_done'` / `'all_done'`), `game.chess.turn()` vaut `'b'` et `lastResult` vaut `null` :
    - `drawPowers()` déplace l’« Arsenal actif » (`#powers`) côté **Noirs** (`#arsenalB`, la cible passive du tutoriel) et relègue la Warframe étudiée par le joueur dans « Arsenal adverse » (`#arsenalW`) — au moment précis où le feedback du tutoriel invite à observer son propre CD (`Attraction 2/3 · CD 3`, `Vitesse CD 2`, `Lame exaltée 0/1 · Épuisé`) ;
    - `#turnTransmission` s’affiche et reste figé sur **« TRANSMISSION TACTIQUE · Noirs · Volt / Excalibur / Mag »** ;
    - `#instruction` et `#boardHint` affichent **« Choisis une pièce ou active un pouvoir. »** alors que `tutorial.isInputLocked()` bloque toute entrée ;
    - à l’étape 1 (sans `prefers-reduced-motion`), les deux colonnes d’arsenal permutent gauche→droite→gauche pendant les 300 ms de `waiting_reply`.
- **Preuve** : `node --test qa/a22-integration-repro.test.mjs` (`P1-2`).
- **Patch proposé court** (`public/echiquier/game.mjs`) :
  - Dans `drawPowers()` : conserver le camp `'w'` pour `dock`/`arsenalW` lorsque `mode === 'tutorial'` (`const c = mode === 'tutorial' ? 'w' : game.chess.turn();`, en passant la vue `{...game, chess:{turn:()=>'w'}}` ou en ne déplaçant pas `dock` hors de `#arsenalW`).
  - Dans `showTurn()` : `if (lastResult || mode === 'tutorial' && (game.chess.turn() !== 'w' || tutorial.isInputLocked())) { dismissTurn(); return; }`.
  - Dans `drawStatus()` : si `tutorial.isInputLocked()`, afficher le statut de l’étape (ex. `'Tutoriel · suis les commandes du bandeau ci-dessus.'`) au lieu de `'Choisis une pièce ou active un pouvoir.'`.
  - Dans `afterAction()` : appeler `if (tutorial.isActive()) tutorial.onActionCommitted(game);` avant (ou re-synchroniser `showTurn()`/`drawStatus()` après) pour éviter le flash transitoire.

---

### [P1-3] Collision A19 Import de profil × `progression.mjs` — Régler une partie en cours après import d’un profil de niveau inférieur rend le profil définitivement inexportable en JSON
- **Fichiers** : `public/echiquier/progression.mjs` (`settleMatch`, ligne 21) ; `public/echiquier/profile-transfer.mjs` (`strictProfile`, lignes 28 et 32).
- **Symptôme vérifié** :
  - Avant A19, les kits d’un profil étaient strictement monotones croissants. Avec A19, un import dans un second onglet peut remplacer `localStorage` par un profil plus ancien ou vierge (châssis non possédé ou kit de niveau inférieur).
  - Quand la partie déjà ouverte en onglet 1 se termine, `settleMatch(p, progressMatch, game, kind)` s’exécute sur le nouveau profil `p` sans vérifier `kitLevel(p, match.frame) >= match.kit`. Il écrit une entrée dans `p.ledger` qui passe `validateProfile()` (et persiste dans `localStorage`), mais viole définitivement `strictProfile()` :
    - **Cas A** (châssis non possédé dans le profil importé, ex. `ember`) : `Object.hasOwn(owned, e.frame)` échoue définitivement.
    - **Cas B** (même starter `mag` joué en Kit 3 → `affinity: 0`, réglé sur un profil importé avec `mag` Kit 1) : `(!eligible || owned[e.frame]===3 || b.affinity===20)` échoue tant que `mag` n’est pas remonté Kit 3.
  - **Impact concret** : tout clic ultérieur sur « Exporter le profil JSON » échoue dans `exportProfile()` et retombe sur une sauvegarde brute `.txt` **impossible à réimporter**.
- **Preuve** : `node --test qa/a22-integration-repro.test.mjs` (`P1-3`).
- **Patch proposé court** (`public/echiquier/progression.mjs`, ligne 21 dans `settleMatch`) :
```js
if(!match||match.mode!=='progression'||match.rapid||!g||g.rapid||!Object.hasOwn(FRAMES,match.frame)||kitLevel(p,match.frame)<match.kit||(classifyFrame(match.frame)===5&&mastery(p)<3)||g.frames.w!==match.frame||g.frames.b!==match.opponent||g.kitLevels?.w!==match.kit||g.kitLevels?.b!==match.kit||!['finished','abandon'].includes(kind)||p.ledger.some(e=>e.id===match.id))return p;
```
*(Bonus : en retour de `settleMatch`, `game.mjs:201` affiche déjà proprement « Aucun gain confirmé pour cette partie. » lorsque le profil n’est pas modifié.)*

---

## Findings secondaires (P2 — non bloquants mais recommandés)

### [P2-1] Collision A15b × A15a Conclave — `SET_REMATCH` sans `cleanup(now())` et traitement client des `429` métier arbitre
- **Fichiers** : `server/private-server.mjs` (ligne 121) ; `server/ui/private-client.mjs` (lignes 187, 217).
- **Constat vérifié** :
  1. Côté serveur, contrairement à `POST /rooms` (ligne 144), `SET_REMATCH` contrôle `countActive.get(now()).n >= maxRooms` sans appeler `cleanup(now())` au préalable. Un lobby vide ayant dépassé `TTL_EMPTY_LOBBY` (30 s) continue donc de rejeter la revanche en `429 ROOM_CAPACITY` jusqu’au passage du sweeper (jusqu’à 5 s).
  2. Côté client, `command()` traite tout statut `429` comme un `rate_limit` réseau/proxy (`noteSyncError(e); connectivity(false);`), même pour les erreurs métier arbitre `ROOM_CAPACITY` et `ROOM_COMMAND_LIMIT` (alors que `enter()` les distingue explicitement ligne 206). Résultat : le bandeau passe en mode hors-ligne **« Arbitre temporairement saturé · reprise automatique »**, désactive `#rematch` pendant 3 s (empêchant d’annuler un vote), puis le poll suivant (`recovered = !online`) **efface `#message`**, faisant disparaître l’erreur métier.
- **Preuve** : `node --test qa/a22-integration-repro.test.mjs` (`P2-1`).
- **Patch proposé court** :
  - `server/private-server.mjs:121` : ajouter `cleanup(now());` juste avant `if(countActive.get(now()).n>=maxRooms)fail(429,'ROOM_CAPACITY');`.
  - `server/ui/private-client.mjs:217` : ne pas déclencher `noteSyncError`/`connectivity(false)` sur `e.arbiter && (e.message==='ROOM_CAPACITY' || e.message==='ROOM_COMMAND_LIMIT')` (synchroniser l’état et laisser `#message` visible).

### [P2-2] Collision A19 × Boutique — `#shopNotice` conserve l’erreur « Profil illisible » après réparation par import
- **Fichier** : `public/echiquier/shop.mjs` (ligne 138).
- **Constat vérifié** : lorsque `localStorage` est corrompu à l’ouverture, `drawShop()` remplit `#shopNotice` avec `failure`. Après import d’un fichier valide (`onImported` → `loadProfile()` remet `failure = ''` puis `drawShop()`), la ligne `if(failure)$('shopNotice').textContent=failure;` ne vide pas `#shopNotice`, qui continue d’afficher `"Profil illisible : données laissées intactes."`.
- **Preuve** : `node --test qa/a22-integration-repro.test.mjs` (`P2-2`).
- **Patch proposé court** (`public/echiquier/shop.mjs:139`) : dans `onImported`, effacer `$('shopNotice').textContent='';` avant `drawShop();`.

### [P2-3] A17 IA pure — `hard()` peut concéder un Pat en finale gagnante
- **Fichier** : `public/echiquier/cpu-strategy.mjs` (`finishedScore` / `assess`, lignes 78–97).
- **Constat vérifié** : `finishedScore` n’appelle `outcome(g)` que si `isCheck(g, opposite(actor))`, et `responseRisk` renvoie `risk = 0` si l’adversaire n’a aucune réponse légale (Pat). Sur `7k/8/4K1n1/8/8/8/6Q1/8 w - - 0 1`, `hard()` choisit `Qg2xg6` (Pat immédiat) alors que la finale Dame vs Cavalier est gagnante.
- **Preuve** : `node --test qa/a22-integration-repro.test.mjs` (`P2-3`).
- **Patch proposé court** (`public/echiquier/cpu-strategy.mjs`, dans `finishedScore`) :
```js
function finishedScore(g,actor){
 if(g.chess.turn()===actor)return null;
 const result=outcome(g);
 if(!result)return null;
 return result.type==='win'&&result.winner===actor?MATE:0;
}
```
*(et dans `assess` : `if(mate!==null)return mate===MATE?mate+value:0;` afin qu’une nulle soit notée `0` plutôt que `+value`).*

### [P2-4] Couverture `npm test` (`package.json`)
- `npm test` n’inclut pas encore `qa/private-rematch.test.mjs`, `qa/private-sync.test.mjs`, `qa/private-maintenance-client.test.mjs` ni `qa/tutorial.test.mjs --unit-only`, qui s’exécutent tous en Node pur sans navigateur (~2 s cumulées).

---

## Synthèse de conformité par lot (vérifié OK)

| Lot | Points contrôlés OK | Points ouverts |
|---|---|---|
| **A15a+b** Conclave & Revanche | Authentification Bearer, schémas stricts, rollover SQLite atomique, `roomVersion` monotone, 2 reçus de consentement conservés, `TTL_FINISHED` non prolongé, compatibilité salons sans `round`/`rematch`, reset UI par manche, promotion/hors-plateau/sources spéciales. | **P2-1** (`cleanup` avant `countActive`, 429 métier côté client) |
| **H28 / A16a** Aperçus & refus | Pureté 67/67 Warframes (0 mutation, 0 fuite de dés Koumei, 0 résumé vide), `refusalHint` cohérent. | **P1-1** (`bindPowerPreview` : null-game, `click.pointerType`, occlusion `#turnTransmission`) |
| **A16** Corpus & signalement | 34/34 positions de référence PASS ; signalement sans ID d’origine ni dates (`1970-01-01T00:00:00.000Z`), UUID frais non stocké, compatible `verifyAiReplay` dès 0 action, blocage révisions incompatibles, zéro réseau. | Aucun P0/P1 |
| **A18** Tutoriel starters | Strictement bloqué en Progression, zéro écriture `localStorage` (profil et journal IA intacts), 3 exercices vérifiés par `engine.mjs`, nettoyage timers/sortie propre. | **P1-2** (bascule dock/bandeau vers Noirs sur `retry` et fin d’étape 2) |
| **A19** Profil export/import | Validation stricte JSON/dates/types/`__proto__`, borne 8 Mio avant `arrayBuffer`, zéro écriture sur refus/annulation/Échap/quota/conflit `previous`, sauvegarde brute `.txt` non destructive. | **P1-3** (règlement cross-tab sur profil abaissé rend `exportProfile` HS) · **P2-2** (`#shopNotice` non vidé après réparation) |
| **A17** IA pure Découverte | Progression/défaut strictement inchangés (`cpuChoice`), 0 coup illégal et 0 mutation sur les 67 Warframes + état bonus, budget déterministe borné. | **P2-3** (Pat non évalué dans `finishedScore`) |

---

## Limites de l’audit dans cet environnement

- **Navigateur Chrome headless** : dans le sandbox Windows, le lancement de Chrome headless avec port CDP local échoue à la découverte du port (`DevToolsActivePort` absent, constaté sur `qa/private-comfort.test.mjs`). Les tests navigateur existants (`qa/browser.test.mjs`, `qa/shop-overlay.test.mjs`, `qa/private-comfort.test.mjs`, `qa/private-browser.test.mjs`, `qa/ai-replay-browser.test.mjs`, `qa/tutorial.test.mjs` complet) devront être exécutés hors sandbox après correction des 3 P1.
- **Aucune modification produit** : seul le test synthétique isolé `qa/a22-integration-repro.test.mjs` et ce rapport `docs/A22-INTEGRATION-AUDIT.md` ont été créés.
