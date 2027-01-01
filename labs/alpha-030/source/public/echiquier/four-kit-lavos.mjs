const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Lavos',passive:'Catalyseur universel : chaque capture classique effective d’une pièce hostile autre que pion réduit tes CD en cours de 1, sans raccourcir les déblocages.',spells:[
 spell('ophidian','Morsure ophidienne',3,3,2,'Une de tes pièces cible un hostile non royal sur une diagonale dégagée à portée 2. La cible ne peut capturer à son prochain tour personnel, sauf immunité. Réduit le CD de Ruée de fiole de 1 sans accélérer T.'),
 spell('vial','Ruée de fiole',2,4,5,'Déplace une propre pièce sauf Roi/Dame exactement deux cases orthogonales, trajet libre. Départ et passage sans terrain reçoivent des cases alchimiques jusqu’au début de ton deuxième prochain tour. Les camps hostiles peuvent y entrer, mais s’y arrêtent et ne peuvent attaquer au-delà.'),
 spell('probe','Sonde de transmutation',1,0,11,'Choisis Rangée/Colonne contenant une pièce non royale de ton camp et aucun Roi hostile. Repousse chaque hostile d’une case vers son propre camp, le plus près de celui-ci d’abord. Remet tes CD courants à zéro sans accélérer T et restitue une charge de Morsure seulement si épuisée. Possible même sans hostile.')
]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const cast=(spellId,from,to,operation,mode)=>({intent:{kind:'spell',spellId,from,to,...(mode?{mode}:{})},operation});
export function ophidianTargets(g,seat,ctx,from){
 if(!own(g,seat,ctx,g.board[from]))return [];
 const result=[];for(const [dx,dy] of ctx.DIAG)for(let n=1;n<=2;n++){
  const to=ctx.offset(from,n*dx,n*dy);if(!ctx.traversable(g,to,seat))break;
  const q=g.board[to];if(q){if(hostile(g,seat,ctx,q))result.push(to);if(ctx.inRift(g,q)===ctx.inRift(g,g.board[from]))break;}if(ctx.alchemicalStops(g,to,seat))break;
 }return result;
}
export function vialTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,ctx,p)||['k','q'].includes(p.type)||ctx.blinded(g,p)||!ctx.canPlaceAlchemy(g,from))return [];
 const result=[];for(const [dx,dy] of ctx.ORTH){const mid=ctx.offset(from,dx,dy),to=ctx.offset(from,2*dx,2*dy);
  if(ctx.available(g,mid,seat)&&ctx.canPlaceAlchemy(g,mid)&&ctx.available(g,to,seat)&&ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to))result.push(to);
 }return result;
}
const globalLine=(s,mode)=>mode==='rank'?s.slice(1):s[0];
const SEATS=['s','e','n','w'];
const relative=(seat,other)=>(SEATS.indexOf(other)-SEATS.indexOf(seat)+4)%4;
export function probePlans(g,seat,ctx){
 const plans=[];
 for(const mode of ['rank','file']){
  const lines=new Map();for(const [s,p] of Object.entries(g.board))if(own(g,seat,ctx,p)&&p.type!=='k'){
   const key=globalLine(s,mode);if(!lines.has(key))lines.set(key,[]);lines.get(key).push(s);
  }
  for(const [key,anchors] of [...lines.entries()].sort(([a],[b])=>a.localeCompare(b))){
   const line=Object.keys(g.board).filter(s=>globalLine(s,mode)===key);if(line.some(s=>g.board[s].type==='k'&&ctx.enemy(g,seat,g.board[s].seat)))continue;
   const from=anchors.sort((a,b)=>ctx.localRank(seat,a)-ctx.localRank(seat,b)||ctx.localFile(seat,a)-ctx.localFile(seat,b))[0];
   const foes=line.filter(s=>hostile(g,seat,ctx,g.board[s])).sort((a,b)=>{
    const A=g.board[a].seat,B=g.board[b].seat;return ctx.localRank(A,a)-ctx.localRank(B,b)||relative(seat,A)-relative(seat,B)||ctx.localFile(A,a)-ctx.localFile(B,b);
   });
   const board={...g.board},moves=[];for(const src of foes){const q=board[src];if(!ctx.forceAllowed(g,q))continue;const [dx,dy]=ctx.FORWARD[q.seat],to=ctx.offset(src,-dx,-dy);
    if(!ctx.traversable(g,to,q.seat)||board[to]||!ctx.pawnLanding(q,to)||ctx.noStop?.(g,to,q.seat)||ctx.cageStepAllowed?.(g,q,src,to)===false)continue;board[to]=q;delete board[src];moves.push([src,to]);
   }
   plans.push({...cast('probe',from,from,'probeLine',mode),moves});
  }
 }return plans;
}
function reduce(g,seat,slots,events,ids,amount,effect){const reduction={};for(const id of ids){const slot=slots[seat][id],before=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,g.turns[seat]+1,before-amount);reduction[id]=Math.max(0,before-slot.readyAt);}events.push({kind:'refund',effect,seat,cdReduction:reduction});}
export function ophidianRefund(g,seat,slots,events){reduce(g,seat,slots,events,['vial'],1,'ophidianRefund');}
export function probeRefund(g,seat,slots,events){const own=slots[seat],before=own.ophidian.remaining;reduce(g,seat,slots,events,Object.keys(own),Infinity,'probeReset');if(before===0){own.ophidian.remaining=1;events.push({kind:'refund',effect:'probeCharge',seat,charges:1});}}
export const LAVOS_FOUR_KIT={meta,features:['timed-status','alchemical-terrain'],casts:{
 ophidian:{operations:['ophidianBite'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>ophidianTargets(g,seat,ctx,from).map(to=>cast('ophidian',from,to,'ophidianBite')));}},
 vial:{operations:['vialRush'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>vialTargets(g,seat,ctx,from).map(to=>cast('vial',from,to,'vialRush')));}},
 probe:{operations:['probeLine'],generate:probePlans}
},hooks:{onCapture({g,p,victim,spellId,enemy,slots,events}){if(!spellId&&victim.type!=='p'&&enemy(g,p.seat,victim.seat))reduce(g,p.seat,slots,events,Object.keys(slots[p.seat]),1,'lavosRefund');}}};
