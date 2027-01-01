const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Styanax',passive:'Phalange : un pion voisin orthogonal d’un autre pion propre résiste aux déplacements forcés des camps hostiles. Le partenaire n’est pas assimilé à ton camp.',spells:[
 spell('axios','Javelot d’Axios',3,3,2,'Depuis une de tes pièces, Roi compris, vise le premier hostile non royal sur une ligne droite ou diagonale dégagée à portée 3. Repousse-le d’une case vers son camp ; si impossible, immobilise à son prochain tour sauf immunité.'),
 spell('tharros','Frappe de Tharros',2,4,5,'Cible un hostile non royal voisin orthogonal de ton camp. Retire ses protections, repousse-le vers son camp ou, si impossible, lui interdit la capture à son prochain tour sauf immunité.'),
 spell('laststand','Dernier rempart',1,0,11,'Choisis le représentant de la colonne locale depuis ta première rangée, avec au moins deux pièces de ton camp et aucun Roi hostile sur cette colonne. Détruit le pion hostile visible à portée 3 le plus proche de ta rangée initiale, puis repousse les autres ennemis de la colonne vers leur camp dans l’ordre des rangées locales des victimes. Au moins une destruction ou un recul requis.')
]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export function retreat(g,seat,ctx,from,board=g.board){
 const p=board[from];if(!hostile(g,seat,ctx,p)||!ctx.forceAllowed(g,p))return null;
 const [dx,dy]=ctx.FORWARD[p.seat],to=ctx.offset(from,-dx,-dy);
 return ctx.traversable(g,to,p.seat)&&!board[to]&&ctx.pawnLanding(p,to)&&!ctx.noStop?.(g,to,p.seat)&&ctx.cageStepAllowed?.(g,p,from,to)!==false?to:null;
}
export function axiosTargets(g,seat,ctx,from){
 if(!own(g,seat,ctx,g.board[from]))return [];
 const result=[];
 for(const [dx,dy] of ctx.KING)for(let n=1;n<=3;n++){
  const to=ctx.offset(from,dx*n,dy*n);if(!ctx.traversable(g,to,seat))break;
  const q=g.board[to];if(!q){if(ctx.alchemicalStops(g,to,seat))break;continue;}
  if(hostile(g,seat,ctx,q)&&(retreat(g,seat,ctx,to)||!ctx.blocksImmobilization(g,q,seat)))result.push(to);
  if(ctx.inRift(g,q)!==ctx.inRift(g,g.board[from])&&!ctx.alchemicalStops(g,to,seat))continue;
  break;
 }
 return result;
}
export function tharrosTargets(g,seat,ctx){
 return Object.entries(g.board).filter(([s,p])=>hostile(g,seat,ctx,p)&&ctx.ORTH.some(([dx,dy])=>own(g,seat,ctx,g.board[ctx.offset(s,dx,dy)]))&&(ctx.hasProtection(g,p,s)||retreat(g,seat,ctx,s)||!ctx.blocksNoCapture(g,p))).map(([s])=>s);
}
export function lastStandPlans(g,seat,ctx){
 const result=[];
 for(let file=1;file<=14;file++){
  const line=ctx.squares.filter(s=>ctx.localFile(seat,s)===file).sort((a,b)=>ctx.localRank(seat,a)-ctx.localRank(seat,b));
  const sources=line.filter(s=>own(g,seat,ctx,g.board[s]));
  if(sources.length<2||line.some(s=>g.board[s]?.type==='k'&&ctx.enemy(g,seat,g.board[s].seat)))continue;
  const from=line.find(s=>ctx.traversable(g,s,seat));if(!from)continue;
  const foes=line.filter(s=>hostile(g,seat,ctx,g.board[s]));
  const pawn=foes.find(s=>g.board[s].type==='p'&&sources.some(a=>{
   const i=line.indexOf(a),j=line.indexOf(s);if(Math.abs(i-j)>3||!ctx.traversable(g,s,seat)||ctx.cageStepAllowed?.(g,g.board[a],a,s)===false)return false;
   return line.slice(Math.min(i,j)+1,Math.max(i,j)).every(t=>ctx.traversable(g,t,seat)&&(!g.board[t]||ctx.inRift(g,g.board[t])!==ctx.inRift(g,g.board[a]))&&!ctx.alchemicalStops(g,t,seat)&&ctx.cageStepAllowed?.(g,g.board[a],a,t)!==false);
  }));
  const board={...g.board},moves=[];
  if(pawn)delete board[pawn];
  for(const src of foes.filter(s=>s!==pawn).sort((a,b)=>ctx.localRank(board[a].seat,a)-ctx.localRank(board[b].seat,b)||ctx.localRank(seat,a)-ctx.localRank(seat,b))){
   const to=retreat(g,seat,ctx,src,board);if(to){board[to]=board[src];delete board[src];moves.push([src,to]);}
  }
  if(pawn||moves.length)result.push({...intent('laststand',from,from,'lastStandFile'),pawn,moves});
 }
 return result;
}
export const STYANAX_FOUR_KIT={meta,features:['timed-status'],casts:{
 axios:{operations:['axiosRetreat'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>axiosTargets(g,seat,ctx,from).map(to=>intent('axios',from,to,'axiosRetreat')));}},
 tharros:{operations:['tharrosPurge'],generate(g,seat,ctx){return tharrosTargets(g,seat,ctx).map(s=>intent('tharros',s,s,'tharrosPurge'));}},
 laststand:{operations:['lastStandFile'],generate:lastStandPlans}
},hooks:{blocksForce(g,p,source,ctx){
 if(p.type!=='p'||!ctx.enemy(g,p.seat,source))return false;
 const s=Object.entries(g.board).find(([,q])=>q.id===p.id)?.[0];
 return !!s&&ctx.ORTH.some(([dx,dy])=>{const q=g.board[ctx.offset(s,dx,dy)];return q?.type==='p'&&own(g,p.seat,ctx,q);});
}}};
