const sp=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Nidus',passive:'Mutation : un de tes pions arrivant réellement à la neuvième rangée locale par un coup classique peut devenir Cavalier ou rester pion, sans tour supplémentaire. La formation de 22 unités contient 14 pions, aucune Dame.',spells:[
 sp('virulence','Virulence',3,3,2,'Choisis un pion propre mobile puis un second de la même colonne locale, ou le même : chacun avance simultanément d’une case libre. Ni capture, ni mutation/promotion, ni en passant.'),
 sp('larva','Larve',2,4,5,'Case vide sans terrain : attire un pion propre ou hostile adjacent admissible, orthogonaux avant diagonaux puis coordonnées locales. Le partenaire n’est pas ciblé. Gèle le pion hostile à son prochain tour.'),
 sp('ravenous','Voracité',1,0,11,'Zone complète 3×3 sans Roi ni terrain : les pions de ton siège situés dans les neuf cases peuvent aussi capturer et menacer directement devant eux, jusqu’au début du deuxième prochain tour.')
]};
const cast=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export const ravenousPawn=(g,p,s)=>p?.type==='p'&&g.infested?.[s]?.owner===p.seat;
export function virulencePlan(g,seat,ctx,from,to){
 const src=from===to?[from]:[from,to];if(src.length===2&&ctx.localFile(seat,from)!==ctx.localFile(seat,to))return null;
 const moves=[];for(const s of src){const p=g.board[s],dst=ctx.offset(s,...ctx.FORWARD[seat]);if(p?.seat!==seat||p.type!=='p'||ctx.isInvocation(p)||ctx.blinded(g,p)||!ctx.available(g,dst,seat)||!ctx.pawnLanding(p,dst)||!ctx.ownAdvanceLegal(g,p,s,dst)||!ctx.cageStepAllowed(g,p,s,dst))return null;moves.push([s,dst]);}return moves;
}
export function larvaPlan(g,seat,ctx,to){if(!ctx.canPlaceDecoy(g,to))return null;const rank=(s)=>ctx.localRank(seat,s),file=(s)=>ctx.localFile(seat,s);
 const candidates=ctx.KING.map(([dx,dy])=>({from:ctx.offset(to,dx,dy),weight:Math.abs(dx)+Math.abs(dy)})).filter(({from})=>{const p=g.board[from];return p?.type==='p'&&!ctx.isInvocation(p)&&(p.seat===seat||ctx.enemy(g,seat,p.seat))&&ctx.forceAllowed(g,p)&&ctx.available(g,to,p.seat)&&ctx.pawnLanding(p,to)&&ctx.cageStepAllowed(g,p,from,to);});
 candidates.sort((a,b)=>a.weight-b.weight||file(a.from)-file(b.from)||rank(a.from)-rank(b.from));return candidates[0]?.from??null;
}
export function ravenousCells(g,seat,ctx,centre){const cells=[centre,...ctx.KING.map(([dx,dy])=>ctx.offset(centre,dx,dy))];return cells.every(s=>ctx.sarynTerrainFree(g,s)&&g.board[s]?.type!=='k')?cells:[];}
export const NIDUS_HELD_KIT={meta,features:['timed-status','infested-terrain'],casts:{
 virulence:{operations:['nidusVirulence'],generate(g,seat,ctx){const pawns=Object.keys(g.board).filter(s=>g.board[s]?.seat===seat&&g.board[s].type==='p');return pawns.flatMap(from=>pawns.filter(to=>virulencePlan(g,seat,ctx,from,to)).map(to=>cast('virulence',from,to,'nidusVirulence')));}},
 larva:{operations:['nidusLarva'],generate(g,seat,ctx){return ctx.squares.filter(s=>larvaPlan(g,seat,ctx,s)).map(s=>cast('larva',s,s,'nidusLarva'));}},
 ravenous:{operations:['nidusRavenous'],generate(g,seat,ctx){return ctx.squares.filter(s=>ravenousCells(g,seat,ctx,s).length).map(s=>cast('ravenous',s,s,'nidusRavenous'));}}
}};
