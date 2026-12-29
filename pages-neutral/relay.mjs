import {pagesOriginPattern,secretPattern,validClientIp,validIngress,error,route,boundedBody,relayResponse} from '../worker/private-relay-protocol.mjs';

// Pages Function: entire dedicated project is a same-origin relay.
// No static fallback on error, arbitrary destinations, redirects, cookies or CORS.
export default {
 async fetch(request,env){
  const origin=env.PRIVATE_PAGES_ORIGIN,token=env.PRIVATE_PAGES_TOKEN;
  if(typeof origin!=='string'||!pagesOriginPattern.test(origin)||typeof token!=='string'||!secretPattern.test(token)||typeof env.PRIVATE_RELAY?.fetch!=='function')return error(503,'PROXY_UNAVAILABLE');
  const url=new URL(request.url),ip=request.headers.get('cf-connecting-ip');
  if(!validIngress(request,origin)||!validClientIp(ip))return error(403,'ACCESS_BARRIER');
  if(request.headers.has('upgrade')||!route(url,request.method))return error(404,'NOT_FOUND');
  const headers=new Headers({host:url.host,'x-private-pages-token':token,'x-private-pages-ip':ip});
  for(const name of ['origin','authorization','content-type']){
   const value=request.headers.get(name);
   if(value!==null)headers.set(name,value);
  }
  try{
   const body=request.method==='POST'?await boundedBody(request):undefined;
   if(body===null)return error(413,'BODY_TOO_LARGE');
   // The URL remains neutral at the service-binding hop; the binding—not DNS—
   // selects the Worker. Only the authenticated Worker may call the VPC.
   const target=new Request(origin+url.pathname+url.search,{method:request.method,headers,redirect:'manual',...(body!==undefined?{body}:{})});
   return relayResponse(await env.PRIVATE_RELAY.fetch(target));
  }catch{return error(502,'PROXY_RESPONSE');}
 }
};
