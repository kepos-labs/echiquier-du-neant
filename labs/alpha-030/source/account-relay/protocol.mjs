// Shared closed protocol for the account-only Pages/VPC relay. Nothing from
// the private duel relay or public assets is routed through this module.
import {isIP} from 'node:net';
export const originPattern=/^https:\/\/[a-z0-9-]+\.pages\.dev$/;
export const secretPattern=/^[A-Za-z0-9_-]{43}$/;
const expectedAccountPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const prefix='/echiquier/api';
const GET=new Set(['/auth/session','/auth/passkeys','/progression','/export'].map(p=>prefix+p));
const POST=new Set([
 '/auth/register/options','/auth/register/verify','/auth/login/options','/auth/login/verify','/auth/recover',
 '/auth/passkey/options','/auth/passkey/verify','/auth/passkeys/revoke','/auth/logout','/auth/logout-all','/auth/recovery/rotate','/auth/delete-account',
 '/progression/purchase','/progression/renew','/progression/start','/progression/submit','/progression/abandon','/progression/offerDraw'
].map(p=>prefix+p));
const ownCookies=new Set(['__Host-echiquier-session','__Host-echiquier-ceremony']);
export const AUTH_BODY_MAX=64*1024,PROGRESSION_BODY_MAX=4096,RESPONSE_MAX=8*1024*1024;
const JSON_TYPE=/^application\/json(?:\s*;\s*charset=utf-8)?$/i;
export class RelayFault extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const fail=(status,code)=>{throw new RelayFault(status,code);};
export const validClientIp=ip=>typeof ip==='string'&&!ip.includes('%')&&!!isIP(ip);

