# Préproduction privée — protocole et exploitation

**État au 28/12/2026 : G2 validé sur VPS isolé. Aucun domaine public, nouvelle ouverture de pare-feu ou modification du site public.** La branche est issue de l’alpha publique 0.16.5 et des corrections H19–H22. Les salons privés sont sans Vestiges, authentifiés par jetons de siège et toujours sans Koumei (66/67 Warframes déterministes).

## Deux modes volontairement distincts

### Recette isolée (premier déploiement recommandé)

- Une instance Node 24+, un seul processus, SQLite WAL sur volume dédié et durable, écoute **127.0.0.1 uniquement**. Aucun port de pare-feu, aucune modification du service Kaïros ni du Relais.
- Accès de recette par tunnel SSH authentifié, en relais du port local du serveur vers un port local de l’appareil autorisé. Le transport SSH est chiffré ; cette recette n’est pas encore le futur accès navigateur HTTPS des invités. Les 2 profils de navigation peuvent être testés sur le tunnel sans publier le service. Ne jamais communiquer une clé SSH à un invité.
- Autorisation du propriétaire requise avant installation/configuration distante. Confirmer l’existence de Node compatible ARM64, l’espace, l’état des services, la capacité et un port libre ; ne pas réutiliser une base existante. Pas de nouvelle ressource payante.

### Recette HTTPS derrière un reverse proxy (après choix d’un nom HTTPS validé)

Le serveur conserve la même écoute loopback. `PRIVATE_PUBLIC_ORIGIN` doit être exactement une origine HTTPS valide (sans chemin, slash final ni paramètres). `PRIVATE_PROXY_TOKEN` est un secret dédié de 32 octets aléatoires base64url, généré sur le serveur et non conservé dans Git. Les deux variables sont obligatoires ensemble. Le processus échoue au démarrage si le mode est mal configuré. Le proxy doit établir HTTPS avec un certificat valide et vérifier l’accès de recette (allowlist IP/VPN ou équivalent), ne pas exposer le port Node et écraser systématiquement les deux en-têtes internes.

- `Host` côté amont : `127.0.0.1:<port>` ; origine navigateur `Origin` conservée et vérifiée côté Node, obligatoire pour les mutations POST dans ce mode.
- `X-Private-Proxy-Token` : preuve du proxy (pas une valeur envoyée par le client). `X-Private-Client-IP` : adresse client réellement observée par **ce proxy de confiance**. Ne jamais transmettre un `X-Forwarded-For` arbitraire. Si une couche Cloudflare est ajoutée, n’utiliser qu’une identité d’origine validée par la configuration de cette couche ; vérifier la chaîne de confiance avant l’accès public.
- `Authorization: Bearer` est réservé au jeton de siège ; ne pas le détourner pour l’authentification HTTP de la recette. Utiliser une isolation réseau ou une barrière d’accès compatible avec cet en-tête.
- Limites serveur : 4 KiB JSON, 240 requêtes/minute/client, 1 200/minute globales, table rate-limit bornée, 40 commandes en queue, limite des connexions, 8 salles par défaut au lancement en mode proxy (`PRIVATE_MAX_ROOMS`), expiration des salles. Configurer en complément le reverse proxy et le système d’exploitation pour limiter débit, connexions, taille des requêtes et disque ; les quotas du processus seul ne suffisent pas à protéger une machine publique.
- Ne pas journaliser les corps d’admission ou les headers Authorization et preuve. Masquer les codes de salon dans les journaux d’accès ; journaliser seulement statut, durée et compteurs agrégés. `Referrer-Policy: no-referrer` et CSP restent actifs. Ne publier aucun état canonique ni graine.

## Exemple de service systemd (recette G2 installée ; voir résultats ci-dessous)

Fichier d’environnement privé `/etc/void-chess-preprod.env` appartenant à root, mode `0600`. Pour la recette loopback initiale, ne pas définir `PRIVATE_PUBLIC_ORIGIN` ni `PRIVATE_PROXY_TOKEN`; pour la recette HTTPS, ajouter les deux seulement lorsque le reverse proxy est prêt. Exemple non secret :

```ini
PRIVATE_PORT=18789
PRIVATE_DB=/var/lib/void-chess-preprod/rooms.sqlite
PRIVATE_MAX_ROOMS=8
```

Unité proposée (adapter le chemin Node réellement vérifié sur l’hôte) :

```ini
[Unit]
Description=Echiquier du Neant - preproduction privee
After=network.target

[Service]
Type=simple
DynamicUser=yes
StateDirectory=void-chess-preprod
WorkingDirectory=/opt/void-chess-preprod
EnvironmentFile=/etc/void-chess-preprod.env
ExecStart=/usr/bin/node server/private-server.mjs
Restart=on-failure
RestartSec=3
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ProtectKernelTunables=yes
ProtectControlGroups=yes
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6
UMask=0077
MemoryMax=192M
CPUQuota=50%
TasksMax=32

[Install]
WantedBy=multi-user.target
```

Les plafonds 192 Mio et 50 % sont des limites **candidates**, pas une consommation mesurée en production. Vérifier les cgroups, les ressources disponibles, les journaux et la stabilité avec deux joueurs et plusieurs salles avant toute ouverture. En cas d’arrêt, sauvegarde de la DB dédiée et restauration de l’ancienne release ; ne jamais supprimer une base active. Installation autorisée et réalisée ; voir le relevé G2 ci-dessous.

