# Échiquier du Néant — Roster alpha 0.20

67 Warframes jouables, formations décrites côté Blanc et adaptées côté Noir. Les cinq paliers sont des classes de complexité : tout reste sélectionnable en laboratoire, sans compte ni progression.

## Règles système

- **Charges, CD, T** : charges par partie, CD en tours personnels, T = premier tour personnel de disponibilité. Le mode Test rapide ignore T, pas les charges ni CD. Un pouvoir consomme normalement un coup.
- **Légalité** : coups classiques et pouvoirs passent par la même simulation (makeAction), déplacements automatiques compris ; le Roi du joueur qui agit doit rester en sécurité. Une action gratuite ne peut pas découvrir un échec au Roi adverse avant la fin du tour. Aucun pouvoir ne cible le Roi directement.
- **Expirations** : obstacles, Ombres et Faille expirent au début du tour prévu (Exil : propriétaire de la pièce ; Cataclysme : Limbo). Si la disparition d’un effet au début du tour de son propriétaire mettrait le Roi du précédent joueur en échec, son retrait est exceptionnellement décalé à la fin de ce nouveau tour, avec nouvelle validation royale. La frappe de Vauban épargne un pion dont la disparition provoquerait un échec illégal.
- **Carte d’attaques** : immobilisation et interdiction de capture conservent les menaces sur le Roi ; Faille, Pétrification, portée, Voracité et obstacles modifient la géométrie. Bouclier visible : un rebond qui ne pare pas l’échec est illégal. Xaku n’esquive pas la capture de sa propre pièce donnant échec.
- **Pat** : aucun échec, aucun coup légal, aucun pouvoir légal. Rois seuls seulement si aucune résurrection pertinente reste possible. Ember conserve la partie si Inferno est acquis, non consommé, avec une pièce éligible au cimetière et un coût couvert ou une source de Flammes encore plausible (feu actif, charge ou bonus de Boule de feu). Les règles de pat, mat, répétition et 50 coups restent.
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

**Passif :** Polarité : un pion ennemi orthogonalement voisin d’au moins deux de tes pièces (hors invocations) ne peut pas avancer ; il peut capturer.

- **Attraction | Pull** (3 charges, CD3, T2) : Choisis un pion adverse puis la case exactement deux rangées vers ton camp, dans sa colonne. Les deux cases doivent être libres ; aucune capture ni promotion.
- **Polarisation | Polarize** (2 charges, CD4, T4) : Choisis deux pièces alliées (sauf le Roi) orthogonalement voisines. Elles échangent leurs cases ; aucune ne doit être immobilisée.
- **Écrasement | Crush** (1 charge, CD0, T10) : Choisis deux ennemis (sauf le Roi) orthogonalement voisins, dont au moins un à portée 3 d’un allié autre que le Roi. Échange leurs cases, sauf immunité au déplacement forcé.

### 2. Volt — Mobilité

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Surcharge : une tour peut traverser un pion allié lors d’un déplacement sans capture.

- **Vitesse | Speed** (3 charges, CD3, T1) : Choisis un pion allié qui peut avancer d’une case libre, puis sa destination parmi les huit voisines libres de cette première case, sauf le départ. Pas de capture, d’en passant ni de promotion.
- **Bouclier électrique | Electric Shield** (2 charges, CD4, T5) : Choisis une Tour alliée puis une case diagonale voisine vide. Déplace la Tour sur cette case ; le droit au roque avec elle est perdu.
- **Décharge | Discharge** (1 charge, CD0, T10) : Choisis un allié autre que le Roi puis une case vide exactement deux cases plus loin, orthogonalement. Il peut sauter une pièce intermédiaire, mais pas un terrain bloquant.

### 3. Excalibur — Offensive

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Parade : la pièce autre que le Roi ayant capturé est protégée contre les captures par pions au prochain tour adverse.

- **Élan tranchant | Slash Dash** (2 charges, CD4, T2) : Choisis un pion allié puis sa destination trois cases droit devant lui. Les trois cases doivent être libres ; aucune capture, en passant ou promotion.
- **Aveuglement radial | Radial Blind** (2 charges, CD4, T5) : Choisis un allié autre que le Roi puis un ennemi autre que le Roi à portée 2, même sans ligne dégagée. Immobilise la cible à son prochain tour (sauf immunité) ; elle conserve ses attaques.
- **Lame exaltée | Exalted Blade** (1 charge, CD0, T12) : Choisis un allié autre que le Roi puis un ennemi (sauf le Roi et la Dame) à portée 2, sur une ligne droite ou diagonale dégagée. Élimine la cible sans déplacer l’allié. Les interdictions de capture s’appliquent ; les boucliers absorbant une capture classique n’arrêtent pas ce pouvoir.

## Palier 2 · Directes

### 4. Trinity — Bastion vivant

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Lien vital : tes pions sur les huit cases autour du Roi ignorent les immobilisations et déplacements forcés adverses.

- **Puits de vie | Well of Life** (3 charges, CD3, T2) : Choisis un pion allié. Il est protégé contre les captures par pions jusqu’au début de ton deuxième prochain tour, même loin de ton Roi.
- **Vampire d’énergie | Energy Vampire** (2 charges, CD4, T5) : Choisis un ennemi autre que le Roi, sans limite de portée. Marque-le jusqu’au début de ton deuxième prochain tour. Si ton camp le capture effectivement avant l’expiration, réduis tes CD en cours de 2 et récupère une charge de Puits de vie (max 3).
- **Bénédiction | Blessing** (1 charge, CD0, T11) : Activation globale, sans cible. Jusqu’à ton prochain tour, tes pièces (sauf le Roi) dans ta moitié du plateau sont protégées contre les captures par pions, pièces mineures et unités assimilées.

### 5. Valkyr — Fureur sauvage

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Furie : un Cavalier/Fou qui vient de capturer ignore les immobilisations et interdictions de capture jusqu’à ton prochain tour.

- **Ligne de déchirure | Rip Line** (3 charges, CD3, T2) : Choisis un allié autre que le Roi puis une destination libre en ligne droite ou diagonale, à 1–3 cases, juste avant le premier obstacle occupé par une pièce. Le trajet doit être dégagé ; déplace l’allié jusqu’à cette destination.
- **Cri de guerre | Warcry** (2 charges, CD4, T5) : Choisis un allié autre que le Roi ayant au moins un ennemi autre que le Roi orthogonalement voisin. Limite la portée de ces ennemis à 1 case à leur prochain tour, sauf immunité ; les Cavaliers concernés ne peuvent plus sauter.
- **Hystérie | Hysteria** (1 charge, CD0, T12) : Choisis un allié (sauf le Roi et la Dame) puis l’une de ses huit cases voisines libres. Déplace-le sur cette case et rends-le incapturable jusqu’au début de ton deuxième prochain tour, sauf contournement de protection.

### 6. Banshee — Résonance silencieuse

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Onde sourde : une capacité adverse ciblant directement un Fou ou une Dame de ton camp, ou un allié sur leurs huit cases voisines, reçoit +1 CD (une seule fois).

- **Boom sonique | Sonic Boom** (3 charges, CD3, T2) : Choisis un allié autre que le Roi puis la case orthogonale voisine pour indiquer une direction. Repousse d’une case les ennemis (sauf le Roi) sur les deux cases devant, du plus éloigné au plus proche. Au moins une cible doit pouvoir reculer.
- **Sonar | Sonar** (2 charges, CD4, T5) : Choisis un ennemi autre que le Roi, sans limite de portée. Marque-le jusqu’au début de ton deuxième prochain tour : tes captures classiques ignorent ses protections, sans franchir la Faille ni ignorer les interdictions de capture. Sa capture classique effective réduit tes CD en cours de 1.
- **Silence | Silence** (1 charge, CD0, T11) : Activation globale, sans cible. L’adversaire ne peut lancer aucun pouvoir pendant ses deux prochains tours. Ses CD continuent de décroître ; les coups classiques restent possibles.

### 7. Harrow — Encensoir de sang

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Surbouclier de foi : un allié autre que le Roi qui capture un ennemi immobilisé est protégé contre les captures par pions, pièces mineures et unités assimilées au prochain tour adverse.

- **Condamnation | Condemn** (3 charges, CD3, T2) : Choisis un allié autre que le Roi puis le premier ennemi autre que le Roi sur une ligne orthogonale dégagée à portée 3. Immobilise la cible à son prochain tour, sauf immunité.
- **Pénitence | Penance** (2 charges, CD4, T5) : Choisis un pion allié à sacrifier sans exposer ton Roi. Réduis de 2 les CD des autres pouvoirs et avance de 2 tours le déblocage de Pacte s’il est encore verrouillé (au plus tôt ton prochain tour). Récupère une charge de Condamnation (max 3).
- **Pacte | Covenant** (1 charge, CD0, T12) : Choisis deux alliés (sauf le Roi et la Dame) distants de 2 cases au plus, ou reclique le même pour un seul. Ils deviennent incapturables jusqu’à ton prochain tour, sauf contournement de protection ; à ce prochain tour, ils ne peuvent pas capturer, sauf immunité.

### 8. Styanax — Hoplite phalangiste

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Phalange : un pion orthogonalement voisin d’un autre pion allié ignore les déplacements forcés adverses.

- **Javelot d’Axios | Axios Javelin** (3 charges, CD3, T2) : Choisis un allié (Roi compris) puis un ennemi autre que le Roi à portée 3 sur une ligne droite ou diagonale dégagée. Repousse la cible d’une case vers son camp ; si le déplacement est impossible, immobilise-la à son prochain tour, sauf immunité.
- **Frappe de Tharros | Tharros Strike** (2 charges, CD4, T5) : Choisis un ennemi autre que le Roi orthogonalement voisin d’un allié. Retire ses protections et repousse-le d’une case vers son camp ; si le déplacement est impossible, il ne peut pas capturer à son prochain tour, sauf immunité.
- **Dernier rempart | Final Stand** (1 charge, CD0, T11) : Choisis une case d’une colonne avec au moins deux alliés et aucun Roi adverse. Il faut pouvoir éliminer un pion ennemi de cette colonne à portée 3 d’un allié de la colonne, en ligne dégagée, ou repousser au moins un ennemi. Élimine le pion visible le plus proche de ta première rangée, s’il existe. Repousse les autres ennemis (sauf le Roi) de la colonne d’une case vers leur camp, du plus proche de leur première rangée au plus éloigné, si possible.

### 9. Nyx — Marionnettiste psychique

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Brouillage mental : chaque ennemi autre que le Roi déplacé de force par tes pouvoirs ne peut pas capturer à son prochain tour adverse.

- **Contrôle mental | Mind Control** (3 charges, CD3, T2) : Choisis un pion adverse puis une case libre juste devant lui (vers ton camp) ou sur un de ses côtés. Déplace-le sur cette case sans capture ni promotion ; ton passif lui interdit la capture à son prochain tour, sauf immunité.
- **Carreaux psychiques | Psychic Bolts** (2 charges, CD4, T5) : Choisis deux ennemis (sauf le Roi) à portée 3 du même allié (sans ligne dégagée requise), ou reclique le même pour un seul. Retire leurs protections et réduit leur portée de 1 à leur prochain tour (min 1, hors Cavaliers et immunités).
- **Chaos | Chaos** (1 charge, CD0, T12) : Activation globale, sans cible. Les ennemis (sauf le Roi) orthogonalement voisins d’une autre pièce de leur camp reçoivent Capture interdite à leur prochain tour, sauf immunité.

### 10. Garuda — Reine écarlate

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Soif de sang : chaque fois que tu perds une pièce hors pion ou invocation par capture classique adverse, tes CD en cours diminuent de 1, sans raccourcir T.

- **Miroir d’effroi | Dread Mirror** (3 charges, CD3, T2) : Choisis un allié (sauf le Roi et la Dame) puis une destination 1 ou 2 cases droit devant lui, trajet libre. Jusqu’au début de ton deuxième prochain tour, les ennemis situés dans les rangées devant lui ne peuvent pas le capturer, sauf contournement de protection.
- **Saignée | Bloodletting** (2 charges, CD5, T5) : Choisis un pion allié à sacrifier, puis un autre allié autre que le Roi et sa destination libre à portée 2 selon ses déplacements classiques sans capture (saut du Cavalier autorisé). Ni promotion ni téléportation ; ton Roi doit rester en sécurité.
- **Serres chercheuses | Seeking Talons** (1 charge, CD0, T12) : Choisis deux ennemis (sauf le Roi) sur des cases attaquées par tes pièces (sauf le Roi), ou reclique le même pour un seul. Pendant leurs deux prochains tours, ils ne peuvent pas se rapprocher de ta première rangée par un déplacement volontaire, même en diagonale.

### 11. Hildryn — Valkyrie de bouclier

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Garde de bouclier : une seule fois par partie, la première pièce mineure passant de ta moitié vers la moitié ennemie par un coup classique gagne un bouclier absorbant de 3 tours.

