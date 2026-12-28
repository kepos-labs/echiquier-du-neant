export const WAVE2={
 dagath:{name:'Dagath',role:'Escadron maudit',color:'#d9a8d1',sigil:'♞',desc:'Destinée funeste : capturer un de ses cavaliers immobilise le preneur au prochain tour adverse.',spells:[
  {id:'wyrd',name:'Faux de Wyrd',en:'Wyrd Scythes',uses:2,cd:3,unlock:3,desc:'Une pièce adverse à portée 2 d’un cavalier ne peut plus capturer jusqu’à ton prochain tour.'},
  {id:'doom',name:'Destin',en:'Doom',uses:2,cd:5,unlock:6,desc:'Marque une pièce ennemie non royale 3 tours. Une autre capture ennemie limite la cible à 1 case pendant 2 tours.'},
  {id:'rakhali',name:'Cavalerie de Rakhali',en:"Rakhali’s Cavalry",uses:1,cd:0,unlock:12,desc:'Choisis un cavalier puis une case de sa rangée ou colonne. Repousse les pions et pièces mineures ennemis de cette ligne ; les bloqués sont immobilisés.'}
 ]},
 loki:{name:'Loki',role:'Tromperie · Tempo',color:'#a9d8a8',sigil:'◇',desc:'Adhésion murale : les pièces sur les colonnes a/h sont protégées des captures de pions.',spells:[
  {id:'decoy',name:'Leurre',en:'Decoy',uses:3,cd:3,unlock:2,desc:'Place un leurre immobile, capturable et bloquant, pendant 2 tours.'},
  {id:'transposition',name:'Transposition',en:'Switch Teleport',uses:2,cd:5,unlock:5,desc:'Échange deux pièces alliées non royales ; aucun pion en première ou dernière rangée.'},
  {id:'disarm',name:'Désarmement radial',en:'Radial Disarm',uses:1,cd:0,unlock:12,desc:'Portée des dames, tours et fous ennemis plafonnée à 2 cases durant leurs 2 prochains tours.'}
 ]},
 rhino:{name:'Rhino',role:'Structure lourde',color:'#e4c29b',sigil:'⬢',desc:'Impact lourd : une capture de tour immobilise les pions ennemis orthogonalement adjacents à l’arrivée.',spells:[
  {id:'rhinocharge',name:'Charge Rhino',en:'Rhino Charge',uses:3,cd:3,unlock:3,desc:'Pion/cavalier se déplace orthogonalement de 1–3 cases, sans capture, et pousse le premier obstacle non royal si l’arrière est libre.'},
  {id:'ironskin',name:'Peau de fer',en:'Iron Skin',uses:2,cd:5,unlock:5,desc:'Protège une pièce alliée hors Roi et Dame pendant 3 tours, un seul bouclier actif. La prochaine capture échoue et consomme le tour adverse si légal.'},
  {id:'stomp',name:'Piétinement Rhino',en:'Rhino Stomp',uses:1,cd:0,unlock:14,desc:'Fige les pièces adverses non royales dans un rayon de 2 cases d’une pièce alliée pour leur prochain tour.'}
 ]},
 nova:{name:'Nova',role:'Géométrie instable',color:'#b8b2f6',sigil:'◎',desc:'Étoile vide : la pièce qui capture une pièce de Nova hors pion ne peut pas capturer à son prochain tour.',spells:[
  {id:'wormhole',name:'Trou de ver',en:'Worm Hole',uses:3,cd:3,unlock:2,desc:'Lie deux cases libres 2 tours. Une pièce qui termine son coup sur l’une est transportée sur l’autre si libre.'},
  {id:'antimatter',name:'Lâcher d’antimatière',en:'Antimatter Drop',uses:2,cd:5,unlock:6,desc:'Place un orbe adjacent à une pièce alliée. Au prochain tour, déplace-le gratuitement d’une case ; un pion ennemi percuté disparaît avec lui.'},
  {id:'molecular',name:'Amorce moléculaire',en:'Molecular Prime',uses:1,cd:0,unlock:12,desc:'Pendant deux tours : Slowva réduit la portée maximale adverse d’une case (hors roi/cavaliers), Speedva permet les doubles pas de pion.'}
 ]},
 nekros:{name:'Nekros',role:'Nécromancie',color:'#a9b5b4',sigil:'✥',desc:'Profanation : les captures ennemies hors pion avancent la disponibilité, puis réduisent le CD d’Ombres des Morts d’un tour.',spells:[
  {id:'terror',name:'Terreur',en:'Terrify',uses:3,cd:3,unlock:4,desc:'Repousse une pièce ennemie non royale à 2 cases d’une pièce alliée d’une case vers son camp.'},
  {id:'soulpunch',name:'Poing de l’âme',en:'Soul Punch',uses:2,cd:4,unlock:6,desc:'Sacrifie un de tes pions non cloué pour repousser de deux cases un ennemi non royal de sa colonne à 3 cases ou moins, chemin libre.'},
  {id:'shadows',name:'Ombres des morts',en:'Shadows of the Dead',uses:2,cd:6,unlock:14,desc:'Ressuscite la dernière pièce alliée capturée hors reine sur les deux premières rangées ; disparaît après 4 tours.'}
 ]},
 limbo:{name:'Limbo',role:'Plans · Faille',color:'#c7c9f4',sigil:'◐',desc:'Deux plans : les pièces ne capturent que dans leur plan ; les pièces glissantes hors Faille traversent les cases des pièces dans la Faille.',spells:[
  {id:'banish',name:'Exil',en:'Banish',uses:3,cd:3,unlock:2,desc:'Envoie une pièce non royale dans la Faille 3 tours, jusqu’au début du tour de son propriétaire.'},
  {id:'stasis',name:'Stase',en:'Stasis',uses:2,cd:5,unlock:6,desc:'Immobilise les pièces adverses de la Faille pendant 2 tours.'},
  {id:'cataclysm',name:'Cataclysme',en:'Cataclysm',uses:1,cd:0,unlock:12,desc:'Zone 3×3 sans roi : les pièces présentes passent dans la Faille pendant 3 tours.'}
 ]},
 saryn:{name:'Saryn',role:'Pression toxique',color:'#a6e17d',sigil:'✿',desc:'Venin persistant : une case de capture est corrodée 2 tours ; les pions ennemis ne peuvent pas s’y arrêter.',spells:[
  {id:'spores',name:'Spores',en:'Spores',uses:3,cd:2,unlock:2,desc:'Infecte une pièce ennemie non royale. Après 1 tour immobile elle contamine une voisine ; 2 spores empêchent une capture 1 tour.'},
  {id:'molt',name:'Mue',en:'Molt',uses:2,cd:4,unlock:5,desc:'Décale une pièce alliée d’une case orthogonale vide et laisse une mue capturable 2 tours, contaminant son preneur.'},
  {id:'miasma',name:'Miasme',en:'Miasma',uses:1,cd:0,unlock:14,desc:'Immobilise les ennemis infectés non royaux 1 tour ; les pions à 2 spores sont détruits.'}
 ]},
 vauban:{name:'Vauban',role:'Ingénieur positionnel',color:'#e1b478',sigil:'⚙',desc:'Ancrage tactique : les pièces ignorent les déplacements forcés adverses. Les tours et cavaliers échangent leur position de départ.',spells:[
  {id:'mine',name:'Mine entravante',en:'Tether Mine',uses:3,cd:3,unlock:2,desc:'Un piège sur case vide stoppe la première pièce adverse qui y entre ou la traverse ; 2 mines actives maximum.'},
  {id:'photon',name:'Frappe à photons',en:'Photon Strike',uses:2,cd:4,unlock:6,desc:'Cible une case : au début de ton prochain tour, détruit le pion ennemi qui y demeure, sauf si sa disparition met son Roi en échec.'},
  {id:'bastille',name:'Bastille / Vortex',en:'Bastille / Vortex',uses:1,cd:0,unlock:13,desc:'Zone 3×3 sans roi. Bastille interdit l’entrée adverse 2 tours ; Vortex attire vers le centre la première pièce éligible : Nord, Sud, Est, Ouest puis diagonales.'}
 ]},
 nidus:{name:'Nidus',role:'Muraille infestée',color:'#b8d56e',sigil:'✹',desc:'Mutation : un pion qui atteint la sixième rangée peut se transformer en cavalier. Nidus commence sans Dame, avec 3 Tours et 12 Pions.',spells:[
  {id:'virulence',name:'Virulence',en:'Virulence',uses:3,cd:3,unlock:2,desc:'Avance d’une case libre jusqu’à deux pions alliés de la même colonne. Sélectionne deux pions (ou deux fois le même pour un seul).'},
  {id:'larva',name:'Larve',en:'Larva',uses:2,cd:4,unlock:5,desc:'Cible une case vide : attire un pion adjacent libre de se déplacer, priorité orthogonale puis diagonale ; immobilise un pion adverse attiré 1 tour.'},
  {id:'ravenous',name:'Voracité',en:'Ravenous',uses:1,cd:0,unlock:11,desc:'Infeste une zone 3×3 sans Roi pendant deux tours : les pions alliés à l’intérieur peuvent capturer droit devant eux.'}
 ]},
 equinox:{name:'Equinox',role:'Dualité Jour / Nuit',color:'#e4c4a4',sigil:'◑',desc:'Métamorphose : tes pièces de Jour (a–d) ne peuvent être immobilisées ; celles de Nuit (e–h) ne peuvent être déplacées de force.',spells:[
  {id:'rest',name:'Repos & Rage',en:'Rest & Rage',uses:3,cd:3,unlock:2,desc:'Immobilise un ennemi non royal en Nuit pour un tour, ou force un pion ennemi en Jour à avancer d’une case libre.'},
  {id:'pacify',name:'Pacification & Provocation',en:'Pacify & Provoke',uses:2,cd:5,unlock:5,desc:'Échange deux pièces alliées non royales, l’une de Jour et l’autre de Nuit.'},
  {id:'mend',name:'Réparation & Mutilation',en:'Mend & Maim',uses:1,cd:0,unlock:11,desc:'Si davantage d’alliés en Jour, détruis un pion ou une pièce mineure adverse à portée 2 ; sinon protège les pièces en Nuit des captures par pions et pièces mineures jusqu’au prochain tour.'}
 ]},
 mirage:{name:'Mirage',role:'Palais des glaces',color:'#d2ace7',sigil:'♢',desc:'Galerie des glaces : deux clones commencent en c3/f3. Après un déplacement de Dame, les clones suivent d’une case si possible. Ils n’attaquent ni ne promeuvent.',spells:[
  {id:'sleight',name:'Tour de passe-passe',en:'Sleight of Hand',uses:3,cd:3,unlock:2,desc:'Piège un clone pendant 2 tours. Le preneur est immobilisé au prochain tour.'},
  {id:'eclipse',name:'Éclipse',en:'Eclipse',uses:2,cd:4,unlock:5,desc:'Un clone ne peut plus être capturé jusqu’à ton prochain tour.'},
  {id:'prism',name:'Prisme',en:'Prism',uses:1,cd:0,unlock:10,desc:'Échange ta Dame avec un de tes clones en jeu.'}
 ]}
,
 khora:{name:'Khora',role:'Familier · Chaînes',color:'#d2bb7b',sigil:'♞',desc:'Lien de Venari : si capturé, Venari revient une fois après trois de tes tours, sur une case libre près du Roi à la fin de ton 3e tour ; sinon reporté.',spells:[
  {id:'whip',name:'Fouet acéré',en:'Whipclaw',uses:3,cd:3,unlock:2,desc:'Repousse d’une case un ennemi non royal à 2 cases en ligne droite de Venari ou de ta Dame.'},
  {id:'ensnare',name:'Rets',en:'Ensnare',uses:2,cd:5,unlock:5,desc:'Immobilise un ennemi non royal et un voisin adverse orthogonal, un tour.'},
  {id:'strangledome',name:'Cage de Strangledôme',en:'Strangledome',uses:1,cd:0,unlock:12,desc:'Sur une case vide sans Roi adjacent, crée une cage de quatre cases orthogonales : les ennemis ne peuvent y entrer ni en sortir pendant 2 tours.'}
 ]},
 atlas:{name:'Atlas',role:'Colosse tellurique',color:'#c6a889',sigil:'⬢',desc:'Gravats : à sa première capture, chaque Golem gagne un bouclier annulant la prochaine capture. Un Golem se déplace comme un Roi non royal.',spells:[
  {id:'landslide',name:'Éboulement',en:'Landslide',uses:3,cd:3,unlock:2,desc:'Déplace un Golem ou Pion de 2 cases libres en ligne droite et immobilise un ennemi non royal une case devant son arrivée.'},
  {id:'tectonics',name:'Tectonique',en:'Tectonics',uses:2,cd:4,unlock:5,desc:'Mur de pierre sur deux cases vides orthogonales adjacentes, pendant deux tours.'},
  {id:'petrify',name:'Pétrification',en:'Petrify',uses:1,cd:0,unlock:11,desc:'Ennemi non royal à portée 2 d’une pièce alliée : immobilisé et incapturable pour ses deux prochains tours.'}
 ]},
 xaku:{name:'Xaku',role:'Assemblage du Néant',color:'#c4b8db',sigil:'✧',desc:'Esquive du Néant : la première tentative de capture classique d’une pièce mineure alliée échoue et consomme le tour adverse, sauf si elle donne échec.',spells:[
  {id:'grasp',name:'Étreinte de Lohk',en:'Grasp of Lohk',uses:3,cd:3,unlock:3,desc:'Choisis un pion allié, une pièce adverse non royale à portée 2, puis imite son mouvement vers une case vide à 3 cases maximum.'},
  {id:'lost',name:'Les Égarés',en:'The Lost',uses:2,cd:4,unlock:5,desc:'Ennemi non royal à portée 2 d’une pièce alliée : choisis capture interdite au prochain tour ou recul d’une case libre.'},
  {id:'vast',name:'Le Vaste Temps Intemporel',en:'The Vast Untime',uses:1,cd:0,unlock:11,desc:'Réduit la portée ennemie non royale (hors pions) d’une case pendant deux de ses tours et tes CD en cours de 2 tours.'}
 ]}

};
export const WAVE_FORMATIONS={dagath:'RNNQKNNR',loki:'RNBQKBNR',rhino:'RNRQK1NR',nova:'RNBQKBNR',nekros:'RNBQKB1R',limbo:'RNBQKBNR',saryn:'RNBQKBNR',vauban:'NRBQKBRN',nidus:'RNBRKBNR',equinox:'RRNQKBBB',mirage:'RNBQKBNR',khora:'RNNQKB1R',atlas:'R1BQKB1R',xaku:'1NBQKBN1'};
