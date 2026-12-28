# Alpha 0.14 — Vestiges du Néant

Candidat local issu du commit public alpha 0.13 `e4f7f96`. 67 Warframes, 201 pouvoirs, cinq paliers. Aucun changement de formation ou de règle d'un pouvoir ; seul le nombre de pouvoirs utilisables varie en mode Progression. Le mode Découverte est la valeur par défaut et conserve toutes les fonctionnalités du laboratoire, sans gain de Vestiges.

## Économie

| Palier | Châssis (formation, passif, mineure) | Intermédiaire | Majeure | Total |
|---|---:|---:|---:|---:|
| P1 (3) | 0 | 60 | 120 | 180 |
| P2 (14) | 200 | 80 | 150 | 430 |
| P3 (24) | 350 | 120 | 200 | 670 |
| P4 (21) | 550 | 160 | 280 | 990 |
| P5 (5) | 900 | 200 | 350 | 1450 |

Total brut : 50 680 Vestiges hors primes de maîtrise. Mag, Volt et Excalibur démarrent avec leur Mineure. Les achats sont séquentiels : châssis, intermédiaire, majeure, jamais de double achat. Trois kits complets donnent accès aux Anomalies, également pour le choix de l’adversaire en Progression. Une première complétion de kit rend 50 Vestiges, automatiquement lors de l'achat final.

Seul le mode Progression contre le Céphalon Normal donne des Vestiges. L'adversaire reçoit exactement autant de pouvoirs débloqués que le joueur, indépendamment de la Warframe adverse sélectionnée. Le moteur refuse les pouvoirs verrouillés, y compris les actions gratuites issues d'un pouvoir inaccessible. Mat/pat et nulle par rois seuls tiennent compte de ces verrous. Le joueur peut toujours faire des coups classiques. Test rapide, duel local, Découverte et annulation de duel ne donnent rien.

- Victoire : 120, nulle : 85, défaite par mat : 65, même si rapide et légitime.
- Bonus d'affinité : 20 si le kit joué était incomplet au début du match.
- Première victoire de la date civile locale : 40.
- Abandon explicite : aucune récompense avant huit tours complets des deux camps ; ensuite 65 + affinité éventuelle. Aucun contrat n'avance avec un abandon. Le bouton Nouvelle partie annule et ne crédite aucun Vestige.
- Trois contrats persistants : jouer deux parties terminées, lancer six pouvoirs consommant le tour en parties terminées (cumul, hors actions bonus), gagner une partie avec une Directe. Chaque contrat donne 100 Vestiges une fois arrivé au seuil. Renouvellement manuel une fois par date civile locale, uniquement des contrats terminés ; la progression des autres est conservée.

## Stockage et limites

Le document JSON versionné `echiquier-du-neant.profile.v1` est stocké dans `localStorage` pour cette origine. Inventaire, solde, registre par identifiant de duel, achats, contrats et dates sont persistants. Achats et gains sont validés ensemble puis écrits en une opération de stockage. Le registre rend une seconde tentative de créditer le même duel sans effet. Une sauvegarde qui échoue n'est pas considérée réussie ; un profil illisible n'est pas écrasé et Découverte reste accessible. Les parties en cours ne sont pas sauvegardées : un rechargement les annule sans gain. Plusieurs onglets peuvent relire le même profil, mais il n'y a pas de serveur ni de transaction concurrente garantie entre onglets ; privilégier un seul onglet de progression.

Ce système est exclusivement local, modifiable via les outils navigateur, lié au navigateur et au site d'origine. Vider les données de site, changer de navigateur ou d'appareil perd l'accès à ce profil ; aucune garantie de restauration, anti-triche, synchronisation ou récompenses certifiées ne peut être assurée. Aucune valeur monétaire, microtransaction, Twitch, OAuth, PvP en ligne ou serveur. La difficulté Normal est la seule implémentée ; pas de faux multiplicateurs Facile/Difficile sans IA distincte. L'équilibrage de la courbe reste à faire sur des parties réelles.

## QA

Tests purs (`qa/progression.test.mjs`) : prix et total, achat en ordre, prime unique, seuil de maîtrise P5, sauvegarde/reload, refus de double crédit, récompenses, contrats et renouvellement, mode rapide sans gain, échec de stockage, verrous moteur dans un vrai échec et mat à pouvoir de secours, refus des free actions dépendantes et nulle rois seuls sans résurrection. Tests Chromium intégrés : 67 cartes et filtres, achats puis rechargement local, choix des châssis, verrou visuel et effectif du kit, annulation et abandon prématuré, huit tours complets réels contre CPU puis gain de 85 et rechargement sans double crédit, exclusion des modes non admissibles, correctif ARIA Hémorragie. Le compte QA est artificiellement doté de Vestiges pour vérifier les achats ; aucune donnée réelle n'est utilisée. Captures locales non versionnées `qa/shop-desktop.png`, `qa/shop-mobile.png`.

Test de matrice des kits (`npm run test:kit-matrix`) : 201 configurations (67 × trois niveaux), deux couleurs, 402 emplacements verrouillés et 804 déverrouillés ; la génération d’actions ne modifie pas le snapshot. Simulation longue : 67 parties, 2 144 actions, 792 pouvoirs et 11 actions bonus.

Validation finale : 539 lignes PASS (536 cas existants et trois groupes de progression), deux parcours Chromium et vérification d’un abandon après huit rondes (+85 Vestiges puis rechargement sans double crédit). Matrice complète : 4 489 confrontations, 26 933 actions, 15 945 pouvoirs, 0 bonus sur ce parcours. Déploiement Cloudflare Pages du 28/12/2026 vérifié après propagation : les 59 fichiers publics correspondent octet pour octet à l’archive ; l’interface publique propose les deux modes et les 67 fiches de boutique.