- **Incandescence | Balefire** (3 charges, CD3, T2) : Choisis un allié (Roi compris) puis un ennemi autre que le Roi à portée 2 sur une ligne droite ou diagonale dégagée. Repousse la cible d’une case vers son camp ; si le déplacement est impossible, elle ne peut pas capturer à son prochain tour, sauf immunité.
- **Pillage | Pillage** (2 charges, CD5, T5) : Choisis un allié (sauf le Roi et la Dame) puis un ennemi autre que le Roi à portée 3, même sans ligne dégagée. Retire les protections de la cible (y compris la garde anti-pions des Ailes rasoirs, sans terminer leur transformation). Jusqu’au début de ton deuxième prochain tour, protège l’allié contre les captures par pions, pièces mineures et unités assimilées, ainsi que par les Tours si une protection a été retirée.
- **Tempête d’Égide | Aegis Storm** (1 charge, CD0, T12) : Choisis un allié (sauf le Roi et la Dame). Immobilise-le et rends-le incapturable jusqu’au début de ton deuxième prochain tour, sauf contournement de protection. Limite à 1 case la portée des ennemis (sauf le Roi) situés à portée 2 de l’allié, à leur prochain tour, sauf immunité ; les Cavaliers concernés ne peuvent plus sauter.

### 12. Revenant — Spectre sentinelle

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Peau de Mesmer : capturer une de tes pièces sur tes deux premières rangées immobilise l’attaquant autre que le Roi à son prochain tour.

- **Servitude | Enthrall** (3 charges, CD3, T2) : Choisis un pion ennemi non invoqué à portée 2 d’une pièce alliée. Jusqu’au début de ton deuxième prochain tour, tes pièces glissantes peuvent le capturer ou le traverser sur leur trajet sans capturer aucune pièce après lui. Cette traversée ne prolonge pas leur ligne d’attaque.
- **Pillage spectral | Reave** (2 charges, CD4, T5) : Choisis un allié (sauf le Roi et la Dame) pouvant se déplacer, puis une case libre à exactement 2 cases sur sa rangée ou colonne. La case intermédiaire doit contenir une pièce autre que le Roi : ton allié la traverse sans la capturer. Si c’est une pièce ennemie hors jeton d’invocation, elle ne peut pas capturer à son prochain tour.
- **Danse macabre | Danse Macabre** (1 charge, CD0, T12) : Choisis un allié (sauf le Roi et la Dame). Sur ses quatre rayons orthogonaux à portée 2, repousse les ennemis (sauf le Roi) d’une case vers l’extérieur, du plus éloigné au proche. Un allié, un Roi, un jeton d’invocation ou un terrain bloquant le rayon ou l’arrêtant arrête la recherche ; un pion qui ne peut pas être repoussé est éliminé.

### 13. Inaros — Pharaon immortel

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Armure de scarabées : tes Tours et Dame ignorent les réductions de portée et interdictions de capture adverses.

- **Dessiccation | Desiccation** (3 charges, CD3, T2) : Choisis un allié autre que le Roi. Sur les trois cases de la rangée immédiatement devant lui (gauche, centre, droite), les ennemis (sauf le Roi) ne peuvent pas capturer à leur prochain tour. Il faut au moins un ennemi admissible ; les immunités s’appliquent.
- **Dévoration | Devour** (2 charges, CD5, T5) : Choisis un allié puis un ennemi autre que le Roi à exactement 2 cases sur la même rangée ou colonne, ligne dégagée. Attire la cible d’une case vers cet allié et immobilise-la à son prochain tour. La case intermédiaire doit être accessible et la cible doit pouvoir être déplacée.
- **Tempête de sable | Sandstorm** (1 charge, CD0, T11) : Choisis un allié (sauf le Roi et la Dame) sur les rangées 3 à 6. Les ennemis autour de lui tournent ensemble dans le sens horaire vers le premier emplacement admissible suivant, en sautant les alliés, Rois, jetons, cases de Faille, pièces ancrées et cases à corrosion, mur, verre, feu, Bastille, cage, mine ou terrain d’arrêt. Les ennemis (sauf le Roi) des huit cases voisines sont aussi immobilisés à leur prochain tour, sauf immunités.

### 14. Cyte-09 — Tireur de précision

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Tir d’embuscade : chaque capture classique à distance de 3 cases ou plus (diagonales comprises) réduit tous les CD en cours de 1, sans raccourcir T.

- **Repérage | Seek** (3 charges, CD3, T2) : Choisis un allié puis un ennemi autre que le Roi à portée 4, alignés sur une rangée, colonne ou diagonale, même avec obstacle. La cible reste repérée jusqu’au début de ton deuxième prochain tour. Tes Tours, Fous et Dame peuvent alors la capturer à travers un obstacle franchissable au maximum (jamais un Roi), sans prolonger leur ligne d’attaque ; leur portée reste applicable.
- **Ravitaillement | Resupply** (2 charges, CD4, T5) : Choisis un allié (sauf le Roi et la Dame) : il est ravitaillé jusqu’à la fin de ton deuxième prochain tour. Sa prochaine capture classique consomme le ravitaillement : hors Faille, elle contourne les protections non absolues, dont le bouclier absorbant. Les pions ennemis orthogonalement voisins de la case capturée sont immobilisés à leur prochain tour.
- **Neutralisation | Neutralize** (1 charge, CD0, T12) : Choisis un allié pouvant agir (sauf le Roi) hors Faille, puis un ennemi hors Faille à portée 4 en ligne droite ou diagonale, avec au plus un obstacle franchissable (jamais un Roi). Élimine sans déplacer le lanceur un pion, une pièce mineure ou une unité assimilée. Si la cible est une Tour, retire ses protections et immobilise-la pendant ses deux prochains tours. Roi et Dame exclus.

### 15. Chroma — Dragon inflexible

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Écailles draconiques : quand une Tour ou Dame alliée est capturée classiquement, réinitialise tous tes CD en cours ; l’attaquant autre que le Roi est limité à 1 case pendant ses 2 prochains tours.

- **Souffle spectral | Spectral Scream** (3 charges, CD3, T2) : Choisis un allié autre que le Roi. Sur les deux cases alignées directement devant lui, limite à 1 case la portée des ennemis (sauf le Roi) à leur prochain tour. Il faut au moins une cible ; aucun déplacement ni interdiction de capture supplémentaire.
- **Armure d'épines | Elemental Ward** (2 charges, CD5, T5) : Choisis un allié (sauf le Roi et la Dame) : protège-le contre les captures par pions, pièces mineures et unités assimilées jusqu’au début de ton deuxième prochain tour. À ton prochain tour seulement, si la pièce est alors attaquée, sélectionne Pas d’épines, la pièce puis une de ses huit cases voisines libres. Ce pas est une action bonus sans charge ni tour, et les deux Rois doivent rester en sécurité.
- **Effigie déchaînée | Effigy** (1 charge, CD0, T11) : Choisis une Tour ou une Dame alliée. Repousse chaque ennemi autre que le Roi des huit cases voisines d’une case vers l’extérieur ; les cibles impossibles à repousser sont immobilisées à leur prochain tour, sauf immunités. L’allié ignore l’immobilisation et peut franchir une pièce alliée en déplacement sans capture jusqu’au début de ton troisième prochain tour.

### 16. Gyre — Arc conducteur

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Arc critique : quand un de tes Fous ou Cavaliers fait une capture classique, le premier ennemi autre que le Roi orthogonalement voisin de la case capturée (priorité N/S/E/O) ne peut pas capturer à son prochain tour.

- **Horizon de bobine | Coil Horizon** (3 charges, CD3, T2) : Choisis une case d’arrivée vide et accessible, alignée à portée 3 d’un allié (ligne dégagée). Puis choisis un ennemi autre que le Roi orthogonalement voisin de cette case, qui peut être déplacé. Attire-le sur la case choisie.
- **Grâce cathodique | Cathode Grace** (2 charges, CD4, T5) : Choisis un pion, Cavalier ou Fou allié puis une case orthogonalement voisine libre : déplace-le sur cette case. Si cette pièce réussit une capture classique durant l’un de tes deux prochains tours (hors jetons, Ombres, Golems et Venari), réduit les CD en cours de 2 et restitue une charge d’Horizon (max 3), sans avancer les T. L’effet est consommé par la capture ou expire à la fin de ton deuxième prochain tour.
- **Onde de rotor | Rotorswell** (1 charge, CD0, T11) : Choisis un ennemi autre que le Roi à portée 3 d’un allié : immobilise-le à son prochain tour. Le courant rebondit automatiquement sur jusqu’à deux autres ennemis (sauf le Roi) distincts à portée 2 du précédent ; ils ne peuvent pas capturer à leur prochain tour. Priorité au plus proche, puis N/S/E/O, NE/NO/SE/SO, et ordre alphabétique des cases en cas d’égalité.

### 17. Voruna — Traqueuse de meute

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Instinct de meute : tes Cavaliers ignorent les protections non absolues contre une cible isolée (aucun autre ennemi dans ses huit cases voisines), hors Faille.

- **Voile de Dynar | Shroud of Dynar** (3 charges, CD3, T2) : Choisis un pion ou Cavalier allié puis une case diagonale voisine libre : déplace-le sur cette case. Protège cette pièce contre les captures par Tours et Dames jusqu’au début de ton deuxième prochain tour.
- **Crocs de Raksh | Fangs of Raksh** (2 charges, CD4, T5) : Choisis un allié (sauf le Roi et la Dame) pouvant agir, puis un ennemi autre que le Roi hors Faille à portée 2 et une case libre orthogonalement voisine de la cible. Ton allié bondit sur la case choisie sans exiger de ligne dégagée. La cible et son premier voisin ennemi autre que le Roi hors Faille (N/S/E/O) ne peuvent pas capturer à leur prochain tour.
- **Descente d'Ulfrun | Ulfrun’s Descent** (1 charge, CD0, T12) : Choisis un Cavalier allié pouvant agir (un Fou seulement s’il ne reste aucun Cavalier allié), puis un pion, une pièce mineure ou une unité assimilée ennemie hors Faille. Choisis une case libre orthogonalement voisine de cette cible, à portée 2 du lanceur : il bondit et élimine la cible. Si elle était isolée (aucune autre pièce de son camp sur ses huit cases voisines), le lanceur est incapturable jusqu’au début de ton deuxième prochain tour, hors exceptions explicites comme Sonar.

## Palier 3 · Spécialistes

### 18. Ember — Feu · Ressources

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Passif : tes pièces ignorent le feu. À la fin de chacun de tes tours, gagne 1 Flamme par pièce présente dans ton propre feu, plus 1 si une pièce est immolée sur le plateau. Tous les 3 gains cumulés (même après dépense), gagne une action bonus de Boule de feu.

- **Boule de feu | Fireball** (3 charges, CD2, T2) : Choisis une case vide non réservée, sans terrain posé (la corrosion peut coexister). Le feu bloque déplacements et lignes d’attaque jusqu’au début de ton deuxième prochain tour (deux tours adverses), sauf immunités au feu et report de disparition pour la sécurité du Roi. Tous les 3 gains de Flamme cumulés donnent un bonus de Boule de feu : le pouvoir le consomme sans prendre de charge ni le tour, même en recharge ou sans charge (au plus une fois par tour) ; les deux Rois doivent rester en sécurité.
- **Immolation | Immolation** (3 charges, CD0, T8) : Choisis une pièce alliée autre que le Roi : elle devient la seule pièce immolée jusqu’à sa perte ou son remplacement. À la fin de chacun de tes tours, y compris celui de l’activation, elle donne 1 Flamme (cumulable avec le feu). Elle ignore l’immobilisation, l’interdiction de capturer, la réduction de portée et les déplacements forcés adverses, mais reste capturable.
- **Inferno | Inferno** (1 charge, CD0, T8) : Choisis une pièce de ton cimetière, puis une case vide accessible sans glace sur tes deux premières rangées (pion sur sa rangée de départ uniquement). Ressuscite-la sur cette case en dépensant des Flammes selon son type de base : Pion 1, Cavalier 2, Fou 3, Tour 4, Dame 5. Il faut disposer du coût.

### 19. Frost — Glace · Terrain

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Passif : ses pièces ne glissent pas sur la glace. Les murs restent des obstacles physiques.

- **Gel | Freeze** (4 charges, CD2, T1) : Choisis une case vide non réservée sans terrain posé (la corrosion peut coexister) : elle devient glacée jusqu’au début de ton deuxième prochain tour. Une pièce qui s’y arrête en se déplaçant glisse d’une case dans sa direction si elle est accessible. Les Cavaliers et assimilés, les pièces immunisées, les sauts classiques, roques, téléportations et résurrections ne déclenchent pas cette glissade.
- **Boule de neige | Snow Globe** (2 charges, CD4, T4) : Choisis un pion allié non immobilisé. Crée trois cases de mur sur la rangée directement devant lui (gauche, centre, droite), toutes vides, non réservées et sans terrain posé. Les murs bloquent les déplacements et les lignes d’attaque jusqu’au début de ton deuxième prochain tour ; leur disparition peut être retardée pour la sécurité du Roi.
- **Avalanche | Avalanche** (1 charge, CD0, T12) : Choisis un allié non immobilisé (sauf le Roi). Immobilise toutes les pièces des huit cases voisines, alliées comme ennemies (sauf les Rois), à leur prochain tour (sauf immunités). Il faut au moins une pièce voisine (sauf le Roi) ; leurs attaques restent normalement actives.

