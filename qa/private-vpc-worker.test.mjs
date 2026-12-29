import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/private-vpc.mjs';

const origin='https://duel.example-account.workers.dev';
const upstream='http://127.0.0.1:18794';
const secret='A'.repeat(43);
const room='ABCDEF0123456789';
const ip='2001:db8::1';
const request=(path,init={})=>new Request(path.startsWith('http')?path:origin+path,{
 ...init,headers:{'cf-connecting-ip':ip,...init.headers}
});
const fixture=(respond=()=>new Response('{"ok":true}',{headers:{'content-type':'application/json','x-private-arbiter':'1'}}))=>{
 const calls=[];
 const env={PRIVATE_PUBLIC_ORIGIN:origin,PRIVATE_PROXY_TOKEN:secret,PRIVATE_ARBITER:{
   async fetch(req){calls.push(req);return respond(req);}
 }};
 return {env,calls,run:(req)=>worker.fetch(req,env)};
};
function secure(res){
 assert.equal(res.headers.get('cache-control'),'no-store');
 assert.equal(res.headers.get('referrer-policy'),'no-referrer');
 assert.equal(res.headers.get('x-content-type-options'),'nosniff');
 assert.equal(res.headers.get('access-control-allow-origin'),null);
}

test('GET routes use the fixed binding and preserve only a legitimate room query',async()=>{
 const {run,calls}=fixture();
 for(const path of ['/','/?room='+room,'/private.css','/private-client.mjs','/roster',
   '/art/unit/venari-192.webp','/art/ground/fire-96.webp','/rooms/'+room]){
   const res=await run(request(path));
   assert.equal(res.status,200);secure(res);
   assert.equal(calls.at(-1).url,upstream+path);
   assert.equal(calls.at(-1).headers.get('host'),'127.0.0.1:18794');
   assert.equal(calls.at(-1).headers.get('x-private-client-ip'),ip);
   assert.equal(calls.at(-1).headers.get('x-private-proxy-token'),secret);
   assert.equal(calls.at(-1).redirect,'manual');
 }
});

test('POST forwards body and bearer, never cookies or forged forwarding/proxy headers',async()=>{
 const {run,calls}=fixture();
 for(const path of ['/rooms','/rooms/'+room+'/join','/rooms/'+room+'/commands']){
   const res=await run(request(path,{method:'POST',body:'{"version":1}',headers:{
     origin,'content-type':'application/json','authorization':'Bearer '+'B'.repeat(43),
     cookie:'private=secret',host:new URL(origin).host,'x-private-proxy-token':'attacker','x-private-client-ip':'127.0.0.1',
     'x-real-ip':'127.0.0.1','x-forwarded-for':'127.0.0.1','x-forwarded-host':'evil.example','cf-worker':'evil.example'
   }}));
   assert.equal(res.status,200);secure(res);
   const proxied=calls.at(-1);
   assert.equal(proxied.url,upstream+path);
   assert.equal(proxied.headers.get('origin'),origin);
   assert.equal(proxied.headers.get('authorization'),'Bearer '+'B'.repeat(43));
   assert.equal(proxied.headers.get('x-private-client-ip'),ip);
   assert.equal(proxied.headers.get('x-private-proxy-token'),secret);
   for(const name of ['cookie','cf-connecting-ip','x-real-ip','x-forwarded-for','x-forwarded-host','cf-worker'])
     assert.equal(proxied.headers.get(name),null);
   assert.equal(await proxied.text(),'{"version":1}');
 }
});

