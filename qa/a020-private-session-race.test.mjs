import test from 'node:test';
import assert from 'node:assert/strict';
import {startPrivateServer} from '../server/private-server.mjs';
import {createDeterministicClientEnv} from './private-sync-vm.mjs';
const sessionKey='void-chess.private.session.v1';
async function create(app){
 const res=await fetch(app.url+'/rooms',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({version:1,preset:'intro'})});
 assert.equal(res.status,201);const data=await res.json();return {code:data.roomCode,seat:data.seat,token:data.seatToken};
}
const defer=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
async function waitFor(fn){const until=Date.now()+2000;while(!fn()&&Date.now()<until)await new Promise(r=>setTimeout(r,5));assert.ok(fn(),'timed out waiting for expected UI state');}
test('A020: expired poll for the departed lobby must not forget a newly admitted seat',async()=>{
 let time=1000000;const app=await startPrivateServer({now:()=>time});
 const held=defer(),started=defer();let armed=false;
 try{
  const old=await create(app);
  const env=createDeterministicClientEnv({origin:app.url,initialSession:old,fetchHook:async(path,o,run)=>{
   if(armed&&path==='/rooms/'+old.code&&o.method==='GET'){
    started.resolve();await held.promise;const r=await run();assert.equal(r.status,404);return r;
   }
   return run();
  }});
  await env.runClient();armed=true;
  const poll=env.advanceBy(env.activePollDelay());await started.promise;
  env.getEl('leaveLobby').onclick();assert.equal(env.sessionStorage.getItem(sessionKey),null);
  time+=31_000;
  env.getEl('createForm').onsubmit({preventDefault(){}});
  await waitFor(()=>!!env.sessionStorage.getItem(sessionKey)&&!env.getEl('lobby').hidden);
  const next=JSON.parse(env.sessionStorage.getItem(sessionKey));assert.notEqual(next.code,old.code);
  held.resolve();await poll;await env.waitForIdle();
  assert.deepEqual(JSON.parse(env.sessionStorage.getItem(sessionKey)),next,'late old-room expiry must not erase the next seat');
  assert.equal(env.getEl('lobby').hidden,false);
  assert.match(env.getEl('connection').textContent,/Arbitre connect/);
  const actual=await fetch(app.url+'/rooms/'+next.code,{headers:{authorization:'Bearer '+next.token}});assert.equal(actual.status,200);
 }finally{held.resolve();await app.close();}
});
test('A020: leave is disabled during an in-flight lobby command',async()=>{
 const app=await startPrivateServer();const started=defer(),held=defer();
 try{
  const initial=await create(app);
  const env=createDeterministicClientEnv({origin:app.url,initialSession:initial,fetchHook:async(path,o,run)=>{
   if(path.endsWith('/commands')){started.resolve();await held.promise;}
   return run();
  }});
  await env.runClient();
  env.getEl('frame').value='mag';env.getEl('frame').onchange();await Promise.race([started.promise,new Promise((_,reject)=>setTimeout(()=>reject(Error(JSON.stringify(env.fetchCalls.map(c=>[c.method,c.path]))+' '+env.getEl('connection').textContent+' '+env.getEl('message').textContent)),1000))]);
  assert.equal(env.getEl('leaveLobby').disabled,true,'cannot discard a seat while its command is running');
  env.getEl('leaveLobby').onclick();assert.deepEqual(JSON.parse(env.sessionStorage.getItem(sessionKey)),initial);
  held.resolve();await env.waitForIdle();
  assert.equal(env.getEl('leaveLobby').disabled,false);
  assert.equal(env.getEl('frame').value,'mag');
  env.getEl('leaveLobby').onclick();assert.equal(env.sessionStorage.getItem(sessionKey),null);
 }finally{held.resolve();await app.close();}
});
test('A020: a command retry from an expired seat cannot be redirected into its replacement room',async()=>{
 let time=1000000;const app=await startPrivateServer({now:()=>time});
 const pollHeld=defer(),pollStarted=defer(),commandHeld=defer(),commandStarted=defer();let armed=false;
 try{
  const old=await create(app);
  const env=createDeterministicClientEnv({origin:app.url,initialSession:old,fetchHook:async(path,o,run)=>{
   if(armed&&path==='/rooms/'+old.code&&o.method==='GET'){
    pollStarted.resolve();await pollHeld.promise;const r=await run();assert.equal(r.status,404);return r;
   }
   if(path==='/rooms/'+old.code+'/commands'&&o.method==='POST'){
    commandStarted.resolve();await commandHeld.promise;throw new TypeError('simulated dropped command');
   }
   return run();
  }});
  await env.runClient();armed=true;
  const poll=env.advanceBy(env.activePollDelay());await pollStarted.promise;
  env.getEl('frame').value='mag';env.getEl('frame').onchange();await commandStarted.promise;
  time+=31_000;pollHeld.resolve();await poll;
  assert.equal(env.sessionStorage.getItem(sessionKey),null,'expired old room was forgotten');
  env.getEl('createForm').onsubmit({preventDefault(){}});
  await waitFor(()=>!!env.sessionStorage.getItem(sessionKey)&&!env.getEl('lobby').hidden);
  const next=JSON.parse(env.sessionStorage.getItem(sessionKey));assert.notEqual(next.code,old.code);
  commandHeld.resolve();await env.waitForIdle();
  assert.equal(env.fetchCalls.filter(c=>c.method==='POST'&&c.path.endsWith('/commands')).length,1,'no retry against the replacement session');
  assert.equal(env.getEl('frame').value,'');
  assert.deepEqual(JSON.parse(env.sessionStorage.getItem(sessionKey)),next);
  const actual=await fetch(app.url+'/rooms/'+next.code,{headers:{authorization:'Bearer '+next.token}});assert.equal(actual.status,200);assert.equal((await actual.json()).seats.w.frame,null);
 }finally{pollHeld.resolve();commandHeld.resolve();await app.close();}
});
for(const [kind,badReply] of [
 ['non-arbiter JSON',()=>new Response(JSON.stringify({status:'ok'}),{status:200,headers:{'content-type':'application/json'}})],
 ['proxy HTML',()=>new Response('<html>ok</html>',{status:200,headers:{'content-type':'text/html'}})],
 ['incomplete arbiter JSON',()=>new Response(JSON.stringify({status:'ok'}),{status:201,headers:{'content-type':'application/json','x-private-arbiter':'1'}})]
])test('A020: '+kind+' success cannot consume a pending admission claim',async()=>{
 const app=await startPrivateServer();let altered=false,committedCode=null;
 try{
  const env=createDeterministicClientEnv({origin:app.url,fetchHook:async(path,o,run)=>{
   const response=await run();
   if(path==='/rooms'&&o.method==='POST'&&!altered&&response.ok){
    altered=true;committedCode=(await response.json()).roomCode;
    return badReply();
   }
   return response;
  }});
  await env.runClient();env.getEl('createForm').onsubmit({preventDefault(){}});await env.waitForIdle();
  assert.ok(altered);
  assert.equal(env.sessionStorage.getItem(sessionKey),null,'a proxy response is not a seat admission');
  assert.ok(env.sessionStorage.getItem(sessionKey+'.pending'),'keep the original recovery claim');
  await env.advanceBy(env.activePollDelay());
  const next=JSON.parse(env.sessionStorage.getItem(sessionKey));assert.equal(next?.code,committedCode);
  assert.equal(env.getEl('lobby').hidden,false);
  assert.equal(env.sessionStorage.getItem(sessionKey+'.pending'),null);
  const claims=env.fetchCalls.filter(c=>c.method==='POST'&&c.path==='/rooms').map(c=>c.body.claim);
  assert.equal(claims.length,2);assert.equal(claims[0],claims[1]);
 }finally{await app.close();}
});
test('A020 round 2: a malformed live projection must not poison the current room version',async()=>{
 const app=await startPrivateServer();let corrupt=false;
 try{
  const initial=await create(app);
  const env=createDeterministicClientEnv({origin:app.url,initialSession:initial,fetchHook:async(path,o,run)=>{
   const response=await run();
   if(corrupt&&path==='/rooms/'+initial.code&&response.ok){
    corrupt=false;const data=await response.json();data.roomVersion++;delete data.seats;
    return new Response(JSON.stringify(data),{status:200,headers:response.headers});
   }
   return response;
  }});
  await env.runClient();corrupt=true;
  await env.advanceBy(env.activePollDelay());
  assert.equal(env.getEl('connection').classList.contains('offline'),true,'bad projection is a recoverable connection fault');
  assert.equal(JSON.parse(env.sessionStorage.getItem(sessionKey)).code,initial.code);
  await env.advanceBy(env.activePollDelay());
  assert.match(env.getEl('connection').textContent,/Arbitre connect/);
  env.getEl('frame').value='mag';env.getEl('frame').onchange();await env.waitForIdle();
  assert.equal(env.getEl('frame').value,'mag','valid lobby version recovers and accepts a new command');
 }finally{await app.close();}
});
