const sp=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Titania',passive:'Lévitation : tes Fous traversent un seul pion propre en déplacement sans capture ni attaque au-delà de lui.',spells:[
 sp('enchant','Enchantement',3,3,2,'Hostile non royal à portée terrain 3 d’une unité propre : déplace-le sur une voisine libre admissible, y compris diagonale. Il ne peut capturer à son prochain tour.'),
 sp('lantern','Lanterne',2,5,5,'Marque un vrai pion hostile, immobilisé deux tours personnels. Les voisins non royaux de son propre camp restent dans les huit voisines ou le centre, même pour attaquer. Centre vivant et mobile par ID, capturable ; durée jusqu’au deuxième prochain tour du lanceur (report sûr).'),
 sp('razorwing','Ailes rasoirs',1,0,12,'Transforme une Dame propre : pas de Roi souverain, géométrie Roi et saut Cavalier, saut retiré par portée réduite. Protection anti-pions et forme jusqu’au deuxième prochain tour personnel ; purge de la garde seule, report sûr de forme sans prolonger garde.')
]};
const cast=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
const distance=(a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(Number(a.slice(1))-Number(b.slice(1))));
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&(!ctx.isInvocation(p)||p.token==='shadow')&&ctx.enemy(g,seat,p.seat);
export const razorActive=(g,p)=>p?.type==='q'&&!!g.titaniaState?.razors.some(r=>r.pieceId===p.id&&r.owner===p.seat);
export function lanternAllows(g,p,from,to){if(!g.titaniaState?.lanterns.length||p.type==='k'||!from||!to)return true;return !g.titaniaState.lanterns.some(mark=>{if(mark.targetSeat!==p.seat||mark.pieceId===p.id)return false;const centre=Object.keys(g.board).find(s=>g.board[s].id===mark.pieceId);return centre&&distance(centre,from)===1&&distance(centre,to)>1;});}
export function enchantTargets(g,seat,ctx,from){const p=g.board[from];if(!hostile(g,seat,p,ctx)||!ctx.enchantForceAllowed(g,p)||!Object.entries(g.board).some(([s,q])=>q.seat===seat&&!ctx.isInvocation(q)&&ctx.terrainReach(g,s,3).has(from)))return [];return ctx.KING.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(to=>ctx.available(g,to,p.seat)&&ctx.pawnLanding(p,to)&&ctx.cageStepAllowed(g,p,from,to));}
export const lanternTarget=(g,seat,p,ctx)=>hostile(g,seat,p,ctx)&&p.type==='p'&&!p.logical&&!ctx.isInvocation(p);
export const razorTarget=(g,seat,p,ctx)=>p?.seat===seat&&p.type==='q'&&!p.logical&&!ctx.isInvocation(p)&&!razorActive(g,p);
export function pruneTitania(g,board,state){if(!state||!state.lanterns.length&&!state.razors.length)return;const present=new Map(Object.values(board).filter(p=>p.seat!==null).map(p=>[p.id,p]));state.lanterns=state.lanterns.filter(r=>g.active.includes(r.owner)&&present.get(r.pieceId)?.seat===r.targetSeat);state.razors=state.razors.filter(r=>g.active.includes(r.owner)&&present.get(r.pieceId)?.seat===r.owner&&present.get(r.pieceId).type==='q');}
export const TITANIA_HELD_KIT={meta,features:['timed-status','titania-state'],casts:{
 enchant:{operations:['titaniaEnchant'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>enchantTargets(g,seat,ctx,from).map(to=>cast('enchant',from,to,'titaniaEnchant')));}},
 lantern:{operations:['titaniaLantern'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>lanternTarget(g,seat,p,ctx)).map(([s])=>cast('lantern',s,s,'titaniaLantern'));}},
 razorwing:{operations:['titaniaRazor'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>razorTarget(g,seat,p,ctx)).map(([s])=>cast('razorwing',s,s,'titaniaRazor'));}}
},hooks:{canRayPass:(g,seat,p,target)=>p.type==='b'&&!p.logical&&target?.seat===seat&&target.type==='p'&&!target.logical}};
