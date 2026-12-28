# Échiquier du Néant — Roster alpha 0.7

34 Warframes jouables, formations décrites côté Blanc et adaptées côté Noir. Les quatre paliers sont des classes de complexité : tout reste sélectionnable en laboratoire, sans compte ni progression.

## Règles système

- **Charges, CD, T** : charges par partie, CD en tours personnels, T = premier tour personnel de disponibilité. Le mode Test rapide ignore T, pas les charges ni CD. Un pouvoir consomme normalement un coup.
- **Légalité** : coups classiques et pouvoirs passent par la même simulation (makeAction), déplacements automatiques compris ; le Roi du joueur qui agit doit rester en sécurité. Une action gratuite ne peut pas découvrir un échec au Roi adverse avant la fin du tour. Aucun pouvoir ne cible le Roi directement.
- **Expirations** : obstacles, Ombres et Faille expirent au début du tour prévu (Exil : propriétaire de la pièce ; Cataclysme : Limbo). Si la disparition d’un effet au début du tour de son propriétaire mettrait le Roi du précédent joueur en échec, son retrait est exceptionnellement décalé à la fin de ce nouveau tour, avec nouvelle validation royale. La frappe de Vauban épargne un pion dont la disparition provoquerait un échec illégal.
- **Carte d’attaques** : immobilisation et interdiction de capture conservent les menaces sur le Roi ; Faille, Pétrification, portée, Voracité et obstacles modifient la géométrie. Bouclier visible : un rebond qui ne pare pas l’échec est illégal. Xaku n’esquive pas la capture de sa propre pièce donnant échec.
- **Pat** : aucun échec, aucun coup légal, aucun pouvoir légal. Rois seuls seulement si aucune résurrection pertinente reste possible.
- **Roque** : aucun déplacement de Roi/Tour d’origine, cases libres et non attaquées, aucun mur ni mine adverse sur le trajet ; ni glissade ni portail déviant le roi ou la tour. Vauban, Equinox, Xaku et Titania sans roque.
- **Promotion et en passant** : promotion par coup classique (Mutation facultative au rang 6) ; aucun pouvoir ni portail ne dépose un pion sur la première/dernière rangée. En passant seulement par double pas classique initial d’un pion non déplacé depuis sa rangée de départ. Le bonus Speedva hors de cette condition ne le déclenche jamais.
- **Unités spéciales** : clone, decoy, molt, golem, venari, turret et twin ont une identité et un type logique spécifique. Le FEN interne réutilise le cavalier ou la dame comme support pour les représenter, sans leur attribuer sa géométrie. Les invocations ne déclenchent pas les passifs de capture de pièce sauf règle explicite (piège de Mirage, Mue, Gravats, Venari).
- **Terrain** : une glissade maximum (hors cavaliers), puis une téléportation maximum. Les cases spéciales ne permettent pas de doubler une occupation.
- **Mouvements collectifs** : Rakhali résout du bord adverse vers le centre ; Vortex et Larve choisissent un unique occupant admissible (Vortex N/S/E/O puis diagonal ; Larve orthogonal puis diagonal, ordre stable) ; un Clone cloué de Mirage reste sur place ; Venari revient à la fin du troisième tour personnel, ou plus tard si aucune case légale adjacente au Roi.
- **Nouvelles primitives** : Cadence compte uniquement les lancers payants, la Majeure ne consomme jamais le bonus ; le lancer gratuit en charge consomme son tour et applique son CD. Les rappels Protea/Wisp sont gratuits en temps et ne peuvent donner échec prématurément. Tyrolienne : deux tours personnels jouables après déploiement. Jumeaux : Tour de portée 3 ou Fou de portée 2.
- **Échiquier cylindrique Zephyr** : seuls les mouvements et attaques de ses pièces franchissent la couture a/h. Une ligne horizontale s’arrête au plus tard après sept étapes ; chaque chemin est simulé jusqu’à sa destination, inclut les mines et conserve le roque classique. La rotation parcourt uniquement le cycle des cases mobiles.
- **Sélection double** : pour Triomphe, choisir deux pièces, ou recliquer la première pour une seule. Le lien Kullervo requiert deux ennemis distincts.
- **Ombre de Sevagoth** : unité typée mobile, exclue des récompenses de capture ; T13 ou 4 Âmes.
- **Quatre paliers** : 3 Starters, 2 Directes (Valkyr/Trinity), 13 Spécialistes (dont Sevagoth/Dante), 16 Asymétriques (dont Titania/Kullervo). Aucun retrait de personnage. Ash, Trinity révisés selon la dernière fiche ; Sol béni remplace un seul ensemble de trois cases et protège les alliés ; Furie ignore les malus de capture appliqués durant la fenêtre.

