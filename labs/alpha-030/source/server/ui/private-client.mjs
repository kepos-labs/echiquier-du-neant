import {createUltimateCursor} from '/ultimate-vfx-cursor.mjs';
import {derivePrivateDuelUltimate} from '/ultimate-vfx-duel.mjs';
import {createUltimateMotion} from '/ultimate-vfx-motion.mjs';
import {createTornadoMotion} from '/tornado-motion.mjs?v=26.0';
import {pieceArt,isOrthodoxPiece,bindPieceTheme,terrainArt,statusArt,resourceArt,isPrivateArtPath,pieceCategoryText,readableTacticalText} from '/private-art-catalog.mjs';
const $=id=>document.getElementById(id);const el=(tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};const gameCode=/^[A-F0-9]{16}$/;const tokenPattern=/^[A-Za-z0-9_-]{43}$/;const names={w:'Blancs',b:'Noirs'};const glyph={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};const labels={p:'Pion',n:'Cavalier',b:'Fou',r:'Tour',q:'Dame',k:'Roi',golem:'Golem',venari:'Venari',laika:'Laika',sentient:'Conculyste',merulina:'Méruline',seraph:'Séraphin',weaver:'Tisseuse',demon:'Démon',twin:'Jumeau',sirius:'Sirius',orion:'Orion',shadow:'Ombre',decoy:'Leurre',clone:'Clone',molt:'Mue',turret:'Tourelle',effigy:'Autoportrait',oversphere:'Oversphère',prism:'Prisme',mallet:'Maillet',mushroom_amanite:'Amanite',mushroom_dawn:'Bonnet de l’Aube'};const seats=['w','b'];
bindPieceTheme($('pieceTheme'),document);

