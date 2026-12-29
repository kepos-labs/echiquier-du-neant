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

  await select('mode','local');await select('whiteFrame','banshee');await select('blackFrame','harrow');await ev("document.getElementById('labUnlock').checked=true");
  const powerSel='#powers button[data-spell=silence]';
  const dismissed=()=>ev("document.getElementById('turnTransmission').classList.contains('dismissed')");
  const hint=()=>ev("document.getElementById('boardHint').textContent");
  const moves=()=>ev("document.querySelectorAll('#history li:not(.empty)').length");
  const start=async()=>{await click('start');await until("document.querySelectorAll('.square').length===64 && !document.getElementById('game').hidden");};
  const reset=async()=>{await click('restart');if(await ev('document.getElementById("resetDialog").open'))await click('yesReset');await until('document.getElementById("game").hidden');};
  const point=async selector=>ev(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});b.scrollIntoView({block:'center',behavior:'instant'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  const hover=async selector=>cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...await point(selector)});
  const tap=async selector=>{const p=await point(selector);await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
  const mouse=async selector=>{const p=await point(selector);await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...p});await cdp('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...p});};
  const enter=async()=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',unmodifiedText:'\r',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});};
  const failures=[];const check=(actual,expected,label)=>{try{assert.equal(actual,expected,label)}catch(e){failures.push(e.message)}};
  // Match start always shows transmission; global preview dismisses it without
  // committing, so tactical text cannot be masked by the floating banner.
  await start();check(await dismissed(),false,'transmission initially visible');
  await hover(powerSel);await wait(250);check(await dismissed(),true,'desktop hover dismisses overlapping transmission');check(await moves(),0,'hover remains a preview');assert.match(await hint(),/Aperçu/);
  await ev(`document.querySelector('${powerSel}').focus()`);
  // Activation without focus transfer (native click behavior varies by browser):
  // global preview button really blurs when game is hidden by the restart handler.
  await click('restart');await until('document.getElementById("game").hidden');await wait(150);check(errors.length,0,'restart from focused preview has no TypeError');
  await start();check(await dismissed(),false,'new match has fresh transmission');
  await ev(`document.querySelector('${powerSel}').focus()`);check(await dismissed(),true,'keyboard focus dismisses banner');check(await moves(),0,'focus is observational');await enter();await until("document.getElementById('moveCount').textContent.startsWith('1 ')");await reset();
  // Desktop mouse remains single-click activation.
  await start();await mouse(powerSel);await until("document.getElementById('moveCount').textContent.startsWith('1 ')");await reset();
  // Real touch taps on the active arsenal (native PointerEvent click).
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Emulation.setTouchEmulationEnabled',{enabled:true});await start();await tap(powerSel);await wait(150);
  check(await moves(),0,'native touch first tap previews');check(await dismissed(),true,'native touch dismisses banner');assert.match(await hint(),/Retouche pour confirmer/);await tap(powerSel);await until("document.getElementById('moveCount').textContent.startsWith('1 ')");await reset();
  // Chrome emits a PointerEvent click; emulate the older MouseEvent click
  // representation only, retaining the real touchstart/end and pointer events.
  await ev(`window.__legacy=false;window.__clickEvents=[];document.addEventListener('click',e=>{if(!e.target.closest('${powerSel},#quickbar .quick-power'))return;window.__clickEvents.push([e.constructor.name,e.pointerType,e.detail]);if(window.__legacy&&e instanceof PointerEvent&&e.pointerType==='touch'){e.stopImmediatePropagation();e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:e.detail,clientX:e.clientX,clientY:e.clientY}));}},true)`);
  await start();await ev('window.__legacy=true');await tap(powerSel);await wait(150);check(await moves(),0,'legacy MouseEvent first touch must not execute');
  if(await moves()===0){assert.match(await hint(),/Retouche pour confirmer/);check(await dismissed(),true,'legacy first tap dismisses banner');await tap(powerSel);await until("document.getElementById('moveCount').textContent.startsWith('1 ')");}await reset();
  assert.ok((await ev('window.__clickEvents')).some(x=>x[0]==='MouseEvent'&&x[1]===null),'legacy click actually exercised');
  // On a touch device, keyboard still commits with a single activation.
  await start();await ev(`document.querySelector('${powerSel}').focus()`);await enter();await until("document.getElementById('moveCount').textContent.startsWith('1 ')");await reset();
  // Older touch-only browsers do not emit PointerEvent press/release at all.
  // Keep the genuine touch events while suppressing both pointer press events,
  // and use the same legacy click representation on the mobile quickbar.
  await ev(`for(const type of ['pointerdown','pointerup'])document.addEventListener(type,e=>{if(e.pointerType==='touch'&&e.target.closest('#quickbar .quick-power'))e.stopImmediatePropagation()},true)`);
  await start();const quick=await ev("[...document.querySelectorAll('#quickbar .quick-power')].findIndex(x=>x.textContent.includes('Silence'))");assert.ok(quick>=0);const quickSel='#quickbar .quick-power:nth-child('+(quick+1)+')';
  await tap(quickSel);await wait(150);check(await moves(),0,'legacy touch-only quickbar first tap');assert.match(await hint(),/Retouche pour confirmer/);await tap(quickSel);await until("document.getElementById('moveCount').textContent.startsWith('1 ')");await reset();
  // A cancelled touch never changes the next keyboard activation.
  await start();const p=await point(powerSel);await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});check(await moves(),0,'cancelled touch remains observational');await ev(`document.querySelector('${powerSel}').focus()`);await enter();await until("document.getElementById('moveCount').textContent.startsWith('1 ')");await reset();
  assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);
  console.log('PASS H28/H30 previews: focus/hover transmission, genuine touch, legacy click shape, keyboard/mobile keyboard, desktop mouse, restart blur');
}finally{
  socket?.close();
  chrome.kill();
  server.close();
  await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});
}
