const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Ash',passive:'Hémorragie : un hostile non royal qui commence son tour sous une attaque de ton camp de catégorie égale ou supérieure (pion < mineure < majeure < roi) et reste immobile ne peut pas capturer à son prochain tour.',spells:[
 spell('shuriken','Shuriken',3,3,2,'Une de tes pièces, Roi compris, vise le premier pion hostile sur une ligne droite ou diagonale dégagée à portée 3. Il ne peut pas avancer durant ses deux prochains tours personnels, mais peut capturer.'),
 spell('smoke','Écran de fumée',2,5,5,'Une de tes pièces sauf Roi/Dame est protégée contre les captures depuis une case non voisine (distance géométrique supérieure à 1) jusqu’au début de ton deuxième prochain tour.'),
 spell('fatalteleport','Téléportation fatale',1,0,12,'Depuis une de tes pièces mobiles sauf Roi/Dame, vise un hostile non royal à portée 3 par un trajet géographique (sans vide ni amas), même sans ligne dégagée. Téléporte ta pièce sur la case libre derrière la cible dans ton sens d’avancée, et immobilise la cible à son prochain tour sauf immunité.')
]};
const own=(g,seat,p,ctx)=>p?.seat===seat&&!ctx.isInvocation(p);
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,seat,p.seat);
const cast=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export const ASH_CATEGORY=Object.freeze({p:0,n:1,b:1,r:2,q:2,k:3});
export function shurikenTargets(g,seat,ctx,from){
 if(!own(g,seat,g.board[from],ctx))return [];
 const result=[];
 for(const [dx,dy] of ctx.KING)for(let n=1;n<=3;n++){
  const to=ctx.offset(from,dx*n,dy*n);if(!ctx.traversable(g,to,seat))break;
  const q=g.board[to];if(!q){if(ctx.alchemicalStops?.(g,to,seat))break;continue;}
  if(q.type==='p'&&hostile(g,seat,q,ctx))result.push(to);
  break;
 }
 return result;
}
// A real teleport ignores ordinary pieces, temporary glass and intermediate
// fire, but cannot leave the static map or cross an intact rempart. No relay
// edges enter this bounded geometric reach; one local step is still eight-way.
function teleportReach(g,ctx,from){
 const distances=new Map([[from,0]]);
 let layer=[from];
 for(let n=1;n<=4&&layer.length;n++){
  const next=[];
  for(const s of layer)for(const [dx,dy] of ctx.KING){
   const to=ctx.offset(s,dx,dy);
   if(!to||distances.has(to)||['void','obstacle'].includes(ctx.fourCell(g,to)))continue;
   distances.set(to,n);next.push(to);
  }
  layer=next;
 }
 return distances;
}
export function fatalTeleportTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||['k','q'].includes(p.type)||ctx.blinded(g,p))return [];
 const [fx,fy]=ctx.FORWARD[seat],targets=[],reach=teleportReach(g,ctx,from);
 for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++){
  const to=ctx.offset(from,dx,dy),q=g.board[to];if(!hostile(g,seat,q,ctx)||!(reach.get(to)<=3))continue;
  const dest=ctx.offset(to,fx,fy);if(reach.get(dest)<=4&&ctx.available(g,dest,seat)&&ctx.pawnLanding(p,dest)&&ctx.ownAdvanceLegal(g,p,from,dest))targets.push({to,dest});
 }
 return targets;
}
export const ASH_FOUR_KIT={meta,features:['timed-status','ash-snapshot'],casts:{
 shuriken:{operations:['grantShuriken'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>shurikenTargets(g,seat,ctx,from).map(to=>cast('shuriken',from,to,'grantShuriken')));}},
 smoke:{operations:['grantSmoke'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>own(g,seat,p,ctx)&&!['k','q'].includes(p.type)).map(([s])=>cast('smoke',s,s,'grantSmoke'));}},
 fatalteleport:{operations:['fatalTeleport'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>fatalTeleportTargets(g,seat,ctx,from).map(({to})=>cast('fatalteleport',from,to,'fatalTeleport')));}}
}};
