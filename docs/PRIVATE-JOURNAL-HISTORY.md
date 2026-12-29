# Conclave — Journal chronologique et lecture historique

Le journal liste les actions acceptées de la manche en cours, du numéro le plus élevé au plus ancien (plafond arbiter déjà existant : 800). Clic ou tactile épingle une position ; survol et focus clavier prévisualisent normalement jusqu'à sortie. Retour au direct ou Échap ferme l'aperçu. Chaque ligne affiche l'intention humanisée existante, les bonus et dés réellement commis ; une capture classique est nommée seulement si le delta public établit le retrait de la pièce adverse à la destination et son ajout au cimetière.

Le plateau historique est indépendant de l'état direct et n'utilise aucune intention légale courante. L'orientation reste liée au siège. Les commandes du match sont neutralisées pendant l'aperçu (y compris garde de commande), mais la synchronisation directe continue : le panneau annonce explicitement que tour, arsenaux et autres informations hors plateau restent au direct. Un bandeau à emplacement stable empêche le journal de glisser sous le pointeur. Le retour au direct conserve le siège et l'état le plus récent. La revanche réinitialise le journal et ferme les vieux aperçus.

## Contrat et sécurité

Deux lectures strictes, GET uniquement, origin/proof/cookie/bearer habituels, pas de query, cache HTTP no-store :
- /rooms/:room/history/:round/list — maximum 800 résumés, tri décroissant, séquence courante, round et code du salon. Seuls intent, visible public (bonus/dés/décret), éléments de contexte grave/proie déjà projetés nécessaires aux labels et captures confirmées sont rendus.
- /rooms/:room/history/:round/:seq — plateau après le coup accepté, champs board, terrain, offboard explicitement filtrés. Pas de canonique, FEN, RNG/tapes, digests, identifiants de commandes, tokens, intentions légales ni simulation prédictive. Les tableaux proviennent uniquement du projectPublic courant et de l'inversion des deltas publics enregistrés strictement après la séquence demandée. Offboard est un ensemble trié par identité (ordre d'insertion historique non stocké). Le résultat ne tente pas de reconstruire les informations non contenues dans ces deltas (trait historique, échec, ressources ou arsenal historiques).

Le serveur authentifie avant accès au cache, valide round et limites, refuse une manche précédente, salle expirée ou autre siège. Cache mémoire éphémère partagé borné à 24 résultats, aucune nouvelle ligne SQLite. Le client remplit le journal au premier chargement ou lorsqu'il manque plusieurs actions ; les événements directs contigus sont ajoutés sans fetch. Cache de plateau LRU 16, délai survol 150 ms, dédoublonnage par séquence, AbortController et vérification generation/room/round : une réponse tardive ne peut pas réouvrir une vieille preview. Erreurs de lecture ne font pas croire à une perte du siège ni n'arrêtent la partie directe. Étendue du lot : coups acceptés actuels, pas archivage durable des manches clôturées.

## Livraison séparée

Le serveur, le gate temporaire du dépôt, Worker et Pages-neutral partagent la nouvelle route GET allowlistée ; aucune voie d'administration ou proxy ouvert. Les autres routes et politiques restent identiques. Une future promotion doit activer les allowlists Worker et Pages avant le nouvel arbitre/UI (et gate seulement s'il est réellement utilisé). L'ancienne UI reste compatible ; si la lecture est momentanément indisponible la nouvelle UI garde le direct. L'arbitre doit embarquer server/private-history.mjs. Aucune migration DB ni moteur ; mêmes journaux historiques, même origine, mêmes sièges. Le changement de serveur exige drain total=0, sauvegarde et rollback compatible ; aucun déploiement effectué.

## Recette synthétique

- qa/private-history.test.mjs : rouge avant route, vert après ; authentification, autre salle, borne, no-store, exactitude du plateau, round, aucun secret.
- qa/private-history-browser.test.mjs : vrai Chrome headless, 16+ actions, ancien coup au-delà de 12, capture classique, pouvoir, orientation Noirs, hover/touch, cache, réponse tardive après Échap, live #17 pendant aperçu fixé, zéro commande POST, reset revanche. Rouge initial du pointeur (déplacement du journal par le bandeau) corrigé par emplacement stable et absence de reconstruction à l'entrée.
- qa/private-neutral-pages.test.mjs et qa/private-gate.test.mjs : vraies chaînes locales legacy/neutre/gate, route limitée, refus sans siège/cookie, absence de query.
- qa/koumei-private-server.test.mjs : dés joués seulement, jamais le futur ; qa/private-comfort.test.mjs : action bonus Follie et styles composés ; sync/rematch/hardening conservés.
- Limites : tests locaux synthétiques, pas WAN, Cloudflare réel ou lecteur écran physique. Aucun accès à partie utilisateur.
