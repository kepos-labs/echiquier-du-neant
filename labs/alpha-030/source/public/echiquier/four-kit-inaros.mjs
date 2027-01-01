const sp=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Inaros',passive:'Armure de scarabées : tes Tours et Dames ignorent les réductions de portée et interdictions de capture. Elles ne sont ni incapturables, ni immunisées contre immobilisation ou force.',spells:[sp('desiccate','Dessiccation',3,3,2,'Centre sur ta pièce non royale. Les ennemis admissibles sur les trois cases immédiatement devant elle ne peuvent capturer à leur prochain tour personnel.'),sp('devour','Dévoration',2,5,5,'Depuis une pièce propre, attire un hostile non royal à exactement deux cases en ligne orthogonale sur la case intermédiaire libre. Immobilise-le à son prochain tour sauf immunité.'),sp('sandstorm','Tempête de sable',1,0,11,'Centre sur ta pièce hors Roi/Dame entre les rangs locaux 3 et 10. Les ennemis tournent simultanément dans le sens horaire entre slots admissibles. Les trous et amas coupent le cycle en arcs sans wrap. Immobilise aussi les hostiles non royaux voisins sauf immunités.')]};
const own=(g,seat,p,ctx)=>p?.seat===seat&&!ctx.isInvocation(p),foe=(g,seat,p,ctx)=>p&&p.type!=='k'&&ctx.enemy(g,seat,p.seat)&&!ctx.isInvocation(p);
export const heavyImmune=(g,p)=>!!p&&g.kits?.[p.seat]==='inaros'&&['r','q'].includes(p.type);
const a=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export function desiccateTargets(g,seat,ctx,from){const p=g.board[from];if(!own(g,seat,p,ctx)||p.type==='k')return [];const [fx,fy]=ctx.FORWARD[seat],[rx,ry]=ctx.RIGHT[seat];return [-1,0,1].map(i=>ctx.offset(from,fx+i*rx,fy+i*ry)).filter(s=>foe(g,seat,g.board[s],ctx)&&!ctx.blocksNoCapture(g,g.board[s]));}
export function devourPlan(g,seat,ctx,from,to){if(!own(g,seat,g.board[from],ctx)||!foe(g,seat,g.board[to],ctx))return null;const p=g.board[to],dir=ctx.ORTH.find(([dx,dy])=>ctx.offset(from,dx*2,dy*2)===to);if(!dir||!ctx.forceAllowed(g,p)||!ctx.traversable(g,to,seat)||ctx.cageStepAllowed?.(g,g.board[from],from,to)===false)return null;const mid=ctx.offset(from,...dir);return ctx.cageStepAllowed?.(g,g.board[from],from,mid)!==false&&ctx.cageStepAllowed?.(g,p,to,mid)!==false&&ctx.available(g,mid,seat)&&!ctx.alchemicalStops(g,mid,seat)&&ctx.available(g,mid,p.seat)&&ctx.pawnLanding(p,mid)?mid:null;}
const RING=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]];
export function sandstormPlan(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||['k','q'].includes(p.type)||ctx.localRank(seat,from)<3||ctx.localRank(seat,from)>10)return null;
 const [fx,fy]=ctx.FORWARD[seat],[rx,ry]=ctx.RIGHT[seat];
 const ring=RING.map(([x,y])=>ctx.offset(from,x*rx+y*fx,x*ry+y*fy)),geo=s=>s&&!['void','obstacle'].includes(ctx.fourCell(g,s));
 const slot=s=>geo(s)&&!g.noStops?.[s]&&!g.cages?.some(r=>r.cells.includes(s))&&!['glass','iceWall','pillar','stone'].includes(ctx.fourCell(g,s))&&!ctx.rotationReserved(g,s)&&!g.fires?.[s]&&!g.alchemical?.[s]&&!g.corrosion?.[s]&&(!g.board[s]||foe(g,seat,g.board[s],ctx)&&!ctx.inRift(g,g.board[s])&&ctx.forceAllowed(g,g.board[s]));
 const freeze=ring.filter(s=>foe(g,seat,g.board[s],ctx)&&!ctx.blocksImmobilization(g,g.board[s],seat)).map(s=>g.board[s].id);
 const circle=ring.every(geo),arcs=[];
 if(circle)arcs.push(ring.filter(slot));else{const first=ring.findIndex(s=>!geo(s));let arc=[];for(let i=1;i<=ring.length;i++){const s=ring[(first+i)%ring.length];if(!geo(s)){if(arc.length)arcs.push(arc);arc=[];}else if(slot(s))arc.push(s);}}
 if(arcs.reduce((n,arc)=>n+arc.length,0)<2)return null;
 const moves=[];
 for(const arc of arcs){if(arc.length<2)continue;if(circle){for(let i=0;i<arc.length;i++)if(g.board[arc[i]])moves.push([arc[i],arc[(i+1)%arc.length]]);}else{let vacant=!g.board[arc.at(-1)];for(let i=arc.length-2;i>=0;i--){const src=arc[i];if(g.board[src]&&vacant){moves.push([src,arc[i+1]]);vacant=true;}else vacant=!g.board[src];}}}
 if(moves.some(([src,dest])=>!ctx.pawnLanding(g.board[src],dest)))return null;
 return moves.length||freeze.length?{moves,freeze}:null;
}
export const INAROS_FOUR_KIT={meta,features:['timed-status'],casts:{
 desiccate:{operations:['inarosDesiccate'],generate(g,seat,ctx){return Object.keys(g.board).filter(from=>desiccateTargets(g,seat,ctx,from).length).map(s=>a('desiccate',s,s,'inarosDesiccate'));}},
 devour:{operations:['inarosDevour'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>ctx.ORTH.map(([dx,dy])=>ctx.offset(from,2*dx,2*dy)).filter(to=>to&&devourPlan(g,seat,ctx,from,to)).map(to=>a('devour',from,to,'inarosDevour')));}},
 sandstorm:{operations:['inarosSandstorm'],generate(g,seat,ctx){return Object.keys(g.board).filter(from=>sandstormPlan(g,seat,ctx,from)).map(s=>a('sandstorm',s,s,'inarosSandstorm'));}}
}};
