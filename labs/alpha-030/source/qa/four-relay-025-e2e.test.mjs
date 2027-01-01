// Real loopback arbiter + actual relay implementations. Only VPC transport is adapted to ephemeral port.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {request} from 'node:http';
import {startFourServer} from '../server/four-server.mjs';
import {createFourPagesRelay} from '../four-relay/pages/relay.mjs';
import {createFourWorkerRelay} from '../four-relay/worker.mjs';
const secret=()=>randomBytes(32).toString('base64url'),origin='https://four-e2e-example.pages.dev',bridge=secret(),proof=secret(),prefix='/api/four';
const directHeaders={'x-four-proxy-token':proof,'x-four-client-ip':'192.0.2.1',origin};
const safeLog=logs=>{assert.equal(logs.length,0,'relay/service must not emit diagnostic output containing requests');};
test('real Four backend via Pages and Worker: capabilities, four seats, all ready, legal move, replay, origin and proof',async t=>{
 // Fixed minute for the burst: wall-clock boundary could reset the real bucket mid-test.
 let clock=600000;const app=await startFourServer({publicOrigin:origin,proxyToken:proof,maxRequestsPerMinute:20,now:()=>clock});t.after(()=>app.close());
 const worker=createFourWorkerRelay(),page=createFourPagesRelay(),logs=[],original=Object.fromEntries(['log','warn','error','info','debug'].map(k=>[k,console[k]]));
 for(const k of Object.keys(original))console[k]=(...args)=>logs.push(args);t.after(()=>{for(const k of Object.keys(original))console[k]=original[k];});
 let hop1=0,hop2=0;
 const vpc={fetch:async r=>{
  hop2++;const u=new URL(r.url);assert.equal(u.origin,'http://127.0.0.1:8791');assert.equal(r.headers.get('host'),'127.0.0.1:8791');assert.equal(r.headers.get('x-four-proxy-token'),proof);assert.equal(r.headers.get('x-four-pages-token'),null);assert.match(r.headers.get('x-four-client-ip'),/^(?:192\.0\.2\.|2001:db8:)/);assert.equal(r.headers.get('cookie'),null);assert.equal(r.headers.get('referer'),null);
  const h=new Headers(r.headers);h.set('host',new URL(app.url).host);return fetch(app.url+u.pathname,{method:r.method,headers:h,redirect:'manual',signal:r.signal,...(r.method==='POST'?{body:await r.arrayBuffer()}:{})});
 }};
 const we={FOUR_PUBLIC_ORIGIN:origin,FOUR_PAGES_TOKEN:bridge,FOUR_PROXY_TOKEN:proof,FOUR_SERVICE:vpc};
 const pe={FOUR_PUBLIC_ORIGIN:origin,FOUR_PAGES_TOKEN:bridge,FOUR_RELAY:{fetch:async r=>{hop1++;assert.equal(r.headers.get('x-four-pages-token'),bridge);assert.equal(r.headers.get('x-four-proxy-token'),null);assert.equal(r.headers.get('cookie'),null);return worker.fetch(r,we);}}};
 const call=async(path,{body,token,ip='192.0.2.1',headers={}}={})=>{
  const r=await page.fetch(new Request(origin+prefix+path,{method:body===undefined?'GET':'POST',headers:{'cf-connecting-ip':ip,cookie:'unrelated=secret','x-four-proxy-token':'forged','x-four-client-ip':'9.9.9.9',referer:'https://redacted.invalid/private',...(body===undefined?{}:{origin,'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})}),pe);
  assert.match(r.headers.get('cache-control'),/no-store/);assert.equal(r.headers.get('set-cookie'),null);assert.equal(r.headers.get('access-control-allow-origin'),null);const data=await r.json();const serialized=JSON.stringify(data);assert.ok(!serialized.includes(bridge)&&!serialized.includes(proof));return {http:r.status,...data};
 };
 const ok=x=>{assert.ok([200,201].includes(x.http),'unexpected status '+x.http+' '+x.error);return x;};
 assert.equal(ok(await call('/capabilities')).version,1);const before=hop2;
 assert.equal((await call('/rooms',{body:{mode:'ffa',topology:'cross'},headers:{origin:'https://wrong.invalid'}})).http,403);assert.equal(hop2,before);
 for(const headers of [{},{...directHeaders,'x-four-proxy-token':bridge},{...directHeaders,'x-four-client-ip':'bad'},{...directHeaders,origin:'https://wrong.invalid'},{...directHeaders,host:'wrong.invalid'}])assert.equal(await new Promise((resolve,reject)=>{const req=request(app.url+prefix+'/capabilities',{headers},r=>{r.resume();r.on('end',()=>resolve(r.statusCode));});req.on('error',reject);req.end();}),403);
 const hostClaim=secret(),host=ok(await call('/rooms',{body:{mode:'ffa',topology:'cross',claim:hostClaim}}));assert.equal(ok(await call('/rooms',{body:{mode:'ffa',topology:'cross',claim:hostClaim}})).seatToken,host.seatToken);const path='/rooms/'+host.roomCode,players=[host];
 for(let i=2;i<=4;i++)players.push(ok(await call(path+'/join',{body:{claim:secret()},ip:'192.0.2.'+i})));
 assert.equal(new Set(players.map(x=>x.seatToken)).size,4);assert.equal((await call(path,{token:secret()})).http,401);assert.equal((await call(path)).http,401);
 const get=p=>call(path,{token:p.seatToken,ip:'192.0.2.'+(players.indexOf(p)+1)});const command=(p,body)=>call(path+'/commands',{body,token:p.seatToken,ip:'192.0.2.'+(players.indexOf(p)+1)});
 let state=players.at(-1).state;
 for(const p of players){state=ok(await command(p,{type:'SET_READY',actionId:randomUUID(),expectedVersion:state.roomVersion,ready:true}));}
 assert.equal(state.status,'playing');const actor=players.find(p=>p.seat===state.turn);state=ok(await get(actor));const intent=state.legal.find(i=>i.kind==='move');assert.ok(intent);const body={type:'SUBMIT_ACTION',actionId:randomUUID(),expectedVersion:state.roomVersion,expectedSeq:state.seq,intent};
 const moved=ok(await command(actor,body));assert.equal(moved.seq,1);assert.equal(ok(await command(actor,body)).duplicate,true);assert.equal(ok(await get(actor)).seq,1);
 for(const p of players){const projection=JSON.stringify(ok(await get(p)));assert.ok(!projection.includes(hostClaim));for(const q of players)assert.ok(!projection.includes(q.seatToken));}
 // The real server canonicalizes a verified IPv6 /64 instead of trusting arbitrary forwarded IP.
 for(let i=1;i<=20;i++)ok(await call('/capabilities',{ip:'2001:db8:1:2::'+i.toString(16)}));
 assert.equal((await call('/capabilities',{ip:'2001:db8:1:2::99',headers:{'x-forwarded-for':'192.0.2.99'}})).http,429);ok(await call('/capabilities',{ip:'2001:db8:1:3::1'}));
 clock+=60000;ok(await call('/capabilities',{ip:'2001:db8:1:2::99'}));
 assert.ok(hop1>=hop2&&hop2>30);safeLog(logs);
});
