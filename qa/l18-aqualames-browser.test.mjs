import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';
import {newGame} from '../public/echiquier/engine.mjs?v=20.0';
import {encodeCanonical,applyIntent,replayJournal} from '../public/echiquier/match-codec.mjs?v=20.0';
import {newAqualamesBaseline} from './fixtures/l19-aqualames-current.mjs';

// Seed only synthetic local rooms with reproducible reachable tactical positions.
// The live arbiter validates every UI command; no game API accepts a custom FEN.
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-yareli-aura-'));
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
 const fixture=await setup('yareli','volt','7k/8/3r4/8/8/3Q4/8/K7 w - - 0 1');
 fixture.g=fixture.initial=newAqualamesBaseline();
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
 const publicState=await get(fixture);assert.ok(publicState.legal.some(i=>i.spellId==='aquablades'&&i.from==='d3'&&i.to==='d3'));
 await mount(fixture);assert.equal(await ev("document.querySelectorAll('.aqualames-neighbor').length"),0);
 await click('[data-spell=aquablades]');await square('d3');
 assert.equal(await ev("document.getElementById('submitIntent').disabled"),false,'a true one-square power stages on the first click');
 assert.equal((await get(fixture)).seq,0,'selection never commits a power');
 assert.deepEqual(JSON.parse(await ev("document.getElementById('intents').value")),{kind:'spell',spellId:'aquablades',from:'d3',to:'d3'});
 await click('#submitIntent');
 await until("document.getElementById('counter').textContent.includes('Action 1')");
 const assertAura=async()=>{
  assert.deepEqual(await ev("[...document.querySelectorAll('.aqualames-neighbor')].map(e=>e.closest('.square').dataset.square).sort()"),['c3','d2','d4','e3']);
  assert.ok(await ev("document.querySelector('[data-square=d3] .badge').textContent.includes('≈1')"));
  await square('d3');assert.match(await ev("document.getElementById('inspect').textContent"),/Aqualames.*1 t.*orthogonale/);
  await square('d4');assert.match(await ev("document.getElementById('inspect').textContent"),/Voisine de l’aura Aqualames/);
  assert.match(await ev("document.querySelector('[data-square=d4]').getAttribute('aria-label')"),/Aqualames/);
  assert.equal(await ev("document.querySelector('[data-square=d4]').dataset.terrain"),undefined);
 };
 await assertAura();console.log('PASS desktop aura carrier badge, four orthogonal cells, Inspector');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await mount(fixture,1,'b');assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
 await assertAura();console.log('PASS mirrored mobile sees same aura and status');
 await square('d6');await square('d4');await until("document.getElementById('counter').textContent.includes('Action 2')");
 assert.equal(await ev("document.querySelectorAll('.aqualames-neighbor').length"),0);
 assert.equal(await ev("!!document.querySelector('[data-square=d3] .badge')"),false);
 await square('d4');assert.match(await ev("document.getElementById('inspect').textContent"),/Capture interdite.*1 t/);
 await until("!!document.querySelector('#eventLog [data-history-seq=\"1\"]')");
 await click('#eventLog [data-history-seq="1"]');
 await until("!document.getElementById('historyBoard').hidden&&document.querySelectorAll('#historyBoard .square').length===64");
 assert.deepEqual(await ev("[...document.querySelectorAll('#historyBoard .aqualames-neighbor')].map(e=>e.closest('.square').dataset.square).sort()"),['c3','d2','d4','e3']);
 assert.ok(await ev("document.querySelector('#historyBoard [data-square=d3] .badge').textContent.includes('≈1')"));
 assert.equal(await ev("document.querySelectorAll('#board .aqualames-neighbor').length"),0);
 assert.equal(await ev("document.querySelectorAll('#historyBoard .target,#historyBoard .chosen-pawn').length"),0);
 await click('#historyReturn');await until("document.getElementById('historyBoard').hidden&&!document.getElementById('board').hidden");
 assert.equal(await ev("document.querySelectorAll('.aqualames-neighbor').length"),0);
 assert.equal((await get(fixture)).seq,2);assert.deepEqual(errors,[]);
 console.log('PASS historical aura exact after cast and clear on live return');
 await app.close();app=null;
 const journalDb=new DatabaseSync(dbPath,{readOnly:true});
 try{
  const entries=journalDb.prepare('SELECT entry FROM journal WHERE code=? ORDER BY seq').all(fixture.roomCode).map(r=>JSON.parse(r.entry));
  assert.equal(entries.length,2);
  assert.ok(entries[0].changes.pieces.find(d=>d.after?.square==='d3'&&d.after.statuses.some(t=>t.label==='Aqualames')));
  assert.ok(entries[1].changes.pieces.find(d=>d.before?.square==='d3'&&d.before.statuses.some(t=>t.label==='Aqualames')&&!d.after.statuses.some(t=>t.label==='Aqualames')));
  assert.equal((await replayJournal(encodeCanonical(fixture.initial),entries)).ply,2);
 }finally{journalDb.close();}
 console.log('PASS aura expires, arriving enemy has capture restriction only, real arbiter commit');
}finally{
 ws?.close();chrome?.kill();await app?.close();
 assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-yareli-aura-'));
 await wait(300);await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});
}
