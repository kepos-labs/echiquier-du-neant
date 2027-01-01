import {test} from 'node:test';import assert from 'node:assert/strict';import {startFourServer} from '../server/four-server.mjs';
const origin='https://four.example.invalid',proxyToken='X'.repeat(43),prefix='/api/four';
test('public-style gateway requires separate proof and verified client IP with same-origin mutation',async t=>{
 const s=await startFourServer({publicOrigin:origin,proxyToken,port:0,maxRequestsPerMinute:2});t.after(()=>s.close());const request=(path,method,extra={},body)=>fetch(s.url+prefix+path,{method,headers:{'x-four-proxy-token':proxyToken,'x-four-client-ip':'2001:db8:1:2::1',...extra,...(body===undefined?{}:{'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 assert.equal((await fetch(s.url+prefix+'/capabilities')).status,403);
 assert.equal((await request('/capabilities','GET',{'x-four-proxy-token':'Y'.repeat(43)})).status,403);
 assert.equal((await request('/rooms','POST',{}, {mode:'ffa',topology:'cross'})).status,403);
 assert.equal((await request('/rooms','POST',{origin:'https://evil.invalid'}, {mode:'ffa',topology:'cross'})).status,403);
 assert.equal((await request('/capabilities','GET',{'x-four-client-ip':'broken'})).status,403);
 assert.equal((await request('/capabilities','GET')).status,200);
 const created=await request('/rooms','POST',{origin}, {mode:'ffa',topology:'cross'});assert.equal(created.status,201);const room=await created.json();assert.match(room.roomCode,/^[A-F0-9]{16}$/);
 assert.equal((await request('/capabilities','GET',{'x-four-client-ip':'2001:0db8:0001:0002::4','x-forwarded-for':'192.0.2.1'})).status,429);
 assert.equal((await request('/capabilities','GET',{'x-four-client-ip':'192.0.2.10'})).status,200);
 assert.equal((await request('/rooms/'+room.roomCode,'GET',{'x-four-client-ip':'192.0.2.10',authorization:'Bearer '+room.seatToken})).status,200);
});
test('public-style gate config never enables local static dev or incomplete secrets/origins',async()=>{
 for(const opts of [{publicOrigin:origin},{proxyToken},{publicOrigin:'http://four.example.invalid',proxyToken},{publicOrigin:origin,proxyToken,serveGame:true}])await assert.rejects(startFourServer(opts),/gateway|proxy|origin|static/i);
});
