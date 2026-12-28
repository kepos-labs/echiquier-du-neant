# Échiquier du Néant

**Le jeu des rois, réinventé par les Tenno.** Échecs tactiques asymétriques inspirés de Warframe : 67 Warframes, 201 pouvoirs principaux, cinq paliers. Chaque camp choisit sa formation, son passif et son arsenal. Une capacité remplace le coup du tour, sauf les actions gratuites ou bonus explicitement prévues par le kit.

[**Jouer à l’alpha publique 0.16.5**](https://archimedean.pages.dev/echiquier/) · [Feuille de route](docs/ROADMAP.md) · [Roster complet](docs/ROSTER-0.12.md)

## Jouer aujourd’hui

| Mode | Accès | Récompenses |
|---|---|---|
| Découverte | Tous les kits ; duel sur le même appareil ou contre le Céphalon | Aucune |
| Progression | Solo contre le Céphalon Normal, qui utilise autant de pouvoirs que le joueur | Vestiges, contrats et maîtrise |

Le mode Découverte permet de désactiver les Anomalies et de tester les pouvoirs dès le premier tour sans supprimer leurs charges ni leurs CD. En Progression, les trois Starters sont offerts avec leur Mineure ; la boutique permet d’acquérir les châssis, l’Intermédiaire puis la Majeure. Trois kits complets ouvrent les Anomalies. Le profil est stocké localement dans le navigateur, sans compte ni synchronisation. Les parties en cours ne sont pas sauvegardées.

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
- Promotion et en passant réservés aux coups classiques, dont la Mutation de Nidus. La triple répétition prend en compte les ressources et le terrain ; les nulles classiques adaptées restent gérées par le moteur.
- Chaque action est simulée par le moteur ; l’interface montre les conséquences et états, les pièces, terrains, ressources et invocations. Les cartes des deux arsenaux affichent leur description, charges, CD et seuils ; celles de l’adversaire servent uniquement à l’inspection.

## Dernières versions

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

1. Duels privés par invitation et reprise de connexion : prototype serveur testé localement sur la [branche dédiée](https://github.com/kepos-labs/echiquier-du-neant/tree/feature/private-02-server), **pas encore disponible en ligne**. La validation de sécurité et l’hébergement restent à terminer ; Koumei demande également une sécurisation spécifique de son hasard en réseau.
2. Matchmaking aléatoire après les salons privés, puis progression équitable en ligne.
3. Équilibrage en playtest, augments, animations d’impact et amélioration du Céphalon.
4. Comptes et intégration Twitch ultérieure, sans microtransactions.

## Développement local

Prérequis : Node.js 24 ou supérieur ; aucune dépendance npm à installer.

```sh
npm run dev
npm test
npm run test:browser
npm run test:matrix
npm run test:deep
npm run test:kit-matrix
```

Ouvrir http://localhost:8788/echiquier/. Le test navigateur utilise Chrome/Chromium installé ; définir `CHROME_PATH` si nécessaire. Les tests s'exécutent sur une instance locale isolée, sans compte ni données privées.

## Documentation

- [Roster actuel et règles](docs/ROSTER-0.12.md), [audit initial des invariants](docs/ALPHA-05-AUDIT.md).
- [HUD et prévisualisations](docs/ALPHA-13-HUD.md), [progression locale et économie](docs/ALPHA-14-PROGRESSION.md).
- [Direction artistique](docs/VFX-DIRECTION.md), [intégration des illustrations](docs/VFX-INTEGRATION.md), [archives Orokin](docs/superpowers/specs/2026-12-28-orokin-draft-design.md).
- [Feuille de route](docs/ROADMAP.md) ; les versions historiques sont conservées dans `docs/`.
- `public/echiquier/` : moteur et interface autonomes ; `qa/` : tests moteur et navigateur.

Le déploiement du Relais est indépendant du dépôt. Les changements sont vérifiés en local avant intégration à la route `/echiquier/`. Aucun pipeline payant n'est configuré.

## Contributions et licences
Projet communautaire non officiel, sans affiliation à Digital Extremes. Warframe et ses personnages appartiennent à leurs ayants droit. Aucun asset propriétaire du jeu n’est inclus.

Le dépôt est public pour suivre son développement ; la licence du code original reste à choisir. Le composant tiers chess.js 1.4.0 est distribué sous [BSD-2-Clause](public/echiquier/LICENSE-chess.txt) avec sa notice.

### Laboratoire des duels privés (branche expérimentale, non publiée)

- `npm run dev:private` : arbitre + interface locale uniquement (`http://127.0.0.1:8789/`), SQLite privé ignoré par git.
- `npm run test:private-codec` ; `npm run test:private-server` ; `npm run test:private-browser` : vérifications moteur, contrat HTTP, deux profils Chromium indépendants.
- [Contrat et limites](docs/PRIVATE-SERVER-PROTOTYPE.md). Koumei reste exclue du réseau expérimental tant que l'entropie et ses intentions ne sont pas prouvées non prédictibles. Aucun Vestige et aucun hébergement distant dans ce jalon.
