import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import {createAuthService} from '../server/accounts/auth.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const db=new DatabaseSync(':memory:');let auth,origin;
const server=createServer(async(req,res)=>{
 if(await auth.handle(req,res,new URL(req.url,origin)))return;
 if(req.url==='/'&&req.method==='GET'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});res.end('<!doctype html><meta charset=utf-8><title>Local passkey QA</title>');}
 else {res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://localhost:'+server.address().port;
auth=createAuthService({db,origin,allowInsecureLoopback:true});
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'void-auth-024-chrome-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;for(const p of candidates){try{await fs.access(p);chromePath=p;break;}catch{}}
let chrome,socket;
try{
 assert.ok(chromePath,'Chrome required');
 chrome=spawn(chromePath,['--headless=new','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
 let port;for(let i=0;i<80;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await wait(100);}}
 assert.ok(port);const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});
 let seq=0;const pending=new Map();socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result);}};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const id=++seq;pending.set(id,[ok,fail]);socket.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('WebAuthn.enable');
 const virtual=await cdp('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
 await cdp('Page.navigate',{url:origin+'/'});for(let i=0;i<100;i++){if(await ev('document.title==="Local passkey QA"'))break;await wait(50);}
 assert.equal(await ev('isSecureContext'),true);
 const result=await ev(`(async()=>{
  let expectedAccount=null;const send=async(path,body)=>{const r=await fetch('/echiquier/api/auth'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:{...(body===undefined?{}:{'content-type':'application/json','x-echiquier-csrf':'1'}),...(expectedAccount?{'x-echiquier-account':expectedAccount}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});const doc=await r.json();if(!r.ok)throw Error(path+':'+r.status+':'+doc.error);if(Object.hasOwn(doc,'account'))expectedAccount=doc.account?.accountId??null;return doc;};
  const first=await send('/register/options',{pseudo:'Chrome QA'});
  const credential=await navigator.credentials.create({publicKey:PublicKeyCredential.parseCreationOptionsFromJSON(first.options)});
  const enrolled=await send('/register/verify',{challengeId:first.challengeId,response:credential.toJSON()});
  const profile=await send('/session');const jsCookies=document.cookie;
  await send('/logout',{});const loggedOut=await send('/session');
  const login=await send('/login/options',{});
  const assertion=await navigator.credentials.get({publicKey:PublicKeyCredential.parseRequestOptionsFromJSON(login.options)});
  const connected=await send('/login/verify',{challengeId:login.challengeId,response:assertion.toJSON()});
  return {enrolled:!!enrolled.account,recoveryCodeLength:enrolled.recoveryCode.length,initialMatch:profile.account.accountId===enrolled.account.accountId,jsCookies,loggedOut:loggedOut.account===null,loggedIn:connected.account.accountId===enrolled.account.accountId};
 })()`);
 assert.deepEqual(result,{enrolled:true,recoveryCodeLength:43,initialMatch:true,jsCookies:'',loggedOut:true,loggedIn:true});
 const credentials=await cdp('WebAuthn.getCredentials',{authenticatorId:virtual.authenticatorId});assert.equal(credentials.credentials.length,1);assert.equal(credentials.credentials[0].isResidentCredential,true);
 assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,1);
 console.log('PASS Chrome actual navigator.credentials register/login, resident passkey and protected HttpOnly Secure session on localhost with virtual authenticator.');
}finally{
 socket?.close();chrome?.kill();await new Promise(r=>{server.close(r);server.closeAllConnections();});db.close();
 await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});
}
