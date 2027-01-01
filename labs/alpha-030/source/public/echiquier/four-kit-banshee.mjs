import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Banshee',passive:'Onde sourde : une capacité hostile ciblant directement un de tes Fous ou Dames, ou une de tes pièces sur leurs huit cases voisines, reçoit +1 CD au total, même si plusieurs Banshees sont concernées.',spells:[
 spell('sonicboom','Boom sonique',3,3,2,'Choisis une pièce non royale de ton camp et une direction orthogonale. Repousse d’une case les ennemis non royaux sur les deux premières cases, du plus éloigné au plus proche. Au moins une cible doit reculer.'),
 spell('sonar','Sonar',2,4,5,'Marque une pièce hostile non royale, sans limite de portée, jusqu’au début de ton deuxième prochain tour. Seules tes captures classiques ignorent ses protections, pas les interdictions de capture. Une capture effective marquée réduit tes CD en cours de 1.'),
 spell('silence','Silence',1,0,11,'Activation globale. Aucun camp hostile ne peut lancer de pouvoir pendant ses deux prochains tours personnels ; les CD décroissent et les coups classiques restent possibles.')
]};
const invocation=(ctx,p)=>ctx.isInvocation?.(p)??!!p.token;
export const sonarBypass=(g,attacker,victim)=>!!victim&&!victim.token&&g.kits?.[attacker.seat]==='banshee'&&statusAt(g.statusBook,g,victim.id,'sonar').some(row=>row.source===attacker.seat);
export const seatSilenced=(g,seat)=>!!g.statusBook&&Object.values(g.board).some(p=>p.seat===seat&&p.type==='k'&&statusAt(g.statusBook,g,p.id,'silence').length);
// Explicit selections, never inferred from incidental effect lists. The board
// is pre-action and each target can contribute at most one global surcharge.
const directFrom=new Set(['pull','mindcontrol','sonar','vampire','tharros','rotor','smite','thrall','spores','darkverse','ensnare','banish','wyrd','doom','petrify','rest','enchant','lantern']);
const directTo=new Set(['airburst','blind','blade','sleep','artemis','rhinocharge','condemn','axios','seek','neutralize','coil','ophidian','shuriken','fatalteleport','balefire','pillage','devour','whip','crystallize','sporesource','naraemagi','staff','lost','gallery','seasnares','feast','fusionstrike','deadhand','corebreaker','terror','soulpunch']);
const directPair=new Set(['crush','bolts','talons','curse','pleinair']);
export function bansheeTax(g,intent,ctx,operation=null){
 if(!g.active.some(s=>g.kits?.[s]==='banshee'&&ctx.enemy(g,g.turn,s)))return 0;
 // Shatter's selection is a pawn only when it destroys one; otherwise `to`
 // is a confirmation/direction sentinel, even if a hostile minor occupies it.
 const {spellId,from,to}=intent,targets=spellId==='takedown'?(from===to?[]:[from,to]):spellId==='remedium'?(operation==='urielRemedium'?[from]:[]):spellId==='ejection'?(g.brotherState?.holes.some(w=>w.owner===g.turn&&w.square===to)?[]:[to]):spellId==='clash'?(intent.mode==='destroy'?[to]:[]):spellId==='mend'?(operation==='equinoxMaim'?[from]:[]):spellId==='crucible'?(operation==='crucibleDestroy'?[to]:[]):['chakram','raksh','ulfrun','hakchum','mercy','razorwhirl','regurgitate'].includes(spellId)?[intent.target]:spellId==='shatter'?(g.board[to]?.type==='p'?[to]:[]):spellId==='reave'?[ctx.ORTH.map(([dx,dy])=>ctx.offset(from,dx,dy)).find(s=>s&&ctx.ORTH.some(([dx,dy])=>ctx.offset(s,dx,dy)===to))]:directPair.has(spellId)?[from,to]:directFrom.has(spellId)?[from]:directTo.has(spellId)?[to]:[];
 return Number(targets.some(s=>{const p=g.board[s];return p&&g.kits[p.seat]==='banshee'&&ctx.enemy(g,g.turn,p.seat)&&!invocation(ctx,p)&&[s,...ctx.KING.map(([x,y])=>ctx.offset(s,x,y))].some(t=>{const q=g.board[t];return q?.seat===p.seat&&['b','q'].includes(q.type)&&!invocation(ctx,q);});}));
}
export function sonicTransfers(g,seat,ctx,from,to){
 const p=g.board[from];if(!p||p.seat!==seat||p.type==='k'||invocation(ctx,p)||ctx.blinded(g,p))return [];
 const dir=ctx.ORTH.find(([x,y])=>ctx.offset(from,x,y)===to);if(!dir||!ctx.geometryTraversable(g,to))return [];
 const [dx,dy]=dir,far=ctx.offset(from,2*dx,2*dy),board={...g.board},moves=[];
 for(const cell of [far,to]){const victim=board[cell],dest=cell&&ctx.offset(cell,dx,dy);
  if(!ctx.geometryTraversable(g,cell)||!victim||victim.type==='k'||invocation(ctx,victim)||!ctx.enemy(g,seat,victim.seat)||!ctx.forceAllowed(g,victim)||!ctx.traversable(g,dest,victim.seat)||board[dest]||!ctx.pawnLanding(victim,dest)||ctx.cageStepAllowed?.(g,victim,cell,dest)===false)continue;
  board[dest]=victim;delete board[cell];moves.push([cell,dest]);
 }
 return moves;
}
const candidate=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export const BANSHEE_FOUR_KIT={meta,features:['timed-status'],casts:{
 sonicboom:{operations:['sonicPush'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>p.seat===seat&&p.type!=='k'&&!invocation(ctx,p)&&!ctx.blinded(g,p)).flatMap(([from])=>ctx.ORTH.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(to=>sonicTransfers(g,seat,ctx,from,to).length).map(to=>candidate('sonicboom',from,to,'sonicPush')));}},
 sonar:{operations:['markSonar'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>ctx.enemy(g,seat,p.seat)&&p.type!=='k'&&!invocation(ctx,p)).map(([s])=>candidate('sonar',s,s,'markSonar'));}},
 silence:{operations:['silenceSeats'],generate(g,seat){return Object.entries(g.board).filter(([,p])=>p.seat===seat&&p.type==='k').map(([s])=>candidate('silence',s,s,'silenceSeats'));}}
},hooks:{onCapture({g,p,victim,slots,events,spellId}){
 if(spellId||!sonarBypass(g,p,victim))return;
 const reduced={};for(const [id,slot] of Object.entries(slots[p.seat])){const old=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,g.turns[p.seat]+1,old-1);reduced[id]=Math.max(0,old-slot.readyAt);}
 events.push({kind:'refund',effect:'sonar',seat:p.seat,cdReduction:reduced});
}}};
