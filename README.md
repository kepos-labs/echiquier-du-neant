# Échiquier du Néant

**Le jeu des rois, réinventé par les Tenno.** Échecs tactiques asymétriques inspirés de Warframe : 67 Warframes, 201 pouvoirs principaux, cinq paliers. Chaque camp choisit sa formation, son passif et son arsenal. Une capacité remplace le coup du tour, sauf les actions gratuites ou bonus explicitement prévues par le kit.

[**Jouer à l’alpha publique**](https://archimedean.pages.dev/echiquier/) · [Feuille de route](docs/ROADMAP.md) · [Roster complet](docs/ROSTER-0.20.md)

**Alpha 0.22.0 / Conclave 0.23.0 (moteur 0.14.7)** : Académie guidée, laboratoires de rejeu et d’autonomie, spectateurs privés et cadence optionnelle. Les mécaniques du duel 1v1 sont conservées.

## Jouer aujourd’hui

| Mode | Accès | Récompenses |
|---|---|---|
| Découverte | Tous les kits ; duel sur le même appareil ou contre le Céphalon | Aucune |
| Progression | Solo contre le Céphalon Normal, qui utilise autant de pouvoirs que le joueur | Vestiges, contrats et maîtrise |
| Conclave | Duel privé en ligne par invitation, sans compte ([ouvrir](https://echiquier-du-neant-duels.pages.dev/)); roster selon le serveur et le salon | Aucune |

En Découverte, toutes les Warframes sont accessibles, y compris les Anomalies ; les pouvoirs respectent leur délai initial. Les exercices de l’Académie permettent de s’entraîner dans des positions préparées. En Progression, les trois Starters sont offerts avec leur Mineure ; la boutique permet d’acquérir les châssis, l’Intermédiaire puis la Majeure. Trois kits complets ouvrent les Anomalies. Le profil est stocké localement dans le navigateur, sans compte ni synchronisation. Les parties locales en cours ne sont pas reprises automatiquement ; leurs journaux IA sont conservés localement et exportables. Les salons PvP sont arbitrés côté serveur et les sièges peuvent être repris avant leur expiration. Dans la 0.20, le créateur choisit Blancs ou Noirs ; une revanche acceptée par les deux joueurs ramène au même salon, avec nouvelle préparation et confirmation Prêt.

### Roster et complexité

| Palier | Effectif | Principe |
|---|---:|---|
| P1 · Starters | 3 | Mag, Volt, Excalibur |
| P2 · Directes | 14 | Formation standard, capacités directes |
| P3 · Spécialistes | 24 | Terrains, états persistants, ressources ou invocations |
| P4 · Asymétriques | 21 | Formations de départ ou unités modifiées |
| P5 · Anomalies | 5 | Topologie, stockage hors-plateau, autonomie ou hasard |
| **Total** | **67** | **201 pouvoirs principaux** |

Le palier exprime la complexité, pas une hiérarchie de puissance.

### Règles essentielles

- Une action valide ne laisse jamais son Roi en échec. Un pouvoir peut parer l’échec ; mat et pat prennent en compte tous les coups et pouvoirs légaux.
- Charges par partie, CD en tours personnels, seuil de disponibilité initiale T. Certains passifs et ressources peuvent modifier ces paramètres.
- Les formations atypiques, pièges, portails, protections, changements de plan et réductions de portée modifient les règles classiques. Les règles et descriptions de chaque kit sont accessibles depuis les archives Orokin.
- Promotion et en passant réservés aux coups classiques, dont la Mutation de Nidus. La triple répétition prend en compte les ressources et le terrain ; Rois seuls ne termine pas une partie si une résurrection pertinente reste possible. Ember peut encore obtenir des Flammes si une source subsiste.
- Chaque action est simulée par le moteur ; l’interface montre les conséquences et états, les pièces, terrains, ressources et invocations. Les cartes des deux arsenaux affichent leur description, charges, CD et seuils ; celles de l’adversaire servent uniquement à l’inspection.

## Dernières versions

- **0.23 (Conclave) :** cadence optionnelle, spectateur sur consentement des deux joueurs, conservation des manches et reprise réseau ; parties privées anonymes et sans Vestiges.
- **0.22 :** consignes guidées avec mises en évidence et actions verrouillées, exercices d’autonomie, rejeu interactif isolé, Codex solo consultable, interface mobile et observatoire local de l’équilibrage.

- **0.21.1 :** cartes de difficulté, configuration épurée et bouton de duel centré ; Conclave inchangé.
- **0.21 :** nouvel accueil avec chemins Solo, Multijoueur et Académie ; 341 exercices interactifs sur les 67 Warframes, progression pédagogique locale, aucun gain de Vestiges. Règles moteur inchangées.

- **0.20 - Version précédente auditée :** pièces Orokin/obsidienne pour les deux camps, historique interactif, choix du camp et revanche dans le même lobby ; audit individuel des 201 pouvoirs, 839 tests d'audit réussis, moteur 0.14.7. Six arbitrages cohérents documentés dans [Règles 0.20](docs/AUDIT-020-R4-ARBITRAGES.md).

- **0.19 - Version précédente :** équilibrages, lisibilité et stabilité du Conclave, révision 0.14.2.

- **0.17 et 0.18 :** profil local, sauvegarde/export, améliorations des aperçus et interactions, interface et arbitre des duels.

- **0.16.7 - Conclave et règles :** atlas PvP, fiches du Codex, impacts confirmés, audit local des rejeux ; moteur 0.14.1 (Venari et répétition/en passant), anciens journaux exportables séparément.

- **0.16.6 - Duels privés permanents :** création et invitation anonymes, panneaux contextuels, journal IA local, synchronisation adaptative.

- **0.16.5 - Sélecteurs Orokin :** menus natifs personnalisables, choix regroupés par palier, codex interactif au survol, au clic et au clavier ; repli natif sans perte des filtres.

- **0.16.4 - HUD harmonisé :** prises des deux camps alignées ; inspecteur et journal sous le plateau, commandes de fin de partie en dessous.

- **0.16.3 - HUD face à face :** arsenaux Blancs/Noirs fixes, prises sous chaque camp, annonce flottante de tour et mouvements animés selon les identités réelles du moteur. Respect du mode Effets réduits.

- **0.16.2 - Fin de partie et stabilité :** cartes interactives stables au clic, abandon et proposition de nulle ; accord local ou décision du Céphalon (huit tours complets minimum, position matérielle non favorable). Les nulles négociées ne rapportent aucun Vestige.

- **0.16.1 — Codex et arsenal :** guide du joueur à jour, tableau des cinq paliers, cartes de pouvoir lisibles pour les deux camps et inspection adverse épinglable ; suppression des infobulles natives sur ces cartes.
- **0.16 — Archives Orokin :** sélection à deux terminaux animés, passifs, formations et pouvoirs issus du roster ; animation désactivable et respect des préférences de mouvement réduit.
- **0.15 — Illustrations tactiques :** 22 types d’unités et invocations, terrains, statuts et ressources représentés visuellement ; formes et badges préservés pour la lisibilité.
- **0.14 — Progression locale :** boutique, trois contrats persistants, Vestiges, maîtrise et kits progressifs, sans dépenses réelles.
- **0.13 — HUD tactique :** inspecteur, prévisualisations, ressources, dock hors-plateau et interface responsive.
- **0.12 — Roster complet :** 67 Warframes, 201 pouvoirs et cinq paliers.

## Suite du projet

1. Duels privés permanents par invitation en ligne, arbitre serveur et reprise de connexion. Prochaines priorités : validation sur deux réseaux réels, amélioration de l’expérience et des règles ; Koumei dispose d'un profil à dés engagés testé localement ; sa disponibilité publique dépend de la configuration du serveur.
2. Alpha 0.24 : comptes facultatifs, nouvelle progression synchronisée et Vestiges arbitrés côté serveur. Les anciens profils locaux ne seront pas importés.
3. Alpha 0.25 : prototype à quatre camps (1v1v1v1 et 2v2), coins destructibles à expérimenter.
4. Équilibrage en playtest, augments, animations d’impact et amélioration du Céphalon.
5. Matchmaking et intégration Twitch ultérieure, sans microtransactions.

## Développement local

Prérequis : Node.js 24 ou supérieur ; aucune dépendance npm à installer.

```sh
npm run dev
npm test
npm run test:browser
npm run test:matrix
npm run test:deep
npm run test:kit-matrix
npm run test:022-browser
npm run test:023-browser
```

Ouvrir http://localhost:8788/echiquier/. Le test navigateur utilise Chrome/Chromium installé ; définir `CHROME_PATH` si nécessaire. Les tests s'exécutent sur une instance locale isolée, sans compte ni données privées.

## Documentation

- [Roster actuel et règles](docs/ROSTER-0.20.md), [audit initial des invariants](docs/ALPHA-05-AUDIT.md).
- [HUD et prévisualisations](docs/ALPHA-13-HUD.md), [progression locale et économie](docs/ALPHA-14-PROGRESSION.md).
- [Direction artistique](docs/VFX-DIRECTION.md), [intégration des illustrations](docs/VFX-INTEGRATION.md), [archives Orokin](docs/superpowers/specs/2026-12-28-orokin-draft-design.md).
- [Feuille de route](docs/ROADMAP.md) ; les versions historiques sont conservées dans `docs/`.
- `public/echiquier/` : moteur et interface autonomes ; `qa/` : tests moteur et navigateur.

Le déploiement du Relais est indépendant du dépôt. Les changements sont vérifiés en local avant intégration à la route `/echiquier/`. Aucun pipeline payant n'est configuré.

## Contributions et licences
Projet communautaire non officiel, sans affiliation à Digital Extremes. Warframe et ses personnages appartiennent à leurs ayants droit. Aucun asset propriétaire du jeu n’est inclus.

Le dépôt est public pour suivre son développement ; la licence du code original reste à choisir. Le composant tiers chess.js 1.4.0 est distribué sous [BSD-2-Clause](public/echiquier/LICENSE-chess.txt) avec sa notice.

### Laboratoire local des duels privés

- `npm run dev:private` : arbitre + interface locale uniquement (`http://127.0.0.1:8789/`), SQLite privé ignoré par git.
- `npm run test:private-codec` ; `npm run test:private-server` ; `npm run test:private-browser` : vérifications moteur, contrat HTTP, deux profils Chromium indépendants.
- [Contrat et limites](docs/PRIVATE-SERVER-PROTOTYPE.md). Koumei est contrôlée par le profil réseau à dés engagés, désactivable côté serveur ; les refus et coups classiques ne relancent pas les dés. Aucun Vestige en duel privé. La recette locale reste isolée du Conclave public.
