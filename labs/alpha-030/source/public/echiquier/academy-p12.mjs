// Académie, Paliers 1 et 2 : positions isolées et déterministes.
// Le moteur public reste seul arbitre ; les solutions servent à la recette QA.
import {FRAMES,FRAME_TIERS,newGame,normalMoves,spellActions,stunnedAt,isCheck,playMove,playSpell,privateRepetitionKey} from './engine.mjs?v=22.0';

const fx=(g,s)=>g.fx[g.ids[s]]||{};
const patch=(g,s,fields)=>{g.fx[g.ids[s]]={...fx(g,s),...fields};};
const piece=(g,s,type,color='w')=>g.chess.get(s)?.type===type&&g.chess.get(s)?.color===color;
const empty=(g,s)=>!g.chess.get(s);
const can=(g,from,to)=>normalMoves(g,from).some(x=>x.to===to);
const has=(g,id,from,to=from)=>spellActions(g,id,from).some(x=>x.to===to);
const silence=(g,s)=>fx(g,s).silence>g.turns[g.chess.get(s)?.color];
const guard=(g,s,k)=>fx(g,s)[k]>g.ply;
const noEP=g=>g.chess.fen({forceEnpassantSquare:true}).split(' ')[3]==='-';
const shield=(g,s)=>patch(g,s,{shield:true,shieldUntil:g.ply+10});
const terrain=(g,s,kind,owner='b')=>{g.terrain[s]={kind,owner,until:20};};
const slots=(g,side,id,fields)=>Object.assign(g.slots[side][id],fields);
function preparedMove(g,from,to){if(!playMove(g,from,to))throw Error('Préparation illégale : '+from+'→'+to);}
function preparedSpell(g,id,from,to=from){if(!playSpell(g,id,from,to))throw Error('Préparation illégale : '+id);}

// Each tuple explicitly chooses an intention and a board-state oracle.
// No mutable state is shared between attempts, and verify only reads the result.
const all=new Map(FRAME_TIERS.slice(0,2).flatMap(t=>t.keys).map(id=>[id,[]]));
function add(frame,id,title,fen,solution,objective,hint,check,success,opts={}){
 const learnerSide=opts.side||'w',expectedMode=solution.kind,expectedSpell=solution.spellId;
 const focusSquare=opts.focus||solution.from.match(/(?:^|:)([a-h][1-8])(?:$|:)/)?.[1]||(/^[a-h][1-8]$/.test(solution.to)?solution.to:'d4');
 const createGame=()=>{
  const g=newGame(frame,opts.op||'volt',fen+' '+(opts.initialSide||learnerSide)+' '+(opts.rights||'-')+' - 0 1',{rapid:true,seed:123});
  opts.setup?.(g);if(opts.setup&&!opts.preparedActions){g.seen.clear();g.seen.set(privateRepetitionKey(g),1);}return g;
 };
 const reason=typeof opts.precondition==='string'?' Position préparée : '+opts.precondition+'.':'';
 const step={
  id:frame+'-'+id,title,objective:objective+reason,hint,focusSquare,expectedMode,
  ...(expectedSpell?{expectedSpell}:{}),...(learnerSide==='b'?{learnerSide}:{}),
  solution:Object.freeze({...solution}),createGame,
  verify(g){
   const last=g.log.at(-1),start=opts.preparedActions||0;
   if(g.frames.w!==frame||g.frames.b!==(opts.op||'volt')||g.log.length!==start+1||last?.color!==learnerSide||last.type!==expectedMode||
      (expectedSpell&&last.id!==expectedSpell)||!(opts.acceptFrom?opts.acceptFrom(g.last?.from):g.last?.from===solution.from))
    return {ok:false,reason:'Ce n’est pas encore l’action attendue. '+hint};
   if(!check(g))return {ok:false,reason:'L’action est légale, mais son résultat ne correspond pas à l’objectif. '+hint};
   return {ok:true};
  },
  successText:()=>success
 };
 all.get(frame).push(Object.freeze(step));
}
function P(frame,power,fen,from,to,objective,hint,check,success,opts={}){
 add(frame,power,FRAMES[frame].spells.find(x=>x.id===power).name,fen,{kind:'spell',spellId:power,from,to},objective,hint,check,success,opts);
}
function M(frame,id,title,fen,from,to,objective,hint,check,success,opts={}){
 add(frame,id,title,fen,{kind:'move',from,to},objective,hint,check,success,opts);
}
function S(frame,id,title,fen,power,from,to,objective,hint,check,success,opts={}){
 add(frame,id,title,fen,{kind:'spell',spellId:power,from,to},objective,hint,check,success,opts);
}

// Mag : déplacement forcé, échange et contrôle sans capture.
P('mag','pull','7k/8/4p3/8/8/8/3P4/K7','e6','e4',
 'Attire le pion noir e6 jusqu’en e4, dans ta moitié.','Sélectionne le pion adverse e6, puis e4 ; e5 doit être libre.',
 g=>piece(g,'e4','p','b')&&empty(g,'e6')&&empty(g,'e5')&&noEP(g),
 'Le pion a été attiré vers ton camp, sans prise ni droit en passant. Le pouvoir a consommé ton tour.');
P('mag','polarize','7k/8/8/8/8/3NR3/8/K7','d3','e3',
 'Échange ton Cavalier d3 et ta Tour e3 pour réorganiser tes lignes.','Sélectionne d3 et e3, dans un ordre ou l’autre ; les deux alliés se touchent orthogonalement.',
 g=>piece(g,'d3','r')&&piece(g,'e3','n'),'Les deux identités ont échangé leurs cases. Le Roi ne peut jamais participer à cet échange.',{acceptFrom:s=>["d3","e3"].includes(s)});
P('mag','crush','7k/8/2nr4/8/2P5/8/8/K7','c6','d6',
 'Échange le Cavalier noir c6 et la Tour noire d6 à portée du pion c4.','Sélectionne c6 et d6, dans un ordre ou l’autre ; c4 fournit l’ancrage à portée.',
 g=>piece(g,'c6','r','b')&&piece(g,'d6','n','b'),'Les deux ennemis ont été déplacés sans capturer. Une seule charge pour cet ultime.',{acceptFrom:s=>["c6","d6"].includes(s)});
M('mag','passive','Polarité : enfermer un pion','7k/8/8/8/8/2R1pR2/3P4/K7','c3','d3',
 'Place deux Tours alliées orthogonalement autour du pion noir e3, sans bloquer sa diagonale d2.','Amène la Tour c3 en d3 ; la Tour f3 est déjà en place.',
 g=>piece(g,'d3','r')&&!can(g,'e3','e2')&&can(g,'e3','d2'),
 'Polarité empêche e3→e2, mais le pion conserve sa capture e3→d2. Ce n’est pas une immobilisation complète.');
