import {storedPieces,livePieces} from './four-offboard.mjs?v=25.0';
import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Caliban',passive:'Adaptation : dernière vraie perte classique de ton camp contre attaquant matériel non royal remplace type logique protégé. Tes Conculystes résistent à ce type pour chaque hostile durant son prochain tour personnel. Purge de protection individuelle, nouvelle Adaptation la rétablit.',spells:[
 spell('razorwhirl','Tourbillon rasoir',3,3,2,'Conculyste mobile : deux cases libres droit ou diagonal, trajet libre. Choisis un hostile non royal voisin orthogonal de destination choisie si présent. Depuis arrivée réelle, si encore adjacent, repousse-le d’une case dans sa direction de fuite si possible.'),
 spell('progeny','Progéniture létale',2,5,5,'Si Conculyste capturé disponible et moins de deux présents, restitue la dernière identité capturée sur une case admissible de tes deux rangs de départ, sans ancien statut. Sinon protège un Conculyste propre contre mineurs et assimilés deux tours personnels.'),
 spell('fusionstrike','Frappe de fusion',1,0,12,'Depuis Conculyste, cible hostile mineur/pion sur ligne orthogonale portée 4. Segment physique entier sans Roi hostile; brise murs temporaires, pierres Atlas, piliers et enclumes sur ligne, purge protections des pièces non royales de tous camps, partenaire inclus. Trajet alors libre. Détruit pion sans capture, gèle autre mineur deux prochains tours.')
]};
export const sentient=p=>p?.logical==='sentient'&&p.type==='b';
export const logicalKind=p=>p?.logical??(p?.token==='shadow'?'shadow':p?.type);
const MINORS=new Set(['p','n','b','golem','venari','shadow','sentient','demon','laika']);
export const minorLogical=p=>MINORS.has(logicalKind(p));
export const adaptSource=p=>p&&p.type!=='k'&&!p.token&&!Number.isSafeInteger(p.nekrosShadowUntil)&&!['golem','venari','shadow'].includes(p.logical);
export const adaptActive=(g,p)=>sentient(p)&&!!g.calibanState?.[p.seat]?.adaptKind&&!g.calibanState[p.seat].stripped.includes(p.id)&&Object.entries(g.calibanState[p.seat].windows).some(([s,until])=>g.active.includes(s)&&until>g.turns[s]);
export const adaptBlocks=(g,attacker,victim)=>adaptActive(g,victim)&&g.calibanState[victim.seat].adaptKind===logicalKind(attacker)&&g.calibanState[victim.seat].windows[attacker.seat]>g.turns[attacker.seat];
export const progenyBlocks=(g,p,v)=>!!v&&minorLogical(p)&&statusAt(g.statusBook,g,v.id,'calibanGuard').length>0;
const own=(g,seat,p)=>sentient(p)&&p.seat===seat&&g.active.includes(seat);
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&(!ctx.isInvocation(p)||p.token==='shadow')&&ctx.enemy(g,seat,p.seat);
const cand=(spellId,from,to,operation,target)=>({intent:{kind:'spell',spellId,from,to,...(target?{target}:{})},operation});
export function razorDestinations(g,seat,ctx,from){const p=g.board[from];if(!own(g,seat,p)||ctx.blinded(g,p))return [];return ctx.KING.map(([x,y])=>[ctx.offset(from,x,y),ctx.offset(from,x*2,y*2)]).filter(([mid,to])=>ctx.available(g,mid,seat)&&!ctx.alchemicalStops(g,mid,seat)&&ctx.available(g,to,seat)&&ctx.cageStepAllowed(g,p,from,mid)&&ctx.cageStepAllowed(g,p,from,to)).map(([,to])=>to);}
export function razorTargets(g,seat,ctx,to){return ctx.ORTH.map(([dx,dy])=>ctx.offset(to,dx,dy)).filter(t=>hostile(g,seat,g.board[t],ctx));}
export function progenyPlan(g,seat,ctx){const units=Object.entries(g.board).filter(([,p])=>own(g,seat,p)),last=g.calibanState?.[seat]?.grave.at(-1);if(last&&!livePieces(g).some(p=>p.id===last.id)&&units.length+storedPieces(g).filter(p=>p.seat===seat&&sentient(p)).length<2)return {revive:last,targets:ctx.squares.filter(s=>ctx.localRank(seat,s)<=2&&ctx.localRank(seat,s)>=1&&ctx.localFile(seat,s)>=4&&ctx.localFile(seat,s)<=11&&ctx.canRevive(g,s,seat,'b'))};return {revive:null,targets:units.map(([s])=>s)};}
export function fusionPlan(g,seat,ctx,from,to){const p=g.board[from],q=g.board[to];if(!own(g,seat,p)||!hostile(g,seat,q,ctx)||!minorLogical(q))return null;const dir=ctx.ORTH.find(([x,y])=>[1,2,3,4].some(n=>ctx.offset(from,x*n,y*n)===to));if(!dir)return null;const [dx,dy]=dir,cells=[from];for(const sign of [-1,1])for(let n=1;n<14;n++){const t=ctx.offset(from,sign*dx*n,sign*dy*n);if(!t||ctx.fourCell(g,t)==='void')break;cells.push(t);}if(!cells.includes(to)||cells.some(s=>g.board[s]?.type==='k'&&ctx.enemy(g,seat,g.board[s].seat)))return null;
 const walls=cells.filter(s=>['glass','iceWall','stone','pillar','anvil'].includes(ctx.fourCell(g,s))),view={...g,glassWalls:g.glassWalls?.filter(w=>!walls.includes(w.square)),iceWalls:g.iceWalls?.filter(w=>!walls.includes(w.square)),stoneWalls:g.stoneWalls?.filter(w=>!walls.includes(w.square)),pillars:g.pillars?.filter(w=>!walls.includes(w.square)),follieSketches:g.follieSketches&&Object.fromEntries(Object.entries(g.follieSketches).filter(([s,v])=>v.kind!=='anvil'||!walls.includes(s)))};
 for(let n=1;n<=4;n++){const t=ctx.offset(from,dx*n,dy*n);if(!t||!ctx.traversable(view,t,seat)||!ctx.cageStepAllowed(view,p,from,t))return null;if(t===to)break;if(!ctx.available(view,t,seat)||ctx.alchemicalStops(view,t,seat))return null;}
 return {cells,walls,guardCells:cells.filter(s=>g.board[s]&&g.board[s].type!=='k'),target:to,destroy:q.type==='p'};
}
export const CALIBAN_HELD_KIT={meta,features:['timed-status','caliban-system'],casts:{
 razorwhirl:{operations:['calibanRazor'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>razorDestinations(g,seat,ctx,from).flatMap(to=>{const targets=razorTargets(g,seat,ctx,to);return targets.length?targets.map(target=>cand('razorwhirl',from,to,'calibanRazor',target)):[cand('razorwhirl',from,to,'calibanRazor')];}));}},
 progeny:{operations:['calibanProgeny'],generate(g,seat,ctx){return progenyPlan(g,seat,ctx).targets.map(s=>cand('progeny',s,s,'calibanProgeny'));}},
 fusionstrike:{operations:['calibanFusion'],generate(g,seat,ctx){return Object.keys(g.board).filter(s=>own(g,seat,g.board[s])).flatMap(from=>Object.keys(g.board).filter(to=>fusionPlan(g,seat,ctx,from,to)).map(to=>cand('fusionstrike',from,to,'calibanFusion')));}}
}};