## Recette et critères de GO

| Gate | État attendu | Contrôle |
|---|---|---|
| G0 — local | GO candidat | `npm test` ; `npm run test:private-browser` : 2 Chrome, création/reprise, état et mouvement arbitré, 2 camps, captures, abandon/nulle, redémarrage Node/SQLite |
| G1 — transport local | GO candidat | `npm run test:private-proxy` : TLS avec certificat de test explicitement approuvé par le client, preuve d’amont, origine exacte, rejet de l’usurpation, rate-limit client/global, coup autorisé et refus hors-tour |
| G2 — VPS isolé | HOLD | Vérifier plateforme Node/ARM64, ports, limites, redémarrage, base dédiée, consommation, deux clients distants par tunnel chiffré, sauvegarde et retour arrière |
| G3 — HTTPS distant | HOLD | Domaine/certificat de confiance, isolation de recette, reverse proxy, IP et origine, client réel, essais d’abus, non-diffusion du jeton, mesures p95 de synchronisation et mémoire |
| G4 — invitation publique | HOLD | Approbation du propriétaire, deux clients hors réseau privé, contrôle indépendant de la frontière, politique de quotas/capacité, procédure d’arrêt ; Koumei exclue |

Le dernier état de l’arbitre reste la seule source des actions légales. Le rendu des cartes, captures et déplacements utilise uniquement la projection publique (identités visibles et état confirmé). Aucun moteur de simulation clandestin ni code RNG ne doit être servi par l’arbitre. Pas de récompense en mode réseau.

## Mesure de charge exploratoire indépendante

`npm run test:private-load` : sur le PC Windows, 8 salles Mag/Volt simultanées, 16 sièges, un coup légal par salle et 3 vagues de lectures concurrentes (104 requêtes, 48 lectures mesurées). Premier passage : pic RSS observé 113 Mio, p95 235 ms sur cette rafale locale. SQLite en mémoire, processus de test unique, pas de réseau distant, pas de charge prolongée ni de preuve de capacité VPS. Cette mesure justifie seulement de tenter la recette G2 avec plafond candidat et de mesurer de nouveau sur l’hôte.

## 28/12/2026 — relevé G2 sur VPS Oracle ARM64

- Code arbitre déployé : `9eb23e2d29931814351766752b2b8603b43d9b65` ; archive vérifiée SHA-256 sur l’hôte. Node LTS 24.24.0 ARM64 isolé sous `/opt/void-chess-preprod/runtime/bin/node` ; archive officielle et manifeste vérifiés par la clé de publication officielle et SHA-256. Aucune installation Node globale.
- Service `void-chess-preprod.service` démarré et activé au boot ; utilisateur dynamique, base WAL dédiée dans `/var/lib/void-chess-preprod`, écoute strictement `127.0.0.1:18789`, IPAddressDeny=any / IPAddressAllow=localhost, plafond 192 Mio, 50 % d’un cœur, 32 tâches. Tests de codec, arbitre et charge de staging réussis sur ARM64. Aucun changement de pare-feu, aucune nouvelle ressource, site public inchangé. Les PID et états des huit services applicatifs préexistants sont restés identiques avant/après recette.
- Test réel de deux profils Chrome isolés sur l’arbitre VPS à travers un tunnel SSH : création/admission récupérées après perte de réponse, mouvement classique, pouvoir, retour en jeu, notification et animation adverse, redémarrage effectif du processus systemd, conservation de l’action 2, accord de nulle, pièces spéciales, aucune erreur JavaScript. Réussi.
- Charge exploratoire du **service systemd réel**, SQLite sur disque : 8 salons / 16 sièges, un coup chacun, 104 requêtes de jeu, 48 lectures en trois rafales (p95 1 017 ms sur ce test loopback), 9e salon refusé (429), état sans jeton refusé (401). Pic mémoire cgroup 49 000 448 octets (~46,7 Mio), plafond 192 Mio, 11 tâches, 0 OOM, 0 redémarrage involontaire. Mesure ponctuelle, pas un test Internet ni un SLA.
- Sauvegardes des bases de navigateur et de charge : SQLite backup et integrity_check=ok, fichiers originaux de recette conservés sous `/var/backups/void-chess-preprod` (root uniquement). Base de service neuve, 0 salon après rotation hors service, intégrité OK. Le service reste actif et la recette est accessible depuis le PC autorisé à travers un tunnel SSH local, sans accès direct des invités.

### Exploitation et retour arrière

Arrêt sûr : `sudo systemctl disable --now void-chess-preprod.service` ; conserver la base, les sauvegardes et la release. Pour réactiver le candidat inchangé : `sudo systemctl enable --now void-chess-preprod.service`. Avant toute restauration de SQLite, arrêter le service, vérifier la sauvegarde, conserver la base courante et restaurer dans le répertoire dédié uniquement ; rétablir les permissions de l'utilisateur dynamique et vérifier l’intégrité après redémarrage. Ne pas exposer le port de l’arbitre. G3 (HTTPS d’accès invité avec frontière de confiance) et G4 restent HOLD ; il faut une décision séparée avant toute exposition hors tunnel.
