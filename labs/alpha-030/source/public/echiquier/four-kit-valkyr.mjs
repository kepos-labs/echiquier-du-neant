import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Valkyr',passive:'Furie : une capture classique effective par ton Cavalier ou Fou contre une pièce hostile protège contre les immobilisations et interdictions de capture jusqu’au début de ton prochain tour.',spells:[
 spell('ripline','Ligne de déchirure',3,3,2,'Déplace une de tes pièces non royales de 1–3 cases orthogonales ou diagonales, sur une case libre juste avant la première pièce obstacle. Trajet libre, sans capture ni promotion.'),
 spell('warcry','Cri de guerre',2,4,5,'Centre sur une de tes pièces non royales. Limite à 1 case la portée classique des ennemis non royaux orthogonalement voisins jusqu’à la fin de leur prochain tour; un Cavalier concerné ne saute plus et perd ses attaques.'),
 spell('hysteria','Hystérie',1,0,12,'Déplace une de tes pièces sauf Roi et Dame sur une case libre voisine, sans promotion. Elle devient incapturable jusqu’au début de ton deuxième prochain tour, sauf contournement de protection.')
]};
const intent=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
const own=(g,seat,ctx,p)=>p.seat===seat&&p.type!=='k'&&!ctx.isInvocation(p);
export const furyActive=(g,p)=>statusAt(g.statusBook,g,p.id,'fury').length>0;
const sources=(g,seat,ctx)=>Object.entries(g.board).filter(([,p])=>own(g,seat,ctx,p)&&!ctx.blinded(g,p));
const landing=(g,ctx,p,from,to)=>ctx.available(g,to)&&ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to);
export function warcryTargets(g,seat,ctx,from){return ctx.ORTH.map(([dx,dy])=>g.board[ctx.offset(from,dx,dy)]).filter(p=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,seat,p.seat));}
export const VALKYR_FOUR_KIT={meta,features:['timed-status'],casts:{
 ripline:{operations:['transfer'],generate(g,seat,ctx){return sources(g,seat,ctx).flatMap(([from,p])=>ctx.KING.flatMap(([dx,dy])=>{for(let n=1;n<=4;n++){const cell=ctx.offset(from,dx*n,dy*n);if(!ctx.traversable(g,cell))break;if(g.board[cell]){const to=ctx.offset(from,dx*(n-1),dy*(n-1)),path=Array.from({length:n-1},(_,i)=>ctx.offset(from,dx*(i+1),dy*(i+1))),stop=ctx.stopLanding(g,seat,path);return n>1&&stop===to&&landing(g,ctx,p,from,to)?[intent('ripline',from,to,'transfer')]:[];}}return [];}));}},
 warcry:{operations:['adjacentRangeCap'],generate(g,seat,ctx){return Object.entries(g.board).filter(([from,p])=>own(g,seat,ctx,p)&&warcryTargets(g,seat,ctx,from).length).map(([from])=>intent('warcry',from,from,'adjacentRangeCap'));}},
 hysteria:{operations:['protectedTransfer'],generate(g,seat,ctx){return sources(g,seat,ctx).filter(([,p])=>p.type!=='q').flatMap(([from,p])=>ctx.KING.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(to=>landing(g,ctx,p,from,to)).map(to=>intent('hysteria',from,to,'protectedTransfer')));}}
},hooks:{blocksImmobilization:(g,p)=>furyActive(g,p)}};
