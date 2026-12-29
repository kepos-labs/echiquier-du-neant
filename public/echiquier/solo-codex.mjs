import {FRAMES,FRAME_TIERS,SQ,newGame,logicalPiece} from './engine.mjs?v=22.0';
import {pieceKindLabel} from './presentation.mjs?v=22.0';

const glyph={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};
const difficulties={easy:'Facile',normal:'Normal',hard:'Difficile'};

// Read-only canonical formation, not a second representation of the engine rules.
function compareData(id){
 const g=newGame(id,'mag',undefined,{seed:1});
 const position=SQ.map(s=>({square:s,piece:logicalPiece(g,s)})).filter(({piece})=>piece?.color==='w');
 const rights=g.chess.fen().split(' ')[2];
 return {frame:FRAMES[id],position,castling:[rights.includes('K')?'petit':null,rights.includes('Q')?'grand':null].filter(Boolean)};
}

export function bindSoloCodex(doc,{isDiscovery}){
 const $=id=>doc.getElementById(id);
 const make=(tag,cls='',text='')=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
 function fillFrames(select,value){
  for(const tier of FRAME_TIERS){
   const group=make('optgroup');group.label=tier.label;
   for(const id of tier.keys){const option=make('option','',FRAMES[id].name+' · '+FRAMES[id].role);option.value=id;group.append(option);}
   select.append(group);
  }
  select.value=value;
 }
 const currentDifficulty=()=>$('cpuDifficulty').querySelector('[name=cpuDifficulty]:checked')?.value||'normal';
 const setDifficulty=difficulty=>{const option=[...$('cpuDifficulty').querySelectorAll('[name=cpuDifficulty]')].find(e=>e.value===difficulty);if(option)option.checked=true;};
 const hasFrame=(element,id)=>Array.from(element.options).some(o=>o.value===id);
 const setFrame=(element,id)=>{element.value=id;element.dispatchEvent(new Event('change',{bubbles:true}));};
 const sync=()=>{$('soloPresets').hidden=!isDiscovery();$('soloPresets').disabled=!isDiscovery();};
 function applyPreset(kind){
  if(!isDiscovery())return;
  const target=$('presetFrame').value,draft=kind==='learn'?$('whiteFrame'):$('blackFrame');
  if(kind!=='rules'&&(!Object.hasOwn(FRAMES,target)||!hasFrame(draft,target))){
   $('presetFeedback').textContent='Cette Warframe ne figure pas dans la sélection actuelle.';return;
  }
  if(kind!=='rules')setFrame(draft,target);
  $('labUnlock').checked=false;
  setDifficulty(kind==='learn'?'easy':'normal');
  $('presetFeedback').textContent=(kind==='learn'?'Apprendre '+FRAMES[target].name+' · Céphalon Facile.':kind==='counter'?'Contrer '+FRAMES[target].name+' · Céphalon Normal.':'Céphalon Normal. Ta sélection reste inchangée.')+' Déblocages et recharges réels. Tu peux encore modifier les réglages avant de lancer.';
 }
 fillFrames($('presetFrame'),'mag');
 $('presetLearn').addEventListener('click',()=>applyPreset('learn'));
 $('presetCounter').addEventListener('click',()=>applyPreset('counter'));
 $('presetRules').addEventListener('click',()=>applyPreset('rules'));
 // A rematch preserves only the real Discovery options. An empty seed stays
 // empty, giving the new match its own random draw as in ordinary Discovery.
 function capture(seed){
  if(!isDiscovery())return null;
  return Object.freeze({white:$('whiteFrame').value,black:$('blackFrame').value,difficulty:currentDifficulty(),rapid:$('labUnlock').checked,seed:seed===undefined?'':String(seed)});
 }
 function restore(config){
  if(!isDiscovery()||!config||!hasFrame($('whiteFrame'),config.white)||!hasFrame($('blackFrame'),config.black)||!Object.hasOwn(difficulties,config.difficulty))return false;
  setFrame($('whiteFrame'),config.white);setFrame($('blackFrame'),config.black);
  setDifficulty(config.difficulty);$('labUnlock').checked=config.rapid;$('gameSeed').value=config.seed;
  return true;
 }

 for(const side of ['A','B']){
  const select=$('compareFrame'+side),card=$('compareCard'+side);
  fillFrames(select,side==='A'?'mag':'volt');
  function render(){
   const id=select.value;
   if(!Object.hasOwn(FRAMES,id))return;
   const {frame,position,castling}=compareData(id),bySquare=new Map(position.map(p=>[p.square,p.piece]));
   const formation=make('ul','compare-formation');formation.setAttribute('aria-label','Formation blanche de départ');formation.setAttribute('role','list');
   // The engine currently places every initial white unit on ranks 1–3.
   // Extend the displayed range if the canonical formation grows.
   const lastRank=Math.max(3,...position.map(p=>Number(p.square[1])));
   for(const square of SQ.filter(s=>Number(s[1])<=lastRank)){
    const p=bySquare.get(square),cell=make('li','compare-square'+((square.charCodeAt(0)-97+Number(square[1]))%2?' compare-dark':''));
    cell.dataset.compareSquare=square;
    if(p){cell.dataset.compareKind=p.kind;cell.title=square+' : '+pieceKindLabel(p.kind);}
    else cell.title=square+' : vide';
    const mark=make('span','',p?glyph[p.type]:'·');mark.setAttribute('aria-hidden','true');
    const label=make('span','compare-sr',cell.title);cell.append(mark,label);formation.append(cell);
   }
   const special=position.filter(({piece})=>piece.kind!==piece.type).map(({square,piece})=>square+' : '+pieceKindLabel(piece.kind));
   const tier=FRAME_TIERS.find(t=>t.keys.includes(id));
   card.style.setProperty('--compare-frame',frame.color);
   card.replaceChildren(make('h4','compare-name',frame.name+' · '+frame.role),make('p','code',tier.label),make('h5','','Formation'),formation,
    make('p','compare-description',castling.length?'Droits de roque initiaux : '+castling.join(' et ')+'.':'Aucun droit de roque initial.'),
    ...(special.length?[make('p','compare-description','Unités spéciales : '+special.join(' · '))]:[]),make('h5','','Passif'),make('p','compare-description',frame.desc),make('h5','','Capacités'));
   for(const sp of frame.spells){
    const row=make('section','compare-power');row.dataset.compareSpell=sp.id;
    const label=make('h6','',sp.name),meta=make('p','compare-meta','T'+(sp.unlock||1)+' · CD '+(sp.cd||0)+' · '+sp.uses+' charge'+(sp.uses===1?'':'s')),description=make('p','compare-description',sp.desc);
    const button=make('button','compare-tutorial','Essayer ce pouvoir ↗');button.type='button';button.setAttribute('aria-label','Essayer ce pouvoir : '+frame.name+' · '+sp.name+' dans l’Académie');
    button.addEventListener('click',()=>{if($('setup').hidden||!$('shop').hidden)return;doc.dispatchEvent(new CustomEvent('echiquier:academy-power',{detail:{frameId:id,spellId:sp.id}}));});
    row.append(label,meta,description,button);card.append(row);
   }
  }
  select.addEventListener('change',render);render();
 }
 sync();return {sync,capture,restore};
}
