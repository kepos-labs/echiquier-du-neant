const $=id=>document.getElementById(id);const el=(tag,text='',cls='')=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};const gameCode=/^[A-F0-9]{16}$/;const tokenPattern=/^[A-Za-z0-9_-]{43}$/;const names={w:'Blancs',b:'Noirs'};const glyph={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};const labels={p:'Pion',n:'Cavalier',b:'Fou',r:'Tour',q:'Dame',k:'Roi',golem:'Golem',venari:'Venari',laika:'Laika',sentient:'Conculyste',merulina:'Méruline',seraph:'Séraphin',weaver:'Tisseuse',demon:'Démon',twin:'Jumeau',sirius:'Sirius',orion:'Orion',shadow:'Ombre',decoy:'Leurre',clone:'Clone',molt:'Mue',turret:'Tourelle',effigy:'Autoportrait',oversphere:'Oversphère',prism:'Prisme',mallet:'Maillet',mushroom_amanite:'Amanite',mushroom_dawn:'Bonnet de l’Aube'};const special=new Set(Object.keys(labels).filter(k=>!(k in glyph)));const seats=['w','b'];
let meta={},session=null,state=null,busy=false,polling=false,online=true,ability=null,source=null,chosen=null,inspectedSquare=null;const key='void-chess.private.session.v1';
function message(t){$('message').textContent=t;}
function connectivity(ok){const changed=online!==ok;online=ok;$('connection').textContent=ok?'Arbitre connecté':'Connexion perdue · reprise automatique';$('connection').classList.toggle('offline',!ok);if(changed)render();}
class HttpError extends Error{constructor(status,error){super(error);this.status=status;}}
async function request(path,body,auth=!!session){const res=await fetch(path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(auth&&session?{authorization:'Bearer '+session.token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)});const result=await res.json();if(!res.ok)throw new HttpError(res.status,result.error);return result;}
function saveSession(value){session=value;try{if(value)sessionStorage.setItem(key,JSON.stringify(value));else sessionStorage.removeItem(key);}catch{if(value)message('La sauvegarde de reconnexion est indisponible dans ce navigateur.');}}
function restore(){try{const s=JSON.parse(sessionStorage.getItem(key));if(s&&gameCode.test(s.code)&&tokenPattern.test(s.token)&&seats.includes(s.seat))return s;}catch{}return null;}
const route=()=>'/rooms/'+session.code;const frameName=id=>meta[id]?.name||id||'Non choisie';const actionName=id=>{for(const f of Object.values(meta)){const sp=f.spells.find(s=>s.id===id);if(sp)return sp.name;}return id;};
function forget(){boardRenderKey=null;previousBoard=null;lastTurnKey=null;saveSession(null);state=null;busy=false;ability=null;source=null;chosen=null;history.replaceState(null,'','/');render();}
function accept(next){if(!session||next.roomCode!==session.code||next.localSeat!==session.seat||state&&next.roomVersion<state.roomVersion)return;if(!state||next.roomVersion!==state.roomVersion){state=next;ability=null;source=null;chosen=null;$('resignConfirm').hidden=true;render();}}
const errors={ROOM_COMMAND_LIMIT:'Limite de commandes atteinte. Crée une nouvelle salle.',ROOM_FULL:'La salle est complète.',ROOM_NOT_FOUND:'Cette salle a expiré ou n’existe plus.',UNAUTHENTICATED:'Ce siège n’est plus disponible.',STALE_STATE:'La salle a changé, synchronisation en cours.',STALE_SEQUENCE:'Le dernier coup a déjà changé.',ILLEGAL_ACTION:'Cette action n’est pas légale.',NOT_YOUR_TURN:'Ce n’est pas ton tour.',FRAME_UNAVAILABLE:'Warframe indisponible dans ce roster.',RATE_LIMIT:'Trop de requêtes. Réessaie dans un instant.'};
function showError(e){message(errors[e.message]||'Action non appliquée : '+e.message);}
async function sync(force=false){if(!session||polling||busy&&!force)return;polling=true;try{const next=await request(route());connectivity(true);accept(next);}catch(e){if(e.status===401||e.status===404){showError(e);forget();}else{connectivity(false);if(force)showError(e);}}finally{polling=false;}}
const pendingKey=key+'.pending';
const currentInvite=()=>new URL(location.href).searchParams.get('room')?.toUpperCase()||'';
const invite=currentInvite();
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
 if(busy||!rosterReady||session)return;
 message('');
 if(!pending){
  const claim=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
    .replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
  storePending({claim,invite:currentInvite(),until:Date.now()+300000,code:create?null:$('code').value.trim().toUpperCase(),preset:$('preset').value});
 }
 const {code,claim,preset}=pending;
 busy=true;render();
 try{
  const reply=await request(code?'/rooms/'+code+'/join':'/rooms',code?{version:1,claim}:{version:1,claim,preset},false);
  message('');saveSession({code:reply.roomCode,seat:reply.seat,token:reply.seatToken});
  storePending(null);history.replaceState(null,'','/?room='+encodeURIComponent(reply.roomCode));
  state=null;connectivity(true);accept(reply.state);

 }catch(e){
  if(e instanceof HttpError&&e.status<500&&e.status!==429){storePending(null);showError(e);}
  else{connectivity(false);message('Attribution du siège en attente. Reprise automatique pendant cinq minutes.');}
 }finally{busy=false;render();}
}
async function command(type,payload={}){if(!session||!state||busy||!online)return;busy=true;render();message('');const body={version:1,actionId:crypto.randomUUID(),expectedVersion:state.roomVersion,type,...payload};try{let next;try{next=await request(route()+'/commands',body);}catch(e){if(e instanceof HttpError)throw e; // retry once with the ORIGINAL actionId, never generate a second request id
 next=await request(route()+'/commands',body);}connectivity(true);accept(next);}catch(e){showError(e);if(!(e instanceof HttpError))connectivity(false);await sync(true);}finally{busy=false;render();}}
