import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Revenant',passive:'Peau de Mesmer : une capture hostile effective sur tes deux premières rangées immobilise l’attaquant non royal à son prochain tour.',spells:[
 spell('thrall','Servitude',3,3,2,'Marque un pion hostile à portée terrain 2 d’une unité propre. Jusqu’au début de ton deuxième prochain tour, tes pièces glissantes peuvent traverser ce pion une fois sans capture ni brèche derrière lui; le pion reste capturable et bloque les lignes d’attaque.'),
 spell('reave','Pillage spectral',2,4,5,'Déplace une pièce propre mobile sauf Roi/Dame de deux cases orthogonales, en traversant une pièce non royale sans la capturer. La pièce hostile non invoquée traversée ne peut capturer à son prochain tour.'),
 spell('danse','Danse macabre',1,0,12,'Depuis une pièce propre sauf Roi/Dame, repousse les hostiles non royaux des quatre rayons orthogonaux à portée 2, du plus éloigné au proche. Terrain bloquant, allié, partenaire, Roi, statue ou invocation arrêtent le rayon. Un pion bloqué par la géométrie est détruit; une immunité au déplacement le protège.') ]};
const own=(g,s,ctx,p)=>p?.seat===s&&!ctx.isInvocation(p);
const hostile=(g,s,ctx,p)=>!!p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,s,p.seat);
const anchor=(g,s,ctx,p)=>own(g,s,ctx,p)&&!['k','q'].includes(p.type);
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export function thrallTargets(g,seat,ctx){
 return Object.entries(g.board).filter(([s,p])=>hostile(g,seat,ctx,p)&&p.type==='p'&&Object.entries(g.board).some(([t,q])=>own(g,seat,ctx,q)&&ctx.terrainRange(g,t,s,2))).map(([s])=>s);
}
export function markedThrall(g,seat,p){return p?.type==='p'&&statusAt(g.statusBook,g,p.id,'thrall').some(r=>r.source===seat);}
export function reaveTargets(g,seat,ctx,from){
 const p=g.board[from];if(!anchor(g,seat,ctx,p)||ctx.blinded(g,p))return [];
 return ctx.ORTH.flatMap(([dx,dy])=>{const mid=ctx.offset(from,dx,dy),to=ctx.offset(from,2*dx,2*dy),q=g.board[mid];return q&&q.seat!==null&&q.type!=='k'&&ctx.traversable(g,mid,seat)&&!(g.alchemical?.[mid]&&ctx.enemy(g,seat,g.alchemical[mid].owner))&&ctx.available(g,to,seat)&&ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to)?[{to,mid}]:[];});
}
export function dansePlan(g,seat,ctx,from){
 if(!anchor(g,seat,ctx,g.board[from]))return null;
 const board={...g.board},moves=[],destroy=[];
 for(const [dx,dy] of ctx.ORTH){const targets=[];
  for(let n=1;n<=2;n++){const s=ctx.offset(from,dx*n,dy*n),p=board[s];if(!ctx.traversable(g,s,seat)||ctx.alchemicalStops(g,s,seat)||p&&!hostile(g,seat,ctx,p))break;if(p)targets.push(s);}
  for(const s of targets.reverse()){const p=board[s],to=ctx.offset(s,dx,dy);if(!ctx.forceAllowed(g,p))continue;
   if(!board[to]&&ctx.traversable({...g,board},to,p.seat)&&ctx.pawnLanding(p,to)&&!ctx.noStop?.(g,to,p.seat)&&ctx.cageStepAllowed?.(g,p,s,to)!==false){moves.push([s,to]);delete board[s];board[to]=p;}
   else if(p.type==='p'){destroy.push(s);delete board[s];}
  }
 }
 return moves.length||destroy.length?{moves,destroy}:null;
}
export const REVENANT_FOUR_KIT={meta,features:['timed-status'],casts:{
 thrall:{operations:['markThrall'],generate(g,seat,ctx){return thrallTargets(g,seat,ctx).map(s=>intent('thrall',s,s,'markThrall'));}},
 reave:{operations:['reaveTransfer'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>reaveTargets(g,seat,ctx,from).map(({to})=>intent('reave',from,to,'reaveTransfer')));}},
 danse:{operations:['dansePush'],generate(g,seat,ctx){return Object.keys(g.board).filter(s=>dansePlan(g,seat,ctx,s)).map(s=>intent('danse',s,s,'dansePush'));}}
},hooks:{onCaptured({g,p,victim,enemy,grantStatus,target,ctx}){const attacker=Object.values(g.board).find(q=>q.id===p.id);if(attacker&&p.type!=='k'&&enemy(g,p.seat,victim.seat)&&ctx.localRank(victim.seat,target)<=2&&!ctx.blocksImmobilization(g,attacker,victim.seat))grantStatus(attacker,victim.seat,'immobile','victim-end',2);}}};
