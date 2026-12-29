import {PROFILE_AUTHORITY_ENABLED,PROFILE_IMPORT_ENABLED} from './profile-gates.mjs?v=22.0';
import {openProfileAuthority} from './profile-authority.mjs?v=22.0';
import {bindAuthorityTransfer} from './profile-authority-ui.mjs?v=22.0';
import {formatPowerMeta} from './draft-overlays.mjs?v=22.0';
import {bindProfileTransfer} from './profile-transfer.mjs?v=22.0';
import {FRAMES,FRAME_TIERS,classifyFrame} from './engine.mjs?v=22.0';
import {freshProfile,createStore,priceFor,purchase,mastery,kitLevel,CONTRACTS,renewContracts,localDay,PROFILE_KEY,withProfileLock} from './progression.mjs?v=22.0';
const $=id=>document.getElementById(id);
const make=(tag,cls='',text='')=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el;};
let storage;try{storage=window.localStorage;}catch{}
const store=createStore(storage);let profile=freshProfile(),failure=PROFILE_AUTHORITY_ENABLED?'Chargement de la sauvegarde locale…':'';
let authority=null,opening=null,snapshot=null,authorityFailure=null,loadSerial=0,updateAuthorityUi=null,notifyProfile=null;
export const currentProfile=()=>profile;
export const currentProfileRevision=()=>snapshot?.revision??null;
export const storageError=()=>failure;
function applySnapshot(next){
 // A delayed read or a write response must not replace a newer snapshot from the same authority.
 if(snapshot&&next.counter<snapshot.counter)return;
 const previousFailure=failure;snapshot=next;profile=next.profile||freshProfile();failure=next.error||'';authorityFailure=next.error?'PROFILE_STORAGE':null;
 const notice=$('shopNotice');if(previousFailure&&notice?.textContent===previousFailure)notice.textContent='';
 updateBalances();updateAuthorityUi?.();
}
async function ensureAuthority(options){
 if(authority)return authority;
 if(!opening)opening=openProfileAuthority({legacyStorage:storage,migration:'probe',...options}).then(a=>{authority=a;return a;}).finally(()=>{opening=null;});
 return opening;
}
export async function loadProfile(options={}){
 if(!PROFILE_AUTHORITY_ENABLED){
  const previousFailure=failure;try{profile=store.read();failure='';const notice=$('shopNotice');if(previousFailure&&notice?.textContent===previousFailure)notice.textContent='';}catch(e){failure=e.message;}updateBalances();return profile;
 }
 const serial=++loadSerial;
 try{const a=await ensureAuthority(options),next=await a.read();if(serial===loadSerial)applySnapshot(next);}
 catch(e){if(serial===loadSerial){failure=e.message;authorityFailure=e.code||'PROFILE_STORAGE';updateBalances();updateAuthorityUi?.();}}
 return profile;
}
export async function profileTransaction(fn,expectedRevision=currentProfileRevision()){
 try{
  if(PROFILE_AUTHORITY_ENABLED){
   if(!authority||!expectedRevision||failure)throw Object.assign(Error(failure||'Profil local indisponible.'),{code:'PROFILE_STORAGE'});
   const next=await authority.transact(expectedRevision,fn);applySnapshot(next);notifyProfile?.();return {ok:true,profile:next.profile,revision:next.revision};
  }
  profile=await withProfileLock(()=>store.transact(fn));failure='';updateBalances();return {ok:true,profile};
 }catch(e){
  if(PROFILE_AUTHORITY_ENABLED){
   let verified=null;try{if(authority){verified=await authority.read();applySnapshot(verified);}}catch{failure='Stockage du profil indisponible.';authorityFailure='PROFILE_STORAGE';updateBalances();updateAuthorityUi?.();}
   return {ok:false,error:e.message,code:e.code,profile:verified?.profile||null,revision:verified?.revision};
  }
  if(e.code==='PROFILE_STORAGE')failure=e.message;else await loadProfile();updateBalances();return {ok:false,error:e.message,code:e.code};
 }
}
function updateBalances(){for(const id of ['profileBalance','shopBalance'])if($(id))$(id).textContent=failure?'—':String(profile.balance);if($('profileWarning')){$('profileWarning').textContent=failure;$('profileWarning').hidden=!failure;}}
const slotNames=['Châssis + Mineure','Intermédiaire','Majeure'];
let renewRevision=null;
function drawContracts(){renewRevision=currentProfileRevision();const box=$('contractsList');box.replaceChildren();for(const def of CONTRACTS){const c=profile.contracts[def.id],card=make('article','contract-card');card.append(make('strong','',def.name),make('p','',def.desc),make('span','code',`${c.progress}/${def.goal} · ${c.claimed?'Prime reçue':'+100 Vestiges'}`));const bar=make('progress');bar.max=def.goal;bar.value=c.progress;bar.setAttribute('aria-label',`${def.name} : ${c.progress}/${def.goal}`);card.append(bar);box.append(card);}const done=CONTRACTS.some(c=>profile.contracts[c.id].claimed),button=$('renewContracts');button.disabled=!!failure||!done||profile.renewedOn===localDay();button.textContent=profile.renewedOn===localDay()?'Renouvellement utilisé aujourd’hui':'Renouveler les contrats terminés';}
function priceLabel(n){return n===0?'Offert':`${n} Vestiges`;}

