import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {startPrivateServer} from '../server/private-server.mjs';

const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-passive-arsenals-'));
const chromePath=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'/usr/bin/google-chrome');
const browsers=[];let app;
async function browser(label,width,height){
 const profile=path.join(dir,label);await fs.mkdir(profile);
 const child=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,`--window-size=${width},${height}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
 const record={child};browsers.push(record);let port;
 for(let i=0;i<100;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await sleep(75)}}
 assert.ok(port,label+' CDP');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json(),ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);record.ws=ws;
 await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail});const pending=new Map(),errors=[];let id=0;
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);ws.send(JSON.stringify({id:n,method,params}));});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until=async expr=>{for(let i=0;i<180;i++){if(await ev(expr))return;await sleep(75)}throw Error(label+' timeout '+expr);};
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
 const select=(id,v)=>ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
 const square=s=>ev('document.querySelector('+JSON.stringify('[data-square='+s+']')+').click()');
 const nav=url=>cdp('Page.navigate',{url});
 const position=async selector=>{const p=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()`);assert.ok(p,label+' '+selector);return p};
 const hover=async selector=>{const p=await position(selector);await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:p.x,y:p.y});};
 const tap=async selector=>{const p=await position(selector);assert.ok(p.h>=44,selector+' target <44px');await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
 const key=async (key,code,num)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:num});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:num});};
 const screenshot=async name=>{if(!process.env.L18_PASSIVE_SCREEN_DIR)return;await fs.mkdir(process.env.L18_PASSIVE_SCREEN_DIR,{recursive:true});const shot=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(process.env.L18_PASSIVE_SCREEN_DIR,name+'.png'),Buffer.from(shot.data,'base64'));};
 await cdp('Page.enable');await cdp('Runtime.enable');
 return {cdp,ev,until,click,select,square,nav,hover,tap,key,position,screenshot,errors};
}
const passive=(local)=>'#'+(local?'actions':'opponentArsenal')+' .passive-card';
const monitor=c=>c.ev(`(()=>{const fetch0=window.fetch;window.__commands=[];window.fetch=(url,options)=>{if(typeof url==='string'&&url.endsWith('/commands')&&options?.method==='POST')window.__commands.push(JSON.parse(options.body).type);return fetch0(url,options)}})()`);
const commands=c=>c.ev('window.__commands');
const inspect=async(c,description)=>{
 await c.until("document.getElementById('duel-info-panel')&&!document.getElementById('duel-info-panel').hidden");
 assert.ok((await c.ev("[...document.querySelectorAll('#duel-info-panel p')].map(e=>e.textContent)")).includes(description),'canonical description in tooltip');
 assert.ok((await c.ev("[...document.querySelectorAll('#inspect p')].map(e=>e.textContent)")).includes(description),'canonical description in inspector');
};
try{
 app=await startPrivateServer({dbPath:':memory:',enableKoumei:true});
 const roster=await (await fetch(app.url+'/roster')).json(),a=await browser('white-desktop',1280,920),b=await browser('black-mobile',390,844);
 await a.nav(app.url);await a.until("!document.getElementById('create').disabled&&document.getElementById('connection').textContent==='Arbitre connecté'");await a.select('preset','all-safe');await a.click('create');await a.until("!document.getElementById('lobby').hidden");
 const invite=await a.ev("document.getElementById('invite').value");await b.nav(invite);await b.until("!document.getElementById('join').disabled&&document.getElementById('code').value.length===16");await b.click('join');await Promise.all([a.until("document.getElementById('lobbyHint').textContent.includes('deux places')"),b.until("!document.getElementById('lobby').hidden")]);
 await a.select('frame','mag');await a.until("document.getElementById('frame').value==='mag'&&!document.getElementById('ready').disabled");await b.until("document.querySelector('#seats .seat-archive:first-child > p').textContent.includes('Mag')");await b.select('frame','koumei');await b.until("document.getElementById('frame').value==='koumei'&&!document.getElementById('ready').disabled");await a.until("document.querySelector('#seats .seat-archive:nth-child(2) > p').textContent.includes('Koumei')");
 await a.click('ready');await a.until("document.getElementById('ready').textContent.includes('Annuler')");await b.until("document.querySelector('#seats .seat-archive:first-child > p').textContent.includes('Prêt')");await b.click('ready');await Promise.all([a.until("!document.getElementById('match').hidden"),b.until("!document.getElementById('match').hidden")]);
 // Force real touchscreen interaction on the black seat, whose turn is not active.
 await b.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await b.cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await Promise.all([monitor(a),monitor(b)]);
 for(const c of [a,b]){
  assert.equal(await c.ev("document.querySelectorAll('.camp-arsenal .passive-card').length"),2,'one passive in each arsenal');
  for(const [local,list] of [[true,'powers'],[false,'opponentPowers']]){
   const sel=passive(local);
   assert.equal(await c.ev(`document.querySelector(${JSON.stringify(sel)}).nextElementSibling?.id`),list,'passive immediately above powers');
   const data=await c.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});return {permanent:e.innerText,enabled:!e.disabled,pressed:e.hasAttribute('aria-pressed'),spell:e.hasAttribute('data-spell')||e.hasAttribute('data-inspect-spell'),type:e.type,read:e.getAttribute('aria-describedby'),name:e.getAttribute('aria-label')}})()`);
   assert.match(data.permanent,/Passif/i);assert.match(data.permanent,/Permanent/i);assert.doesNotMatch(data.permanent,/charges?|cooldown|CD\s*\d/i);
   assert.ok(data.enabled&&!data.pressed&&!data.spell&&data.type==='button'&&data.read&&data.name,'passive is only an enabled information control');
   assert.equal(await c.ev(`document.getElementById(${JSON.stringify(list)}).querySelectorAll('.power-card').length`),3,'three powers remain distinct');
  }
  assert.equal(await c.ev('document.documentElement.scrollWidth<=innerWidth'),true,'no horizontal overflow');
 }
 assert.match(await a.ev("document.querySelector('#arsenalW .passive-card').innerText"),/Polarité/);
 assert.match(await a.ev("document.querySelector('#arsenalB .passive-card').innerText"),/Dés du Destin/);
 assert.match(await b.ev("document.querySelector('#arsenalW .passive-card').innerText"),/Polarité/);
 assert.match(await b.ev("document.querySelector('#arsenalB .passive-card').innerText"),/Dés du Destin/);
 // Desktop hover, then native focus and Enter on the opposing passive.
 await a.cdp('Page.bringToFront');await a.hover(passive(true));await inspect(a,roster.mag.desc);await a.screenshot('passif-desktop');
 await a.ev(`document.querySelector(${JSON.stringify(passive(false))}).focus()`);await inspect(a,roster.koumei.desc);await a.key('Enter','Enter',13);await inspect(a,roster.koumei.desc);
 assert.match(roster.koumei.desc,/engagés par l'arbitre/);await a.key('Escape','Escape',27);await a.until("document.getElementById('duel-info-panel').hidden");
 // Mobile touch both cards while it is the opponent's turn; neither sends action.
 await b.cdp('Page.bringToFront');await b.tap(passive(true));await inspect(b,roster.koumei.desc);await b.screenshot('passif-mobile');await b.tap(passive(false));await inspect(b,roster.mag.desc);
 assert.deepEqual(await commands(a),[]);assert.deepEqual(await commands(b),[]);
 assert.match(await a.ev("document.getElementById('counter').textContent"),/Action 0/);
 assert.match(await b.ev("document.getElementById('counter').textContent"),/Action 0/);
 await b.ev("window.__passiveRef=document.querySelector('#actions .passive-card')");
 // Two genuine classical moves advance the game. Both information cards remain
 // present and the local one is not destroyed by opponent polling/render.
 await a.square('e2');await a.square('e4');await a.until("document.getElementById('counter').textContent.includes('Action 1')");await b.until("document.getElementById('counter').textContent.includes('Action 1')");
 assert.equal(await b.ev("window.__passiveRef===document.querySelector('#actions .passive-card')"),true);
 // White is no longer active; keyboard inspection remains possible.
 await a.ev(`document.querySelector(${JSON.stringify(passive(true))}).focus()`);await inspect(a,roster.mag.desc);
 await b.square('h7');await b.square('h6');await b.until("document.getElementById('counter').textContent.includes('Action 2')");await a.until("document.getElementById('counter').textContent.includes('Action 2')");
 // Mag may now select Attraction. Passive inspection preserves the armed power,
 // intent options, and server sequence. Only the two deliberately played moves produced commands.
 await a.until("document.querySelector('#powers [data-spell=pull]')&&!document.querySelector('#powers [data-spell=pull]').disabled");
 await a.ev("document.querySelector('#powers [data-spell=pull]').click()");
 const selection=()=>a.ev("({pressed:document.querySelector('#powers [data-spell=pull]').getAttribute('aria-pressed'),hint:document.getElementById('hint').textContent,intents:[...document.getElementById('intents').options].map(e=>e.value)})");
 const before=await selection();assert.equal(before.pressed,'true');await a.ev(`document.querySelector(${JSON.stringify(passive(true))}).click()`);await inspect(a,roster.mag.desc);assert.deepEqual(await selection(),before);
 assert.deepEqual(await commands(a),['SUBMIT_ACTION']);assert.deepEqual(await commands(b),['SUBMIT_ACTION']);assert.deepEqual(a.errors,[]);assert.deepEqual(b.errors,[]);
 console.log('PASS Conclave passive arsenals: canonical Mag/Koumei, both camps both seats, actual desktop hover/focus/Enter/Escape and mobile tap, immutable action selection, stable remote render, 3 powers each, zero action from inspection');
}finally{
 for(const b of browsers){b.ws?.close();b.child.kill();}
 await app?.close();assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-passive-arsenals-'));await sleep(250);try{await fs.rm(dir,{recursive:true,force:true})}catch{}
}
