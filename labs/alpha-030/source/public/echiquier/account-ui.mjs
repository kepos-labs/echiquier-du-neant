import {createAccountApi,AccountError} from './account-client.mjs?v=24.0.0';
import {renderAccountProgression,validateProgressionSnapshot} from './account-progression-ui.mjs?v=24.0.0';
const messages={
 ADMISSIONS_PAUSED:'La création de nouveaux comptes est temporairement fermée. Les comptes existants peuvent toujours se connecter ; les modes libres restent disponibles.',
 ACCOUNT_CAPACITY:'La capacité de comptes du serveur est atteinte. Utilise un compte existant ou les modes libres sans inscription.',
 ADMISSIONS_DAILY_LIMIT:'Le quota quotidien de créations est atteint. Les nouvelles inscriptions reprendront au prochain jour UTC ; les comptes existants restent accessibles.',
 AUTH_READ_RATE_LIMIT:'Trop de consultations de session en peu de temps. Patiente une minute avant de réactualiser ; les modes libres restent disponibles.',
 ACCOUNT_CHANGED:'Le compte actif a changé dans un autre onglet. Le profil a été réactualisé ; aucune action ancienne ne sera rejouée.',
 NETWORK:'Impossible de joindre le serveur. La progression et la boutique restent indisponibles hors ligne.',
 BAD_RESPONSE:'Réponse du serveur invalide. Aucune opération locale de progression ne sera effectuée.',
 UNAUTHENTICATED:'La session a expiré. Reconnecte-toi avec ta clé d’accès.',
 RECOVERY_REQUIRED:'Termine la récupération en enregistrant une nouvelle clé d’accès.',
 REAUTH_REQUIRED:'Identifie-toi de nouveau avec ta clé d’accès avant cette action sensible.',
 PASSKEY_UNAVAILABLE:'Les clés d’accès nécessitent un navigateur compatible et une connexion sécurisée.',
 PASSKEY_CANCELLED:'Authentification annulée ou expirée. Tu peux réessayer.',
 PASSKEY_FAILED:'La clé d’accès n’a pas pu être utilisée. Réessaie ou utilise ton code de récupération.',
 BAD_PSEUDO:'Le pseudo doit contenir 2 à 32 lettres, chiffres, espaces, points, tirets ou underscores.',
 BAD_CODE:'Code de récupération invalide ou expiré.',
 STALE_MATCH:'La partie a changé sur un autre appareil. Actualise son état avant de rejouer.',
 MATCH_NOT_FOUND:'Cette partie n’est plus disponible. Actualise ton profil synchronisé.',
 PURCHASE_REFUSED:'Cet achat est refusé (prix, ordre ou maîtrise). Actualise ton solde et tes kits.',
 STALE_SEQUENCE:'La partie a changé sur un autre appareil. Actualise son état avant de rejouer.',
 DRAW_REFUSED:'Le Céphalon refuse la nulle ; la partie continue. Actualise pour reprendre.',
 MATCH_ACTIVE:'Une partie est déjà en cours. Reprends-la au lieu d’en lancer une autre.',
 INVALID_INTENT:'L’arbitre a refusé le coup. Actualise la position.',
 INSUFFICIENT_VESTIGES:'Vestiges insuffisants. Actualise le solde confirmé.',
};
const errorText=e=>messages[e?.code]||(e?.status===429?'Trop de tentatives. Réessaie plus tard.':e?.status===401?messages.UNAUTHENTICATED:e?.status===503?'Le serveur est momentanément indisponible. Réessaie après actualisation.':'Action refusée par le serveur. Actualise puis réessaie.');
const accountValid=a=>a&&typeof a.accountId==='string'&&a.accountId.length>0&&typeof a.pseudo==='string'&&a.pseudo.length>0&&a.pseudo.length<=64;
const validCode=code=>typeof code==='string'&&/^[A-Za-z0-9_-]{43}$/.test(code);
const dateText=t=>{try{const d=new Date(t);return Number.isFinite(d.getTime())?d.toLocaleDateString('fr-FR'):'Date inconnue';}catch{return 'Date inconnue';}};

