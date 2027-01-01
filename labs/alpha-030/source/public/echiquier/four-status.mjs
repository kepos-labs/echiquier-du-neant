// Experimental native 4-seat status primitives. No admission or production route.
// These records belong to an explicit book, separate from legacy blind/parade.
const SEATS=['s','e','n','w'];
const CLOCKS=['victim-end','source-start'];
const BOOL=new Set(['noCapture','immobile','forceImmune','vampire','absorb','sonar','silence','absoluteGuard','fury','invulnerable','halo','elude','effigy','thornReady','cyteMark','ammo','cathode','ashThreat','noAdvance','smoke','frontGuard','talons','thrall','aegisLock','darkVerse','crystal','crystallized','radiation','ampSpecialist','givre','doomMark','cloneTrap','kinetic','redline','defyGuard','defyDebt','petrified','petrifyGuard','xakuSlow','aqualames','razorGuard','calibanGuard','sulfurMark','bellyRiposte','follieInk']);
const NUM=new Set(['rangeCap','rangeReduction']);
const TARGETS=new Set(['p','n','b','r','q']);
const MATERIAL={p:1,n:3,b:3,r:5,q:9,k:1000,merulina:5,sirius:5,orion:5};
const materialOf=p=>MATERIAL[p.logical]??MATERIAL[p.type];
export const danteGuardTypes=type=>[...TARGETS].filter(t=>MATERIAL[t]<=MATERIAL[type]).sort();
const piece=(g,id)=>Object.values(g.board).find(p=>p.id===id);
const valid=(kind,val)=>['warcryCap','chromaSlow','aegisCap','floodSlow','doomSlow','ophanimCap'].includes(kind)?val===1:BOOL.has(kind)?val===true:NUM.has(kind)?Number.isSafeInteger(val)&&val>=1&&val<=13:
 ['guard','typedGuard','halfGuard','danteLightGuard','danteTriumph','nightGuard'].includes(kind)?Array.isArray(val)&&val.length>0&&new Set(val).size===val.length&&val.every(x=>TARGETS.has(x)):false;
