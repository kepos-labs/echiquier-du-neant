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




 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')&&document.getElementById('profileBalance')?.textContent==='0'");await click('journeySolo');await click('chooseDiscovery');
 const enter=async()=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});};
 const key=async(k,code,number)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:number});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:number});};
 const focus=selector=>ev(`document.querySelector(${JSON.stringify(selector)}).focus()`);
 const screen=async name=>{if(!process.env.L18_SCREEN_DIR)return;await wait(250);await fs.mkdir(process.env.L18_SCREEN_DIR,{recursive:true});const shot=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(process.env.L18_SCREEN_DIR,name+'.png'),Buffer.from(shot.data,'base64'));};
 const failures=[];const check=(actual,expected,label)=>{try{assert.equal(actual,expected,label)}catch(e){failures.push(e.message)}};
 const active=()=>ev("document.activeElement?.dataset.frame||document.activeElement?.className||document.activeElement?.id");
 // Real keyboard activation from the tier trigger (not direct focus into
 // hidden/secondary content): enter navigates into that tier's actual list.
 await focus('#rosterTiers .tier-trigger');check(await ev("document.activeElement.classList.contains('tier-trigger')"),true,'focus preview never moves focus');await enter();
 check(await active(),'mag','keyboard Enter into P1 must make first frame reachable directly');
 if(await active()!=='mag')await focus('#tierFrames .tier-frame-trigger[data-frame="mag"]');
 await enter();check(await ev("document.activeElement.classList.contains('codex-card-body')"),true,'keyboard Enter frame must reach its scrollable detail, not another frame');await screen('codex-desktop');
 // If the original implementation is still active, actual Tab switches frame.
 if(!await ev("document.activeElement.classList.contains('codex-card-body')")){await key('Tab','Tab',9);console.log('old keyboard Tab destination',await active(),await ev("document.getElementById('codexFrameCard').dataset.frame"));}
 await key('Escape','Escape',27);await key('Escape','Escape',27);
 await click('journeyBack');await click('chooseProgression');await until("document.querySelector('#previewW .preview-locked')");
 check((await ev("document.querySelector('#previewW .preview-locked .preview-spell-meta').textContent")).includes('Boutique'),true,'white locked indicates purchase');
 check((await ev("document.querySelector('#previewB .preview-locked .preview-spell-meta').textContent")).includes('Hors kit du duel'),true,'black locked denotes match kit not purchase');
 await click('openShop');await until("document.getElementById('shopBalance').textContent==='0'&&document.querySelector('[data-frame=mag] .shop-detail-trigger')");
 const mag='#shopCards [data-frame=mag]';await focus(mag+' .shop-detail-trigger');await until("!document.getElementById('shop-detail-mag').hidden");
 check(await ev(`document.querySelector('${mag} .shop-buy').textContent.includes('Il manque 60')`),true,'visible deficit when disabled purchase');await screen('shop-desktop');
 check(await ev(`document.querySelector('${mag} .shop-detail-spell').textContent.includes('Débloqué')`),true,'owned spell status shown in detail');
 check(await ev(`document.querySelectorAll('${mag} .shop-detail-spell')[1].textContent.includes('60 Vestiges')`),true,'locked spell price shown in detail');
 check(await ev(`document.querySelectorAll('${mag} .shop-detail-spell')[2].textContent.includes('Ultime')`),true,'same ultimate terminology');
 check(await ev(`document.querySelector('${mag} .shop-detail-trigger').getAttribute('aria-label')?.includes('Mag')||false`),true,'specific accessible button name');
 await enter();await key('Tab','Tab',9);await key('Tab','Tab',9);check(await ev("document.activeElement.classList.contains('shop-detail-body')"),true,'shop body keyboard scroll path');
 await key('Escape','Escape',27);
 await select('shopTier','5');const firstP5=await ev("document.querySelector('#shopCards .shop-card').dataset.frame");await focus('#shopCards .shop-detail-trigger');await until("!document.querySelector('#shopCards .shop-detail-panel').hidden");
 check(await ev("document.querySelector('#shopCards .shop-detail-spell').textContent.includes('Maîtrise 3')"),true,'P5 prerequisite visible inside detail');
 await key('Escape','Escape',27);await click('closeShop');await click('journeyBack');await click('chooseDiscovery');
 // Tutoriel exists in actual current product (no historical gate override).
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Emulation.setTouchEmulationEnabled',{enabled:true});
 const tap=async selector=>{const p=await ev(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});b.scrollIntoView({block:'center',behavior:'instant'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
 await click('journeyBack');await click('chooseProgression');await tap('#openShop');await until("document.getElementById('shopBalance').textContent==='0'");await select('shopTier','1');await until("document.querySelectorAll('#shopCards .shop-card').length===3");
 const rects="[...document.querySelectorAll('#shopCards .shop-card')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top+scrollY),Math.round(r.width),Math.round(r.height)]})";const baseline=await ev(rects);
 await tap('[data-frame=mag] .shop-detail-trigger');await until("!document.getElementById('shop-detail-mag').hidden");assert.deepEqual(await ev(rects),baseline,'tap opens sheet without changing the mobile grid');await screen('shop-mobile');
 await tap('.shop-detail-panel:not([hidden]) .shop-detail-close');await until("document.getElementById('shop-detail-mag').hidden");
 await tap('[data-frame=volt] .shop-detail-trigger');await until("!document.getElementById('shop-detail-volt').hidden");assert.equal(await ev("document.querySelectorAll('.shop-detail-panel:not([hidden])').length"),1);assert.deepEqual(await ev(rects),baseline);await tap('.shop-detail-panel:not([hidden]) .shop-detail-close');await tap('#closeShop');
 await click('journeyBack');await click('chooseDiscovery');await tap('#rosterTiers .tier-trigger');await until("!document.getElementById('tierRoster').hidden");await tap('#tierFrames .tier-frame-trigger[data-frame=mag]');await until("document.getElementById('codexFrameCard').dataset.frame==='mag'&&!document.getElementById('codexFrameCard').hidden");assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'),true);await tap('.codex-card-close');await tap('#tierRoster .overlay-close');
 await click('journeyBack');await click('journeyBack');await tap('#journeyAcademy');await tap('#openTutorial');await until("!document.getElementById('tutorialBar').hidden");check(await ev("[...document.querySelectorAll('.tutorial-tabs button,.tutorial-bar-controls button:not([hidden])')].every(b=>{const h=b.getBoundingClientRect().height;return h>=42&&h<=60})"),true,'mobile tutorial controls retain touch targets without inflated rows');check(await ev("document.querySelector('.tutorial-bar').getBoundingClientRect().height<400"),true,'mobile tutorial collapsed memo does not hide the board below giant controls');await tap('#tutorialMemo summary');await until("document.getElementById('tutorialMemo').open");assert.ok(await ev("document.getElementById('tutorialSpellList').textContent.includes('CD 3')&&document.getElementById('tutorialPassiveText').textContent.includes('Polarité')"));assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'),true);await screen('tutorial-mobile');
 await tap('#tutorialExit');await until("document.getElementById('game').hidden");assert.equal(await ev("document.activeElement.id"),'openTutorial');
 assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
 console.log('PASS L18 actual keyboard tier/detail navigation, explicit kit/price/prerequisite, mobile tutorial memo');
}finally{socket?.close();chrome.kill();server.close();await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
