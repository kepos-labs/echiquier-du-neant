// Closed four-seat Pages/VPC relay protocol; anonymous seat bearer, never account cookies.
import {isIP} from 'node:net';
export const originPattern=/^https:\/\/[a-z0-9-]+\.pages\.dev$/;
export const secretPattern=/^[A-Za-z0-9_-]{43}$/;
const prefix='/api/four';
const roomPattern=/^\/api\/four\/rooms\/[A-F0-9]{16}(?:\/(join|commands))?$/;
const bearerPattern=/^Bearer [A-Za-z0-9_-]{43}$/;
export const BODY_MAX=4096,RESPONSE_MAX=1024*1024;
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
export function validateIngress(request,origin,ip){
 const url=new URL(request.url),incoming=request.headers.get('origin'),host=request.headers.get('host'),site=request.headers.get('sec-fetch-site');
 if(url.origin!==origin||host!==null&&host!==url.host||incoming!==null&&incoming!==origin||site!==null&&!['same-origin','none'].includes(site)||!validClientIp(ip))fail(403,'ACCESS_BARRIER');
 const m=roomPattern.exec(url.pathname),get=request.method==='GET',post=request.method==='POST';
 const open=(get&&url.pathname===prefix+'/capabilities')||(post&&(url.pathname===prefix+'/rooms'||m?.[1]==='join'));
 const protectedRoom=!!m&&((get&&!m[1])||(post&&m[1]==='commands'));
 if(url.href.includes('?')||url.href.includes('#')||request.headers.has('upgrade')||!(open||protectedRoom))fail(404,'NOT_FOUND');
 const authorization=request.headers.get('authorization');
 if(protectedRoom&&!bearerPattern.test(authorization||''))fail(401,'UNAUTHENTICATED');
 if(open&&authorization!==null)fail(400,'UNEXPECTED_AUTHORIZATION');
 if(request.headers.has('content-encoding')&&!/^identity$/i.test(request.headers.get('content-encoding')))fail(415,'UNSUPPORTED_ENCODING');
 if(post){
  if(incoming!==origin)fail(403,'ORIGIN_REQUIRED');
  if(!JSON_TYPE.test(request.headers.get('content-type')||''))fail(415,'JSON_REQUIRED');
 }else{
  const length=request.headers.get('content-length');if(request.body||length!==null&&!/^0+$/.test(length))fail(400,'UNEXPECTED_BODY');
 }
 return {url,authorization};
}
export function allowedHeaders(request,limits,base={}){
 const headers=new Headers(base);
 for(const name of ['origin','content-type','sec-fetch-site']){
  const value=request.headers.get(name);if(value!==null)headers.set(name,value);
 }
 if(limits.authorization!==null)headers.set('authorization',limits.authorization);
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
function jsonObject(bytes,status,code){
 try{const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes));if(parsed===null||typeof parsed!=='object'||Array.isArray(parsed))throw Error();}
 catch{fail(status,code);}
}
async function requestBody(request,limits,signal){
 if(request.method!=='POST')return undefined;
 const bytes=await boundedBody(request,BODY_MAX,signal,413,'BODY_TOO_LARGE');jsonObject(bytes,400,'BAD_JSON');return bytes;
}

async function relayResponse(result,signal,maxBytes){
 if(result.status<200||(result.status>=300&&result.status<400)||result.status>=600||!JSON_TYPE.test(result.headers.get('content-type')||'')||
    result.headers.has('content-encoding')&&!/^identity$/i.test(result.headers.get('content-encoding')))fail(502,'PROXY_RESPONSE');
 if(result.headers.has('set-cookie'))fail(502,'PROXY_RESPONSE');
 const bytes=await boundedBody(result,maxBytes,signal,502,'PROXY_RESPONSE');jsonObject(bytes,502,'PROXY_RESPONSE');
 const headers=protect(new Headers({'content-type':result.headers.get('content-type')}));
 const retry=result.headers.get('retry-after');if(retry!==null&&(/^\d{1,8}$/.test(retry)||Number.isFinite(Date.parse(retry))))headers.set('retry-after',retry);
 return new Response(bytes,{status:result.status,headers});
}
export async function forward(binding,target,source,limits,headers,signal,maxBytes=RESPONSE_MAX){
 const body=await requestBody(source,limits,signal);
 const req=new Request(target,{method:source.method,headers,redirect:'manual',signal,...(body===undefined?{}:{body})});
 // Never retry POST. A timed-out upstream may have committed; the client
 // must recover through its own room/command receipts rather than repeat.
 if(signal.aborted)fail(504,'UPSTREAM_TIMEOUT');
 const pending=Promise.resolve().then(()=>binding.fetch(req));
 pending.then(response=>{if(signal.aborted)void response?.body?.cancel().catch(()=>{});},()=>{});
 const result=await waitFor(pending,signal);
 try{return await relayResponse(result,signal,maxBytes);}
 catch(e){if(!result.bodyUsed)void result.body?.cancel().catch(()=>{});throw e;}
}
