import test from 'node:test';
import assert from 'node:assert/strict';
const origin='https://account-staging-example.pages.dev',bridge='a'.repeat(43),proxy='b'.repeat(43);
const validToken='c'.repeat(43),ceremony='d'.repeat(43);
const account='b52e25d9-fbee-48bc-87b0-6c8f95dfb046';
const full=p=>origin+'/echiquier/api'+p;
const json=(body,status=200,headers=new Headers())=>{headers.set('content-type','application/json; charset=utf-8');return new Response(JSON.stringify(body),{status,headers});};
const input=(p,method='GET',body,headers={})=>new Request(full(p),{method,headers:{'cf-connecting-ip':'2001:db8::1',...((p.startsWith('/progression')||p==='/export')?{'x-echiquier-account':account}:{}),...(method==='POST'?{origin,'content-type':'application/json','x-echiquier-csrf':'1','sec-fetch-site':'same-origin'}:{}),...headers},...(body!==undefined?{body:typeof body==='string'?body:JSON.stringify(body)}:{})});
async function fixture({backend=()=>json({ok:true}),pageOptions={},workerOptions={},pageEnv={},workerEnv={}}={}){
 const {createAccountPagesRelay}=await import('../account-relay/pages/relay.mjs');
 const {createAccountWorkerRelay}=await import('../account-relay/worker.mjs');
 const hops=[],page=createAccountPagesRelay(pageOptions),worker=createAccountWorkerRelay(workerOptions);
 const we={ACCOUNT_PUBLIC_ORIGIN:origin,ACCOUNT_PAGES_TOKEN:bridge,ACCOUNT_PROXY_TOKEN:proxy,ACCOUNT_SERVICE:{fetch:async r=>{hops.push({hop:2,request:r});return backend(r);}},...workerEnv};
 const pe={ACCOUNT_PUBLIC_ORIGIN:origin,ACCOUNT_PAGES_TOKEN:bridge,ACCOUNT_RELAY:{fetch:async r=>{hops.push({hop:1,request:r});return worker.fetch(r,we);}},...pageEnv};
 return {hops,call:r=>page.fetch(r,pe),direct:r=>worker.fetch(r,we)};
}
test('exact two-hop RPC, authentic client proof+cookies and multiple Set-Cookie preserved, no extra credentials',async()=>{
 const responseHeaders=new Headers({'access-control-allow-origin':'*','server':'private.internal','location':'https://evil.invalid'});
 const set1='__Host-echiquier-session='+validToken+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=604800';
 const set2='__Host-echiquier-ceremony=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0; Expires=Wed, 21 Oct 2015 07:28:00 GMT';
 responseHeaders.append('set-cookie',set1);responseHeaders.append('set-cookie',set2);
 let forwardedBody=null;
 const f=await fixture({backend:async r=>{forwardedBody=await r.json();return json({account:{pseudo:'QA'},recoveryCode:'test-only'},200,responseHeaders);}});
 const req=input('/auth/register/verify','POST',{challengeId:'qa',response:{test:true}},{cookie:'other-secret=not-for-auth; __Host-echiquier-session='+validToken+'; __Host-echiquier-ceremony='+ceremony,authorization:'Bearer unrelated','x-account-pages-token':'spoof','x-account-pages-ip':'9.9.9.9','x-account-proxy-token':'spoof','x-account-client-ip':'9.9.9.9',referer:'https://private.invalid/secret'});
 const response=await f.call(req);assert.equal(response.status,200);assert.deepEqual(await response.json(),{account:{pseudo:'QA'},recoveryCode:'test-only'});
 assert.equal(f.hops.length,2);const [one,two]=f.hops.map(x=>x.request);
 assert.equal(one.url,full('/auth/register/verify'));assert.equal(two.url,'http://127.0.0.1:8792/echiquier/api/auth/register/verify');
 assert.equal(one.headers.get('x-account-pages-token'),bridge);assert.equal(one.headers.get('x-account-pages-ip'),'2001:db8::1');
 assert.equal(two.headers.get('x-account-proxy-token'),proxy);assert.equal(two.headers.get('x-account-client-ip'),'2001:db8::1');assert.equal(two.headers.get('x-account-pages-token'),null);
 for(const r of [one,two]){
  assert.equal(r.headers.get('origin'),origin);assert.equal(r.headers.get('x-echiquier-csrf'),'1');assert.equal(r.headers.get('cookie'),'__Host-echiquier-session='+validToken+'; __Host-echiquier-ceremony='+ceremony);
  assert.equal(r.headers.get('authorization'),null);assert.equal(r.headers.get('referer'),null);assert.equal(r.redirect,'manual');
 }
 assert.deepEqual(forwardedBody,{challengeId:'qa',response:{test:true}});
 assert.deepEqual(response.headers.getSetCookie(),[set1,set2]);
 assert.match(response.headers.get('cache-control'),/no-store/);assert.equal(response.headers.get('access-control-allow-origin'),null);assert.equal(response.headers.get('location'),null);assert.equal(response.headers.get('server'),null);
});
test('allowlist, no CORS/query/upgrade, exact Origin CSRF, explicit content type and valid IP enforced before binding',async()=>{
 const f=await fixture();
 const invalid=[
  input('/auth/session?secret=x'),input('/auth/session?'),input('/progression/../health'),input('/auth/session','POST',{}),input('/auth/register/options'),input('/progression','POST',{}),
  input('/auth/session','OPTIONS'),input('/auth/session','GET',undefined,{origin:'https://evil.invalid'}),
  input('/auth/login/options','POST',{}, {origin:'https://evil.invalid'}),input('/auth/login/options','POST',{}, {'x-echiquier-csrf':''}),
  input('/auth/login/options','POST',{}, {'sec-fetch-site':'cross-site'}),input('/auth/login/options','POST',{}, {'content-type':'text/plain'}),
  input('/auth/login/options','POST',{}, {'content-encoding':'gzip'}),input('/auth/session','GET',undefined,{upgrade:'websocket'}),
  input('/auth/session','GET',undefined,{'cf-connecting-ip':'unknown'}),input('/auth/session','GET',undefined,{host:'evil.invalid'}),
  input('/auth/session','GET',undefined,{cookie:'__Host-echiquier-session='+validToken+'; __Host-echiquier-session='+ceremony}),
  new Request('https://evil.invalid/echiquier/api/auth/session',{headers:{'cf-connecting-ip':'127.0.0.1'}})
 ];
 for(const req of invalid){const r=await f.call(req);assert.ok(r.status>=400,req.url);assert.equal(r.headers.get('access-control-allow-origin'),null);}
 assert.equal(f.hops.length,0);
 for(const route of ['/auth/session','/auth/passkeys','/progression','/export'])assert.equal((await f.call(input(route))).status,200);
 for(const route of ['/auth/register/options','/auth/register/verify','/auth/login/options','/auth/login/verify','/auth/recover','/auth/passkey/options','/auth/passkey/verify','/auth/passkeys/revoke','/auth/logout','/auth/logout-all','/auth/recovery/rotate','/auth/delete-account','/progression/purchase','/progression/renew','/progression/start','/progression/submit','/progression/abandon','/progression/offerDraw'])assert.equal((await f.call(input(route,'POST',{}))).status,200);
});
test('Worker direct invocation requires distinct bridge proof and exact same origin',async()=>{
 const f=await fixture();const make=(url=full('/auth/session'),headers={})=>new Request(url,{headers:{'x-account-pages-ip':'2001:db8::1',...headers}});
 for(const req of [make(),make(full('/auth/session'),{'x-account-pages-token':proxy}),make('https://unknown.workers.dev/echiquier/api/auth/session',{'x-account-pages-token':bridge}),make(full('/auth/session'),{'x-account-pages-token':bridge,'x-account-pages-ip':'bad'})]){
  assert.equal((await f.direct(req)).status,403);
 }
 assert.equal(f.hops.length,0);
 const f2=await fixture({workerEnv:{ACCOUNT_PROXY_TOKEN:bridge}});
 assert.equal((await f2.call(input('/auth/session'))).status,503);
 assert.equal(f2.hops.length,1);
});
test('bounded auth/progression request bodies, response bytes, timeout, and no retry on timeout',async()=>{
 const f=await fixture();
 assert.equal((await f.call(input('/auth/login/options','POST','x'.repeat(65537)))).status,413);
 assert.equal((await f.call(input('/progression/submit','POST','x'.repeat(4097)))).status,413);
 assert.equal((await f.call(input('/auth/login/options','POST','{}',{'content-length':'65537'}))).status,413);
 assert.equal((await f.call(input('/auth/session','GET',undefined,{'content-length':'1'}))).status,400);
 assert.equal(f.hops.length,0);
 const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(4096));c.enqueue(new Uint8Array(1));c.close();}});
 const req=new Request(full('/progression/submit'),{method:'POST',headers:{'cf-connecting-ip':'2001:db8::1',origin,'x-echiquier-csrf':'1','x-echiquier-account':account,'content-type':'application/json'},body:stream,duplex:'half'});
 assert.equal((await f.call(req)).status,413);assert.equal(f.hops.length,0);
 const large=await fixture({workerOptions:{responseMaxBytes:32},backend:()=>json({tooLong:'x'.repeat(100)})});
 assert.equal((await large.call(input('/auth/session'))).status,502);
 let calls=0;
 const stalled=await fixture({pageOptions:{timeoutMs:100},workerOptions:{timeoutMs:20},backend:()=>{calls++;return new Promise(()=>{});}});
 assert.equal((await stalled.call(input('/progression/submit','POST',{}))).status,504);assert.equal(calls,1);
});
test('preserve valid upstream errors/retry after but reject redirects, non-JSON, hostile cookies and disabled config',async()=>{
 const err=await fixture({backend:()=>json({error:'REAUTH_REQUIRED'},429,new Headers({'retry-after':'7','access-control-allow-origin':'*'}))});const r=await err.call(input('/auth/session'));assert.equal(r.status,429);assert.deepEqual(await r.json(),{error:'REAUTH_REQUIRED'});assert.equal(r.headers.get('retry-after'),'7');
 const redirect=await fixture({backend:()=>new Response(null,{status:302,headers:{location:'https://evil.invalid'}})});
 const refused=await redirect.call(input('/auth/session'));assert.equal(refused.status,502);assert.equal(refused.headers.get('location'),null);
 const html=await fixture({backend:()=>new Response('<html>upstream</html>',{status:200,headers:{'content-type':'text/html'}})});assert.equal((await html.call(input('/auth/session'))).status,502);
 for(const cookie of ['other=x; Path=/; Secure; HttpOnly; SameSite=Strict','__Host-echiquier-session='+validToken+'; Domain=.pages.dev; Path=/; Secure; HttpOnly; SameSite=Strict','__Host-echiquier-session='+validToken+'; Path=/; HttpOnly; SameSite=Strict']){
  const hostile=await fixture({backend:()=>json({ok:true},200,new Headers({'set-cookie':cookie}))});const response=await hostile.call(input('/auth/session'));assert.equal(response.status,502);assert.equal(response.headers.has('set-cookie'),false);
 }
 const disabled=await fixture({pageEnv:{ACCOUNT_PAGES_TOKEN:''}});assert.equal((await disabled.call(input('/auth/session'))).status,503);assert.equal(disabled.hops.length,0);
});
test('Workers getAll Set-Cookie fallback preserves separate headers, never splits commas',async()=>{
 const first='__Host-echiquier-session='+validToken+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=604800';
 const second='__Host-echiquier-ceremony=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0; Expires=Wed, 21 Oct 2015 07:28:00 GMT';
 const h=new Headers({'content-type':'application/json'});h.append('set-cookie',first);h.append('set-cookie',second);
 const fallbackHeaders={has:n=>h.has(n),get:n=>h.get(n),getAll:n=>{assert.equal(n,'Set-Cookie');return [first,second];}};
 const f=await fixture({backend:()=>{const r=json({ok:true});return {status:r.status,headers:fallbackHeaders,body:r.body,get bodyUsed(){return r.bodyUsed;}};}});
 assert.deepEqual((await f.call(input('/auth/session'))).headers.getSetCookie(),[first,second]);
 const foldedHeaders={has:n=>h.has(n),get:n=>h.get(n)};
 const broken=await fixture({backend:()=>{const r=json({ok:true});return {status:r.status,headers:foldedHeaders,body:r.body,get bodyUsed(){return r.bodyUsed;}};}});
 const denied=await broken.call(input('/auth/session'));assert.equal(denied.status,502);assert.equal(denied.headers.has('set-cookie'),false);
});
test('expected account UUID travels unchanged at both hops and cannot replace auth; missing progression/export rejected',async()=>{
 const f=await fixture({backend:r=>json({seen:r.headers.get('x-echiquier-account')})});
 const view=await f.call(input('/progression'));assert.equal(view.status,200);assert.deepEqual(await view.json(),{seen:account});
 const [one,two]=f.hops.map(x=>x.request);for(const h of [one,two])assert.equal(h.headers.get('x-echiquier-account'),account);
 const login=await f.call(input('/auth/login/options','POST',{}, {'x-echiquier-account':account}));assert.deepEqual(await login.json(),{seen:account});
 assert.deepEqual(await (await f.call(input('/auth/session'))).json(),{seen:null});
 const count=f.hops.length;
 for(const req of [input('/progression','GET',undefined,{'x-echiquier-account':''}),input('/export','GET',undefined,{'x-echiquier-account':'not-uuid'}),input('/auth/login/options','POST',{}, {'x-echiquier-account':'forged'})]){
  const r=await f.call(req);assert.equal(r.status,409);assert.equal((await r.json()).error,'ACCOUNT_CHANGED');
 }
 assert.equal(f.hops.length,count);
});

test('dedicated primary staging origin works but hash/branch Pages preview aliases are fail-closed',async()=>{
 const f=await fixture();assert.equal((await f.call(input('/auth/session'))).status,200);
 for(const alias of ['https://abc123.account-staging-example.pages.dev','https://development.account-staging-example.pages.dev']){
  const preview=await fixture({pageEnv:{ACCOUNT_PUBLIC_ORIGIN:alias},workerEnv:{ACCOUNT_PUBLIC_ORIGIN:alias}});
  const r=await preview.call(new Request(alias+'/echiquier/api/auth/session',{headers:{'cf-connecting-ip':'192.0.2.1'}}));assert.equal(r.status,503);assert.equal(preview.hops.length,0);
 }
});
