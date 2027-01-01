// Presentation-only proof of two direct terrain casts. No rule simulation,
// no inference from a piece move and no new zone assembled for rendering.
const spells={ravenous:{kit:'nidus',terrain:'infested',count:9},strangledome:{kit:'khora',terrain:'cage',count:4}};
const duelSeats=['w','b'],fourSeats=['s','e','n','w'];
const integer=n=>Number.isSafeInteger(n)&&n>=0,record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const square=(s,n)=>typeof s==='string'&&/^[a-n](?:[1-9]|1[0-4])$/.test(s)&&s.charCodeAt(0)-97<n&&Number(s.slice(1))<=n;
const sameCells=(a,b)=>Array.isArray(a)&&a.length===b.length&&new Set(a).size===a.length&&a.every(s=>b.includes(s));
function ownData(o,k){const d=Object.getOwnPropertyDescriptor(o,k);return d&&Object.hasOwn(d,'value')?d.value:undefined;}
function validBoard(rows,n,seats,key){
 if(!Array.isArray(rows)||rows.length>n*n)return false;
 const ids=new Set(),squares=new Set();for(const [sq,p] of rows){if(!square(sq,n)||squares.has(sq)||!record(p)||typeof p.id!=='string'||!p.id||p.id.length>200||ids.has(p.id)||!['p','n','b','r','q','k'].includes(p.type)||(!seats.includes(p[key])&&(key!=='seat'||p[key]!==null)))return false;squares.add(sq);ids.add(p.id);}
 return true;
}
const duelBoard=s=>Array.isArray(s.pieces)&&validBoard(s.pieces.map(p=>[p?.square,p]),8,duelSeats,'color');
const fourBoard=s=>record(s.board)&&validBoard(Object.entries(s.board),14,fourSeats,'seat');
function footprint(center,spell,n){
 if(!square(center,n))return [];
 const x=center.charCodeAt(0)-97,y=Number(center.slice(1))-1,cells=[];
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
  if(spell==='strangledome'&&Math.abs(dx)+Math.abs(dy)!==1)continue;
  if(x+dx<0||y+dy<0||x+dx>=n||y+dy>=n)return [];
  cells.push(String.fromCharCode(97+x+dx)+String(y+dy+1));
 }
 return cells;
}
function envelope(seat,spellId,terrain,cells){return [{seat,spellId,stage:'cast',effects:cells.map(square=>({kind:'terrain',square,terrain,source:seat,change:'place'}))}];}
function castProof(ctx){
 const {actor:seat,intent,board,before,after}=ctx,spellId=intent?.spellId,def=Object.hasOwn(spells,spellId)?spells[spellId]:null;
 if(!def||intent.kind!=='spell'||Object.keys(intent).length!==4||!['kind','spellId','from','to'].every(k=>Object.hasOwn(intent,k))||intent.from!==intent.to)return null;
 const n=board==='duel'?8:14,cells=footprint(intent.to,spellId,n);
 if(cells.length!==def.count||(board==='duel'?before.frames:before.kits)?.[seat]!==def.kit||(board==='duel'?after.frames:after.kits)?.[seat]!==def.kit)return null;
 return {seat,spellId,def,center:intent.to,cells};
}
function validDuelObs(o){
 return record(o)&&Array.isArray(o.occupied)&&o.occupied.length<=64&&o.occupied.every(s=>square(s,8))&&new Set(o.occupied).size===o.occupied.length&&Array.isArray(o.tiles)&&o.tiles.length<=64&&new Set(o.tiles.map(t=>t?.square)).size===o.tiles.length&&o.tiles.every(t=>record(t)&&o.occupied.includes(t.square)&&duelSeats.includes(t.seat)&&integer(t.until)&&((t.terrain==='infested'&&t.center===null)||(t.terrain==='cage'&&square(t.center,8))));
}
// Occupied squares are all existing terrain keys; the only values copied are
// the two exact zone kinds' public owner/expiry/centre facts. No game state,
// logs, identifiers, private seeds, credentials or arbitrary nested data.
function observeDuel(g){
 const terrain=ownData(g,'terrain');if(!record(terrain))return null;
 const occupied=[],tiles=[];
 for(const sq of Object.keys(terrain)){
  const row=ownData(terrain,sq);if(!square(sq,8)||!record(row))return null;occupied.push(sq);
  const kind=ownData(row,'kind');if(typeof kind!=='string')return null;if(!['infested','cage'].includes(kind))continue;
  const tile={square:sq,terrain:kind,seat:ownData(row,'owner'),until:ownData(row,'until'),center:kind==='cage'?ownData(row,'group'):null};
  tiles.push(tile);
 }
 const value={occupied,tiles};return validDuelObs(value)?value:null;
}
function deriveDuel(ctx){
 const proof=castProof(ctx);if(!proof)return [];
 const {seat,spellId,def,center,cells}=proof,{before,after}=ctx,a=before.observed?.b3,b=after.observed?.b3;
 if(!duelSeats.includes(seat)||!duelBoard(before)||!duelBoard(after)||!integer(before.ply)||after.ply!==before.ply+1||after.entry?.type!=='spell'||after.entry.color!==seat||after.entry.id!==spellId||after.last?.spell!==spellId||after.last.from!==center||after.last.to!==center||!validDuelObs(a)||!validDuelObs(b)||cells.some(s=>a.occupied.includes(s)))return [];
 const placed=b.tiles.filter(t=>!a.occupied.includes(t.square)&&t.terrain===def.terrain&&t.seat===seat);
 if(!sameCells(placed.map(t=>t.square),cells)||placed.some(t=>t.until!==before.ply+4||(spellId==='strangledome'?t.center!==center:t.center!==null)))return [];
 // A cage center stays unmarked; the nine infestation cells include center.
 if(spellId==='strangledome'&&(a.occupied.includes(center)||b.occupied.includes(center)))return [];
 return envelope(seat,spellId,def.terrain,placed.map(t=>t.square));
}
function contiguousFour(before,after,events){
 if(!integer(before.ply)||!integer(after.ply)||!record(before.turns)||!record(after.turns))return false;
 const passes=events.filter(e=>e.kind==='pass');
 return passes.every(e=>fourSeats.includes(e.seat))&&after.ply===before.ply+1+passes.length&&fourSeats.every(s=>integer(before.turns[s])&&integer(after.turns[s])&&after.turns[s]===before.turns[s]+Number(s===before.turn)+passes.filter(e=>e.seat===s).length);
}
function deriveFour(ctx){
 const proof=castProof(ctx);if(!proof)return [];
 const {seat,spellId,def,center,cells}=proof,{before,after,events}=ctx;
 if(!fourSeats.includes(seat)||!fourBoard(before)||!fourBoard(after)||!contiguousFour(before,after,events))return [];
 const casts=events.filter(e=>e.kind==='spell'),prev=before.powerSlots?.[seat]?.[spellId]?.remaining,next=after.powerSlots?.[seat]?.[spellId]?.remaining;
 if(casts.length!==1||casts[0].seat!==seat||casts[0].spellId!==spellId||casts[0].from!==center||casts[0].to!==center||!integer(prev)||prev<1||next!==prev-1)return [];
 const expiresAt=before.turns[seat]+2;
 if(spellId==='ravenous'){
  const changes=events.filter(e=>e.kind==='infested-placed');
  if(changes.length!==9||changes.some(e=>e.seat!==seat)||!sameCells(changes.map(e=>e.square),cells)||!record(before.infested)||!record(after.infested))return [];
  if(cells.some(s=>Object.hasOwn(before.infested,s)||after.infested[s]?.owner!==seat||after.infested[s]?.expiresAt!==expiresAt))return [];
  const added=Object.keys(after.infested).filter(s=>!Object.hasOwn(before.infested,s)&&after.infested[s]?.owner===seat);
  if(!sameCells(added,cells))return [];
  return envelope(seat,spellId,def.terrain,changes.map(e=>e.square));
 }
 const changes=events.filter(e=>e.kind==='cage-placed');
 if(changes.length!==1||changes[0].seat!==seat||changes[0].center!==center||!sameCells(changes[0].cells,cells)||!Array.isArray(before.cages)||!Array.isArray(after.cages)||before.cages.some(c=>!Array.isArray(c?.cells)||c.cells.some(s=>cells.includes(s))))return [];
 const final=after.cages.filter(c=>c?.owner===seat&&c.center===center&&c.expiresAt===expiresAt&&sameCells(c.cells,cells));
 if(final.length!==1)return [];
 return envelope(seat,spellId,def.terrain,changes[0].cells);
}
export const SLICE={id:'b3',kitIds:['nidus','khora'],signatures:[
 {kitId:'nidus',spellId:'ravenous',stages:['cast'],limits:{terrain:9},values:{terrain:['infested']},appearance:{color:'#95b46b',motif:'infested',duration:600}},
 {kitId:'khora',spellId:'strangledome',stages:['cast'],limits:{terrain:4},values:{terrain:['cage']},appearance:{color:'#a785bc',motif:'chains',duration:600}}
 ],observation:{occupied:['square'],tiles:[{square:'square',terrain:{enum:['infested','cage']},seat:'seat',until:'integer',center:'square'}]},observeDuel,deriveDuel,deriveFour};