### 20. Loki — Tromperie · Tempo

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Adhésion murale : tes pièces (sauf le Roi) sur les colonnes a/h sont protégées contre les captures par pions.

- **Leurre | Decoy** (3 charges, CD3, T2) : Invoque un Leurre sur une case vide non réservée sans terrain posé. Il est immobile, capturable et bloque les lignes et déplacements ; sa capture ne l’ajoute pas au cimetière. Il disparaît normalement au début de ton deuxième prochain tour, sauf report pour la sécurité du Roi.
- **Transposition | Switch Teleport** (2 charges, CD5, T5) : Choisis deux pièces alliées (sauf le Roi) capables de se déplacer, quelle que soit leur distance. Échange leur position, sans capturer et sans exiger de voie dégagée. Aucune arrivée de pion sur la première ou dernière rangée.
- **Désarmement radial | Radial Disarm** (1 charge, CD0, T12) : Activation globale : limite la portée des Dames, Tours et Fous ennemis à 2 cases pendant leurs deux prochains tours, sauf immunités. Cela n’interdit ni les captures encore à portée ni l’utilisation des pouvoirs.

### 21. Nova — Géométrie instable

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Étoile vide : un ennemi autre que le Roi qui capture une de tes pièces hors pion, invocation ou Golem ne peut pas capturer à son prochain tour.

- **Trou de ver | Worm Hole** (3 charges, CD3, T2) : Choisis deux cases distinctes, vides, non réservées et sans terrain posé. Elles forment deux portails liés jusqu’au début de ton deuxième prochain tour (disparition éventuellement retardée pour la sécurité du Roi). Une pièce des deux camps s’arrêtant sur une entrée rejoint l’autre si l’arrivée est libre et accessible, sauf immunité ; sinon elle reste sur l’entrée. La traversée simple, les téléportations (hors rebond de Tremplin) et les résurrections ne déclenchent pas le transfert.
- **Lâcher d’antimatière | Antimatter Drop** (2 charges, CD5, T6) : Choisis un allié puis une de ses huit cases voisines vides, non réservées et sans terrain posé : place un orbe (un seul actif). À ton prochain tour uniquement, choisis Déplacer l’orbe, puis la case de l’orbe et une de ses huit voisines sans terrain, vide ou occupée par un pion ennemi. Ce mouvement bonus ne consomme ni charge ni tour ; il élimine le pion percuté et fait disparaître l’orbe, même sans victime. Le bonus doit laisser les deux Rois en sécurité ; l’orbe expire à la fin du tour si inutilisé.
- **Amorce moléculaire | Molecular Prime** (1 charge, CD0, T12) : Activation globale : choisis Ralentir (Slowva) ou Accélérer (Speedva). Slowva réduit la portée maximale adverse d’une case (minimum 1), sauf le Roi, les Cavaliers et assimilés, pendant leurs deux prochains tours. Speedva permet à tes pions d’avancer de deux cases libres même s’ils ont déjà bougé, pendant tes deux prochains tours ; pas d’en passant hors départ normal. Les immunités et autres restrictions de déplacement restent applicables.

### 22. Limbo — Plans · Faille

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Deux plans : les pièces ne capturent que dans leur plan ; les pièces glissantes hors Faille traversent les cases des pièces dans la Faille.

- **Exil | Banish** (3 charges, CD3, T2) : Choisis une pièce de l’un des camps (sauf les Rois), hors jetons d’invocation. Elle entre dans la Faille sans se déplacer. Pour une alliée, retour au début de ton troisième prochain tour ; pour une ennemie, pendant ses trois prochains tours, retour au début du quatrième. La sortie peut être retardée pour la sécurité du Roi.
- **Stase | Stasis** (2 charges, CD5, T6) : Activation globale : immobilise toutes les pièces ennemies (sauf le Roi) présentes dans la Faille, hors jetons d’invocation, pendant leurs deux prochains tours (sauf immunités). Il faut au moins une cible. Elles gardent normalement leurs attaques dans leur plan.
- **Cataclysme | Cataclysm** (1 charge, CD0, T12) : Choisis le centre d’une zone complète 3×3 qui ne contient aucun Roi et au moins une pièce admissible. Toutes les pièces présentes, alliées ou ennemies hors jetons d’invocation, passent dans la Faille sans se déplacer. Elles en ressortent ensemble normalement au début de ton troisième prochain tour ; la sortie du groupe peut être retardée pour la sécurité du Roi.

### 23. Saryn — Pression toxique

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Venin persistant : tes captures corrodent leur case d’arrivée 2 tours (sauf Sol béni adverse). Les pions ennemis ne peuvent pas s’y arrêter.

- **Spores | Spores** (3 charges, CD2, T2) : Choisis un ennemi autre que le Roi hors jetons d’invocation, sans limite de portée. Infecte-le d’une Spore (max 2) ; atteindre 2 Spores l’empêche de capturer à son prochain tour. À chaque fin de son tour où il n’a pas bougé, il transmet une Spore à une pièce autre que le Roi de son propre camp hors jetons d’invocation sur ses huit cases voisines, choisi automatiquement par ordre des coordonnées (moins de 2 Spores), si elle existe.
- **Mue | Molt** (2 charges, CD4, T5) : Choisis un allié capable de se déplacer (sauf le Roi) puis une case orthogonalement voisine libre. Les deux cases doivent être sans terrain. Déplace l’allié et invoque une Mue immobile, bloquante et capturable sur sa case de départ, jusqu’au début de ton deuxième prochain tour. Une capture de la Mue par un ennemi autre que le Roi lui transmet une Spore.
- **Miasme | Miasma** (1 charge, CD0, T14) : Activation globale, seulement si au moins un ennemi autre que le Roi hors jetons d’invocation porte tes Spores. Détruit les pions ennemis portant 2 de tes Spores ; immobilise les autres cibles infectées à leur prochain tour.

### 24. Protea — Horlogère tactique

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Cadence : après 3 capacités payantes, la prochaine mineure/intermédiaire ne consomme pas de charge, mais consomme le tour et déclenche le CD. La majeure ne dépense pas le bonus de charge ; le lancer sans charge ne compte pas.

- **Éventail de grenades | Grenade Fan** (3 charges, CD3, T2) : Choisis deux cases vides sans terrain, orthogonalement voisines. Jusqu’au début de ton deuxième prochain tour, les ennemis peuvent les traverser, mais ne peuvent pas y terminer leur mouvement. Si Cadence est prête, ne consomme pas de charge, mais consomme le tour et déclenche le CD.
- **Artillerie incendiaire | Blaze Artillery** (2 charges, CD4, T5) : Choisis un allié puis une des huit cases voisines vide sans terrain. Invoque une Tourelle immobile, bloquante et capturable jusqu’au début de ton deuxième prochain tour. Elle détruit le premier pion ennemi qui termine un déplacement durant un tour adverse (hors action bonus) sur une de ses lignes orthogonales dégagées à portée 3, puis disparaît. Si Cadence est prête, ne consomme pas de charge, mais consomme le tour et déclenche le CD.
- **Ancre temporelle | Temporal Anchor** (1 charge, CD0, T11) : Choisis un allié autre que le Roi : mémorise sa case actuelle. Durant tes 3 prochains tours, choisis Rappel temporel, puis la pièce et sa case mémorisée si elle est libre et accessible : téléporte-la par une action bonus. Retire notamment l’immobilisation, l’interdiction de capture, les Spores et la Faille ; les deux Rois doivent rester en sécurité. Le rappel ne consomme pas le tour et efface l’ancre.

### 25. Ivara — Chasseresse furtive

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Maraude : les pions dans la moitié adverse capturent aussi en diagonale arrière.

- **Flèche de sommeil | Sleep Arrow** (3 charges, CD3, T2) : Choisis un allié puis un ennemi autre que le Roi à portée 3 sur une diagonale dégagée. Immobilise la cible à son prochain tour.
- **Fil de tyrolienne | Dashwire Arrow** (2 charges, CD4, T5) : Choisis deux cases vides sans terrain sur la même rangée ou colonne, distantes de 1 à 4 cases. Durant tes deux prochains tours, un pion allié sur une des entrées peut rejoindre l’autre, si libre et accessible, par un coup classique sans capture, en passant ni promotion, même si le trajet entre les entrées est obstrué.
- **Arc d’Artémis | Artemis Bow** (1 charge, CD0, T12) : Choisis un allié autre que le Roi puis un pion ou une pièce mineure ennemie (Cavalier, Fou, Venari, Conculyste, Démon, Laika ; pas Golem ni Ombre) sur une diagonale dégagée à portée 3. Élimine la cible à distance, sans déplacer l’allié.

### 26. Wisp — Architecte de zones

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Phasing : tes Cavaliers peuvent sortir d’une cage adverse vers une case légale hors cage. Les pièges s’appliquent à l’arrivée.

- **Réservoirs | Reservoirs** (3 charges, CD3, T2) : Choisis Hâte ou Vitalité, puis une case vide sans terrain dans ta moitié du plateau. Hâte : une Tour, un Fou ou une Dame alliée qui y commence son tour gagne +1 case de portée de déplacement sans capture ; un pion qui y commence son tour peut avancer de deux cases libres sans en passant ni promotion. Vitalité : protège l’allié présent contre les captures par pions ennemis. Deux réservoirs permanents max ; le plus ancien est remplacé.
- **Feu follet | Wil-O-Wisp** (2 charges, CD4, T5) : Choisis un allié autre que le Roi : mémorise un repère intangible deux cases devant lui, même si occupé. À ton prochain tour seulement, choisis Rappel du feu follet, puis l’allié et le repère s’il est libre et accessible : téléporte-le par une action bonus. Le rappel ne consomme pas le tour et les deux Rois doivent rester en sécurité.
- **Porte solaire | Sol Gate** (1 charge, CD0, T12) : Choisis un allié autre que le Roi dont la colonne ne contient pas le Roi adverse. À la fin du prochain tour adverse, immobilise à leur prochain tour les ennemis (sauf le Roi) hors jetons d’invocation encore présents sur cette colonne. Le marquage disparaît.

### 27. Ash — Ombre chirurgicale

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Hémorragie : un ennemi autre que le Roi qui commence son tour attaqué par au moins une de tes pièces de catégorie égale ou supérieure et reste immobile ne peut pas capturer à son prochain tour. Catégories croissantes : Pion < Mineure (Cavalier/Fou) < Majeure (Tour/Dame) < Roi. Les unités spéciales utilisent leur forme de base.

- **Shuriken | Shuriken** (3 charges, CD3, T2) : Choisis un allié puis un pion ennemi à portée 3, sur une ligne droite ou diagonale dégagée. Il ne peut pas avancer pendant ses deux prochains tours, mais peut capturer.
- **Écran de fumée | Smoke Screen** (2 charges, CD5, T5) : Choisis un allié (sauf le Roi et la Dame). Jusqu’au début de ton deuxième prochain tour, protège-le contre les captures depuis une case non voisine (distance supérieure à 1, diagonales comprises).
- **Téléportation fatale | Fatal Teleport** (1 charge, CD0, T12) : Choisis un allié (sauf le Roi et la Dame) puis un ennemi autre que le Roi à portée 3, même sans ligne dégagée. Téléporte l’allié sur la case libre derrière la cible, dans ton sens d’avancée. Immobilise la cible à son prochain tour.

### 28. Oberon — Gardien du bosquet

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Renouveau : un allié qui termine un coup classique sur Sol béni purge immédiatement ses malus.

- **Châtiment | Smite** (3 charges, CD3, T2) : Choisis un ennemi autre que le Roi à portée 2 d’au moins un allié, sans sélectionner la source ni exiger une ligne dégagée. Repousse-le d’une case libre vers son camp. Les pions ennemis orthogonalement voisins de son arrivée réelle ne peuvent pas capturer à leur prochain tour.
- **Sol béni | Hallowed Ground** (3 charges, CD3, T4) : Choisis la case centrale de trois cases horizontales consécutives, sans Roi adverse ; terrain interdit sauf feu, glace ou mine adverses, ou ton ancien Sol béni. Remplace la zone précédente et retire ces terrains et la corrosion adverse des trois cases. Jusqu’au début de ton troisième prochain tour, protège les alliés présents contre l’immobilisation et les déplacements forcés adverses, et empêche la corrosion adverse de s’y installer.
- **Jugement | Reckoning** (1 charge, CD0, T12) : Si ton Sol béni est actif, activation globale : immobilise les ennemis (sauf le Roi) qui s’y trouvent ou sont orthogonalement voisins d’un allié dessus. Sans Sol béni, choisis un allié et immobilise ses ennemis (sauf le Roi) orthogonalement voisins. Il faut au moins une cible ; chacune est immobilisée à son prochain tour.

### 29. Sevagoth — Dualité spectrale

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Puits des âmes : chaque capture non-pion, alliée ou adverse, hors invocations, donne une Âme (max 4). À 4, Ombre disponible avant T13.

