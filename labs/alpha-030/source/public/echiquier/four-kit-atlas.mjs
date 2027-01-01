import {statusAt} from './four-status.mjs?v=25.0';
const spell=(id,name,uses,cd,unlock,desc)=>({id,name,uses,cd,unlock,desc});
const meta={name:'Atlas',passive:'Gravats : tes deux Golems se déplacent et contrôlent comme un Roi non souverain; chacun gagne une absorption permanente à sa première capture hostile réelle hors token, perdue à consommation ou purge. Leur perte ne donne ni tombe ni récompense.',spells:[
 spell('landslide','Éboulement',3,3,2,'Déplace propre Golem de deux cases droit/diagonale, ou propre pion de deux cases droit devant, trajet libre hors promotion. À une case au-delà de son arrivée réelle dans la direction initiale, gèle la première cible hostile non royale à son prochain tour.'),
 spell('tectonics','Tectonique',2,4,5,'Deux cases vides orthogonalement voisines sans terrain/réserve : une paire de murs de pierre opaques, indestructibles sauf Frappe de fusion de Caliban, deux tours personnels. Retrait atomique différé si ouverture royale dangereuse.'),
 spell('petrify','Pétrification',1,0,11,'Hostile non royal à portée terrain 2 d’une unité propre : deux tours personnels, force et contrôle interdits, mouvement gelé sauf immunité. Garde incapturable séparée, purgeable sans lever la pierre; Renouveau peut lever la pierre.')
]};
export const golem=p=>p?.logical==='golem'&&p.type==='n';
export const petrified=(g,p)=>!!p&&statusAt(g.statusBook,g,p.id,'petrified').length>0;
export const petrifyGuard=(g,p)=>!!p&&statusAt(g.statusBook,g,p.id,'petrifyGuard').length>0;
const hostile=(g,seat,p,ctx)=>p&&p.type!=='k'&&(!ctx.isInvocation(p)||p.token==='shadow')&&ctx.enemy(g,seat,p.seat);
const cand=(spellId,from,to,operation)=>({intent:{kind:'spell',spellId,from,to},operation});
export function landslideTargets(g,seat,ctx,from){const p=g.board[from];if(p?.seat!==seat||(!golem(p)&&p.type!=='p')||ctx.blinded(g,p))return [];const dirs=p.type==='p'?[ctx.FORWARD[seat]]:ctx.KING;return dirs.map(([dx,dy])=>[ctx.offset(from,dx,dy),ctx.offset(from,2*dx,2*dy)]).filter(([mid,to])=>ctx.available(g,mid,seat)&&!ctx.alchemicalStops(g,mid,seat)&&ctx.available(g,to,seat)&&ctx.pawnLanding(p,to)&&ctx.ownAdvanceLegal(g,p,from,to)).map(([,to])=>to);}
export function landslideHit(g,seat,ctx,from,chosen,dest){const dir=ctx.KING.find(([dx,dy])=>ctx.offset(from,2*dx,2*dy)===chosen);if(!dir)return null;const t=ctx.offset(dest,...dir);return ctx.traversable(g,t,seat)&&hostile(g,seat,g.board[t],ctx)?t:null;}
export function stoneTargets(g,seat,ctx,from){return ctx.canPlaceGlass(g,from)?ctx.ORTH.map(([dx,dy])=>ctx.offset(from,dx,dy)).filter(t=>ctx.canPlaceGlass(g,t)):[];}
export function petrifyTargets(g,seat,ctx){const targets=new Set();for(const [s,p] of Object.entries(g.board))if(p.seat===seat&&!ctx.isInvocation(p))for(const t of ctx.terrainReach(g,s,2))if(hostile(g,seat,g.board[t],ctx))targets.add(t);return [...targets];}
export const ATLAS_FOUR_KIT={meta,features:['timed-status','atlas-logical','stone-terrain'],casts:{
 landslide:{operations:['atlasLandslide'],generate(g,seat,ctx){return Object.keys(g.board).flatMap(from=>landslideTargets(g,seat,ctx,from).map(to=>cand('landslide',from,to,'atlasLandslide')));}},
 tectonics:{operations:['atlasStone'],generate(g,seat,ctx){return ctx.squares.flatMap(from=>stoneTargets(g,seat,ctx,from).map(to=>cand('tectonics',from,to,'atlasStone')));}},
 petrify:{operations:['atlasPetrify'],generate(g,seat,ctx){return petrifyTargets(g,seat,ctx).map(t=>cand('petrify',t,t,'atlasPetrify'));}}
}};
