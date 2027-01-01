// Only local duel uses this typed observer. No private projection or engine query of legal actions.
import {SLICE} from './ultimate-vfx-d2.mjs?v=27.0';
import {frozenAt} from './engine.mjs?v=22.0';
const active=(n,clock)=>Number.isSafeInteger(n)&&n>clock?n:0;
const special=['merulina','weaver','sentient','seraph','demon','laika'];
const logical=f=>f.token?'unsupported':f.brother?['sirius','orion'].includes(f.brother)?f.brother:'unsupported':f.sevaShadow?'sevaShadow':f.shadow?'nekrosShadow':f.special?special.includes(f.special)?f.special:'unsupported':f.golem?'golem':f.venari?'venari':f.twin?'twin':'ordinary';
export function observeDuel(g,intent){const units=[];for(const [square,id] of Object.entries(g.ids)){const p=g.chess.get(square);if(!p)continue;const f=g.fx[id]??{};units.push({id,square,seat:p.color,type:p.type,logical:logical(f),ttl:f.sevaShadow?active(f.expires,g.ply):active(f.shadow,g.ply),frozen:frozenAt(g,square)?active(g.frozen[id]?.until,g.turns[p.color]):0,ink:active(f.ink,g.ply),inkOwner:['w','b'].includes(f.inkOwner)?f.inkOwner:null});}
 const stock=Object.values(g.offboard??{}).filter(x=>['belly','balloon'].includes(x.type)).map(x=>({id:x.id,square:x.square,seat:x.p.color,type:x.p.type,owner:x.owner,container:x.type,until:x.until,logical:logical(x.fx??{})}));
 const teams=['w','b'].map(seat=>{const stars=g.team[seat]?.stars??[];if(!Array.isArray(stars)||stars.length>4||stars.some(x=>!['sirius','orion'].includes(x)))throw TypeError('Invalid star constellation');return {seat,turn:g.turns[seat],remaining:g.slots[seat]?.[intent?.spellId]?.remaining??0,stars:[...stars],activeBrother:['sirius','orion'].includes(g.team[seat]?.activeBrother)?g.team[seat].activeBrother:null};});return {units,stock,teams};}
export const DUEL_SLICE={...SLICE,observeDuel};