Valeurs du roster fixées par la spécification alpha 0.7 ; équilibrage par parties réelles à venir.

## Palier 1 · Starters

### 1. Mag — Contrôle

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Polarité : un pion ennemi adjacent orthogonalement à deux de tes pièces ne peut pas avancer (il peut capturer).

- **Attraction | Pull** (3 charges, CD3, T2) : Attire un pion adverse de deux cases vers ton camp, si les deux cases sont libres. Pas de promotion par pouvoir.
- **Polarisation | Polarize** (2 charges, CD4, T4) : Échange deux pièces alliées non royales voisines orthogonalement.
- **Écrasement | Crush** (1 charge, CD0, T10) : Échange deux pièces adverses non royales voisines orthogonalement, l’une à portée 3 de tes pièces.

### 2. Volt — Mobilité

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Surcharge : une tour peut traverser un pion allié lors d’un déplacement sans capture.

- **Vitesse | Speed** (3 charges, CD3, T1) : Avance un pion d’une case libre, puis d’une case dans n’importe quelle direction. Pas de capture, d’en passant ni de promotion.
- **Bouclier électrique | Electric Shield** (2 charges, CD4, T5) : Déplace une tour alliée d’une case diagonale vide. Le roque avec cette tour est perdu.
- **Décharge | Discharge** (1 charge, CD0, T10) : Déplace une pièce alliée non royale de deux cases orthogonales vers une case vide, même en sautant une pièce.

### 3. Excalibur — Offensive

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Parade : la pièce non royale ayant capturé est protégée des pions au prochain tour adverse.

- **Élan tranchant | Slash Dash** (2 charges, CD4, T2) : Un pion allié effectue un dash de trois cases en avant, toutes libres. Pas de capture, d’en passant ni de promotion.
- **Aveuglement radial | Radial Blind** (2 charges, CD4, T5) : Immobilise une pièce adverse non royale à portée 2 pendant son prochain tour (elle contrôle toujours ses cases).
- **Lame exaltée | Exalted Blade** (1 charge, CD0, T12) : Une pièce alliée non royale élimine à distance une pièce adverse hors Roi et Dame à 2 cases maximum, en ligne droite et sans obstacle.

## Palier 2 · Directes

### 4. Valkyr — Fureur sauvage

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Furie : un Cavalier/Fou qui vient de capturer ignore les immobilisations et interdictions de capture jusqu’à ton prochain tour.

- **Ligne de déchirure | Rip Line** (3 charges, CD3, T2) : Propulse un allié non royal en ligne droite, sur la dernière case libre avant la première pièce rencontrée, à 3 cases libres maximum.
- **Cri de guerre | Warcry** (2 charges, CD4, T5) : Autour d’un allié non royal, limite à 1 la portée des ennemis non royaux orthogonalement adjacents à leur prochain tour.
- **Hystérie | Hysteria** (1 charge, CD0, T12) : Un allié hors Roi/Dame fait un pas libre, puis devient incapturable jusqu’à ton prochain tour.

### 5. Trinity — Bastion vivant

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Lien vital : tes pions sur les huit cases autour du Roi ignorent les immobilisations et déplacements forcés adverses.

- **Puits de vie | Well of Life** (3 charges, CD3, T2) : Protège un pion allié des captures par pion jusqu’à ton prochain tour.
- **Vampire d’énergie | Energy Vampire** (2 charges, CD4, T5) : Marque un ennemi 2 tours personnels : sa capture réduit les CD de 2 et rend une charge de Puits de vie (max 3).
- **Bénédiction | Blessing** (1 charge, CD0, T11) : Jusqu’à ton prochain tour, tes pièces dans ta moitié du plateau ne peuvent pas être capturées par les pions ou pièces mineures.

## Palier 3 · Spécialistes

