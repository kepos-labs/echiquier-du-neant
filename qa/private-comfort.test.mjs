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
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-private-comfort-'));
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
 const promotion=await setup('mag','volt','4k3/P7/8/8/8/8/8/4K3 b - - 0 1',[['b',{kind:'move',from:'e8',to:'f8'}]]);
 const belly=await setup('grendel','volt','4k3/8/8/3n4/3R4/8/8/K7 w - - 0 1',[
  ['w',{kind:'spell',spellId:'feast',from:'d4',to:'d5'}],['b',{kind:'move',from:'e8',to:'f8'}]
 ]);
 const grave=await setup('nekros','volt','4k3/8/8/3r4/3N4/8/8/K7 b - - 0 1',[
  ['b',{kind:'move',from:'d5',to:'d4'}]
 ]);
 const ember=await setup('ember','volt','4k3/8/8/3r4/3P4/8/1P6/K7 b - - 0 1',[
  ['b',{kind:'move',from:'d5',to:'d4'}],['w',{kind:'spell',spellId:'immolate',from:'b2',to:'b2'}],['b',{kind:'move',from:'e8',to:'f8'}]
 ]);
 const mode=await setup('wisp','volt',undefined);
 const balloon=await setup('follie','volt','4k3/8/3n4/8/3R4/8/8/K7 w - - 0 1',[
  ['w',{kind:'spell',spellId:'sketch',from:'mode:spring',to:'c6'}],['b',{kind:'move',from:'e8',to:'f8'}],
  ['w',{kind:'spell',spellId:'pleinair',from:'d6',to:'d6'}],['b',{kind:'move',from:'f8',to:'e8'}]
 ]);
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
 const p0=await get(promotion),b0=await get(belly),g0=await get(grave);
 assert.deepEqual(p0.legal.filter(i=>i.from==='a7'&&i.to==='a8').map(i=>i.promotion).sort(),['b','n','q','r']);
 const bellyIntent=b0.legal.find(i=>i.spellId==='regurgitate'&&i.from.endsWith(':d4')&&i.to==='d5');assert.ok(bellyIntent);
 const graveIntent=g0.legal.find(i=>i.spellId==='shadows'&&i.to==='a2');assert.ok(graveIntent);
 const invalid=await call('POST',promotion.room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:p0.roomVersion,type:'SUBMIT_ACTION',expectedSeq:1,intent:{kind:'move',from:'a7',to:'a8',promotion:'k'}},promotion.wt);
 assert.equal(invalid.status,422);assert.equal((await get(promotion)).seq,1);
 assert.equal((await call('GET',promotion.room,undefined,promotion.bt)).body.legal.length,0);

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
 await mount(promotion);
 assert.match(await ev("document.getElementById('counter').textContent"),/Ton tour/);
 await square('a7');
 assert.match(await ev("document.querySelector('[data-square=a7]').getAttribute('aria-label')"),/Sélectionnée/i);
 assert.match(await ev("document.querySelector('[data-square=a8]').getAttribute('aria-label')"),/Destination autorisée/i);
 await square('a8');
 assert.equal(await ev("document.getElementById('promotionPanel').hidden"),false);
 assert.deepEqual(await ev("[...document.querySelectorAll('[data-promotion]')].map(e=>e.dataset.promotion).sort()"),['b','n','q','r']);
 assert.ok(await ev("document.getElementById('promotionChoices').contains(document.activeElement)"));
 assert.equal((await get(promotion)).seq,1,'No default promotion submitted');
 await until("document.querySelector('#eventLog [data-history-seq=\"1\"]')");await click('#eventLog [data-history-seq="1"]');await until("!document.getElementById('historyBoard').hidden");await click('#historyReturn');await until("!document.getElementById('promotionPanel').hidden&&document.getElementById('historyBoard').hidden");
 assert.equal(await ev("document.getElementById('cancelPromotion').disabled"),false,'Promotion cancel must recover after pinned history closes');
 await click('#cancelPromotion');assert.equal(await ev("document.getElementById('promotionPanel').hidden"),true);
 await square('a8');await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});
 assert.equal(await ev("document.getElementById('promotionPanel').hidden"),true,'Escape must cancel a pending promotion without submitting');assert.equal(await ev("document.activeElement?.dataset.square"),'a7');assert.equal((await get(promotion)).seq,1);
 await square('a8');await click('[data-promotion=n]');
 await until("document.getElementById('counter').textContent.includes('Action 2')");
 const p1=await get(promotion);assert.equal(p1.lastEvent.intent.promotion,'n');assert.ok(p1.game.board.some(p=>p.square==='a8'&&p.type==='n'));
 console.log('PASS direct promotion (all legal choices, explicit underpromotion, no implicit commit)');

 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await mount(belly);
 assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'No horizontal overflow on the mobile viewport');
 await cdp('Page.bringToFront');
 const chargeText=await ev("document.querySelector('[data-spell=regurgitate] .charges').textContent");
 await ev("document.querySelector('[data-spell=regurgitate]').focus()");
 const inspection=await ev("({text:document.getElementById('inspect').textContent,focused:document.activeElement?.dataset.spell,disabled:document.querySelector('[data-spell=regurgitate]').disabled})");
 assert.ok(inspection.text.includes(chargeText),JSON.stringify({chargeText,...inspection}));
 assert.equal((await get(belly)).seq,2,'Inspecting a power does not play it');
 await click('[data-spell=regurgitate]');
 const prey=b0.game.offboard[0].id;
 assert.equal(await ev("document.querySelector('[data-offboard-id]').dataset.selectable"),'true');
 await click('[data-offboard-id]');
 assert.equal(await ev("document.querySelector('[data-offboard-id]').getAttribute('aria-pressed')"),'true');
 assert.equal(await ev("document.querySelector('[data-square=d4]').classList.contains('source')"),true);
 assert.equal(await ev("document.activeElement?.dataset.square"),'d4');
 await square('d4');
 assert.equal(await ev("document.querySelector('[data-square=d5]').classList.contains('target')"),true);
 assert.equal(await ev("document.activeElement?.dataset.square"),'d5');
 await square('d5');assert.equal(await ev("document.getElementById('submitIntent').disabled"),false);
 const bellyLabel=await ev("document.getElementById('intents').selectedOptions[0].textContent");
 assert.match(bellyLabel,/Proie.*Cavalier.*D5.*lanceur D4.*direction D5/i);
 assert.doesNotMatch(bellyLabel,/belly:|%3A/i);
 assert.match(await ev("document.getElementById('hint').textContent"),/Prêt à confirmer/);
 assert.equal((await get(belly)).seq,2,'Spell must wait for confirm');
 await ev("document.getElementById('submitIntent').focus()");await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27,nativeVirtualKeyCode:27});
 assert.ok(await ev("document.getElementById('submitIntent').disabled&&document.getElementById('normal').getAttribute('aria-pressed')==='true'"),'Escape must clear a pending composite power before confirmation');assert.equal((await get(belly)).seq,2);
 await click('[data-spell=regurgitate]');await click('[data-offboard-id]');await square('d4');await square('d5');await click('#submitIntent');await until("document.getElementById('counter').textContent.includes('Action 3')");
 const b1=await get(belly);assert.deepEqual(b1.lastEvent.intent,bellyIntent);assert.ok(!b1.game.offboard.some(e=>e.id===prey));
 assert.ok(await ev("document.getElementById('lastEvent').textContent.includes("+JSON.stringify(bellyLabel)+")"),'History must reconstruct the consumed prey from existing before delta');
 console.log('PASS mobile Grendel: select prey, launcher and direction on board, explicit confirmation');

 await mount(grave);await click('[data-spell=shadows]');
 assert.equal(await ev("document.querySelector('[data-action-source]').dataset.actionSource"),graveIntent.from);
 await click('[data-action-source]');assert.equal(await ev("document.querySelector('[data-square=a2]').classList.contains('target')"),true);
 assert.equal(await ev("document.activeElement?.dataset.square"),'a2');
 await square('a2');
 const graveLabel=await ev("document.getElementById('intents').selectedOptions[0].textContent");
 assert.match(graveLabel,/Rappeler.*Cavalier.*A2/i);assert.doesNotMatch(graveLabel,/grave:/i);
 await click('#submitIntent');await until("document.getElementById('counter').textContent.includes('Action 2')");
 assert.ok(await ev("document.getElementById('lastEvent').textContent.includes("+JSON.stringify(graveLabel)+")"));
 const g1=await get(grave);assert.deepEqual(g1.lastEvent.intent,graveIntent);assert.ok(g1.game.board.some(p=>p.square==='a2'&&p.color==='w'));
 await mount(grave,2,'b');
 assert.ok(await ev("document.getElementById('lastEvent').textContent.includes("+JSON.stringify(graveLabel)+")"),'The adversary reloading sees the exact same historical grave label');
 console.log('PASS Nekros: select grave piece then board target, no dropdown');

 await mount(ember);await click('[data-spell=inferno]');await click('[data-action-source]');
 await square('a2');
 const emberLabel=await ev("document.getElementById('intents').selectedOptions[0].textContent");
 assert.match(emberLabel,/Rappeler.*Pion.*A2/i);assert.doesNotMatch(emberLabel,/grave:/i);
 await click('#submitIntent');await until("document.getElementById('counter').textContent.includes('Action 4')");
 assert.ok(await ev("document.getElementById('lastEvent').textContent.includes("+JSON.stringify(emberLabel)+")"));
 assert.deepEqual((await get(ember)).lastEvent.intent,{kind:'spell',spellId:'inferno',from:'grave:w:d4',to:'a2'});
 console.log('PASS Ember: Inferno grave pawn revived using direct source and target');
 await mount(mode);await click('[data-spell=reservoir]');await click('[data-action-source="mode:haste"]');
 assert.match(await ev("document.querySelector('[data-action-source=\"mode:haste\"]').textContent"),/Hâte/);
 assert.equal(await ev("document.querySelector('[data-square=a4]').classList.contains('target')"),true);
 await square('a4');
 const modeLabel=await ev("document.getElementById('intents').selectedOptions[0].textContent");
 assert.match(modeLabel,/Mode Hâte.*A4/i);assert.doesNotMatch(modeLabel,/mode:/i);
 await click('#submitIntent');await until("document.getElementById('counter').textContent.includes('Action 1')");
 assert.ok(await ev("document.getElementById('lastEvent').textContent.includes("+JSON.stringify(modeLabel)+")"));
 assert.deepEqual((await get(mode)).lastEvent.intent,{kind:'spell',spellId:'reservoir',from:'mode:haste',to:'a4'});
 await mount(balloon);await click('[data-spell=balloonPop]');await click('[data-action-source=global]');
 assert.equal(await ev("document.getElementById('submitIntent').disabled"),false);assert.equal(await ev("document.activeElement?.id"),'submitIntent');assert.equal((await get(balloon)).seq,4);
 const globalLabel=await ev("document.getElementById('intents').selectedOptions[0].textContent");
 assert.match(globalLabel,/Action globale/i);assert.doesNotMatch(globalLabel,/global\s*→\s*global/i);
 await click('#submitIntent');await until("document.getElementById('counter').textContent.includes('Action 5')");
 assert.ok(await ev("document.getElementById('lastEvent').textContent.includes("+JSON.stringify(globalLabel)+")"));
 const balloonAfter=await get(balloon);assert.deepEqual(balloonAfter.lastEvent.intent,{kind:'spell',spellId:'balloonPop',from:'global',to:'global'});
 const bonusList=await call('GET',balloon.room+'/history/1/list',undefined,balloon.wt);assert.equal(bonusList.status,200);assert.equal(bonusList.body.entries[0].visible.bonus,true);
 const bonusBoard=await call('GET',balloon.room+'/history/1/5',undefined,balloon.bt);assert.equal(bonusBoard.status,200);assert.deepEqual(bonusBoard.body.board,balloonAfter.game.board);
 console.log('PASS direct mode selection and Follie global bonus (explicit confirmation)');
 await mount(grave,2);
 const token=await ev("JSON.parse(sessionStorage.getItem('void-chess.private.session.v1')).token");
 await cdp('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await until("document.getElementById('connection').classList.contains('offline')");
 assert.match(await ev("document.getElementById('connection').textContent"),/siège conservé/);
 assert.match(await ev("document.getElementById('hint').textContent"),/Connexion interrompue/);
 await cdp('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await until("document.getElementById('connection').textContent==='Arbitre connecté'");
 assert.equal(await ev("JSON.parse(sessionStorage.getItem('void-chess.private.session.v1')).token"),token);
 assert.match(await ev("document.getElementById('counter').textContent"),/Action 2/);
 // Expiry is an actual authenticated 404, unlike an offline browser.
 clockOffset=25*60*60_000;
 await until("sessionStorage.getItem('void-chess.private.session.v1')===null");
 assert.match(await ev("document.getElementById('message').textContent"),/expiré/);
 assert.equal(await ev("document.getElementById('connection').textContent"),'Arbitre connecté');
 assert.deepEqual(errors,[]);
 console.log('PASS disconnected/reconnected keeps seat, real expiry clears seat; no JS exceptions');
}finally{
 ws?.close();chrome?.kill();await app?.close();
 assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-private-comfort-'));
 await wait(300);await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});
}
