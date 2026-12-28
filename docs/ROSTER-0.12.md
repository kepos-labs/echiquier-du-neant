# Échiquier du Néant — Roster alpha 0.12

67 Warframes jouables, formations décrites côté Blanc et adaptées côté Noir. Les cinq paliers sont des classes de complexité : tout reste sélectionnable en laboratoire, sans compte ni progression.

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
- **Cinq paliers** : 3 Starters, 14 Directes, 24 Spécialistes, 21 Asymétriques et 5 Anomalies. Aucun retrait de personnage. Ash, Trinity révisés selon la dernière fiche ; Sol béni remplace un seul ensemble de trois cases et protège les alliés ; Furie ignore les malus de capture appliqués durant la fenêtre.
- **Silence (Banshee)** bloque toute capacité, même gratuite ; Sonar contourne les protections à la capture classique, pas les contraintes de plan, de terrain ni de sécurité royale. Onde sourde taxe uniquement les cibles directement sélectionnées.
- **Terrain alpha 0.9** : le verre bloque les deux camps et déclenche Éclat quand il disparaît réellement ; les cases Alchimiques stoppent chaque traversée sans être consommées. Les traînées de feu ne superposent pas les terrains existants.
- **Purge et vol de protection** : les boucliers et protections temporaires sont retirés ; pour une protection conditionnelle d’un autre effet, le retrait concerne la pièce ciblée sans détruire le terrain ou le passif global. Pillage étend sa protection aux Tours si un effet était présent.
- **Sélections composées** : Chakram = allié, ennemi, destination ; coupe de Gara = allié, direction, cible ; Saignée = pion sacrifié, allié déplacé, destination. Pacte, Carreaux psychiques et Serres chercheuses permettent une ou deux cibles.
- **Classification prioritaire** : P1 éditorial fixe ; sinon P5 si roue ≥3, double-kit, topologie, stockage hors-plateau, autonomie ou RNG ; sinon P4 formation modifiée, P3 système persistant, P2 sinon. Zephyr, Follie, Sirius & Orion, Grendel, Koumei en P5.
- **Hors-plateau** : Ballons réservent les cases sans bloquer les lignes ; Ventre ne réserve pas les cases et fige les compteurs individuels. Retours sûrs, éventuel décalage d’expiration pour ne pas exposer le précédent joueur.
- **Koumei** : 3d6 déterministes à partir de la graine et index de lancer. Béni 38/216 (17,59 %), mauvais présage 16/216 (7,41 %). Aucun tirage consommé par la génération des coups. Graine facultative en création de duel, résultats visibles dans l’historique.

Valeurs du roster fixées par la spécification alpha 0.12 ; équilibrage par parties réelles à venir.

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

### 4. Trinity — Bastion vivant

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Lien vital : tes pions sur les huit cases autour du Roi ignorent les immobilisations et déplacements forcés adverses.

- **Puits de vie | Well of Life** (3 charges, CD3, T2) : Protège un pion allié des captures par pion jusqu’à ton prochain tour.
- **Vampire d’énergie | Energy Vampire** (2 charges, CD4, T5) : Marque un ennemi 2 tours personnels : sa capture réduit les CD de 2 et rend une charge de Puits de vie (max 3).
- **Bénédiction | Blessing** (1 charge, CD0, T11) : Jusqu’à ton prochain tour, tes pièces dans ta moitié du plateau ne peuvent pas être capturées par les pions ou pièces mineures.

### 5. Valkyr — Fureur sauvage

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Furie : un Cavalier/Fou qui vient de capturer ignore les immobilisations et interdictions de capture jusqu’à ton prochain tour.

- **Ligne de déchirure | Rip Line** (3 charges, CD3, T2) : Propulse un allié non royal en ligne droite, sur la dernière case libre avant la première pièce rencontrée, à 3 cases libres maximum.
- **Cri de guerre | Warcry** (2 charges, CD4, T5) : Autour d’un allié non royal, limite à 1 la portée des ennemis non royaux orthogonalement adjacents à leur prochain tour.
- **Hystérie | Hysteria** (1 charge, CD0, T12) : Un allié hors Roi/Dame fait un pas libre, puis devient incapturable jusqu’à ton prochain tour.

### 6. Banshee — Résonance silencieuse

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Onde sourde : une capacité adverse ciblant directement un allié situé à portée 1 de tes Fous ou Dame reçoit +1 CD.

- **Boom sonique | Sonic Boom** (3 charges, CD3, T2) : Choisis un allié non royal et une direction orthogonale. Repousse d’une case les ennemis non royaux sur les deux cases devant, du plus éloigné au plus proche.
- **Sonar | Sonar** (2 charges, CD4, T5) : Marque un ennemi non royal pendant 2 tours. Tes captures classiques ignorent ses protections ; sa capture réduit tes CD de 1.
- **Silence | Silence** (1 charge, CD0, T11) : L’adversaire ne peut lancer aucun pouvoir pendant ses deux prochains tours. Ses CD continuent de décroître.

### 7. Harrow — Encensoir de sang

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Surbouclier de foi : un allié non royal qui capture un ennemi immobilisé est protégé des pions et mineures au prochain tour adverse.

- **Condamnation | Condemn** (3 charges, CD3, T2) : Immobilise le premier ennemi non royal rencontré sur une ligne orthogonale de 3 cases depuis un allié non royal.
- **Pénitence | Penance** (2 charges, CD4, T5) : Sacrifie un pion allié non cloué. CD en cours -2, T de Pacte -2 si verrouillé, +1 charge de Condamnation (max 3).
- **Pacte | Covenant** (1 charge, CD0, T12) : Protège une ou deux pièces alliées hors Roi/Dame et distantes de 2 max. Incapturables jusqu’à ton prochain tour, elles ne peuvent pas capturer à ce tour.

### 8. Styanax — Hoplite phalangiste

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Phalange : un pion orthogonalement voisin d’un autre pion allié ignore les déplacements forcés adverses.

- **Javelot d’Axios | Axios Javelin** (3 charges, CD3, T2) : Ennemi non royal à 3 cases en ligne dégagée d’un allié : repousse d’une case vers son camp ; si bloqué, immobilise 1 tour.
- **Frappe de Tharros | Tharros Strike** (2 charges, CD4, T5) : Ennemi non royal orthogonalement adjacent à un allié : détruit sa protection anti-capture et le repousse d’une case vers son camp ; si bloqué, interdit sa capture au prochain tour.
- **Dernier rempart | Final Stand** (1 charge, CD0, T11) : Choisis une colonne contenant deux alliés ou plus et aucun Roi adverse. Élimine le premier pion adverse visible à 3 cases d’un allié, puis repousse les autres ennemis non royaux d’une case vers leur camp.

### 9. Nyx — Marionnettiste psychique

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Brouillage mental : chaque ennemi non royal déplacé de force par tes pouvoirs ne peut pas capturer au prochain tour adverse.

- **Contrôle mental | Mind Control** (3 charges, CD3, T2) : Force un pion adverse à avancer ou se décaler latéralement d’une case libre, sans capture ni promotion.
- **Carreaux psychiques | Psychic Bolts** (2 charges, CD4, T5) : Choisis 1 ou 2 ennemis non royaux à portée 3 d’un allié. Retire leurs protections actives et réduit leur portée de 1 au prochain tour (min 1, hors Cavaliers).
- **Chaos | Chaos** (1 charge, CD0, T12) : Tous les ennemis non royaux orthogonalement adjacents à une autre pièce ennemie ne peuvent capturer au prochain tour.

### 10. Garuda — Reine écarlate

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Soif de sang : chaque capture classique de l’un de tes alliés hors pion réduit tes CD en cours de 1, sans raccourcir T.