### 6. Ember — Feu · Ressources

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Passif : ses pièces ignorent les cases en feu. Embrase les pièces pour alimenter Inferno.

- **Boule de feu | Fireball** (3 charges, CD2, T2) : Clique une case vide : elle bloque les pièces et les lignes d’attaque jusqu’à ton prochain tour. Tous les 3 embrasements distincts : 1 lancer bonus gratuit.
- **Immolation | Immolation** (8 charges, CD0, T1) : Embrase une pièce non royale (alliée ou ennemie) une seule fois : +1 flamme. Toutes les 3 nouvelles pièces, gagne un lancer bonus.
- **Inferno | Inferno** (1 charge, CD0, T8) : Ressuscite une pièce alliée capturée sur une case libre de ton camp. Pion 1, cavalier 2, fou 3, tour 4, reine 5 flammes.

### 7. Frost — Glace · Terrain

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Passif : ses pièces ne glissent pas sur la glace. Les murs restent des obstacles physiques.

- **Gel | Freeze** (4 charges, CD2, T1) : Clique une case vide : pendant 2 tours complets, toute pièce hors cavalier entrant dessus glisse d’une case dans sa direction si possible.
- **Boule de neige | Snow Globe** (2 charges, CD4, T4) : Clique un pion allié : crée 3 cases de mur libres devant lui (gauche, centre, droite) pendant 2 tours complets.
- **Avalanche | Avalanche** (1 charge, CD0, T12) : Clique une pièce alliée non royale : immobilise les pièces non royales, même alliées, autour d’elle pendant leur prochain tour. Leurs attaques restent actives.

### 8. Loki — Tromperie · Tempo

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Adhésion murale : les pièces sur les colonnes a/h sont protégées des captures de pions.

- **Leurre | Decoy** (3 charges, CD3, T2) : Place un leurre immobile, capturable et bloquant, pendant 2 tours.
- **Transposition | Switch Teleport** (2 charges, CD5, T5) : Échange deux pièces alliées non royales ; aucun pion en première ou dernière rangée.
- **Désarmement radial | Radial Disarm** (1 charge, CD0, T12) : Portée des dames, tours et fous ennemis plafonnée à 2 cases durant leurs 2 prochains tours.

### 9. Nova — Géométrie instable

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Étoile vide : la pièce qui capture une pièce de Nova hors pion ne peut pas capturer à son prochain tour.

- **Trou de ver | Worm Hole** (3 charges, CD3, T2) : Lie deux cases libres 2 tours. Une pièce qui termine son coup sur l’une est transportée sur l’autre si libre.
- **Lâcher d’antimatière | Antimatter Drop** (2 charges, CD5, T6) : Place un orbe adjacent à une pièce alliée. Au prochain tour, déplace-le gratuitement d’une case ; un pion ennemi percuté disparaît avec lui.
- **Amorce moléculaire | Molecular Prime** (1 charge, CD0, T12) : Pendant deux tours : Slowva réduit la portée maximale adverse d’une case (hors roi/cavaliers), Speedva permet les doubles pas de pion.

### 10. Limbo — Plans · Faille

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Deux plans : les pièces ne capturent que dans leur plan ; les pièces glissantes hors Faille traversent les cases des pièces dans la Faille.

- **Exil | Banish** (3 charges, CD3, T2) : Envoie une pièce non royale dans la Faille 3 tours, jusqu’au début du tour de son propriétaire.
- **Stase | Stasis** (2 charges, CD5, T6) : Immobilise les pièces adverses de la Faille pendant 2 tours.
- **Cataclysme | Cataclysm** (1 charge, CD0, T12) : Zone 3×3 sans roi : les pièces présentes passent dans la Faille pendant 3 tours.

### 11. Saryn — Pression toxique

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Venin persistant : une case de capture est corrodée 2 tours ; les pions ennemis ne peuvent pas s’y arrêter.

- **Spores | Spores** (3 charges, CD2, T2) : Infecte une pièce ennemie non royale. Après 1 tour immobile elle contamine une voisine ; 2 spores empêchent une capture 1 tour.
- **Mue | Molt** (2 charges, CD4, T5) : Décale une pièce alliée d’une case orthogonale vide et laisse une mue capturable 2 tours, contaminant son preneur.
- **Miasme | Miasma** (1 charge, CD0, T14) : Immobilise les ennemis infectés non royaux 1 tour ; les pions à 2 spores sont détruits.

