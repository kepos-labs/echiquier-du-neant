import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';

const wait=ms=>new Promise(r=>setTimeout(r,ms));
const dir=await fs.mkdtemp(path.join(os.tmpdir(),'void-journal-browser-')),profile=path.join(dir,'chrome');
let app,chrome,ws;const errors=[];
try{
 app=await startPrivateServer({dbPath:':memory:',port:0});
 const req=async(method,url,body,token)=>{const r=await fetch(app.url+url,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();assert.ok(r.ok,JSON.stringify(data));return data;};
 const w=await req('POST','/rooms',{version:1,preset:'intro'}),room='/rooms/'+w.roomCode;
 const b=await req('POST',room+'/join',{version:1});
 let state=b.state;
 const step=async(seat,type,extra={})=>state=await req('POST',room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type,...extra},seat.seatToken);
 for(const [seat,frame] of [[w,'mag'],[b,'volt']])await step(seat,'SELECT_FRAME',{frame});
 for(const seat of [w,b])await step(seat,'SET_READY',{ready:true});
 const sequence=[
  ['w','e2','e4'],['b','d7','d5'],['w','e4','d5'],['b','g7','h5','speed'],
  ['w','g1','f3'],['b','b8','c6'],['w','f1','c4'],['b','e7','e6'],
  ['w','d2','d3'],['b','g8','f6'],['w','b1','c3'],['b','f8','d6'],
  ['w','c1','g5'],['b','h7','h6'],['w','g5','h4'],['b','a7','a6']
 ];
 const snapshots=[];
 for(const [side,from,to,spell] of sequence){
  const intent=spell?{kind:'spell',spellId:spell,from,to}:{kind:'move',from,to};
  await step(side==='w'?w:b,'SUBMIT_ACTION',{expectedSeq:state.seq,intent});snapshots.push(state.game);
 }
 assert.equal(state.seq,16);
 for(let seq=1;seq<=snapshots.length;seq++){
  const h=await req('GET',room+'/history/1/'+seq,undefined,w.seatToken),expected=snapshots[seq-1];
  for(const key of ['board','terrain'])assert.deepEqual(h[key],expected[key],'sequence '+seq+' '+key);
  assert.deepEqual(h.offboard.slice().sort((a,b)=>a.id.localeCompare(b.id)),expected.offboard.slice().sort((a,b)=>a.id.localeCompare(b.id)));
 }
 const cap=snapshots[2].board.find(p=>p.square==='d5');assert.equal(cap.color,'w');
 await fs.mkdir(profile);const chromePath=process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/usr/bin/google-chrome');
 chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});
 let port;for(let i=0;i<80;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await wait(100);}}
 assert.ok(port);const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail;});
 let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);ws.send(JSON.stringify({id:n,method,params}));});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until=async expression=>{for(let i=0;i<160;i++){if(await ev(expression))return;await wait(75);}throw Error('Timeout: '+expression+' :: '+JSON.stringify(await ev("({mode:document.getElementById('historyMode')?.hidden,text:document.getElementById('historyModeText')?.textContent,reads:window.__historyReads,rows:document.querySelectorAll('#eventLog button').length,historyCells:document.querySelectorAll('#historyBoard .square').length})"))+' :: '+JSON.stringify(errors));};
 const click=selector=>ev('document.querySelector('+JSON.stringify(selector)+').click()');
 const point=selector=>ev('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');e.scrollIntoView({block:"center",behavior:"instant"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
 const hover=async selector=>cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...await point(selector)});
 const held=seq=>until("!document.getElementById('historyMode').hidden&&document.getElementById('historyModeText').textContent.startsWith('Après action "+seq+" · plateau historique')&&document.querySelectorAll('#historyBoard .square').length===64");
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Page.navigate',{url:app.url+'/?room='+w.roomCode});
 await until("document.getElementById('connection')?.textContent==='Arbitre connecté'");
 await ev('sessionStorage.setItem("void-chess.private.session.v1",'+JSON.stringify(JSON.stringify({code:w.roomCode,seat:'b',token:b.seatToken}))+')');
 await cdp('Page.reload',{ignoreCache:true});await until("document.querySelectorAll('#eventLog button').length===16");
 await until("document.querySelector('#privateCaptureW .captured-piece img.art-loaded')?.naturalWidth>0");assert.ok(await ev("getComputedStyle(document.querySelector('#privateCaptureW .captured-piece img')).filter.includes('orokin-obsidian')"));
 assert.deepEqual(await ev("[...document.querySelectorAll('#eventLog button')].map(e=>Number(e.dataset.historySeq))"),Array.from({length:16},(_,i)=>16-i));
 assert.match(await ev("document.querySelector('[data-history-seq=\"4\"]').textContent"),/Vitesse.*G7.*H5/i);
 assert.match(await ev("document.querySelector('[data-history-seq=\"3\"]').textContent"),/e4.*d5.*capture.*Pion.*Noirs/i);
 await ev(`(()=>{const original=window.fetch;window.__historyReads=[];window.__posts=0;window.fetch=async (url,options)=>{if(options?.method==='POST')window.__posts++;if(typeof url==='string'&&url.includes('/history/'))window.__historyReads.push(url);const r=await original(url,options);if(window.__delaySeq&&url.endsWith('/'+window.__delaySeq))await new Promise(r=>setTimeout(r,700));return r}})()`);
 // Hover a move older than the former last-12 limit, inspect exact orientation and capture state.
 await cdp('Page.bringToFront');await ev('window.__delaySeq=1');await hover('[data-history-seq="1"]');
 await until("window.__historyReads.some(p=>p.endsWith('/1'))");
 assert.ok(await ev("!document.getElementById('board').hidden&&document.getElementById('board').inert&&document.getElementById('historyBoard').hidden&&document.querySelectorAll('#board .square').length===64"),'pending board is still visible and inert, not empty');
 await held(1);await ev('window.__delaySeq=null');
 assert.equal(await ev("document.querySelector('#historyBoard .history-ghost').closest('.square').dataset.square"),'e2');
 assert.equal(await ev("document.querySelector('#historyBoard .history-destination').dataset.square"),'e4');
 assert.ok(await ev("Number(getComputedStyle(document.querySelector('#historyBoard .history-ghost')).opacity)<.6&&document.getElementById('historyBoard').getAnimations({subtree:true}).length===0"));
 assert.equal(await ev("document.querySelector('#historyBoard .square').dataset.square"),'h1');
 assert.match(await ev("document.querySelector('#historyBoard [data-square=e4]').getAttribute('aria-label')"),/Pion.*Blancs/);
 assert.equal(await ev("document.querySelectorAll('#historyBoard .source,#historyBoard .target,#historyBoard .selected,#historyBoard .check').length"),0);
 await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2});await until("document.getElementById('historyMode').hidden&&!document.getElementById('board').hidden");
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
 await ev("document.querySelector('[data-history-seq=\"5\"]').focus()");await held(5);
 await ev("document.activeElement.blur()");await until("document.getElementById('historyMode').hidden");
 await hover('[data-history-seq="3"]');await held(3);
 assert.match(await ev("document.querySelector('#historyBoard [data-square=d5]').getAttribute('aria-label')"),/Pion.*Blancs/);
 assert.match(await ev("document.querySelector('#historyBoard [data-square=d7]').getAttribute('aria-label')"),/Vide/);
 // Pin it. Polling still follows the authoritative match while preview stays fixed.
 await click('[data-history-seq="3"]');await click('#historyBoard [data-square=d5]');assert.equal(await ev("window.__posts"),0);
 const legal=(await req('GET',room,undefined,w.seatToken)).legal;const move=legal.find(i=>i.spellId==='polarize');assert.ok(move,JSON.stringify(legal.filter(i=>i.kind==='spell')));await step(w,'SUBMIT_ACTION',{expectedSeq:state.seq,intent:move});
 await until("document.getElementById('counter').textContent.includes('Action 17')");await held(3);
 assert.equal(await ev("document.querySelector('#eventLog button').dataset.historySeq"),'17');
 assert.ok(await ev("document.getElementById('normal').disabled&&document.getElementById('submitIntent').disabled&&document.getElementById('resign').disabled&&document.getElementById('offerDraw').disabled"));
 await click('#historyReturn');await until("document.getElementById('historyMode').hidden&&!document.getElementById('board').hidden");assert.equal(await ev("document.getElementById('normal').disabled"),false);
 // Cached seq3 is not fetched again; delayed result after Escape cannot re-open the preview.
 assert.ok(await ev("!document.getElementById('board').inert"));
 // Actual Mag swap: both destinations are occupied, so the small arrow never replaces the piece.
 await click('[data-history-seq="17"]');await held(17);
 assert.equal(await ev("document.querySelectorAll('#historyBoard .history-origin-badge').length"),2);
 assert.equal(await ev("document.querySelectorAll('#historyBoard .history-origin.history-destination.occupied').length"),2);
 assert.equal(await ev(`document.querySelector('#historyBoard [data-square=${move.from}] .history-origin-badge').textContent`),move.to.toUpperCase());
 assert.match(await ev(`document.querySelector('#historyBoard [data-square=${move.from}]').getAttribute('aria-label')`),/Départ : .*Arrivée depuis/i);
 await click('#historyReturn');
 const reads=await ev('window.__historyReads.length');await click('[data-history-seq="3"]');await held(3);assert.equal(await ev('window.__historyReads.length'),reads);await click('#historyReturn');
 await ev('window.__delaySeq=2');await click('[data-history-seq="2"]');await until("window.__historyReads.some(p=>p.endsWith('/2'))");
 await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await wait(850);assert.ok(await ev("document.getElementById('historyMode').hidden&&!document.getElementById('board').hidden&&!document.getElementById('board').inert"));
 // Rapid hover across an uncached delayed row cannot paint stale action over B.
 await ev('window.__delaySeq=6');await hover('[data-history-seq="6"]');await until("window.__historyReads.some(p=>p.endsWith('/6'))");
 await hover('[data-history-seq="7"]');await held(7);await wait(850);await held(7);
 assert.equal(await ev("document.querySelector('#historyBoard .history-destination').dataset.square"),'c4');
 await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2});await until("document.getElementById('historyMode').hidden");
 // Switch to the actual white seat and verify unchanged coordinates in white orientation.
 await ev('sessionStorage.setItem("void-chess.private.session.v1",'+JSON.stringify(JSON.stringify({code:w.roomCode,seat:'w',token:w.seatToken}))+')');
 await cdp('Page.reload',{ignoreCache:true});await until("document.querySelectorAll('#eventLog button').length===17");
 await click('[data-history-seq="1"]');await held(1);
 assert.equal(await ev("document.querySelector('#historyBoard .square').dataset.square"),'a8');
 assert.equal(await ev("document.querySelector('#historyBoard .history-origin').dataset.square"),'e2');
 assert.equal(await ev("document.querySelector('#historyBoard .history-destination').dataset.square"),'e4');
 await click('#historyReturn');
 await ev(`(()=>{const original=window.fetch;window.__posts=0;window.fetch=(url,options)=>{if(options?.method==='POST')window.__posts++;return original(url,options)}})()`);
 // Real touch on the journal at a narrow viewport pins preview until return.
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 const tap=await point('[data-history-seq="4"]');await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[tap]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await held(4);
 assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth+1'),true);
 // Ending and restarting the round discards old history even when pinned.
 await step(b,'RESIGN');await step(w,'SET_REMATCH',{accept:true});await step(b,'SET_REMATCH',{accept:true});
 await until("document.getElementById('matchTitle').textContent.includes('Manche 2')&&document.getElementById('historyMode').hidden&&document.querySelectorAll('#eventLog button').length===0");
 assert.equal(await ev('window.__posts'),0);assert.deepEqual(errors,[]);
 console.log('PASS history: 16+ moves newest first, exact old/capture/power snapshot, orientation, hover/touch, cache, delayed Escape, live poll, no POST, rematch reset');
}finally{ws?.close();chrome?.kill();await app?.close();await wait(250);assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-journal-browser-'));await fs.rm(dir,{recursive:true,force:true}).catch(()=>{});}