let activeCard=null,activeMode=null,dismissedHoverId=null,lastTouchAt=0,suppressFocusOpen=false,repositionQueued=false;
function positionPanel(card,panel){
 if(!card||!panel||panel.hidden)return;
 const rect=card.getBoundingClientRect(),vh=window.innerHeight,margin=12;
 // Do not extend the document scroll area past the shop's natural end (e.g. filtered last row).
 const shopBottom=$('shop').getBoundingClientRect().bottom;
 const spaceBelow=Math.min(vh,shopBottom)-rect.bottom-margin,spaceAbove=rect.top-margin;
 const bottomAnchorVisible=rect.bottom>=margin&&rect.bottom<=vh-margin;
 const topAnchorVisible=rect.top>=margin&&rect.top<=vh-margin;
 let placement,maxH;
 if(bottomAnchorVisible&&(spaceBelow>=200||(spaceBelow>=160&&spaceBelow>=spaceAbove))){
  placement='bottom';maxH=Math.min(440,Math.floor(spaceBelow));
 }else if(topAnchorVisible&&spaceAbove>=160){
  placement='top';maxH=Math.min(440,Math.floor(spaceAbove));
 }else{
  placement='sheet';maxH=Math.max(160,Math.floor(vh-24));
 }
 panel.dataset.placement=placement;
 card.dataset.detailPlacement=placement;
 panel.style.setProperty('--shop-overlay-max-h',`${maxH}px`);
}
function closeDetail({restoreFocus=false,suppressHover=false}={}){
 if(!activeCard)return;
 const card=activeCard,id=card.dataset.frame;
 const trigger=card.querySelector('.shop-detail-trigger'),panel=card.querySelector('.shop-detail-panel');
 if(suppressHover)dismissedHoverId=id;
 activeCard=null;activeMode=null;
 card.classList.remove('is-detail-open','is-detail-pinned');
 delete card.dataset.detailPlacement;
 if(trigger)trigger.setAttribute('aria-expanded','false');
 if(panel){panel.hidden=true;delete panel.dataset.placement;panel.style.removeProperty('--shop-overlay-max-h');}
 if(restoreFocus&&trigger){suppressFocusOpen=true;trigger.focus({preventScroll:true});suppressFocusOpen=false;}
}
function openDetail(card,mode){
 if(!card)return;
 const trigger=card.querySelector('.shop-detail-trigger'),panel=card.querySelector('.shop-detail-panel');
 if(!trigger||!panel)return;
 if(activeCard===card){
  if(mode==='pinned'){activeMode='pinned';card.classList.add('is-detail-pinned');}
  else if(activeMode!=='pinned')activeMode=mode;
  positionPanel(card,panel);
  return;
 }
 if(activeCard)closeDetail();
 activeCard=card;activeMode=mode;
 card.classList.add('is-detail-open');
 card.classList.toggle('is-detail-pinned',mode==='pinned');
 trigger.setAttribute('aria-expanded','true');
 panel.hidden=false;
 const body=panel.querySelector('.shop-detail-body');
 if(body)body.scrollTop=0;
 positionPanel(card,panel);
}
function scheduleReposition(){
 if(!activeCard||repositionQueued)return;
 repositionQueued=true;
 requestAnimationFrame(()=>{repositionQueued=false;if(activeCard)positionPanel(activeCard,activeCard.querySelector('.shop-detail-panel'));});
}

