import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startUnrankedLab} from '../server/unranked-queue-lab.mjs';

const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const q=JSON.stringify;
const queueStorage="JSON.parse(sessionStorage.getItem('echiquier-unranked-lab-v1'))";
const duelStorage="JSON.parse(sessionStorage.getItem('void-chess.private.session.v1'))";
const profileRoot=process.env.FOUR_TEST_TEMP_DIR||tmpdir();
await mkdir(profileRoot,{recursive:true});
const directory=await mkdtemp(join(profileRoot,'echiquier-030-browser-'));
const dbPath=join(directory,'room.sqlite');
const chromePath=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browsers=[],sockets=[];
let app;

async function startChrome(){
 const profile=await mkdtemp(join(directory,'chrome-'));
 const chrome=spawn(chromePath,[
  '--headless=new','--disable-gpu','--disable-background-networking','--disable-sync','--no-proxy-server',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1',
  '--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'
 ],{windowsHide:true,stdio:'ignore'});
 browsers.push(chrome);
 let launchError;
 chrome.on('error',error=>{launchError=error;});
 for(let i=0;i<100;i++){
  if(launchError)throw launchError;
  if(chrome.exitCode!==null)throw Error('Chrome exited '+chrome.exitCode);
  try{
   const [port]=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n');
   return 'http://127.0.0.1:'+port.trim();
  }catch{await wait(100);}
 }
 throw Error('Chrome debugging port unavailable');
}

