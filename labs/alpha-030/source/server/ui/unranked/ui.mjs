const $=id=>document.getElementById(id);
const queueKey='echiquier-unranked-lab-v1';
// The Conclave restores this seat on the same origin and in the same tab.
const duelKey='void-chess.private.session.v1';
const bearer=/^[A-Za-z0-9_-]{43}$/;
let token=null,pending=null,state={status:'idle'},busy=false;
try{
 const saved=JSON.parse(sessionStorage.getItem(queueKey));
 if(bearer.test(saved?.token)){token=saved.token;pending=saved.pending??null;}
}catch{}

function savedSeat(){
 try{
  const saved=JSON.parse(sessionStorage.getItem(duelKey));
  return !!(saved&&/^[A-F0-9]{16}$/.test(saved.code)&&['w','b'].includes(saved.seat)&&bearer.test(saved.token));
 }catch{return false;}
}

function persist(){
 try{
  if(token)sessionStorage.setItem(queueKey,JSON.stringify({token,pending}));
  else sessionStorage.removeItem(queueKey);
  return true;
 }catch{
  notice('Le stockage de session est indisponible. Autorise-le puis actualise.');
  return false;
 }
}

function notice(text=''){
 $('notice').hidden=!text;
 $('notice').textContent=text;
}

function render(){
 const hasSeat=savedSeat();
 const locked=busy||!!pending||hasSeat;
 const reserved=state.status==='reserved';
 $('join').disabled=locked||!token||state.status!=='idle';
 $('format').disabled=$('join').disabled;
 $('cancel').disabled=locked||!['queued','reserved'].includes(state.status);
 $('confirm').disabled=locked||!reserved||state.confirmed;
 $('enter').hidden=hasSeat||state.status!=='ready';
 $('enter').disabled=locked||!state.duel;
 $('retry').hidden=hasSeat||!pending;
 $('retry').disabled=busy||hasSeat;
 $('refresh').disabled=busy||hasSeat;
 $('resume').hidden=!hasSeat;
 const statuses={
  idle:'Hors file',
  queued:'En file · position '+state.position+' · '+state.format,
  reserved:(state.confirmed?'Réservation confirmée par toi':'Réservation à confirmer')+
   ' · partenaire '+(state.partnerConfirmed?'prêt':'en attente'),
  ready:'Salon local prêt · '+state.format
 };
 $('status').textContent=hasSeat?'Un siège est mémorisé dans cet onglet. Reprends le duel ou oublie le siège depuis son salon.':statuses[state.status];
}

async function request(op,body){
 const headers={};
 if(token)headers.authorization='Bearer '+token;
 if(body!==undefined)headers['content-type']='application/json';
 const response=await fetch('./'+op,{
  method:body===undefined?'GET':'POST',headers,body:JSON.stringify(body),
  cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)
 });
 const data=await response.json();
 if(!response.ok)throw Object.assign(Error(data.error),{status:response.status});
 return data;
}

function resetSession(){
 token=null;
 pending=null;
 state={status:'idle'};
 if(persist())notice('Session du laboratoire expirée. Actualise pour recommencer.');
}

async function refresh(){
 if(busy)return;
 if(savedSeat()){render();return;}
 busy=true;
 render();
 try{
  if(!token){
   token=(await request('session',{})).token;
   if(!persist()){token=null;return;}
  }
  state=await request('queue');
  if(!pending)notice();
 }catch(error){
  if(error.status===401)resetSession();
  else notice('Laboratoire indisponible. Actualise pour reprendre.');
 }finally{busy=false;render();}
}

async function send(){
 if(!pending||busy||savedSeat())return;
 busy=true;
 render();
 try{
  state=await request(pending.op,pending.body);
  pending=null;
  if(persist())notice();
 }catch(error){
  if(error.status===401)resetSession();
  else if(error.status&&error.status<500){
   pending=null;
   if(persist())notice('Action refusée · '+error.message);
   try{state=await request('queue');}catch{}
  }else{
   notice(error.message==='DUEL_UNAVAILABLE'
    ? 'Salon momentanément indisponible. Réessaie exactement la même action.'
    : 'Réponse incertaine. Réessaie exactement la même action.');
  }
 }finally{busy=false;render();}
}

function action(op,extra){
 if(busy||pending||!token||savedSeat())return;
 pending={op,body:{actionId:crypto.randomUUID(),...extra}};
 if(persist())void send();
 else pending=null;
}

function enter(){
 const duel=state.duel;
 if(!duel||!token||busy||pending||savedSeat()||!/^[A-F0-9]{16}$/.test(duel.roomCode)||!['w','b'].includes(duel.seat)||!bearer.test(duel.seatToken))return;
 try{
  // A retained page must not reissue a seat already handed to the Conclave.
  if(JSON.parse(sessionStorage.getItem(queueKey))?.token!==token)return location.reload();
  sessionStorage.setItem(duelKey,JSON.stringify({code:duel.roomCode,seat:duel.seat,token:duel.seatToken}));
  sessionStorage.removeItem(queueKey);
  token=null;
  state={status:'idle'};
 }catch{
  notice('Le stockage de session est indisponible. Autorise-le avant d’ouvrir le salon.');
  return;
 }
 location.assign('/');
}

$('queue-form').addEventListener('submit',event=>{
 event.preventDefault();
 action('join',{mode:'1v1',format:$('format').value});
});
$('cancel').addEventListener('click',()=>action('cancel',{ticketId:state.ticketId}));
$('confirm').addEventListener('click',()=>action('confirm',{pairId:state.pairId}));
$('enter').addEventListener('click',enter);
$('retry').addEventListener('click',()=>void send());
$('refresh').addEventListener('click',()=>void refresh());
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
void refresh();
setInterval(()=>{if(token)void refresh();},2000);
