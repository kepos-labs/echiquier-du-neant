import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Rhino',passive:'Impact lourd : une Tour qui capture effectivement un ennemi immobilise les pions hostiles voisins orthogonalement de sa destination pendant leur prochain tour; les attaques sont conservées.',spells:[
 spell('rhinocharge','Charge Rhino',3,3,3,'Déplace un pion ou Cavalier de 1 à 3 cases orthogonales, chemin libre. Repousse une unité de ton camp ou hostile sur la case libre derrière elle, sans capture ni promotion. Le camp partenaire est exclu.'),
 spell('ironskin','Peau de fer',2,5,5,'Protège une de tes pièces sauf Roi et Dame. Un seul bouclier actif par camp, jusqu’au début de ton troisième prochain tour personnel. Absorbe une tentative classique légale, sans aucun déplacement.'),
 spell('stomp','Piétinement Rhino',1,0,14,'Centre sur une de tes pièces, Roi compris. Immobilise les ennemis non royaux à portée terrain 2 pendant leur prochain tour personnel, sans annuler leurs attaques.')
]};
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export function chargeTargets(g,seat,ctx,from,p){
 if(ctx.isInvocation(p)||p.seat!==seat||!['p','n'].includes(p.type)||ctx.blinded(g,p))return [];
 const result=[];
 for(const [dx,dy] of ctx.ORTH)for(let n=1;n<=3;n++){
  const to=ctx.offset(from,n*dx,n*dy);if(!ctx.traversable(g,to))break;
  const q=g.board[to],behind=ctx.offset(to,dx,dy);
  if(ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to)&&(!q||((q.seat===seat||ctx.enemy(g,seat,q.seat))&&ctx.forceAllowed(g,q)&&ctx.available(g,behind,q.seat)&&ctx.pawnLanding(q,behind))))result.push(to);
  if(q||ctx.alchemicalStops(g,to,seat))break;
 }
 return result;
}
export const stompTargets=(g,seat,ctx,from)=>Object.entries(g.board).filter(([to,p])=>p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,seat,p.seat)&&ctx.terrainRange(g,from,to,2));
export const hasAbsorb=(g,seat)=>Object.values(g.board).some(p=>p.seat===seat&&statusAt(g.statusBook,g,p.id,'absorb').length);
export const RHINO_FOUR_KIT={meta,features:['timed-status'],casts:{
 rhinocharge:{operations:['chargePush'],generate(g,seat,ctx){return Object.entries(g.board).flatMap(([from,p])=>chargeTargets(g,seat,ctx,from,p).map(to=>intent('rhinocharge',from,to,'chargePush')));}},
 ironskin:{operations:['absorbGuard'],generate(g,seat,ctx){return hasAbsorb(g,seat)?[]:Object.entries(g.board).filter(([,p])=>p.seat===seat&&!ctx.isInvocation(p)&&!['k','q'].includes(p.type)).map(([from])=>intent('ironskin',from,from,'absorbGuard'));}},
 stomp:{operations:['areaImmobilize'],generate(g,seat,ctx){return Object.entries(g.board).filter(([from,p])=>p.seat===seat&&!ctx.isInvocation(p)&&stompTargets(g,seat,ctx,from).length).map(([from])=>intent('stomp',from,from,'areaImmobilize'));}}
}};
