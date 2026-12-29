import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
import {freshProfile,settleMatch,beginMatch,purchase,PROFILE_KEY} from '../public/echiquier/progression.mjs';
import {newGame} from '../public/echiquier/engine.mjs?v=21.0';
import {exportProfile} from '../public/echiquier/profile-transfer.mjs';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/qa-seed'){res.setHeader('content-type','text/html');res.end('<!doctype html><title>QA synthetic seed</title>');return;}let p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});let socket,other,repairServer;
try{
 let port;for(let i=0;i<80;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}
 if(!port)throw Error('CDP not ready');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});let id=0,pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 async function until(expr,budget=100){for(let i=0;i<budget;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr+' '+JSON.stringify(await ev(`({status:document.getElementById('status')?.textContent,banner:document.getElementById('boardBanner')?.textContent,history:document.getElementById('history')?.textContent,track:document.getElementById('playTrack')?.value})`))+' errors='+JSON.stringify(errors))}
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
 const select=(id,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(id)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');



 const fresh=freshProfile(),date='2026-12-28';
 let funded=fresh;
 for(let i=0;i<3;i++){const g=newGame('mag','volt','7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',{kitLevels:{w:1,b:1}});funded=settleMatch(funded,beginMatch(funded,'mag',{id:'fixture-'+i}),g,'finished',date);}
 funded=purchase(funded,'valkyr',1,date);
 const legacy=JSON.stringify(funded,null,2),freshFile=path.join(profile,'fresh.json'),fundedFile=path.join(profile,'funded.json'),badFile=path.join(profile,'bad.json');await fs.writeFile(badFile,'{malformed');
 await fs.writeFile(freshFile,exportProfile({getItem:()=>JSON.stringify(fresh)}));await fs.writeFile(fundedFile,exportProfile({getItem:()=>JSON.stringify(funded)}));
 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('Page.navigate',{url:origin+'/qa-seed'});await until("document.title==='QA synthetic seed'");
 await ev('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+','+JSON.stringify(legacy)+')');
 // Disable notifications in the duel tab: real CAS, not an event, must prevent a stale settlement.
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"window.BroadcastChannel=undefined;window.addEventListener('storage',e=>e.stopImmediatePropagation(),true);"});
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('profileWarning')?.textContent.includes('nouvelle sauvegarde')");
 await click('journeySolo');await click('chooseProgression');await click('openShop');await until("!document.getElementById('authorityMigrate').hidden");
 await click('authorityMigrate');await until("document.getElementById('authorityMigrationDialog').open");await ev("document.querySelector('#authorityMigrationDialog [value=cancel]').click()");
 await until("document.getElementById('profileTransferStatus').textContent.includes('annulée')");
 assert.equal(await ev('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),legacy);
 assert.equal(await ev("(async()=>!(await indexedDB.databases()).some(x=>x.name==='echiquier-du-neant-profile-authority-v1'))()"),true);
 // Confirming a stale legacy preview must not initialize IDB.
 await click('authorityMigrate');await until("document.getElementById('authorityMigrationDialog').open");
 await ev('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+',"changed-during-preview")');
 await ev("document.querySelector('#authorityMigrationDialog [value=confirm]').click()");
 await until("document.getElementById('profileTransferStatus').textContent.includes('historique a changé')");
 assert.equal(await ev("(async()=>!(await indexedDB.databases()).some(x=>x.name==='echiquier-du-neant-profile-authority-v1'))()"),true);
 assert.equal(await ev('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),'changed-during-preview');
 await ev('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+','+JSON.stringify(legacy)+')');
 await click('authorityMigrate');await until("document.getElementById('authorityMigrationDialog').open");
 const migrationDownloads=path.join(profile,'migration-downloads');await fs.mkdir(migrationDownloads);await cdp('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:migrationDownloads});
 await click('authorityMigrationBackup');const migrationFile=path.join(migrationDownloads,'echiquier-profil-avant-migration.json');
 for(let i=0;i<100;i++){try{await fs.access(migrationFile);break;}catch{await wait(50);}}
 assert.deepEqual(JSON.parse(await fs.readFile(migrationFile,'utf8')).profile,funded);
 await ev("document.querySelector('#authorityMigrationDialog [value=confirm]').click()");
 await until("document.getElementById('profileTransferStatus').textContent.includes('activée')&&document.getElementById('shopBalance').textContent==='"+funded.balance+"'");
 assert.equal(await ev('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),legacy);
 await click('closeShop');assert.equal(await ev("document.getElementById('playTrack').value"),'progression');await select('whiteFrame','valkyr');await select('blackFrame','volt');await click('start');
 await until("!document.getElementById('game').hidden&&document.querySelectorAll('.square').length===64");
 const target=await cdp('Target.createTarget',{url:origin+'/echiquier/'});
 const others=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 other=new WebSocket(others.find(t=>t.id===target.targetId).webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{other.onopen=ok;other.onerror=fail});
 let oid=0;const ops=new Map();other.onmessage=e=>{const m=JSON.parse(e.data);if(ops.has(m.id)){const [ok,fail]=ops.get(m.id);ops.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
 const cdp2=(method,params={})=>new Promise((ok,fail)=>{const n=++oid;ops.set(n,[ok,fail]);other.send(JSON.stringify({id:n,method,params}));});
 const ev2=async expression=>{const r=await cdp2('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until2=async expr=>{for(let i=0;i<100;i++){if(await ev2(expr))return;await wait(50);}throw Error('Second tab timeout: '+expr+' '+JSON.stringify(await ev2("({status:document.getElementById('profileTransferStatus')?.textContent,warning:document.getElementById('profileWarning')?.textContent,shop:document.getElementById('shopBalance')?.textContent})"))+' errors='+JSON.stringify(errors));};
 await cdp2('Page.enable');await cdp2('Runtime.enable');await cdp2('DOM.enable');
 await until2("document.getElementById('profileBalance')?.textContent==='"+funded.balance+"'");
 await ev2("document.getElementById('journeySolo').click();document.getElementById('chooseProgression').click();document.getElementById('openShop').click()");
 const pick=async file=>{const {root}=await cdp2('DOM.getDocument');const {nodeId}=await cdp2('DOM.querySelector',{nodeId:root.nodeId,selector:'#profileImportFile'});await cdp2('DOM.setFileInputFiles',{nodeId,files:[file]});await until2("document.getElementById('profileImportDialog').open");};
 const confirm=()=>ev2("document.querySelector('#profileImportDialog [value=replace]').click()");
 const read="(async()=>{const {openProfileAuthority}=await import('/echiquier/profile-authority.mjs?v=21.0');const a=await openProfileAuthority({migration:'probe'});try{return await a.read()}finally{a.close()}})()";
 const beforeCancel=await ev2(read);
 {const {root}=await cdp2('DOM.getDocument');const {nodeId}=await cdp2('DOM.querySelector',{nodeId:root.nodeId,selector:'#profileImportFile'});await cdp2('DOM.setFileInputFiles',{nodeId,files:[badFile]});}
 await until2("document.getElementById('profileTransferStatus').textContent.includes('invalide')");
 assert.equal((await ev2(read)).revision,beforeCancel.revision);
 await pick(freshFile);await ev2("document.querySelector('#profileImportDialog [value=cancel]').click()");
 await until2("document.getElementById('profileTransferStatus').textContent.includes('annulé')");assert.equal((await ev2(read)).revision,beforeCancel.revision);
 await pick(freshFile);await confirm();await until2("document.getElementById('profileTransferStatus').textContent.includes('importé')");
 await click('abandon');await click('yesAbandon');await until("document.getElementById('rewardText').textContent.includes('Le profil local a changé')");
 assert.equal(await ev("document.getElementById('retryReward').hidden"),true);assert.deepEqual((await ev2(read)).profile,fresh);
 assert.equal(await ev('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),legacy);
 // Reverse: legitimate settlement first, then already-prepared import must refuse.
 await pick(fundedFile);await confirm();await until2("document.getElementById('profileTransferStatus').textContent.includes('importé')&&document.getElementById('shopBalance').textContent==='"+funded.balance+"'");
 await click('restart');assert.equal(await ev("document.getElementById('playTrack').value"),'progression');await until("document.getElementById('whiteFrame').querySelector('[value=valkyr]')");
 await select('whiteFrame','valkyr');await select('blackFrame','volt');await click('start');await until("!document.getElementById('game').hidden");
 await pick(freshFile);await click('abandon');await click('yesAbandon');await until("document.getElementById('rewardText').textContent.includes('+0 Vestiges')");
 await confirm();await until2("document.getElementById('profileTransferStatus').textContent.includes('a changé')");
 const first=await ev2(read);assert.equal(first.profile.ledger.length,funded.ledger.length+1);assert.equal(first.profile.kits.valkyr,1);
 // Ordinary progression: actual eight rounds versus the CPU, +85 and no duplicate on reload.
 // Keep this duel foreground while the second tab is open; Normal CPU is synchronous.
 await cdp('Page.bringToFront');
 await click('restart');assert.equal(await ev("document.getElementById('playTrack').value"),'progression');await until("document.getElementById('whiteFrame').querySelector('[value=valkyr]')");
 await select('whiteFrame','mag');await select('blackFrame','volt');await ev('Math.random=()=>0.143');await click('start');await until("!document.getElementById('game').hidden");
 const square=coord=>ev('document.querySelector('+JSON.stringify('[data-square="'+coord+'"]')+').click()');
 const openings=[['e2','e4'],['g1','f3'],['f1','c4'],['b1','c3'],['d2','d3'],['c1','e3'],['h2','h3'],['a2','a3']];
 for(let i=0;i<8;i++){await until("document.getElementById('boardBanner').hidden&&document.getElementById('status').textContent.startsWith('Blancs')",400);const [from,to]=openings[i];let acted=false;
  if(await ev("document.querySelector('[data-square="+from+"] .piece.w')!==null")){await square(from);if(await ev("document.querySelector('[data-square="+to+"]').classList.contains('target')")){await square(to);acted=true;}}
  if(!acted){for(const from of await ev("[...document.querySelectorAll('.square .piece.w')].map(e=>e.parentElement.dataset.square)")){await square(from);const to=await ev("document.querySelector('.square.target')?.dataset.square||null");if(to){await square(to);acted=true;break;}}}
  assert.ok(acted);await until("document.getElementById('boardBanner').hidden&&document.getElementById('status').textContent.startsWith('Blancs')",400);
 }
 await click('abandon');await click('yesAbandon');await until("document.getElementById('rewardText').textContent.includes('+85 Vestiges')");
 let committed=await ev2(read);assert.equal(committed.profile.balance,first.profile.balance+85);assert.equal(committed.profile.ledger.length,first.profile.ledger.length+1);

 // Purchases and contract renewal in B are also authority CAS operations, not writes to legacy.
 await cdp2('Page.bringToFront');
 await ev2("document.getElementById('closeShop').click();document.getElementById('openShop').click()");
 await until2("document.getElementById('shopBalance').textContent==='"+committed.profile.balance+"'");
 const beforePurchase=committed;await ev2("document.querySelector('[data-purchase=\"mag:2\"]').click()");
 await until2("document.getElementById('shopBalance').textContent==='"+(beforePurchase.profile.balance-60)+"'");
 committed=await ev2(read);assert.equal(committed.profile.kits.mag,2);assert.equal(committed.counter,beforePurchase.counter+1);
 assert.equal(await ev2("document.getElementById('renewContracts').disabled"),false);
 const beforeRenew=committed;await ev2("document.getElementById('renewContracts').click()");
 await until2("document.getElementById('shopNotice').textContent.includes('renouvelés')");
 committed=await ev2(read);assert.equal(committed.profile.contracts.finished.claimed,false);assert.equal(committed.counter,beforeRenew.counter+1);
 assert.equal(await ev2('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),legacy);
 // Native quota abort on import: profile and revision unchanged; no fallback write.
 await pick(freshFile);await ev2("window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('synthetic quota','QuotaExceededError')}");
 await confirm();await until2("document.getElementById('profileTransferStatus').textContent.includes('non confirmée')");
 await ev2("IDBObjectStore.prototype.put=window.originalPut");assert.equal((await ev2(read)).revision,committed.revision);
 // Real export downloads the authoritative version, not localStorage.
 const downloads=path.join(profile,'downloads');await fs.mkdir(downloads);await cdp2('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});
 await ev2("document.getElementById('profileExport').click()");const exported=path.join(downloads,'echiquier-profil-v1.json');
 for(let i=0;i<100;i++){try{await fs.access(exported);break;}catch{await wait(50);}}
 assert.deepEqual(JSON.parse(await fs.readFile(exported,'utf8')).profile,committed.profile);
 await ev2('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+',"legacy-divergent")');
 await ev2("document.getElementById('closeShop').click();document.getElementById('openShop').click()");
 await until2("document.getElementById('authorityLegacyNotice').textContent.includes('ancienne page')");
 assert.equal((await ev2(read)).revision,committed.revision);assert.equal((await ev2(read)).legacyRaw,legacy);
 await ev2("document.getElementById('authorityLegacyOriginal').click()");await ev2("document.getElementById('authorityLegacyCurrent').click()");
 const legacyOriginalFile=path.join(downloads,'echiquier-profil-historique-initial.json'),legacyCurrentFile=path.join(downloads,'echiquier-profil-historique-actuel-brut.txt');
 for(let i=0;i<100;i++){try{await Promise.all([fs.access(legacyOriginalFile),fs.access(legacyCurrentFile)]);break;}catch{await wait(50);}}
 assert.deepEqual(JSON.parse(await fs.readFile(legacyOriginalFile,'utf8')).profile,funded);assert.equal(await fs.readFile(legacyCurrentFile,'utf8'),'legacy-divergent');
 await cdp2('Page.reload',{ignoreCache:true});await until2("document.getElementById('profileBalance')?.textContent==='"+committed.profile.balance+"'");
 assert.equal((await ev2(read)).revision,committed.revision);
 // IDB unavailable: Discovery still starts, progression cannot write LS.
 const unavailableScript=await cdp2('Page.addScriptToEvaluateOnNewDocument',{source:"indexedDB.open=function(){throw new DOMException('disabled','SecurityError')}"});
 await cdp2('Page.reload',{ignoreCache:true});await until2("document.getElementById('profileWarning')?.textContent.includes('indisponible')");
 await ev2("document.getElementById('journeySolo').click();document.getElementById('chooseProgression').click()");
 await until2("document.getElementById('start').disabled");
 await ev2("document.getElementById('journeyBack').click();document.getElementById('chooseDiscovery').click();document.getElementById('start').click()");
 await until2("!document.getElementById('game').hidden");
 assert.equal(await ev2('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),'legacy-divergent');
 // Separate synthetic origin: corrupted legacy is preserved and may be repaired explicitly, no stale corruption notice.
 await cdp2('Page.removeScriptToEvaluateOnNewDocument',unavailableScript);
 repairServer=createServer(server.listeners('request')[0]);await new Promise(r=>repairServer.listen(0,'127.0.0.1',r));
 const repairOrigin='http://127.0.0.1:'+repairServer.address().port;
 await cdp2('Page.navigate',{url:repairOrigin+'/qa-seed'});await until2("document.title==='QA synthetic seed'");
 await ev2('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+',"broken-legacy")');
 await cdp2('Page.navigate',{url:repairOrigin+'/echiquier/'});await until2("document.getElementById('profileWarning')?.textContent.includes('nouvelle sauvegarde')");
 await ev2("document.getElementById('journeySolo').click();document.getElementById('chooseProgression').click();document.getElementById('openShop').click()");await until2("!document.getElementById('authorityMigrate').hidden");
 await ev2("document.getElementById('authorityMigrate').click()");await until2("document.getElementById('authorityMigrationDialog').open");await ev2("document.querySelector('#authorityMigrationDialog [value=confirm]').click()");
 try{await until2("document.getElementById('profileTransferStatus').textContent.includes('activée')&&document.getElementById('shopBalance').textContent==='—'");}catch(e){const diagnostic=await ev2("JSON.stringify({status:document.getElementById('profileTransferStatus').textContent,balance:document.getElementById('shopBalance').textContent,warning:document.getElementById('profileWarning').textContent,notice:document.getElementById('shopNotice').textContent})");throw Error(e.message+' '+diagnostic);}
 const corrupted=await ev2(read);assert.equal(corrupted.profile,null);assert.equal(corrupted.raw,'broken-legacy');
 await ev2("document.getElementById('profileExport').click()");
 const corruptBackup=path.join(downloads,'echiquier-profil-brut.txt');for(let i=0;i<100;i++){try{await fs.access(corruptBackup);break;}catch{await wait(50);}}
 assert.equal(await fs.readFile(corruptBackup,'utf8'),'broken-legacy');
 await pick(fundedFile);await confirm();await until2("document.getElementById('profileTransferStatus').textContent.includes('importé')&&document.getElementById('shopBalance').textContent==='"+funded.balance+"'");
 assert.equal(await ev2("document.getElementById('shopNotice').textContent"),'');assert.deepEqual((await ev2(read)).profile,funded);
 assert.equal(await ev2('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),'broken-legacy');
 // Genuine versionchange closes the running connection; old authority never falls back to localStorage.
 await ev2("(async()=>{const r=indexedDB.open('echiquier-du-neant-profile-authority-v1',2);await new Promise((ok,fail)=>{r.onsuccess=()=>{r.result.close();ok()};r.onerror=fail;r.onblocked=fail});return true})()");
 await ev2("document.getElementById('closeShop').click();document.getElementById('openShop').click()");
 await until2("document.getElementById('shopBalance').textContent==='—'");
 assert.equal(await ev2('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),'broken-legacy');
 assert.deepEqual(errors,[]);
 console.log('PASS A24f candidate UI: explicit migration, two tabs both CAS orders, quota abort, authority export, legacy divergence, reload, unavailable IDB Discovery');
}finally{socket?.close();other?.close();chrome.kill();server.close();repairServer?.close();await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
