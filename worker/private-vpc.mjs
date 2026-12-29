import {timingSafeEqual} from 'node:crypto';
import {workerOriginPattern,pagesOriginPattern,secretPattern,validClientIp,validIngress,error,route,boundedBody,relayResponse} from './private-relay-protocol.mjs';

// Fixed relay to a single VPC Service. Never uses global fetch.
const upstream='http://127.0.0.1:18794';
const encoder=new TextEncoder();
const matchesSecret=(a,b)=>typeof a==='string'&&typeof b==='string'&&secretPattern.test(a)&&secretPattern.test(b)&&timingSafeEqual(encoder.encode(a),encoder.encode(b));

export default {
 async fetch(request,env){
  const origin=env.PRIVATE_PUBLIC_ORIGIN,secret=env.PRIVATE_PROXY_TOKEN;
  if(typeof origin!=='string'||!workerOriginPattern.test(origin)||typeof secret!=='string'||
    !secretPattern.test(secret)||typeof env.PRIVATE_ARBITER?.fetch!=='function')return error(503,'PROXY_UNAVAILABLE');
  const url=new URL(request.url),neutral=env.PRIVATE_PAGES_ORIGIN;
  const viaPages=typeof neutral==='string'&&pagesOriginPattern.test(neutral)&&url.origin===neutral;
  // Only the Pages Service Binding holding a distinct bridge secret may present
  // neutral traffic. Never accept caller IP/proof headers on the legacy route.
  if(viaPages&&(!matchesSecret(request.headers.get('x-private-pages-token'),env.PRIVATE_PAGES_TOKEN)||env.PRIVATE_PAGES_TOKEN===secret))return error(403,'ACCESS_BARRIER');
  const ip=request.headers.get(viaPages?'x-private-pages-ip':'cf-connecting-ip');
  if(!validIngress(request,viaPages?neutral:origin)||!validClientIp(ip))return error(403,'ACCESS_BARRIER');

  if(request.headers.has('upgrade')||!route(url,request.method))return error(404,'NOT_FOUND');

  const headers=new Headers({
   host:new URL(upstream).host,'x-private-proxy-token':secret,'x-private-client-ip':ip
  });
  for(const name of ['content-type','authorization']){
   const value=request.headers.get(name);
   if(value!==null)headers.set(name,value);
  }
  // After verifying the public origin at each hop, present the exact existing
  // arbiter origin. No server reconfiguration or browser redirect is required.
  if(request.headers.has('origin'))headers.set('origin',origin);
  try{
   const body=request.method==='POST'?await boundedBody(request):undefined;
   if(body===null)return error(413,'BODY_TOO_LARGE');
   // Drain only new-room admissions; existing seats and all other routes stay live.
   if((env.PRIVATE_CREATION_PAUSED==='true'||!viaPages&&env.PRIVATE_LEGACY_CREATION_PAUSED==='true')&&request.method==='POST'&&url.pathname==='/rooms')return error(503,'MAINTENANCE',10);
   const target=new Request(upstream+url.pathname+url.search,{
    method:request.method,headers,redirect:'manual',
    ...(body!==undefined?{body}:{})
   });
   const result=await env.PRIVATE_ARBITER.fetch(target);
   return relayResponse(result);
  }catch{
   return error(502,'PROXY_RESPONSE');
  }
 }
};