- **Miroir d’effroi | Dread Mirror** (3 charges, CD3, T2) : Avance un allié hors Roi/Dame de 1 ou 2 cases libres. Jusqu’à ton prochain tour, il ne peut être capturé depuis une rangée plus avancée.
- **Saignée | Bloodletting** (2 charges, CD5, T5) : Sacrifie un pion, puis déplace un autre allié non royal selon une direction classique, à 1 ou 2 cases libres (saut de Cavalier autorisé).
- **Serres chercheuses | Seeking Talons** (1 charge, CD0, T12) : Marque 1 ou 2 ennemis non royaux sur des cases attaquées par tes pièces hors Roi pendant 2 tours. Ils ne peuvent pas se rapprocher de ta première rangée.

### 11. Hildryn — Valkyrie de bouclier

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Garde de bouclier : une seule fois par partie, la première mineure atteignant la moitié ennemie par un coup classique gagne un bouclier 3 tours.

- **Incandescence | Balefire** (3 charges, CD3, T2) : Ennemi non royal à portée 2 en ligne dégagée d’un allié : recul d’une case vers son camp, ou interdiction de capture s’il est bloqué.
- **Pillage | Pillage** (2 charges, CD5, T5) : Choisis un allié hors Roi/Dame et un ennemi non royal à portée 3. Retire ses protections actives et protège ton allié contre pions/mineures ; aussi Tours si une protection a été retirée.
- **Tempête d’Égide | Aegis Storm** (1 charge, CD0, T12) : Allié hors Roi/Dame immobilisé et incapturable jusqu’à ton prochain tour ; ennemis non royaux à portée 2 limités à 1 case à leur prochain tour.

### 12. Revenant — Spectre sentinelle

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Peau de Mesmer : capturer une de tes pièces sur tes deux premières rangées immobilise l’attaquant non royal à son prochain tour.

- **Servitude | Enthrall** (3 charges, CD3, T2) : Marque un pion ennemi à portée 2 d’un allié pendant 2 tours. Tes pièces glissantes peuvent traverser ce pion une fois sans capture.
- **Pillage spectral | Reave** (2 charges, CD4, T5) : Allié hors Roi/Dame : traverse une pièce non royale orthogonalement adjacente, atterrit derrière. Si ennemi traversé, interdit sa capture au prochain tour.
- **Danse macabre | Danse Macabre** (1 charge, CD0, T12) : Depuis un allié hors Roi/Dame, repousse les ennemis sur même rangée/colonne à 2 cases max, loin du centre, du plus éloigné au proche. Élimine les pions bloqués.

### 13. Inaros — Pharaon immortel

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Armure de scarabées : tes Tours et Dame ignorent les réductions de portée et interdictions de capture adverses.

- **Dessiccation | Desiccation** (3 charges, CD3, T2) : Choisis un allié non royal ; les ennemis non royaux sur les trois cases directement devant lui ne peuvent plus capturer au prochain tour.
- **Dévoration | Devour** (2 charges, CD5, T5) : Attire un ennemi non royal à exactement 2 cases orthogonales libres d’un allié d’une case vers cet allié et immobilise 1 tour.
- **Tempête de sable | Sandstorm** (1 charge, CD0, T11) : Choisis un allié hors Roi/Dame en rangée 3 à 6. Les ennemis autour pivotent simultanément d’une case dans le sens horaire, en sautant les cases fixes, puis sont immobilisés.

### 14. Cyte-09 — Tireur de précision

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Tir d'embuscade : chaque capture classique à distance de Chebyshev ≥ 3 réduit tous les CD en cours de 1, sans raccourcir T.

- **Repérage | Seek** (3 charges, CD3, T2) : Marque pendant 2 tours un ennemi non royal à portée 4 en ligne droite ou diagonale d'un allié, même derrière un obstacle. Dame, Tours et Fous peuvent le capturer à travers un obstacle (pièce ou mur), sans attaque traversante sur le Roi.
- **Ravitaillement | Resupply** (2 charges, CD4, T5) : Charge un allié hors Roi/Dame jusqu'à la fin de ton prochain tour : sa prochaine capture classique ignore les protections non absolues (hors Faille) et immobilise 1 tour les pions ennemis orthogonalement voisins de la capture.
- **Neutralisation | Neutralize** (1 charge, CD0, T12) : Depuis un allié non royal à portée 4 alignée et au plus un obstacle, élimine un pion ou une mineure ennemie sans déplacement ; une Tour perd ses protections et est immobilisée 2 tours. Roi et Dame exclus.

### 15. Chroma — Dragon inflexible

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Écailles draconiques : quand une Tour ou Dame alliée est capturée classiquement, réinitialise tous tes CD en cours ; l'attaquant non royal est limité à 1 case pendant ses 2 prochains tours.

- **Souffle spectral | Spectral Scream** (3 charges, CD3, T2) : Depuis un allié non royal, limite à une case les ennemis non royaux sur les deux cases devant lui, au prochain tour adverse.
- **Armure d'épines | Elemental Ward** (2 charges, CD5, T5) : Protège un allié hors Roi/Dame des pions et mineures jusqu'à ton prochain tour. S'il commence ce tour attaqué, un pas libre gratuit et sûr est disponible avant le coup.
- **Effigie déchaînée | Effigy** (1 charge, CD0, T11) : Choisis une Tour ou Dame : repousse les ennemis non royaux voisins d'une case, immobilise ceux bloqués 1 tour. Pendant tes 2 prochains tours, l'allié ignore les immobilisations et traverse une pièce alliée seulement sans capture.

### 16. Gyre — Arc conducteur

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Arc critique : une capture classique de Fou ou Cavalier interdit la capture à un ennemi non royal orthogonalement voisin (priorité N/S/E/O) au prochain tour adverse.

- **Horizon de bobine | Coil Horizon** (3 charges, CD3, T2) : Choisis une case vide alignée à portée 3 d'un allié, ligne libre, puis un ennemi non royal adjacent orthogonalement à cette case : attire-le dessus.
- **Grâce cathodique | Cathode Grace** (2 charges, CD4, T5) : Déplace un pion, Cavalier ou Fou d'une case orthogonale libre. Si cette pièce capture classiquement avant la fin de ton prochain tour, réduit les CD en cours de 2 et restitue une charge d'Horizon (max 3).
- **Onde de rotor | Rotorswell** (1 charge, CD0, T11) : Immobilise un ennemi non royal à portée 3 d'un allié, puis interdit la capture à jusqu'à deux autres ennemis non royaux à portée 2 du précédent ; priorité distance, N/S/E/O puis diagonales.

### 17. Voruna — Traqueuse de meute

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Instinct de meute : tes Cavaliers ignorent les protections non absolues contre une cible isolée (aucun autre ennemi dans ses 8 cases voisines), hors Faille.

- **Voile de Dynar | Shroud of Dynar** (3 charges, CD3, T2) : Déplace un pion ou Cavalier d'une case diagonale libre ; il est protégé des Tours et Dames jusqu'à ton prochain tour.
- **Crocs de Raksh | Fangs of Raksh** (2 charges, CD4, T5) : Choisis un allié hors Roi/Dame, un ennemi non royal à portée 2 puis une case orthogonale libre voisine de cet ennemi. Bondit ; la cible et un voisin adverse orthogonal ne peuvent capturer au prochain tour.
- **Descente d'Ulfrun | Ulfrun’s Descent** (1 charge, CD0, T12) : Cavalier allié (Fou si aucun Cavalier) : bondit à portée 2 sur une case libre orthogonalement adjacente à un pion ou mineure ennemie et élimine cette cible. Si isolée, ton allié est incapturable jusqu'au prochain tour.

## Palier 3 · Spécialistes

### 18. Ember — Feu · Ressources

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Passif : ses pièces ignorent les cases en feu. Embrase les pièces pour alimenter Inferno.