function protect(h=new Headers()){
 h.set('cache-control','no-store, private');h.set('pragma','no-cache');h.set('referrer-policy','no-referrer');
 h.set('x-content-type-options','nosniff');h.set('x-frame-options','DENY');h.set('content-security-policy',"default-src 'none'; frame-ancestors 'none'");
 h.set('cross-origin-resource-policy','same-origin');h.set('strict-transport-security','max-age=31536000');
 return h;
}
export function error(status,code){
 return new Response(JSON.stringify({error:code}),{status,headers:protect(new Headers({'content-type':'application/json; charset=utf-8'}))});
}
export const asError=e=>e instanceof RelayFault?error(e.status,e.code):error(502,'PROXY_RESPONSE');
function filterCookie(raw){
 if(raw===null)return null;
 if(raw.length>8192)fail(400,'BAD_COOKIE');
 const cookies=[],seen=new Set();
 for(const part of raw.split(';')){
  const text=part.trim(),i=text.indexOf('='),name=i<0?text:text.slice(0,i).trim();
  if(!ownCookies.has(name))continue;
  const value=text.slice(i+1);
  if(i<0||seen.has(name)||!secretPattern.test(value))fail(400,'BAD_COOKIE');
  seen.add(name);cookies.push(name+'='+value);
 }
 return cookies.length?cookies.join('; '):null;
}
export function validateIngress(request,origin,ip){
 const url=new URL(request.url),incoming=request.headers.get('origin'),host=request.headers.get('host'),site=request.headers.get('sec-fetch-site');
 if(url.origin!==origin||host!==null&&host!==url.host||incoming!==null&&incoming!==origin||site!==null&&!['same-origin','none'].includes(site)||!validClientIp(ip))fail(403,'ACCESS_BARRIER');
 // Do not allow arbitrary path, single encoded query or hash, or optional
 // trailing slash even if a future origin handler becomes more permissive.
 if(url.href.includes('?')||url.href.includes('#')||request.headers.has('upgrade')||
    !(request.method==='GET'?GET.has(url.pathname):request.method==='POST'&&POST.has(url.pathname)))fail(404,'NOT_FOUND');
 // Cross-tab precondition only: the backend's authenticated session
 // remains the authority. Never derive an account from this header.
 const account=request.headers.get('x-echiquier-account'),needsAccount=url.pathname===prefix+'/export'||url.pathname===prefix+'/progression'||url.pathname.startsWith(prefix+'/progression/');
 if(account!==null&&!expectedAccountPattern.test(account)||needsAccount&&account===null)fail(409,'ACCOUNT_CHANGED');
 if(request.headers.has('content-encoding')&&!/^identity$/i.test(request.headers.get('content-encoding')))fail(415,'UNSUPPORTED_ENCODING');
 if(request.method==='POST'){
  if(incoming!==origin||request.headers.get('x-echiquier-csrf')!=='1')fail(403,'CSRF_REQUIRED');
  if(!JSON_TYPE.test(request.headers.get('content-type')||''))fail(415,'JSON_REQUIRED');
 }else{
  const length=request.headers.get('content-length');if(request.body||length!==null&&!/^0+$/.test(length))fail(400,'UNEXPECTED_BODY');
 }
 return {url,cookie:filterCookie(request.headers.get('cookie')),maxBody:url.pathname.startsWith(prefix+'/auth/')?AUTH_BODY_MAX:PROGRESSION_BODY_MAX};
}
export function allowedHeaders(request,cookie,base={}){
 const headers=new Headers(base);
 for(const name of ['origin','content-type','x-echiquier-csrf','sec-fetch-site','x-echiquier-account']){
  const value=request.headers.get(name);if(value!==null)headers.set(name,value);
 }
 if(cookie!==null)headers.set('cookie',cookie);
 return headers;
}
function aborted(){return new RelayFault(504,'UPSTREAM_TIMEOUT');}
function waitFor(promise,signal){
 if(signal.aborted){void Promise.resolve(promise).catch(()=>{});return Promise.reject(aborted());}
 return new Promise((resolve,reject)=>{
  const abort=()=>{cleanup();reject(aborted());};
  const cleanup=()=>signal.removeEventListener('abort',abort);
  signal.addEventListener('abort',abort,{once:true});
  Promise.resolve(promise).then(v=>{cleanup();resolve(v);},e=>{cleanup();reject(e);});
 });
}
export async function withinDeadline(request,timeoutMs,fn){
 const controller=new AbortController(),abort=()=>controller.abort(),incoming=request.signal;
 if(incoming?.aborted)abort();
 else incoming?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(abort,timeoutMs);
 try{return await fn(controller.signal);}
 finally{clearTimeout(timer);incoming?.removeEventListener('abort',abort);}
}
async function boundedBody(input,limit,signal,status,code){
 const length=input.headers.get('content-length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>limit))fail(status,code);
 if(!input.body){if(length!==null&&Number(length)!==0)fail(status,code);return new Uint8Array();}
 const reader=input.body.getReader(),parts=[];let used=0,finished=false;
 try{
  for(;;){
   const part=await waitFor(reader.read(),signal);if(part.done){finished=true;break;}
   if(part.value.byteLength>limit-used)fail(status,code);
   parts.push(part.value);used+=part.value.byteLength;
  }
  if(length!==null&&Number(length)!==used)fail(status,code);
  const bytes=new Uint8Array(used);let offset=0;
  for(const part of parts){bytes.set(part,offset);offset+=part.byteLength;}
  return bytes;
 }finally{if(!finished)void reader.cancel().catch(()=>{});try{reader.releaseLock();}catch{}}
}
export const requestBody=(request,limits,signal)=>request.method==='POST'?boundedBody(request,limits.maxBody,signal,413,'BODY_TOO_LARGE'):Promise.resolve(undefined);

function setCookies(headers){
 // Workers supports getAll('Set-Cookie'); modern implementations also have
 // getSetCookie(). Never split the combined header on commas (Expires).
 if(!headers.has('set-cookie'))return [];
 let values=typeof headers.getSetCookie==='function'?headers.getSetCookie():null;
 if(!values?.length&&typeof headers.getAll==='function')values=headers.getAll('Set-Cookie');
 if(!Array.isArray(values)||!values.length||values.length>2)fail(502,'PROXY_RESPONSE');
 const names=new Set();
 for(const value of values){
  if(typeof value!=='string'||value.length>1024)fail(502,'PROXY_RESPONSE');
  const [first,...parts]=value.split(';').map(s=>s.trim()),at=first.indexOf('=');
  const name=first.slice(0,at),token=first.slice(at+1);
  if(at<1||!ownCookies.has(name)||names.has(name))fail(502,'PROXY_RESPONSE');
  names.add(name);const attrs=new Map();
  for(const field of parts){const i=field.indexOf('='),k=(i<0?field:field.slice(0,i)).toLowerCase(),v=i<0?null:field.slice(i+1);
   if(!['path','secure','httponly','samesite','max-age','expires'].includes(k)||attrs.has(k))fail(502,'PROXY_RESPONSE');
   attrs.set(k,v);
  }
  const age=attrs.get('max-age');
  if(attrs.get('path')!=='/'||attrs.get('secure')!==null||attrs.get('httponly')!==null||
    attrs.get('samesite')?.toLowerCase()!=='strict'||typeof age!=='string'||!/^\d+$/.test(age)||Number(age)>604800||
    (Number(age)===0?token!=='':!secretPattern.test(token)))fail(502,'PROXY_RESPONSE');
  if(attrs.has('expires')&&(typeof attrs.get('expires')!=='string'||!Number.isFinite(Date.parse(attrs.get('expires')))))fail(502,'PROXY_RESPONSE');
 }
 return values;
}
async function relayResponse(result,signal,maxBytes){
 if(result.status<200||(result.status>=300&&result.status<400)||result.status>=600||!JSON_TYPE.test(result.headers.get('content-type')||'')||
    result.headers.has('content-encoding')&&!/^identity$/i.test(result.headers.get('content-encoding')))fail(502,'PROXY_RESPONSE');
 const values=setCookies(result.headers),bytes=await boundedBody(result,maxBytes,signal,502,'PROXY_RESPONSE');
 if(!bytes.length)fail(502,'PROXY_RESPONSE');
 const headers=protect(new Headers({'content-type':result.headers.get('content-type')}));
 const retry=result.headers.get('retry-after');if(retry!==null&&(/^\d{1,8}$/.test(retry)||Number.isFinite(Date.parse(retry))))headers.set('retry-after',retry);
 for(const cookie of values)headers.append('set-cookie',cookie);
 return new Response(bytes,{status:result.status,headers});
}
export async function forward(binding,target,source,limits,headers,signal,maxBytes=RESPONSE_MAX){
 const body=await requestBody(source,limits,signal);
 const req=new Request(target,{method:source.method,headers,redirect:'manual',signal,...(body===undefined?{}:{body})});
 // Never retry POST. A timed-out upstream may have committed; the client
 // must recover through its own receipts/profile read rather than repeat.
 if(signal.aborted)fail(504,'UPSTREAM_TIMEOUT');
 const pending=Promise.resolve().then(()=>binding.fetch(req));
 pending.then(response=>{if(signal.aborted)void response?.body?.cancel().catch(()=>{});},()=>{});
 const result=await waitFor(pending,signal);
 try{return await relayResponse(result,signal,maxBytes);}
 catch(e){if(!result.bodyUsed)void result.body?.cancel().catch(()=>{});throw e;}
}
