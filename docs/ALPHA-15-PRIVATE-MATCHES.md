# Alpha 0.15 — Duels privés distants (proposition de jalon)

**Priorité décidée :** inviter un ami par lien/code et jouer à deux à distance, avant toute file aléatoire. Baseline publiée 0.14 `f20c800110132e0a3358a10c7bf06018d88e0f24`. La contre-revue Gemini porte sur notre bilan, pas une lecture directe du code. Compte rendu synthétique de la revue, complété par lecture locale du code.

## Produit : tenir un périmètre court

- Créer une salle, copier l’invitation, rejoindre sans compte, choisir chacun sa Warframe et confirmer Prêt ; choisir le camp, le preset de roster (P1–P2 / sans anomalie / Arsenal complet) et conserver tous les pouvoirs dans le privé.
- Jouer en temps réel sur deux appareils, voir le dernier coup et sa résolution, reprendre après rechargement/coupure ; mat, pat, nulle acceptée ou abandon.
- Pas de Vestiges ni contrats dans une salle privée. Les états de la boutique locale ne sont jamais interprétés par le serveur. Découverte, local et Progression restent inchangés.
- Pas de matchmaking, ELO, compte/OAuth, Twitch, chat, spectateurs, infrastructure payante ni migration du profil local. La file aléatoire est un futur appariement vers le même moteur de salon, avec horloge/gestion des inactifs.

## 0.15a — Contrat moteur, avant le réseau

Constats source 0.14 : `snapshot(g)` exporte FEN, `seen` en entrées et les autres champs d’état ; `cloneGame` restaure déjà Chess depuis FEN. Pas d’API publique de restauration versionnée. `rngSeed` est un entier sur 32 bits dans `engine.mjs` ; `rollFor` de `wave8-actions.mjs` dérive les dés et défi de cette graine et de `rollIndex`, et l’UI affiche actuellement la graine en local. La clé de répétition contient elle-même la graine/indice pour Koumei. **Masquer uniquement `rngSeed` ne suffit donc pas.** La variante réseau ne doit ni envoyer les clés de répétition, ni faire tourner une prévision locale avec les futurs tirages.

- Codec versionné : `encodeCanonical`, `decodeCanonical`, `stateDigest` déterministe et validation stricte de tous les champs, identités, FEN, Map, tours, effets, offboard, ressources, roque, historique/répétition, version moteur.
- Projection publique explicitement allowlistée, sans secrets de siège, graine, état du RNG, clés de répétition ou code secret. Résultat des dés publiés uniquement après action validée. Les clients proposent des intentions et des ancres légales, pas des résultats à appliquer.
- RNG réseau : garder les anciennes graines de laboratoire reproductibles, et isoler la source d’entropie réseau. Une CSPRNG pour la graine seule ne supprime pas le risque de prédiction d’un PRNG 32 bits. Choisir soit un flux cryptographique déterministe à grande clé auditable en fin de partie, soit un journal d’entropie serveur scellé (résolution reproductible, aucune fuite de futur résultat). Dans les deux cas, preview de zone/cibles sans annoncer les dés avant le cast.
- Journal d’action structuré : actionId, seat, seq, source/cible, variante, promotion, bonus/action gratuite, résultats visibles, transitions d’effets et changements de pièces. Détecter les écarts snapshot/replay plutôt qu'inventer un trajet visuel.
- GO : chaque kit et les 5 anomalies (compositions offboard/terrain/RNG) passent round-trip, égalité d’actions légales et hash canonique, replay complet dans deux processus indépendants ; aucune donnée secrète dans les vues et aucune consommation de RNG lors de simulation/prévisualisation/rejet. HOLD sinon.

## 0.15b — API arbitre headless

`POST /rooms`, `POST /rooms/:roomCode/join`, puis commandes authentifiées `SET_CONFIG`, `SELECT_FRAME`, `SET_READY`, `SUBMIT_ACTION`, `RESIGN`, `OFFER_DRAW`, `RESPOND_DRAW`, `SYNC`. Réponses avec état public et `seq` monotone. Le `roomCode` est l’invitation, jamais une autorisation de jouer ; jetons de siège générés avec CSPRNG ≥128 bits, hashés côté serveur et jamais journalisés, exclus du lien partagé. Une action requiert jeton valide, `clientActionId`, `expectedSeq`, version et schéma exact. Déduplication persistante par siège et actionId, transaction séquentielle par salle. Action bonus validée = incrément de `seq` sans nécessairement changer le joueur au trait ; rejets ne modifient pas l'état. La validation réutilise le moteur, jamais les résultats clients. TTL proposé 30 min lobby, 24 h inactivité match ; capacité globale, rate limit, taille requête limitée, contrôle d'origine en complément de l'authentification (CORS seul ne protège pas de clients directs).

Stockage : snapshot canonique et append-only actions/identifiant/version, données minimales, purge TTL ; préserver données actives sur reprise de processus. Tests : acteur hors tour, jeton faux/adverse, double demande, seq périmée, coup illégal, promotion malformée, surcharge, timeout, égalité après redémarrage, secret RNG absent du flux. Pas de compte ni télémétrie personnelle.

## 0.15c — Interface

Mode « Duel privé », créer / rejoindre, copier invitation, lobby avec deux places et état de connexion, config lisible, Arsenal complet indépendant de progression. Désactivation des actions pendant attente réseau ; retour action appliquée/rejet avec cause et resync. Resume jeton client isolé par salle ; aucun token dans capture/log/replay. Dernier tour adverse (déplacement, pouvoir, bonus, capture, terrain, dés) affiché par les mêmes tokens VFX. F5, reconnexion sur téléphone et fin de partie sans modifier le profil de progression.

## 0.15d — Déploiement de test, budget zéro

Gemini recommande un petit service Node/SQLite isolé (parité moteur et simplicité de débogage) sur l'infrastructure déjà disponible ; ce n’est pas encore un choix de production. Vérifier capacité, isolation/limites, exposition TLS, accès et coût avant infrastructure. Variante : Worker + Durable Objects SQLite avec hibernation WebSocket, disponible sur offre gratuite ([documentation Cloudflare](https://developers.cloudflare.com/durable-objects/platform/pricing/)), quotas et contraintes à mesurer, aucune activation payante. Pour les deux, éviter les secrets dans frontend, changements de configuration existante ou charge sur un service en production. Choisir sur mesures de latence, CPU/RAM, complexité de déploiement. Architecture du moteur arbitre portable.

GO public : 2 navigateurs/contextes isolés, lien réel, un match jusqu’à sa fin, F5 des deux camps, coupure 10 s et retour à seq exact, action bonus et Koumei, reprise après redémarrage, tests adverses 401/403/429/réponse structurée, test de plusieurs dizaines de salles sur machine de test avec plafond mémoire, aucun changement localStorage progression. HOLD au moindre écart d’état, fuite d'entropie, crash malformed, dépassement budget ou régression 0.14.

## Playtests humains et suite

Commencer par 17 kits P1–P2 pour apprendre et comparer, élargir aux spécialistes puis aux Anomalies dans des sessions dédiées. Noter (sans identifiants) matchups, durée, issue, disponibilité et usage des capacités, causes d'abandon ; éviter seuils arbitraires de winrate sur échantillons minuscules. Trois questions : « sans contre-jeu ? », « moment incompris ? », « pouvoir inutilisable ? ». L’IA sert à rechercher les cas extrêmes, pas à estimer l’équilibre humain. Plus tard : replay partageable sans secrets, file aléatoire avec horloge et anti-abus, puis éventuels comptes et progression certifiée. Le projet reste gratuit.
