import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {connect} from 'node:net';
import {once} from 'node:events';
import {startAccountServer,accountServicePort} from '../server/accounts/account-server.mjs';
import {initializeDeletionJournal} from '../server/accounts/deletion-journal.mjs';
test('standalone account origin serves only opt-in local game assets and protected API',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'edn-024-entry-'));let app;t.after(async()=>{await app?.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));await rm(dir,{recursive:true,force:true});});
 initializeDeletionJournal(join(dir,'deletions.sqlite'));app=await startAccountServer({deletionJournalPath:join(dir,'deletions.sqlite'),dbPath:join(dir,'accounts.sqlite'),port:0,allowInsecureLoopback:true,serveGame:true});
 let r=await fetch(app.url+'/echiquier/');assert.equal(r.status,200);assert.match(await r.text(),/Échiquier du Néant/i);
 r=await fetch(app.url+'/echiquier/privacy.html');assert.equal(r.status,200);assert.match(await r.text(),/Notice de confidentialité/);
 r=await fetch(app.url+'/echiquier/api/auth/session');assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal((await r.json()).account,null);
 r=await fetch(app.url+'/echiquier/api/progression');assert.equal(r.status,401);assert.equal(r.headers.get('cache-control'),'no-store');
 r=await fetch(app.url+'/echiquier/api/export');assert.equal(r.status,401);assert.equal(r.headers.get('cache-control'),'no-store');
 r=await fetch(app.url+'/echiquier/api/unknown');assert.equal(r.status,404);assert.equal(r.headers.get('cache-control'),'no-store');
 r=await fetch(app.url+'/server/accounts/auth.mjs');assert.equal(r.status,404);
 r=await fetch(app.url+'/echiquier/%2e%2e%2fserver/accounts/auth.mjs');assert.equal(r.status,404);
 const target=join(dir,'snapshot.sqlite');await app.backup(target);const copy=new DatabaseSync(target,{readOnly:true});try{assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.ok(copy.prepare("SELECT name FROM sqlite_master WHERE name='auth_accounts'").get());}finally{copy.close();}
});
test('production-like mode denies static assets and insecure origin',async t=>{
 await assert.rejects(startAccountServer({dbPath:':memory:',port:0}),/origin|persist/i);
 await assert.rejects(startAccountServer({origin:'http://example.test',dbPath:'uncreated.sqlite',port:0}),/HTTPS|origin/i);
 await assert.rejects(startAccountServer({origin:'https://example.test',dbPath:':memory:',port:0}),/persist/i);
 await assert.rejects(startAccountServer({origin:'https://example.test',dbPath:':memory:',allowInsecureLoopback:true,port:0}),/HTTPS|origin/i);
});
test('production-like standalone service requires an authenticated proxy and separates verified IP budgets',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'edn-024-proxy-'));let app;t.after(async()=>{await app?.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));await rm(dir,{recursive:true,force:true});});
 const origin='https://game.example.invalid',proxyToken='X'.repeat(43);initializeDeletionJournal(join(dir,'deletions.sqlite'));app=await startAccountServer({deletionJournalPath:join(dir,'deletions.sqlite'),dbPath:join(dir,'accounts.sqlite'),origin,port:0,proxyToken,authOptions:{admissions:true,maxRequestsPerMinute:1,maxGlobalRequestsPerMinute:8,maxReadsPerMinute:1,maxGlobalReadsPerMinute:4}});const url=app.url.replace('localhost','127.0.0.1');
 const post=(ip,token=proxyToken)=>fetch(url+'/echiquier/api/auth/register/options',{method:'POST',headers:{origin,'content-type':'application/json','x-echiquier-csrf':'1','x-account-proxy-token':token,'x-account-client-ip':ip},body:JSON.stringify({pseudo:'Proxy QA'})});
 assert.equal((await fetch(url+'/echiquier/api/auth/session')).status,403);
 assert.equal((await post('192.0.2.1','Y'.repeat(43))).status,403);
 assert.equal((await post('invalid')).status,403);
 assert.equal((await post('2001:db8:1:2::1')).status,200);
 assert.equal((await post('2001:0db8:0001:0002::4')).status,429);
 assert.equal((await post('192.0.2.2')).status,200);
 const get=(ip,extra={})=>fetch(url+'/echiquier/api/auth/session',{headers:{'x-account-proxy-token':proxyToken,'x-account-client-ip':ip,...extra}});
 assert.equal((await get('2001:db8:1:2::1')).status,200);
 assert.equal((await get('2001:db8:1:2::9',{'x-forwarded-for':'192.0.2.8'})).status,429);
 assert.equal((await get('192.0.2.2')).status,200);
 assert.equal((await get('192.0.2.3',Object.fromEntries(Array.from({length:65},(_,i)=>['x-test-'+i,'x'])))).status,431);
});