test('cross-origin POST, mismatched hosts and invalid IPs never reach the binding',async()=>{
 const {run,calls}=fixture();
 for(const req of [
   request('/rooms',{method:'POST',body:'{}'}),
   request('/rooms',{method:'POST',body:'{}',headers:{origin:'https://evil.example'}}),
   request('/roster',{headers:{origin:'null'}}),
   request('http://duel.example-account.workers.dev/'),
   request('https://other.example-account.workers.dev/'),
   request('/',{headers:{host:'evil.example'}}),
   request('/',{headers:{'cf-connecting-ip':''}}),
   request('/',{headers:{'cf-connecting-ip':'1.2.3.4, 5.6.7.8'}}),
   request('/',{headers:{'cf-connecting-ip':'fe80::1%eth0'}})
 ]){
   const res=await run(req);assert.equal(res.status,403);secure(res);
 }
 assert.equal(calls.length,0);
});

test('no other path, method, query or upgrade is proxied',async()=>{
 const {run,calls}=fixture();
 for(const req of [
   request('/?room='+room+'&secret=leak'),
   request('/?room=bad'),
   request('/roster?x=1'),
   request('/rooms/'+room+'?token=secret'),
   request('/rooms/'+room+'/join'),
   request('/rooms',{method:'GET'}),
   request('/rooms',{method:'OPTIONS'}),
   request('/roster',{method:'POST',headers:{origin},body:'{}'}),
   request('/admin'),
   request('/health'),
   request('//evil.example/roster'),
   request('/%2frooms'),
   request('/',{headers:{upgrade:'websocket'}})
 ]){
   const res=await run(req);assert.ok(res.status>=400&&res.status<500);secure(res);
 }
 assert.equal(calls.length,0);
});

test('response preserves arbiter protocol and security headers but strips cookie, cache and CORS',async()=>{
 const {run}=fixture(()=>new Response('{"error":"UNAUTHENTICATED"}',{status:401,headers:{
   'content-type':'application/json','x-private-arbiter':'1','cache-control':'public, max-age=3600',
   'content-security-policy':"default-src 'self'",'set-cookie':'bad=leak',
   'access-control-allow-origin':'*','referrer-policy':'unsafe-url','x-private-proxy-token':'leak'
 }}));
 const res=await run(request('/rooms/'+room,{headers:{authorization:'Bearer '+'C'.repeat(43)}}));
 assert.equal(res.status,401);secure(res);
 assert.equal(res.headers.get('x-private-arbiter'),'1');
 assert.equal(res.headers.get('content-security-policy'),"default-src 'self'");
 assert.equal(res.headers.get('set-cookie'),null);
 assert.equal(res.headers.get('x-private-proxy-token'),null);
 assert.deepEqual(await res.json(),{error:'UNAUTHENTICATED'});
});

test('no secret, invalid origin configuration, missing binding, redirect or exception fail closed',async()=>{
 for(const mutate of [env=>delete env.PRIVATE_PROXY_TOKEN,env=>env.PRIVATE_PROXY_TOKEN='short',
   env=>env.PRIVATE_PUBLIC_ORIGIN='https://example.com',env=>delete env.PRIVATE_ARBITER]){
   const {run,env,calls}=fixture();mutate(env);
   const res=await run(request('/'));assert.equal(res.status,503);secure(res);assert.equal(calls.length,0);
 }
 for(const respond of [()=>new Response(null,{status:302,headers:{location:'https://evil.example'}}),
   ()=>{throw Error('private details');}]){
   const {run}=fixture(respond);
   const res=await run(request('/'));assert.equal(res.status,502);secure(res);
   assert.equal(res.headers.get('location'),null);
   assert.equal(res.headers.get('x-private-arbiter'),null);
   assert.ok(!(await res.text()).includes('private details'));
 }
});

test('POST size limit protects tunnel before forwarding even without Content-Length',async()=>{
 const {run,calls}=fixture();
 const oversized='x'.repeat(4097);
 for(const headers of [{origin,'content-type':'application/json'},
   {origin,'content-type':'application/json','content-length':'4097'}]){
   const res=await run(request('/rooms',{method:'POST',body:oversized,headers}));
   assert.equal(res.status,413);secure(res);
 }
 assert.equal(calls.length,0);
});

