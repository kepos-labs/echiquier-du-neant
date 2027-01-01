import {retreat} from './four-kit-styanax.mjs?v=25.0';
const sp=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Hildryn',passive:'Garde de bouclier : une seule fois par partie, ta première pièce mineure passant de ta moitié à la moitié adverse par un coup classique gagne un bouclier absorbant jusqu’au début du troisième prochain tour personnel.',spells:[sp('balefire','Incandescence',3,3,2,'Vise depuis une de tes pièces, Roi compris, un hostile non royal sur une ligne dégagée à portée 2. Repousse-le vers son camp ; si impossible, interdit ses captures à son prochain tour sauf immunité.'),sp('pillage','Pillage',2,5,5,'Depuis une de tes pièces hors Roi/Dame, vise un hostile non royal à portée 3. Purge ses protections, et protège ton unité contre pions et mineurs (et Tours si une protection a été retirée) jusqu’au deuxième prochain tour.'),sp('aegis','Tempête d’Égide',1,0,12,'Immobilise et protège ton unité hors Roi/Dame jusqu’au deuxième prochain tour. Limite à 1 la portée des hostiles non royaux à distance 2, jusqu’à la fin de leur prochain tour.')]};
const own=(g,seat,p,ctx)=>p?.seat===seat&&!ctx.isInvocation(p), minorSource=(g,seat,p,ctx)=>own(g,seat,p,ctx)&&!['k','q'].includes(p.type);
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&ctx.enemy(g,seat,p.seat)&&!ctx.isInvocation(p);
const a=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export function balefireTargets(g,seat,ctx,from){
 if(!own(g,seat,g.board[from],ctx))return [];const result=[];
 for(const [dx,dy] of ctx.KING)for(let n=1;n<=2;n++){
  const to=ctx.offset(from,dx*n,dy*n);if(!ctx.traversable(g,to,seat)||ctx.cageStepAllowed?.(g,g.board[from],from,to)===false)break;const p=g.board[to];
  if(!p){if(ctx.alchemicalStops(g,to,seat))break;continue;}
  if(hostile(g,seat,p,ctx)&&(retreat(g,seat,ctx,to)||!ctx.blocksNoCapture(g,p)))result.push(to);if(ctx.inRift(g,p)!==ctx.inRift(g,g.board[from])&&!ctx.alchemicalStops(g,to,seat))continue;break;
 }
 return result;
}
export function pillageTargets(g,seat,ctx,from){if(!minorSource(g,seat,g.board[from],ctx))return [];const reach=ctx.terrainReach(g,from,3);return [...reach].filter(to=>hostile(g,seat,g.board[to],ctx));}
export function aegisTargets(g,seat,ctx,from){if(!minorSource(g,seat,g.board[from],ctx))return null;const reach=ctx.terrainReach(g,from,2);return [...reach].filter(to=>hostile(g,seat,g.board[to],ctx));}
export const HILDRYN_FOUR_KIT={meta,features:['timed-status','frontier-shield'],casts:{
 balefire:{operations:['balefireRetreat'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>balefireTargets(g,seat,ctx,from).map(to=>a('balefire',from,to,'balefireRetreat')));}},
 pillage:{operations:['pillageGuard'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>pillageTargets(g,seat,ctx,from).map(to=>a('pillage',from,to,'pillageGuard')));}},
 aegis:{operations:['grantAegis'],generate(g,seat,ctx){return Object.keys(g.board).filter(from=>aegisTargets(g,seat,ctx,from)!==null).map(from=>a('aegis',from,from,'grantAegis'));}}
}};
