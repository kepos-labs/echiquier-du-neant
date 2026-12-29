import {newGame,normalMoves,outcome,isCheck} from './engine.mjs?v=22.0';

export const AUTONOMY_STORAGE_KEY='echiquier-du-neant.autonomy.v1';
export const AUTONOMY_LEVELS=Object.freeze({1:'Initiation',2:'Tactique',3:'Maîtrise'});
const on=(g,s,type,color='w')=>{const p=g.chess.get(s);return p?.type===type&&p.color===color;};
const captured=(g,type)=>g.grave.b.some(p=>p.type===type);
const can=(g,from,to)=>normalMoves(g,from).some(a=>a.to===to);
const puzzles=[];
function add(id,frameId,level,title,fen,maxTurns,objective,hints,goal,{reply}={}){
 const createGame=()=>newGame(frameId,'volt',fen+' w - - 0 1',{rapid:true,seed:123});
 puzzles.push(Object.freeze({id,frameId,level,title,objective,maxTurns,hints:Object.freeze(hints),createGame,goal,reply}));
}
// Objectives describe the final board, not a prescribed move sequence.
// No solution is preselected or synthetically committed for the learner.
add('mag-front','mag',1,'Retour au centre','7k/8/2p1p3/8/8/8/3P4/K7',1,
 'En un coup, amène l’un des pions noirs de la sixième rangée sur la quatrième, sans capture.',
 ['Tes pouvoirs déplacent aussi les pièces adverses.','Attraction rapproche un pion noir de ton camp de deux cases.'],
 g=>!g.grave.b.length&&(on(g,'c4','p','b')||on(g,'e4','p','b')));
add('mag-cordon','mag',1,'Le cordon magnétique','7k/8/8/8/8/2R1pR2/3P4/K7',1,
 'En un coup, empêche le pion noir e3 d’avancer en e2, mais laisse-lui la possibilité de capturer d2.',
 ['Cherche un effet du passif, pas une capture.','Deux de tes pièces orthogonalement voisines du pion suffisent à déclencher Polarité.'],
 g=>on(g,'e3','p','b')&&!can(g,'e3','e2')&&can(g,'e3','d2'));
add('mag-capture','mag',2,'Traquenard','7k/8/4p3/8/8/3P4/8/K7',2,
 'Capture le pion adverse avec ton pion, qui doit finir en e4. Tu disposes de deux coups blancs.',
 ['Ton pion peut prendre en diagonale seulement.','Rapproche d’abord sa cible avec Attraction.'],
 g=>captured(g,'p')&&on(g,'e4','p'));
add('mag-exchange','mag',3,'La brèche','7k/8/3bn3/2P5/8/8/8/K7',3,
 'En trois coups blancs, élimine le cavalier noir sans prendre le fou, et place ton pion en d7.',
 ['Les deux pièces noires sont voisines : change leur disposition.','Écrasement peut échanger le fou et le cavalier, ouvrant une capture au pion.'],
 g=>captured(g,'n')&&!captured(g,'b')&&on(g,'d7','p'));
add('volt-front','volt',1,'Percée latérale','7k/8/8/8/8/8/3P4/K7',1,
 'En un coup, place ton pion sur c4 ou e4, sans capturer.',
 ['Un déplacement irrégulier demande un pouvoir dédié.','Vitesse : un pas libre en avant puis un pas libre en diagonale.'],
 g=>!g.grave.b.length&&(on(g,'c4','p')||on(g,'e4','p')));
add('volt-traverse','volt',1,'Derrière les lignes','7k/8/8/8/RP2n3/8/8/K7',1,
 'Amène ta tour sur c4 ou d4 en un coup, sans déplacer ton pion b4 ni capturer le cavalier ennemi.',
 ['La tour de Volt dispose d’un passif particulier.','Surcharge traverse un pion allié lors d’un déplacement sans capture.'],
 g=>on(g,'b4','p')&&on(g,'e4','n','b')&&(on(g,'c4','r')||on(g,'d4','r')));
add('volt-contour','volt',2,'Le détour','7k/8/8/1n6/8/8/8/R3K3',2,
 'Capture le cavalier b5 avec ta tour en deux coups blancs au maximum.',
 ['Il faut d’abord atteindre une ligne de capture.','Une tour peut changer de diagonale avec Bouclier électrique ; un détour classique est aussi possible.'],
 g=>captured(g,'n')&&on(g,'b5','r'));
add('volt-jump','volt',3,'Bond et extraction','7k/8/8/8/4b3/8/2P5/2N1K3',3,
 'En trois coups blancs, retire le fou ennemi, conserve ton pion c2 et place ton cavalier en f6.',
 ['Prépare un nouvel angle pour le cavalier, puis une capture.','Décharge permet au cavalier de passer de c1 à c3 malgré ton pion.'],
 g=>captured(g,'b')&&on(g,'c2','p')&&on(g,'f6','n'));
add('excal-front','excalibur',1,'Une longueur d’avance','7k/8/8/8/8/8/2P1P3/K7',1,
 'En un coup, fais parvenir l’un de tes pions à la cinquième rangée, sans capture.',
 ['Un pion peut franchir trois cases libres grâce à ton kit.','Élan tranchant avance un pion droit devant de trois cases.'],
 g=>!g.grave.b.length&&(on(g,'c5','p')||on(g,'e5','p')));
