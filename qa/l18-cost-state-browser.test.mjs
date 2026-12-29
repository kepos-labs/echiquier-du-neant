import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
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
 const square=s=>ev('document.querySelector('+JSON.stringify('[data-square="'+s+'"]')+').click()');
 const power=s=>ev('document.querySelector('+JSON.stringify('[data-spell="'+s+'"]')+').click()');
 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");
 const start=async(w,b,reset=false)=>{if(reset){await click('restart');await click('yesReset');}await select('whiteFrame',w);await select('blackFrame',b);await select('mode','local');await ev("document.getElementById('labUnlock').checked=true");await click('start');};
 const spell=async(id,a,b=a)=>{await power(id);await square(a);if(a!==b)await square(b);};
 const move=async(a,b)=>{await square(a);await square(b);};
 const label=async(id,area='#powers')=>ev(`document.querySelector('${area} [data-${area==='#opponentCards'?'inspect-spell':'spell'}=${id}]')?.textContent||''`);
 await start('ember','volt');
 await spell('immolate','a2');await move('a7','a6');await spell('immolate','b2');await move('b7','b6');await spell('immolate','c2');await move('c7','c6');
 assert.match(await label('fireball'),/Action bonus : ne consomme pas le tour/);await spell('fireball','e4');assert.match(await ev("document.getElementById('status').textContent"),/Blancs/);
 await start('protea','volt',true);await spell('fan','a3','b3');await move('a7','a6');await spell('artillery','c2','c3');await move('b7','b6');await spell('anchor','d2');await move('c7','c6');
 assert.match(await label('fan'),/CD 1/);await move('e2','e3');assert.match(await label('fan','#opponentCards'),/Sans charge.*tour consommé.*CD appliqué/);await move('d7','d6');assert.match(await label('fan'),/Sans charge.*tour consommé.*CD appliqué/);assert.match(await label('fan'),/2\/3 charges/);await spell('fan','a4','b4');assert.match(await ev("document.getElementById('status').textContent"),/Noirs/);assert.match(await label('fan','#opponentCards'),/2\/3 charges/);
 await start('nova','volt',true);await spell('antimatter','a2','a3');await move('a7','a6');assert.match(await label('orbmove'),/Action bonus : ne consomme pas le tour/);await spell('orbmove','a3','a4');assert.match(await ev("document.getElementById('status').textContent"),/Blancs/);
 await start('banshee','volt',true);await power('silence');await until("document.getElementById('status').textContent.includes('Noirs')");assert.match(await label('speed'),/Pouvoirs bloqués/);assert.doesNotMatch(await label('speed'),/Capture interdite/);assert.ok(await ev("document.querySelector('#powers [data-spell=speed]').disabled"));
 assert.deepEqual(errors,[]);console.log('PASS actual Chrome solo costs: Ember, Protea own/adverse, Nova, Banshee');
 }finally{socket?.close();chrome.kill();server.close()}
