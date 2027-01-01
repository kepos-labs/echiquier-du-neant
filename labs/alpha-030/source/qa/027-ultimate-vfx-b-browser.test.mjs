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
    if(u.searchParams.get('fixture')&&p.endsWith(path.join('four','index.html'))){
      const spec=u.searchParams.get('fixture');if(!['frost','loki','trinity','hildryn','titania','nidus','khora'].includes(spec))throw Error('unknown fixture');
      body=body.toString('utf8').replace(/<script type="module" src="\.\/four-page\.mjs[^"]*"><\/script>/,`<script type="module">import {mountFourUI} from './four-ui.mjs?v=25.0';import {createFourPosition,applyFourAction,settleFourTurn} from '../four-engine.mjs?v=25.0';const unit=(seat,type)=>({seat,type,moved:true}),K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')},kit=${JSON.stringify(spec)},pieces={frost:{f6:unit('s','n'),g6:unit('s','p'),f7:unit('e','n'),e6:unit('n','n'),g7:unit('w','p')},loki:{e5:unit('s','p'),g6:unit('e','n')},trinity:{e5:unit('s','n'),f9:unit('s','r'),e6:unit('n','p')},hildryn:{e5:unit('s','r'),g6:unit('e','r')},titania:{e5:unit('s','q')},nidus:{e5:unit('s','p'),e6:unit('e','p')},khora:{f4:{...unit('s','n'),logical:'venari'},e6:unit('e','p')}},intents={frost:{kind:'spell',spellId:'avalanche',from:'f6',to:'f6'},loki:{kind:'spell',spellId:'disarm',from:'h1',to:'h1'},trinity:{kind:'spell',spellId:'blessing',from:'h1',to:'h1'},hildryn:{kind:'spell',spellId:'aegis',from:'e5',to:'e5'},titania:{kind:'spell',spellId:'razorwing',from:'e5',to:'e5'},nidus:{kind:'spell',spellId:'ravenous',from:'e5',to:'e5'},khora:{kind:'spell',spellId:'strangledome',from:'e5',to:'e5'}};const state=createFourPosition({board:{...K,...pieces[kit]},mode:'teams',topology:'cross',turn:'s',kits:{s:kit},rapid:true,experimentalKits:true,heldKits:true}),action=intents[kit];window.fixtureState=state;window.fixtureAction=action;window.fixtureResult=applyFourAction(state,action);window.fixtureCommit=mountFourUI(document,{createGame:()=>state}).commitLocalFixture;</script>`);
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
  const shot=async label=>{const dir=process.env.ULTIMATE_VFX_SCREEN_DIR;if(!dir)return;await fs.mkdir(dir,{recursive:true});const ss=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(dir,label+'.png'),Buffer.from(ss.data,'base64'));};
  const resize=async(width,height)=>{await cdp('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});await wait(100)};
  const reduced=async v=>cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:v?'reduce':'no-preference'}]});
  const read=()=>ev("Array.from(document.querySelectorAll('.ultimate-vfx-batch-mark')).map(e=>({spell:e.dataset.ultimateSpell,target:e.parentElement.dataset.vfxSeat?'seat:'+e.parentElement.dataset.vfxSeat:'cell:'+e.parentElement.querySelector('[data-square]')?.dataset.square,anim:e.getAnimations().length,motif:e.dataset.motif,text:e.textContent}))");
  const clean=()=>ev("!document.querySelector('[data-ultimate-batch-active],.ultimate-vfx-batch-mark,[data-ultimate-vfx-active],[data-tornado-active]')");
  const spells={frost:'avalanche',loki:'disarm',trinity:'blessing',hildryn:'aegis',titania:'razorwing',nidus:'ravenous',khora:'strangledome'};
  const E=await import('../public/echiquier/engine.mjs'),D=await import('../public/echiquier/ultimate-vfx-duel.mjs'),R=await import('../public/echiquier/ultimate-vfx-registry.mjs'),{DUEL_VISUAL_REGISTRY:DR}=await import('../public/echiquier/ultimate-vfx-b-duel-registry.mjs'),{FOUR_VISUAL_REGISTRY:FR}=await import('../public/echiquier/ultimate-vfx-b-registry.mjs');
  const A12=await import('../public/echiquier/academy-p12.mjs'),A3=await import('../public/echiquier/academy-p3.mjs'),A4=await import('../public/echiquier/academy-p4.mjs'),A5=await import('../public/echiquier/academy-p5.mjs');
  async function duel(kit){const sp=spells[kit],lesson=[...A12.lessons,...A3.lessons,...A4.lessons,...A5.lessons].find(l=>l.id===kit),step=lesson.steps.find(step=>step.solution?.spellId===sp),intent=step.solution,g=step.createGame(),snapshot=()=>{const b=D.snapshotDuelUltimate(g);return {...b,observed:R.observeDuelVisuals(g,b,DR,intent)}},before=snapshot();assert.ok(E.playSpell(g,sp,intent.from,intent.to));const after=snapshot(),expected=R.deriveCommittedVisuals({board:'duel',view:'live',committed:true,actor:before.seat,previousSeq:before.seq,nextSeq:after.seq,before,after,intent},DR);assert.ok(expected.length);
  await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await ev("document.dispatchEvent(new CustomEvent('echiquier:academy-power',{detail:{frameId:"+JSON.stringify(kit)+",spellId:"+JSON.stringify(sp)+"}}))");await until("!document.getElementById('tutorialBar').hidden&&document.querySelectorAll('#board .square').length===64");await ev("document.querySelector('#board').scrollIntoView({block:'center',behavior:'instant'})");assert.ok(await clean());
  await ev("([...document.querySelectorAll('[data-spell="+sp+"]')].find(e=>!e.disabled&&e.getClientRects().length)).click()");
  if(!await ev("!!document.querySelector('[data-ultimate-batch-active]')")&&intent.from&&intent.from!=='global'){await square(intent.from);if(!await ev("!!document.querySelector('[data-ultimate-batch-active]')"))await square(intent.to);}
  return expected;}
  function compare(actual,expected){const effects=expected[0].effects;const targets=Array.from(new Set(effects.map(e=>e.kind.startsWith('seat-')?'seat:'+e.seat:'cell:'+e.square))).sort();assert.deepEqual(actual.map(e=>e.target).sort(),targets);assert.ok(actual.every(e=>e.anim===1&&e.text&&e.spell===expected[0].spellId&&e.motif));}
  await resize(1280,920);for(const kit of Object.keys(spells)){const expected=await duel(kit);compare(await read(),expected);await shot('duel-b-'+kit);await wait(850);assert.ok(await clean());console.log('PASS actual B Academy duel',kit);}
  async function four(kit){await cdp('Page.navigate',{url:origin+'/echiquier/four/?fixture='+kit});await until('!!window.fixtureCommit&&!!window.fixtureResult?.ok');await click('four-start');await until("!document.getElementById('four-game').hidden");await ev("document.querySelector('#four-board').scrollIntoView({block:'center',behavior:'instant'})");assert.ok(await clean());const data=await ev('({before:fixtureState,result:fixtureResult,intent:fixtureAction})');const expected=R.deriveCommittedVisuals({board:'four',view:'live',committed:true,actor:data.before.turn,previousSeq:0,nextSeq:1,before:data.before,after:data.result.state,intent:data.intent,events:data.result.events},FR);assert.ok(expected.length);await ev('fixtureCommit({kind:"spell",spellId:fixtureAction.spellId,from:"a1",to:"a1"})');assert.ok(await clean());await ev('fixtureCommit(fixtureAction)');return expected;}
  for(const kit of Object.keys(spells)){const expected=await four(kit);compare(await read(),expected);await shot('four-b-'+kit);await wait(850);assert.ok(await clean());console.log('PASS actual B four-seat',kit);}
  await resize(390,844);let expected=await four('nidus');compare(await read(),expected);await ev("(()=>{const e=document.getElementById('four-scroll');e.scrollLeft=e.scrollLeft===0?e.scrollWidth-e.clientWidth:0})()");await until("!document.querySelector('[data-ultimate-batch-active]')");assert.ok(await clean());await reduced(true);await four('khora');assert.ok(await clean());assert.deepEqual(errors,[]);
}finally{socket?.close();chrome.kill();server.close();if(path.dirname(profile)===os.tmpdir()&&path.basename(profile).startsWith('relais-impact-qa-'))await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
