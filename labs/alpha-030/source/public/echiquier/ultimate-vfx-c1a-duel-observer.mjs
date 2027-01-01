import {SLICE} from './ultimate-vfx-c1a.mjs?v=27.0';
import {frozenAt} from './engine.mjs?v=22.0';
import {tokenAt} from './terrain.mjs?v=22.0';
const byKit=Object.fromEntries(SLICE.signatures.map(s=>[s.kitId,s.spellId]));
const timer=x=>Number.isSafeInteger(x)&&x>=0?x:0;
function observeDuel(g){return {units:Object.entries(g.ids).flatMap(([square,id])=>g.chess.get(square)?[{id,square,regular:!tokenAt(g,square),clone:tokenAt(g,square)==='clone',frozen:timer(g.frozen[id]?.until),frozenActive:frozenAt(g,square),defy:timer(g.fx[id]?.defy)}]:[]),camps:['w','b'].map(seat=>({seat,turn:g.turns[seat],remaining:timer(g.slots[seat]?.[byKit[g.frames[seat]]]?.remaining)}))};}
export const DUEL_SLICE={...SLICE,observeDuel};
