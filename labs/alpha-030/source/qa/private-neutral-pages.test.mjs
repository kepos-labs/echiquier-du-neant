import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {startPrivateServer} from '../server/private-server.mjs';
import {createDeterministicClientEnv} from './private-sync-vm.mjs';
import worker from '../worker/private-vpc.mjs';
import relay from '../pages-neutral/relay.mjs';
import {onRequest as index} from '../pages-neutral/functions/index.js';
import {onRequest as catchAll} from '../pages-neutral/functions/[[path]].js';

const old='https://duels.legacy-account.workers.dev',neutral='https://echiquier-du-neant-duels.pages.dev';
const proxy='A'.repeat(43),bridge='B'.repeat(43),ip='192.0.2.10',room='ABCDEF0123456789';
function req(origin,route,body,more={}){
 const headers=new Headers({'cf-connecting-ip':ip,...(body===undefined?{}:{origin,'content-type':'application/json'}),...more});
 return new Request(origin+route,{method:body===undefined?'GET':'POST',headers,...(body===undefined?{}:{body:typeof body==='string'?body:JSON.stringify(body)})});
}
function fixture(response=()=>new Response('ok',{headers:{'x-private-arbiter':'1','set-cookie':'bad','access-control-allow-origin':'*'}})){
 const pagesCalls=[],vpcCalls=[];
 const workerEnv={PRIVATE_PUBLIC_ORIGIN:old,PRIVATE_PROXY_TOKEN:proxy,PRIVATE_PAGES_ORIGIN:neutral,PRIVATE_PAGES_TOKEN:bridge,PRIVATE_ARBITER:{
  async fetch(r){vpcCalls.push(r);return response(r);}
 }};
 const pagesEnv={PRIVATE_PAGES_ORIGIN:neutral,PRIVATE_PAGES_TOKEN:bridge,PRIVATE_RELAY:{
  async fetch(r){pagesCalls.push(r);return worker.fetch(r,workerEnv);}
 }};
 return {workerEnv,pagesEnv,pagesCalls,vpcCalls,via:r=>relay.fetch(r,pagesEnv),legacy:r=>worker.fetch(r,workerEnv)};
}
function secured(response){
 assert.equal(response.headers.get('cache-control'),'no-store');
 assert.equal(response.headers.get('referrer-policy'),'no-referrer');
 assert.equal(response.headers.get('set-cookie'),null);
 assert.equal(response.headers.get('access-control-allow-origin'),null);
 assert.equal(response.headers.get('location'),null);
 assert.equal(response.headers.get('x-private-pages-token'),null);
 assert.equal(response.headers.get('x-private-proxy-token'),null);
}
test('Pages manifest covers root and all routes without fallback, neutral link and unchanged root client paths',async()=>{
 const manifest=JSON.parse(await readFile(new URL('../pages-neutral/public/_routes.json',import.meta.url),'utf8'));
 assert.deepEqual(manifest,{version:1,include:['/*'],exclude:[]});
 const html=await readFile(new URL('../public/echiquier/index.html',import.meta.url),'utf8');
 assert.match(html,new RegExp('href="'+neutral+'/".*data-private-preview-link'));
 assert.doesNotMatch(html,/\.workers\.dev/i);
 const fallback=await readFile(new URL('../pages-neutral/public/index.html',import.meta.url),'utf8');assert.doesNotMatch(fallback,/\.workers\.dev|\/rooms|private-client\.mjs/i);
 const {pagesEnv,pagesCalls}=fixture();
 assert.equal((await index({request:req(neutral,'/?room='+room),env:pagesEnv})).status,200);
 assert.equal((await catchAll({request:req(neutral,'/private-client.mjs'),env:pagesEnv})).status,200);
 assert.equal(pagesCalls[0].url,neutral+'/?room='+room);
});
test('neutral service-bound requests preserve exact routes, real ingress IP and bearer; no legacy redirect, cookies or proof exposure',async()=>{
 const {via,pagesCalls,vpcCalls}=fixture();
 for(const path of ['/','/?room='+room,'/private.css','/private-client.mjs','/private-art-catalog.mjs','/ultimate-vfx-cursor.mjs','/ultimate-vfx-duel.mjs','/ultimate-vfx-motion.mjs','/tornado-motion.mjs?v=26.0','/art/ground/fire-96.webp','/art/unit/pawn-96.webp','/art/unit/queen-192.webp','/roster','/rooms/'+room]){
  const res=await via(req(neutral,path));assert.equal(res.status,200);secured(res);assert.equal(res.headers.get('x-private-arbiter'),'1');
  assert.equal(pagesCalls.at(-1).url,neutral+path);assert.equal(vpcCalls.at(-1).url,'http://127.0.0.1:18794'+path);
 }
 const auth='Bearer '+'C'.repeat(43),body={version:1};
 const res=await via(req(neutral,'/rooms/'+room+'/commands',body,{authorization:auth,cookie:'x=bad','x-private-pages-ip':'1.1.1.1','x-private-pages-token':'forged','x-private-client-ip':'2.2.2.2','x-private-proxy-token':'spoof','x-real-ip':'3.3.3.3'}));
 assert.equal(res.status,200);secured(res);
 const downstream=pagesCalls.at(-1),upstream=vpcCalls.at(-1);
 assert.equal(downstream.headers.get('x-private-pages-ip'),ip);assert.equal(downstream.headers.get('x-private-pages-token'),bridge);
 assert.equal(downstream.headers.get('origin'),neutral);
 assert.equal(upstream.headers.get('origin'),old);assert.equal(upstream.headers.get('x-private-client-ip'),ip);
 assert.equal(upstream.headers.get('authorization'),auth);assert.equal(upstream.headers.get('x-private-proxy-token'),proxy);
 for(const name of ['cookie','cf-connecting-ip','x-private-pages-ip','x-private-pages-token','x-real-ip'])assert.equal(upstream.headers.get(name),null);
 assert.deepEqual(await upstream.json(),body);
});
test('both layers fail closed on wrong origin, host, IP, route, body, ingress proof, secret reuse or a redirect',async()=>{
 const {via,legacy,workerEnv,pagesEnv,pagesCalls,vpcCalls}=fixture();
 for(const [request,status] of [
  [req(neutral,'/rooms',{}, {origin:old}),403],
  [new Request(neutral+'/rooms',{method:'POST',headers:{'cf-connecting-ip':ip},body:'{}'}),403],
  [req(neutral,'/rooms',{}, {host:'wrong.pages.dev'}),403],
  [req(neutral,'/rooms',{}, {'cf-connecting-ip':'bad-ip'}),403],
  [req('https://abcd.echiquier-du-neant-duels.pages.dev','/roster'),403],
  [req(neutral,'/admin'),404],
  [req(neutral,'/rooms?token=leak',{}),404],
  [req(neutral,'/art/unit/venari-192.webp?x=1'),404],
  [req(neutral,'/rooms','x'.repeat(4097)),413],
  [new Request(neutral+'/roster',{method:'OPTIONS',headers:{'cf-connecting-ip':ip}}),404]
 ]){const r=await via(request);assert.equal(r.status,status);secured(r);}
 assert.equal(pagesCalls.length,0);assert.equal(vpcCalls.length,0);
 const forged=await legacy(req(neutral,'/rooms',{}, {'x-private-pages-token':'X'.repeat(43),'x-private-pages-ip':ip}));
 assert.equal(forged.status,403);assert.equal(vpcCalls.length,0);
 const missing=await legacy(req(neutral,'/rooms',{}));assert.equal(missing.status,403);
 workerEnv.PRIVATE_PAGES_TOKEN=proxy;pagesEnv.PRIVATE_PAGES_TOKEN=proxy;
 const reuse=await via(req(neutral,'/rooms',{}));assert.equal(reuse.status,403);assert.equal(vpcCalls.length,0);
 pagesEnv.PRIVATE_PAGES_TOKEN=bridge;workerEnv.PRIVATE_PAGES_TOKEN=bridge;
 const oldSpoof=await legacy(req(old,'/roster',undefined,{'x-private-pages-token':bridge,'x-private-pages-ip':'1.2.3.4'}));
 assert.equal(oldSpoof.status,200);assert.equal(vpcCalls.at(-1).headers.get('x-private-client-ip'),ip);
 const missingBinding=fixture();delete missingBinding.pagesEnv.PRIVATE_RELAY;assert.equal((await missingBinding.via(req(neutral,'/'))).status,503);
 const badRedirect=fixture(()=>new Response(null,{status:302,headers:{location:old+'/secret'}}));const r=await badRedirect.via(req(neutral,'/'));assert.equal(r.status,502);secured(r);assert.doesNotMatch(await r.text(),/legacy-account/);
});
test('legacy-only pause leaves joins, commands and neutral admissions up; global pause stops both creations',async()=>{
 const {via,legacy,workerEnv,vpcCalls}=fixture();
 workerEnv.PRIVATE_LEGACY_CREATION_PAUSED='true';
 let held=await legacy(req(old,'/rooms',{}));assert.equal(held.status,503);assert.equal((await held.json()).error,'MAINTENANCE');assert.equal(held.headers.get('x-private-arbiter'),null);assert.equal(vpcCalls.length,0);
 assert.equal((await legacy(req(old,'/rooms/'+room+'/join',{}))).status,200);
 assert.equal((await legacy(req(old,'/rooms/'+room+'/commands',{}))).status,200);
 assert.equal((await via(req(neutral,'/rooms',{}))).status,200);
 workerEnv.PRIVATE_CREATION_PAUSED='true';
 for(const [send,origin] of [[legacy,old],[via,neutral]]){
  held=await send(req(origin,'/rooms',{}));assert.equal(held.status,503);assert.equal(held.headers.get('retry-after'),'10');assert.equal(held.headers.get('x-private-arbiter'),null);
 }
 assert.equal(vpcCalls.length,3);
});
test('real local arbiter: old room and seat continue, neutral join, exact origin auth, shared creation quota, new neutral link',async()=>{
 const app=await startPrivateServer({port:0,publicOrigin:old,proxyToken:proxy,maxRoomCreatesPerWindow:1});
 const {via,legacy,workerEnv,vpcCalls}=fixture(async r=>{
  const u=new URL(r.url),target=new URL(u.pathname+u.search,app.url);assert.equal(target.hostname,'127.0.0.1');
  const headers=new Headers(r.headers);headers.set('host',target.host);
  return fetch(target,{method:r.method,headers,body:r.method==='POST'?await r.text():undefined,redirect:'manual'});
 });
 const create={version:1,preset:'intro'};
 try{
  const c=await legacy(req(old,'/rooms',create));assert.equal(c.status,201);const w=await c.json(),path='/rooms/'+w.roomCode;
  const quota=await via(req(neutral,'/rooms',create));assert.equal(quota.status,429);assert.equal((await quota.json()).error,'ROOM_CREATE_LIMIT');
  const bres=await via(req(neutral,path+'/join',{version:1},{'cf-connecting-ip':'192.0.2.11'}));assert.equal(bres.status,201);const b=await bres.json();
  let state=b.state;
  const cmd=async(side,type,extra={})=>{
   const [send,origin,seat]=side==='w'?[legacy,old,w]:[via,neutral,b];
   const response=await send(req(origin,path+'/commands',{version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type,...extra},{authorization:'Bearer '+seat.seatToken,'cf-connecting-ip':side==='w'?ip:'192.0.2.11'}));
   assert.equal(response.status,200);state=await response.json();return state;
  };
  workerEnv.PRIVATE_LEGACY_CREATION_PAUSED='true';
  await cmd('w','SELECT_FRAME',{frame:'mag'});await cmd('b','SELECT_FRAME',{frame:'volt'});
  await cmd('w','SET_READY',{ready:true});await cmd('b','SET_READY',{ready:true});assert.equal(state.status,'playing');
  const replayPayload={version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type:'SUBMIT_ACTION',expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}};
  const move=await legacy(req(old,path+'/commands',replayPayload,{authorization:'Bearer '+w.seatToken}));assert.equal(move.status,200);state=await move.json();assert.equal(state.seq,1);
  const retry=await legacy(req(old,path+'/commands',replayPayload,{authorization:'Bearer '+w.seatToken}));assert.equal((await retry.json()).duplicate,true);
  await cmd('b','SUBMIT_ACTION',{expectedSeq:1,intent:{kind:'spell',spellId:'speed',from:'g7',to:'h5'}});assert.equal(state.seq,2);
  assert.equal((await via(req(neutral,path))).status,401,'Invitation must not authenticate seat');
  const view=await legacy(req(old,path,undefined,{authorization:'Bearer '+w.seatToken}));assert.equal(view.status,200);assert.equal((await view.json()).seq,2);
  const neutralView=await via(req(neutral,path,undefined,{authorization:'Bearer '+b.seatToken,'cf-connecting-ip':'192.0.2.11'}));assert.equal(neutralView.status,200);assert.equal((await neutralView.json()).seq,2);
  const history=path+'/history/1/';
  assert.equal((await via(req(neutral,history+'list'))).status,401);
  const h1=await legacy(req(old,history+'1',undefined,{authorization:'Bearer '+w.seatToken}));assert.equal(h1.status,200);
  const h2=await via(req(neutral,history+'1',undefined,{authorization:'Bearer '+b.seatToken,'cf-connecting-ip':'192.0.2.11'}));assert.equal(h2.status,200);secured(h2);assert.deepEqual(await h1.json(),await h2.json());
  assert.equal((await via(req(neutral,history+'1?x=1',undefined,{authorization:'Bearer '+b.seatToken}))).status,404);
  const html=await via(req(neutral,'/?room='+w.roomCode,undefined,{'cf-connecting-ip':'192.0.2.12'}));assert.equal(html.status,200);secured(html);assert.doesNotMatch(await html.text(),/\.workers\.dev|legacy-account/);
  const js=await via(req(neutral,'/private-client.mjs',undefined,{'cf-connecting-ip':'192.0.2.12'}));assert.equal(js.status,200);const source=await js.text();assert.doesNotMatch(source,/\.workers\.dev|legacy-account/);assert.ok(source.includes("location.origin+'/?room='"),'Invitation uses current browser origin');
  const newRoom=await via(req(neutral,'/rooms',create,{'cf-connecting-ip':'192.0.2.12'}));assert.equal(newRoom.status,201);
  assert.notEqual((await newRoom.json()).roomCode,w.roomCode);
  // Admission maintenance does not suppress existing-room replay or rematch.
  // Therefore a drain must count finished rooms until they expire, too.
  workerEnv.PRIVATE_CREATION_PAUSED='true';
  const paused=await via(req(neutral,'/rooms',create,{'cf-connecting-ip':'192.0.2.13'}));
  assert.equal(paused.status,503);assert.equal((await paused.json()).error,'MAINTENANCE');
  await cmd('b','RESIGN');assert.equal(state.status,'finished');
  await cmd('w','SET_REMATCH',{accept:true});
  await cmd('b','SET_REMATCH',{accept:true});assert.equal(state.round,2);assert.equal(state.status,'playing');
  assert.equal(state.seq,0);assert.equal(state.roomCode,w.roomCode);
  const resumed=await via(req(neutral,path,undefined,{authorization:'Bearer '+b.seatToken,'cf-connecting-ip':'192.0.2.11'}));
  assert.equal((await resumed.json()).round,2);
  assert.ok(vpcCalls.every(r=>new URL(r.url).origin==='http://127.0.0.1:18794'));
 }finally{await app.close();}
});

