import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Nezha',passive:'Sillage : les pièces de tous les camps Nezha ignorent le feu. Un double pas initial classique de pion enflamme le passage libre de terrain jusqu’au prochain tour personnel.',spells:[
 spell('firewalker','Marcheur de feu',3,3,2,'Déplace une de tes pièces sauf Roi/Dame de deux cases orthogonales, trajet libre. Enflamme départ et passage, libres de terrain ou déjà sous ton propre feu, jusqu’au prochain tour personnel.'),
 spell('chakram','Chakram flamboyant',2,4,5,'Sélectionne ta pièce sauf Roi/Dame, le premier hostile non royal sur une ligne droite ou diagonale dégagée à portée 3, puis une case orthogonalement voisine libre. Téléporte la pièce vers cette case ; l’ennemi ne peut capturer à son prochain tour.'),
 spell('halo','Halo protecteur',1,0,11,'Une de tes pièces sauf Roi/Dame reçoit un Halo jusqu’au début du troisième prochain tour personnel, un seul actif. Une capture classique annulée le brise, immobilisant le preneur non royal à son prochain tour. Le rebond doit respecter la sécurité royale et les contournements de protection.')
]};
const own=(g,seat,p,ctx)=>p?.seat===seat&&!['k','q'].includes(p.type)&&!ctx.isInvocation(p);
const cast=(spellId,from,to,operation,target)=>({intent:{kind:'spell',spellId,from,to,...(target?{target}:{})},operation});
export const hasHalo=(g,seat)=>Object.values(g.board).some(p=>p.seat===seat&&statusAt(g.statusBook,g,p.id,'halo').length);
export function fireWalkerTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||ctx.blinded(g,p)||!ctx.canIgnite(g,from,seat,true))return [];
 const result=[];for(const [dx,dy] of ctx.ORTH){const mid=ctx.offset(from,dx,dy),to=ctx.offset(from,2*dx,2*dy);
  if(ctx.available(g,mid,seat)&&ctx.canIgnite(g,mid,seat,true)&&ctx.available(g,to,seat)&&ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to))result.push(to);
 }return result;
}
export function chakramTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||ctx.blinded(g,p))return [];
 const result=[];for(const [dx,dy] of ctx.KING)for(let n=1;n<=3;n++){
  const target=ctx.offset(from,dx*n,dy*n);if(!ctx.traversable(g,target,seat))break;
  const q=g.board[target];if(!q){if(ctx.alchemicalStops(g,target,seat))break;continue;}
  if(ctx.enemy(g,seat,q.seat)&&q.type!=='k'&&!ctx.isInvocation(q))for(const [x,y] of ctx.ORTH){const to=ctx.offset(target,x,y);if(ctx.available(g,to,seat)&&ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to))result.push({target,to});}
  if(ctx.inRift(g,q)!==ctx.inRift(g,p)&&!ctx.alchemicalStops(g,target,seat))continue;
  break;
 }return result;
}
export const NEZHA_FOUR_KIT={meta,features:['timed-status','dynamic-fire'],casts:{
 firewalker:{operations:['fireWalker'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>fireWalkerTargets(g,seat,ctx,from).map(to=>cast('firewalker',from,to,'fireWalker')));}},
 chakram:{operations:['chakramTransfer'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>chakramTargets(g,seat,ctx,from).map(({target,to})=>cast('chakram',from,to,'chakramTransfer',target)));}},
 halo:{operations:['grantHalo'],generate(g,seat,ctx){return hasHalo(g,seat)?[]:Object.entries(g.board).filter(([,p])=>own(g,seat,p,ctx)).map(([s])=>cast('halo',s,s,'grantHalo'));}}
}};