function buildDetailOverlay(id,f,tier,card,level){
 const panelId=`shop-detail-${id}`;
 const detail=make('div','shop-detail');
 const trigger=make('button','shop-detail-trigger');
 trigger.type='button';
 trigger.setAttribute('aria-expanded','false');
 trigger.setAttribute('aria-controls',panelId);
 trigger.setAttribute('aria-label',`Fiche complète des pouvoirs de ${f.name}`);
 const chevron=make('span','shop-detail-chevron','⌄');
 chevron.setAttribute('aria-hidden','true');
 trigger.append(make('span','','Fiche complète des pouvoirs'),chevron);
 detail.append(trigger);

 const panel=make('div','shop-detail-panel');
 panel.id=panelId;
 panel.hidden=true;
 panel.setAttribute('role','region');
 panel.setAttribute('aria-label',`Pouvoirs de ${f.name}`);
 const head=make('div','shop-detail-head');
 const title=make('span','shop-detail-title');
 title.append(make('strong','',f.name),document.createTextNode(` · P${tier} · ${f.role}`));
 const closeBtn=make('button','shop-detail-close','×');
 closeBtn.type='button';
 closeBtn.setAttribute('aria-label',`Fermer la fiche de ${f.name}`);
 head.append(title,closeBtn);
 const body=make('div','shop-detail-body');
 body.tabIndex=0;
 body.setAttribute('role','region');
 body.setAttribute('aria-label',`Détails et pouvoirs de ${f.name}`);
 body.append(make('p','shop-detail-passive',f.desc));
 for(const [index,sp] of f.spells.entries()){
  const item=make('div','shop-detail-spell'),stage=index+1,owned=stage<=level;
  const gated=tier===5&&!level&&stage===1&&mastery(profile)<3;
  const state=failure?'État du kit indisponible':owned?'Débloqué':`Verrouillé · ${priceLabel(priceFor(id,stage))}${gated?' · Maîtrise 3 requise':stage>level+1?' · Après '+slotNames[index-1]:''}`;
  const heading=make('h4','',sp.name);
  if(sp.en)heading.append(document.createTextNode(' '),make('small','shop-detail-en',sp.en));
  item.append(heading,make('p','',sp.desc),make('small','code',formatPowerMeta(sp)),make('small','shop-detail-state'+(owned&&!failure?' is-owned':''),state));
  body.append(item);
 }
 panel.append(head,body);

 card.addEventListener('pointerenter',e=>{
  if(e.pointerType!=='mouse'||Date.now()-lastTouchAt<600||dismissedHoverId===id)return;
  openDetail(card,'hover');
 });
 card.addEventListener('pointerleave',e=>{
  if(e.pointerType!=='mouse')return;
  if(dismissedHoverId===id)dismissedHoverId=null;
  if(activeCard===card&&activeMode==='hover')closeDetail();
 });
 trigger.addEventListener('focus',()=>{
  if(suppressFocusOpen||Date.now()-lastTouchAt<600)return;
  if(activeCard===card&&activeMode==='pinned')return;
  openDetail(card,'focus');
 });
 card.addEventListener('focusout',e=>{
  if(activeCard!==card||activeMode!=='focus')return;
  if(e.relatedTarget&&card.contains(e.relatedTarget))return;
  closeDetail();
 });
 trigger.addEventListener('click',()=>{
  if(activeCard===card&&activeMode==='pinned')closeDetail({suppressHover:true});
  else{dismissedHoverId=null;openDetail(card,'pinned');}
 });
 closeBtn.addEventListener('click',e=>{
  e.stopPropagation();
  closeDetail({restoreFocus:true,suppressHover:true});
 });
 return {detail,panel};
}

function buildCard(id){const f=FRAMES[id],tier=classifyFrame(id),level=kitLevel(profile,id),card=make('article','shop-card');card.style.setProperty('--frame',f.color);card.dataset.frame=id;card.dataset.tier=String(tier);const title=make('div','shop-card-title');title.append(make('span','sigil',f.sigil),make('div','shop-title-text'));title.lastChild.append(make('h3','',f.name),make('small','',`P${tier} · ${f.role}`));card.append(title);const state=make('div','shop-kit-state');state.append(make('strong','',level===0?'Non possédée':level===3?'Kit complet':`Kit ${level}/3`));const dots=make('span','shop-dots');for(let i=1;i<=3;i++)dots.append(make('i',i<=level?'filled':''));state.append(dots);card.append(state);
 const powers=make('div','shop-slots');for(let i=0;i<3;i++){const sp=f.spells[i],slot=make('div','shop-slot');slot.append(make('span','',`${slotNames[i]} · ${sp.name}`),make('small','',i<level?'✓ Débloqué':priceLabel(priceFor(id,i+1))));powers.append(slot);}card.append(powers);
 const cardRevision=currentProfileRevision();const {detail,panel}=buildDetailOverlay(id,f,tier,card,level);card.append(detail,panel);
 if(level<3){const stage=level+1,price=priceFor(id,stage),gated=tier===5&&!level&&mastery(profile)<3,b=make('button','shop-buy',gated?'Maîtrise 3 requise':`Débloquer ${slotNames[stage-1]} · ${priceLabel(price)}`);b.type='button';b.disabled=!!failure||gated||profile.balance<price;const reason=failure?'Sauvegarde indisponible':gated?`Maîtrise ${mastery(profile)}/3 · 3 kits complets`:profile.balance<price?`Il manque ${price-profile.balance} Vestiges`:'';if(reason)b.append(document.createTextNode(' '),make('small','shop-buy-reason',reason));b.dataset.purchase=id+':'+stage;b.addEventListener('click',async()=>{b.disabled=true;const result=await profileTransaction(p=>purchase(p,id,stage),cardRevision);$('shopNotice').textContent=result.ok?`${f.name} : ${slotNames[stage-1]} débloqué${stage===3?' · +50 Vestiges de maîtrise':''}.`:result.error;drawShop();document.querySelector(`[data-frame="${id}"] .shop-buy`)?.focus();});card.append(b);}else card.append(make('p','shop-complete','Prime de maîtrise reçue · Kit complet'));return card;}