// Duel information is visual/read-only, independent of activation and inspector.
const duelInfoData=new WeakMap();
let duelInfoPanel,duelInfoActive=null,duelInfoTimer,duelInfoSerial=0;
function duelInfoClose(){
 clearTimeout(duelInfoTimer);
 if(duelInfoActive?.button)duelInfoActive.button.setAttribute('aria-expanded','false');
 duelInfoActive=null;if(duelInfoPanel)duelInfoPanel.hidden=true;
}
function duelInfoPosition(checkVisibility=false){
 if(!duelInfoActive?.anchor.isConnected){duelInfoClose();return;}
 const r=duelInfoActive.anchor.getBoundingClientRect(),p=duelInfoPanel.getBoundingClientRect(),gap=8;
 if(checkVisibility&&(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)){duelInfoClose();return;}
 const left=Math.max(gap,Math.min(innerWidth-p.width-gap,r.left+(r.width-p.width)/2));
 const preferred=r.bottom+p.height+gap<=innerHeight?r.bottom+gap:r.top-p.height-gap;
 const top=Math.max(gap,Math.min(innerHeight-p.height-gap,preferred));
 duelInfoPanel.style.left=left+'px';duelInfoPanel.style.top=top+'px';
}
function duelInfoShow(anchor){
 const data=duelInfoData.get(anchor);if(!data?.lines.length)return;
 clearTimeout(duelInfoTimer);
 if(duelInfoActive?.anchor!==anchor)duelInfoClose();
 if(!duelInfoPanel){
  duelInfoPanel=document.createElement('aside');duelInfoPanel.id='duel-info-panel';duelInfoPanel.className='duel-info-panel';
  duelInfoPanel.hidden=true;duelInfoPanel.setAttribute('role','tooltip');document.body.append(duelInfoPanel);
 }
 const title=document.createElement('strong');title.textContent=data.title;
 duelInfoPanel.replaceChildren(title,...data.lines.map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));
 duelInfoActive={anchor,button:data.button};data.button?.setAttribute('aria-expanded','true');
 duelInfoPanel.hidden=false;duelInfoPosition();
}
function duelInfoLeave(anchor){
 clearTimeout(duelInfoTimer);duelInfoTimer=setTimeout(()=>{
  if(duelInfoActive?.anchor===anchor&&!anchor.contains(document.activeElement))duelInfoClose();
 },180);
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&duelInfoActive)duelInfoClose();});
document.addEventListener('pointerdown',e=>{if(duelInfoActive&&!duelInfoActive.anchor.contains(e.target))duelInfoClose();},true);
document.addEventListener('focusin',e=>{if(duelInfoActive&&!duelInfoActive.anchor.contains(e.target))duelInfoClose();});
document.addEventListener('pointermove',e=>{
 if(!duelInfoActive||duelInfoPanel.hidden)return;
 const r=duelInfoPanel.getBoundingClientRect();
 // Keep the text readable on hover, but never intercept a click on the board or a power.
 if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)clearTimeout(duelInfoTimer);
 else if(!duelInfoActive.anchor.contains(e.target)&&!duelInfoActive.anchor.contains(document.activeElement))duelInfoLeave(duelInfoActive.anchor);
});
window.addEventListener('scroll',()=>{if(duelInfoActive)duelInfoPosition(true);},true);
window.addEventListener('resize',()=>{if(duelInfoActive)duelInfoPosition();});
new MutationObserver(()=>{if(duelInfoActive&&!duelInfoActive.anchor.isConnected)duelInfoClose();}).observe(document.body,{childList:true,subtree:true});
function duelInfoBind(anchor,title,lines,button=null){
 const valid=lines.filter(Boolean),old=duelInfoData.get(anchor);
 if(!valid.length){if(duelInfoActive?.anchor===anchor)duelInfoClose();if(old){old.lines=[];old.description?.remove();old.description=null;anchor.removeAttribute('aria-describedby');}return;}
 if(!old){
  anchor.addEventListener('pointerenter',()=>duelInfoShow(anchor));
  anchor.addEventListener('pointerleave',()=>duelInfoLeave(anchor));
  anchor.addEventListener('focusin',()=>duelInfoShow(anchor));
  anchor.addEventListener('focusout',()=>duelInfoLeave(anchor));
  if(!button){anchor.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')duelInfoShow(anchor);});if(anchor.matches('.duel-capture-trigger,.stored-piece,.duel-offboard-trigger'))anchor.addEventListener('click',()=>duelInfoShow(anchor));}
 }
 const description=old?.description||document.createElement('span');
 description.hidden=true;description.id=description.id||'duel-info-desc-'+(++duelInfoSerial);
 description.textContent=title+' — '+valid.join(' · ');
 if(!description.isConnected)anchor.append(description);
 (button||anchor).setAttribute('aria-describedby',description.id);
 duelInfoData.set(anchor,{title,lines:valid,button,description});
 if(duelInfoActive?.anchor===anchor&&old&&(old.title!==title||old.lines.join('\n')!==valid.join('\n')))duelInfoClose();
}
function duelInfoCard(card,title,lines){
 const wrap=document.createElement('div');wrap.className='duel-info-wrap';
 const info=document.createElement('button');info.type='button';info.className='duel-info-trigger';
 info.textContent='i';info.setAttribute('aria-label','Détails : '+title);info.setAttribute('aria-expanded','false');
 wrap.append(card,info);duelInfoBind(wrap,title,lines,info);
 card.addEventListener('pointerenter',()=>duelInfoShow(wrap));
 info.addEventListener('click',()=>duelInfoShow(wrap));
 card.addEventListener('click',()=>duelInfoClose());
 return wrap;
}
function duelEffectLine(f){
 const detail=[f.count!=null?'×'+f.count:'',f.turns!=null?f.turns+' t':'',
 f.owner==='w'?'Camp blanc':f.owner==='b'?'Camp noir':'',f.exit?'Sortie '+f.exit.toUpperCase():''].filter(Boolean).join(' · ');
 return f.label+(detail?' — '+detail:'')+(f.rule?' : '+readableTacticalText(f.rule):'');
}
function duelCaptureLines(graves,nameFor){
 if(!graves.length)return ['Aucune pièce capturée.'];
 const counts=new Map();for(const p of graves){const n=nameFor(p);counts.set(n,(counts.get(n)||0)+1);}
 return [...counts].map(([n,count])=>n+' ×'+count);
}

let meta={},session=null,state=null,busy=false,polling=false,online=true,ability=null,source=null,chosen=null,storedSource=null,promotionChoice=null,inspectedSquare=null;const key='void-chess.private.session.v1';
let modeTransition=false,roomSampleSerial=0,lastRoomSample=0,clockSample=null,clockReceivedAt=0,clockDisplayTimer=null;
const clockNow=()=>globalThis.performance?.now?.()??Date.now();
function clockText(ms){const sec=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');}
function validClock(value,preset,turn,status){
 if(value===undefined)return preset===undefined;
 if(value===null)return preset==='unlimited'||status==='lobby';
 return ['5+3','15+10'].includes(preset)&&value&&typeof value==='object'&&value.remaining&&seats.every(c=>Number.isSafeInteger(value.remaining[c])&&value.remaining[c]>=0)&&value.active===(status==='playing'?turn:null)&&status!=='lobby';
}
function renderClock(){
 clearTimeout(clockDisplayTimer);clockDisplayTimer=null;
 const prefix=spectatorMode?'spectatorClock':'clock',node=$(spectatorMode?'spectatorClock':'matchClock');
 node.hidden=!clockSample;if(!clockSample)return;
 const elapsed=Math.max(0,clockNow()-clockReceivedAt);
 for(const c of seats){const n=$(prefix+c.toUpperCase()),ms=clockSample.remaining[c]-(clockSample.active===c?elapsed:0),text=clockText(ms);if(n.textContent!==text)n.textContent=text;n.parentElement?.classList.toggle('clock-active',clockSample.active===c);}
 const active=clockSample.active;
 const status=active?'Horloge des '+names[active]+(clockSample.remaining[active]<=elapsed?' · validation par l’arbitre en attente':''):'Horloges arrêtées.';
 if($(prefix+'Status').textContent!==status)$(prefix+'Status').textContent=status;
 if(active)clockDisplayTimer=setTimeout(renderClock,250);
}
function applyClockSample(value){clockSample=value??null;clockReceivedAt=clockNow();renderClock();}
function message(t){$('message').textContent=t;}
function renderSpectatorConsent(){
 const node=$('spectatorConsent'),consent=state?.spectator,shortcut=$('spectatorShortcut');
 if(!node)return;
 node.hidden=!consent||!session;
 shortcut.hidden=node.hidden||state?.status==='lobby';
 if(node.hidden)return;
 // Keep the board's above-the-fold geometry independent of consent text and
 // whether a details disclosure was left open from the lobby.
 const mount=$(state.status==='lobby'?'lobbySpectatorMount':'matchSpectatorMount');
 if(node.parentElement!==mount)mount.append(node);
 const mine=!!consent[session.seat],op=session.seat==='w'?'b':'w';
 const description='Observation privée · '+(consent.token?'lien actif':mine||consent[op]?'accord en attente':'désactivée');
 $('spectatorSummary').textContent=description;shortcut.textContent=description;
 $('spectatorToggle').textContent=mine?'Retirer mon accord':'Autoriser les spectateurs';
 $('spectatorToggle').disabled=busy||!online||!!historyPreview;
 $('spectatorToggle').setAttribute('aria-pressed',String(mine));
 const text=consent.token?'Les deux joueurs ont donné leur accord. Le lien donne accès à cette manche uniquement.':mine?'Ton accord est enregistré. En attente de l’autre joueur.':consent[op]?'Ton adversaire est d’accord. À toi de choisir.':'Personne ne peut observer sans l’accord des deux joueurs.';
 if($('spectatorConsentStatus').textContent!==text)$('spectatorConsentStatus').textContent=text;
 $('spectatorLinkWrap').hidden=!consent.token;
 $('spectatorLink').value=consent.token?location.origin+'/?room='+state.roomCode+'#spectator='+consent.token:'';
}
function renderPresence(){
 const node=$('opponentPresence'),presence=state?.presence;
 if(!node)return;
 node.hidden=!presence||!session;
 if(node.hidden)return;
 const op=session.seat==='w'?'b':'w';
 const labels={waiting:'Adversaire : place libre.',connected:'Adversaire : répond à l’arbitre.',reconnecting:'Adversaire : reconnexion possible (60 s après le dernier contact). Siège conservé.',away:'Adversaire absent : peut reprendre son siège. Aucun forfait automatique pour absence.'};
 const text=!online?'Présence non actualisée : connexion à l’arbitre interrompue.':labels[presence[op]];
 if(node.textContent!==text)node.textContent=text;
}
function connectivity(ok){if(spectatorMode)return;if(ok&&Date.now()<rateLimitUntil)ok=false;const changed=online!==ok;online=ok;const text=ok?'Arbitre connecté':(lastErrorKind==='rate_limit'?'Arbitre temporairement saturé · reprise automatique':lastErrorKind==='maintenance'?'Maintenance du Conclave · réouverture automatique':'Connexion à l’arbitre interrompue · reprise automatique')+(session?' · siège conservé':'');if($('connection').textContent!==text)$('connection').textContent=text;$('connection').classList.toggle('offline',!ok);if(changed)render();renderPresence();}
class HttpError extends Error{constructor(status,error,arbiter=false,retryAfterMs=null){super(error);this.status=status;this.arbiter=arbiter;this.retryAfterMs=retryAfterMs;}}
const SYNC_POLICY=Object.freeze({opponentTurnMs:1250,drawWaitMs:1500,localTurnMs:3000,lobbyFullMs:2000,lobbyWaitMs:3000,pendingMs:1500,hiddenLobbyMs:8000,hiddenMatchMs:10000,finishedMs:5000,hiddenFinishedMs:15000,networkBackoffMs:Object.freeze([2000,2500,3000,3500,6000,10000]),rateLimitBackoffMs:Object.freeze([3000,6000,10000,15000]),minRetryAfterMs:2000,maxRetryAfterMs:15000,visibilityWakeGapMs:300,focusWakeGapMs:1000,rateLimitWakeGapMs:2000});
let pollTimer=null,pollDelayMs=null,pollTimerGen=0,inIntervalTick=false,errorStreak=0,lastErrorKind=null,lastRetryAfterMs=null,rateLimitUntil=0,lastSyncAttemptAt=0,wasHidden=false;
function parseRetryAfter(value,maxMs=SYNC_POLICY.maxRetryAfterMs){
 if(!value)return null;
 const trimmed=String(value).trim();
 if(/^\d+(?:\.\d+)?$/.test(trimmed)){
  const ms=Math.round(Number(trimmed)*1000);
  if(Number.isFinite(ms)&&ms>0)return Math.min(maxMs,Math.max(SYNC_POLICY.minRetryAfterMs,ms));
 }
 const dateMs=Date.parse(trimmed);
 if(Number.isFinite(dateMs)){
  const delta=dateMs-Date.now();
  if(delta>0)return Math.min(maxMs,Math.max(SYNC_POLICY.minRetryAfterMs,delta));
 }
 return null;
}
const isHidden=()=>document.hidden===true||document.visibilityState==='hidden';
function noteSyncSuccess(){if(Date.now()<rateLimitUntil)return;errorStreak=0;lastErrorKind=null;lastRetryAfterMs=null;rateLimitUntil=0;}
function noteSyncError(e){
 const isRateLimit=e instanceof HttpError&&e.status===429;
 if(isRateLimit){errorStreak=lastErrorKind==='rate_limit'?errorStreak+1:1;lastErrorKind='rate_limit';lastRetryAfterMs=e.retryAfterMs??null;const table=SYNC_POLICY.rateLimitBackoffMs;rateLimitUntil=Date.now()+Math.max(table[Math.min(errorStreak-1,table.length-1)],lastRetryAfterMs||0);}
 else{if(Date.now()<rateLimitUntil)return;const kind=e instanceof HttpError&&!e.arbiter&&e.status===503&&e.message==='MAINTENANCE'?'maintenance':'network';errorStreak=lastErrorKind===kind?errorStreak+1:1;lastErrorKind=kind;lastRetryAfterMs=null;}
}
function shouldPoll(){return !modeTransition&&!spectatorMode&&(!rosterReady||!!pending||(!!session&&(state?.status!=='finished'||!!state.rematch)));}
function computePollDelay(){
 if(!shouldPoll())return null;
 const hidden=isHidden();
 let base;
 if(!rosterReady)base=hidden?SYNC_POLICY.hiddenLobbyMs:SYNC_POLICY.opponentTurnMs;
 else if(pending)base=hidden?SYNC_POLICY.hiddenLobbyMs:SYNC_POLICY.pendingMs;
 else if(!state)base=hidden?SYNC_POLICY.hiddenLobbyMs:SYNC_POLICY.opponentTurnMs;
 else if(state.status==='lobby')base=hidden?SYNC_POLICY.hiddenLobbyMs:(state.seats?.w&&state.seats?.b?SYNC_POLICY.lobbyFullMs:SYNC_POLICY.lobbyWaitMs);
 else if(state.status==='playing')base=hidden?SYNC_POLICY.hiddenMatchMs:(state.turn!==session.seat?SYNC_POLICY.opponentTurnMs:(state.drawOffer===session.seat?SYNC_POLICY.drawWaitMs:SYNC_POLICY.localTurnMs));
 else if(state.status==='finished'&&state.rematch)base=hidden?SYNC_POLICY.hiddenFinishedMs:SYNC_POLICY.finishedMs;
 else return null;
 if(errorStreak>0){
  const table=lastErrorKind==='rate_limit'?SYNC_POLICY.rateLimitBackoffMs:SYNC_POLICY.networkBackoffMs;
  let backoff=table[Math.min(errorStreak-1,table.length-1)];
  if(lastErrorKind==='rate_limit'&&lastRetryAfterMs!==null)backoff=Math.max(backoff,lastRetryAfterMs);
  return Math.max(base,backoff);
 }
 return base;
}
function applyPollTimer(forceReset=false){
 if(inIntervalTick)return;
 const nextDelay=computePollDelay();
 if(nextDelay===null){
  if(pollTimer!==null){clearInterval(pollTimer);pollTimer=null;pollDelayMs=null;pollTimerGen++;}
  return;
 }
 if(!forceReset&&pollTimer!==null&&pollDelayMs===nextDelay)return;
 if(pollTimer!==null)clearInterval(pollTimer);
 pollDelayMs=nextDelay;
 const gen=++pollTimerGen;
 pollTimer=setInterval(()=>{if(gen!==pollTimerGen)return;return runPollFromInterval();},nextDelay);
}
async function runPollFromInterval(){
 if(inIntervalTick||starting||polling||busy||Date.now()<rateLimitUntil)return;
 inIntervalTick=true;
 try{await startOrSync();}
 finally{inIntervalTick=false;Promise.resolve().then(()=>Promise.resolve().then(()=>applyPollTimer(lastErrorKind==='rate_limit')));}
}
function triggerImmediateSync(reason){
 if(!shouldPoll()||isHidden()||starting||polling||busy||Date.now()<rateLimitUntil){applyPollTimer();return;}
 let minGap=reason==='focus'?SYNC_POLICY.focusWakeGapMs:SYNC_POLICY.visibilityWakeGapMs;
 if(lastErrorKind==='rate_limit')minGap=Math.max(minGap,SYNC_POLICY.rateLimitWakeGapMs,lastRetryAfterMs||0);
 if(Date.now()-lastSyncAttemptAt<minGap){applyPollTimer();return;}
 applyPollTimer(true);
 return startOrSync();
}
// Observation is a bounded DTO, not a bulk-download channel. No effect on
// historical player or replay transports; the spectator bearer is explicit.
async function readSpectatorJson(res){
 const ceiling=8*1024*1024,length=res.headers.get('content-length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>ceiling)){await res.body?.cancel();throw Error('spectator response size');}
 if(!res.body)throw Error('spectator response body');
 const reader=res.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});
 let bytes=0,text='';
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>ceiling){await reader.cancel();throw Error('spectator response size');}text+=decoder.decode(value,{stream:true});}
  return JSON.parse(text+decoder.decode());
 }finally{reader.releaseLock();}
}
async function request(path,body,auth=!!session,signal=null){
 const res=await fetch(path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(typeof auth==='string'?{authorization:'Bearer '+auth}:auth&&session?{authorization:'Bearer '+session.token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),credentials:'same-origin',redirect:'manual',cache:'no-store',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(8000)]):AbortSignal.timeout(8000)});
 if(res.type==='opaqueredirect'||(res.status>=300&&res.status<400))throw new HttpError(401,'ACCESS_BARRIER',false);
 const arbiter=res.headers.get('x-private-arbiter')==='1';
 const retryAfterMs=res.status===429?parseRetryAfter(res.headers.get('retry-after'),typeof auth==='string'?60_000:SYNC_POLICY.maxRetryAfterMs):null;
 const mime=(res.headers.get('content-type')||'').split(';',1)[0].trim().toLowerCase(),badGatewayStatus=res.ok?502:res.status;
 if(mime!=='application/json'){if(res.status===401||res.status===403)throw new HttpError(res.status,'ACCESS_BARRIER',false);throw new HttpError(badGatewayStatus,'PROXY_RESPONSE',false,retryAfterMs);}
 let result;try{result=typeof auth==='string'?await readSpectatorJson(res):await res.json();}catch{throw new HttpError(badGatewayStatus,'PROXY_RESPONSE',false,retryAfterMs);}
 if(!result||typeof result!=='object'||Array.isArray(result))throw new HttpError(badGatewayStatus,'PROXY_RESPONSE',false,retryAfterMs);
 if(!res.ok){if(!arbiter&&(res.status===401||res.status===403))throw new HttpError(res.status,'ACCESS_BARRIER',false);throw new HttpError(res.status,typeof result.error==='string'&&result.error?result.error:'PROXY_RESPONSE',arbiter,retryAfterMs);}
 if(!arbiter)throw new HttpError(502,'PROXY_RESPONSE',false);
 return result;
}
function saveSession(value){session=value;try{if(value)sessionStorage.setItem(key,JSON.stringify(value));else sessionStorage.removeItem(key);}catch{if(value)message('La sauvegarde de reconnexion est indisponible dans ce navigateur.');}}
function restore(){try{const s=JSON.parse(sessionStorage.getItem(key));if(s&&gameCode.test(s.code)&&tokenPattern.test(s.token)&&seats.includes(s.seat))return s;}catch{}return null;}
const route=()=>'/rooms/'+session.code;const frameName=id=>meta[id]?.name||id||'Non choisie';const actionName=id=>{for(const f of Object.values(meta)){const sp=f.spells.find(s=>s.id===id);if(sp)return sp.name;}return ({balloonPop:'Éclater les ballons',orbmove:'Déplacer l’orbe',anchorRecall:'Rappel temporel',willoRecall:'Rappel du feu follet',thornstep:"Pas d'épines"})[id]||id;};
// Keep only an in-memory sequence cursor; never persist a piece snapshot or token for VFX.
const ultimateCursor=createUltimateCursor();let effectSession=0,pendingUltimate=null,privateUltimateMotion=null,privateTornadoMotion=null;
function cancelPrivateUltimate(){pendingUltimate=null;privateUltimateMotion?.cancel();privateTornadoMotion?.cancel();}
function resetPrivateUltimate(){cancelPrivateUltimate();effectSession++;ultimateCursor.reset(null);}
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPrivateUltimate();});
function preparePrivateUltimate(previous,next){pendingUltimate=null;if(!next?.game||!session){resetPrivateUltimate();return;}
 const current={session:effectSession,round:next.round,seq:next.seq};
 if(!previous||previous.roomCode!==next.roomCode||previous.round!==next.round||previous.localSeat!==next.localSeat||!previous.game){resetPrivateUltimate();ultimateCursor.reset({...current,session:effectSession});return;}
 if(previous.seq===next.seq)return; // auxiliary versions/presence never replay a commit
 if(!historyPreview&&!modeTransition&&!spectatorMode&&!document.hidden&&next.seq===previous.seq+1){const event=derivePrivateDuelUltimate(previous,next);pendingUltimate=ultimateCursor.accept({...current,committed:true},event);}
 // Gaps, preview, invalid effects and ordinary moves advance only the baseline.
 ultimateCursor.reset(current);
}
function motionForPrivateBoard(){const board=$('board');if(!board?.ownerDocument?.defaultView)return false;
 const getSquare=s=>liveBoardButtons().find(b=>b.dataset.square===s),getPiece=b=>b?.querySelector('.piece'),reduced=()=>$('reducedFx').checked;
 if(!privateUltimateMotion)privateUltimateMotion=createUltimateMotion(board,{getSquare,getPiece,reduced,getResource:(seat,name)=>name==='flames'?$(seat===session?.seat?'localPlayer':'opponent')?.querySelector('[data-vfx-resource=flames]'):null});
 if(!privateTornadoMotion)privateTornadoMotion=createTornadoMotion(board,{getSquare,getPiece,reduced});return true;
}
function forget(){resetPrivateUltimate();lastRoomSample=0;applyClockSample(null);resetJournal();boardRenderKey=null;previousBoard=null;lastTurnKey=null;boardFocusSquare=null;rateLimitUntil=0;noteSyncSuccess();saveSession(null);state=null;busy=false;ability=null;source=null;chosen=null;storedSource=null;promotionChoice=null;history.replaceState(null,'','/');connectivity(online);render();applyPollTimer();}
function accept(next,sample=++roomSampleSerial){if(modeTransition||!session||next.roomCode!==session.code||state&&next.roomVersion<state.roomVersion||state&&next.roomVersion===state.roomVersion&&sample<lastRoomSample)return;lastRoomSample=Math.max(lastRoomSample,sample);if(!state||next.roomVersion!==state.roomVersion){const samePlay=state?.status==='playing'&&next.status==='playing'&&state.round===next.round&&state.seq===next.seq&&state.turn===next.turn&&state.localSeat===next.localSeat&&JSON.stringify(state.legal)===JSON.stringify(next.legal);if(next.localSeat!==session.seat){session.seat=next.localSeat;saveSession(session);}if(state&&(next.round||1)!==(state.round||1)){resetJournal();boardRenderKey=null;previousBoard=null;lastTurnKey=null;boardFocusSquare=null;inspectedSquare=null;duelInfoClose();$('inspect').textContent='Sélectionne une case.';}preparePrivateUltimate(state,next);state=next;if(!samePlay){ability=null;source=null;chosen=null;storedSource=null;promotionChoice=null;$('resignConfirm').hidden=true;}render();}else{state={...state,presence:next.presence,clock:next.clock};renderPresence();}applyClockSample(next.clock);}
const errors={CLOCK_CONFIRM_REQUIRED:'Recharge cette page : la cadence doit être confirmée par les deux joueurs.',CLOCK_PRESET_UNAVAILABLE:'Cadence inconnue.',CLOCK_UNCHANGED:'Cette cadence est déjà sélectionnée.',SPECTATOR_LIMIT:'Plus de nouvelles invitations spectateur pour cette manche. Tu peux toujours retirer ton accord.',SPECTATOR_UNCHANGED:'Ton accord est déjà enregistré.',SPECTATOR_UNAVAILABLE:'Ce salon ne prend pas en charge les spectateurs.',SIDE_UNCHANGED:'Tu occupes déjà ce camp.',HOST_ONLY:'Seul le créateur du salon peut échanger les camps.',REMATCH_UNCHANGED:'Demande de revanche déjà enregistrée.',NOT_FINISHED:'La manche a changé, synchronisation en cours.',ROOM_COMMAND_LIMIT:'Limite de commandes atteinte. Crée une nouvelle salle.',ROOM_CAPACITY:'Capacité de salons atteinte. Réessaie plus tard ou rejoins une salle existante.',ROOM_CREATE_LIMIT:'Trop de salons créés récemment. Réessaie dans quelques minutes ou rejoins une salle existante.',ROOM_FULL:'La salle est complète.',ROOM_NOT_FOUND:'Cette salle a expiré ou n’existe plus.',UNAUTHENTICATED:'Ce siège n’est plus disponible.',STALE_STATE:'La salle a changé, synchronisation en cours.',STALE_SEQUENCE:'Le dernier coup a déjà changé.',ILLEGAL_ACTION:'Cette action n’est pas légale.',NOT_YOUR_TURN:'Ce n’est pas ton tour.',FRAME_UNAVAILABLE:'Warframe indisponible dans ce roster.',RATE_LIMIT:'Trop de requêtes. Réessaie dans un instant.',ACCESS_BARRIER:'Accès privé requis ou expiré : authentifie-toi sur la passerelle puis recharge la page (ton siège reste conservé).',PROXY_RESPONSE:'Réponse inattendue de la passerelle (hors JSON). Réessaie dans un instant.'};
function showError(e){message(errors[e.message]||'Action non appliquée : '+e.message);}
function assertRoomView(next,target){
 const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x),natural=x=>Number.isSafeInteger(x)&&x>=0;
 const seat=x=>record(x)&&typeof x.ready==='boolean'&&(x.frame===null||typeof x.frame==='string');
 if(next?.clockPreset!==undefined&&(!['unlimited','15+10','5+3'].includes(next.clockPreset)||!validClock(next.clock,next.clockPreset,next.turn,next.status)))throw new HttpError(502,'PROXY_RESPONSE',false);
 if(next?.spectator!==undefined&&(!record(next.spectator)||!seats.every(c=>typeof next.spectator[c]==='boolean')||(next.spectator.token!==null&&(!tokenPattern.test(next.spectator.token)||!next.spectator.w||!next.spectator.b))))throw new HttpError(502,'PROXY_RESPONSE',false);
 if(next?.presence!==undefined&&(!record(next.presence)||!seats.every(c=>['waiting','connected','reconnecting','away'].includes(next.presence[c]))))throw new HttpError(502,'PROXY_RESPONSE',false);
 if(!record(next)||next.version!==1||next.roomCode!==target.code||!seats.includes(next.localSeat)||(next.localSeat!==target.seat&&!seats.includes(next.hostSeat))||!natural(next.roomVersion)||!natural(next.seq)||next.seq>800||!natural(next.round)||next.round<1||!['lobby','playing','finished'].includes(next.status)||!Array.isArray(next.roster)||!Array.isArray(next.legal)||!record(next.seats)||seats.some(c=>next.seats[c]!==null&&!seat(next.seats[c]))||!seat(next.seats[next.localSeat])||(next.hostSeat!==undefined&&(!seats.includes(next.hostSeat)||!seat(next.seats[next.hostSeat])))||(next.hostSeat===undefined&&!seat(next.seats.w)))throw new HttpError(502,'PROXY_RESPONSE',false);
 // A colour can change, but the authenticated participant's host/guest role cannot.
 if(state?.roomCode===target.code&&((state.hostSeat!==undefined)!==(next.hostSeat!==undefined)||state.hostSeat!==undefined&&(state.hostSeat===state.localSeat)!==(next.hostSeat===next.localSeat)))throw new HttpError(502,'PROXY_RESPONSE',false);
 if(next.status==='lobby'){if(next.game!==null||next.seq!==0||next.turn!==null)throw new HttpError(502,'PROXY_RESPONSE',false);return;}
 const g=next.game;
 if(!seat(next.seats.w)||!seat(next.seats.b)||!record(g)||g.seq!==next.seq||g.toMove!==next.turn||!seats.includes(next.turn)||!['board','terrain','offboard','log'].every(k=>Array.isArray(g[k]))||!record(g.players)||!seats.every(c=>record(g.players[c])&&Object.hasOwn(meta,g.players[c].frame)&&Array.isArray(g.players[c].spells)&&Array.isArray(g.players[c].grave)))throw new HttpError(502,'PROXY_RESPONSE',false);
}
async function sync(force=false){if(modeTransition||!session||polling||busy&&!force)return;const target=session,sample=++roomSampleSerial;polling=true;lastSyncAttemptAt=Date.now();try{const next=await request(route());if(modeTransition||session!==target)return;assertRoomView(next,target);const recovered=!online;noteSyncSuccess();connectivity(true);if(recovered)message('');accept(next,sample);}catch(e){if(modeTransition||session!==target)return;if(e instanceof HttpError&&e.arbiter&&((e.status===401&&e.message==='UNAUTHENTICATED')||(e.status===404&&e.message==='ROOM_NOT_FOUND'))){showError(e);forget();connectivity(true);}else{noteSyncError(e);connectivity(false);if(force||(e instanceof HttpError&&!e.arbiter))showError(e);}}finally{polling=false;applyPollTimer();}}
const pendingKey=key+'.pending';
const currentInvite=()=>new URL(location.href).searchParams.get('room')?.toUpperCase()||'';
const invite=currentInvite();
const spectatorHash=new URL(location.href).hash;
const spectatorMode=spectatorHash.startsWith('#spectator=');
const spectatorSecret=spectatorMode?spectatorHash.slice(11):null;
let rosterReady=false,starting=false,pending=null;
function storePending(value){
 pending=value;
 try{
  if(value)sessionStorage.setItem(pendingKey,JSON.stringify(value));
  else sessionStorage.removeItem(pendingKey);
 }catch{if(value)message('Reprise limitée à cette page. Ne la ferme pas.');}
}
function restorePending(){
 try{
  const v=JSON.parse(sessionStorage.getItem(pendingKey));
  if(v&&v.until<=Date.now()){storePending(null);return null;}
  if(v&&v.invite===invite&&Number.isFinite(v.until)&&tokenPattern.test(v.claim)&&
     (v.code===null||gameCode.test(v.code)))return v;
 }catch{}
 return null;
}
async function enter(create){
 if(modeTransition||spectatorMode||busy||!rosterReady||session)return;
 message('');
 const hadPending=!!pending;
 if(!pending){
  const claim=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
  storePending({claim,invite:currentInvite(),until:Date.now()+300000,code:create?null:$('code').value.trim().toUpperCase(),preset:$('preset').value,...(create?{hostColor:$('hostBlack').checked?'b':'w'}:{})});
 }
 const {code,claim,preset,hostColor}=pending;
 busy=true;render();
 try{
  lastSyncAttemptAt=Date.now();const sample=++roomSampleSerial;
  const reply=await request(code?'/rooms/'+code+'/join':'/rooms',code?{version:1,claim}:{version:1,claim,preset,...(hostColor?{hostColor}:{})},false);
  if(modeTransition)return;
  if(!gameCode.test(reply.roomCode)||!seats.includes(reply.seat)||!tokenPattern.test(reply.seatToken)||(code&&reply.roomCode!==code))throw new HttpError(502,'PROXY_RESPONSE',false);
  assertRoomView(reply.state,{code:reply.roomCode,seat:reply.seat});
  // Admission itself is atomic: envelope and view must name the same seat.
  // A retried claim may have changed colour in another tab, but never role.
  const admittedAsHost=(reply.state.hostSeat??'w')===reply.seat;
  if(reply.state.localSeat!==reply.seat||admittedAsHost!==!code||!code&&!!hostColor!==(reply.state.hostSeat!==undefined))throw new HttpError(502,'PROXY_RESPONSE',false);
  noteSyncSuccess();message('');saveSession({code:reply.roomCode,seat:reply.seat,token:reply.seatToken});
  storePending(null);history.replaceState(null,'','/?room='+encodeURIComponent(reply.roomCode));
  state=null;lastRoomSample=0;connectivity(true);accept(reply.state,sample);

 }catch(e){
  if(modeTransition)return;
  if(e instanceof HttpError&&e.arbiter&&(e.message==='ROOM_CAPACITY'||e.message==='ROOM_CREATE_LIMIT')){storePending(null);noteSyncSuccess();connectivity(true);showError(e);}
  else if(e instanceof HttpError&&e.arbiter&&e.status<500&&e.status!==429){storePending(null);noteSyncSuccess();showError(e);}
  else if(e instanceof HttpError&&!e.arbiter&&(e.status===401||e.status===403||e.status<500&&e.status!==429)){if(!hadPending){storePending(null);noteSyncSuccess();}else noteSyncError(e);connectivity(false);showError(e);}
  else{noteSyncError(e);connectivity(false);message(lastErrorKind==='maintenance'?'Création temporairement suspendue pour maintenance. Reprise automatique pendant cinq minutes.':'Attribution du siège en attente. Reprise automatique pendant cinq minutes.');}
 }finally{busy=false;render();applyPollTimer(true);}
}
async function command(type,payload={}){if(modeTransition||!session||!state||busy||!online||historyPreview||Date.now()<rateLimitUntil)return;const target=session,path=route()+'/commands',sample=++roomSampleSerial;busy=true;render();message('');const body={version:1,actionId:crypto.randomUUID(),expectedVersion:state.roomVersion,type,...(state.clockPreset&&state.clockPreset!=='unlimited'&&['SET_READY','SUBMIT_ACTION'].includes(type)?{clockPreset:state.clockPreset}:{}),...payload};let resetTimer=false;try{let next;try{next=await request(path,body);}catch(e){if(modeTransition||session!==target)return;if(e instanceof HttpError)throw e; // retry once with the ORIGINAL actionId, never generate a second request id
 next=await request(path,body);}if(modeTransition||session!==target)return;assertRoomView(next,target);noteSyncSuccess();connectivity(true);accept(next,sample);resetTimer=true;}catch(e){if(modeTransition||session!==target)return;showError(e);if(e instanceof HttpError&&e.arbiter&&e.status===429&&['ROOM_CAPACITY','ROOM_COMMAND_LIMIT'].includes(e.message)){noteSyncSuccess();connectivity(true);if(type==='SET_REMATCH'&&e.message==='ROOM_CAPACITY')message('Capacité de salons atteinte. Ton vote n’a pas été enregistré : réessaie la revanche dans un instant.');resetTimer=true;}else if(e instanceof HttpError&&e.status===429){noteSyncError(e);connectivity(false);resetTimer=true;}else{if(!(e instanceof HttpError)||!e.arbiter){noteSyncError(e);connectivity(false);}if(!(e instanceof HttpError)||e.arbiter)await sync(true);}}finally{if(session===target){busy=false;render();applyPollTimer(resetTimer);}}}
