# Relais prive permanent : Worker + VPC Service (beta)

Le Worker est un relais HTTP minimal; l'arbitre Node conserve toute autorite sur
les salons, les sieges et les coups. Aucun compte n'est demande aux joueurs.
Le sous-domaine `workers.dev` dedie est stable tant que le Worker et le
sous-domaine du compte sont conserves. Ce dispositif ne remplace ni ne modifie
le Quick Tunnel temporaire actif.

## Contrat et configuration (operateur uniquement)

1. Depuis le tableau de bord Workers VPC, creer un **tunnel nomme dedie**,
   sans application publiee ni route publique. Le connecteur s'execute sur la
   meme machine que l'arbitre (cloudflared >= 2025.7.0, transport QUIC, UDP
   sortant 7844). Conserver le jeton du connecteur hors Git; ne pas reutiliser
   le service du Quick Tunnel actif.
2. Creer un **VPC Service HTTP**, tunnel dedie, IPv4 `127.0.0.1`, port HTTP
   `18794` uniquement; ne pas configurer HTTPS sur l'arbitre loopback. Aucun
   VPC Network binding ni CIDR/port supplementaire. Ce choix permet de n'exposer
   qu'une seule cible.
3. Copier `worker/wrangler.example.jsonc` vers
   `worker/.env.wrangler.jsonc` (ignore par Git); remplacer uniquement le
   sous-domaine de compte et l'identifiant du VPC Service. L'origine finale doit
   etre une origine HTTPS exacte sans barre finale. Garder les URLs de preview
   desactivees. Le nom du Worker doit correspondre a l'URL.
4. Generer un secret aleatoire de 32 octets encode base64url (43 caracteres)
   dans le gestionnaire de secrets de l'operateur; ne pas l'imprimer, ni l'envoyer
   dans la conversation, ni l'inclure dans un fichier versionne. Cote Worker,
   renseigner `PRIVATE_PROXY_TOKEN` en tant que secret (pas dans `vars`).
   Deployer avec la configuration locale (le Worker refuse tout trafic si le
   secret manque); si necessaire, ajouter le secret via
   `wrangler secret put PRIVATE_PROXY_TOKEN --config worker/.env.wrangler.jsonc`
   apres avoir cree le Worker. Utiliser une version recente de Wrangler
   supportant `vpc_services`, verifier d'abord le schema; aucun paquet n'est
   necessaire pour tester ce relais dans Node.
5. Pour l'arbitre permanent, utiliser une instance **distincte** avec DB
   persistante dediee, `PRIVATE_PORT=18794`, `PRIVATE_PUBLIC_ORIGIN` identique
   a l'origine Worker et `PRIVATE_PROXY_TOKEN` identique au secret Worker.
   Le processus Node doit ecouter exclusivement sur `127.0.0.1`; ne pas
   reutiliser le port, la DB ou le secret de la recette temporaire.

Les roles Cloudflare sont Connectivity Directory Admin pour creer le VPC
Service, Connectivity Directory Bind ou Admin pour y attacher un Worker;
Cloudflare Tunnel Write pour creer le tunnel; permissions Workers pour creer
et deployer le Worker. L'operateur doit verifier l'acces a Workers VPC sur le
compte existant. L'Access/Zero Trust authentifiant les usagers n'est pas
necessaire pour ce montage. **Ne pas** souscrire de plan ou fournir de moyen
de paiement pour contourner un blocage.

## Frontiere de securite

- Le Worker valide l'origine de l'URL HTTPS et le Host s'il est present,
  puis exige une origine HTTP exacte sur chaque POST. Un Origin present sur
  GET doit aussi correspondre.
- Le VPC Service est lie a l'URL amont fixe `http://127.0.0.1:18794`.
  Aucun fetch global, proxy libre, destination venant du client, CORS ou
  redirection suivie. GET limite aux ressources du duel et vues des salons,
  POST limite aux creations, jointures et commandes. Seule query admise:
  `/?room=<16 chiffres hexadecimaux>`; aucun jeton de siege dans l'URL.