### 12. Protea — Horlogère tactique

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Cadence : après 3 capacités payantes, la prochaine mineure/intermédiaire est gratuite en charge, CD conservé. La majeure ne dépense pas le bonus ; le lancer gratuit ne compte pas.

- **Éventail de grenades | Grenade Fan** (3 charges, CD3, T2) : Deux cases libres orthogonalement adjacentes : arrêt adverse interdit, traversée autorisée, 2 tours.
- **Artillerie incendiaire | Blaze Artillery** (2 charges, CD4, T5) : Tourelle capturable adjacente à un allié, 2 tours. Élimine le premier pion adverse terminant son coup sur sa ligne orthogonale dégagée à portée 3, puis disparaît.
- **Ancre temporelle | Temporal Anchor** (1 charge, CD0, T11) : Mémorise la case d’un allié non royal. Rappel gratuit vers cette case vide durant tes 3 prochains tours, purge des malus ; sécurité des deux Rois.

### 13. Ivara — Chasseresse furtive

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Maraude : les pions dans la moitié adverse capturent aussi en diagonale arrière.

- **Flèche de sommeil | Sleep Arrow** (3 charges, CD3, T2) : Immobilise un ennemi non royal sur une diagonale dégagée à portée 3 d’un allié durant son prochain tour.
- **Fil de tyrolienne | Dashwire Arrow** (2 charges, CD4, T5) : Relie deux cases vides sur une ligne ou colonne à portée 4. Pendant tes deux prochains tours, un pion allié peut rejoindre l’autre entrée libre par un coup classique sans capture ni en passant.
- **Arc d’Artémis | Artemis Bow** (1 charge, CD0, T12) : Élimine un pion ou une pièce mineure adverse, diagonale dégagée à portée 3 d’un allié non royal.

### 14. Wisp — Architecte de zones

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Phasing : les Cavaliers sautent les pièges et champs tant que leur destination est légale.

- **Réservoirs | Reservoirs** (3 charges, CD3, T2) : Hâte (portée sans capture +1, pion double pas sans en passant) ou Vitalité (protège des captures de pions). Deux réservoirs permanents max dans ton camp, le plus ancien est remplacé.
- **Feu follet | Wil-O-Wisp** (2 charges, CD4, T5) : Projette un marqueur intangible deux cases devant un allié non royal. Au prochain tour, téléportation gratuite si la case est libre et les Rois en sécurité.
- **Porte solaire | Sol Gate** (1 charge, CD0, T12) : Marque la colonne d’un allié non royal, sans Roi adverse ; les ennemis non royaux restant sur cette colonne à la fin de leur tour sont immobilisés pour leur prochain tour.

### 15. Ash — Ombre chirurgicale

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Hémorragie : un ennemi non royal qui commence son tour attaqué et reste immobile ne peut pas capturer à son tour suivant.

- **Shuriken | Shuriken** (3 charges, CD3, T2) : Pion adverse à portée 3 en ligne dégagée : ne peut pas avancer pendant 2 tours, mais peut capturer.
- **Écran de fumée | Smoke Screen** (2 charges, CD5, T5) : Allié hors Roi et Dame : ne peut être capturé que par une pièce adjacente jusqu’à ton prochain tour.
- **Téléportation fatale | Fatal Teleport** (1 charge, CD0, T12) : Téléporte un allié hors Roi/Dame sur la case libre derrière un ennemi non royal à portée 3 et immobilise cet ennemi 1 tour.

### 16. Oberon — Gardien du bosquet

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Renouveau : un allié qui termine un coup classique sur Sol béni purge immédiatement ses malus.

- **Châtiment | Smite** (3 charges, CD3, T2) : Repousse un ennemi non royal à portée 2 d’un allié d’une case libre vers son camp. Les pions adverses orthogonalement adjacents à son arrivée ne peuvent plus capturer au prochain tour.
- **Sol béni | Hallowed Ground** (3 charges, CD3, T4) : Consacre 3 cases horizontales consécutives sans Roi adverse, 3 tours, une zone maximum. Supprime et bloque feu, glace, corrosion et mine adverses ; alliés immunisés contre immobilisation et déplacement forcé.
- **Jugement | Reckoning** (1 charge, CD0, T12) : Immobilise les ennemis non royaux sur Sol béni ou voisins orthogonaux d’un allié sur Sol béni. Sans zone active, choisis un allié pour immobiliser ses voisins ennemis orthogonaux.