- **Boule de feu | Fireball** (3 charges, CD2, T2) : Clique une case vide : elle bloque les pièces et les lignes d’attaque jusqu’à ton prochain tour. Tous les 3 embrasements distincts : 1 lancer bonus gratuit.
- **Immolation | Immolation** (8 charges, CD0, T1) : Embrase une pièce non royale (alliée ou ennemie) une seule fois : +1 flamme. Toutes les 3 nouvelles pièces, gagne un lancer bonus.
- **Inferno | Inferno** (1 charge, CD0, T8) : Ressuscite une pièce alliée capturée sur une case libre de ton camp. Pion 1, cavalier 2, fou 3, tour 4, reine 5 flammes.

### 19. Frost — Glace · Terrain

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Passif : ses pièces ne glissent pas sur la glace. Les murs restent des obstacles physiques.

- **Gel | Freeze** (4 charges, CD2, T1) : Clique une case vide : pendant 2 tours complets, toute pièce hors cavalier entrant dessus glisse d’une case dans sa direction si possible.
- **Boule de neige | Snow Globe** (2 charges, CD4, T4) : Clique un pion allié : crée 3 cases de mur libres devant lui (gauche, centre, droite) pendant 2 tours complets.
- **Avalanche | Avalanche** (1 charge, CD0, T12) : Clique une pièce alliée non royale : immobilise les pièces non royales, même alliées, autour d’elle pendant leur prochain tour. Leurs attaques restent actives.

### 20. Loki — Tromperie · Tempo

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Adhésion murale : les pièces sur les colonnes a/h sont protégées des captures de pions.

- **Leurre | Decoy** (3 charges, CD3, T2) : Place un leurre immobile, capturable et bloquant, pendant 2 tours.
- **Transposition | Switch Teleport** (2 charges, CD5, T5) : Échange deux pièces alliées non royales ; aucun pion en première ou dernière rangée.
- **Désarmement radial | Radial Disarm** (1 charge, CD0, T12) : Portée des dames, tours et fous ennemis plafonnée à 2 cases durant leurs 2 prochains tours.

### 21. Nova — Géométrie instable

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Étoile vide : la pièce qui capture une pièce de Nova hors pion ne peut pas capturer à son prochain tour.

- **Trou de ver | Worm Hole** (3 charges, CD3, T2) : Lie deux cases libres 2 tours. Une pièce qui termine son coup sur l’une est transportée sur l’autre si libre.
- **Lâcher d’antimatière | Antimatter Drop** (2 charges, CD5, T6) : Place un orbe adjacent à une pièce alliée. Au prochain tour, déplace-le gratuitement d’une case ; un pion ennemi percuté disparaît avec lui.
- **Amorce moléculaire | Molecular Prime** (1 charge, CD0, T12) : Pendant deux tours : Slowva réduit la portée maximale adverse d’une case (hors roi/cavaliers), Speedva permet les doubles pas de pion.

### 22. Limbo — Plans · Faille

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Deux plans : les pièces ne capturent que dans leur plan ; les pièces glissantes hors Faille traversent les cases des pièces dans la Faille.

- **Exil | Banish** (3 charges, CD3, T2) : Envoie une pièce non royale dans la Faille 3 tours, jusqu’au début du tour de son propriétaire.
- **Stase | Stasis** (2 charges, CD5, T6) : Immobilise les pièces adverses de la Faille pendant 2 tours.
- **Cataclysme | Cataclysm** (1 charge, CD0, T12) : Zone 3×3 sans roi : les pièces présentes passent dans la Faille pendant 3 tours.

### 23. Saryn — Pression toxique

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Venin persistant : une case de capture est corrodée 2 tours ; les pions ennemis ne peuvent pas s’y arrêter.

- **Spores | Spores** (3 charges, CD2, T2) : Infecte une pièce ennemie non royale. Après 1 tour immobile elle contamine une voisine ; 2 spores empêchent une capture 1 tour.
- **Mue | Molt** (2 charges, CD4, T5) : Décale une pièce alliée d’une case orthogonale vide et laisse une mue capturable 2 tours, contaminant son preneur.
- **Miasme | Miasma** (1 charge, CD0, T14) : Immobilise les ennemis infectés non royaux 1 tour ; les pions à 2 spores sont détruits.

### 24. Protea — Horlogère tactique

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Cadence : après 3 capacités payantes, la prochaine mineure/intermédiaire est gratuite en charge, CD conservé. La majeure ne dépense pas le bonus ; le lancer gratuit ne compte pas.

- **Éventail de grenades | Grenade Fan** (3 charges, CD3, T2) : Deux cases libres orthogonalement adjacentes : arrêt adverse interdit, traversée autorisée, 2 tours.
- **Artillerie incendiaire | Blaze Artillery** (2 charges, CD4, T5) : Tourelle capturable adjacente à un allié, 2 tours. Élimine le premier pion adverse terminant son coup sur sa ligne orthogonale dégagée à portée 3, puis disparaît.
- **Ancre temporelle | Temporal Anchor** (1 charge, CD0, T11) : Mémorise la case d’un allié non royal. Rappel gratuit vers cette case vide durant tes 3 prochains tours, purge des malus ; sécurité des deux Rois.

### 25. Ivara — Chasseresse furtive

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Maraude : les pions dans la moitié adverse capturent aussi en diagonale arrière.

- **Flèche de sommeil | Sleep Arrow** (3 charges, CD3, T2) : Immobilise un ennemi non royal sur une diagonale dégagée à portée 3 d’un allié durant son prochain tour.
- **Fil de tyrolienne | Dashwire Arrow** (2 charges, CD4, T5) : Relie deux cases vides sur une ligne ou colonne à portée 4. Pendant tes deux prochains tours, un pion allié peut rejoindre l’autre entrée libre par un coup classique sans capture ni en passant.
- **Arc d’Artémis | Artemis Bow** (1 charge, CD0, T12) : Élimine un pion ou une pièce mineure adverse, diagonale dégagée à portée 3 d’un allié non royal.

### 26. Wisp — Architecte de zones

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Phasing : les Cavaliers sautent les pièges et champs tant que leur destination est légale.

- **Réservoirs | Reservoirs** (3 charges, CD3, T2) : Hâte (portée sans capture +1, pion double pas sans en passant) ou Vitalité (protège des captures de pions). Deux réservoirs permanents max dans ton camp, le plus ancien est remplacé.
- **Feu follet | Wil-O-Wisp** (2 charges, CD4, T5) : Projette un marqueur intangible deux cases devant un allié non royal. Au prochain tour, téléportation gratuite si la case est libre et les Rois en sécurité.
- **Porte solaire | Sol Gate** (1 charge, CD0, T12) : Marque la colonne d’un allié non royal, sans Roi adverse ; les ennemis non royaux restant sur cette colonne à la fin de leur tour sont immobilisés pour leur prochain tour.

### 27. Ash — Ombre chirurgicale

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Hémorragie : un ennemi non royal qui commence son tour attaqué et reste immobile ne peut pas capturer à son tour suivant.

- **Shuriken | Shuriken** (3 charges, CD3, T2) : Pion adverse à portée 3 en ligne dégagée : ne peut pas avancer pendant 2 tours, mais peut capturer.
- **Écran de fumée | Smoke Screen** (2 charges, CD5, T5) : Allié hors Roi et Dame : ne peut être capturé que par une pièce adjacente jusqu’à ton prochain tour.
- **Téléportation fatale | Fatal Teleport** (1 charge, CD0, T12) : Téléporte un allié hors Roi/Dame sur la case libre derrière un ennemi non royal à portée 3 et immobilise cet ennemi 1 tour.

### 28. Oberon — Gardien du bosquet

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Renouveau : un allié qui termine un coup classique sur Sol béni purge immédiatement ses malus.

- **Châtiment | Smite** (3 charges, CD3, T2) : Repousse un ennemi non royal à portée 2 d’un allié d’une case libre vers son camp. Les pions adverses orthogonalement adjacents à son arrivée ne peuvent plus capturer au prochain tour.
- **Sol béni | Hallowed Ground** (3 charges, CD3, T4) : Consacre 3 cases horizontales consécutives sans Roi adverse, 3 tours, une zone maximum. Supprime et bloque feu, glace, corrosion et mine adverses ; alliés immunisés contre immobilisation et déplacement forcé.
- **Jugement | Reckoning** (1 charge, CD0, T12) : Immobilise les ennemis non royaux sur Sol béni ou voisins orthogonaux d’un allié sur Sol béni. Sans zone active, choisis un allié pour immobiliser ses voisins ennemis orthogonaux.

