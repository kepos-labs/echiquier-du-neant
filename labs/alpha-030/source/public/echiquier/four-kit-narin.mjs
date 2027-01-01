import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Narin',passive:'Jauge de Glace 0–4 : +1 Neote si hostile touché; +1 absorption de Givre par Naraemagi; Hakchum non chargé +1 par cible, chargé vide la jauge. Givre ouvre tes captures classiques, purge immédiate, pas de contournement de nouvelle garde absolue.',spells:[
 spell('neote','Neote',3,3,2,'Déplace une propre pièce hors Roi/Dame de 1–2 cases droit devant, trajet libre. Depuis arrivée réelle, le premier hostile non royal visible à deux cases droit devant perd protections, reçoit Givre deux tours personnels et ne peut capturer à son prochain tour.'),
 spell('naraemagi','Naraemagi',2,4,5,'Depuis une propre pièce hors Roi/Dame, consomme ton Givre sur hostile non royal à portée terrain 2; +1 Glace et bouclier absorbant propre deux tours personnels, remplace tes autres absorptions propres.'),
 spell('hakchum','Hakchum / Nurinarim',1,0,13,'T10 dès 3 Glaces, sinon T13. Téléportation propre hors Roi/Dame à portée terrain 3. Hostiles orthogonalement voisins perdent protections, reçoivent Givre deux tours et gel prochain tour. Si chargé, choisir un pion/Cavalier/Fou hostile préalablement givré de ton camp à portée terrain 2 de destination si possible, détruit sans capture, consomme toute jauge.')
]};
const own=(p,seat,ctx)=>p?.seat===seat&&!['k','q'].includes(p.type)&&!ctx.isInvocation(p);
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&(!ctx.isInvocation(p)||p.token==='shadow')&&ctx.enemy(g,seat,p.seat);
export const givreFrom=(g,p,seat)=>!!p&&statusAt(g.statusBook,g,p.id,'givre').some(r=>r.source===seat);
export const givreBypass=(g,p,v)=>!!v&&(!v.token||v.token==='shadow')&&v.type!=='k'&&g.kits?.[p.seat]==='narin'&&givreFrom(g,v,p.seat);
export const narinEarly=(g,seat)=>g.narinIce?.[seat]>=3;
const cand=(spellId,from,to,operation,target)=>({intent:{kind:'spell',spellId,from,to,...(target?{target}:{})},operation});
export function neoteTargets(g,seat,ctx,from){const p=g.board[from];if(!own(p,seat,ctx)||ctx.blinded(g,p))return [];const [dx,dy]=ctx.FORWARD[seat],targets=[];for(let i=1;i<=2;i++){const t=ctx.offset(from,dx*i,dy*i);if(!ctx.traversable(g,t,seat)||ctx.cageStepAllowed?.(g,p,from,t)===false)break;const q=g.board[t];if(q&&ctx.inRift(g,q)===ctx.inRift(g,p))break;if(!q&&ctx.pawnLanding(p,t)&&ctx.ownAdvanceLegal(g,p,from,t)&&!ctx.noStop?.(g,t,seat))targets.push(t);if(ctx.alchemicalStops(g,t,seat))break;}return targets;}
export function firstNeoteHit(g,seat,ctx,arrival){const [dx,dy]=ctx.FORWARD[seat];for(let i=1;i<=2;i++){const t=ctx.offset(arrival,dx*i,dy*i);if(!ctx.traversable(g,t,seat))break;const p=g.board[t];if(!p)continue;return hostile(g,seat,p,ctx)?t:null;}return null;}
export function naraemagiTargets(g,seat,ctx,from){if(!own(g.board[from],seat,ctx))return [];return [...ctx.terrainReach(g,from,2)].filter(t=>hostile(g,seat,g.board[t],ctx)&&givreFrom(g,g.board[t],seat));}
export function hakchumTargets(g,seat,ctx,from){const p=g.board[from];if(!own(p,seat,ctx)||ctx.blinded(g,p))return [];return [...ctx.terrainReach(g,from,3)].filter(t=>ctx.available(g,t,seat)&&ctx.pawnLanding(p,t)&&ctx.ownAdvanceLegal(g,p,from,t));}
export function hakchumVictims(g,seat,ctx,dest){return narinEarly(g,seat)?[...ctx.terrainReach(g,dest,2)].filter(t=>{const p=g.board[t];return hostile(g,seat,p,ctx)&&['p','n','b'].includes(p.type)&&givreFrom(g,p,seat);}):[];}
export function hakchumNeighbors(g,seat,ctx,dest){return ctx.ORTH.map(([dx,dy])=>ctx.offset(dest,dx,dy)).filter(t=>hostile(g,seat,g.board[t],ctx));}
export const NARIN_FOUR_KIT={meta,features:['timed-status','narin-resource'],casts:{
 neote:{operations:['neoteAdvance'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>neoteTargets(g,seat,ctx,from).map(to=>cand('neote',from,to,'neoteAdvance')));}},
 naraemagi:{operations:['naraemagiAbsorb'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>naraemagiTargets(g,seat,ctx,from).map(to=>cand('naraemagi',from,to,'naraemagiAbsorb')));}},
 hakchum:{operations:['hakchumTeleport'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>hakchumTargets(g,seat,ctx,from).flatMap(to=>{const victims=hakchumVictims(g,seat,ctx,to);return victims.length?victims.map(target=>cand('hakchum',from,to,'hakchumTeleport',target)):[cand('hakchum',from,to,'hakchumTeleport')];}));}}
}};
