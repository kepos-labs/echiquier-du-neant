// Complete native Ivara candidate for the explicit local experimental gate.
// No import from the 8x8 engine and no network/UI registration.
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Ivara',passive:'Maraude : tes pions à partir du rang local 8 capturent aussi en diagonale arrière (sans prise en passant arrière).',spells:[
 spell('sleep','Flèche de sommeil',3,3,2,'Une de tes unités (Roi compris) non immobilisée immobilise un hostile non royal au prochain tour de la victime, sur une diagonale dégagée à portée 3.'),
 spell('zipline','Fil de tyrolienne',2,4,5,'Relie deux cases libres non réservées alignées orthogonalement à 1–4 cases, sans traverser un trou ou un amas. Durant tes deux prochains tours, un de tes pions peut rejoindre l’autre ancre libre par une action distincte sans capture, en passant ou promotion.'),
 spell('artemis','Arc d’Artémis',1,0,12,'Une de tes unités non royales mobiles détruit à distance un pion, Cavalier ou Fou hostile sur une diagonale dégagée à portée 3, sans capture ni déplacement.')
]};
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
const diagonalCast=(spellId,operation,targetAllowed,royalSource=false)=>({operations:[operation],generate(g,seat,ctx){
 const targets=[];
 for(const [from,p] of Object.entries(g.board))if(p.seat===seat&&!ctx.isInvocation(p)&&(royalSource||p.type!=='k')&&!ctx.blinded(g,p))for(const [dx,dy] of ctx.DIAG)for(let n=1;n<=3;n++){
  const to=ctx.offset(from,dx*n,dy*n);if(!to||!ctx.traversable(g,to))break;
  const q=g.board[to];if(!q){if(ctx.alchemicalStops(g,to,seat))break;continue;}
  if(ctx.enemy(g,seat,q.seat)&&g.active.includes(q.seat)&&q.type!=='k'&&!ctx.isInvocation(q)&&targetAllowed(q))targets.push(intent(spellId,from,to,operation));
  break;
 }
 return targets;
}});
const sleep=diagonalCast('sleep','blind',()=>true,true),artemis=diagonalCast('artemis','destroy',q=>['p','n','b'].includes(q.type));
const zipline={operations:['placeZipline'],generate(g,seat,ctx){
 const targets=[];
 for(const from of ctx.squares){if(!ctx.available(g,from))continue;for(const [dx,dy] of ctx.ORTH)for(let n=1;n<=4;n++){
  const to=ctx.offset(from,dx*n,dy*n);if(!to||!ctx.traversable(g,to))break;
  if(ctx.canPlaceZipline(g,from,to))targets.push(intent('zipline',from,to,'placeZipline'));
 }}return targets;
}};
export const IVARA_FOUR_KIT=Object.freeze({meta,casts:{sleep,zipline,artemis},features:['dynamic-zipline'],hooks:{
 pawnCaptureDirections(g,seat,p,from,ctx){if(p.type!=='p'||p.seat!==seat||ctx.localRank(seat,from)<8)return [];
  const [fx,fy]=ctx.FORWARD[seat],[rx,ry]=ctx.RIGHT[seat];return [[-fx+rx,-fy+ry],[-fx-rx,-fy-ry]];}
}});
