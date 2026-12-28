# Salons privés — arbitre local (jalon 0.15b candidat)

Ce service est un prototype **loopback uniquement**, sans exposition réseau ni déploiement. Node 24, module `node:sqlite` et HTTP natif ; zéro dépendance externe. Le protocole est volontairement distinct du profil local et ne touche aucune monnaie.

## API v1

- `POST /rooms` JSON `{version:1,preset:"intro"}` : code d'invitation aléatoire 64 bits, jeton du siège blanc 256 bits (base64url), vue initiale. Aucun jeton dans le code ou lien de salle.
- `POST /rooms/{CODE}/join` JSON `{version:1}` : réserve la place noire et rend un jeton distinct. Les deux jetons ne sont donnés qu'à leur titulaire, puis seuls les SHA-256 sont conservés en base.
- `GET /rooms/{CODE}` + `Authorization: Bearer <jeton>` : vue du lobby ou état public, `roomVersion`, `seq` du journal, `turn`, `legal` (intentions du siège actif), état terminal et proposition de nulle. Aucune graine, secrets, état canonique complet, clé de répétition, future résolution ou Vestige.
- `POST /rooms/{CODE}/commands` + même auth : `{version:1,actionId,expectedVersion,type,...}`. `SET_CONFIG(preset)` (hôte), `SELECT_FRAME(frame)`, `SET_READY(ready)`, `SUBMIT_ACTION(expectedSeq,intent)`, `OFFER_DRAW`, `RESPOND_DRAW(accept)`, `RESIGN`. `intent` est la structure exacte du codec ; jamais de résultat proposé par le client.
- Les commandes réussies écrivent atomiquement état canonique, reçu idempotent et entrée du journal SQLite. Une requête identique renvoie l'état courant avec les `acceptedSeq`/`acceptedVersion` d'origine : pas de double coup, ni de retour arrière si la réponse est retardée. Même actionId avec contenu différent = 409. Rejets 400/401/403/409/422/429, état inchangé. Un processus arbitre, CAS de version même si deux mutations se chevauchent.
- `intro` 17 Warframes P1/P2 ; `standard` P1-P4 ; `all-safe` 66 Warframes avec Anomalies déterministes. **Koumei et preset `full` en HOLD** avant RNG cryptographique + preuve d'absence de fuite par options légales. Offline 67 Warframes intactes. Ne jamais présenter `all-safe` comme tout le roster.

## Limites test et préproduction

Code non exposé. TTL lobby 30 min, match 24h d'inactivité, purge périodique ; plafond 64 salles/40 opérations en attente, 4 KiB JSON, 240 requêtes/min par IP, 1500 commandes/800 actions au maximum. Seuil de 800 actions est un garde-fou de laboratoire, pas une règle définitive. Stockage SQLite privé, pas d'identité nominative. Les reçus contiennent seulement le hash de requête et les deux compteurs d'acquittement ; les historiques restent privés au serveur. Références techniques : [SQLite Node](https://nodejs.org/api/sqlite.html), [crypto Node](https://nodejs.org/api/crypto.html).

Reste avant GO joueur distant : choisir hébergement gratuit isolé, TLS, robuste quotas/rate limits distribués, serveur unique ou gestion concurrence multiprocessus, reprise de processus réelle, secret RNG long et projection des intentions non-fuyante même en cas de rejet Koumei, reprise d'une création/jonction dont la réponse contenant le jeton est perdue, contrôle des versions, politique stockage client et expiration, audit adversarial/load, interface deux contextes. Ne pas modifier le VPS ni Cloudflare sans validation du périmètre et des coûts. `GET` permet la reconnexion avec jeton. L'interface locale utilise un polling de 1,25 s et une vue serveur en cache par version/siège ; aucun WebSocket/SSE dans ce lot.

### Vérification

`node qa/private-server.test.mjs` sur DB temporaire isolée ; `node server/private-server.mjs` démarre uniquement `127.0.0.1:8789` (fichier `private-rooms.sqlite` ignoré par git). Aucun service produit n'est démarré par les tests.

## Interface du laboratoire

`npm run dev:private` ouvre le service local à `http://127.0.0.1:8789/`. L'interface crée/rejoint un salon par code ou lien, sélectionne les Warframes, confirme Prêt et affiche le même échiquier/les icônes spécialisées. Les ancres et intentions proviennent exclusivement de l'arbitre ; le client ne reconstruit pas un moteur caché. Le siège est retenu par `sessionStorage` (F5, reconnexion), le lien ne contient que le code. L'état public comprend la dernière action effectivement résolue (sans empreinte privée), le tour/échec et le résultat. Confirmations des capacités, nulle acceptée ou abandon ; aucune écriture du profil de progression.

## Revue et garde-fous

Revue contradictoire indépendante : P1 Plein Air/Follie sur pièce gelée (gel offboard Ballon conservé par le codec) et P2 `type:["SUBMIT_ACTION"]` converti implicitement (type chaîne strict), tous deux corrigés et régressions ajoutées ; autre timer inerte identifié sur une Ombre de Nekros expirée et conservé avec preuve historique. Revue supplémentaire : 66 formations, 357 lancers initial rapid, 1 584 ancres malformées, 5 752 intentions contrôlées. Ajout du contrôle Host et Origin en loopback et plafond de connexions ; aucune promesse d'absence de vulnérabilité publique. Les trois corrections n'altèrent pas les règles offline. Aucun déploiement distant, aucune invitation accessible depuis le site public. Le réseau Koumei reste explicitement verrouillé.

### Résultats vérifiés 28/12/2026

- `npm test` PASS : tous les tests historiques, VFX, 134 formations (67 × deux camps), 121 états après capacité, replay des 5 Anomalies, mat terminal, bonus, Ballon gelé, Ombre expirée, et rejeu falsifié/rejets. Le codec n'est pas une garantie de sécurité du transport ni un benchmark d'équilibrage.
- `node qa/private-server.test.mjs` PASS : véritables requêtes HTTP, siège adverse refusé, code distinct du jeton, origine hostile refusée, taille et forme de commande contrôlées, coup et pouvoir, double requête idempotente et conflit, état restauré, nulle acceptée, 66 éligibles hors Koumei, expiration et capacité.
- `node qa/private-browser.test.mjs` PASS : deux profils Chrome séparés, lien d'invitation, Mag/Volt, sélection/Prêt, coup e2→e4, Vitesse g7→h5, F5, arrêt d'un **processus Node distinct** puis nouveau processus sur même SQLite et port, synchronisation exacte à action 2, nulle, aucune écriture Vestiges. Deuxième salon Atlas/Caliban : 4 sprites spécialisés chargés sur les deux appareils simulés, captures QA mobile/desktop. Zéro exception JS signalée.
- Gate de publication **HOLD** : seulement loopback, aucun endpoint public, pas de configuration d'hébergement modifiée. Revue Hermès complémentaire et test réseau/TLS/quotas nécessaires, puis intégration visuelle plus complète (trajectoires/événements) ; le vrai hasard adversarial de Koumei exige une stratégie distincte.