S('mag','challenge','Attraction contre la Phalange','7k/3pp2p/8/8/8/8/3P4/K7','pull','h7','h5',
 'Les pions d7 et e7 de Styanax se protègent. Attire plutôt le pion isolé h7.','La Phalange interdit de déplacer d7/e7 ; h7 n’a pas de voisin allié.',
 g=>piece(g,'h5','p','b')&&piece(g,'d7','p','b')&&piece(g,'e7','p','b'),
 'Le pion isolé est déplacé, les deux pions de la Phalange restent en place.',{op:'styanax'});

// Volt : le premier pas de Vitesse est réellement traversé.
P('volt','speed','7k/8/8/8/8/8/4P3/K7','e2','d4',
 'Fais avancer ton pion e2 jusqu’en d4 par e3, puis un pas diagonal.','Vitesse ne saute pas : e3 et d4 doivent être libres.',
 g=>piece(g,'d4','p')&&empty(g,'e2')&&noEP(g),
 'Le pion a suivi e2→e3→d4 ; aucune prise ni en passant.');
P('volt','shield','7k/8/8/8/8/8/8/R3K3','a1','b2',
 'Déplace la Tour a1 d’une case diagonale en b2. Observe le droit au grand roque.','Sélectionne a1, puis b2. La Tour sort de sa case d’origine.',
 g=>piece(g,'b2','r')&&g.chess.fen().split(' ')[2]==='-',
 'La Tour a fait un déplacement non classique. Son droit au grand roque est perdu.',{rights:'Q'});
P('volt','discharge','7k/8/8/8/8/8/2P5/2N1K3','c1','c3',
 'Déplace ton Cavalier c1 de deux cases verticales en c3 en franchissant ton pion c2.','Décharge permet de sauter une pièce intermédiaire, pas un mur.',
 g=>piece(g,'c3','n')&&piece(g,'c2','p'),'Le Cavalier franchit bien le pion, sans le capturer.');
M('volt','passive','Surcharge : traverser son pion','7k/8/8/8/RP2n3/8/8/K7','a4','d4',
 'Joue un coup classique avec ta Tour a4 pour atteindre d4 malgré le pion b4.','Le passif autorise le passage à travers un pion allié seulement sans capture.',
 g=>piece(g,'d4','r')&&piece(g,'b4','p')&&piece(g,'e4','n','b'),
 'La Tour a traversé b4 sans le prendre. Elle ne pouvait pas capturer e4 à travers ce pion.');
S('volt','challenge','Vitesse face à une Mine','7k/8/8/8/8/8/4P3/K7','speed','e2','d4',
 'Lance Vitesse de e2 vers d4. La Mine de Vauban sur e3 interceptera ton pion.','Choisis le pion e2 puis d4 : le pion s’arrêtera en e3 et la Mine sera consommée.',
 g=>piece(g,'e3','p')&&empty(g,'d4')&&!g.terrain.e3,
 'Tu as consommé la Mine mais ton pion s’arrête en e3. L’arrivée annoncée n’est pas toujours l’arrivée réelle.',{op:'vauban',setup:g=>g.terrain.e3={kind:'mine',owner:'b',until:null},precondition:'une Mine adverse a déjà été placée sur e3'});

// Excalibur : pénétration et sécurité du Roi.
P('excalibur','dash','7k/8/8/8/8/8/4P3/K7','e2','e5',
 'Propulse le pion e2 en e5, trois cases libres devant lui.','Choisis e2 puis e5. e3, e4 et e5 doivent être libres.',
 g=>piece(g,'e5','p')&&empty(g,'e2')&&noEP(g),'Le pion a gagné trois cases sans capture ni droit en passant.');
P('excalibur','blind','7k/8/3n4/3P4/3R4/8/8/K7','d4','d6',
 'Immobilise le Cavalier d6 malgré ton pion d5 entre la Tour lanceuse et sa cible.','Choisis la Tour d4 puis le Cavalier d6. Aveuglement n’exige pas de ligne dégagée.',
 g=>stunnedAt(g,'d6')&&piece(g,'d5','p')&&normalMoves(g,'d6').length===0,
 'Le Cavalier ne peut pas bouger à son prochain tour, mais ses cases attaquées ne disparaissent pas.');
P('excalibur','blade','7k/8/8/3n4/3R4/8/8/K7','d4','d5',
 'Élimine le Cavalier d5 à distance sans déplacer la Tour d4.','Choisis d4 puis d5 ; une Dame ou un Roi ne sont pas des cibles autorisées.',
 g=>piece(g,'d4','r')&&empty(g,'d5')&&g.grave.b.some(p=>p.type==='n'),
 'La Tour n’a pas bougé ; le Cavalier a été retiré par la Lame exaltée.');
M('excalibur','passive','Parade : protéger le preneur','7k/3r4/4p3/3n4/3R4/8/8/K7','d4','d5',
 'Capture classiquement le Cavalier d5 : Parade protégera alors ta Tour contre le pion e6, mais pas contre la Tour d7.','Sélectionne d4 puis d5 comme un coup normal.',
 g=>piece(g,'d5','r')&&fx(g,'d5').parade>g.turns.b&&!can(g,'e6','d5')&&can(g,'d7','d5'),
 'La Parade annule la capture par pion au prochain tour adverse, pas les captures par Tour.');
S('excalibur','challenge','Lame contre un échec','7k/8/8/8/8/3R4/4r3/4K3','blade','d3','e2',
 'Ton Roi e1 est en échec. Élimine la Tour noire e2 avec la Lame depuis d3 sans déplacer le Roi.',
 'La Tour adverse est à une case diagonale de d3. La sécurité du Roi reste obligatoire.',
 g=>empty(g,'e2')&&piece(g,'d3','r')&&!isCheck(g,'w'),'Le pouvoir a paré l’échec en retirant l’attaquant. Un pouvoir illégal qui laisserait ton Roi en échec serait refusé.');

// Trinity : protection et économie.
P('trinity','well','7k/8/8/8/3p4/4P3/8/K7','e3','e3',
 'Protège ton pion e3 du pion noir d4, même loin de ton Roi.','Clique sur e3 avec Puits de vie.',
 g=>guard(g,'e3','wellGuard')&&!can(g,'d4','e3'),
 'Le Puits de vie empêche la capture par pion pendant deux prochains tours adverses.');
P('trinity','vampire','7k/8/3n4/8/3R4/8/8/K7','d6','d6',
 'Marque le Cavalier noir d6 pour préparer le remboursement de charge et de CD à sa capture.','Sélectionne d6, sans déplacer ta Tour.',
 g=>guard(g,'d6','vampire')&&fx(g,'d6').vampireOwner==='w'&&piece(g,'d4','r'),
 'La marque attend une capture effective par ton camp. La charge n’est pas rendue au moment de la pose.');
P('trinity','blessing','7k/8/5n2/8/4R3/8/8/K7','global','global',
 'Protège ta Tour e4 du Cavalier f6 grâce à la Bénédiction globale.','L’ultime ne demande pas de cible individuelle.',
 g=>g.team.w.blessing>g.ply&&!can(g,'f6','e4'),
 'Les alliés dans ta moitié du plateau, hors Roi, sont protégés des captures par pions et mineures.',{focus:'e4'});
