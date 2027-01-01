// Presentation-only proof projection for Pilot A. The caller must pass one
// authoritative accepted action (local result or contiguous remote receipt).
// Session/round/seq de-duplication belongs to the external cursor, not here.
import {deriveFourTornado} from './tornado-motion.mjs?v=26.0';
const SEATS=['s','e','n','w'],PILOTS=Object.freeze({crush:'mag',discharge:'volt',blade:'excalibur',inferno:'ember',tornado:'zephyr'});
const CAPTURES=new Set(['capture','token-captured','golem-captured','venari-captured','nekros-shadow-captured']);
const SQUARE=/^[a-n](?:[1-9]|1[0-4])$/,isSquare=s=>typeof s==='string'&&SQUARE.test(s),record=x=>!!x&&typeof x==='object'&&!Array.isArray(x),integer=n=>Number.isSafeInteger(n)&&n>=0;
const same=(a,b)=>a&&b&&a.id===b.id&&a.seat===b.seat&&a.type===b.type&&a.logical===b.logical&&a.token===b.token;
function boardIds(board){if(!record(board))return null;const ids=new Map();for(const [square,p] of Object.entries(board)){if(!isSquare(square)||!record(p)||!['p','n','b','r','q','k'].includes(p.type)||p.seat!==null&&!SEATS.includes(p.seat)||typeof p.id!=='string'||!p.id||ids.has(p.id))return null;ids.set(p.id,{square,p});}return ids;}
const hostile=(g,seat,other)=>SEATS.includes(other)&&other!==seat&&(g.mode!=='teams'||SEATS[(SEATS.indexOf(seat)+2)%4]!==other);
const select=(events,kind,seat,spellId)=>events.filter(e=>e.kind===kind&&e.seat===seat&&e.spellId===spellId);
function contiguous(before,after,events){
 if(!record(before)||!record(after)||before.ready!==true||before.result||before===after||!SEATS.includes(before.turn)||!integer(before.ply)||!integer(after.ply)||before.version!==after.version||before.topology!==after.topology||before.mode!==after.mode||!record(before.turns)||!record(after.turns))return false;
 const passes=events.filter(e=>e.kind==='pass');if(passes.some(e=>!SEATS.includes(e.seat))||after.ply!==before.ply+1+passes.length)return false;
 return SEATS.every(s=>before.kits?.[s]===after.kits?.[s]&&integer(before.turns[s])&&integer(after.turns[s])&&after.turns[s]===before.turns[s]+Number(s===before.turn)+passes.filter(e=>e.seat===s).length);
}
// Start at the committed nominal move. Follow only explicit arrival events
// for that same identity; an unrelated turn-boundary arrival is not its spell.
function transfer(before,final,events,from,nominal){
 const p=before[from];if(!p)return false;let to=nominal;
 for(const e of events)if(['ice-slide','wormhole-transfer'].includes(e.kind)&&e.pieceId===p.id){if(e.from!==to||!isSquare(e.to)||e.to===to)return false;to=e.to;}
 const landed=final.get(p.id);if(!landed)return null;if(!same(p,landed.p)||landed.square!==to)return false;
 return from===to?null:{kind:'transfer',id:p.id,from,to};
}
function reviveEffects(before,after,initial,final,events,seat,intent){
 const {from,to,graveId}=intent;if(from!==to||typeof graveId!=='string'||!graveId||!Array.isArray(before.graves?.[seat])||!Array.isArray(after.graves?.[seat]))return null;
 if(before.graves[seat].some(g=>!record(g))||after.graves[seat].some(g=>!record(g)))return null;
 const graves=before.graves[seat].filter(g=>g.id===graveId),revives=select(events,'revive',seat,'inferno');if(graves.length!==1||revives.length!==1||after.graves[seat].some(g=>g.id===graveId)||initial.has(graveId))return null;
 const revive=revives[0],p=revive.piece;if(revive.square!==to||revive.graveId!==graveId||!record(p)||p.seat!==seat||p.type!==graves[0].type||typeof p.id!=='string'||!p.id||p.id===graveId||initial.has(p.id))return null;
 const costs={p:1,n:2,b:3,r:4,q:5},cost=costs[p.type],resources=events.filter(e=>e.kind==='resource'&&e.resource==='flames'&&e.seat===seat),balance=before.emberState?.[seat]?.flames,ending=after.emberState?.[seat]?.flames;
 if(!cost||!integer(balance)||!integer(ending)||!resources.length)return null;
 let last=balance;for(const [i,e] of resources.entries()){if(!integer(e.before)||!integer(e.after)||e.before!==last||i===0&&e.after!==balance-cost||i>0&&e.after<e.before)return null;last=e.after;}if(last!==ending)return null;
 const landed=final.get(p.id),effects=[];if(landed){if(!same(p,landed.p)||landed.square!==to)return null;effects.push({kind:'revive',id:p.id,graveId,to});}
 // The cost is the actual spend event, not a net delta polluted by end-turn income.
 effects.push({kind:'resource',name:'flames',before:balance,after:resources[0].after});return effects;
}
export function deriveFourUltimate(before,result,intent){
 if(result?.ok!==true||!record(intent)||intent.kind!=='spell'||typeof intent.spellId!=='string'||!Object.hasOwn(PILOTS,intent.spellId)||!Array.isArray(result.events)||result.events.some(e=>!record(e))||!isSquare(intent.to))return null;
 const {spellId,from,to}=intent,keys=spellId==='inferno'?['kind','spellId','from','to','graveId']:['kind','spellId','from','to'];if(Object.keys(intent).length!==keys.length||keys.some(k=>!Object.hasOwn(intent,k))||!(spellId==='tornado'?['mode:left','mode:right'].includes(from):isSquare(from)))return null;
 const after=result.state,events=result.events,seat=before?.turn;if(!contiguous(before,after,events)||before.kits?.[seat]!==PILOTS[spellId])return null;
 const cast=events.filter(e=>e.kind==='spell');if(cast.length!==1||cast[0].seat!==seat||cast[0].spellId!==spellId||cast[0].from!==from||cast[0].to!==to)return null;
 const prevSlot=before.powerSlots?.[seat]?.[spellId],nextSlot=after.powerSlots?.[seat]?.[spellId];if(!integer(prevSlot?.remaining)||prevSlot.remaining<1||nextSlot?.remaining!==prevSlot.remaining-1)return null;
 const initial=boardIds(before.board),final=boardIds(after.board);if(!initial||!final)return null;
 let effects=[];
 if(spellId==='crush'){
  const swap=select(events,'swap',seat,spellId);if(swap.length!==1||swap[0].from!==from||swap[0].to!==to||from===to||!before.board[from]||!before.board[to]||before.board[from].seat!==before.board[to].seat||!hostile(before,seat,before.board[from].seat))return null;
  const a=transfer(before.board,final,events,from,to),b=transfer(before.board,final,events,to,from);if(a===false||b===false)return null;effects=[a,b].filter(Boolean);
 }else if(spellId==='discharge'){
  const moves=select(events,'move',seat,spellId);if(moves.length!==1||moves[0].from!==from||moves[0].to!==to||moves[0].pieceSeat!==seat||before.board[from]?.seat!==seat)return null;
  const actual=transfer(before.board,final,events,from,to);if(actual===false)return null;if(actual)effects=[actual];
 }else if(spellId==='blade'){
  const captures=events.filter(e=>CAPTURES.has(e.kind)&&e.seat===seat&&e.spellId===spellId),source=before.board[from],victim=before.board[to];
  if(captures.length!==1||captures[0].square!==to||!same(captures[0].piece,victim)||!source||source.seat!==seat||!same(source,after.board[from])||!victim||!hostile(before,seat,victim.seat)||final.has(victim.id))return null;
  effects=[{kind:'remote-capture',id:victim.id,from,to}];
 }else if(spellId==='inferno'){
  effects=reviveEffects(before,after,initial,final,events,seat,intent);if(!effects)return null;
 }else{
  const tornado=events.filter(e=>e.kind==='zephyr-tornado');if(tornado.length!==1||!Array.isArray(tornado[0].transfers)||tornado[0].transfers.some(t=>!record(t)||typeof t.id!=='string'||!t.id||!isSquare(t.from)||!isSquare(t.to)))return null;
  const row=s=>seat==='s'||seat==='n'?s.slice(1):s[0],moves=select(events,'move',seat,spellId);
  if(moves.length!==tornado[0].transfers.length||tornado[0].transfers.some(t=>row(t.from)!==row(to)||row(t.to)!==row(to)||moves.filter(e=>e.from===t.from&&e.to===t.to&&e.pieceSeat===before.board[t.from]?.seat).length!==1))return null;
  const actual=deriveFourTornado(before,result,intent);if(!actual)return null;effects=[{kind:'tornado',direction:actual.direction,transfers:actual.transfers.map(({id,from,to})=>({id,from,to}))}];
 }
 return effects.length?{seat,spellId,effects}:null;
}