test('maintenance pauses only valid room creation and never forwards or marks it as arbiter',async()=>{
 const {run,env,calls}=fixture();
 env.PRIVATE_CREATION_PAUSED='true';
 const create=()=>request('/rooms',{method:'POST',headers:{origin,'content-type':'application/json'},body:'{"version":1,"preset":"intro"}'});
 const held=await run(create());assert.equal(held.status,503);secure(held);
 assert.deepEqual(await held.json(),{error:'MAINTENANCE'});
 assert.equal(held.headers.get('x-private-arbiter'),null);
 const retry=Number(held.headers.get('retry-after'));assert.ok(Number.isInteger(retry)&&retry>=1&&retry<=30);
 assert.equal(calls.length,0);
 // Authentication and existing-room traffic must use the unchanged authorised relay.
 const bearer='Bearer '+'B'.repeat(43);
 for(const path of ['/','/?room='+room,'/private.css','/private-client.mjs','/private-art-catalog.mjs','/roster',
   '/art/unit/venari-192.webp','/art/ground/fire-96.webp','/rooms/'+room]){
   const res=await run(request(path,{headers:{authorization:bearer}}));assert.equal(res.status,200);secure(res);
   assert.equal(calls.at(-1).url,upstream+path);assert.equal(calls.at(-1).headers.get('authorization'),bearer);
   assert.equal(res.headers.get('x-private-arbiter'),'1');
 }
 for(const op of ['join','commands']){
   const path='/rooms/'+room+'/'+op;
   const res=await run(request(path,{method:'POST',headers:{origin,authorization:bearer,'content-type':'application/json'},body:'{"version":1}'}));
   assert.equal(res.status,200);assert.equal(calls.at(-1).url,upstream+path);
   assert.equal(calls.at(-1).headers.get('authorization'),bearer);
   assert.equal(await calls.at(-1).text(),'{"version":1}');
 }
 const prior=calls.length;
 // No surprising coercion: absent, false, boolean true, other casing all remain open.
 for(const value of [undefined,'false',true,'TRUE','1','']){
   env.PRIVATE_CREATION_PAUSED=value;
   const res=await run(create());assert.equal(res.status,200);assert.equal(calls.at(-1).url,upstream+'/rooms');
 }
 assert.equal(calls.length,prior+6);
});

test('maintenance does not weaken existing boundary and body-size validation',async()=>{
 const {run,env,calls}=fixture();
 env.PRIVATE_CREATION_PAUSED='true';
 for(const [req,status] of [
   [request('/rooms',{method:'POST',body:'{}'}),403],
   [request('/rooms',{method:'POST',headers:{origin:'https://evil.example'},body:'{}'}),403],
   [request('/rooms',{method:'POST',headers:{origin,host:'evil.example'},body:'{}'}),403],
   [request('/rooms',{method:'POST',headers:{origin,'cf-connecting-ip':'invalid'},body:'{}'}),403],
   [request('/rooms?bad=1',{method:'POST',headers:{origin},body:'{}'}),404],
   [request('/rooms',{method:'POST',headers:{origin,upgrade:'websocket'},body:'{}'}),404],
   [request('/rooms',{method:'POST',headers:{origin,'content-length':'4097'},body:'{}'}),413],
   [request('/rooms',{method:'POST',headers:{origin},body:'x'.repeat(4097)}),413]
 ]){
   const res=await run(req);assert.equal(res.status,status);secure(res);
   assert.notEqual((await res.json()).error,'MAINTENANCE');assert.equal(res.headers.get('x-private-arbiter'),null);
 }
 delete env.PRIVATE_PROXY_TOKEN;
 const res=await run(request('/rooms',{method:'POST',headers:{origin},body:'{}'}));
 assert.equal(res.status,503);assert.deepEqual(await res.json(),{error:'PROXY_UNAVAILABLE'});
 assert.equal(calls.length,0);
});