### 17. Sevagoth — Dualité spectrale

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Puits des âmes : chaque capture non-pion, alliée ou adverse, hors invocations, donne une Âme (max 4). À 4, Ombre disponible avant T13.

- **Moisson | Reap** (3 charges, CD3, T2) : Marque une case vide à portée 3 d’un allié. Le premier ennemi non royal qui y finit son coup ne peut plus capturer au prochain tour.
- **Linceul | Gloom** (2 charges, CD5, T5) : Aura mobile 2 tours autour d’un allié non royal : portée ennemie non royale sur les huit cases voisines limitée à 2.
- **Ombre de Sevagoth | Exalted Shadow** (1 charge, CD0, T13) : Invoque une Ombre (cavalier non royal) adjacente au Roi, durant 4 tours personnels. Disponible T13 ou à 4 Âmes.

### 18. Dante — Chroniqueur du Néant

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Noctua : deux captures de pion rendent une charge au Verset le moins chargé, clair en cas d’égalité (maximum initial).

- **Verset clair | Light Verse** (3 charges, CD3, T2) : Pion ou Cavalier allié : Garde contre la capture par une pièce de valeur égale ou inférieure jusqu’au prochain tour.
- **Verset sombre | Dark Verse** (2 charges, CD4, T5) : Ennemi hors Roi/Dame à portée 3 : portée limitée à 2 pendant ses 2 prochains tours, hors Cavaliers.
- **Verset final | Final Verse** (1 charge, CD0, T11) : Dépend du dernier Verset : Triomphe protège 1/2 alliés hors Roi/Dame contre pions et mineures ; Tragédie immobilise ennemis sous Verset sombre ou immobiles depuis 2 tours.

## Palier 4 · Asymétriques

### 19. Dagath — Escadron maudit

**Formation :** 4 Cavaliers, aucun Fou (c1/f1). Rangée : `RNNQKNNR`.

**Passif :** Destinée funeste : capturer un de ses cavaliers immobilise le preneur au prochain tour adverse.

- **Faux de Wyrd | Wyrd Scythes** (2 charges, CD3, T3) : Une pièce adverse à portée 2 d’un cavalier ne peut plus capturer jusqu’à ton prochain tour.
- **Destin | Doom** (2 charges, CD5, T6) : Marque une pièce ennemie non royale 3 tours. Une autre capture ennemie limite la cible à 1 case pendant 2 tours.
- **Cavalerie de Rakhali | Rakhali’s Cavalry** (1 charge, CD0, T12) : Choisis un cavalier puis une case de sa rangée ou colonne. Repousse les pions et pièces mineures ennemis de cette ligne ; les bloqués sont immobilisés.

### 20. Rhino — Structure lourde

**Formation :** 0 Fou, troisième Tour c1, pion f3. Rangée : `RNRQK1NR`.

**Passif :** Impact lourd : une capture de tour immobilise les pions ennemis orthogonalement adjacents à l’arrivée.

- **Charge Rhino | Rhino Charge** (3 charges, CD3, T3) : Pion/cavalier se déplace orthogonalement de 1–3 cases, sans capture, et pousse le premier obstacle non royal si l’arrière est libre.
- **Peau de fer | Iron Skin** (2 charges, CD5, T5) : Protège une pièce alliée hors Roi et Dame pendant 3 tours, un seul bouclier actif. La prochaine capture échoue et consomme le tour adverse si légal.
- **Piétinement Rhino | Rhino Stomp** (1 charge, CD0, T14) : Fige les pièces adverses non royales dans un rayon de 2 cases d’une pièce alliée pour leur prochain tour.

### 21. Nekros — Nécromancie

**Formation :** Cavalier g1 retiré, pions avancés c3/f3. Rangée : `RNBQKB1R`.

**Passif :** Profanation : les captures ennemies hors pion avancent la disponibilité, puis réduisent le CD d’Ombres des Morts d’un tour.