### 29. Sevagoth — Dualité spectrale

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Puits des âmes : chaque capture non-pion, alliée ou adverse, hors invocations, donne une Âme (max 4). À 4, Ombre disponible avant T13.

- **Moisson | Reap** (3 charges, CD3, T2) : Marque une case vide à portée 3 d’un allié. Le premier ennemi non royal qui y finit son coup ne peut plus capturer au prochain tour.
- **Linceul | Gloom** (2 charges, CD5, T5) : Aura mobile 2 tours autour d’un allié non royal : portée ennemie non royale sur les huit cases voisines limitée à 2.
- **Ombre de Sevagoth | Exalted Shadow** (1 charge, CD0, T13) : Invoque une Ombre (cavalier non royal) adjacente au Roi, durant 4 tours personnels. Disponible T13 ou à 4 Âmes.

### 30. Dante — Chroniqueur du Néant

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Noctua : deux captures de pion rendent une charge au Verset le moins chargé, clair en cas d’égalité (maximum initial).

- **Verset clair | Light Verse** (3 charges, CD3, T2) : Pion ou Cavalier allié : Garde contre la capture par une pièce de valeur égale ou inférieure jusqu’au prochain tour.
- **Verset sombre | Dark Verse** (2 charges, CD4, T5) : Ennemi hors Roi/Dame à portée 3 : portée limitée à 2 pendant ses 2 prochains tours, hors Cavaliers.
- **Verset final | Final Verse** (1 charge, CD0, T11) : Dépend du dernier Verset : Triomphe protège 1/2 alliés hors Roi/Dame contre pions et mineures ; Tragédie immobilise ennemis sous Verset sombre ou immobiles depuis 2 tours.

### 31. Lavos — Alchimiste des cycles

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Catalyseur universel : chaque capture classique de pièce hors pion réduit les CD en cours de 1, sans raccourcir T.

- **Morsure ophidienne | Ophidian Bite** (3 charges, CD3, T2) : Ennemi non royal en diagonale dégagée à portée 2 d’un allié : interdit la capture à son prochain tour, CD de Ruée de fiole -1.
- **Ruée de fiole | Vial Rush** (2 charges, CD4, T5) : Déplace un allié hors Roi/Dame de 2 cases orthogonales libres, laisse deux cases Alchimiques pendant 2 tours : tout ennemi les traversant est stoppé.
- **Sonde de transmutation | Transmutation Probe** (1 charge, CD0, T11) : Choisis une ligne ou colonne contenant un allié non royal sans Roi adverse : repousse les ennemis d’une case vers leur camp. CD en cours à 0, +1 charge de Morsure si vide.

### 32. Gara — Architecte de verre

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Éclat de verre : quand un mur de verre expire ou se brise, les ennemis non royaux orthogonalement voisins ne peuvent pas capturer à leur prochain tour.

- **Tempête d’éclats | Splinter Storm** (3 charges, CD3, T2) : Protège un allié hors Roi/Dame contre les captures de pion pendant 2 tours.
- **Vitrification de masse | Mass Vitrify** (2 charges, CD4, T5) : Pose deux murs de verre sur des cases vides orthogonalement adjacentes au même allié pendant 2 tours. Deux murs actifs max, bloquent les deux camps.
- **Lame brisée | Shattered Lash** (1 charge, CD0, T12) : Brise tous tes murs ou trace une coupe sur deux cases vides/ennemies devant un allié. Élimine un pion adjacent choisi, immobilise les ennemis voisins non royaux pendant 1 tour.

### 33. Nezha — Sillage ardent

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Sillage : tes pièces ignorent le feu. Un double pas initial de pion classique enflamme la case traversée jusqu’à ton prochain tour.

- **Marcheur de feu | Fire Walker** (3 charges, CD3, T2) : Déplace un allié hors Roi/Dame de 2 cases orthogonales libres. Enflamme départ et case traversée jusqu’à ton prochain tour.
- **Chakram flamboyant | Blazing Chakram** (2 charges, CD4, T5) : Choisis allié hors Roi/Dame, ennemi non royal à portée 3 en ligne dégagée, puis une case orthogonale libre adjacente. Téléporte l’allié et interdit la capture à la cible.
- **Halo protecteur | Warding Halo** (1 charge, CD0, T11) : Un allié hors Roi/Dame reçoit un anneau 3 tours. La prochaine capture classique échoue ; l’attaquant non royal est immobilisé 1 tour.

### 34. Baruuk — Moine de la retenue

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Retenue : commence à 4. Chaque capture adverse d’un allié hors invocation et chaque Esquive/Berceuse diminue la jauge de 1 (min 0).

- **Esquive | Elude** (3 charges, CD3, T2) : Protège un allié hors Roi/Dame des captures à distance Chebyshev ≤2, hors Roi, jusqu’à ton prochain tour. Retenue -1.
- **Berceuse | Lull** (2 charges, CD5, T5) : Immobilise jusqu’à 2 ennemis non royaux orthogonalement adjacents à un allié, priorité N/S/E/O, 1 tour. Retenue -1, encore -1 si deux endormis.
- **Tempête sereine | Serene Storm** (1 charge, CD0, T8) : Retenue 0 requise. Depuis un allié non royal, choisis une direction droite/diagonale. Les ennemis sur 3 cases reculent de 2 vers leur camp, du plus éloigné au plus proche ; les bloqués sont immobilisés 2 tours.

### 35. Narin — Danseuse de givre

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Jauge de Glace : +1 par ennemi touché, max 4. Neote/Hakchum Givrent 2 tours et retirent les protections anti-capture.

- **Neote | Neote** (3 charges, CD3, T2) : Avance un allié hors Roi/Dame d'une ou deux cases libres devant ; Givre et interdit la capture du premier ennemi non royal à portée 2 devant son arrivée.
- **Naraemagi | Naraemagi** (2 charges, CD4, T5) : Absorbe le Givre d'un ennemi à portée 2 d'un allié hors Roi/Dame (+1 Glace) : un bouclier 2 tours, un actif max.
- **Hakchum / Nurinarim | Hakchum / Nurinarim** (1 charge, CD0, T13) : T10 avec 3 Glaces, sinon T13. Téléporte un allié hors Roi/Dame à portée 3 et Givre/immobilise 1 tour les ennemis orthogonalement voisins. À 3 Glaces, consomme toute la jauge et élimine un pion/mineure déjà Givré à portée 2 de l'arrivée, au choix.

### 36. Citrine — Garde cristalline

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Géoluminescence : capture près du Prisme ou d'un Cristal : CD -1, +1 Éclat (max 3). Avec 2 Éclats, les alliés proches du Prisme sont protégés des pions.

- **Explosion fracturée | Fractured Blast** (3 charges, CD3, T2) : Les 3 cases devant un allié non royal : Cristal 2 tours, retire protections ; repousse le pion ennemi central.
- **Gemme prismatique | Prismatic Gem** (2 charges, CD4, T4) : Invoque un Prisme immobile et capturable à portée 3, 4 tours, max 1. Une capture à portée 2 réduit au silence un ennemi proche du Prisme.
- **Cristallisation | Crystallize** (1 charge, CD0, T12) : Depuis un allié non royal ou le Prisme, immobilise et cristallise jusqu'à deux ennemis à portée 3 (trois si 3 Éclats consommés). Capturer une cible ainsi cristallisée protège des pions au prochain tour adverse.

### 37. Hydroid — Corsaire des Abysses

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Pillage corrosif : à l'arrivée sur une case Inondée, un ennemi non royal perd ses protections anti-capture ; tes pièces ignorent ces malus.

