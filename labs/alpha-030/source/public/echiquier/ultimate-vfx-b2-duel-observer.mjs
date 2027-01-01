// Local duel only. Do not import this module from four-seat or private DTO UI.
// The two pure rule accessors use the already-loaded local engine/geometry.
import {SLICE} from './ultimate-vfx-b2.mjs?v=27.0';
import {frozenAt} from './engine.mjs?v=22.0';
import {reach,enemyHalf} from './terrain.mjs?v=22.0';
const duelSeats=['w','b'];
const idOk=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,199}$/.test(s);
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const timer=(v,now)=>integer(v)&&v>now?v:0;
export function observeDuel(g){
 const teams=duelSeats.map(seat=>({seat,turn:g.turns[seat],blessing:timer(g.team[seat]?.blessing,g.ply),verse:['light','dark'].includes(g.team[seat]?.lastVerse)?g.team[seat].lastVerse:null}));
 const units=[];
 for(const [square,id] of Object.entries(g.ids)){
  const p=g.chess.get(square);if(!p)continue;const seat=p.color,f=g.fx?.[id]??{},ownTurn=g.turns[seat],petrified=timer(f.petrified,ownTurn),rift=timer(f.rift,g.ply),blessing=timer(g.team[seat]?.blessing,g.ply);
  units.push({id,square,seat,petrified,stoneGuard:petrified&&f.stoneStripped!==f.petrified?petrified:0,
   frozen:frozenAt(g,square)?timer(g.frozen[id]?.until,ownTurn):0,
   aegisGuard:timer(f.defy,g.ply),aegisLock:timer(f.aegisUntil,g.ply),aegisCap:reach(g,square,p,7)===1?timer(f.slow,ownTurn):0,
   razor:timer(f.razor,g.ply),razorGuard:timer(f.razorGuardUntil,g.ply),rift,
   riftOwner:rift&&duelSeats.includes(f.riftOwner)?f.riftOwner:null,riftGroup:rift&&idOk(f.riftGroup)?f.riftGroup:null,
   triumph:timer(f.triumph,g.ply),darkVerse:timer(f.darkVerse,ownTurn),idle:integer(f.stillTurns)?f.stillTurns:0,
   blessingMark:p.type!=='k'&&blessing>0&&f.stripBlessing!==blessing&&!enemyHalf(square,seat)});
 }
 return {teams,units};
}
export const DUEL_SLICE={...SLICE,observeDuel};