function clockSeat(g,row){return row.clock==='source-start'?row.source:piece(g,row.pieceId)?.seat;}
const sorted=rows=>[...rows].sort((a,b)=>a.kind.localeCompare(b.kind)||SEATS.indexOf(a.source)-SEATS.indexOf(b.source)||a.clock.localeCompare(b.clock));
export function putStatus(book,g,{pieceId,source,kind,clock,duration,value}){
 const p=piece(g,pieceId);
 if(!p||!g.active.includes(p.seat)||!SEATS.includes(source)||!g.active.includes(source)||!CLOCKS.includes(clock)||!Number.isSafeInteger(duration)||duration<1||duration>32||!valid(kind,value))throw Error('Invalid four-seat status');
 const row={pieceId,source,kind,clock,until:g.turns[clock==='source-start'?source:p.seat]+duration,value:Array.isArray(value)?[...value].sort():value};
 const rows=book[pieceId]??[],prev=rows.find(x=>x.kind===kind&&x.clock===clock&&x.source===source);
 if(prev)row.until=Math.max(prev.until,row.until);
 return {...book,[pieceId]:sorted([...rows.filter(x=>!(x.kind===kind&&x.clock===clock&&x.source===source)),row])};
}
export function statusAt(book,g,pieceId,kind){if(!book?.[pieceId]?.length)return [];const p=piece(g,pieceId);return !p||!g.active.includes(p.seat)?[]:(book[pieceId]??[]).filter(r=>r.kind===kind&&g.active.includes(r.source));}
function filter(book,fn){return Object.fromEntries(Object.entries(book).map(([id,rows])=>[id,rows.filter(fn)]).filter(([,rows])=>rows.length));}
export function expireStatuses(book,g,phase,seat){
 if(!['start','end'].includes(phase)||!SEATS.includes(seat))throw Error('Invalid status expiration boundary');
 return filter(book,r=>{const target=piece(g,r.pieceId),owner=clockSeat(g,r);if(!target||!g.active.includes(target.seat)||!g.active.includes(r.source))return false;
  const boundary=r.clock==='source-start'?'start':'end';
  return !(boundary===phase&&owner===seat&&r.until<=g.turns[owner]);
 });
}
export function dropStatusSeat(book,g,seat){
 if(!SEATS.includes(seat))throw Error('Invalid eliminated seat');
 return filter(book,r=>{const target=piece(g,r.pieceId);return !!target&&g.active.includes(target.seat)&&g.active.includes(r.source)&&target.seat!==seat&&r.source!==seat;});
}
export function statusKey(book,g){
 return Object.entries(g.board).sort(([a],[b])=>a.localeCompare(b)).flatMap(([square,p])=>{
  const rows=(book[p.id]??[]).filter(r=>g.active.includes(r.source)&&g.active.includes(p.seat));
  return rows.length?[[square,sorted(rows).map(r=>[r.kind,r.source,r.clock,Math.max(0,r.until-g.turns[clockSeat(g,r)]),r.value])]]:[];
 });
}
// No implied attack/movement/force immunities. Those require kit-specific policy.
export function rangeFor(book,g,id,normal){
 if(!Number.isSafeInteger(normal)||normal<1)throw Error('Invalid base range');
 const caps=[...statusAt(book,g,id,'rangeCap'),...statusAt(book,g,id,'warcryCap'),...statusAt(book,g,id,'chromaSlow'),...statusAt(book,g,id,'aegisCap'),...statusAt(book,g,id,'doomSlow'),...statusAt(book,g,id,'ophanimCap')].map(r=>r.value);
 const reduction=Math.max(0,...statusAt(book,g,id,'rangeReduction').map(r=>r.value));
 const flood=statusAt(book,g,id,'floodSlow').length?1:0;
 return Math.max(1,Math.min(normal-reduction-flood,...caps,statusAt(book,g,id,'darkVerse').length?2:Infinity));
}
export function canCaptureByStatus(book,g,id){return !statusAt(book,g,id,'noCapture').length&&!statusAt(book,g,id,'defyDebt').some(r=>r.until-1===g.turns[r.source]);}

// Protection is distinct from force immunity and hostile timed effects.
// Half-plane aura is only purgeable when currently effective on the target.
export function stripStatusProtection(book,pieceId,{halfGuardActive=false,nightGuardActive=false}={}){return filter(book,r=>r.pieceId!==pieceId||!(['guard','typedGuard','absorb','absoluteGuard','calibanGuard','invulnerable','halo','elude','smoke','frontGuard','danteLightGuard','danteTriumph','kinetic','defyGuard','petrifyGuard','razorGuard'].includes(r.kind)||r.kind==='halfGuard'&&halfGuardActive||r.kind==='nightGuard'&&nightGuardActive));}
export function guardBlocksCapture(book,g,attacker,victim,{ordinary=true,homeHalf=()=>false,nightHalf=()=>false,closeRange=false,distant=false,longRange=false,inFront=false}={}){
 if(!victim)return false;
 const brotherAttacker=['sirius','orion'].includes(attacker.logical);
 const has=kind=>statusAt(book,g,victim.id,kind).some(r=>r.value.includes(attacker.logical==='twin'?'twin':attacker.logical==='merulina'?'merulina':attacker.type)&&!(kind==='typedGuard'&&brotherAttacker&&g.kits?.[r.source]==='voruna'&&r.value.length===2&&r.value.includes('r')&&r.value.includes('q')));
 return attacker.type==='p'&&statusAt(book,g,victim.id,'razorGuard').length>0||longRange&&attacker.type!=='n'&&statusAt(book,g,victim.id,'kinetic').length>0||inFront&&statusAt(book,g,victim.id,'frontGuard').length>0||distant&&statusAt(book,g,victim.id,'smoke').length>0||attacker.type!=='k'&&closeRange&&statusAt(book,g,victim.id,'elude').length>0||statusAt(book,g,victim.id,'absoluteGuard').length>0||statusAt(book,g,victim.id,'invulnerable').length>0||statusAt(book,g,victim.id,'defyGuard').length>0||ordinary&&has('guard')||has('typedGuard')||victim.type!=='k'&&statusAt(book,g,victim.id,'danteLightGuard').length>0&&(attacker.logical==='twin'?MATERIAL.r:materialOf(attacker))<=(victim.logical==='twin'?MATERIAL.r:materialOf(victim))||has('danteTriumph')||has('halfGuard')&&homeHalf(victim)||has('nightGuard')&&nightHalf(victim);
}