function render(){if(modeTransition||spectatorMode)return;renderPresence();renderSpectatorConsent();const entered=!!state;document.body.classList.toggle('playing',entered&&state.status!=='lobby');$('entry').hidden=entered;$('lobby').hidden=!entered||state.status!=='lobby';$('match').hidden=!entered||state.status==='lobby';$('create').disabled=$('join').disabled=busy||!rosterReady||!!pending||!!session;if(!entered)return;if(state.status==='lobby')renderLobby();else renderMatch();}
const tierLabels=['Starters','Directes','Spécialistes','Asymétriques','Anomalies'];
// Browse only the room's public roster, without mutating seat selection or readiness.
let browseRoom=null,browseRoster=[],browseFrame=null;
const normalizedBrowseText=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
function browseAllowed(id){return state?.status==='lobby'&&state.roster.includes(id)&&Object.hasOwn(meta,id);}
function renderBrowseStatus(){
 const f=browseAllowed(browseFrame)?meta[browseFrame]:null,mine=state?.seats?.[session?.seat],same=!!f&&mine?.frame===browseFrame;
 const button=$('frameBrowseChoose');button.disabled=!f||same||busy||!online||!mine||Date.now()<rateLimitUntil;
 const label=f?(same?'Warframe déjà choisie':'Choisir '+f.name):'Choisir cette Warframe';if(button.textContent!==label)button.textContent=label;
 const text=!f?'Consulte une fiche dans la liste.':same?(mine.ready?'Warframe enregistrée. Tu es prêt.':'Choix enregistré dans le salon. Confirme Prêt séparément.'):mine?.ready?'Aperçu non enregistré : choisir cette Warframe annule ton statut Prêt.':'Aperçu non enregistré. Ton choix ne change qu’avec le bouton Choisir.';
 if($('frameBrowseStatus').textContent!==text)$('frameBrowseStatus').textContent=text;
}
function showBrowseFrame(id){
 browseFrame=browseAllowed(id)?id:null;
 const f=browseFrame?meta[browseFrame]:null,card=$('frameBrowseCard');$('frameBrowseTitle').textContent=f?f.name:'Choisis une fiche';$('frameBrowseDetails').hidden=!f;
 if(f){card.style.setProperty('--frame',f.color);$('frameBrowseRole').textContent=f.sigil+' · '+f.role+' · Palier '+f.tier+' · '+tierLabels[f.tier-1];$('frameBrowsePassive').textContent=f.desc;
  $('frameBrowsePowers').replaceChildren(...f.spells.map(sp=>{const item=el('li','','lobby-codex-power'),title=el('strong',sp.name),en=el('small',sp.en,'lobby-codex-en'),rule=el('p',sp.uses+' charge'+(sp.uses===1?'':'s')+' · T'+(sp.unlock||1)+(sp.cd?' · CD '+sp.cd:sp.uses===1?' · Ultime':' · Sans CD'),'lobby-codex-rule');item.append(title,en,rule,el('p',sp.desc,'lobby-codex-power-desc'));return item;}));
 }else{card.style.removeProperty('--frame');$('frameBrowsePowers').replaceChildren();$('frameBrowsePassive').textContent='';}
 for(const button of $('frameCatalogList').querySelectorAll('[data-frame-preview]'))button.setAttribute('aria-pressed',String(button.dataset.framePreview===browseFrame));
 renderBrowseStatus();
}
function renderBrowseList(){
 const tier=$('frameBrowseTier').value,q=normalizedBrowseText($('frameBrowseSearch').value.trim());
 const ids=browseRoster.filter(id=>browseAllowed(id)&&(tier==='all'||String(meta[id].tier)===tier)&&normalizedBrowseText(meta[id].name+' '+meta[id].role).includes(q));
 const groups=[];for(let i=1;i<=5;i++){const items=ids.filter(id=>meta[id].tier===i);if(!items.length)continue;
  const section=el('section','','lobby-codex-tier'),heading=el('h4','Palier '+i+' · '+tierLabels[i-1]+' · '+items.length);heading.id='frameBrowseHeading-'+i;section.setAttribute('aria-labelledby',heading.id);
  const list=el('ul','','lobby-codex-frames');for(const id of items){const f=meta[id],li=el('li'),button=el('button','','lobby-codex-frame');button.type='button';button.dataset.framePreview=id;button.setAttribute('aria-controls','frameBrowseCard');button.setAttribute('aria-pressed',String(browseFrame===id));button.style.setProperty('--frame',f.color);const icon=el('span',f.sigil,'lobby-codex-sigil');icon.setAttribute('aria-hidden','true');button.append(icon,el('strong',f.name),el('small',f.role));button.addEventListener('click',e=>{showBrowseFrame(id);if(e.detail===0&&document.activeElement===button)$('frameBrowseTitle').focus();});li.append(button);list.append(li);}section.append(heading,list);groups.push(section);
 }
 $('frameCatalogList').replaceChildren(...groups);$('frameBrowseCount').textContent=ids.length+' / '+browseRoster.length+' Warframes autorisées';
 if(!ids.length)$('frameCatalogList').append(el('p','Aucune Warframe dans ce filtre.','muted'));
 if(browseFrame&&!ids.includes(browseFrame))showBrowseFrame(null);
}
function renderFrameCatalog(){
 const signature=state.roomCode+':'+session.seat+':'+(state.round||1)+':'+state.roster.join(',');
 if(browseRoom!==signature){browseRoom=signature;browseRoster=state.roster.filter(id=>Object.hasOwn(meta,id));browseFrame=null;
  const filter=$('frameBrowseTier');filter.replaceChildren(new Option('Tous les paliers','all'));for(let i=1;i<=5;i++){const count=browseRoster.filter(id=>meta[id].tier===i).length;if(count)filter.append(new Option('P'+i+' · '+tierLabels[i-1]+' ('+count+')',String(i)));}
  $('frameBrowseSearch').value='';$('frameCatalog').open=false;renderBrowseList();showBrowseFrame(null);
 }else renderBrowseStatus();
}
$('frameBrowseTier').addEventListener('change',renderBrowseList);$('frameBrowseSearch').addEventListener('input',renderBrowseList);
$('frameBrowseChoose').addEventListener('click',()=>{if(!$('frameBrowseChoose').disabled&&browseAllowed(browseFrame))void command('SELECT_FRAME',{frame:browseFrame});});
$('frameBrowseCard').addEventListener('keydown',e=>{if(e.key==='Escape'){const trigger=[...$('frameCatalogList').querySelectorAll('[data-frame-preview]')].find(x=>x.dataset.framePreview===browseFrame);if(trigger){e.preventDefault();trigger.focus();}}});

