// Service-binding-only Worker, fixed account VPC target. No global fetch,
// no Conclave route, no public workers.dev route or redirects.
import {timingSafeEqual} from 'node:crypto';
import {originPattern,secretPattern,error,asError,validateIngress,allowedHeaders,withinDeadline,forward,RESPONSE_MAX} from './protocol.mjs';
const upstream='http://127.0.0.1:8792',encoder=new TextEncoder();
const matches=(a,b)=>typeof a==='string'&&typeof b==='string'&&secretPattern.test(a)&&secretPattern.test(b)&&timingSafeEqual(encoder.encode(a),encoder.encode(b));
export function createAccountWorkerRelay({timeoutMs=15000,responseMaxBytes=RESPONSE_MAX}={}){
 return {async fetch(request,env){
  const origin=env.ACCOUNT_PUBLIC_ORIGIN,bridge=env.ACCOUNT_PAGES_TOKEN,proxy=env.ACCOUNT_PROXY_TOKEN,binding=env.ACCOUNT_SERVICE;
  if(typeof origin!=='string'||!originPattern.test(origin)||typeof bridge!=='string'||!secretPattern.test(bridge)||typeof proxy!=='string'||!secretPattern.test(proxy)||bridge===proxy||typeof binding?.fetch!=='function')return error(503,'PROXY_UNAVAILABLE');
  if(!matches(request.headers.get('x-account-pages-token'),bridge))return error(403,'ACCESS_BARRIER');
  try{
   const ip=request.headers.get('x-account-pages-ip'),limits=validateIngress(request,origin,ip);
   const headers=allowedHeaders(request,limits.cookie,{host:new URL(upstream).host,'x-account-proxy-token':proxy,'x-account-client-ip':ip});
   return await withinDeadline(request,timeoutMs,signal=>forward(binding,upstream+limits.url.pathname,request,limits,headers,signal,responseMaxBytes));
  }catch(e){return asError(e);}
 }};
}
export default createAccountWorkerRelay();