S('trinity','passive','Lien vital : résister au contrôle','7k/8/8/8/4r3/8/4P3/4K3','blind','e4','e2',
 'Joue l’adversaire Excalibur : tente d’aveugler le pion e2, juste devant le Roi blanc Trinity.','Choisis e4 puis e2 : le pouvoir peut être lancé, mais le Lien vital neutralise son immobilisation.',
 g=>!stunnedAt(g,'e2')&&can(g,'e2','e3'),
 'Le pion lié au Roi conserve ses coups malgré Aveuglement. Il résiste aussi aux déplacements forcés adverses.',{op:'excalibur',side:'b'});
M('trinity','challenge','Encaisser le remboursement','7k/8/3n4/8/3R4/8/8/K7','d4','d6',
 'Capture le Cavalier d6 déjà marqué par Vampire d’énergie pour récupérer une charge de Puits de vie.','La Tour d4 atteint d6 sans obstacle.',
 g=>piece(g,'d6','r')&&g.slots.w.well.remaining===2&&g.slots.w.well.readyAt===4,
 'Une charge de Puits de vie est rendue et son CD a baissé de deux. Une simple marque ne suffit pas.',
 {setup:g=>{patch(g,'d6',{vampire:4,vampireOwner:'w'});slots(g,'w','well',{remaining:1,readyAt:6});},precondition:'Vampire est déjà marqué ; Puits de vie a une charge et un CD en cours'});

// Valkyr : mobilité, portée, invulnérabilité.
P('valkyr','ripline','7k/8/3n4/8/8/3R4/8/K7','d3','d5',
 'Tire ta Tour d3 jusqu’à d5, dernière case libre avant le Cavalier d6.','Une destination plus proche ne suffit pas ; la ligne doit s’arrêter juste devant la première pièce.',
 g=>piece(g,'d5','r')&&piece(g,'d6','n','b'),
 'La Tour atteint la dernière case libre sans déplacer ni prendre la cible.');
P('valkyr','warcry','7k/8/8/3n4/3R4/8/8/K7','d4','d4',
 'Réduis la portée du Cavalier d5 adjacent à ta Tour d4.','Choisis la Tour d4 avec Cri de guerre.',
 g=>fx(g,'d5').slow>g.turns.b&&normalMoves(g,'d5').length===0,
 'La portée tombe à une case. Un Cavalier ne peut alors effectuer aucun de ses sauts classiques.');
P('valkyr','hysteria','7k/8/4r3/8/3R4/8/8/K7','d4','e5',
 'Avance ta Tour d4 en e5, sous la ligne de la Tour ennemie e6, puis protège-la.','Choisis d4 puis e5, une case voisine libre.',
 g=>piece(g,'e5','r')&&guard(g,'e5','defy')&&!can(g,'e6','e5'),
 'Hystérie protège contre les captures jusqu’au début du deuxième prochain tour, sauf contournement.');
M('valkyr','passive','Furie : capturer pour résister','7k/8/8/3n4/8/2N5/8/K7','c3','d5',
 'Prends le Cavalier d5 avec ton Cavalier c3 pour déclencher Furie.','Utilise un coup classique, pas Hystérie.',
 g=>piece(g,'d5','n')&&guard(g,'d5','furyUntil'),
 'Furie est active : les immobilisations et interdictions de capture ne te bloquent pas jusqu’à ton prochain tour.');
S('valkyr','challenge','Furie contre Khora','7k/8/8/3N4/8/8/8/K7','ensnare','d5','d5',
 'Joue l’adversaire Khora : tente d’immobiliser le Cavalier Valkyr déjà sous Furie.','Choisis d5 avec Ensnare ; observe la différence entre une cible de pouvoir et une immunité.',
 g=>!stunnedAt(g,'d5')&&can(g,'d5','f4'),
 'Le Cavalier protégé par Furie peut toujours jouer son prochain coup.',{op:'khora',side:'b',setup:g=>patch(g,'d5',{furyUntil:2}),precondition:'le Cavalier vient de capturer au tour précédent et sa Furie est active'});

// Banshee : repousser, ouvrir une défense, fermer les pouvoirs.
P('banshee','sonicboom','7k/8/3n4/3p4/3R4/8/8/K7','d4','d5',
 'Repousse les deux ennemis sur la colonne d devant ta Tour.','Choisis d4 puis d5 pour indiquer le nord ; le plus éloigné recule d’abord.',
 g=>piece(g,'d7','n','b')&&piece(g,'d6','p','b')&&empty(g,'d5'),
 'Le déplacement en chaîne a libéré d5 : le Cavalier est repoussé avant le pion.');
P('banshee','sonar','7k/8/3n4/8/3R4/8/8/K7','d6','d6',
 'Marque le Cavalier d6 protégé par un bouclier Rhino sans le capturer maintenant.',
 'Choisis d6 avec Sonar. La marque permettra de contourner le bouclier à la prochaine capture classique.',
 g=>guard(g,'d6','sonar')&&fx(g,'d6').sonarOwner==='w'&&fx(g,'d6').shield,
 'Sonar ouvre un contournement, ne purge pas le bouclier lui-même et ne traverse jamais la Faille.',
 {op:'rhino',setup:g=>shield(g,'d6'),precondition:'le Cavalier d6 a un bouclier absorbant actif'});
P('banshee','silence','7k/8/4p3/8/8/8/3P4/K7','global','global',
 'Interdis les pouvoirs de Mag durant ses deux prochains tours, sans empêcher les coups classiques.',
 'Lance Silence en activation globale.',
 g=>g.team.b.abilitiesDisabled===2&&spellActions(g,'pull').length===0&&normalMoves(g).length>0,
 'Mag peut encore jouer ses pièces, mais pas ses pouvoirs. Ses CD continuent de décroître.',{op:'mag'});
S('banshee','passive','Onde sourde : taxation','7k/8/8/8/8/8/3BP3/K7','pull','e2','e4',
 'Joue l’adversaire Mag : attire de e2 vers e4 le pion déjà voisin du Fou blanc Banshee d2.',
 'Choisis e2 puis e4. Le Fou d2 rend ce ciblage direct plus cher en recharge.',
 g=>piece(g,'e4','p')&&g.slots.b.pull.readyAt===5,
 'Le déplacement réussit, mais Onde sourde ajoute exactement un tour personnel de recharge à Attraction.',
 {op:'mag',side:'b'});
M('banshee','challenge','Capture à travers un bouclier','7k/8/3n4/8/3R4/8/8/K7','d4','d6',
 'Prends le Cavalier d6 sous bouclier et déjà marqué par Sonar.',
 'Joue la capture classique d4→d6, pas un nouveau Sonar.',
 g=>piece(g,'d6','r')&&g.grave.b.some(p=>p.type==='n')&&g.slots.w.sonicboom.readyAt===7,
 'Sonar a contourné le bouclier ; le Cavalier est réellement capturé et les CD en cours baissent de 1.',
 {op:'rhino',setup:g=>{shield(g,'d6');patch(g,'d6',{sonar:4,sonarOwner:'w'});slots(g,'w','sonicboom',{readyAt:8});},precondition:'bouclier et Sonar sont actifs, Boom sonique est en recharge'});

