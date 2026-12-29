import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import {verifyAiDiagnostic} from '../public/echiquier/ai-diagnostic.mjs';
import {AI_REPLAY_ENGINE_VERSION} from '../public/echiquier/ai-replay-verifier.mjs';

const root=path.resolve('public');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const requests=[];

const server=createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://127.0.0.1');
    requests.push({method:req.method,path:u.pathname});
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
  const square=s=>ev('document.querySelector('+JSON.stringify('[data-square="'+s+'"]')+').click()');

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Page.navigate',{url:origin+'/echiquier/'});
  // Wait for real dynamic initialization (previewW rendered + summary updated with Kio), not static HTML text
  await until("document.getElementById('previewW')?.textContent.includes('Attraction') && document.getElementById('aiReplaySummary')?.textContent.includes('Kio')");

  // 0. Corrupt store entry (matches:[null]) must NOT crash UI, must NOT overwrite raw data, and must NOT block local duel
  const corruptPayload=JSON.stringify({schema:'echiquier.ai-replay.store',schemaVersion:1,matches:[null]});
  await ev('localStorage.setItem("echiquier-du-neant.ai-replay.v1",'+JSON.stringify(corruptPayload)+')');
  await cdp('Page.reload',{ignoreCache:true});
  await until("document.getElementById('previewW')?.textContent.includes('Attraction') && document.getElementById('aiReplaySummary')?.textContent.includes('Kio')");
  assert.deepEqual(errors,[],'Corrupt replay store must not throw runtime exceptions on boot');
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"),corruptPayload,'Corrupt store must remain intact without silent wipe');
  assert.match(await ev("document.getElementById('aiReplayNotice').textContent"),/illisible/i);

  // Local duel still starts and plays cleanly even with corrupt replay store
  await click('journeyMulti');await click('chooseLocal');
  await click('start');
  await until("document.querySelectorAll('.square').length===64");
  assert.equal(await ev("document.getElementById('aiReplayBar').hidden"),true);
  await square('e2');
  await square('e4');
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"),corruptPayload);
  await click('restart');
  await click('yesReset');
  await until("document.getElementById('game').hidden");

  // Explicit user clear resets the corrupt journal cleanly (Solo archive panel).
  await click('journeyBack');await click('journeyBack');await click('journeySolo');await click('chooseDiscovery');
  await ev("document.getElementById('aiReplayPanel').open=true");
  await click('aiReplayClear');
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"),null);

  // 1. Local duel with clean store must NOT record anything in AI replay journal
  await click('journeyBack');await click('journeyBack');await click('journeyMulti');await click('chooseLocal');
  await click('start');
  await until("document.querySelectorAll('.square').length===64");
  assert.equal(await ev("document.getElementById('aiReplayBar').hidden"),true);
  await square('e2');
  await square('e4');
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"),null);
  await click('restart');
  await click('yesReset');
  await until("document.getElementById('game').hidden");

  // 2. Solo vs Céphalon (Discovery) records committed human + CPU actions, survives bfcache pagehide/pageshow, and verifies cleanly
  await click('journeyBack');await click('journeyBack');await click('journeySolo');await click('chooseDiscovery');
  await click('start');
  await until("document.querySelectorAll('.square').length===64");
  assert.equal(await ev("document.getElementById('aiReplayBar').hidden"),false);
  // A16: capture the voluntary download in the isolated headless profile, no filesystem download.
  await ev(`(() => {const real=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{window.__diagnosticBlob=b;return real(b)};const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(!this.href.startsWith('blob:'))return click.call(this);window.__diagnosticFilename=this.download;};})()`);
  // Even an illegal first attempt can be reported from the initial position; the journal stays empty.
  assert.equal(await ev("document.getElementById('aiReplayDiagnosticCurrent')?.disabled"),false);
  await click('aiReplayDiagnosticCurrent');
  const initialDiag=JSON.parse(await ev('window.__diagnosticBlob.text()'));
  assert.deepEqual(initialDiag.replay.actions,[]);
  assert.equal(verifyAiDiagnostic(initialDiag).ok,true);assert.equal(initialDiag.focus.status,'initial');
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"),null);
  await square('e2');
  await square('e4');
  await until("document.querySelectorAll('#history li:not(.empty)').length>=2 && document.getElementById('status').textContent.startsWith('Blancs')");
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.profile.v1')"),null);
  const stored=JSON.parse(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"));
  assert.equal(stored.matches.length,1);
  assert.equal(stored.matches[0].mode,'cpu');
  assert.equal(stored.matches[0].track,'discovery');
  assert.ok(stored.matches[0].actions.length>=2);

  assert.equal(await ev("document.getElementById('aiReplayDiagnosticCurrent')?.disabled"),false);
  await click('aiReplayDiagnosticCurrent');
  const activeDiag=JSON.parse(await ev('window.__diagnosticBlob.text()'));
  assert.notEqual(activeDiag.replay.matchId,stored.matches[0].matchId);
  assert.ok(activeDiag.focus.before&&activeDiag.focus.after);assert.equal(verifyAiDiagnostic(activeDiag).ok,true);
  assert.equal(activeDiag.replay.startedAt,'1970-01-01T00:00:00.000Z');assert.equal(activeDiag.replay.updatedAt,activeDiag.replay.startedAt);
  assert.deepEqual(activeDiag.replay.actions,stored.matches[0].actions);
  assert.equal(await ev('window.__diagnosticFilename'),'echiquier-signalement.json');
  assert.deepEqual(JSON.parse(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')")),stored);
  assert.match(await ev("document.getElementById('aiReplayBarStatus').textContent"),/signalement.*aucun envoi/i);

  // Simulated bfcache freeze (pagehide) -> restore (pageshow persisted:true)
  await ev("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))");
  assert.equal(JSON.parse(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')")).matches[0].status,'interrupted');
  await ev("window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))");
  assert.equal(JSON.parse(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')")).matches[0].status,'in_progress');

  // Verify button in active match bar
  await click('aiReplayVerifyCurrent');
  assert.ok((await ev("document.getElementById('aiReplayBarStatus').textContent")).includes(`Vérifié (même moteur ${AI_REPLAY_ENGINE_VERSION})`));

  // Interrupt match via Nouvelle partie -> marked interrupted and listed in setup panel
  await click('restart');
  await click('yesReset');
  await until("document.getElementById('game').hidden");
  assert.match(await ev("document.getElementById('aiReplaySummary').textContent"),/1 \/ 20/);
  const afterBack=JSON.parse(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"));
  assert.equal(afterBack.matches[0].status,'interrupted');

  // Open panel, verify & delete locally
  await ev("document.getElementById('aiReplayPanel').open=true");
  await ev("document.querySelector('[data-replay-verify]').click()");
  assert.ok((await ev("document.getElementById('aiReplayNotice').textContent")).includes(`Vérifié (même moteur ${AI_REPLAY_ENGINE_VERSION})`));

  await ev("document.querySelector('[data-replay-diagnostic]').click()");
  const savedDiag=JSON.parse(await ev('window.__diagnosticBlob.text()'));
  assert.equal(verifyAiDiagnostic(savedDiag).ok,true);assert.equal(savedDiag.replay.status,'interrupted');assert.equal(savedDiag.replay.updatedAt,'1970-01-01T00:00:00.000Z');assert.notEqual(savedDiag.replay.matchId,activeDiag.replay.matchId);
  assert.deepEqual(savedDiag.replay.actions,afterBack.matches[0].actions);
  assert.deepEqual(JSON.parse(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')")),afterBack);

  // Mobile responsive check (no horizontal overflow)
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await wait(100);
  assert.equal(await ev("document.documentElement.scrollWidth <= innerWidth"),true);

  // Delete single entry
  await ev("document.querySelector('[data-replay-delete]').click()");
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"),null);
  assert.match(await ev("document.getElementById('aiReplaySummary').textContent"),/0 \/ 20/);

  // A11-C: old revision remains visible/exportable, not replayable, and coexists with a new CPU match.
  const old=structuredClone(stored.matches[0]);old.engineVersion='0.13.9';old.matchId='historical-browser';
  const oldRaw=JSON.stringify({schema:'echiquier.ai-replay.store',schemaVersion:1,matches:[old]});
  await ev('localStorage.setItem("echiquier-du-neant.ai-replay.v1",'+JSON.stringify(oldRaw)+')');
  await cdp('Page.reload',{ignoreCache:true});
  await until("document.getElementById('previewW')?.textContent.includes('Attraction') && document.getElementById('aiReplaySummary')?.textContent.includes('Kio')");
  await click('journeySolo');await click('chooseDiscovery');
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"),oldRaw);
  assert.match(await ev("document.getElementById('aiReplayList').textContent"),/Version incompatible.*0\.13\.9/);
  assert.equal(await ev("document.querySelector('[data-replay-verify=historical-browser]').disabled"),true);
  assert.equal(await ev("document.querySelector('[data-replay-export=historical-browser]').disabled"),false);
  await ev(`(() => {const real=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{window.__blob=b;return real(b)};const click=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(!this.href.startsWith('blob:'))return click.call(this);};})()`);
  await ev("document.querySelector('[data-replay-export=historical-browser]').click()");
  assert.deepEqual(JSON.parse(await ev('window.__blob.text()')),old);
  await click('start');
  await until("document.querySelectorAll('.square').length===64");await square('e2');await square('e4');
  await until("document.querySelectorAll('#history li:not(.empty)').length>=2 && document.getElementById('status').textContent.startsWith('Blancs')");
  await click('aiReplayVerifyCurrent');assert.match(await ev("document.getElementById('aiReplayBarStatus').textContent"),/Vérifié \(même moteur/);
  await click('restart');await click('yesReset');await until("document.getElementById('game').hidden");
  const newAndOld=JSON.parse(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"));assert.equal(newAndOld.matches.length,2);assert.deepEqual(newAndOld.matches[1],old);
  await ev("document.querySelector('[data-replay-delete=historical-browser]').click()");
  assert.equal(JSON.parse(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')")).matches.length,1);

  // Ensure zero POST/PUT/DELETE requests were sent to any server
  assert.ok(requests.every(r=>r.method==='GET'),'Only static GET asset requests are allowed');
  assert.deepEqual(errors,[]);
  console.log('PASS browser AI replay: local excluded, CPU recorded, verified, interrupted, deleted, mobile clean, zero network mutations');
}finally{
  socket?.close();
  chrome.kill();
  server.close();
  await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});
}
