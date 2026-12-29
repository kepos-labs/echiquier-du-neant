import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import worker from '../worker/private-vpc.mjs';
import {startPrivateServer} from '../server/private-server.mjs';
import {createDeterministicClientEnv} from './private-sync-vm.mjs';

test('creation paused by actual relay preserves pending claim and recovers when admission resumes',async()=>{
 const origin='https://duel.example-account.workers.dev',token=randomBytes(32).toString('base64url');
 const app=await startPrivateServer({port:0,publicOrigin:origin,proxyToken:token});
 const forwarded=[],claimAttempts=[];
 const env={PRIVATE_PUBLIC_ORIGIN:origin,PRIVATE_PROXY_TOKEN:token,PRIVATE_CREATION_PAUSED:'true',PRIVATE_ARBITER:{
  async fetch(req){
   const source=new URL(req.url),target=new URL(source.pathname+source.search,app.url);
   assert.equal(target.hostname,'127.0.0.1');
   const headers=new Headers(req.headers);headers.set('host',target.host);
   const body=req.method==='POST'?await req.text():undefined;
   forwarded.push({method:req.method,path:target.pathname});
   return fetch(target,{method:req.method,headers,body,redirect:'manual'});
  }
 }};
 const client=createDeterministicClientEnv({origin,fetchHook:async(path,options)=>{
  const headers=new Headers(options.headers||{});headers.set('cf-connecting-ip','192.0.2.1');headers.set('origin',origin);
  if(options.method==='POST'&&path==='/rooms')claimAttempts.push(JSON.parse(options.body).claim);
  return worker.fetch(new Request(origin+path,{method:options.method,headers,body:options.body}),env);
 }});
 try{
  await client.runClient();
  client.getEl('createForm').onsubmit({preventDefault(){}});
  await client.waitForIdle();
  const key='void-chess.private.session.v1',pending=JSON.parse(client.sessionStorage.getItem(key+'.pending'));
  assert.ok(pending?.claim);assert.equal(client.sessionStorage.getItem(key),null);
  assert.match(client.getEl('connection').textContent,/Maintenance du Conclave/);
  assert.match(client.getEl('message').textContent,/Création temporairement suspendue/);
  assert.equal(forwarded.filter(x=>x.method==='POST').length,0);
  assert.ok(client.activePollDelay()>=2000);
  await client.advanceBy(client.activePollDelay());
  assert.equal(forwarded.filter(x=>x.method==='POST').length,0);
  assert.equal(JSON.parse(client.sessionStorage.getItem(key+'.pending')).claim,pending.claim);
  env.PRIVATE_CREATION_PAUSED='false';
  await client.advanceBy(client.activePollDelay());
  assert.ok(JSON.parse(client.sessionStorage.getItem(key))?.code);
  assert.equal(client.sessionStorage.getItem(key+'.pending'),null);
  assert.equal(client.getEl('lobby').hidden,false);
  assert.equal(forwarded.filter(x=>x.method==='POST'&&x.path==='/rooms').length,1);
  assert.equal(claimAttempts.length,3);assert.ok(claimAttempts.every(c=>c===pending.claim));
 }finally{await app.close();}
});