// Harrow : contrôle, sacrifice, protection à double tranchant.
P('harrow','condemn','7k/8/3n4/8/3R4/8/8/K7','d4','d6',
 'Immobilise le premier ennemi d6 sur la ligne de ta Tour d4.','Sélectionne d4, puis d6, à portée 3 orthogonale.',
 g=>stunnedAt(g,'d6')&&piece(g,'d4','r'),'Condamnation bloque le mouvement adverse mais laisse les cases attaquées.');
P('harrow','penance','7k/8/8/8/3R4/8/P7/K7','a2','a2',
 'Sacrifie a2 pour rendre une charge de Condamnation et réduire son CD.',
 'Pénitence ne cible qu’un pion allié : sélectionne a2.',
 g=>empty(g,'a2')&&g.slots.w.condemn.remaining===2&&g.slots.w.condemn.readyAt===4,
 'Le pion est sacrifié ; Condamnation retrouve une charge et deux tours de recharge sont économisés.',
 {setup:g=>slots(g,'w','condemn',{remaining:1,readyAt:6}),precondition:'Condamnation a une charge restante et un CD en cours'});
P('harrow','pact','7k/8/5n2/8/3RN3/8/8/K7','d4','e4',
 'Protège le Cavalier e4 menacé par le Cavalier adverse f6, et associe la Tour d4 au Pacte.',
 'Choisis d4 et e4, dans un ordre ou l’autre ; les deux alliés sont à portée 2.',
 g=>guard(g,'d4','defy')&&guard(g,'e4','defy')&&!can(g,'f6','e4')&&fx(g,'e4').silence===2,
 'Les deux pièces sont incapturables pour le tour adverse. La contrepartie est une interdiction de capture à leur prochain tour.',{acceptFrom:s=>["d4","e4"].includes(s)});
M('harrow','passive','Surbouclier de foi','7k/8/3n4/8/3R4/8/8/K7','d4','d6',
 'Capture le Cavalier immobilisé d6 pour déclencher le Surbouclier de foi sur ta Tour.',
 'Utilise la prise classique d4→d6.',
 g=>piece(g,'d6','r')&&guard(g,'d6','triumph'),
 'Capturer un ennemi immobilisé protège le preneur contre les captures par pions et mineures au prochain tour adverse.',
 {setup:g=>g.frozen[g.ids.d6]={color:'b',until:2},precondition:'le Cavalier noir est encore immobilisé'});
S('harrow','challenge','Sacrifice et sécurité royale','4r2k/8/8/8/8/8/P3P3/4K3','penance','a2','a2',
 'Sacrifie seulement a2 : le pion e2 te protège de la Tour noire e8.',
 'Pénitence sur e2 exposerait ton Roi e1, donc utilise l’autre pion.',
 g=>empty(g,'a2')&&piece(g,'e2','p')&&!isCheck(g,'w'),
 'Le sacrifice ne laisse pas ton Roi en échec. La cible e2 est interdite.');
// Styanax : repousser sans rompre les protections positionnelles.
P('styanax','axios','7k/8/3n4/8/3R4/8/8/K7','d4','d6',
 'Repousse le Cavalier d6 d’une case vers son camp.','Depuis la Tour d4, sélectionne d6. d7 est libre.',
 g=>piece(g,'d7','n','b')&&empty(g,'d6'),'Axios déplace la cible vers son camp plutôt que de l’éliminer.');
P('styanax','tharros','7k/8/8/3n4/3R4/8/8/K7','d5','d5',
 'Retire le bouclier du Cavalier d5 orthogonalement voisin de ta Tour d4 et repousse-le.',
 'Choisis d5 avec Tharros : d6 derrière le Cavalier est libre.',
 g=>piece(g,'d6','n','b')&&!fx(g,'d6').shield,'Tharros a retiré le bouclier avant de repousser la cible.',
 {op:'rhino',setup:g=>shield(g,'d5'),precondition:'le Cavalier porte un bouclier Rhino'});
P('styanax','laststand','7k/3n4/3p4/8/3R4/8/3P4/K7','d4','d4',
 'Choisis la colonne d : élimine le pion d6 visible de ta Tour et repousse le Cavalier d7.',
 'Clique n’importe quelle case de la colonne d (par exemple d4) : deux alliés l’occupent et aucun Roi ennemi ne s’y trouve.',
 g=>empty(g,'d6')&&piece(g,'d8','n','b')&&piece(g,'d4','r'),
 'Le premier pion visible est supprimé ; l’autre ennemi recule. Ce n’est pas une capture classique.',{acceptFrom:s=>/^d[1-8]$/.test(s)});
M('styanax','passive','Phalange : rester groupés','7k/8/8/8/4P3/3P4/8/K7','d3','d4',
 'Avance d3 en d4 pour former une Phalange avec le pion e4 face à Mag.',
 'Avance le pion d3 en d4 pour qu’il touche orthogonalement le pion e4.',
 g=>piece(g,'d4','p')&&piece(g,'e4','p')&&!has(g,'pull','d4','d6'),
 'Le pion d4 ne peut être attiré par Mag tant que son voisin orthogonal e4 est présent.',{op:'mag'});
S('styanax','challenge','Axios : quand le recul est impossible','7k/3p4/3n4/8/3R4/8/8/K7','axios','d4','d6',
 'Frappe le Cavalier d6 dont la retraite d7 est bloquée par un pion.',
 'Choisis d4 puis d6 ; observe la différence avec une destination libre.',
 g=>piece(g,'d6','n','b')&&stunnedAt(g,'d6')&&piece(g,'d7','p','b'),
 'Axios ne force pas une collision : le Cavalier reste en d6, immobilisé.');

// Nyx : séparer contrôle du mouvement et interdiction de capture.
P('nyx','mindcontrol','7k/8/3p4/8/8/8/3P4/K7','d6','e6',
 'Déplace le pion noir d6 latéralement en e6.',
 'Sélectionne le pion adverse et une case latérale libre ; ne tente ni capture ni promotion.',
 g=>piece(g,'e6','p','b')&&empty(g,'d6')&&silence(g,'e6')&&noEP(g),
 'Le pion a changé de colonne. Brouillage mental lui interdit la capture à son prochain tour.');
P('nyx','bolts','7k/8/3r1n2/8/3R4/8/8/K7','d6','f6',
 'Retire le bouclier de la Tour d6 et affecte aussi le Cavalier f6.',
 'Les deux cibles sont à portée 3 de la Tour alliée d4 ; sélectionne d6 et f6, dans un ordre ou l’autre.',
 g=>!fx(g,'d6').shield&&fx(g,'d6').nyxRange>g.turns.b&&fx(g,'f6').nyxRange>g.turns.b&&can(g,'f6','e4'),
 'La protection et une case de portée glissante sont retirées. Le Cavalier conserve sa géométrie.',
 {acceptFrom:s=>['d6','f6'].includes(s),op:'rhino',setup:g=>shield(g,'d6'),precondition:'la Tour noire d6 est sous bouclier'});
