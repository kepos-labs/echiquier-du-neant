# A12 — parité visuelle des duels privés

## Ce qui est réutilisé

Le catalogue pur `public/echiquier/art-catalog.mjs` est désormais la source
unique des mappings d'art du solo et du PvP. Le client privé reçoit uniquement
ce catalogue de présentation, pas le moteur. Il utilise les WebP 96/192
existants, via srcset 1x/2x :

- 23 unités / objets réellement mappés (dont le ballon de Follie) ;
- 16 sols et 14 structures, déterminés par `terrainKind` / `mode` de
  la projection de l'arbitre, pas par l'icône sémantique ;
- 9 familles de statuts existantes, même priorité d'accent que le solo ;
- 10 icônes de ressources réellement mappées, à côté du texte public
  de quantité/file/valeur (jamais de valeur reconstruite).

Le plateau conserve sa grille, ses symboles, états de sélection, cibles
calculées par l'arbitre et les fiches A09. Les images sont décoratives,
sans interaction ni animation ajoutée ; le symbole/texte ne dépend pas du
chargement d'un WebP. Les états réduits et les contrastes forcés restent
compatibles. Une pièce capturée n'acquiert pas de statut. Le ballon sur
une case ne vient que d'un conteneur ballon publié avec son origine.

Ne sont pas extrapolés : mécanismes dont la projection ne livre pas l'état
ou l'origine, variantes graphiques de statut inutilisées en solo, décors
non mappés et planche d'impacts (A13 séparé). Pas de changements moteur,
persistance, polling, invitations, identité, auth ou règles de jeu.

## Frontière HTTP

Le serveur, le gate temporaire (code seulement) et le Worker importent
le même prédicat d'allowlist : 72 clés connues, deux tailles par clé,
soit 144 chemins littéraux. Seul module JS supplémentaire :
`GET /private-art-catalog.mjs`. Toute casse incorrecte, taille autre,
nom non inscrit, fichier source du moteur, décor non exposé, query ou
chemin brut non canonique est refusé. Ne jamais substituer une regex
ouverte sur le répertoire art. Sur Worker, le chemin vu par Fetch est
déjà canonisé ; même alors, seule une entrée exacte de la liste peut
atteindre l'arbitre loopback. Aucun CORS ni changement de preuve proxy.
Pas de cache pour les réponses des joueurs ; le Worker conserve no-store.

## Déploiement à préparer, pas effectué

- Publier ensemble solo `art.mjs` et le nouveau `art-catalog.mjs` sur
  le site statique, avec invalidation/version des modules si nécessaire.
- Le Worker stable doit être **bundlé avec art-catalog.mjs** (Wrangler
  le fait lors du build) ou transmis avec ses modules correctement résolus
  si upload API multipart. Ne pas uploader le seul fichier Worker.
- Copier sur le futur serveur candidat le catalogue, les WebP existants,
  le client privé/CSS et le serveur compatibles. Le routeur privé doit
  servir le module sous /private-art-catalog.mjs.
- Planifier le remplacement ou redémarrage du processus de production
  exclusivement hors parties / sur instance isolée et vérifier la reprise ;
  aucune opération sur un match ou la recette active pendant cette tâche.
  Déployer d'abord le Worker étendu, dont les anciennes routes utiles
  restent disponibles ; ensuite le serveur + client. Le Worker et le
  serveur doivent partager la même version du catalogue.
- Rollback : rétablir d'abord le client/serveur ancien (avec anciens
  modules), puis le Worker ancien ; ne toucher ni DB ni secrets.
- Le gate temporaire est inclus seulement pour cohérence de code ;
  ne pas l'activer ou redémarrer pour A12.

## Recette locale

`node --test qa/private-vfx-routes.test.mjs qa/private-vpc-worker.test.mjs` :
toutes les ressources allowlistées via le vrai serveur loopback et le
binding factice Worker, requêtes négatives et politique no-store.
`node qa/private-gate.test.mjs`, `node qa/vfx.test.mjs`,
`node qa/art-browser.test.mjs`, `node qa/private-browser.test.mjs`,
`npm test` : vérifier rendu réel en deux Chrome headless, desktop/mobile,
actions validées par le moteur, fallback d'image sans perte de glyphes,
et invariants A09. Le cloud et les URL publiques ne sont pas testés ici.

Build local vérifié avec Wrangler 4.177.0, `deploy --dry-run` et une
configuration VPC entièrement fictive : exit 0, bundle 6.57 KiB (gzip
2.57 KiB), catalogue intégré (jadeWell et follie_balloon présents, aucun
import relatif de ce catalogue restant). Aucune connexion au compte,
aucun secret ni publication. Le fonctionnement Cloudflare réel reste
à vérifier lors de la recette isolée.
