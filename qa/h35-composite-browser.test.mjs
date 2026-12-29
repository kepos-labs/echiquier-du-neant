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
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-h35-composite-browser-'));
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
 const gara=await setup('gara','volt','7k/8/2n5/4p3/3R4/8/8/K7 w - - 0 1');
 const garaAlt=await setup('gara','volt','7k/8/2n5/4p3/3R4/8/8/K7 w - - 0 1');
 const voruna=await setup('volt','voruna','7k/8/8/3n1P2/4P3/8/8/K7 b - - 0 1');
 const vorunaAlt=await setup('volt','voruna','7k/8/8/3n1P2/4P3/8/8/K7 b - - 0 1');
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
 const realPress=async (sel,seat)=>{
  const point=await ev("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
  if(seat==='b'){
   await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
   await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
   await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});
  }
 };
 for(const [fixture,seat,id,to,useAlternative] of [
  [gara,'w','shatter','e5',false],[garaAlt,'w','shatter','e5',true],
  [voruna,'b','raksh','e5',false],[vorunaAlt,'b','ulfrun','e5',true]
 ]){
  const token=seat==='w'?fixture.wt:fixture.bt;
  const getSeat=async()=>{const r=await call('GET',fixture.room,undefined,token);assert.equal(r.status,200);return r.body;};
  const initial=await getSeat(),pair=initial.legal.filter(i=>i.spellId===id&&i.to===to);
  assert.equal(pair.length,2,'two genuine legal intentions collide on same arrival');assert.notEqual(pair[0].from,pair[1].from);
  const intent=pair[useAlternative?1:0];const [prefix,first,middle]=intent.from.split(':');
  await cdp('Emulation.setDeviceMetricsOverride',{width:seat==='w'?1280:390,height:seat==='w'?920:844,deviceScaleFactor:1,mobile:seat==='b'});
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:seat==='b',maxTouchPoints:1});
  await mount(fixture,0,seat);
  assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
  await ev("(()=>{window.sentComposite=[];const original=window.fetch;window.fetch=async (url,options)=>{if(String(url).endsWith('/commands')&&options?.method==='POST')window.sentComposite.push(JSON.parse(options.body));return original(url,options);};})()");
  const noSend=async()=>{assert.equal(await ev('window.sentComposite.length'),0);assert.equal((await getSeat()).seq,0);};
  const hint=()=>ev("document.getElementById('hint').textContent");
  const button=s=>'[data-square='+s+']';
  const press=s=>realPress(button(s),seat);
  await click('[data-spell='+id+']');
  assert.match(await hint(),/Étape 1\/3.*Source/);
  assert.ok(await ev("document.querySelector("+JSON.stringify(button(first))+").classList.contains('source')"));
  const labels=await ev("Array.from(document.getElementById('intents').options).filter(o=>o.value).map(o=>[o.value,o.textContent])");
  const named=pair.map(i=>labels.find(([value])=>value===JSON.stringify(i)));
  assert.ok(named.every(Boolean));assert.notEqual(named[0][1],named[1][1]);assert.ok(named.every(([,label])=>!label.includes(prefix+':')));
  await noSend();
  await press(first);await until("document.getElementById('hint').textContent.includes('Étape 2/3')");
  assert.match(await hint(),prefix==='cut'?/direction/:/Cible/);
  assert.ok(await ev("document.querySelector("+JSON.stringify(button(first))+").classList.contains('selected')"));
  assert.ok(await ev("document.querySelector("+JSON.stringify(button(middle))+").classList.contains('target')"));
  assert.equal(await ev("document.getElementById('submitIntent').disabled"),true);
  await noSend();
  await press(middle);await until("document.getElementById('hint').textContent.includes('Étape 3/3')");
  assert.match(await hint(),prefix==='cut'?/Choix final/:/Arrivée/);
  assert.ok(await ev("document.querySelector("+JSON.stringify(button(middle))+").classList.contains('selected')"));
  assert.ok(await ev("document.querySelector("+JSON.stringify(button(to))+").classList.contains('target')"));
  await noSend();
  await press(to);await until("!document.getElementById('submitIntent').disabled");
  assert.match(await hint(),/Prêt à confirmer/);
  assert.deepEqual(JSON.parse(await ev("document.getElementById('intents').value")),intent);
  await noSend();
  if(useAlternative){
   const other=pair[0];await ev("(()=>{const s=document.getElementById('intents');s.value="+JSON.stringify(JSON.stringify(other))+";s.dispatchEvent(new Event('change',{bubbles:true}));})()");
   assert.deepEqual(JSON.parse(await ev("document.getElementById('intents').value")),other);
   assert.match(await hint(),new RegExp(other.from.split(':')[2].toUpperCase()));await noSend();
   await ev("(()=>{const s=document.getElementById('intents');s.value="+JSON.stringify(JSON.stringify(intent))+";s.dispatchEvent(new Event('change',{bubbles:true}));})()");
   assert.deepEqual(JSON.parse(await ev("document.getElementById('intents').value")),intent);
  }
  await noSend();await click('#submitIntent');
  await until("document.getElementById('counter').textContent.includes('Action 1')");
  const sent=await ev('window.sentComposite');
  assert.equal(sent.length,1);assert.equal(sent[0].type,'SUBMIT_ACTION');assert.equal(sent[0].expectedSeq,0);assert.deepEqual(sent[0].intent,intent);
  const committed=await getSeat();assert.equal(committed.seq,1);assert.deepEqual(committed.lastEvent.intent,intent);assert.equal(committed.turn,seat==='w'?'b':'w');
  console.log('PASS '+seat+' '+id+' '+intent.from+' → '+intent.to+' ('+(useAlternative?'alternative list':'three physical board selections')+') live arbiter exact payload');
 }
 assert.deepEqual(errors,[]);
}finally{
 ws?.close();chrome?.kill();await app?.close();
 assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-h35-composite-browser-'));
 await wait(300);await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});
}