- **Barrage tempête | Tempest Barrage** (3 charges, CD3, T2) : Inonde deux cases vides orthogonalement voisines à portée 3 d’un allié, 3 tours, max 4. Les ennemis arrêtés dessus perdent une case de portée (hors Cavaliers).
- **Raz-de-marée | Tidal Surge** (2 charges, CD4, T5) : Déplace un allié hors Roi/Dame de deux cases orthogonales libres, inonde départ et passage 2 tours, repousse le premier ennemi directement devant l’arrivée.
- **Déluge de tentacules | Tentacle Swarm** (1 charge, CD0, T12) : Zone 3×3 sans Roi à portée 3 : inonde les cases vides 2 tours, immobilise les ennemis un tour et détruit les pions déjà sur case Inondée.

### 38. Octavia — Maestro du Tempo

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Métronome : Temps fort (tours impairs), lancer un pouvoir réduit les autres CD de 1. Temps faible (tours pairs), un déplacement sans capture de pion/mineure purge les malus.

- **Maillet | Mallet** (3 charges, CD3, T2) : Maillet immobile capturable à portée 3 d’un allié, 3 tours, max 1. Les ennemis terminant leur coup à côté ne peuvent capturer ; son preneur non royal est immobilisé.
- **Résonateur | Resonator** (2 charges, CD4, T5) : Déplace le Maillet (ou un allié hors Roi/Dame) de 2 cases libres puis attire un ennemi à exactement 2 cases alignées de son arrivée.
- **Ampli | Amp** (1 charge, CD0, T11) : Zone 3×3 sans Roi centrée sur le Maillet ou une case libre à portée 3, 2 tours : Maillet incapturable, aura diagonale ; alliés non royaux qui y commencent leur tour ignorent réduction de portée et interdiction de capture.

### 39. Qorvex — Réacteur de Béton

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Rayonnement résiduel : terminer son coup orthogonalement près d'un Pilier Chyrinka applique Radiation 2 tours, bloque les protections non absolues (hors Faille).

- **Pilier Chyrinka | Chyrinka Pillar** (3 charges, CD3, T2) : Mur incapturable, 3 tours, max 2, à portée 3. À la pose : Radiation aux ennemis non royaux orthogonalement voisins.
- **Mur de confinement | Containment Wall** (2 charges, CD4, T5) : Choisis un allié et un couloir orthogonal de 3 cases, bande 3×3 sans Roi. Attire les ennemis des flancs vers le centre et applique Radiation.
- **Explosion de creuset | Crucible Blast** (1 charge, CD0, T12) : Faisceau orthogonal de 4 cases : immobilise les ennemis non royaux. Si touche un Pilier, résonance vers le second aligné ou à portée 3 ; gèle les voisins orthogonaux des deux et choisit un pion irradié voisin à éliminer.

### 40. Temple — Pyromane du Contre-Temps

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Contre-Temps après un coup classique au tour précédent : Pyrotechnie/Cri activent Sync, CD -1 et +1 Charge de Lizzie (max 3). Tes pièces ignorent le feu.

- **Pyrotechnie | Pyrotechnics** (3 charges, CD3, T2) : Pilier de feu sur case libre à portée 3 jusqu’à ton prochain tour ; un ennemi non royal voisin orthogonal ne peut capturer. Sync : deuxième pilier à portée 2 du premier.
- **Cri du Ripper | Ripper’s Wail** (2 charges, CD4, T5) : Allié hors Roi/Dame protégé des pions et mineures jusqu’au prochain tour. Sync : incapturable et purge des malus.
- **Solo Exalté | Exalted Solo** (1 charge, CD0, T13) : T10 avec 3 Charges de Lizzie, sinon T13. Consomme les charges : 3 cases devant un allié, sans Roi adverse, feu sur les cases vides, purge les protections ennemies et immobilise. À 3 Charges, élimine la première cible pion/mineure.

### 41. Nokko — Sprodling des Tréfonds

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Décomposition vitale : une fois, un allié hors Roi/Dame capturé survit sur le champignon actif le plus proche s’il ne met pas le Roi adverse en échec.

- **Amanite | Amanite** (3 charges, CD3, T2) : Champignon immobile capturable, portée 3, 3 tours, max 2 tous types. Endort le premier ennemi non royal terminant orthogonalement voisin (une fois).
- **Bonnet de l’Aube | Dawn Cap** (2 charges, CD4, T5) : Champignon immobile capturable, portée 3, 3 tours, max 2. Alliés commençant leur tour orthogonalement voisins : ignorent réduction de portée/interdiction de capture ; première capture depuis une case voisine : CD -1.
- **Source de Spores | Spore Source** (1 charge, CD0, T11) : Depuis un allié non royal, ennemi non royal portée 3 : silence. Rebond déterministe sur 2 autres ennemis/champignons alliés à portée 2 ; immobilise les ennemis (pion déjà immobilisé éliminé), régénère les champignons et recharge l’Amanite.

## Palier 4 · Asymétriques

### 42. Dagath — Escadron maudit

**Formation :** 4 Cavaliers, aucun Fou (c1/f1). Rangée : `RNNQKNNR`.

**Passif :** Destinée funeste : capturer un de ses cavaliers immobilise le preneur au prochain tour adverse.

- **Faux de Wyrd | Wyrd Scythes** (2 charges, CD3, T3) : Une pièce adverse à portée 2 d’un cavalier ne peut plus capturer jusqu’à ton prochain tour.
- **Destin | Doom** (2 charges, CD5, T6) : Marque une pièce ennemie non royale 3 tours. Une autre capture ennemie limite la cible à 1 case pendant 2 tours.
- **Cavalerie de Rakhali | Rakhali’s Cavalry** (1 charge, CD0, T12) : Choisis un cavalier puis une case de sa rangée ou colonne. Repousse les pions et pièces mineures ennemis de cette ligne ; les bloqués sont immobilisés.

### 43. Rhino — Structure lourde

**Formation :** 0 Fou, troisième Tour c1, pion f3. Rangée : `RNRQK1NR`.

**Passif :** Impact lourd : une capture de tour immobilise les pions ennemis orthogonalement adjacents à l’arrivée.

- **Charge Rhino | Rhino Charge** (3 charges, CD3, T3) : Pion/cavalier se déplace orthogonalement de 1–3 cases, sans capture, et pousse le premier obstacle non royal si l’arrière est libre.
- **Peau de fer | Iron Skin** (2 charges, CD5, T5) : Protège une pièce alliée hors Roi et Dame pendant 3 tours, un seul bouclier actif. La prochaine capture échoue et consomme le tour adverse si légal.
- **Piétinement Rhino | Rhino Stomp** (1 charge, CD0, T14) : Fige les pièces adverses non royales dans un rayon de 2 cases d’une pièce alliée pour leur prochain tour.

### 44. Nekros — Nécromancie

**Formation :** Cavalier g1 retiré, pions avancés c3/f3. Rangée : `RNBQKB1R`.

**Passif :** Profanation : les captures ennemies hors pion avancent la disponibilité, puis réduisent le CD d’Ombres des Morts d’un tour.

- **Terreur | Terrify** (3 charges, CD3, T4) : Repousse une pièce ennemie non royale à 2 cases d’une pièce alliée d’une case vers son camp.
- **Poing de l’âme | Soul Punch** (2 charges, CD4, T6) : Sacrifie un de tes pions non cloué pour repousser de deux cases un ennemi non royal de sa colonne à 3 cases ou moins, chemin libre.
- **Ombres des morts | Shadows of the Dead** (2 charges, CD6, T14) : Ressuscite la dernière pièce alliée capturée hors reine sur les deux premières rangées ; disparaît après 4 tours.

### 45. Vauban — Ingénieur positionnel

**Formation :** Cavaliers a1/h1, Tours b1/g1, sans roque. Rangée : `NRBQKBRN`.

