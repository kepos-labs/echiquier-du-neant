// Visual-only envelope and cursor; no board state or credentials retained.
const spells={crush:['transfer'],discharge:['transfer'],blade:['remote-capture'],inferno:['revive','resource'],tornado:['tornado']};
const allowedSeats=new Set(['w','b','s','e','n']);
const sq=s=>typeof s==='string'&&/^[a-n](?:[1-9]|1[0-4])$/.test(s);
const id=s=>typeof s==='string'&&s.length>0&&s.length<=200;
const transfer=t=>t&&id(t.id)&&sq(t.from)&&sq(t.to)&&t.from!==t.to?{id:t.id,from:t.from,to:t.to}:null;
function sanitize(effect){
 if(!effect||typeof effect!=='object')return null;
 switch(effect.kind){
  case 'transfer':case 'remote-capture':{const t=transfer(effect);return t?{kind:effect.kind,...t}:null;}
  case 'revive':return id(effect.id)&&id(effect.graveId)&&sq(effect.to)?{kind:'revive',id:effect.id,graveId:effect.graveId,to:effect.to}:null;
  case 'resource':return effect.name==='flames'&&Number.isInteger(effect.before)&&Number.isInteger(effect.after)&&effect.before>effect.after&&effect.after>=0?{kind:'resource',name:'flames',before:effect.before,after:effect.after}:null;
  case 'tornado':{if(!['left','right'].includes(effect.direction)||!Array.isArray(effect.transfers)||!effect.transfers.length||effect.transfers.length>196)return null;const ts=effect.transfers.map(transfer);return ts.every(Boolean)&&new Set(ts.map(t=>t.id)).size===ts.length&&new Set(ts.map(t=>t.from)).size===ts.length&&new Set(ts.map(t=>t.to)).size===ts.length?{kind:'tornado',direction:effect.direction,transfers:ts}:null;}
  default:return null;
 }
}
export function sanitizeUltimate(event){
 const kinds=Object.hasOwn(spells,event?.spellId)?spells[event.spellId]:null;
 if(!kinds||!allowedSeats.has(event.seat)||!Array.isArray(event.effects)||!event.effects.length||event.effects.length>196)return null;
 const effects=[],seen=new Set(),moved=new Set(),origins=new Set(),destinations=new Set(),counts=new Map();
 for(const row of event.effects){const e=sanitize(row);if(!e||!kinds.includes(e.kind))return null;const key=JSON.stringify(e);if(seen.has(key))continue;seen.add(key);const ids=e.kind==='tornado'?e.transfers.map(t=>t.id):e.kind==='transfer'||e.kind==='revive'?[e.id]:[];if(ids.some(id=>moved.has(id)))return null;ids.forEach(id=>moved.add(id));const from=e.kind==='transfer'?[e.from]:e.kind==='tornado'?e.transfers.map(t=>t.from):[],to=e.kind==='transfer'||e.kind==='revive'?[e.to]:e.kind==='tornado'?e.transfers.map(t=>t.to):[];if(from.some(s=>origins.has(s))||to.some(s=>destinations.has(s)))return null;from.forEach(s=>origins.add(s));to.forEach(s=>destinations.add(s));const n=(counts.get(e.kind)||0)+1;counts.set(e.kind,n);if(n>(event.spellId==='crush'&&e.kind==='transfer'?2:1))return null;effects.push(e);}
 return {seat:event.seat,spellId:event.spellId,effects};
}
export function createVisualCommitGate(){
 let baseline=null;
 const valid=s=>s&&Number.isSafeInteger(s.session)&&s.session>=0&&Number.isSafeInteger(s.round)&&s.round>=0&&Number.isSafeInteger(s.seq)&&s.seq>=0;
 function reset(s){baseline=valid(s)?{session:s.session,round:s.round,seq:s.seq}:null;}
 function advance(s){if(!baseline||!valid(s)||s.committed!==true||s.session!==baseline.session||s.round!==baseline.round||s.seq!==baseline.seq+1)return false;baseline.seq=s.seq;return true;}
 return {reset,advance};
}
export function createUltimateCursor(){const gate=createVisualCommitGate();return {reset:gate.reset,accept:(s,event)=>gate.advance(s)?sanitizeUltimate(event):null};
}
