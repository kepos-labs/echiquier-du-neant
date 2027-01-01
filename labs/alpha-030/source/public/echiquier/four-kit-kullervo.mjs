import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Kullervo',passive:'Soif de combat : une vraie capture classique hostile non-pion par propre Cavalier/Fou réduit les CD en cours de 1 sans avancer les T.',spells:[
 spell('wrath','Avancée furieuse',3,3,2,'Téléporte ton Cavalier/Fou mobile sur une case libre voisine orthogonale/diagonale d’un hostile non royal à portée terrain 3 de cette pièce, sans capture ni glissade ni chaînage de portail.'),
 spell('recompense','Récompense',2,5,5,'Sacrifie un de tes pions, protège un Cavalier/Fou propre par une absorption jusqu’au début du troisième prochain tour. Refus si ton camp a déjà une absorption active; aucune capture/récompense pour sacrifice.'),
 spell('curse','Malédiction collective',1,0,12,'Lie deux hostiles distincts du même camp hors Roi/Dame à portée terrain 2 l’un de l’autre pendant trois tours personnels. Ta vraie capture classique de l’un détruit l’autre sans crédit si sa valeur actuelle est inférieure/égale, sinon gèle ses deux prochains tours.')
]};
const own=(p,seat,ctx)=>p?.seat===seat&&!ctx.isInvocation(p);
const minor=(p)=>p&&['n','b'].includes(p.type)&&(!p.logical||['venari','sentient','demon','laika'].includes(p.logical));
const passiveMinor=p=>!!p&&(!p.logical&&['n','b'].includes(p.type)||p.logical==='venari');
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&(!ctx.isInvocation(p)||p.token==='shadow')&&ctx.enemy(g,seat,p.seat);
const cand=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export function wrathTargets(g,seat,ctx,from){const p=g.board[from];if(!own(p,seat,ctx)||!minor(p)||ctx.blinded(g,p))return [];const result=new Set();for(const t of ctx.terrainReach(g,from,3))if(hostile(g,seat,g.board[t],ctx))for(const [dx,dy] of ctx.KING){const dst=ctx.offset(t,dx,dy);if(ctx.available(g,dst,seat))result.add(dst);}return [...result];}
export function recompenseTargets(g,seat,ctx,from){const p=g.board[from];if(!own(p,seat,ctx)||p.type!=='p'||Object.values(g.board).some(q=>q.seat===seat&&(q.golemGuard||statusAt(g.statusBook,g,q.id,'absorb').length||statusAt(g.statusBook,g,q.id,'halo').length)))return [];return Object.entries(g.board).filter(([,q])=>own(q,seat,ctx)&&minor(q)).map(([s])=>s);}
export function curseTargets(g,seat,ctx,from){const p=g.board[from];if(!hostile(g,seat,p,ctx)||p.type==='q'||!curseMaterial(p))return [];return [...ctx.terrainReach(g,from,2)].filter(t=>{const q=g.board[t];return hostile(g,seat,q,ctx)&&q.type!=='q'&&curseMaterial(q)>0&&q.seat===p.seat;});}
const MATERIAL=Object.freeze({p:1,n:3,b:3,golem:3,venari:3,shadow:3,r:5,twin:5,sirius:5,orion:5,sentient:3,merulina:5,seraph:9,weaver:5,demon:3,laika:3,q:9,k:1000});
export const curseMaterial=p=>MATERIAL[p?.logical??(p?.token==='shadow'?'shadow':p?.type)]??0;
export const KULLERVO_HELD_KIT={meta,features:['timed-status','curse-link'],casts:{
 wrath:{operations:['kullervoWrath'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>wrathTargets(g,seat,ctx,from).map(to=>cand('wrath',from,to,'kullervoWrath')));}},
 recompense:{operations:['kullervoRecompense'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>recompenseTargets(g,seat,ctx,from).map(to=>cand('recompense',from,to,'kullervoRecompense')));}},
 curse:{operations:['kullervoCurse'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>curseTargets(g,seat,ctx,from).map(to=>cand('curse',from,to,'kullervoCurse')));}}
},hooks:{onCapture({g,p,victim,spellId,enemy,slots,events}){if(spellId||victim.type==='p'||!passiveMinor(p)||!enemy(g,p.seat,victim.seat))return;const cdReduction={};for(const [id,slot] of Object.entries(slots[p.seat])){const old=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,g.turns[p.seat]+1,old-1);cdReduction[id]=Math.max(0,old-slot.readyAt);}events.push({kind:'refund',effect:'soif-combat',seat:p.seat,cdReduction});}}};
