// Shared, display-only registry. No engine state or filesystem access.
const units=new Set(['golem','venari','laika','sentient','merulina','seraph','weaver','demon','twin','sirius','orion','shadow','decoy','clone','molt','turret','effigy','oversphere','prism','mallet','mushroom_amanite','mushroom_dawn']);
const ground=new Set(['ice','spring','fire','no_stop','flood','corrosion','mine','web','alchemical','thread_slow','thread_stasis','thread_barrage','blessed','infested','haste','vitality']);
const structure=new Set(['wall','glass','anvil','pillar','portal','zipline','orb','photon','blackhole','bastille','cage','reap','lightwell','jadeWell']);
const resources={'Flammes':'flames','Cadence':'cadence','Soufre':'sulfur','Glace':'ice','Retenue':'restraint','Âmes':'souls','Pages':'pages','Éclats':'shards','Lizzie':'lizzie','Étoiles':'sirius_star'};
const orthodox=Object.freeze({p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'});
export const isOrthodoxPiece=kind=>Object.hasOwn(orthodox,kind);
export const pieceArt=kind=>isOrthodoxPiece(kind)?'unit/'+orthodox[kind]:units.has(kind)?'unit/'+kind:null;
export const PIECE_THEME_KEY='void-chess-piece-theme-v1';
// This setting changes only the root display layer, never a game or command.
// Preserve the original material accents when recoloring: neutral ceramic becomes graphite,
// warm gilding is screened from the source rather than turning the whole sprite brown.
function installObsidianPalette(doc){
 if(!doc.createElementNS||doc.getElementById('orokin-obsidian'))return;
 const svg=(tag,attrs={})=>{const el=doc.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el;};
 const host=svg('svg',{width:0,height:0,'aria-hidden':'true',class:'piece-palette-defs'}),defs=svg('defs');
 const filter=svg('filter',{id:'orokin-obsidian','color-interpolation-filters':'sRGB'});
 const base=svg('feColorMatrix',{in:'SourceGraphic',type:'matrix',values:'.11 .32 .04 0 .025 .11 .34 .04 0 .028 .10 .33 .05 0 .035 0 0 0 1 0',result:'base'});
 // Isolate only chromatic warm highlights; the alpha intersection preserves the exact source contour.
 const mask=svg('feColorMatrix',{in:'SourceGraphic',type:'matrix',values:'0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 5 0 -5 0 -1.05',result:'warmMask'});
 const gold=svg('feComposite',{in:'SourceGraphic',in2:'warmMask',operator:'in',result:'gold'});
 const merge=svg('feMerge');merge.append(svg('feMergeNode',{in:'base'}),svg('feMergeNode',{in:'gold'}));
 filter.append(base,mask,gold,merge);defs.append(filter);host.append(defs);doc.body.append(host);
}
export function bindPieceTheme(control,doc){
 const root=doc?.documentElement;if(!control||!root)return;
 installObsidianPalette(doc);
 let storage;try{storage=doc.defaultView?.localStorage;}catch{}
 let initial='orokin';try{if(storage?.getItem(PIECE_THEME_KEY)==='classic')initial='classic';}catch{}
 root.dataset.pieceTheme=control.value=initial;
 control.addEventListener('change',()=>{const theme=control.value==='classic'?'classic':'orokin';root.dataset.pieceTheme=theme;try{storage?.setItem(PIECE_THEME_KEY,theme);}catch{}});
}
export function terrainArt(t){if(!t)return null;const k=t.kind==='thread'?'thread_'+t.mode:t.kind==='reservoir'?t.mode:t.kind==='noStop'?'no_stop':t.kind;return ground.has(k)?'ground/'+k:structure.has(k)?'structure/'+k:null;}
const statuses={absorb:'absorb',absolute:'absolute',conditional:'conditional',root:'root_ice_chain',range:'range',rift:'rift',stone:'stone',smoke:'smoke',expose:'crystal_expose'};
export const statusArt=kind=>Object.hasOwn(statuses,kind)?'status/'+statuses[kind]:null;
export const resourceArt=label=>Object.hasOwn(resources,label)?'resource/'+resources[label]:null;

// Only runtime-mapped art is served by private mode. Assets for unreleased effects,
// decorative variants and impact animations are deliberately excluded.
const privateArtKeys=new Set([
 ...[...units,...Object.values(orthodox),'follie_balloon'].map(k=>'unit/'+k),
 ...[...ground].map(k=>'ground/'+k),
 ...[...structure].map(k=>'structure/'+k),
 ...Object.values(statuses).map(k=>'status/'+k),
 ...Object.values(resources).map(k=>'resource/'+k)
]);
export const privateArtPaths=Object.freeze([...privateArtKeys].flatMap(k=>[96,192].map(n=>'/art/'+k+'-'+n+'.webp')));
const privateArtPathSet=new Set(privateArtPaths);
export const isPrivateArtPath=path=>privateArtPathSet.has(path);
export const privateArtCatalogPath='/private-art-catalog.mjs';

// Display vocabulary only: type describes the underlying chess-piece form, not
// eligibility or behavior of logical special units. Keep projected rule strings
// byte-identical for historic journal replay; localize exclusively when rendering.
const baseNames=Object.freeze({p:'Pion',n:'Cavalier',b:'Fou',r:'Tour',q:'Dame',k:'Roi'});
const baseCategories=Object.freeze({p:'Pion',n:'Pièce mineure (Cavalier/Fou)',b:'Pièce mineure (Cavalier/Fou)',r:'Pièce majeure (Tour/Dame)',q:'Pièce majeure (Tour/Dame)',k:'Roi'});
export function pieceCategoryText(type,kind=type){if(!Object.hasOwn(baseCategories,type))return null;if(!kind||kind===type)return 'Catégorie : '+baseCategories[type];return 'Unité spéciale · forme de base : '+baseNames[type]+' · '+baseCategories[type]+'. Les règles de son type propre s’appliquent.';}
export function readableTacticalText(text){return typeof text==='string'?text.replace(/\bnon (?:royal(?:e?s?)|royaux)\b/g,'(sauf le Roi)').replace('sans être royal','sans être le Roi'):text;}
