import {isPrivateArtPath,privateArtCatalogPath} from '../public/echiquier/art-catalog.mjs';
import {isIP} from 'node:net';

const staticRoutes=new Set(['/','/private.css','/private-client.mjs','/ultimate-vfx-cursor.mjs','/ultimate-vfx-duel.mjs','/ultimate-vfx-motion.mjs','/tornado-motion.mjs','/roster',privateArtCatalogPath]);
const roomPath=/^\/rooms\/[A-F0-9]{16}(?:\/spectate)?$/;
const roomHistoryPath=/^\/rooms\/[A-F0-9]{16}\/history\/[1-9][0-9]{0,8}\/(?:list|[1-9][0-9]?|[1-7][0-9]{2}|800)$/;
const roomOperation=/^\/rooms\/[A-F0-9]{16}\/(?:join|commands)$/;
export const workerOriginPattern=/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/;
export const secretPattern=/^[A-Za-z0-9_-]{43}$/;
const MAX_BODY=4096;
export const responseHeaders=['content-type','content-security-policy','x-frame-options','permissions-policy',
 'content-encoding','x-private-arbiter','retry-after'];

export function protect(headers=new Headers()){
 headers.set('cache-control','no-store');
 headers.set('referrer-policy','no-referrer');
 headers.set('x-content-type-options','nosniff');
 headers.set('x-frame-options','DENY');
 headers.set('cross-origin-resource-policy','same-origin');
 headers.set('strict-transport-security','max-age=31536000');
 return headers;
}
export function error(status,code,retryAfter=null){
 const headers=protect(new Headers({'content-type':'application/json; charset=utf-8'}));
 if(retryAfter!==null)headers.set('retry-after',String(retryAfter));
 return new Response(JSON.stringify({error:code}),{status,headers});
}
export function route(url,method){
 if(url.hash)return false;
 if(url.search&&!(method==='GET'&&(url.pathname==='/'&&/^\?room=[A-Fa-f0-9]{16}$/.test(url.search)||url.pathname==='/tornado-motion.mjs'&&url.search==='?v=26.0')))return false;
 if(method==='GET')return staticRoutes.has(url.pathname)||isPrivateArtPath(url.pathname)||roomPath.test(url.pathname)||roomHistoryPath.test(url.pathname);
 if(method==='POST')return url.pathname==='/rooms'||roomOperation.test(url.pathname);
 return false;
}

export async function boundedBody(request){
 const length=request.headers.get('content-length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY))return null;
 const buffer=new Uint8Array(MAX_BODY);
 if(!request.body)return buffer.subarray(0,0);
 const reader=request.body.getReader();
 let used=0;
 try{
  for(;;){
   const {done,value}=await reader.read();
   if(done)return buffer.subarray(0,used);
   if(value.byteLength>MAX_BODY-used){await reader.cancel();return null;}
   buffer.set(value,used);used+=value.byteLength;
  }
 }finally{reader.releaseLock();}
}

export const pagesOriginPattern=/^https:\/\/[a-z0-9-]+\.pages\.dev$/;
export const validClientIp=ip=>typeof ip==='string'&&!ip.includes('%')&&!!isIP(ip);
export function validIngress(request,origin){const url=new URL(request.url),incoming=request.headers.get('origin'),host=request.headers.get('host');return url.origin===origin&&(host===null||host===url.host)&&(incoming===null||incoming===origin)&&(request.method!=='POST'||incoming===origin);}
export function relayResponse(result){if(result.status<200||(result.status>=300&&result.status<400))return error(502,'PROXY_RESPONSE');const headers=new Headers();for(const name of responseHeaders){const value=result.headers.get(name);if(value!==null)headers.set(name,value);}return new Response(result.body,{status:result.status,headers:protect(headers)});}
