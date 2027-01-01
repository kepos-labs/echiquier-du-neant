import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Cyte-09',passive:'Tir d’embuscade : chaque capture classique effective d’une pièce hostile à distance géométrique de 3 ou plus réduit tes CD en cours de 1, sans accélérer les déblocages.',spells:[
 spell('seek','Repérage',3,3,2,'Une de tes pièces repère un hostile non royal aligné à portée 4, même masqué. Jusqu’au début de ton deuxième prochain tour, tes Tours/Fous/Dame peuvent capturer la cible à travers un obstacle franchissable au maximum, jamais un Roi ; portée classique applicable, sans extension des attaques.'),
 spell('resupply','Ravitaillement',2,4,5,'Une de tes pièces sauf Roi/Dame est ravitaillée jusqu’à la fin de ton deuxième prochain tour. Sa prochaine vraie capture classique contourne les protections non absolues, sans contourner les interdictions de capture. Contre une pièce hostile réelle, immobilise les pions hostiles orthogonalement voisins de la case capturée au prochain tour de chacun.'),
 spell('neutralize','Neutralisation',1,0,12,'Depuis une pièce propre non royale mobile, vise un hostile aligné à portée 4, avec au plus un obstacle franchissable (jamais Roi). Détruit pion/Cavalier/Fou sans capture ni déplacement ; sur une Tour, retire protections actives et immobilise deux tours personnels. Aucun Roi/Dame.')
]};
const own=(g,seat,p,ctx)=>p?.seat===seat&&!ctx.isInvocation(p);
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,seat,p.seat);
const cast=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
const coords=s=>[s.charCodeAt(0)-97,Number(s.slice(1))-1];
const delta=(a,b)=>{const [x,y]=coords(a),[u,v]=coords(b);return [u-x,v-y];};
const distance=(a,b)=>Math.max(...delta(a,b).map(Math.abs));
function alignment(a,b){if(!a||!b||a===b)return null;const [dx,dy]=delta(a,b),n=Math.max(Math.abs(dx),Math.abs(dy));return dx===0||dy===0||Math.abs(dx)===Math.abs(dy)?{dx:Math.sign(dx),dy:Math.sign(dy),n}:null;}
export const ammoActive=(g,p)=>g.kits?.[p.seat]==='cyte09'&&statusAt(g.statusBook,g,p.id,'ammo').some(row=>row.source===p.seat);
export const cyteMarked=(g,seat,p)=>statusAt(g.statusBook,g,p.id,'cyteMark').some(row=>row.source===seat);
// Pure geometric route: one real opaque unit or one glass or ice-wall square. No change
// to the obstacle, attack map, void topology, clusters, fire or relay graph.
export function piercePath(g,seat,ctx,from,to){
 const d=alignment(from,to);if(!d||ctx.inRift(g,g.board[from])!==ctx.inRift(g,g.board[to])||!ctx.traversable(g,to,seat)||ctx.cageStepAllowed?.(g,g.board[from],from,to)===false)return null;
 let pierced=0;for(let i=1;i<d.n;i++){
  const s=ctx.offset(from,d.dx*i,d.dy*i),cell=ctx.fourCell(g,s),p=g.board[s];
  if(ctx.cageStepAllowed?.(g,g.board[from],from,s)===false||ctx.alchemicalStops(g,s,seat)||ctx.bastilleBlocks?.(g,s,seat)||cell==='void'||cell==='obstacle'||g.fires?.[s]&&!['nezha','ember','temple'].includes(g.kits?.[seat])||p?.type==='k')return null;
  if((cell==='glass'||cell==='iceWall'||cell==='pillar'||cell==='stone'||p&&ctx.inRift(g,p)===ctx.inRift(g,g.board[from]))&&++pierced>1)return null;
 }
 return {pierced,n:d.n,dx:d.dx,dy:d.dy};
}
export function seekTargets(g,seat,ctx,from){
 if(!own(g,seat,g.board[from],ctx))return [];
 return Object.entries(g.board).filter(([to,p])=>hostile(g,seat,p,ctx)&&alignment(from,to)?.n<=4).map(([to])=>to);
}
export function neutralizeTargets(g,seat,ctx,from){
 const p=g.board[from];if(!own(g,seat,p,ctx)||p.type==='k'||ctx.blinded(g,p)||ctx.inRift(g,p))return [];
 return Object.entries(g.board).filter(([to,q])=>hostile(g,seat,q,ctx)&&!ctx.inRift(g,q)&&['p','n','b','r'].includes(q.type)&&distance(from,to)<=4&&piercePath(g,seat,ctx,from,to)).map(([to])=>to);
}
export function markedCaptures(g,seat,ctx,from,p,range){
 if(g.kits?.[seat]!=='cyte09'||!['r','b','q'].includes(p.type)||ctx.inRift(g,p))return [];
 return Object.entries(g.board).filter(([to,q])=>{
  if(!hostile(g,seat,q,ctx)||!cyteMarked(g,seat,q))return false;
  const path=piercePath(g,seat,ctx,from,to);if(!path||path.pierced!==1||path.n>range)return false;
  const diag=!!path.dx&&!!path.dy;if(p.type==='r'&&diag||p.type==='b'&&!diag)return false;
  return ctx.captureAllowed(g,p,q,true,from,to);
 }).map(([to])=>to);
}
export const CYTE09_FOUR_KIT={meta,features:['timed-status'],casts:{
 seek:{operations:['markCyte'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>seekTargets(g,seat,ctx,from).map(to=>cast('seek',from,to,'markCyte')));}},
 resupply:{operations:['grantAmmo'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>own(g,seat,p,ctx)&&!['k','q'].includes(p.type)).map(([from])=>cast('resupply',from,from,'grantAmmo'));}},
 neutralize:{operations:['neutralizeTarget'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>neutralizeTargets(g,seat,ctx,from).map(to=>cast('neutralize',from,to,'neutralizeTarget')));}}
},hooks:{onCapture({g,p,victim,spellId,enemy,slots,events,from,target}){
 if(spellId||!enemy(g,p.seat,victim.seat)||distance(from,target)<3)return;
 const reduced={};for(const [id,slot] of Object.entries(slots[p.seat])){const prev=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,g.turns[p.seat]+1,prev-1);reduced[id]=Math.max(0,prev-slot.readyAt);}
 events.push({kind:'refund',effect:'cyteRefund',seat:p.seat,cdReduction:reduced});
}}};
