# Mission A06 — Optimisation client de la synchronisation PvP privée

## 1. Portée et invariants préservés

- **Branche** : `feature/antigravity-private-sync` (aucun push, aucun remote, aucune dépendance externe).
- **Fichiers modifiés / ajoutés** :
  - `server/ui/private-client.mjs` — politique de polling adaptatif, backoff borné, reprise immédiate au retour onglet / reconnexion, verrouillage single-flight.
  - `qa/private-sync.test.mjs` — suite déterministe (horloge virtuelle + arbitre local éphémère sur `port: 0`) écrite en rouge puis validée en vert.
  - `docs/ANTIGRAVITY-A06-PRIVATE-SYNC.md` — présent rapport.
- **Fichiers intacts (hors portée stricte)** : `server/private-server.mjs`, tests serveur et hardening existants, `package.json`, `server/ui/private.html`, `server/ui/private.css`, `public/` (règles du jeu et progression inchangées).
- **Module client séparé** : volontairement évité dans cette itération. `server/private-server.mjs` expose une table `staticRoutes` fermée (`/`, `/private.css`, `/private-client.mjs`) et `qa/private-hardening-client.test.mjs` évalue `private-client.mjs` dans un contexte `vm` enveloppé en IIFE async (sans support `import`). La politique `SYNC_POLICY` + `computePollDelay` reste donc autonome dans `server/ui/private-client.mjs`. Si une future évolution serveur autorise les modules UI dédiés, elle pourra être extraite telle quelle dans `server/ui/private-sync-policy.mjs` sans modifier la logique métier.

---

## 2. Politique de polling adaptatif (`SYNC_POLICY`)

Baseline précédente : `setInterval(startOrSync, 1250)` permanent (48 req/min/client, soit 96 req/min et 5 760 req/h par duel à deux, y compris après fin de partie ou onglet masqué).

Nouvelle cadence pilotée par l'état client (`computePollDelay`) :

| État client | Onglet visible | Onglet masqué (`hidden`) | Justification UX & présence serveur (TTL lobby vide 30 s) |
|---|---:|---:|---|
| Écran d'accueil inactif (`rosterReady && !session && !pending`) | Arrêté (`null`) | Arrêté (`null`) | 0 requête, 0 réveil timer |
| Échec initial `/roster` (`!rosterReady`) | Backoff réseau (`2,0 → 10,0 s`) | `max(8,0 s, backoff)` | Reprise automatique sans rafale |
| Reprise de claim A04 (`pending`) | `1,5 s` (ou backoff si erreur) | `8,0 s` (ou backoff) | Préserve la reprise 5 min sur réponse create/join perdue |
| Session restaurée avant 1er état (`session && !state`) | `1,25 s` | `8,0 s` | Chargement initial rapide |
| **Lobby en attente d'adversaire (1 siège)** | **`3,0 s`** | **`8,0 s`** | **10 polls / 30 s visible**, **3–4 polls / 30 s masqué** (marge sûre face au délai de libération de 30 s) |
| **Lobby complet (2 sièges, choix Warframe / Prêt)** | **`2,0 s`** | **`8,0 s`** | Réactivité lobby préservée, -37,5 % de requêtes vs 1,25 s |
| **Duel actif — tour adverse** | **`1,25 s`** | **`10,0 s`** | **0 ms de dégradation** sur les coups adverses visibles |
| **Duel actif — tour local avec offre de nulle émise** | **`1,5 s`** | **`10,0 s`** | Détection rapide de la réponse adverse à la nulle |
| **Duel actif — tour local** | **`3,0 s`** | **`10,0 s`** | L'adversaire ne peut pas jouer de coup ; nulle/abandon vus en ≤ 3 s |
| **Partie terminée (`status === 'finished'`)** | **Arrêté (`null`)** | **Arrêté (`null`)** | État terminal côté arbitre ; -100 % de polling post-match |

### Transitions immédiates et événements navigateur

