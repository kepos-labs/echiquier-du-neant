import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';
import {newGame,privateRepetitionKey} from '../public/echiquier/engine.mjs?v=20.0';
import {encodeCanonical,applyIntent,replayJournal} from '../public/echiquier/match-codec.mjs?v=20.0';

// Seed only synthetic local rooms with reproducible reachable tactical positions.
// The live arbiter validates every UI command; no game API accepts a custom FEN.
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-l20-buffs-'));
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
 const trinity=await setup('trinity','volt','7k/8/8/8/3p4/4P3/8/K7 w - - 0 1');
 const razor=await setup('titania','hildryn','8/7k/3r4/4p3/3Q4/8/8/K7 w - - 0 1');
 const wukong=await setup('wukong','volt','7k/8/8/3r4/3Q4/2p5/8/K7 w - - 0 1');
 wukong.g.fx[wukong.g.ids.d4]={twin:true};wukong.g.seen=new Map([[privateRepetitionKey(wukong.g),1]]);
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
 const move=async(f,seat,from,to,seq)=>{
  const state=(await call('GET',f.room,undefined,seat==='w'?f.wt:f.bt)).body;
  const r=await call('POST',f.room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type:'SUBMIT_ACTION',expectedSeq:state.seq,intent:{kind:'move',from,to}},seat==='w'?f.wt:f.bt);
  assert.equal(r.status,200,JSON.stringify(r.body));
  await until("document.getElementById('counter').textContent.includes('Action "+seq+"')");
 };
 const check=async(s,label,turns)=>{
  const selector='#board [data-square='+s+']';
  await square(s);
  const description=await ev("document.getElementById('inspect').textContent");
  assert.ok(description.includes(label+' — '+turns+' t'),description);
  assert.ok(await ev("document.querySelector("+JSON.stringify(selector+" .badge")+").textContent.includes("+JSON.stringify(String(turns))+")"),description);
 };
 const launch=async(f,id,s)=>{
  await mount(f);await click('[data-spell='+id+']');await square(s);assert.equal(await ev("document.getElementById('submitIntent').disabled"),false);assert.equal((await get(f)).seq,0);await click('#submitIntent');await until("document.getElementById('counter').textContent.includes('Action 1')");
 };
 await launch(trinity,'well','e3');await check('e3','Puits de vie',2);
 await move(trinity,'b','h8','g8',2);await check('e3','Puits de vie',1);
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await mount(trinity,2,'b');assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));await check('e3','Puits de vie',1);
 await move(trinity,'w','a1','b1',3);await check('e3','Puits de vie',1);await move(trinity,'b','g8','h8',4);await square('e3');assert.equal(await ev("!!document.querySelector('#board [data-square=e3] .badge')"),false);assert.ok(!(await ev("document.getElementById('inspect').textContent")).includes('Puits de vie'));console.log('PASS Trinity desktop/mobile badge 2→1→absent');
 await cdp('Emulation.clearDeviceMetricsOverride');await launch(razor,'razorwing','d4');
 await check('d4','Garde anti-pions (Ailes rasoirs)',2);
 let razorState=(await call('GET',razor.room,undefined,razor.bt)).body;
 let purge=await call('POST',razor.room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:razorState.roomVersion,type:'SUBMIT_ACTION',expectedSeq:razorState.seq,intent:{kind:'spell',spellId:'pillage',from:'d6',to:'d4'}},razor.bt);
 assert.equal(purge.status,200,JSON.stringify(purge.body));
 await until("document.getElementById('counter').textContent.includes('Action 2')");
 await square('d4');let razorInspect=await ev("document.getElementById('inspect').textContent");
 assert.ok(razorInspect.includes('Ailes rasoirs')&&!razorInspect.includes('Garde anti-pions (Ailes rasoirs)'),razorInspect);
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await mount(razor,2,'w');await square('d4');razorInspect=await ev("document.getElementById('inspect').textContent");
 assert.ok(razorInspect.includes('Ailes rasoirs')&&!razorInspect.includes('Garde anti-pions (Ailes rasoirs)'),razorInspect);assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
 console.log('PASS Razorwing desktop/mobile distinct shape and guard, actual Pillage removes guard only');
 await cdp('Emulation.clearDeviceMetricsOverride');await launch(wukong,'defy','d4');await check('d4','Défi',2);let description=await ev("document.getElementById('inspect').textContent");assert.ok(description.includes('capture interdite à venir'),description);
 await move(wukong,'b','h8','g8',2);await check('d4','Défi',1);assert.ok((await get(wukong)).legal.some(i=>i.kind==='move'&&i.from==='d4'&&i.to==='d5'));
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await mount(wukong,2,'b');await check('d4','Défi',1);assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
 await move(wukong,'w','a1','b1',3);await check('d4','Défi',1);await move(wukong,'b','g8','h8',4);await square('d4');description=await ev("document.getElementById('inspect').textContent");assert.ok(description.includes('Capture interdite')&&!description.includes('capture interdite à venir')&&!description.includes('Défi —'),description);
 const restricted=await get(wukong);assert.ok(!restricted.legal.some(i=>i.kind==='move'&&i.from==='d4'&&i.to==='d5'));assert.ok(restricted.legal.some(i=>i.kind==='move'&&i.from==='d4'&&i.to==='e4'));
 await move(wukong,'w','b1','a1',5);await square('d4');description=await ev("document.getElementById('inspect').textContent");assert.ok(!description.includes('Capture interdite'),description);assert.equal(await ev("!!document.querySelector('#board [data-square=d4] .badge')"),false);
 await move(wukong,'b','h8','g8',6);assert.ok((await get(wukong)).legal.some(i=>i.kind==='move'&&i.from==='d4'&&i.to==='d5'));assert.deepEqual(errors,[]);console.log('PASS Wukong desktop/mobile protection 2→1; announced upcoming disarm, exactly one personal turn, capture returns');
}finally{
 ws?.close();chrome?.kill();await app?.close();
 assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-l20-buffs-'));
 await wait(300);await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});
}
