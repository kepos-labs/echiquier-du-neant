import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');let p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'autonomy-two-tab-audit-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;for(const p of candidates){try{await fs.access(p);chromePath=p;break;}catch{}}
if(!chromePath){server.close();throw Error('Chrome/Chromium introuvable. Définir CHROME_PATH.');}
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});const sockets=[];let chromeErrors='';chrome.stderr.on('data',d=>chromeErrors+=d.toString());
try{
 let port;for(let i=0;i<200;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(chromeErrors);if(m){port=m[1];break;}await wait(100)}
 if(!port)throw Error('CDP not ready: '+chromeErrors.slice(-1000));
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const second=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
 async function connect(tab){
  const ws=new WebSocket(tab.webSocketDebuggerUrl);sockets.push(ws);await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail});
  let id=0,pending=new Map();const errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
  const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  const until=async expr=>{for(let i=0;i<120;i++){if(await ev(expr))return;await wait(50);}throw Error('Timeout '+expr);};
  const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
  const square=s=>ev("document.querySelector('[data-square="+s+"]').click()");
  const power=id=>ev("document.querySelector('#powers [data-spell="+id+"]').click()");
  await cdp('Runtime.enable');await cdp('Page.enable');await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await click('journeyAcademy');await until("document.querySelectorAll('[data-autonomy-puzzle]').length===12");
  return {ev,until,click,square,power,errors,cdp};
 }

 const a=await connect(tabs.find(t=>t.type==='page')),b=await connect(second);
 const stored=t=>t.ev("JSON.parse(localStorage.getItem('echiquier-du-neant.autonomy.v1')||'null')?.complete??[]");
 const history=t=>t.ev("document.getElementById('moveCount').textContent");
 const waitHist=(t,n)=>t.until("document.getElementById('moveCount').textContent==="+JSON.stringify(n+' actions')+"&&!document.querySelector('[data-square=a1]').hasAttribute('aria-disabled')");
 const profile=t=>t.ev("(async()=>({legacy:localStorage.getItem('echiquier-du-neant.profile.v1'),authorityPresent:(await indexedDB.databases()).some(x=>x.name==='echiquier-du-neant-profile-authority-v1')}))()");
 await a.ev("localStorage.setItem('echiquier-du-neant.profile.v1','legacy-opaque')");const original=await profile(a);assert.deepEqual(original,{legacy:'legacy-opaque',authorityPresent:false});
 // 1. Alternate multi-turn solution with underpromotion; concurrent progress event while modal open.
 await a.click('autonomy-excal-promote');await a.square('d2');await a.square('d4');await waitHist(a,2);
 await a.power('dash');await a.square('d4');await a.square('d7');await waitHist(a,4);
 await a.click('autonomyHint');await a.click('autonomyHint');
 await a.square('d7');await a.square('d8');await a.until("document.getElementById('promotion').open");
 await b.click('autonomy-volt-front');await b.power('speed');await b.square('d2');await b.square('e4');await b.until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
 await a.until("document.getElementById('autonomyProgress').textContent.includes('1/12')");
 assert.equal(await history(a),'4 actions');assert.ok(await a.ev("document.getElementById('promotion').open&&!document.getElementById('autonomyHintText').hidden"));
 assert.deepEqual(await a.ev("[...document.querySelectorAll('#promoChoices button:not([hidden])')].map(e=>e.value)"),['q','r','b','n']);
 await a.click('promoCancel');assert.equal(await history(a),'4 actions');assert.deepEqual(await stored(a),['volt-front']);
 assert.ok(await a.ev("document.querySelector('[data-square=d7]').classList.contains('occupied')&&!document.querySelector('[data-square=d8]').classList.contains('occupied')"));
 await a.square('d8');await a.until("document.getElementById('promotion').open");
 await a.ev("document.querySelector('#promoChoices button[value=r]').click()");
 await a.until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");assert.deepEqual(await stored(a),['volt-front','excal-promote']);
 assert.equal(await a.ev("document.querySelector('[data-square=d8] .piece').dataset.kind"),'r');
 await b.until("document.getElementById('autonomyProgress').textContent.includes('2/12')");await a.click('tutorialNext');await b.click('tutorialNext');
 console.log('PASS 1 alternate promotion rook, modal/cancel, concurrent other-tab completion preserves board and hint state');
 // 2. Quit during pending response and enter different position before timer.
 await a.click('autonomy-mag-capture');await a.power('pull');await a.square('e6');
 await a.ev("document.querySelector('[data-square=e4]').click();document.getElementById('tutorialExit').click();document.getElementById('autonomy-mag-cordon').click()");
 await a.until("document.getElementById('tutorialStepTitle').textContent.includes('cordon')");await wait(600);assert.equal(await history(a),'0 actions');assert.deepEqual(await stored(a),['volt-front','excal-promote']);
 await a.click('tutorialExit');console.log('PASS 2 late reply cannot touch new challenge after quit');
 // 3. A legal but unhelpful move remains playable until turns exhausted.
 await a.click('autonomy-mag-capture');await a.square('a1');await a.square('b1');await waitHist(a,2);
 assert.ok(await a.ev("document.getElementById('tutorialFeedback').dataset.tone==='info'&&!document.querySelector('[data-square=b1]').hasAttribute('aria-disabled')"));
 await a.square('b1');await a.square('a1');await a.until("document.getElementById('tutorialFeedback').dataset.tone==='warn'");
 assert.equal(await history(a),'3 actions');assert.deepEqual(await stored(a),['volt-front','excal-promote']);await a.click('tutorialResetStep');assert.equal(await history(a),'0 actions');await a.click('tutorialExit');
 console.log('PASS 3 off-objective legal move not prematurely locked; turn cap enforced and reset clean');
 // 4. Incompatible autonomy storage payload is preserved byte-for-byte; other progress/profile unaffected.
 const key='echiquier-du-neant.autonomy.v1',future='{"version":2,"complete":["future"],"opaque":"preserve"}';
 await b.ev("localStorage.setItem("+JSON.stringify(key)+","+JSON.stringify(future)+")");
 await a.until("document.getElementById('autonomyProgress').textContent.includes('Stockage local indisponible')");
 await a.click('autonomy-mag-front');await a.power('pull');await a.square('e6');await a.square('e4');await a.until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
 assert.equal(await a.ev("localStorage.getItem("+JSON.stringify(key)+")"),future);assert.deepEqual(await profile(a),original);
 await a.click('tutorialExit');console.log('PASS 4 unsupported future storage version cannot be overwritten by completion');
 // 5. Real comparator destination for double kit and another tab active, no profile or autonomy write.
 await b.click('autonomy-excal-front');await b.click('autonomyHint');const h=await history(b);
 await a.click('journeyBack');if(!await a.ev("document.getElementById('codexCompare').open"))await a.click('codexCompareSummary');
 await a.ev("(()=>{const e=document.getElementById('compareFrameA');e.value='siriusorion';e.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#compareCardA [data-compare-spell=ejection] button').click()})()");
 await a.until("!document.getElementById('tutorialBar').hidden&&document.getElementById('tutorialHeading').textContent.includes('Sirius')");
 assert.equal(await history(b),h);assert.ok(await b.ev("!document.getElementById('autonomyHintText').hidden"));assert.equal(await a.ev("localStorage.getItem("+JSON.stringify(key)+")"),future);
 await a.click('tutorialExit');await b.click('tutorialExit');console.log('PASS 5 Codex double-kit route isolated across active tabs');
 // 6. Invalid white-Koumei seed hidden on leaving, then visible on selecting black Koumei; refills same draft but error only at launch.
 await a.click('journeyBack');await a.click('journeySolo');await a.click('chooseDiscovery');
 const select=(id,v)=>a.ev("(()=>{const e=document.getElementById("+JSON.stringify(id)+");e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");
 await select('whiteFrame','koumei');await a.ev("document.getElementById('gameSeed').value='-1'");await a.click('start');assert.ok(await a.ev("document.getElementById('game').hidden&&!document.getElementById('gameSeedError').hidden"));
 await select('whiteFrame','mag');assert.ok(await a.ev("document.getElementById('seedField').hidden&&document.getElementById('gameSeedError').hidden&&!document.getElementById('gameSeed').hasAttribute('aria-invalid')"));
 await select('blackFrame','koumei');assert.ok(await a.ev("!document.getElementById('seedField').hidden&&document.getElementById('gameSeed').value==='-1'"));await a.click('start');assert.ok(await a.ev("document.getElementById('game').hidden&&document.getElementById('gameSeed').getAttribute('aria-invalid')==='true'"));
 assert.deepEqual(await profile(a),original);console.log('PASS 6 invalid draft revalidated after Koumei side switch, profile intact');
 assert.deepEqual([...a.errors,...b.errors],[]);console.log('PASS adversarial browser six new cases; zero JS exceptions');
}finally{for(const socket of sockets)socket.close();chrome.kill();server.close();}