- Le Worker prend `CF-Connecting-IP` sur la requete d'entree Cloudflare et
  valide sa syntaxe; il ne transmet ni cookies ni headers proxy envoyes par
  le client. Les headers `x-private-client-ip` et
  `x-private-proxy-token` sont reconstruits; Node les valide a nouveau.
  L'IP est une cle de limitation de debit, pas une identite, et ne suffit
  jamais a authentifier un siege. Un client non navigateur peut fixer son
  Origin; Node impose donc aussi les quotas et les Bearer pour chaque siege.
- Le Bearer reste intact et prive. Les POST sont bornes a 4 Kio avant transfert,
  comme Node. Les reponses utilisent no-store, no-referrer, nosniff,
  anti-framing, sans CORS ni Set-Cookie; les marqueurs de protocole de
  l'arbitre restent disponibles pour le client.
- Aucun log applicatif Worker ne contient IP, lien, secret ou Bearer.
  Ne pas activer un journal de requetes contenant ces donnees. Ne jamais
  enregistrer les jetons ou les claims de siege.
- Ne pas affaiblir les verifications Node si la transmission de Host ou d'IP
  par le binding reel differe des tests locaux. Le marqueur
  `x-private-arbiter: 1` est reserve a l'arbitre.

## Recette obligatoire avant ouverture publique

`node --test qa/private-vpc-worker.test.mjs` (binding factice, sans reseau)
puis `npm test`. Localement ces tests ne prouvent pas le comportement du
binding Cloudflare reel.

Sur une instance dediee, verifier avec le vrai Worker et le vrai tunnel:
- 200 sur /, /roster, les trois ressources client et les images; invitation
  avec query room; aucune cache ni fuite de cookie;
- creation anonyme, deux navigateurs avec IP distinctes et deux sieges,
  refus du troisieme, commandes et reconnexion apres redemarrage;
- test de mauvais Origin, IP/proxy falsifies, chemin arbitraire, secret
  absent/invalide, aucun acces direct au port VPS; verifier sans exposer
  les secrets que Node voit le Host loopback et l'IP effective;
- panne tunnel/arbitre => 502/indisponibilite, jamais fallback public;
  verifier les limites de debit et la restauration automatique.
- rollback: desactiver le Worker public et arreter uniquement le service
  dedie; ne pas toucher a la recette temporaire.

## Quotas / limites (documentation au 28/12/2026)

Workers VPC est gratuit pendant sa beta ouverte, **sans garantie de tarif
apres la beta**. Les limites Workers Free restent applicables: 100 000
requetes/jour au niveau du compte (partagees avec les autres Workers), CPU
10 ms par invocation. Le polling des deux navigateurs et les images comptent
dans ce budget; un simple proxy ne garantit pas la disponibilite face a un
abus public. Surveiller la consommation et le quota partage. Conserver les
limites globales et par IP de l'arbitre; ne pas activer une facturation
automatique. Workers.dev est destine aux projets personnels/non critiques.

Sources officielles:
- https://developers.cloudflare.com/workers-vpc/get-started/
- https://developers.cloudflare.com/workers-vpc/configuration/vpc-services/
- https://developers.cloudflare.com/workers-vpc/configuration/tunnel/
- https://developers.cloudflare.com/workers-vpc/api/
- https://developers.cloudflare.com/workers-vpc/platform/pricing/
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/
- https://developers.cloudflare.com/fundamentals/reference/http-headers/
- https://developers.cloudflare.com/cloudflare-one/setup/

## Pause temporaire des admissions (maintenance planifiée)

Le switch Worker optionnel `PRIVATE_CREATION_PAUSED` est une chaîne : **uniquement**
`"true"` suspend les créations, `"false"` ou l'absence de variable rendent
le comportement normal (pas de conversion implicite). Exemple de configuration
fourni à `"false"`; ne jamais activer dans un déploiement ordinaire.