function renderLobby(){
 $('leaveLobby').disabled=busy;
 $('duelInvite').hidden=state.unranked===true;
 $('hostSide').hidden=state.unranked===true||state.hostSeat!==session.seat;
 $('swapSide').disabled=busy||!online||state.hostSeat!==session.seat;
 $('swapSide').textContent='Jouer les '+(session.seat==='w'?'Noirs':'Blancs');
 $('clockSettings').hidden=state.clockPreset===undefined;
 $('clockPreset').value=state.clockPreset??'unlimited';
 $('clockPresetLabel').textContent=state.unranked?'Cadence de la file':"Cadence facultative (choisie par l’hôte)";
 $('clockPreset').disabled=busy||!online||state.unranked===true||state.hostSeat!==session.seat;


 $('roomCode').textContent=state.roomCode;$('localSeat').textContent='Ta place : '+names[session.seat];$('invite').value=state.unranked?'':location.origin+'/?room='+state.roomCode;$('lobbyHint').textContent=state.seats.w&&state.seats.b?(state.seats[session.seat]?.ready?'Les deux places sont occupées. Tu es prêt : attente de ton adversaire.':'Les deux places sont occupées. Choisis ta Warframe puis confirme Prêt.'):'En attente de ton adversaire. Garde cette page active : invitation disponible au plus 10 min si tu attends seul ; salon vide libéré après 30 s.';
 $('seats').replaceChildren(...seats.map(c=>{const seat=state.seats[c],card=el('section','','seat-archive');card.append(el('strong',names[c]+(c===session.seat?' · Toi':' · Adversaire')),el('p',seat?frameName(seat.frame)+(seat.ready?' · Prêt':' · En préparation'):'Place libre'));const f=meta[seat?.frame];if(f){card.style.setProperty('--frame',f.color);card.append(el('p',f.sigil+'  '+f.role,'archive-role'),el('p',f.desc,'archive-passive'));for(const sp of f.spells){const detail=el('details','','archive-ability'),summary=el('summary',sp.name+' · '+sp.uses+' ch.'+(sp.unlock?' · T'+sp.unlock:'')+(sp.cd?' · CD '+sp.cd:''));detail.append(summary,el('p',sp.desc));card.append(detail);}}return card;}));
 const select=$('frame'),mine=state.seats[session.seat],groups=[];for(let i=1;i<=5;i++){const items=state.roster.filter(id=>meta[id]?.tier===i);if(!items.length)continue;const group=el('optgroup');group.label='Palier '+i+' · '+tierLabels[i-1];for(const id of items){const o=new Option(frameName(id)+' · '+meta[id].role,id);o.style.setProperty('--frame',meta[id].color);group.append(o);}groups.push(group);}select.replaceChildren(new Option('Choisir une Warframe',''),...groups);select.value=mine.frame||'';select.disabled=busy||!online;$('ready').textContent=mine.ready?'Annuler Prêt':state.clockPreset&&state.clockPreset!=='unlimited'?'Prêt · '+state.clockPreset:'Prêt';$('ready').disabled=busy||!online||!mine.frame;
 renderFrameCatalog();
}
function allowedActions(){return (state?.legal||[]).filter(i=>ability?i.kind==='spell'&&i.spellId===ability:i.kind==='move');}
function currentChoice(){const all=allowedActions();return chosen!==null?all.find(i=>JSON.stringify(i)===chosen):null;}
const canAct=()=>!!(!modeTransition&&session&&state?.status==='playing'&&state.turn===session.seat&&online&&!busy&&!historyPreview);
const launchSquare=from=>storedSource&&from?.startsWith(storedSource)?from.slice(storedSource.length):null;
let boardFocusSquare=null;
const liveBoardButtons=()=>[...$('board').querySelectorAll('.square')];
function rememberBoardFocus(button){
 if(boardFocusSquare!==button.dataset.square){for(const b of liveBoardButtons())b.tabIndex=b===button?0:-1;boardFocusSquare=button.dataset.square;}
}
function focusBoardSquare(square){
 const button=liveBoardButtons().find(b=>b.dataset.square===square);
 if(button){rememberBoardFocus(button);button.focus?.({preventScroll:true});button.scrollIntoView?.({block:'nearest',inline:'nearest'});}
}
// Identical orientation to the real visual grid: the DOM rows are reversed for Black.
$('board').addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.matches('.square'))return;
 const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},delta=keys[e.key];if(!delta)return;
 const buttons=liveBoardButtons(),i=buttons.indexOf(e.target);if(i<0)return;
 const x=i%8+delta[0],y=Math.floor(i/8)+delta[1];if(x<0||x>7||y<0||y>7)return;
 e.preventDefault();focusBoardSquare(buttons[y*8+x].dataset.square);
});
function selectSource(from){source=from;chosen=null;promotionChoice=null;renderMatch();}

// Projected display only: the arbiter still supplies every legal action and state.
function privateArtImage(key,className,onReady,onError){
 const path='/art/'+key+'-96.webp',large='/art/'+key+'-192.webp';
 if(!key||!isPrivateArtPath(path)||!isPrivateArtPath(large))return null;
 const img=el('img','',className);img.alt='';img.setAttribute('aria-hidden','true');
 img.draggable=false;img.decoding='async';img.hidden=true;img.dataset.art=key;
 img.addEventListener('load',()=>{img.hidden=false;img.classList.add('art-loaded');onReady?.();},{once:true});
 img.addEventListener('error',()=>{img.remove();onError?.();},{once:true});
 img.srcset=path+' 1x, '+large+' 2x';img.src=path;return img;
}
function appendPrivateArt(parent,key,className,onReady,onError){
 const img=privateArtImage(key,className,onReady,onError);if(img)parent.append(img);return img;
}
function decoratePrivateEffects(b,p,terrains,balloon){
 const keys=[...new Set(terrains.map(t=>terrainArt({kind:t.terrainKind,mode:t.mode})).filter(Boolean))];
 for(const [index,key] of keys.entries())appendPrivateArt(b,key,'terrain-art'+(index?' terrain-art-secondary':''));
 if(balloon)appendPrivateArt(b,'unit/follie_balloon','balloon-art piece-art-'+balloon.owner);
 const statuses=p?.statuses||[],accent=statuses.find(f=>statusArt(f.kind));
 if(accent){
  const layer=el('span','','status-layer');layer.setAttribute('aria-hidden','true');
  appendPrivateArt(layer,statusArt(accent.kind),'status-art status-art-'+accent.kind);b.append(layer);
 }
}

