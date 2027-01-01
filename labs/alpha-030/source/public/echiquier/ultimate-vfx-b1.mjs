// B1: direct status ultimates, presentation proof only. No target enumeration,
// no simulated board, no transport state and no deferred expiry animation.
import {immolated as fourImmolated} from './four-kit-ember.mjs?v=25.0';
import {heavyImmune as fourHeavy} from './four-kit-inaros.mjs?v=25.0';
import {dawnActive} from './four-kit-nokko.mjs?v=25.0';
import {ampSpecialist} from './four-kit-octavia.mjs?v=25.0';
import {furyActive} from './four-kit-valkyr.mjs?v=25.0';
const duelSeats=['w','b'],fourSeats=['s','e','n','w'];
const specifications=[
 ['frost','avalanche','immobile','status',8,'#b8e4f0','ice',360],
 ['loki','disarm','rangeCap','seat-status',3,'#9cc7cc','radialRange',410],
 ['rhino','stomp','immobile','status',24,'#edbb86','pressure',470],
 ['oberon','reckoning','immobile','status',16,'#a4d5a4','antlers',460],
 ['banshee','silence','silence','seat-status',3,'#b8bbec','soundLock',370],
 ['nyx','chaos','noCapture','status',196,'#c7addd','confusion',420],
 ['garuda','talons','retreatLock','status',2,'#d78491','claws',390],
 ['gauss','redline','moveBoost','seat-status',1,'#e1cf9f','speed',450]
];
const bySpell=Object.fromEntries(specifications.map(x=>[x[1],x]));
const byKit=Object.fromEntries(specifications.map(x=>[x[0],x[1]]));
export const signatures=specifications.map(([kitId,spellId,status,kind,limit,color,motif,duration])=>({kitId,spellId,stages:['cast'],limits:{[kind]:limit},values:{status:[status]},appearance:{color,motif,duration}}));
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),integer=Number.isSafeInteger,natural=x=>integer(x)&&x>=0;
const id=x=>typeof x==='string'&&x.length>0&&x.length<=200;
const isDuelSquare=x=>typeof x==='string'&&/^[a-h][1-8]$/.test(x);
const isFourSquare=x=>typeof x==='string'&&/^[a-n](?:[1-9]|1[0-4])$/.test(x);
const kind=x=>['p','n','b','r','q','k'].includes(x);
const diff=(a,b)=>[Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(Number(a.slice(1))-Number(b.slice(1)))];
const ortho=(a,b)=>diff(a,b).reduce((x,y)=>x+y,0)===1;
const cheb=(a,b)=>Math.max(...diff(a,b));
const squareMap=items=>new Map([...items.values()].map(x=>[x.square,x]));
const opposite=s=>s==='w'?'b':'w';
const hostile=(g,source,target)=>fourSeats.includes(target)&&target!==source&&(g.mode!=='teams'||fourSeats[(fourSeats.indexOf(source)+2)%4]!==target);
const timer=x=>natural(x)?x:0;
const observation={units:[{id:'id',square:'square',regular:'boolean',frozenUntil:'integer',frozenActive:'boolean',noCaptureUntil:'integer',noCaptureActive:'boolean',talonsUntil:'integer',talonsOwner:'seat'}],camps:[{seat:'seat',turn:'integer',remaining:'integer',rangeUntil:'integer',silenceUntil:'integer',boostUntil:'integer'}],blessed:[{square:'square',owner:'seat'}]};
// Actual board identity and timer state; engine predicates are observation-only.
// Public special token semantics are reduced to a boolean, never a raw token key.
function duelPieces(s){
 if(!Array.isArray(s?.pieces)||s.pieces.length>64)return null;const out=new Map(),sq=new Set();for(const p of s.pieces){if(!record(p)||!id(p.id)||!isDuelSquare(p.square)||!duelSeats.includes(p.color)||!kind(p.type)||out.has(p.id)||sq.has(p.square))return null;sq.add(p.square);out.set(p.id,{id:p.id,square:p.square,seat:p.color,type:p.type});}return out;
}
function duelObservation(s,pieces){
 const o=s?.observed?.b1;if(!record(o)||!Array.isArray(o.units)||o.units.length!==pieces.size||!Array.isArray(o.camps)||o.camps.length!==2||!Array.isArray(o.blessed)||o.blessed.length>64)return null;
 const units=new Map(),camps=new Map();for(const u of o.units){if(!record(u)||units.has(u.id)||pieces.get(u.id)?.square!==u.square||typeof u.regular!=='boolean')return null;units.set(u.id,u);}
 for(const row of o.camps){if(!record(row)||!duelSeats.includes(row.seat)||camps.has(row.seat)||!natural(row.turn))return null;camps.set(row.seat,row);}
 if(o.blessed.some(t=>!record(t)||!isDuelSquare(t.square)||!duelSeats.includes(t.owner))||new Set(o.blessed.map(t=>t.square)).size!==o.blessed.length)return null;
 return {units,camps,blessed:o.blessed};
}
const sameUnit=(a,b)=>a&&b&&a.id===b.id&&a.square===b.square&&a.seat===b.seat&&a.type===b.type;
const change=(oldUntil,newUntil,expected,oldTurn,finalTurn)=>natural(oldUntil)&&natural(newUntil)&&natural(oldTurn)&&natural(finalTurn)&&newUntil===expected&&newUntil>oldUntil&&newUntil>finalTurn?(oldUntil>oldTurn?'renew':'grant'):null;
const globalDuel=new Set(['disarm','silence','chaos','redline']);
const intentKeys=a=>record(a)&&Object.keys(a).length===4&&['kind','spellId','from','to'].every(k=>Object.hasOwn(a,k));
function castDuel(ctx){
 const {before,after,intent,actor}=ctx,sp=intent?.spellId,c=actor;if(ctx.committed!==true||ctx.view!=='live'||!intentKeys(intent)||intent.kind!=='spell'||!Object.hasOwn(bySpell,sp)||!duelSeats.includes(c)||before?.seat!==c||before.result||before.frames?.[c]!==bySpell[sp][0]||after?.frames?.[c]!==bySpell[sp][0]||after.ply!==before.ply+1||after.seq!==before.seq+1||after.entry?.type!=='spell'||after.entry.color!==c||after.entry.id!==sp||after.last?.spell!==sp||after.last.from!==intent.from||after.last.to!==intent.to)return [];
 const oldPieces=duelPieces(before),newPieces=duelPieces(after);if(!oldPieces||!newPieces)return [];const a=duelObservation(before,oldPieces),b=duelObservation(after,newPieces);if(!a||!b)return [];
 const turn=a.camps.get(c),next=b.camps.get(c);if(!natural(turn.remaining)||turn.remaining<1||next.remaining!==turn.remaining-1||next.turn!==turn.turn+1||b.camps.get(opposite(c)).turn!==a.camps.get(opposite(c)).turn)return [];
 const oldSquares=squareMap(oldPieces),from=intent.from,to=intent.to,enemy=opposite(c),source=oldSquares.get(from),status=bySpell[sp][2],effects=[];
 const zone=a.blessed.filter(t=>t.owner===c).map(t=>t.square);
 const global=globalDuel.has(sp)||(sp==='reckoning'&&zone.length>0);
 if(global?(from!=='global'||to!=='global'):!isDuelSquare(from)||!isDuelSquare(to)||sp!=='talons'&&from!==to)return [];
 if(!global&&sp!=='talons'&&(!source||source.seat!==c||!a.units.get(source.id).regular||sp==='avalanche'&&source.type==='k'))return [];
 if(['disarm','silence','redline'].includes(sp)){
  const target=sp==='redline'?c:enemy,key=sp==='redline'?'boostUntil':sp==='disarm'?'rangeUntil':'silenceUntil',old=a.camps.get(target),now=b.camps.get(target),delta=change(old[key],now[key],old.turn+(sp==='redline'?3:2),old.turn,now.turn);
  if(delta)effects.push({kind:'seat-status',seat:target,status,source:c,change:delta});
 }else for(const [id,p] of oldPieces){
  const q=newPieces.get(id),u=a.units.get(id),v=b.units.get(id);if(!sameUnit(p,q)||!u||!v||p.type==='k')continue;
  let eligible=false,delta=null;const old=a.camps.get(p.seat),now=b.camps.get(p.seat);
  if(sp==='avalanche')eligible=cheb(from,p.square)===1;
  if(sp==='stomp')eligible=p.seat===enemy&&u.regular&&cheb(from,p.square)<=2;
  if(sp==='reckoning')eligible=p.seat===enemy&&u.regular&&(zone.length?zone.includes(p.square)||zone.some(s=>oldSquares.get(s)?.seat===c&&a.units.get(oldSquares.get(s).id).regular&&ortho(s,p.square)):ortho(from,p.square));
  if(['avalanche','stomp','reckoning'].includes(sp)&&eligible&&v.frozenActive===true)delta=change(u.frozenUntil,v.frozenUntil,old.turn+(p.seat===c?2:1),old.turn,now.turn);
  if(sp==='chaos'&&p.seat===enemy&&u.regular&&[...oldSquares.values()].some(t=>t.seat===enemy&&ortho(t.square,p.square))&&v.noCaptureActive===true)delta=change(u.noCaptureUntil,v.noCaptureUntil,old.turn+1,old.turn,now.turn);
  if(sp==='talons'&&[from,to].includes(p.square)&&p.seat===enemy&&u.regular&&v.talonsOwner===c){delta=change(u.talonsOwner===c?u.talonsUntil:0,v.talonsUntil,before.ply+4,before.ply,after.ply);}
  if(delta)effects.push({kind:'status',id,square:q.square,status,source:c,change:delta});
 }
 return effects.length?[{seat:c,spellId:sp,stage:'cast',effects}]:[];
}
function fourPieces(board){if(!record(board))return null;const out=new Map();for(const [square,p] of Object.entries(board)){if(!isFourSquare(square)||!record(p)||!id(p.id)||out.has(p.id)||!kind(p.type)||p.seat!==null&&!fourSeats.includes(p.seat))return null;out.set(p.id,{id:p.id,square,seat:p.seat,type:p.type,logical:p.logical??null,unit:p});}return out;}
function validFourTurn(a,b,events){
 if(!record(a.turns)||!record(b.turns)||!natural(a.ply)||!natural(b.ply)||a.version!==b.version||a.mode!==b.mode||a.topology!==b.topology||a.ready!==true||a.result||!Array.isArray(a.active)||!Array.isArray(b.active))return false;
 const passes=events.filter(e=>e.kind==='pass');return passes.every(e=>fourSeats.includes(e.seat))&&b.ply===a.ply+1+passes.length&&fourSeats.every(s=>natural(a.turns[s])&&b.turns[s]===a.turns[s]+Number(s===a.turn)+passes.filter(e=>e.seat===s).length&&a.kits?.[s]===b.kits?.[s]);
}
function fourRow(g,piece,source,type,clock){const rows=g.statusBook?.[piece];if(rows==null)return 0;if(!Array.isArray(rows)||rows.some(x=>!record(x)))return null;const match=rows.filter(x=>x.kind===type&&x.source===source&&x.clock===clock);if(!match.length)return 0;if(match.length!==1||match[0].pieceId!==piece||match[0].value!==true||!natural(match[0].until))return null;return match[0].until;}
const effectKind={avalanche:'immobile',stomp:'immobile',reckoning:'immobile',silence:'silence',chaos:'noCapture',talons:'talons',redline:'redline'};
function castFour(ctx){
 const {before:a,after:b,events,intent,actor:c}=ctx,sp=intent?.spellId;if(!record(a)||!record(b)||ctx.committed!==true||ctx.view!=='live'||!intentKeys(intent)||intent.kind!=='spell'||!Object.hasOwn(bySpell,sp)||!fourSeats.includes(c)||a.turn!==c||a.kits?.[c]!==bySpell[sp][0]||!Array.isArray(events)||events.some(e=>!record(e))||!validFourTurn(a,b,events)||!a.active.includes(c)||!b.active.includes(c))return [];
 const {from,to}=intent,casts=events.filter(e=>e.kind==='spell');if(!isFourSquare(from)||!isFourSquare(to)||sp!=='talons'&&from!==to||casts.length!==1||casts[0].seat!==c||casts[0].spellId!==sp||casts[0].from!==from||casts[0].to!==to)return [];
 const old=a.powerSlots?.[c]?.[sp]?.remaining,now=b.powerSlots?.[c]?.[sp]?.remaining;if(!natural(old)||old<1||now!==old-1)return [];
 const prev=fourPieces(a.board),final=fourPieces(b.board);if(!prev||!final)return [];const board=squareMap(prev),anchor=board.get(from),zone=(a.blessedZones??[]).filter(t=>t.owner===c).map(t=>t.square),status=bySpell[sp][2],effects=[];
 if(sp!=='talons'&&(!anchor||anchor.seat!==c||anchor.unit.token))return [];
 if(['disarm','silence','chaos','redline'].includes(sp)&&anchor.type!=='k'||sp==='avalanche'&&anchor.type==='k'||sp==='reckoning'&&zone.length&&anchor.type!=='k')return [];
 if(sp==='disarm'){
  const hits=events.filter(e=>e.kind==='disarm'&&e.seat===c);if(hits.length!==1||!Array.isArray(hits[0].targets)||new Set(hits[0].targets).size!==hits[0].targets.length)return [];
  for(const s of hits[0].targets){if(!hostile(a,c,s)||!a.active.includes(s))return [];if(!b.active.includes(s))continue;const delta=change(a.disarms?.[s]?.[c]??0,b.disarms?.[s]?.[c],a.turns[s]+2,a.turns[s],b.turns[s]);if(delta)effects.push({kind:'seat-status',seat:s,status,source:c,change:delta});}
 }else{
  const hits=events.filter(e=>e.kind==='effect'&&e.effect===effectKind[sp]&&e.source===c),seen=new Set();
  for(const e of hits){const p=prev.get(e.pieceId),q=final.get(e.pieceId);if(!sameUnit(p,q)||p.logical!==q.logical||p.unit.token!==q.unit.token||q.seat!==e.seat||!a.active.includes(q.seat)||!b.active.includes(q.seat)||seen.has(q.id))continue;seen.add(q.id);
   let eligible=false,clock='victim-end',duration=1,target=q.seat;
   if(sp==='avalanche'){eligible=p.type!=='k'&&(!p.unit.token||p.unit.token==='shadow')&&cheb(from,p.square)===1;duration=p.seat===c?2:1;}
   if(sp==='stomp')eligible=p.type!=='k'&&!p.unit.token&&hostile(a,c,p.seat)&&cheb(from,p.square)<=2;
   if(sp==='reckoning')eligible=p.type!=='k'&&!p.unit.token&&hostile(a,c,p.seat)&&(zone.length?zone.includes(p.square)||zone.some(s=>board.get(s)?.seat===c&&!board.get(s).unit.token&&ortho(s,p.square)):ortho(from,p.square));
   if(sp==='chaos')eligible=p.type!=='k'&&!p.unit.token&&hostile(a,c,p.seat)&&[...board.values()].some(t=>t.seat===p.seat&&!t.unit.token&&ortho(t.square,p.square));
   if(sp==='talons'){eligible=p.type!=='k'&&!p.unit.token&&hostile(a,c,p.seat)&&[from,to].includes(p.square);duration=2;}
   if(sp==='silence'){eligible=p.type==='k'&&hostile(a,c,p.seat);duration=2;}
   if(sp==='redline'){eligible=p.type==='k'&&p.seat===c&&p.square===from;clock='source-start';duration=3;target=c;}
   if(!eligible||effectKind[sp]==='immobile'&&fourImmolated(b,q.unit)||sp==='chaos'&&(fourImmolated(b,q.unit)||fourHeavy(b,q.unit)||furyActive(b,q.unit)||dawnActive(b,q.unit)||ampSpecialist(b,q.unit)))continue;
   const old=fourRow(a,p.id,c,effectKind[sp],clock),now=fourRow(b,p.id,c,effectKind[sp],clock),delta=change(old,now,a.turns[target]+duration,a.turns[target],b.turns[target]);if(!delta)continue;
   effects.push(['silence','redline'].includes(sp)?{kind:'seat-status',seat:q.seat,status,source:c,change:delta}:{kind:'status',id:q.id,square:q.square,status,source:c,change:delta});
  }
 }
 return effects.length?[{seat:c,spellId:sp,stage:'cast',effects}]:[];
}
export const SLICE={id:'b1',kitIds:Object.keys(byKit),signatures,observation,observeDuel:()=>null,deriveDuel:castDuel,deriveFour:castFour};