- **Moisson | Reap** (3 charges, CD3, T2) : Choisis une case vide sans terrain à portée 3 d’au moins un allié. Jusqu’au début de ton deuxième prochain tour, la première pièce ennemie autre que le Roi qui y termine un déplacement durant un tour adverse (hors action bonus) ne peut pas capturer à son prochain tour ; la marque disparaît alors.
- **Linceul | Gloom** (2 charges, CD5, T5) : Choisis un allié autre que le Roi. Jusqu’au début de ton deuxième prochain tour, son aura suit ses déplacements et limite la portée des ennemis (sauf le Roi) sur ses huit cases voisines à 2 cases, sauf immunités ; l’expiration peut être reportée pour préserver la sécurité royale.
- **Ombre de Sevagoth | Exalted Shadow** (1 charge, CD0, T13) : Choisis une des huit cases voisines de ton Roi, libre et accessible. Invoque une Ombre mobile qui se déplace et capture comme un Cavalier, sans alimenter le Puits des âmes. Elle disparaît au début de ton quatrième prochain tour, ou plus tard si sa disparition mettrait prématurément un Roi en échec. Disponible dès 4 Âmes, même avant T13.

### 30. Dante — Chroniqueur du Néant

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Noctua : les captures classiques effectuées par tes pions rapportent chacune une Page. Toutes les deux Pages, récupère une charge du Verset le moins chargé, clair en cas d’égalité, dans la limite de ses charges initiales.

- **Verset clair | Light Verse** (3 charges, CD3, T2) : Choisis un pion ou Cavalier allié (Venari comprise). Jusqu’au début de ton deuxième prochain tour, la Garde le protège contre les captures par des pièces de même valeur ou de valeur inférieure (pion 1, Cavalier 3). Le Verset clair devient le dernier Verset prononcé.
- **Verset sombre | Dark Verse** (2 charges, CD4, T5) : Choisis un ennemi (sauf le Roi et la Dame) à portée 3 d’au moins un allié, sans sélectionner la source. Limite sa portée à 2 cases pendant ses deux prochains tours, sauf les Cavaliers, assimilés et immunités. Le Verset sombre devient le dernier Verset prononcé.
- **Verset final | Final Verse** (1 charge, CD0, T11) : Il faut avoir prononcé un Verset clair ou sombre. Dernier Verset clair : choisis 1 ou 2 alliés (sauf le Roi et la Dame ; même case deux fois pour un seul), sans limite de distance ; protège-les contre les captures par pions, pièces mineures et unités assimilées jusqu’au début de ton prochain tour. Dernier Verset sombre : activation globale, immobilise à leur prochain tour les ennemis (sauf le Roi) sous Verset sombre actif ou immobiles depuis deux de leurs tours (au moins une cible requise).

### 31. Lavos — Alchimiste des cycles

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Catalyseur universel : chaque capture classique de pièce hors pion réduit les CD en cours de 1, sans raccourcir T.

- **Morsure ophidienne | Ophidian Bite** (3 charges, CD3, T2) : Choisis un allié puis un ennemi autre que le Roi à portée 2 sur une diagonale dégagée. La cible ne peut pas capturer à son prochain tour. Réduit le CD en cours de Ruée de fiole de 1, sans avancer son T.
- **Ruée de fiole | Vial Rush** (2 charges, CD4, T5) : Choisis un allié (sauf le Roi et la Dame) puis une case libre exactement deux cases plus loin en direction orthogonale, trajet libre. Le départ et la case traversée doivent être sans terrain. Déplace l’allié et laisse deux cases Alchimiques sur le départ et le passage jusqu’au début de ton deuxième prochain tour : elles arrêtent les ennemis qui y entrent ou les traversent et interrompent leurs lignes d’attaque au-delà.
- **Sonde de transmutation | Transmutation Probe** (1 charge, CD0, T11) : Choisis le mode Rangée ou Colonne, puis une case de la ligne qui contient un allié autre que le Roi et aucun Roi adverse. Repousse d’une case vers leur camp les ennemis (sauf le Roi) de la ligne si possible, les plus proches de leur camp d’abord. Remet tes CD à 0 sans avancer les T ; restitue une charge de Morsure ophidienne seulement si elle n’en a plus. Peut s’activer sans ennemi sur la ligne.

### 32. Gara — Architecte de verre

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Éclat de verre : quand un mur de verre expire ou se brise, les ennemis (sauf le Roi) orthogonalement voisins ne peuvent pas capturer à leur prochain tour.

- **Tempête d’éclats | Splinter Storm** (3 charges, CD3, T2) : Choisis un allié (sauf le Roi et la Dame). Jusqu’au début de ton deuxième prochain tour, protège-le contre les captures par pions ennemis.
- **Vitrification de masse | Mass Vitrify** (2 charges, CD4, T5) : Choisis deux cases vides sans terrain, toutes deux orthogonalement voisines du même allié (sans le sélectionner). Crée deux murs de verre bloquant les déplacements et lignes d’attaque des deux camps jusqu’au début de ton deuxième prochain tour. Impossible si un de tes murs de verre est encore présent.
- **Lame brisée | Shattered Lash** (1 charge, CD0, T12) : Si tes murs de verre sont présents, brise-les tous : choisis un pion ennemi orthogonalement voisin d’un mur, ou le mur proposé si aucun pion n’est éligible. Sans mur, choisis un allié puis une direction orthogonale : les deux cases devant lui doivent être vides ou ennemies, sans Roi ni obstacle. Élimine un pion ennemi orthogonalement voisin des murs ou de la coupe au choix, s’il existe (sinon confirme la case proposée). Immobilise les autres ennemis (sauf le Roi) orthogonalement voisins des murs ou de la coupe à leur prochain tour. Briser tes murs déclenche aussi Éclat de verre.

### 33. Nezha — Sillage ardent

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Sillage : tes pièces ignorent le feu. Un double pas initial de pion classique enflamme la case traversée jusqu’à ton prochain tour.

- **Marcheur de feu | Fire Walker** (3 charges, CD3, T2) : Choisis un allié (sauf le Roi et la Dame) puis une case libre exactement deux cases plus loin en direction orthogonale, trajet libre. Le départ et le passage doivent être sans terrain ou déjà sous ton feu. Déplace l’allié et enflamme départ et passage jusqu’au début de ton prochain tour.
- **Chakram flamboyant | Blazing Chakram** (2 charges, CD4, T5) : Choisis un allié (sauf le Roi et la Dame) puis un ennemi autre que le Roi à portée 3, sur une ligne droite ou diagonale dégagée. Choisis ensuite une case libre orthogonalement voisine de cet ennemi. Téléporte l’allié sur cette case ; la cible ne peut pas capturer à son prochain tour.
- **Halo protecteur | Warding Halo** (1 charge, CD0, T11) : Choisis un allié (sauf le Roi et la Dame) : donne-lui un bouclier absorbant (Halo) jusqu’au début de ton troisième prochain tour, un actif max. La prochaine capture classique annulée consomme le tour adverse, brise le Halo et immobilise l’attaquant autre que le Roi à son prochain tour. L’annulation doit rester légale et les contournements de protection s’appliquent.

### 34. Baruuk — Moine de la retenue

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Retenue : commence à 4. Chaque capture adverse d’un allié hors invocation et chaque Esquive diminue la jauge de 1. Berceuse la réduit de 1 par cible retenue, au plus 2 (minimum 0).

- **Esquive | Elude** (3 charges, CD3, T2) : Choisis un allié (sauf le Roi et la Dame). Protège-le contre les captures effectuées à portée 2, sauf par un Roi ou contournement de protection, jusqu’au début de ton deuxième prochain tour. Retenue −1 (minimum 0).
- **Berceuse | Lull** (2 charges, CD5, T5) : Choisis un allié voisin d’au moins un ennemi éligible (sauf le Roi). Immobilise jusqu’à 2 de ses voisins ennemis orthogonaux à leur prochain tour, automatiquement dans l’ordre Nord, Sud, Est, Ouest. Retenue −1, ou −2 si deux cibles sont immobilisées (minimum 0).
- **Tempête sereine | Serene Storm** (1 charge, CD0, T8) : Retenue 0 requise. Choisis un allié autre que le Roi puis une case voisine pour indiquer une direction orthogonale ou diagonale : vise les ennemis (sauf le Roi) sur les trois premières cases de cette ligne. Du plus éloigné au plus proche sur la ligne, repousse chacun jusqu’à 2 cases vers son propre camp ; s’il n’a pas reculé de 2 cases, immobilise-le pendant ses 2 prochains tours.

### 35. Narin — Danseuse de givre

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Jauge de Glace (max 4) : Neote +1 si ennemi touché ; Naraemagi +1 par absorption ; Hakchum non chargé +1 par ennemi touché. Dès 3 Glaces, Hakchum vide la jauge même s’il touche des ennemis. Neote/Hakchum : Givre 2 tours et purge des protections contre les captures.

- **Neote | Neote** (3 charges, CD3, T2) : Choisis un allié (sauf le Roi et la Dame) puis une case libre une ou deux cases droit devant, trajet libre. Depuis son arrivée réelle, cherche le premier ennemi autre que le Roi dans les deux cases devant, sans obstacle : retire ses protections, applique Givre jusqu’au début de ton deuxième prochain tour et il ne peut pas capturer à son prochain tour. Si une cible est trouvée, gagne 1 Glace (max 4).
- **Naraemagi | Naraemagi** (2 charges, CD4, T5) : Choisis un allié (sauf le Roi et la Dame) puis un ennemi autre que le Roi à portée 2 portant ton Givre. Retire ce Givre et gagne 1 Glace (max 4). Donne à l’allié un bouclier absorbant jusqu’au début de ton deuxième prochain tour : la prochaine capture classique est annulée et consomme le tour adverse si l’action reste légale, sauf contournement de protection ; remplace tes autres boucliers.
- **Hakchum / Nurinarim | Hakchum / Nurinarim** (1 charge, CD0, T13) : T10 dès 3 Glaces, sinon T13. Choisis un allié (sauf le Roi et la Dame) puis une case libre à portée 3 pour le téléporter ; retire les protections des ennemis (sauf le Roi) orthogonalement voisins de son arrivée, applique Givre jusqu’au début de ton deuxième prochain tour et immobilise-les à leur prochain tour. Avec moins de 3 Glaces, gagne 1 par ennemi touché (max 4). Dès 3 Glaces, consomme toute la jauge et, si une cible éligible existe, choisis un pion, une pièce mineure ou une unité assimilée ennemie portant déjà ton Givre à portée 2 de la case choisie pour l’éliminer.

### 36. Citrine — Garde cristalline

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Géoluminescence : capture classique sur une cible à 2 cases ou moins de ton Prisme (diagonales comprises) ou sur une cible marquée Cristal par toi : CD -1, +1 Éclat (max 3). Dès 2 Éclats, tes alliés (sauf le Roi) hors invocations sur les huit cases voisines du Prisme sont protégés contre les captures par pions.

- **Explosion fracturée | Fractured Blast** (3 charges, CD3, T2) : Choisis un allié autre que le Roi ayant au moins un ennemi autre que le Roi sur les trois cases de la rangée devant lui (gauche, centre, droite). Retire les protections de ces ennemis et applique Cristal jusqu’au début de ton deuxième prochain tour : les protections non absolues sont contournées, hors Faille. Repousse le pion ennemi de la case centrale d’une case droit devant si possible.
- **Gemme prismatique | Prismatic Gem** (2 charges, CD4, T4) : Choisis une case vide sans terrain à portée 3 d’un allié. Invoque un Prisme immobile et capturable jusqu’au début de ton quatrième prochain tour, un actif max. Quand tu réalises une capture classique effective à portée 2 du Prisme, gagne 1 Éclat (max 3), réduis tes CD en cours de 1 et le premier ennemi autre que le Roi dans ce rayon ne peut pas capturer à son prochain tour (plus proche, puis priorité N/S/E/O et diagonales).
- **Cristallisation | Crystallize** (1 charge, CD0, T12) : Choisis un allié autre que le Roi ou ton Prisme, puis un ennemi autre que le Roi à portée 3. La cible et l’autre ennemi éligible (sauf le Roi) le plus proche de la source (s’il existe ; départage N/S/E/O, diagonales) perdent leurs protections, reçoivent Cristal et Cristallisation jusqu’au début de ton deuxième prochain tour et sont immobilisés à leur prochain tour. Dès 3 Éclats, consomme-les pour affecter jusqu’à 2 autres ennemis au lieu d’un. Une capture classique effective d’une cible cristallisée donne 1 Éclat et réduit tes CD de 1 ; elle protège le preneur autre que le Roi contre les captures par pions au prochain tour adverse.

### 37. Hydroid — Corsaire des Abysses

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Pillage corrosif : à l’arrivée sur tes cases Inondées, un ennemi autre que le Roi (hors invocation) perd ses protections contre les captures et 1 de portée à son prochain tour (sauf Cavaliers et assimilés pour la portée). Tes pièces ignorent ces malus.

