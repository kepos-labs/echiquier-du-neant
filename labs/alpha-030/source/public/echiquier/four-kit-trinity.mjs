/** Native Trinity kit. Only the local experimental registry can admit it. */
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={
 name:'Trinity',
 passive:'Lien vital : tes propres pions sur les huit cases autour de ton Roi ignorent les immobilisations et déplacements forcés des camps hostiles. Les pions de ton partenaire ne bénéficient pas du lien.',
 spells:[
  spell('well','Puits de vie',3,3,2,'Choisis un de tes pions. Il est protégé contre les captures par pions jusqu’au début de ton deuxième prochain tour personnel.'),
  spell('vampire','Vampire d’énergie',2,4,5,'Marque une pièce hostile autre que le Roi, sans limite de portée, jusqu’au début de ton deuxième prochain tour personnel. Si ton camp la capture effectivement, récupère une charge de Puits de vie (max. 3) et réduis tes CD en cours de 2 sans avancer les déblocages.'),
  spell('blessing','Bénédiction',1,0,11,'Activation globale : jusqu’à ton prochain tour personnel, tes pièces autres que le Roi sont protégées contre les captures par pions et pièces mineures lorsqu’elles se trouvent dans tes sept premières rangées locales.')
 ]
};
const cast=(id,operation,select)=>({operations:[operation],generate(g,seat,ctx){
 return Object.entries(g.board).filter(([s,p])=>select(g,seat,p,ctx)).map(([s])=>({intent:{kind:'spell',spellId:id,from:s,to:s},operation}));
}});
const linked=(g,p,source,ctx)=>{
 if(p.type!=='p'||!ctx.enemy(g,p.seat,source))return false;
 const s=Object.entries(g.board).find(([,unit])=>unit.id===p.id)?.[0];
 return !!s&&ctx.KING.some(([dx,dy])=>{const neighbor=g.board[ctx.offset(s,dx,dy)];return neighbor?.seat===p.seat&&neighbor.type==='k';});
};
export const TRINITY_FOUR_KIT=Object.freeze({
 meta,features:['timed-status'],
 casts:{
  well:cast('well','grantTypedPawnGuard',(g,seat,p)=>p.seat===seat&&p.type==='p'),
  vampire:cast('vampire','markVampire',(g,seat,p,ctx)=>ctx.enemy(g,seat,p.seat)&&p.type!=='k'&&!ctx.isInvocation(p)),
  blessing:cast('blessing','grantHalfGuard',(g,seat,p)=>p.seat===seat&&p.type==='k')
 },
 hooks:{
  blocksForce:linked,blocksImmobilization:linked,
  onCapture:({g,p,victim,slots,events,enemy})=>{
   const seat=p.seat;
   if(!slots||!enemy(g,seat,victim.seat)||!g.statusBook?.[victim.id]?.some(row=>row.kind==='vampire'&&row.source===seat&&row.until>g.turns[seat]))return;
   const own=slots[seat],before=own.well.remaining;
   own.well.remaining=Math.min(3,before+1);
   const reduced={};
   for(const [id,slot] of Object.entries(own)){
    const old=slot.readyAt,next=Math.max(slot.unlockAt,g.turns[seat]+1,old-2);slot.readyAt=next;
    reduced[id]=Math.max(0,old-next);
   }
   events.push({kind:'refund',effect:'vampire',seat,charges:own.well.remaining-before,cdReduction:reduced});
  }
 }
});
