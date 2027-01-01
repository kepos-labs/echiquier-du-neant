import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Chroma',passive:'Écailles draconiques : quand une Tour ou Dame de ton camp est effectivement capturée classiquement, réinitialise tes CD en cours sans avancer les déblocages. Le preneur non royal voit sa portée classique limitée à une case pendant ses deux prochains tours personnels.',spells:[
 spell('spectral','Souffle spectral',3,3,2,'Centre sur une de tes pièces non royales. Les ennemis non royaux sur les deux cases devant dans ton orientation sont limités à une case à leur prochain tour; les Cavaliers perdent leur saut, les pions leur double pas. Au moins une cible.'),
 spell('thorns',"Armure d'épines",2,5,5,'Protège une de tes pièces sauf Roi/Dame contre les captures par pions, Cavaliers et Fous jusqu’au début de ton deuxième prochain tour. Si attaquée à ton prochain tour seulement, elle peut effectuer un Pas d’épines gratuit sur une case voisine libre, sans nouvel échec royal, sans charge ni tour.'),
 spell('effigy','Effigie déchaînée',1,0,11,'Une Tour/Dame de ton camp repousse les ennemis non royaux voisins d’une case vers l’extérieur; les cibles bloquées sont immobilisées à leur prochain tour sauf immunité. Jusqu’au début de ton troisième prochain tour, la pièce ignore les immobilisations et peut traverser une de tes pièces en déplacement sans capture.')
]};
const own=(g,seat,p,ctx)=>p?.seat===seat&&!ctx.isInvocation(p);
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,seat,p.seat);
const cast=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export const effigyActive=(g,p)=>statusAt(g.statusBook,g,p.id,'effigy').length>0;
export function spectralTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||p.type==='k')return [];
 const [dx,dy]=ctx.FORWARD[seat],targets=[];
 for(let n=1;n<=2;n++){const to=ctx.offset(from,dx*n,dy*n);if(!ctx.traversable(g,to,seat))break;const q=g.board[to];if(hostile(g,seat,q,ctx))targets.push(to);}
 return targets;
}
export function effigyPlan(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||!['r','q'].includes(p.type))return null;
 const moves=[],freeze=[];
 for(const [dx,dy] of ctx.KING){const s=ctx.offset(from,dx,dy),q=g.board[s];if(!hostile(g,seat,q,ctx))continue;const to=ctx.offset(s,dx,dy);
  if(!ctx.inRift(g,q)&&ctx.forceAllowed(g,q)&&ctx.available(g,to,q.seat)&&ctx.pawnLanding(q,to)&&!ctx.noStop?.(g,to,q.seat)&&ctx.cageStepAllowed?.(g,q,s,to)!==false)moves.push([s,to]);else freeze.push(s);
 }
 return {moves,freeze};
}
export function thornStepTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||p.type==='k'||ctx.blinded(g,p)||!statusAt(g.statusBook,g,p.id,'thornReady').some(r=>r.source===seat&&r.until===g.turns[seat]+1)||!ctx.attackedByHostile(g,seat,from))return [];
 return ctx.KING.map(([x,y])=>ctx.offset(from,x,y)).filter(to=>ctx.available(g,to,p.seat,p)&&ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to));
}
export function chromaCaptureLost({g,p,victim,slots,events,enemy,spellId,grantStatus}){
 if(spellId||!enemy(g,p.seat,victim.seat)||!['r','q'].includes(victim.type))return;
 const reset={};for(const [id,slot] of Object.entries(slots[victim.seat])){const prev=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,g.turns[victim.seat]);reset[id]=Math.max(0,prev-slot.readyAt);}
 events.push({kind:'refund',effect:'chromaReset',seat:victim.seat,cdReduction:reset});if(p.type!=='k')grantStatus(p,victim.seat,'chromaSlow','victim-end',3,1);
}
export const CHROMA_FOUR_KIT={meta,features:['timed-status','thorn-bonus'],casts:{
 spectral:{operations:['spectralSlow'],generate(g,seat,ctx){return Object.keys(g.board).filter(from=>spectralTargets(g,seat,ctx,from).length).map(from=>cast('spectral',from,from,'spectralSlow'));}},
 thorns:{operations:['grantThorns'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>own(g,seat,p,ctx)&&!['k','q'].includes(p.type)).map(([from])=>cast('thorns',from,from,'grantThorns'));}},
 effigy:{operations:['grantEffigy'],generate(g,seat,ctx){return Object.keys(g.board).filter(from=>effigyPlan(g,seat,ctx,from)).map(from=>cast('effigy',from,from,'grantEffigy'));}}
},hooks:{onCaptured:chromaCaptureLost,blocksImmobilization:(g,p)=>effigyActive(g,p),canRayPass:(g,seat,p,target)=>effigyActive(g,p)&&target?.seat===seat&&!target.token}};
