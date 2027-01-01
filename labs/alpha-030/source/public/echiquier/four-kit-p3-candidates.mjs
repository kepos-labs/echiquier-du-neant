// Experimental P3 action planners ONLY. Do not import into FOUR_KITS until
// every spell+passive of its kit and all required operation semantics are verified.
// This module performs no mutations, no legality simulation, no public registration.
const spells=Object.freeze({
 transposition:Object.freeze({id:'transposition',name:'Transposition',uses:2,cd:5,unlock:5,desc:'Échange deux propres unités non royales mobiles, sans capture ni activation d’un relais.'}),
 sleep:Object.freeze({id:'sleep',name:'Flèche de sommeil',uses:3,cd:3,unlock:2,desc:'Immobilise un hostile non royal au prochain tour de la victime, depuis une propre pièce non royale sur une diagonale dégagée à portée 3.'}),
 artemis:Object.freeze({id:'artemis',name:'Arc d’Artémis',uses:1,cd:0,unlock:12,desc:'Élimine à distance un pion, Cavalier ou Fou hostile sur une diagonale dégagée à portée 3 depuis une propre pièce non royale.'})
});
const intent=(id,from,to,operation)=>({intent:{kind:'spell',spellId:id,from,to},operation});
const token=p=>!!(p.token||p.invocation||p.special);
const ownMobile=(g,seat,p,ctx)=>p.seat===seat&&p.type!=='k'&&!token(p)&&!ctx.blinded(g,p);
const hostile=(g,seat,p,ctx)=>!!p&&p.type!=='k'&&!token(p)&&g.active.includes(p.seat)&&ctx.enemy(g,seat,p.seat);
function ready(g,seat,id,ctx){const p=ctx.powerStatus(g,seat).find(s=>s.id===id);return !!p&&p.remaining>0&&!p.wait&&!p.unlockWait;}
export function planLokiActions(g,seat,ctx){
 if(!g.active.includes(seat)||!ready(g,seat,'transposition',ctx))return [];
 const units=Object.entries(g.board).filter(([s,p])=>ctx.traversable(g,s)&&ownMobile(g,seat,p,ctx));const result=[];
 for(const [from,p] of units)for(const [to,q] of units)if(from!==to&&ctx.pawnLanding(p,to)&&ctx.pawnLanding(q,from)&&ctx.ownAdvanceLegal(g,p,from,to)&&ctx.ownAdvanceLegal(g,q,to,from))result.push(intent('transposition',from,to,'swap'));
 return result;
}
export function planIvaraActions(g,seat,ctx){
 if(!g.active.includes(seat))return [];const sleep=ready(g,seat,'sleep',ctx),artemis=ready(g,seat,'artemis',ctx);if(!sleep&&!artemis)return [];
 const result=[];
 for(const [from,p] of Object.entries(g.board))if(ownMobile(g,seat,p,ctx))for(const [dx,dy] of ctx.DIAG)for(let n=1;n<=3;n++){
  const to=ctx.offset(from,dx*n,dy*n);if(!to||!ctx.traversable(g,to))break;const q=g.board[to];if(!q)continue;
  if(hostile(g,seat,q,ctx)){
   if(sleep)result.push(intent('sleep',from,to,'blind'));
   // Actual 1v1 uses destroy, not a capture: do NOT reuse remote capture,
   // do NOT credit capture/grave/Parade. Protection/bypass policy belongs to
   // the explicitly reviewed four-seat destruction operation, not this planner.
   if(artemis&&['p','n','b'].includes(q.type))result.push(intent('artemis',from,to,'destroy'));
  }
  break; // any piece, even teammate or statue, stops the ray
 }
 return result;
}
export const FOUR_P3_CANDIDATES=Object.freeze({
 loki:Object.freeze({id:'loki',name:'Loki',spells:Object.freeze([spells.transposition]),actions:planLokiActions,admissible:false,missing:Object.freeze(['passive','decoy','disarm'])}),
 ivara:Object.freeze({id:'ivara',name:'Ivara',spells:Object.freeze([spells.sleep,spells.artemis]),actions:planIvaraActions,admissible:false,missing:Object.freeze(['passive','zipline','destroy operation and explicit protection policy'])})
});