**Passif :** Ancrage tactique : les pièces ignorent les déplacements forcés adverses. Les tours et cavaliers échangent leur position de départ.

- **Mine entravante | Tether Mine** (3 charges, CD3, T2) : Un piège sur case vide stoppe la première pièce adverse qui y entre ou la traverse ; 2 mines actives maximum.
- **Frappe à photons | Photon Strike** (2 charges, CD4, T6) : Cible une case : au début de ton prochain tour, détruit le pion ennemi qui y demeure, sauf si sa disparition met son Roi en échec.
- **Bastille / Vortex | Bastille / Vortex** (1 charge, CD0, T13) : Zone 3×3 sans roi. Bastille interdit l’entrée adverse 2 tours ; Vortex attire vers le centre la première pièce éligible : Nord, Sud, Est, Ouest puis diagonales.

### 46. Nidus — Muraille infestée

**Formation :** 0 Dame, troisième Tour d1, quatre pions supplémentaires b3/d3/e3/g3. Rangée : `RNBRKBNR`.

**Passif :** Mutation : un pion qui atteint la sixième rangée peut se transformer en cavalier. Nidus commence sans Dame, avec 3 Tours et 12 Pions.

- **Virulence | Virulence** (3 charges, CD3, T2) : Avance d’une case libre jusqu’à deux pions alliés de la même colonne. Sélectionne deux pions (ou deux fois le même pour un seul).
- **Larve | Larva** (2 charges, CD4, T5) : Cible une case vide : attire un pion adjacent libre de se déplacer, priorité orthogonale puis diagonale ; immobilise un pion adverse attiré 1 tour.
- **Voracité | Ravenous** (1 charge, CD0, T11) : Infeste une zone 3×3 sans Roi pendant deux tours : les pions alliés à l’intérieur peuvent capturer droit devant eux.

### 47. Equinox — Dualité Jour / Nuit

**Formation :** a–d : Tour, Tour, Cavalier, Dame ; e–h : Roi, Fou, Fou, Fou. Sans roque. Rangée : `RRNQKBBB`.

**Passif :** Métamorphose : tes pièces de Jour (a–d) ne peuvent être immobilisées ; celles de Nuit (e–h) ne peuvent être déplacées de force.

- **Repos & Rage | Rest & Rage** (3 charges, CD3, T2) : Immobilise un ennemi non royal en Nuit pour un tour, ou force un pion ennemi en Jour à avancer d’une case libre.
- **Pacification & Provocation | Pacify & Provoke** (2 charges, CD5, T5) : Échange deux pièces alliées non royales, l’une de Jour et l’autre de Nuit.
- **Réparation & Mutilation | Mend & Maim** (1 charge, CD0, T11) : Si davantage d’alliés en Jour, détruis un pion ou une pièce mineure adverse à portée 2 ; sinon protège les pièces en Nuit des captures par pions et pièces mineures jusqu’au prochain tour.

### 48. Mirage — Palais des glaces

**Formation :** Standard + deux Clones c3/f3. Rangée : `RNBQKBNR`.

**Passif :** Galerie des glaces : deux clones commencent en c3/f3. Après un déplacement de Dame, les clones suivent d’une case si possible. Ils n’attaquent ni ne promeuvent.

- **Tour de passe-passe | Sleight of Hand** (3 charges, CD3, T2) : Piège un clone pendant 2 tours. Le preneur est immobilisé au prochain tour.
- **Éclipse | Eclipse** (2 charges, CD4, T5) : Un clone ne peut plus être capturé jusqu’à ton prochain tour.
- **Prisme | Prism** (1 charge, CD0, T10) : Échange ta Dame avec un de tes clones en jeu.

### 49. Khora — Familier · Chaînes

**Formation :** Cavaliers b1/c1, Fou f1, Venari d3, g1 vide. Rangée : `RNNQKB1R`.

**Passif :** Lien de Venari : si capturé, Venari revient une fois après trois de tes tours, sur une case libre près du Roi à la fin de ton 3e tour ; sinon reporté.

- **Fouet acéré | Whipclaw** (3 charges, CD3, T2) : Repousse d’une case un ennemi non royal à 2 cases en ligne droite de Venari ou de ta Dame.
- **Rets | Ensnare** (2 charges, CD5, T5) : Immobilise un ennemi non royal et un voisin adverse orthogonal, un tour.
- **Cage de Strangledôme | Strangledome** (1 charge, CD0, T12) : Sur une case vide sans Roi adjacent, crée une cage de quatre cases orthogonales : les ennemis ne peuvent y entrer ni en sortir pendant 2 tours.

### 50. Atlas — Colosse tellurique

**Formation :** Cavaliers retirés b1/g1, deux Golems c3/f3. Rangée : `R1BQKB1R`.

**Passif :** Gravats : à sa première capture, chaque Golem gagne un bouclier annulant la prochaine capture. Un Golem se déplace comme un Roi non royal.

- **Éboulement | Landslide** (3 charges, CD3, T2) : Déplace un Golem ou Pion de 2 cases libres en ligne droite et immobilise un ennemi non royal une case devant son arrivée.
- **Tectonique | Tectonics** (2 charges, CD4, T5) : Mur de pierre sur deux cases vides orthogonales adjacentes, pendant deux tours.
- **Pétrification | Petrify** (1 charge, CD0, T11) : Ennemi non royal à portée 2 d’une pièce alliée : immobilisé et incapturable pour ses deux prochains tours.

### 51. Xaku — Assemblage du Néant

**Formation :** 0 Tour, Cavalier d3, Fou e3, Pions a3/h3. Sans roque. Rangée : `1NBQKBN1`.

**Passif :** Esquive du Néant : la première tentative de capture classique d’une pièce mineure alliée échoue et consomme le tour adverse, sauf si elle donne échec.

- **Étreinte de Lohk | Grasp of Lohk** (3 charges, CD3, T3) : Choisis un pion allié, une pièce adverse non royale à portée 2, puis imite son mouvement vers une case vide à 3 cases maximum.
- **Les Égarés | The Lost** (2 charges, CD4, T5) : Ennemi non royal à portée 2 d’une pièce alliée : choisis capture interdite au prochain tour ou recul d’une case libre.
- **Le Vaste Temps Intemporel | The Vast Untime** (1 charge, CD0, T11) : Réduit la portée ennemie non royale (hors pions) d’une case pendant deux de ses tours et tes CD en cours de 2 tours.

### 52. Mesa — Verrou de lignes

**Formation :** 4 Fous, aucun Cavalier (b1/g1 remplacés). Rangée : `RBBQKBBR`.

**Passif :** Tir réflexe : tes Fous restés immobiles lors de ton dernier tour peuvent capturer une case orthogonale adjacente.

- **Batterie balistique | Ballistic Battery** (3 charges, CD3, T2) : Une pièce alliée non royale traverse une seule pièce alliée lors de son prochain déplacement sans capture. Pas d’en passant.
- **Salle de tir | Shooting Gallery** (2 charges, CD5, T5) : Une pièce adverse sous le contrôle d’un de tes Fous ou de ta Dame ne peut pas capturer à son prochain tour.
- **Pacificateurs | Peacemaker** (1 charge, CD0, T13) : Marque un Fou ou la Dame : les ennemis non royaux terminant leur coup sur une de ses cases attaquées sont immobilisés pour leur prochain tour.

### 53. Gauss — Batterie cinétique

**Formation :** Pions d2/e2 déployés d3/e3 sans double pas. Rangée : `RNBQKBNR`.

**Passif :** Batterie cinétique : un coup classique de distance de Chebyshev ≥ 3 réduit les CD en cours de 1, jamais les seuils initiaux.

