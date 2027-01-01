const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Baruuk',passive:'Retenue : 4 au départ. Chaque vraie capture hostile d’une pièce de ton camp (hors invocation) ou Esquive retire 1. Berceuse retire 1 par cible éligible, au plus 2. Minimum 0.',spells:[
 spell('elude','Esquive',3,3,2,'Une de tes pièces sauf Roi et Dame est protégée contre les captures de portée géométrique 2 ou moins, sauf Roi et contournement de protection, jusqu’au début de ton deuxième prochain tour. Retenue −1.'),
 spell('lull','Berceuse',2,5,5,'Centre sur une de tes pièces. Immobilise au plus deux voisins hostiles non royaux orthogonaux éligibles pour leur prochain tour; priorité locale avant, arrière, droite, gauche. Retenue −1 par cible.'),
 spell('serenestorm','Tempête sereine',1,0,8,'Retenue 0 requise. Depuis une de tes pièces non royales, indique une direction parmi les huit voisines. Les trois premières cases de la ligne, arrêt au terrain solide, ciblent les ennemis non royaux du plus éloigné au plus proche. Repousse chaque cible vers son propre camp jusqu’à deux cases; si moins de deux, immobilisation pendant deux tours personnels sauf immunité.')
]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export function lullTargets(g,seat,ctx,from){
 if(!own(g,seat,ctx,g.board[from]))return [];
 const [fx,fy]=ctx.FORWARD[seat],[rx,ry]=ctx.RIGHT[seat];
 return [[fx,fy],[-fx,-fy],[rx,ry],[-rx,-ry]].map(([x,y])=>g.board[ctx.offset(from,x,y)]).filter(p=>hostile(g,seat,ctx,p)&&!ctx.blocksImmobilization(g,p,seat)).slice(0,2);
}
export function serenePlan(g,seat,ctx,from,to){
 const p=g.board[from];
 if(g.restraints?.[seat]!==0||!own(g,seat,ctx,p)||p.type==='k')return null;
 const direction=ctx.KING.find(([dx,dy])=>ctx.offset(from,dx,dy)===to);if(!direction)return null;
 const [dx,dy]=direction,targets=[],board={...g.board},moves=[],freeze=[];
 for(let n=1;n<=3;n++){
  const s=ctx.offset(from,dx*n,dy*n);if(!ctx.traversable(g,s))break;
  if(hostile(g,seat,ctx,board[s]))targets.push(s);
 }
 for(const src of targets.reverse()){
  const victim=board[src],[fx,fy]=ctx.FORWARD[victim.seat];
  let dest=src,steps=0;
  if(ctx.forceAllowed(g,victim))for(let n=1;n<=2;n++){
   const t=ctx.offset(src,-fx*n,-fy*n);
   // The scan belongs to Baruuk; the forced landing/path belongs to the victim.
   if(!ctx.traversable(g,t,victim.seat)||board[t]||!ctx.pawnLanding(victim,t)||ctx.noStop?.(g,t,victim.seat)||ctx.cageStepAllowed?.(g,victim,src,t)===false)break;
   dest=t;steps=n;if(ctx.alchemicalStops(g,t,victim.seat))break;
  }
  if(steps){delete board[src];board[dest]=victim;moves.push([src,dest]);}
  if(steps<2&&!ctx.blocksImmobilization(g,victim,seat))freeze.push(dest);
 }
 return moves.length||freeze.length?{moves,freeze}:null;
}
export const BARUUK_FOUR_KIT={meta,features:['timed-status','restraint-resource'],casts:{
 elude:{operations:['grantElude'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>own(g,seat,ctx,p)&&!['k','q'].includes(p.type)).map(([s])=>intent('elude',s,s,'grantElude'));}},
 lull:{operations:['lullNeighbors'],generate(g,seat,ctx){return Object.keys(g.board).filter(s=>lullTargets(g,seat,ctx,s).length).map(s=>intent('lull',s,s,'lullNeighbors'));}},
 serenestorm:{operations:['sereneRetreat'],generate(g,seat,ctx){if(g.restraints?.[seat]!==0)return [];return Object.entries(g.board).filter(([,p])=>own(g,seat,ctx,p)&&p.type!=='k').flatMap(([from])=>ctx.KING.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(to=>to&&serenePlan(g,seat,ctx,from,to)).map(to=>intent('serenestorm',from,to,'sereneRetreat')));}}
}};
