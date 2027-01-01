const KEY='echiquier-du-neant.four.private.v1';
export const isLoopback=loc=>['127.0.0.1','localhost','[::1]'].includes(loc.hostname);
const validCode=s=>/^[A-F0-9]{16}$/.test(s);
const randomClaim=()=>btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const errors={STALE_STATE:'Le salon a changé. Vérifie le nouvel état avant de recommencer.',ROOM_FULL:'Salon complet.',NOT_LOBBY:'Le salon ne reçoit plus de joueurs.',UNAUTHENTICATED:'Ton siège est invalide.',ROOM_NOT_FOUND:'Salon expiré ou introuvable.',ROOM_CAPACITY:'Capacité de salons atteinte.',ACTION_ID_CONFLICT:'Conflit de commande.',CLAIM_RELEASED:'Cette ancienne place a été libérée. Rejoins le salon à nouveau.',LEAVE_LIMIT:'Limite de départs atteinte : l’hôte peut annuler le salon.'};
export function createFourNetwork({onSnapshot,onStatus,onState}){
 let saved=null,snapshot=null,busy=false,active=false,timer=null,generation=0,backoffUntil=0;
 try{const parsed=JSON.parse(sessionStorage.getItem(KEY));if(parsed?.admission||validCode(parsed?.roomCode)&&typeof parsed?.seatToken==='string')saved=parsed;}catch{}
 function persist(){try{if(saved)sessionStorage.setItem(KEY,JSON.stringify(saved));else sessionStorage.removeItem(KEY);}catch{onStatus('Le stockage de session est indisponible : garde cet onglet ouvert.');}}
 function view(){onState({saved:Boolean(saved),roomCode:saved?.roomCode||null,busy,pending:Boolean(saved?.admission||saved?.command),snapshot});}
 function notify(message){onStatus(message);view();}
 function accept(next){if(!next||next.roomCode!==saved?.roomCode||next.localSeat!==saved?.seat||!Number.isSafeInteger(next.roomVersion))throw Error('INVALID_SNAPSHOT');if(!snapshot||next.roomVersion>snapshot.roomVersion){snapshot=next;onSnapshot(next);}view();}
 async function request(path,body,token){
  const res=await fetch('/api/four'+path,{method:body===undefined?'GET':'POST',cache:'no-store',credentials:'omit',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(8000)});
  const data=await res.json();if(!res.ok){const e=Error(data.code||data.error||'HTTP_'+res.status);e.status=res.status;throw e;}return data;
 }
 function forget(){saved=null;snapshot=null;persist();view();}
 function pause(){active=false;generation++;clearInterval(timer);timer=null;}
 async function run(fn){
  if(busy||!active)return;busy=true;const g=generation;view();try{await fn(()=>active&&g===generation);}finally{busy=false;view();}
 }
 async function refresh(){if(!saved?.seatToken||Date.now()<backoffUntil)return;return run(async current=>{
  try{const next=await request('/rooms/'+saved.roomCode,undefined,saved.seatToken);if(!current())return;accept(next);notify(saved.command?'Commande incertaine : réessaie exactement la même.':'Arbitre connecté.');}
  catch(e){if(!current())return;if(e.status===401||e.status===404){forget();notify('Siège perdu ou salon expiré.');}else {if(e.status===429)backoffUntil=Date.now()+15000;notify(e.status===429?'Arbitre saturé. Nouvelle tentative au prochain contrôle.':'Arbitre local indisponible. Le siège reste conservé.');}}
 });}
 async function sendAdmission(){if(!saved?.admission)return;return run(async current=>{
  try{const {path,body}=saved.admission;const data=await request(path,body);if(!current())return;if(!validCode(data.roomCode)||typeof data.seatToken!=='string')throw Error('INVALID_ADMISSION');saved={roomCode:data.roomCode,seat:data.seat,seatToken:data.seatToken};persist();accept(data.state);notify('Siège réservé.');}
  catch(e){if(!current())return;if(e.status&&e.status<500&&e.status!==429){forget();notify(errors[e.message]||'Admission refusée.');}else notify('Admission incertaine. Réessaie sans créer un autre siège.');}
 });}
 function admit(path,body){if(saved||busy)return; saved={admission:{path,body:{...body,claim:randomClaim()}}};persist();return sendAdmission();}
 async function sendCommand(){if(!saved?.command)return;let stale=false;await run(async current=>{
  try{const next=await request('/rooms/'+saved.roomCode+'/commands',saved.command,saved.seatToken);if(!current())return;
   if(saved.command.type==='LEAVE_LOBBY'){if(next?.roomCode!==saved.roomCode||next.localSeat!==saved.seat||next.roomVersion!==saved.command.expectedVersion+1||next.status!=='lobby'||!Array.isArray(next.seats)||next.seats.find(s=>s.seat===saved.seat)?.occupied!==false)throw Error('INVALID_RELEASE');forget();notify('Siège libéré.');return;}
   delete saved.command;persist();accept(next);notify('Commande confirmée.');}
  catch(e){if(!current())return;if(e.status===401||e.status===404){forget();notify('Siège perdu ou salon expiré.');}else if(e.message==='LEAVE_LIMIT'||e.status&&e.status<500&&e.status!==429){delete saved.command;persist();stale=e.status===409;notify(errors[e.message]||'Commande refusée par l’arbitre.');}else notify('Commande incertaine. Réessaie exactement la même.');}
 });if(stale){await refresh();if(saved?.seatToken)notify(errors.STALE_STATE);}}
 function command(type,extra={}){if(!snapshot||saved?.command||busy)return;saved.command={type,actionId:crypto.randomUUID(),expectedVersion:snapshot.roomVersion,...extra};persist();return sendCommand();}
 function resume(){if(active)return;active=true;if(snapshot)onSnapshot(snapshot);view();if(saved?.seatToken)refresh();timer=setInterval(refresh,4000);}
 return {resume,pause,refresh,forget,capabilities:()=>request('/capabilities'),create:(mode,topology,ruleset='classic')=>admit('/rooms',{mode,topology,...(ruleset==='starters'?{ruleset}:{})}),join:code=>{if(validCode(code))return admit('/rooms/'+code+'/join',{});notify('Saisis un code de salon valide.');},command,retry:()=>saved?.admission?sendAdmission():sendCommand(),view};
}
