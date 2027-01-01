import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Gyre',passive:'Arc critique : après capture classique effective par ton Cavalier/Fou, le premier hostile non royal voisin orthogonal de la case capturée (ordre local avant, arrière, droite, gauche) ne peut capturer à son prochain tour.',spells:[
 spell('coil','Horizon de bobine',3,3,2,'Choisis une arrivée vide accessible alignée à portée 3 d’une pièce de ton camp, rayon dégagé; puis un hostile non royal orthogonal voisin de cette case, que tu attires sur cette case sans capture ni promotion.'),
 spell('cathode','Grâce cathodique',2,4,5,'Déplace un pion, Cavalier ou Fou propre mobile sur une voisine orthogonale libre. Si cette pièce réalise une capture classique hostile dans l’un des deux prochains tours personnels, récupère une charge Horizon (max 3) et réduit les CD de 2 sans avancer les T. Le marqueur est alors consommé, sinon expire à la fin du deuxième prochain tour.'),
 spell('rotor','Onde de rotor',1,0,11,'Hostile non royal à portée terrain 3 d’une propre pièce : immobilise à son prochain tour. Jusqu’à deux autres hostiles distincts à portée terrain 2 du précédent ne peuvent capturer à leur prochain tour; priorité distance, direction locale, puis colonne/rangée locale.')
]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
const priority=(seat,ctx)=>{const [f,g]=ctx.FORWARD[seat],[r,s]=ctx.RIGHT[seat];return [[f,g],[-f,-g],[r,s],[-r,-s],[f+r,g+s],[f-r,g-s],[-f+r,-g+s],[-f-r,-g-s]];};
export function arcTarget(g,seat,ctx,target){return priority(seat,ctx).slice(0,4).map(([dx,dy])=>g.board[ctx.offset(target,dx,dy)]).find(p=>hostile(g,seat,ctx,p));}
export function coilPairs(g,seat,ctx){
 const arrivals=new Set();
 for(const [from,p] of Object.entries(g.board))if(own(g,seat,ctx,p))for(const [dx,dy] of ctx.KING)for(let n=1;n<=3;n++){
  const to=ctx.offset(from,dx*n,dy*n);if(!ctx.traversable(g,to,seat)||ctx.cageStepAllowed?.(g,p,from,to)===false)break;const q=g.board[to];if(q&&ctx.inRift(g,q)===ctx.inRift(g,p))break;if(!q)arrivals.add(to);if(ctx.alchemicalStops(g,to,seat))break;
 }
 const pairs=[];
 for(const from of arrivals)for(const [dx,dy] of ctx.ORTH){
  const to=ctx.offset(from,dx,dy),p=g.board[to];
  if(hostile(g,seat,ctx,p)&&!ctx.inRift(g,p)&&ctx.forceAllowed(g,p)&&ctx.available(g,from,p.seat)&&ctx.pawnLanding(p,from))pairs.push([from,to]);
 }
 return pairs;
}
export function cathodeTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,ctx,p)||!['p','n','b'].includes(p.type)||ctx.blinded(g,p))return [];
 return ctx.ORTH.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(to=>ctx.available(g,to,seat)&&ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to));
}
const localRankDirection=(a,b,seat,ctx)=>{
 const dx=Math.sign(ctx.localFile(seat,b)-ctx.localFile(seat,a)),dy=Math.sign(ctx.localRank(seat,b)-ctx.localRank(seat,a));
 return [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]].findIndex(([x,y])=>x===dx&&y===dy);
};
const distance=(a,b,seat,ctx)=>Math.max(Math.abs(ctx.localFile(seat,b)-ctx.localFile(seat,a)),Math.abs(ctx.localRank(seat,b)-ctx.localRank(seat,a)));
export function rotorChain(g,seat,ctx,from){
 if(!hostile(g,seat,ctx,g.board[from])||!Object.entries(g.board).some(([s,p])=>own(g,seat,ctx,p)&&ctx.terrainRange(g,s,from,3)))return [];
 const chain=[from];
 while(chain.length<3){
  const last=chain.at(-1),next=Object.entries(g.board).filter(([s,p])=>hostile(g,seat,ctx,p)&&!chain.includes(s)&&ctx.terrainRange(g,last,s,2)).map(([s])=>s).sort((a,b)=>distance(last,a,seat,ctx)-distance(last,b,seat,ctx)||localRankDirection(last,a,seat,ctx)-localRankDirection(last,b,seat,ctx)||ctx.localFile(seat,a)-ctx.localFile(seat,b)||ctx.localRank(seat,a)-ctx.localRank(seat,b))[0];
  if(!next)break;chain.push(next);
 }
 return !ctx.blocksImmobilization(g,g.board[from],seat)||chain.slice(1).some(s=>!ctx.blocksNoCapture(g,g.board[s]))?chain:[];
}
export const GYRE_FOUR_KIT={meta,features:['timed-status'],casts:{
 coil:{operations:['coilPull'],generate(g,seat,ctx){return coilPairs(g,seat,ctx).map(([from,to])=>intent('coil',from,to,'coilPull'));}},
 cathode:{operations:['cathodeStep'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>cathodeTargets(g,seat,ctx,from).map(to=>intent('cathode',from,to,'cathodeStep')));}},
 rotor:{operations:['rotorChain'],generate(g,seat,ctx){return Object.keys(g.board).filter(s=>rotorChain(g,seat,ctx,s).length).map(s=>intent('rotor',s,s,'rotorChain'));}}
},hooks:{onCapture({g,p,victim,spellId,enemy,slots,events,target,grantStatus,ctx,consumeCathodeMark}){
 if(spellId||!enemy(g,p.seat,victim.seat))return;
 if(['n','b'].includes(p.type)){const q=arcTarget(g,p.seat,ctx,target);if(q)grantStatus(q,p.seat,'noCapture','victim-end',1);}
 if(!statusAt(g.statusBook,g,p.id,'cathode').some(r=>r.source===p.seat))return;
 consumeCathodeMark(p.id);
 const own=slots[p.seat],before=own.coil.remaining,reduced={};own.coil.remaining=Math.min(3,before+1);
 for(const [id,slot] of Object.entries(own)){const prev=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,g.turns[p.seat]+1,prev-2);reduced[id]=Math.max(0,prev-slot.readyAt);}
 events.push({kind:'refund',effect:'cathodeRefund',seat:p.seat,pieceId:p.id,charges:own.coil.remaining-before,cdReduction:reduced});
}}};
