import {immolated} from './four-kit-ember.mjs?v=25.0';
const specs=[
 ['voruna','ulfrun',{transfer:1,destroy:1,guard:1},{guard:['absolute']},'#cc9ea6','hunt'],
 ['caliban','fusionstrike',{destroy:1,status:1,terrain:14,guard:56},{status:['immobile'],terrain:['glass','wall','stone','pillar','anvil'],guard:['absorb','absolute']},'#c7b5ee','fusion'],
 ['jade','ophanim',{status:3,guard:6},{status:['rangeCap'],guard:['absorb','absolute']},'#bdecb5','ophanim'],
 ['gara','shatter',{destroy:1,status:20,terrain:2},{status:['immobile','noCapture'],terrain:['glass']},'#9edfe6','glass'],
 ['hydroid','tentacledeluge',{destroy:9,status:9,terrain:9},{status:['immobile'],terrain:['flood']},'#9ebde5','flood']
];
const definitions=Object.fromEntries(specs.map(x=>[x[1],x[0]]));
const seats=['s','e','n','w'],num=n=>Number.isSafeInteger(n)&&n>=0,record=x=>x&&typeof x==='object'&&!Array.isArray(x);
const square=(s,n)=>typeof s==='string'&&/^[a-n](?:[1-9]|1[0-4])$/.test(s)&&s.charCodeAt(0)-97<n&&Number(s.slice(1))<=n;
const dist=(a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(Number(a.slice(1))-Number(b.slice(1))));
const orth=(a,b)=>Math.abs(a.charCodeAt(0)-b.charCodeAt(0))+Math.abs(Number(a.slice(1))-Number(b.slice(1)));
const aligned=(a,b)=>a[0]===b[0]||a.slice(1)===b.slice(1);
const same=(a,b)=>a&&b&&a.id===b.id&&a.seat===b.seat&&a.type===b.type&&a.logical===b.logical&&a.token===b.token;
const stable=(a,b)=>same(a,b)&&a.square===b.square;
const live=(r,t)=>r&&r.until>t;
const envelope=(seat,spellId,effects)=>effects.length?[{seat,spellId,stage:'cast',effects}]:[];
function pieces(s,duel){
 const rows=duel?s.pieces?.map(p=>({...p,seat:p.color})):Object.entries(s.board??{}).map(([square,p])=>({...p,square}));
 if(!Array.isArray(rows)||rows.length>(duel?64:196)||rows.some(p=>!record(p)||typeof p.id!=='string'||!p.id||p.id.length>200||!square(p.square,duel?8:14)||!['p','n','b','r','q','k'].includes(p.type)))return null;
 if(new Set(rows.map(p=>p.id)).size!==rows.length||new Set(rows.map(p=>p.square)).size!==rows.length)return null;
 return new Map(rows.map(p=>[p.id,p]));
}
const at=(m,s)=>[...m.values()].find(p=>p.square===s);
const hostile=(ctx,p)=>p&&p.type!=='k'&&p.seat!==ctx.actor&&(ctx.board==='duel'?['w','b'].includes(p.seat):seats.includes(p.seat)&&(ctx.before.mode!=='teams'||seats[(seats.indexOf(ctx.actor)+2)%4]!==p.seat));
const related=(a,b)=>a===b||orth(a,b)===1;
function bounds(ctx,duel,A,tiles){
 const {intent,actor}=ctx,sp=intent.spellId,from=intent.from,to=intent.to,n=duel?8:14;
 if(!square(to,n))return null;
 if(sp==='ulfrun'){
  const [_,src,target]=duel?from.split(':'):['',from,intent.target];
  if(duel&&!from.startsWith('hunt:')||!square(src,n)||!square(target,n)||!hostile(ctx,at(A,target))||at(A,src)?.seat!==actor||dist(src,to)>3||orth(target,to)!==1)return null;
  return {source:src,cells:[target],target};
 }
 if(sp==='fusionstrike'||sp==='ophanim'){
  if(!square(from,n)||at(A,from)?.seat!==actor||sp==='fusionstrike'&&(!aligned(from,to)||dist(from,to)>4)||sp==='ophanim'&&dist(from,to)!==3)return null;
  const dx=Math.sign(to.charCodeAt(0)-from.charCodeAt(0)),dy=Math.sign(Number(to.slice(1))-Number(from.slice(1)));
  if(sp==='ophanim'&&dx&&dy&&Math.abs(to.charCodeAt(0)-from.charCodeAt(0))!==Math.abs(Number(to.slice(1))-Number(from.slice(1))))return null;
  const cells=sp==='fusionstrike'?Array.from({length:n},(_,i)=>dx?String.fromCharCode(97+i)+from.slice(1):from[0]+(i+1)):[1,2,3].map(i=>String.fromCharCode(from.charCodeAt(0)+dx*i)+(Number(from.slice(1))+dy*i));
  return {source:from,cells,target:to};
 }
 if(sp==='tentacledeluge'){if(from!==to)return null;return {source:from,cells:Array.from({length:9},(_,i)=>String.fromCharCode(from.charCodeAt(0)+i%3-1)+(Number(from.slice(1))+Math.floor(i/3)-1)).filter(s=>square(s,n))};}
 if(sp==='shatter'){
  const walls=tiles.filter(t=>t.terrain==='glass'&&t.owner===actor).map(t=>t.square);
  if(walls.length)return from===to?{source:null,cells:walls,target:to,walls}:null;
  const [_,src,first]=duel?from.split(':'):['',from,intent.direction];
  if(duel&&!from.startsWith('cut:')||!square(src,n)||!square(first,n)||at(A,src)?.seat!==actor||orth(src,first)!==1)return null;
  const second=String.fromCharCode(2*first.charCodeAt(0)-src.charCodeAt(0))+(2*Number(first.slice(1))-Number(src.slice(1)));
  return square(second,n)?{source:src,cells:[first,second],target:to,walls:[]}:null;
 }
 return null;
}
const permitted=(sp,b,p)=>sp==='shatter'?b.cells.some(s=>related(s,p.square)):b.cells.includes(p.square);
function duel(ctx){
 const {before:a,after:z,actor:c,intent}=ctx,sp=intent.spellId;
 if(intent.kind!=='spell'||Object.keys(intent).length!==4||a.frames[c]!==definitions[sp]||z.ply!==a.ply+1||z.entry?.type!=='spell'||z.entry.id!==sp||z.entry.color!==c||z.last?.spell!==sp||z.last.from!==intent.from)return [];
 const A=pieces(a,true),B=pieces(z,true),o=a.observed?.c2b,v=z.observed?.c2b;if(!A||!B||!o||!v)return [];
 const ca=o.camps.find(r=>r.seat===c),cb=v.camps.find(r=>r.seat===c);
 if(!ca||!cb||ca.remaining<1||cb.remaining!==ca.remaining-1||cb.turn!==ca.turn+1)return [];
 const b=bounds(ctx,true,A,o.tiles);if(!b)return [];
 const effects=[],old=new Map(o.units.map(x=>[x.id,x])),next=new Map(v.units.map(x=>[x.id,x]));
 if(old.size!==A.size||next.size!==B.size)return [];
 if(sp==='ulfrun'){
  const p=at(A,b.source),q=B.get(p.id),u=old.get(p.id),w=next.get(p.id);
  if(same(p,q)&&q.square===z.last.to&&q.square===intent.to&&p.square!==q.square){
   effects.push({kind:'transfer',id:p.id,from:p.square,to:q.square,transport:'teleport'});
   if(w?.defy===a.ply+4&&w.defy>(u?.defy??0))effects.push({kind:'guard',id:p.id,square:q.square,guard:'absolute',source:c,change:u.defy>a.ply?'renew':'grant'});
  }
 }else{
  if(z.last.to!==intent.to)return [];
  for(const p of A.values()){
   const q=B.get(p.id),u=old.get(p.id),w=next.get(p.id);if(!stable(p,q)||!hostile(ctx,p)||!permitted(sp,b,p)||!u||!w||u.square!==p.square||w.square!==q.square)continue;
   const t=o.camps.find(r=>r.seat===p.seat)?.turn,tt=v.camps.find(r=>r.seat===p.seat)?.turn;
   if(!num(t)||t!==tt)continue;
   if(sp==='ophanim'&&w.slow===t+2&&w.slow>u.slow)effects.push({kind:'status',id:p.id,square:p.square,status:'rangeCap',source:c,change:u.slow>t?'renew':'grant'});
   if(sp!=='ophanim'&&(sp!=='fusionstrike'||p.square===b.target)&&!(sp==='tentacledeluge'&&p.type==='p'&&o.tiles.some(t=>t.square===p.square&&t.terrain==='flood'&&t.owner===c)&&!u.rift)&&w.frozen===true&&w.freeze===t+(sp==='fusionstrike'?2:1)&&w.freeze>u.freeze)effects.push({kind:'status',id:p.id,square:p.square,status:'immobile',source:c,change:u.freeze>t?'renew':'grant'});
  }
  for(const t of o.tiles){if(!v.tiles.some(x=>x.square===t.square)&&t.until>z.ply&&((sp==='fusionstrike'&&b.cells.includes(t.square)&&t.terrain!=='flood')||(sp==='shatter'&&b.walls?.includes(t.square))))effects.push({kind:'terrain',square:t.square,terrain:t.terrain,source:t.owner,change:'remove'});}
  if(sp==='tentacledeluge')for(const t of v.tiles)if(t.terrain==='flood'&&t.owner===c&&b.cells.includes(t.square)&&t.until===a.ply+4&&!o.tiles.some(x=>x.square===t.square))effects.push({kind:'terrain',square:t.square,terrain:'flood',source:c,change:'place'});
 }
 return envelope(c,sp,effects);
}
const terrainKinds={'glass-broken':['glassWalls','glass'],'ice-wall-broken':['iceWalls','wall'],'stone-broken':['stoneWalls','stone'],'pillar-broken':['pillars','pillar'],'anvil-broken':['follieSketches','anvil']};
function tiles(g){return [...Object.entries(terrainKinds).flatMap(([kind,[key,terrain]])=>key==='follieSketches'?Object.entries(g[key]??{}).flatMap(([square,t])=>t.kind==='anvil'?[{...t,square,terrain,kind}]:[]):(g[key]??[]).map(t=>({...t,terrain,kind}))),...Object.entries(g.floods??{}).map(([square,t])=>({...t,square,terrain:'flood'}))];}
function four(ctx){
 const {before:a,after:z,actor:c,intent,events}=ctx,sp=intent.spellId;
 if(intent.kind!=='spell'||a.kits[c]!==definitions[sp]||Object.keys(intent).some(k=>!['kind','spellId','from','to',...(sp==='ulfrun'?['target']:sp==='shatter'?['direction']:[])].includes(k)))return [];
 const passes=events.filter(e=>e.kind==='pass'),casts=events.filter(e=>e.kind==='spell');
 if(z.ply!==a.ply+1+passes.length||seats.some(s=>z.turns[s]!==a.turns[s]+Number(s===c)+passes.filter(e=>e.seat===s).length)||casts.length!==1||casts[0].seat!==c||casts[0].spellId!==sp||casts[0].from!==intent.from||casts[0].to!==intent.to||a.powerSlots[c]?.[sp]?.remaining<1||z.powerSlots[c]?.[sp]?.remaining!==a.powerSlots[c]?.[sp]?.remaining-1)return [];
 const A=pieces(a,false),B=pieces(z,false);if(!A||!B)return [];
 const relevant=new Set();
 for(const e of events){
  let key;
  if(e.kind==='move'&&e.spellId===sp&&e.seat===c)key=['move',e.from,e.to,e.target];
  if(e.kind==='destroy'&&e.spellId===sp&&e.seat===c)key=['destroy',e.piece?.id];
  if(e.kind==='effect'&&e.source===c&&['immobile','invulnerable','ophanimCap','noCapture','stripProtection'].includes(e.effect))key=['effect',e.effect,e.pieceId];
  if(e.seat===c&&(e.kind==='flood-placed'||Object.hasOwn(terrainKinds,e.kind)))key=[e.kind,e.square];
  if(key){const k=JSON.stringify(key);if(relevant.has(k))return [];relevant.add(k);}
 }
 const unavailable=(g,id)=>[...(g.grendel?.entries??[]).map(x=>x.piece),...(g.follieBalloons??[]).map(x=>x.piece),...Object.values(g.graves??{}).flat(),...Object.values(g.calibanState??{}).flatMap(x=>x.grave??[]),...Object.values(g.urielState??{}).flatMap(x=>x.grave??[])].some(x=>x?.id===id);
 const oldTiles=tiles(a),newTiles=tiles(z),b=bounds(ctx,false,A,oldTiles);if(!b)return [];
 const effects=[],seen=new Set(),add=e=>{const k=JSON.stringify(e);if(!seen.has(k)){seen.add(k);effects.push(e);}};
 for(const e of events){
  if(e.kind==='move'&&sp==='ulfrun'&&e.seat===c&&e.spellId===sp&&e.from===b.source&&e.to===intent.to&&e.target===b.target){
   const p=at(A,e.from),q=B.get(p?.id);if(same(p,q)&&q.square===e.to&&p.seat===c)add({kind:'transfer',id:p.id,from:e.from,to:e.to,transport:'teleport'});
  }
  if(e.kind==='destroy'&&e.seat===c&&e.spellId===sp&&sp!=='ophanim'){
   const s=e.square??e.to,p=at(A,s);
   if(p&&hostile(ctx,p)&&same(p,e.piece)&&!B.has(p.id)&&!unavailable(a,p.id)&&!unavailable(z,p.id)&&permitted(sp,b,p)&&(sp==='tentacledeluge'?p.type==='p'&&oldTiles.some(t=>t.square===s&&t.terrain==='flood'&&t.owner===c):s===b.target)&&(sp==='fusionstrike'?e.square===intent.to&&p.type==='p':e.from===intent.from&&e.to===s&&(sp!=='shatter'||p.type==='p'))&&!events.some(x=>x.kind==='capture'&&[x.piece?.id,x.captured?.id].includes(p.id)))add({kind:'destroy',id:p.id,square:s});
  }
  if(e.kind==='effect'&&e.source===c){
   const p=A.get(e.pieceId),q=B.get(e.pieceId);if(!same(p,q)||q.seat!==e.seat)continue;
   if(e.effect==='stripProtection'&&['fusionstrike','ophanim'].includes(sp)&&stable(p,q)&&p.type!=='k'&&permitted(sp,b,p)&&(sp==='fusionstrike'||hostile(ctx,p))){
    const old=a.statusBook?.[p.id]??[],now=z.statusBook?.[p.id]??[];
    for(const r of old){const guard=r.kind==='absorb'?'absorb':['absoluteGuard','invulnerable','defyGuard'].includes(r.kind)?'absolute':null,owner=r.clock==='source-start'?r.source:p.seat;
     if(guard&&seats.includes(r.source)&&a.active.includes(r.source)&&z.active.includes(r.source)&&r.pieceId===p.id&&r.value===true&&r.until>z.turns[owner]&&!now.some(x=>x.kind===r.kind&&x.source===r.source&&x.clock===r.clock))add({kind:'guard',id:p.id,square:p.square,guard,source:r.source,change:'purge'});
    }continue;
   }
   const status=e.effect,guard=status==='invulnerable'&&sp==='ulfrun',range=status==='ophanimCap'&&sp==='ophanim',frozen=status==='immobile'&&['fusionstrike','shatter','tentacledeluge'].includes(sp),noCapture=status==='noCapture'&&sp==='shatter'&&b.walls?.length;
   if(guard?(p.square!==b.source||q.square!==intent.to||p.seat!==c):!stable(p,q)||!hostile(ctx,p)||!permitted(sp,b,p))continue;
   if((frozen||noCapture)&&immolated(z,q)||frozen&&sp==='fusionstrike'&&p.square!==b.target)continue;
   if(!guard&&!range&&!frozen&&!noCapture)continue;
   const clock=guard?'source-start':'victim-end',owner=guard?c:p.seat,duration=guard||range||sp==='fusionstrike'?2:1,value=range?1:true;
   const matches=g=>(g.statusBook?.[p.id]??[]).filter(r=>r.kind===status&&r.source===c&&r.clock===clock&&r.value===value&&r.pieceId===p.id);
   const old=matches(a),now=matches(z);if(old.length>1||now.length!==1||now[0].until!==a.turns[owner]+duration||now[0].until<=z.turns[owner]||old[0]?.until>=now[0].until)continue;
   const change=old[0]&&live(old[0],a.turns[owner])?'renew':'grant';
   add(guard?{kind:'guard',id:p.id,square:q.square,guard:'absolute',source:c,change}:{kind:'status',id:p.id,square:q.square,status:range?'rangeCap':status,source:c,change});
  }
  if(sp==='tentacledeluge'&&e.kind==='flood-placed'&&e.seat===c&&b.cells.includes(e.square)){
   const old=oldTiles.find(t=>t.square===e.square&&t.terrain==='flood'),now=newTiles.find(t=>t.square===e.square&&t.terrain==='flood');
   if(now?.owner===c&&now.expiresAt===a.turns[c]+2&&(!old||old.owner===c&&now.expiresAt>old.expiresAt))add({kind:'terrain',square:e.square,terrain:'flood',source:c,change:old?'renew':'place'});
  }
  if(['fusionstrike','shatter'].includes(sp)&&Object.hasOwn(terrainKinds,e.kind)&&e.seat===c&&b.cells.includes(e.square)){
   const old=oldTiles.find(t=>t.square===e.square&&t.kind===e.kind);
   if(old&&!newTiles.some(t=>t.square===e.square&&t.kind===e.kind)&&(sp==='shatter'?old.owner===c&&old.terrain==='glass':old.owner===e.owner))add({kind:'terrain',square:e.square,terrain:old.terrain,source:old.owner,change:'remove'});
  }
 }
 return envelope(c,sp,effects);
}
export const SLICE={id:'c2b',kitIds:specs.map(x=>x[0]),signatures:specs.map(([kitId,spellId,limits,values,color,motif])=>({kitId,spellId,stages:['cast'],limits,values,appearance:{color,motif,duration:540}})),observation:{units:[{id:'id',square:'square',freeze:'integer',frozen:'boolean',slow:'integer',defy:'integer',rift:'boolean'}],camps:[{seat:'seat',turn:'integer',remaining:'integer'}],tiles:[{square:'square',terrain:{enum:['glass','wall','anvil','pillar','flood']},owner:'seat',until:'integer'}]},observeDuel:()=>null,deriveDuel:duel,deriveFour:four};
