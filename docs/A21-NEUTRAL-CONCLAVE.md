# A21 — Conclave à origine publique neutre (candidat, non déployé)

## Décision

Projet Pages dédié proposé : echiquier-du-neant-duels, URL https://echiquier-du-neant-duels.pages.dev/.
**Disponibilité du nom non vérifiée. Ne jamais publier le lien candidat avant de réserver exactement ce nom dans le compte autorisé et de vérifier le service.** Si indisponible, choisir un autre nom neutre et modifier ensemble le lien, les deux configurations d'origine et les tests.

Contrairement à un sous-chemin de archimedean.pages.dev, un projet séparé laisse les chemins racine existants (/rooms, /roster, /art, /private-client.mjs), la génération d'invitation via location.origin, et l'isolation du stockage navigateur inchangés. Aucun changement de client, moteur, format, serveur ou sauvegarde. Aucun renommage du sous-domaine Workers du compte (risquerait d'affecter d'autres services), ni nouvel achat. L'ancien Worker et son VPC Service conservent binding, port et DB. Le nouvel accès utilise un service binding interne, pas une redirection ni un proxy HTTP ouvert.

## Sources Cloudflare officielles (28/12/2026)

- [Pages Functions service bindings](https://developers.cloudflare.com/pages/functions/wrangler-configuration/#service-bindings) et [bindings Pages](https://developers.cloudflare.com/pages/functions/bindings/) : appel interne vers un Worker du même compte.
- [Service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/) : appel HTTP binding.fetch(request), Worker cible déployé avant caller, cible pouvant être privée.
- [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) : Wrangler compile le dossier Functions, pas le glisser-déposer Dashboard.
- [Routing Pages](https://developers.cloudflare.com/pages/functions/routing/#functions-invocation-routes) : _routes.json dans le dossier publié, include/exclude, fail-closed en cas de quota épuisé.
- [Workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) : workers_dev=false dans la configuration redéployée, preview_urls=false séparément ; une désactivation Dashboard seule peut être annulée par le prochain déploiement.
- [CF-Connecting-IP](https://developers.cloudflare.com/fundamentals/reference/http-headers/) : les valeurs des subrequests divergent selon la zone ; ne pas supposer que le header aval est encore l'IP client initiale.
- [Pages pricing](https://developers.cloudflare.com/pages/functions/pricing/), [Workers pricing — service bindings](https://developers.cloudflare.com/workers/platform/pricing/#service-bindings), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). Free 100k/j partagé Pages et Workers, service bindings annoncés comme une seule requête facturée et CPU des deux côtés pour Standard. Cela ne garantit pas explicitement les détails du débit Free Pages→Worker→VPC. **Avant mesure réelle, budgéter deux imputations par requête entrante** (50k chaînes/j), sans activer de facturation.

## Contrat et protection

Navigateur (Pages neutre) → HTTPS Pages Function → PRIVATE_RELAY service binding/authentifié → Worker existant → VPC Service fixe → arbitre Node loopback.

1. Deux points d'entrée pages-neutral/functions/index.js et [[path]].js appellent relay.mjs. Le manifest _routes.json couvre toutes les routes (racine/wildcard, aucune exclusion) ; seul asset statique = indisponibilité sans API, formulaire, donnée ou lien ancien. Pas de fallback réseau, redirect, context.next ou fetch global. Les deux hops partagent liste de routes, filtre d'origine, IP, limite 4 Kio et protections de réponse (worker/private-relay-protocol.mjs), aucune destination contrôlée par le client.
2. Pages exige son origine HTTPS exacte PRIVATE_PAGES_ORIGIN, forme https://<nom>.pages.dev (pas d'URL preview/hash), Host cohérent, Origin exact si présent ou obligatoire POST, CF-Connecting-IP valide à l'entrée. Il reconstruit uniquement Host, Origin, Authorization, Content-Type et deux en-têtes internes x-private-pages-token et x-private-pages-ip. Les valeurs client homonymes, cookies et forwarding ne passent pas.
3. Générer pour Pages→Worker un secret DISTINCT du secret existant Worker→arbitre (32 octets aléatoires base64url, 43 caractères). Le mettre dans PRIVATE_PAGES_TOKEN des deux services (secrets runtime, jamais dans vars, Git, assets, stdout ou logs). Le Worker accepte neutral uniquement si Origin exact et proof constant-time valide, différent du secret VPC. IP portée par bridge authentifié, pas CF-Connecting-IP du hop interne. Sur ancien origin, ignore entièrement IP et proof bridge et conserve contrôle CF-Connecting-IP d'origine.
4. Après vérification aux deux hops, Worker normalise Origin présent vers l'ancienne valeur exacte attendue par arbitre (PRIVATE_PUBLIC_ORIGIN). **Ne pas changer cette valeur serveur** pendant coexistence : elle n'est jamais publiée au navigateur. Bearer, commandes, claims, idempotence, IP quotas, refus de siège, version et corps transmis selon contrat existant. IP clef de quota éphémère, non identité. Aucun nouveau suivi/log.
5. Les deux hops refusent redirections et filtrent réponses (pas de Set-Cookie, CORS, Location ou proof), conservent marqueur authentique x-private-arbiter, Retry-After, CSP, no-store et protections existantes. Échec fermé, sans passer par ancien domaine public. Si le binding réel transforme Host ou headers, **ne pas desserrer** les vérifications : diagnostiquer et garder l'ancien accès avant d'annoncer le nouvel endpoint.
6. PRIVATE_LEGACY_CREATION_PAUSED="true" bloque uniquement les créations sur ancien origin (GET/join/commands et nouvelles créations neutres inchangés). PRIVATE_CREATION_PAUSED="true" les suspend sur les deux origines pour drain complet. Toute autre valeur n'active rien.

## Validation locale reproductible (sans compte ni service externe)

    node --test qa/private-neutral-pages.test.mjs qa/private-vpc-worker.test.mjs qa/private-vfx-routes.test.mjs qa/site-private-entry.test.mjs qa/private-maintenance-client.test.mjs
    $env:WRANGLER_SEND_METRICS='false'
    $out=Join-Path $env:TEMP ('a21-build-'+[guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $out | Out-Null
    npx.cmd --offline -y wrangler pages functions build pages-neutral/functions --outdir $out --output-routes-path (Join-Path $out 'routes.json') --compatibility-date 2026-12-28 --compatibility-flag nodejs_compat

**19/19 PASS**, dont 6 tests A21 ; suite élargie avec A06, hardening client et présence **34/34 PASS**. Build offline Wrangler 4.177.0 compilé, manifest généré /* sans exclusions ; bundle JS généré exécuté en Node avec mocks pour racine, code d'invitation, JS, art, GET de salle et refus /admin sans recours à ASSETS. Chaîne réelle locale Pages→Worker→HTTP arbitre (port dynamique/DB mémoire) : ancien siège + nouveau siège sur **même match** après pause legacy, coup/pouvoir et anti-rejeu, refus auth, quota création commun à même IP ancien/neutre, nouvelle création, ressource et code client sans URL legacy. Client véritable en VM crée son invitation neutre, ne récupère pas le siège autre origine et rejoint légitimement une invitation avec le siège noir.

Les fixtures n'utilisent ni DNS public ni vraies parties. **Cette validation n'est pas un test binding Cloudflare/VPC véritable** ; Host/IP et quota réel à confirmer sur autorisation.

## Déploiement réversible — plan seulement, non exécuté

### Préparation

- Opérateur autorisé : confirmer que le nom Pages est disponible et réellement attribué au compte. Préparer projet Pages dédié Direct Upload, environnement production, exemple pages-neutral/wrangler.example.jsonc. Créer le fichier local pages-neutral/wrangler.jsonc (ignoré) depuis l'exemple après vérification nom/origine ; aucun secret dedans. Définir les secrets runtime sur les deux services sans les imprimer. Aucun compte/API consulté lors de cette mission.
- Commande future **sur autorisation uniquement** : depuis pages-neutral/ où se trouve wrangler.jsonc, exécuter wrangler pages deploy public --project-name <nom-validé>. Ne jamais déployer la racine du dépôt ou public/echiquier en tant que projet relais. Pas de source map serveur.
- Garder le Worker existant en workers_dev=true, preview_urls=false, PRIVATE_LEGACY_CREATION_PAUSED=false, PRIVATE_CREATION_PAUSED=false. Sauvegarder versions/hashes et procédure rollback. Pas de changement tunnel, VPC, port, DB, serveur ou moteur.

### Activation graduelle

1. Déployer d'abord Worker A21, anciennes routes intactes, origine neutre exacte et bridge secret. Vérifier ancien chemin lecture/ressources, zéro changement arbitre. Les routes neutres exigent proof et restent inutilisables sans binding.
2. Déployer Pages dédié, liaison PRIVATE_RELAY au **Worker existant**, config production seulement, fail-closed dans Pages Runtime. Vérifier racine/assets/Host/Origin/marqueur arbitre, absence CORS/cookies/redirections, IP et limites, et sur **autorisation explicite** une partie de recette identifiée sans utilisateurs réels. Vérifier copie du lien, réseau, deux sièges et reconnexion utilisent uniquement nom neutre ; ne pas annoncer un endpoint non vérifié. Mesurer métriques agrégées de consommation compte, sans inspecter une partie réelle.
3. Seulement après validation, publier le nouveau lien fixe dans le Relais depuis l'archive complète de production comme auparavant, comparer hashes hors jeu, tester preview puis promotion. N'inclure **ni** modules Worker/Functions, secrets, QA, config Pages dédiée **ni** fichier de recette API privée dans Pages principale.
4. Les invités existants restent sur leur ancienne URL. Le navigateur isole sessionStorage par origine et contexte d'onglet : impossible volontairement de transmettre un siège authentifié en changeant de domaine. **Jamais de redirection automatique de l'ancien domaine, jamais de jeton dans le lien, query, cookie intersite, URL fragment, localStorage global ou mécanisme de migration automatique.** Finir les parties existantes sur leurs onglets d'origine. Si création encore en attente, terminer ou attendre sa reprise avant pause ; la pause legacy empêche nouvelles créations anciennes mais laisse joindre et jouer. Un claim de création non reçu reste suspendu (client retente 5 min, peut expirer sans partie débutée). Le code de salon est partageable, pas un droit de reprendre un siège.
5. Pour désactiver ancien host, attendre absence réelle d'activité. On ne stocke volontairement aucune origine par partie : un match mixte ancien/neutre est possible. Donc drain agrégé conservateur : pause globale des créations des deux URLs, vérifier propagation/écoulement requêtes en vol, compter seulement salons non expirés par statut (SQL agrégé count(*) FILTER(WHERE json_extract(body,'$.status')='playing') et idem lobby, expires>Date.now()). Attendre lobby=playing=finished=other=0 naturellement ; un match déconnecté peut encore être repris 24h après dernière commande, absence de trafic ne prouve rien. Attendre aussi finished=0 (15 min) est obligatoire : une revanche peut relancer une partie malgré la pause des créations. Recompter juste avant la bascule et ne poursuivre que si le total agrégé est nul. Pas de suppression manuelle, lecture des corps ou identités. Drain des deux origines, pas seulement legacy.
6. Déployer workers_dev=false et preview_urls=false pour Worker cible (garder service binding et secret/Origin arbitre inchangés). Vérifier que binding neutre fonctionne alors que ancien endpoint n'est plus publiquement joignable ; vérifier absence d'autre route publique du Worker. Remettre ensuite pause commune false pour ouvrir uniquement origine neutre. Origine legacy de la configuration arbitre reste interne, jamais réexposée.

### Retour arrière

- Avant publication lien neutre : laisser ancien point/parties actifs, rollback Worker et Pages dédié si besoin, sans toucher DB.
- Après publication : ne jamais remettre de lien civil public par défaut. Maintenir l'origine neutre et son bridge/binding même si UI ou arbitre nécessitent rollback ; revenir aux assets compatibles précédents sans changer origine, puis Worker/version Pages compatible A21. Ne jamais restaurer vieille DB et effacer nouveaux matchs.
- Si l'origine neutre doit réellement fermer : pause et drain des deux accès, maintenir onglets existants ; afficher l'indisponibilité via lien neutre (pas de redirection civile), revenir à un état compatible, puis réouvrir. Si totalement inaccessible, l'objectif est de réparer à la même URL pour récupérer sièges, pas transférer jetons vers autre origine. Aucune garantie qu'un retour ancien domaine récupère session créée sur Pages. Aucune continuité promise pour page déjà fermée au-delà TTL.
- Liens précédemment diffusés, certains caches et historique Git déjà public peuvent conserver ancien nom. A21 évite toute **nouvelle exposition dans le jeu et ses liens**, ne garantit pas l'effacement des archives historiques. Ne pas réécrire Git, supprimer archives ou désactiver autres services sans autorisation.

## Budget prudent

Deux Workers impliqués n'implique pas automatiquement deux requêtes facturées (service bindings Standard) ; mesurer l'imputation réelle Free avant tout changement. Avec A06 nominal (68 polls/min/duel), quatre duels = 272 polls/min. Si double imputation, budget 100k/j à plein temps dure ~3h04 pour les seuls polls (50k chaînes). Si simple, ~6h08. Crédits partagés, assets, commandes, autres Workers et échecs réduisent les plafonds. VPC bêta sans garantie de tarif futur. Aucun passage auto en offre payante ni domaine acheté.
