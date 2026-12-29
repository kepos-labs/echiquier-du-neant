import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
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
 const select=(id,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(id)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');
 const visible=id=>ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});return !!e&&e.getClientRects().length>0;})()`);
 const key=async(k,code,num)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:num,nativeVirtualKeyCode:num,...(k==='Enter'?{text:'\r'}:{})});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:num});};
 const enter=id=>ev(`document.getElementById(${JSON.stringify(id)}).focus()`).then(()=>key('Enter','Enter',13));
 const shot=async label=>{if(!process.env.ACADEMY_GUIDE_SCREEN_DIR)return;await fs.mkdir(process.env.ACADEMY_GUIDE_SCREEN_DIR,{recursive:true});const ss=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(process.env.ACADEMY_GUIDE_SCREEN_DIR,label+'.png'),Buffer.from(ss.data,'base64'));};

 await cdp('Page.enable');await cdp('Runtime.enable');
 const square=s=>ev("document.querySelector('[data-square="+s+"]').click()");
 const power=id=>ev("document.querySelector('#powers [data-spell="+id+"]').click()");
 const guides=()=>ev("[...document.querySelectorAll('#board .square.tutorial-guide')].map(b=>b.dataset.square).sort()");
 const scrollTop=()=>ev("window.scrollTo(0,0)");
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await click('journeyAcademy');await until("!document.getElementById('openAcademyLesson').disabled");await select('academyFrame','mag');await click('openAcademyLesson');await until("!document.getElementById('tutorialBar').hidden");
 assert.ok(await ev("document.querySelector('#powers [data-spell=pull]').classList.contains('tutorial-guide')&&!document.querySelector('#powers [data-spell=pull]').disabled"));
 assert.equal(await ev("[...document.querySelectorAll('#powers button[data-spell]:not(:disabled)')].map(b=>b.dataset.spell).join(',')"),'pull');
 await scrollTop();await wait(300);await shot('01-mag-sort-desktop');
 await power('pull');assert.deepEqual(await guides(),['e6']);await scrollTop();await wait(250);await shot('02-mag-source-desktop');
 const hist=await ev("document.querySelector('#history').textContent");await square('d2');assert.equal(await ev("document.querySelector('#history').textContent"),hist);assert.deepEqual(await guides(),['e6']);
 await square('e6');assert.deepEqual(await guides(),['e4']);assert.ok(await ev("document.querySelector('[data-square=e4]').getAttribute('aria-disabled')!=='true'&&document.querySelector('[data-square=e5]').getAttribute('aria-disabled')==='true'"));
 const style=await ev("(()=>{const b=document.querySelector('[data-square=e4]');const v=getComputedStyle(b.parentElement,'::after');return [v.content,v.borderTopWidth,v.backgroundImage,v.boxShadow]})()");assert.notEqual(style[0],'none');assert.notEqual(style[2],'none','visible Orokin corners on destination');console.log('Guided destination visual CSS verified');
 await scrollTop();await wait(250);await shot('03-mag-cible-desktop');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});await ev("document.getElementById('board').scrollIntoView({block:'center',behavior:'instant'})");await wait(250);await shot('04-mag-cible-mobile');assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
 await square('e5');assert.equal(await ev("document.querySelector('#history').textContent"),hist);assert.deepEqual(await guides(),['e4']);
 await square('e4');await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");assert.deepEqual(await guides(),[]);assert.ok(await ev("[...document.querySelectorAll('#board .square')].every(b=>b.getAttribute('aria-disabled')==='true')"));await click('tutorialExit');await cdp('Emulation.clearDeviceMetricsOverride');await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});await click('openTutorial');await until("!document.getElementById('tutorialBar').hidden");
 assert.deepEqual(await guides(),['d2']);await square('d2');assert.deepEqual(await guides(),['d3','d4']);await scrollTop();await wait(250);await shot('05-mag-coups-desktop');assert.deepEqual(errors,[]);
 console.log('PASS real guided Mag, source/target, off-guide locks, visual shots desktop/mobile, terminal lock, ordinary move with two allowed destinations');
}finally{socket?.close();chrome.kill();server.close();}
