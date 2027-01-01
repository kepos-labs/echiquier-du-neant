import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,rm,copyFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {startAccountServer} from '../server/accounts/account-server.mjs';
import {initializeDeletionJournal,openDeletionJournal,backupOffline,restoreOffline,BACKUP_RETENTION_MS} from '../server/accounts/deletion-journal.mjs';

const digest=t=>createHash('sha256').update(t).digest('hex');
async function fixture(t){const dir=await mkdtemp(join(tmpdir(),'edn-delete-'));let app=null;
 t.after(async()=>{await app?.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));await rm(dir,{recursive:true,force:true});});
 const dbPath=join(dir,'accounts.sqlite'),deletionJournalPath=join(dir,'deletions.sqlite');initializeDeletionJournal(deletionJournalPath);
 async function start(extra={}){app=await startAccountServer({dbPath,deletionJournalPath,allowInsecureLoopback:true,...extra});return app;}
 async function close(){await app?.close();app=null;}
 return {dir,dbPath,deletionJournalPath,start,close};}
function seed(file){const db=new DatabaseSync(file);try{const id=randomUUID(),token=randomBytes(32).toString('base64url'),now=Date.now();
 db.prepare('INSERT INTO auth_accounts(accountId,pseudo,createdAt) VALUES(?,?,?)').run(id,'Synthetic Fixture',now);
 db.prepare('INSERT INTO auth_sessions(tokenHash,sessionId,accountId,scope,createdAt,expires,reauthenticatedAt) VALUES(?,?,?,?,?,?,?)').run(digest(token),randomUUID(),id,'normal',now,now+600000,now);
 db.prepare('INSERT INTO auth_recovery(codeHash,accountId) VALUES(?,?)').run(digest(randomUUID()),id);
 db.prepare('INSERT INTO auth_challenges(challengeId,browserHash,purpose,accountId,challenge,expires) VALUES(?,?,?,?,?,?)').run(randomUUID(),digest(randomUUID()),'login',id,'synthetic',now+300000);
 db.prepare('INSERT INTO prog_profiles(accountId,revision,body) VALUES(?,?,?)').run(id,0,'{}');return {id,cookie:'__Host-echiquier-session='+token};}finally{db.close();}}
function query(file,sql,...params){const db=new DatabaseSync(file,{readOnly:true});try{return db.prepare(sql).all(...params);}finally{db.close();}}
function exec(file,sql){const db=new DatabaseSync(file);try{db.exec(sql);}finally{db.close();}}
function remove(app,a){return fetch(app.url+'/echiquier/api/auth/delete-account',{method:'POST',headers:{origin:app.origin,'x-echiquier-csrf':'1','x-echiquier-account':a.id,cookie:a.cookie,'content-type':'application/json'},body:JSON.stringify({confirmation:'SUPPRIMER'})});}
const absent=(dbPath,id)=>{for(const table of ['auth_accounts','auth_sessions','auth_recovery','auth_challenges','prog_profiles'])assert.equal(query(dbPath,`SELECT count(*) AS n FROM ${table} WHERE accountId=?`,id)[0].n,0,table);};

test('successful deletion writes minimal durable independent journal; restoring old backup never resurrects account',async t=>{
 const f=await fixture(t);let app=await f.start(),a=seed(f.dbPath),b=seed(f.dbPath);const snapshot=join(f.dir,'before.sqlite');await app.backup(snapshot);
 assert.equal(query(snapshot,'SELECT count(*) n FROM auth_accounts WHERE accountId=?',a.id)[0].n,1);
 assert.equal((await remove(app,a)).status,200);absent(f.dbPath,a.id);
 const marks=query(f.deletionJournalPath,'SELECT * FROM tombstones');assert.deepEqual(Object.keys(marks[0]).sort(),['accountId','deletedAt']);assert.equal(marks[0].accountId,a.id);assert.ok(Date.now()-marks[0].deletedAt<10000);
 await f.close();const restored=join(f.dir,'restore.sqlite');await copyFile(snapshot,restored);
 await assert.rejects(f.start({dbPath:restored}),/Explicit restore flag/);
 app=await f.start({dbPath:restored,restoreBackup:true});assert.equal((await fetch(app.url+'/health')).status,200);absent(restored,a.id);
 assert.equal(query(restored,'SELECT count(*) n FROM auth_accounts WHERE accountId=?',b.id)[0].n,1);assert.equal(query(restored,'SELECT count(*) n FROM auth_sessions')[0].n,0);
 const stale=await fetch(app.url+'/echiquier/api/auth/session',{headers:{cookie:a.cookie}});assert.equal((await stale.json()).account,null);
 await f.close();app=await f.start({dbPath:restored});absent(restored,a.id);
});