- **Barrage tempête | Tempest Barrage** (3 charges, CD3, T2) : Choisis deux cases vides sans terrain, orthogonalement voisines, chacune à portée 3 d’un allié ; au plus 2 cases Inondées alliées déjà actives. Inonde-les jusqu’au début de ton troisième prochain tour (max 4 pour ce pouvoir). Tout ennemi autre que le Roi (hors jetons d’invocation) qui y arrive, même par déplacement forcé, perd ses protections et subit une portée réduite de 1 case à son prochain tour (hors Cavalier et assimilés pour la portée, immunités et Hydroid).
- **Raz-de-marée | Tidal Surge** (2 charges, CD4, T5) : Choisis un allié (sauf le Roi et la Dame) puis une case libre à 2 cases orthogonales, trajet libre. Inonde le départ et la case traversée jusqu’au début de ton deuxième prochain tour, sans écraser un terrain incompatible ; les plus anciennes cases Inondées sont retirées au-delà de 4. Repousse d’une case, dans la même direction, l’ennemi autre que le Roi directement devant la destination choisie si possible.
- **Déluge de tentacules | Tentacle Swarm** (1 charge, CD0, T12) : Choisis le centre d’une zone complète 3×3 sans Roi à portée 3 d’un allié. Inonde les cases vides sans terrain jusqu’au début de ton deuxième prochain tour et immobilise les ennemis (sauf le Roi) de la zone à leur prochain tour. Élimine à la place les pions ennemis déjà sur tes cases Inondées, hors Faille.

### 38. Octavia — Maestro du Tempo

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Métronome : Temps fort (tours impairs), lancer un pouvoir réduit les autres CD de 1. Temps faible (tours pairs), un déplacement sans capture d’un pion, d’une pièce mineure ou assimilée purge les malus.

- **Maillet | Mallet** (3 charges, CD3, T2) : Choisis une case vide sans terrain à portée 3 d’un allié. Invoque un Maillet immobile et capturable jusqu’au début de ton troisième prochain tour (un actif max). Un ennemi autre que le Roi qui finit un déplacement orthogonalement voisin du Maillet ne peut pas capturer lors de sa prochaine action principale (celle de ce tour si le déplacement a été gratuit, celle de son prochain tour sinon) ; si Ampli est actif, cela vaut aussi pour les voisins diagonaux. Immobilise le preneur autre que le Roi du Maillet à son prochain tour.
- **Résonateur | Resonator** (2 charges, CD4, T5) : Choisis ton Maillet, ou un allié (sauf le Roi et la Dame) si le Maillet est absent, puis une case libre à 2 cases en ligne droite ou diagonale, trajet libre. Déplace la pièce vers cette case. Si possible, attire d’une case vers cette destination le premier ennemi éligible (sauf le Roi) situé exactement à 2 cases orthogonales de celle-ci (Nord, Sud, Est, Ouest).
- **Ampli | Amp** (1 charge, CD0, T11) : Choisis ton Maillet comme centre ; s’il est absent, choisis une case vide sans terrain à portée 3 d’un allié. La zone doit être une 3×3 complète sans Roi, valable jusqu’au début de ton deuxième prochain tour. Pendant l’effet, Maillet incapturable et son interdiction de capture s’étend aux voisins diagonaux. Les alliés (sauf le Roi) qui commencent leur tour dans la zone ignorent la réduction de portée et l’interdiction de capture durant ce tour.

### 39. Qorvex — Réacteur de Béton

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Rayonnement résiduel : un ennemi autre que le Roi qui termine son coup orthogonalement voisin d’un de tes Piliers reçoit Radiation 2 tours. Durant cet effet, ses protections non absolues sont ignorées (hors Faille).

- **Pilier Chyrinka | Chyrinka Pillar** (3 charges, CD3, T2) : Choisis une case vide sans terrain à portée 3 d’un allié ; au plus 1 Pilier déjà actif. Pose un Pilier incapturable bloquant les déplacements et les lignes jusqu’au début de ton troisième prochain tour. À la pose, applique Radiation jusqu’au début de ton deuxième prochain tour aux ennemis (sauf le Roi) orthogonalement voisins : leurs protections non absolues sont contournées, hors Faille.
- **Mur de confinement | Containment Wall** (2 charges, CD4, T5) : Choisis un allié autre que le Roi puis une case orthogonalement voisine pour indiquer la direction. La bande de 3 cases de long sur 3 de large devant l’allié doit être complète, sans Roi, avec au moins un ennemi autre que le Roi d’un flanc pouvant rejoindre une case centrale libre. En partant du plus proche, attire d’une case les ennemis (sauf le Roi) déplaçables des flancs vers les cases centrales libres, un seul par case centrale (Ouest avant Est si couloir vertical, Nord avant Sud si horizontal). Applique Radiation jusqu’au début de ton deuxième prochain tour aux ennemis déplacés.
- **Explosion de creuset | Crucible Blast** (1 charge, CD0, T12) : Choisis un allié autre que le Roi puis une case orthogonalement voisine pour orienter le faisceau : jusqu’à 4 cases, sans Roi adverse, immobilise les ennemis (sauf le Roi) à leur prochain tour. Le faisceau traverse les obstacles et peut viser une ligne vide. Si la ligne touche un Pilier allié, elle résonne aussi vers ton autre Pilier s’il est aligné ou à portée 3 du premier. Immobilise également leurs voisins ennemis orthogonaux ; si un pion ennemi irradié hors Faille est orthogonalement voisin d’un de ces Piliers, choisis-le pour l’éliminer à la place.

### 40. Temple — Pyromane du Contre-Temps

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Contre-Temps : après un coup classique à ton tour précédent, Pyrotechnie/Cri activent Sync, leur propre CD -1 et +1 Charge de Lizzie (max 3). Tes pièces ignorent le feu.

- **Pyrotechnie | Pyrotechnics** (3 charges, CD3, T2) : Choisis une case vide sans terrain à portée 3 d’un allié, avec moins de 2 feux alliés actifs. Pose du feu jusqu’à ton prochain tour ; le premier voisin ennemi autre que le Roi orthogonal de la première case ne peut pas capturer à son prochain tour (Nord, Sud, Est, Ouest). Sync si ton tour précédent était un coup classique : si tu n’as aucun feu actif et qu’une seconde case vide sans terrain est à portée 2 de la première, choisis-la pour y poser du feu aussi. Sync réduit le CD de ce pouvoir de 1 et donne 1 Charge de Lizzie (max 3).
- **Cri du Ripper | Ripper’s Wail** (2 charges, CD4, T5) : Choisis un allié (sauf le Roi et la Dame) : protège-le contre les captures par pions, pièces mineures et unités assimilées jusqu’au début de ton deuxième prochain tour. Sync si ton tour précédent était un coup classique : à la place, rends-le incapturable pendant cette même durée et purge immédiatement ses malus, immobilisation comprise. Sync réduit le CD de ce pouvoir de 1 et donne 1 Charge de Lizzie (max 3).
- **Solo Exalté | Exalted Solo** (1 charge, CD0, T13) : T10 dès 3 Charges de Lizzie, sinon T13. Choisis un allié autre que le Roi puis la case juste devant lui : les trois cases droit devant doivent exister et ne contenir aucun Roi adverse. Pose du feu jusqu’à ton prochain tour sur les cases vides sans terrain ; retire les protections des ennemis (sauf le Roi) de la ligne et immobilise-les à leur prochain tour. Consomme toute la jauge ; dès 3 Charges, élimine à la place le premier pion, pièce mineure ou unité assimilée ennemie hors Faille sur la ligne.

### 41. Nokko — Sprodling des Tréfonds

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Décomposition vitale : une fois par partie, après la capture classique d’un allié (sauf le Roi et la Dame), il revient sur ton champignon actif le plus proche, consommé, si la case est légale et sans échec au Roi adverse. La pièce sauvée ne rejoint pas le cimetière ; sa prise ne déclenche pas Destin de Dagath.

- **Amanite | Amanite** (3 charges, CD3, T2) : Choisis une case vide sans terrain à portée 3 d’un allié. Invoque une Amanite immobile et capturable jusqu’au début de ton troisième prochain tour (max 2 champignons tous types). Une seule fois par Amanite, immobilise le premier ennemi autre que le Roi qui finit un déplacement orthogonalement voisin, à son prochain tour.
- **Bonnet de l’Aube | Dawn Cap** (2 charges, CD4, T5) : Choisis une case vide sans terrain à portée 3 d’un allié. Invoque un Bonnet de l’Aube immobile et capturable jusqu’au début de ton troisième prochain tour (max 2 champignons tous types). Les alliés (sauf le Roi) commençant leur tour orthogonalement voisins ignorent la réduction de portée et l’interdiction de capture durant ce tour. Une capture classique effective depuis une case orthogonalement voisine réduit tes CD en cours de 1, une fois par action.
- **Source de Spores | Spore Source** (1 charge, CD0, T11) : Choisis un allié autre que le Roi puis un ennemi autre que le Roi à portée 3 : la cible ne peut pas capturer à son prochain tour. Le pouvoir rebondit jusqu’à 2 fois sur l’ennemi autre que le Roi ou champignon allié non encore touché le plus proche à portée 2 du précédent (priorité N/S/E/O, diagonales). Immobilise les ennemis des rebonds à leur prochain tour ; élimine à la place les pions déjà immobilisés hors Faille. Les champignons touchés retrouvent 3 tours de durée à partir du lancement et leur déclenchement d’Amanite est réactivé.

## Palier 4 · Asymétriques

### 42. Dagath — Escadron maudit

**Formation :** 4 Cavaliers, aucun Fou (c1/f1). Rangée : `RNNQKNNR`.

**Passif :** Destinée funeste : capturer un de tes Cavaliers immobilise le preneur autre que le Roi à son prochain tour.

- **Faux de Wyrd | Wyrd Scythes** (2 charges, CD3, T3) : Choisis un ennemi autre que le Roi à portée 2 d’un de tes Cavaliers, sans sélectionner le Cavalier. La cible ne peut pas capturer à son prochain tour.
- **Destin | Doom** (2 charges, CD5, T6) : Choisis une pièce ennemie autre que le Roi, hors jetons : marque-la jusqu'au début de ton troisième prochain tour. Si une autre pièce ennemie est effectivement perdue par ta prise avant l'expiration (hors jetons et Golems), consomme la marque et limite la portée de la cible marquée à 1 case pendant ses 2 prochains tours. Une pièce sauvée par Décomposition de Nokko ne déclenche pas Destin.
- **Cavalerie de Rakhali | Rakhali’s Cavalry** (1 charge, CD0, T12) : Choisis un Cavalier allié puis une autre case de sa rangée ou colonne. La ligne entière doit être sans Roi adverse et contenir au moins une des cibles indiquées. Repousse d’une case vers leur propre camp les pions, Cavaliers, Fous, Conculystes, Démons et Laika ennemis sur cette ligne, en commençant par ceux les plus proches de leur camp. Immobilise les cibles bloquées à leur prochain tour.

### 43. Rhino — Structure lourde

**Formation :** 0 Fou, troisième Tour c1, pion f3. Rangée : `RNRQK1NR`.

**Passif :** Impact lourd : quand une de tes Tours capture, les pions ennemis orthogonalement voisins de sa case d’arrivée sont immobilisés à leur prochain tour.

- **Charge Rhino | Rhino Charge** (3 charges, CD3, T3) : Choisis un pion ou Cavalier allié puis une case à 1–3 cases orthogonales, chemin intermédiaire libre. Déplace ta pièce jusqu’à la destination, sans capture ; si elle est occupée par une pièce déplaçable, alliée ou ennemie (sauf les Rois), repousse-la d’une case dans la même direction si la case derrière est libre. Les jetons immobiles (comme le Leurre) ne peuvent pas être repoussés par cette charge.
- **Peau de fer | Iron Skin** (2 charges, CD5, T5) : Choisis un allié (sauf le Roi et la Dame), si tu n’as aucun bouclier absorbant actif. Donne-lui un bouclier absorbant jusqu’au début de ton troisième prochain tour. La prochaine capture classique est annulée et consomme le tour adverse si l’action reste légale, sauf contournement de protection.
- **Piétinement Rhino | Rhino Stomp** (1 charge, CD0, T14) : Choisis un allié ayant au moins un ennemi éligible (sauf le Roi) dans un rayon de portée 2. Immobilise les ennemis (sauf le Roi) dans ce rayon à leur prochain tour ; leurs attaques restent normalement actives.

### 44. Nekros — Nécromancie

**Formation :** Cavalier g1 retiré, pions avancés c3/f3. Rangée : `RNBQKB1R`.

**Passif :** Profanation : chaque capture effective d’une pièce ennemie hors pion, invocation, Golem, Ombre ou Venari avance de 1 tour la disponibilité, puis réduit le CD d’Ombres des Morts tant qu’il reste une charge. Une pièce sauvée (Décomposition de Nokko ou Immortel de Wukong) ne compte pas.

- **Terreur | Terrify** (3 charges, CD3, T4) : Choisis un allié puis un ennemi autre que le Roi à portée 2. Repousse l’ennemi d’une case vers son propre camp si son déplacement est légal et la case derrière libre.
- **Poing de l’âme | Soul Punch** (2 charges, CD4, T6) : Choisis un pion allié puis un ennemi autre que le Roi sur la même colonne, à portée 3. Sacrifie ton pion et repousse l’ennemi de deux cases vers son propre camp : les deux cases derrière doivent être libres, ton Roi doit rester en sécurité.
- **Ombres des morts | Shadows of the Dead** (2 charges, CD6, T14) : La dernière pièce alliée capturée éligible (sauf le Roi et la Dame) est imposée. Choisis son bouton dans le cimetière (« Rappeler » dans le Conclave), puis une case vide sans terrain sur tes deux premières rangées, ou la rangée de départ des pions pour un pion. Ressuscite-la comme Ombre jusqu’au début de ton quatrième prochain tour ; elle disparaît ensuite et ne retourne pas au cimetière si capturée.