P('nyx','chaos','7k/8/3np3/8/8/8/3P4/K7','global','global',
 'Interdis la capture des deux ennemis orthogonalement voisins d6 et e6.',
 'Active Chaos sans cible individuelle ; les ennemis isolés ne sont pas concernés.',
 g=>silence(g,'d6')&&silence(g,'e6'),'Les deux ennemis gardent leurs déplacements sans capture ; l’interdiction ne supprime pas normalement leur carte d’attaques.',{focus:'d6'});
S('nyx','passive','Brouillage mental : faire manquer une prise','7k/8/3p4/3R4/8/8/8/K7','mindcontrol','d6','e6',
 'Place le pion d6 en e6. Il se trouverait en diagonale de ta Tour d5 ; rends cette capture impossible.',
 'Contrôle mental déplace le pion, son passif l’empêche de prendre d5 au tour adverse.',
 g=>piece(g,'e6','p','b')&&silence(g,'e6')&&!can(g,'e6','d5'),
 'La cible se retrouve en position de capture, mais Brouillage mental interdit cette prise.');
S('nyx','challenge','Choisir une seule cible de Carreaux','7k/8/3r4/8/3R4/8/8/K7','bolts','d6','d6',
 'Affaiblis seulement la Tour d6. Réduis sa portée et supprime sa protection.',
 'Reclique le même ennemi si tu veux viser une seule pièce.',
 g=>!fx(g,'d6').shield&&fx(g,'d6').nyxRange>g.turns.b,
 'La sélection répétée d’une même case est un ciblage unique légal, pas deux lancements.',
 {op:'rhino',setup:g=>shield(g,'d6'),precondition:'la Tour noire d6 porte un bouclier'});

// Garuda : déplacer et protéger en échange de ressources.
P('garuda','mirror','7k/8/3r4/8/3R4/8/8/K7','d4','d5',
 'Avance ta Tour en d5 vers la Tour noire d6 et protège-la de l’avant.',
 'Choisis d4 puis d5. Le Miroir fonctionne contre les captures venant des rangées devant la pièce.',
 g=>piece(g,'d5','r')&&guard(g,'d5','frontGuard')&&!can(g,'d6','d5'),
 'La Tour avance d’une case et résiste aux captures frontales durant deux tours adverses.');
P('garuda','bloodletting','7k/8/8/8/3N4/8/P7/K7','blood:a2:d4','f5',
 'Sacrifie le pion a2 pour faire bondir le Cavalier d4 en f5.',
 'Saignée se sélectionne en trois temps : pion à sacrifier a2, Cavalier d4, arrivée f5.',
 g=>empty(g,'a2')&&piece(g,'f5','n')&&empty(g,'d4'),
 'Le pion a disparu et le Cavalier a bougé selon sa géométrie classique, sans capture.');
P('garuda','talons','7k/8/3r4/8/3R4/8/8/K7','d6','d6',
 'Marque la Tour noire d6 que ta Tour d4 attaque.',
 'Choisis d6 deux fois pour une seule cible. Les mouvements vers ta première rangée sont interdits.',
 g=>guard(g,'d6','talons')&&!can(g,'d6','d5')&&can(g,'d6','e6'),
 'La Tour noire peut se décaler sur sa rangée, mais ne peut pas se rapprocher de ton camp.');
M('garuda','passive','Soif de sang : CD à la perte','7k/8/3r4/8/3N4/8/8/K7','d6','d4',
 'Joue l’adversaire Volt : capture le Cavalier de Garuda d4 avec la Tour d6.',
 'Fais une capture classique ; le CD de Miroir a été préparé pour observer son changement.',
 g=>piece(g,'d4','r','b')&&g.slots.w.mirror.readyAt===7,
 'La perte d’une pièce non pion réduit les CD en cours de Garuda de 1. Elle ne modifie pas les tours de déblocage.',
 {side:'b',setup:g=>slots(g,'w','mirror',{readyAt:8}),precondition:'Miroir est en recharge côté blanc'});
S('garuda','challenge','Saignée : ne pas exposer ton Roi','4r2k/8/8/8/3N4/8/P3P3/4K3','bloodletting','blood:a2:d4','f5',
 'Déplace le Cavalier en f5, mais sacrifie le pion a2 plutôt que e2 qui protège ton Roi.',
 'L’enchaînement a2 → d4 → f5 maintient le bloqueur e2.',
 g=>empty(g,'a2')&&piece(g,'e2','p')&&piece(g,'f5','n')&&!isCheck(g,'w'),
 'Tu as payé le prix en matériel sans ouvrir une ligne d’échec sur ton Roi.');

// Hildryn : distinguer une protection purgée d’une cible déjà nue.
P('hildryn','balefire','7k/8/3n4/8/3R4/8/8/K7','d4','d6',
 'Repousse le Cavalier d6 à portée 2 de ta Tour vers d7.',
 'Choisis la source d4 puis d6 ; la case d7 est libre.',
 g=>piece(g,'d7','n','b')&&empty(g,'d6'),'Incandescence repousse l’ennemi sans capture.');
P('hildryn','pillage','7k/8/3r4/8/3R4/8/8/K7','d4','d6',
 'Retire le bouclier de la Tour ennemie d6 et donne une protection renforcée à ta Tour d4.',
 'Choisis d4, puis d6 ; il faut qu’une protection soit réellement retirée pour résister aux Tours.',
 g=>!fx(g,'d6').shield&&guard(g,'d4','pillageHeavy')&&!can(g,'d6','d4'),
 'Pillage a retiré une protection réelle : ta Tour résiste même à la Tour ennemie pendant l’effet.',
 {op:'rhino',setup:g=>shield(g,'d6'),precondition:'la Tour noire est sous bouclier'});
P('hildryn','aegis','7k/8/3n4/8/3R4/8/8/K7','d4','d4',
 'Active Tempête d’Égide sur ta Tour d4 : elle devient protégée et immobilisée, et le Cavalier d6 perd ses sauts.',
 'Choisis d4. L’ennemi d6 est à portée 2.',
 g=>stunnedAt(g,'d4')&&guard(g,'d4','defy')&&normalMoves(g,'d6').length===0,
 'La Tour est incapturable mais immobilisée ; le contrôle de portée voisin est un effet distinct.');
M('hildryn','passive','Garde de bouclier : franchir le milieu','7k/8/8/8/3N4/8/8/K7','d4','e6',
 'Fais traverser la ligne médiane à ton Cavalier avec un coup classique d4→e6.',
 'Le premier Cavalier ou Fou qui passe de ta moitié à l’autre déclenche le bouclier.',
 g=>piece(g,'e6','n')&&g.team.w.frontierShield===true&&fx(g,'e6').shield===true,
 'Garde de bouclier est consommée pour la partie ; le Cavalier reçoit un bouclier absorbant de trois tours, qui expire s’il n’est pas utilisé.');
