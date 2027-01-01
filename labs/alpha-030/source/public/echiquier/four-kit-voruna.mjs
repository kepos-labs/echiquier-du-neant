const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Voruna',passive:"Instinct de meute : tes Cavaliers contournent les protections non absolues d'une cible hostile isolée (aucune autre unité de son siège dans les huit cases voisines).",spells:[
 spell('dynar','Voile de Dynar',3,3,2,'Déplace ton pion ou Cavalier d’une diagonale voisine libre. Protège contre les Tours et Dames jusqu’au début du deuxième prochain tour personnel.'),
 spell('raksh','Crocs de Raksh',2,4,5,'Une de tes unités hors Roi/Dame bondit près d’un hostile non royal à portée 2. La cible et son premier voisin orthogonal non royal du même siège (Nord/Sud/Est/Ouest locaux) ne capturent pas à leur prochain tour.'),
 spell('ulfrun',"Descente d'Ulfrun",1,0,12,'Ton Cavalier (ou Fou si aucun Cavalier ne reste) bondit à portée 2 vers une case orthogonale libre voisine d’un pion, Cavalier ou Fou hostile et détruit la cible. Si elle était isolée, le lanceur devient incapturable jusqu’au début du deuxième prochain tour personnel, sauf Sonar.')
]};
const own=(g,seat,p,ctx)=>p?.seat===seat&&!['k','q'].includes(p.type)&&!ctx.isInvocation(p)&&!ctx.blinded(g,p);
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&ctx.enemy(g,seat,p.seat)&&!ctx.isInvocation(p);
const land=(g,p,from,to,ctx)=>ctx.available(g,to,p.seat,p)&&ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to);
const candidate=(spellId,from,to,operation,target)=>({intent:{kind:'spell',spellId,from,to,...(target?{target}:{})},operation});
export function isolated(g,target,ctx){
 const p=g.board[target];return !!p&&p.seat!==null&&!ctx.KING.some(([dx,dy])=>g.board[ctx.offset(target,dx,dy)]?.seat===p.seat);
}
export function vorunaBypass(g,p,victim,target,ctx){
 return g.kits?.[p.seat]==='voruna'&&p.type==='n'&&victim.type!=='k'&&ctx.enemy(g,p.seat,victim.seat)&&isolated(g,target,ctx);
}
export function dynarTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||!['p','n'].includes(p.type))return [];
 return ctx.DIAG.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(to=>to&&land(g,p,from,to,ctx));
}
export function huntTargets(g,seat,ctx,from,spellId){
 const p=g.board[from],ulfrun=spellId==='ulfrun';if(!own(g,seat,p,ctx)||ctx.inRift(g,p))return [];
 if(ulfrun&&p.type!==(Object.values(g.board).some(q=>q.seat===seat&&q.type==='n'&&!ctx.isInvocation(q))?'n':'b'))return [];
 const result=[];
 for(const [target,q] of Object.entries(g.board))if(hostile(g,seat,q,ctx)&&!ctx.inRift(g,q)&&(ulfrun?['p','n','b'].includes(q.type):ctx.terrainRange(g,from,target,2))){
  for(const [dx,dy] of ctx.ORTH){const to=ctx.offset(target,dx,dy);
   if(to&&land(g,p,from,to,ctx)&&ctx.terrainRange(g,from,to,ulfrun?2:3))result.push({target,to});
  }
 }
 return result;
}
export function rakshNeighbor(g,seat,ctx,target){
 const q=g.board[target], [fx,fy]=ctx.FORWARD[seat],[rx,ry]=ctx.RIGHT[seat];
 return [[fx,fy],[-fx,-fy],[rx,ry],[-rx,-ry]].map(([dx,dy])=>ctx.offset(target,dx,dy)).find(s=>s&&g.board[s]?.seat===q.seat&&hostile(g,seat,g.board[s],ctx)&&!ctx.inRift(g,g.board[s]));
}
export const VORUNA_FOUR_KIT={meta,features:['timed-status'],casts:{
 dynar:{operations:['dynarTransfer'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>dynarTargets(g,seat,ctx,from).map(to=>candidate('dynar',from,to,'dynarTransfer')));}},
 raksh:{operations:['huntTransfer'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>huntTargets(g,seat,ctx,from,'raksh').map(({target,to})=>candidate('raksh',from,to,'huntTransfer',target)));}},
 ulfrun:{operations:['huntTransfer'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>huntTargets(g,seat,ctx,from,'ulfrun').map(({target,to})=>candidate('ulfrun',from,to,'huntTransfer',target)));}}
}};