test('proxied production defaults to paused registration without disabling login options',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'edn-024-pause-'));let app;t.after(async()=>{await app?.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));await rm(dir,{recursive:true,force:true});});
 const origin='https://game.example.invalid',proxyToken='X'.repeat(43);initializeDeletionJournal(join(dir,'deletions.sqlite'));app=await startAccountServer({deletionJournalPath:join(dir,'deletions.sqlite'),dbPath:join(dir,'accounts.sqlite'),origin,proxyToken});
 const url=app.url.replace('localhost','127.0.0.1')+'/echiquier/api/auth';
 const post=(route,body)=>fetch(url+route,{method:'POST',headers:{origin,'content-type':'application/json','x-echiquier-csrf':'1','x-account-proxy-token':proxyToken,'x-account-client-ip':'192.0.2.1'},body:JSON.stringify(body)});
 const refused=await post('/register/options',{pseudo:'Paused'});assert.equal(refused.status,503);assert.equal((await refused.json()).error,'ADMISSIONS_PAUSED');
 assert.equal((await post('/login/options',{})).status,200);
});

test('connection ceiling drops excess sockets without allocating another request',async t=>{
 let app,first,second;t.after(async()=>{first?.destroy();second?.destroy();await app?.close();});
 app=await startAccountServer({dbPath:':memory:',allowInsecureLoopback:true,maxConnections:1});
 const port=Number(new URL(app.url).port);first=connect(port,'127.0.0.1');await once(first,'connect');
 second=connect(port,'127.0.0.1');const closed=new Promise(resolve=>{second.once('close',resolve);second.on('error',()=>{});});await once(second,'connect');
 const timeout=setTimeout(()=>second.destroy(Error('connection ceiling timeout')),2000);try{const hadError=(await closed);assert.ok(!hadError,'excess socket must close promptly');}finally{clearTimeout(timeout);}
});
test('combined development preview links four-player journey to a separate loopback arbiter only',async t=>{
 const fourPreviewUrl='http://127.0.0.1:18821/echiquier/four/';const app=await startAccountServer({dbPath:':memory:',allowInsecureLoopback:true,serveGame:true,fourPreviewUrl});t.after(()=>app.close());
 const r=await fetch(app.url+'/echiquier/');assert.equal(r.status,200);assert.match(await r.text(),/id="openFourConclave"[^>]+href="http:\/\/127\.0\.0\.1:18821\/echiquier\/four\/"/);
 for(const bad of ['https://evil.invalid/echiquier/four/','http://127.0.0.1:18821/echiquier/four/?a','http://127.0.0.1/echiquier/four/'])await assert.rejects(startAccountServer({dbPath:':memory:',allowInsecureLoopback:true,serveGame:true,fourPreviewUrl:bad}),/four-player preview/i);
});

test('account CLI production defaults to fixed VPC port and rejects legacy/conflicting ports',()=>{
 assert.equal(accountServicePort(false,undefined),8792);assert.equal(accountServicePort(false,'8792'),8792);
 for(const port of ['8790','8791','0','65536','bad','8792.1'])assert.throws(()=>accountServicePort(false,port),/8792/);
 assert.equal(accountServicePort(true,'18820'),18820);assert.equal(accountServicePort(true,undefined),8792);assert.equal(accountServicePort(true,'0'),0);
});
