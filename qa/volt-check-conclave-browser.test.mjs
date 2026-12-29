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
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-volt-check-'));
const dbPath=path.join(dir,'rooms.sqlite'),profile=path.join(dir,'chrome');
let app,chrome,ws;const fixtures=[],errors=[];
const opts={rapid:false,seed:123};let clockOffset=0;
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
 const volt=await setup('mag','volt','rn2kbn1/p3p2p/b1p5/qp1p2pQ/3P1R1B/2P1P3/P1P2PPP/1N2KB1R b Kq - 0 8');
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
 const white=await get(volt);assert.equal(white.check,true);assert.equal(white.legal.length,0);
 const black=(await call('GET',volt.room,undefined,volt.bt)).body;assert.equal(black.check,true);assert.equal(black.turn,'b');assert.ok(black.legal.some(i=>i.kind==='spell'&&i.spellId==='speed'&&i.from==='e7'&&i.to==='f7'));assert.equal(black.game.players.b.spells.find(x=>x.id==='speed').remaining,3);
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
 // Exercise the real private UI as black with check active, exactly Alex's photo.
 await mount(volt,0,'b');assert.match(await ev("document.getElementById('counter').textContent"),/Ton tour.*Noirs.*Échec/);
 assert.equal(await ev("document.querySelector('[data-spell=speed]').disabled"),false);
 await click('[data-spell=speed]');await square('e7');assert.ok(await ev("document.querySelector('[data-square=f7]').classList.contains('target')"));await square('f7');assert.equal(await ev("document.getElementById('submitIntent').disabled"),false);
 assert.equal((await get(volt)).seq,0,'must wait for explicit confirmation');await click('#submitIntent');await until("document.getElementById('counter').textContent.includes('Action 1')");const next=await get(volt);assert.equal(next.turn,'w');assert.deepEqual(next.lastEvent.intent,{kind:'spell',spellId:'speed',from:'e7',to:'f7'});assert.equal(next.game.board.find(p=>p.square==='f7')?.type,'p');assert.equal(next.game.board.find(p=>p.square==='e7'),undefined);assert.deepEqual(errors,[]);
 console.log('PASS private Chrome exact Alex position: black check, speed enabled, E7-F7 legal, explicit confirmation, black pawn moves.');
}finally{
 ws?.close();chrome?.kill();await app?.close();
 assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-volt-check-'));
 await wait(300);await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});
}
