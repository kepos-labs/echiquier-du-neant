import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
import {freshProfile,settleMatch,beginMatch,purchase,PROFILE_KEY} from '../public/echiquier/progression.mjs';
import {newGame} from '../public/echiquier/engine.mjs?v=21.1';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/echiquier/profile-gates.mjs'){res.setHeader('content-type','text/javascript');res.end('export const PROFILE_AUTHORITY_ENABLED=false;export const PROFILE_IMPORT_ENABLED=false;');return;}let p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});let socket,other;
try{
 let port;for(let i=0;i<80;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}
 if(!port)throw Error('CDP not ready');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});let id=0,pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr)}
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
 const select=(id,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(id)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');

 const fresh=freshProfile(),date='2026-12-28';
 let unlocked=fresh;
 for(let i=0;i<3;i++){const g=newGame('mag','volt','7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',{kitLevels:{w:1,b:1}});unlocked=settleMatch(unlocked,beginMatch(unlocked,'mag',{id:'fixture-'+i}),g,'finished',date);}
 const valkyr=purchase(unlocked,'valkyr',1,date);
 let mastered=purchase(unlocked,'mag',2,date);mastered=purchase(mastered,'mag',3,date);
 const raw=JSON.stringify(fresh);
 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");
 const target=await cdp('Target.createTarget',{url:origin+'/echiquier/'});
 const others=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 other=new WebSocket(others.find(t=>t.id===target.targetId).webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{other.onopen=ok;other.onerror=fail});
 let oid=0;const ops=new Map();other.onmessage=e=>{const m=JSON.parse(e.data);if(ops.has(m.id)){const [ok,fail]=ops.get(m.id);ops.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
 const cdp2=(method,params={})=>new Promise((ok,fail)=>{const n=++oid;ops.set(n,[ok,fail]);other.send(JSON.stringify({id:n,method,params}));});
 const ev2=async expression=>{const r=await cdp2('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until2=async expr=>{for(let i=0;i<100;i++){if(await ev2(expr))return;await wait(50);}throw Error('Second tab timeout: '+expr);};
 // Query the platform queue, not UI labels: a status update does not establish IPC request order.
 const lockQueueExpression="(async()=>{const {held,pending}=await navigator.locks.query();const k="+JSON.stringify(PROFILE_KEY)+";return {held:held.filter(l=>l.name===k),pending:pending.filter(l=>l.name===k)}})()";
 async function expectQueue(order){
  await until2("(async()=>{const q=await "+lockQueueExpression+";return q.held.length===1&&q.pending.length==="+order.length+"})()");
  const {held,pending}=await ev2(lockQueueExpression);
  assert.ok(held[0].clientId);
  assert.deepEqual(pending.map(l=>l.clientId===held[0].clientId?'B':'A'),order,'Ordre des clients dans la file exclusive');
  assert.ok([...held,...pending].every(l=>l.mode==='exclusive'));
 }

 await cdp2('Page.enable');await cdp2('Runtime.enable');await cdp2('DOM.enable');
 await until2("document.getElementById('previewW')?.textContent.includes('Attraction')");await ev2("document.getElementById('journeySolo').click();document.getElementById('chooseProgression').click()");
 for(const [fixture,frame,blockedEvent] of [[valkyr,'valkyr',true],[mastered,'mag',false]]){
  await ev('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+','+JSON.stringify(JSON.stringify(fixture))+')');
  await cdp('Page.reload',{ignoreCache:true});await until("document.getElementById('profileBalance')?.textContent==='"+fixture.balance+"'");
  if(blockedEvent)await ev("window.addEventListener('storage',e=>e.stopImmediatePropagation(),true)");
  await click('journeySolo');await click('chooseProgression');await select('whiteFrame',frame);await select('blackFrame','volt');await click('start');
  await until("!document.getElementById('game').hidden&&document.querySelectorAll('.square').length===64");
  await ev2("document.getElementById('openShop').click()");
  assert.ok(await ev2("document.getElementById('profileImportUnavailable').disabled&&!document.getElementById('profileImportDialog')&&!document.getElementById('profileImportFile')"));
  await ev2("document.getElementById('profileImportUnavailable').click()");
  // Simulate external/legacy mutation explicitly, not an available 0.17 import action.
  await ev2('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+','+JSON.stringify(raw)+')');
  await until('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')==='+JSON.stringify(raw));
  await click('abandon');await click('yesAbandon');
  await until("document.getElementById('rewardText').textContent.includes('Le profil local a changé')");
  assert.equal(await ev('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),raw);
  assert.equal(await ev("document.getElementById('retryReward').hidden"),true);
  assert.equal(await ev("(async()=>{const {exportProfile}=await import('./profile-transfer.mjs?v=21.1');return JSON.parse(exportProfile(localStorage)).profile.balance})()"),0);
  await ev2("document.getElementById('closeShop').click()");
 }
 // A normal legitimate settlement remains available while the second tab cannot initiate import.
 await ev('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+','+JSON.stringify(JSON.stringify(valkyr))+')');
 await cdp('Page.reload',{ignoreCache:true});await until("document.getElementById('profileBalance')?.textContent==='"+valkyr.balance+"'");
 await click('journeySolo');await click('chooseProgression');await select('whiteFrame','valkyr');await select('blackFrame','volt');await click('start');
 await until("!document.getElementById('game').hidden&&document.querySelectorAll('.square').length===64");
 await ev2("document.getElementById('openShop').click()");
 await ev2("window.held=false;void navigator.locks.request("+JSON.stringify(PROFILE_KEY)+",()=>new Promise(r=>{window.releaseProfile=r;window.held=true}));true");await until2("window.held");await expectQueue([]);
 await click('abandon');await click('yesAbandon');await until("document.getElementById('rewardText').textContent.includes('Vérification')");await expectQueue(['A']);
 await ev2("document.getElementById('profileImportUnavailable').click()");
 await expectQueue(['A']); // No second request can originate from the unavailable import.
 await ev2("window.releaseProfile();true");
 await until("document.getElementById('rewardText').textContent.includes('+0 Vestiges')");
 await until2("JSON.parse(localStorage.getItem("+JSON.stringify(PROFILE_KEY)+")).ledger.length==="+(valkyr.ledger.length+1));
 const finalProfile=JSON.parse(await ev('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'));
 assert.equal(finalProfile.ledger.length,valkyr.ledger.length+1);assert.equal(finalProfile.kits.valkyr,1);
 assert.equal(await ev("(async()=>{const {exportProfile}=await import('./profile-transfer.mjs?v=21.1');return !!exportProfile(localStorage)})()"),true);
 assert.deepEqual(errors,[]);
 console.log('PASS A23f two real tabs: import unavailable, known external replacement guard, no import queued, normal settlement and export');
}finally{socket?.close();other?.close();chrome.kill();server.close();await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
