# Mission A11 — Audit hors-ligne de lots de rejeux IA et invariants indépendants

Branche dédiée : `feature/antigravity-ai-replay-audit` (base Alpha 0.16.6 publiée).
Périmètre : CLI hors-ligne d’analyse de lots de rejeux IA **explicitement exportés par l’utilisateur**, module réutilisable d’audit avec invariants structurels indépendants, générateur QA synthétique déterministe et borné, et suite de tests discriminants.

Aucun fichier de production (`public/echiquier/*`, `server/*`, `worker/*`), aucune règle moteur (`engine.mjs`, `terrain.mjs`, `wave*.mjs`), aucun profil de progression et aucune persistance réelle ne sont modifiés. Zéro télémétrie, zéro accès réseau, zéro scan de stockage navigateur ou de profil utilisateur.

---

## 1. Architecture et fichiers ajoutés

| Fichier | Rôle |
|---|---|
| `tools/ai-replay-audit-lib.mjs` | Module d’audit réutilisable (ESM Node natif, zéro dépendance) : validation de lots bornés, réutilisation directe de `verifyAiReplay`, `validateSnapshot` et `createAiReplaySession` (aucune duplication du vérificateur ou du codec), couche d’invariants indépendants, agrégations multi-axes, repères de diagnostic anonymisés, et générateur synthétique déterministe multi-paliers. |
| `tools/audit-ai-replays.mjs` | CLI hors-ligne acceptant uniquement des chemins JSON explicites (fichiers unitaires, bundles ou dossiers non récursifs de `.json`) ou `--synthetic`. Sortie texte structurée ou `--json`, export rapport `--out`, export bundle synthétique `--export-bundle`. |
| `qa/ai-replay-audit.test.mjs` | Suite test-first (9 groupes) incluant mutations discriminantes : match valide classique, variantes/bonus/transformations sans faux positifs, lot corrompu, version incompatible, divergence vérificateur, violations d’invariants indépendants même lorsque le vérificateur même-moteur passe, lot mixte agrégé, mode synthétique déterministe et garde-fous statiques zéro-réseau / zéro-profil. |
| `docs/ANTIGRAVITY-A11-AI-REPLAY-AUDIT.md` | Ce rapport de mission, limites épistémiques et preuves de validation. |

---

## 2. Garde-fous vie privée, entrées explicites et bornes

