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

  await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')&&document.querySelector('#aiReplaySummary')?.textContent.includes('Kio')");
  const hint=()=>ev("document.querySelector('#boardHint').textContent");const count=()=>ev("document.querySelectorAll('#history li:not(.empty)').length");
  const start=async(w='mag',b='volt')=>{await select('mode','local');await select('whiteFrame',w);await select('blackFrame',b);await ev("document.querySelector('#labUnlock').checked=true");await click('start');await until("!document.querySelector('#game').hidden&&document.querySelectorAll('.square').length===64");};
  const reset=async()=>{await click('restart');if(await ev('document.querySelector("#resetDialog").open'))await click('yesReset');await until('document.querySelector("#game").hidden');};
  const point=selector=>ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  const hover=async sel=>cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...await point(sel)});
  const tap=async sel=>{const p=await point(sel);await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
  const key=async(k,code=k)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,...(k==='Enter'?{text:'\r',windowsVirtualKeyCode:13}:k==='3'?{text:'3',windowsVirtualKeyCode:51}:k==='Escape'?{windowsVirtualKeyCode:27,nativeVirtualKeyCode:27}:{})});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:k,code});};
  const sq=s=>`[data-square="${s}"]`;const focus=s=>ev(`document.querySelector(${JSON.stringify(s)}).focus()`);
  const move=async(f,t)=>{await square(f);await square(t);};const report=(status,id,priority,note)=>console.log(`${status} ${id} ${priority} ${note}`);
  await start();await square('e2');await hover(sq('e4'));assert.equal(await count(),0);assert.match(await hint(),/Pion e2.*e4/);assert.ok(await ev("document.querySelector('#actionOverlay .preview-vector.move')"));report('PASS','DESKTOP_MOVE','P2',await hint());
  await focus(sq('e3'));assert.match(await hint(),/Pion e2.*e3/);await key('Enter');await until("document.querySelector('#moveCount').textContent.startsWith('1 ')");report('PASS','KEYBOARD_MOVE','P2','focus previews and Enter commits');await reset();
  await start();await square('e2');await square('e5');assert.equal(await count(),0);const illegal=await hint();assert.match(illegal,/indisponible/);report('PARTIAL','REFUSAL','P2',illegal);await reset();
  // Native touch first target tap must show preview and leave journal unchanged.
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Emulation.setTouchEmulationEnabled',{enabled:true});await start('frost','mag');await tap('#powers button[data-spell=freeze]');await tap(sq('e4'));await wait(100);assert.equal(await count(),0);assert.match(await hint(),/Glace|gelée/);const frostPreview=await hint();await tap(sq('e4'));await until("document.querySelector('#moveCount').textContent.startsWith('1 ')");report('PASS','TOUCH_TARGET','P1',frostPreview);await reset();await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});await cdp('Emulation.clearDeviceMetricsOverride');
  // Global shortcut requires first preview, ignores key auto-repeat, Escape cancels, then Enter or second shortcut commits.
  await start('banshee','harrow');await focus(sq('e2'));await key('3','Digit3');assert.equal(await count(),0);assert.match(await hint(),/Aperçu.*Entrée ou 3/);
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'3',code:'Digit3',text:'3',windowsVirtualKeyCode:51,autoRepeat:true});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'3',code:'Digit3'});assert.equal(await count(),0);
  await key('Escape');assert.equal(await count(),0);await key('3','Digit3');assert.equal(await count(),0);await focus(sq('e2'));await focus('#powers button[data-spell=silence]');await key('3','Digit3');assert.equal(await count(),0,'blur disarms the keyboard shortcut even when refocusing card');await key('3','Digit3');await until("document.querySelector('#moveCount').textContent.startsWith('1 ')");await reset();
  await start('banshee','harrow');await focus(sq('e2'));await key('3','Digit3');assert.equal(await count(),0);await key('Enter');await until("document.querySelector('#moveCount').textContent.startsWith('1 ')");report('PASS','GLOBAL_SHORTCUT','P1','preview, repeat ignored, Escape cancel, 2nd digit/Enter commit');await reset();
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Emulation.setTouchEmulationEnabled',{enabled:true});await start('banshee','harrow');await focus(sq('e2'));await key('3','Digit3');assert.equal(await count(),0);assert.match(await hint(),/Aperçu/);assert.equal(await ev("document.activeElement.dataset.spell"),'silence');await key('Enter');await until("document.querySelector('#moveCount').textContent.startsWith('1 ')");await reset();await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});await cdp('Emulation.clearDeviceMetricsOverride');
  // Cooperative real game reaches promotion, no test state injection; hover destination before choice.
  await start();for(const [f,t] of [['a2','a4'],['h7','h5'],['a4','a5'],['h5','h4'],['a5','a6'],['h4','h3'],['a6','b7'],['h3','g2']])await move(f,t);
  assert.equal(await count(),8);await square('b7');await hover(sq('a8'));assert.match(await hint(),/Promotion.*b7.*a8.*Retrait en a8/);assert.ok(await ev("document.querySelector('#actionOverlay .preview-vector.move')"));assert.equal(await ev("document.querySelectorAll('#actionOverlay .preview-mark.arrival').length"),0);assert.equal(await ev("document.querySelectorAll('#actionOverlay .preview-mark.removed').length"),1);report('PASS','PROMOTION_HOVER','P1',await hint());
  await square('a8');await until("document.querySelector('#promotion').open");assert.equal(await count(),8);assert.equal(await ev("document.activeElement.id"),'promoCancel');const choices=await ev("[...document.querySelectorAll('#promoChoices button:not([hidden])')].map(e=>e.value)");assert.deepEqual(choices.sort(),['b','n','q','r']);
  const glyphs=[];for(const [type,name] of [['q','Dame'],['r','Tour'],['b','Fou'],['n','Cavalier']]){await focus(`#promoChoices button[value=${type}]`);assert.match(await ev("document.querySelector('#promoPreview').textContent"),new RegExp('Promotion : '+name));glyphs.push(await ev("document.querySelector('#actionOverlay .preview-mark.arrival').textContent"));assert.equal(await count(),8);}
  assert.equal(new Set(glyphs).size,4,'actual preview must differ for each choice');await key('Escape');await until("!document.querySelector('#promotion').open");assert.equal(await count(),8);await square('a8');await until("document.querySelector('#promotion').open");await click('promoCancel');assert.equal(await count(),8);report('PASS','PROMOTION_CHOICE','P1','four focus previews, distinct ghosts, Escape and Cancel preserve journal');
  // Native mobile choice is preview-only on first tap and commits only on explicit second tap.
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Emulation.setTouchEmulationEnabled',{enabled:true});await square('a8');await until("document.querySelector('#promotion').open");await tap('#promoChoices button[value=q]');assert.equal(await count(),8);assert.match(await ev("document.querySelector('#promoPreview').textContent"),/Dame.*Retouche/);await tap('#promoChoices button[value=n]');assert.equal(await count(),8);assert.match(await ev("document.querySelector('#promoPreview').textContent"),/Cavalier.*Retouche/);await tap('#promoChoices button[value=n]');await until("!document.querySelector('#promotion').open");assert.equal(await count(),9);assert.equal(await ev("document.querySelector('[data-square=a8] .piece').textContent"),glyphs.at(-1));report('PASS','PROMOTION_TOUCH','P1','switch from queen to knight preview, commit second knight tap');await reset();
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});await cdp('Emulation.clearDeviceMetricsOverride');
  for(const [i,type] of ['q','r','b'].entries()){
    await start();for(const [f,t] of [['a2','a4'],['h7','h5'],['a4','a5'],['h5','h4'],['a5','a6'],['h4','h3'],['a6','b7'],['h3','g2']])await move(f,t);
    await square('b7');await square('a8');await until("document.querySelector('#promotion').open");await focus(`#promoChoices button[value=${type}]`);await key('Enter');await until("!document.querySelector('#promotion').open");assert.equal(await count(),9);assert.equal(await ev("document.querySelector('[data-square=a8] .piece').textContent"),glyphs[i]);await reset();
  }report('PASS','PROMOTION_COMMIT','P1','all four chosen piece types actually committed, knight by mobile and q/r/b by keyboard');
  assert.deepEqual(errors,[]);console.log('PASS browser evidence collection (reported FAIL/PARTIAL are UX findings, not test harness failure)');
}finally{
  socket?.close();
  chrome.kill();
  server.close();
  await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});
}
