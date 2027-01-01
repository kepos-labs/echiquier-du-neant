const PREFIX='/echiquier/api';
const GET_AUTH=new Set(['session','passkeys']);
const POST_AUTH=new Set(['register/options','register/verify','login/options','login/verify','recover','passkey/options','passkey/verify','logout','logout-all','passkeys/revoke','recovery/rotate','delete-account']);
const POST_PROGRESS=new Set(['purchase','renew','start','submit','abandon','offerDraw']);
export class AccountError extends Error{
 constructor(code,status=0){super(code);this.name='AccountError';this.code=code;this.status=status;}
}
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
function decode(s){
 if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s)||s.length%4===1)throw new AccountError('BAD_OPTIONS');
 const data=atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4));
 return Uint8Array.from(data,c=>c.charCodeAt(0)).buffer;
}
function encode(buffer){
 const bytes=new Uint8Array(buffer);let binary='';
 for(const byte of bytes)binary+=String.fromCharCode(byte);
 return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
export function parseCredentialOptions(mode,options,credentialClass=globalThis.PublicKeyCredential){
 if(!object(options)||!['create','get'].includes(mode))throw new AccountError('BAD_OPTIONS');
 const native=mode==='create'?credentialClass?.parseCreationOptionsFromJSON:credentialClass?.parseRequestOptionsFromJSON;
 if(typeof native==='function')return native.call(credentialClass,options);
 // Standard JSON from the arbiter; older WebAuthn-capable browsers do not
 // expose parse*FromJSON but accept the same binary fields as ArrayBuffers.
 const result={...options,challenge:decode(options.challenge)};
 if(mode==='create'){
  if(!object(options.user))throw new AccountError('BAD_OPTIONS');
  result.user={...options.user,id:decode(options.user.id)};
 }
 for(const key of ['excludeCredentials','allowCredentials'])if(options[key]!==undefined){
  if(!Array.isArray(options[key]))throw new AccountError('BAD_OPTIONS');
  result[key]=options[key].map(c=>({...c,id:decode(c.id)}));
 }
 return result;
}
export function serializeCredential(credential){
 if(!credential)throw new AccountError('PASSKEY_CANCELLED');
 if(typeof credential.toJSON==='function')return credential.toJSON();
 const {response:r}=credential;
 if(!r)throw new AccountError('BAD_CREDENTIAL');
 const response={clientDataJSON:encode(r.clientDataJSON)};
 if(r.attestationObject){response.attestationObject=encode(r.attestationObject);if(r.getTransports)response.transports=r.getTransports();}
 else{response.authenticatorData=encode(r.authenticatorData);response.signature=encode(r.signature);response.userHandle=r.userHandle==null?null:encode(r.userHandle);}
 return {id:credential.id,rawId:encode(credential.rawId),type:credential.type,...(credential.authenticatorAttachment?{authenticatorAttachment:credential.authenticatorAttachment}:{}),clientExtensionResults:credential.getClientExtensionResults?.()??{},response};
}
export function createAccountApi({fetcher=globalThis.fetch?.bind(globalThis),navigatorObject=globalThis.navigator,credentialClass=globalThis.PublicKeyCredential}={}){
 async function request(path,body,signal,accountId){
  let r;try{
   r=await fetcher(PREFIX+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',redirect:'error',referrerPolicy:'same-origin',headers:{accept:'application/json',...(body===undefined?{}:{'content-type':'application/json','x-echiquier-csrf':'1'}),...(accountId?{'x-echiquier-account':accountId}:{})},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:signal&&typeof AbortSignal.any==='function'?AbortSignal.any([signal,AbortSignal.timeout(15000)]):signal??AbortSignal.timeout(15000)});
  }catch{throw new AccountError('NETWORK');}
  if(!String(r.headers.get('content-type')).toLowerCase().startsWith('application/json'))throw new AccountError('BAD_RESPONSE',r.status);
  let data;try{data=await r.json();}catch{throw new AccountError('BAD_RESPONSE',r.status);}
  if(!object(data))throw new AccountError('BAD_RESPONSE',r.status);
  if(!r.ok)throw new AccountError(typeof data.error==='string'?data.error:'REQUEST_FAILED',r.status);
  return data;
 }
 async function auth(route,body,signal,accountId){
  if(body===undefined?!GET_AUTH.has(route):!POST_AUTH.has(route))throw new AccountError('BAD_ROUTE');
  return request('/auth/'+route,body,signal,accountId);
 }
 async function progress(route,body,signal,accountId){
  if(!POST_PROGRESS.has(route)||!object(body))throw new AccountError('BAD_ROUTE');
  return request('/progression/'+route,body,signal,accountId);
 }
 async function ceremony(route,mode,body,signal,accountId){
  const method=navigatorObject?.credentials?.[mode];
  if(typeof method!=='function'||!credentialClass)throw new AccountError('PASSKEY_UNAVAILABLE');
  const offer=await auth(route+'/options',body,signal,accountId);
  if(typeof offer.challengeId!=='string'||!offer.challengeId)throw new AccountError('BAD_OPTIONS');
  let result;
  try{result=await method.call(navigatorObject.credentials,{publicKey:parseCredentialOptions(mode,offer.options,credentialClass),...(signal?{signal}:{})});}
  catch(e){if(e instanceof AccountError)throw e;throw new AccountError(e?.name==='NotAllowedError'||e?.name==='AbortError'?'PASSKEY_CANCELLED':'PASSKEY_FAILED');}
  return auth(route+'/verify',{challengeId:offer.challengeId,response:serializeCredential(result)},signal,accountId);
 }
 return Object.freeze({auth,progress,session:signal=>auth('session',undefined,signal),profile:(signal,accountId)=>request('/progression',undefined,signal,accountId),exportData:(signal,accountId)=>request('/export',undefined,signal,accountId),
  register:(pseudo,signal)=>ceremony('register','create',{pseudo},signal),
  login:(signal,accountId)=>ceremony('login','get',{},signal,accountId),
  addPasskey:(signal,accountId)=>ceremony('passkey','create',{},signal,accountId),
  recover:(code,signal,accountId)=>auth('recover',{code},signal,accountId),
  logout:(signal,accountId)=>auth('logout',{},signal,accountId),logoutAll:(signal,accountId)=>auth('logout-all',{},signal,accountId),
  passkeys:(signal,accountId)=>auth('passkeys',undefined,signal,accountId),revoke:(credentialId,signal,accountId)=>auth('passkeys/revoke',{credentialId},signal,accountId)});
}
