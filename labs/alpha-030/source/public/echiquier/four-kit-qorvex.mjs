import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Qorvex',passive:'Rayonnement résiduel : une unité hostile non royale non invoquée qui termine un déplacement réel de son propre camp orthogonalement voisine d’un Pilier fonctionnel reçoit Radiation jusqu’au début du deuxième prochain tour du propriétaire. Radiation contourne les protections non absolues.',spells:[spell('chyrinka','Pilier Chyrinka',3,3,2,'Case vide sans terrain à portée terrain 3 d’une unité propre. Pilier solide incapturable jusqu’au début du troisième prochain tour, deux fonctionnels au maximum. À la pose, irradie les hostiles non royaux orthogonalement voisins.'),spell('containment','Mur de confinement',2,4,5,'Depuis une unité propre non royale, oriente une bande physique complète de 3×3 sans Roi. Rapproche les hostiles des flancs vers une centrale libre, proche vers loin, priorité côté Ouest/Est ou Nord/Sud locale. Irradie les unités déplacées.'),spell('crucible','Explosion de creuset',1,0,12,'Depuis une unité propre non royale, faisceau orthogonal de quatre cases au plus, traverse obstacles solides et s’arrête aux vides ; aucun Roi hostile sur la ligne. Immobilise les hostiles touchés. Résonance avec les Piliers fonctionnels alignés ou proches, atteint leurs voisins orthogonaux ; si un pion irradié éligible les jouxte, choisis-le pour destruction sans capture.') ]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const cast=(spellId,from,to,operation,extra={})=>({intent:{kind:'spell',spellId,from,to,...extra},operation});
export const activePillars=(g,seat)=>(g.pillars??[]).filter(p=>p.owner===seat&&!p.expired&&g.active.includes(seat));
export const radiationBypass=(g,victim)=>!!victim&&victim.type!=='k'&&statusAt(g.statusBook,g,victim.id,'radiation').length>0;
export const orthHostiles=(g,seat,ctx,square)=>ctx.ORTH.map(([dx,dy])=>ctx.offset(square,dx,dy)).filter(s=>hostile(g,seat,ctx,g.board[s]));
export function pillarTargets(g,seat,ctx){if(activePillars(g,seat).length>=2)return [];const reach=new Set();for(const [s,p] of Object.entries(g.board))if(own(g,seat,ctx,p))for(const to of ctx.terrainReach(g,s,3))reach.add(to);return [...reach].filter(s=>ctx.canPlaceGlass(g,s));}
const direct=(from,to,ctx)=>ctx.ORTH.find(([dx,dy])=>ctx.offset(from,dx,dy)===to);
export function containmentPlan(g,seat,ctx,from,to){const p=g.board[from],dir=direct(from,to,ctx);if(!own(g,seat,ctx,p)||p.type==='k'||!dir)return null;const [dx,dy]=dir,[fx,fy]=ctx.FORWARD[seat],[rx,ry]=ctx.RIGHT[seat];const alongForward=dx===fx&&dy===fy||dx===-fx&&dy===-fy;
 const side=alongForward?[-rx,-ry]:[fx,fy],central=[1,2,3].map(n=>ctx.offset(from,dx*n,dy*n));if(central.some(s=>!s))return null;
 const rows=central.map(s=>[ctx.offset(s,...side),s,ctx.offset(s,-side[0],-side[1])]);if(rows.flat().some(s=>!s||ctx.fourCell(g,s)==='void'||g.board[s]?.type==='k'))return null;
 const board={...g.board},moves=[];for(const [left,center,right] of rows){for(const src of [left,right]){const q=board[src];if(hostile(g,seat,ctx,q)&&ctx.forceAllowed(g,q)&&!board[center]&&ctx.traversable({...g,board},center,q.seat)&&ctx.pawnLanding(q,center)&&!ctx.noStop?.(g,center,q.seat)&&ctx.cageStepAllowed?.(g,q,src,center)!==false){delete board[src];board[center]=q;moves.push([src,center]);break;}}}return moves.length?moves:null;
}
function connectedPillars(g,seat,ctx,from,to){const dx=ctx.localFile(seat,to)-ctx.localFile(seat,from),dy=ctx.localRank(seat,to)-ctx.localRank(seat,from),n=Math.max(Math.abs(dx),Math.abs(dy));if(!dx||!dy||Math.abs(dx)===Math.abs(dy)){const [fx,fy]=ctx.FORWARD[seat],[rx,ry]=ctx.RIGHT[seat],sx=Math.sign(dx)*rx+Math.sign(dy)*fx,sy=Math.sign(dx)*ry+Math.sign(dy)*fy;let clear=true;for(let i=1;i<n;i++)if(ctx.fourCell(g,ctx.offset(from,sx*i,sy*i))==='void'){clear=false;break;}if(clear)return true;}
 if(n>3)return false;let frontier=[from],seen=new Set(frontier);for(let i=0;i<3;i++){const next=[];for(const s of frontier)for(const [x,y] of ctx.KING){const t=ctx.offset(s,x,y);if(!t||seen.has(t))continue;if(t===to)return true;if(!ctx.traversable(g,t,seat))continue;seen.add(t);next.push(t);}frontier=next;}return false;
}
export function cruciblePlans(g,seat,ctx,onlyFrom=null){const result=[],pillars=activePillars(g,seat);for(const [from,p] of Object.entries(g.board)){if(onlyFrom&&onlyFrom!==from||!own(g,seat,ctx,p)||p.type==='k')continue;
 for(const [dx,dy] of ctx.ORTH){const line=[];for(let i=1;i<=4;i++){const s=ctx.offset(from,dx*i,dy*i);if(!s||ctx.fourCell(g,s)==='void')break;line.push(s);}if(!line.length||line.some(s=>g.board[s]?.type==='k'&&ctx.enemy(g,seat,g.board[s].seat)))continue;
  const base=pillars.filter(p=>line.includes(p.square)),resonant=base.length?pillars.filter(p=>base.includes(p)||base.some(q=>connectedPillars(g,seat,ctx,q.square,p.square))):[],near=new Set(resonant.flatMap(p=>orthHostiles(g,seat,ctx,p.square))),targets=new Set([...line.filter(s=>hostile(g,seat,ctx,g.board[s])),...near]);
  const victims=[...near].filter(s=>g.board[s].type==='p'&&radiationBypass(g,g.board[s]));
  for(const destroy of victims.length?victims:[null]){const to=destroy??line[0],operation=destroy?'crucibleDestroy':'crucibleFreeze';result.push({...cast('crucible',from,to,operation,{direction:line[0]}),destroy,freeze:[...targets].filter(s=>s!==destroy)});}
 }
}return result;}
export const QORVEX_FOUR_KIT={meta,features:['timed-status','pillar-terrain'],casts:{
 chyrinka:{operations:['placePillar'],generate(g,seat,ctx){return pillarTargets(g,seat,ctx).map(s=>cast('chyrinka',s,s,'placePillar'));}},
 containment:{operations:['containmentPull'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>ctx.ORTH.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(to=>to&&containmentPlan(g,seat,ctx,from,to)).map(to=>cast('containment',from,to,'containmentPull')));}},
 crucible:{operations:['crucibleDestroy','crucibleFreeze'],generate:cruciblePlans}
}};
