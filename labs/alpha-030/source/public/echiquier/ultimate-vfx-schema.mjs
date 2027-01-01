// Presentation-only schema. Signatures are static, reviewed kit manifests,
// never supplied by a game snapshot, event log or remote client.
const kinds=['transfer','remote-capture','revive','resource','tornado','destroy','absorbed','status','seat-status','guard','seat-guard','form','terrain','link','anchor','summon','store','return','roll','cooldown'];
const stages=['cast','trigger','bonus','expiry','return'];
const seats=['w','b','s','e','n'];
const square=v=>typeof v==='string'&&/^[a-n](?:[1-9]|1[0-4])$/.test(v);
const id=v=>typeof v==='string'&&v.length>0&&v.length<=200;
const key=v=>typeof v==='string'&&/^[a-z][a-zA-Z0-9_-]{0,60}$/.test(v);
const seat=v=>seats.includes(v),integer=v=>Number.isSafeInteger(v)&&v>=0;
const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
const pilots=[['mag','crush',{transfer:2},'#7bd5d8','magnetic',480],['volt','discharge',{transfer:1},'#efd28f','electric',450],['excalibur','blade',{'remote-capture':1},'#ebd2a3','blade',420],['ember','inferno',{revive:1,resource:1},'#ffab68','ember',620],['zephyr','tornado',{tornado:1},'#a1d9e8','wind',760]];
export const PILOT_VISUAL_SIGNATURES=Object.freeze(Object.fromEntries(pilots.map(([kitId,spellId,limits,color,motif,duration])=>[spellId,normalizeSignature({kitId,spellId,stages:['cast'],limits,values:spellId==='inferno'?{resource:['flames']}:{},appearance:{color,motif,duration}})])));
export function normalizeSignature(s){
 if(!record(s)||!key(s.kitId)||!key(s.spellId)||!Array.isArray(s.stages)||!s.stages.length||s.stages.some(x=>!stages.includes(x))||!record(s.limits)||!Object.keys(s.limits).length||Object.entries(s.limits).some(([k,n])=>!kinds.includes(k)||!integer(n)||n<1||n>196)||!record(s.values)||!record(s.appearance))throw TypeError('Invalid visual signature');
 const bonusIds=s.bonusIds??[];if(!Array.isArray(bonusIds)||bonusIds.some(x=>!key(x))||new Set(bonusIds).size!==bonusIds.length||bonusIds.length>8||s.stages.includes('bonus')!==Boolean(bonusIds.length))throw TypeError('Invalid visual bonus IDs');
 const stateStages=s.stateStages??[];if(!Array.isArray(stateStages)||new Set(stateStages).size!==stateStages.length||stateStages.some(x=>!['trigger','expiry','return'].includes(x)||!s.stages.includes(x)))throw TypeError('Invalid reviewed state stages');
 const {color,motif,duration}=s.appearance;if(!/^#[0-9a-f]{6}$/i.test(color)||!key(motif)||!integer(duration)||duration<120||duration>850)throw TypeError('Invalid visual appearance');
 const values={};for(const [k,v] of Object.entries(s.values)){if(!['status','guard','form','terrain','logical','container','resource','decree','slot'].includes(k)||!Array.isArray(v)||!v.length||v.some(x=>!key(x)))throw TypeError('Invalid visual values');values[k]=Object.freeze([...new Set(v)]);}
 return Object.freeze({kitId:s.kitId,spellId:s.spellId,stages:Object.freeze([...new Set(s.stages)]),...(bonusIds.length?{bonusIds:Object.freeze([...bonusIds])}:{}),...(stateStages.length?{stateStages:Object.freeze([...stateStages])}:{}),limits:Object.freeze({...s.limits}),values:Object.freeze(values),appearance:Object.freeze({color,motif,duration})});
}
const allowed=(s,k,v)=>s.values[k]?.includes(v)===true;
const transfer=t=>record(t)&&id(t.id)&&square(t.from)&&square(t.to)&&t.from!==t.to?{id:t.id,from:t.from,to:t.to}:null;
function typed(r,s,k,changesAllowed,target=true){const value=r[k];if(!allowed(s,k,value)||!changesAllowed.includes(r.change)||!seat(r.source))return null;if(target&&(!id(r.id)||!square(r.square)))return null;if(!target&&!seat(r.seat))return null;return {kind:r.kind,...(target?{id:r.id,square:r.square}:{seat:r.seat}),[k]:value,source:r.source,change:r.change};}
export function sanitizeVisualEffect(r,s){
 if(!record(r)||!Object.hasOwn(s.limits,r.kind))return null;let out=null;
 switch(r.kind){
 case 'transfer':case 'remote-capture':{const t=transfer(r);if(t){out={kind:r.kind,...t};if(r.transport!==undefined){if(r.kind!=='transfer'||!['teleport','step','swap','forced'].includes(r.transport))return null;out.transport=r.transport;}}break;}
 case 'revive':if(id(r.id)&&id(r.graveId)&&square(r.to))out={kind:r.kind,id:r.id,graveId:r.graveId,to:r.to};break;
 case 'tornado':if(['left','right'].includes(r.direction)&&Array.isArray(r.transfers)&&r.transfers.length>0&&r.transfers.length<=196){const ts=r.transfers.map(transfer);if(ts.every(Boolean)&&['id','from','to'].every(k=>new Set(ts.map(t=>t[k])).size===ts.length))out={kind:r.kind,direction:r.direction,transfers:ts};}break;
 case 'destroy':case 'absorbed':if(id(r.id)&&square(r.square)){out={kind:r.kind,id:r.id,square:r.square};if(r.sourceSquare!==undefined){if(!square(r.sourceSquare))return null;out.sourceSquare=r.sourceSquare;}if(r.attackerId!==undefined){if(!id(r.attackerId))return null;out.attackerId=r.attackerId;}}break;
 case 'status':case 'seat-status':out=typed(r,s,'status',['grant','renew','purge','expire'],r.kind==='status');break;
 case 'guard':case 'seat-guard':out=typed(r,s,'guard',['grant','renew','purge','expire','break'],r.kind==='guard');break;
 case 'form':if(id(r.id)&&square(r.square)&&allowed(s,'form',r.form)&&['enter','leave'].includes(r.change))out={kind:r.kind,id:r.id,square:r.square,form:r.form,change:r.change};break;
 case 'terrain':if(square(r.square)&&allowed(s,'terrain',r.terrain)&&seat(r.source)&&['place','renew','remove'].includes(r.change))out={kind:r.kind,square:r.square,terrain:r.terrain,source:r.source,change:r.change};break;
 case 'link':if(Array.isArray(r.ids)&&r.ids.length>0&&r.ids.length<=196&&r.ids.every(id)&&new Set(r.ids).size===r.ids.length&&seat(r.source)&&['mark','renew','trigger','remove'].includes(r.change))out={kind:r.kind,ids:[...r.ids],source:r.source,change:r.change};break;
 case 'anchor':if(id(r.id)&&square(r.square)&&seat(r.source)&&['mark','renew','trigger','remove'].includes(r.change))out={kind:r.kind,id:r.id,square:r.square,source:r.source,change:r.change};break;
 case 'summon':if(id(r.id)&&square(r.to)&&allowed(s,'logical',r.logical))out={kind:r.kind,id:r.id,to:r.to,logical:r.logical};break;
 case 'store':case 'return':{const k=r.kind==='store'?'from':'to';if(id(r.id)&&square(r[k])&&seat(r.source)&&allowed(s,'container',r.container))out={kind:r.kind,id:r.id,[k]:r[k],container:r.container,source:r.source};break;}
 case 'resource':if(allowed(s,'resource',r.name)&&integer(r.before)&&integer(r.after)&&r.before!==r.after){const change=r.change??(s.spellId==='inferno'?'spent':null);if(['spent','gained','net'].includes(change)&&(change!=='spent'||r.before>r.after)&&(change!=='gained'||r.after>r.before))out={kind:r.kind,name:r.name,before:r.before,after:r.after,...(r.change!==undefined?{change}: {})};}break;
 case 'cooldown':if(allowed(s,'slot',r.slot)&&integer(r.before)&&integer(r.after)&&r.before!==r.after)out={kind:r.kind,slot:r.slot,before:r.before,after:r.after};break;
 case 'roll':if(Array.isArray(r.dice)&&r.dice.length===3&&r.dice.every(n=>integer(n)&&n>=1&&n<=6)&&(r.decree===undefined||allowed(s,'decree',r.decree)))out={kind:r.kind,dice:[...r.dice],...(r.decree!==undefined?{decree:r.decree}:{})};break;
 }
 if(!out)return null;if(r.eventIndex!==undefined){if(!integer(r.eventIndex)||r.eventIndex>4096)return null;out.eventIndex=r.eventIndex;}return out;
}
export function sanitizeVisualBatch(input,signatures,actor){
 if(!Array.isArray(input)||input.length>67||!seat(actor))return [];
 const output=[],seen=new Set(),moved=new Set(),leaving=new Set(),origins=new Set(),destinations=new Set(),counts=new Map();let total=0;
 for(const e of input){const sig=record(e)&&Object.hasOwn(signatures,e.spellId)?signatures[e.spellId]:null,stage=e?.stage??'cast';if(!sig||!seat(e.seat)||!sig.stages.includes(stage)||(stage==='cast'||stage==='bonus')&&e.seat!==actor||!Array.isArray(e.effects)||!e.effects.length||e.effects.length>196)return [];
  const effects=[];for(const raw of e.effects){const r=sanitizeVisualEffect(raw,sig);if(!r)return [];const cause=JSON.stringify([e.seat,e.spellId,stage,r]);if(seen.has(cause))continue;seen.add(cause);const countKey=[e.seat,e.spellId,stage,r.kind].join(':');const n=(counts.get(countKey)||0)+1;counts.set(countKey,n);if(n>sig.limits[r.kind]||++total>512)return [];
   if(['store','destroy','remote-capture'].includes(r.kind)){if(leaving.has(r.id)||moved.has(r.id)||r.kind==='store'&&origins.has(r.from))return [];leaving.add(r.id);if(r.kind==='store')origins.add(r.from);}
   const transfers=r.kind==='tornado'?r.transfers:r.kind==='transfer'||['revive','summon','return'].includes(r.kind)?[r]:[];
   for(const t of transfers){if(moved.has(t.id)||leaving.has(t.id)||(t.from&&origins.has(t.from))||(t.to&&destinations.has(t.to)))return [];moved.add(t.id);if(t.from)origins.add(t.from);if(t.to)destinations.add(t.to);}
   effects.push(r);
  }if(effects.length)output.push({seat:e.seat,spellId:e.spellId,stage,effects});
 }return output;
}
