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
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-virulence-'));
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
 const white=await setup('nidus','volt','4k3/8/8/P7/2P5/PPP5/8/4K3 w - - 0 1');
 const black=await setup('volt','nidus','4k3/8/ppp5/2p5/p7/8/8/4K3 b - - 0 1');
 const singleW=await setup('nidus','volt','4k3/8/8/P7/2P5/PPP5/8/4K3 w - - 0 1');
 const singleB=await setup('volt','nidus','4k3/8/ppp5/2p5/p7/8/8/4K3 b - - 0 1');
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
 for(const [fixture,seat,first,second,blocked,other,to1,to2] of [
  [white,'w','a3','a5','c3','b3','a4','a6'],
  [black,'b','a6','a4','c6','b6','a5','a3'],
  [singleW,'w','a3','a3','c3','b3','a4','a6'],
  [singleB,'b','a6','a6','c6','b6','a5','a3']
 ]){
  const token=seat==='w'?fixture.wt:fixture.bt, opponent=seat==='w'?fixture.bt:fixture.wt;
  const getSeat=async()=>{const r=await call('GET',fixture.room,undefined,token);assert.equal(r.status,200);return r.body;};
  const getOpp=async()=>{const r=await call('GET',fixture.room,undefined,opponent);assert.equal(r.status,200);return r.body;};
  const initial=await getSeat(), pairs=initial.legal.filter(i=>i.spellId==='virulence').map(i=>i.from+':'+i.to).sort();
  assert.ok(pairs.includes(first+':'+first));assert.ok(pairs.includes(first+':'+second));assert.ok(!pairs.some(p=>p.startsWith(blocked+':')||p.endsWith(':'+blocked)));
  assert.ok(!pairs.includes(first+':'+other));assert.equal((await getOpp()).legal.length,0);
  assert.ok(pairs.includes(other+':'+other));console.log('Projected '+seat+' Virulence: '+pairs.join(', '));
  await cdp('Emulation.setDeviceMetricsOverride',{width:seat==='w'?1280:390,height:seat==='w'?920:844,deviceScaleFactor:1,mobile:seat==='b'});
  await mount(fixture,0,seat);assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
  await click('[data-spell=virulence]');assert.ok(await ev("document.querySelector('[data-square="+blocked+"]')&&!document.querySelector('[data-square="+blocked+"]').classList.contains('source')"));
  await square(blocked);assert.ok(await ev("document.getElementById('submitIntent').disabled"));
  await square(first);await square(other);
  assert.ok(await ev("document.getElementById('submitIntent').disabled"),'different column not accepted as a pair');
  assert.match(await ev("document.getElementById('hint').textContent"),/aucun deuxième pion légal/);
  await square(first);assert.ok(await ev("document.querySelector('[data-square="+first+"]').classList.contains('selected')"));
  assert.ok(await ev("document.querySelector('[data-square="+second+"]').classList.contains('target')"));
  assert.ok(await ev("!document.querySelector('[data-square="+other+"]').classList.contains('target')"));
  assert.ok(await ev("document.getElementById('submitIntent').disabled"));
  assert.match(await ev("document.getElementById('hint').textContent"),/deuxième pion/);
  const selected=JSON.stringify(initial.legal.find(i=>i.spellId==='virulence'&&i.from===first&&i.to===second));
  await ev("(()=>{const e=document.getElementById('intents');e.value="+JSON.stringify(selected)+";e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  assert.ok(await ev("document.querySelector('[data-square="+second+"]').classList.contains('chosen-pawn')"),'select control also highlights retained pawn');
  await ev("(()=>{const e=document.getElementById('intents');e.value='';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
  assert.ok(await ev("!document.querySelector('[data-square="+second+"]').classList.contains('chosen-pawn')"));
  const point=await ev("(()=>{const e=document.querySelector('[data-square="+second+"]');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()");
  if(seat==='b'){
   await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
   await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  }else{
   await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});
   await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
   await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});
  }
  await until("!document.getElementById('submitIntent').disabled");assert.equal(await ev("document.getElementById('submitIntent').disabled"),false);
  assert.deepEqual(JSON.parse(await ev("document.getElementById('intents').value")),{kind:'spell',spellId:'virulence',from:first,to:second});
  assert.ok(await ev("document.querySelector('[data-square="+second+"]').classList.contains('chosen-pawn')"));
  assert.match(await ev("document.getElementById('hint').textContent"),first===second?/1 pion/i:/2 pions/i);
  assert.match(await ev("document.querySelector('[data-square="+second+"]').getAttribute('aria-label')"),/Pion retenu pour Virulence/);
  await ev("(()=>{window.virulencePolls=0;const original=window.fetch;window.fetch=async (url,options)=>{const response=await original(url,options);if(String(url).includes('/rooms/')&&(!options?.method||options.method==='GET')&&response.ok)window.virulencePolls++;return response;};})()");
  await until("window.virulencePolls>0");await wait(100);assert.equal(await ev("document.getElementById('submitIntent').disabled"),false,'polling must preserve second choice');
  assert.ok(await ev("document.querySelector('[data-square="+second+"]').classList.contains('chosen-pawn')"));
  assert.equal((await getSeat()).seq,0);await click('#submitIntent');
  await until("document.getElementById('counter').textContent.includes('Action 1')");
  const committed=await getSeat();assert.equal(committed.seq,1);assert.deepEqual(committed.lastEvent.intent,{kind:'spell',spellId:'virulence',from:first,to:second});
  const pawn=s=>committed.game.board.some(p=>p.square===s&&p.type==='p'&&p.color===seat);
  assert.ok(pawn(to1));assert.equal(pawn(to2),first!==second);assert.ok(!pawn(first));assert.equal(committed.turn,seat==='w'?'b':'w');
  console.log('PASS '+seat+' '+(first===second?'single':'double')+' with confirmation and polling');
 }
 assert.deepEqual(errors,[]);
}finally{
 ws?.close();chrome?.kill();await app?.close();
 assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-virulence-'));
 await wait(300);await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});
}
