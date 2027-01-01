// A reviewed slice declares the literal observation it needs. Never copy a raw
// game/DTO subtree, free-form object, arbitrary map key or arbitrary string.
const scalar=new Set(['boolean','number','integer','id','square','seat']);
const field=/^[a-zA-Z][a-zA-Z0-9_-]{0,60}$/;
const label=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,60}$/;
const id=/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,199}$/;
const square=/^[a-n](?:[1-9]|1[0-4])$/;
const seats=new Set(['w','b','s','e','n']);
const own=(o,k)=>Object.hasOwn(o,k);
const literal=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
function allowedField(k){
 if(!field.test(k))return false;
 const n=k.toLowerCase().replace(/[-_]/g,'');
 return !/token|credential|password|passkey|secret|account|email|uuid|cookie|claim|bearer|privatekey|apikey|accesskey|refreshkey|privateroll|futureroll|seed/.test(n)&&!/^(?:auth.*|rng.*|session.*|user(?:name|id)|phone.*|jwt|login.*|identity|chess|seen|log|raw(?:game|state|event)|constructor|prototype)$/.test(n);
}
function ownValue(o,k){const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!own(d,'value'))throw TypeError('Expected literal field');return d.value;}
function enumShape(v){return literal(v)&&Object.keys(v).length===1&&own(v,'enum');}
export function normalizeObservationShape(shape={}){
 let count=0;
 function shapeOf(s,depth){
  if(++count>4096||depth>8)throw TypeError('Oversized observation shape');
  if(typeof s==='string'&&scalar.has(s))return s;
  if(Array.isArray(s)&&s.length===1)return Object.freeze([shapeOf(ownValue(s,'0'),depth+1)]);
  if(!literal(s))throw TypeError('Invalid observation shape');
  if(enumShape(s)){
   const raw=ownValue(s,'enum');if(!Array.isArray(raw)||!raw.length||raw.length>196)throw TypeError('Invalid observation enum');const values=Array.from({length:raw.length},(_,i)=>ownValue(raw,String(i)));if(values.some(v=>typeof v!=='string'||!label.test(v)))throw TypeError('Invalid observation enum');
   return Object.freeze({enum:Object.freeze([...new Set(values)])});
  }
  const out=Object.create(null);
  for(const k of Object.keys(s)){if(!allowedField(k))throw TypeError('Forbidden observation field');out[k]=shapeOf(ownValue(s,k),depth+1);}
  return Object.freeze(out);
 }
 if(!literal(shape)||enumShape(shape))throw TypeError('Expected observation object shape');return shapeOf(shape,0);
}
function project(input,shape,strict){
 let count=0;
 function copy(v,s,depth){
  if(++count>4096||depth>8)throw TypeError('Oversized observation');
  if(v===null)return null;
  if(typeof s==='string'){
   const valid=s==='boolean'?typeof v==='boolean':s==='number'?typeof v==='number'&&Number.isFinite(v):s==='integer'?Number.isSafeInteger(v):s==='seat'?seats.has(v):s==='square'?typeof v==='string'&&square.test(v):s==='id'?typeof v==='string'&&id.test(v):false;
   if(!valid)throw TypeError('Wrong observation scalar');return v;
  }
  if(enumShape(s)){if(!s.enum.includes(v))throw TypeError('Unknown observation enum');return v;}
  if(Array.isArray(s)){
   if(!Array.isArray(v)||v.length>196)throw TypeError('Invalid observation list');
   if(strict&&Object.keys(v).some(k=>!/^(?:0|[1-9]\d*)$/.test(k)||Number(k)>=v.length))throw TypeError('Unexpected observation list field');
   return Array.from({length:v.length},(_,i)=>copy(ownValue(v,String(i)),s[0],depth+1));
  }
  if(!literal(v))throw TypeError('Invalid observation object');
  if(strict&&Object.keys(v).some(k=>!allowedField(k)||!own(s,k)))throw TypeError('Unexpected observation field');
  const out=Object.create(null);
  for(const k of Object.keys(s)){if(own(v,k)){const value=ownValue(v,k);out[k]=copy(value,s[k],depth+1);}}
  return out;
 }
 if(!literal(input))throw TypeError('Invalid observation');return copy(input,shape,0);
}
// External snapshot fields must already have been normalized by the owner slice;
// any undeclared field rejects its complete observation. No accessor execution.
export function observedLiteral(input,normalizedShape){return project(input,normalizedShape,true);}
// Explicit source projection: omit fields not declared, recursively copy/check
// what is selected; an invalid descriptor or selected value produces no fields.
// A legacy string-array selector is intentionally not accepted (raw subtree).
export function pickVisualFields(recordValue,shape){try{return project(recordValue,normalizeObservationShape(shape),false);}catch{return {};}}
