import {statusAt} from './four-status.mjs?v=25.0';
const sp=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Octavia',passive:'Métronome : au tour personnel impair, un pouvoir réduit les autres CD de 1. Au tour pair, un déplacement classique sans prise de pion ou mineur purge les malus explicitement admissibles.',spells:[sp('mallet','Maillet',3,3,2,'Pose un Maillet immobile capturable sur case vide sans terrain à portée 3 de ton camp, un actif max, jusqu’au troisième prochain tour. Les arrivées ennemies voisines sont interdites de capture à leur prochaine action principale ; une capture du Maillet immobilise le preneur non royal à son prochain tour.'),sp('resonator','Résonateur',2,4,5,'Déplace ton Maillet, ou ton unité hors Roi/Dame si Maillet absent, de 2 cases en ligne dégagée. Si possible attire le premier hostile réel non royal situé à 2 cases orthogonales de la destination, selon l’ordre local avant/arrière/droite/gauche.'),sp('amp','Ampli',1,0,11,'Centre fixe sur ton Maillet ou case libre à portée 3. Zone géographique complète 3×3 sans Roi à la pose, jusqu’au deuxième prochain tour. Maillet incapturable et aura diagonale ; tes unités non royales réelles qui commencent leur tour dans la zone ignorent portée réduite et interdiction de capture pendant ce tour.')]};
const own=(g,seat,p,ctx)=>p?.seat===seat&&!ctx.isInvocation(p),foe=(g,seat,p,ctx)=>p&&p.type!=='k'&&ctx.enemy(g,seat,p.seat)&&!ctx.isInvocation(p);
export const ampActive=(g,seat)=>!!g.ampZones?.[seat];
export const ampSpecialist=(g,p)=>statusAt(g.statusBook,g,p.id,'ampSpecialist').length>0;
export const ownMallet=(g,seat)=>Object.keys(g.board).find(s=>g.board[s].seat===seat&&g.board[s].token==='mallet'&&!g.board[s].expired);
const a=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
function nearAnchors(g,seat,ctx){const near=new Set();for(const [s,p] of Object.entries(g.board))if(own(g,seat,p,ctx))for(const t of ctx.terrainReach(g,s,3))near.add(t);return [...near];}
export function malletTargets(g,seat,ctx){return ownMallet(g,seat)?[]:nearAnchors(g,seat,ctx).filter(s=>ctx.canPlaceDecoy(g,s));}
const squareArea=(ctx,s)=>[s,...ctx.KING.map(([dx,dy])=>ctx.offset(s,dx,dy))];
export function ampTargets(g,seat,ctx){const mallet=ownMallet(g,seat);return (mallet?[mallet]:nearAnchors(g,seat,ctx).filter(s=>ctx.canPlaceDecoy(g,s))).filter(s=>squareArea(ctx,s).every(t=>t&&!['void','obstacle'].includes(ctx.fourCell(g,t))&&g.board[t]?.type!=='k'));}
export function inMalletAura(g,seat,s,ctx){const mallet=ownMallet(g,seat);if(!mallet)return false;return (ampActive(g,seat)?ctx.KING:ctx.ORTH).some(([dx,dy])=>ctx.offset(mallet,dx,dy)===s);}
export function resonatorPlans(g,seat,ctx,from){
 const p=g.board[from],mallet=ownMallet(g,seat);if(mallet?from!==mallet:!own(g,seat,p,ctx)||['k','q'].includes(p.type)||ctx.blinded(g,p))return [];
 const result=[],[fx,fy]=ctx.FORWARD[seat],[rx,ry]=ctx.RIGHT[seat];
 for(const [dx,dy] of ctx.KING){const middle=ctx.offset(from,dx,dy),full=ctx.offset(from,dx*2,dy*2);if(!ctx.available(g,middle,seat)||!ctx.available(g,full,seat)||ctx.noStop?.(g,middle,seat)||ctx.noStop?.(g,full,seat)||!ctx.pawnLanding(p,full)||!ctx.ownAdvanceLegal(g,p,from,full))continue;
  const board={...g.board};delete board[from];board[full]=p;let pull=null;
  for(const [x,y] of [[fx,fy],[-fx,-fy],[rx,ry],[-rx,-ry]]){const target=ctx.offset(full,2*x,2*y),dest=ctx.offset(full,x,y),victim=g.board[target];if(foe(g,seat,victim,ctx)&&ctx.forceAllowed(g,victim)&&!board[dest]&&!ctx.noStop?.(g,dest,victim.seat)&&ctx.traversable(g,dest,victim.seat)&&ctx.traversable(g,full,victim.seat)&&!ctx.alchemicalStops(g,dest,victim.seat)&&ctx.pawnLanding(victim,dest)){pull=[target,dest];break;}}
  const to=ctx.stopLanding(g,seat,[middle,full]);if(to!==full&&(pull||!ctx.pawnLanding(p,to)||!ctx.ownAdvanceLegal(g,p,from,to)))continue;
  result.push({to,pull});
 }
 return result;
}
export const OCTAVIA_FOUR_KIT={meta,features:['timed-status','mallet-token'],casts:{
 mallet:{operations:['summonMallet'],generate(g,seat,ctx){return malletTargets(g,seat,ctx).map(s=>a('mallet',s,s,'summonMallet'));}},
 resonator:{operations:['resonatorMove'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>resonatorPlans(g,seat,ctx,from).map(p=>a('resonator',from,p.to,'resonatorMove')));}},
 amp:{operations:['grantAmp'],generate(g,seat,ctx){return ampTargets(g,seat,ctx).map(s=>a('amp',s,s,'grantAmp'));}}
}};