- **Terreur | Terrify** (3 charges, CD3, T4) : Repousse une pièce ennemie non royale à 2 cases d’une pièce alliée d’une case vers son camp.
- **Poing de l’âme | Soul Punch** (2 charges, CD4, T6) : Sacrifie un de tes pions non cloué pour repousser de deux cases un ennemi non royal de sa colonne à 3 cases ou moins, chemin libre.
- **Ombres des morts | Shadows of the Dead** (2 charges, CD6, T14) : Ressuscite la dernière pièce alliée capturée hors reine sur les deux premières rangées ; disparaît après 4 tours.

### 22. Vauban — Ingénieur positionnel

**Formation :** Cavaliers a1/h1, Tours b1/g1, sans roque. Rangée : `NRBQKBRN`.

**Passif :** Ancrage tactique : les pièces ignorent les déplacements forcés adverses. Les tours et cavaliers échangent leur position de départ.

- **Mine entravante | Tether Mine** (3 charges, CD3, T2) : Un piège sur case vide stoppe la première pièce adverse qui y entre ou la traverse ; 2 mines actives maximum.
- **Frappe à photons | Photon Strike** (2 charges, CD4, T6) : Cible une case : au début de ton prochain tour, détruit le pion ennemi qui y demeure, sauf si sa disparition met son Roi en échec.
- **Bastille / Vortex | Bastille / Vortex** (1 charge, CD0, T13) : Zone 3×3 sans roi. Bastille interdit l’entrée adverse 2 tours ; Vortex attire vers le centre la première pièce éligible : Nord, Sud, Est, Ouest puis diagonales.

### 23. Nidus — Muraille infestée

**Formation :** 0 Dame, troisième Tour d1, quatre pions supplémentaires b3/d3/e3/g3. Rangée : `RNBRKBNR`.

**Passif :** Mutation : un pion qui atteint la sixième rangée peut se transformer en cavalier. Nidus commence sans Dame, avec 3 Tours et 12 Pions.

- **Virulence | Virulence** (3 charges, CD3, T2) : Avance d’une case libre jusqu’à deux pions alliés de la même colonne. Sélectionne deux pions (ou deux fois le même pour un seul).
- **Larve | Larva** (2 charges, CD4, T5) : Cible une case vide : attire un pion adjacent libre de se déplacer, priorité orthogonale puis diagonale ; immobilise un pion adverse attiré 1 tour.
- **Voracité | Ravenous** (1 charge, CD0, T11) : Infeste une zone 3×3 sans Roi pendant deux tours : les pions alliés à l’intérieur peuvent capturer droit devant eux.

### 24. Equinox — Dualité Jour / Nuit

**Formation :** a–d : Tour, Tour, Cavalier, Dame ; e–h : Roi, Fou, Fou, Fou. Sans roque. Rangée : `RRNQKBBB`.

**Passif :** Métamorphose : tes pièces de Jour (a–d) ne peuvent être immobilisées ; celles de Nuit (e–h) ne peuvent être déplacées de force.

- **Repos & Rage | Rest & Rage** (3 charges, CD3, T2) : Immobilise un ennemi non royal en Nuit pour un tour, ou force un pion ennemi en Jour à avancer d’une case libre.
- **Pacification & Provocation | Pacify & Provoke** (2 charges, CD5, T5) : Échange deux pièces alliées non royales, l’une de Jour et l’autre de Nuit.
- **Réparation & Mutilation | Mend & Maim** (1 charge, CD0, T11) : Si davantage d’alliés en Jour, détruis un pion ou une pièce mineure adverse à portée 2 ; sinon protège les pièces en Nuit des captures par pions et pièces mineures jusqu’au prochain tour.

### 25. Mirage — Palais des glaces

**Formation :** Standard + deux Clones c3/f3. Rangée : `RNBQKBNR`.

**Passif :** Galerie des glaces : deux clones commencent en c3/f3. Après un déplacement de Dame, les clones suivent d’une case si possible. Ils n’attaquent ni ne promeuvent.

- **Tour de passe-passe | Sleight of Hand** (3 charges, CD3, T2) : Piège un clone pendant 2 tours. Le preneur est immobilisé au prochain tour.
- **Éclipse | Eclipse** (2 charges, CD4, T5) : Un clone ne peut plus être capturé jusqu’à ton prochain tour.
- **Prisme | Prism** (1 charge, CD0, T10) : Échange ta Dame avec un de tes clones en jeu.

