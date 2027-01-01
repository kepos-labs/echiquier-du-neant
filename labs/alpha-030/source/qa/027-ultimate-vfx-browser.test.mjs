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
      const spec=u.searchParams.get('fixture');if(!['mag','volt','excalibur','ember','zephyr'].includes(spec))throw Error('unknown fixture');
      body=body.toString('utf8').replace(/<script type="module" src="\.\/four-page\.mjs[^"]*"><\/script>/,`<script type="module">import {mountFourUI} from './four-ui.mjs?v=25.0';import {createFourPosition,applyFourAction,settleFourTurn} from '../four-engine.mjs?v=25.0';const unit=(seat,type)=>({seat,type,moved:true}),K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')},kit=${JSON.stringify(spec)},pieces={mag:{e5:unit('e','n'),f5:unit('e','r'),e4:unit('s','n')},volt:{e5:unit('s','n')},excalibur:{e5:unit('s','r'),e7:unit('e','n')},ember:{e5:unit('s','n'),e7:unit('e','r')},zephyr:{e5:unit('s','p'),f5:unit('n','n'),g5:unit('e','b'),h5:unit('w','p')}},intents={mag:{kind:'spell',spellId:'crush',from:'e5',to:'f5'},volt:{kind:'spell',spellId:'discharge',from:'e5',to:'e7'},excalibur:{kind:'spell',spellId:'blade',from:'e5',to:'e7'},ember:{kind:'spell',spellId:'inferno',from:'e2',to:'e2'},zephyr:{kind:'spell',spellId:'tornado',from:'mode:right',to:'g5'}};let state=createFourPosition({board:{...K,...pieces[kit]},mode:'teams',topology:'cross',turn:kit==='ember'?'e':'s',kits:{s:kit},rapid:true,experimentalKits:true,heldKits:true});const action=intents[kit];if(kit==='ember'){action.graveId=state.board.e5.id;state=applyFourAction(state,{kind:'move',from:'e7',to:'e5'}).state;state.turn='s';state.ready=false;state=settleFourTurn(state).state;state.emberState.s.flames=2;}window.fixtureState=state;window.fixtureAction=action;window.fixtureResult=applyFourAction(state,action);window.fixtureCommit=mountFourUI(document,{createGame:()=>state}).commitLocalFixture;</script>`);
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
  const read=()=>ev(`(()=>({spell:document.querySelector('[data-ultimate-vfx-spell]')?.dataset.ultimateVfxSpell,ids:[...document.querySelectorAll('[data-ultimate-vfx-id],[data-tornado-id]')].map(e=>({id:e.dataset.ultimateVfxId||e.dataset.tornadoId,to:e.closest('[data-square]')?.dataset.square,anim:e.getAnimations().length})),decor:document.querySelectorAll('.ultimate-vfx-decoration').length,beam:document.querySelectorAll('.ultimate-vfx-beam').length}))()`);
  const clean=()=>ev("!document.querySelector('[data-ultimate-vfx-active],[data-ultimate-vfx-id],[data-tornado-active],[data-tornado-id],.ultimate-vfx-decoration,.ultimate-vfx-lift,.tornado-lift')");
  const spells={mag:'crush',volt:'discharge',excalibur:'blade',ember:'inferno',zephyr:'tornado'};
  const {resolveAcademyPower}=await import('../public/echiquier/academy-core.mjs');const A12=await import('../public/echiquier/academy-p12.mjs'),A3=await import('../public/echiquier/academy-p3.mjs'),A5=await import('../public/echiquier/academy-p5.mjs');
  const E=await import('../public/echiquier/engine.mjs'),D=await import('../public/echiquier/ultimate-vfx-duel.mjs'),F=await import('../public/echiquier/ultimate-vfx-four.mjs');
  async function press(sel){await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)throw Error('missing '+${JSON.stringify(sel)});e.scrollIntoView({block:'center',behavior:'instant'});e.click()})()`);}
  async function duel(kit){const sp=spells[kit],lesson=[...A12.lessons,...A3.lessons,...A5.lessons].find(l=>l.id===kit),step=lesson.steps.find(step=>step.solution?.spellId===sp),intent=step.solution;const g=step.createGame(),before=D.snapshotDuelUltimate(g);assert.ok(E.playSpell(g,sp,intent.from,intent.to));const expected=D.deriveDuelUltimate(before,D.snapshotDuelUltimate(g),{committed:true,intent});assert.ok(expected);
   await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await ev(`document.dispatchEvent(new CustomEvent('echiquier:academy-power',{detail:{frameId:${JSON.stringify(kit)},spellId:${JSON.stringify(sp)}}}))`);await until("!document.getElementById('tutorialBar').hidden&&document.querySelectorAll('#board .square').length===64");assert.ok(await clean(),'tutorial loading static');
   await ev(`([...document.querySelectorAll('[data-spell=${sp}]')].find(e=>!e.disabled&&e.getClientRects().length)).click()`);
   if(intent.from.startsWith('grave:')||intent.from.startsWith('mode:'))await press(`[data-choice="${intent.from}"]`);else await press(`#board [data-square="${intent.from}"]`);
   await ev("document.querySelector('#board').scrollIntoView({block:'center',behavior:'instant'})");await square(intent.to);return expected;
  }
  function compare(actual,expected){const fx=expected.effects,ts=fx.flatMap(e=>e.kind==='tornado'?e.transfers:e.kind==='transfer'||e.kind==='revive'?[e]:[]);assert.deepEqual(actual.ids.map(({id,to})=>({id,to})).sort((a,b)=>a.id.localeCompare(b.id)),ts.map(({id,to})=>({id,to})).sort((a,b)=>a.id.localeCompare(b.id)));assert.ok(actual.ids.every(e=>e.anim===1),'one transform / identity');if(fx.some(e=>e.kind==='remote-capture'))assert.equal(actual.beam,1);if(expected.spellId!=='tornado')assert.equal(actual.spell,expected.spellId);}
  await resize(1280,920);for(const kit of Object.keys(spells)){const expected=await duel(kit);compare(await read(),expected);await wait(125);await shot('duel-'+kit+'-midflight');await wait(850);assert.ok(await clean());console.log('PASS actual Academy duel',kit);}
  await resize(390,844);let expected=await duel('volt');compare(await read(),expected);await wait(120);await shot('duel-volt-mobile');await resize(844,390);assert.ok(await clean());await reduced(true);await duel('mag');assert.ok(await clean());await reduced(false);
  async function four(kit){await cdp('Page.navigate',{url:origin+'/echiquier/four/?fixture='+kit});await until('!!window.fixtureCommit&&!!window.fixtureResult?.ok');await click('four-start');await until("!document.getElementById('four-game').hidden");await ev("document.querySelector('#four-board').scrollIntoView({block:'center',behavior:'instant'})");assert.ok(await clean());const data=await ev('({before:fixtureState,result:fixtureResult,intent:fixtureAction})');const expected=F.deriveFourUltimate(data.before,data.result,data.intent);assert.ok(expected);await ev('fixtureCommit({kind:"spell",spellId:fixtureAction.spellId,from:"a1",to:"a1"})');assert.ok(await clean());await ev('fixtureCommit(fixtureAction)');return expected;}
  await resize(1280,920);for(const kit of Object.keys(spells)){expected=await four(kit);compare(await read(),expected);await wait(125);await shot('four-'+kit+'-midflight');await wait(850);assert.ok(await clean());console.log('PASS actual four-seat commit',kit);}
  await resize(390,844);expected=await four('mag');compare(await read(),expected);await wait(125);await shot('four-mag-mobile');const scroll=await ev(`(()=>{const e=document.getElementById('four-scroll'),old=e.scrollLeft;e.scrollLeft=old===0?e.scrollWidth-e.clientWidth:0;return {old,now:e.scrollLeft}})()`);assert.notEqual(scroll.old,scroll.now,'actual nested horizontal scroll');await until("!document.querySelector('[data-ultimate-vfx-active]')");assert.ok(await clean());assert.ok(await ev("Number(document.getElementById('four-board').dataset.ply)===1"));expected=await four('zephyr');compare(await read(),expected);await ev(`(()=>{const e=document.getElementById('four-scroll');e.scrollLeft=e.scrollLeft===0?e.scrollWidth-e.clientWidth:0})()`);await until("!document.querySelector('[data-tornado-active]')");assert.ok(await clean());expected=await four('volt');compare(await read(),expected);await resize(844,390);assert.ok(await clean());await reduced(true);await four('ember');assert.ok(await clean());assert.deepEqual(errors,[]);
}finally{socket?.close();chrome.kill();server.close();await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