- **Changement de tour après action locale** : dès qu'une commande (`SUBMIT_ACTION`, `OFFER_DRAW`, `SELECT_FRAME`, `SET_READY`, `RESIGN`, etc.) réussit, `applyPollTimer(true)` réinitialise immédiatement la phase et la cadence. Jouer son coup bascule instantanément de `3,0 s` à `1,25 s` pour capter la réponse adverse sans délai supplémentaire, et évite un `GET` inutile juste après un `POST /commands` déjà à jour.
- **Retour sur l'onglet (`visibilitychange` `hidden → visible`)** : déclenche une synchronisation immédiate (`triggerImmediateSync('visibility')`, garde anti-rebond `300 ms`) et rétablit la cadence visible.
- **Focus fenêtre (`focus`)** : garde anti-rafale `1 000 ms` (`focusWakeGapMs`), empêchant tout doublon quand `visibilitychange` + `focus` se succèdent en quelques millisecondes ou lors de clics répétés.
- **Reconnexion réseau (`online` / `offline`)** : `offline` bascule proprement l'indicateur hors-ligne ; `online` déclenche une synchronisation immédiate (garde `300 ms`).
- **Verrouillage single-flight** : `starting || polling || busy` empêche toute exécution concurrente entre timer périodique, événements `visibilitychange`/`focus`/`online` et commandes.
- **Note sur le throttling navigateur (onglets en arrière-plan)** : le client plafonne l'intervalle masqué à `8 s` (lobby) / `10 s` (duel) afin de rester compatible avec le délai de présence de `30 s`. Toutefois, les navigateurs modernes (ex. Chrome *Intensive Wake Up Throttling* après ~5 min en arrière-plan, Safari ou suspension mobile) peuvent brider les timers à `≥ 60 s` indépendamment de l'intervalle demandé par le client. Ce comportement navigateur est incontournable en polling HTTP pur ; la synchronisation immédiate au retour d'onglet limite l'impact UX, et un salon non commencé laissé longtemps en arrière-plan peut légitimement expirer côté serveur.

---

## 3. Backoff borné, erreurs proxy/429 et invariants A04

- **Erreurs réseau / 5xx / passerelle proxy (401/403/302/HTML non-JSON)** :
  - Suite bornée `[2 000, 2 500, 3 000, 3 500, 6 000, 10 000]` ms (plafond `10 s`).
  - Les premiers paliers progressent doucement (`≤ 3,5 s` sur les 4 premières erreurs) afin de rester réactifs sur coupure brève et compatibles avec les fenêtres d'attente de la suite de hardening existante, puis plafonnent à `10 s` en panne prolongée.
