# Règles des Warframes

Les coûts de l'alpha sont des valeurs de départ, à équilibrer en jouant. Tous les pouvoirs remplacent un coup, sauf exception explicitement documentée. Un roi n'est jamais directement ciblé et chaque action doit laisser le roi du joueur en sécurité. Les promotions et le roque restent encadrés par les règles du moteur.

## Départ — jouables

| Warframe | Pouvoir 1 | Pouvoir 2 | Pouvoir 3 |
|---|---|---|---|
| Mag | Attraction : déplacer un pion adverse de 2 cases vers le camp du lanceur (chemin libre) | Polarisation : échange deux pièces alliées non royales adjacentes orthogonalement | Écrasement : échange deux pièces adverses non royales adjacentes, à portée |
| Volt | Vitesse : un pion avance d'une case, puis d'une case dans n'importe quelle direction libre | Bouclier électrique : une tour peut se déplacer d'une case en diagonale vide | Décharge : déplacement orthogonal de deux cases d'une pièce alliée non royale, saut autorisé |
| Excalibur | Élan tranchant : un pion avance de trois cases libres | Aveuglement radial : immobilise une pièce adverse non royale pour son prochain tour, sans supprimer son contrôle des cases | Lame exaltée : supprime à distance une pièce adverse non royale située à deux cases maximum en ligne libre |

Les trois pouvoirs 1 sont la base validée. Les passifs de Mag, Volt et Excalibur figurent dans [la vague 2](WAVE-2.md). Les 6 pouvoirs 2/3 et leurs coûts restent expérimentaux. Formation classique pour les trois premières Warframes.

## Laboratoire — jouables sans déblocage

### Dagath
Formation : tour, cavalier, cavalier, reine, roi, cavalier, cavalier, tour. Les deux fous sont remplacés par des cavaliers. Pouvoirs et passif définis dans [la vague 2](WAVE-2.md).

### Ember — terrain et ressource
- **Passif** : immune aux effets du feu.
- **Boule de feu** : cible une case vide, bloque la traversée des pièces pendant un tour.
- **Immolation** : embrase une pièce, génère une flamme par nouvelle pièce embrasée. Toutes les trois nouvelles pièces embrasées, une Boule de feu supplémentaire gratuite est disponible pendant son tour.
- **Inferno** : une seule fois dans la partie. Ressuscite une pièce alliée capturée dans une case vide de son propre camp, en consommant jusqu'à cinq flammes : pion 1, cavalier 2, fou 3, tour 4, reine 5. Aucun roi ressuscitable.

**Alpha 0.2** : Boule de feu 3 charges / CD 2 (terrain jusqu'au prochain tour du lanceur) ; Immolation 8 charges, sans CD, appliquée à n'importe quelle pièce non royale une seule fois par identité ; 3 embrasements distincts accordent 1 lancer bonus (avant le coup principal, 1 bonus maximum par tour, sans consommer la charge normale). Inferno 1 charge, limité aux pièces alliées effectivement capturées (pions sur deuxième rangée, autres pièces sur les deux premières rangées de son propre camp). Les flammes sont dépensées ; le nombre historique d'embrasements n'est pas réinitialisé.

### Frost — terrain et immobilisation
- **Passif** : immune aux effets de froid au sol.
- **Freeze** : cible une case vide pendant deux tours ; une pièce qui s'y déplace glisse d'une case dans le sens de son déplacement, sauf obstacle.
- **Snow Globe** : sélectionne un pion, établit un mur sur ses trois cases devant lui (gauche, centre, droite) pendant deux tours.
- **Avalanche** : cible une pièce alliée et immobilise les pièces sur ses huit cases adjacentes, y compris les alliées, pendant deux tours.

**Alpha 0.2** : Freeze 4 charges / CD 2 ; Snow Globe 3 charges / CD 4 ; Avalanche 1 charge. Feu et murs bloquent occupation, traversée et lignes d’attaque (Ember ignore le feu). Les cavaliers sautent les obstacles mais ne peuvent pas atterrir sur une case bloquée. Snow Globe exige ses trois cases libres et sans terrain, même Frost ne traverse pas les murs. Freeze fait glisser selon la direction normalisée du déplacement, sans capture supplémentaire ni sortie du plateau ; Frost ignore les glissades. Le gel d’Avalanche dure deux tours personnels par pièce ; il empêche les mouvements, pas le contrôle des cases. Les rois ne peuvent pas être immobilisés. Un mouvement classique sur la glace peut promouvoir ; les pouvoirs ne promeuvent pas. Les échecs sont évalués avec le terrain en vigueur puis après son expiration.