S('hildryn','challenge','Pillage sans protection à voler','7k/8/3r4/8/3R4/8/8/K7','pillage','d4','d6',
 'Lance Pillage sur la Tour d6 qui ne porte aucune protection. Observe la limite de la garde.',
 'Même sans bouclier à voler, Pillage fournit la protection de base ; la Tour adverse reste dangereuse.',
 g=>guard(g,'d4','triumph')&&!guard(g,'d4','pillageHeavy')&&can(g,'d6','d4'),
 'Sans purge effective, ta Tour n’obtient pas la protection contre les Tours. Ne confonds pas le bonus de base et le bonus lourd.');

// Revenant : traverser une pièce sans l’enlever.
P('revenant','thrall','7k/8/8/3p4/3R4/8/8/K7','d5','d5',
 'Marque le pion d5 pour ouvrir un passage futur à ta Tour d4.',
 'Choisis d5, pas la Tour. La carte d’attaque ne sera pas prolongée par cette marque.',
 g=>guard(g,'d5','thrall')&&fx(g,'d5').thrallOwner==='w'&&piece(g,'d5','p','b'),
 'Servitude autorise les pièces glissantes à traverser ce pion sans le supprimer, ou à le capturer normalement. Une capture au-delà du pion et une ligne d’attaque prolongée restent interdites.');
P('revenant','reave','7k/8/8/3p4/3R4/8/8/K7','d4','d6',
 'Traverse le pion d5 avec ta Tour d4 pour atteindre d6 sans capture.',
 'Choisis d4 puis d6 ; la case intermédiaire doit contenir une pièce non royale.',
 g=>piece(g,'d6','r')&&piece(g,'d5','p','b')&&silence(g,'d5'),
 'Le pion traversé reste sur le plateau ; il ne peut pas capturer au prochain tour.');
P('revenant','danse','7k/8/8/3p4/3R1nr1/8/8/K7','d4','d4',
 'Élimine le pion d5 bloqué devant le mur d6 avec Danse macabre. Le Cavalier f4 reste bloqué par g4.',
 'Sélectionne d4 ; seuls les pions impossibles à repousser sont éliminés.',
 g=>empty(g,'d5')&&piece(g,'f4','n','b')&&piece(g,'g4','r','b'),
 'Le pion bloqué a disparu, mais le Cavalier bloqué n’est pas détruit.',
 {op:'frost',setup:g=>terrain(g,'d6','wall'),precondition:'un Mur de glace bloque d6'});
M('revenant','passive','Peau de Mesmer : capturer une pièce à domicile','7k/8/8/8/3r4/8/3N4/K7','d4','d2',
 'Joue l’adversaire Volt : capture le Cavalier d2 situé sur les deux premières rangées de Revenant.',
 'Joue Tour d4 → d2. La capture réussit, mais déclenche la Peau de Mesmer.',
 g=>piece(g,'d2','r','b')&&stunnedAt(g,'d2'),
 'La Tour noire a pris la pièce, mais elle est immobilisée à son prochain tour. Le passif ne sauve pas le Cavalier.',{side:'b'});
M('revenant','challenge','Exploiter une Servitude','7k/8/8/3p4/3R4/8/8/K7','d4','d6',
 'Traverse classiquement le pion ennemi d5 marqué par Servitude pour atteindre d6.',
 'Joue d4→d6 comme un coup normal, pas Pillage spectral.',
 g=>piece(g,'d6','r')&&piece(g,'d5','p','b'),
 'Le pion marqué reste en d5, ta Tour a pu passer au-delà sans le capturer.',
 {setup:g=>patch(g,'d5',{thrall:4,thrallOwner:'w'}),precondition:'Servitude est active sur d5'});

// Inaros : désarmer, tirer et faire tourner.
P('inaros','desiccate','7k/8/8/2pnp3/3R4/8/8/K7','d4','d4',
 'Interdis la capture aux trois ennemis de la rangée devant ta Tour d4.',
 'Sélectionne d4. Le pouvoir touche c5, d5 et e5.',
 g=>['c5','d5','e5'].every(s=>silence(g,s)),'Les trois ennemis ciblés peuvent encore faire des coups sans capture.');
P('inaros','devour','7k/8/3n4/8/3R4/8/8/K7','d4','d6',
 'Attire le Cavalier d6 en d5 et immobilise-le.',
 'Choisis d4 puis d6, deux cases orthogonales avec d5 libre.',
 g=>piece(g,'d5','n','b')&&stunnedAt(g,'d5'),
 'Le Cavalier avance d’une case vers le lanceur et perd son déplacement au prochain tour.');
P('inaros','sandstorm','7k/8/8/3n4/3Rp3/8/8/K7','d4','d4',
 'Fais tourner ensemble les ennemis autour de ta Tour d4 dans le sens horaire.',
 'Choisis d4 : la première cible nord d5 va en e5 si libre.',
 g=>piece(g,'e5','n','b')&&stunnedAt(g,'e5')&&piece(g,'e3','p','b')&&stunnedAt(g,'e3'),
 'La rotation horaire déplace les ennemis puis les immobilise. Les cases bloquées sont sautées.');
M('inaros','passive','Armure de scarabées : capturer malgré les malus','7k/8/3n4/8/3R4/8/8/K7','d4','d6',
 'Capture le Cavalier d6 avec ta Tour d4 malgré la réduction de portée et l’interdiction de capture qui la visaient.',
 'Les Tours et la Dame d’Inaros ignorent ces deux malus, mais pas les obstacles.',
 g=>piece(g,'d6','r')&&g.grave.b.some(p=>p.type==='n'),
 'L’Armure de scarabées laisse ta Tour attaquer normalement. Un Cavalier ne profiterait pas de cette immunité.',
 {setup:g=>patch(g,'d4',{silence:2,slow:2}),precondition:'la Tour est visée par une réduction de portée et une interdiction de capture'});
S('inaros','challenge','Rotation avec un obstacle','7k/8/8/3nP3/3R1p2/8/8/K7','sandstorm','d4','d4',
 'Fais tourner le Cavalier d5 autour de d4 sans déplacer ton pion e5 ni traverser le mur e4. Le pion f4 est hors de la zone.',
 'Le premier emplacement admissible après d5 est e3, puisque e5 est occupée par ton pion et e4 par le mur.',
 g=>piece(g,'e3','n','b')&&piece(g,'e5','p')&&g.terrain.e4?.kind==='wall',
 'Tempête de sable saute les cases incompatibles au lieu de superposer les pièces.',
 {op:'frost',setup:g=>terrain(g,'e4','wall'),precondition:'un Mur de glace occupe e4'});