### 45. Vauban — Ingénieur positionnel

**Formation :** Cavaliers a1/h1, Tours b1/g1, sans roque. Rangée : `NRBQKBRN`.

**Passif :** Ancrage tactique : les pièces ignorent les déplacements forcés adverses. Les tours et cavaliers échangent leur position de départ.

- **Mine entravante | Tether Mine** (3 charges, CD3, T2) : Choisis une case vide sans terrain. La Mine reste en place jusqu’à son déclenchement : elle arrête la première pièce ennemie qui y entre ou la traverse, puis disparaît. Maximum deux Mines actives.
- **Frappe à photons | Photon Strike** (2 charges, CD4, T6) : Choisis une case sans terrain, occupée ou non. Au début de ton prochain tour, la frappe élimine tout pion ennemi présent sur cette case, sauf si sa disparition met son Roi en échec. Aucun effet sur les autres pièces.
- **Bastille / Vortex | Bastille / Vortex** (1 charge, CD0, T13) : Choisis Bastille ou Vortex, puis le centre d’une zone complète 3×3 sans Roi. Bastille exige une zone sans terrain et interdit l’entrée et la traversée ennemies jusqu’au début de ton deuxième prochain tour. Vortex attire immédiatement vers le centre libre une seule pièce de l’un des deux camps (sauf les Rois), éligible selon l’ordre nord, sud, est, ouest, puis diagonales NE, NO, SE, SO.

### 46. Nidus — Muraille infestée

**Formation :** 0 Dame, troisième Cavalier d1, six pions supplémentaires a3/b3/d3/e3/g3/h3 (miroir noir d8, rangée 6). Rangée : `RNBNKBNR`.

**Passif :** Mutation : un de tes pions atteignant sa sixième rangée par un coup classique peut devenir Cavalier (rangée 6 pour les Blancs, 3 pour les Noirs). Nidus commence sans Dame, avec 2 Tours, 3 Cavaliers et 14 Pions.

- **Virulence | Virulence** (3 charges, CD3, T2) : Choisis un pion allié puis un autre pion allié de la même colonne, ou le même deux fois pour un seul. Chaque pion choisi avance d’une case libre vers le camp ennemi ; les deux doivent pouvoir avancer. Pas de capture, d’en passant ni de promotion ou Mutation.
- **Larve | Larva** (2 charges, CD4, T5) : Choisis une case vide sans terrain, voisine d’au moins un pion de l’un des deux camps pouvant être attiré. Attire automatiquement un seul pion sur cette case, priorité aux voisins orthogonaux, puis diagonaux, puis par ordre des coordonnées. Si le pion est ennemi, immobilise-le à son prochain tour.
- **Voracité | Ravenous** (1 charge, CD0, T11) : Choisis le centre d’une zone complète 3×3 sans Roi ni terrain. Jusqu’au début de ton deuxième prochain tour, un pion allié situé dans la zone peut aussi capturer un ennemi sur la case directement devant lui. Le Roi ennemi est également menacé par cette attaque.

### 47. Equinox — Dualité Jour / Nuit

**Formation :** a–d : Tour, Tour, Cavalier, Dame ; e–h : Roi, Fou, Fou, Fou. Sans roque. Rangée : `RRNQKBBB`.

**Passif :** Métamorphose : tes pièces de Jour (a–d) ne peuvent être immobilisées ; celles de Nuit (e–h) ne peuvent être déplacées de force.

- **Repos & Rage | Rest & Rage** (3 charges, CD3, T2) : Choisis un ennemi autre que le Roi. En Nuit (colonnes e–h), immobilise-le à son prochain tour ; en Jour (a–d), seuls les pions sont éligibles : force le pion à avancer d’une case libre vers ton camp. Respecte les immunités aux déplacements forcés.
- **Pacification & Provocation | Pacify & Provoke** (2 charges, CD5, T5) : Choisis une pièce alliée autre que le Roi en Jour (colonnes a–d) puis une pièce alliée autre que le Roi en Nuit (e–h), ou l’inverse. Échange immédiatement leurs cases, sans limitation de distance ni prise ; les deux doivent pouvoir se déplacer.
- **Réparation & Mutilation | Mend & Maim** (1 charge, CD0, T11) : Le mode est automatique selon le nombre de tes pièces sur le plateau (hors jetons). Si le Jour (a–d) domine, choisis un ennemi à portée 2 d’un allié : pion, Cavalier, Fou, Venari, Conculyste, Démon ou Laika ; élimine-le sans déplacement. Sinon, égalité comprise, activation globale : protège tes pièces (sauf le Roi) en Nuit (e–h) contre les captures par pions, pièces mineures et unités assimilées jusqu’à ton prochain tour.

### 48. Mirage — Palais des glaces

**Formation :** Standard + deux Clones c3/f3. Rangée : `RNBQKBNR`.

**Passif :** Galerie des glaces : deux clones commencent en c3/f3 en Blanc, c6/f6 en Noir. Après un déplacement de ta Dame, ils suivent d’une case dans sa direction si possible. Ils n’attaquent ni ne promeuvent.

- **Tour de passe-passe | Sleight of Hand** (3 charges, CD3, T2) : Choisis un de tes Clones en jeu. Il est piégé jusqu’au début de ton deuxième prochain tour : si une pièce ennemie autre que le Roi le capture pendant ce délai, elle est immobilisée à son prochain tour. Le Clone est capturé normalement.
- **Éclipse | Eclipse** (2 charges, CD4, T5) : Choisis un de tes Clones en jeu. Il devient incapturable jusqu’au début de ton 2e prochain tour.
- **Prisme | Prism** (1 charge, CD0, T10) : Choisis ta Dame puis un de tes Clones en jeu, à n’importe quelle distance. Échange leurs cases sans trajet ni capture. L’autre Clone suit d’une case la direction du déplacement de la Dame, si possible ; le Clone échangé ne bouge pas de nouveau.

### 49. Khora — Familier · Chaînes

**Formation :** Cavaliers b1/c1, Fou f1, Venari d3, g1 vide. Rangée : `RNNQKB1R`.

**Passif :** Lien de Venari : si capturé, Venari revient une fois après trois de tes tours, sur une case libre près du Roi à la fin de ton 3e tour ; sinon reporté.

- **Fouet acéré | Whipclaw** (3 charges, CD3, T2) : Choisis Venari ou ta Dame puis un ennemi autre que le Roi à portée 2, aligné en ligne droite ou diagonale, même sans ligne dégagée. Repousse cet ennemi d’une case vers son propre camp ; la case d’arrivée doit être libre et le déplacement autorisé.
- **Rets | Ensnare** (2 charges, CD5, T5) : Choisis un ennemi autre que le Roi, à n’importe quelle distance. Immobilise-le à son prochain tour, ainsi que son premier voisin orthogonal ennemi autre que le Roi s’il existe (ordre des coordonnées).
- **Cage de Strangledôme | Strangledome** (1 charge, CD0, T12) : Choisis une case vide sans terrain, avec ses quatre voisines orthogonales sans terrain et aucun Roi dans les huit cases voisines. Les quatre cases orthogonales forment une Cage : les pièces ennemies ne peuvent ni y entrer ni en sortir jusqu’au début de ton deuxième prochain tour. Un Cavalier de Wisp peut en sortir.

### 50. Atlas — Colosse tellurique

**Formation :** Cavaliers retirés b1/g1, deux Golems c3/f3. Rangée : `R1BQKB1R`.

**Passif :** Gravats : à la première capture effectuée par chaque Golem, il gagne un bouclier absorbant qui annule la prochaine capture. Un Golem se déplace comme le Roi, sans être le Roi.

- **Éboulement | Landslide** (3 charges, CD3, T2) : Choisis un Golem ou un pion allié pouvant se déplacer, puis une arrivée à exactement deux cases libres, trajet libre. Le Golem avance en ligne droite ou diagonale ; le pion avance droit devant, sans capture ni promotion. Immobilise l’ennemi autre que le Roi éventuel situé une case au-delà de l’arrivée, dans la direction du mouvement, à son prochain tour.
- **Tectonique | Tectonics** (2 charges, CD4, T5) : Choisis deux cases vides sans terrain, orthogonalement voisines. Un mur de pierre occupe ces deux cases et interdit leur traversée ou occupation aux deux camps jusqu’au début de ton deuxième prochain tour.
- **Pétrification | Petrify** (1 charge, CD0, T11) : Choisis un ennemi autre que le Roi à portée 2 d’au moins un allié, même sans ligne dégagée. Pétrifie-le pendant ses deux prochains tours : il est incapturable et cesse d’attaquer au sens des cases contrôlées, avec immobilisation sauf immunité. Une pièce immunisée (Jour d’Equinox) peut encore se déplacer ou capturer ; certains pouvoirs retirent sa protection.

### 51. Xaku — Assemblage du Néant

**Formation :** 0 Tour, Cavalier d3, Fou e3, Pions a3/h3. Sans roque. Rangée : `1NBQKBN1`.

**Passif :** Esquive du Néant : la première tentative de capture classique d’une pièce mineure alliée échoue et consomme le tour adverse, sauf si elle donne échec.

- **Étreinte de Lohk | Grasp of Lohk** (3 charges, CD3, T3) : Choisis un pion allié pouvant se déplacer, puis un ennemi autre que le Roi à portée 2 de ce pion. Choisis une case libre à portée 3 pour y déplacer le pion selon la géométrie de mouvement de la cible : les trajets glissants doivent être dégagés. Le pion conserve sa forme ; pas de capture, d’en passant ni de promotion.
- **Les Égarés | The Lost** (2 charges, CD4, T5) : Choisis Silence (capture interdite) ou Retraite (Retreat en solo), puis un ennemi autre que le Roi à portée 2 d’au moins un allié. Silence : la cible ne peut pas capturer à son prochain tour. Retraite : repousse-la d’une case vers son propre camp si cette case est libre et le déplacement autorisé.
- **Le Vaste Temps Intemporel | The Vast Untime** (1 charge, CD0, T11) : Activation globale : pendant les deux prochains tours adverses, réduit d’une case la portée ennemie (sauf le Roi et les pions), ce qui empêche aussi le saut habituel des Cavaliers. Les immunités et les mouvements de Golem ou de Dame sous Ailes rasoirs ne sont pas affectés. Réduit immédiatement tes CD en cours de 2 tours personnels, sans avancer le tour de déblocage ni restituer de charge.

### 52. Mesa — Verrou de lignes

**Formation :** 4 Fous, aucun Cavalier (b1/g1 remplacés). Rangée : `RBBQKBBR`.

**Passif :** Tir réflexe : tes Fous restés immobiles lors de ton dernier tour peuvent capturer une case orthogonale adjacente.

- **Batterie balistique | Ballistic Battery** (3 charges, CD3, T2) : Choisis une pièce alliée autre que le Roi qui n’a pas déjà la charge balistique. Elle peut traverser une seule pièce alliée lors d’un déplacement classique sans capture, si sa géométrie le permet. La charge disparaît au premier déplacement classique sans capture de cette pièce, même sans franchissement ; pas d’en passant par-dessus un allié.
- **Salle de tir | Shooting Gallery** (2 charges, CD5, T5) : Choisis un de tes Fous ou ta Dame, puis un ennemi autre que le Roi sur une case qu’il attaque. La cible ne peut pas capturer à son prochain tour. Aucun déplacement de la source.
- **Pacificateurs | Peacemaker** (1 charge, CD0, T13) : Choisis un de tes Fous ou ta Dame. À la fin du prochain coup adverse consommant son tour, toute pièce ennemie autre que le Roi déplacée et arrivée sur une case attaquée par cette pièce est immobilisée à son prochain tour. Le marquage cesse alors ; si la pièce marquée a disparu, aucun effet.

### 53. Gauss — Batterie cinétique

**Formation :** Pions d2/e2 déployés d3/e3 sans double pas. Rangée : `RNBQKBNR`.

**Passif :** Batterie cinétique : un coup classique à distance de 3 cases ou plus (diagonales comprises) réduit les CD en cours de 1, jamais les seuils initiaux.

- **Supersonique | Mach Rush** (3 charges, CD2, T2) : Choisis un pion ou un Cavalier allié (Venari également éligible) puis une arrivée à deux ou trois cases libres vers le camp adverse, trajet libre. Le pion avance droit devant ; le Cavalier ou Venari peut aussi avancer en diagonale. Pas de capture, d’en passant ni de promotion.
- **Blindage cinétique | Kinetic Plating** (2 charges, CD4, T5) : Choisis un allié (sauf le Roi et la Dame). Jusqu’au début de ton 2e prochain tour, protège-le contre les captures depuis une distance supérieure à deux cases (diagonales comprises). Les captures de Cavaliers ou de Venari ignorent cette protection.
- **Hors-limites | Redline** (1 charge, CD0, T11) : Activation globale, pour tes deux prochains tours personnels. Tes pions peuvent avancer de deux cases libres même hors de leur rangée de départ, sans promotion ni en passant avec ce double pas. Tes Tours peuvent prolonger un déplacement orthogonal sans capture par un dernier pas diagonal libre, sans capturer.