Pendant la pause, seul `POST /rooms` qui a passé les contrôles habituels du
Worker (configuration/secret/binding, Host/origine/IP, chemin/méthode, limite
de corps) reçoit **503 MAINTENANCE**, `Retry-After: 10`, no-store et protections
inchangées. Aucun appel VPC, aucun marqueur `x-private-arbiter`, aucune donnée
persistée. Le Worker ne duplique pas la validation métier du JSON, qui reste
du ressort de Node. Les GET (dont état authentifié, assets, roster), les
jointures et les commandes continuent via la frontière normale ; un claim de
création en reprise est également suspendu jusqu'à réouverture.

Le client existant conserve le claim pendant la pause, avec son backoff
réseau borné et sa reprise automatique (jusqu'à 5 min) ; il ne perd pas un
siège déjà authentifié. La réponse 503 affiche actuellement le message
générique d'attribution en attente ; le Retry-After de 10 s est indicatif
pour les clients HTTP, le client existant applique son backoff réseau
2–10 s et ne lit explicitement Retry-After que pour 429. Ce comportement
a été testé sans modifier le client. Le Worker garantit l'absence de
création même si une tentative revient plus tôt.

Ordre opératoire **uniquement après autorisation de la maintenance** :

1. Vérifier les compteurs d'état agrégés avant intervention (lecture SQLite
   read-only, `expires > Date.now()` en ms) :
   ```sql
   SELECT
     count(*) FILTER (WHERE json_extract(body,'$.status')='lobby') AS lobby,
     count(*) FILTER (WHERE json_extract(body,'$.status')='playing') AS playing,
     count(*) FILTER (WHERE json_extract(body,'$.status')='finished') AS finished
   FROM rooms WHERE expires > ?;
   ```
   Ne jamais afficher codes de salons, jetons, corps de partie ou journal.
   Une partie jouée dont les deux sièges sont déconnectés reste active jusqu'à
   24 h ; absence de trafic ne signifie pas absence de partie.
2. Préparer et sauvegarder le bundle/versions antérieurs. Activer la variable
   côté Worker en gardant exactement les mêmes routes/binding/secrets.
   Confirmer que le nouveau trafic création est arrêté, laisser le trafic
   des salons/parties existants continuer, attendre la propagation et
   l'écoulement des requêtes antérieures (au moins deux fenêtres de 10 s de
   requestTimeout). Revérifier les compteurs ; en cas de lobby ou partie
   active, attendre naturellement ou annuler la maintenance en désactivant
   la pause. Ne jamais fermer ni supprimer une partie pour accélérer.
3. Quand lobby=playing=finished=other=0, arrêter gracieusement l'arbitre dédié seulement ;
   contrôler à nouveau les compteurs sur la DB arrêtée pour écarter la
   course. Si un salon non expiré est apparu, redémarrer l'ancien service
   immédiatement. Le zéro des salons terminés non expirés (TTL 15 min) est obligatoire : une revanche peut relancer une partie malgré la pause des créations.
   A12 visuel et correctif moteur A11 sont des lots distincts.
4. Sauvegarder SQLite de manière cohérente hors activité, préparer les
   fichiers/hashes, redémarrer le nouvel arbitre avec anciennes ressources
   toujours disponibles. Élargir ensuite la liste précise de routes Worker
   en gardant la pause, puis activer l'UI versionnée qui utilise les nouveaux
   assets. Tester état/ressources, refus et relecture de configuration
   avant de rouvrir ; aucun nouveau salon de test en production sans
   autorisation. Ne modifier ni le tunnel, ni la recette temporaire.
5. Pour réouvrir, remettre explicitement `"false"` ou retirer la variable,
   confirmer propagation et reprise d'admission. Sur échec, conserver la
   pause pendant retour arrière : ancienne UI d'abord, ancien Worker
   compatible ensuite, ancien serveur/assets après vérification. Préserver
   la DB courante ; ne jamais écraser des parties nouvelles avec une
   sauvegarde. Un retour à une ancienne révision moteur après réouverture
   impose un nouveau drain si des parties de la nouvelle révision existent.

Validation locale : `node --test qa/private-vpc-worker.test.mjs qa/private-maintenance-client.test.mjs`.
Aucune manipulation du compte ou de la production n'est requise pour ces tests.