// Cyte-09 : ligne percée, munitions et élimination.
P('cyte09','seek','7k/8/8/3n4/3p4/8/3R4/K7','d2','d5',
 'Repère le Cavalier d5 malgré le pion d4 qui coupe la ligne de ta Tour.',
 'Choisis d2 puis d5. La portée est de quatre cases, même avec obstacle.',
 g=>guard(g,'d5','cyteMark')&&fx(g,'d5').cyteOwner==='w'&&piece(g,'d4','p','b'),
 'Le repérage permettra aux pièces glissantes de capturer la cible à travers un obstacle franchissable, sans étendre leur carte d’attaque.');
P('cyte09','resupply','7k/8/8/2pn4/8/8/3R4/K7','d2','d2',
 'Charge la Tour d2 avec Ravitaillement pour préparer une capture contre le bouclier de d5.',
 'Sélectionne d2. Le bonus sera consommé à la prochaine capture classique admissible.',
 g=>guard(g,'d2','ammoUntil')&&fx(g,'d5').shield,
 'Les munitions sont prêtes. Lors de la prochaine capture classique admissible, elles contournent les protections non absolues et immobilisent à leur prochain tour les pions ennemis orthogonalement voisins de la case capturée. Aucun ennemi n’est encore touché.',
 {op:'rhino',setup:g=>shield(g,'d5'),precondition:'le Cavalier noir d5 porte un bouclier'});
P('cyte09','neutralize','7k/8/8/3n4/8/8/3R4/K7','d2','d5',
 'Neutralise le Cavalier d5 malgré un mur d4, sans déplacer la Tour source d2.',
 'Choisis d2 puis d5. Un seul obstacle franchissable est permis.',
 g=>empty(g,'d5')&&piece(g,'d2','r')&&g.terrain.d4?.kind==='wall',
 'Le Cavalier est éliminé ; le mur reste en place. Une Tour cible serait au contraire purgée et immobilisée.',
 {op:'frost',setup:g=>terrain(g,'d4','wall'),precondition:'un Mur de glace se trouve sur la ligne de tir'});
M('cyte09','passive','Tir d’embuscade : distance de capture','7k/8/3n4/8/8/3R4/8/K7','d3','d6',
 'Capture d3→d6, à trois cases, pour réduire le CD de Repérage.',
 'Joue la prise classique d3→d6. Une prise à une ou deux cases ne suffit pas.',
 g=>piece(g,'d6','r')&&g.slots.w.seek.readyAt===7,
 'Une capture classique d’au moins trois cases réduit les CD en cours de 1, sans raccourcir T.',
 {setup:g=>slots(g,'w','seek',{readyAt:8}),precondition:'Repérage est en recharge'});
M('cyte09','challenge','Tir à travers une pièce','7k/8/8/3n4/3p4/8/3R4/K7','d2','d5',
 'Capture le Cavalier repéré d5 par-dessus le pion d4 sans détruire celui-ci.',
 'Joue le coup classique d2→d5. Le pion d4 est l’unique obstacle de la ligne.',
 g=>piece(g,'d5','r')&&piece(g,'d4','p','b')&&g.grave.b.some(p=>p.type==='n'),
 'Le Cavalier a été pris, le pion franchi reste en place. Le Repérage n’autorise pas un second obstacle.',
 {setup:g=>patch(g,'d5',{cyteMark:4,cyteOwner:'w'}),precondition:'Repérage est déjà actif sur d5'});

// Chroma : protection, action bonus et mobilité à travers alliés.
P('chroma','spectral','7k/8/8/3n4/3p4/3R4/8/K7','d3','d3',
 'Réduis à une case la portée des deux ennemis devant ta Tour d3.',
 'Le Souffle vise les deux cases alignées d4 et d5.',
 g=>['d4','d5'].every(s=>fx(g,s).slow>g.turns.b),'Les ennemis sont ralentis, pas déplacés ni désarmés.');
P('chroma','thorns','7k/8/8/3r4/8/3N4/8/K7','d3','d3',
 'Donne au Cavalier d3 une protection contre les pions et pièces mineures ou assimilées, mais pas contre la Tour d5. Prépare son pas gratuit.',
 'Choisis d3. Le pas d’épines n’est pas immédiat : il devient disponible à ton prochain tour si le Cavalier est attaqué.',
 g=>guard(g,'d3','triumph')&&fx(g,'d3').thornAt===g.turns.w,
 'L’Armure d’épines ne bloque pas la capture par la Tour d5. Si le Cavalier survit et reste menacé à ton prochain tour, Pas d’épines permettra une esquive gratuite.');
P('chroma','effigy','7k/8/8/3n4/3R4/3P4/8/K7','d4','d4',
 'Repousse le Cavalier d5 avec l’Effigie de ta Tour d4.',
 'Choisis la Tour d4. L’Effigie affecte les huit voisines et rend la Tour capable de franchir un allié sans capture.',
 g=>piece(g,'d6','n','b')&&guard(g,'d4','chromaEffigy'),
 'Le Cavalier a reculé ; l’Effigie donne à la Tour immunité à l’immobilisation et franchissement allié temporaire.');
M('chroma','passive','Écailles draconiques : perte d’une Tour','7k/8/8/3r4/8/8/3R4/K7','d5','d2',
 'Joue l’adversaire Volt : capture la Tour blanche d2 avec ta Tour d5.',
 'La perte d’une Tour (ou Dame) de Chroma réinitialise ses CD et ralentit l’attaquant.',
 g=>piece(g,'d2','r','b')&&g.slots.w.spectral.readyAt===0&&fx(g,'d2').slow>g.turns.b+1,
 'Les CD en cours de Chroma sont réinitialisés, sans avancer un déblocage. Ta Tour, désormais en d2, est limitée à une case pendant ses deux prochains tours.',
 {side:'b',setup:g=>slots(g,'w','spectral',{readyAt:8}),precondition:'Souffle spectral a un CD en cours'});
S('chroma','challenge','Pas d’épines : agir gratuitement','7k/8/8/3r4/8/3N4/8/K7','thornstep','d3','c3',
 'Dégage le Cavalier menacé d3 en c3 avec Pas d’épines sans consommer ton tour.',
 'Le Cavalier reçoit déjà Armure d’épines ; sélectionne le pouvoir bonus puis d3→c3.',
 g=>piece(g,'c3','n')&&g.chess.turn()==='w'&&g.log.at(-1)?.bonus===true&&!has(g,'thornstep','c3','b3'),
 'Tu conserves le tour pour ton action principale. Le bonus ne peut être consommé une deuxième fois.',
 {setup:g=>{preparedSpell(g,'thorns','d3');preparedMove(g,'h8','g8');},preparedActions:2,precondition:'Armure d’épines et la réponse du Roi noir ont déjà été jouées'});

// Gyre : attraction et récompense de capture.
P('gyre','coil','7k/8/8/3n4/8/8/3R4/K7','d4','d5',
 'Attire le Cavalier d5 sur la case vide d4 à portée de ta Tour.',
 'Choisis d’abord le centre vide d4, puis l’ennemi d5 orthogonalement voisin.',
 g=>piece(g,'d4','n','b')&&empty(g,'d5'),
 'Horizon déplace l’ennemi vers le centre choisi. Le premier clic est une case vide, pas une pièce lanceuse.');