- **Supersonique | Mach Rush** (3 charges, CD2, T2) : Avance un pion ou Cavalier de 2 ou 3 cases libres en ligne droite vers le camp adverse, sans capture ni en passant.
- **Blindage cinétique | Kinetic Plating** (2 charges, CD4, T5) : Protège un allié hors Roi/Dame des captures à distance Chebyshev > 2 jusqu’au prochain tour (Cavaliers exclus).
- **Hors-limites | Redline** (1 charge, CD0, T11) : Deux prochains tours : double pas libre des pions, sans en passant ni promotion ; déviation diagonale finale des Tours sans capture.

### 54. Wukong — Double céleste

**Formation :** 0 Dame, deux Jumeaux d1/d3. Rangée : `RNBQKBNR`.

**Passif :** Immortel : une fois, un Jumeau capturé revient à côté de ton Roi si une case libre et légale existe ; l’attaquant occupe normalement sa case.

- **Marcheur nuageux | Cloud Walker** (3 charges, CD3, T2) : Un Jumeau se déplace exactement deux cases en ligne ou diagonale vers une case vide, saut permis.
- **Défi | Defy** (2 charges, CD5, T5) : Un Jumeau est incapturable jusqu’au prochain tour, puis ne peut pas capturer durant ce tour. Il conserve son contrôle des cases.
- **Bâton de fer | Primal Fury** (1 charge, CD0, T12) : Élimine un pion ou une pièce mineure adverse à exactement 2 cases d’un Jumeau, en ligne dégagée.

### 55. Titania — Essaim aérien

**Formation :** Fous a/h, Tours c/f, roque désactivé. Rangée : `BNRQKRNB`.

**Passif :** Lévitation : tes Fous traversent un pion allié en déplacement sans capture (pas d’attaque à travers).

- **Enchantement | Spellbind** (3 charges, CD3, T2) : Décale un ennemi non royal à portée 3 d’un allié d’une case libre et lui interdit la capture à son prochain tour.
- **Lanterne | Lantern** (2 charges, CD5, T5) : Transforme un pion adverse en Lanterne immobile 2 tours : ses voisins ennemis non royaux doivent terminer leurs coups dans la zone, portée d’attaque incluse.
- **Ailes rasoirs | Razorwing** (1 charge, CD0, T12) : Ta Dame devient hybride Roi/Cavalier pendant 2 tours personnels et ne peut pas être capturée par des pions.

### 56. Kullervo — Lame maudite

**Formation :** 0 Dame, Cavalier d1, Fous c3/f3. Rangée : `RNBNKBNR`.

**Passif :** Soif de combat : une capture de pièce non-pion par un Cavalier/Fou allié réduit les CD en cours de 1, sans raccourcir T.

- **Avancée furieuse | Wrathful Advance** (3 charges, CD3, T2) : Téléporte ton Cavalier/Fou à côté d’un ennemi non royal à portée 3.
- **Récompense | Recompense** (2 charges, CD5, T5) : Sacrifie un pion pour protéger un Cavalier/Fou par un bouclier 3 tours (un actif maximum).
- **Malédiction collective | Collective Curse** (1 charge, CD0, T12) : Lie deux ennemis hors Roi/Dame distants de 2 max. Pendant 3 tours personnels, capturer l’un détruit l’autre si sa valeur est inférieure ou égale, sinon l’immobilise 2 tours.

### 57. Caliban — Souverain Sentient

**Formation :** Fous remplacés par Conculystes c1/f1. Rangée : `RNBQKBNR`.

**Passif :** Adaptation : les Conculystes (Fou 3 cases ou pas orthogonal) résistent au type de pièce qui vient de capturer un allié, pendant le prochain tour adverse ; un type actif.

- **Tourbillon rasoir | Razor Gyre** (3 charges, CD3, T2) : Déplace un Conculyste de deux cases libres, orthogonales ou diagonales, et repousse un ennemi non royal orthogonalement voisin de l'arrivée si possible.
- **Progéniture létale | Lethal Progeny** (2 charges, CD5, T5) : Ressuscite un Conculyste capturé sur une case libre des deux premières rangées (max 2) ; si aucun n'est capturé, protège un Conculyste contre pions et mineures jusqu'au prochain tour.
- **Frappe de fusion | Fusion Strike** (1 charge, CD0, T12) : Depuis un Conculyste, choisis une ligne sans Roi adverse : détruit ses murs et protections, élimine un pion adverse ou immobilise une mineure 2 tours à portée 4 après destruction.

### 58. Yareli — Surfeuse de Méruline

**Formation :** Tour a1 remplacée par Méruline a2, pion a3 ; grand roque interdit. Rangée : `1NBQKBNR`.

**Passif :** Monture aquatique : Méruline (3 cases dans toutes les directions, ignore la glace) remplace la Tour a. La première capture classique échoue ; elle devient un Cavalier sur sa case.

- **Pièges marins | Sea Snares** (3 charges, CD3, T2) : Ennemi non royal à portée 3 de Méruline, ou d'un allié si la monture est dissipée : immobilise 1 tour et retire les protections.
- **Aqualames | Aquablades** (2 charges, CD4, T5) : Entoure Méruline, ou un allié hors Roi/Dame après dissipation. Les ennemis terminant leur coup orthogonalement voisins ne peuvent capturer à leur tour suivant.
- **Courant de marée | Riptide** (1 charge, CD0, T12) : Case vide à portée 3 de Méruline, zone 3×3 sans Roi : attire vers le centre et immobilise 1 tour les ennemis non royaux déplacés, priorité N/S/E/O puis diagonales.

### 59. Jade — Séraphin de Lumière

**Formation :** Séraphin d2 à la place de la Dame, pion d3. Rangée : `RNB1KBNR`.

**Passif :** Chœur : Séraphin (Dame portée 4, traverse un allié sans capture). Grâce protège ses pions voisins orthogonaux des pions ; Fureur permet aux mineures voisines d'ignorer les boucliers non absolus.

- **Jugement de Lumière | Light’s Judgment** (3 charges, CD3, T2) : Puits de lumière sur une case vide à portée 3 du Séraphin, 2 tours, max 2 : allié qui y termine son coup purgé de malus, ennemi non royal dépouillé de ses protections.
- **Symphonie de miséricorde | Symphony of Mercy** (2 charges, CD4, T5) : Bascule Grâce/Fureur et déplace le Séraphin d'une ou deux cases libres, traversée d'un allié autorisée sans capture.
- **Yeux d'Ophanim | Ophanim Eyes** (1 charge, CD0, T11) : Projette trois cases alignées depuis le Séraphin sans Roi adverse : dépouille les ennemis non royaux et limite leur portée à 1 case pendant leurs 2 prochains tours.

### 60. Oraxia — Veuve des Toiles

**Formation :** Tisseuses a2/h2, pions a3/h3, pas de roque. Rangée : `1NBQKBN1`.

**Passif :** Menace du prédateur : les Tisseuses (Tour portée 4, pas diagonal, immunité aux toiles) sur a/h ne peuvent être capturées à distance supérieure à 2.

- **Étreinte de la Toile | Webbed Embrace** (3 charges, CD3, T2) : Toile sur une case vide à portée 3 d'une Tisseuse (3 tours, max 2). Stoppe et immobilise 1 tour le premier ennemi non royal qui y entre/passe.
- **Baiser de Miséricorde | Mercy’s Kiss** (2 charges, CD4, T5) : Tisseuse ou Cavalier : bondit orthogonalement près d'un ennemi hors Roi/Dame immobilisé ou interdit de capture à portée 3. Élimine pion/mineure ; Tour dépouillée et immobilisée 1 tour de plus.
- **Foulée Soyeuse | Silken Stride** (1 charge, CD0, T11) : Téléporte une Tisseuse sur case vide a/h, rangs 2–7, et crée jusqu'à deux toiles sur ses cases de départ voisines orthogonales libres (2 tours).

### 61. Uriel — Hérétique de Xata

**Formation :** Démons b1/c3/f3 ; c1/f1 libres. Rangée : `RN1QK1NR`.

**Passif :** Pacte de Soufre : Démons (diagonale 2 ou orthogonal 1, immunité au feu). Capture de Démon ou d'ennemi marqué : +1 Soufre (max 3) et CD en cours -1.