// The arbiter projects the active status on its carrier. Only draw its
// orthogonal footprint here; these are neither terrain nor legal-action markers.
function aqualamesNeighbours(s,game=state.game){return game.board.filter(p=>Math.abs(p.square.charCodeAt(0)-s.charCodeAt(0))+Math.abs(Number(p.square[1])-Number(s[1]))===1&&p.statuses.some(t=>t.kind==='mark'&&t.label==='Aqualames'));}
const aqualamesLine=p=>'Voisine de l’aura Aqualames ('+names[p.color]+' · '+p.square.toUpperCase()+') : arrivée d’une pièce adverse (sauf le Roi), capture interdite au prochain tour sauf immunité.';
function buttonSquare(s,p,terrain,allTerrain=[],balloon=null,historical=null,composite=null){const b=el('button','','square');b.type='button';b.dataset.square=s;const rank=Number(s[1]);b.classList.toggle('dark',(s.charCodeAt(0)-97+rank)%2===1);const actions=historical?[]:allowedActions(),virulenceChoice=!historical&&ability==='virulence'?currentChoice():null;b.classList.toggle('chosen-pawn',!!virulenceChoice&&(virulenceChoice.from===s||virulenceChoice.to===s));b.classList.toggle('source',composite?composite.index===0&&composite.squares.includes(s):!historical&&!!ability&&actions.some(x=>storedSource?launchSquare(x.from)===s:x.from===s));b.classList.toggle('selected',composite?composite.selected.includes(s):!historical&&(source===s||launchSquare(source)===s));b.classList.toggle('target',composite?composite.index>0&&composite.squares.includes(s):actions.some(x=>x.from===source&&x.to===s));const last=historical?null:state.game.last;b.classList.toggle('last',last?.from===s||last?.to===s);b.classList.toggle('check',!!(!historical&&state.check&&p?.type==='k'&&p.color===state.turn));const piece=el('span',p?(glyph[p.type]||'◇'):'','piece '+(p?.color||''));piece.setAttribute('aria-hidden','true');if(p&&pieceArt(p.logicalKind)){piece.classList.add('piece-art');piece.classList.add(isOrthodoxPiece(p.logicalKind)?'orthodox':'special');appendPrivateArt(piece,pieceArt(p.logicalKind),'unit-art',()=>piece.classList.add('loaded'),()=>piece.classList.remove('loaded'));}b.append(piece);b.classList.toggle('occupied',!!p);decoratePrivateEffects(b,p,allTerrain,balloon);const aura=aqualamesNeighbours(s,historical||state.game);if(aura.length){const marker=el('span','','aqualames-neighbor');marker.setAttribute('aria-hidden','true');b.append(marker);}if(s[0]===(session.seat==='w'?'a':'h'))b.append(el('span',s[1],'coord rank'));if(s[1]===(session.seat==='w'?'1':'8'))b.append(el('span',s[0],'coord file'));if(terrain){b.dataset.terrain=terrain.kind;b.append(el('span',allTerrain.map(t=>t.icon+(t.turns??'')).join(' '),'terrain'));}if(balloon&&!terrain)b.append(el('span','◇ '+balloon.turnsLeft,'terrain'));if(p?.statuses.length)b.append(el('span',p.statuses.slice(0,2).map(t=>t.icon+(t.count??t.turns??'')).join(' '),'badge'));const name=p?(labels[p.logicalKind]||labels[p.type]||'Pièce')+' · '+names[p.color]:'Vide';b.setAttribute('aria-label',`${s} · ${name}${allTerrain.length?' · '+allTerrain.map(t=>t.label).join(', '):''}${p?.statuses.length?' · '+p.statuses.map(x=>x.label).join(', '):''}${balloon?' · Ballon':''}${b.classList.contains('chosen-pawn')?' · Pion retenu pour Virulence':b.classList.contains('selected')?' · Sélectionnée':''}${b.classList.contains('target')?(composite?' · Choix autorisé : '+composite.names[composite.index]:' · Destination autorisée'):''}${b.classList.contains('source')?(composite?' · Choix autorisé : '+composite.names[0]:' · Source autorisée'):''}${b.classList.contains('check')?' · Roi en échec':''}`);if(aura.length)b.setAttribute('aria-label',b.getAttribute('aria-label')+' · '+aura.map(aqualamesLine).join(' '));if(historical){b.setAttribute('aria-disabled','true');b.onclick=b.onfocus=()=>inspectSquare(s,p,terrain,historical,true);}else{b.onclick=()=>chooseSquare(s,p,terrain);b.onfocus=()=>inspectSquare(s,p,terrain);}duelInfoBind(b,s.toUpperCase()+' — '+name,[...(p?.statuses||[]),...allTerrain].map(duelEffectLine).concat(aura.map(aqualamesLine),balloon?['Ballon · '+names[balloon.owner]+' · retour '+balloon.turnsLeft+' t']:[]));return b;}
function inspectSquare(s,p,t,game=state.game,historical=false){if(!historical)inspectedSquare=s;const box=$('inspect');box.replaceChildren(el('strong',s.toUpperCase()+' · '+(p?(labels[p.logicalKind]||labels[p.type])+' · '+names[p.color]:'Case vide')));if(p){const art=privateArtImage(pieceArt(p.logicalKind),'inspect-art piece-art-'+p.color+(isOrthodoxPiece(p.logicalKind)?' orthodox-art':''));if(art)box.append(art);box.append(el('p',pieceCategoryText(p.type,p.logicalKind)));if(p.geometry)box.append(el('p',readableTacticalText(p.geometry)));}for(const fx of [...(p?.statuses||[]),...game.terrain.filter(t=>t.square===s)])box.append(el('p',duelEffectLine(fx)));for(const p of aqualamesNeighbours(s,game))box.append(el('p',aqualamesLine(p)));const balloon=game.offboard.find(e=>e.container==='balloon'&&e.origin===s);if(balloon)box.append(el('p','Ballon · '+names[balloon.owner]+' · retour '+balloon.turnsLeft+' t'));}
// An arbiter-projected power with only same-square anchors needs one
// selection, not an artificial second click. Submission still requires confirmation.
function singleSquarePower(actions=allowedActions()){
 return !!ability&&ability!=='virulence'&&actions.length>0&&actions.every(i=>i.kind==='spell'&&i.from===i.to&&coordLabel(i.from));
}
function chooseSquare(s,p,t){
 inspectSquare(s,p,t);if(state.turn===session.seat)dismissTransmission();if(!canAct())return;
 const all=allowedActions(),composite=compositeStage(all);
 if(composite){chooseCompositeSquare(s,composite);return;}
 if(singleSquarePower(all)){
  const intent=all.find(i=>i.from===s);
  if(intent){source=s;chosen=JSON.stringify(intent);promotionChoice=null;renderMatch();return;}
 }
 const options=all.filter(i=>i.from===source&&i.to===s);
 if(options.length&&options.every(i=>i.kind==='move'&&i.promotion)){promotionChoice={from:source,to:s};chosen=null;renderMatch();$('promotionChoices').children[0]?.focus?.();return;}
 if(options.length===1){const intent=options[0];promotionChoice=null;if(!ability)submit(intent);else{chosen=JSON.stringify(intent);renderMatch();}return;}
 if(options.length>1){chosen=JSON.stringify(options[0]);renderMatch();return;}
 if(storedSource){const launch=all.find(i=>launchSquare(i.from)===s);selectSource(launch?.from??null);if(launch)focusBoardSquare(launch.to);return;}
 selectSource(all.some(i=>i.from===s)?s:null);
}
function renderPromotionChoices(can){
 const panel=$('promotionPanel'),buttons=$('promotionChoices');
 const options=can&&promotionChoice?allowedActions().filter(i=>i.kind==='move'&&i.promotion&&i.from===promotionChoice.from&&i.to===promotionChoice.to):[];
 panel.hidden=!options.length;buttons.replaceChildren(...options.map(i=>{
  const b=el('button',glyph[i.promotion]+' '+labels[i.promotion]);b.type='button';b.dataset.promotion=i.promotion;
  b.onclick=()=>{if(canAct()&&promotionChoice&&allowedActions().some(a=>JSON.stringify(a)===JSON.stringify(i))){promotionChoice=null;submit(i);}};
  return b;
 }));
 $('cancelPromotion').disabled=!options.length;
 $('cancelPromotion').onclick=()=>{promotionChoice=null;chosen=null;renderMatch();focusBoardSquare(source);};
}
const modeNames=Object.freeze({slow:'Ralentir',speed:'Accélérer',bastille:'Bastille',vortex:'Vortex',silence:'Silence',retreat:'Retraite',left:'Gauche',right:'Droite',haste:'Hâte',vitality:'Vitalité',file:'Colonne',rank:'Rangée',effigy:'Autoportrait',spring:'Tremplin',anvil:'Enclume',sirius:'Sirius',orion:'Orion',light:'Sanctuaire',blackhole:'Ergosphère'});
const modeLabel=anchor=>Object.hasOwn(modeNames,anchor.slice(5))?'Mode '+modeNames[anchor.slice(5)]:'Mode non identifié';
function graveLabel(anchor,graves){
 const p=graves.find(p=>'grave:'+p.id===anchor);
 if(!p)return 'Pièce capturée (détail indisponible)';
 const kind=p.special||p.type,similar=graves.filter(q=>(q.special||q.type)===kind);
 return 'Rappeler '+(labels[kind]||labels[p.type]||'une pièce')+(similar.length>1?' · '+(similar.indexOf(p)+1)+'/'+similar.length:'');
}
function renderSpecialSources(g,me,can){
 const panel=$('specialSources'),buttons=[];const all=can&&ability?allowedActions():[];
 for(const from of new Set(all.map(i=>i.from))){
  let label=null;
  if(from.startsWith('grave:')){
   const graves=g.players[me].grave;if(graves.some(p=>'grave:'+p.id===from))label=graveLabel(from,graves);
  }else if(from==='global')label='Action globale';
  else if(from.startsWith('mode:'))label=modeLabel(from);
  if(!label)continue;
  const b=el('button',label,'special-source');b.type='button';b.dataset.actionSource=from;
  b.setAttribute('aria-pressed',String(source===from));
  b.onclick=()=>{
   if(!canAct()||!allowedActions().some(i=>i.from===from))return;
   storedSource=null;source=from;promotionChoice=null;
   const single=allowedActions().filter(i=>i.from===from);
   chosen=single.length===1&&single[0].from===single[0].to?JSON.stringify(single[0]):null;
   renderMatch();if(chosen)$('submitIntent').focus?.();else focusBoardSquare(single[0]?.to);
  };buttons.push(b);
 }
 panel.hidden=!buttons.length;panel.replaceChildren(...buttons);
}
function renderOffboard(g,me,can){
 const panel=$('offboardPanel');panel.hidden=!g.offboard.length;
 $('offboard').replaceChildren(...g.offboard.map(e=>{
  const name=labels[e.logicalKind]||labels[e.type],prefix='belly:'+encodeURIComponent(e.id)+':';
  const available=can&&e.container==='belly'&&e.owner===me&&allowedActions().some(i=>i.from.startsWith(prefix));
  const b=el('button',name+' · '+e.origin+' · '+e.turnsLeft+' t'+(available?' · Choisir la proie':''),'duel-offboard-trigger');
  b.type='button';b.dataset.offboardId=e.id;
  if(available){b.dataset.selectable='true';b.setAttribute('aria-pressed',String(storedSource===prefix));b.onclick=()=>{
   if(!canAct()||!allowedActions().some(i=>i.from.startsWith(prefix)))return;
   storedSource=prefix;source=null;chosen=null;promotionChoice=null;renderMatch();
   const first=allowedActions().find(i=>i.from.startsWith(prefix));focusBoardSquare(launchSquare(first?.from));
  };}
  const icon=privateArtImage(pieceArt(e.logicalKind),'stored-art piece-art-'+e.color+(isOrthodoxPiece(e.logicalKind)?' orthodox-art':''));if(icon)b.prepend(icon);
  duelInfoBind(b,name,['Origine : '+e.origin.toUpperCase(),'Retour : '+e.turnsLeft+' t',e.color?'Camp '+names[e.color]:null]);
  return b;
 }));
}
const decreeName={fortune:'Fortune',silk:'Soie',aegis:'Égide'},challengeName={pawn:'Finir un coup classique de pion dans la moitié adverse',minor:'Capture par Cavalier/Fou',center:'Non-pion au centre (D4/E4/D5/E5)',check:'Donner échec'};
const committedDice=e=>Array.isArray(e?.dice)&&e.dice.length===3?e.dice.join(' / '):'';
const committedRollText=e=>(committedDice(e)?' · Dés '+committedDice(e):'')+(decreeName[e?.decree]?' · Décret '+decreeName[e.decree]:'');
function renderPlayer(id,c){const p=state.game.players[c],target=$(id);target.classList.toggle('active',state.status==='playing'&&state.turn===c);target.style.setProperty('--frame',meta[p.frame]?.color||'#e5c283');target.replaceChildren(el('strong',frameName(p.frame)+' · '+names[c]),el('span','Tour '+p.turn+(state.status==='playing'&&state.turn===c?' · En cours':'')));for(const w of p.resources||[]){const string=w.kind==='segments'?`${w.label} ${w.current}/${w.max}`:w.kind==='queue'?`${w.label} ${(w.tokens||[]).join(' · ')}`:`${w.label} ${w.value}`;const resource=el('small',string,'private-resource');if(w.kind==='pill'&&w.label==='Flammes')resource.dataset.vfxResource='flames';const icon=privateArtImage(resourceArt(w.label),'resource-art');if(icon)resource.prepend(icon);target.append(resource);}
 if(p.frame==='koumei'){const last=[...state.game.log].reverse().find(e=>e.seat===c&&committedDice(e));const lines=[];if(last)lines.push('Dés '+committedDice(last));if(p.challenge&&challengeName[p.challenge.id])lines.push('Défi : '+challengeName[p.challenge.id]+' ('+p.challenge.turnsLeft+' t)');lines.push('Décrets : '+((p.decrees||[]).map(d=>decreeName[d]).filter(Boolean).join(' · ')||'—'));target.append(el('small',lines.join(' · '),'private-resource'));}
}
// Display-only labels. Keep opaque server intent values untouched; for a previous action use only the already projected before delta.
const coordLabel=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s)?s.toUpperCase():null;
const pairNames=Object.freeze({copy:['Source','Modèle','Arrivée'],summon:['Rappel','Première cible','Seconde cible'],whirl:['Source','Arrivée','Cible'],mercy:['Source','Cible','Arrivée'],frost:['Source','Arrivée','Cible'],creuset:['Source','Premier repère (direction)','Choix final'],chakra:['Source','Cible','Arrivée'],blood:['Sacrifice','Source','Arrivée'],hunt:['Source','Cible','Arrivée'],cut:['Source','Première case (direction)','Choix final']});
function compositeIntent(i){
 const m=i?.kind==='spell'&&typeof i.from==='string'&&/^([a-z]+):([a-h][1-8]):([a-h][1-8])$/.exec(i.from);
 return m&&Object.hasOwn(pairNames,m[1])&&coordLabel(i.to)?{prefix:m[1],steps:[m[2],m[3],i.to],names:pairNames[m[1]]}:null;
}
// Partial choices reuse source (first square, then exact opaque from); all resets already clear it.
function compositeStage(actions=allowedActions()){
 if(!ability||!actions.length||!compositeIntent(actions[0]))return null;
 const rows=actions.map(intent=>({intent,parts:compositeIntent(intent)}));
 if(rows.some(r=>!r.parts)||rows.some(r=>r.parts.prefix!==rows[0].parts.prefix))return null;
 const prefix=rows[0].parts.prefix,names=rows[0].parts.names;
 const first=rows.filter(r=>r.parts.steps[0]===source),second=rows.filter(r=>r.intent.from===source);
 const index=second.length?2:first.length?1:0,options=index===2?second:index===1?first:rows;
 const selected=index?options[0].parts.steps.slice(0,index):[];
 const choice=currentChoice();if(choice&&index===2&&options.some(r=>r.intent===choice))selected.push(choice.to);
 return {prefix,names,index,rows,options,selected,squares:[...new Set(options.map(r=>r.parts.steps[index]))]};
}
function chooseCompositeSquare(s,stage){
 const choices=stage.options.filter(r=>r.parts.steps[stage.index]===s);
 if(!choices.length){selectSource(stage.rows.some(r=>r.parts.steps[0]===s)?s:null);focusBoardSquare(s);return;}
 chosen=null;promotionChoice=null;storedSource=null;
 if(stage.index===0)source=s;
 else if(stage.index===1){source=choices[0].intent.from;
  // These explicit tuple shapes encode a recall without link or an arrival without a second victim.
  const steps=choices[0].parts.steps;const noExtra=steps[1]===steps[2]&&(['frost','whirl'].includes(stage.prefix)||stage.prefix==='summon'&&steps[0]===steps[1]);if(choices.length===1&&noExtra)chosen=JSON.stringify(choices[0].intent);
 }else if(choices.length===1)chosen=JSON.stringify(choices[0].intent);
 renderMatch();if(chosen)$('submitIntent').focus?.();else focusBoardSquare(s);
}
function compositeHint(stage){
 const {prefix,index,names,selected}=stage;
 let step=names[index];
 if(prefix==='summon'&&index===1)step='Première cible du lien (ou reclique la case de rappel pour un rappel seul)';
 if(['cut','creuset'].includes(prefix)&&index===2)step='Choix final surligné (victime ou validation proposée)';
 return actionName(ability)+' · '+(selected.length?'Sélection : '+selected.map(coordLabel).join(' → ')+' · ':'')+'Étape '+(index+1)+'/3 : '+step+'. Choisis une case surlignée, puis confirme. Liste alternative disponible.';
}
function compositeLabel(i){const c=compositeIntent(i);if(!c)return null;const [a,b,t]=c.steps.map(coordLabel);
 if(c.prefix==='summon'&&a===b&&b===t)return 'Rappel seul en '+a;
 const head=c.names[0]+' '+a+' · '+c.names[1]+' '+b;
 if(['frost','whirl'].includes(c.prefix)&&b===t)return head+' · Sans cible supplémentaire';
 return head+' · '+(['cut','creuset'].includes(c.prefix)&&b!==t?'Victime':c.names[2])+' '+t;
}
function intentAnchorLabel(anchor,{grave,offboard},target=false){
 const square=coordLabel(anchor);if(square)return square;
 if(anchor==='global')return 'Action globale';
 if(typeof anchor!=='string')return target?'Cible non identifiée':'Source non identifiée';
 if(anchor.startsWith('mode:'))return modeLabel(anchor);
 if(anchor.startsWith('grave:'))return graveLabel(anchor,grave);
 if(anchor.startsWith('belly:')){
  const launcher=coordLabel(/^belly:.+:([a-h][1-8])$/.exec(anchor)?.[1]),entry=launcher&&offboard.find(e=>e.container==='belly'&&anchor==='belly:'+encodeURIComponent(e.id)+':'+launcher.toLowerCase());
  const name=entry?(labels[entry.logicalKind]||labels[entry.type]||'Pièce'):null,origin=entry&&coordLabel(entry.origin);
  return 'Proie '+(name||'non identifiée')+(entry?.color&&names[entry.color]?' ('+names[entry.color]+')':'')+(origin?' · origine '+origin:'')+(launcher?' · lanceur '+launcher:'');
 }
 const pair=/^([a-z]+):([a-h][1-8]):([a-h][1-8])$/.exec(anchor),parts=pair&&Object.hasOwn(pairNames,pair[1])?pairNames[pair[1]]:null;
 if(parts)return parts[0]+' '+coordLabel(pair[2])+' · '+parts[1]+' '+coordLabel(pair[3]);
 return target?'Cible non identifiée':'Source non identifiée';
}
function displayIntent(i,event=null){
 if(i.kind==='move')return `${i.from} → ${i.to}${i.promotion?' · promotion '+(labels[i.promotion]||i.promotion):''}`;
 const context=event?{grave:event.changes?.players?.find(d=>d.before?.seat===event.seat)?.before?.grave||[],offboard:(event.changes?.offboard||[]).map(d=>d.before).filter(Boolean)}:{grave:state.game.players[session.seat].grave||[],offboard:state.game.offboard||[]};
 const composite=compositeLabel(i);if(composite)return actionName(i.spellId)+' · '+composite;
 const from=intentAnchorLabel(i.from,context),to=intentAnchorLabel(i.to,context,true);
 return actionName(i.spellId)+' · '+from+(i.from===i.to?'':(typeof i.from==='string'&&i.from.startsWith('belly:')?' · direction ':' → ')+to);
}
// Private journal stays independent of authoritative state and command selection.
// Bounded list (800 accepted actions per round), one cancellable hover read, small LRU.
let historyPreview=null,historyTimer=null,historyController=null,historySerial=0,journalController=null,journalKey=null,journalSeq=0,journalFailed=false,historyFocusSuppressed=false;
const journalRows=new Map(),historyCache=new Map();
const historyKey=()=>session&&state?session.code+':'+(state.round||1):null;
const historyRoute=tail=>route()+'/history/'+(state.round||1)+'/'+tail;
function historyLabel(seq,text){$('historyModeText').textContent='Après action '+seq+' · '+text;}
function clearHistoryPreview(rerender=true){
 const old=historyPreview;historyPreview=null;document.body.classList.remove('history-preview');historySerial++;clearTimeout(historyTimer);historyTimer=null;
 historyController?.abort();historyController=null;
 if(old)journalRows.get(old.seq)?.setAttribute('aria-pressed','false');
 $('historyMode').hidden=true;$('historyLive').hidden=false;$('historyBoard').hidden=true;$('historyBoard').replaceChildren();$('board').hidden=false;$('board').inert=false;
 if(old&&rerender&&state?.game){duelInfoClose();boardRenderKey=null;$('inspect').textContent='Sélectionne une case.';renderMatch();}
}
function resetJournal(){
 clearHistoryPreview(false);journalController?.abort();journalController=null;journalKey=null;journalSeq=0;journalFailed=false;
 journalRows.clear();historyCache.clear();$('eventLog').replaceChildren();$('journalStatus').textContent='';$('journalRetry').hidden=true;
}
function markHistoricalMove(button,s,p,moves){
 const departing=moves.filter(m=>m.from===s),arriving=moves.filter(m=>m.to===s);
 if(arriving.length)button.classList.add('history-destination');
 if(departing.length)button.classList.add('history-origin');
 const descriptions=[];
 for(const m of departing){
  const name=(labels[m.logicalKind]||labels[m.type]||'Pièce')+' · '+names[m.color];
  const ghost=el('span',p?m.to.toUpperCase():glyph[m.type]||'?','history-ghost '+m.color+(p?' history-origin-badge':''));
  ghost.setAttribute('aria-hidden','true');
  if(!p&&pieceArt(m.logicalKind)){ghost.classList.add('history-ghost-special');if(isOrthodoxPiece(m.logicalKind))ghost.classList.add('orthodox');appendPrivateArt(ghost,pieceArt(m.logicalKind),'unit-art',()=>ghost.classList.add('loaded'),()=>ghost.classList.remove('loaded'));}
  button.append(ghost);descriptions.push('Départ : '+name+' vers '+m.to.toUpperCase());
 }
 for(const m of arriving)descriptions.push('Arrivée depuis '+m.from.toUpperCase());
 if(descriptions.length)button.setAttribute('aria-label',button.getAttribute('aria-label')+' · '+descriptions.join(' · '));
}
function showHistoricalBoard(data){
 const bySq=new Map(data.board.map(p=>[p.square,p])),tiles=new Map(data.terrain.map(t=>[t.square,t]));
 const order=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(8-Math.floor(i/8)));if(session.seat==='b')order.reverse();
 const moves=data.moves||[];
 const squares=order.map(s=>{const p=bySq.get(s),b=buttonSquare(s,p,tiles.get(s),data.terrain.filter(t=>t.square===s),data.offboard.find(e=>e.container==='balloon'&&e.origin===s),data);markHistoricalMove(b,s,p,moves);return b;});
 $('historyBoard').replaceChildren(...squares);
 $('board').hidden=true;$('historyBoard').hidden=false;
 historyLabel(data.seq,'plateau historique · lecture seule. Arsenal et tour : état direct.');
}
async function fetchHistoricalBoard(seq,serial,key){
 if(!historyPreview||historySerial!==serial||historyKey()!==key)return;
 const memo=historyCache.get(seq);
 if(memo){historyCache.delete(seq);historyCache.set(seq,memo);showHistoricalBoard(memo);return;}
 const controller=new AbortController();historyController=controller;
 try{
  const result=await request(historyRoute(seq),undefined,true,controller.signal);
  if(controller.signal.aborted||historySerial!==serial||historyKey()!==key||!historyPreview)return;
  if(result.roomCode!==session.code||result.round!==(state.round||1)||result.seq!==seq||!Array.isArray(result.board)||!Array.isArray(result.terrain)||!Array.isArray(result.offboard)||(result.moves!==undefined&&!Array.isArray(result.moves)))throw Error('History response mismatch');
  historyCache.set(seq,result);if(historyCache.size>16)historyCache.delete(historyCache.keys().next().value);
  showHistoricalBoard(result);
 }catch(e){if(!controller.signal.aborted&&historySerial===serial&&historyKey()===key&&historyPreview)historyLabel(seq,'aperçu indisponible. Reviens au direct ou réessaie.');}
 finally{if(historyController===controller)historyController=null;}
}
function beginHistory(seq,mode){
 if(!session||!state?.game||busy||!journalRows.has(seq)||seq<1||seq>state.seq)return;
 if(historyPreview?.seq===seq){historyPreview.mode=mode;return;}
 clearHistoryPreview(false);const serial=++historySerial,key=historyKey();
 cancelPrivateUltimate();historyPreview={seq,mode};document.body.classList.add('history-preview');journalRows.get(seq)?.setAttribute('aria-pressed','true');
 $('historyMode').hidden=false;$('historyLive').hidden=true;
 // Keep the live board visible during debounce/fetch: never display an empty dark grid.
 // It is read-only while historyPreview is set (canAct/command already guard it).
 $('board').inert=true;$('board').getAnimations({subtree:true}).forEach(a=>a.cancel());
 $('board').querySelectorAll('.piece-impact,.piece-moving').forEach(b=>b.classList.remove('piece-impact','piece-moving'));
 historyLabel(seq,'chargement du plateau historique…');
 duelInfoClose();dismissTransmission();
 // Don't rebuild the journal or change its layout under a hovering pointer.
 for(const id of ['normal','intents','submitIntent','cancelPromotion','offerDraw','resign','yesResign','acceptDraw','rejectDraw','rematch','leaveMatch'])$(id).disabled=true;
 for(const id of ['powers','promotionChoices','specialSources','offboard'])$(id).querySelectorAll('button').forEach(b=>b.disabled=true);
 // A history pin disables the DOM outside renderArsenal. Force the next live
 // render to restore authoritative availability even if room/turn never changed.
 arsenalRenderKeys.delete($('powers'));
 historyTimer=setTimeout(()=>{historyTimer=null;void fetchHistoricalBoard(seq,serial,key);},mode==='hover'?150:0);
}
function journalCaptureText(entry){
 if(entry.intent.kind!=='move')return '';
 const captures=entry.captures??(entry.changes?.players||[]).flatMap(d=>{
  if(d.after?.seat===entry.seat)return [];const before=new Set((d.before?.grave||[]).map(p=>p.id));return (d.after?.grave||[]).filter(p=>!before.has(p.id)&&entry.changes?.pieces?.some(x=>x.before?.id===p.id&&x.before.square===entry.intent.to&&!x.after));
 });
 return captures.length?' · capture : '+captures.map(p=>(labels[p.special||p.type]||labels[p.type]||'Pièce')+' ('+names[p.color]+')').join(', '):'';
}
function journalRow(entry){
 const li=el('li');li.value=entry.seq;
 const label='#'+entry.seq+' · '+names[entry.seat]+' · '+displayIntent(entry.intent,entry)+journalCaptureText(entry)+(entry.visible?.bonus?' · bonus':'')+committedRollText(entry.visible);
 const b=el('button',label,'journal-action');b.type='button';b.dataset.historySeq=String(entry.seq);b.setAttribute('aria-pressed',String(historyPreview?.seq===entry.seq));
 b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&historyPreview?.mode!=='pin')beginHistory(entry.seq,'hover');});
 b.addEventListener('pointerleave',()=>{if(historyPreview?.seq===entry.seq&&historyPreview.mode==='hover')clearHistoryPreview();});
 b.addEventListener('focus',()=>{if(!historyFocusSuppressed&&b.matches(':focus-visible')&&historyPreview?.mode!=='pin')beginHistory(entry.seq,'focus');});
 b.addEventListener('blur',()=>{if(historyPreview?.seq===entry.seq&&historyPreview.mode==='focus')clearHistoryPreview();});
 b.onclick=()=>{if(historyPreview?.seq===entry.seq&&historyPreview.mode==='pin')clearHistoryPreview();else beginHistory(entry.seq,'pin');};
 li.append(b);journalRows.set(entry.seq,b);return li;
}
async function loadJournal(){
 if(!session||!state?.game||!online||journalController)return;
 const key=historyKey(),requestedSeq=state.seq,controller=new AbortController();journalController=controller;journalFailed=false;$('journalRetry').hidden=true;
 $('journalStatus').textContent='Chargement du journal…';
 try{
  const result=await request(historyRoute('list'),undefined,true,controller.signal);
  if(controller.signal.aborted||historyKey()!==key)return;
  if(result.roomCode!==session.code||result.round!==(state.round||1)||!Number.isInteger(result.seq)||result.seq<requestedSeq||result.seq>800||!Array.isArray(result.entries)||result.entries.length!==result.seq||result.entries.some((e,i)=>e.seq!==result.seq-i))throw Error('History list mismatch');
  if(historyPreview&&historyPreview.mode!=='pin')clearHistoryPreview(false);
  // The other seat may have moved after our last live poll. Render only actions
  // already known to the authoritative live UI, and catch up on its next update.
  const liveSeq=Math.min(result.seq,state.seq);
  journalRows.clear();$('eventLog').replaceChildren(...result.entries.filter(e=>e.seq<=liveSeq).map(journalRow));journalSeq=liveSeq;$('journalStatus').textContent='';
 }catch(e){if(!controller.signal.aborted&&historyKey()===key){journalFailed=true;$('journalStatus').textContent='Journal indisponible. La partie directe continue.';$('journalRetry').hidden=false;}}
 finally{if(journalController===controller){journalController=null;if(!journalFailed&&historyKey()===key)renderMatch();}}
}
function renderJournal(){
 const key=historyKey();
 if(key!==journalKey){resetJournal();journalKey=key;}
 if(journalSeq===state.seq)return;
 if(state.seq===journalSeq+1&&state.lastEvent?.seq===state.seq){
  $('eventLog').prepend(journalRow(state.lastEvent));journalSeq=state.seq;return;
 }
 if(!journalFailed&&!journalController&&online)void loadJournal();
}
function returnFromHistoryControl(){
 const row=journalRows.get(historyPreview?.seq);clearHistoryPreview();
 historyFocusSuppressed=true;try{row?.focus({preventScroll:true});}finally{historyFocusSuppressed=false;}
}
$('historyReturn').onclick=returnFromHistoryControl;
$('journalRetry').onclick=()=>void loadJournal();
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 if(historyPreview){e.preventDefault();returnFromHistoryControl();return;}
 if(!canAct()||!$('match').contains(e.target)||e.target.matches('input,select,textarea,[contenteditable=true]'))return;
 // Escape changes local selection only, never the canonical duel. A pending
 // promotion returns to the pawn; a power/coup selection returns to normal.
 if(promotionChoice){e.preventDefault();$('cancelPromotion').click();return;}
 if(!ability&&!source&&!chosen&&!storedSource)return;
 const boardFocus=$('board').contains(e.target)||$('specialSources').contains(e.target)||$('offboard').contains(e.target)||e.target===$('submitIntent');
 e.preventDefault();$('normal').click();if(boardFocus)focusBoardSquare(boardFocusSquare);
});
let boardRenderKey=null,previousBoard=null,lastTurnKey=null;
function dismissTransmission(){$('turnTransmission').hidden=true;}
function showTransmission(){if(historyPreview){dismissTransmission();return;}const key=state.roomCode+':'+state.turn+':'+state.game.players[state.turn].turn;if(state.status!=='playing'||state.turn!==session.seat){dismissTransmission();lastTurnKey=key;return;}if(lastTurnKey===key)return;lastTurnKey=key;$('turnTransmissionText').textContent=names[state.turn]+' · '+frameName(state.game.players[state.turn].frame);$('turnTransmission').style.setProperty('--frame',meta[state.game.players[state.turn].frame].color);$('turnTransmission').hidden=false;}
function renderBoard(g,me){
 const composite=compositeStage();const key=JSON.stringify([state.roomCode,state.round,state.seq,ability,source,storedSource,me,state.status,ability==='virulence'||composite?chosen:null]);if(key===boardRenderKey)return;boardRenderKey=key;
 const ultimate=pendingUltimate;cancelPrivateUltimate();
 const bySq=new Map(g.board.map(p=>[p.square,p])),tiles=new Map(g.terrain.map(t=>[t.square,t])),order=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(8-Math.floor(i/8)));if(me==='b')order.reverse();
 const focused=!historyPreview&&$('board').contains(document.activeElement)?document.activeElement?.dataset.square:null;const before=previousBoard;previousBoard={room:state.roomCode,seq:state.seq,positions:new Map(g.board.map(p=>[p.id,p.square]))};
 boardFocusSquare=focused||boardFocusSquare||(me==='w'?'a2':'h7');
 const rows=[];for(let rank=0;rank<8;rank++){
  const row=el('div','','live-board-row');row.setAttribute('role','row');
  for(const s of order.slice(rank*8,rank*8+8)){
   const cell=el('div','','live-board-cell');cell.setAttribute('role','gridcell');
   const button=buttonSquare(s,bySq.get(s),tiles.get(s),g.terrain.filter(t=>t.square===s),g.offboard.find(e=>e.container==='balloon'&&e.origin===s),null,composite);
   button.tabIndex=s===boardFocusSquare?0:-1;button.addEventListener('focus',()=>rememberBoardFocus(button));cell.append(button);row.append(cell);
  }rows.push(row);
 }
 $('board').replaceChildren(...rows);if(inspectedSquare)inspectSquare(inspectedSquare,bySq.get(inspectedSquare),tiles.get(inspectedSquare));if(focused)focusBoardSquare(focused);
 if(historyPreview||!before||before.room!==state.roomCode||state.seq!==before.seq+1||$('reducedFx').checked||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const squares=new Map(liveBoardButtons().map(b=>[b.dataset.square,b]));let specialized=false;if(ultimate&&motionForPrivateBoard()){if(ultimate.spellId==='tornado'){const t=ultimate.effects.find(e=>e.kind==='tornado');specialized=!!t&&privateTornadoMotion.play({...t,kind:'zephyr-tornado',seat:ultimate.seat});}else specialized=privateUltimateMotion.play(ultimate);}
 const fxIds=new Set(specialized?ultimate.effects.flatMap(e=>e.kind==='tornado'?e.transfers.map(t=>t.id):e.id?[e.id]:[]):[]);const moves=[];for(const [id,to] of previousBoard.positions){const from=before.positions.get(id);if(fxIds.has(id)||!from||from===to)continue;const a=squares.get(from),b=squares.get(to);if(!a||!b)continue;const r=a.getBoundingClientRect(),t=b.getBoundingClientRect();moves.push({b,dx:r.left-t.left,dy:r.top-t.top});}
 for(const {b,dx,dy} of moves){b.classList.add('piece-moving');const effect=b.querySelector('.piece').animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}],{duration:Math.min(300,170+Math.hypot(dx,dy)*.18),easing:'cubic-bezier(.2,.72,.26,1)'});effect.onfinish=effect.oncancel=()=>b.classList.remove('piece-moving');}
 for(const [id,sq] of before.positions)if(!fxIds.has(id)&&!previousBoard.positions.has(id))squares.get(sq)?.classList.add('piece-impact');
}
$('reducedFx').onchange=()=>{if($('reducedFx').checked){cancelPrivateUltimate();$('board').getAnimations({subtree:true}).forEach(a=>a.cancel());$('board').querySelectorAll('.piece-impact').forEach(e=>e.classList.remove('piece-impact'));}};
function spellState(vm,can,legal,extra){if(!vm)return extra?.bonus&&legal&&!extra.disabled?'Action bonus : ne consomme pas le tour':'Action supplémentaire';if(vm.lockedShop)return 'Kit verrouillé';if(vm.disabled)return 'Pouvoirs bloqués';if(vm.restraintBlocked)return 'Retenue requise';if(vm.bonus)return 'Action bonus : ne consomme pas le tour';if(vm.unlockWait)return 'Disponible dans '+vm.unlockWait+' tour'+(vm.unlockWait>1?'s':'')+' perso.';if(vm.wait)return 'CD '+vm.wait+' tour'+(vm.wait>1?'s':'')+' restant'+(vm.wait>1?'s':'');if(vm.free)return 'Sans charge · tour consommé · CD appliqué';if(!vm.remaining)return 'Épuisé';return can?(legal?'Prêt':'Aucune action autorisée'):'Charges prêtes · cibles à vérifier à son tour';}
function inspectSpell(sp,player,availability){inspectedSquare=null;const box=$('inspect');box.replaceChildren(el('strong',sp.name+' · '+frameName(player.frame)),el('p',sp.en||''),el('p',sp.desc||''),el('p',availability));}
// Read-only permanent card from the exact roster metadata already loaded.
// Kept outside the power list so it cannot become a spell or intent.
function renderPassiveCard(section,list,f,c){
 const desc=f.desc||'',label=desc.includes(':')?desc.split(':',1)[0].trim():'';
 const name=label&&label.toLowerCase()!=='passif'?label:'Passif de '+f.name;
 const title=name+(name==='Passif de '+f.name?'':' · '+f.name)+' ('+names[c]+')',status='Passif · Permanent · Lecture seule';
 let card=section.querySelector(':scope > .passive-card');
 if(!card){
  card=el('button','','passive-card');card.type='button';card.setAttribute('aria-expanded','false');
  const icon=el('span','i','passive-info');icon.setAttribute('aria-hidden','true');
  card.append(el('span','Passif · Permanent','passive-kicker'),el('strong','','passive-name'),icon);
  list.before(card);
 }
 if(card.querySelector('.passive-name').textContent!==name)card.querySelector('.passive-name').textContent=name;
 card.setAttribute('aria-label','Passif · Permanent '+title+' · Lecture seule');
 duelInfoBind(card,title,[desc,status],card);
 const inspect=()=>{inspectedSquare=null;$('inspect').replaceChildren(el('strong',title),el('p',status),el('p',desc));};
 card.onpointerenter=inspect;card.onfocus=inspect;
 card.onclick=()=>{inspect();duelInfoShow(card);};
}

