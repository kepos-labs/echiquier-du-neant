import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/qa-seed'){res.setHeader('content-type','text/html');res.end('<!doctype html><title>QA synthetic seed</title>');return;}let p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});let socket;
try{
 let port;for(let i=0;i<80;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}
 if(!port)throw Error('CDP not ready');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});let id=0,pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr)}
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
 const select=(id,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(id)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');




 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')&&document.getElementById('profileBalance')?.textContent==='0'");
 await ev("(async()=>{const {openProfileAuthority}=await import('/echiquier/profile-authority.mjs?v=21.1');const a=await openProfileAuthority({migration:'probe'});a.close();return true})()");
 await click('journeySolo');await click('chooseProgression');await until("!document.getElementById('start').disabled");
 // A genuine IndexedDB readwrite transaction in another connection keeps the app's read pending.
 await ev("(async()=>{const db=await new Promise((ok,fail)=>{const r=indexedDB.open('echiquier-du-neant-profile-authority-v1',1);r.onsuccess=()=>ok(r.result);r.onerror=fail});window.holdDb=db;window.keep=true;window.held=false;const tx=db.transaction('profile','readwrite'),store=tx.objectStore('profile');const loop=()=>{const req=store.get('current');req.onsuccess=()=>{window.held=true;if(window.keep)loop()}};loop();window.holdDone=new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=fail});return true})()");
 await until("window.held");
 await click('start');await until("document.getElementById('start').disabled&&document.getElementById('game').hidden");
 await click('journeyBack');await click('chooseDiscovery');
 assert.equal(await ev("document.getElementById('start').disabled"),false,'Découverte doit rester jouable pendant une lecture IDB réellement en attente');
 await click('start');await until("!document.getElementById('game').hidden");
 assert.ok(await ev("window.keep&&document.getElementById('playTrack').value==='discovery'&&!document.getElementById('game').hidden"));
 await ev("(async()=>{window.keep=false;await window.holdDone;window.holdDb.close();return true})()");
 const state=await ev("(async()=>{const {openProfileAuthority}=await import('/echiquier/profile-authority.mjs?v=21.1');const a=await openProfileAuthority({migration:'probe'});try{return await a.read()}finally{a.close()}})()");
 assert.equal(state.counter,0);assert.equal(state.profile.balance,0);assert.equal(state.profile.ledger.length,0);
 assert.ok(await ev("!document.getElementById('game').hidden&&document.getElementById('playTrack').value==='discovery'"));
 // Once the blocker is gone, a genuinely new progression start and settlement work normally.
 await click('restart');await click('journeyBack');await click('chooseProgression');await until("!document.getElementById('start').disabled");await click('start');await until("!document.getElementById('game').hidden");
 await click('abandon');await click('yesAbandon');await until("document.getElementById('rewardText').textContent.includes('+0 Vestiges')");
 const subsequent=await ev("(async()=>{const {openProfileAuthority}=await import('/echiquier/profile-authority.mjs?v=21.1');const a=await openProfileAuthority({migration:'probe'});try{return await a.read()}finally{a.close()}})()");
 assert.equal(subsequent.counter,1);assert.equal(subsequent.profile.ledger.length,1);
 assert.deepEqual(errors,[]);
 console.log('PASS Discovery starts with real pending IDB read; stale progression start discarded after release, no profile write');
}finally{socket?.close();chrome.kill();server.close();await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
