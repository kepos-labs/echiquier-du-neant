// Display-only asset registry. Never derives a legal action or changes engine state.
import {pieceKind} from './terrain.mjs?v=14';
const units=new Set(['golem','venari','laika','sentient','merulina','seraph','weaver','demon','twin','sirius','orion','shadow','decoy','clone','molt','turret','effigy','oversphere','prism','mallet','mushroom_amanite','mushroom_dawn']);
const ground=new Set(['ice','spring','fire','no_stop','flood','corrosion','mine','web','alchemical','thread_slow','thread_stasis','thread_barrage','blessed','infested','haste','vitality']);
const structure=new Set(['wall','glass','anvil','pillar','portal','zipline','orb','photon','blackhole','bastille','cage','reap','lightwell','jadeWell']);
const resources={'Flammes':'flames','Cadence':'cadence','Soufre':'sulfur','Glace':'ice','Retenue':'restraint','Âmes':'souls','Pages':'pages','Éclats':'shards','Lizzie':'lizzie','Étoiles':'sirius_star'};
export const pieceArt=kind=>units.has(kind)?'unit/'+kind:null;
export function terrainArt(t){if(!t)return null;const k=t.kind==='thread'?'thread_'+t.mode:t.kind==='reservoir'?t.mode:t.kind==='noStop'?'no_stop':t.kind;return ground.has(k)?'ground/'+k:structure.has(k)?'structure/'+k:null;}
const statuses={absorb:'absorb',absolute:'absolute',conditional:'conditional',root:'root_ice_chain',range:'range',rift:'rift',stone:'stone',smoke:'smoke',expose:'crystal_expose'};
export const statusArt=kind=>Object.hasOwn(statuses,kind)?'status/'+statuses[kind]:null;
export const resourceArt=label=>Object.hasOwn(resources,label)?'resource/'+resources[label]:null;
export const detachedKind=({p,fx={}})=>pieceKind({ids:{a1:'virtual'},fx:{virtual:fx}},'a1',p);
export const artURL=(key,size=96)=>new URL('./art/'+key+'-'+size+'.webp',import.meta.url).href;
export function artImage(key,className){const image=document.createElement('img');image.className=className;image.alt='';image.setAttribute('aria-hidden','true');image.draggable=false;image.decoding='async';image.addEventListener('load',()=>{image.hidden=false;image.classList.add('art-loaded');},{once:true});image.addEventListener('error',()=>{image.hidden=true;image.classList.remove('art-loaded');},{once:true});image.srcset=artURL(key,96)+' 1x, '+artURL(key,192)+' 2x';image.src=artURL(key,96);return image;}
export function decorateArt(parent,key,className){let im=parent.querySelector(':scope > .'+className);if(!key){im?.remove();return;}if(im?.dataset.art===key)return;im?.remove();im=artImage(key,className);im.dataset.art=key;im.addEventListener('error',()=>im.remove(),{once:true});parent.append(im);}
// Keep the existing glyph in the DOM and show it if the image fails/has not loaded.
export function renderPieceArt(element,kind,camp,glyph){const key=pieceArt(kind);const old=element.querySelector(':scope > img');const ready=old?.complete&&old.naturalWidth>0;const same=old?.dataset.art===key&&element.textContent===glyph;
 element.className='piece '+(camp||'');if(kind)element.dataset.kind=kind;else delete element.dataset.kind;
 if(!key){delete element.dataset.art;element.textContent=glyph;return;}
 element.dataset.art=key;
 if(same){if(ready)element.classList.add('art-ready');return;}
 element.textContent=glyph;const im=artImage(key,'unit-art');im.dataset.art=key;element.append(im);
 const markReady=()=>{if(im.parentElement===element&&element.dataset.art===key)element.classList.add('art-ready');};
 im.addEventListener('load',markReady,{once:true});im.addEventListener('error',()=>{if(im.parentElement===element){im.remove();element.classList.remove('art-ready');}},{once:true});if(im.complete&&im.naturalWidth>0)markReady();
}
