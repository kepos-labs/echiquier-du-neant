const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Garuda',passive:'Soif de sang : chaque vraie capture classique hostile d’une de tes pièces hors pion/invocation réduit tes CD de 1 sans avancer les T.',spells:[
 spell('mirror','Miroir d’effroi',3,3,2,'Déplace une propre pièce sauf Roi et Dame d’une ou deux cases droit devant, libres. Jusqu’au début du deuxième prochain tour, les ennemis dont la rangée de départ est devant la pièce protégée dans son orientation ne peuvent la capturer, sauf contournement de protection.'),
 spell('bloodletting','Saignée',2,5,5,'Sacrifie un de tes pions réels puis déplace une autre propre pièce non royale vers une case libre selon son mouvement classique sans capture à portée 2, trajet légal, sans roque, promotion ni téléportation.'),
 spell('talons','Serres chercheuses',1,0,12,'Choisis deux hostiles réels non royaux attaqués géométriquement par tes pièces non royales, ou deux fois le même. Pendant leurs deux prochains tours, ces pièces ne peuvent volontairement diminuer leur rangée dans ton orientation.')
]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const intent=(spellId,from,to,operation,extra={})=>({intent:{kind:'spell',spellId,from,to,...extra},operation});
export function mirrorTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,ctx,p)||['k','q'].includes(p.type)||ctx.blinded(g,p))return [];
 const [dx,dy]=ctx.FORWARD[seat],out=[];
 for(let n=1;n<=2;n++){
  const to=ctx.offset(from,dx*n,dy*n);if(!ctx.traversable(g,to,seat))break;
  const q=g.board[to];if(q){if(ctx.inRift(g,q)!==ctx.inRift(g,p)&&!ctx.alchemicalStops(g,to,seat))continue;break;}
  if(ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to))out.push(to);
  if(ctx.alchemicalStops(g,to,seat))break;
 }
 return out;
}
const bloodQuiet=(g,seat,ctx,mover)=>ctx.classicalQuiet(g,seat,mover).filter(({from,to})=>{
 const p=g.board[from],n=Math.max(Math.abs(ctx.localRank(seat,from)-ctx.localRank(seat,to)),Math.abs(ctx.localFile(seat,from)-ctx.localFile(seat,to)));
 return own(g,seat,ctx,p)&&p.type!=='k'&&n<=2&&ctx.pawnLanding(p,to);
});
export function bloodlettingAllowed(g,seat,ctx,i){const p=g.board[i.sacrifice];return i.from!==i.sacrifice&&own(g,seat,ctx,p)&&p.type==='p'&&bloodQuiet(g,seat,ctx,i.from).some(a=>a.to===i.to);}
export function bloodlettingPlans(g,seat,ctx){
 const pawns=Object.entries(g.board).filter(([,p])=>own(g,seat,ctx,p)&&p.type==='p').map(([s])=>s);
 const quiet=bloodQuiet(g,seat,ctx);
 return pawns.flatMap(sacrifice=>quiet.filter(q=>q.from!==sacrifice).map(({from,to})=>intent('bloodletting',from,to,'bloodlettingMove',{sacrifice})));
}
export function talonsTargets(g,seat,ctx){
 return Object.entries(g.board).filter(([s,p])=>hostile(g,seat,ctx,p)&&ctx.attackedByOwnNonRoyal(g,seat,s)).map(([s])=>s);
}
export const GARUDA_FOUR_KIT={meta,features:['timed-status'],casts:{
 mirror:{operations:['mirrorGuard'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>mirrorTargets(g,seat,ctx,from).map(to=>intent('mirror',from,to,'mirrorGuard')));}},
 bloodletting:{operations:['bloodlettingMove'],generate:bloodlettingPlans},
 talons:{operations:['talonsPair'],generate(g,seat,ctx){const targets=talonsTargets(g,seat,ctx);return targets.flatMap(from=>targets.map(to=>intent('talons',from,to,'talonsPair')));}}
},hooks:{onCaptured({g,p,victim,slots,events,enemy,spellId}){
 if(spellId||victim.type==='p'||!enemy(g,p.seat,victim.seat))return;
 const reduced={};for(const [id,slot] of Object.entries(slots[victim.seat])){const prev=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,g.turns[victim.seat],prev-1);reduced[id]=Math.max(0,prev-slot.readyAt);}
 events.push({kind:'refund',effect:'bloodThirst',seat:victim.seat,cdReduction:reduced});
}}};
