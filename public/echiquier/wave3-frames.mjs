export const WAVE3={
 protea:{name:'Protea',role:'Horlogère tactique',color:'#b8d7e8',sigil:'◴',desc:'Cadence : après 3 capacités payantes, la prochaine mineure/intermédiaire est gratuite en charge, CD conservé. La majeure ne dépense pas le bonus ; le lancer gratuit ne compte pas.',spells:[
  {id:'fan',name:'Éventail de grenades',en:'Grenade Fan',uses:3,cd:3,unlock:2,desc:'Deux cases libres orthogonalement adjacentes : arrêt adverse interdit, traversée autorisée, 2 tours.'},
  {id:'artillery',name:'Artillerie incendiaire',en:'Blaze Artillery',uses:2,cd:4,unlock:5,desc:'Tourelle capturable adjacente à un allié, 2 tours. Élimine le premier pion adverse terminant son coup sur sa ligne orthogonale dégagée à portée 3, puis disparaît.'},
  {id:'anchor',name:'Ancre temporelle',en:'Temporal Anchor',uses:1,cd:0,unlock:11,desc:'Mémorise la case d’un allié non royal. Rappel gratuit vers cette case vide durant tes 3 prochains tours, purge des malus ; sécurité des deux Rois.'}
 ]},
 ivara:{name:'Ivara',role:'Chasseresse furtive',color:'#9cde9f',sigil:'◇',desc:'Maraude : les pions dans la moitié adverse capturent aussi en diagonale arrière.',spells:[
  {id:'sleep',name:'Flèche de sommeil',en:'Sleep Arrow',uses:3,cd:3,unlock:2,desc:'Immobilise un ennemi non royal sur une diagonale dégagée à portée 3 d’un allié durant son prochain tour.'},
  {id:'zipline',name:'Fil de tyrolienne',en:'Dashwire Arrow',uses:2,cd:4,unlock:5,desc:'Relie deux cases vides sur une ligne ou colonne à portée 4. Pendant tes deux prochains tours, un pion allié peut rejoindre l’autre entrée libre par un coup classique sans capture ni en passant.'},
  {id:'artemis',name:'Arc d’Artémis',en:'Artemis Bow',uses:1,cd:0,unlock:12,desc:'Élimine un pion ou une pièce mineure adverse, diagonale dégagée à portée 3 d’un allié non royal.'}
 ]},
 wisp:{name:'Wisp',role:'Architecte de zones',color:'#eed2a0',sigil:'✧',desc:'Phasing : les Cavaliers sautent les pièges et champs tant que leur destination est légale.',spells:[
  {id:'reservoir',name:'Réservoirs',en:'Reservoirs',uses:3,cd:3,unlock:2,desc:'Hâte (portée sans capture +1, pion double pas sans en passant) ou Vitalité (protège des captures de pions). Deux réservoirs permanents max dans ton camp, le plus ancien est remplacé.'},
  {id:'willo',name:'Feu follet',en:'Wil-O-Wisp',uses:2,cd:4,unlock:5,desc:'Projette un marqueur intangible deux cases devant un allié non royal. Au prochain tour, téléportation gratuite si la case est libre et les Rois en sécurité.'},
  {id:'solar',name:'Porte solaire',en:'Sol Gate',uses:1,cd:0,unlock:12,desc:'Marque la colonne d’un allié non royal, sans Roi adverse ; les ennemis non royaux restant sur cette colonne à la fin de leur tour sont immobilisés pour leur prochain tour.'}
 ]},
 mesa:{name:'Mesa',role:'Verrou de lignes',color:'#e4b782',sigil:'♝',desc:'Tir réflexe : tes Fous restés immobiles lors de ton dernier tour peuvent capturer une case orthogonale adjacente.',spells:[
  {id:'ballistic',name:'Batterie balistique',en:'Ballistic Battery',uses:3,cd:3,unlock:2,desc:'Une pièce alliée non royale traverse une seule pièce alliée lors de son prochain déplacement sans capture. Pas d’en passant.'},
  {id:'gallery',name:'Salle de tir',en:'Shooting Gallery',uses:2,cd:5,unlock:5,desc:'Une pièce adverse sous le contrôle d’un de tes Fous ou de ta Dame ne peut pas capturer à son prochain tour.'},
  {id:'peacemaker',name:'Pacificateurs',en:'Peacemaker',uses:1,cd:0,unlock:13,desc:'Marque un Fou ou la Dame : les ennemis non royaux terminant leur coup sur une de ses cases attaquées sont immobilisés pour leur prochain tour.'}
 ]},
 gauss:{name:'Gauss',role:'Batterie cinétique',color:'#b6d6f5',sigil:'ϟ',desc:'Batterie cinétique : un coup classique de distance de Chebyshev ≥ 3 réduit les CD en cours de 1, jamais les seuils initiaux.',spells:[
  {id:'sonic',name:'Supersonique',en:'Mach Rush',uses:3,cd:2,unlock:2,desc:'Avance un pion ou Cavalier de 2 ou 3 cases libres en ligne droite vers le camp adverse, sans capture ni en passant.'},
  {id:'kinetic',name:'Blindage cinétique',en:'Kinetic Plating',uses:2,cd:4,unlock:5,desc:'Protège un allié hors Roi/Dame des captures à distance Chebyshev > 2 jusqu’au prochain tour (Cavaliers exclus).'},
  {id:'redline',name:'Hors-limites',en:'Redline',uses:1,cd:0,unlock:11,desc:'Deux prochains tours : double pas libre des pions, sans en passant ni promotion ; déviation diagonale finale des Tours sans capture.'}
 ]},
 wukong:{name:'Wukong',role:'Double céleste',color:'#e2bc82',sigil:'☯',desc:'Immortel : une fois, un Jumeau capturé revient à côté de ton Roi si une case libre et légale existe ; l’attaquant occupe normalement sa case.',spells:[
  {id:'cloud',name:'Marcheur nuageux',en:'Cloud Walker',uses:3,cd:3,unlock:2,desc:'Un Jumeau se déplace exactement deux cases en ligne ou diagonale vers une case vide, saut permis.'},
  {id:'defy',name:'Défi',en:'Defy',uses:2,cd:5,unlock:5,desc:'Un Jumeau est incapturable jusqu’au prochain tour, puis ne peut pas capturer durant ce tour. Il conserve son contrôle des cases.'},
  {id:'staff',name:'Bâton de fer',en:'Primal Fury',uses:1,cd:0,unlock:12,desc:'Élimine un pion ou une pièce mineure adverse à exactement 2 cases d’un Jumeau, en ligne dégagée.'}
 ]}
};
export const WAVE3_FORMATIONS={protea:'RNBQKBNR',ivara:'RNBQKBNR',wisp:'RNBQKBNR',mesa:'RBBQKBBR',gauss:'RNBQKBNR',wukong:'RNBQKBNR'};
