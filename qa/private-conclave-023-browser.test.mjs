import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-023-conclave-browser-'));
const chrome=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'/usr/bin/google-chrome');
let app,child,browser;const clients=[];let time=1000;
async function socket(url){
 const ws=new WebSocket(url);await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail;});let serial=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const id=++serial;pending.set(id,[ok,fail]);ws.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 return {ws,cdp,ev,errors};
}
try{
 app=await startPrivateServer({now:()=>time,maxRequestsPerMinute:1000,maxGlobalRequestsPerMinute:2000});
 const api=async(method,url,body,secret)=>{const r=await fetch(app.url+url,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(secret?{authorization:'Bearer '+secret}:{})},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();assert.ok(r.status===200||r.status===201,JSON.stringify(data));return data;};
 const w=await api('POST','/rooms',{version:1,preset:'intro',hostColor:'w'}),room='/rooms/'+w.roomCode,b=await api('POST',room+'/join',{version:1});
 let state=b.state;
 for(const [seat,frame] of [[w,'mag'],[b,'volt']])state=await api('POST',room+'/commands',{version:1,expectedVersion:state.roomVersion,actionId:randomUUID(),type:'SELECT_FRAME',frame},seat.seatToken);
 child=spawn(chrome,['--headless=new','--disable-gpu','--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+dir,'--window-size=1440,1000','about:blank'],{windowsHide:true,stdio:'ignore'});
 let port;for(let i=0;i<100;i++){try{port=(await fs.readFile(path.join(dir,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await delay(100);}}assert.ok(port,'Chrome CDP available');const cdpBase='http://127.0.0.1:'+port;
 browser=await socket((await (await fetch(cdpBase+'/json/version')).json()).webSocketDebuggerUrl);
 async function page(label,seat=null,mobile=false){
  const {targetId}=await browser.cdp('Target.createTarget',{url:'about:blank'});let info;
  for(let i=0;i<40;i++){info=(await(await fetch(cdpBase+'/json/list')).json()).find(x=>x.id===targetId);if(info)break;await delay(50);}
  assert.ok(info);const p=await socket(info.webSocketDebuggerUrl);clients.push(p);await p.cdp('Page.enable');await p.cdp('Runtime.enable');
  if(mobile)await p.cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  if(seat)await p.cdp('Page.addScriptToEvaluateOnNewDocument',{source:'if(location.origin==='+JSON.stringify(app.url)+'&&!sessionStorage.getItem("void-chess.private.session.v1"))sessionStorage.setItem("void-chess.private.session.v1",'+JSON.stringify(JSON.stringify({code:seat.roomCode,seat:seat.seat,token:seat.seatToken}))+');'});
  p.until=async expr=>{await p.cdp('Page.bringToFront');for(let i=0;i<400;i++){try{if(await p.ev(expr))return;}catch{}await delay(75);}throw Error(label+' timeout '+expr+' / '+String(await p.ev('document.body?.innerText?.slice(0,800)').catch(()=>'')));};
  p.nav=url=>p.cdp('Page.navigate',{url});
  p.click=id=>p.ev('document.getElementById('+JSON.stringify(id)+').click()');
  p.select=(id,val)=>p.ev('(()=>{const e=document.getElementById('+JSON.stringify(id)+');e.value='+JSON.stringify(val)+';e.dispatchEvent(new Event("change",{bubbles:true}));})()');
  p.square=s=>p.ev('document.querySelector("#board [data-square='+s+']").click()');
  return p;
 }
 const host=await page('host',w),guest=await page('guest',b),viewer=await page('viewer',null,true);
 const invite=app.url+'/?room='+w.roomCode;
 await host.nav(invite);await guest.nav(invite);
 await host.until("!document.getElementById('lobby').hidden&&!document.getElementById('clockPreset').disabled");
 await host.select('clockPreset','5+3');await host.until("document.getElementById('clockPreset').value==='5+3'&&!document.getElementById('ready').disabled");
 await guest.until("!document.getElementById('lobby').hidden&&document.getElementById('clockPreset').value==='5+3'");
 assert.equal(await guest.ev("document.getElementById('clockPreset').disabled"),true);
 assert.match(await guest.ev("document.getElementById('ready').textContent"),/5\+3/);
 await host.ev("document.getElementById('spectatorConsent').open=true");await host.click('spectatorToggle');
 await guest.until("document.getElementById('spectatorConsentStatus').textContent.includes('adversaire est d’accord')");
 await guest.ev("document.getElementById('spectatorConsent').open=true");await guest.click('spectatorToggle');
 await host.until("document.getElementById('spectatorLink').value.includes('#spectator=')");
 const link=await host.ev("document.getElementById('spectatorLink').value");assert.match(link,/\?room=[A-F0-9]{16}#spectator=[A-Za-z0-9_-]{43}$/);assert.ok(!link.includes(w.seatToken)&&!link.includes(b.seatToken));
 await host.click('ready');await guest.until("document.getElementById('seats').textContent.includes('Mag · Prêt')");await guest.click('ready');
 await host.until("!document.getElementById('match').hidden&&!document.getElementById('matchClock').hidden");
 await guest.until("!document.getElementById('match').hidden&&!document.getElementById('matchClock').hidden");
 assert.equal(await host.ev("document.querySelectorAll('#board .square').length"),64);
 const aboveFold="(()=>{const b=document.getElementById('board').getBoundingClientRect(),w=document.getElementById('arsenalW').getBoundingClientRect(),n=document.getElementById('arsenalB').getBoundingClientRect();return b.width>500&&Math.abs(b.width-b.height)<3&&w.right<b.left&&n.left>b.right&&Math.abs(w.width-n.width)<3&&b.bottom<innerHeight})()";
 assert.ok(await host.ev(aboveFold),'Timed desktop board remains fully visible between symmetric arsenals');
 assert.equal(await host.ev("document.getElementById('spectatorShortcut').hidden"),false);
 await host.click('spectatorShortcut');assert.equal(await host.ev("document.getElementById('spectatorConsent').open"),true);
 assert.equal(await host.ev("document.getElementById('spectatorConsent').parentElement.id"),'matchSpectatorMount');
 await host.ev('window.scrollTo(0,0)');assert.ok(await host.ev(aboveFold),'Opening observation settings must never push the board below viewport');

 await viewer.nav(link);await viewer.until("!document.getElementById('spectatorPanel').hidden&&document.querySelectorAll('#spectatorBoard .square').length===64");
 assert.ok(await viewer.ev("document.getElementById('entry').hidden&&document.getElementById('match').hidden&&document.querySelectorAll('#spectatorBoard button').length===0&&document.documentElement.scrollWidth<=innerWidth+1&&Math.abs(document.getElementById('spectatorBoard').getBoundingClientRect().width-document.getElementById('spectatorBoard').getBoundingClientRect().height)<2"));
 await host.until("document.getElementById('counter').textContent.includes('Ton tour')");
 await host.square('e2');assert.equal(await host.ev("document.querySelector('#board [data-square=e2]').classList.contains('selected')"),true);
 await guest.until("!document.getElementById('offerDraw').disabled");await guest.click('offerDraw');
 await host.until("!document.getElementById('drawChoices').hidden");
 assert.equal(await host.ev("document.querySelector('#board [data-square=e2]').classList.contains('selected')"),true,'control-only version must preserve selected pawn');
 time+=1000;await host.square('e4');await guest.until("document.getElementById('counter').textContent.includes('Action 1')");
 await viewer.until("document.getElementById('spectatorStatus').textContent.includes('Action 1')");
 assert.equal(await viewer.ev("document.querySelector('#spectatorBoard [data-square=e4]').classList.contains('occupied')"),true);
 // Hash-only navigation in same player tab must reload into spectator even
 // when the invite query is identical; prior seat survives without authority.
 const saved=await host.ev("sessionStorage.getItem('void-chess.private.session.v1')");
 await host.ev("location.hash="+JSON.stringify(new URL(link).hash));
 await host.until("!document.getElementById('spectatorPanel').hidden&&document.querySelectorAll('#spectatorBoard .square').length===64");
 assert.equal(await host.ev("sessionStorage.getItem('void-chess.private.session.v1')"),saved);
 assert.equal(await host.ev("document.getElementById('match').hidden"),true);
 await host.ev("location.hash=''");await host.until("!document.getElementById('match').hidden");assert.equal(await host.ev("sessionStorage.getItem('void-chess.private.session.v1')"),saved);
 await guest.until("document.getElementById('spectatorToggle').getAttribute('aria-pressed')==='true'&&!document.getElementById('spectatorToggle').disabled");
 await guest.click('spectatorToggle');await viewer.until("document.getElementById('spectatorBoard').hidden&&document.getElementById('spectatorStatus').textContent.includes('révoqué')");
 time+=300000;await host.until("document.getElementById('result').textContent.includes('Temps écoulé')");await guest.until("document.getElementById('result').textContent.includes('Blancs victorieux')");
 assert.equal(await host.ev("document.getElementById('clockB').textContent"),'00:00');
 await host.click('rematch');await guest.until("document.getElementById('rematch').textContent==='Accepter la revanche'");await guest.click('rematch');
 await host.until("!document.getElementById('lobby').hidden&&document.getElementById('clockPreset').value==='5+3'");
 assert.equal(await host.ev("document.getElementById('roomCode').textContent"),w.roomCode);assert.equal(await host.ev("document.getElementById('spectatorLink').value"),'');
 for(const p of clients)assert.deepEqual(p.errors,[]);
 console.log('PASS Chrome desktop players + 390px spectator: consent/token isolation, clock acknowledgment, selected pawn survives draw offer, move/observation, hash reload, revocation, timeout and same-lobby rematch.');
}finally{
 for(const p of clients)p.ws.close();browser?.ws.close();if(child&&child.exitCode===null){child.kill();await new Promise(r=>{if(child.exitCode!==null)r();else child.once('exit',r);});}await app?.close();
 assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-023-conclave-browser-'));await delay(300);try{await fs.rm(dir,{recursive:true,force:true});}catch{}
}
