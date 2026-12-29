import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';
import {newGame} from '../public/echiquier/engine.mjs?v=20.0';
import {encodeCanonical,applyIntent} from '../public/echiquier/match-codec.mjs?v=20.0';

// Seed only synthetic local rooms with reproducible reachable tactical positions.
// The live arbiter validates every UI command; no game API accepts a custom FEN.
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-sidebar-layout-'));
const dbPath=path.join(dir,'rooms.sqlite'),profile=path.join(dir,'chrome');
let app,chrome,ws;const fixtures=[],errors=[];
const opts={rapid:true,seed:123};let clockOffset=0;
const start=()=>startPrivateServer({dbPath,port:0,now:()=>Date.now()+clockOffset});
const call=async(method,route,body,token)=>{
 const res=await fetch(app.url+route,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
 return {status:res.status,body:await res.json()};
};
async function setup(w,b,fen,steps=[]){
 const created=await call('POST','/rooms',{version:1,preset:'all-safe'});assert.equal(created.status,201);
 const room='/rooms/'+created.body.roomCode,wt=created.body.seatToken;
 const joined=await call('POST',room+'/join',{version:1});assert.equal(joined.status,201);
 const bt=joined.body.seatToken;
 let state=joined.body.state;
 for(const [token,type,more] of [[wt,'SELECT_FRAME',{frame:w}],[bt,'SELECT_FRAME',{frame:b}],[wt,'SET_READY',{ready:true}],[bt,'SET_READY',{ready:true}]]){
  const res=await call('POST',room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type,...more},token);assert.equal(res.status,200);state=res.body;
 }
 const initial=newGame(w,b,fen,opts);let g=initial;const entries=[];
 for(const [seat,intent] of steps){const a=await applyIntent(g,{seat,intent,actionId:randomUUID(),expectedSeq:g.log.length});assert.ok(a.ok,a.code);entries.push(a.entry);g=a.state;}
 const fixture={roomCode:created.body.roomCode,room,wt,bt,g,initial,entries};fixtures.push(fixture);return fixture;
}
const get=async f=>{const r=await call('GET',f.room,undefined,f.wt);assert.equal(r.status,200);return r.body;};
try{
 app=await start();
 const fixture=await setup('caliban','yareli',undefined);
 await app.close();app=null;
 const db=new DatabaseSync(dbPath);
 try{
  for(const f of fixtures){
   const row=db.prepare('SELECT body FROM rooms WHERE code=?').get(f.roomCode),r=JSON.parse(row.body);
   r.canonical=encodeCanonical(f.g);r.initialCanonical=encodeCanonical(f.initial);
   r.lastEvent=null;
   db.prepare('UPDATE rooms SET body=? WHERE code=?').run(JSON.stringify(r),f.roomCode);
   for(const e of f.entries)db.prepare('INSERT INTO journal(code,seq,entry) VALUES(?,?,?)').run(f.roomCode,e.seq,JSON.stringify(e));
  }
 }finally{db.close();}
 app=await start();
 await fs.mkdir(profile);const chromePath=process.env.CHROME_PATH||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'/usr/bin/google-chrome');
 chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});
 let port;for(let i=0;i<80;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await wait(100);}}
 assert.ok(port);const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail;});
 let seq=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const id=++seq;pending.set(id,[ok,fail]);ws.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until=async expression=>{for(let i=0;i<160;i++){if(await ev(expression))return;await wait(75);}throw Error('Timeout: '+expression);};
 const click=sel=>ev('document.querySelector('+JSON.stringify(sel)+').click()');
 const square=s=>click('[data-square='+s+']');
 const mount=async (f,expectedSeq=f.g.log.length,seat='w')=>{
  await cdp('Page.navigate',{url:app.url+'/?room='+f.roomCode});
  await until("document.getElementById('connection')?.textContent==='Arbitre connecté'");
  await ev('sessionStorage.setItem("void-chess.private.session.v1",'+JSON.stringify(JSON.stringify({code:f.roomCode,seat,token:seat==='w'?f.wt:f.bt}))+')');
  await cdp('Page.reload',{ignoreCache:true});
  await until("!document.getElementById('match').hidden&&document.querySelectorAll('#board .square').length===64&&document.getElementById('counter').textContent.includes('Action "+expectedSeq+"')");
 };
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');
 const layout=async(inspect,journal,white,black,mobile=false)=>{
 const result=await ev("(()=>{const i=document.querySelector("+JSON.stringify(inspect)+"),j=document.querySelector("+JSON.stringify(journal)+"),w=document.querySelector("+JSON.stringify(white)+"),b=document.querySelector("+JSON.stringify(black)+"),board=document.getElementById('board'),r=e=>{const x=e.getBoundingClientRect();return {x:x.x,y:x.y,w:x.width,h:x.height,b:x.bottom,right:x.right}};return {i:r(i.closest('.panel')||i),j:r(j.closest('.panel')||j),w:r(w),b:r(b),board:r(board),scroll:document.documentElement.scrollWidth,viewport:innerWidth}})()");
 assert.ok(result.i.y>=result.w.b-1&&result.j.y>=result.b.b-1,JSON.stringify(result));assert.ok(result.scroll<=result.viewport+1,JSON.stringify(result));assert.ok(Math.abs(result.board.w-result.board.h)<3,JSON.stringify(result));
 if(!mobile){assert.ok(result.i.right<=result.board.x&&result.j.x>=result.board.right,JSON.stringify(result));assert.ok(Math.abs(result.i.y-result.j.y)<2,JSON.stringify(result));}else assert.ok(result.board.b<=Math.min(result.i.y,result.j.y),JSON.stringify(result));return result.board;
 };
 const privateLayout=mobile=>layout('#inspect','#eventLog','#privateCaptureW','#privateCaptureB',mobile);
 await mount(fixture);await until("document.querySelectorAll('#board .piece.loaded').length===32");assert.ok(await ev("[...document.querySelectorAll('#board .piece.loaded')].every(e=>getComputedStyle(e,'::after').content==='none'||getComputedStyle(e,'::after').display==='none')"),'No artificial pedestals in Orokin Conclave');assert.ok(await ev("getComputedStyle(document.querySelector('#board [data-square=a8] .unit-art')).filter.includes('orokin-obsidian')&&getComputedStyle(document.querySelector('#board [data-square=e8] .unit-art')).filter.includes('orokin-obsidian')&&!getComputedStyle(document.querySelector('#board [data-square=c1] .unit-art')).filter.includes('orokin-obsidian')"));
 const theme=v=>ev("(()=>{const e=document.getElementById('pieceTheme');e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");await theme('classic');await mount(fixture);assert.equal(await ev("document.getElementById('pieceTheme').value"),'classic');await until("document.querySelector('#board [data-square=e8] .piece.loaded')");assert.equal(await ev("getComputedStyle(document.querySelector('#board [data-square=e8] .unit-art')).display"),'none');assert.ok(await ev("getComputedStyle(document.querySelector('#board [data-square=a8] .unit-art')).display!=='none'&&!getComputedStyle(document.querySelector('#board [data-square=a8] .unit-art')).filter.includes('orokin-obsidian')"));assert.equal((await get(fixture)).seq,0);await theme('orokin');
 const before=await privateLayout(false);
 const key=async (key,virtual,text)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode:virtual,nativeVirtualKeyCode:virtual,...(text?{text,unmodifiedText:text}:{})});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:virtual,nativeVirtualKeyCode:virtual});};
 const powerId=await ev("(()=>{const b=document.querySelector('#powers button[data-spell]:not(:disabled)');if(!b)return null;window.qaPowerCard=b;b.focus();return b.dataset.spell})()");assert.ok(powerId,'Rapid fixture must expose at least one legal spell');await key('Enter',13,'\r');
 assert.equal(await ev("document.activeElement?.dataset.spell"),powerId,'Selecting a power must not destroy keyboard focus on its card');assert.ok(await ev("document.activeElement===window.qaPowerCard&&window.qaPowerCard.isConnected"),'Selection must leave the original card node mounted');
 assert.equal(await ev("document.activeElement.getAttribute('aria-pressed')"),'true');await key('Enter',13,'\r');assert.equal(await ev("document.activeElement.getAttribute('aria-pressed')"),'false');
 assert.equal((await get(fixture)).seq,0,'Selecting/canceling a spell never submits a command');
 await ev("document.querySelector('#board [data-square=a2]').focus()");await key('Enter',13,'\r');
 assert.equal(await ev("document.activeElement?.dataset.square"),'a2','Keyboard focus must remain on the selected source after the board is redrawn');
 assert.match(await ev("document.getElementById('inspect').textContent"),/Pion/);assert.equal(await ev("[...document.querySelectorAll('#board button.square')].filter(b=>b.tabIndex===0).length"),1,'A live board must be a single tab stop');
 await key('ArrowUp',38);assert.equal(await ev("document.activeElement?.dataset.square"),'a3','Arrow navigation follows displayed board orientation');
 await key('Enter',13,'\r');await until("document.getElementById('counter').textContent.includes('Action 1')");await until("!!document.querySelector('#eventLog [data-history-seq=\"1\"]')");
 const after=await privateLayout(false);assert.deepEqual(after,before);await click('#eventLog [data-history-seq="1"]');await until("!document.getElementById('historyBoard').hidden");await until("document.querySelector('#historyBoard [data-square=a2] .history-ghost img')?.naturalWidth>0");assert.ok(await ev("document.querySelector('#historyBoard [data-square=a2] .history-ghost').classList.contains('orthodox')"));await click('#historyReturn');await until("document.getElementById('historyBoard').hidden&&!document.getElementById('board').hidden");assert.deepEqual(await privateLayout(false),before);console.log('PASS desktop Conclave sidebar order, live/historical board stable');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await mount(fixture,1,'b');const mobileBefore=await privateLayout(true);const enabledBeforeHistory=await ev("[...document.querySelectorAll('#powers button')].map(b=>b.disabled)");assert.ok(enabledBeforeHistory.includes(false));await ev("document.querySelector('#board [data-square=a7]').focus()");await key('ArrowUp',38);assert.equal(await ev("document.activeElement?.dataset.square"),'a6','Arrow up for Black follows the inverted board');await square('a8');assert.match(await ev("document.getElementById('inspect').textContent"),/Méruline/);await click('#eventLog [data-history-seq="1"]');await until("!document.getElementById('historyBoard').hidden");await until("document.querySelector('#historyBoard [data-square=a2] .history-ghost img')?.naturalWidth>0");assert.ok(await ev("document.querySelector('#historyBoard [data-square=a2] .history-ghost').classList.contains('orthodox')"));await click('#historyReturn');await until("document.getElementById('historyBoard').hidden&&!document.getElementById('board').hidden");assert.deepEqual(await privateLayout(true),mobileBefore);assert.deepEqual(await ev("[...document.querySelectorAll('#powers button')].map(b=>b.disabled)"),enabledBeforeHistory,'Returning from historical view must restore legal powers and information buttons on this turn');console.log('PASS mobile Conclave board before sidebars; historical selection working');
 await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});await mount(fixture,1,'b');await privateLayout(true);console.log('PASS 320x568 private');
 await cdp('Emulation.setDeviceMetricsOverride',{width:568,height:320,deviceScaleFactor:1,mobile:true});await privateLayout(true);console.log('PASS 568x320 private');
 await app.close();app=null;
 const child=spawn(process.execPath,['preview.mjs'],{env:{...process.env,PORT:'0'},windowsHide:true,stdio:['ignore','pipe','pipe']});
 try{
  const local=await new Promise((ok,fail)=>{let buf='';const timer=setTimeout(()=>{fail(Error('preview timeout'));},10000);child.stdout.on('data',d=>{buf+=d.toString();const m=buf.match(/http:\/\/localhost:(\d+)\/echiquier\//);if(m){clearTimeout(timer);ok('http://127.0.0.1:'+m[1]+'/echiquier/');}});child.once('exit',()=>{clearTimeout(timer);fail(Error('preview exited'));});});
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:920,deviceScaleFactor:1,mobile:false});await cdp('Page.navigate',{url:local});
  await until("document.querySelector('#whiteFrame option[value=caliban]')&&document.querySelector('#blackFrame option[value=yareli]')&&!document.getElementById('setup').hidden");
  const select=async(id,val)=>ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(val)+";e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await select('playTrack','discovery');await select('mode','local');await select('whiteFrame','caliban');await select('blackFrame','yareli');await click('#start');
  await until("!document.getElementById('game').hidden&&document.querySelectorAll('#board .square').length===64");
  const localLayout=mobile=>layout('.camp-readout .inspector','.duel-side>.history','#railContentW','#railContentB',mobile);
  const soloBefore=await localLayout(false);await ev("document.querySelector('[data-square=a2]').dispatchEvent(new PointerEvent('pointerenter'))");assert.match(await ev("document.getElementById('inspectContent').textContent"),/Pion/);await square('a2');await square('a3');await until("document.getElementById('history').textContent.includes('a3')");const soloAfter=await localLayout(false);assert.equal(soloAfter.x,soloBefore.x);assert.equal(soloAfter.w,soloBefore.w);assert.equal(soloAfter.h,soloBefore.h);
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await localLayout(true);await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:568,deviceScaleFactor:1,mobile:true});await localLayout(true);console.log('PASS 320x568 local');await cdp('Emulation.setDeviceMetricsOverride',{width:568,height:320,deviceScaleFactor:1,mobile:true});await localLayout(true);console.log('PASS 568x320 local');assert.deepEqual(errors,[]);console.log('PASS local duel desktop/mobile same panel placement; actual inspect and journal update');
 }finally{child.kill();}
}finally{
 ws?.close();chrome?.kill();await app?.close();
 assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-sidebar-layout-'));
 await wait(300);await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});
}
