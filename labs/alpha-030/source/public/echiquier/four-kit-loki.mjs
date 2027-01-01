// Native Loki, complete only behind the explicit local experimental gate.
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Loki',passive:'Adhésion murale : tes unités non royales sur les deux files latérales fixes de ton bras de départ (d/k en orientation sud) sont protégées contre les prises par pions hostiles.',spells:[
 spell('decoy','Leurre',3,3,2,'Invoque un leurre immobile, capturable mais sans récompense, sur une case libre non réservée. Il bloque les lignes et disparaît au début de ton deuxième prochain tour si le retrait laisse les rois jusque-là sûrs hors échec.'),
 spell('transposition','Transposition',2,5,5,'Échange deux propres pièces non royales et non immobilisées, hors invocations. Aucun trajet ni relais automatique ; pas d’arrivée de pion sur les rangées interdites.'),
 spell('disarm','Désarmement radial',1,0,12,'Activation globale : plafonne les lignes de déplacement et d’attaque des Dames, Tours et Fous de tous les camps hostiles à 2 pendant leurs deux prochains tours personnels.')
]};
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
const decoy={operations:['summonDecoy'],generate(g,seat,ctx){return ctx.squares.filter(s=>ctx.canPlaceDecoy(g,s)).map(s=>intent('decoy',s,s,'summonDecoy'));}};
const transposition={operations:['swap'],generate(g,seat,ctx){const units=Object.entries(g.board).filter(([,p])=>p.seat===seat&&p.type!=='k'&&!ctx.isInvocation(p)&&!ctx.blinded(g,p));const result=[];
 for(const [from,p] of units)for(const [to,q] of units)if(from!==to&&ctx.traversable(g,to,p.seat,p)&&ctx.traversable(g,from,q.seat,q)&&ctx.pawnLanding(p,to)&&ctx.pawnLanding(q,from)&&ctx.ownAdvanceLegal(g,p,from,to)&&ctx.ownAdvanceLegal(g,q,to,from))result.push(intent('transposition',from,to,'swap'));return result;
}};
const disarm={operations:['globalDisarm'],generate(g,seat){const king=Object.entries(g.board).find(([,p])=>p.seat===seat&&p.type==='k')?.[0];return king?[intent('disarm',king,king,'globalDisarm')]:[];}};
export const LOKI_FOUR_KIT=Object.freeze({meta,casts:{decoy,transposition,disarm},features:['decoy-token','seat-disarm','dynamic-capture-guard'],hooks:{
 blocksCapture(g,owner,from,p,to,q,ctx){return q?.seat===owner&&q.type!=='k'&&p.type==='p'&&ctx.enemy(g,p.seat,owner)&&ctx.lokiLateral(owner,to)&&g.lokiStripped?.[q.id]!==to;}
}});