test('interruption after durable tombstone and before account cascade fails closed; startup reconciles',async t=>{
 const f=await fixture(t);let app=await f.start(),a=seed(f.dbPath);exec(f.dbPath,"CREATE TRIGGER test_interrupt BEFORE DELETE ON auth_accounts BEGIN SELECT RAISE(ABORT,'interrupted'); END;");
 assert.equal((await remove(app,a)).status,500);assert.equal(query(f.deletionJournalPath,'SELECT accountId FROM tombstones')[0].accountId,a.id);
 assert.equal(query(f.dbPath,'SELECT count(*) n FROM auth_accounts WHERE accountId=?',a.id)[0].n,1,'main deletion rolled back');assert.equal((await fetch(app.url+'/health')).status,503,'no private traffic after ambiguous state');
 await f.close();await assert.rejects(f.start(),/interrupted/);exec(f.dbPath,'DROP TRIGGER test_interrupt;');app=await f.start();absent(f.dbPath,a.id);assert.equal((await fetch(app.url+'/health')).status,200);
});

test('failing journal commit cannot delete account or claim success',async t=>{
 const f=await fixture(t);let app=await f.start(),a=seed(f.dbPath);exec(f.deletionJournalPath,"CREATE TRIGGER test_failed_record BEFORE INSERT ON tombstones BEGIN SELECT RAISE(ABORT,'journal broken'); END;");
 assert.equal((await remove(app,a)).status,500);assert.equal(query(f.deletionJournalPath,'SELECT count(*) n FROM tombstones')[0].n,0);assert.equal(query(f.dbPath,'SELECT count(*) n FROM auth_accounts WHERE accountId=?',a.id)[0].n,1);assert.equal((await fetch(app.url+'/health')).status,503);
 await f.close();exec(f.deletionJournalPath,'DROP TRIGGER test_failed_record;');app=await f.start();assert.equal(query(f.dbPath,'SELECT count(*) n FROM auth_accounts WHERE accountId=?',a.id)[0].n,1);
});

test('expired, missing, unmarked and wrong-journal restoration fail closed; retention watermark survives clock rollback',async t=>{
 const f=await fixture(t);let app=await f.start();const a=seed(f.dbPath),snapshot=join(f.dir,'snapshot.sqlite');await app.backup(snapshot);await f.close();
 const other=join(f.dir,'other.sqlite');initializeDeletionJournal(other);await assert.rejects(f.start({deletionJournalPath:other}),/Wrong deletion journal/);await assert.rejects(f.start({deletionJournalPath:join(f.dir,'missing.sqlite')}));
 assert.throws(()=>initializeDeletionJournal(f.deletionJournalPath),/EEXIST/);await assert.rejects(f.start({deletionJournalPath:f.dbPath}),/separate/);
 await assert.rejects(startAccountServer({dbPath:join(f.dir,'new-production.sqlite'),origin:'https://test.example.invalid',proxyToken:'x'.repeat(43)}),/deletion journal/);
 await assert.rejects(f.start({restoreBackup:true}),/validated dated account backup/);
 const old=join(f.dir,'expired.sqlite');await copyFile(snapshot,old);exec(old,`UPDATE account_backup_meta SET capturedAt=${Date.now()-BACKUP_RETENTION_MS-10000}`);await assert.rejects(f.start({dbPath:old,restoreBackup:true}),/expired/);
 const wrong=join(f.dir,'wrong.sqlite');await copyFile(snapshot,wrong);await assert.rejects(f.start({dbPath:wrong,restoreBackup:true,deletionJournalPath:other}),/wrong deletion journal/);
 // Advance the pruning clock 8 days, then roll wall time back: the watermark
 // prohibits restoring a backup which could have depended on the pruned UUID.
 let now=Date.now();const j=openDeletionJournal(f.deletionJournalPath,{accountPath:f.dbPath,now:()=>now});try{j.record(a.id);now+=8*86400000;j.prune();assert.equal(query(f.deletionJournalPath,'SELECT count(*) n FROM tombstones')[0].n,0);now-=8*86400000;const copy=new DatabaseSync(snapshot);try{copy.exec('PRAGMA foreign_keys=ON');assert.throws(()=>j.reconcile(copy,{restore:true}),/clock|expired/);}finally{copy.close();}}finally{j.close();}
});

test('offline backup and restore CLI primitives never overwrite live path and activate reconciled new file',async t=>{
 const f=await fixture(t);let app=await f.start(),a=seed(f.dbPath);await f.close();const snap=join(f.dir,'offline.sqlite');await backupOffline(f.deletionJournalPath,f.dbPath,snap);
 app=await f.start();assert.equal((await remove(app,a)).status,200);await f.close();const restored=join(f.dir,'restored-offline.sqlite');
 assert.throws(()=>restoreOffline(f.deletionJournalPath,f.dbPath,restored),/validated dated/);assert.throws(()=>restoreOffline(f.deletionJournalPath,snap,f.dbPath),/EEXIST/);restoreOffline(f.deletionJournalPath,snap,restored);absent(restored,a.id);
 assert.equal(query(snap,'SELECT count(*) n FROM auth_accounts WHERE accountId=?',a.id)[0].n,1,'original snapshot untouched');
 app=await f.start({dbPath:restored});assert.equal((await fetch(app.url+'/health')).status,200);absent(restored,a.id);
});
