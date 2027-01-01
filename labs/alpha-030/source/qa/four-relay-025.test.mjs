import test from 'node:test';
import assert from 'node:assert/strict';
const origin='https://four-staging-example.pages.dev',bridge='a'.repeat(43),proxy='b'.repeat(43),bearer='c'.repeat(43),code='AABBCCDDEEFF0011',prefix='/api/four',room='/rooms/'+code;
const url=p=>origin+prefix+p;
const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8',...extra}});
const input=(p,method='GET',body,headers={})=>new Request(url(p),{method,headers:{'cf-connecting-ip':'2001:db8::1',...(method==='POST'?{origin,'content-type':'application/json','sec-fetch-site':'same-origin'}:{}),...headers},...(body===undefined?{}:{body:typeof body==='string'||body instanceof Uint8Array?body:JSON.stringify(body)})});
async function fixture({backend=()=>json({ok:true}),pageOptions={},workerOptions={},pageEnv={},workerEnv={}}={}){
 const {createFourPagesRelay}=await import('../four-relay/pages/relay.mjs'),{createFourWorkerRelay}=await import('../four-relay/worker.mjs'),hops=[];
 const page=createFourPagesRelay(pageOptions),worker=createFourWorkerRelay(workerOptions);
 const we={FOUR_PUBLIC_ORIGIN:origin,FOUR_PAGES_TOKEN:bridge,FOUR_PROXY_TOKEN:proxy,FOUR_SERVICE:{fetch:async r=>{hops.push(r);return backend(r);}},...workerEnv};
 const pe={FOUR_PUBLIC_ORIGIN:origin,FOUR_PAGES_TOKEN:bridge,FOUR_RELAY:{fetch:async r=>{hops.push(r);return worker.fetch(r,we);}},...pageEnv};
 return {hops,call:r=>page.fetch(r,pe),direct:r=>worker.fetch(r,we)};
}
test('all five exact routes, bridge and IP rebuilt, bearer only on protected room, no cookies',async()=>{
 let body;const f=await fixture({backend:async r=>{if(r.method==='POST')body=await r.json();return json({ok:true},201,{'access-control-allow-origin':'*','server':'private','location':'https://evil.invalid'});}});
 for(const [path,method,payload,auth] of [['/capabilities','GET'],['/rooms','POST',{mode:'solo',topology:'cross',claim:bearer}], [room+'/join','POST',{claim:bearer}],[room,'GET',undefined,'Bearer '+bearer],[room+'/commands','POST',{actionId:'fixture'},'Bearer '+bearer]]){
  const r=await f.call(input(path,method,payload,{...(auth?{authorization:auth}:{}),cookie:'session=private',referer:'https://private.invalid/secret','x-four-pages-token':'spoof','x-four-pages-ip':'9.9.9.9','x-four-client-ip':'9.9.9.9','x-four-proxy-token':'spoof'}));assert.equal(r.status,201);assert.deepEqual(await r.json(),{ok:true});
  const [a,b]=f.hops.slice(-2);assert.equal(a.url,url(path));assert.equal(b.url,'http://127.0.0.1:8791'+prefix+path);assert.equal(a.headers.get('x-four-pages-token'),bridge);assert.equal(a.headers.get('x-four-pages-ip'),'2001:db8::1');assert.equal(b.headers.get('x-four-proxy-token'),proxy);assert.equal(b.headers.get('x-four-client-ip'),'2001:db8::1');assert.equal(b.headers.get('x-four-pages-token'),null);
  for(const hop of [a,b]){assert.equal(hop.headers.get('authorization'),auth??null);assert.equal(hop.headers.get('cookie'),null);assert.equal(hop.headers.get('referer'),null);assert.equal(hop.redirect,'manual');}
  if(payload)assert.deepEqual(body,payload);assert.match(r.headers.get('cache-control'),/no-store/);for(const n of ['access-control-allow-origin','server','location','set-cookie'])assert.equal(r.headers.get(n),null);
 }
 assert.equal(f.hops.length,10);
});
test('reject wrong path/method/query/hash, foreign origin, spoofed client IP, missing or wrong bearer before binding',async()=>{
 const f=await fixture(),bad=[input('/capabilities?'),input('/capabilities?x=1'),input('/capabilities#fragment'),input('/capabilities','POST',{}),input('/rooms'),input(room.toLowerCase(), 'GET',undefined,{authorization:'Bearer '+bearer}),input(room+'/join'),input('/rooms','OPTIONS'),input(room),input(room,'GET',undefined,{authorization:'Bearer bogus'}),input('/rooms','POST',{}, {authorization:'Bearer '+bearer}),input('/rooms','POST',{}, {origin:'https://evil.invalid'}),input('/rooms','POST',{}, {'sec-fetch-site':'cross-origin'}),input('/rooms','POST',{}, {'content-type':'text/plain'}),input('/rooms','POST',{}, {'content-encoding':'gzip'}),input('/capabilities','GET',undefined,{upgrade:'websocket'}),input('/capabilities','GET',undefined,{'cf-connecting-ip':'invalid'}),input('/capabilities','GET',undefined,{host:'evil.invalid'}),input('/capabilities','GET',undefined,{'content-length':'1'}),input('/%63apabilities')];
 for(const req of bad){const r=await f.call(req);assert.ok(r.status>=400,req.url);assert.equal(r.headers.get('access-control-allow-origin'),null);}assert.equal(f.hops.length,0);
});
test('direct worker requires independent service proof, fixed origin and valid client IP',async()=>{
 const f=await fixture();for(const h of [{'x-four-pages-ip':'192.0.2.1'},{'x-four-pages-token':proxy,'x-four-pages-ip':'192.0.2.1'},{'x-four-pages-token':bridge,'x-four-pages-ip':'bogus'}])assert.equal((await f.direct(new Request(url('/capabilities'),{headers:h}))).status,403);
 assert.equal((await f.direct(new Request('https://wrong.workers.dev/api/four/capabilities',{headers:{'x-four-pages-token':bridge,'x-four-pages-ip':'192.0.2.1'}}))).status,403);assert.equal(f.hops.length,0);
 assert.equal((await (await fixture({workerEnv:{FOUR_PROXY_TOKEN:bridge}})).call(input('/capabilities'))).status,503);
});
test('4KiB body and fatal UTF-8/JSON object, bounded stream/response, no automatic retry',async()=>{
 const f=await fixture();for(const body of ['{','[1]','null','',new Uint8Array([0xC0,0xAF])])assert.equal((await f.call(input('/rooms','POST',body))).status,400);
 assert.equal((await f.call(input('/rooms','POST','x'.repeat(4097)))).status,413);assert.equal((await f.call(input('/rooms','POST','{}',{'content-length':'3'}))).status,413);assert.equal(f.hops.length,0);
 const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(4096));c.enqueue(new Uint8Array(1));c.close();}});const r=new Request(url('/rooms'),{method:'POST',headers:{origin,'content-type':'application/json','cf-connecting-ip':'192.0.2.1'},body:stream,duplex:'half'});assert.equal((await f.call(r)).status,413);assert.equal(f.hops.length,0);
 assert.equal((await f.call(input('/rooms','POST',{x:'a'.repeat(4088)}))).status,200);
 const large=await fixture({workerOptions:{responseMaxBytes:32},backend:()=>json({x:'x'.repeat(100)})});assert.equal((await large.call(input('/capabilities'))).status,502);
 let calls=0;const slow=await fixture({workerOptions:{timeoutMs:10},pageOptions:{timeoutMs:100},backend:()=>{calls++;return new Promise(()=>{});}});assert.equal((await slow.call(input('/rooms','POST',{}))).status,504);assert.equal(calls,1);
});
test('preserve JSON status/error and Retry-After; reject redirection, HTML, invalid JSON and Set-Cookie',async()=>{
 const f=await fixture({backend:()=>json({error:'ROOM_CAPACITY'},429,{'retry-after':'10'})});const r=await f.call(input('/capabilities'));assert.equal(r.status,429);assert.equal(r.headers.get('retry-after'),'10');assert.deepEqual(await r.json(),{error:'ROOM_CAPACITY'});
 for(const backend of [()=>new Response(null,{status:302,headers:{location:'https://evil.invalid'}}),()=>new Response('<html>',{headers:{'content-type':'text/html'}}),()=>new Response('{',{headers:{'content-type':'application/json'}}),()=>json({ok:true},200,{'set-cookie':'other=secret'})]){const r=await (await fixture({backend})).call(input('/capabilities'));assert.equal(r.status,502);assert.equal(r.headers.get('location'),null);assert.equal(r.headers.get('set-cookie'),null);}
});