### 54. Wukong — Double céleste

**Formation :** 0 Dame, deux Jumeaux d1/d3. Rangée : `RNBQKBNR`.

**Passif :** Immortel : une fois, un Jumeau capturé revient à côté de ton Roi si une case libre et légale existe ; l’attaquant occupe normalement sa case.

- **Marcheur nuageux | Cloud Walker** (3 charges, CD3, T2) : Choisis un Jumeau pouvant se déplacer, puis une case libre à exactement deux cases en ligne droite ou diagonale. Saute directement sur cette case, même par-dessus un obstacle, sans capture. Un Portail sur l’arrivée peut prolonger le déplacement.
- **Défi | Defy** (2 charges, CD5, T5) : Choisis un seul Jumeau. Il devient incapturable jusqu’au début de ton deuxième prochain tour (deux tours adverses), et peut encore capturer durant cette protection, sauf autres effets. À ce deuxième prochain tour uniquement, il lui est interdit de capturer ; il peut se déplacer sans capture et conserve ses attaques.
- **Bâton de fer | Primal Fury** (1 charge, CD0, T12) : Choisis un Jumeau puis un ennemi à exactement deux cases en ligne droite ou diagonale dégagée : pion, Cavalier, Fou, Venari, Conculyste, Démon ou Laika. Élimine la cible sans déplacer le Jumeau.

### 55. Titania — Essaim aérien

**Formation :** Fous a/h, Tours c/f, roque désactivé. Rangée : `BNRQKRNB`.

**Passif :** Lévitation : tes Fous traversent un pion allié en déplacement sans capture (pas d’attaque à travers).

- **Enchantement | Spellbind** (3 charges, CD3, T2) : Choisis un ennemi autre que le Roi à portée 3 d’au moins un allié, puis une de ses huit cases voisines libres et autorisées. Déplace la cible sur cette case, même en diagonale. Elle ne peut pas capturer à son prochain tour.
- **Lanterne | Lantern** (2 charges, CD5, T5) : Choisis un pion ennemi, à n’importe quelle distance : immobilise-le pendant ses deux prochains tours et fais-en le centre de la Lanterne. Jusqu’au début de ton deuxième prochain tour, les ennemis (sauf le Roi) se trouvant dans ses huit cases voisines doivent y rester (ou atteindre le centre), même pour attaquer. Le pion reste capturable.
- **Ailes rasoirs | Razorwing** (1 charge, CD0, T12) : Choisis ta Dame : elle se déplace et capture comme le Roi (sans le devenir) ou un Cavalier, au lieu de sa géométrie habituelle. Elle est transformée et protégée contre les captures par pions jusqu’au début de ton deuxième prochain tour. Cela couvre un seul de tes prochains tours d’action et deux tours adverses. Les purges peuvent retirer la garde anti-pions sans terminer la transformation ; un report de sécurité du retour à la forme Dame ne prolonge pas cette garde.

### 56. Kullervo — Lame maudite

**Formation :** 0 Dame, Cavalier d1, Fous c3/f3. Rangée : `RNBNKBNR`.

**Passif :** Soif de combat : une capture de pièce non-pion par un Cavalier/Fou allié réduit les CD en cours de 1, sans raccourcir T.

- **Avancée furieuse | Wrathful Advance** (3 charges, CD3, T2) : Choisis un Cavalier/Fou allié (ou assimilé), puis une case libre voisine, orthogonalement ou en diagonale, d’un ennemi autre que le Roi situé à portée 3 de la pièce choisie. Téléporte ton allié sur cette arrivée, sans capture.
- **Récompense | Recompense** (2 charges, CD5, T5) : Choisis un pion allié à sacrifier, puis un Cavalier/Fou allié (ou assimilé). Il reçoit un bouclier absorbant jusqu’au début de ton 3e prochain tour : la prochaine tentative de capture classique est annulée et consomme le bouclier, sauf contournement. Impossible si un allié possède déjà un bouclier absorbant.
- **Malédiction collective | Collective Curse** (1 charge, CD0, T12) : Choisis deux ennemis (sauf le Roi et la Dame) à portée 2 l’un de l’autre. Jusqu’au début de ton 3e prochain tour, si tu captures effectivement l’un par un coup classique, l’autre est détruit si sa valeur est inférieure ou égale à celle du capturé ; sinon il est immobilisé pendant ses 2 prochains tours.

### 57. Caliban — Souverain Sentient

**Formation :** Fous remplacés par Conculystes c1/f1. Rangée : `RNBQKBNR`.

**Passif :** Adaptation : les Conculystes (diagonale 3 cases ou pas orthogonal) résistent au type de pièce autre que le Roi qui vient de faire une capture classique d’un allié, pendant le prochain tour adverse. Un seul type actif.

- **Tourbillon rasoir | Razor Gyre** (3 charges, CD3, T2) : Choisis un Conculyste capable d’agir, puis une arrivée libre à 2 cases en ligne droite ou diagonale dégagée. Si un ennemi autre que le Roi est orthogonalement voisin de l’arrivée, sélectionne-en un : il est repoussé d’une case dans la direction qui l’éloigne du Conculyste, si possible. Sinon, valide l’arrivée seule.
- **Progéniture létale | Lethal Progeny** (2 charges, CD5, T5) : Si un Conculyste a été capturé et que tu en as moins de 2 présents ou stockés hors plateau, choisis une case libre de tes 2 rangées de départ pour ressusciter le dernier capturé. Sinon, choisis un Conculyste présent : il est protégé contre les captures par pions, pièces mineures et unités assimilées jusqu’au début de ton 2e prochain tour.
- **Frappe de fusion | Fusion Strike** (1 charge, CD0, T12) : Choisis un Conculyste puis un pion, une pièce mineure ou une unité assimilée ennemie à portée 4 sur la même rangée ou colonne, sans Roi adverse sur cette ligne. Détruit les murs (dont verre, enclume et pilier) et retire les protections des pièces des deux camps (sauf les Rois) sur toute la ligne. Le trajet doit alors être libre : élimine le pion ciblé ou immobilise la pièce mineure ou unité assimilée ciblée pendant ses 2 prochains tours.

### 58. Yareli — Surfeuse de Méruline

**Formation :** Tour a1 remplacée par Méruline a1, pion a2 ; grand roque interdit. Rangée : `QNBQKBNR`.

**Passif :** Monture aquatique : Méruline (3 cases dans toutes les directions, ignore la glace) remplace la Tour a. La première capture classique échoue ; elle devient un Cavalier sur sa case.

- **Pièges marins | Sea Snares** (3 charges, CD3, T2) : Choisis un ennemi autre que le Roi à portée 3 de Méruline, ou d’un allié autre que le Roi une fois la monture dissipée. Retire les protections de la cible et l’immobilise à son prochain tour.
- **Aqualames | Aquablades** (2 charges, CD4, T5) : Cible Méruline jusqu’à ce qu’une tentative de capture classique adverse échoue et la transforme en Cavalier. Ensuite, cible un allié (sauf le Roi et la Dame). Aura active jusqu’à la fin du prochain tour adverse : tout ennemi (sauf le Roi) qui termine un déplacement sur une case voisine orthogonale reçoit Capture interdite à son prochain tour (sauf immunité).
- **Courant de marée | Riptide** (1 charge, CD0, T12) : Méruline doit être présente. Choisis une case vide à portée 3 d’elle, sans Roi dans les huit cases voisines. Attire un seul ennemi voisin (sauf le Roi) sur cette case et l’immobilise à son prochain tour : premier ennemi éligible selon Nord, Sud, Est, Ouest puis diagonales.

### 59. Jade — Séraphin de Lumière

**Formation :** Séraphin d2 à la place de la Dame, pion d3. Rangée : `RNB1KBNR`.

**Passif :** Chœur : Séraphin (Dame de portée 4, traverse un allié sans capture). Grâce protège ses pions orthogonalement voisins contre les captures par pions ; Fureur permet aux pièces mineures et unités assimilées voisines d’ignorer les protections non absolues.

- **Jugement de Lumière | Light’s Judgment** (3 charges, CD3, T2) : Choisis une case vide sans terrain à portée 3 du Séraphin : un Puits de lumière y reste jusqu’au début de ton 2e prochain tour. Lorsqu’une pièce autre que le Roi y termine un déplacement, il purge certains malus et l’immobilisation d’un allié, ou retire les protections d’un ennemi. Deux puits actifs maximum : un troisième remplace le plus ancien.
- **Symphonie de miséricorde | Symphony of Mercy** (2 charges, CD4, T5) : Choisis le Séraphin puis une arrivée libre à 1 ou 2 cases en ligne droite ou diagonale. Le trajet peut traverser un seul allié, pas un ennemi ni un obstacle ; aucune capture. Bascule alors le Chant de Grâce à Fureur ou inversement.
- **Yeux d'Ophanim | Ophanim Eyes** (1 charge, CD0, T11) : Choisis le Séraphin puis l’extrémité à exactement 3 cases en ligne droite ou diagonale. Le trajet doit inclure au moins un ennemi autre que le Roi et aucun Roi adverse. Retire les protections de tous les ennemis (sauf le Roi) sur ces 3 cases et limite leur portée à 1 case pendant leurs 2 prochains tours.

### 60. Oraxia — Veuve des Toiles

**Formation :** Tisseuses a2/h2, pions a3/h3, pas de roque. Rangée : `1NBQKBN1`.

**Passif :** Menace du prédateur : les Tisseuses (Tour portée 4, pas diagonal, immunité aux toiles) sur a/h ne peuvent être capturées à distance supérieure à 2.

- **Étreinte de la Toile | Webbed Embrace** (3 charges, CD3, T2) : Choisis une case vide sans terrain à portée 3 d’une Tisseuse. Pose une toile jusqu’au début de ton 3e prochain tour. Elle arrête et immobilise à son prochain tour le premier ennemi autre que le Roi (hors Tisseuse) qui entre ou traverse, puis disparaît. Deux toiles actives maximum : la plus ancienne est remplacée.
- **Baiser de Miséricorde | Mercy’s Kiss** (2 charges, CD4, T5) : Choisis une Tisseuse ou un Cavalier capable d’agir, puis un pion, une pièce mineure, une unité assimilée ou une Tour ennemie à portée 3, immobilisée ou qui ne peut pas capturer, hors Faille. Choisis une arrivée libre orthogonalement voisine de la cible : ton allié bondit sans trajet à dégager. Élimine le pion, la pièce mineure ou l’unité assimilée ; retire les protections de la Tour et l’immobilise pendant ses 2 prochains tours.
- **Foulée Soyeuse | Silken Stride** (1 charge, CD0, T11) : Choisis une Tisseuse puis une case libre sur a/h, rangée 2 à 7 : elle s’y téléporte sans capture. Pose jusqu’à 2 toiles sur des cases libres sans terrain orthogonalement voisines du départ, par priorité Nord, Sud, Est, Ouest, jusqu’au début de ton 2e prochain tour. Maximum 2 toiles au total, les plus anciennes sont remplacées.

### 61. Uriel — Hérétique de Xata

**Formation :** Démons b1/c3/f3 ; c1/f1 libres. Rangée : `RN1QK1NR`.

**Passif :** Pacte de Soufre : Démons (diagonale 2 ou orthogonal 1, immunité au feu). Une capture classique par un Démon ou d’un ennemi que tu as marqué : +1 Soufre (max 3), CD en cours -1.

- **Infernalis | Infernalis** (3 charges, CD3, T2) : Choisis un Démon puis une arrivée libre à 2 cases orthogonalement, chemin dégagé. Sa case de départ prend feu jusqu’à ton prochain tour si elle ne portait pas déjà de terrain. Marque de Soufre les ennemis (sauf le Roi) orthogonalement voisins de l’arrivée réelle jusqu’au début de ton 2e prochain tour.
- **Remedium | Remedium** (2 charges, CD5, T5) : Si un Démon a été capturé et que tu en as moins de 3 présents ou stockés hors plateau, choisis une case libre de tes 2 rangées de départ pour ressusciter le dernier capturé. Sinon, choisis un ennemi autre que le Roi à portée 2 d’un Démon présent : purge certains malus et l’immobilisation de tes Démons présents, marque la cible de Soufre jusqu’au début de ton 2e prochain tour et lui interdit la capture à son prochain tour.
- **Soufre | Sulfur** (1 charge, CD0, T14) : Disponible T10 avec 3 Soufres, sinon T14 ; consomme tout ton Soufre. Choisis un centre sur un Démon ou parmi ses 8 cases voisines : aucun Roi dans la zone 3×3 (bord du plateau compris). Les cases sans terrain autorisées prennent feu jusqu’au début de ton 2e prochain tour. Élimine les pions ennemis marqués de Soufre et immobilise les autres ennemis (sauf le Roi) de la zone à leur prochain tour.

### 62. Brysko — Hors-la-loi de Fornax

**Formation :** Cavalier g1 remplacé par Laika e3. Rangée : `RNBQKB1R`.

**Passif :** Récupérateur : Laika, Cavalier Sentient, revient une fois à la fin de ton 2e tour après capture, près d’une pièce majeure (Tour/Dame, hors unités spéciales) ou du Roi, sans échec prématuré ; report si aucune case légale. Une capture classique adverse d’un allié hors pion avec Laika présente (elle-même comprise) annule le CD de Mise à terre, sans avancer T.

