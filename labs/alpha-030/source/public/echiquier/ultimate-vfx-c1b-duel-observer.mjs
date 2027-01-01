// Local duel-only typed observation; four/native imports only the base slice.
import {SLICE} from './ultimate-vfx-c1b.mjs?v=27.0';
import {frozenAt} from './engine.mjs?v=22.0';
const integer=n=>Number.isSafeInteger(n)&&n>=0, timer=(v,now)=>integer(v)&&v>now?v:0;
export function observeDuel(g,intent){const teams=['w','b'].map(seat=>({seat,turn:g.turns[seat],restraint:g.team[seat]?.restraint??0,remaining:g.slots[seat]?.[intent?.spellId]?.remaining??0}));const units=[];for(const [square,id] of Object.entries(g.ids)){const p=g.chess.get(square);if(!p)continue;const f=g.fx[id]??{},seat=p.color,logical=['merulina','weaver'].includes(f.special)?f.special:f.special||f.token?'other':'ordinary';units.push({id,square,seat,logical,frozen:frozenAt(g,square)?timer(g.frozen[id]?.until,g.turns[seat]):0,effigy:timer(f.chromaEffigy,g.ply)});}const tiles=Object.entries(g.terrain).filter(([,t])=>['web','bastille'].includes(t.kind)).map(([square,t])=>({square,seat:t.owner,kind:t.kind,until:t.until,born:t.born??0}));return {teams,units,tiles};}
export const DUEL_SLICE={...SLICE,observeDuel};
