// Local duel observation only; unavailable in opaque/four transport.
import {SLICE} from './ultimate-vfx-b1.mjs?v=27.0';
import {frozenAt} from './engine.mjs?v=22.0';
import {tokenAt,heavyImmune,specialistImmune,immolationActive} from './terrain.mjs?v=22.0';
const duelSeats=['w','b'];
const byKit=Object.fromEntries(SLICE.signatures.map(s=>[s.kitId,s.spellId]));
const timer=x=>Number.isSafeInteger(x)&&x>=0?x:0;
function observeDuel(g){
 const active=new Set(Object.values(g.frames)),freeze=['frost','rhino','oberon'].some(k=>active.has(k)),capture=active.has('nyx'),talons=active.has('garuda');
 const units=Object.entries(g.ids).flatMap(([square,id])=>{const p=g.chess.get(square);if(!p)return [];const f=g.fx[id]??{},u={id,square,regular:!tokenAt(g,square)};
  if(freeze){u.frozenUntil=timer(g.frozen[id]?.until);u.frozenActive=frozenAt(g,square);}
  if(capture){u.noCaptureUntil=timer(f.silence);u.noCaptureActive=f.silence>g.turns[p.color]&&!heavyImmune(g,p)&&!specialistImmune(g,square,p)&&!immolationActive(g,square,p);}
  if(talons){u.talonsUntil=timer(f.talons);u.talonsOwner=duelSeats.includes(f.talonsOwner)?f.talonsOwner:null;}
  return [u];});
 const camps=duelSeats.map(seat=>{const row={seat,turn:g.turns[seat]},sp=byKit[g.frames[seat]];if(sp)row.remaining=g.slots[seat][sp].remaining;if(active.has('loki'))row.rangeUntil=timer(g.team[seat].disarm);if(active.has('banshee'))row.silenceUntil=timer(g.team[seat].abilitiesDisabled);if(active.has('gauss'))row.boostUntil=timer(g.team[seat].gaussOver);return row;});
 const blessed=active.has('oberon')?Object.entries(g.terrain).flatMap(([square,t])=>t.kind==='blessed'&&duelSeats.includes(t.owner)?[{square,owner:t.owner}]:[]):[];
 return {units,camps,blessed};
}
export const DUEL_SLICE={...SLICE,observeDuel};
