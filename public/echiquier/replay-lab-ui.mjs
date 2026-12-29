// The native modal is intentionally separate from the duel controller. It only
// receives an archived AI match and never calls profile, journal or PvP code.
import {createReplayLab,replayPieceLabel} from './replay-lab.mjs?v=22.0';
import {projectPublic} from './match-codec.mjs?v=22.0';
import {FRAMES,availableSpells,outcome,isCheck} from './engine.mjs?v=22.0';
import {pieceKindLabel} from './presentation.mjs?v=22.0';
import {pieceArt,artImage} from './art.mjs?v=22.0';
const make=(tag,cls='',txt='')=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el;};
const id=(e,name)=>{e.id='replayLab'+name;return e;};
const camp=c=>c==='w'?'Blancs':c==='b'?'Noirs':'Neutre';
const standard={p:'♟',r:'♜',n:'♞',b:'♝',q:'♛',k:'♚'};
const modes={slow:'Ralentir',speed:'Accélérer',retreat:'Retraite',left:'Gauche',right:'Droite',haste:'Hâte',vitality:'Vitalité',file:'Colonne',rank:'Rangée',effigy:'Autoportrait',spring:'Tremplin',anvil:'Enclume',sirius:'Sirius',orion:'Orion',light:'Sanctuaire',blackhole:'Ergosphère'};
const composites={creuset:'Source / direction',whirl:'Source / destination',mercy:'Source / cible',frost:'Source / destination',summon:'Réinvocation / première cible',copy:'Pion / pièce copiée',chakra:'Source / cible',blood:'Pion sacrifié / allié',hunt:'Source / proie',cut:'Source / direction'};
const coord=x=>/^[a-h][1-8]$/.test(x);
function anchorLabel(x,view){
 if(x==='global')return 'Effet global';
 if(coord(x)){const p=view.board.find(p=>p.square===x);return x+(p?' · '+replayPieceLabel(p)+' ('+camp(p.color)+')':'');}
 const [prefix,...parts]=x.split(':');
 if(prefix==='mode')return 'Mode : '+(modes[parts[0]]||parts.join(' '));
 if(prefix==='grave'){const p=Object.values(view.players).flatMap(p=>p.grave).find(p=>p.id===parts.join(':'));return 'Cimetière : '+(p?replayPieceLabel(p)+' · '+p.id:parts.join(':'));}
 if(prefix==='belly'){
  const p=view.offboard.find(p=>encodeURIComponent(p.id)===parts[0]);
  return 'Ventre : '+(p?replayPieceLabel(p)+' ('+p.origin+')':parts[0])+(parts[1]?' / lanceur '+parts[1]:'');
 }
 return (composites[prefix]||prefix)+' : '+parts.join(' / ');
}
function button(name,text,fn){const b=id(make('button','',text),name);b.type='button';b.addEventListener('click',fn);return b;}
function options(select,items,{placeholder='',preserve=false}={}){
 const previous=preserve?select.value:'';
 select.replaceChildren();
 if(placeholder){const o=make('option','',placeholder);o.value='';select.append(o);}
 for(const [key,text] of items){const o=make('option','',text);o.value=key;select.append(o);}
 if(previous&&items.some(([k])=>k===previous))select.value=previous;
 // A unique source/target is unambiguous. Never auto-commit an action.
 else if(items.length===1)select.value=items[0][0];
 else select.value=placeholder?'':items[0]?.[0]||'';
 select.disabled=!items.length;
}
function field(name,text){const label=make('label','lab-field',text),select=id(make('select'),name);label.append(select);return {label,select};}
function addStyle(){
 if(document.getElementById('replayLabStyle'))return;
 const link=document.createElement('link');link.id='replayLabStyle';link.rel='stylesheet';link.href=new URL('./replay-lab.css?v=22.0',import.meta.url).href;document.head.append(link);
}

