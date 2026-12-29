import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
import {freshProfile,settleMatch,beginMatch,purchase,PROFILE_KEY} from '../public/echiquier/progression.mjs';
import {newGame} from '../public/echiquier/engine.mjs?v=20.0';
import {exportProfile} from '../public/echiquier/profile-transfer.mjs';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});let socket,other;
try{
 let port;for(let i=0;i<80;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}
 if(!port)throw Error('CDP not ready');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});let id=0,pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr)}
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
 const select=(id,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(id)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');


 const fresh=freshProfile(),date='2026-12-28';
 let funded=fresh;
 for(let i=0;i<3;i++){const g=newGame('mag','volt','7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',{kitLevels:{w:1,b:1}});funded=settleMatch(funded,beginMatch(funded,'mag',{id:'fixture-'+i}),g,'finished',date);}
 const legacy=JSON.stringify(funded,null,2),file=exportProfile({getItem:()=>JSON.stringify(fresh)}),name='qa-profile-authority';
 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");
 await ev('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+','+JSON.stringify(legacy)+')');
 const target=await cdp('Target.createTarget',{url:origin+'/echiquier/'});
 const others=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 other=new WebSocket(others.find(t=>t.id===target.targetId).webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{other.onopen=ok;other.onerror=fail});
 let oid=0;const ops=new Map();other.onmessage=e=>{const m=JSON.parse(e.data);if(ops.has(m.id)){const [ok,fail]=ops.get(m.id);ops.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
 const cdp2=(method,params={})=>new Promise((ok,fail)=>{const n=++oid;ops.set(n,[ok,fail]);other.send(JSON.stringify({id:n,method,params}));});
 const ev2=async expression=>{const r=await cdp2('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 const until2=async expr=>{for(let i=0;i<100;i++){if(await ev2(expr))return;await wait(50);}throw Error('Second tab timeout: '+expr);};
 await cdp2('Page.enable');await cdp2('Runtime.enable');await until2("document.getElementById('previewW')?.textContent.includes('Attraction')");
 const init="(async()=>{const {openProfileAuthority}=await import('/echiquier/profile-authority.mjs');window.openAuthority=openProfileAuthority;window.authority=await openProfileAuthority({name:"+JSON.stringify(name)+"});window.rules=await import('/echiquier/progression.mjs?v=20.0');return authority.read()})()";
 const [a,b]=await Promise.all([ev(init),ev2(init)]);
 assert.equal(a.raw,legacy);assert.equal(b.raw,legacy);assert.equal(a.revision,b.revision);assert.equal(a.counter,0);assert.deepEqual(a.profile,funded);assert.equal(a.legacyRaw,legacy);
 const rev=JSON.stringify(a.revision);
 // A commits ordinary purchase, B's validated preview is now stale even if its legacy cache is unchanged.
 await ev2("(async()=>{window.preview=await authority.prepareImport("+JSON.stringify(file)+");return true})()");
 const bought=await ev("authority.transact("+rev+",p=>rules.purchase(p,'mag',2,'2026-12-28'))");
 assert.equal(bought.counter,1);assert.equal(bought.profile.kits.mag,2);
 assert.equal(await ev2("(async()=>{try{await authority.commitImport(preview);return 'BAD'}catch(e){return e.code}})()"),'PROFILE_CHANGED');
 const readB=await ev2("authority.read()");assert.deepEqual(readB.profile,bought.profile);assert.equal(readB.revision,bought.revision);
 // Reverse: import commits, stale transaction must not run its callback.
 await ev2("(async()=>{window.preview=await authority.prepareImport("+JSON.stringify(file)+");return true})()");
 const imported=await ev2("authority.commitImport(preview)");assert.deepEqual(imported.profile,fresh);assert.equal(imported.counter,2);
 assert.equal(await ev("(async()=>{window.called=false;try{await authority.transact("+JSON.stringify(bought.revision)+",p=>{window.called=true;return p});return 'BAD'}catch(e){return e.code}})()"),'PROFILE_CHANGED');
 assert.equal(await ev("window.called"),false);
 // ABA: identical document import increments revision and invalidates old snapshot.
 await ev2("(async()=>{window.preview=await authority.prepareImport("+JSON.stringify(file)+");return true})()");
 const same=await ev2("authority.commitImport(preview)");assert.equal(same.counter,3);assert.equal(same.raw,imported.raw);assert.notEqual(same.revision,imported.revision);
 assert.equal(await ev("(async()=>{try{await authority.transact("+JSON.stringify(imported.revision)+",p=>p);return 'BAD'}catch(e){return e.code}})()"),'PROFILE_CHANGED');
 // Concurrent valid imports with same expected revision: one commit, one rejection.
 await ev("(async()=>{window.preview=await authority.prepareImport("+JSON.stringify(file)+");return true})()");await ev2("(async()=>{window.preview=await authority.prepareImport("+JSON.stringify(file)+");return true})()");
 const race="(async()=>{try{return {ok:true,value:await authority.commitImport(preview)}}catch(e){return {ok:false,code:e.code}}})()";
 const pair=await Promise.all([ev(race),ev2(race)]);assert.equal(pair.filter(x=>x.ok).length,1);assert.equal(pair.find(x=>!x.ok).code,'PROFILE_CHANGED');
 const current=await ev("authority.read()");assert.equal(current.counter,4);assert.deepEqual(current.profile,fresh);
 // Real abort after scheduling put: no success or state change.
 const abort=await ev("(async()=>{const orig=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...a){const req=orig.apply(this,a);this.transaction.abort();return req};try{await authority.transact("+JSON.stringify(current.revision)+",p=>({...p,balance:p.balance}));return 'BAD'}catch(e){return e.code}finally{IDBObjectStore.prototype.put=orig}})()");
 assert.equal(abort,'PROFILE_STORAGE');assert.equal((await ev2("authority.read()")).revision,current.revision);
 // Native synchronous quota and asynchronous request errors must share the public storage code.
 const quota=await ev("(async()=>{const orig=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('quota native','QuotaExceededError')};try{await authority.transact("+JSON.stringify(current.revision)+",p=>({...p,balance:p.balance}));return 'BAD'}catch(e){return {code:e.code,message:e.message}}finally{IDBObjectStore.prototype.put=orig}})()");
 assert.equal(quota.code,'PROFILE_STORAGE');assert.ok(!quota.message.includes('quota native'));
 assert.equal((await ev2("authority.read()")).revision,current.revision);
 const nativeAsync=await ev("(async()=>{const orig=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){return this.add(...args)};try{await authority.transact("+JSON.stringify(current.revision)+",p=>({...p,balance:p.balance}));return 'BAD'}catch(e){return e.code}finally{IDBObjectStore.prototype.put=orig}})()");
 assert.equal(nativeAsync,'PROFILE_STORAGE');assert.equal((await ev2("authority.read()")).revision,current.revision);
 const domain=await ev("(async()=>{try{await authority.transact("+JSON.stringify(current.revision)+",p=>rules.purchase(p,'mag',2));return 'BAD'}catch(e){return e.message}})()");
 assert.match(domain,/Vestiges insuffisants/);assert.equal((await ev2("authority.read()")).revision,current.revision);
 // Legacy unchanged by IDB, divergence is explicitly observable, never auto-imported.
 assert.equal(await ev('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),legacy);
 await ev2('localStorage.setItem('+JSON.stringify(PROFILE_KEY)+',"broken-json")');
 const divergent=await ev2("authority.read()");assert.equal(divergent.legacyChanged,true);assert.equal(divergent.legacyRaw,legacy);assert.equal(divergent.revision,current.revision);assert.deepEqual(divergent.profile,fresh);
 // Corrupted origin legacy snapshot retained exactly, valid replacement permitted via explicit CAS.
 const broken=await ev2("(async()=>{window.broken=await openAuthority({name:'qa-broken'});return broken.read()})()");assert.equal(broken.raw,'broken-json');assert.equal(broken.profile,null);assert.ok(broken.error);
 await ev2("(async()=>{window.brokenPreview=await broken.prepareImport("+JSON.stringify(file)+");return true})()");const repaired=await ev2("broken.commitImport(brokenPreview)");assert.deepEqual(repaired.profile,fresh);assert.equal(repaired.legacyRaw,'broken-json');assert.equal(await ev2('localStorage.getItem('+JSON.stringify(PROFILE_KEY)+')'),'broken-json');
 // Reload/reopen does not re-migrate divergent legacy.
 await ev("authority.close();true");const reopened=await ev("(async()=>{window.authority=await openAuthority({name:"+JSON.stringify(name)+"});return authority.read()})()");
 assert.equal(reopened.revision,current.revision);assert.deepEqual(reopened.profile,fresh);
 assert.equal(JSON.parse(await ev("authority.exportProfile()")).profile.balance,0);
 // Actual settlement uses the authoritative revision and native transaction; idempotent retry is read-only recovery.
 const legit=await ev("(async()=>{const snap=await authority.read();const engine=await import('/echiquier/engine.mjs?v=20.0');window.match=rules.beginMatch(snap.profile,'mag',{id:'authority-win'});window.matchRevision=snap.revision;window.mate=engine.newGame('mag','volt','7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',{kitLevels:{w:1,b:1}});return authority.transact(snap.revision,p=>rules.settleMatch(p,match,mate,'finished','2026-12-28'))})()");
 assert.equal(legit.profile.balance,180);assert.equal(legit.profile.ledger.length,1);
 assert.equal(await ev("(async()=>{try{await authority.transact(matchRevision,p=>rules.settleMatch(p,match,mate,'finished','2026-12-28'));return 'BAD'}catch(e){return e.code}})()"),'PROFILE_CHANGED');
 const committed=await ev2("authority.read()");assert.equal(committed.profile.ledger.length,1);assert.equal(committed.revision,legit.revision);
 await ev2("(async()=>{window.opaque=await authority.prepareImport("+JSON.stringify(file)+");return true})()");
 assert.equal(await ev2("Object.isFrozen(opaque)&&Object.isFrozen(opaque.profile.kits)"),true);
 assert.equal(await ev2("(async()=>{try{await authority.commitImport({...opaque});return 'BAD'}catch(e){return e.code}})()"),'PROFILE_CHANGED');
 assert.equal((await ev("authority.read()")).revision,legit.revision);
 // Initial migration abort with inaccessible legacy; retry fresh IDB creation succeeds.
 const denied=await ev("(async()=>{try{await openAuthority({name:'qa-denied',legacyStorage:{getItem(){throw Error('denied')}}});return 'BAD'}catch(e){return e.code}})()");
 assert.equal(denied,'PROFILE_STORAGE');
 const recovered=await ev("(async()=>{window.recovered=await openAuthority({name:'qa-denied',legacyStorage:{getItem(){return null}}});return recovered.read()})()");
 assert.deepEqual(recovered.profile,fresh);assert.equal(recovered.counter,0);
 // Abort the actual schema+record creation after add is scheduled, then retry migration.
 const migrationAbort=await ev("(async()=>{const orig=IDBObjectStore.prototype.add;IDBObjectStore.prototype.add=function(...a){const req=orig.apply(this,a);this.transaction.abort();return req};try{await openAuthority({name:'qa-migration-abort',legacyStorage:{getItem(){return 'old-raw'}}});return 'BAD'}catch(e){return e.code}finally{IDBObjectStore.prototype.add=orig}})()");
 assert.equal(migrationAbort,'PROFILE_STORAGE');
 const afterMigrationAbort=await ev("(async()=>{window.migratedRetry=await openAuthority({name:'qa-migration-abort',legacyStorage:{getItem(){return null}}});return migratedRetry.read()})()");
 assert.equal(afterMigrationAbort.raw,null);assert.equal(afterMigrationAbort.legacyRaw,null);assert.equal(afterMigrationAbort.counter,0);
 await ev("migratedRetry.close();true");
 // Product migration probe must not create a record with a nonempty legacy without consent.
 const probe=await ev("(async()=>{try{await openAuthority({name:'qa-migration-consent',migration:'probe',legacyStorage:{getItem(){return 'legacy-a'}}});return 'BAD'}catch(e){return e.code}})()");
 assert.equal(probe,'PROFILE_MIGRATION_REQUIRED');
 const staleConsent=await ev("(async()=>{try{await openAuthority({name:'qa-migration-consent',migration:'confirm',expectedLegacyRaw:'legacy-a',legacyStorage:{getItem(){return 'legacy-b'}}});return 'BAD'}catch(e){return e.code}})()");
 assert.equal(staleConsent,'PROFILE_LEGACY_CHANGED');
 const confirmed=await ev("(async()=>{window.consented=await openAuthority({name:'qa-migration-consent',migration:'confirm',expectedLegacyRaw:'legacy-b',legacyStorage:{getItem(){return 'legacy-b'}}});return consented.read()})()");
 assert.equal(confirmed.raw,'legacy-b');assert.equal(confirmed.counter,0);await ev("consented.close();true");
 const freshProbe=await ev("(async()=>{window.probed=await openAuthority({name:'qa-migration-fresh',migration:'probe',legacyStorage:{getItem(){return null}}});return probed.read()})()");
 assert.deepEqual(freshProbe.profile,fresh);await ev("probed.close();true");
 // A damaged existing DB must not silently fall back to legacy; an entire recreated DB has a new epoch.
 const doomed=await ev("(async()=>{window.doomed=await openAuthority({name:'qa-missing',legacyStorage:{getItem(){return null}}});return doomed.read()})()");
 await ev("(async()=>{doomed.close();const db=await new Promise((ok,fail)=>{const r=indexedDB.open('qa-missing');r.onsuccess=()=>ok(r.result);r.onerror=fail});await new Promise((ok,fail)=>{const tx=db.transaction('profile','readwrite');tx.objectStore('profile').delete('current');tx.oncomplete=ok;tx.onabort=fail});db.close();return true})()");
 assert.equal(await ev("(async()=>{try{await openAuthority({name:'qa-missing',legacyStorage:{getItem(){return null}}});return 'BAD'}catch(e){return e.code}})()"),'PROFILE_STORAGE');
 await ev("(async()=>{await new Promise((ok,fail)=>{const req=indexedDB.deleteDatabase('qa-missing');req.onsuccess=ok;req.onerror=fail;req.onblocked=fail});return true})()");
 const reborn=await ev("(async()=>{window.reborn=await openAuthority({name:'qa-missing',legacyStorage:{getItem(){return null}}});return reborn.read()})()");
 assert.equal(reborn.counter,0);assert.notEqual(reborn.revision,doomed.revision);
 assert.equal(await ev("(async()=>{try{await reborn.transact("+JSON.stringify(doomed.revision)+",p=>p);return 'BAD'}catch(e){return e.code}})()"),'PROFILE_CHANGED');
 const rejectedAsync=await ev("(async()=>{try{await reborn.transact("+JSON.stringify(reborn.revision)+",async()=>{throw Error('async callback')});return 'BAD'}catch(e){return e.code}})()");
 assert.equal(rejectedAsync,'PROFILE_STORAGE');assert.equal((await ev("reborn.read()")).revision,reborn.revision);
 await ev("authority.close();recovered.close();reborn.close();true");await ev2("authority.close();broken.close();true");
 assert.deepEqual(errors,[]);
 console.log('PASS A24a real IndexedDB two tabs, exact migration, CAS both directions, ABA, concurrent commits, abort, legacy preservation, corruption repair, reopen and failed migration recovery');
}finally{socket?.close();other?.close();chrome.kill();server.close();await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