function render(){const entered=!!state;document.body.classList.toggle('playing',entered&&state.status!=='lobby');$('entry').hidden=entered;$('lobby').hidden=!entered||state.status!=='lobby';$('match').hidden=!entered||state.status==='lobby';$('create').disabled=$('join').disabled=busy||!rosterReady||!!pending||!!session;if(!entered)return;if(state.status==='lobby')renderLobby();else renderMatch();}
const tierLabels=['Starters','Directes','Spécialistes','Asymétriques','Anomalies'];
function renderLobby(){
 $('roomCode').textContent=state.roomCode;$('localSeat').textContent=names[session.seat];$('invite').value=location.origin+'/?room='+state.roomCode;$('lobbyHint').textContent=state.seats.b?'Les deux places sont occupées. Choisissez puis confirmez.':'En attente de ton adversaire.';
 $('seats').replaceChildren(...seats.map(c=>{const seat=state.seats[c],card=el('section','','seat-archive');card.append(el('strong',names[c]),el('p',seat?frameName(seat.frame)+(seat.ready?' · Prêt':' · En préparation'):'Place libre'));const f=meta[seat?.frame];if(f){card.style.setProperty('--frame',f.color);card.append(el('p',f.sigil+'  '+f.role,'archive-role'),el('p',f.desc,'archive-passive'));for(const sp of f.spells){const detail=el('details','','archive-ability'),summary=el('summary',sp.name+' · '+sp.uses+' ch.'+(sp.unlock?' · T'+sp.unlock:'')+(sp.cd?' · CD '+sp.cd:''));detail.append(summary,el('p',sp.desc));card.append(detail);}}return card;}));
 const select=$('frame'),mine=state.seats[session.seat],groups=[];for(let i=1;i<=5;i++){const items=state.roster.filter(id=>meta[id]?.tier===i);if(!items.length)continue;const group=el('optgroup');group.label='Palier '+i+' · '+tierLabels[i-1];for(const id of items){const o=new Option(frameName(id)+' · '+meta[id].role,id);o.style.setProperty('--frame',meta[id].color);group.append(o);}groups.push(group);}select.replaceChildren(new Option('Choisir une Warframe',''),...groups);select.value=mine.frame||'';select.disabled=busy||!online;$('ready').textContent=mine.ready?'Annuler Prêt':'Prêt';$('ready').disabled=busy||!online||!mine.frame;
}
function allowedActions(){return (state?.legal||[]).filter(i=>ability?i.kind==='spell'&&i.spellId===ability:i.kind==='move');}
function currentChoice(){const all=allowedActions();return chosen!==null?all.find(i=>JSON.stringify(i)===chosen):null;}
function buttonSquare(s,p,terrain){const b=el('button','','square');b.type='button';b.dataset.square=s;const rank=Number(s[1]);b.classList.toggle('dark',(s.charCodeAt(0)-97+rank)%2===1);const actions=allowedActions();b.classList.toggle('source',!!ability&&actions.some(x=>x.from===s));b.classList.toggle('selected',source===s);b.classList.toggle('target',actions.some(x=>x.from===source&&x.to===s));const last=state.game.last;b.classList.toggle('last',last?.from===s||last?.to===s);b.classList.toggle('check',!!(state.check&&p?.type==='k'&&p.color===state.turn));const piece=el('span',p?(glyph[p.type]||'◇'):'','piece '+(p?.color||''));piece.setAttribute('aria-hidden','true');if(p&&special.has(p.logicalKind)){piece.classList.add('special');const img=el('img');img.alt='';img.draggable=false;img.addEventListener('load',()=>piece.classList.add('loaded'),{once:true});img.addEventListener('error',()=>img.remove(),{once:true});img.srcset='/art/unit/'+p.logicalKind+'-96.webp 1x, /art/unit/'+p.logicalKind+'-192.webp 2x';img.src='/art/unit/'+p.logicalKind+'-96.webp';piece.append(img);}b.append(piece);if(s[0]===(session.seat==='w'?'a':'h'))b.append(el('span',s[1],'coord rank'));if(s[1]===(session.seat==='w'?'1':'8'))b.append(el('span',s[0],'coord file'));if(terrain){b.dataset.terrain=terrain.kind;b.append(el('span',terrain.icon+(terrain.turns??''),'terrain'));}if(p?.statuses.length)b.append(el('span',p.statuses.slice(0,2).map(t=>t.icon+(t.count??t.turns??'')).join(' '),'badge'));const name=p?(labels[p.logicalKind]||labels[p.type]||'Pièce')+' · '+names[p.color]:'Vide';b.setAttribute('aria-label',`${s} · ${name}${terrain?' · '+terrain.label:''}${p?.statuses.length?' · '+p.statuses.map(x=>x.label).join(', '):''}`);b.onclick=()=>chooseSquare(s,p,terrain);b.onfocus=()=>inspectSquare(s,p,terrain);return b;}
function inspectSquare(s,p,t){inspectedSquare=s;const box=$('inspect');box.replaceChildren(el('strong',s.toUpperCase()+' · '+(p?(labels[p.logicalKind]||labels[p.type])+' · '+names[p.color]:'Case vide')));if(p?.geometry)box.append(el('p',p.geometry));for(const fx of p?.statuses||[])box.append(el('p',fx.label+(fx.turns!=null?' · '+fx.turns+' t':'')+' : '+(fx.rule||'')));if(t)box.append(el('p',t.label+' : '+t.rule));}
function chooseSquare(s,p,t){inspectSquare(s,p,t);if(state.turn===session.seat)dismissTransmission();if(busy||!online||state.turn!==session.seat||state.status!=='playing')return;const all=allowedActions();const options=all.filter(i=>i.from===source&&i.to===s);if(options.length===1){const intent=options[0];if(!ability)submit(intent);else{chosen=JSON.stringify(intent);renderMatch();}return;}if(options.length>1){chosen=JSON.stringify(options[0]);renderMatch();return;}if(all.some(i=>i.from===s)){source=s;chosen=null;renderMatch();}else{source=null;chosen=null;renderMatch();}}
function renderPlayer(id,c){const p=state.game.players[c],target=$(id);target.classList.toggle('active',state.turn===c);target.style.setProperty('--frame',meta[p.frame]?.color||'#e5c283');target.replaceChildren(el('strong',frameName(p.frame)+' · '+names[c]),el('span','Tour '+p.turn));for(const w of p.resources||[]){const string=w.kind==='segments'?`${w.label} ${w.current}/${w.max}`:w.kind==='queue'?`${w.label} ${(w.tokens||[]).join(' · ')}`:`${w.label} ${w.value}`;target.append(el('small',string));}}
const displayIntent=i=>i.kind==='move'?`${i.from} → ${i.to}${i.promotion?' · promotion '+(labels[i.promotion]||i.promotion):''}`:`${actionName(i.spellId)} · ${i.from} → ${i.to}`;
let boardRenderKey=null,previousBoard=null,lastTurnKey=null;
function dismissTransmission(){$('turnTransmission').hidden=true;}
function showTransmission(){const key=state.roomCode+':'+state.turn+':'+state.game.players[state.turn].turn;if(state.status!=='playing'||state.turn!==session.seat){dismissTransmission();lastTurnKey=key;return;}if(lastTurnKey===key)return;lastTurnKey=key;$('turnTransmissionText').textContent=names[state.turn]+' · '+frameName(state.game.players[state.turn].frame);$('turnTransmission').style.setProperty('--frame',meta[state.game.players[state.turn].frame].color);$('turnTransmission').hidden=false;}
function renderBoard(g,me){
 const key=JSON.stringify([state.roomCode,state.seq,ability,source,me,state.status]);if(key===boardRenderKey)return;boardRenderKey=key;
 const bySq=new Map(g.board.map(p=>[p.square,p])),tiles=new Map(g.terrain.map(t=>[t.square,t])),order=Array.from({length:64},(_,i)=>'abcdefgh'[i%8]+(8-Math.floor(i/8)));if(me==='b')order.reverse();
 const before=previousBoard;previousBoard={room:state.roomCode,seq:state.seq,positions:new Map(g.board.map(p=>[p.id,p.square]))};
 $('board').replaceChildren(...order.map(s=>buttonSquare(s,bySq.get(s),tiles.get(s))));if(inspectedSquare)inspectSquare(inspectedSquare,bySq.get(inspectedSquare),tiles.get(inspectedSquare));
 if(!before||before.room!==state.roomCode||state.seq!==before.seq+1||$('reducedFx').checked||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const squares=new Map([...$('board').children].map(b=>[b.dataset.square,b]));const moves=[];for(const [id,to] of previousBoard.positions){const from=before.positions.get(id);if(!from||from===to)continue;const a=squares.get(from),b=squares.get(to);if(!a||!b)continue;const r=a.getBoundingClientRect(),t=b.getBoundingClientRect();moves.push({b,dx:r.left-t.left,dy:r.top-t.top});}
 for(const {b,dx,dy} of moves){b.classList.add('piece-moving');const effect=b.querySelector('.piece').animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}],{duration:Math.min(300,170+Math.hypot(dx,dy)*.18),easing:'cubic-bezier(.2,.72,.26,1)'});effect.onfinish=effect.oncancel=()=>b.classList.remove('piece-moving');}
 for(const [id,sq] of before.positions)if(!previousBoard.positions.has(id))squares.get(sq)?.classList.add('piece-impact');
}
$('reducedFx').onchange=()=>{if($('reducedFx').checked){$('board').getAnimations({subtree:true}).forEach(a=>a.cancel());$('board').querySelectorAll('.piece-impact').forEach(e=>e.classList.remove('piece-impact'));}};
function spellState(vm,can,legal){if(!vm)return 'Action supplémentaire';if(vm.lockedShop)return 'Verrouillé';if(vm.disabled)return 'Silence';if(vm.restraintBlocked)return 'Retenue requise';if(vm.bonus||vm.free)return 'Action gratuite';if(vm.unlockWait)return 'Disponible T+'+vm.unlockWait;if(vm.wait)return 'CD '+vm.wait;if(!vm.remaining)return 'Épuisé';return can?(legal?'Prêt':'Sans cible'):'Prêt · selon cibles et prérequis';}
function inspectSpell(sp,player,vm){inspectedSquare=null;const box=$('inspect');box.replaceChildren(el('strong',sp.name+' · '+frameName(player.frame)),el('p',sp.en||''),el('p',sp.desc||''),el('p',spellState(vm,false,false)));}
function renderArsenal(g,c,me,can){const local=c===me,player=g.players[c],f=meta[player.frame],list=$(local?'powers':'opponentPowers'),section=list.closest('section');section.style.setProperty('--frame',f.color);section.classList.toggle('camp-active',state.status==='playing'&&state.turn===c);$(local?'localArsenalName':'opponentArsenalName').textContent=f.name;
 const spells=f.spells,extra=local?[...new Set(state.legal.filter(i=>i.kind==='spell'&&!spells.some(s=>s.id===i.spellId)).map(i=>i.spellId))]:[];list.replaceChildren(...[...spells,...extra.map(id=>({id,name:actionName(id),desc:'Action supplémentaire'}))].map((sp,index)=>{
 const vm=player.spells.find(s=>s.id===sp.id),b=el('button','','power-card');b.type='button';b.dataset[local?'spell':'inspectSpell']=sp.id;const legal=local&&state.legal.some(i=>i.kind==='spell'&&i.spellId===sp.id);b.disabled=local&&(!can||!legal);if(local)b.setAttribute('aria-pressed',String(ability===sp.id));const text=el('span','','power-text');text.append(el('strong',sp.name),el('small',sp.en||''),el('span',sp.desc||'','details'));const count=el('small',vm?`${vm.remaining}/${vm.maxCharges} charge${vm.maxCharges>1?'s':''} · ${spellState(vm,local&&can,legal)}`:spellState(vm,local&&can,legal),'charges');b.append(el('span',String(index+1).padStart(2,'0'),'power-number'),text,count);const inspect=()=>inspectSpell(sp,player,vm);b.addEventListener('pointerenter',inspect);b.addEventListener('focus',inspect);b.onclick=local?()=>{dismissTransmission();ability=ability===sp.id?null:sp.id;source=null;chosen=null;renderMatch();}:inspect;return b;}));
 const graves=g.players[c==='w'?'b':'w'].grave||[];const captured=$(c==='w'?'privateCaptureW':'privateCaptureB');captured.style.setProperty('--frame',f.color);const pieces=el('div','','capture-list');pieces.textContent=graves.map(p=>glyph[p.type]||'◇').join(' ')||'—';pieces.setAttribute('aria-label',graves.length+' pièces capturées');captured.replaceChildren(el('small','Pièces capturées'),pieces);
}
function renderMatch(){
 const g=state.game,me=session.seat,op=me==='w'?'b':'w',can=state.status==='playing'&&state.turn===me&&online&&!busy;document.body.dataset.localSeat=me;
 const nowLocal=$('arsenal'+me.toUpperCase()),nowOpp=$('arsenal'+op.toUpperCase());if($('actions').parentElement!==nowLocal){nowLocal.append($('actions'));nowOpp.append($('opponentArsenal'));}
 $('matchTitle').textContent=frameName(g.players.w.frame)+' / '+frameName(g.players.b.frame);$('counter').textContent='Action '+state.seq+' · '+(state.status==='playing'?names[state.turn]+(state.check?' · Échec !':''):'Terminé');renderPlayer('localPlayer',me);renderPlayer('opponent',op);renderBoard(g,me);showTransmission();renderArsenal(g,'w',me,can);renderArsenal(g,'b',me,can);
 $('normal').disabled=!can;$('normal').onclick=()=>{dismissTransmission();ability=null;source=null;chosen=null;renderMatch();};const all=allowedActions();const options=source?all.filter(i=>i.from===source):all;$('intents').replaceChildren(new Option('Sélectionner une intention',''),...options.map(i=>new Option(displayIntent(i),JSON.stringify(i))));$('intents').value=chosen||'';$('intents').disabled=!can;$('submitIntent').disabled=!can||!currentChoice();$('hint').textContent=!can?(state.status==='finished'?'Partie terminée.':busy?'Action transmise à l’arbitre.':'Tour adverse / synchronisation.'):(ability?'Choisis les cibles ou l’intention du pouvoir puis confirme.':'Choisis une pièce et une case, ou une intention dans la liste.');
 $('lastEvent').textContent=state.lastEvent?names[state.lastEvent.seat]+' : '+displayIntent(state.lastEvent.intent):'Aucun coup joué.';$('eventLog').replaceChildren(...g.log.slice(-12).map(e=>el('li',names[e.seat]+' · '+(e.kind==='spell'?actionName(e.spellId):'Coup classique')+(e.bonus?' · bonus':''))));$('offboardPanel').hidden=!g.offboard.length;$('offboard').replaceChildren(...g.offboard.map(e=>el('p',(labels[e.logicalKind]||labels[e.type])+' · '+e.origin+' · '+e.turnsLeft+' t')));$('offerDraw').disabled=state.status!=='playing'||busy||!online||!!state.drawOffer;$('resign').disabled=state.status!=='playing'||busy||!online;$('drawChoices').hidden=!state.drawOffer||state.drawOffer===me||state.status!=='playing';$('result').textContent=state.result?`${state.result.type==='win'?names[state.result.winner]+' victorieux':'Partie nulle'} · ${state.result.reason}`:'';$('leaveMatch').hidden=state.status!=='finished';
}
function submit(i){if(i)command('SUBMIT_ACTION',{expectedSeq:state.seq,intent:i});}
$('createForm').onsubmit=e=>{e.preventDefault();enter(true);};$('joinForm').onsubmit=e=>{e.preventDefault();const valid=gameCode.test($('code').value.trim().toUpperCase());$('code').setAttribute('aria-invalid',String(!valid));if(valid)enter(false);};$('code').oninvalid=()=>$('code').setAttribute('aria-invalid','true');$('code').oninput=()=>$('code').setAttribute('aria-invalid',String(!$('code').validity.valid&&$('code').matches(':user-invalid')));
$('frame').onchange=()=>command('SELECT_FRAME',{frame:$('frame').value});$('ready').onclick=()=>command('SET_READY',{ready:!state.seats[session.seat].ready});$('leaveLobby').onclick=()=>{if(confirm('Oublier le jeton de ce siège ? La place restera réservée jusqu’à expiration.'))forget();};$('leaveMatch').onclick=forget;
let copyTimer;async function copy(){clearTimeout(copyTimer);try{await navigator.clipboard.writeText($('invite').value);$('copyStatus').textContent='Lien copié.';}catch{$('invite').select();$('copyStatus').textContent='Copie manuelle : sélection prête.';}copyTimer=setTimeout(()=>$('copyStatus').textContent='',3000);}if('CommandEvent' in window)document.addEventListener('command',e=>{if(e.command==='--copy'&&e.target===$('invite'))copy();},true);else $('copy').onclick=copy;
$('intents').onchange=()=>{chosen=$('intents').value||null;$('submitIntent').disabled=!currentChoice()||busy;};$('submitIntent').onclick=()=>submit(currentChoice());$('offerDraw').onclick=()=>command('OFFER_DRAW');$('acceptDraw').onclick=()=>command('RESPOND_DRAW',{accept:true});$('rejectDraw').onclick=()=>command('RESPOND_DRAW',{accept:false});$('resign').onclick=()=>$('resignConfirm').hidden=false;$('noResign').onclick=()=>$('resignConfirm').hidden=true;$('yesResign').onclick=()=>command('RESIGN');
async function startOrSync(){
 if(starting||busy)return;
 starting=true;
 try{
  if(!rosterReady){
   meta=await request('/roster',undefined,false);
   rosterReady=true;message('');connectivity(true);render();
  }
  if(pending){
   if(Date.now()>=pending.until){
    storePending(null);message('Reprise expirée. Vérifie la salle avant de recommencer.');render();
   }else await enter(!pending.code);
  }else await sync();
 }catch(e){connectivity(false);showError(e);}
 finally{starting=false;}
}
if(gameCode.test(invite))$('code').value=invite;
pending=restorePending();
const cached=restore();
if(!pending&&cached&&(!invite||cached.code===invite))session=cached;
render();
await startOrSync();
setInterval(startOrSync,1250);
