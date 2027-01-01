const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Gara',passive:'Éclat de verre : quand tes murs expirent ou sont brisés par Lame brisée, les ennemis non royaux orthogonalement voisins ne peuvent pas capturer à leur prochain tour.',spells:[
 spell('splinter','Tempête d’éclats',3,3,2,'Une de tes pièces sauf Roi et Dame est protégée contre les captures de pions jusqu’au début de ton deuxième prochain tour.'),
 spell('vitrify','Vitrification de masse',2,4,5,'Deux cases vides sans terrain, orthogonalement voisines d’une même pièce de ton camp. Crée deux murs de verre solides jusqu’au début de ton deuxième prochain tour. Une seule paire active.'),
 spell('shatter','Lame brisée',1,0,12,'Brise tous tes murs ou, sans mur, choisis une propre pièce et une coupe de deux cases orthogonales vides ou hostiles non royales. Détruit un pion hostile adjacent au choix, immobilise les autres hostiles non royaux adjacents. La destruction ne vaut pas capture; briser les murs déclenche Éclat de verre.')
]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const intent=(spellId,from,to,operation,extra={})=>({intent:{kind:'spell',spellId,from,to,...extra},operation});
export const ownGlass=(g,seat)=>(g.glassWalls??[]).filter(w=>w.owner===seat).map(w=>w.square).sort();
export const adjacentHostiles=(g,seat,ctx,cells)=>Object.entries(g.board).filter(([s,p])=>hostile(g,seat,ctx,p)&&cells.some(t=>ctx.ORTH.some(([dx,dy])=>ctx.offset(t,dx,dy)===s)));
export function shatterPlans(g,seat,ctx){
 const result=[],walls=ownGlass(g,seat);
 const collect=(cells,from,first,mode)=>{
  const neighbors=adjacentHostiles(g,seat,ctx,cells),pawns=neighbors.filter(([,p])=>p.type==='p');
  for(const to of pawns.length?pawns.map(([s])=>s):[cells[0]]){
   const candidate=mode==='wall'?intent('shatter',to,to,'shatterWalls'):intent('shatter',from,to,'shatterCut',{direction:first});
   result.push({...candidate,cells,remove:mode==='wall'?walls:[],destroy:pawns.length?to:null,freeze:neighbors.filter(([s])=>!pawns.length||s!==to).map(([s])=>s)});
  }
 };
 if(walls.length){collect(walls,null,null,'wall');return result;}
 for(const [from,p] of Object.entries(g.board))if(own(g,seat,ctx,p))for(const [dx,dy] of ctx.ORTH){
  const first=ctx.offset(from,dx,dy),second=ctx.offset(from,2*dx,2*dy),cells=[first,second];
  if(cells.every(s=>ctx.traversable(g,s)&&(!g.board[s]||hostile(g,seat,ctx,g.board[s]))))collect(cells,from,first,'cut');
 }
 return result;
}
export function vitrifyPairs(g,seat,ctx){
 if(ownGlass(g,seat).length)return [];
 const pairs=new Map();
 for(const [from,p] of Object.entries(g.board))if(own(g,seat,ctx,p)){
  const cells=ctx.ORTH.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(t=>ctx.canPlaceGlass(g,t));
  for(const a of cells)for(const b of cells)if(a!==b)pairs.set(a+':'+b,[a,b]);
 }
 return [...pairs.values()];
}
export const GARA_FOUR_KIT={meta,features:['timed-status','glass-terrain'],casts:{
 splinter:{operations:['grantSplinter'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>own(g,seat,ctx,p)&&!['k','q'].includes(p.type)).map(([s])=>intent('splinter',s,s,'grantSplinter'));}},
 vitrify:{operations:['placeGlass'],generate(g,seat,ctx){return vitrifyPairs(g,seat,ctx).map(([a,b])=>intent('vitrify',a,b,'placeGlass'));}},
 shatter:{operations:['shatterWalls','shatterCut'],generate(g,seat,ctx){return shatterPlans(g,seat,ctx);}}
}};