### 26. Khora — Familier · Chaînes

**Formation :** Cavaliers b1/c1, Fou f1, Venari d3, g1 vide. Rangée : `RNNQKB1R`.

**Passif :** Lien de Venari : si capturé, Venari revient une fois après trois de tes tours, sur une case libre près du Roi à la fin de ton 3e tour ; sinon reporté.

- **Fouet acéré | Whipclaw** (3 charges, CD3, T2) : Repousse d’une case un ennemi non royal à 2 cases en ligne droite de Venari ou de ta Dame.
- **Rets | Ensnare** (2 charges, CD5, T5) : Immobilise un ennemi non royal et un voisin adverse orthogonal, un tour.
- **Cage de Strangledôme | Strangledome** (1 charge, CD0, T12) : Sur une case vide sans Roi adjacent, crée une cage de quatre cases orthogonales : les ennemis ne peuvent y entrer ni en sortir pendant 2 tours.

### 27. Atlas — Colosse tellurique

**Formation :** Cavaliers retirés b1/g1, deux Golems c3/f3. Rangée : `R1BQKB1R`.

**Passif :** Gravats : à sa première capture, chaque Golem gagne un bouclier annulant la prochaine capture. Un Golem se déplace comme un Roi non royal.

- **Éboulement | Landslide** (3 charges, CD3, T2) : Déplace un Golem ou Pion de 2 cases libres en ligne droite et immobilise un ennemi non royal une case devant son arrivée.
- **Tectonique | Tectonics** (2 charges, CD4, T5) : Mur de pierre sur deux cases vides orthogonales adjacentes, pendant deux tours.
- **Pétrification | Petrify** (1 charge, CD0, T11) : Ennemi non royal à portée 2 d’une pièce alliée : immobilisé et incapturable pour ses deux prochains tours.

### 28. Xaku — Assemblage du Néant

**Formation :** 0 Tour, Cavalier d3, Fou e3, Pions a3/h3. Sans roque. Rangée : `1NBQKBN1`.

**Passif :** Esquive du Néant : la première tentative de capture classique d’une pièce mineure alliée échoue et consomme le tour adverse, sauf si elle donne échec.

- **Étreinte de Lohk | Grasp of Lohk** (3 charges, CD3, T3) : Choisis un pion allié, une pièce adverse non royale à portée 2, puis imite son mouvement vers une case vide à 3 cases maximum.
- **Les Égarés | The Lost** (2 charges, CD4, T5) : Ennemi non royal à portée 2 d’une pièce alliée : choisis capture interdite au prochain tour ou recul d’une case libre.
- **Le Vaste Temps Intemporel | The Vast Untime** (1 charge, CD0, T11) : Réduit la portée ennemie non royale (hors pions) d’une case pendant deux de ses tours et tes CD en cours de 2 tours.

### 29. Mesa — Verrou de lignes

**Formation :** 4 Fous, aucun Cavalier (b1/g1 remplacés). Rangée : `RBBQKBBR`.

**Passif :** Tir réflexe : tes Fous restés immobiles lors de ton dernier tour peuvent capturer une case orthogonale adjacente.

- **Batterie balistique | Ballistic Battery** (3 charges, CD3, T2) : Une pièce alliée non royale traverse une seule pièce alliée lors de son prochain déplacement sans capture. Pas d’en passant.
- **Salle de tir | Shooting Gallery** (2 charges, CD5, T5) : Une pièce adverse sous le contrôle d’un de tes Fous ou de ta Dame ne peut pas capturer à son prochain tour.
- **Pacificateurs | Peacemaker** (1 charge, CD0, T13) : Marque un Fou ou la Dame : les ennemis non royaux terminant leur coup sur une de ses cases attaquées sont immobilisés pour leur prochain tour.

### 30. Gauss — Batterie cinétique

**Formation :** Pions d2/e2 déployés d3/e3 sans double pas. Rangée : `RNBQKBNR`.

**Passif :** Batterie cinétique : un coup classique de distance de Chebyshev ≥ 3 réduit les CD en cours de 1, jamais les seuils initiaux.