export function mountAccountUI(doc=document,api=createAccountApi()){
 const $=id=>doc.getElementById(id),panel=$('accountJourney'),content=$('accountContent'),status=$('accountStatus'),notice=$('accountNotice');
 let shown=false,epoch=0,busy=false,controller=null,account=null,restricted=false,snapshot=null,recoveryCode=null,error=null,failedRead=false,manage=false,keys=null,pendingMutation=null,activity='';
 function make(tag,text='',cls=''){const e=doc.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
 function button(id,text,fn,disabled=false){const e=make('button',text);e.type='button';e.id=id;e.disabled=disabled;e.addEventListener('click',fn);return e;}
 function field(id,text,type='text'){const l=make('label',text,'account-field'),e=make('input');e.id=id;e.name=id;e.type=type;e.required=true;l.htmlFor=id;l.append(e);return {label:l,input:e};}
 const isLive=t=>shown&&t===epoch;
 function clearPrivate(){account=null;restricted=false;snapshot=null;recoveryCode=null;keys=null;manage=false;pendingMutation=null;}
 function acceptSession(data){
  if(!data||typeof data.recoveryRequired!=='boolean'||data.account!==null&&!accountValid(data.account)||data.account===null&&data.recoveryRequired)throw new AccountError('BAD_RESPONSE');
  if(!data.account){clearPrivate();return;}
  if(account?.accountId!==data.account.accountId){recoveryCode=null;pendingMutation=null;keys=null;manage=false;}
  account=data.account;restricted=data.recoveryRequired;
  if(restricted){snapshot=null;keys=null;manage=false;pendingMutation=null;}
 }
 async function loadDashboard(signal,t){
  if(!account||restricted)return;
  const data=await api.profile(signal,account.accountId);if(!isLive(t))return;
  if(data?.accountId!==account.accountId)throw new AccountError('ACCOUNT_CHANGED',409);
  snapshot=validateProgressionSnapshot(data);
  if(manage){
   const list=await api.passkeys(signal,account.accountId);if(!isLive(t))return;
   if(!Array.isArray(list?.passkeys)||!list.passkeys.every(k=>k&&typeof k.credentialId==='string'&&k.credentialId.length>0))throw new AccountError('BAD_RESPONSE');
   keys=list;
  }
 }
 async function readSession(signal,t){
  const session=await api.session(signal);if(!isLive(t))return;
  acceptSession(session);failedRead=false;await loadDashboard(signal,t);
 }
 async function run(label,task,{reading=false,mutation=false}={}){
  if(!shown||busy)return;
  const previousAccount=account,previousSnapshot=snapshot,focusId=content.contains(doc.activeElement)?doc.activeElement?.id:null,t=++epoch,abort=new AbortController();controller=abort;busy=true;activity=label;error=null;render();
  try{await task(abort.signal,t);}
  catch(e){
   if(!isLive(t))return;
   if(e?.code==='ACCOUNT_CHANGED'){clearPrivate();failedRead=false;try{await readSession(abort.signal,t);}catch{clearPrivate();failedRead=true;}}
   else if(e?.status===401||e?.code==='UNAUTHENTICATED'){clearPrivate();failedRead=false;}
   else if(e?.code==='PASSKEY_CANCELLED'){account=previousAccount;snapshot=previousSnapshot;}
   else{snapshot=null;keys=null;failedRead=reading;}
   if(mutation&&e?.code!=='NETWORK'&&e?.code!=='BAD_RESPONSE'&&!(e?.status>=500))pendingMutation=null;
   error=e;
  }finally{if(isLive(t)){busy=false;activity='';controller=null;render(focusId);}}
 }
 function refresh(){return run('Chargement du compte synchronisé…',async(signal,t)=>{await readSession(signal,t);if(isLive(t))pendingMutation=null;},{reading:true});}
 function authorize(label,request,{mayShowCode=false}={}){
  return run(label,async(signal,t)=>{
   const result=await request(signal);if(!isLive(t))return;
   if(!accountValid(result?.account))throw new AccountError('BAD_RESPONSE');
   acceptSession({account:result.account,recoveryRequired:result.recoveryRequired===true});
   if(result.recoveryCode!==undefined){if(!mayShowCode||!validCode(result.recoveryCode))throw new AccountError('BAD_RESPONSE');recoveryCode=result.recoveryCode;}
   else if(mayShowCode&&(!restricted&&label.startsWith('Création')))throw new AccountError('BAD_RESPONSE');
   failedRead=false;await loadDashboard(signal,t);
  });
 }
 function mutate(route,payload){
  if(!account||restricted||!snapshot||pendingMutation||busy)return;
  if(!globalThis.crypto?.randomUUID){error=new AccountError('PASSKEY_UNAVAILABLE');render();return;}
  pendingMutation={accountId:account.accountId,route,body:{actionId:crypto.randomUUID(),...payload}};
  return submitPending();
 }
 function submitPending(){
  const p=pendingMutation;if(!p||restricted||account?.accountId!==p.accountId)return;
  return run('L’arbitre traite ton action…',async(signal,t)=>{const response=await api.progress(p.route,p.body,signal,p.accountId);if(!isLive(t))return;if(response?.accountId!==p.accountId)throw new AccountError('ACCOUNT_CHANGED',409);snapshot=validateProgressionSnapshot(response);pendingMutation=null;failedRead=false;},{mutation:true});
 }
 function logout(all=false){
  return run(all?'Déconnexion de tous les appareils…':'Déconnexion…',async(signal,t)=>{
   await (all?api.logoutAll(signal,account.accountId):api.logout(signal,account.accountId));if(!isLive(t))return;clearPrivate();failedRead=false;
  });
 }
 function authForms(root){
  const login=button('accountLogin','Se connecter avec une clé d’accès',()=>authorize('Authentification…',s=>api.login(s,account?.accountId)));login.classList.add('primary');
  root.append(login);
  const register=make('form','','account-card account-form');register.id='accountRegisterForm';
  register.append(make('h3','Créer un compte'),make('p','Choisis un pseudo sans information personnelle, ou laisse le champ vide pour recevoir un pseudo généré. Pas d’adresse email, ni de mot de passe.','account-note'));
  const pseudo=field('accountPseudo','Pseudo (facultatif)');pseudo.input.required=false;pseudo.input.placeholder='Pseudo Tenno généré si vide';pseudo.input.minLength=2;pseudo.input.maxLength=32;pseudo.input.autocomplete='nickname';pseudo.input.spellcheck=false;
  pseudo.input.pattern='[\\p{L}\\p{N}_. \\-]{2,32}';pseudo.input.title='2 à 32 caractères : lettres, chiffres, espaces, points, tirets, underscores';
  const create=make('button','Créer ma clé d’accès','primary');create.id='accountRegister';create.type='submit';register.append(pseudo.label,create);
  register.addEventListener('submit',e=>{e.preventDefault();if(!register.reportValidity())return;authorize('Création du compte…',s=>api.register(pseudo.input.value.trim().normalize('NFC')||'Tenno-'+crypto.randomUUID().slice(0,8),s),{mayShowCode:true});});
  root.append(register);
  const recovery=make('details','','account-card');recovery.append(make('summary','J’ai perdu ma clé d’accès'));
  const form=make('form','','account-form');form.id='accountRecoverForm';const code=field('accountRecoveryInput','Code de récupération','password');code.input.autocomplete='off';code.input.spellcheck=false;code.input.autocapitalize='none';code.input.minLength=43;code.input.maxLength=43;code.input.pattern='[A-Za-z0-9_\\-]{43}';
  const recover=make('button','Récupérer mon compte');recover.id='accountRecover';recover.type='submit';
  form.append(make('p','Utilise le code reçu lors de la création du compte. L’enregistrement d’une nouvelle clé sera obligatoire.'),code.label,recover);form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;authorize('Vérification du code…',s=>api.recover(code.input.value,s));});recovery.append(form);root.append(recovery);
 }
 function codePanel(root){
  const card=make('section','','account-card account-recovery');card.append(make('h3','Ton code de récupération'),make('p','Conserve ce code hors du site, dans un emplacement sûr. Il ne sera plus affiché après confirmation. Toute personne qui le possède peut récupérer ton compte.'));
  const output=make('output',recoveryCode,'account-secret');output.id='accountRecoveryCode';card.append(output);
  if(globalThis.navigator?.clipboard?.writeText)card.append(button('accountCopyRecovery','Copier le code',async()=>{try{await navigator.clipboard.writeText(recoveryCode);notice.textContent='Code copié. Pense à le sauvegarder en lieu sûr.';}catch{notice.textContent='Copie indisponible. Sélectionne le code manuellement.';}}));
  card.append(button('accountRecoverySaved','J’ai sauvegardé ce code',()=>{recoveryCode=null;render();$('accountRefresh')?.focus();}));
  root.append(card);
 }
 function exportAccount(){
  return run('Préparation de l’export…',async(signal,t)=>{
   const data=await api.exportData(signal,account.accountId);if(!isLive(t))return;
   if(!accountValid(data?.account)||data.account.accountId!==account.accountId)throw new AccountError('BAD_RESPONSE');
   validateProgressionSnapshot({profile:data.profile,match:data.match});
   const blob=new Blob([JSON.stringify({account:data.account,profile:data.profile,match:data.match},null,2)],{type:'application/json;charset=utf-8'});
   const url=URL.createObjectURL(blob),link=make('a');link.href=url;link.download='echiquier-compte.json';doc.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),0);
  });
 }
 function deleteAccount(){
  return run('Suppression du compte…',async(signal,t)=>{
   await api.auth('delete-account',{confirmation:'SUPPRIMER'},signal,account.accountId);if(!isLive(t))return;
   clearPrivate();failedRead=false;
  });
 }
 function management(root){
  const card=make('section','','account-card');card.append(make('h3','Compte · '+account.pseudo));
  const buttons=make('div','','account-actions');
  buttons.append(button('accountRefresh','Actualiser',refresh),button('accountLogout','Se déconnecter',()=>logout()),button('accountLogoutAll','Déconnecter tous les appareils',()=>{if(globalThis.confirm('Déconnecter tous les appareils de ce compte ?'))logout(true);}));
  if(!restricted){
   buttons.append(button('accountExport','Exporter mon compte (JSON)',exportAccount));
   buttons.append(button('accountManageKeys',manage?'Fermer la gestion des clés':'Gérer mes clés d’accès',()=>{if(manage){manage=false;keys=null;render();return;}manage=true;run('Chargement des clés d’accès…',async(signal,t)=>{await loadDashboard(signal,t);});}));
  }
  card.append(buttons);root.append(card);
  if(!manage||restricted)return;
  const devices=make('section','','account-card');devices.append(make('h4','Clés enregistrées'),make('p','Pour les actions sensibles, une connexion récente est nécessaire. Tu peux la renouveler sans changer de compte.','account-note'));
  devices.append(button('accountReauth','Confirmer mon identité',()=>authorize('Authentification…',s=>api.login(s,account?.accountId))));
  devices.append(button('accountAddPasskey','Ajouter une clé d’accès',()=>authorize('Enregistrement de clé…',s=>api.addPasskey(s,account?.accountId),{mayShowCode:true})));
  devices.append(button('accountRotateRecovery','Remplacer le code de récupération',()=>{if(!globalThis.confirm('Remplacer le code ? L’ancien ne fonctionnera plus.'))return;run('Rotation du code…',async(signal,t)=>{const r=await api.auth('recovery/rotate',{},signal,account.accountId);if(!isLive(t))return;if(!validCode(r.recoveryCode))throw new AccountError('BAD_RESPONSE');recoveryCode=r.recoveryCode;});}));
  if(keys)for(const [i,k] of keys.passkeys.entries()){
   const row=make('div','','account-device');row.append(make('p','Clé '+(i+1)+(k.credentialId===keys.currentCredentialId?' · appareil actuel':'')+' · Ajoutée '+dateText(k.createdAt)+(k.lastUsed?' · Utilisée '+dateText(k.lastUsed):'')));
   row.append(button('accountRevoke'+i,'Révoquer cette clé',()=>{if(!globalThis.confirm('Révoquer cette clé d’accès ?'))return;run('Révocation…',async(signal,t)=>{await api.revoke(k.credentialId,signal,account.accountId);if(isLive(t))await readSession(signal,t);});},keys.passkeys.length<=1));devices.append(row);
  }
  root.append(devices);
  const danger=make('details','','account-card account-danger');danger.append(make('summary','Supprimer définitivement mon compte'));
  const form=make('form','','account-form');const confirmation=field('accountDeleteConfirmation','Tape SUPPRIMER pour confirmer');confirmation.input.pattern='SUPPRIMER';confirmation.input.autocomplete='off';
  const submit=make('button','Supprimer définitivement');submit.id='accountDelete';submit.type='submit';
  form.append(make('p','Confirme d’abord ton identité avec ta clé d’accès ci-dessus. La suppression efface le compte, les clés, la progression et les parties. La suppression est immédiate dans la base active ; une copie antérieure peut subsister dans les sauvegardes techniques jusqu’à leur expiration (sept jours maximum de conservation).'),confirmation.label,submit);
  form.addEventListener('submit',e=>{e.preventDefault();if(form.reportValidity())deleteAccount();});danger.append(form);root.append(danger);
 }
 function render(requestedFocus=null){
  if(!shown)return;
  const focusId=requestedFocus||(content.contains(doc.activeElement)?doc.activeElement?.id:null);
  try{
  status.textContent=busy?activity:failedRead?'Service synchronisé indisponible.':account?(restricted?'Récupération en cours.':'Compte synchronisé · '+account.pseudo):'Compte facultatif, modes libres sans connexion.';
  status.setAttribute('aria-busy',String(busy));
  notice.hidden=!error;notice.textContent=error?errorText(error):'';
  content.replaceChildren();if(busy)return;
  if(!account){
   if(failedRead)content.append(button('accountRefresh','Réessayer la connexion au serveur',refresh));
   else{authForms(content);if(error)content.append(button('accountRefresh','Actualiser la session',refresh));}
   return;
  }
  if(recoveryCode){codePanel(content);return;}
  management(content);
  if(restricted){
   content.append(make('p','Termine la récupération du compte en enregistrant une nouvelle clé d’accès. Les kits, achats et parties restent bloqués tant que cette étape n’est pas validée.','account-card'),button('accountRecoveryPasskey','Enregistrer la nouvelle clé',()=>authorize('Enregistrement de clé…',s=>api.addPasskey(s,account?.accountId),{mayShowCode:true})));return;
  }
  if(pendingMutation){content.append(make('p','L’issue de la requête précédente est inconnue. Réessaie la même opération, sans créer de nouvelle commande, ou actualise l’état confirmé.'),button('accountRetryMutation','Réessayer la même opération',submitPending));return;}
  if(snapshot)content.append(renderAccountProgression(doc,snapshot,mutate));
  else content.append(make('p','Progression indisponible tant qu’un état serveur valide n’a pas été reçu. Aucun profil local n’est utilisé.'));
  }finally{if(focusId){const next=$(focusId);(next&&!next.disabled&&!next.hidden?next:status).focus({preventScroll:true});}}
 }
 function show(){if(shown)return;shown=true;panel.hidden=false;failedRead=false;refresh();}
 function hide(){if(!shown)return;shown=false;epoch++;controller?.abort();controller=null;busy=false;snapshot=null;keys=null;panel.hidden=true;content.replaceChildren();status.textContent='';notice.textContent='';notice.hidden=true;}
 doc.defaultView?.addEventListener('offline',()=>{if(shown){epoch++;controller?.abort();busy=false;snapshot=null;keys=null;failedRead=true;error=new AccountError('NETWORK');render();}});
 doc.defaultView?.addEventListener('online',()=>{if(shown&&!busy&&!pendingMutation)refresh();});
 doc.addEventListener('visibilitychange',()=>{if(shown&&account&&!doc.hidden&&!busy&&!pendingMutation)refresh();});
 return Object.freeze({show,hide,refresh});
}