add('excal-check','excalibur',1,'Sauver le souverain','7k/8/8/8/8/3R4/4r3/4K3',1,
 'Ton roi est en échec. En un coup, élimine la tour noire en maintenant ton roi en e1.',
 ['Un pouvoir peut parer l’échec si le roi reste en sécurité après sa résolution.','Lame exaltée élimine une cible à portée 2, en diagonale ici.'],
 g=>on(g,'e1','k')&&captured(g,'r')&&!isCheck(g,'w'));
add('excal-parade','excalibur',2,'Frappe et repli','7k/8/4p3/3n4/3R4/8/8/K7',2,
 'En deux coups blancs, capture le cavalier d5 avec ta tour, puis replie-la en d3. Le pion adverse reste en jeu.',
 ['Une capture classique protège temporairement la pièce qui vient de prendre.','La Parade de ta tour empêche le pion e6 de la prendre au prochain tour noir.'],
 g=>captured(g,'n')&&on(g,'d3','r')&&!captured(g,'p')
  &&g.log.filter(e=>e.color==='w').length===2
  &&g.log.filter(e=>e.color==='w').every(e=>e.type==='move')
  &&g.last?.from==='d5'&&g.last?.to==='d3',{reply:{from:'e6',to:'e5'}});
add('excal-promote','excalibur',3,'Mission au-delà de la ligne','7k/8/8/8/8/8/3P4/K7',4,
 'En quatre coups blancs au maximum, transforme ton pion de la colonne d en une pièce promue sur d8 (au choix).',
 ['Au moins un déplacement de trois cases est nécessaire ; termine par un coup classique.','Élan tranchant peut viser d5. Les coups classiques suivants permettent la promotion.'],
 g=>['q','r','b','n'].some(t=>on(g,'d8',t)));
export const AUTONOMY_PUZZLES=Object.freeze(puzzles);
const byId=new Map(puzzles.map(p=>[p.id,p]));
export const getAutonomyPuzzle=id=>byId.get(id)??null;
export function evaluateAutonomyPosition(puzzle,game){
 const whiteTurns=game.log.filter(x=>x.color==='w').length;
 const last=game.log.at(-1);
 if(whiteTurns>0&&whiteTurns<=puzzle.maxTurns&&last?.color==='w'&&puzzle.goal(game))return {status:'success',whiteTurns};
 if(whiteTurns>=puzzle.maxTurns||outcome(game))return {status:'retry',whiteTurns};
 return {status:'continue',whiteTurns};
}
// An explicit, deterministic demonstration opponent (not an optimal engine).
// The engine is the sole source of legal replies; prefer quiet king moves.
export function chooseAutonomyReply(puzzle,game){
 if(game.chess.turn()!=='b'||outcome(game))return null;
 const choices=normalMoves(game),preferred=puzzle.reply&&choices.find(a=>a.from===puzzle.reply.from&&a.to===puzzle.reply.to);
 return preferred??choices.find(a=>on(game,a.from,'k','b'))??choices[0]??null;
}
export function createAutonomyProgress(storage){
 const done=new Set();let storageIssue=!storage,lastStored=null;
 const ordered=()=>puzzles.filter(p=>done.has(p.id)).map(p=>p.id);
 function decode(raw){
  if(raw===null)return new Set();
  if(typeof raw!=='string'||raw.length>10000)throw Error();
  const v=JSON.parse(raw);
  if(v?.version!==1||!Array.isArray(v.complete))throw Error();
  return new Set(v.complete.filter(id=>byId.has(id)));
 }
 const merge=ids=>{for(const id of ids)done.add(id);};
 function refresh(recreatedRaw){
  if(!storage)return null;
  try{
   const raw=storage.getItem(AUTONOMY_STORAGE_KEY),stored=decode(raw);
   // Absence after a previously observed record is a deletion, not a read
   // failure. A tab that removed the key itself receives no storage event.
   // If it sees a later creation event, discard the old generation only
   // when that event is still current and previously persisted IDs vanished.
   if(lastStored&&(raw===null||recreatedRaw!==undefined&&raw===recreatedRaw&&[...lastStored].some(id=>!stored.has(id))))done.clear();
   lastStored=raw===null?null:stored;
   merge(stored);
   storageIssue=[...done].some(id=>!stored.has(id));
   return stored;
  }catch{storageIssue=true;return null;}
 }
 function persist(stored){
  // A read failure or unsupported record cannot authorize an overwrite.
  if(stored===null)return;
  if([...done].every(id=>stored.has(id))){storageIssue=false;return;}
  try{storage.setItem(AUTONOMY_STORAGE_KEY,JSON.stringify({version:1,complete:ordered()}));lastStored=new Set(done);storageIssue=false;}
  catch{storageIssue=true;}
 }
 refresh();
 const snapshot=()=>{refresh();return ordered();};
 return Object.freeze({snapshot,has:id=>{refresh();return done.has(id);},storageIssue:()=>storageIssue,mark(id){
  if(!byId.has(id))return false;
  const stored=refresh();done.add(id);persist(stored);
  return true;
 },syncStorage(raw,oldValue){
  // Explicit removeItem/clear events are authoritative: don't restore the
  // removed key, even if it contained progress that was saved locally.
  if(raw===null){done.clear();lastStored=null;storageIssue=!storage;return true;}
  let incoming;
  try{incoming=decode(raw);}catch{return false;}
  // Storage events carry the other tab's actual write, even if a concurrent
  // write has since replaced it. Heal with the union, write only if missing.
  const stored=refresh(oldValue===null?raw:undefined);
  // A queued write notification predating a removal must not recreate the
  // key if a successful read now proves that it is absent.
  if(stored!==null&&lastStored===null)return true;
  merge(incoming);persist(stored);
  return true;
 }});
}
