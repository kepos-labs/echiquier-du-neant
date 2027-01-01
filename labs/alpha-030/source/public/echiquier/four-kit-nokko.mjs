const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Nokko',passive:'Une fois par partie, une capture classique de ta pièce non royale et non Dame peut la restaurer sur ton champignon actif le plus proche, consommé, sans récompense de capture ni nouvel échec hostile.',spells:[
 spell('amanite','Amanite',3,3,2,'Champignon immobile capturable, portée terrain 3 d’une pièce propre, dure 3 tours personnels, maximum 2 champignons. Immobilise une fois un hostile non royal arrivant orthogonalement voisin.'),
 spell('dawncap','Bonnet de l’Aube',2,4,5,'Même placement et durée. Les propres pièces non royales voisines au début du tour ignorent réduction de portée et interdiction de capture pendant ce tour. Capture classique effective depuis un voisin : CD −1.'),
 spell('sporesource','Source de Spores',1,0,11,'Désarme une cible hostile non royale à portée terrain 3 depuis pièce propre non royale, deux rebonds proches au plus : immobilise les hostiles ou détruit un pion déjà immobilisé, réactive et renouvelle les champignons propres.')
]};
export const mushroom=p=>p?.token==='mushroom_amanite'||p?.token==='mushroom_dawn';
export const activeMushroom=(g,p)=>mushroom(p)&&g.active.includes(p.seat)&&!p.expired;
export const mushrooms=(g,seat)=>Object.entries(g.board).filter(([,p])=>p.seat===seat&&activeMushroom(g,p));
export const orthNeighbor=(ctx,a,b)=>ctx.ORTH.some(([x,y])=>ctx.offset(a,x,y)===b);
export const nearDawn=(g,seat,s,ctx)=>mushrooms(g,seat).some(([t,p])=>p.token==='mushroom_dawn'&&orthNeighbor(ctx,s,t));
export const dawnActive=(g,p)=>!!p&&p.type!=='k'&&g.nokkoState?.[p.seat]?.dawnIds.includes(p.id)&&g.nokkoState[p.seat].dawnAt===g.turns[p.seat];
const own=(p,seat,ctx)=>p?.seat===seat&&!ctx.isInvocation(p);
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&!ctx.isInvocation(p)&&ctx.enemy(g,seat,p.seat);
const relative=(ctx,seat,a,b)=>[ctx.localFile(seat,b)-ctx.localFile(seat,a),ctx.localRank(seat,b)-ctx.localRank(seat,a)];
export function localOrder(ctx,seat,root,targets){const score=s=>{const [x,y]=relative(ctx,seat,root,s);const d=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]].findIndex(([a,b])=>a===Math.sign(x)&&b===Math.sign(y));return [Math.max(Math.abs(x),Math.abs(y)),d,ctx.localFile(seat,s),ctx.localRank(seat,s)];};return [...targets].sort((a,b)=>{const x=score(a),y=score(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;});}
export function sporeChain(g,seat,ctx,from,to){if(!own(g.board[from],seat,ctx)||g.board[from].type==='k'||!hostile(g,seat,g.board[to],ctx)||!ctx.terrainRange(g,from,to,3))return [];const chain=[to],eligible=Object.entries(g.board).filter(([,p])=>hostile(g,seat,p,ctx)||p.seat===seat&&activeMushroom(g,p)).map(([s])=>s);while(chain.length<3){const last=chain.at(-1),next=localOrder(ctx,seat,last,eligible.filter(s=>!chain.includes(s)&&ctx.terrainRange(g,last,s,2)))[0];if(!next)break;chain.push(next);}return chain;}
const cand=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
function summon(id){return {operations:['summonMushroom'],generate(g,seat,ctx){if(mushrooms(g,seat).length>=2)return [];const targets=new Set();for(const [s,p] of Object.entries(g.board))if(own(p,seat,ctx))for(const t of ctx.terrainReach(g,s,3))if(ctx.canPlaceDecoy(g,t))targets.add(t);return [...targets].map(s=>cand(id,s,s,'summonMushroom'));}};}
export const NOKKO_FOUR_KIT={meta,features:['timed-status','mushroom-system'],casts:{amanite:summon('amanite'),dawncap:summon('dawncap'),sporesource:{operations:['sporeChain'],generate(g,seat,ctx){return Object.entries(g.board).filter(([,p])=>own(p,seat,ctx)&&p.type!=='k').flatMap(([from])=>Object.entries(g.board).filter(([to,p])=>hostile(g,seat,p,ctx)&&ctx.terrainRange(g,from,to,3)).map(([to])=>cand('sporesource',from,to,'sporeChain')));}}}};
