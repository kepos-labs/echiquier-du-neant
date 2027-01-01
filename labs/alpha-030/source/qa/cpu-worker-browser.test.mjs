import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';


const root=path.resolve('public');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const requests=[];

const server=createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://127.0.0.1');
    requests.push({method:req.method,path:u.pathname});
    let p=path.resolve(root,'.'+u.pathname);
    if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}
    if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');
    const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};
    res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');
    res.end(await fs.readFile(p));
  }catch{
    res.writeHead(404);res.end();
  }
});

await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-ai-replay-qa-'));
const candidates=[
  process.env.CHROME_PATH,
  process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',
  process.platform==='linux'?'/usr/bin/chromium':null
].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break;}catch{}}
if(!chromePath){
  server.close();
  throw new Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
}

const chrome=spawn(chromePath,[
  '--headless=new','--disable-gpu','--disable-background-networking',
  '--no-first-run','--no-default-browser-check','--remote-debugging-port=0',
  '--user-data-dir='+profile,'--window-size=1280,920','about:blank'
],{windowsHide:true,stdio:'ignore'});

let socket;
try{
  let port;
  for(let i=0;i<80;i++){
    try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}
    catch{await wait(100);}
  }
  if(!port)throw new Error('CDP not ready');
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});

  let id=0;
  const pending=new Map(),errors=[];
  socket.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){
      const [ok,fail]=pending.get(m.id);pending.delete(m.id);
      m.error?fail(new Error(JSON.stringify(m.error))):ok(m.result);
    }else if(m.method==='Runtime.exceptionThrown'){
      errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    }
  };
  const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  async function until(expr){for(let i=0;i<120;i++){if(await ev(expr))return;await wait(50);}throw new Error('Timeout: '+expr);}
  const click=elId=>ev('document.getElementById('+JSON.stringify(elId)+').click()');
  const select=(elId,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(elId)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');
  const square=s=>ev('document.querySelector('+JSON.stringify('[data-square="'+s+'"]')+').click()');

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Page.navigate',{url:origin+'/echiquier/'});
  // Wait for real dynamic initialization (previewW rendered + summary updated with Kio), not static HTML text
  await until("document.getElementById('previewW')?.textContent.includes('Attraction') && document.getElementById('aiReplaySummary')?.textContent.includes('Kio')");

  await click('journeySolo');await click('chooseDiscovery');await until("!document.getElementById('duelSetup').hidden");

  // Exercise actual module workers and cancellation through a browser shim
  // that delays only delivery; real Worker still computes every answer.
  await ev(`(()=>{const Native=window.Worker;window.__workers=[];window.__delay=0;window.__failure=false;window.Worker=class{constructor(url,opts){if(window.__failure)throw Error('test unavailable');this.real=new Native(url,opts);window.__workers.push(this);this.real.onmessage=e=>{this.reply=e.data;const deliver=this.onmessage;setTimeout(()=>deliver?.(e),window.__delay)};this.real.onerror=e=>this.onerror?.(e);this.real.onmessageerror=e=>this.onmessageerror?.(e)}postMessage(m){this.sent=m;this.real.postMessage(m)}terminate(){this.stopped=true;this.real.terminate()}}})()`);
  const hidden=()=>ev("document.getElementById('cpuDifficulty').hidden");
  const difficulty=v=>ev(`document.querySelector('[name=cpuDifficulty][value=${v}]').click()`);
  const count=()=>ev('window.__workers.length');
  const moves=()=>ev("document.querySelectorAll('#history li:not(.empty)').length");
  const start=async()=>{await click('start');await until("!document.getElementById('game').hidden&&document.querySelectorAll('.square').length===64");await square('e2');await square('e4');};
  const reset=async()=>{await click('restart');await click('yesReset');await until("document.getElementById('game').hidden");};
  assert.equal(await hidden(),false);assert.equal(await ev("document.querySelector('[name=cpuDifficulty]:checked').value"),'normal');
  await difficulty('hard');await click('journeyBack');await click('journeyBack');await click('journeyMulti');await click('chooseLocal');assert.equal(await hidden(),true);assert.equal(await ev("document.getElementById('cpuDifficulty').disabled"),true);await click('journeyBack');await click('journeyBack');await click('journeySolo');await click('chooseDiscovery');assert.equal(await hidden(),false);
  await click('journeyBack');await click('chooseProgression');assert.ok(await ev("!document.getElementById('accountJourney').hidden&&document.getElementById('duelSetup').hidden&&document.getElementById('game').hidden"));assert.equal(await count(),0,'Synchronized progression cannot use a local worker regardless of prior Hard preference');
  await click('journeyBack');await click('chooseDiscovery');await difficulty('normal');await start();await until("document.querySelectorAll('#history li:not(.empty)').length>=2");assert.equal(await count(),0,'Normal unchanged');await reset();
  await difficulty('easy');await start();await until("document.querySelectorAll('#history li:not(.empty)').length>=2");assert.equal(await count(),1);assert.equal(await ev('window.__workers[0].sent.difficulty'),'easy');assert.equal(await ev('window.__workers[0].stopped'),true);assert.ok(await ev('window.__workers[0].reply.move'));assert.doesNotMatch(await ev("document.getElementById('cpuStatus').textContent"),/secours/);await click('aiReplayVerifyCurrent');assert.match(await ev("document.getElementById('aiReplayBarStatus').textContent"),/Vérifié \(même moteur/);await reset();
  await difficulty('hard');await start();await until("document.querySelectorAll('#history li:not(.empty)').length>=2");assert.equal(await count(),2);assert.equal(await ev('window.__workers[1].sent.difficulty'),'hard');assert.equal(await ev('window.__workers[1].stopped'),true);assert.ok(await ev('window.__workers[1].reply.move'));assert.doesNotMatch(await ev("document.getElementById('cpuStatus').textContent"),/secours/);assert.equal(await ev(`(async()=>{const {decodeCanonical}=await import('./match-codec.mjs?v=22.0');const {chooseCpuAction}=await import('./cpu-strategy.mjs?v=22.0');const w=window.__workers[1];return JSON.stringify(w.reply.move)===JSON.stringify(chooseCpuAction(decodeCanonical(w.sent.snapshot),{track:'discovery',difficulty:'hard'}))})()`),true);await reset();
  // Reset while result is in flight: late delivery may not modify next match.
  await ev('window.__delay=1200');await start();await until('window.__workers.length===3');await reset();assert.equal(await ev('window.__workers[2].stopped'),true);await difficulty('normal');await click('start');await wait(1500);assert.equal(await moves(),0);await click('restart');await until("document.getElementById('game').hidden");
  // Confirmed abandon during a search, no later action or journal mutation.
  await difficulty('hard');await start();await until('window.__workers.length===4');await click('abandon');await click('yesAbandon');const n=await moves();assert.equal(await ev('window.__workers[3].stopped'),true);const raw=await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')");await wait(1500);assert.equal(await moves(),n);assert.equal(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"),raw);await click('restart');await until("document.getElementById('game').hidden");
  // Leaving the local page cancels; BFCache restoration starts a fresh request.
  await start();await until('window.__workers.length===5');await ev("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))");assert.equal(await ev('window.__workers[4].stopped'),true);await ev('window.__delay=0');await ev("window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))");await until("document.querySelectorAll('#history li:not(.empty)').length>=2");assert.equal(await count(),6);await reset();
  // No Worker available: immediate legal fallback with explicit notice, no
  // fallback to expensive synchronous Hard or silently altered progression.
  await ev('window.__failure=true');await start();await until("document.querySelectorAll('#history li:not(.empty)').length>=2");assert.match(await ev("document.getElementById('cpuStatus').textContent"),/secours/);assert.equal(await count(),6);await click('aiReplayVerifyCurrent');assert.match(await ev("document.getElementById('aiReplayBarStatus').textContent"),/Vérifié \(même moteur/);await reset();
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(100);assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'),true);
  assert.ok(requests.every(r=>r.method==='GET'));assert.deepEqual(errors,[]);
  console.log('PASS browser local worker: Discovery-only, Normal unchanged, synchronized progression excluded, cancellation, fallback, replay, mobile');
}finally{
  socket?.close();
  chrome.kill();
  server.close();
  await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});
}