- **Main du mort | Dead Man’s Hand** (3 charges, CD3, T2) : Choisis un allié autre que le Roi puis un ennemi autre que le Roi à 3 cases ou moins, en ligne droite ou diagonale dégagée. La cible et, s’il existe, son premier voisin ennemi autre que le Roi orthogonal (Nord, Sud, Est, Ouest) ne peuvent pas capturer à leur prochain tour.
- **Mise à terre | Takedown** (2 charges, CD4, T5) : Si Laika est présente, choisis deux ennemis (sauf le Roi) différents à portée 2 d’elle. Jusqu’au début de ton 2e prochain tour, capturer classiquement l’un retire les protections de l’autre et l’immobilise à son prochain tour. Si Laika est absente et non stockée hors plateau, choisis une case libre de tes 2 rangées de départ pour la faire revenir ; tu peux alors lier deux cibles à portée 2 ou valider le rappel seul.
- **Brise-noyau | Core Breaker** (1 charge, CD0, T12) : Choisis un allié capable d’agir (sauf le Roi), puis un pion, une pièce mineure ou une unité assimilée ennemie hors Faille à portée 3, en ligne droite ou diagonale dégagée. Élimine la cible et invoque une Oversphère immobile et capturable sur sa case jusqu’au début de ton 2e prochain tour. Au début des tours adverses tant qu’elle est présente, les pions ennemis orthogonalement voisins ne peuvent pas capturer durant ce tour.

## Palier 5 · Anomalies

### 63. Zephyr — Horizon continu

**Formation :** Pions a/h avancés en a3/h3, couture cylindrique. Rangée : `RNBQKBNR`.

**Passif :** Courant-jet : colonnes a et h reliées pour toutes tes pièces ; la couture est incluse dans les attaques, mais le roque reste classique.

- **Vent arrière | Tail Wind** (3 charges, CD3, T2) : Choisis un allié autre que le Roi puis une case libre sur sa rangée, à 1 à 3 cases vers la gauche ou la droite, chemin dégagé. Déplace la pièce sans capture : a et h sont voisines sur le cylindre.
- **Rafale | Airburst** (2 charges, CD4, T5) : Choisis un allié puis un ennemi autre que le Roi sur la même rangée à portée 3, chemin dégagé, en comptant la couture a/h. Repousse automatiquement la cible dans le même sens jusqu’à 2 cases libres ; elle s’arrête à la dernière case autorisée, à au moins 1 case du départ.
- **Tornades | Tornado** (1 charge, CD0, T11) : Choisis gauche ou droite puis une case d’une rangée sans Roi. Les pièces éligibles des deux camps tournent ensemble d’un cran dans le cycle des cases disponibles, avec couture a/h. Les cases exclues (corrosion, mur de glace, verre, enclume, pilier, case réservée par un Ballon, feu, Bastille, cage, grenade, mine, invocation, Faille, compteur d’immobilisation ou immunité aux déplacements forcés) sont sautées.

### 64. Follie — Caricaturiste d’encre

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Encre vivante : tes effets d’Encre marquent leurs cibles 2 tours. Toute capture classique d’un ennemi hors pion marqué de ton Encre rend 1 charge de Carnet (max 4).

- **Perspective forcée | Forced Perspective** (3 charges, CD3, T2) : Choisis un allié (sauf le Roi), puis son arrivée finale libre : téléportation à portée 3, sans capture ni promotion. Pour rebondir de 1 ou 2 cases sur un Tremplin allié, choisis directement l’arrivée finale proposée, même au-delà de portée 3 ; si elle est accessible sans rebond, la téléportation directe est prioritaire. Le rebond continue dans le sens vers le Tremplin sur chaque axe décalé, en ligne droite ou diagonale (d4 via f5 rebondit en diagonale vers h7 ; g6 est prioritairement direct). Encre jusqu’au début de ton 2e prochain tour les ennemis (sauf le Roi) orthogonalement voisins de l’arrivée réelle : ils ne peuvent pas capturer à leur prochain tour.
- **Carnet de croquis | Shadowgraph** (4 charges, CD2, T2) : Choisis Autoportrait, Tremplin ou Enclume (roue en solo ou duel local, boutons en Conclave), puis une case vide sans terrain (2 croquis actifs maximum, jusqu’au début de ton 2e prochain tour). Autoportrait : invoque un Autoportrait immobile et capturable qui se sacrifie à la place d’un allié (sauf le Roi et la Dame) voisin dans les 8 directions lors d’une tentative de capture classique, sans déplacement de l’attaquant, qu’il encre si ce n’est pas le Roi. Tremplin : propose un rebond allié de 1 ou 2 cases libres dans le même sens lors d’un coup classique ou de Perspective ; sélectionne l’arrivée finale proposée. Enclume : mur bloquant ; à sa disparition immobilise le premier pion ennemi orthogonalement voisin à son prochain tour (Nord, Sud, Est, Ouest) et l’encre pendant 4 demi-coups.
- **Plein Air | Plein Air** (1 charge, CD0, T11) : Choisis 1 ou 2 ennemis (sauf le Roi et la Dame) encrés par toi ou voisins d’un de tes Croquis dans les 8 directions (même cible deux fois pour une seule, si proposée), non immunisés aux déplacements forcés. Stocke-les dans des Ballons hors plateau, cases réservées, jusqu’au début de ton 2e prochain tour. Action bonus Éclater les ballons : retour avant ton coup, en priorité sur leurs cases de départ ensemble. Si un retour sur une origine libre met un des Rois en échec, le bonus est refusé (sauf retour groupé sûr) ; si une origine est physiquement inaccessible, recherche une autre case sûre. À l'échéance, retour automatique sur les origines ensemble si possible, sinon sur les cases autorisées les plus proches selon un ordre déterministe, sans mettre en échec le Roi du joueur précédent. Le prochain joueur peut être en échec ; les pièces sans retour sûr sont reportées. À leur retour, immobilise à leur prochain tour et encre pendant 4 demi-coups à partir du retour les ennemis (sauf le Roi) orthogonalement voisins des cases de retour effectives.

### 65. Sirius & Orion — Les Fils rivaux

**Formation :** 0 Dame, Sirius d1 et Orion d3. Rangée : `RNBQKBNR`.

**Passif :** Duel perpétuel : seul le frère actif peut jouer un coup classique ; les autres pièces restent jouables. Après son coup ou un sort de frère, l’inactif tente un pas libre sûr. Chaque pouvoir coloré active son frère et ajoute une étoile (4 dernières max, jamais trois identiques à la suite).

- **Éjection coronale / Taillade gravitique | Coronal Ejection / Gravitic Slash** (3 charges, CD3, T2) : Choisis Sirius ou Orion présent (pas 3 Étoiles consécutives du même frère), puis la cible ennemie autre que le Roi à portée 3, chemin dégagé. Sirius attire d’une case sur sa diagonale vers lui ; Orion repousse d’une case sur une ligne droite ou diagonale et retire les protections. Ton trou noir peut aussi être ciblé : déplacement de 2 cases libres dans le sens du pouvoir, durée prolongée d’un tour et attraction d’un ennemi voisin. Active le frère choisi et ajoute son Étoile (max 4), puis l’autre peut faire son pas autonome si légal.
- **Sanctuaire de Lumière / Ergosphère | Sanctuary / Ergosphere** (2 charges, CD4, T5) : Choisis Sirius ou Orion présent (pas 3 Étoiles consécutives du même frère), puis une case sans terrain. Sirius : lumière sur une case libre ou alliée, protège les alliés (sauf le Roi) contre les captures par pions au centre, puis en croix orthogonale dès ton prochain tour. Orion : trou noir sur case vide, un actif max ; attire aussitôt le premier ennemi éligible (sauf le Roi) parmi les 8 voisins (Nord, Sud, Est, Ouest puis diagonales). Durée jusqu’au début de ton 3e prochain tour ; active le frère et ajoute son Étoile (max 4), puis pas autonome de l’autre si légal.
- **Clash Céleste | Celestial Clash** (1 charge, CD0, T11) : Les deux frères doivent être présents et tu dois avoir au moins 2 Étoiles. Consomme toutes les Étoiles sans en créer, échange les frères et immobilise à leur prochain tour les ennemis (sauf le Roi) sur le segment entre eux. Si les deux couleurs d’Étoiles sont présentes et qu’un pion, une pièce mineure ou une unité assimilée éligible est sur ce segment, choisis-en un à éliminer ; sinon activation globale. Le pas autonome habituel suit si légal.

### 66. Grendel — Le Dévoreur

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Glouton : Ventre de deux ennemis max, états gelés pendant 3 tours personnels. Dès une proie dans le Ventre, tes pièces de ta moitié (sauf le Roi) sont protégés contre les captures par pions.

- **Festin | Feast** (3 charges, CD3, T2) : Choisis un allié capable d’agir (sauf le Roi) puis un pion, une pièce mineure ou une unité assimilée ennemie orthogonalement voisine, hors Faille/Pétrification. Avale la cible dans le Ventre (2 proies maximum) : sa case est libérée et ses compteurs d’état suspendus hors plateau. Retour automatique prévu au début de ton 3e prochain tour, sur la case de départ ou une autre case autorisée si nécessaire ; report si aucun retour légal.
- **Nourrir | Nourish** (2 charges, CD4, T5) : Le Ventre doit contenir au moins une proie, sans la consommer. Choisis 1 ou 2 alliés (sauf le Roi et la Dame ; même pièce deux fois pour une seule). Jusqu’à ton prochain tour, toute capture effective de l’un d’eux immobilise son preneur autre que le Roi à son prochain tour. Réduit de 2 tours personnels les CD des autres pouvoirs et avance de 2 tours l’ouverture de Régurgitation si encore verrouillée, sans la rendre disponible avant ton prochain tour.
- **Régurgitation | Regurgitate** (1 charge, CD0, T11) : Choisis une proie du Ventre, un allié capable d’agir (sauf le Roi), puis une case voisine pour indiquer la direction (orthogonale ou diagonale). Projette la proie jusqu’à 4 cases libres, avec au moins 1 case d’arrivée possible. Si un pion percute un ennemi autre que le Roi, seule la proie est détruite ; retire les protections de la cible et l’immobilise pendant ses 2 prochains tours. Sinon la proie revient immobilisée à son prochain tour. Si une pièce mineure ou une unité assimilée percute un ennemi, elle le repousse d’une case si possible, sinon l’immobilise pendant ses 2 prochains tours.

### 67. Koumei — Tisseuse du Destin

**Formation :** Standard. Rangée : `RNBQKBNR`.

**Passif :** Dés du Destin : chaque pouvoir validé lance 3 dés à six faces. Béni si total ≥14 ou au moins deux 6 ; mauvais présage si au moins deux 1 (+1 CD). Défi Omikuji : 4 tours personnels ; Décrets uniques, permanents.

- **Kumihimo | Kumihimo** (3 charges, CD3, T2) : Choisis les 2 extrémités d’un fil droit de 3 cases vides sans terrain, orthogonal ou diagonal. Le fil reste jusqu’au début de ton 2e prochain tour ; remplace le précédent. Somme 3–8 : ne stoppe pas le déplacement, mais la première pièce ennemie touchée (sauf le Roi) ne peut pas capturer à son prochain tour ; 9–13 : immobilise à son prochain tour la première qui s’y arrête ; Béni (somme ≥14 ou au moins 2 six, prioritaire) : arrête et immobilise la première qui entre ou traverse à son prochain tour. Le fil disparaît à son premier déclenchement.
- **Omikuji | Omikuji** (2 charges, CD5, T4) : Choisis un allié (sauf le Roi et la Dame), protégé des captures par pions jusqu’au début de ton 2e prochain tour. Tire un nouveau Défi à réussir par un coup classique dans tes 4 prochains tours personnels : pion dans la moitié adverse, capture par Cavalier/Fou, pièce non pion au centre, ou donner échec. Béni : réussite immédiate ; sinon le Défi expire s’il n’est pas accompli. En cas de réussite, un Décret permanent non possédé est accordé : Fortune (CD futurs non nuls −1, min. 2), Soie (tes Cavaliers/Fous ancrés contre les déplacements forcés ennemis), Égide (tes pièces au centre (sauf le Roi) protégés des captures par pions).
- **Bunraku | Bunraku** (1 charge, CD0, T11) : Choisis un centre à portée 3 d’un allié, zone 3×3 complète et sans Roi. Au moins un ennemi autre que le Roi requis, sauf si Béni. Immobilise les ennemis (sauf le Roi) de la zone à leur prochain tour ; somme 9–13 ou Béni, repousse aussi leurs pions d’une case vers leur camp si possible, les plus proches de leur camp d’abord. Béni : accorde un Décret permanent non possédé. En Conclave, les cibles peuvent dépendre du jet courant engagé ; seuls les dés joués sont affichés, ni refus ni coup classique ne le relancent.

Tests : `npm test`, `npm run test:matrix`, `npm run test:browser`. La matrice est un smoke déterministe, non un test exhaustif des interactions ni une mesure d’équilibrage.
