import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {AI_REPLAY_ENGINE_VERSION} from '../public/echiquier/ai-replay-verifier.mjs';

const root=path.resolve('public');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const requests=[];
let labImportGate=null,labImportRequested=false;

const server=createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://127.0.0.1');
    requests.push({method:req.method,path:u.pathname});
    if(labImportGate&&u.pathname.endsWith('/replay-lab-ui.mjs')){labImportRequested=true;await labImportGate;}
    let p=path.resolve(root,'.'+u.pathname);
    if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}
    if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');
    const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};
    res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');
    res.end(await fs.readFile(p));
  }catch{
    res.writeHead(404);res.end();
  }
});

await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-ai-replay-qa-'));
const candidates=[
  process.env.CHROME_PATH,
  process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',
  process.platform==='linux'?'/usr/bin/chromium':null
].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break;}catch{}}
if(!chromePath){
  server.close();
  throw new Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
}

const chrome=spawn(chromePath,[
  '--headless=new','--disable-gpu','--disable-background-networking',
  '--no-first-run','--no-default-browser-check','--remote-debugging-port=0',
  '--user-data-dir='+profile,'--window-size=1280,920','about:blank'
],{windowsHide:true,stdio:'ignore'});

let socket;
try{
  let port;
  for(let i=0;i<80;i++){
    try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}
    catch{await wait(100);}
  }
  if(!port)throw new Error('CDP not ready');
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});

  let id=0;
  const pending=new Map(),errors=[];
  socket.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){
      const [ok,fail]=pending.get(m.id);pending.delete(m.id);
      m.error?fail(new Error(JSON.stringify(m.error))):ok(m.result);
    }else if(m.method==='Runtime.exceptionThrown'){
      errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    }
  };
  const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  async function until(expr){for(let i=0;i<120;i++){if(await ev(expr))return;await wait(50);}throw new Error('Timeout: '+expr);}
  const click=elId=>ev('document.getElementById('+JSON.stringify(elId)+').click()');
  const select=(elId,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(elId)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');
  async function activateKeyboard(id){
    await ev(`document.getElementById(${JSON.stringify(id)}).focus()`);
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'});
    await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
    await wait(60);
  }
  async function viewport(width,height,mobile){
    await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
    await wait(100);
  }
  const labGeometry=()=>ev("(()=>{const d=document.getElementById('replayLabDialog'),b=d.querySelector('.lab-board').getBoundingClientRect(),s=d.querySelector('.lab-cell').getBoundingClientRect(),container=d.querySelector('.lab-board-section').getBoundingClientRect();return {w:b.width,h:b.height,center:Math.abs((b.left+b.right-container.left-container.right)/2),cell:s.width,modalH:d.clientHeight,overflow:d.scrollWidth>d.clientWidth+1}})()");
  const square=s=>ev('document.querySelector('+JSON.stringify('[data-square="'+s+'"]')+').click()');

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Page.navigate',{url:origin+'/echiquier/'});
  // Wait for real dynamic initialization (previewW rendered + summary updated with Kio), not static HTML text
  await until("document.getElementById('previewW')?.textContent.includes('Attraction') && document.getElementById('aiReplaySummary')?.textContent.includes('Kio')");

  // Populate only the journal through the real engine/session, then navigate into the normal UI.
  await ev(`(async()=>{
    const E=await import('./engine.mjs?v=22.0'),R=await import('./ai-replay.mjs?v=22.0');
    const g=E.newGame('mag','volt',undefined,{seed:42,rapid:true});
    const s=R.createAiReplaySession({game:g,mode:'cpu',track:'discovery',store:R.createAiReplayStore(localStorage),matchId:'lab-test'});
    for(const [from,to] of [['e2','e4'],['d7','d5'],['e4','d5']]){
      const seat=g.chess.turn();if(!E.playMove(g,from,to))throw Error('move');
      s.recordCommittedAction(g,{seat,intent:{kind:'move',from,to}});
    }
    s.finishVoluntary('abandon');
    localStorage.setItem('test-lab-unrelated','original');
    dispatchEvent(new StorageEvent('storage',{key:R.AI_REPLAY_STORAGE_KEY}));
  })()`);
  await click('journeySolo');await click('chooseDiscovery');
  await ev("document.getElementById('aiReplayPanel').open=true");
  const storageBefore=await ev('JSON.stringify(Object.entries(localStorage).sort())');
  const opener='[data-replay-lab="lab-test"]';
  await until(`!!document.querySelector('${opener}')`);
  // Cold lazy import: navigate away, return, then start a live match while the
  // requested module is held by the test server. An old dialog must never open.
  let releaseLab;
  labImportGate=new Promise(r=>releaseLab=r);
  await ev(`document.querySelector('${opener}').click()`);
  try{
    for(let i=0;i<100&&!labImportRequested;i++)await wait(30);
    assert.ok(labImportRequested,'real lazy import request was blocked');
    await click('journeyBack');await click('chooseDiscovery');await click('start');
    await until("!document.getElementById('game').hidden");
  }finally{releaseLab();labImportGate=null;}
  await ev("import('./replay-lab-ui.mjs?v=22.0').then(()=>true)");
  await wait(100);
  assert.equal(await ev("!!document.getElementById('replayLabDialog')?.open"),false,'stale archive analysis must not block a live game');
  await click('restart');await click('yesReset');
  await until("document.getElementById('game').hidden");
  await ev("document.getElementById('aiReplayPanel').open=true");
  const storageBeforeResume=await ev('JSON.stringify(Object.entries(localStorage).sort())');
  assert.equal(storageBeforeResume,storageBefore,'starting and resetting a no-action game must not write replay data');
  await until(`!!document.querySelector('${opener}')`);
  // Even a cached import yields asynchronously. Leaving and returning to the
  // same route before it resolves must still invalidate the original gesture.
  await ev(`(()=>{document.querySelector('${opener}').click();document.getElementById('journeyBack').click();document.getElementById('chooseDiscovery').click();})()`);
  await wait(100);
  assert.equal(await ev("!!document.getElementById('replayLabDialog')?.open"),false,'returning to the same route must not revive an old analysis gesture');
  await ev("document.getElementById('aiReplayPanel').open=true");
  await ev(`document.querySelector('${opener}').click()`);
  await until("document.getElementById('replayLabDialog')?.open");
  assert.match(await ev("document.getElementById('replayLabPosition').textContent"),/3 \/ 3/);
  assert.match(await ev("document.getElementById('replayLabJournal').textContent"),/captur/i);
  assert.equal(await ev("document.querySelector('[data-lab-square=d5]').dataset.labKind"),'p');
  await until("!!document.getElementById('replayLabStyle')?.sheet");
  await viewport(320,640,true);const portrait=await labGeometry();assert.ok(!portrait.overflow);
  await viewport(1280,920,false);const desktop=await labGeometry();assert.ok(!desktop.overflow);
  for(const [w,h] of [[640,320],[844,390]]){
    await viewport(w,h,true);const g=await labGeometry();
    assert.ok(g.h<=g.modalH-12&&g.cell>=30&&g.center<=2&&!g.overflow,'Replay board fits and is centered on short landscape '+w+'×'+h+': '+JSON.stringify(g));
    console.log('Replay landscape '+w+'×'+h+': '+g.w+'×'+g.h+', cell '+g.cell);
  }
  await viewport(320,640,true);assert.deepEqual(await labGeometry(),portrait,'portrait unchanged after landscape');
  await viewport(1280,920,false);assert.deepEqual(await labGeometry(),desktop,'desktop unchanged after landscape');
  await activateKeyboard('replayLabPrevious');
  assert.match(await ev("document.getElementById('replayLabPosition').textContent"),/2 \/ 3/);
  assert.equal(await ev("document.querySelector('[data-lab-square=e4]').dataset.labKind"),'p');
  await activateKeyboard('replayLabPrevious');await activateKeyboard('replayLabPrevious');
  assert.equal(await ev("document.activeElement.id"),'replayLabRange','keyboard focus on range at initial boundary');
  await activateKeyboard('replayLabNext');await activateKeyboard('replayLabNext');await activateKeyboard('replayLabNext');
  assert.equal(await ev("document.activeElement.id"),'replayLabRange','keyboard focus on range at final boundary');
  await ev("(()=>{const i=document.getElementById('replayLabRange');i.value='0';i.dispatchEvent(new Event('change',{bubbles:true}))})()");
  assert.match(await ev("document.getElementById('replayLabPosition').textContent"),/0 \/ 3/);
  await click('replayLabBranch');
  await select('replayLabKind','move');await select('replayLabSource','d2');await select('replayLabTarget','d4');
  await activateKeyboard('replayLabPlay');
  assert.equal(await ev("document.activeElement.id"),'replayLabKind','keyboard focus returns to action selector after commit');
  assert.equal(await ev("document.querySelector('[data-lab-square=d4]').dataset.labKind"),'p');
  assert.equal(await ev("document.querySelector('[data-lab-square=d2]').dataset.labKind"),'');
  await click('replayLabReset');
  assert.equal(await ev("document.querySelector('[data-lab-square=d2]').dataset.labKind"),'p');
  await click('replayLabReturn');
  assert.match(await ev("document.getElementById('replayLabPosition').textContent"),/0 \/ 3/);
  assert.equal(await ev('JSON.stringify(Object.entries(localStorage).sort())'),storageBefore);
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  assert.equal(await ev("document.getElementById('replayLabDialog').scrollWidth<=document.getElementById('replayLabDialog').clientWidth+1"),true);
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
  await until("!document.getElementById('replayLabDialog')?.open");
  assert.equal(await ev(`document.activeElement===document.querySelector('${opener}')`),true);
  assert.equal(await ev('JSON.stringify(Object.entries(localStorage).sort())'),storageBefore);

  // Invalid replay is not opened nor wiped.
  await ev(`(()=>{const key='echiquier-du-neant.ai-replay.v1',r=JSON.parse(localStorage.getItem(key));r.matches[0].actions[2].stateHash='0'.repeat(64);localStorage.setItem(key,JSON.stringify(r));dispatchEvent(new StorageEvent('storage',{key}))})()`);
  await ev(`document.querySelector('${opener}').click()`);
  await until("document.getElementById('aiReplayNotice').textContent.includes('refusé')");
  assert.equal(await ev("!!document.getElementById('replayLabDialog')?.open"),false);
  // The actual live match offers analysis only after a voluntary result.
  await cdp('Emulation.clearDeviceMetricsOverride');
  await click('start');
  await until("document.getElementById('aiReplayLabCurrent') && !document.getElementById('aiReplayBar').hidden");
  assert.equal(await ev("document.getElementById('aiReplayLabCurrent').disabled"),true);
  await click('abandon');await click('yesAbandon');
  await until("!document.getElementById('aiReplayLabCurrent').disabled");
  const postMatchStorage=await ev('JSON.stringify(Object.entries(localStorage).sort())');
  await click('aiReplayLabCurrent');
  await until("document.getElementById('replayLabDialog')?.open");
  assert.match(await ev("document.getElementById('replayLabPosition').textContent"),/0 \/ 0/);
  await click('replayLabBranch');await click('replayLabReset');await click('replayLabExit');
  await until("!document.getElementById('replayLabDialog')?.open");
  assert.equal(await ev("document.activeElement===document.getElementById('aiReplayLabCurrent')"),true);
  assert.equal(await ev('JSON.stringify(Object.entries(localStorage).sort())'),postMatchStorage);
  // Real named units are not ordinary Knights in the archive, and a
  // Nokko rescue consumes its passive without creating a grave entry.
  await click('restart');await until("document.getElementById('game').hidden");
  await ev(`(async()=>{
    const E=await import('./engine.mjs?v=22.0'),R=await import('./ai-replay.mjs?v=22.0');
    const store=R.createAiReplayStore(localStorage);store.clear();
    const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
    const add=(id,w,b,intents,fen)=>{
      const g=E.newGame(w,b,fen,{seed:123,rapid:true});
      const s=R.createAiReplaySession({game:g,mode:'cpu',customFen:!!fen,track:'discovery',store,matchId:id});
      for(const a of intents){
        const seat=g.chess.turn();
        if(!(a.kind==='move'?E.playMove(g,a.from,a.to):E.playSpell(g,a.spellId,a.from,a.to)))throw Error('fixture action');
        s.recordCommittedAction(g,{seat,intent:a});
      }
      s.markInterrupted();
    };
    add('named-grave','uriel','mag',[m('c3','c4'),m('d7','d5'),m('a2','a3'),m('d5','c4')]);
    add('named-belly','uriel','grendel',[m('c3','c4'),m('c7','c5'),m('a2','a3'),sp('feast','c5','c4'),m('a3','a4')]);
    add('nokko-rescue','nokko','volt',[sp('amanite','f3'),m('d6','d4')],'7k/8/3r4/8/3N4/8/8/K7 w - - 0 1');
    dispatchEvent(new StorageEvent('storage',{key:R.AI_REPLAY_STORAGE_KEY}));
  })()`);
  await ev("document.getElementById('aiReplayPanel').open=true");
  const markBefore=await ev('JSON.stringify(Object.entries(localStorage).sort())');
  const openById=async id=>{await ev(`document.querySelector('[data-replay-lab="${id}"]').click()`);await until("document.getElementById('replayLabDialog')?.open");};
  const closeLab=async()=>{await click('replayLabExit');await until("!document.getElementById('replayLabDialog')?.open");};
  await openById('named-grave');
  assert.match(await ev("document.getElementById('replayLabArsenals').textContent"),/Cimetière : Démon Gulphagor/);
  assert.match(await ev("document.getElementById('replayLabJournal').textContent"),/Démon Gulphagor/);
  await ev("(()=>{const i=document.getElementById('replayLabRange');i.value='0';i.dispatchEvent(new Event('change',{bubbles:true}))})()");
  await ev("document.querySelector('[data-lab-square=c3]').click()");
  assert.match(await ev("document.getElementById('replayLabInspector').textContent"),/Démon Gulphagor/);
  await closeLab();
  await openById('named-belly');
  assert.match(await ev("document.getElementById('replayLabArsenals').textContent"),/Hors-plateau : Démon Gulphagor/);
  await click('replayLabBranch');await select('replayLabKind','regurgitate');
  assert.match(await ev("document.getElementById('replayLabSource').textContent"),/Démon Gulphagor/);
  await closeLab();
  await openById('nokko-rescue');
  assert.match(await ev("document.getElementById('replayLabArsenals').textContent"),/Décomposition vitale : utilisée/);
  assert.match(await ev("document.getElementById('replayLabJournal').textContent"),/Décomposition vitale : utilisée/);
  assert.match(await ev("document.getElementById('replayLabMoments').textContent"),/capture sauvée par Décomposition vitale/);
  await click('replayLabPrevious');
  assert.match(await ev("document.getElementById('replayLabArsenals').textContent"),/Décomposition vitale : disponible/);
  await closeLab();
  assert.equal(await ev('JSON.stringify(Object.entries(localStorage).sort())'),markBefore);
  assert.deepEqual(errors,[]);
  assert.ok(requests.every(r=>r.method==='GET'));
  console.log('PASS replay lab desktop/mobile, navigation, sandbox/reset, Escape/focus, no storage writes, tampering rejected');
}finally{
  socket?.close();chrome.kill();
  await wait(300);server.close();
  await fs.rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}