- **Aucune lecture implicite** : le CLI exige au moins un chemin explicite ou `--synthetic` (sinon code de sortie `2`). Il ne lit ni `localStorage`, ni profils navigateur, ni profils de progression (`echiquier-du-neant.profile.v1`), ni dossiers personnels.
- **Zéro réseau / zéro PvP** : contrôle statique vérifiant l’absence totale d’APIs réseau (`fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, `EventSource`, `http.request`, `https.request`). Les matchs non-`cpu` (`local`, `pvp`, `private`) et les clés privées/profil interdites (`findForbiddenPrivacyKey`) sont rejetés en `CORRUPT_INPUT`.
- **Limites strictes (fail-closed)** :
  - `maxFiles = 64` ; entrées explicites et au plus 4096 entrées de dossiers examinées (non récursif)
  - `maxFileBytes = 4 MiB`
  - `maxTotalBytes = 16 MiB`
  - `maxMatches = 256`
  - `maxActionsPerMatch = 4096` (`MAX_REPLAY_ACTIONS`) et `maxTotalActions = 4096` actions par lot
  - `maxReproducersPerCode = 5`, `maxReproducersTotal = 30`
  - Ces plafonds ne peuvent être que réduits ; les tailles sont contrôlées avant et pendant la lecture bornée. Fichiers réguliers `.json` seulement ; liens/jonctions, UNC et chemins résolus différents refusés ; comparaison de l'inode et de la taille à l'ouverture, `O_NOFOLLOW` si la plateforme le fournit. Une course de substitution d'un parent par un agent local hostile n'est pas entièrement éliminable par les API Node portables.
  - `--out` et `--export-bundle` créent exclusivement un nouveau fichier (`wx`) : une entrée, une sortie existante, un lien ou une destination identique ne peuvent être écrasés. Garder les sorties hors du dossier des exports à auditer.
  - Tout dépassement renvoie un diagnostic explicite `INPUT_LIMIT_EXCEEDED` dans `CORRUPT_INPUT`.

---

## 3. Taxonomie explicite et absence de faux « taux de légalité »

Chaque entrée ou match est classé dans une catégorie primaire mutuellement exclusive :

| Catégorie | Signification | Exemples de codes |
|---|---|---|
| `OK_NO_FINDING` | Rejeu même-moteur sans divergence ET zéro violation d’invariant indépendant. **Ne constitue pas une preuve globale de légalité.** | — |
| `VERIFIER_DIVERGENCE` | Le rejeu dans la révision moteur exacte et prise en charge (désormais `0.14.1`) diverge de l’enregistrement ou rejette l’action/état final. | `ILLEGAL_ACTION`, `STATE_HASH_MISMATCH`, `TRANSITION_MISMATCH`, `INITIAL_STATE_MISMATCH`, `TERMINAL_STATE_MISMATCH`, `DRAW_POLICY_MISMATCH`, `TERMINAL_BEFORE_END`, `WRONG_SEAT`, `WRONG_ACTOR`, `AUDIT_INCOMPLETE` |
| `INDEPENDENT_RULE_DEFECT` | Un contrôle structurel, classique, de contrat ou de règle documentée échoue alors que le vérificateur même-moteur accepte le match. Ce n'est pas une preuve indépendante de tous les prédicats du moteur. | `INV_KING_COUNT`, `INV_PAWN_RANK`, `INV_PIECE_IDENTITY_BIJECTION`, `INV_KING_IDENTITY_CONSERVED`, `INV_OFFBOARD_GRAVE_DISJOINT`, `INV_IDENTITY_CONSERVATION`, `INV_TURN_AND_CLOCK`, `INV_SLOT_AND_KIT_BOUNDS`, `INV_LOCKED_KIT_CAST`, `INV_ROYAL_SAFETY`, `INV_SNAPSHOT_SCHEMA`, `INV_CLASSIC_MOVE_LEGALITY`, `INV_PENDING_VENARI_DRAW` |
| `CORRUPT_INPUT` | Entrée illisible, JSON invalide, schéma cassé, mode non-IA, champ privé interdit, lot vide ou dépassement de borne. | `INVALID_JSON`, `INVALID_SCHEMA`, `INVALID_SEQ`, `INVALID_INTENT`, `PRIVACY_FIELD_FORBIDDEN`, `NON_AI_MATCH`, `INPUT_UNREADABLE`, `INPUT_LIMIT_EXCEEDED`, `EMPTY_INPUT` |
| `UNSUPPORTED_VERSION` | Schéma, version de schéma, révision moteur ou version codec incompatible. | `UNSUPPORTED_VERSION` |

- **Aucun faux taux de légalité** : le rapport n’affiche ni ne calcule aucun `legalityRate` / pourcentage global de légalité. Il expose systématiquement `epistemicDisclaimer`, les compteurs par catégorie, ainsi que la séparation `classicChecks.applicable` vs `classicChecks.inconclusive` (avec décompte par motif d’inconclusivité).
- **Synthèse agrégée** : `byAnomalyCode` classe les entrées par code primaire ; `byFindingCode` compte aussi les observations secondaires ; `byVersion` groupe les formats connus ou incompatibles, `byWarframe`, `bySpell`, `byActionIndex`. Les compteurs d'actions portent uniquement sur les actions effectivement auditées. Le champ historique `matchesEvaluated` inclut les entrées en échec avant rejeu : utiliser `entriesEvaluated`, `inputFailureRecords`, `sameEngineVerifiedMatches` et `matchesWithAuditedActions` pour les distinguer.
- **Minimisation** : les `minimizedExamples` contiennent uniquement des codes/repères ordinals (p. ex. `file#2/match#1` dans l'ordre des fichiers explicitement fournis et des JSON triés dans chaque dossier), le rang d'action/seq, des noms de Warframes/pouvoirs connus, et au plus 8 codes d'observation par exemple. Aucun FEN, action brute, plateau, fragment de rejeu, graine, horodatage, ID de match, chemin absolu, nom de fichier ou message arbitraire issu d'un export n'est imprimé/écrit. L'original utilisateur reste le seul support de reproduction ; conserver l'ordre d'entrée pour retrouver le repère.

---

## 4. Invariants indépendants et traitement des variantes autorisées

Parce que `ai-replay-verifier.mjs` exécute le même moteur `engine.mjs`, un bogue déterministe du moteur passerait inaperçu au rejeu simple. `tools/ai-replay-audit-lib.mjs` ajoute donc des contrôles structurels séparés, un contrôle classique et deux contrats réutilisés :

1. **Invariants enregistrés (FEN & horloge bruts)** : exécutés directement sur le JSON enregistré même en cas d’échec anticipé du rejeu (`INV_KING_COUNT`, `INV_PAWN_RANK`, `INV_TURN_AND_CLOCK`, `INV_LOCKED_KIT_CAST`).
2. **Invariants structurels d’état (pas à pas)** :
   - **Rois et pions** (`INV_KING_COUNT`, `INV_PAWN_RANK`, `INV_KING_IDENTITY_CONSERVED`) : exactement 1 roi blanc et 1 roi noir, mêmes identités royales conservées tout au long de la partie, zéro pion sur rangée 1 ou 8.
   - **Bijection et disjonction** (`INV_PIECE_IDENTITY_BIJECTION`, `INV_OFFBOARD_GRAVE_DISJOINT`) : bijection stricte cases occupées ↔ `ids`, zéro doublon, cohérence de couleur, disjonction stricte entre plateau, `offboard` (≤ 4, sans roi) et `grave` (sans roi ni doublon), et `fx` uniquement sur identités actives au plateau.
   - **Conservation d’identité** (`INV_IDENTITY_CONSERVATION`) : sur les coups normaux hors effets destructeurs/invocations/offboard/variantes, aucune pièce ne disparaît sans passer au cimetière et aucune identité inconnue n’apparaît spontanément.
   - **Séquence de tours et compteurs** (`INV_TURN_AND_CLOCK`) : cohérence stricte de `ply`, `turns.w`, `turns.b`, trait FEN, actions `bonus` (`ply`/`turns` inchangés, trait conservé) et monotonie de `rollIndex` (incrémenté uniquement sur sort Koumei).
   - **Ressources et sécurité royale** (`INV_SLOT_AND_KIT_BOUNDS`, `INV_LOCKED_KIT_CAST`, `INV_ROYAL_SAFETY`, `INV_SNAPSHOT_SCHEMA`) : charges ≥ 0, aucun sort verrouillé par `kitLevels`, roi actif jamais laissé en échec (et roi adverse jamais mis en échec par une action bonus) au sens du prédicat `isCheck` du moteur, et validation stricte `validateSnapshot(snapshot(state))`. Ces deux derniers contrôles sont explicitement étiquetés `engine-royal-predicate` et `schema-contract`, pas une seconde implémentation indépendante.
   - **Légalité classique indépendante via `chess.js`** (`INV_CLASSIC_MOVE_LEGALITY`) : appliquée **uniquement** lorsqu’aucune règle variante n’est active (coup `move`, `bonus === false`, `terrain`/`corrosion`/`offboard`/`frozen`/`stun` vides, aucun `fx` autre que `hasMoved`, aucun modificateur d’équipe actif, et les deux Warframes dans la liste positive conservatrice `CLASSIC_SAFE_FRAMES` (Ember/Frost seulement)). Dans tous les autres cas (pouvoirs, bonus Ember, couture cylindrique Zephyr, mutation rang 6 Nidus, terrain, pièces spéciales, etc.), le contrôle classique est explicitement documenté **inconclusif** (`VARIANT_RULE_ACTIVE:*`) — aucun faux positif n’est inventé.

---

## 5. Mode QA synthétique déterministe et borné

Commande CLI :
```bash
# Mode synthétique par défaut (15 matchs, 20 actions max, couvre les 5 paliers + kits 1..3 + pouvoirs)
node tools/audit-ai-replays.mjs --synthetic

# Reproductible avec export d'un bundle JSON non privé réutilisable par les deux CLI
node tools/audit-ai-replays.mjs --synthetic --seed 20260411 --matches 15 --max-actions 20 --export-bundle synth-bundle.json

# Audit d'un lot explicite (fichier unitaire, bundle ou dossier de JSON exportés)
node tools/audit-ai-replays.mjs chemin/vers/export.json [autre-dossier/] --json --out rapport.json
```

- **Bornes strictes** : `1..40` matchs (`default: 15`), `1..64` actions par match (`default: 20`), graine entière `0..4294967295`. Toute valeur hors borne échoue immédiatement.
- **Reproductibilité** : même `--seed`, `--matches`, `--max-actions` et `--cpu-policy` (`hybrid` par défaut pour garder une charge CPU légère tout en exerçant `cpuChoice` + pouvoirs/bonus sur les 5 paliers, ou `full` pour un `cpuChoice` à chaque coup noir) produisent un bundle JSON strictement identique octet pour octet.
- **Interopérabilité** : le bundle exporté (`echiquier.ai-replay.bundle`) passe directement dans `tools/verify-ai-replay.mjs` et dans `tools/audit-ai-replays.mjs`, sans aucune donnée privée.

---

## 6. Validation réelle (Red → Green, non-régression et sondes synthétiques)

1. **Phase rouge (test-first)** : `node qa/ai-replay-audit.test.mjs` exécuté avant implémentation → échec attendu `ERR_MODULE_NOT_FOUND` sur `tools/ai-replay-audit-lib.mjs`.
2. **Phase verte (`node qa/ai-replay-audit.test.mjs`)** : 9/9 groupes PASS (code `0`) :
   - Groupe 1 : match classique valide (`OK_NO_FINDING`, 4/4 contrôles classiques applicables, aucun `legalityRate`).
   - Groupe 2 : variantes/bonus/transformations autorisés (Ember `fireball` bonus, Zephyr couture `a4→h4`, Nidus mutation rang 6 `a5→a6=N`) → `OK_NO_FINDING`, zéro faux positif, contrôle classique marqué inconclusif.
   - Groupe 3 : entrées corrompues (schéma invalide, clé privée `email`, mode `pvp`) → `CORRUPT_INPUT`.
   - Groupe 4 : version moteur `0.13.0` → `UNSUPPORTED_VERSION`.
   - Groupe 5 : divergences vérificateur (`STATE_HASH_MISMATCH` @idx 1, `ILLEGAL_ACTION` @idx 2) → `VERIFIER_DIVERGENCE`.
   - Groupe 6 : mutations discriminantes d’invariants indépendants (doublon d’ID, chevauchement plateau/cimetière, position résultante illégale en coup classique pur, horloge `ply` cassée, disparition de pièce sans cimetière, pion rangée 8 dans le FEN enregistré) → détectées avec codes explicites même quand `sameEngineOk === true`.
   - Groupe 7 : lot mixte (valides + corrompu + incompatible + divergence + défaut invariant) → comptages exacts par catégorie, agrégations `byAnomalyCode`/`byVersion`/`byWarframe`/`bySpell`/`byActionIndex`, exemples minimisés et avertissement épistémique.
   - Groupe 8 : bundle synthétique déterministe couvrant les 5 paliers (`FRAME_TIERS`), validé par `verifyAiReplayBundle` et `auditAiReplayBatch`, rejet hors bornes.
   - Groupe 9 : exécution réelle du CLI sur fichier unique (`exit 0`), dossier mixte (`exit 1`), mode `--synthetic` + `--export-bundle` re-vérifié par `tools/verify-ai-replay.mjs` (`exit 0`), rejet dépassement `maxFiles`, erreur d’usage sans argument (`exit 2`), et garde-fous statiques zéro réseau / zéro accès profil.
3. **Sondes synthétiques réelles sur le moteur Alpha 0.16.6 (`engine 0.14.0`)** :
   - Lot par défaut (`--synthetic`, `seed=20260411`, 15 matchs, 20 actions max) : **15/15 `OK_NO_FINDING`**, 298 actions auditées (10 contrôles classiques applicables OK, 288 inconclusifs documentés après contre-audit), 0 anomalie moteur détectée.
   - Lot étendu : résultat historique Antigravity avant durcissement (25/25, 400 actions), non réexécuté pendant cette revue ciblée.
4. **Non-régression QA existante (résultats historiques Antigravity, non relancés pendant cette revue ciblée)** :
   - `node qa/ai-replay.test.mjs` : PASS (9 groupes).
   - `node qa/kit-matrix.test.mjs` : PASS (201 configurations, 402 verrous, 804 débloqués).
   - `node qa/deep-smoke.test.mjs` : PASS (67 matchs, 2144 actions, 792 sorts, 11 bonus).

---

## 7. Limites connues et honnêteté épistémique

- **Couverture sémantique des pouvoirs spécifiques** : les invariants indépendants garantissent des propriétés structurelles fortes (identités, conservation, horloges, sécurité royale, schéma canonique, et légalité classique lorsqu’elle s’applique strictement), mais ne ré-implémentent pas un second moteur indépendant pour les règles particulières des 67 Warframes et leurs ~200 pouvoirs. Sur ces actions, le contrôle classique reste explicitement `inconclusive` ; l’audit détecte les corruptions, divergences et ruptures d’invariants, sans certifier la conformité éditoriale de chaque texte de pouvoir.
- **Échantillonnage synthétique borné** : le mode `--synthetic` reste volontairement léger (15 matchs × 20 actions par défaut, politique `hybrid` limitant les lookaheads `cpuChoice` complets) pour éviter toute charge lourde sur le PC ; il ne remplace pas des campagnes longues ni l’audit de vrais exports utilisateur.
- **Rejeux locaux modifiables** : comme documenté dans `docs/ANTIGRAVITY-A05-AI-REPLAY.md`, un export local JSON n’est pas une preuve cryptographique anti-triche.

## 8. Contre-audit indépendant avant intégration (0.14.0)

- Démonstration rouge : un export corrompu avec `frames.w = '__proto__'` faisait planter les agrégations et les exemples contenaient des fragments identifiants. Tests de minimisation, catégories et bornes désormais verts.
- La suite ciblée a également rejoué de vrais scénarios synthétiques Follie (ballon + action bonus), Grendel (ventre/restitution), Zephyr (couture), Nidus (mutation), Ember (bonus) sans faux positif observé. La conservation et la légalité classique ont le même périmètre positif strict Ember/Frost sans effets.
- Ajout du contrôle documentaire `INV_PENDING_VENARI_DRAW` : un rejeu valide qui reconstruit un retour Venari encore programmé et dont le moteur conclut à « Rois seuls » produit cette observation. Test du détecteur par mutation isolée ; pas une reproduction indépendante d'une partie réelle ni une garantie de détection globale du défaut Luna. Le défaut d'en passant inerte (clé de répétition) n'est pas certifié détectable : le rapport peut passer sur un comportement déterministe erroné, et ce lot n'inspecte pas indépendamment la clé canonique de répétition.
- Une vraie jonction Windows et un parent traversant la jonction sont refusés (et une sortie via la jonction ne peut écraser l'entrée). La création d'un lien de fichier symbolique n'était pas permise dans cette session Windows ; la variante fichier est couverte par le contrôle de type mais son test réel est conditionnel.
- Le lot synthétique par défaut a été relancé avec les bornes et le rapport minimal : 15/15 sans anomalie détectée, 298 actions, 10 contrôles classiques réussis, 288 non applicables. `node qa/ai-replay-audit.test.mjs` vert après durcissement ; aucun moteur, journal production, stockage navigateur ni export utilisateur lu.

## 9. Compatibilité après les corrections moteur A11-B/D/E (0.14.1)

- Le détecteur documentaire `detectPendingVenariDraw(state, verdict)` reçoit explicitement l'état et le verdict observé ; il ne calcule pas le verdict lui-même. Il requiert deux rois, absence de pièce non royale hors jetons/hors-plateau, retour Venari programmé dans un état Khora et verdict exact `{type:'draw',reason:'Rois seuls'}`. Le lot ne calcule `outcome(state)` pour ce contrôle que lorsque l'état est applicable.
- Un test injecte ce verdict erroné dans l'état pertinent pour démontrer que le détecteur le signale ; le résultat réel du moteur corrigé 0.14.1 ne produit pas ce verdict ni d'alerte. Un pat, une position avec autre matériel et l'absence de retour programmé sont exclus. Cette injection ne constitue pas un nouveau rejeu historique ni une preuve globale.
- Le véritable fixture généré sous 0.14.0 (`qa/fixtures/engine-0140.json`, provenant du commit 1f6da29) est refusé avec `UNSUPPORTED_VERSION` et zéro action auditée, sans modifier son contenu. Les mêmes intentions enregistrées de nouveau sous 0.14.1 atteignent la triple répétition et sont vérifiées/auditées normalement. Un bundle historique est refusé ; un bundle d'export actuel mêlant l'ancienne partie et la nouvelle classe distinctement les deux entrées, sans réécriture ni tentative de rejeu de l'ancienne.
- Recette locale 0.14.1 : `node qa/ai-replay-audit.test.mjs` vert, lot par défaut `node tools/audit-ai-replays.mjs --synthetic --json` : 15/15 sans anomalie détectée, 298 actions, 10 contrôles classiques applicables réussis, 288 inconclusifs. Le contrôle secondaire de la clé de répétition EP reste hors périmètre, malgré le correctif moteur.
