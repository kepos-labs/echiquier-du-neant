import {phasingAllows} from './four-kit-wisp.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Khora',passive:'Lien de Venari : après sa première capture réelle, Venari revient une fois à la fin du troisième tour personnel, près du Roi si une case légale est libre ; sinon report.',spells:[spell('whip','Fouet acéré',3,3,2,'Depuis Venari ou ta Dame, hostile non royal aligné à portée 2, même sans rayon libre. Repousse une case vers son camp.'),spell('ensnare','Rets',2,5,5,'Cible un hostile non royal et son premier voisin orthogonal du même camp; immobilisation prochain tour.'),spell('strangledome','Cage de Strangledôme',1,0,12,'Centre vide sans terrain, quatre voisines orthogonales sans terrain, aucun Roi dans les huit voisines. Elles forment une cage jusqu’au début du deuxième prochain tour.') ]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const cast=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export const venari=p=>p?.logical==='venari'&&p.type==='n'&&p.seat!==null;
export const cageAt=(g,s,p,ctx)=>g.cages?.find(c=>ctx.enemy(g,p.seat,c.owner)&&c.cells.includes(s));
export function cageAllows(g,p,from,to,ctx,phase=true){if(!g.cages?.length)return true;const a=cageAt(g,from,p,ctx),b=cageAt(g,to,p,ctx);return phasingAllows({type:p.type,ownWisp:phase&&g.kits?.[p.seat]==='wisp',fromHostileCage:a?`${a.owner}:${a.center}`:null,toHostileCage:b?`${b.owner}:${b.center}`:null});}
export function whipTargets(g,seat,ctx,from){const p=g.board[from];if(!own(g,seat,ctx,p)||p.type!=='q'&&!venari(p))return [];
 const result=[];for(const [dx,dy] of ctx.KING)for(let n=1;n<=2;n++){const to=ctx.offset(from,dx*n,dy*n),q=g.board[to];if(!ctx.geometryTraversable(g,to))break;if(!hostile(g,seat,ctx,q)||!ctx.forceAllowed(g,q))continue;const [fx,fy]=ctx.FORWARD[q.seat],dest=ctx.offset(to,-fx,-fy);if(ctx.available(g,dest,q.seat)&&ctx.pawnLanding(q,dest)&&cageAllows(g,q,to,dest,ctx,false))result.push({to,dest});}return result;}
export function ensnareTargets(g,seat,ctx,from){const p=g.board[from];if(!hostile(g,seat,ctx,p))return [];
 const nearby=ctx.ORTH.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(s=>hostile(g,seat,ctx,g.board[s])&&g.board[s].seat===p.seat).sort((a,b)=>ctx.localFile(seat,a)-ctx.localFile(seat,b)||ctx.localRank(seat,a)-ctx.localRank(seat,b));const targets=[from,...nearby.slice(0,1)];return targets.some(s=>!ctx.blocksImmobilization(g,g.board[s],seat))?targets:[];}
export function cageCells(g,seat,ctx,from){if(!ctx.canPlaceGlass(g,from)||ctx.KING.some(([dx,dy])=>g.board[ctx.offset(from,dx,dy)]?.type==='k'))return [];
 const cells=ctx.ORTH.map(([dx,dy])=>ctx.offset(from,dx,dy));return cells.every(s=>ctx.canPlaceCage(g,s))?cells:[];}
export const KHORA_FOUR_KIT={meta,features:['timed-status','khora-system'],casts:{
 whip:{operations:['whipPush'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>whipTargets(g,seat,ctx,from).map(({to})=>cast('whip',from,to,'whipPush')));}},
 ensnare:{operations:['ensnarePair'],generate(g,seat,ctx){return Object.keys(g.board).filter(s=>ensnareTargets(g,seat,ctx,s).length).map(s=>cast('ensnare',s,s,'ensnarePair'));}},
 strangledome:{operations:['placeCage'],generate(g,seat,ctx){return ctx.squares.filter(s=>cageCells(g,seat,ctx,s).length).map(s=>cast('strangledome',s,s,'placeCage'));}}
}};
