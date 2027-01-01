// D3 local duel observer. Read only the committed previous log row and bounded
// effect fields; never access seed, rewardSeed, privateRolls or future rolls.
import {SLICE} from './ultimate-vfx-d3.mjs?v=27.0';import {frozenAt} from './engine.mjs?v=22.0';
const seats=['w','b'],timer=v=>Number.isSafeInteger(v)&&v>=0?v:0,decrees=['fortune','silk','aegis'];
const slots={bunraku:['bunraku'],probe:['probe','ophidian','vial'],hakchum:['hakchum'],molecular:['molecular'],templeSolo:['templeSolo'],sulfur:['sulfur'],vast:['vast','grasp','lost']};
function observeDuel(g,intent){const sp=intent?.spellId;if(!Object.hasOwn(slots,sp))return null;
 const known=v=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(x=>decrees.includes(x));if(seats.some(seat=>g.team[seat]?.decrees!==undefined&&!known(g.team[seat].decrees)))return null;
 const camps=seats.map(seat=>{const t=g.team[seat]??{},own=g.slots[seat],data={seat,turn:g.turns[seat],slots:slots[sp].filter(id=>own[id]).map(id=>({id,remaining:own[id].remaining,ready:own[id].readyAt,unlock:own[id].unlockAt})),ice:timer(t.ice),lizzie:timer(t.lizzie),sulfur:timer(t.sulfur),slow:timer(t.slow),speed:timer(t.speed),vastSlow:timer(t.xakuSlow),decrees:[...(t.decrees??[])]};return data;});
 const entry=g.log.at(-1);let roll=null;if(entry?.type==='spell'&&entry.id==='bunraku'){if(!seats.includes(entry.color)||g.frames[entry.color]!=='koumei'||entry.color===g.chess.turn()||entry.ply!==g.ply||!Array.isArray(entry.dice)||entry.dice.length!==3||!entry.dice.every(n=>Number.isInteger(n)&&n>=1&&n<=6)||entry.decree!==undefined&&!decrees.includes(entry.decree))return null;roll={seat:entry.color,ply:entry.ply,dice:[...entry.dice],decree:entry.decree??null};}
 const units=Object.entries(g.ids).map(([square,id])=>({square,id,frozen:frozenAt(g,square)?timer(g.frozen[id]?.until):0,givre:timer(g.fx[id]?.givre),givreOwner:seats.includes(g.fx[id]?.givreOwner)?g.fx[id].givreOwner:null}));
 const fire=Object.entries(g.terrain).flatMap(([square,t])=>t.kind==='fire'&&seats.includes(t.owner)&&Number.isSafeInteger(t.until)?[{square,seat:t.owner,until:t.until}]:[]);
 return {camps,roll,units,fire,occupied:Object.keys(g.terrain)};}
export const DUEL_SLICE={...SLICE,observeDuel};
