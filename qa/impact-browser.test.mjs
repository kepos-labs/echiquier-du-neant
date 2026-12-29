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
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-impact-qa-'));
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

  await select('mode','local');await click('start');
  await until("document.querySelectorAll('.square').length===64");
  await square('e2');await square('e4');await square('d7');await square('d5');
  assert.equal(await ev("document.querySelectorAll('.verified-impact-art,.cell.piece-impact').length"),0,'Noncapture moves never emit impact');
  await square('e4');await square('d5');
  const capture=await ev(`(() => {const a=document.querySelector('.verified-impact-art');return a?{kind:a.dataset.impactKind,square:a.closest('.cell')?.querySelector('.square')?.dataset.square,hidden:a.getAttribute('aria-hidden'),pointer:getComputedStyle(a).pointerEvents}:null;})()`);
  assert.deepEqual(capture,{kind:'capture',square:'d5',hidden:'true',pointer:'none'});
  await until("document.querySelector('.verified-impact-art')?.naturalWidth>0");
  assert.ok(requests.some(r=>r.path.includes('/art/impact/capture-')));
  // New move remains immediately playable, and removes previous ephemeral impact.
  await square('d8');await square('d5');
  assert.equal(await ev("document.querySelectorAll('.verified-impact-art').length"),1);
  await ev("document.querySelector('.verified-impact-art').dispatchEvent(new Event('error'))");
  assert.equal(await ev("document.querySelectorAll('.verified-impact-art').length"),0);
  assert.equal(await ev("document.querySelectorAll('.cell.piece-impact').length"),1,'CSS ring provides fallback when art fails');
  await click('reducedFx');assert.equal(await ev("document.querySelectorAll('.verified-impact-art').length"),0);
  await square('b1');await square('c3');await square('d5');await square('c3');
  assert.equal(await ev("document.querySelectorAll('.verified-impact-art').length"),0,'Reduced effects never emit art');
  assert.deepEqual(errors,[]);assert.ok(requests.every(r=>r.method==='GET'));
  console.log('PASS verified impact rendering, no false quiet impact, next move, reduced effects, asset loaded');
}finally{
  socket?.close();chrome.kill();server.close();await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});
}