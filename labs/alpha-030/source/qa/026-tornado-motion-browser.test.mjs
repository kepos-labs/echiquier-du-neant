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
    let body=await fs.readFile(p);
    if(u.searchParams.get('fixture')==='zephyr'&&p.endsWith(path.join('four','index.html'))){
      body=body.toString('utf8').replace(/<script type="module" src="\.\/four-page\.mjs[^"]*"><\/script>/,`<script type="module">import {mountFourUI} from './four-ui.mjs?v=25.0';import {createFourPosition,fourLegalActions,applyFourAction} from '../four-engine.mjs?v=25.0';const unit=(seat,type)=>({seat,type});const state=createFourPosition({board:{h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k'),e6:unit('s','p'),g6:unit('e','n'),i6:unit('n','b'),j6:unit('w','p')},mode:'teams',topology:'cross',turn:'s',kits:{s:'zephyr',e:'volt',n:'mag',w:'excalibur'},rapid:true,experimentalKits:true,heldKits:true});window.fixtureState=state;window.fixtureAction=fourLegalActions(state).find(a=>a.kind==='spell'&&a.spellId==='tornado'&&a.from==='mode:left'&&a.to==='f6');window.fixtureResult=applyFourAction(state,window.fixtureAction);window.fixtureCommit=mountFourUI(document,{createGame:()=>state}).commitLocalFixture;</script>`);
    }
    res.end(body);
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
  throw new Error('Chrome/Chromium non trouvÃƒÂ©. DÃƒÂ©finir CHROME_PATH.');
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


  await cdp('Page.enable');await cdp('Runtime.enable');
  const shot=async label=>{const dir=process.env.TORNADO_SCREEN_DIR;if(!dir)return;await fs.mkdir(dir,{recursive:true});const ss=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(dir,label+'.png'),Buffer.from(ss.data,'base64'));};
  const resize=async(width,height)=>{await cdp('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});await wait(100)};
  const reduce=async value=>cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:value?'reduce':'no-preference'}]});
  const clean=()=>ev("!document.querySelector('[data-tornado-active], [data-tornado-id], .tornado-lift')");
  const read=()=>ev(`(()=>[...document.querySelectorAll('[data-tornado-id]')].map(e=>({id:e.dataset.tornadoId,to:e.closest('[data-square]')?.dataset.square,animations:e.getAnimations().map(a=>({start:a.startTime,duration:a.effect.getTiming().duration,frames:a.effect.getKeyframes().length}))})))()`);
  function compare(actual,expected){assert.deepEqual(actual.map(({id,to})=>({id,to})).sort((a,b)=>a.id.localeCompare(b.id)),expected.map(({id,to})=>({id,to})).sort((a,b)=>a.id.localeCompare(b.id)));assert.ok(actual.length>1);assert.equal(new Set(actual.map(a=>a.animations[0]?.start)).size,1);assert.ok(actual.every(a=>a.animations.length===1&&a.animations[0].duration===760&&a.animations[0].frames===6));}
  async function duel(){await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await click('journeySolo');await click('chooseDiscovery');await select('mode','local');await select('whiteFrame','zephyr');await select('blackFrame','volt');await ev("document.getElementById('labUnlock').checked=true");await click('start');await until("!document.getElementById('game').hidden&&document.querySelectorAll('#board .square').length===64");await ev("document.querySelector('#board').scrollIntoView({block:'center',behavior:'instant'})");}
  async function selectTornado(){await ev("[...document.querySelectorAll('[data-spell=tornado]')].find(e=>!e.disabled&&e.getClientRects().length).click()");await ev("document.querySelector('[data-choice=\"mode:right\"]').click()");return ev("document.querySelector('#board .square.spell-target[data-square=a2]')?.dataset.square || document.querySelector('#board .square.spell-target')?.dataset.square");}
  const E=await import('../public/echiquier/engine.mjs'),I=await import('../public/echiquier/impact-events.mjs'),T=await import('../public/echiquier/tornado-motion.mjs');
  const expectedDuel=target=>{const g=E.newGame('zephyr','volt',undefined,{rapid:true}),before=I.snapshotImpactState(g),intent={kind:'spell',spellId:'tornado',from:'mode:right',to:target};assert.ok(E.playSpell(g,'tornado',intent.from,target));return T.deriveDuelTornado(before,I.snapshotImpactState(g),{committed:true,intent}).transfers;};
  await resize(1280,920);await duel();let target=await selectTornado();assert.ok(target);await square(target);let actual=await read();compare(actual,expectedDuel(target));await wait(180);await shot('duel-desktop-midflight');await wait(700);assert.ok(await clean());await shot('duel-desktop-landed');console.log('PASS real duel desktop, synchronized six-frame poses, exact final IDs, released');
  await resize(390,844);await duel();target=await selectTornado();await square(target);actual=await read();compare(actual,expectedDuel(target));await wait(180);await shot('duel-mobile-midflight');await resize(844,390);assert.ok(await clean());console.log('PASS duel mobile and orientation interruption');
  await reduce(true);await duel();target=await selectTornado();await square(target);assert.ok(await clean());await reduce(false);await duel();target=await selectTornado();await square(target);assert.ok((await read()).length>1);await click('reducedFx');assert.ok(await clean());console.log('PASS reduced motion, runtime preference cancellation');
  if(!process.argv.includes('--duel-only')){
    async function four(){await cdp('Page.navigate',{url:origin+'/echiquier/four/?fixture=zephyr'});await until('!!window.fixtureCommit&&!!window.fixtureResult?.ok');await click('four-start');await until("!document.getElementById('four-game').hidden");await ev("document.querySelector('#four-board').scrollIntoView({block:'center',behavior:'instant'})");return ev("window.fixtureResult.events.find(e=>e.kind==='zephyr-tornado').transfers");}
    await resize(1280,920);let expected=await four();assert.equal(expected.length,4);await ev('window.fixtureCommit({kind:"spell",spellId:"tornado",from:"mode:right",to:"a1"})');assert.ok(await clean());await ev('window.fixtureCommit(window.fixtureAction)');compare(await read(),expected);await wait(180);await shot('four-desktop-midflight');await wait(700);assert.ok(await clean());await shot('four-desktop-landed');assert.equal(await ev("Number(document.getElementById('four-board').dataset.ply)"),1);
    await resize(390,844);expected=await four();await ev('window.fixtureCommit(window.fixtureAction)');compare(await read(),expected);await wait(180);await shot('four-mobile-midflight');await resize(844,390);assert.ok(await clean());assert.equal(await ev("Number(document.getElementById('four-board').dataset.ply)"),1);await reduce(true);await four();await ev('window.fixtureCommit(window.fixtureAction)');assert.ok(await clean());assert.equal(await ev("Number(document.getElementById('four-board').dataset.ply)"),1);console.log('PASS real four-seat teams, partner transfer, refused action, mobile rotation, reduced motion');
  }
  assert.deepEqual(errors,[]);
}finally{socket?.close();chrome.kill();server.close();await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
