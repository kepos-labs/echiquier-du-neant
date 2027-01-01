const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Oberon',passive:'Renouveau : une pièce de ton camp qui termine un déplacement classique réel sur ton Sol béni purge ses malus éligibles. Les pièces du partenaire ne bénéficient pas de ce passif.',spells:[
 spell('smite','Châtiment',3,3,2,'Cible un hostile non royal à portée terrain 2 d’une propre pièce, sans rayon dégagé requis. Repousse-le d’une case vers son camp. Les pions hostiles orthogonalement voisins de son arrivée réelle ne peuvent capturer à leur prochain tour.'),
 spell('hallowed','Sol béni',3,3,4,'Choisis le centre d’une rangée locale de trois cases admissibles. Remplace ton ancien Sol béni et retire les feux et glaces hostiles présents; ne peut occuper une réservation, un autre terrain ou un Roi hostile. Jusqu’au début de ton troisième prochain tour, tes pièces présentes ignorent immobilisation et force hostiles.'),
 spell('reckoning','Jugement',1,0,12,'Avec ton Sol béni actif : activation globale, tous les hostiles non royaux sur ta zone ou orthogonalement voisins d’une de tes pièces dessus sont immobilisés à leur prochain tour. Sans zone, centre sur une de tes pièces, immobilise les hostiles non royaux orthogonalement voisins.')
]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export function blessedAt(g,p,s=null){
 const square=s??Object.entries(g.board).find(([,q])=>q.id===p.id)?.[0];
 return !!square&&!!g.blessedZones?.some(w=>w.owner===p.seat&&w.square===square);
}
export function hallowedCells(g,seat,ctx,from){
 const [dx,dy]=ctx.RIGHT[seat],cells=[ctx.offset(from,-dx,-dy),from,ctx.offset(from,dx,dy)];
 return cells.every(s=>ctx.canPlaceBlessed(g,s,seat))?cells:[];
}
export function smiteDestination(g,seat,ctx,from){
 const p=g.board[from];
 if(!hostile(g,seat,ctx,p)||!ctx.forceAllowed(g,p)||!Object.entries(g.board).some(([s,q])=>own(g,seat,ctx,q)&&ctx.terrainRange(g,s,from,2)))return null;
 const [dx,dy]=ctx.FORWARD[p.seat],to=ctx.offset(from,-dx,-dy);
 return ctx.available(g,to,p.seat)&&ctx.pawnLanding(p,to)?to:null;
}
export function reckoningTargets(g,seat,ctx,from){
 const zone=(g.blessedZones??[]).filter(w=>w.owner===seat).map(w=>w.square),p=g.board[from];
 if(zone.length){if(p?.seat!==seat||p.type!=='k')return [];}
 else if(!own(g,seat,ctx,p))return [];
 const adjacent=(a,b)=>ctx.ORTH.some(([dx,dy])=>ctx.offset(a,dx,dy)===b);
 return Object.entries(g.board).filter(([s,q])=>hostile(g,seat,ctx,q)&&!ctx.blocksImmobilization(g,q,seat)&&(zone.length?zone.includes(s)||zone.some(t=>own(g,seat,ctx,g.board[t])&&adjacent(t,s)):adjacent(from,s))).map(([,q])=>q);
}
export const OBERON_FOUR_KIT={meta,features:['timed-status','blessed-terrain'],casts:{
 smite:{operations:['smitePush'],generate(g,seat,ctx){return Object.keys(g.board).filter(s=>smiteDestination(g,seat,ctx,s)).map(s=>intent('smite',s,s,'smitePush'));}},
 hallowed:{operations:['hallowedLand'],generate(g,seat,ctx){return ctx.squares.filter(s=>hallowedCells(g,seat,ctx,s).length).map(s=>intent('hallowed',s,s,'hallowedLand'));}},
 reckoning:{operations:['reckoningArea'],generate(g,seat,ctx){return Object.keys(g.board).filter(s=>reckoningTargets(g,seat,ctx,s).length).map(s=>intent('reckoning',s,s,'reckoningArea'));}}
},hooks:{blocksForce:(g,p,source,ctx)=>ctx.enemy(g,p.seat,source)&&blessedAt(g,p),blocksImmobilization:(g,p,source,ctx)=>ctx.enemy(g,p.seat,source)&&blessedAt(g,p)}};