test('actual private client in neutral-origin fixture creates neutral invitation and cannot see the old-origin seat',async()=>{
 const app=await startPrivateServer({port:0,publicOrigin:old,proxyToken:proxy});
 const {via,legacy}=fixture(async r=>{
  const u=new URL(r.url),target=new URL(u.pathname+u.search,app.url);
  const headers=new Headers(r.headers);headers.set('host',target.host);
  return fetch(target,{method:r.method,headers,body:r.method==='POST'?await r.text():undefined,redirect:'manual'});
 });
 const key='void-chess.private.session.v1';
 const browser=(origin,send,clientIp,initialPath='/')=>createDeterministicClientEnv({origin,initialPath,fetchHook:async(path,options)=>{
  const headers=new Headers(options.headers||{});headers.set('cf-connecting-ip',clientIp);
  if(options.method==='POST')headers.set('origin',origin);
  return send(new Request(origin+path,{method:options.method,headers,body:options.body}));
 }});
 try{
  const host=browser(old,legacy,'192.0.2.20');await host.runClient();host.getEl('createForm').onsubmit({preventDefault(){}});await host.waitForIdle();
  const oldSeat=JSON.parse(host.sessionStorage.getItem(key));assert.ok(oldSeat?.token);
  const guest=browser(neutral,via,'192.0.2.21','/?room='+oldSeat.code);await guest.runClient();
  assert.equal(guest.sessionStorage.getItem(key),null);assert.equal(guest.getEl('entry').hidden,false);
  guest.getEl('joinForm').onsubmit({preventDefault(){}});await guest.waitForIdle();
  const guestSeat=JSON.parse(guest.sessionStorage.getItem(key));assert.equal(guestSeat.code,oldSeat.code);assert.equal(guestSeat.seat,'b');assert.notEqual(guestSeat.token,oldSeat.token);
  assert.equal(guest.getEl('invite').value,neutral+'/?room='+oldSeat.code);
  await host.advanceBy(host.activePollDelay());assert.equal(JSON.parse(host.sessionStorage.getItem(key)).token,oldSeat.token);
  const newHost=browser(neutral,via,'192.0.2.22');await newHost.runClient();newHost.getEl('createForm').onsubmit({preventDefault(){}});await newHost.waitForIdle();
  const neutralSeat=JSON.parse(newHost.sessionStorage.getItem(key));assert.notEqual(neutralSeat.code,oldSeat.code);
  assert.equal(newHost.getEl('invite').value,neutral+'/?room='+neutralSeat.code);
  assert.doesNotMatch(newHost.getEl('invite').value,/workers\.dev|token/i);
 }finally{await app.close();}
});
test('modern black host and colour swap survive both neutral relay hops with no credential exposure',async()=>{
 const app=await startPrivateServer({port:0,publicOrigin:old,proxyToken:proxy});
 const {via,vpcCalls}=fixture(async r=>{const u=new URL(r.url),target=new URL(u.pathname+u.search,app.url),headers=new Headers(r.headers);headers.set('host',target.host);return fetch(target,{method:r.method,headers,body:r.method==='POST'?await r.text():undefined,redirect:'manual'});});
 try{
  const creation={version:1,preset:'intro',hostColor:'b'};let response=await via(req(neutral,'/rooms',creation));assert.equal(response.status,201);secured(response);const host=await response.json();assert.equal(host.seat,'b');assert.equal(host.state.hostSeat,'b');
  const path='/rooms/'+host.roomCode;response=await via(req(neutral,path+'/join',{version:1},{'cf-connecting-ip':'192.0.2.11'}));assert.equal(response.status,201);secured(response);const guest=await response.json();assert.equal(guest.seat,'w');
  const swap={version:1,actionId:randomUUID(),expectedVersion:guest.state.roomVersion,type:'SET_SIDE',color:'w'};response=await via(req(neutral,path+'/commands',swap,{authorization:'Bearer '+host.seatToken}));assert.equal(response.status,200);secured(response);const body=await response.json();assert.equal(body.localSeat,'w');assert.equal(body.hostSeat,'w');assert.doesNotMatch(JSON.stringify(body),new RegExp(host.seatToken+'|'+guest.seatToken));
  response=await via(req(neutral,path,undefined,{authorization:'Bearer '+guest.seatToken,'cf-connecting-ip':'192.0.2.11'}));assert.equal(response.status,200);secured(response);assert.equal((await response.json()).localSeat,'b');assert.equal(vpcCalls.at(-1).headers.get('authorization'),'Bearer '+guest.seatToken);
 }finally{await app.close();}
});
