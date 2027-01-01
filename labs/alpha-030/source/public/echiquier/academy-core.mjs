// Academy 0.21: independent scenario registry and dedicated local progress.
// This module never touches game profiles, rewards, replay storage or networking.
import {FRAMES,FRAME_TIERS} from './engine.mjs?v=22.0';
export const ACADEMY_STORAGE_KEY='echiquier-du-neant.academy.v1';
export const ACADEMY_FRAME_IDS=Object.freeze(FRAME_TIERS.flatMap(t=>t.keys));
const tierById=new Map(FRAME_TIERS.flatMap((tier,index)=>tier.keys.map(id=>[id,index+1])));
const hasText=v=>typeof v==='string'&&v.trim().length>0;
const norm=v=>String(v??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
const square=v=>typeof v==='string'&&/^[a-h][1-8]$/.test(v);
function assertLesson(condition,message){if(!condition)throw Error('Académie : '+message);}
export function createAcademyRegistry(lessons,{requireFull=true}={}){
 assertLesson(Array.isArray(lessons),'liste de modules invalide');const byId=new Map();
 for(const lesson of lessons){
  const id=lesson?.id,frame=FRAMES[id];assertLesson(frame&&tierById.has(id)&&!byId.has(id),'module inconnu ou dupliqué '+id);
  assertLesson(lesson.isolated===true&&hasText(lesson.tagline)&&hasText(lesson.cooldownNote)&&Array.isArray(lesson.steps)&&lesson.steps.length>=4,'contrat incomplet '+id);
  const seen=new Set(),covered=new Set();
  for(const s of lesson.steps){assertLesson(hasText(s?.id)&&!seen.has(s.id)&&hasText(s.title)&&hasText(s.objective)&&hasText(s.hint)&&square(s.focusSquare)&&['move','spell'].includes(s.expectedMode)&&(s.learnerSide===undefined||['w','b'].includes(s.learnerSide))&&typeof s.createGame==='function'&&typeof s.verify==='function'&&typeof s.successText==='function','étape invalide '+id+':'+s?.id);seen.add(s.id);if(s.expectedMode==='spell'){assertLesson(hasText(s.expectedSpell),'pouvoir attendu absent '+id+':'+s.id);covered.add(s.expectedSpell);}}
  assertLesson(frame.spells.every(s=>covered.has(s.id)),'trois pouvoirs principaux non couverts '+id);
  byId.set(id,Object.freeze({...lesson,steps:Object.freeze(lesson.steps.map(s=>Object.freeze({...s})))}));
 }
 if(requireFull)assertLesson(byId.size===ACADEMY_FRAME_IDS.length&&ACADEMY_FRAME_IDS.every(id=>byId.has(id)),'roster incomplet '+byId.size+'/'+ACADEMY_FRAME_IDS.length);
 const list=Object.freeze(ACADEMY_FRAME_IDS.filter(id=>byId.has(id)).map(id=>byId.get(id)));
 return Object.freeze({list,get:id=>byId.get(id)||null,filter(tier='all',query=''){const q=norm(query);return list.filter(l=>(tier==='all'||String(tierById.get(l.id))===String(tier))&&(!q||norm([l.id,FRAMES[l.id].name,FRAMES[l.id].role].join(' ')).includes(q)));}});
}
export async function loadAcademyRegistry(){
 const packs=await Promise.all([
  import('./academy-p12.mjs?v=24.0.0'),import('./academy-p3.mjs?v=24.0.0'),import('./academy-p4.mjs?v=24.0.0'),import('./academy-p5.mjs?v=24.0.0'),
 ]);
 assertLesson(packs.every(p=>Array.isArray(p.lessons)),'un lot de modules est absent');return createAcademyRegistry(packs.flatMap(p=>p.lessons));
}
export function createAcademyProgress(registry,storage){
 const data=new Map();let storageIssue=!storage;
 try{const raw=storage?.getItem(ACADEMY_STORAGE_KEY);if(raw){if(raw.length>100_000)throw Error();const parsed=JSON.parse(raw);if(parsed?.version!==1||!parsed.modules||typeof parsed.modules!=='object'||Array.isArray(parsed.modules))throw Error();for(const lesson of registry.list){const ids=parsed.modules[lesson.id];if(Array.isArray(ids)){const valid=new Set(lesson.steps.map(s=>s.id));data.set(lesson.id,new Set(ids.filter(id=>valid.has(id))));}}}}catch{storageIssue=true;}
 function snapshot(){return Object.fromEntries(registry.list.filter(l=>data.get(l.id)?.size).map(l=>[l.id,l.steps.filter(s=>data.get(l.id)?.has(s.id)).map(s=>s.id)]));}
 function save(){try{storage?.setItem(ACADEMY_STORAGE_KEY,JSON.stringify({version:1,modules:snapshot()}));}catch{storageIssue=true;}}
 const complete=id=>{const lesson=registry.get(id);return !!lesson&&lesson.steps.every(s=>data.get(id)?.has(s.id));};
 return Object.freeze({snapshot,complete,completed:()=>registry.list.filter(l=>complete(l.id)).map(l=>l.id),count(id){return data.get(id)?.size||0;},firstUnfinished(id){const l=registry.get(id);if(!l)return -1;return l.steps.findIndex(s=>!data.get(id)?.has(s.id));},mark(id,stepId){const l=registry.get(id);if(!l?.steps.some(s=>s.id===stepId))return false;if(!data.has(id))data.set(id,new Set());const steps=data.get(id);if(!steps.has(stepId)){steps.add(stepId);save();}return true;},clearModule(id){if(!registry.get(id)||!data.get(id)?.size)return false;data.delete(id);save();return true;},summary(){return {complete:registry.list.filter(l=>complete(l.id)).length,total:registry.list.length,doneSteps:[...data.values()].reduce((n,s)=>n+s.size,0),totalSteps:registry.list.reduce((n,l)=>n+l.steps.length,0),storageIssue};}});
}
// Do not use the QA-only solution to accept an action. The pupil must actually
// commit the expected kind/power plus the lesson's own state-based predicate.
export function evaluateAcademyStep(step,game){
 const last=game?.log?.at(-1);
 if(!last||last.color!==(step.learnerSide??'w')||last.type!==step.expectedMode||(step.expectedMode==='spell'&&last.id!==step.expectedSpell))return {ok:false,reason:step.hint};
 try{const result=step.verify(game);if(!result?.ok)return {ok:false,reason:result?.reason||step.hint};return {ok:true,message:String(step.successText(game))};}catch{return {ok:false,reason:'Le résultat attendu n’a pas pu être vérifié. Réinitialise l’étape.'};}
}
/** Resolve only published principal powers, not arbitrary synthetic step IDs. */
export function resolveAcademyPower(registry,frameId,spellId){
 const lesson=registry?.get(frameId);
 if(!lesson||!FRAMES[frameId]?.spells?.some(s=>s.id===spellId))return null;
 const index=lesson.steps.findIndex(s=>s.expectedMode==='spell'&&s.expectedSpell===spellId);
 return index<0?null:{lesson,step:lesson.steps[index],index};
}
