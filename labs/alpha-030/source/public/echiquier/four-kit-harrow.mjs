const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Harrow',passive:'Surbouclier de foi : une pièce non royale de ton camp qui capture effectivement un ennemi immobilisé est protégée contre les captures par pions, Cavaliers et Fous jusqu’au début de ton prochain tour personnel.',spells:[
 spell('condemn','Condamnation',3,3,2,'Depuis une pièce non royale et mobile de ton camp, vise le premier ennemi non royal sur une ligne orthogonale dégagée à portée 3. Immobilise au prochain tour de la victime, sauf immunité ; ses attaques restent actives.'),
 spell('penance','Pénitence',2,4,5,'Sacrifie un de tes pions sans capture. Réduit de 2 les CD des autres pouvoirs et avance de 2 le déblocage de Pacte, au plus tôt ton prochain tour. Récupère une charge de Condamnation (maximum 3).'),
 spell('pact','Pacte',1,0,12,'Choisis une ou deux pièces de ton camp sauf Roi/Dame, distantes de 2 cases au plus. Incapturables jusqu’au début de ton prochain tour, sauf contournement de protection ; elles ne peuvent capturer pendant ce prochain tour.')
]};
const cast=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
const own=(g,seat,p,ctx)=>p?.seat===seat&&!ctx.isInvocation(p);
export function condemnTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||p.type==='k'||ctx.blinded(g,p))return [];
 const result=[];
 for(const [dx,dy] of ctx.ORTH)for(let n=1;n<=3;n++){
  const to=ctx.offset(from,n*dx,n*dy);if(!ctx.traversable(g,to))break;
  const q=g.board[to];if(!q){if(ctx.alchemicalStops(g,to,seat))break;continue;}
  if(ctx.enemy(g,seat,q.seat)&&q.type!=='k'&&!ctx.isInvocation(q))result.push(to);
  if(ctx.inRift(g,q)!==ctx.inRift(g,p)&&!ctx.alchemicalStops(g,to,seat))continue;
  break;
 }
 return result;
}
const pactUnit=(g,seat,p,ctx)=>own(g,seat,p,ctx)&&!['k','q'].includes(p.type);
export function pactTargets(g,seat,ctx,from){
 if(!pactUnit(g,seat,g.board[from],ctx))return [];
 const result=[];for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
  const to=ctx.offset(from,dx,dy);if(pactUnit(g,seat,g.board[to],ctx))result.push(to);
 }
 return result;
}
export function penanceRefund(g,seat,slots,events){
 const own=slots[seat],floor=g.turns[seat]+1,reduced={},oldUnlock=own.pact.unlockAt;
 if(own.pact.unlockAt>g.turns[seat])own.pact.unlockAt=Math.max(floor,own.pact.unlockAt-2);
 for(const [id,slot] of Object.entries(own))if(id!=='penance'){
  const old=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,floor,old-2);reduced[id]=Math.max(0,old-slot.readyAt);
 }
 const previous=own.condemn.remaining;own.condemn.remaining=Math.min(3,previous+1);
 events.push({kind:'refund',effect:'penance',seat,charges:own.condemn.remaining-previous,cdReduction:reduced,unlockReduction:oldUnlock-own.pact.unlockAt});
}
export const HARROW_FOUR_KIT={meta,features:['timed-status'],casts:{
 condemn:{operations:['condemnTarget'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>condemnTargets(g,seat,ctx,from).map(to=>cast('condemn',from,to,'condemnTarget')));}},
 penance:{operations:['sacrificePawn'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>own(g,seat,p,ctx)&&p.type==='p').map(([s])=>cast('penance',s,s,'sacrificePawn'));}},
 pact:{operations:['grantPact'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>pactTargets(g,seat,ctx,from).map(to=>cast('pact',from,to,'grantPact')));}}
},hooks:{onCapture({g,p,victim,spellId,enemy,wasImmobilized,grantStatus}){
 if(spellId||p.type==='k'||!enemy(g,p.seat,victim.seat)||!wasImmobilized())return;
 grantStatus(p,p.seat,'typedGuard','source-start',1,['p','n','b']);
}}};
