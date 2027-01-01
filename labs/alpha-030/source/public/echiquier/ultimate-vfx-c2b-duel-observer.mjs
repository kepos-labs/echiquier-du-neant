import {SLICE} from './ultimate-vfx-c2b.mjs?v=27.0';
import {inRift} from './terrain.mjs?v=22.0';
import {frozenAt} from './engine.mjs?v=22.0';
const timer=x=>Number.isSafeInteger(x)&&x>=0?x:0;
function observeDuel(g){
 const units=Object.entries(g.ids).flatMap(([square,id])=>{const p=g.chess.get(square);if(!p)return [];const f=g.fx[id]??{};return [{id,square,freeze:timer(g.frozen[id]?.until),frozen:frozenAt(g,square),slow:timer(f.slow),defy:timer(f.defy),rift:inRift(g,square)}];});
 const camps=['w','b'].map(seat=>({seat,turn:g.turns[seat],remaining:g.slots[seat][SLICE.signatures.find(x=>x.kitId===g.frames[seat])?.spellId]?.remaining??null}));
 const tiles=Object.entries(g.terrain).flatMap(([square,t])=>['glass','wall','anvil','pillar','flood'].includes(t.kind)?[{square,terrain:t.kind,owner:t.owner,until:timer(t.until)}]:[]);
 return {units,camps,tiles};
}
export const DUEL_SLICE={...SLICE,observeDuel};