const extraPowerDescriptions=Object.freeze({orbmove:'Choisis la case de l’orbe, puis une de ses huit cases voisines sans terrain : vide ou occupée par un pion ennemi. Action bonus.',anchorRecall:'Choisis la pièce ancrée puis sa case mémorisée libre. Action bonus.',willoRecall:'Choisis la pièce puis son repère libre. Action bonus.',thornstep:'Choisis la pièce attaquée puis une case voisine libre. Action bonus.'});
const arsenalRenderKeys=new WeakMap();
function renderArsenal(g,c,me,can){const local=c===me,player=g.players[c],f=meta[player.frame],list=$(local?'powers':'opponentPowers'),section=list.closest('section');section.style.setProperty('--frame',f.color);section.classList.toggle('camp-active',state.status==='playing'&&state.turn===c);$(local?'localArsenalName':'opponentArsenalName').textContent=f.name;renderPassiveCard(section,list,f,c);
 const spells=f.spells,extra=local?[...new Set(state.legal.filter(i=>i.kind==='spell'&&!spells.some(s=>s.id===i.spellId)).map(i=>i.spellId))]:[];
 const rows=[...spells,...extra.map(id=>({id,name:actionName(id),desc:extraPowerDescriptions[id]||'Action supplémentaire'}))].map(sp=>{
  const vm=player.spells.find(s=>s.id===sp.id),legal=local&&state.legal.some(i=>i.kind==='spell'&&i.spellId===sp.id),availability=spellState(vm,local&&can,legal,local?g.freeActions?.find(x=>x.id===sp.id):null);
  return {sp,disabled:local&&(!can||!legal),availability,remaining:vm?.remaining,maxCharges:vm?.maxCharges};
 });
 // Choosing a source/power updates only selection. Retain the actual buttons so
 // keyboard focus, tooltip anchors and pointer interactions survive unchanged data.
 const renderKey=JSON.stringify([player.frame,local,rows]);
 if(arsenalRenderKeys.get(list)!==renderKey){
  const focused=document.activeElement,wasFocused=list.contains(focused),focusCard=wasFocused?focused.closest('.duel-info-wrap')?.querySelector('.power-card'):null,focusId=focusCard?.dataset[local?'spell':'inspectSpell'],focusInfo=wasFocused&&focused.matches('.duel-info-trigger');
  arsenalRenderKeys.set(list,renderKey);
  list.replaceChildren(...rows.map(({sp,disabled,availability,remaining,maxCharges},index)=>{
   const b=el('button','','power-card');b.type='button';b.dataset[local?'spell':'inspectSpell']=sp.id;b.disabled=disabled;
   const text=el('span','','power-text');text.append(el('strong',sp.name),el('small',sp.en||''),el('span',sp.desc||'','details'));
   const count=el('small',remaining!==undefined?`${remaining}/${maxCharges} charge${maxCharges>1?'s':''} · ${availability}`:availability,'charges');if(sp.cd>0&&!availability.startsWith('CD '))count.append(document.createTextNode(' · CD '+sp.cd+' t (base)'));b.append(el('span',String(index+1).padStart(2,'0'),'power-number'),text,count);
   const inspect=()=>inspectSpell(sp,player,count.textContent);b.addEventListener('pointerenter',inspect);b.addEventListener('focus',inspect);b.onclick=local?()=>{dismissTransmission();ability=ability===sp.id?null:sp.id;source=null;chosen=null;storedSource=null;promotionChoice=null;renderMatch();}:inspect;
   return duelInfoCard(b,sp.name+' — '+f.name,[sp.en,sp.desc,count.textContent]);
  }));
  if(focusId){const replacement=[...list.querySelectorAll('.power-card')].find(b=>b.dataset[local?'spell':'inspectSpell']===focusId);const toFocus=focusInfo?replacement?.closest('.duel-info-wrap')?.querySelector('.duel-info-trigger'):replacement;if(toFocus&&!toFocus.disabled)toFocus.focus?.({preventScroll:true});}
 }
 if(local)for(const card of list.querySelectorAll('.power-card'))card.setAttribute('aria-pressed',String(ability===card.dataset.spell));
 const graves=g.players[c==='w'?'b':'w'].grave||[];const captured=$(c==='w'?'privateCaptureW':'privateCaptureB');captured.style.setProperty('--frame',f.color);const pieces=el('button','','capture-list duel-capture-trigger');pieces.type='button';if(!graves.length)pieces.textContent='—';else graves.forEach((p,i)=>{if(i)pieces.append(document.createTextNode(' '));const cap=el('span',glyph[p.type]||'◇','captured-piece'),key=pieceArt(p.special||p.type);if(key)appendPrivateArt(cap,key,'piece-art-'+(p.color|| (c==='w'?'b':'w')));pieces.append(cap);});pieces.setAttribute('aria-label',graves.length+' pièces capturées');duelInfoBind(pieces,'Pièces capturées',duelCaptureLines(graves,p=>labels[p.special||p.type]||labels[p.type]));captured.replaceChildren(el('small','Pièces capturées'),pieces);
}
function renderRematch(){
 const votes=state.status==='finished'?state.rematch:null,me=session.seat,op=me==='w'?'b':'w';
 $('rematchControls').hidden=!votes;
 $('leaveMatch').disabled=busy||!!historyPreview||!!votes?.[me];
 if(!votes)return;
 const status=votes[me]?'En attente de ton adversaire. Annule la demande pour quitter.':votes[op]?'Ton adversaire propose une revanche.':state.hostSeat?'Retour au même salon pour une nouvelle manche, uniquement si vous acceptez tous les deux.':'Rejouer avec les mêmes Warframes et camps, uniquement si vous acceptez tous les deux.';
 if($('rematchStatus').textContent!==status)$('rematchStatus').textContent=status;
 $('rematch').textContent=votes[me]?'Annuler ma demande':votes[op]?'Accepter la revanche':'Proposer une revanche';
 $('rematch').disabled=busy||!online||!!historyPreview;
}
function virulenceHint(){
 const intent=currentChoice();if(intent)return intent.from===intent.to?'Virulence : 1 pion retenu ('+intent.from.toUpperCase()+'). Confirme.':'Virulence : 2 pions retenus ('+intent.from.toUpperCase()+' et '+intent.to.toUpperCase()+'). Confirme.';
 const rule='Chaque pion doit avoir une case libre devant lui avant le pouvoir.';
 if(source){const targets=allowedActions().filter(i=>i.from===source),second=targets.some(i=>i.to!==source),single=targets.some(i=>i.to===source);return 'Virulence : '+(second?'choisis un deuxième pion surligné de la même colonne'+(single?' ou reclique le premier pour un seul.':'.'):'aucun deuxième pion légal'+(single?' ; reclique le premier pour un seul.':'.'))+' '+rule;}
 return 'Virulence : choisis un premier pion surligné. '+rule;
}
function guidedBonusHint(id,from){
 if(id==='orbmove')return from?'Choisis une case voisine de l’orbe, puis confirme.':'Choisis la case de l’orbe, puis une de ses cases voisines. Action bonus.';
 if(id==='anchorRecall')return from?'Choisis la case mémorisée libre, puis confirme.':'Rappel temporel : choisis la pièce ancrée, puis sa case mémorisée libre. Action bonus.';
 if(id==='willoRecall')return from?'Choisis la case du repère libre, puis confirme.':'Rappel du feu follet : choisis la pièce, puis son repère libre. Action bonus.';
 if(id==='thornstep')return from?'Choisis une case voisine libre, puis confirme.':'Pas d’épines : choisis la pièce attaquée, puis une case voisine libre. Action bonus.';
 if(id==='shadows')return from?'Choisis la case de retour, puis confirme.':'Ombres des morts : sélectionne le bouton « Rappeler » de la pièce imposée, puis sa case de retour.';
 return null;
}
function renderHint(can){
 const text=historyPreview?'Historique en lecture seule. Reviens au direct pour jouer.':state.status==='finished'?'Partie terminée.':!online?'Connexion interrompue : tes commandes sont suspendues. Ton siège est conservé.':busy?'Action transmise à l’arbitre.':!can?'Tour adverse : tu peux inspecter les pièces et les pouvoirs.':promotionChoice?'Choisis la pièce de promotion. Ce choix valide le coup.':ability==='virulence'?virulenceHint():currentChoice()?'Prêt à confirmer : '+displayIntent(currentChoice())+'. Vérifie le choix puis confirme.':compositeStage()?compositeHint(compositeStage()):storedSource&&!source?'Choisis la pièce alliée qui lance la proie.':singleSquarePower()?'Pouvoir sélectionné : '+actionName(ability)+'. Choisis une cible surlignée, puis confirme.':ability?'Pouvoir sélectionné : '+actionName(ability)+'. Choisis la source et la cible, puis confirme. Si aucune source n’est surlignée, utilise la liste alternative.':'Choisis une pièce puis une case. Un coup classique est joué au clic sur la destination.';
 const guidance=can&&!historyPreview&&!busy&&online&&!promotionChoice&&!currentChoice()?guidedBonusHint(ability,source):null;
 const displayed=guidance||text;if($('hint').textContent!==displayed)$('hint').textContent=displayed;
}
function renderMatch(){
 const g=state.game,me=session.seat,op=me==='w'?'b':'w',can=canAct();document.body.dataset.localSeat=me;
 const nowLocal=$('arsenal'+me.toUpperCase()),nowOpp=$('arsenal'+op.toUpperCase());if($('actions').parentElement!==nowLocal){nowLocal.append($('actions'));nowOpp.append($('opponentArsenal'));}
 $('matchTitle').textContent=frameName(g.players.w.frame)+' / '+frameName(g.players.b.frame)+(state.round>1?' · Manche '+state.round:'');$('counter').textContent='Action '+state.seq+' · '+(state.status==='playing'?(state.turn===me?'Ton tour':'Tour adverse')+' ('+names[state.turn]+')'+(state.check?' · Échec !':''):'Terminé');renderPlayer('localPlayer',me);renderPlayer('opponent',op);renderBoard(g,me);showTransmission();renderArsenal(g,'w',me,can);renderArsenal(g,'b',me,can);
 $('normal').disabled=!can;$('normal').setAttribute('aria-pressed',String(!ability));$('normal').onclick=()=>{dismissTransmission();ability=null;source=null;chosen=null;storedSource=null;promotionChoice=null;renderMatch();};renderPromotionChoices(can);renderSpecialSources(g,me,can);const all=allowedActions();const options=compositeStage(all)?all:source?all.filter(i=>i.from===source):storedSource?all.filter(i=>i.from.startsWith(storedSource)):all;$('intents').replaceChildren(new Option('Sélectionner une intention',''),...options.map(i=>new Option(displayIntent(i),JSON.stringify(i))));$('intents').value=chosen||'';$('intents').disabled=!can;$('submitIntent').disabled=!can||!currentChoice();renderHint(can);
 $('lastEvent').textContent=state.lastEvent?names[state.lastEvent.seat]+' : '+displayIntent(state.lastEvent.intent,state.lastEvent)+committedRollText(state.lastEvent.visible):'Aucun coup joué.';renderJournal();renderOffboard(g,me,can);$('offerDraw').disabled=state.status!=='playing'||busy||!online||!!historyPreview||!!state.drawOffer;$('offerDraw').textContent=state.drawOffer===me&&state.status==='playing'?'Nulle proposée · en attente':'Proposer la nulle';for(const id of ['acceptDraw','rejectDraw','yesResign'])$(id).disabled=state.status!=='playing'||busy||!online||!!historyPreview;$('resign').disabled=state.status!=='playing'||busy||!online||!!historyPreview;$('drawChoices').hidden=!state.drawOffer||state.drawOffer===me||state.status!=='playing';$('result').textContent=state.result?`${state.result.type==='win'?names[state.result.winner]+' victorieux':'Partie nulle'} · ${state.result.reason}`:'';$('leaveMatch').hidden=state.status!=='finished';renderRematch();
}
function submit(i){if(i&&canAct()&&allowedActions().some(a=>JSON.stringify(a)===JSON.stringify(i)))command('SUBMIT_ACTION',{expectedSeq:state.seq,intent:i});}
if(document.body.dataset?.unrankedLab!==undefined){
 $('duelEntryForms').hidden=true;
 $('unrankedEntry').hidden=false;
 $('returnToGame').href='/lab/unranked/';
 $('returnToGame').textContent='Retour à la file locale';
}
$('createForm').onsubmit=e=>{e.preventDefault();enter(true);};$('joinForm').onsubmit=e=>{e.preventDefault();const valid=gameCode.test($('code').value.trim().toUpperCase());$('code').setAttribute('aria-invalid',String(!valid));if(valid)enter(false);};$('code').oninvalid=()=>$('code').setAttribute('aria-invalid','true');$('code').oninput=()=>$('code').setAttribute('aria-invalid',String(!$('code').validity.valid&&$('code').matches(':user-invalid')));
$('clockPreset').onchange=()=>command('SET_CLOCK',{preset:$('clockPreset').value});$('swapSide').onclick=()=>command('SET_SIDE',{color:session.seat==='w'?'b':'w'});$('frame').onchange=()=>command('SELECT_FRAME',{frame:$('frame').value});$('ready').onclick=()=>command('SET_READY',{ready:!state.seats[session.seat].ready});$('leaveLobby').onclick=()=>{if(!busy&&confirm('Quitter ce salon et oublier ta place sur ce navigateur ? Tu ne pourras plus reprendre ce siège.'))forget();};$('leaveMatch').onclick=()=>{if(!busy)forget();};
$('rematch').onclick=()=>{if(state?.status==='finished'&&state.rematch)command('SET_REMATCH',{accept:!state.rematch[session.seat]});};
let copyTimer;async function copy(){clearTimeout(copyTimer);try{await navigator.clipboard.writeText($('invite').value);$('copyStatus').textContent='Lien copié.';}catch{$('invite').select();$('copyStatus').textContent='Copie manuelle : sélection prête.';}copyTimer=setTimeout(()=>$('copyStatus').textContent='',3000);}if('CommandEvent' in window)document.addEventListener('command',e=>{if(e.command==='--copy'&&e.target===$('invite'))copy();},true);else $('copy').onclick=copy;
$('intents').onchange=()=>{if(!canAct()){$('intents').value=chosen||'';return;}promotionChoice=null;$('promotionPanel').hidden=true;chosen=$('intents').value||null;if(compositeStage()){const choice=currentChoice();source=choice?.from??null;renderBoard(state.game,session.seat);}else if(ability==='virulence')renderBoard(state.game,session.seat);$('submitIntent').disabled=!canAct()||!currentChoice();renderHint(canAct());};$('submitIntent').onclick=()=>submit(currentChoice());$('offerDraw').onclick=()=>command('OFFER_DRAW');$('acceptDraw').onclick=()=>command('RESPOND_DRAW',{accept:true});$('rejectDraw').onclick=()=>command('RESPOND_DRAW',{accept:false});$('resign').onclick=()=>$('resignConfirm').hidden=false;$('noResign').onclick=()=>$('resignConfirm').hidden=true;$('yesResign').onclick=()=>command('RESIGN');
$('spectatorShortcut').onclick=()=>{const details=$('spectatorConsent');if(details.hidden)return;details.open=true;details.scrollIntoView?.({block:'nearest'});$('spectatorSummary').focus?.({preventScroll:true});};
$('spectatorToggle').onclick=()=>{if(state?.spectator)void command('SET_SPECTATOR',{accept:!state.spectator[session.seat]});};
$('spectatorCopy').onclick=async()=>{if(!state?.spectator?.token)return;try{await navigator.clipboard.writeText($('spectatorLink').value);$('spectatorCopyStatus').textContent='Lien spectateur copié.';}catch{$('spectatorLink').select();$('spectatorCopyStatus').textContent='Sélection prête pour une copie manuelle.';}};
let spectatorTimer=null,spectatorBusy=false,spectatorClosed=false,spectatorVersion=-1,spectatorAccepted=null,spectatorLastAt=0,spectatorRetryAt=0,spectatorErrorStreak=0;
function scheduleSpectator(){clearTimeout(spectatorTimer);spectatorTimer=null;if(modeTransition||spectatorClosed||spectatorBusy)return;const nextAt=Math.max(spectatorLastAt+(isHidden()?20000:5000),spectatorRetryAt);spectatorTimer=setTimeout(pollSpectator,Math.max(100,nextAt-Date.now()));}
function spectatorBoard(view){
 const board=$('spectatorBoard'),g=view.game;
 if(!g){board.replaceChildren();board.hidden=true;return;}
 const squares=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(8-Math.floor(i/8)));
 const bySquare=new Map(g.board.map(p=>[p.square,p]));
 const children=squares.map(s=>{
  const p=bySquare.get(s),terrains=g.terrain.filter(t=>t.square===s),balloon=g.offboard.find(e=>e.container==='balloon'&&e.origin===s);
  const cell=el('div','','square');cell.dataset.square=s;
  cell.classList.toggle('dark',(s.charCodeAt(0)-97+Number(s[1]))%2===1);
  cell.classList.toggle('occupied',!!p);cell.classList.toggle('last',g.last?.from===s||g.last?.to===s);cell.classList.toggle('check',!!(view.check&&p?.type==='k'&&p.color===view.turn));
  const name=p?(labels[p.logicalKind]||labels[p.type]||'Pièce')+' · '+names[p.color]:'Vide';
  cell.setAttribute('role','img');cell.setAttribute('aria-label',s+' · '+name+[...terrains,...(p?.statuses||[])].map(t=>' · '+t.label).join(''));
  const piece=el('span',p?(glyph[p.type]||'◇'):'','piece '+(p?.color||''));piece.setAttribute('aria-hidden','true');
  if(p&&pieceArt(p.logicalKind)){piece.classList.add('piece-art');piece.classList.add(isOrthodoxPiece(p.logicalKind)?'orthodox':'special');appendPrivateArt(piece,pieceArt(p.logicalKind),'unit-art',()=>piece.classList.add('loaded'),()=>piece.classList.remove('loaded'));}
  cell.append(piece);decoratePrivateEffects(cell,p,terrains,balloon);
  if(s[0]==='a')cell.append(el('span',s[1],'coord rank'));if(s[1]==='1')cell.append(el('span',s[0],'coord file'));
  if(terrains.length){cell.dataset.terrain=terrains[0].kind;cell.append(el('span',terrains.map(t=>t.icon+(t.turns??'')).join(' '),'terrain'));}
  if(balloon&&!terrains.length)cell.append(el('span','◇ '+balloon.turnsLeft,'terrain'));
  if(p?.statuses.length)cell.append(el('span',p.statuses.slice(0,2).map(t=>t.icon+(t.count??t.turns??'')).join(' '),'badge'));
  return cell;
 });
 board.replaceChildren(...children);board.hidden=false;
}
function spectatorStatus(text){const node=$('spectatorStatus');if(node.textContent!==text)node.textContent=text;}
// Validate the full spectator rendering contract before touching the board,
// clocks, labels or accepted version. The previously accepted projection
// remains visibly stale on a malformed sample and may recover at the same
// incoming version.
function assertSpectatorView(v){
 const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x),natural=x=>Number.isSafeInteger(x)&&x>=0;
 const square=x=>typeof x==='string'&&/^[a-h][1-8]$/.test(x),str=x=>typeof x==='string'&&x.length<=2048,nullableStr=x=>x==null||str(x),nullableCount=x=>x==null||Number.isFinite(x);
 const invalid=()=>{throw new HttpError(502,'PROXY_RESPONSE');};
 const seat=x=>x===null||record(x)&&nullableStr(x.frame)&&typeof x.ready==='boolean';
 if(!record(v)||v.roomCode!==invite||v.version!==1||!natural(v.roomVersion)||!natural(v.round)||v.round<1||!['lobby','playing','finished'].includes(v.status)||!record(v.seats)||!seats.every(c=>seat(v.seats[c]))||!Object.hasOwn(v,'clockPreset')||!Object.hasOwn(v,'clock')||!['unlimited','5+3','15+10'].includes(v.clockPreset)||!validClock(v.clock,v.clockPreset,v.turn,v.status))invalid();
 if(v.status==='lobby'){if(v.game!==null||v.turn!==null||v.result!=null)invalid();return;}
 if(!seats.includes(v.turn)||typeof v.check!=='boolean'||seats.some(c=>v.seats[c]===null||!str(v.seats[c].frame)))invalid();
 if(v.status==='finished'){if(!record(v.result)||!['win','draw'].includes(v.result.type)||!nullableStr(v.result.reason)||v.result.type==='win'&&!seats.includes(v.result.winner))invalid();}
 else if(v.result!=null)invalid();
 const g=v.game;
 if(!record(g)||!natural(g.version)||!str(g.engineVersion)||!natural(g.seq)||g.seq>800||!natural(g.ply)||g.toMove!==v.turn||!str(g.fen)||!record(g.players)||!seats.every(c=>record(g.players[c])&&g.players[c].frame===v.seats[c].frame&&natural(g.players[c].turn)&&['spells','resources','grave'].every(k=>Array.isArray(g.players[c][k]))&&g.players[c].spells.length<=3&&g.players[c].resources.length<=32&&g.players[c].grave.length<=4096)||!['board','terrain','offboard','log'].every(k=>Array.isArray(g[k])))invalid();
 const effect=x=>record(x)&&str(x.kind)&&str(x.icon)&&str(x.label)&&nullableCount(x.turns)&&nullableCount(x.count)&&nullableStr(x.rule);
 const piece=x=>record(x)&&str(x.type)&&seats.includes(x.color)&&str(x.logicalKind);
 if(g.board.length>64||!g.board.every(p=>piece(p)&&square(p.square)&&Array.isArray(p.statuses)&&p.statuses.length<=64&&p.statuses.every(effect))||new Set(g.board.map(p=>p.square)).size!==g.board.length)invalid();
 if(g.terrain.length>128||!g.terrain.every(t=>effect(t)&&square(t.square)&&str(t.terrainKind)&&nullableStr(t.mode))||g.offboard.length>4||!g.offboard.every(p=>piece(p)&&square(p.origin)&&str(p.container)&&seats.includes(p.owner)&&natural(p.turnsLeft)))invalid();
 const tileCount=new Map();for(const t of g.terrain){const n=(tileCount.get(t.square)||0)+1;if(n>2)invalid();tileCount.set(t.square,n);}
 if(g.last!==null&&(!record(g.last)||!str(g.last.from)||!str(g.last.to)||!nullableStr(g.last.spellId)))invalid();
 if(g.log.length!==g.seq||!g.log.every((e,i)=>record(e)&&e.seq===i+1&&seats.includes(e.seat)&&['move','spell'].includes(e.kind)&&natural(e.ply)&&typeof e.bonus==='boolean'&&nullableStr(e.spellId)&&nullableStr(e.decree)&&(e.dice===undefined||Array.isArray(e.dice)&&e.dice.length===3&&e.dice.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=6))))invalid();
}
function assertSpectatorContinuity(v){
 const prev=spectatorAccepted;if(!prev)return;
 const invalid=()=>{throw new HttpError(502,'PROXY_RESPONSE');};
 if(v.round<prev.round)invalid();
 if(v.roomVersion===spectatorVersion&&(v.round!==prev.round||v.status!==prev.status||v.clockPreset!==prev.clockPreset||v.turn!==prev.turn||v.game?.seq!==prev.seq))invalid();
 // A host can change cadence while preparing a round; after readiness and
 // start it cannot disappear or change until a new round's lobby.
 if(v.round===prev.round&&prev.status!=='lobby'&&(v.clockPreset!==prev.clockPreset||v.status==='lobby'||prev.status==='finished'&&v.status!=='finished'))invalid();
}
async function pollSpectator(){
 if(modeTransition||spectatorClosed||spectatorBusy)return;spectatorBusy=true;spectatorLastAt=Date.now();
 try{
  const v=await request('/rooms/'+invite+'/spectate',undefined,spectatorSecret);
  if(modeTransition)return;
  assertSpectatorView(v);
  if(v.roomVersion<spectatorVersion)return;
  assertSpectatorContinuity(v);
  if(v.roomVersion!==spectatorVersion){spectatorBoard(v);spectatorVersion=v.roomVersion;}
  spectatorAccepted={round:v.round,status:v.status,clockPreset:v.clockPreset,turn:v.turn,seq:v.game?.seq};
  applyClockSample(v.clock);
  spectatorErrorStreak=0;spectatorRetryAt=0;
  $('connection').textContent='Spectateur connecté · lecture seule';
  $('spectatorFrames').textContent=frameName(v.seats.w?.frame)+' / '+frameName(v.seats.b?.frame);
  spectatorStatus(v.status==='lobby'?'En attente du début de la manche.':v.status==='finished'?(v.result?.type==='win'?names[v.result.winner]+' victorieux':'Partie nulle')+' · '+(v.result?.reason||''):'Manche '+v.round+' · Action '+v.game.seq+' · Tour '+names[v.turn]+(v.check?' · Échec !':''));
 }catch(e){
  if(e instanceof HttpError&&e.arbiter&&(e.status===401||e.status===404)){spectatorClosed=true;clearTimeout(spectatorTimer);spectatorTimer=null;spectatorBoard({game:null});applyClockSample(null);$('spectatorFrames').textContent='';$('connection').textContent='Spectateur déconnecté';spectatorStatus('Lien spectateur révoqué ou salon expiré. Demande un nouveau lien aux joueurs.');}
  else{spectatorErrorStreak++;const rateLimited=e instanceof HttpError&&e.status===429;const delay=Math.min(60000,(rateLimited?15000:5000)*2**Math.min(3,spectatorErrorStreak-1));spectatorRetryAt=Date.now()+Math.max(delay,e?.retryAfterMs??0);$('connection').textContent=rateLimited?'Spectateur : arbitre saturé':'Spectateur : connexion interrompue';spectatorStatus('Dernière position connue, reprise automatique.');}
 }finally{spectatorBusy=false;scheduleSpectator();}
}
async function startSpectator(){
 $('entry').hidden=$('lobby').hidden=$('match').hidden=$('spectatorConsent').hidden=$('opponentPresence').hidden=true;$('spectatorPanel').hidden=false;
 if(!gameCode.test(invite)||!tokenPattern.test(spectatorSecret)){spectatorStatus('Lien spectateur invalide.');$('connection').textContent='Spectateur déconnecté';return;}
 try{meta=await request('/roster',undefined,false);}catch{}
 await pollSpectator();
}
async function startOrSync(){
 if(modeTransition||spectatorMode||starting||busy||polling)return;
 starting=true;
 try{
  if(!rosterReady){
   lastSyncAttemptAt=Date.now();
   meta=await request('/roster',undefined,false);
   const koumei=meta.koumei?.newRoomAvailable===true;
   if($('allSafePreset'))$('allSafePreset').textContent=koumei?'Toutes les Warframes · 67':'Toutes sauf Koumei · 66';
   if($('koumeiNote'))$('koumeiNote').textContent=koumei?'Koumei : l’arbitre fixe le prochain lancer. Attendre ou tester une cible ne change pas les dés. Les cibles peuvent donner un indice ; seuls les dés joués sont affichés.':'Koumei n’est pas disponible pour les nouveaux duels privés.';
   rosterReady=true;noteSyncSuccess();message('');connectivity(true);render();
  }
  if(pending){
   if(Date.now()>=pending.until){
    storePending(null);noteSyncSuccess();message('Reprise expirée. Vérifie la salle avant de recommencer.');render();
   }else await enter(!pending.code);
  }else await sync();
 }catch(e){noteSyncError(e);connectivity(false);showError(e);}
 finally{starting=false;applyPollTimer();}
}
wasHidden=isHidden();
document?.addEventListener?.('visibilitychange',()=>{
 const hidden=isHidden();
 if(hidden){wasHidden=true;applyPollTimer();return;}
 const returned=wasHidden;
 wasHidden=false;
 if(returned)void triggerImmediateSync('visibility');
 else applyPollTimer();
});
window?.addEventListener?.('focus',()=>{void triggerImmediateSync('focus');});
window?.addEventListener?.('online',()=>{void triggerImmediateSync('online');});
window?.addEventListener?.('offline',()=>{connectivity(false);applyPollTimer();});
document?.addEventListener?.('visibilitychange',()=>{if(spectatorMode)scheduleSpectator();});
window?.addEventListener?.('hashchange',()=>{
 if(!spectatorMode&&!new URL(location.href).hash.startsWith('#spectator='))return;
 // A hash-only navigation must not leave the previous player controls live.
 // Suspend requests synchronously; the next document interprets the fragment
 // and never restores a seat in spectator mode.
 resetPrivateUltimate();modeTransition=true;clearInterval(pollTimer);pollTimer=null;clearTimeout(spectatorTimer);spectatorTimer=null;applyClockSample(null);
 for(const id of ['entry','lobby','match','spectatorConsent','spectatorPanel','spectatorShortcut'])$(id).hidden=true;
 location.reload();
});

if(spectatorMode)await startSpectator();
else{
 if(gameCode.test(invite))$('code').value=invite;
 pending=restorePending();
 const cached=restore();
 if(!pending&&cached&&(!invite||cached.code===invite))session=cached;
 render();await startOrSync();applyPollTimer();
}
