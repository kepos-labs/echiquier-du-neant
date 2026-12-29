import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
let finishRegistryLoad;const registryLoadGate=new Promise(resolve=>{finishRegistryLoad=resolve});
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+u.pathname);if(u.pathname.endsWith('/academy-p12.mjs'))await registryLoadGate;if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1536,1200','about:blank'],{windowsHide:true,stdio:'ignore'});let socket;
try{
 let port;for(let i=0;i<80;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}
 if(!port)throw Error('CDP not ready');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});let id=0,pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr)}
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
 const visible=id=>ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});return !!e&&e.getClientRects().length>0;})()`);
 const key=async(k,code,num)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:num,nativeVirtualKeyCode:num,...(k==='Enter'?{text:'\r'}:{})});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:num});};
 const enter=id=>ev(`document.getElementById(${JSON.stringify(id)}).focus()`).then(()=>key('Enter','Enter',13));
 const shot=async label=>{if(!process.env.ACADEMY_AUTONOMY_SCREEN_DIR)return;await fs.mkdir(process.env.ACADEMY_AUTONOMY_SCREEN_DIR,{recursive:true});const ss=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(process.env.ACADEMY_AUTONOMY_SCREEN_DIR,label+'.png'),Buffer.from(ss.data,'base64'));};

 await cdp('Page.enable');await cdp('Runtime.enable');
 const square=s=>ev("document.querySelector('[data-square="+s+"]').click()");
 const power=id=>ev("document.querySelector('#powers [data-spell="+id+"]').click()");
 const guides=()=>ev("[...document.querySelectorAll('#board .square.tutorial-guide')].map(b=>b.dataset.square).sort()");
 const scrollTop=()=>ev("window.scrollTo(0,0)");

 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");
 // A delayed deep link must not survive a departure and return to the same route.
 await ev("document.dispatchEvent(new CustomEvent('echiquier:academy-power',{detail:{frameId:'mag',spellId:'pull'}}))");
 await click('journeyAcademy');await click('journeyBack');finishRegistryLoad();
 await until("document.getElementById('academyFrame').options.length===67");await wait(100);
 assert.ok(await ev("document.getElementById('game').hidden&&!document.getElementById('journeyLanding').hidden"),'stale deep-link must not open after round-trip navigation');
 await click('journeyAcademy');await until("!document.getElementById('openAcademyLesson').disabled");
 const puzzle=id=>ev("document.querySelector('[data-autonomy-puzzle="+id+"]').click()");
 const stored=()=>ev("Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))");
 const storageBefore=await stored();
 assert.equal(await ev("[...document.querySelectorAll('[data-autonomy-puzzle]')].length"),12);
 await enter('autonomy-mag-front');await until("!document.getElementById('tutorialBar').hidden");
 assert.deepEqual(await guides(),[]);assert.ok(await ev("!document.querySelector('.tutorial-guide')&&!document.querySelector('.tutorial-blocked')"));assert.equal(await ev("document.activeElement.id"),'tutorialHeading');assert.ok(await ev("document.getElementById('tutorialReplay').hidden"));
 assert.ok(await ev("document.getElementById('autonomyHintText').hidden&&!document.getElementById('autonomyHint').hidden"));
 assert.ok(await ev("[...document.querySelectorAll('#board .square')].every(b=>b.getAttribute('aria-disabled')!=='true')"));await scrollTop();await wait(100);await shot('autonomy-desktop');
 await click('autonomyHint');assert.ok(await visible('autonomyHintText'));assert.ok(await ev("document.getElementById('autonomyHintText').textContent.includes('pièces adverses')"));assert.deepEqual(await guides(),[]);
 await enter('autonomyHint');assert.ok(await ev("document.getElementById('autonomyHint').disabled&&document.getElementById('autonomyHintText').textContent.includes('Attraction rapproche')"));assert.equal(await ev("document.activeElement.id"),'autonomyHintText','focus preserved after last hint is revealed');assert.deepEqual(await guides(),[]);
 await square('a1');await square('b1');await until("document.getElementById('tutorialFeedback').dataset.tone==='warn'");
 assert.equal(await ev("document.getElementById('moveCount').textContent"),'1 action');assert.deepEqual(await stored(),storageBefore);
 await click('tutorialResetStep');await until("document.getElementById('moveCount').textContent==='0 actions'");assert.ok(await ev("document.getElementById('autonomyHintText').hidden"));
 await power('pull');await square('e6');await square('e4');await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
 let after=await stored();const keyName='echiquier-du-neant.autonomy.v1';assert.deepEqual(JSON.parse(after[keyName]).complete,['mag-front']);delete after[keyName];assert.deepEqual(after,storageBefore,'No other local storage mutation');
 await click('tutorialNext');await until("!document.getElementById('setup').hidden");
 assert.equal(await ev("document.activeElement.dataset.autonomyPuzzle"),'mag-front');assert.ok(await ev("document.getElementById('autonomyProgress').textContent.includes('1/12')"));
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
 await puzzle('mag-capture');await scrollTop();await wait(100);await shot('autonomy-mobile');await power('pull');await square('e6');await square('e4');await until("document.getElementById('moveCount').textContent==='2 actions'&&!document.querySelector('[data-square=d3]').hasAttribute('aria-disabled')");
 await square('d3');await square('e4');await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");assert.ok(await ev("document.getElementById('tutorialFeedback').textContent.includes('objectif atteint')"));
 await click('tutorialExit');await cdp('Emulation.clearDeviceMetricsOverride');await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});
 // Deep link via the public integration contract, without starting an ordinary duel.
 await click('journeyBack');await ev("document.dispatchEvent(new CustomEvent('echiquier:academy-power',{detail:{frameId:'volt',spellId:'discharge'}}))");
 await until("!document.getElementById('tutorialBar').hidden&&document.getElementById('tutorialStepTitle').textContent.includes('Décharge')");
 assert.ok(await ev("document.querySelector('#powers [data-spell=discharge]').classList.contains('tutorial-guide')"));
 // Another event while in a game must not replace the board.
 await ev("document.dispatchEvent(new CustomEvent('echiquier:academy-power',{detail:{frameId:'mag',spellId:'pull'}}))");await wait(100);
 assert.ok(await ev("document.getElementById('tutorialStepTitle').textContent.includes('Décharge')"));
 await power('discharge');await square('c1');await square('c3');await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
 assert.ok(await ev("document.getElementById('tutorialNext').textContent.includes('Académie')&&!document.getElementById('tutorialFeedback').textContent.includes('Module terminé')"));
 await click('tutorialNext');await until("!document.getElementById('setup').hidden");
 await click('journeyBack');await ev("document.dispatchEvent(new CustomEvent('echiquier:academy-power',{detail:{frameId:'mag',spellId:'blade'}}))");await wait(80);assert.ok(await ev("document.getElementById('academyJourney').hidden"));
 await ev("window.dispatchEvent(new CustomEvent('echiquier:open-academy-power',{detail:{frameId:'mag',spellId:'pull'}}))");await until("!document.getElementById('tutorialBar').hidden&&document.getElementById('tutorialStepTitle').textContent.includes('Attraction')");await click('tutorialExit');
 assert.deepEqual(errors,[]);
 console.log('PASS real autonomy UI: no guided highlights, legal unexpected move accepted, optional hints/reset, actual multi-turn state, local-only progress and exact power link from menu.');
}finally{socket?.close();chrome.kill();server.close();}