export function drawShop(){closeDetail();dismissedHoverId=null;updateBalances();$('shopMastery').textContent=`${mastery(profile)} / 67 kits complets · ${Object.keys(profile.kits).length} châssis possédés`;drawContracts();const tier=$('shopTier').value,q=$('shopSearch').value.toLocaleLowerCase('fr').trim(),owned=$('shopOwned').checked,ids=FRAME_TIERS.flatMap(t=>t.keys).filter(id=>(tier==='all'||String(classifyFrame(id))===tier)&&(!owned||kitLevel(profile,id)>0)&&(!q||FRAMES[id].name.toLocaleLowerCase('fr').includes(q)));const list=$('shopCards');list.replaceChildren(...ids.map(buildCard));$('shopCount').textContent=`${ids.length} Warframe${ids.length!==1?'s':''}`;if(!ids.length)list.append(make('p','empty','Aucune Warframe ne correspond.'));if(failure)$('shopNotice').textContent=failure;}
export function bindShop({onClose}={}){
 async function refresh(redraw=true){await loadProfile();if(redraw&&!$('shop').hidden)drawShop();if(!$('setup').hidden)onClose?.();}
 let channel=null;
 if(PROFILE_AUTHORITY_ENABLED){
  try{if(typeof BroadcastChannel==='function'){channel=new BroadcastChannel('echiquier-profile-changed-v1');channel.onmessage=()=>void refresh();notifyProfile=()=>channel.postMessage('changed');}}catch{}
  updateAuthorityUi=bindAuthorityTransfer({storage,getAuthority:()=>authority,getSnapshot:()=>snapshot,getFailure:()=>authorityFailure,
   migrate:async raw=>{await loadProfile({migration:'confirm',expectedLegacyRaw:raw});if(!authority)throw Error(failure);if(!$('shop').hidden)drawShop();notifyProfile?.();},
   refresh:async changed=>{await refresh();if(changed)notifyProfile?.();},importEnabled:PROFILE_IMPORT_ENABLED});
  void refresh(false);
  window.addEventListener('focus',()=>void refresh());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
 }else{void loadProfile();bindProfileTransfer({storage});}
 $('openShop').addEventListener('click',async()=>{$('setup').hidden=true;$('shop').hidden=false;if(!PROFILE_AUTHORITY_ENABLED)void loadProfile();drawShop();$('closeShop').focus();if(PROFILE_AUTHORITY_ENABLED){await loadProfile();if(!$('shop').hidden)drawShop();}});
 $('closeShop').addEventListener('click',()=>{closeDetail();dismissedHoverId=null;$('shop').hidden=true;$('setup').hidden=false;onClose?.();$('openShop').focus();});
 for(const id of ['shopTier','shopOwned'])$(id).addEventListener('change',drawShop);
 $('shopSearch').addEventListener('input',drawShop);
 $('renewContracts').addEventListener('click',async()=>{$('renewContracts').disabled=true;const result=await profileTransaction(p=>renewContracts(p),renewRevision);$('shopNotice').textContent=result.ok?'Contrats terminés renouvelés.':result.error;drawShop();});
 document.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')lastTouchAt=Date.now();if(!activeCard||$('shop').hidden)return;if(!activeCard.contains(e.target))closeDetail();});
 document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!activeCard||$('shop').hidden)return;e.preventDefault();closeDetail({restoreFocus:activeCard.contains(document.activeElement),suppressHover:true});});
 window.addEventListener('resize',scheduleReposition,{passive:true});window.addEventListener('scroll',scheduleReposition,{passive:true});
 window.addEventListener('storage',e=>{if(e.key!==PROFILE_KEY&&e.key!==null)return;void refresh();});
}