async function makeTab(chrome,entry,mobile=false){
 const target=await (await fetch(chrome+'/json/new?about:blank',{method:'PUT'})).json();
 const socket=new WebSocket(target.webSocketDebuggerUrl);
 sockets.push(socket);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});
 let serial=0;
 const pending=new Map(),errors=[],requests=[];
 socket.onmessage=event=>{
  const message=JSON.parse(event.data);
  if(pending.has(message.id)){
   const [ok,fail]=pending.get(message.id);
   pending.delete(message.id);
   if(message.error)fail(Error(q(message.error)));
   else ok(message.result);
  }else if(message.method==='Runtime.exceptionThrown'){
   errors.push(message.params.exceptionDetails.text);
  }else if(message.method==='Network.requestWillBeSent'){
   requests.push(message.params.request.url);
  }
 };
 const cdp=(method,params={})=>new Promise((ok,fail)=>{
  const id=++serial;
  pending.set(id,[ok,fail]);
  socket.send(q({id,method,params}));
 });
 const evaluate=async expression=>{
  const result=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(result.exceptionDetails)throw Error(q(result.exceptionDetails));
  return result.result.value;
 };
 const until=async expression=>{
  for(let i=0;i<240;i++){
   try{if(await evaluate(expression))return;}catch(error){
    if(!/context|frame/i.test(error.message))throw error;
   }
   await wait(50);
  }
  throw Error('Timeout '+expression+' / '+await evaluate(
   "JSON.stringify({path:location.pathname,status:document.querySelector('#status,#connection')?.textContent,notice:document.querySelector('#notice,#message')?.textContent})"
  ));
 };
 const click=async selector=>{
  const el='document.querySelector('+q(selector)+')';
  await until(el+'&&!'+el+'.disabled&&!'+el+'.hidden');
  await evaluate(el+'.click()');
 };
 const select=async(selector,value)=>{
  await until('document.querySelector('+q(selector)+')?.querySelector("option[value="+CSS.escape('+q(value)+')+"]")');
  await evaluate('(()=>{const el=document.querySelector('+q(selector)+');el.value='+q(value)+';el.dispatchEvent(new Event("change"))})()');
 };
 const online=offline=>cdp('Network.emulateNetworkConditions',{offline,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await cdp('Page.enable');
 await cdp('Runtime.enable');
 await cdp('Network.enable');
 await cdp('Emulation.setDeviceMetricsOverride',mobile?
  {width:390,height:844,deviceScaleFactor:2,mobile:true}:
  {width:1280,height:800,deviceScaleFactor:1,mobile:false});
 if(mobile)await cdp('Emulation.setTouchEmulationEnabled',{enabled:true});
 await cdp('Page.navigate',{url:entry});
 await until("document.getElementById('join')?.disabled===false");
 return {cdp,evaluate,until,click,select,online,errors,requests};
}

try{
 app=await startUnrankedLab({dbPath});
 const origin=app.url,entry=origin+'/lab/unranked/';
 const desktop=await startChrome(),mobile=await startChrome();
 const a=await makeTab(desktop,entry),b=await makeTab(mobile,entry,true),c=await makeTab(mobile,entry,true);
 assert.equal(await b.evaluate("innerWidth"),390);
 assert.ok(await b.evaluate('document.documentElement.scrollWidth <= innerWidth+1'));
 assert.notEqual(await a.evaluate(queueStorage+'.token'),await b.evaluate(queueStorage+'.token'));
 await a.select('#format','5+3');
 await a.click('#join');
 await a.until("document.getElementById('status').textContent.includes('position 1')");
 await c.select('#format','15+10');
 await c.click('#join');
 await c.until("document.getElementById('status').textContent.includes('position 1')");
 await b.select('#format','5+3');
 await b.click('#join');
 await b.until("!document.getElementById('confirm').disabled");
 await b.click('#cancel');
 await b.until("!document.getElementById('join').disabled");
 await a.until("document.getElementById('status').textContent.includes('position 1')");
 await b.click('#join');
 await b.until("!document.getElementById('confirm').disabled");
 await a.until("!document.getElementById('confirm').disabled");
 assert.equal(await c.evaluate("document.getElementById('confirm').disabled"),true);
 await b.cdp('Page.bringToFront');

 await a.click('#confirm');
 await b.until("document.getElementById('status').textContent.includes('partenaire prêt')");
 await b.evaluate(`(()=>{
  const original=window.fetch;
  window.fetch=async (path,options)=>{
   const response=await original(path,options);
   if(path==='./confirm'){window.fetch=original;throw Error('synthetic lost confirmation response');}
   return response;
  };
 })()`);
 await b.click('#confirm');
 await b.until("!document.getElementById('retry').hidden&&!document.getElementById('retry').disabled");
 const pending=await b.evaluate(queueStorage+'.pending');
 assert.equal(pending.op,'confirm');
 await b.cdp('Page.reload');
 await b.until("document.getElementById('retry')?.disabled===false&&!document.getElementById('retry').hidden");
 assert.deepEqual(await b.evaluate(queueStorage+'.pending'),pending);
 await b.click('#retry');
 await b.until("document.getElementById('enter')?.disabled===false");
 await Promise.all([a.click('#enter'),b.click('#enter')]);
 const lobby="document.getElementById('lobby')?.hidden===false";
 await Promise.all([a.until(lobby),b.until(lobby)]);
 assert.ok(await b.evaluate('document.documentElement.scrollWidth <= innerWidth+1'));
 const seatA=await a.evaluate(duelStorage),seatB=await b.evaluate(duelStorage);
 assert.equal(seatA.code,seatB.code);
 assert.notEqual(seatA.token,seatB.token);
 for(const client of [a,b]){
  assert.equal(await client.evaluate('location.href'),origin+'/');
  assert.equal(await client.evaluate("document.getElementById('invite').value"),'');
  assert.equal(await client.evaluate("document.getElementById('clockPreset').value"),'5+3');
  assert.equal(await client.evaluate("document.getElementById('clockPreset').disabled"),true);
 }
 // Going back to the file while a seat is saved must neither create nor join a new session.
 await a.cdp('Page.navigate',{url:entry});
 await a.until("document.getElementById('resume')?.hidden===false&&document.getElementById('status').textContent.includes('siège est mémorisé')");
 assert.equal(await a.evaluate(queueStorage),null);
 assert.equal(await a.evaluate("document.getElementById('join').disabled"),true);
 await a.click('#resume');
 await a.until(lobby);
 assert.deepEqual(await a.evaluate(duelStorage),seatA);
 const white=seatA.seat==='w'?a:b,black=seatA.seat==='w'?b:a;
 await white.select('#frame','mag');
 await white.until("document.querySelector('#frame').value==='mag'&&!document.querySelector('#ready').disabled");
 await black.until("document.querySelector('#seats').textContent.includes('Mag')");
 await black.select('#frame','volt');
 await black.until("document.querySelector('#frame').value==='volt'&&!document.querySelector('#ready').disabled");
 await white.until("document.querySelector('#seats').textContent.includes('Volt')");
 await white.click('#ready');
 await black.until("document.querySelector('#seats').textContent.includes('Prêt')");
 await black.click('#ready');
 const playing="document.getElementById('match')?.hidden===false&&document.querySelectorAll('#board .square').length===64";
 await Promise.all([white.until(playing),black.until(playing)]);
 const move={kind:'move',from:'e2',to:'e4'};
 await white.evaluate('(()=>{const el=document.querySelector("#intents");el.value='+q(q(move))+';el.dispatchEvent(new Event("change"))})()');
 await white.click('#submitIntent');
 await black.until("document.querySelector('#eventLog button')!=null");
 await black.click('#eventLog button');
 await black.until("!document.getElementById('historyBoard').hidden&&document.querySelectorAll('#historyBoard .square').length===64");
 await black.click('#historyReturn');

 await b.online(true);
 await b.until("document.getElementById('connection').textContent.includes('siège conservé')");
 await b.online(false);
 await b.cdp('Page.reload');
 await b.until(playing);
 assert.deepEqual(await b.evaluate(duelStorage),seatB);

 await app.close();
 app=await startUnrankedLab({port:Number(new URL(origin).port),dbPath});
 await Promise.all([a.cdp('Page.reload'),b.cdp('Page.reload')]);
 await Promise.all([a.until(playing),b.until(playing)]);
 await b.until("document.querySelector('#eventLog button')!=null");
 await black.click('#resign');
 await black.click('#yesResign');
 await white.until("!document.getElementById('rematchControls').hidden");
 await white.click('#rematch');
 await white.until("document.getElementById('rematch').textContent==='Annuler ma demande'");
 await black.cdp('Page.bringToFront');
 await black.until("document.getElementById('rematch').textContent==='Accepter la revanche'");
 await black.click('#rematch');
 await Promise.all([white.until(lobby),black.until(lobby)]);
 assert.equal(await white.evaluate("document.getElementById('clockPreset').value"),'5+3');
 assert.equal(await black.evaluate("document.getElementById('ready').textContent"),'Prêt · 5+3');

 await a.evaluate('window.confirm=()=>true');
 await a.click('#leaveLobby');
 await a.until(duelStorage+'===null');
 await a.cdp('Page.navigate',{url:entry});
 await a.until("document.getElementById('join')?.disabled===false");
 assert.equal(await a.evaluate(duelStorage),null);
 assert.match(await a.evaluate(queueStorage+'.token'),/^[A-Za-z0-9_-]{43}$/);
 assert.equal(await a.evaluate("document.getElementById('enter').hidden"),true);

 for(const client of [a,b,c]){
  assert.deepEqual(client.errors,[]);
  assert.deepEqual(client.requests.filter(url=>/^https?:/.test(url)&&new URL(url).origin!==origin),[]);
  assert.deepEqual(client.requests.filter(url=>[seatA.token,seatB.token].some(token=>url.includes(token))),[]);
 }
 console.log('PASS Chrome desktop 1280×800 + mobile 390×844, distinct profiles, FIFO/cancel, lost confirmation/retry, duel, journal, offline/reload, SQLite restore, rematch, seat handoff/forget and local-only URLs');
}finally{
 for(const socket of sockets)socket.close();
 for(const browser of browsers)browser.kill();
 await app?.close();
 await wait(700);
 await rm(directory,{recursive:true,force:true,maxRetries:3,retryDelay:200});
}