- **Erreurs `429` (`RATE_LIMIT`, `BUSY`, ou `429` proxy)** :
  - Suite bornée `[3 000, 6 000, 10 000, 15 000]` ms (plafond `15 s`).
  - Prise en compte de l'en-tête `Retry-After` (secondes ou date HTTP), borné dans `[2 000, 15 000]` ms.
  - Les réveils `focus`/`visibility`/`online` respectent aussi `le délai adaptatif complet, calculé à la réception de la réponse, et Retry-After` pendant un épisode `429`.
  - Sur `429` en réponse à `POST /commands`, le client **ne déclenche plus** immédiatement `sync(true)` (évite d'aggraver la saturation) et engage directement le backoff `429`.
- **Réinitialisation fiable au succès** : toute requête réussie (`/roster`, `enter`, `sync`, `command`) remet `errorStreak = 0`, `lastErrorKind = null`, `lastRetryAfterMs = null` et réapplique la cadence nominale.
- **Préservation stricte A04** :
  - Un siège n'est **jamais** effacé sur 401/403/429/302/502 de proxy (effacement uniquement sur `401 UNAUTHENTICATED` ou `404 ROOM_NOT_FOUND` authentifiés par `x-private-arbiter: 1`).
  - `ROOM_CAPACITY` et `ROOM_CREATE_LIMIT` vident toujours `pending` sans boucle de retry et déverrouillent Créer/Rejoindre.
  - Reprise de `claim` perdu (`POST /rooms` et `POST /rooms/:code/join`) et idempotence `actionId` (`POST /commands` retry réseau unique avec le même `actionId`) inchangées.

---

## 4. Simulation déterministe des requêtes et hypothèses

> **Avertissement méthodologique** : toutes les mesures ci-dessous proviennent de la simulation déterministe locale (`qa/private-sync.test.mjs`, horloge virtuelle + arbitre local loopback). Aucune mesure réseau Internet réelle n'est revendiquée.

### Hypothèses explicites
1. Baseline de référence : polling fixe toutes les `1 250 ms` = **48 req/min/client** (`96 req/min` / `5 760 req/h` pour 2 joueurs).
2. Latence RTT supposée négligeable devant l'intervalle de polling dans la simulation (borne haute du débit de requêtes).
3. En duel actif à 2 joueurs visibles, exactement 1 joueur est au tour local (`3,0 s`) et 1 joueur attend le coup adverse (`1,25 s`).
4. Aucun throttling OS/navigateur supplémentaire appliqué dans l'horloge virtuelle pour le scénario `hidden`.

### Débit mesuré par scénario (vérifié par `qa/private-sync.test.mjs`)

| Scénario (fenêtre 60 s) | Baseline (req/min) | A06 mesuré (req/min) | Projection / heure | Gain vs baseline |
|---|---:|---:|---:|---:|
| Duel actif 2 joueurs visibles (1 tour local + 1 tour adverse) | 96 | **68** | 4 080 req/h | **-29,2 %** (0 ms perdu sur coup adverse) |
| Lobby en attente solo (1 client visible) | 48 | **20** | 1 200 req/h | **-58,3 %** (10 polls / 30 s) |
| Lobby complet (2 clients visibles) | 96 | **60** | 3 600 req/h | **-37,5 %** |
| Onglet masqué en lobby (1 client) | 48 | **7,5** (7–8) | 450 req/h | **-84,4 %** (3–4 polls / 30 s) |
| Onglet masqué en match (1 client) | 48 | **6** | 360 req/h | **-87,5 %** |
| Écran de fin de partie (2 clients visibles) | 96 | **0** | 0 req/h | **-100,0 %** |
| Saturation `429` continue (1 client, 1re minute) | 48 | **5** | ~240 req/h (régime établi 15 s) | **-89,6 %** |

### Modèle composite d'une session de 20 minutes (projection Cloudflare Workers Free — 100 000 req/jour)

Hypothèse de répartition d'un duel complet de 20 min :
- 2 min attente solo en lobby (1 client visible)
- 1 min sélection Warframe à deux (2 clients visibles)
- 14 min duel actif (2 clients visibles)
- 1 min où un joueur passe brièvement en arrière-plan (1 visible tour adverse + 1 masqué)
- 2 min de débriefing sur l'écran terminé (2 clients visibles)
- + 34 requêtes non-polling identiques (`2× /roster`, `/rooms`, `/join`, `30× /commands`)

Résultat :
- **Baseline** : `1 824` polls + `34` actions = **`1 858` requêtes / duel** (`92,9 req/min`), soit ~**53,8 duels/jour** pour 100 000 requêtes.
- **A06** : `1 106` polls + `34` actions = **`1 140` requêtes / duel** (`57,0 req/min`), soit ~**87,7 duels/jour** pour 100 000 requêtes.
- **Gain net** : **-39,4 % de requêtes de polling** (**-38,6 % au total**, **+63 % de capacité de duels/jour** sur quota Free partagé) sans ralentir la perception des coups adverses.

---

## 5. Validation TDD (rouge puis vert) et tests exécutés

1. **Phase rouge (avant modification de `server/ui/private-client.mjs`)** :
   - `node --test qa/private-sync.test.mjs` → **6 échecs / 7 tests** (idle toujours à 1250 ms, tour local à 1250 ms, masqué à 1250 ms, pas de backoff 429, pas de backoff sur reprise de claim, 96 req/min au lieu de ≤ 72).
2. **Phase verte (après implémentation dans `server/ui/private-client.mjs`)** :
   - `node --test qa/private-sync.test.mjs` → **7 / 7 PASS** (`~997 ms`)
   - `node --test qa/private-hardening-client.test.mjs` → **3 / 3 PASS** (`~813 ms`)
   - `node qa/private-server.test.mjs` → **PASS**
   - `node --test qa/private-hardening.test.mjs` → **3 / 3 PASS** (`~2 099 ms`)

Aucun port fixe (18789–18794) utilisé, aucun Chrome visible lancé, aucun accès réseau distant effectué.

## Revue indépendante

Deux régressions supplémentaires ont été reproduites en rouge : un réveil focus/online/visibility pouvait devancer le backoff 429 croissant ; un clic réitéré pouvait soumettre une commande pendant ce même backoff. Correction par échéance commune et verrou de commande (siège préservé), puis retour au polling normal après succès. Un tick intervalle en cours n'est pas réentrant. Les deux tests ont été ajoutés dans la suite A06.

Validation après revue : A06 + hardening client 10/10, hardening navigateur Chrome headless PASS. Les cadences nominales et la simulation restent inchangées. Le test déterministe n'émule pas la suspension réelle des timers navigateur ; la limite 8/10 s décrit la cadence demandée par le client (hors backoff).