export function consumeGivre(book,pieceId,source){return filter(book,r=>r.pieceId!==pieceId||r.source!==source||r.kind!=='givre');}
export function replaceNarinAbsorb(book,source,pieceId){return filter(book,r=>r.source!==source||r.pieceId===pieceId||r.kind!=='absorb');}
export function consumeAbsorb(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||r.kind!=='absorb');}

export function consumeHalo(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||r.kind!=='halo');}
export function consumeThorn(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||r.kind!=='thornReady');}

export function consumeAmmo(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||r.kind!=='ammo');}

export function consumeCathode(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||r.kind!=='cathode');}
// Renewal follows the duel's explicit malus list, not a generic status reset.
export function purgeRenewal(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||!['noCapture','immobile','warcryCap','chromaSlow','vampire','noAdvance','ashThreat','aegisCap','darkVerse','doomMark','doomSlow','defyDebt','petrified','petrifyGuard'].includes(r.kind));}
// Ripper follows the source MALUS list and purgeIds (ordinary immobilisation), not Renewal's shorter list. Never remove aegisLock, beneficial protections, or resource entitlements.
export function purgeTempleMalus(book,id){return filter(book,r=>r.pieceId!==id||!['noCapture','immobile','silence','rangeCap','rangeReduction','warcryCap','chromaSlow','aegisCap','floodSlow','vampire','sonar','cyteMark','talons','thrall','noAdvance','ashThreat','darkVerse','crystal','crystallized','radiation','givre','doomMark','doomSlow','defyDebt','petrified','petrifyGuard','follieInk'].includes(r.kind));}
export function clearAshThreat(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||r.kind!=='ashThreat');}

// Temporal return removes only source-listed malus, never an old snapshot, other marks, protections or hard Aegis lock.
export function purgeAnchorRecall(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||!['immobile','noCapture','warcryCap','chromaSlow','aegisCap','mark','rift','petrified','petrifyGuard','doomMark','doomSlow','defyDebt'].includes(r.kind));}
// Weak Metronome removes the explicit soft malus list, never hard locks or guards.
export function purgeMetronome(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||!['noCapture','rangeCap','rangeReduction','warcryCap','chromaSlow','aegisCap','darkVerse','vampire','ashThreat','cyteMark','talons','sonar','thrall','floodSlow','crystal','crystallized','radiation','givre','doomMark','doomSlow','defyDebt'].includes(r.kind));}

export function purgeMalletFreeze(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||r.kind!=='immobile');}
export function consumeDoomMark(book,pieceId,source){return filter(book,r=>r.pieceId!==pieceId||r.source!==source||r.kind!=='doomMark');}
// Jade source NEW_MALUS explicit: individual silence maps to noCapture; hard locks and buffs remain.
export function purgeJade(book,pieceId){return filter(book,r=>r.pieceId!==pieceId||!['immobile','noCapture','silence','warcryCap','chromaSlow','ophanimCap','aegisCap','darkVerse','noAdvance','ashThreat','vampire','sonar','rangeReduction','talons','cyteMark','doomMark','doomSlow','givre','petrified','petrifyGuard','defyDebt'].includes(r.kind));}
export function purgeRemedium(book,id){return filter(book,r=>r.pieceId!==id||!['noCapture','immobile','rangeReduction','warcryCap','chromaSlow','aegisCap','darkVerse','noAdvance','ashThreat','vampire','talons','cyteMark','sulfurMark'].includes(r.kind));}