- **Infernalis | Infernalis** (3 charges, CD3, T2) : Propulse un Démon de deux cases libres en ligne droite, incendie le départ jusqu'au prochain tour et marque 2 tours les ennemis non royaux orthogonalement voisins de l'arrivée.
- **Remedium | Remedium** (2 charges, CD5, T5) : Ressuscite un Démon capturé sur les deux premières rangées (max 3) ; sinon purge les malus des Démons, marque et interdit la capture d'un ennemi non royal à portée 2.
- **Soufre | Sulfur** (1 charge, CD0, T14) : Disponible T10 avec 3 Soufres, sinon T14. Consomme le Soufre ; zone 3×3 sans Roi centrée sur/près d'un Démon, feu 2 tours, immobilisation ennemie 1 tour, élimine les pions marqués.

### 62. Brysko — Hors-la-loi de Fornax

**Formation :** Cavalier g1 remplacé par Laika e3. Rangée : `RNBQKB1R`.

**Passif :** Récupérateur : Laika, Cavalier Sentient, revient une fois à la fin du 2e tour personnel après capture, près d'une pièce lourde ou du Roi, sans échec prématuré ; capture d'un allié hors pion avec Laika présente réinitialise Mise à terre.

- **Main du mort | Dead Man’s Hand** (3 charges, CD3, T2) : Depuis un allié non royal à 3 cases alignées libres : cible ennemie non royale et un voisin orthogonal ne peuvent capturer au prochain tour.
- **Mise à terre | Takedown** (2 charges, CD4, T5) : Laika lie deux ennemis non royaux à portée 2 pendant deux tours : la capture classique de l'un dépouille et immobilise l'autre. Si absente, réinvoque Laika dans les deux premières rangées.
- **Brise-noyau | Core Breaker** (1 charge, CD0, T12) : Depuis un allié non royal, élimine un pion ou mineure en ligne droite/diagonale libre à portée 3. Une Oversphère occupe sa case 2 tours et réduit au silence les pions ennemis orthogonalement voisins.

## Palier 5 · Anomalies

### 63. Zephyr — Horizon continu

**Formation :** Pions a/h avancés en a3/h3, couture cylindrique. Rangée : `RNBQKBNR`.

**Passif :** Courant-jet : colonnes a et h reliées pour toutes tes pièces ; la couture est incluse dans les attaques, mais le roque reste classique.

- **Vent arrière | Tail Wind** (3 charges, CD3, T2) : Déplace un allié non royal de 1 à 3 cases horizontalement, chemin libre, couture a/h incluse.
- **Rafale | Airburst** (2 charges, CD4, T5) : Repousse un ennemi non royal sur la rangée à portée 3 d’un allié, de 1 ou 2 cases libres dans le même sens, couture incluse.
- **Tornades | Tornado** (1 charge, CD0, T11) : Choisis gauche/droite et une rangée sans Roi : rotation des pièces mobiles dans le cycle des cases libres de contraintes.

### 64. Follie — Caricaturiste d’encre

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Encre vivante : les ennemis touchés par tes capacités sont encrés 2 tours. Capturer un non-pion encré rend 1 charge de Carnet (max 4).

- **Perspective forcée | Forced Perspective** (3 charges, CD3, T2) : Téléporte un allié non royal à 3 cases libres max, sans capture ni promotion. Encre et interdit la capture des ennemis non royaux orthogonalement adjacents à l’arrivée.
- **Carnet de croquis | Shadowgraph** (4 charges, CD2, T2) : Roue de trois croquis : Autoportrait redirige une capture voisine ; Tremplin permet un rebond de 1 ou 2 cases ; Enclume bloque et immobilise un pion voisin à la disparition. Deux croquis actifs max, 2 tours.
- **Plein Air | Plein Air** (1 charge, CD0, T11) : Attache 1 ou 2 ennemis hors Roi/Dame encrés ou voisins d’un croquis à des ballons. Hors du plateau pendant 2 tours, case réservée ; éclatement gratuit avant ton coup, ou automatique, et immobilisation des voisins ennemis.

### 65. Sirius & Orion — Les Fils rivaux

**Formation :** 0 Dame, Sirius d1 et Orion d3. Rangée : `RNBQKBNR`.

**Passif :** Duel perpétuel : seul le frère actif est jouable. Après son coup ou un sort, l’autre fait un pas autonome sûr. Constellations : chaque pouvoir coloré, pas un coup classique, donne +1 étoile. Max 4, jamais trois identiques à la suite.

- **Éjection coronale / Taillade gravitique | Coronal Ejection / Gravitic Slash** (3 charges, CD3, T2) : Sirius attire dans sa diagonale à portée 3 ; Orion repousse en ligne à portée 3 et retire les protections. Les deux peuvent déplacer leur trou noir de 2 cases et le prolonger.
- **Sanctuaire de Lumière / Ergosphère | Sanctuary / Ergosphere** (2 charges, CD4, T5) : Sirius pose une lumière 3 tours : protection anti-pion centrale puis croix. Orion pose un trou noir 3 tours : attire un ennemi adjacent selon l’ordre déterministe.
- **Clash Céleste | Celestial Clash** (1 charge, CD0, T11) : Deux frères en jeu et au moins 2 Étoiles : les consomme sans en créer, échange les frères et immobilise les ennemis sur le segment. Le pas autonome habituel suit si légal. Si les deux couleurs ont été consommées, choisis un pion ou mineure sur la ligne à éliminer.

### 66. Grendel — Le Dévoreur

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Glouton : Ventre de deux ennemis max, états gelés pendant 3 tours personnels. Si rempli, tes non-royaux de ta moitié sont protégés des captures de pion.

- **Festin | Feast** (3 charges, CD3, T2) : Un allié non royal avale un pion ou mineure ennemie adjacente orthogonalement, hors Faille/Pétrification. Deux pièces max.
- **Nourrir | Nourish** (2 charges, CD4, T5) : Ventre non vide : CD des autres pouvoirs -2, T de Régurgitation -2 si verrouillé. Protège 1 ou 2 alliés hors Roi/Dame par une aura : leur preneur non royal est immobilisé.
- **Régurgitation | Regurgitate** (1 charge, CD0, T11) : Choisis une proie du Ventre, allié et direction, jusqu’à 4 cases libres. Pion sur impact ennemi : détruit, purge la cible, immobilise 2 tours. Mineure : atterrit devant, immobilisée 1 tour, repousse cible ou la fige si bloquée.

### 67. Koumei — Tisseuse du Destin

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Dés du Destin : chaque pouvoir lance 3d6 seedés. Béni si somme ≥14 ou ≥2 six ; mauvais présage si ≥2 un (+1 CD). Défis et Décrets permanents uniques.

- **Kumihimo | Kumihimo** (3 charges, CD3, T2) : Fil de 3 cases vides en ligne, 2 tours, un fil actif. 3–8 : traversée autorisée, interdit de capturer au prochain tour adverse ; 9–13 : stase à l’arrêt ; Béni : barrage, stoppe et immobilise. Disparaît au premier ennemi non royal touché.
- **Omikuji | Omikuji** (2 charges, CD5, T4) : Charme Omamori : allié hors Roi/Dame protégé des pions ; tire un défi de 4 tours personnels. Béni : réussi immédiatement. Décret de Fortune (-1 CD futurs min 2), Soie (mineures ancrées), Égide (centre protégé des pions).
- **Bunraku | Bunraku** (1 charge, CD0, T11) : Zone 3×3 sans Roi, centre à portée 3 d’un allié. Immobilise les ennemis non royaux 1 tour ; 9–13 ou Béni repousse les pions, Béni donne aussi un Décret unique.

Tests : `npm test`, `npm run test:matrix`, `npm run test:browser`. La matrice est un smoke déterministe, non un test exhaustif des interactions ni une mesure d’équilibrage.
