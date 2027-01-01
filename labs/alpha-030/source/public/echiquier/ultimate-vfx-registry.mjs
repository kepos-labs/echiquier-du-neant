// Central dispatch only. A slice proves effects from committed state; it does
// not render, mutate gameplay, simulate a move, or see credentials.
import {PILOT_VISUAL_SIGNATURES,normalizeSignature,sanitizeVisualBatch} from './ultimate-vfx-schema.mjs?v=27.0';
import {deriveDuelUltimate} from './ultimate-vfx-duel.mjs?v=27.0';
import {deriveFourUltimate} from './ultimate-vfx-four.mjs?v=27.0';
import {normalizeObservationShape,observedLiteral,pickVisualFields} from './ultimate-vfx-observation.mjs?v=27.0';
export {pickVisualFields};
const record=x=>x&&typeof x==='object'&&!Array.isArray(x),integer=x=>Number.isSafeInteger(x)&&x>=0;
const name=x=>typeof x==='string'&&/^[a-z][a-zA-Z0-9_-]{0,60}$/.test(x);
const own=(o,k)=>Object.hasOwn(o,k);
export function createVisualRegistry(slices=[]){
 if(!Array.isArray(slices))throw TypeError('Expected visual slices');const signatures=Object.assign(Object.create(null),PILOT_VISUAL_SIGNATURES),kitOwners=new Map(Object.values(PILOT_VISUAL_SIGNATURES).map(s=>[s.kitId,'pilot'])),ids=new Set(),registered=[];
 for(const x of slices){if(!record(x)||!name(x.id)||ids.has(x.id)||!Array.isArray(x.kitIds)||!x.kitIds.length||!Array.isArray(x.signatures)||typeof x.observeDuel!=='function'||typeof x.deriveDuel!=='function'||typeof x.deriveFour!=='function')throw TypeError('Invalid visual slice');ids.add(x.id);const kitIds=[...x.kitIds];if(new Set(kitIds).size!==kitIds.length||kitIds.some(k=>!name(k)||kitOwners.has(k)))throw TypeError('Duplicate visual kit');let seenKits=new Set();for(const raw of x.signatures){const s=normalizeSignature(raw);if(!kitIds.includes(s.kitId)||seenKits.has(s.kitId)||own(signatures,s.spellId))throw TypeError('Duplicate/missing visual signature');signatures[s.spellId]=s;seenKits.add(s.kitId);}if(seenKits.size!==kitIds.length)throw TypeError('Missing visual signature');kitIds.forEach(k=>kitOwners.set(k,x.id));registered.push(Object.freeze({id:x.id,kitIds:Object.freeze(kitIds),observation:normalizeObservationShape(x.observation),observeDuel:x.observeDuel,deriveDuel:x.deriveDuel,deriveFour:x.deriveFour}));}
 return Object.freeze({signatures:Object.freeze(signatures),slices:Object.freeze(registered)});
}
// Deliberately empty until approved B/C/D slices are independently tested.
export const VISUAL_REGISTRY=createVisualRegistry();
export function observeDuelVisuals(g,base,registry=VISUAL_REGISTRY,intent){const out={};if(!g||!record(base?.frames))return out;const active=new Set(Object.values(base.frames));for(const slice of registry.slices){if(!slice.kitIds.some(k=>active.has(k)))continue;try{const observation=slice.observeDuel(g,intent);if(observation!=null&&record(observation))out[slice.id]=observedLiteral(observation,slice.observation);}catch{}}return out;}
const allowedIntent=new Set(['move','spell','bonus','teleport','zipline','breach','pass']);
function validContext(c){if(!record(c)||c.view!=='live'||c.committed!==true||!allowedIntent.has(c.intent?.kind)||!integer(c.previousSeq)||c.nextSeq!==c.previousSeq+1||!record(c.before)||!record(c.after)||c.before===c.after||c.before.result)return false;
 if(c.board==='duel')return ['w','b'].includes(c.actor)&&c.before.seat===c.actor&&c.before.seq===c.previousSeq&&c.after.seq===c.nextSeq&&record(c.before.frames)&&record(c.after.frames)&&['w','b'].every(s=>c.before.frames[s]===c.after.frames[s]);
 if(c.board==='four')return ['s','e','n','w'].includes(c.actor)&&c.before.turn===c.actor&&c.before.ready===true&&record(c.before.board)&&record(c.after.board)&&c.before.version===c.after.version&&c.before.mode===c.after.mode&&c.before.topology===c.after.topology&&Array.isArray(c.events)&&c.events.every(record)&&['s','e','n','w'].every(s=>c.before.kits?.[s]===c.after.kits?.[s]);
 return false;
}
function committedBonusId({board,before,after,actor,intent,events}){
 if(board==='duel')return intent.kind==='spell'&&after.entry?.bonus===true&&after.entry.type==='spell'&&after.entry.color===actor&&after.entry.id===intent.spellId&&after.last?.spell===intent.spellId&&after.last?.from===intent.from&&before.ply===after.ply&&after.seat===actor?intent.spellId:null;
 if(board==='four'&&intent.kind==='bonus'&&typeof intent.bonusId==='string'&&before.ply===after.ply&&after.turn===actor&&['s','e','n','w'].every(s=>integer(before.turns?.[s])&&after.turns?.[s]===before.turns[s])){
  const rows=events.filter(e=>e.kind==='bonus'&&e.bonusId===intent.bonusId&&e.seat===actor&&e.from===intent.from&&e.to===intent.to);
  // Some native grouped returns expose their exact bonus flag per returned unit.
  if(rows.length===1||!rows.length&&events.some(e=>e.bonus===true&&e.seat===actor))return intent.bonusId;
 }
 return null;
}
export function deriveCommittedVisuals(ctx,registry=VISUAL_REGISTRY){
 if(!validContext(ctx))return [];
 const {board,before,after,actor,intent}=ctx,kits=board==='duel'?before.frames:before.kits??{},active=new Set(Object.values(kits)),output=[],bonusId=committedBonusId(ctx);
 try{const pilot=board==='duel'?deriveDuelUltimate(before,after,{committed:true,intent}):deriveFourUltimate(before,{ok:true,state:after,events:ctx.events},intent);if(pilot)output.push({...pilot,stage:'cast'});}catch{}
 for(const slice of registry.slices){if(!slice.kitIds.some(k=>active.has(k)))continue;try{const candidate=(board==='duel'?slice.deriveDuel:slice.deriveFour)(ctx);if(!Array.isArray(candidate))continue;for(const e of candidate){const signature=registry.signatures[e?.spellId];if(!signature||!slice.kitIds.includes(signature.kitId)||kits[e.seat]!==signature.kitId)continue;const stage=e.stage??'cast';if(stage==='cast'&&(intent.kind!=='spell'||intent.spellId!==e.spellId||e.seat!==actor||bonusId||after.entry?.bonus===true))continue;if(stage==='bonus'&&(!bonusId||e.seat!==actor||!signature.bonusIds?.includes(bonusId)))continue;if(board==='four'&&stage!=='cast'&&(!Array.isArray(e.effects)||e.effects.some(f=>f?.eventIndex===undefined?!signature.stateStages?.includes(stage):!integer(f.eventIndex)||f.eventIndex>=ctx.events.length)))continue;const proven=sanitizeVisualBatch([e],registry.signatures,actor);if(proven.length)output.push(proven[0]);}}catch{}}
 return sanitizeVisualBatch(output,registry.signatures,actor);
}
