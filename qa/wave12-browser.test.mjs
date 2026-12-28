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
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});let id=0,pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr)}
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
 const select=(id,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(id)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');
 const square=s=>ev('document.querySelector('+JSON.stringify('[data-square="'+s+'"]')+').click()');
 const power=s=>ev('document.querySelector('+JSON.stringify('[data-spell="'+s+'"]')+').click()');
 const screen=async fname=>{const ss=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile('qa/'+fname,Buffer.from(ss.data,'base64'))};
 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await select('mode','local');await ev("document.getElementById('labUnlock').checked=true");
 async function start(f){await select('whiteFrame',f);await click('start');await until("document.querySelectorAll('.square').length===64");}
 async function reset(){await click('restart');await click('yesReset');}
 const marked=(s,k)=>ev("document.querySelector('[data-square="+s+"]').classList.contains('"+k+"')");
 await start('citrine');await power('prismgem');await square('d3');assert.ok(await ev("document.querySelector('[data-square=d3]').getAttribute('aria-label').includes('Prisme')"));await reset();
 await start('hydroid');await power('tempest');await square('d3');await square('e3');assert.ok(await marked('d3','terrain-flood'));assert.ok(await marked('e3','terrain-flood'));await reset();
 await start('octavia');assert.ok(await ev("document.body.innerText.includes('Temps fort')"));await power('mallet');await square('d3');assert.ok(await ev("document.querySelector('[data-square=d3]').getAttribute('aria-label').includes('Maillet')"));await reset();
 await start('qorvex');await power('chyrinka');await square('e3');assert.ok(await marked('e3','terrain-pillar'));await reset();
 await start('temple');await square('e2');await square('e4');await square('e7');await square('e5');await power('pyrotechnics');await square('d3');await square('f3');assert.ok(await marked('d3','terrain-fire'));assert.ok(await marked('f3','terrain-fire'));assert.ok(await ev("document.body.innerText.includes('Lizzie 1/3')"));await reset();
 await start('nokko');await power('amanite');await square('d3');assert.ok(await ev("document.querySelector('[data-square=d3]').getAttribute('aria-label').includes('Amanite')"));
 assert.deepEqual(errors,[]);console.log('PASS six specialist Chrome smoke: Prism, flooded tiles, Mallet/Tempo, Pillar, Temple two Sync fires and Lizzie, Amanite; zero runtime exceptions.');

}finally{socket?.close();chrome.kill();server.close()}
