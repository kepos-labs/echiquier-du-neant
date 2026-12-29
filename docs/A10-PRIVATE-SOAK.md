# A10 — recette locale de stabilité PvP (Alpha 0.16.6)

Base intégrée : commit `1f6da29`. Campagne effectuée le 28/12/2026 sur un worktree isolé. **PASS**, aucun correctif produit nécessaire dans ce scénario. Aucun trafic vers le Worker public, Cloudflare, le VPS ou les parties réelles, aucun affichage Chrome visible. Ni installation, ni déploiement.

## Reproduire

Depuis la racine du dépôt, Node.js 24 :

```powershell
node qa/private-soak.test.mjs
node --test qa/private-lobby-presence.test.mjs qa/private-hardening.test.mjs qa/private-hardening-client.test.mjs qa/private-sync.test.mjs qa/private-load.test.mjs qa/private-proxy.test.mjs qa/private-server.test.mjs qa/private-gate.test.mjs
node qa/private-browser.test.mjs
```

Le soak dure environ **130 s réelles** (125 s de temps client, cadence réelle par pas d'une seconde). Il exécute le véritable `server/ui/private-client.mjs` dans huit profils VM indépendants (DOM minimal, stockage et horloge propres) et utilise un véritable arbitre HTTP SQLite sur loopback à port dynamique. Le fixture VM A06 a été extrait sans modification des assertions A06. L'origine HTTPS synthétique est transmise comme en-tête, jamais appelée ; huit IP de documentation distinctes passent par les contrôles proxy de l'arbitre. La latence aller-retour artificielle est déterministe, 50 à 170 ms par requête. Le fichier SQLite est créé dans un répertoire temporaire dédié, supprimé à la fin ; les jetons et données ne sont jamais imprimés.

La recette navigateur existante, séparée du soak, vérifie le véritable point d'entrée de jeu (prévisualisation locale, lien **Duels privés en ligne**, deux Chrome headless, desktop/mobile) ; elle ne prétend pas simuler huit vrais Chrome.

## Séquences vérifiées

| Temps client | Observation |
|---:|---|
| 4 s | 4 salons distincts, 8 sièges authentifiés ; création/jonction depuis les formulaires client et liens d'invitation ; cinquième salon refusé (429 capacité), formulaire reste utilisable. |
| 16 s | 3 parties Mag/Volt démarrent en parallèle ; le 4e lobby, joint, est quitté par les deux clients. |
| 20 s | Trois coups e2–e4 concurrents ; la réponse d'un coup est perdue **après commit** (rejeu du même actionId, duplicata reconnu et séquence unique). |
| 24 s | Trois pouvoirs Volt Speed g7–h5, appliqués concurremment entre salons, visibles des deux côtés. |
| 36 s | Deux réponses 429 avec Retry-After 3 s et deux 502 simulées ; reprise automatique, jetons de sièges conservés. Onglet masqué/revenu. |
| 49 s | À 33 s de l'abandon du lobby, le cinquième salon est accepté, invitation expirée refusée, et la nouvelle partie démarre. |
| 68 s | Les deux sièges d'une partie déjà démarrée revenant après >30 s d'absence retrouvent leur partie, mêmes jetons et action 2, puis peuvent jouer. |
| 86 s | Arbitre réellement arrêté, 4 s d'indisponibilité (502 synthétiques), redémarré sur un nouveau port dynamique avec le même SQLite : 4 parties retrouvent leurs états et jetons. |
| 125 s | Trois parties à l'action 5 (dont prise en passant), nouvelle partie à l'action 2, aucune requête de synchronisation concurrente pour un même profil. |

## Mesures observées lors de l'unique soak

| Mesure | Valeur |
|---|---:|
| Durée client / réelle | 125 s / 130 s |
| Tentatives côté client | 513 |
| Requêtes HTTP effectives vers arbitre local | 494 |
| Réponses 2xx arbitre | 492, dont 1 volontairement perdue |
| Refus métier attendus | 2 (capacité 429, invitation expirée 404) |
| Défaillances HTTP arbitre inattendues | 0 / 494 (0 % observé, pas une garantie statistique) |
| Défauts délibérés sans appel à l'arbitre | 19 (2×429, 2×502, 15×502 pendant arrêt) |
| Réponses délibérément perdues après commit | 1, récupération unique |
| Polls réussis mesurés | 435 |
| Commandes réussies reçues mesurées | 33 |
| Pic RSS | 176 MiB (processus commun : arbitre + DOM VM + test, pas seulement arbitre) |
| Concurrence GET max par profil | 1 |

| Latence observée | Médiane totale | P95 totale | Maximum total | P95 HTTP local sans latence injectée |
|---|---:|---:|---:|---:|
| GET état réussi | 114 ms | 167 ms | 193 ms | 15 ms |
| POST commande réussi reçu | 132 ms | 222 ms | 257 ms | 76 ms |
| Ensemble des réponses réussies reçues | 117 ms | 169 ms | 257 ms | 31 ms |

Les deux refus prévus représentent 0,40 % des échanges arbitre ; les 20 incidents injectés (dont la réponse perdue) représentent 3,90 % des tentatives client et ne sont **pas** des erreurs découvertes. Les latences excluent les erreurs et ne mesurent ni le réseau Internet, ni le Worker, ni le tunnel, ni l'expérience de rendu graphique. Le client voit un coup adverse au prochain poll nominal de 1,25 s plus le temps réseau/traitement.

## Budget Cloudflare — projection, pas capacité mesurée

On reprend uniquement l'hypothèse documentaire locale `docs/PRIVATE-VPC-WORKER.md` et `docs/ANTIGRAVITY-A06-PRIVATE-SYNC.md` : 100 000 invocations Workers Free par jour, partagées au niveau du compte ; CPU de 10 ms/invocation ; Workers VPC en bêta. Aucun tarif actuel ni consommation réelle n'ont été consultés ou vérifiés pendant cette recette.

- 513 tentatives sur 130 s, soit ~237 par minute sur un scénario mixte comprenant admissions, lobby, erreurs et interruption. Ce n'est pas une charge constante.
- Duel visible nominal A06 : 68 polls/min (48 côté attendant + 20 côté au tour). Quatre duels : 272 polls/min, 16 320/h, 391 680/24 h s'ils tournaient en permanence.
- À ce seul rythme, un budget de 100 000 invocations durerait ~6,1 h à quatre duels continuellement actifs. Une session de duel visible de 20 min consommerait 1 360 polls, ou ~1 394 invocations avec un exemple de 34 requêtes hors polling (environ 71 sessions de 20 min si rien d'autre ne consommait le quota).
- Les pages, images, commandes, requêtes refusées, autres Workers et les erreurs peuvent aussi consommer du quota. Le plafond de quatre salons est un garde-fou de capacité, **pas** un budget quotidien garanti. Ne pas augmenter le plafond ni activer la facturation automatique sur ce seul test.

## Limites / suite

On a vérifié le protocole, une séquence de coups classiques/pouvoirs et l'isolation des quatre salons avec un seul arbitre. Les profils VM n'émulent ni le rendu, ni la suspension effective de Chrome/mobile, ni la perte de paquets ou les RTT asymétriques, ni des heures/jours de charge, ni les abus distribués. Les 502 sont des réponses synthétiques pendant un véritable arrêt : pas de panne de tunnel réel, pas de test TLS/WAN de production. Le redémarrage est gracieux, pas un kill brutal au milieu d'une transaction SQLite. Aucune affirmation d'absence de coups illégaux sur la totalité des 67 Warframes ; cette recette n'utilise que Mag/Volt. Les tests navigateur/codec/moteur existants restent complémentaires.

Avant toute augmentation du plafond, mesurer sur autorisation explicite des essais distants représentatifs, un budget partagé vérifié et des sessions plus longues. Cette recette peut être rejouée localement après changement d'arbitre, de protocole ou de polling.

### Baselines après le soak

- Suite protocole (commande 2 ci-dessus) : **22/22 PASS**, sans changement des assertions.
- Test navigateur de l'entrée locale (commande 3) : **PASS**, parcours à deux Chrome headless, desktop/mobile, code d'invitation, coup/pouvoir, rechargement, redémarrage réel et nulle ; aucun JS error et aucune progression privée.
- Le contrôle final de résultat a été resserré après la campagne afin de compter aussi les éventuels statuts 0/3xx non injectés comme inattendus. Le relevé du run (uniquement 200/201, 404/429/502 explicités ci-dessus) satisfait déjà cette vérification ; aucun second soak n'a été exécuté.