P('gyre','cathode','7k/8/8/6n1/8/3B4/8/K7','d3','e3',
 'Déplace ton Fou d3 en e3 pour le charger en Grâce cathodique.',
 'Choisis d3 puis la case orthogonale e3. Une capture classique ultérieure du Fou déclenchera le remboursement.',
 g=>piece(g,'e3','b')&&guard(g,'e3','cathodeUntil'),
 'Le Fou est chargé. La prochaine capture effective pendant la fenêtre réduit les CD et rend une charge d’Horizon.');
P('gyre','rotor','7k/8/4p3/3n1p2/8/3R4/8/K7','d5','d5',
 'Immobilise le Cavalier d5 et fais rebondir la chaîne sur e6 et f5.',
 'Sélectionne d5, à portée de ta Tour d3 ; les deux rebonds sont automatiques.',
 g=>stunnedAt(g,'d5')&&silence(g,'e6')&&silence(g,'f5'),
 'La cible initiale est immobilisée, les deux rebonds reçoivent une interdiction de capture.');
M('gyre','passive','Arc critique : priorité de la chaîne','7k/8/3n4/3pp3/8/1B6/8/K7','b3','d5',
 'Capture le pion d5 avec le Fou b3. Observe quel voisin reçoit Arc critique.',
 'Joue une prise classique ; d6 au nord et e5 à l’est sont tous deux voisins.',
 g=>piece(g,'d5','b')&&silence(g,'d6')&&!silence(g,'e5'),
 'Arc critique interdit au Cavalier d6 de capturer à son prochain tour (priorité Nord). Le pion e5 ne reçoit pas cet effet.');
M('gyre','challenge','Encaisser la Grâce cathodique','7k/8/8/6n1/8/4B3/8/K7','e3','g5',
 'Capture le Cavalier g5 avec le Fou e3 déjà chargé pour récupérer une charge d’Horizon.',
 'Joue la prise classique e3→g5, pas un autre pouvoir.',
 g=>piece(g,'g5','b')&&g.slots.w.coil.remaining===2&&fx(g,'g5').cathodeUntil===undefined,
 'La capture consomme Grâce cathodique et rend une charge d’Horizon ; le bonus n’est pas répétable sans relancer le pouvoir.',
 {setup:g=>{patch(g,'e3',{cathodeUntil:5});slots(g,'w','coil',{remaining:1});},precondition:'le Fou est chargé et Horizon n’a qu’une charge'});

// Voruna : bond, exposition et chasse isolée.
P('voruna','dynar','7k/8/8/4r3/8/3N4/8/K7','d3','e4',
 'Place le Cavalier d3 en e4 sous le feu de la Tour e5 et protège-le.',
 'Choisis d3 puis e4, une diagonale voisine.',
 g=>piece(g,'e4','n')&&guard(g,'e4','dynarGuard')&&!can(g,'e5','e4'),
 'Voile de Dynar protège contre les Tours et Dames pendant les deux prochains tours adverses.');
P('voruna','raksh','7k/8/8/4n3/4p3/2N5/8/K7','hunt:c3:e4','d4',
 'Fais bondir le Cavalier c3 près du pion e4, jusqu’en d4, pour désarmer deux ennemis.',
 'Sélectionne le Cavalier c3, la cible e4, puis la case orthogonale libre d4.',
 g=>piece(g,'d4','n')&&silence(g,'e4')&&silence(g,'e5'),
 'La cible e4 et son premier voisin ennemi e5 ne peuvent pas capturer à leur prochain tour.');
P('voruna','ulfrun','7k/8/8/4n3/8/3N4/8/K7','hunt:d3:e5','d5',
 'Fais bondir le Cavalier d3 en d5 pour éliminer le Cavalier isolé e5.',
 'Choisis d3, la proie e5 et la case libre d5. Aucun autre ennemi ne borde e5.',
 g=>piece(g,'d5','n')&&empty(g,'e5')&&guard(g,'d5','defy'),
 'La proie isolée est éliminée et son chasseur devient incapturable durant deux tours adverses.');
M('voruna','passive','Instinct de meute : contourner un bouclier','7k/8/8/3b4/8/2N5/8/K7','c3','d5',
 'Capture le Fou isolé d5 malgré son bouclier absorbant Rhino.',
 'Joue ton Cavalier c3→d5. Le Fou n’a aucun allié dans ses huit cases voisines.',
 g=>piece(g,'d5','n')&&g.grave.b.some(p=>p.type==='b'),
 'Ton Cavalier contourne le bouclier non absolu grâce à l’Instinct de meute : le Fou isolé est capturé.',
 {op:'rhino',setup:g=>shield(g,'d5'),precondition:'le Fou noir isolé porte un bouclier'});
S('voruna','challenge','Chasser une cible non isolée','7k/8/8/4np2/8/3N4/8/K7','ulfrun','hunt:d3:e5','d5',
 'Élimine le Cavalier e5 malgré son voisin f5 ; observe la différence de récompense.',
 'Choisis d3, e5, d5. La cible touche un autre ennemi.',
 g=>piece(g,'d5','n')&&empty(g,'e5')&&!guard(g,'d5','defy')&&piece(g,'f5','p','b'),
 'Ulfrun élimine le Cavalier e5, mais ton chasseur ne reçoit aucune invulnérabilité : la cible n’était pas isolée.');

const taglines={
 mag:'Façonner les lignes sans capturer',volt:'Accélérer sans ignorer la trajectoire',excalibur:'Gagner de l’espace et parer les menaces',
 trinity:'Protéger puis récupérer ses ressources',valkyr:'Avancer sous contrôle et défendre le preneur',banshee:'Ouvrir les défenses et couper les pouvoirs',
 harrow:'Transformer contrôle et sacrifice en protection',styanax:'Bâtir une ligne et repousser les cibles',nyx:'Retourner les positions ennemies',
 garuda:'Échanger du matériel contre des fenêtres tactiques',hildryn:'Voler la protection et franchir la ligne médiane',revenant:'Traverser, repousser et punir les prises',
 inaros:'Contrôler le voisinage sans craindre les malus lourds',cyte09:'Préparer un tir à travers un obstacle',chroma:'Encaisser puis réagir gratuitement',
 gyre:'Attirer et chaîner les captures',voruna:'Identifier la proie isolée et choisir le bond'
};
export const lessons=Object.freeze([...all].map(([id,steps])=>Object.freeze({
 id,tagline:taglines[id],
 cooldownNote:'Exercices isolés à déblocage immédiat : en partie réelle, '+FRAMES[id].spells.map(sp=>sp.name+' T'+(sp.unlock||1)+' · '+sp.uses+' charge'+(sp.uses>1?'s':'')+' · '+(sp.cd?'CD '+sp.cd:'pas de CD')).join(' ; ')+'. Un pouvoir consomme normalement ton tour ; T et CD sont personnels.',
 isolated:true,steps:Object.freeze(steps)
})));
