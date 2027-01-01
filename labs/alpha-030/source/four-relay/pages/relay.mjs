// Pages Function caller: only the four-seat API, not the public static site.
import {originPattern,secretPattern,error,asError,validateIngress,allowedHeaders,withinDeadline,forward,RESPONSE_MAX} from '../protocol.mjs';
export function createFourPagesRelay({timeoutMs=18000,responseMaxBytes=RESPONSE_MAX}={}){
 return {async fetch(request,env){
  const origin=env.FOUR_PUBLIC_ORIGIN,token=env.FOUR_PAGES_TOKEN,binding=env.FOUR_RELAY;
  if(typeof origin!=='string'||!originPattern.test(origin)||typeof token!=='string'||!secretPattern.test(token)||typeof binding?.fetch!=='function')return error(503,'PROXY_UNAVAILABLE');
  try{
   const ip=request.headers.get('cf-connecting-ip'),limits=validateIngress(request,origin,ip);
   const headers=allowedHeaders(request,limits,{host:limits.url.host,'x-four-pages-token':token,'x-four-pages-ip':ip});
   return await withinDeadline(request,timeoutMs,signal=>forward(binding,origin+limits.url.pathname,request,limits,headers,signal,responseMaxBytes));
  }catch(e){return asError(e);}
 }};
}
export default createFourPagesRelay();
