# Échiquier du Néant

**Un jeu d’échecs asymétrique inspiré de Warframe.** Chaque joueur choisit une Warframe, une formation et des pouvoirs. Un pouvoir remplace normalement un coup d’échecs, avec des charges et des temps de recharge en tours personnels.

[Jouer à l’alpha publique](https://archimedean.pages.dev/echiquier/).

## Alpha 0.4 — laboratoire ouvert
- Mag, Volt et Excalibur : trois pouvoirs par personnage.
- Duel local à deux ou entraînement contre un Céphalon heuristique.
- Coups classiques, pouvoirs, échec et mat, pat, cooldowns et charges.
- Ember : feu, Immolation et flammes, lancer bonus et Inferno (résurrection).
- Frost : glissade, Snow Globe et Avalanche.
- Dagath, Loki, Rhino, Nova, Nekros, Limbo, Saryn, Vauban, Nidus, Equinox, Mirage, Khora, Atlas et Xaku jouables avec pouvoirs et passifs expérimentaux.
- Protea, Ivara, Wisp, Mesa, Gauss et Wukong : six nouveaux kits, 25 Warframes et 75 pouvoirs au total.
- Ash, Trinity, Sevagoth, Dante, Titania, Kullervo et Zephyr : 32 Warframes, 96 pouvoirs ; Zephyr change la topologie du plateau.
- Valkyr et Oberon ajoutés ; Ash et Trinity révisés : 34 Warframes et 102 pouvoirs en quatre paliers (3/2/13/16).
- Banshee, Harrow, Lavos, Gara, Nezha, Baruuk, Styanax, Nyx, Garuda, Hildryn, Revenant, Inaros : 46 Warframes, 138 pouvoirs, quatre paliers 3/10/17/16.
- Follie, Sirius & Orion, Grendel et Koumei : 50 Warframes, 150 capacités principales, cinq paliers (3/10/17/15/5). Anomalies désactivables en préparation de duel.
- Cyte-09, Chroma, Gyre et Voruna : 54 Warframes, 162 capacités principales, cinq paliers (3/14/17/15/5).
- Caliban, Yareli, Jade, Oraxia, Uriel, Brysko et Narin : 61 Warframes, 183 capacités principales, cinq paliers (3/14/18/21/5).
- Citrine, Hydroid, Octavia, Qorvex, Temple et Nokko complètent le roster : 67 Warframes, 201 capacités principales, cinq paliers (3/14/24/21/5).
- Le mode Découverte reste ouvert aux 67 Warframes, à leurs 201 pouvoirs, au duel local et au test rapide, sans récompenses. En progression solo, un profil local au navigateur conserve les Vestiges, les contrats et les kits achetés. Aucun compte distant ni synchronisation.

## Développement local
Prérequis : Node.js 24 (aucune dépendance à installer).

```sh
npm run dev
npm test
npm run test:matrix
npm run test:browser
```

Ouvrir http://localhost:8788/echiquier/. Le test navigateur utilise Chrome/Chromium installé (si nécessaire, définir `CHROME_PATH` vers l’exécutable). Les tests n’accèdent à aucun compte, service d’administration ni donnée privée.

## Structure
- `public/echiquier/` : fichiers autonomes, moteur et interface tels que publiés dans Le Relais.
- `qa/` : tests du moteur et du navigateur sur une instance locale isolée.
- [Règles et Warframes](docs/FRAMES.md).
- [Roadmap](docs/ROADMAP.md).
- [Roster alpha 0.12 : référence active](docs/ROSTER-0.12.md).
- [Alpha 0.14 : boutique et progression locale](docs/ALPHA-14-PROGRESSION.md).
- [Alpha 0.13 : HUD tactique et prévisualisations](docs/ALPHA-13-HUD.md).
- [Roster alpha 0.9 : archive](docs/ROSTER-0.9.md).
- [Alpha 0.9 : intégration et vérification](docs/ALPHA-09.md).
- [Roster alpha 0.8 : archive](docs/ROSTER-0.8.md).
- [Alpha 0.8 : intégration et vérification](docs/ALPHA-08.md).
- [Roster alpha 0.7 : archive](docs/ROSTER-0.7.md).
- [Alpha 0.7 : détails et vérification](docs/ALPHA-07.md).
- [Roster alpha 0.6 : archive](docs/ROSTER-0.6.md).
- [Alpha 0.6 : détails et vérification](docs/ALPHA-06.md).
- [Roster alpha 0.5 : paliers, passifs, capacités, charges, CD et seuils](docs/ROSTER-0.5.md).
- [Audit de stabilisation](docs/ALPHA-05-AUDIT.md).

Le déploiement du Relais demeure indépendant du dépôt. Les changements de jeu se testent d’abord localement puis s'intègrent à la route `/echiquier/` du site. Aucun pipeline payant n’est configuré.

## Contributions et licences
Projet communautaire non officiel, sans affiliation à Digital Extremes. Warframe et ses personnages appartiennent à leurs ayants droit. Aucun asset propriétaire du jeu n’est inclus.

Le dépôt est public pour suivre son développement ; la licence du code original reste à choisir. Le composant tiers chess.js 1.4.0 est distribué sous [BSD-2-Clause](public/echiquier/LICENSE-chess.txt) avec sa notice.

### Laboratoire des duels privés (branche expérimentale, non publiée)

- `npm run dev:private` : arbitre + interface locale uniquement (`http://127.0.0.1:8789/`), SQLite privé ignoré par git.
- `npm run test:private-codec` ; `npm run test:private-server` ; `npm run test:private-browser` : vérifications moteur, contrat HTTP, deux profils Chromium indépendants.
- [Contrat et limites](docs/PRIVATE-SERVER-PROTOTYPE.md). Koumei reste exclue du réseau expérimental tant que l'entropie et ses intentions ne sont pas prouvées non prédictibles. Aucun Vestige et aucun hébergement distant dans ce jalon.