export function openReplayLab(match){
 const lab=createReplayLab(match);
 if(document.getElementById('replayLabDialog')?.open)return;
 addStyle();
 let index=lab.length,sandbox=null,game=null,view=null,actions=[],currentEvent=null,focusedSquare='e4';
 const dialog=id(make('dialog','replay-lab'),'Dialog');
 const heading=id(make('h1','','Laboratoire tactique'),'Title');dialog.setAttribute('aria-labelledby',heading.id);
 const description=make('p','lab-note','Rejeu vérifié par le même moteur. Essaie une autre action librement sans modifier la partie, le profil ni les Vestiges.');
 const closeForm=make('form');closeForm.method='dialog';
 const exit=id(make('button','','Fermer'),'Exit');exit.type='submit';exit.autofocus=true;closeForm.append(exit);
 const header=make('header','lab-header'),titleBox=make('div');titleBox.append(make('p','eyebrow','TRANSMISSION // ANALYSE LOCALE'),heading,description);header.append(titleBox,closeForm);
 const nav=make('nav','lab-navigation');nav.setAttribute('aria-label','Navigation du rejeu');
 const position=id(make('p','lab-position'),'Position');position.setAttribute('role','status');
 const prev=button('Previous','← Précédent',()=>seek(index-1)),next=button('Next','Suivant →',()=>seek(index+1));
 const range=id(make('input'),'Range');range.type='range';range.min='0';range.max=String(lab.length);range.step='1';
 const rangeLabel=make('label','lab-range','Choisir une action');rangeLabel.append(range);
 range.addEventListener('input',()=>range.setAttribute('aria-valuetext','Action '+range.value+' sur '+lab.length));
 range.addEventListener('change',()=>seek(Number(range.value)));
 const branch=button('Branch','Tester une autre action',startSandbox);branch.className='primary';
 nav.append(position,prev,rangeLabel,next,branch);
 const markers=id(make('div','lab-moments'),'Moments');markers.append(make('strong','','Moments remarquables'));
 for(const marker of lab.moments()){
  const b=make('button','',marker.label+' · #'+marker.index);b.type='button';
  b.addEventListener('click',()=>seek(marker.index));markers.append(b);
 }
 if(markers.children.length===1)markers.append(make('span','lab-note','Aucun exemple de capture, pouvoir ou échec enregistré.'));
 const sandboxTools=id(make('section','lab-sandbox'),'Sandbox');sandboxTools.hidden=true;
 const sandboxTitle=id(make('h2','','Bac à sable — deux camps jouables'),'SandboxTitle');
 const sandboxStatus=id(make('p','lab-note'),'SandboxStatus');sandboxStatus.setAttribute('role','status');
 const reset=button('Reset','Réinitialiser la position',()=>{sandbox.reset();renderSandbox();});
 const back=button('Return','Retour au rejeu',()=>{sandbox=null;renderReplay();branch.focus();});
 const toolbar=make('div','lab-sandbox-toolbar');toolbar.append(reset,back);
 const kind=field('Kind','Action'),source=field('Source','Source / première sélection'),target=field('Target','Cible / dernière sélection'),promo=field('Promotion','Promotion');
 const fields=make('div','lab-fields');fields.append(kind.label,source.label,target.label,promo.label);
 const apply=button('Play','Jouer cette action',commit);apply.className='primary';
 sandboxTools.append(sandboxTitle,sandboxStatus,toolbar,fields,apply);
 const columns=make('div','lab-columns'),boardSection=make('section','lab-board-section'),journalSection=make('section','lab-journal-section');
 const active=id(make('p','lab-turn'),'Turn');active.setAttribute('role','status');
 const board=make('div','lab-board');board.setAttribute('role','group');board.setAttribute('aria-label','Échiquier, flèches pour naviguer, Entrée pour inspecter ou sélectionner');
 const cells=new Map();
 for(let rank=8;rank>=1;rank--)for(let file=0;file<8;file++){
  const s='abcdefgh'[file]+rank,b=make('button','lab-cell');b.type='button';b.dataset.labSquare=s;b.dataset.labKind='';b.classList.toggle('lab-dark',(rank+file)%2===1);b.tabIndex=s===focusedSquare?0:-1;
  b.addEventListener('focus',()=>{cells.get(focusedSquare).tabIndex=-1;focusedSquare=s;b.tabIndex=0;});
  b.addEventListener('click',()=>cellClick(s));
  cells.set(s,b);board.append(b);
 }
 board.addEventListener('keydown',e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!delta)return;
  const file='abcdefgh'.indexOf(focusedSquare[0])+delta[0],rank=Number(focusedSquare[1])+delta[1];
  if(file>=0&&file<8&&rank>=1&&rank<=8){e.preventDefault();cells.get('abcdefgh'[file]+rank).focus();}
 });
 const inspector=id(make('section','lab-inspector'),'Inspector');inspector.setAttribute('aria-label','Inspecteur de case');
 const arsenals=id(make('div','lab-arsenals'),'Arsenals');
 boardSection.append(active,board,make('p','lab-note','Cadre plein : case modifiée · cadre pointillé : choix légal · lettres B/N : camp. Clique une case pour l’inspecter.'),inspector,arsenals);
 const journal=id(make('section','lab-journal'),'Journal');journal.append(make('h2','','Journal tactique'));
 journalSection.append(journal);
 columns.append(boardSection,journalSection);
 dialog.append(header,nav,markers,sandboxTools,columns);
 document.body.append(dialog);

 function seek(i){
  if(sandbox||!Number.isInteger(i)||i<0||i>lab.length)return;
  const focused=document.activeElement;
  index=i;renderReplay();
  // Native disabled controls cannot retain focus at the ends of the replay.
  // Keep the keyboard in the navigation group with the position slider.
  if((focused===prev&&prev.disabled)||(focused===next&&next.disabled))range.focus({preventScroll:true});
 }
 function renderReplay(){
  sandboxTools.hidden=true;nav.hidden=false;markers.hidden=false;
  position.textContent='Position '+index+' / '+lab.length;
  range.value=String(index);range.setAttribute('aria-valuetext','Action '+index+' sur '+lab.length);
  prev.disabled=index===0;next.disabled=index===lab.length;
  currentEvent=lab.eventAt(index);game=lab.stateAt(index);actions=[];
  branch.disabled=!!outcome(game);
  branch.title=branch.disabled?'Position terminale : recule d’une action pour essayer une autre suite.':'';
  if(branch.disabled)position.textContent+=' · Position terminale, recule pour expérimenter.';
  renderPosition();
 }
 function startSandbox(){
  if(outcome(game))return;
  sandbox=lab.sandboxAt(index);renderSandbox();back.focus();
 }
 function renderSandbox(){
  sandboxTools.hidden=false;nav.hidden=true;markers.hidden=true;
  game=sandbox.state();currentEvent=sandbox.event();actions=sandbox.legalActions();
  const result=outcome(game);
  sandboxStatus.textContent=result?'Position terminale : '+result.reason+'. Réinitialise ou reviens au rejeu.':'Position source : action '+index+' · '+actions.length+' actions légales. Toute modification reste temporaire.';
  const kindOptions=[];
  if(actions.some(a=>a.kind==='move'))kindOptions.push(['move','Coup classique']);
  for(const s of availableSpells(game))if(actions.some(a=>a.spellId===s.id))kindOptions.push([s.id,s.name]);
  options(kind.select,kindOptions,{placeholder:'Choisir une action'});
  if(kindOptions.some(([x])=>x==='move'))kind.select.value='move';
  view=projectPublic(game);refreshSources();
  renderPosition();
 }
 const selectedActions=()=>actions.filter(a=>kind.select.value==='move'?a.kind==='move':a.kind==='spell'&&a.spellId===kind.select.value);
 const distinct=(list,key)=>[...new Set(list.map(a=>a[key]))];
 function refreshSources(){
  options(source.select,distinct(selectedActions(),'from').map(a=>[a,anchorLabel(a,view)]),{placeholder:'Choisir une source'});
  refreshTargets();
 }
 function refreshTargets(){
  const allowed=selectedActions().filter(a=>a.from===source.select.value);
  options(target.select,distinct(allowed,'to').map(a=>[a,anchorLabel(a,view)]),{placeholder:'Choisir une cible'});
  refreshPromotion();
 }
 function refreshPromotion(){
  const allowed=selectedActions().filter(a=>a.from===source.select.value&&a.to===target.select.value);
  const promotions=distinct(allowed,'promotion').filter(Boolean);
  promo.label.hidden=promotions.length===0;
  options(promo.select,promotions.map(x=>[x,pieceKindLabel(x)]),{placeholder:'Choisir une promotion'});
  apply.disabled=!chosen();if(view)renderBoard();
 }
 function chosen(){
  return selectedActions().find(a=>a.from===source.select.value&&a.to===target.select.value&&(!a.promotion||a.promotion===promo.select.value));
 }
 kind.select.addEventListener('change',refreshSources);source.select.addEventListener('change',refreshTargets);target.select.addEventListener('change',refreshPromotion);promo.select.addEventListener('change',refreshPromotion);
 function commit(){
  if(!sandbox)return;const intent=chosen();if(!intent)return;
  try{if(sandbox.play(intent)){renderSandbox();(kind.select.disabled?reset:kind.select).focus();}else sandboxStatus.textContent='L’action a été refusée par le moteur.';}
  catch{sandboxStatus.textContent='Simulation non canonique refusée ; la position est intacte.';}
 }
 function cellClick(s){
  if(sandbox){
   const list=selectedActions();
   if(source.select.value&&list.some(a=>a.from===source.select.value&&a.to===s)){target.select.value=s;refreshPromotion();}
   else if(list.some(a=>a.from===s)){source.select.value=s;refreshTargets();}
  }
  inspect(s);
 }
 function inspect(s){
  const p=view.board.find(x=>x.square===s),tiles=view.terrain.filter(x=>x.square===s);
  inspector.replaceChildren(make('h2','','Case '+s),make('p','',p?replayPieceLabel(p)+' · '+camp(p.color):'Case vide'));
  if(p?.geometry)inspector.append(make('p','lab-note',p.geometry));
  for(const st of p?.statuses||[])inspector.append(make('p','',st.label+(st.turns==null?'':' · '+st.turns+' t')+(st.rule?' : '+st.rule:'')));
  for(const t of tiles)inspector.append(make('p','',t.label+(t.turns==null?'':' · '+t.turns+' t')+(t.rule?' : '+t.rule:'')));
 }
 function renderBoard(){
  const pieces=new Map(view.board.map(p=>[p.square,p]));
  const changed=new Set(currentEvent?.squares||[]),legal=new Set();
  if(sandbox){
   for(const a of selectedActions())if(source.select.value?a.from===source.select.value:a.from)legal.add(source.select.value?a.to:a.from);
  }
  for(const [s,b] of cells){
   const p=pieces.get(s),tiles=view.terrain.filter(x=>x.square===s);
   b.dataset.labKind=p?.logicalKind||'';
   b.classList.toggle('lab-changed',changed.has(s));b.classList.toggle('lab-legal',legal.has(s));b.classList.toggle('lab-selected',!!sandbox&&source.select.value===s);
   const detail=[s,p?replayPieceLabel(p)+' '+camp(p.color):'case vide',...(p?.statuses||[]).map(x=>x.label),...tiles.map(x=>x.label),...(changed.has(s)?['modifiée']:[]),...(legal.has(s)?['choix légal']:[])].join(' · ');
   b.title=detail;b.setAttribute('aria-label',detail);
   b.replaceChildren(make('small','lab-coordinate',s));
   if(p){
    const glyph=make('span','lab-glyph '+(p.color==='w'?'lab-white':'lab-black'),standard[p.logicalKind]||replayPieceLabel(p).slice(0,2));
    glyph.setAttribute('aria-hidden','true');b.append(glyph);
    if(!standard[p.logicalKind]&&pieceArt(p.logicalKind))b.append(artImage(pieceArt(p.logicalKind),'lab-unit-art'));
    b.append(make('span','lab-camp',p.color==='w'?'B':'N'));
   }
   if(tiles.length||p?.statuses?.length){
    const flag=make('span','lab-effect',tiles[0]?.icon||p.statuses[0].icon||'!');flag.setAttribute('aria-hidden','true');b.append(flag);
   }
  }
 }
 function renderPosition(){
  view=projectPublic(game);
  active.textContent=FRAMES[lab.frames.w].name+' (Blancs) · '+FRAMES[lab.frames.b].name+' (Noirs) — '+camp(view.toMove)+' au trait'+(isCheck(game)?' · Échec':'');
  renderBoard();inspect(focusedSquare);
  arsenals.replaceChildren();
  for(const c of ['w','b']){
   const p=view.players[c],section=make('section','lab-player');
   section.append(make('h3','',FRAMES[p.frame].name+' · '+camp(c)));
   for(const sp of p.spells){
    const name=FRAMES[p.frame].spells.find(x=>x.id===sp.id)?.name||sp.id;
    section.append(make('p','',name+' : '+sp.remaining+'/'+sp.maxCharges+' ch · CD '+sp.wait+' · T+'+sp.unlockWait+(sp.lockedShop?' · verrouillé':'')+(sp.disabled?' · neutralisé':'')+(sp.bonus?' · bonus':'')+(sp.free?' · gratuit':'')));
   }
   for(const res of p.resources)section.append(make('p','lab-note',res.label+' : '+(res.kind==='segments'?res.current+'/'+res.max:res.kind==='queue'?(res.tokens||[]).join(', '):String(res.value))));
   if(p.frame==='nokko')section.append(make('p','lab-note','Décomposition vitale : '+(game.team[c].decompositionUsed?'utilisée':'disponible')));
   section.append(make('p','lab-note','Cimetière : '+(p.grave.map(x=>replayPieceLabel(x)).join(', ')||'vide')));
   const outside=view.offboard.filter(x=>x.owner===c);if(outside.length)section.append(make('p','lab-note','Hors-plateau : '+outside.map(x=>replayPieceLabel(x)+' ('+x.container+', '+x.origin+')').join(', ')));
   arsenals.append(section);
  }
  journal.replaceChildren(make('h2','','Journal tactique'));
  if(!currentEvent){journal.append(make('p','lab-note',sandbox?'Position de départ du bac à sable.':'Position initiale ; aucun coup enregistré.'));return;}
  journal.append(make('strong','lab-event-title','Action '+currentEvent.seq+' · '+camp(currentEvent.seat)+(currentEvent.bonus?' · Bonus (même tour)':'')),make('p','',currentEvent.text));
  if(currentEvent.dice)journal.append(make('p','','Dés enregistrés : '+currentEvent.dice.join(' · ')));
  if(currentEvent.decree)journal.append(make('p','','Décret enregistré : '+currentEvent.decree));
  const changes=make('ul','lab-changes');
  for(const line of currentEvent.lines)changes.append(make('li','',line));
  if(changes.children.length)journal.append(changes);
  else journal.append(make('p','lab-note','Aucun changement d’état affichable en dehors de l’action enregistrée.'));
 }
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 try{renderReplay();dialog.showModal();}catch(e){dialog.remove();throw e;}
}