- **Supersonique | Mach Rush** (3 charges, CD2, T2) : Avance un pion ou Cavalier de 2 ou 3 cases libres en ligne droite vers le camp adverse, sans capture ni en passant.
- **Blindage cinétique | Kinetic Plating** (2 charges, CD4, T5) : Protège un allié hors Roi/Dame des captures à distance Chebyshev > 2 jusqu’au prochain tour (Cavaliers exclus).
- **Hors-limites | Redline** (1 charge, CD0, T11) : Deux prochains tours : double pas libre des pions, sans en passant ni promotion ; déviation diagonale finale des Tours sans capture.

### 31. Wukong — Double céleste

**Formation :** 0 Dame, deux Jumeaux d1/d3. Rangée : `RNBQKBNR`.

**Passif :** Immortel : une fois, un Jumeau capturé revient à côté de ton Roi si une case libre et légale existe ; l’attaquant occupe normalement sa case.

- **Marcheur nuageux | Cloud Walker** (3 charges, CD3, T2) : Un Jumeau se déplace exactement deux cases en ligne ou diagonale vers une case vide, saut permis.
- **Défi | Defy** (2 charges, CD5, T5) : Un Jumeau est incapturable jusqu’au prochain tour, puis ne peut pas capturer durant ce tour. Il conserve son contrôle des cases.
- **Bâton de fer | Primal Fury** (1 charge, CD0, T12) : Élimine un pion ou une pièce mineure adverse à exactement 2 cases d’un Jumeau, en ligne dégagée.

### 32. Titania — Essaim aérien

**Formation :** Fous a/h, Tours c/f, roque désactivé. Rangée : `BNRQKRNB`.

**Passif :** Lévitation : tes Fous traversent un pion allié en déplacement sans capture (pas d’attaque à travers).

- **Enchantement | Spellbind** (3 charges, CD3, T2) : Décale un ennemi non royal à portée 3 d’un allié d’une case libre et lui interdit la capture à son prochain tour.
- **Lanterne | Lantern** (2 charges, CD5, T5) : Transforme un pion adverse en Lanterne immobile 2 tours : ses voisins ennemis non royaux doivent terminer leurs coups dans la zone, portée d’attaque incluse.
- **Ailes rasoirs | Razorwing** (1 charge, CD0, T12) : Ta Dame devient hybride Roi/Cavalier pendant 2 tours personnels et ne peut pas être capturée par des pions.

### 33. Kullervo — Lame maudite

**Formation :** 0 Dame, Cavalier d1, Fous c3/f3. Rangée : `RNBNKBNR`.

**Passif :** Soif de combat : une capture de pièce non-pion par un Cavalier/Fou allié réduit les CD en cours de 1, sans raccourcir T.

- **Avancée furieuse | Wrathful Advance** (3 charges, CD3, T2) : Téléporte ton Cavalier/Fou à côté d’un ennemi non royal à portée 3.
- **Récompense | Recompense** (2 charges, CD5, T5) : Sacrifie un pion pour protéger un Cavalier/Fou par un bouclier 3 tours (un actif maximum).
- **Malédiction collective | Collective Curse** (1 charge, CD0, T12) : Lie deux ennemis hors Roi/Dame distants de 2 max. Pendant 3 tours personnels, capturer l’un détruit l’autre si sa valeur est inférieure ou égale, sinon l’immobilise 2 tours.

### 34. Zephyr — Horizon continu

**Formation :** Pions a/h avancés en a3/h3, couture cylindrique. Rangée : `RNBQKBNR`.

**Passif :** Courant-jet : colonnes a et h reliées pour toutes tes pièces ; la couture est incluse dans les attaques, mais le roque reste classique.

- **Vent arrière | Tail Wind** (3 charges, CD3, T2) : Déplace un allié non royal de 1 à 3 cases horizontalement, chemin libre, couture a/h incluse.
- **Rafale | Airburst** (2 charges, CD4, T5) : Repousse un ennemi non royal sur la rangée à portée 3 d’un allié, de 1 ou 2 cases libres dans le même sens, couture incluse.
- **Tornades | Tornado** (1 charge, CD0, T11) : Choisis gauche/droite et une rangée sans Roi : rotation des pièces mobiles dans le cycle des cases libres de contraintes.

Tests : `npm test`, `npm run test:matrix`, `npm run test:browser`. La matrice est un smoke déterministe, non un test exhaustif des interactions ni une mesure d’équilibrage.
