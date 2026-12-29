import { Chess } from './chess.mjs';
import {SQ,other,xy,delta,man,adjacent,at,boardMap as map,royal,allowedLanding,empty,activeTerrain,blocks,slippery,rayClear,attacked,kingInCheck,terrainPseudoMoves,fxAt,inRift,tokenAt,captureAllowed,pawnStop,pinnedPawn,forceImmune,day,cageAllows,pieceKind,noStop,cheb,wrapAt,moveAt,moveDelta,trinityLinked,material,lanternAllows,enemyHalf,blessedAt,sonarBypass,stoppingTile,heavyImmune,reserved,captureBypass,unitBlocks,webStops,minorKind,protectionPurge,immolationActive} from './terrain.mjs?v=22.0';
import {WAVE2,WAVE_FORMATIONS} from './wave2-frames.mjs?v=22.0';
import {waveActions,WAVE_SINGLE,GLOBAL as WAVE2_GLOBAL,MODES as WAVE2_MODES,ORB_MOVE} from './wave2-actions.mjs?v=22.0';
import {WAVE3,WAVE3_FORMATIONS} from './wave3-frames.mjs?v=22.0';
import {wave3Actions,wave3BonusSpells,WAVE3_SINGLE,WAVE3_GLOBAL,WAVE3_MODES} from './wave3-actions.mjs?v=22.0';
import {WAVE4,WAVE4_FORMATIONS} from './wave4-frames.mjs?v=22.0';
import {wave4Actions,WAVE4_SINGLE,WAVE4_GLOBAL,WAVE4_MODES} from './wave4-actions.mjs?v=22.0';
import {WAVE5,WAVE5_FORMATIONS} from './wave5-frames.mjs?v=22.0';
import {wave5Actions,WAVE5_SINGLE,WAVE5_GLOBAL,WAVE5_MODES,bansheeTax} from './wave5-actions.mjs?v=22.0';
import {WAVE6,WAVE6_FORMATIONS} from './wave6-frames.mjs?v=22.0';
import {wave6Actions,WAVE6_SINGLE,WAVE6_GLOBAL} from './wave6-actions.mjs?v=22.0';
import {WAVE7,WAVE7_FORMATIONS} from './wave7-frames.mjs?v=22.0';
import {wave7Actions,WAVE7_SINGLE,WAVE7_MODES,WAVE7_BONUS,balloonPop} from './wave7-actions.mjs?v=22.0';
import {WAVE8,WAVE8_FORMATIONS} from './wave8-frames.mjs?v=22.0';
import {wave8Actions,WAVE8_SINGLE,rollFor,blindRollCases,grantDecree,challengeSatisfied,randomAt} from './wave8-actions.mjs?v=22.0';
import {WAVE9,WAVE9_FORMATIONS} from './wave9-frames.mjs?v=22.0';
import {wave9Actions,WAVE9_SINGLE,wave9BonusSpells} from './wave9-actions.mjs?v=22.0';
import {WAVE10,WAVE10_FORMATIONS} from './wave10-frames.mjs?v=22.0';
import {wave10Actions,WAVE10_SINGLE,NEW_MALUS} from './wave10-actions.mjs?v=22.0';
import {WAVE11,WAVE11_FORMATIONS} from './wave11-frames.mjs?v=22.0';
import {floodArrivals,wave11Actions,WAVE11_SINGLE,wave11RestoreCaptured,wave11OnCapture,wave11AfterMoves,wave11Start,wave11Commit} from './wave11-actions.mjs?v=22.0';
export const GLOBAL=new Set([...WAVE2_GLOBAL,...WAVE3_GLOBAL,...WAVE4_GLOBAL,...WAVE5_GLOBAL,...WAVE6_GLOBAL]);
export const MODES={...WAVE2_MODES,...WAVE3_MODES,...WAVE4_MODES,...WAVE5_MODES,...WAVE7_MODES};
export {SQ} from './terrain.mjs?v=22.0';
export const FRAMES={
  mag:{name:'Mag',role:'Contrôle',color:'#82c9cc',sigil:'◉',desc:"Polarité : un pion ennemi orthogonalement voisin d’au moins deux de tes pièces (hors invocations) ne peut pas avancer ; il peut capturer.",spells:[
    {id:'pull',name:'Attraction',en:'Pull',cd:3,uses:3,unlock:2,desc:'Choisis un pion adverse puis la case exactement deux rangées vers ton camp, dans sa colonne. Les deux cases doivent être libres ; aucune capture ni promotion.'},
    {id:'polarize',name:'Polarisation',en:'Polarize',cd:4,uses:2,unlock:4,desc:"Choisis deux pièces alliées (sauf le Roi) orthogonalement voisines. Elles échangent leurs cases ; aucune ne doit être immobilisée."},
    {id:'crush',name:'Écrasement',en:'Crush',cd:0,uses:1,unlock:10,desc:"Choisis deux ennemis (sauf le Roi) orthogonalement voisins, dont au moins un à portée 3 d’un allié autre que le Roi. Échange leurs cases, sauf immunité au déplacement forcé."}
  ]},
  volt:{name:'Volt',role:'Mobilité',color:'#e4c77c',sigil:'ϟ',desc:'Surcharge : une tour peut traverser un pion allié lors d’un déplacement sans capture.',spells:[
    {id:'speed',name:'Vitesse',en:'Speed',cd:3,uses:3,unlock:1,desc:"Choisis un pion allié qui peut avancer d’une case libre, puis sa destination parmi les huit voisines libres de cette première case, sauf le départ. Pas de capture, d’en passant ni de promotion."},
    {id:'shield',name:'Bouclier électrique',en:'Electric Shield',cd:4,uses:2,unlock:5,desc:'Choisis une Tour alliée puis une case diagonale voisine vide. Déplace la Tour sur cette case ; le droit au roque avec elle est perdu.'},
    {id:'discharge',name:'Décharge',en:'Discharge',cd:0,uses:1,unlock:10,desc:"Choisis un allié autre que le Roi puis une case vide exactement deux cases plus loin, orthogonalement. Il peut sauter une pièce intermédiaire, mais pas un terrain bloquant."}
  ]},
  excalibur:{name:'Excalibur',role:'Offensive',color:'#c6b5ec',sigil:'✦',desc:"Parade : la pièce autre que le Roi ayant capturé est protégée contre les captures par pions au prochain tour adverse.",spells:[
    {id:'dash',name:'Élan tranchant',en:'Slash Dash',cd:4,uses:2,unlock:2,desc:'Choisis un pion allié puis sa destination trois cases droit devant lui. Les trois cases doivent être libres ; aucune capture, en passant ou promotion.'},
    {id:'blind',name:'Aveuglement radial',en:'Radial Blind',cd:4,uses:2,unlock:5,desc:"Choisis un allié autre que le Roi puis un ennemi autre que le Roi à portée 2, même sans ligne dégagée. Immobilise la cible à son prochain tour (sauf immunité) ; elle conserve ses attaques."},
    {id:'blade',name:'Lame exaltée',en:'Exalted Blade',cd:0,uses:1,unlock:12,desc:"Choisis un allié autre que le Roi puis un ennemi (sauf le Roi et la Dame) à portée 2, sur une ligne droite ou diagonale dégagée. Élimine la cible sans déplacer l’allié. Les interdictions de capture s’appliquent ; les boucliers absorbant une capture classique n’arrêtent pas ce pouvoir."}
  ]},
  ember:{name:'Ember',role:'Feu · Ressources',color:'#f4a16d',sigil:'♨',desc:"Passif : tes pièces ignorent le feu. À la fin de chacun de tes tours, gagne 1 Flamme par pièce présente dans ton propre feu, plus 1 si une pièce est immolée sur le plateau. Tous les 3 gains cumulés (même après dépense), gagne une action bonus de Boule de feu.",spells:[
    {id:'fireball',name:'Boule de feu',en:'Fireball',cd:2,uses:3,unlock:2,desc:"Choisis une case vide non réservée, sans terrain posé (la corrosion peut coexister). Le feu bloque déplacements et lignes d’attaque jusqu’au début de ton deuxième prochain tour (deux tours adverses), sauf immunités au feu et report de disparition pour la sécurité du Roi. Tous les 3 gains de Flamme cumulés donnent un bonus de Boule de feu : le pouvoir le consomme sans prendre de charge ni le tour, même en recharge ou sans charge (au plus une fois par tour) ; les deux Rois doivent rester en sécurité."},
    {id:'immolate',name:'Immolation',en:'Immolation',cd:0,uses:3,unlock:8,desc:"Choisis une pièce alliée autre que le Roi : elle devient la seule pièce immolée jusqu’à sa perte ou son remplacement. À la fin de chacun de tes tours, y compris celui de l’activation, elle donne 1 Flamme (cumulable avec le feu). Elle ignore l’immobilisation, l’interdiction de capturer, la réduction de portée et les déplacements forcés adverses, mais reste capturable."},
    {id:'inferno',name:'Inferno',en:'Inferno',cd:0,uses:1,unlock:8,desc:"Choisis une pièce de ton cimetière, puis une case vide accessible sans glace sur tes deux premières rangées (pion sur sa rangée de départ uniquement). Ressuscite-la sur cette case en dépensant des Flammes selon son type de base : Pion 1, Cavalier 2, Fou 3, Tour 4, Dame 5. Il faut disposer du coût."}
  ]},
  frost:{name:'Frost',role:'Glace · Terrain',color:'#95d8f6',sigil:'❄',desc:'Passif : ses pièces ne glissent pas sur la glace. Les murs restent des obstacles physiques.',spells:[
    {id:'freeze',name:'Gel',en:'Freeze',cd:2,uses:4,unlock:1,desc:"Choisis une case vide non réservée sans terrain posé (la corrosion peut coexister) : elle devient glacée jusqu’au début de ton deuxième prochain tour. Une pièce qui s’y arrête en se déplaçant glisse d’une case dans sa direction si elle est accessible. Les Cavaliers et assimilés, les pièces immunisées, les sauts classiques, roques, téléportations et résurrections ne déclenchent pas cette glissade."},
    {id:'globe',name:'Boule de neige',en:'Snow Globe',cd:4,uses:2,unlock:4,desc:"Choisis un pion allié non immobilisé. Crée trois cases de mur sur la rangée directement devant lui (gauche, centre, droite), toutes vides, non réservées et sans terrain posé. Les murs bloquent les déplacements et les lignes d’attaque jusqu’au début de ton deuxième prochain tour ; leur disparition peut être retardée pour la sécurité du Roi."},
    {id:'avalanche',name:'Avalanche',en:'Avalanche',cd:0,uses:1,unlock:12,desc:"Choisis un allié non immobilisé (sauf le Roi). Immobilise toutes les pièces des huit cases voisines, alliées comme ennemies (sauf les Rois), à leur prochain tour (sauf immunités). Il faut au moins une pièce voisine (sauf le Roi) ; leurs attaques restent normalement actives."}
  ]},
  ...WAVE2,...WAVE3,...WAVE4,...WAVE5,...WAVE6,...WAVE7,...WAVE8,...WAVE9,...WAVE10,...WAVE11
};
export const FORMATIONS={mag:'RNBQKBNR',volt:'RNBQKBNR',excalibur:'RNBQKBNR',ember:'RNBQKBNR',frost:'RNBQKBNR',...WAVE_FORMATIONS,...WAVE3_FORMATIONS,...WAVE4_FORMATIONS,...WAVE5_FORMATIONS,...WAVE6_FORMATIONS,...WAVE7_FORMATIONS,...WAVE8_FORMATIONS,...WAVE9_FORMATIONS,...WAVE10_FORMATIONS,...WAVE11_FORMATIONS};
// Classification decision tree: editorial starters, break flags, altered formation, persistent system, otherwise direct.
export const ANOMALY_FLAGS={zephyr:['topology'],follie:['offboard'],siriusorion:['autonomy','double-kit'],grendel:['offboard'],koumei:['rng']};
const FORMATION_EXTRAS=new Set(['rhino','nekros','nidus','mirage','khora','atlas','xaku','gauss','wukong','kullervo','zephyr','siriusorion','caliban','yareli','jade','oraxia','uriel','brysko']);
const PERSISTENT_SYSTEMS={ember:['terrain','resource'],frost:['terrain'],loki:['summon'],nova:['terrain'],limbo:['plane'],saryn:['terrain','memory'],protea:['terrain','sequence'],ivara:['terrain'],wisp:['terrain'],ash:['memory'],oberon:['terrain'],sevagoth:['summon','resource'],dante:['resource','sequence'],lavos:['terrain'],gara:['terrain'],nezha:['terrain'],baruuk:['resource'],narin:['resource'],citrine:['resource','summon'],hydroid:['terrain'],octavia:['sequence','summon'],qorvex:['terrain'],temple:['sequence','resource','terrain'],nokko:['summon']};
export function anomalyFlags(id){const f=FRAMES[id];if(!f)return [];const flags=[...(ANOMALY_FLAGS[id]||[])];if(f.spells.length>3)flags.push('kit');if(f.spells.some(s=>(MODES[s.id]?.length||0)>=3))flags.push('wheel');return [...new Set(flags)];}
export function classifyFrame(id){if(!FRAMES[id])return null;if(['mag','volt','excalibur'].includes(id))return 1;if(anomalyFlags(id).length)return 5;if(FORMATIONS[id]!=='RNBQKBNR'||FORMATION_EXTRAS.has(id))return 4;if(PERSISTENT_SYSTEMS[id]?.length)return 3;return 2;}
export const FRAME_TIERS=['Starters','Directes','Spécialistes','Asymétriques','Anomalies'].map((name,i)=>({label:'Palier '+(i+1)+' · '+name,keys:Object.keys(FRAMES).filter(id=>classifyFrame(id)===i+1)}));
export const RES_COST={p:1,n:2,b:3,r:4,q:5};
const ONE=new Set(['fireball','immolate','freeze','globe','avalanche']);
export const isSingleSpell=id=>ONE.has(id)||WAVE_SINGLE.has(id)||WAVE3_SINGLE.has(id)||WAVE4_SINGLE.has(id)||WAVE5_SINGLE.has(id)||WAVE6_SINGLE.has(id)||WAVE7_SINGLE.has(id)||WAVE8_SINGLE.has(id)||WAVE9_SINGLE.has(id)||WAVE10_SINGLE.has(id)||WAVE11_SINGLE.has(id);
const minDist=(pos,where,color)=>Math.min(Infinity,...Object.entries(pos).filter(([,p])=>p.color===color&&!royal(p)).map(([s])=>Math.max(...delta(s,where).map(Math.abs))));
// Hémorragie uses the existing base piece type (special geometry is still checked by attacked).
const ASH_CATEGORY=Object.freeze({p:0,n:1,b:1,r:2,q:2,k:3});
function ashThreatens(g,pos,target,ash,terrain=g.terrain){
 const tier=ASH_CATEGORY[pos[target].type];
 return Object.entries(pos).some(([source,p])=>p.color===ash&&ASH_CATEGORY[p.type]>=tier&&attacked(g,pos,target,ash,terrain,source));
}
export function startFen(w,b,legacyNidusFormation=false){const row=c=>legacyNidusFormation===true&&c==='nidus'?'RNBRKBNR':FORMATIONS[c]||FORMATIONS.mag;const advanced=(f,c)=>{const a=f==='rhino'?'5P2':f==='nekros'?'2P2P2':f==='nidus'?(legacyNidusFormation===true?'1P1PP1P1':'PP1PP1PP'):(f==='mirage'||f==='atlas')?'2N2N2':f==='khora'?'3N4':f==='xaku'?'P2NB2P':f==='gauss'?'3PP3':(f==='wukong'||f==='siriusorion')?'3Q4':f==='kullervo'?'2B2B2':f==='zephyr'||f==='oraxia'?'P6P':f==='jade'?'3P4':f==='uriel'?'2N2N2':f==='brysko'?'4N3':'8';return c==='b'?a.toLowerCase():a;};const right=f=>['vauban','xaku','equinox','titania','oraxia'].includes(f)?'':f==='yareli'?'K':'KQ',pawns=f=>f==='gauss'?'PPP2PPP':f==='zephyr'?'1PPPPPP1':f==='jade'?'PPPQPPPP':f==='oraxia'?'RPPPPPPR':'PPPPPPPP',rights=right(w)+right(b).toLowerCase();return row(b).toLowerCase()+'/'+pawns(b).toLowerCase()+'/'+advanced(b,'b')+'/8/8/'+advanced(w,'w')+'/'+pawns(w)+'/'+row(w)+' w '+(rights||'-')+' - 0 1';}
export function newGame(w='mag',b='volt',fen,{rapid=false,seed,kitLevels,privateRollsV1,privateRollsV2,legacyNidusFormation=false}={}){
  if(!FRAMES[w]||!FRAMES[b])throw Error('Warframe inconnue');
  const chess=new Chess(fen||startFen(w,b,legacyNidusFormation)),pos=map(chess);
  const limit=c=>Number.isInteger(kitLevels?.[c])?Math.max(1,Math.min(3,kitLevels[c])):3;
  const g={chess,rapid:!!rapid,kitLevels:{w:limit('w'),b:limit('b')},rngSeed:seed===undefined?Math.floor(Math.random()*4294967296)>>>0:Number(seed)>>>0,...(privateRollsV1!==undefined?{privateRollsV1:structuredClone(privateRollsV1)}:{}),...(privateRollsV2!==undefined?{privateRollsV2:structuredClone(privateRollsV2)}:{}),rollIndex:0,frames:{w,b},turns:{w:0,b:0},slots:{},ply:0,terrain:{},offboard:{},fx:{},team:{w:{},b:{}},corrosion:{},frozen:{},ids:Object.fromEntries(Object.keys(pos).map(s=>[s,pos[s].color+':'+s])),grave:{w:[],b:[]},burned:{w:[],b:[]},flames:{w:0,b:0},bonus:{w:0,b:0},bonusAt:{w:-1,b:-1},stun:null,log:[],seen:new Map(),last:null};
  for(const c of ['w','b'])g.slots[c]=Object.fromEntries(FRAMES[g.frames[c]].spells.map(sp=>[sp.id,{remaining:sp.uses,readyAt:rapid?0:(sp.unlock||1)-1,unlockAt:rapid?0:(sp.unlock||1)-1}]));
  if(!fen)for(const c of ['w','b'])if(g.frames[c]==='mirage')for(const s of c==='w'?['c3','f3']:['c6','f6'])g.fx[g.ids[s]]={token:'clone'};
  if(!fen)for(const [s,p] of Object.entries(pos))if(p.type==='p'&&s[1]!== (p.color==='w'?'2':'7'))g.fx[g.ids[s]]={hasMoved:true};
  if(!fen)for(const c of ['w','b']){
    const special={caliban:[['c1','sentient'],['f1','sentient']],yareli:[['a1','merulina']],jade:[['d2','seraph']],oraxia:[['a2','weaver'],['h2','weaver']],uriel:[['b1','demon','Catenach'],['c3','demon','Gulphagor'],['f3','demon','Vythelas']],brysko:[['e3','laika']]}[g.frames[c]]||[];for(const [square,k,name] of special){const s=c==='w'?square:square[0]+(9-Number(square[1]));g.fx[g.ids[s]]={...g.fx[g.ids[s]],special:k,...(name?{demonName:name}:{})};}
    if(g.frames[c]==='khora')g.fx[g.ids[c==='w'?'d3':'d6']]={venari:true};
    if(g.frames[c]==='atlas')for(const s of c==='w'?['c3','f3']:['c6','f6'])g.fx[g.ids[s]]={golem:true};
    if(g.frames[c]==='siriusorion'){for(const [s,brother] of (c==='w'?[['d1','sirius'],['d3','orion']]:[['d8','sirius'],['d6','orion']]))g.fx[g.ids[s]]={brother};}
    if(g.frames[c]==='wukong')for(const s of c==='w'?['d1','d3']:['d8','d6'])g.fx[g.ids[s]]={twin:true};
  }
  for(const c of ['w','b']){if(g.frames[c]==='citrine')g.team[c].shards=0;if(g.frames[c]==='temple'){g.team[c].lizzie=0;g.team[c].lastActionWasMove=false;}if(g.frames[c]==='jade')g.team[c].jadeSong='grace';if(g.frames[c]==='uriel')g.team[c].sulfur=0;if(g.frames[c]==='narin')g.team[c].ice=0;if(g.frames[c]==='baruuk')g.team[c].restraint=4;if(g.frames[c]==='koumei')g.team[c].decrees=[];if(g.frames[c]==='siriusorion'){g.team[c].activeBrother='sirius';g.team[c].stars=[];}}
  const start=chess.turn(),enemy=other(start);if(g.frames[enemy]==='ash')for(const [s,p] of Object.entries(pos))if(p.color===start&&!royal(p)&&ashThreatens(g,pos,s,enemy)){const id=g.ids[s];g.fx[id]={...g.fx[id],ashThreatTurn:g.turns[start]};}
  record(g);return g;
}
export function logicalPiece(g,s){const p=g.chess.get(s);return p?{...p,kind:pieceKind(g,s,p)}:null;}
export function isCheck(g,c=g.chess.turn()){return kingInCheck(g,map(g.chess),c);}
export function frozenAt(g,s){const id=g.ids[s],p=g.chess.get(s),f=g.frozen[id];return Boolean(p&&(immolationActive(g,s,p)?fxAt(g,s).petrified>g.turns[p.color]:f&&f.until>g.turns[p.color]&&!(g.frames[p.color]==='equinox'&&day(s))&&!trinityLinked(g,p,s)&&!blessedAt(g,s,p.color)&&!(fxAt(g,s).furyUntil>g.ply||fxAt(g,s).chromaEffigy>g.ply)));}
export function burnedAt(g,s){return immolationActive(g,s);}
export const stunnedAt=(g,s)=>frozenAt(g,s)||!immolationActive(g,s)&&(fxAt(g,s).aegisUntil>g.ply||g.stun?.square===s&&!(g.frames[g.chess.get(s)?.color]==='equinox'&&day(s))&&!trinityLinked(g,g.chess.get(s),s)&&!blessedAt(g,s,g.chess.get(s)?.color)&&!(fxAt(g,s).furyUntil>g.ply||fxAt(g,s).chromaEffigy>g.ply))||!!tokenAt(g,s)&&tokenAt(g,s)!=='clone';
const stunned=(g,s)=>stunnedAt(g,s)&&g.chess.get(s)?.color===g.chess.turn();
const bonusReady=(g,c)=>g.frames[c]==='ember'&&g.bonus[c]>0&&g.bonusAt[c]!==g.turns[c];
export function availableSpells(g){const c=g.chess.turn(),a=[...FRAMES[g.frames[c]].spells,...wave3BonusSpells(g),...WAVE7_BONUS(g),...wave9BonusSpells(g)];if(Object.values(g.terrain).some(t=>t.kind==='orb'&&t.owner===c&&t.ready===g.turns[c]))a.push(ORB_MOVE);return a.filter(sp=>FRAMES[g.frames[c]].spells.some(x=>x.id===sp.id)||spellUnlocked(g,sp.id,c));}
const BONUS_PARENT={orbmove:'antimatter',anchorRecall:'anchor',willoRecall:'willo',balloonPop:'pleinair',thornstep:'thorns'};
export function spellUnlocked(g,id,c=g.chess.turn()){const spells=FRAMES[g.frames[c]].spells,index=spells.findIndex(s=>s.id===(BONUS_PARENT[id]||id));return index<0||index<(g.kitLevels?.[c]??3);}
export function info(g,sp){const c=g.chess.turn(),s=g.slots[c][sp.id],early=(sp.id==='sulfur'&&g.team[c].sulfur>=3||sp.id==='hakchum'&&g.team[c].ice>=3||sp.id==='templeSolo'&&g.team[c].lizzie>=3)?9:Infinity;if(['orbmove','anchorRecall','willoRecall','balloonPop','thornstep'].includes(sp.id))return {remaining:1,wait:0,unlockWait:0,bonus:true,lockedShop:!spellUnlocked(g,sp.id,c),disabled:g.team[c].abilitiesDisabled>g.turns[c]};return s?{remaining:s.remaining,lockedShop:!spellUnlocked(g,sp.id,c),disabled:g.team[c].abilitiesDisabled>g.turns[c],restraintBlocked:sp.id==='serenestorm'&&g.team[c].restraint!==0,wait:sp.id==='summonshadow'&&g.team[c].souls>=4?0:Math.max(0,Math.min(s.readyAt,early)-g.turns[c]),unlockWait:sp.id==='summonshadow'&&g.team[c].souls>=4?0:Math.max(0,Math.min(s.unlockAt,early)-g.turns[c]),bonus:sp.id==='fireball'&&bonusReady(g,c),free:g.frames[c]==='protea'&&!!g.team[c].cadenceReady&&['fan','artillery'].includes(sp.id)}:null;}
const spellOf=(g,id)=>availableSpells(g).find(s=>s.id===id);
const nextTerrain=(g,t,bonus)=>activeTerrain(t,g.ply+(bonus?0:1));
function rookRight(p,s){if(p?.type!=='r')return '';return {a1:p.color==='w'?'Q':'',h1:p.color==='w'?'K':'',a8:p.color==='b'?'q':'',h8:p.color==='b'?'k':''}[s]||'';}
function fenFor(g,pos,ids,affected,reset,ep='-',bonus=false){
 const old=g.chess.fen({forceEnpassantSquare:true}).split(' '),before=map(g.chess),c=g.chess.turn();
 let rights=old[2]==='-'?'':old[2];
 for(const s of affected){const p=before[s],r=rookRight(p,s);if(r)rights=rights.replace(r,'');if(royal(p))rights=rights.replace(p.color==='w'?/[KQ]/g:/[kq]/g,'');}
 if(bonus)ep=old[3];
 if(ep!=='-'){
  // The right belongs to the actual pawn that double-stepped, not simply its square.
  // Temporary effects may remove it (e.g. artillery), replace it, or occupy the target
  // before the final position, including during a free action.
  const active=bonus?c:other(c),square=ep[0]+(active==='w'?'5':'4'),pawn=pos[square];
  const prior=bonus?square:ep[0]+(c==='w'?'2':'7');
  if(pos[ep]||pawn?.type!=='p'||pawn.color===active||ids[square]!==g.ids[prior])ep='-';
 }
 const rows=[];
 for(let rank=8;rank>=1;rank--){let row='',n=0;for(const f of 'abcdefgh'){const p=pos[f+rank];if(!p)n++;else{if(n){row+=n;n=0;}row+=p.color==='w'?p.type.toUpperCase():p.type;}}if(n)row+=n;rows.push(row);}
 return rows.join('/')+' '+(bonus?c:other(c))+' '+(rights||'-')+' '+ep+' '+(reset?0:bonus?Number(old[4]):Number(old[4])+1)+' '+(Number(old[5])+(!bonus&&c==='b'?1:0));
}
function expireShield(f,ply){
 if(f.razorGuardUntil!==undefined&&f.razorGuardUntil<=ply)delete f.razorGuardUntil;
 if(f.shieldUntil!==undefined&&f.shieldUntil<=ply){delete f.shield;delete f.shieldUntil;delete f.halo;}
}
function makeAction(g,desc){
 const c=g.chess.turn(),before=map(g.chess),pos={...before},ids={...g.ids},captures=[],affected=[],bonus=!!desc.bonus;
 const offboard=Object.fromEntries(Object.entries(g.offboard||{}).map(([id,x])=>[id,{...x,fx:{...x.fx}}]));if(Object.keys(desc.terrain||{}).some(s=>reserved(g,s)))return null;
 let transfers=(desc.transfers||[]).map(t=>({...t})),captureSquares=[...(desc.captures||[])],terrain={...g.terrain,...desc.terrain},fx=Object.fromEntries(Object.entries(g.fx).map(([id,f])=>[id,{...f}])),team={w:{...g.team.w},b:{...g.team.b}},corrosion={...g.corrosion},freeze=[...(desc.freeze||[])],profane=0,reset=!!desc.revive,ep=desc.ep||'-',shieldHit=false,energyRefund=0,kullervoCD=0,dantePages=0,sonarCD=0,lavosCD=0,garudaCD={w:0,b:0},inkRefund=0,cyteCD=0,cathodeRefund=0,chromaReset={w:false,b:false},bryskoReset={w:false,b:false},sulfurCD=0,recalledIds=[],effigySacrifice=null,captureResolution=null,storedIds=[],threadHits=[],decreeAward=null;
 for(const x of desc.fx||[]){const {id,...rest}=x;fx[id]={...fx[id],...rest};if(rest.rift&&!rest.riftGroup)delete fx[id].riftGroup;}
 for(const x of desc.team||[]){const {color,...rest}=x;team[color]={...team[color],...rest};}
 for(const x of desc.clearFx||[])for(const key of x.keys)if(fx[x.id])delete fx[x.id][key];
 for(const s of desc.removeTerrain||[])delete terrain[s];
 for(const s of desc.removeCorrosion||[])delete corrosion[s];
 const wave11State={cd:0};
 const ownKing=Object.keys(before).find(s=>royal(before[s])&&before[s].color===c);
 if(desc.kind==='normal')for(const s of captureSquares){const p=before[s];if(!p||royal(p)||pieceKind(g,s,p)==='q'||sonarBypass(g,s,c)||g.frames[p.color]!=='follie'||tokenAt(g,s))continue;const t=SQ.find(t=>before[t]?.color===p.color&&tokenAt(g,t)==='effigy'&&cheb(s,t)<=1);if(t){effigySacrifice=t;captureResolution='effigy';transfers=[];captureSquares=[];ep='-';shieldHit=true;break;}}
 if(desc.kind==='normal'&&captureSquares.some(s=>fx[ids[s]]?.special==='merulina')){const s=captureSquares.find(t=>fx[ids[t]]?.special==='merulina'),p=pos[s];delete fx[ids[s]].special;pos[s]={...p,type:'n'};team[p.color].merulinaDissipated=true;affected.push(s);captureResolution='merulina';transfers=[];captureSquares=[];ep='-';shieldHit=true;}
 const dodge=s=>!sonarBypass(g,s,c)&&before[s]&&g.frames[before[s].color]==='xaku'&&['n','b'].includes(pieceKind(g,s,before[s]))&&!team[before[s].color].evadeUsed&&!attacked(g,before,ownKing,before[s].color,g.terrain,s);
 const shieldActive=s=>fx[ids[s]]?.shield&&!captureBypass(g,before,desc.from,s);
 if(desc.kind==='normal'&&captureSquares.some(s=>!sonarBypass(g,s,c)&&(shieldActive(s)||dodge(s)))){
   for(const s of captureSquares){if(sonarBypass(g,s,c))continue;if(shieldActive(s)){captureResolution=fx[ids[s]].halo?'halo':'shield';if(fx[ids[s]].halo&&!royal(before[desc.from]))freeze.push({id:g.ids[desc.from],color:c,until:g.turns[c]+2});delete fx[ids[s]].halo;delete fx[ids[s]].shield;delete fx[ids[s]].shieldUntil;}else if(dodge(s)){captureResolution='evade';team[before[s].color].evadeUsed=true;}}
   transfers=[];captureSquares=[];ep='-';shieldHit=true;
 }
 // Mines intercept motion before any requested capture or downstream push.
 if(!shieldHit)for(let i=0;i<transfers.length;i++){
   const t=transfers[i],p=before[t.from];if(!p||t.revive)continue;
   const [dx,dy]=delta(t.from,t.to),n=Math.max(Math.abs(dx),Math.abs(dy));
   const jump=desc.teleport||desc.jumpPath||['n','venari','laika'].includes(pieceKind(g,t.from,p))&&desc.kind==='normal'||['swap','transposition','pacify','prism'].includes(desc.kind)||!(dx===0||dy===0||Math.abs(dx)===Math.abs(dy));
   const path=t.path|| (jump?[t.to]:Array.from({length:n},(_,j)=>at(t.from,(j+1)*Math.sign(dx),(j+1)*Math.sign(dy))));
   let mine;for(const s of path){const tile=terrain[s];if(tile?.kind==='thread'&&tile.owner!==p.color&&!royal(p)&&['slow','barrage'].includes(tile.mode)){threadHits.push({id:g.ids[t.from]||t.id,color:p.color,mode:tile.mode});for(const [u,v] of Object.entries(terrain))if(v.kind==='thread'&&v.group===tile.group)delete terrain[u];if(tile.mode==='barrage'){mine=s;break;}}
     if(webStops(g,terrain,s,p,t.from)){threadHits.push({id:g.ids[t.from]||t.id,color:p.color,mode:'barrage'});delete terrain[s];mine=s;break;}
     if(stoppingTile(terrain,s,p.color,p)){mine=s;break;}}

   if(mine){
     if(mine!==t.to){t.to=mine;if(t.path)t.path=t.path.slice(0,t.path.indexOf(mine)+1);ep='-';if(i===0){captureSquares=[];if(desc.kind==='rhinocharge')transfers.splice(1);if(desc.kind==='landslide')freeze.length=0;}}
     if(terrain[mine]?.kind==='mine')delete terrain[mine];
   }
 }
 const vForRemoval=()=>({...g,ids,fx,team,corrosion,offboard});
 const remove=(s,grave=false)=>{const p=pos[s];if(!p||royal(p))return false;const id=ids[s],f=fx[id]||{};if(grave)captures.push({...p,id,token:f.token||(f.sevaShadow?'shadow':undefined),shadow:f.shadow,trap:f.trap,vampire:f.vampire,vampireOwner:f.vampireOwner,sonar:f.sonar,sonarOwner:f.sonarOwner,riposte:f.riposte,ink:f.ink,inkOwner:f.inkOwner,crystalUntil:f.crystalUntil,crystalOwner:f.crystalOwner,crystallizedUntil:f.crystallizedUntil,wasFrozen:stunnedAt(g,s),curseId:f.curseId,curseUntil:f.curseUntil,curseOwner:f.curseOwner,logical:pieceKind(vForRemoval(),s,p),special:f.special,demonName:f.demonName,sulfurMark:f.sulfurMark,sulfurOwner:f.sulfurOwner,laikaLink:f.laikaLink,laikaLinkUntil:f.laikaLinkUntil,laikaLinkOwner:f.laikaLinkOwner,venari:f.venari,golem:f.golem,twin:f.twin,oldSquare:s});delete ids[s];delete pos[s];delete fx[id];affected.push(s);reset=true;return true;};
 if(effigySacrifice){const attacker=g.ids[desc.from];if(attacker&&!royal(before[desc.from]))fx[attacker]={...fx[attacker],ink:g.ply+4,inkOwner:before[effigySacrifice].color};if(!remove(effigySacrifice))return null;}
 for(const s of captureSquares)if(!remove(s,true))return null;
 for(const s of desc.destroy||[])if(!remove(s))return null;
 for(const s of desc.balloonTargets||[]){const p=pos[s],id=ids[s];if(!p||royal(p)||pieceKind(g,s,p)==='q'||!id)return null;offboard[id]={id,p:{...p},fx:{...fx[id],hasMoved:true},square:s,owner:c,type:'balloon',until:g.ply+4};if(!remove(s))return null;}
 function thaw(entry,phase,move=false){const f={...entry.fx};if(entry.type==='belly'){const p=entry.p,dp=phase.ply-entry.storedPly,dt=phase.turns[p.color]-entry.storedTurns[p.color],de=phase.turns[other(p.color)]-entry.storedTurns[other(p.color)];for(const k of ['silence','slow','petrified','stoneStripped','darkVerse','noAdvanceUntil','ashThreatTurn','nyxRange','anchorUntil','willoAt','hasteAt','thornAt','specialistAt','floodSlow'])if(Number.isFinite(f[k]))f[k]+=dt;if(Number.isFinite(f.parade))f.parade+=de;for(const k of ['mark','rift','shadow','expires','trap','eclipse','shieldUntil','defy','defySilenceAt','kinetic','smoke','wellGuard','furyUntil','vampire','gloom','guard','triumph','lantern','razor','razorGuardUntil','curseUntil','sonar','splinter','elude','frontGuard','pillageHeavy','aegisUntil','thrall','stripBlessing','stripNight','ink','talons','omamori','riposte','cyteMark','ammoUntil','dynarGuard','cathodeUntil','chromaEffigy','aqualames','sulfurMark','givre','laikaLinkUntil','stripAdapt','radiationUntil','crystalUntil','crystallizedUntil'])if(Number.isFinite(f[k]))f[k]+=dp;if(entry.frozen&&entry.frozen.until>entry.storedTurns[p.color])freeze.push({id:entry.id,color:p.color,until:entry.frozen.until+dt});}expireShield(f,phase.ply);if(move&&['p','r','k'].includes(entry.p.type))f.hasMoved=true;return f;}
 for(const s of desc.bellyTargets||[]){const p=pos[s],id=ids[s];if(!p||royal(p)||!id)return null;offboard[id]={id,p:{...p},fx:{...fx[id]},square:s,owner:c,type:'belly',until:g.ply+6,storedPly:g.ply,storedTurns:{...g.turns},frozen:g.frozen[id]?{...g.frozen[id]}:null};storedIds.push(id);if(!remove(s))return null;}
 if(desc.bellyDestroy){if(!offboard[desc.bellyDestroy]||offboard[desc.bellyDestroy].owner!==c)return null;delete offboard[desc.bellyDestroy];reset=true;}
 if(desc.bellyRelease){const entry=offboard[desc.bellyRelease.id];if(!entry||entry.owner!==c)return null;delete offboard[entry.id];fx[entry.id]=thaw(entry,g,true);transfers.push({from:entry.id,id:entry.id,to:desc.bellyRelease.to,p:entry.p,revive:true});reset=true;}
 const moving=transfers.map(t=>({...t,p:before[t.from]||t.p,id:g.ids[t.from]||t.id}));
 for(const m of moving){if(!m.p||!m.id)return null;if(!m.revive&&!m.force&&m.p.color===c&&stunned(g,m.from)&&!desc.purgeIds?.includes(m.id))return null;if(!m.revive&&(m.force||desc.power&&m.p.color!==c)&&forceImmune(g,m.p,m.from,c))return null;if(!m.revive&&!desc.teleport&&!desc.jumpPath&&!['swap','transposition','pacify','prism'].includes(desc.kind)){const [dx,dy]=delta(m.from,m.to),n=Math.max(Math.abs(dx),Math.abs(dy));if((m.path||((dx===0||dy===0||Math.abs(dx)===Math.abs(dy))?Array.from({length:n},(_,i)=>at(m.from,(i+1)*Math.sign(dx),(i+1)*Math.sign(dy))):[])).some(t=>!cageAllows(g,m.from,t,m.p.color,terrain)))return null;}if(!m.revive&&m.p.type==='p'&&m.p.color===c&&!m.force&&(pinnedPawn(g,before,m.from)||fxAt(g,m.from).noAdvanceUntil>g.turns[c])&&delta(m.from,m.to)[1]*(c==='w'?1:-1)>0&&!(desc.captures||[]).length)return null;if(!m.revive){delete pos[m.from];delete ids[m.from];affected.push(m.from);}if(m.p.type==='p')reset=true;}
 for(const m of moving){if(pos[m.to]||unitBlocks(g,m.to,m.p,m.from,terrain)||!cageAllows(g,m.from,m.to,m.p.color,terrain))return null;pos[m.to]={...m.p};ids[m.to]=m.id;affected.push(m.to);m.final=m.to;if(['p','r','k'].includes(m.p.type))fx[m.id]={...fx[m.id],hasMoved:true};}
 let v={...g,ids,fx,team,corrosion,offboard};
 for(const m of moving)if(royal(m.p)&&attacked(v,pos,m.to,other(m.p.color),terrain))return null;
 if(desc.springRebound){const m=moving[0];if(!m||m.revive||m.p.color!==c||terrain[m.to]?.kind!=='spring'||terrain[m.to].owner!==c||desc.castle)return null;const [dx,dy]=moveDelta(g,m.from,m.to,m.p.color),dir=[Math.sign(dx),Math.sign(dy)];let dst=m.to;
  for(let i=1;i<=desc.springRebound;i++){const t=moveAt(g,m.to,dir[0]*i,dir[1]*i,m.p.color);if(!empty(pos,t)||blocks(v,t,c,terrain)||!cageAllows(v,m.to,t,c,terrain)||!allowedLanding(m.p,t)&&desc.power)return null;dst=t;const tile=terrain[t];if(tile?.kind==='thread'&&tile.owner!==c&&!royal(m.p)&&['slow','barrage'].includes(tile.mode)){threadHits.push({id:m.id,color:c,mode:tile.mode});for(const [u,v] of Object.entries(terrain))if(v.kind==='thread'&&v.group===tile.group)delete terrain[u];if(tile.mode==='barrage')break;}if(webStops(g,terrain,t,m.p,m.from)){threadHits.push({id:m.id,color:c,mode:'barrage'});delete terrain[t];break;}if(stoppingTile(terrain,t,c,m.p)){if(terrain[t]?.kind==='mine')delete terrain[t];break;}}
  if(dst===m.to||noStop(v,dst,c,terrain))return null;delete pos[m.to];delete ids[m.to];pos[dst]={...m.p};ids[dst]=m.id;m.final=dst;affected.push(dst);ep='-';
 }
 // Terrain-triggered motion sees the proposed board; a pawn's vacated origin cannot grant Phalange.
 const slips=[];
 if(!desc.castle&&(!desc.teleport||desc.springRebound))for(const m of moving)if(!m.revive&&!['n','venari','shadow','laika','merulina'].includes(pieceKind(g,m.from,m.p))&&!(desc.kind==='normal'&&desc.jumpPath)&&slippery(g,m.final,m.p.color,terrain)&&!forceImmune(v,m.p,m.final,terrain[m.final].owner,m.id,pos)){
   const origin=m.final,[dx,dy]=m.path?.length?moveDelta(g,m.path.length>1?m.path.at(-2):m.from,m.to,m.p.color):moveDelta(g,m.from,m.to,m.p.color),s=moveAt(g,origin,Math.sign(dx),Math.sign(dy),m.p.color);
   if(empty(pos,s)&&!unitBlocks(g,s,m.p,m.from,terrain)&&!noStop(v,s,m.p.color,terrain)&&cageAllows(g,origin,s,m.p.color,terrain)&&!(m.p.type==='p'&&desc.power&&!allowedLanding(m.p,s)))slips.push({m,s,origin});
 }
 for(const {m,s,origin} of slips)if(slips.filter(x=>x.s===s).length===1&&empty(pos,s)){delete pos[origin];delete ids[origin];pos[s]={...m.p};ids[s]=m.id;m.final=s;affected.push(s);ep='-';}
 for(const m of moving)if(!m.revive&&(!desc.teleport||desc.springRebound)&&terrain[m.final]?.kind==='portal'){
   const t=terrain[m.final],exit=t.exit;
   if(empty(pos,exit)&&allowedLanding(m.p,exit)&&!unitBlocks(g,exit,m.p,m.from,terrain)&&!noStop(v,exit,m.p.color,terrain)&&cageAllows(g,m.final,exit,m.p.color,terrain)&&!forceImmune(v,m.p,m.final,t.owner,m.id,pos)){
      delete pos[m.final];delete ids[m.final];pos[exit]={...m.p};ids[exit]=m.id;m.final=exit;affected.push(exit);ep='-';
   }
 }
 if(desc.wave11Land&&moving[0]?.final!==desc.wave11Land)return null;
 // Mirage clones follow a moved queen once, in the normalized direction; an exchanged clone is not moved twice.
 const queen=moving.find(m=>m.p.type==='q'&&m.p.color===c&&g.frames[c]==='mirage'&&!m.revive);
 if(queen&&queen.from!==queen.final){const [dx,dy]=delta(queen.from,queen.final),movedIds=new Set(moving.map(m=>m.id));for(const [s,id] of Object.entries(ids))if(fx[id]?.token==='clone'&&pos[s]?.color===c&&!movedIds.has(id)&&!stunned(g,s)){const t=at(s,Math.sign(dx),Math.sign(dy));if(empty(pos,t)&&!blocks(g,t,c,terrain)&&!noStop(g,t,c,terrain)&&cageAllows(v,s,t,c,terrain)&&lanternAllows(v,pos,s,t,c)){const clone=pos[s];pos[t]=clone;ids[t]=id;delete pos[s];delete ids[s];if(kingInCheck(v,pos,c,terrain)){pos[s]=clone;ids[s]=id;delete pos[t];delete ids[t];}else{affected.push(s,t);if(fx[id]?.spores)fx[id].idle=0;}}}}
 for(const m of moving){
   if(!m.revive&&m.p.color===c&&!m.force&&fxAt(g,m.from).talons>g.ply&&(Number(m.final[1])-Number(m.from[1]))*(fxAt(g,m.from).talonsOwner==='w'?1:-1)<0)return null;
   if(pawnStop(v,m.final,m.p)||noStop(v,m.final,m.p.color,terrain)||!m.revive&&m.p.color===c&&!lanternAllows(g,before,m.from,m.final,c))return null;
   if(desc.teleport&&m.p.type==='p'&&!allowedLanding(m.p,m.final))return null;
   if(m.p.type==='p'&&!allowedLanding(m.p,m.final)){if(desc.power||!['q','r','b','n'].includes(desc.promotion))return null;pos[m.final]={...m.p,type:desc.promotion};}else if(!desc.power&&m.p.type==='p'&&g.frames[m.p.color]==='nidus'&&m.final[1]===(m.p.color==='w'?'6':'3')&&desc.promotion==='n')pos[m.final]={...m.p,type:'n'};
 }
 // Immortel: normal capture lands first; return the captured twin only if a safe adjacent square exists.
 for(const cap of captures)if(desc.kind==='normal'&&cap.twin&&!team[cap.color].immortalUsed){
  const king=Object.keys(pos).find(s=>royal(pos[s])&&pos[s].color===cap.color);
  for(const s of SQ.filter(s=>adjacent(s,king)&&!pos[s]&&!blocks(v,s,cap.color,terrain)&&!noStop(v,s,cap.color,terrain)&&cageAllows(v,cap.oldSquare,s,cap.color,terrain))){
   pos[s]={type:cap.type,color:cap.color};ids[s]=cap.id;fx[cap.id]={...g.fx[cap.id],twin:true};
   if(!kingInCheck(v,pos,c,terrain)){cap.saved=true;team[cap.color].immortalUsed=true;affected.push(s);break;}
   delete pos[s];delete ids[s];delete fx[cap.id];
  }
 }
 wave11RestoreCaptured({g,desc,pos,ids,fx,team,terrain,captures,affected,remove,c});
 // Independent brother steps only if deterministic destination is safe for both kings.
 if(!bonus&&g.frames[c]==='siriusorion'&&(desc.brotherPower||desc.kind==='normal'&&fxAt(g,desc.from).brother===g.team[c].activeBrother)){
  const active=team[c].activeBrother,source=Object.keys(ids).find(s=>pos[s]?.color===c&&fx[ids[s]]?.brother&&fx[ids[s]].brother!==active);if(source&&!(g.frozen[ids[source]]?.until>g.turns[c])&&!(fx[ids[source]]?.petrified>g.turns[c])&&!kingInCheck(v,pos,other(c),terrain)){
   const p=pos[source],id=ids[source],enemy=other(c),targets=Object.keys(pos).filter(s=>pos[s].color===enemy).sort((a,b)=>cheb(source,a)-cheb(source,b)||a.localeCompare(b)),target=targets[0],center=s=>Math.abs(s.charCodeAt(0)-100.5)+Math.abs(Number(s[1])-4.5),score=s=>target?cheb(s,target):center(s);
   const choices=SQ.filter(s=>adjacent(s,source)&&empty(pos,s)&&!blocks(v,s,c,terrain)&&!noStop(v,s,c,terrain)&&cageAllows(v,source,s,c,terrain)&&!stoppingTile(terrain,s,c)).sort((a,b)=>score(a)-score(b)||center(a)-center(b)||a.localeCompare(b));
   for(const to of choices){if(score(to)>=score(source)&&center(to)>=center(source))continue;let dst=to;const [dx,dy]=delta(source,to);if(slippery(v,to,c,terrain)&&!forceImmune(v,p,to,terrain[to].owner)){const near=at(to,Math.sign(dx),Math.sign(dy));if(empty(pos,near)&&!blocks(v,near,c,terrain)&&!noStop(v,near,c,terrain)&&cageAllows(v,to,near,c,terrain))dst=near;}const portal=terrain[dst];if(portal?.kind==='portal'&&empty(pos,portal.exit)&&!blocks(v,portal.exit,c,terrain)&&!noStop(v,portal.exit,c,terrain)&&cageAllows(v,dst,portal.exit,c,terrain))dst=portal.exit;
    if(!lanternAllows(v,pos,source,dst,c))continue;
    delete pos[source];delete ids[source];pos[dst]=p;ids[dst]=id;if(!kingInCheck(v,pos,c,terrain)&&!kingInCheck(v,pos,enemy,terrain)){affected.push(source,dst);moving.push({from:source,to,final:dst,p,id,auto:true});break;}delete pos[dst];delete ids[dst];pos[source]=p;ids[source]=id;
   }
  }
 }
 if(desc.perspectiveInk)for(const m of moving.filter(x=>!x.auto))for(const [s,p] of Object.entries(pos))if(p.color!==c&&!royal(p)&&man(s,m.final)===1){const id=ids[s];fx[id]={...fx[id],ink:g.ply+4,inkOwner:c,silence:Math.max(fx[id]?.silence||0,g.turns[p.color]+1)};}
 const attacker=moving[0]?.id||g.ids[desc.from],attackPiece=before[desc.from],land=moving[0]?.final||desc.to;
 const stripAt=(s)=>{const p=pos[s];if(!p||royal(p))return;const id=ids[s],r=protectionPurge(v,pos,s,other(p.color));fx[id]={...fx[id],...r.extras};for(const k of r.keys)delete fx[id][k];};
 const givre=(s)=>{if(!pos[s]||pos[s].color===c||royal(pos[s]))return;stripAt(s);fx[ids[s]]={...fx[ids[s]],givre:g.ply+4,givreOwner:c};};
 const moveFirst=moving[0];if(moveFirst&&pos[moveFirst.final]){const dest=moveFirst.final,foe=s=>s&&pos[s]?.color===other(c)&&!royal(pos[s])&&!tokenAt(v,s);if(desc.infernalisMark)for(const s of SQ.filter(t=>foe(t)&&man(t,dest)===1))fx[ids[s]]={...fx[ids[s]],sulfurMark:g.ply+4,sulfurOwner:c};
 if(desc.razorTarget&&foe(desc.razorTarget)&&man(dest,desc.razorTarget)===1){const s=desc.razorTarget,[dx,dy]=delta(dest,s),t=at(s,dx,dy),p=pos[s];if(t&&empty(pos,t)&&!unitBlocks(v,t,p,s,terrain)&&!noStop(v,t,p.color,terrain)&&allowedLanding(p,t)&&cageAllows(v,s,t,p.color,terrain)&&!forceImmune(v,p,s,c)){const id=ids[s];pos[t]=p;ids[t]=id;if(['p','r','k'].includes(p.type))fx[id]={...fx[id],hasMoved:true};delete pos[s];delete ids[s];affected.push(s,t);let final=t;if(terrain[t]?.kind==='mine'&&terrain[t].owner!==p.color)delete terrain[t];if(!['n','venari','shadow','laika','merulina'].includes(pieceKind(g,s,p))&&slippery(v,t,p.color,terrain)&&!forceImmune(v,p,t,terrain[t].owner)){const z=at(t,dx,dy);if(z&&empty(pos,z)&&!unitBlocks(v,z,p,t,terrain)&&!noStop(v,z,p.color,terrain)&&allowedLanding(p,z)&&cageAllows(v,t,z,p.color,terrain)){delete pos[t];delete ids[t];pos[z]=p;ids[z]=id;affected.push(z);final=z;}}if(terrain[final]?.kind==='portal'){const z=terrain[final].exit;if(z&&empty(pos,z)&&!unitBlocks(v,z,p,final,terrain)&&!noStop(v,z,p.color,terrain)&&allowedLanding(p,z)&&cageAllows(v,final,z,p.color,terrain)&&!forceImmune(v,p,final,terrain[final].owner)){delete pos[final];delete ids[final];pos[z]=p;ids[z]=id;affected.push(z);final=z;}}moving.push({from:s,to:t,final,p,id,force:true});if(p.type==='p')reset=true;}}
 if(desc.neote){const dir=c==='w'?1:-1;for(let i=1;i<=2;i++){const s=at(dest,0,dir*i);if(!s||blocks(v,s,c,terrain))break;if(!pos[s])continue;if(foe(s)){givre(s);fx[ids[s]]={...fx[ids[s]],silence:Math.max(fx[ids[s]]?.silence||0,g.turns[other(c)]+1)};team[c].ice=Math.min(4,(team[c].ice||0)+1);}break;}}
 if(desc.hakchum){const targets=SQ.filter(t=>foe(t)&&man(t,dest)===1);for(const s of targets){givre(s);freeze.push({id:ids[s],color:other(c),until:g.turns[other(c)]+1});}team[c].ice=desc.iceSpend?0:Math.min(4,(team[c].ice||0)+targets.length+(desc.destroy?.length||0));}}
 for(const m of moving){const s=Object.keys(ids).find(t=>ids[t]===m.id),p=pos[s],tile=terrain[s];if(!p||royal(p)||tile?.kind!=='jadeWell')continue;if(p.color===tile.owner){for(const k of NEW_MALUS)if(fx[m.id])delete fx[m.id][k];desc.purgeIds=[...(desc.purgeIds||[]),m.id];}else stripAt(s);}

 function infect(id,owner){if(!id)return;const f=fx[id]||{},old=f.sporeOwner===owner?(f.spores||0):0,n=Math.min(2,old+1),color=Object.keys(ids).find(s=>ids[s]===id);fx[id]={...f,sporeOwner:owner,spores:n,idle:0};if(old<2&&n===2&&color&&pos[color]){const k=pos[color].color;fx[id].silence=Math.max(f.silence||0,g.turns[k]+(k===c?2:1));}}
 const incoming=new Set();
 for(const x of desc.infect||[]){infect(x.id,x.owner);incoming.add(x.id);}
 for(const cap of captures){
    const actual=!cap.saved&&!cap.token&&!cap.shadow&&!cap.golem&&!cap.venari&&!fx[attacker]?.sevaShadow;
    wave11OnCapture({g,desc,pos,ids,fx,team,c,cap,actual,attacker,attackPiece,freeze,state:wave11State});
    if(actual&&desc.kind==='normal'&&g.frames[cap.color]==='caliban'&&!royal(attackPiece)){
      const source=fxAt(g,desc.from);
      if(!tokenAt(g,desc.from)&&!source.golem&&!source.venari&&!source.shadow){
        team[cap.color].adaptKind=pieceKind(g,desc.from,attackPiece);
        team[cap.color].adaptUntil=g.ply+3;
      }
    }
    if(actual&&desc.kind==='normal'&&g.frames[c]==='uriel'&&(pieceKind(g,desc.from,attackPiece)==='demon'||cap.sulfurMark>g.ply&&cap.sulfurOwner===c)){team[c].sulfur=Math.min(3,(team[c].sulfur||0)+1);sulfurCD++;}
    if(actual&&desc.kind==='normal'&&g.frames[cap.color]==='brysko'&&cap.type!=='p'&&Object.entries(before).some(([s,p])=>p.color===cap.color&&pieceKind(g,s,p)==='laika'))bryskoReset[cap.color]=true;
    if(cap.special==='laika'&&!team[cap.color].laikaUsed){team[cap.color].laikaUsed=true;team[cap.color].laikaPending=g.turns[cap.color]+2;team[cap.color].laikaId=cap.id;}
    if(desc.kind==='normal'&&cap.laikaLinkUntil>g.ply&&cap.laikaLinkOwner===c){const s=Object.keys(ids).find(t=>ids[t]===cap.laikaLink);if(s&&pos[s]&&!royal(pos[s])){stripAt(s);freeze.push({id:ids[s],color:pos[s].color,until:g.turns[pos[s].color]+1});delete fx[ids[s]].laikaLink;delete fx[ids[s]].laikaLinkUntil;}}
    if(actual&&desc.kind==='normal'&&g.frames[cap.color]==='chroma'&&['r','q'].includes(cap.logical)){chromaReset[cap.color]=true;if(attacker&&!royal(attackPiece))fx[attacker]={...fx[attacker],slow:Math.max(fx[attacker]?.slow||0,g.turns[c]+3)};}
    if(actual&&desc.kind==='normal'&&g.frames[c]==='cyte09'&&cheb(desc.from,cap.oldSquare)>=3)cyteCD++;
    if(desc.kind==='normal'&&g.frames[c]==='cyte09'&&attacker&&fx[attacker]?.ammoUntil>g.ply){delete fx[attacker].ammoUntil;for(const [s,p] of Object.entries(pos))if(p.color!==c&&p.type==='p'&&man(s,cap.oldSquare)===1)freeze.push({id:ids[s],color:p.color,until:g.turns[p.color]+1});}
    if(actual&&desc.kind==='normal'&&g.frames[c]==='gyre'){if(['n','b'].includes(pieceKind(g,desc.from,attackPiece))){const s=[[0,1],[0,-1],[1,0],[-1,0]].map(([x,y])=>at(cap.oldSquare,x,y)).find(t=>t&&pos[t]?.color===other(c)&&!royal(pos[t])&&!tokenAt(v,t));if(s)fx[ids[s]]={...fx[ids[s]],silence:Math.max(fx[ids[s]]?.silence||0,g.turns[other(c)]+1)};}if(attacker&&fx[attacker]?.cathodeUntil>g.ply){delete fx[attacker].cathodeUntil;cathodeRefund++;}}
    if(actual&&desc.kind==='normal'&&g.frames[cap.color]==='garuda'&&cap.type!=='p')garudaCD[cap.color]++;
    if(actual&&g.frames[cap.color]==='revenant'&&!royal(attackPiece)&&attacker&&Number(cap.oldSquare[1])*(cap.color==='w'?1:-1)<=(cap.color==='w'?2:-7))freeze.push({id:attacker,color:c,until:g.turns[c]+2});
    if(actual&&cap.riposte>g.ply&&attacker&&!royal(attackPiece))freeze.push({id:attacker,color:c,until:g.turns[c]+2});
    if(actual&&g.frames[cap.color]==='baruuk')team[cap.color].restraint=Math.max(0,(team[cap.color].restraint??4)-1);
    if(actual&&desc.kind==='normal'&&g.frames[c]==='harrow'&&cap.wasFrozen&&attacker&&!royal(attackPiece))fx[attacker]={...fx[attacker],triumph:g.ply+2};
    if(actual&&desc.kind==='normal'&&cap.sonarOwner===c&&cap.sonar>g.ply)sonarCD++;
    if(actual&&desc.kind==='normal'&&cap.inkOwner===c&&cap.ink>g.ply&&cap.type!=='p')inkRefund++;
    if(actual&&desc.kind==='normal'&&g.frames[c]==='lavos'&&cap.type!=='p')lavosCD++;
    if(actual&&cap.type!=='p')for(const side of ['w','b'])if(g.frames[side]==='sevagoth')team[side].souls=Math.min(4,(team[side].souls||0)+1);
    if(actual&&cap.vampireOwner===c&&cap.vampire>g.ply)energyRefund++;
    if(actual&&desc.kind==='normal'&&g.frames[c]==='valkyr'&&['n','b','venari'].includes(pieceKind(g,desc.from,attackPiece)))fx[attacker]={...fx[attacker],furyUntil:g.ply+2};
    if(actual&&desc.kind==='normal'&&g.frames[c]==='dante'&&attackPiece?.type==='p')dantePages++;
    if(actual&&desc.kind==='normal'&&g.frames[c]==='kullervo'&&cap.type!=='p'&&['n','b','venari'].includes(pieceKind(g,desc.from,attackPiece)))kullervoCD++;
    if(actual&&desc.kind==='normal'&&cap.curseOwner===c&&cap.curseUntil>g.ply){const s=Object.keys(ids).find(s=>ids[s]===cap.curseId);if(s&&pos[s]&&!royal(pos[s])){if(material(pieceKind(v,s,pos[s]))<=material(cap.logical))remove(s);else freeze.push({id:ids[s],color:pos[s].color,until:g.turns[pos[s].color]+2});}}
    if(cap.venari&&!team[cap.color].venariUsed){team[cap.color].venariUsed=true;team[cap.color].venariPending=g.turns[cap.color]+3;}
    if(!cap.token&&attacker&&fx[attacker]?.golem&&!fx[attacker].golemUsed){fx[attacker].golemUsed=true;fx[attacker].shield=true;}
    if(cap.token==='clone'&&cap.trap>g.ply&&attacker&&!royal(attackPiece))freeze.push({id:attacker,color:c,until:g.turns[c]+2});
    if(cap.token==='mue'&&attacker&&!royal(attackPiece)){infect(attacker,cap.color);incoming.add(attacker);}
    if(!cap.token&&attacker&&attackPiece&&!royal(attackPiece)&&!fx[attacker]?.sevaShadow){
      if(g.frames[cap.color]==='dagath'&&cap.type==='n')freeze.push({id:attacker,color:c,until:g.turns[c]+2});
      if(g.frames[cap.color]==='nova'&&cap.type!=='p'&&!cap.golem)fx[attacker]={...fx[attacker],silence:Math.max(fx[attacker]?.silence||0,g.turns[c]+2)};
    }
    if(!cap.token&&!cap.golem&&g.frames[c]==='excalibur'&&attacker&&!royal(attackPiece))fx[attacker]={...fx[attacker],parade:g.turns[other(c)]+1};
    if(!cap.token&&!cap.golem&&g.frames[c]==='rhino'&&attackPiece?.type==='r')for(const [s,p] of Object.entries(pos))if(p.type==='p'&&p.color!==c&&man(s,land)===1)freeze.push({id:ids[s],color:p.color,until:g.turns[p.color]+1});
    if(!cap.token&&!cap.golem&&g.frames[c]==='saryn'&&!(terrain[land]?.kind==='blessed'&&terrain[land].owner!==c))corrosion[land]={owner:c,until:g.ply+4};
    if(actual&&cap.type!=='p'&&g.frames[c]==='nekros')profane++;
    for(const [id,f] of Object.entries(fx))if(f.markOwner===c&&f.mark>g.ply&&id!==cap.id&&!cap.saved&&!cap.token&&!cap.golem){const s=Object.keys(ids).find(s=>ids[s]===id);if(s){fx[id]={...f,slow:g.turns[pos[s].color]+2};delete fx[id].mark;delete fx[id].markOwner;}}
 }
 if(!bonus){
  const moved=new Set([...moving.filter(m=>!m.revive&&m.from!==m.to).map(m=>m.id),...Object.entries(ids).filter(([s,id])=>g.ids[s]!==id).map(([,id])=>id)]);
  // Artillery is a typed inert blocker that fires at a moved enemy pawn before royal validation.
  for(const m of moving)if(pos[m.final]?.type==='p'&&ids[m.final]===m.id&&pos[m.final].color===c){
   const turret=SQ.find(s=>pos[s]?.color!==c&&fx[ids[s]]?.token==='turret'&&(s[0]===m.final[0]||s[1]===m.final[1])&&cheb(s,m.final)<=3&&rayClear(v,pos,s,m.final,pos[s].color,terrain));
   if(turret){remove(m.final);remove(turret);}
  }
  const enemy=other(c);
  if(desc.power&&g.frames[c]==='nyx')for(const m of moving)if(m.p.color!==c&&!royal(m.p)&&m.from!==m.final){const s=Object.keys(ids).find(t=>ids[t]===m.id);if(s)fx[m.id]={...fx[m.id],silence:Math.max(fx[m.id]?.silence||0,g.turns[m.p.color]+1)};}
  if(desc.kind==='normal'&&g.frames[c]==='hildryn'&&!team[c].frontierShield)for(const m of moving)if(['n','b'].includes(pieceKind(g,m.from,m.p))&&!enemyHalf(m.from,c)&&enemyHalf(m.final,c)&&ids[m.final]===m.id){team[c].frontierShield=true;fx[m.id]={...fx[m.id],shield:true,shieldUntil:g.ply+6};break;}
  // Hémorragie is sampled at enemy turn start and resolves only if that piece did not move.
  if(g.frames[enemy]==='ash')for(const [s,id] of Object.entries(ids)){const p=pos[s],f=fx[id];if(p?.color===c&&f?.ashThreatTurn===g.turns[c]){delete f.ashThreatTurn;if(!moved.has(id))f.silence=Math.max(f.silence||0,g.turns[c]+2);}}
  if(desc.kind==='smite')for(const m of moving){const s=Object.keys(ids).find(s=>ids[s]===m.id);if(!s)continue;for(const [t,p] of Object.entries(pos))if(p.color!==c&&p.type==='p'&&man(s,t)===1)fx[ids[t]]={...fx[ids[t]],silence:Math.max(fx[ids[t]]?.silence||0,g.turns[p.color]+1)};}
  // Reap marks trigger once on a nonroyal enemy's final arrival.
  for(const m of moving){const s=Object.keys(ids).find(s=>ids[s]===m.id),p=pos[s],t=terrain[s];if(p?.color===c&&!royal(p)&&t?.kind==='reap'&&t.owner!==c){fx[m.id]={...fx[m.id],silence:Math.max(fx[m.id]?.silence||0,g.turns[c]+2)};delete terrain[s];}}
  // Identity-based counters reset for all movement, including forced motion.
  for(const id of moved){const f=fx[id];if(f){delete f.ashThreatTurn;delete f.stillTurns;delete f.stripVitality;delete f.stripLoki;delete f.stripLight;delete f.stripPrism;delete f.stripBelly;delete f.stripDecree;delete f.stripWeaver;delete f.stripJade;}}
  if(['w','b'].some(side=>g.frames[side]==='dante'))for(const [s,p] of Object.entries(pos))if(p.color===c&&!royal(p)&&!tokenAt(v,s)&&!moved.has(ids[s])){const f=fx[ids[s]]||{};fx[ids[s]]={...f,stillTurns:Math.min(2,(f.stillTurns||0)+1)};}
  if(g.frames[enemy]==='yareli')for(const m of moving){const s=Object.keys(ids).find(t=>ids[t]===m.id);if(s&&pos[s]?.color===c&&!royal(pos[s])&&SQ.some(t=>pos[t]?.color===enemy&&fx[ids[t]]?.aqualames>g.ply&&man(t,s)===1))fx[m.id]={...fx[m.id],silence:Math.max(fx[m.id]?.silence||0,g.turns[c]+2)};}
  if(team[enemy].solarUntil===g.turns[enemy]&&team[enemy].solarFile){for(const [s,p] of Object.entries(pos))if(p.color===c&&!royal(p)&&!tokenAt(v,s)&&s[0]===team[enemy].solarFile)freeze.push({id:ids[s],color:c,until:g.turns[c]+2});delete team[enemy].solarFile;delete team[enemy].solarUntil;}
  if(team[enemy].peaceUntil===g.turns[enemy]&&team[enemy].peaceId){
   const chosen=Object.keys(ids).find(s=>ids[s]===team[enemy].peaceId);
   if(chosen)for(const m of moving)if(pos[m.final]?.color===c&&!royal(pos[m.final])&&ids[m.final]===m.id&&attacked(v,pos,m.final,enemy,terrain,chosen))freeze.push({id:m.id,color:c,until:g.turns[c]+2});
   delete team[enemy].peaceId;delete team[enemy].peaceUntil;
  }
  if(g.frames[c]==='mesa')for(const [s,p] of Object.entries(pos))if(p.color===c&&p.type==='b')fx[ids[s]]={...fx[ids[s]],mesaMoved:moved.has(ids[s])};
  if(desc.kind==='normal'&&!captures.length)for(const id of moved)if(fx[id]?.ballistic)delete fx[id].ballistic;
  for(const id of moved)if(fx[id]?.spores)fx[id].idle=0;
  for(const [s,p] of Object.entries(pos)){const id=ids[s],f=fx[id];if(p.color!==c||!f?.spores||incoming.has(id))continue;
    if(moved.has(id)){f.idle=0;continue;}f.idle=(f.idle||0)+1;
    if(f.idle>=1){f.idle=0;const t=Object.keys(pos).sort().find(t=>adjacent(s,t)&&pos[t].color===c&&!royal(pos[t])&&!tokenAt(v,t)&&(fx[ids[t]]?.spores||0)<2);if(t){infect(ids[t],f.sporeOwner);incoming.add(ids[t]);}}
  }
 }
 for(const m of moving){const s=Object.keys(ids).find(t=>ids[t]===m.id),p=pos[s],tile=terrain[s];if(p&&webStops(v,terrain,s,p,s)){threadHits.push({id:m.id,color:p.color,mode:'barrage'});delete terrain[s];}if(p&&!royal(p)&&tile?.kind==='thread'&&tile.owner!==p.color){threadHits.push({id:m.id,color:p.color,mode:tile.mode});for(const [t,u] of Object.entries(terrain))if(u.kind==='thread'&&u.group===tile.group)delete terrain[t];}}
 for(const hit of threadHits){if(!Object.values(ids).includes(hit.id))continue;const until=g.turns[hit.color]+(hit.color===c?2:1);if(hit.mode==='slow')fx[hit.id]={...fx[hit.id],silence:Math.max(fx[hit.id]?.silence||0,until)};else freeze.push({id:hit.id,color:hit.color,until});}
 if(desc.koumeiRoll){if(desc.challenge)team[c].challenge={...desc.challenge};if(desc.grantNow){decreeAward=grantDecree(team[c],desc.koumeiRoll.rewardSeed);if(desc.challenge)delete team[c].challenge;}}
 if(bonus)for(const [s,id] of Object.entries(ids))if(g.ids[s]!==id&&fx[id]){delete fx[id].ashThreatTurn;delete fx[id].stillTurns;}
 wave11AfterMoves({g,desc,pos,ids,fx,team,terrain,c,moving,captures,freeze});
 // Renewal purges only after a normal action actually lands on allied Hallowed Ground.
 if(desc.kind==='normal'&&g.frames[c]==='oberon')for(const m of moving){const s=Object.keys(ids).find(s=>ids[s]===m.id);if(!s||!blessedAt(g,s,c,terrain))continue;const f=fx[m.id]||{};for(const k of ['silence','defySilenceAt','slow','darkVerse','noAdvanceUntil','spores','sporeOwner','idle','mark','markOwner','ashThreatTurn','vampire','vampireOwner','curseId','curseOwner','curseUntil','rift','riftOwner','riftGroup','petrified'])delete f[k];fx[m.id]=f;desc.purgeIds=[...(desc.purgeIds||[]),m.id];}
 for(const [s,id] of Object.entries(ids)){const f=fx[id];if(f?.furyUntil>g.ply||heavyImmune(g,pos[s])&&f)delete f.silence;}
 if(desc.kind==='normal'&&g.frames[c]==='nezha'&&desc.ep&&desc.ep!=='-'&&moving.length===1&&moving[0].p.type==='p'&&moving[0].to===desc.to&&!terrain[desc.ep])terrain[desc.ep]={kind:'fire',owner:c,until:g.ply+2};
 function returnBalloons(records,phase,tiles,explicit){
  const landed=[];
  const expired=e=>e.type==='balloon'&&(e.fx.expires&&e.fx.expires<=phase.ply||e.fx.shadow&&e.fx.shadow<=phase.ply);
  const candidatesFor=entry=>{const {p,square}=entry;const dir=s=>{const [x,y]=delta(square,s);return [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]].findIndex(([u,v])=>u===Math.sign(x)&&v===Math.sign(y));};return [square,...SQ.filter(s=>s!==square&&(entry.type==='belly'&&p.type!=='p'||!['1','8'].includes(s[1]))).sort((a,b)=>cheb(a,square)-cheb(b,square)||dir(a)-dir(b)||a.localeCompare(b))];};
  const canReturn=(entry,t,board,view)=>empty(board,t)&&(!blocks(view,t,entry.p.color,tiles)||tiles[t]?.kind==='fire'&&entry.fx.special==='demon')&&!noStop(view,t,entry.p.color,tiles)&&allowedLanding(entry.p,t)&&!pawnStop(view,t,entry.p);
  // Sort just the Balloons; keep the Ventre's relative processing order.
  const balloons=records.filter(e=>e.type==='balloon').sort((a,b)=>a.square.localeCompare(b.square)||a.id.localeCompare(b.id)),groups=new Map(),groupDone=new Map();
  for(const e of balloons)if(!expired(e))groups.set(e.owner,[...(groups.get(e.owner)||[]),e]);
  let nextBalloon=0;records=records.map(e=>e.type==='balloon'?balloons[nextBalloon++]:e);
  // A pair launched together can return together. No temporary intermediate
  // check may veto the group when its final position is safe.
  const returnBalloonGroup=pair=>{
   if(pair?.length!==2)return false;
   const trialPos={...pos},trialIds={...ids},trialFx={...fx},trialOffboard={...offboard},trial={...phase,ids:trialIds,fx:trialFx,offboard:trialOffboard};
   for(const e of pair)delete trialOffboard[e.id];
   const restored=pair.map(e=>thaw(e,trial,true));
   const tryPair=(a,b)=>{
    if(a===b)return false;
    const squares=[a,b];for(const [i,e] of pair.entries()){const t=squares[i];trialPos[t]=e.p;trialIds[t]=e.id;trialFx[e.id]=restored[i];}
    // Only the voluntary bonus must protect both kings. At expiry the next
    // player may legitimately begin in check; protect the previous mover.
    const safe=!kingInCheck(trial,trialPos,c,tiles)&&(!explicit||!kingInCheck(trial,trialPos,other(c),tiles));
    if(safe){for(const [i,e] of pair.entries()){const t=squares[i];delete offboard[e.id];pos[t]=e.p;ids[t]=e.id;fx[e.id]=restored[i];affected.push(t);landed.push({returned:t,owner:e.owner});reset=true;}return true;}
    for(const [i,e] of pair.entries()){const t=squares[i];delete trialPos[t];delete trialIds[t];delete trialFx[e.id];}return false;
   };
   const [a,b]=pair.map(e=>e.square);
   if(canReturn(pair[0],a,trialPos,trial)&&canReturn(pair[1],b,trialPos,trial)&&tryPair(a,b))return true;if(explicit)return false;
   // Automatic fallback searches at most 64² physical pairs, by minimum
   // summed Chebyshev distance then stable origin and direction preference.
   // Buckets avoid rescanning pairs and terminate immediately at first safe
   // placement (or if either member has no physical candidate).
   const buckets=pair.map(e=>{const out=Array.from({length:8},()=>[]);for(const t of candidatesFor(e))if(canReturn(e,t,trialPos,trial))out[cheb(t,e.square)].push(t);return out;});
   if(buckets.some(bs=>bs.every(xs=>!xs.length)))return false;
   for(let total=1;total<=14;total++)for(let d=0;d<8;d++){const second=total-d;if(second<0||second>7)continue;for(const x of buckets[0][d])for(const y of buckets[1][second])if(tryPair(x,y))return true;}
   return false;
  };
  for(const entry of records){const {id,p,square}=entry;
   if(entry.type==='balloon'){
    if(expired(entry)){delete offboard[id];continue;}
    if(!groupDone.has(entry.owner))groupDone.set(entry.owner,returnBalloonGroup(groups.get(entry.owner)));
    if(groupDone.get(entry.owner))continue;
   }
   delete offboard[id];const candidates=candidatesFor(entry);let returned=null;
   for(const t of candidates){if(!empty(pos,t)||blocks(phase,t,p.color,tiles)&&!(tiles[t]?.kind==='fire'&&entry.fx.special==='demon')||noStop(phase,t,p.color,tiles)||!allowedLanding(p,t)||pawnStop(phase,t,p))continue;const priorFreeze=freeze.length;pos[t]=p;ids[t]=id;fx[id]=thaw(entry,phase,t!==square||entry.type!=='belly');if(!kingInCheck(phase,pos,c,tiles)&&(!explicit||!kingInCheck(phase,pos,other(c),tiles))){returned=t;affected.push(t);reset=true;break;}delete pos[t];delete ids[t];delete fx[id];freeze.length=priorFreeze;if(t===square&&!before[t]&&(explicit||entry.type==='belly'))break;}
   if(!returned){offboard[id]={...entry,until:explicit?entry.until:phase.ply+1};if(explicit)return false;continue;}
   if(entry.type!=='belly')landed.push({returned,owner:entry.owner});
  }for(const entry of landed)for(const [s,q] of Object.entries(pos))if(q.color!==entry.owner&&!royal(q)&&man(s,entry.returned)===1){const target=ids[s];freeze.push({id:target,color:q.color,until:phase.turns[q.color]+1});fx[target]={...fx[target],ink:phase.ply+4,inkOwner:entry.owner};}return true;
 }
 if(desc.releaseBalloons&&!returnBalloons(Object.values(offboard).filter(x=>x.owner===c),{...v,offboard,ply:g.ply,turns:g.turns},terrain,true))return null;
 const nextPly=g.ply+(bonus?0:1),nextTurns={...g.turns};if(!bonus)nextTurns[c]++;
 const flooding=g.frames.w==='hydroid'||g.frames.b==='hydroid';
 if(flooding)floodArrivals({...g,ids,fx,team,terrain,offboard},pos,terrain,g.ids,nextTurns);
 const beforeReturns=flooding&&!bonus?{...ids}:null;
 // Check the acting king before terrain and temporary states expire, then simulate expiration and delayed events.
 v={...g,ids,fx,team,corrosion,offboard};
 if(kingInCheck(v,pos,c,terrain)||bonus&&kingInCheck(v,pos,other(c),terrain))return null;
 if(!bonus){
  for(const f of Object.values(fx)){expireShield(f,nextPly);if(Number.isFinite(f.defySilenceAt)&&f.defySilenceAt<nextPly)delete f.defySilenceAt;}
  for(const [s,t] of Object.entries(terrain))if(t.kind==='photon'&&t.until<=nextPly&&pos[s]?.type==='p'&&pos[s].color!==t.owner){const trial={...pos};delete trial[s];if(!kingInCheck(v,trial,c,terrain))remove(s);}
  // Expiration is an automatic phase, never a way to leave the previous mover's king in check.
  // Scheduled owner-start removal that would expose the non-active king is delayed one ply.
  const due=Object.entries(terrain).filter(([,t])=>t.until!==null&&t.until<=nextPly&&t.owner===other(c)&&!['photon','orb'].includes(t.kind));
  const kept=activeTerrain(terrain,nextPly);
  const phase={...v,ply:nextPly,turns:nextTurns};
  const dueRifts=new Set();for(const [id,f] of Object.entries(fx))if(f.rift&&f.rift<=nextPly){dueRifts.add(id);f.rift=nextPly+1;}
  for(const [s,t] of due)kept[s]=t;
  const groups=new Map();
  for(const [s,t] of due){const k=t.kind+':'+t.owner+':'+t.until+':'+(t.group||'');if(!groups.has(k))groups.set(k,[]);groups.get(k).push([s,t]);}
  for(const group of groups.values()){
    const trial={...kept};for(const [s] of group)delete trial[s];
    if(kingInCheck(phase,pos,c,trial)){for(const [s,t] of group)terrain[s]=kept[s]={...t,until:nextPly+1};}
    else for(const [s] of group)delete kept[s];
  }
  // A single Cataclysm restores its attackers and blockers atomically.
  const exits=new Map();
  for(const id of [...dueRifts].sort()){
    const key=fx[id].riftGroup?'zone:'+fx[id].riftGroup:'piece:'+id;
    if(!exits.has(key))exits.set(key,[]);
    exits.get(key).push(id);
  }
  for(const batch of exits.values()){
    const owner=fx[batch[0]].riftOwner||pos[Object.keys(ids).find(s=>ids[s]===batch[0])]?.color;
    for(const id of batch)delete fx[id].rift;
    if(owner===other(c)&&kingInCheck(phase,pos,c,kept)){
      for(const id of batch)fx[id].rift=nextPly+1;
    }else for(const id of batch){delete fx[id].riftOwner;delete fx[id].riftGroup;}
  }
  for(const [s,id] of Object.entries(ids)){
    const f=fx[id];if(!f)continue;
    const timer=f.expires&&f.expires<=nextPly?'expires':f.shadow&&f.shadow<=nextPly?'shadow':null;
    if(timer){const trial={...pos};delete trial[s];if(pos[s].color===other(c)&&kingInCheck(phase,trial,c,kept))f[timer]=nextPly+1;else remove(s);}
  }
 }
 const next=activeTerrain(terrain,nextPly);corrosion=activeTerrain(corrosion,nextPly);
 if(!bonus){const broken=Object.entries(g.terrain).filter(([s,t])=>t.kind==='glass'&&next[s]?.kind!=='glass').map(([s,t])=>[s,t.owner]);for(const s of desc.glassBroken||[])if(!broken.some(([t,o])=>t===s&&o===c))broken.push([s,c]);for(const [s,owner] of broken)for(const [t,p] of Object.entries(pos))if(p.color!==owner&&!royal(p)&&man(s,t)===1){const id=ids[t];fx[id]={...fx[id],silence:Math.max(fx[id]?.silence||0,nextTurns[p.color]+1)};}}
 for(const [s,id] of Object.entries(ids)){const f=fx[id];if(f&&(f.furyUntil>g.ply||heavyImmune(g,pos[s])))delete f.silence;}
 const vv={...g,ids,fx,team,corrosion,offboard,ply:nextPly,turns:nextTurns};
 if(!bonus){returnBalloons(Object.values(offboard).filter(x=>x.until<=nextPly),vv,next,false);const anvils=Object.entries(g.terrain).filter(([s,t])=>t.kind==='anvil'&&next[s]?.kind!=='anvil');for(const [s,t] of anvils){const target=[[0,1],[0,-1],[1,0],[-1,0]].map(([x,y])=>at(s,x,y)).find(t2=>pos[t2]?.color!==t.owner&&pos[t2]?.type==='p');if(target){const id=ids[target],p=pos[target];freeze.push({id,color:p.color,until:nextTurns[p.color]+1});fx[id]={...fx[id],ink:nextPly+4,inkOwner:t.owner};}}}
 for(const side of ['w','b'])if(g.frames[side]==='siriusorion'){const present=Object.keys(ids).filter(s=>pos[s]?.color===side&&fx[ids[s]]?.brother).map(s=>fx[ids[s]].brother);if(present.length&&!present.includes(team[side].activeBrother))team[side].activeBrother=present[0];}
 if(!bonus){
  // At owner's start, a timed geometry transition cannot check the previous mover before their opponent acts.
  for(const [s,id] of Object.entries(ids)){const f=fx[id];if(!f)continue;for(const key of ['gloom','lantern','razor'])if(f[key]===nextPly&&kingInCheck(vv,pos,c,next))f[key]=nextPly+1;}
  const nextColor=other(c);if(g.frames[c]==='ash')for(const [s,p] of Object.entries(pos))if(p.color===nextColor&&!royal(p)&&!tokenAt(vv,s)){const f=fx[ids[s]]||{};if(ashThreatens(vv,pos,s,c,next))f.ashThreatTurn=nextTurns[nextColor];else delete f.ashThreatTurn;fx[ids[s]]=f;}
 }

 if(!bonus){const nextColor=other(c);for(const [s,p] of Object.entries(pos))if(p.color===nextColor){const id=ids[s],tile=next[s];if(tile?.kind==='reservoir'&&tile.owner===nextColor&&tile.mode==='haste')fx[id]={...fx[id],hasteAt:nextTurns[nextColor]};else if(fx[id])delete fx[id].hasteAt;}for(const [s,id] of Object.entries(ids)){const f=fx[id],p=pos[s];if(!f)continue;if(f.anchorUntil!==undefined&&f.anchorUntil<=nextTurns[p.color]){delete f.anchor;delete f.anchorUntil;}if(f.willoAt!==undefined&&f.willoAt<nextTurns[p.color]){delete f.willoAt;delete f.willoDest;}}}
 if(!bonus){
   const o=c,pending=team[o].venariPending;
   if(pending!==undefined&&nextTurns[o]>=pending){
     const king=Object.keys(pos).find(s=>royal(pos[s])&&pos[s].color===o);
     for(const s of SQ.filter(s=>adjacent(s,king)&&!pos[s]&&!blocks(vv,s,o,next)&&!noStop(vv,s,o,next)&&cageAllows(vv,king,s,o,next))){
       const id=o+':venari-return';pos[s]={type:'n',color:o};ids[s]=id;fx[id]={venari:true};
       if(!kingInCheck(vv,pos,c,next)){delete team[o].venariPending;affected.push(s);reset=true;break;}
       delete pos[s];delete ids[s];delete fx[id];
     }
   }
 }
 if(!bonus&&g.frames[c]==='brysko'&&team[c].laikaPending>0&&nextTurns[c]>=team[c].laikaPending&&!Object.entries(pos).some(([s,p])=>p.color===c&&fx[ids[s]]?.special==='laika')&&!Object.values(offboard).some(x=>x.p.color===c&&x.fx.special==='laika')){const anchors=SQ.filter(s=>pos[s]?.color===c&&['r','q','k'].includes(pieceKind(vv,s,pos[s]))),opKing=SQ.find(s=>royal(pos[s])&&pos[s].color===other(c));for(const s of SQ.filter(t=>anchors.some(a=>adjacent(a,t))&&empty(pos,t)&&!blocks(vv,t,c,next)&&!noStop(vv,t,c,next))){const id=team[c].laikaId||c+':laika-return';pos[s]={type:'n',color:c};ids[s]=id;fx[id]={special:'laika'};if(!kingInCheck(vv,pos,c,next)&&!attacked(vv,pos,opKing,c,next,s)){delete team[c].laikaPending;recalledIds.push(id);affected.push(s);reset=true;break;}delete pos[s];delete ids[s];delete fx[id];}}
 if(!bonus){const side=other(c);for(const [s,p] of Object.entries(pos))if(p.color===side&&p.type==='p'&&SQ.some(t=>pos[t]?.color===c&&fx[ids[t]]?.token==='oversphere'&&man(t,s)===1))fx[ids[s]]={...fx[ids[s]],silence:Math.max(fx[ids[s]]?.silence||0,nextTurns[side]+1)};}
 if(beforeReturns)floodArrivals({...vv,terrain:next},pos,next,beforeReturns,nextTurns);
 if(!bonus)wave11Start(vv,pos,next,c);
 if(kingInCheck(vv,pos,c,next))return null;
 // A lost/stored piece never regains Immolation on return or resurrection. Gains use committed occupancy, not traversed squares.
 for(const side of ['w','b'])if(team[side].immolationId&&!Object.entries(pos).some(([s,p])=>p.color===side&&!royal(p)&&ids[s]===team[side].immolationId))delete team[side].immolationId;
 const flameGain=!bonus&&g.frames[c]==='ember'?Object.entries(pos).filter(([s])=>next[s]?.kind==='fire'&&next[s].owner===c).length+(team[c].immolationId?1:0):0;
 if(!bonus&&g.frames[c]==='koumei'&&team[c].challenge){const ch=team[c].challenge;if(desc.kind==='normal'&&ch.until>g.turns[c]&&challengeSatisfied(ch.id,moving,c,captures,kingInCheck(vv,pos,other(c),next))){decreeAward=grantDecree(team[c],ch.rewardSeed);delete team[c].challenge;}else if(ch.until<=nextTurns[c])delete team[c].challenge;}
 try{const ch=new Chess(fenFor(g,pos,ids,affected,reset,ep,bonus));return {...desc,ch,ids,captures,terrain,next,land,moves:moving,fx,team,corrosion,freeze,profane,shieldHit,captureResolution,energyRefund,kullervoCD,dantePages,sonarCD,lavosCD,garudaCD,inkRefund,cyteCD,cathodeRefund,chromaReset,bryskoReset,sulfurCD,recalledIds,wave11State,offboard,storedIds,decreeAward,flameGain};}catch{return null;}
}
function normalAction(g,m){
 const pos=map(g.chess),p=pos[m.from],c=g.chess.turn(),d=c==='w'?1:-1;let transfers=[{from:m.from,to:m.to,path:m.path}],captures=[],ep='-',castle=false;
 if(m.flags.includes('e'))captures.push(at(m.to,0,-d));else if(pos[m.to])captures.push(m.to);
 if(m.flags.includes('b')&&m.from[1]===(c==='w'?'2':'7')&&!fxAt(g,m.from).hasMoved)ep=at(m.from,0,d);
 if(m.flags.includes('k')||m.flags.includes('q')){castle=true;const east=m.flags.includes('k'),rank=m.from[1];transfers.push({from:(east?'h':'a')+rank,to:(east?'f':'d')+rank});}
 return makeAction(g,{kind:'normal',from:m.from,to:m.to,transfers,captures,castle,ep,promotion:m.promotion,teleport:!!m.teleport,jumpPath:!!m.jumpPath,springRebound:m.springRebound});
}
export function normalMoves(g,from){

 const raw=terrainPseudoMoves(g,from,s=>stunned(g,s)),out=[];for(const m of [...raw])if(g.terrain[m.to]?.kind==='spring'&&g.terrain[m.to].owner===g.chess.turn()&&!['k','q'].includes(m.flags))for(const n of [1,2])raw.push({...m,springRebound:n});const sanFor=(a,promotion)=>a.from+'→'+a.to+(promotion?'='+promotion.toUpperCase():'');
 for(const a of raw){
  // If a pawn could land on its last rank, including by slipping, try promotions; otherwise one ordinary action.
  const p=g.chess.get(a.from);
  if(p.type==='p'){
   const queen=normalAction(g,{...a,promotion:'q'});
   if(!queen)continue;
   // A bounced capture reports the requested target as land, although its occupant never moved.
   // Only the moving pawn's identity may receive a promotion or a Nidus mutation choice.
   const pawnArrived=queen.ids[queen.land]===g.ids[a.from];
   if(pawnArrived&&g.frames[p.color]==='nidus'&&queen.land[1]===(p.color==='w'?'6':'3')){for(const promotion of ['n','p']){const action=normalAction(g,{...a,promotion});if(action)out.push({...a,promotion,action,san:a.from+'→'+a.to+(promotion==='n'?'=N':'')});}}
   else if(pawnArrived&&queen.ch.get(queen.land)?.type==='q'){
     for(const promotion of ['q','r','b','n']){const action=promotion==='q'?queen:normalAction(g,{...a,promotion});if(action)out.push({...a,promotion,action,san:a.from+'→'+a.to+'='+promotion.toUpperCase()});}
   }else out.push({...a,action:queen,san:a.from+'→'+a.to});
  }else{const action=normalAction(g,a);if(action)out.push({...a,action,san:a.from+'→'+a.to});}
 }
 const unique=new Map();for(const m of out){if(m.springRebound){if(m.action.land===m.to)continue;m.springEntry=m.to;m.to=m.action.land;m.san=m.from+'→'+m.to+' · rebond';}const key=m.from+':'+m.to+':'+(m.promotion||'');const prior=unique.get(key),score=x=>(x.action.land!==x.to?100:0)+(x.path?.length||1);if(!prior||score(m)<score(prior))unique.set(key,m);}return [...unique.values()];
}
function oldSpell(g,id,from,to,pos){
 if(from===to||!SQ.includes(from)||!SQ.includes(to))return null;
 let c=g.chess.turn(),p=pos[from],q=pos[to];if(!p||royal(p)||royal(q))return null;
 const mine=p.color===c,theirs=!mine,d=man(from,to),[dx,dy]=delta(from,to);
 if(mine&&stunned(g,from)||q?.color===c&&stunned(g,to))return null;
 const open=(s,color=p.color)=>empty(pos,s)&&!blocks(g,s,color);
 let kind,stun=null,freeze=[];
 switch(id){
  case 'pull': if(theirs&&p.type==='p'&&open(to)&&dx===0&&dy===(c==='w'?-2:2)&&open(at(from,0,Math.sign(dy))))kind='move';break;
  case 'polarize': if(mine&&q?.color===c&&d===1&&!blocks(g,to,p.color)&&!blocks(g,from,q.color))kind='swap';break;
  case 'crush': if(theirs&&q?.color===other(c)&&d===1&&!blocks(g,to,p.color)&&!blocks(g,from,q.color)&&Math.min(minDist(pos,from,c),minDist(pos,to,c))<=3)kind='swap';break;
  case 'speed':{const step=at(from,0,c==='w'?1:-1);if(mine&&p.type==='p'&&!pinnedPawn(g,pos,from)&&!(fxAt(g,from).noAdvanceUntil>g.turns[c])&&open(to)&&open(step)&&adjacent(step,to))kind='move';break;}
  case 'shield': if(mine&&p.type==='r'&&open(to)&&Math.abs(dx)===1&&Math.abs(dy)===1)kind='move';break;
  case 'discharge': if(mine&&open(to)&&d===2&&(dx===0||dy===0)&&!blocks(g,at(from,Math.sign(dx),Math.sign(dy)),c))kind='move';break;
  case 'dash': if(mine&&p.type==='p'&&open(to)&&dx===0&&dy===(c==='w'?3:-3)&&open(at(from,0,Math.sign(dy)))&&open(at(from,0,2*Math.sign(dy))))kind='move';break;
  case 'blind': if(mine&&q?.color===other(c)&&Math.max(Math.abs(dx),Math.abs(dy))<=2) {kind='stun';freeze=[{id:g.ids[to],color:q.color,until:g.turns[q.color]+1}];}break;
  case 'blade': if(mine&&q?.color===other(c)&&pieceKind(g,to,q)!=='q'&&captureAllowed(g,pos,from,to)&&Math.max(Math.abs(dx),Math.abs(dy))<=2&&rayClear(g,pos,from,to,c))kind='remote';break;
 }
 if(!kind)return null;
 let transfers=[],captures=[];
 if(kind==='move'){if(!allowedLanding(p,to))return null;transfers=[{from,to,...(id==='speed'?{path:[at(from,0,c==='w'?1:-1),to]}:{})}];}
 else if(kind==='swap'){if(!allowedLanding(p,to)||!allowedLanding(q,from))return null;transfers=[{from,to},{from:to,to:from}];}
 else if(kind==='remote')captures=[to];
 return makeAction(g,{kind,from,to,power:true,transfers,captures,stun,freeze});
}
function singleSpell(g,id,s,pos,bonus){
 if(!SQ.includes(s))return null;
 const c=g.chess.turn(),p=pos[s],d=c==='w'?1:-1,desc={from:s,to:s,kind:id,power:true,bonus};
 const clear=t=>empty(pos,t)&&!g.terrain[t];
 if(id==='fireball'||id==='freeze'){
    if(!clear(s))return null;desc.terrain={[s]:{kind:id==='fireball'?'fire':'ice',owner:c,until:g.ply+4}};
 }else if(id==='globe'){
    if(p?.type!=='p'||p.color!==c||stunned(g,s))return null;
    const squares=[at(s,-1,d),at(s,0,d),at(s,1,d)];if(!squares.every(clear))return null;
    desc.terrain=Object.fromEntries(squares.map(t=>[t,{kind:'wall',owner:c,until:g.ply+4}]));
 }else if(id==='immolate'){
    if(!p||p.color!==c||royal(p)||immolationActive(g,s,p))return null;desc.team=[{color:c,immolationId:g.ids[s]}];
 }else if(id==='avalanche'){
    if(!p||royal(p)||p.color!==c||stunned(g,s))return null;desc.freeze=Object.entries(pos).filter(([t,p])=>adjacent(s,t)&&!royal(p)).map(([t,p])=>({id:g.ids[t],color:p.color,until:g.turns[p.color]+(p.color===c?1:0)+1}));
    if(!desc.freeze.length)return null;
 }
 return makeAction(g,desc);
}
export function spellActions(g,id,from,rollOverride){
 const sp=spellOf(g,id);if(!sp||!spellUnlocked(g,id)||g.team[g.chess.turn()].abilitiesDisabled>g.turns[g.chess.turn()])return [];
 const s=info(g,sp);if(!s.bonus&&(s.wait||(!s.remaining&&!s.free)))return [];
 const pos=map(g.chess),out=[],c=g.chess.turn();
 if(WAVE11[g.frames[c]]&&id!=='orbmove')return wave11Actions(g,id,from,pos,makeAction);
 if(WAVE10[g.frames[c]]&&id!=='orbmove')return wave10Actions(g,id,from,pos,makeAction);
 if(WAVE9[g.frames[c]]&&id!=='orbmove')return wave9Actions(g,id,from,pos,makeAction);
 if(WAVE8[g.frames[c]]&&id!=='orbmove')return wave8Actions(g,id,from,pos,makeAction,rollOverride);
 if(WAVE7[g.frames[c]]&&id!=='orbmove')return wave7Actions(g,id,from,pos,makeAction);
 if(WAVE6[g.frames[c]]&&id!=='orbmove')return wave6Actions(g,id,from,pos,makeAction);
 if(WAVE5[g.frames[c]]&&id!=='orbmove')return wave5Actions(g,id,from,pos,makeAction);
 if(WAVE4[g.frames[c]]&&id!=='orbmove')return wave4Actions(g,id,from,pos,makeAction);
 if(WAVE3[g.frames[c]]&&id!=='orbmove')return wave3Actions(g,id,from,pos,makeAction);
 if(WAVE2[g.frames[c]]||id==='orbmove')return waveActions({...g,check:isCheck(g)},id,from,pos,makeAction);
 if(ONE.has(id)){
    for(const f of from?[from]:SQ){const a=singleSpell(g,id,f,pos,s.bonus);if(a)out.push(a);}
 }else if(id==='inferno'){
    for(const p of g.grave[c])if((!from||from==='grave:'+p.id)&&RES_COST[p.type]&&g.flames[c]>=RES_COST[p.type]){
       for(const t of SQ)if(!pos[t]&&!blocks(g,t,c)&&!slippery(g,t,c)&&(p.type==='p'?(t[1]===(c==='w'?'2':'7')):(c==='w'?['1','2']:['7','8']).includes(t[1]))){
          const a=makeAction(g,{kind:'inferno',from:'grave:'+p.id,to:t,power:true,revive:p,transfers:[{from:'grave:'+p.id,to:t,p,id:p.id,revive:true}]});if(a)out.push(a);
       }
    }
 }else for(const f of from?[from]:Object.keys(pos))for(const t of SQ){const a=oldSpell(g,id,f,t,pos);if(a)out.push(a);}
 return out;
}
// Retained V1 candidate for offline forensic replay only. V2 network profile
// uses the acting seat's engaged roll, preserving its actual legal defences.
// Return anchors, never hypothetical descriptors or the actual future roll.
export function legalSpellAnchors(g,id,from){
 const cases=Object.hasOwn(g,'privateRollsV1')&&g.frames[g.chess.turn()]==='koumei'?blindRollCases(id):[];
 const anchors=roll=>spellActions(g,id,from,roll).map(a=>({from:a.from,to:a.to}));
 let allowed=anchors(cases[0]);
 for(const roll of cases.slice(1)){if(!allowed.length)break;const matching=new Set(anchors(roll).map(a=>JSON.stringify([a.from,a.to])));allowed=allowed.filter(a=>matching.has(JSON.stringify([a.from,a.to])));}
 return allowed;
}
// Normalize only the repetition key, never the playable FEN. When a free
// action can still change this turn's options, keep the nominal right: Chroma
// can step into an en-passant capture that is impossible before the bonus.
function repetitionEp(g,ep){
 if(ep==='-')return ep;
 if(availableSpells(g).some(sp=>{const s=info(g,sp);return s?.bonus&&!s.disabled&&!s.lockedShop;}))return ep;
 const c=g.chess.turn(),d=c==='w'?1:-1;
 // Inverse movement matches terrainPseudoMoves, including Zephyr's seam.
 // Simulate only the two possible pawn origins, without calling outcome/record.
 for(const x of [-1,1]){
  const from=moveAt(g,ep,x,-d,c),p=from&&g.chess.get(from);
  if(p?.type==='p'&&p.color===c&&normalMoves(g,from).some(m=>m.flags.includes('e')))return ep;
 }
 return '-';
}
// A spent charge can still have a meaningful cooldown when a passive/power refunds
// it or permits free use. Keep those clocks (including Fireball, conservatively).
const REPEAT_RELEVANT_EMPTY_SLOTS=new Set(['well','lightverse','darkverse','sketch','coil','condemn','ophidian','fan','artillery','fireball']);
function positionKey(g){
 const fen=g.chess.fen({forceEnpassantSquare:true}).split(' ').slice(0,4);
 fen[3]=repetitionEp(g,fen[3]);const state=fen.join(' ');
 const powers=['w','b'].flatMap(c=>FRAMES[g.frames[c]].spells.map(sp=>{if(!spellUnlocked(g,sp.id,c))return 'locked';const s=g.slots[c][sp.id],early=(sp.id==='sulfur'&&g.team[c].sulfur>=3||sp.id==='hakchum'&&g.team[c].ice>=3||sp.id==='templeSolo'&&g.team[c].lizzie>=3)?9:Infinity;return s.remaining+':'+(s.remaining===0&&!REPEAT_RELEVANT_EMPTY_SLOTS.has(sp.id)?0:Math.max(0,Math.min(s.readyAt,early)-g.turns[c]));})).join(',');
 const tiles=Object.entries(g.terrain).sort().map(([s,t])=>[s,t.kind,t.owner,t.until===null?null:t.until-g.ply,t.exit||null,t.ready===undefined?null:t.ready-g.turns[t.owner],t.mode||null,t.placed??null,t.group||null]);
 const timers=['silence','slow','parade','rift','mark','shadow','expires','trap','eclipse','petrified','shieldUntil','defy','defySilenceAt','kinetic','omamori','riposte','ink','nyxRange','talons','frontGuard','pillageHeavy','aegisUntil','thrall','stripBlessing','stripNight','stoneStripped','sonar','splinter','elude','smoke','wellGuard','furyUntil','noAdvanceUntil','ashThreatTurn','vampire','gloom','guard','triumph','darkVerse','lantern','razor','razorGuardUntil','curseUntil','anchorUntil','willoAt','hasteAt','thornAt','cyteMark','ammoUntil','dynarGuard','cathodeUntil','chromaEffigy','aqualames','sulfurMark','givre','laikaLinkUntil','stripAdapt','radiationUntil','crystalUntil','crystallizedUntil','specialistAt','floodSlow'];
 // Historical king/rook motion cannot affect castling once its corresponding FEN right is gone.
 // Keep pawn motion even away from home: a power might later return the pawn there.
 const castlingMoveRelevant=(p,s)=>p.type==='k'?(p.color==='w'?/[KQ]/:/[kq]/).test(fen[2]):p.type!=='r'||Boolean(rookRight(p,s)&&fen[2].includes(rookRight(p,s)));
 const effects=Object.entries(g.ids).sort().flatMap(([s,id])=>{const f=g.fx[id];if(!f)return [];const p=g.chess.get(s),out={};for(const [k,v] of Object.entries(f).sort()){if(k==='hasMoved'&&!castlingMoveRelevant(p,s))continue;if(timers.includes(k)){const now=['silence','slow','petrified','stoneStripped','nyxRange','noAdvanceUntil','ashThreatTurn','darkVerse','anchorUntil','willoAt','hasteAt','thornAt','specialistAt','floodSlow'].includes(k)?g.turns[p.color]:k==='parade'?g.turns[other(p.color)]:g.ply;if(v>now||['hasteAt','willoAt','ashThreatTurn','thornAt','specialistAt','defySilenceAt'].includes(k)&&v===now)out[k]=v-now;}else out[k]=v;}return Object.keys(out).length?[[s,out]]:[];});
 const teams=['w','b'].map(c=>Object.fromEntries(Object.entries(g.team[c]).flatMap(([k,v])=>typeof v==='boolean'||['cadenceCount','peaceId','solarFile','souls','pages','lastVerse','restraint','stars','activeBrother','decrees','challenge','jadeSong','sulfur','ice','adaptKind','laikaId','shards','lizzie','ampliCenter','immolationId','flameRemainder'].includes(k)?[[k,v]]:['venariPending','laikaPending'].includes(k)?[[k,Math.max(0,v-g.turns[c])]]:v>(['nightShield','blessing','adaptUntil','ampliUntil'].includes(k)?g.ply:g.turns[c])?[[k,v-(['nightShield','blessing','adaptUntil','ampliUntil'].includes(k)?g.ply:g.turns[c])]]:[])));
 const corrosion=Object.entries(g.corrosion).sort().map(([s,t])=>[s,t.owner,t.until-g.ply]);
 const f=Object.entries(g.frozen).filter(([id,f])=>Object.values(g.ids).includes(id)&&f.until>g.turns[f.color]).sort().map(([id,f])=>[id,f.until-g.turns[f.color]]);
 // Metronome changes subsequent legal state transitions on alternating personal turns.
 const tempo=['w','b'].map(c=>g.frames[c]==='octavia'?g.turns[c]%2:null);
 return state+'|'+powers+'|'+JSON.stringify([tiles,effects,teams,corrosion,f,Object.values(g.offboard||{}).map(x=>[x.id,x.square,x.p,x.owner,x.type,x.until-g.ply,x.fx,x.frozen,x.storedPly,x.storedTurns]),Object.values(g.frames).includes('koumei')?[g.rngSeed,g.rollIndex]:null,g.stun,g.flames,g.bonus,bonusReady(g,'w'),bonusReady(g,'b'),g.burned,g.grave,['w','b'].some(c=>g.frames[c]==='ember')?Object.entries(g.ids).sort():[],...(tempo.some(t=>t!==null)?[tempo]:[])]);
}
// Private codec invariant: current repetition key must exist in the persisted Map.
export const privateRepetitionKey=g=>positionKey(g);
function record(g){const k=positionKey(g);g.seen.set(k,(g.seen.get(k)||0)+1);}
function commitAction(g,a,c,entry){
 g.chess=a.ch;g.ids=a.ids;g.offboard=a.offboard||{};for(const id of a.storedIds||[])delete g.frozen[id];g.terrain=a.next;g.fx=a.fx;g.team=a.team;g.corrosion=a.corrosion;
 for(const p of a.captures){if(!p.saved&&!p.token&&!p.shadow&&!p.venari&&!p.golem)g.grave[p.color].push({color:p.color,type:p.type,id:p.id,...(p.special?{special:p.special}:{}),...(p.demonName?{demonName:p.demonName}:{})});if(!p.saved)delete g.frozen[p.id];}
 for(const id of a.recalledIds||[])g.grave[c]=g.grave[c].filter(p=>p.id!==id);
 if(a.revive){g.grave[c]=g.grave[c].filter(p=>p.id!==a.revive.id);if(!a.shadow)g.flames[c]-=RES_COST[a.revive.type];}
 if(a.flameGain){g.flames[c]+=a.flameGain;const total=(g.team[c].flameRemainder||0)+a.flameGain;g.bonus[c]+=Math.floor(total/3);if(total%3)g.team[c].flameRemainder=total%3;else delete g.team[c].flameRemainder;}
 for(const id of a.purgeIds||[])delete g.frozen[id];
 if(a.freeze)for(const f of a.freeze){const s=Object.keys(g.ids).find(s=>g.ids[s]===f.id);if(!s||g.frames[f.color]==='equinox'&&day(s)||trinityLinked(g,g.chess.get(s),s)||blessedAt(g,s,f.color)||fxAt(g,s).furyUntil>g.ply||fxAt(g,s).chromaEffigy>g.ply)continue;g.frozen[f.id]={color:f.color,until:Math.max(f.until,g.frozen[f.id]?.until||0)};}
 if(a.energyRefund){g.slots[c].well.remaining=Math.min(3,g.slots[c].well.remaining+a.energyRefund);for(const slot of Object.values(g.slots[c]))slot.readyAt=Math.max(slot.unlockAt,g.turns[c]+1,slot.readyAt-2*a.energyRefund);}
 if(a.kullervoCD)for(const slot of Object.values(g.slots[c]))slot.readyAt=Math.max(slot.unlockAt,g.turns[c]+1,slot.readyAt-a.kullervoCD);
 if(a.dantePages){g.team[c].pages=(g.team[c].pages||0)+a.dantePages;if(g.team[c].pages>=2){g.team[c].pages%=2;const light=g.slots[c].lightverse,dark=g.slots[c].darkverse,slot=light.remaining<=dark.remaining?light:dark,max=slot===light?3:2;slot.remaining=Math.min(max,slot.remaining+1);}}
 const reduce=(id,n)=>{const slot=g.slots[c][id];if(slot)slot.readyAt=Math.max(slot.unlockAt,g.turns[c]+1,slot.readyAt-n);};
 if(a.garudaCD)for(const side of ['w','b'])if(a.garudaCD[side])for(const slot of Object.values(g.slots[side]))slot.readyAt=Math.max(slot.unlockAt,g.turns[side]+(side===c?1:0),slot.readyAt-a.garudaCD[side]);
 if(a.inkRefund)g.slots[c].sketch.remaining=Math.min(4,g.slots[c].sketch.remaining+a.inkRefund);
 if(a.chromaReset)for(const side of ['w','b'])if(a.chromaReset[side])for(const slot of Object.values(g.slots[side]))slot.readyAt=Math.max(slot.unlockAt,g.turns[side]+(side===c?1:0));
 if(a.bryskoReset)for(const side of ['w','b'])if(a.bryskoReset[side]){const s=g.slots[side].takedown;s.readyAt=Math.max(s.unlockAt,g.turns[side]+(side===c?1:0));}
 if(a.sulfurCD)for(const id of Object.keys(g.slots[c]))reduce(id,a.sulfurCD);
 if(a.cyteCD||a.cathodeRefund)for(const id of Object.keys(g.slots[c]))reduce(id,a.cyteCD+2*a.cathodeRefund);
 if(a.cathodeRefund)g.slots[c].coil.remaining=Math.min(3,g.slots[c].coil.remaining+a.cathodeRefund);
 if(a.sonarCD||a.lavosCD)for(const id of Object.keys(g.slots[c]))reduce(id,a.sonarCD+a.lavosCD);
 if(a.vialCD)reduce('vial',1);
 if(a.nourish){for(const id of Object.keys(g.slots[c]))if(id!=='nourish')reduce(id,2);const p=g.slots[c].regurgitate;if(p.unlockAt>g.turns[c]){const old=p.unlockAt;p.unlockAt=Math.max(g.turns[c]+1,p.unlockAt-2);if(p.readyAt===old)p.readyAt=p.unlockAt;else p.readyAt=Math.max(p.unlockAt,g.turns[c]+1,p.readyAt-2);}}
 if(a.penance){for(const id of Object.keys(g.slots[c]))if(id!=='penance')reduce(id,2);const p=g.slots[c].pact;if(p.unlockAt>g.turns[c]){const old=p.unlockAt;p.unlockAt=Math.max(g.turns[c]+1,p.unlockAt-2);if(p.readyAt===old)p.readyAt=p.unlockAt;else p.readyAt=Math.max(p.unlockAt,g.turns[c]+1,p.readyAt-2);}g.slots[c].condemn.remaining=Math.min(3,g.slots[c].condemn.remaining+1);}
 if(a.resetCD)for(const slot of Object.values(g.slots[c]))slot.readyAt=Math.max(slot.unlockAt,g.turns[c]+1);
 if(a.refundOphidian&&g.slots[c].ophidian.remaining===0)g.slots[c].ophidian.remaining=1;
 if(a.restraintCost)g.team[c].restraint=Math.max(0,(g.team[c].restraint??4)-a.restraintCost);
 if(a.reduceCD)for(const slot of Object.values(g.slots[c]))if(slot.remaining>0)slot.readyAt=Math.max(slot.unlockAt,g.turns[c]+1,slot.readyAt-2);
 if(a.profane&&g.slots[c].shadows.remaining){const s=g.slots[c].shadows;if(g.turns[c]<s.unlockAt){s.unlockAt=Math.max(g.turns[c]+1,s.unlockAt-a.profane);s.readyAt=Math.max(s.unlockAt,s.readyAt-a.profane);}else s.readyAt=Math.max(g.turns[c]+1,s.readyAt-a.profane);}
 wave11Commit(g,a,c,entry);
 if(a.bonus){if(entry.id==='fireball'){g.bonus[c]--;g.bonusAt[c]=g.turns[c];}}
 else{if(entry.type==='move'&&g.frames[c]==='gauss'&&a.moves?.some(m=>m.from!==m.final&&cheb(m.from,m.final)>=3))for(const slot of Object.values(g.slots[c]))slot.readyAt=Math.max(slot.unlockAt,g.turns[c]+1,slot.readyAt-1);g.turns[c]++;g.ply++;g.stun=a.stun||null;for(const [id,f] of Object.entries(g.frozen))if(f.until<=g.turns[f.color])delete g.frozen[id];}
 if(a.koumeiRoll){g.rollIndex++;entry.dice=a.koumeiRoll.dice;entry.text+=' · Dés '+a.koumeiRoll.dice.join('-')+' ('+a.koumeiRoll.sum+')'+(a.koumeiRoll.blessed?' · Béni':a.koumeiRoll.bad?' · Mauvais présage':'');}if(a.decreeAward){entry.decree=a.decreeAward;entry.text+=' · Décret '+a.decreeAward;}
 g.log.push({color:c,...entry,bonus:a.bonus,ply:g.ply});g.last={from:a.from,to:a.land,spell:entry.type==='spell'?entry.id:undefined};
 record(g);return true;
}
export function playMove(g,from,to,promotion='q'){
 if(outcome(g))return false;
 const m=normalMoves(g,from).find(m=>m.to===to&&(!m.promotion||m.promotion===promotion));
 if(!m)return false;const c=g.chess.turn(),a=m.action||normalAction(g,m);if(!a)return false;
 return commitAction(g,a,c,{text:m.san+(a.captureResolution?' · '+({shield:'bouclier brisé',halo:'halo brisé',effigy:'Autoportrait détruit',merulina:'Méruline dissipée',evade:'esquive du Néant'})[a.captureResolution]:a.land!==to?' · terrain → '+a.land:''),type:'move'});
}
function applySpellCost(g,a,id){const c=g.chess.turn(),sp=spellOf(g,id),s=g.slots[c][id];if(!sp||!spellUnlocked(g,id,c))return false;
 if(!a.bonus&&s){const free=info(g,sp).free;if(!free)s.remaining--;const cd=sp.cd>0&&g.team[c].decrees?.includes('fortune')?Math.max(2,sp.cd-1):sp.cd;s.readyAt=g.turns[c]+1+cd+bansheeTax(g,id,a)+(a.koumeiRoll?.bad?1:0);if(g.frames[c]==='protea'){if(free)a.team[c].cadenceReady=false;else{a.team[c].cadenceCount=(g.team[c].cadenceCount||0)+1;if(a.team[c].cadenceCount>=3){a.team[c].cadenceCount=0;a.team[c].cadenceReady=true;}}}}
 return true;
}
export function playSpell(g,id,from,to=from){
 if(outcome(g))return false;const sp=spellOf(g,id);if(!sp)return false;
 if(Object.hasOwn(g,'privateRollsV1')&&g.frames[g.chess.turn()]==='koumei'&&!legalSpellAnchors(g,id,from).some(a=>a.to===to))return false;
 const a=spellActions(g,id,from).find(m=>m.to===to);if(!a)return false;
 const c=g.chess.turn();if(!applySpellCost(g,a,id))return false;
 const action=a.revive?a.revive.type.toUpperCase()+' → '+to:from==='global'?'activation':from===to?to:from+' → '+to;
 return commitAction(g,a,c,{text:sp.name+(a.bonus?' (bonus)':'')+' · '+action+(a.land!==to&&a.moves?.length?' · arrivée → '+a.land:''),type:'spell',id});
}
// A kings-only position is not dead if Ember can still plausibly fund Inferno.
// Time gates and recharge may expire; ordinary fifty-move/repetition limits
// still end games where the remaining resource opportunity is not exploited.
function emberCanResurrect(g,c){
 if(g.frames[c]!=='ember'||!spellUnlocked(g,'inferno',c)||g.slots[c].inferno.remaining<=0)return false;
 const costs=g.grave[c].map(p=>RES_COST[p.type]).filter(Boolean);if(!costs.length)return false;
 if(costs.some(cost=>cost<=g.flames[c]))return true;
 if(Object.values(g.terrain).some(t=>t.kind==='fire'&&t.owner===c&&(t.until===null||t.until>g.ply)))return true;
 return spellUnlocked(g,'fireball',c)&&(g.slots[c].fireball.remaining>0||g.bonus[c]>0);
}
export function outcome(g){
 const c=g.chess.turn();const has=normalMoves(g).length||availableSpells(g).some(s=>legalSpellAnchors(g,s.id).length>0);if(!has)return isCheck(g)?{type:'win',winner:other(c),reason:'Échec et mat'}:{type:'draw',reason:'Pat'};
 if(!Object.keys(g.offboard||{}).length&&Object.entries(map(g.chess)).filter(([s])=>!tokenAt(g,s)).every(([,p])=>royal(p))&&!['w','b'].some(x=>emberCanResurrect(g,x)||g.frames[x]==='nekros'&&spellUnlocked(g,'shadows',x)&&g.slots[x].shadows.remaining&&g.grave[x].some(p=>!['q','k'].includes(p.type))||g.frames[x]==='sevagoth'&&spellUnlocked(g,'summonshadow',x)&&g.slots[x].summonshadow.remaining||g.frames[x]==='caliban'&&spellUnlocked(g,'progeny',x)&&g.slots[x].progeny.remaining&&g.grave[x].some(p=>p.special==='sentient')||g.frames[x]==='uriel'&&spellUnlocked(g,'remedium',x)&&g.slots[x].remedium.remaining&&g.grave[x].some(p=>p.special==='demon')||g.frames[x]==='khora'&&g.team[x].venariPending!==undefined||g.frames[x]==='brysko'&&(spellUnlocked(g,'takedown',x)&&g.slots[x].takedown.remaining||g.team[x].laikaPending>0)))return {type:'draw',reason:'Rois seuls'};
 if(Number(g.chess.fen().split(' ')[4])>=100)return {type:'draw',reason:'50 coups sans prise ni déplacement de pion'};
 if((g.seen.get(positionKey(g))||0)>=3)return {type:'draw',reason:'Triple répétition, ressources et terrain inclus'};
 return null;
}
export function snapshot(g){const {chess,seen,...rest}=g;return structuredClone({fen:chess.fen({forceEnpassantSquare:true}),...rest,seen:[...seen]});}
function cloneGame(g){const {chess,...rest}=g;return {...structuredClone(rest),chess:new Chess(chess.fen({forceEnpassantSquare:true}))};}
function cloneAction(a){const {ch,...rest}=a;return {...structuredClone(rest),ch:new Chess(ch.fen({forceEnpassantSquare:true}))};}
// Observational simulation only: accept an already generated legal option and commit on independent copies.
// A spell ID is explicit because several powers share a descriptor kind (e.g. "move").
export function simulateLegalOption(g,option,spellId=option?.spellId||option?.id){
 const action=option?.action||option;if(!action?.ch||!action.ids)return null;
 const a=cloneAction(action),variant=cloneGame(g),c=g.chess.turn(),normal=a.kind==='normal';
 const id=normal?undefined:spellId;if(!normal&&(!id||!applySpellCost(variant,a,id)))return null;
 commitAction(variant,a,c,{text:'preview',type:normal?'move':'spell',id});return variant;
}
function evaluate(ch,c,a={}){const values={p:1,n:3.1,b:3.3,r:5,q:9,k:0};let score=0;for(const p of ch.board().flat().filter(Boolean)){const [x,y]=xy(p.square),sign=p.color===c?1:-1;const f=a.fx?.[a.ids?.[p.square]]||{};const value=f.token?0.5:(f.twin||f.brother)?5:values[p.type];score+=sign*(value+(p.type==='k'?0:(3.5-Math.abs(x-3.5)+3.5-Math.abs(y-4.5))*0.025)+(p.type==='p'?(p.color==='w'?y-2:7-y)*0.09:0));}return score;}
export function cpuChoice(g,random){
 const c=g.chess.turn(),choices=[];let salt=0;const jitter=random||(()=>randomAt(g.rngSeed,100000+g.ply*128+salt++)/4294967296);
 for(const m of normalMoves(g)){const a=m.action||normalAction(g,m);if(a)choices.push({type:'move',from:m.from,to:m.to,promotion:m.promotion,score:evaluate(a.ch,c,a),a});}
 for(const s of availableSpells(g))for(const a of spellActions(g,s.id)){
   const utility=(s.id==='immolate'?.48:(a.bonus?.12:0))+(a.freeze?.filter(f=>f.color!==c).length||0)*.15;
   choices.push({type:'spell',id:s.id,from:a.from,to:a.to,score:evaluate(a.ch,c,a)-(s.uses===1?.7:.3)+utility,a});
 }
 // Preview the complete committed state, then consider only legal classical replies.
 choices.sort((a,b)=>b.score-a.score);choices.splice(60);for(const choice of choices){const a=cloneAction(choice.a);let loss=0;const variant=cloneGame(g);if(choice.type==='spell')applySpellCost(variant,a,choice.id);commitAction(variant,a,c,{text:'preview',type:choice.type,id:choice.id});
  if(!a.bonus)for(const m of normalMoves(variant))for(const cap of m.action.captures||[])if(!cap.saved&&!cap.token)loss=Math.max(loss,material(cap.logical||cap.type)*.69);
  choice.score-=loss;choice.score+=jitter()*0.06;
 }
 choices.sort((a,b)=>b.score-a.score);return choices[0]||null;
}
