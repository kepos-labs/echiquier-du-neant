// Local observer only: exact active freeze and spore/seat timers, never raw FX.
import {SLICE} from './ultimate-vfx-c2a.mjs?v=27.0';
import {frozenAt} from './engine.mjs?v=22.0';
const seats=['w','b'],integer=n=>Number.isSafeInteger(n)&&n>=0,timer=n=>integer(n)?n:0;
function observeDuel(g,intent){const sp=intent?.spellId;if(!['miasma','mend','neutralize'].includes(sp))return null;const units=[];for(const [square,id] of Object.entries(g.ids)){const p=g.chess.get(square);if(!p)return null;const f=g.fx?.[id]??{};units.push({id,square,frozen:frozenAt(g,square)?timer(g.frozen[id]?.until):0,spores:timer(f.spores),sporeOwner:seats.includes(f.sporeOwner)?f.sporeOwner:null});}
 return {units,camps:seats.map(seat=>({seat,turn:g.turns[seat],remaining:timer(g.slots[seat]?.[sp]?.remaining),night:timer(g.team[seat]?.nightShield)}))};}
export const DUEL_SLICE={...SLICE,observeDuel};
