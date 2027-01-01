// Pages Function caller: only the account API, not the public static site.
import {originPattern,secretPattern,error,asError,validateIngress,allowedHeaders,withinDeadline,forward,RESPONSE_MAX} from '../protocol.mjs';
export function createAccountPagesRelay({timeoutMs=18000,responseMaxBytes=RESPONSE_MAX}={}){
 return {async fetch(request,env){
  const origin=env.ACCOUNT_PUBLIC_ORIGIN,token=env.ACCOUNT_PAGES_TOKEN,binding=env.ACCOUNT_RELAY;
  if(typeof origin!=='string'||!originPattern.test(origin)||typeof token!=='string'||!secretPattern.test(token)||typeof binding?.fetch!=='function')return error(503,'PROXY_UNAVAILABLE');
  try{
   const ip=request.headers.get('cf-connecting-ip'),limits=validateIngress(request,origin,ip);
   const headers=allowedHeaders(request,limits.cookie,{host:limits.url.host,'x-account-pages-token':token,'x-account-pages-ip':ip});
   return await withinDeadline(request,timeoutMs,signal=>forward(binding,origin+limits.url.pathname,request,limits,headers,signal,responseMaxBytes));
  }catch(e){return asError(e);}
 }};
}
export default createAccountPagesRelay();
