import test from 'node:test';
import assert from 'node:assert/strict';
import {startAccountServer} from '../server/accounts/account-server.mjs';
import {initializeDeletionJournal} from '../server/accounts/deletion-journal.mjs';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('identity export shares progression per-account and global budget, with public-only profile data',async()=>{
 const d=await mkdtemp(join(tmpdir(),'audit-export-')),dbPath=join(d,'accounts.db');
 let clock=Date.now();
 const deletionJournalPath=dbPath+'.deletions';initializeDeletionJournal(deletionJournalPath);
 const app=await startAccountServer({dbPath,deletionJournalPath,allowInsecureLoopback:true,progressionOptions:{now:()=>clock,maxRequestsPerMinute:1,maxGlobalRequestsPerMinute:1}});
 const db=new DatabaseSync(dbPath);
 function account(){
  const a=randomUUID(),t=randomBytes(32).toString('base64url'),now=Date.now();
  db.prepare('INSERT INTO auth_accounts(accountId,pseudo,createdAt) VALUES(?,?,?)').run(a,'TestFixture',now);
  db.prepare('INSERT INTO auth_sessions(tokenHash,sessionId,accountId,scope,createdAt,expires) VALUES(?,?,?,?,?,?)').run(createHash('sha256').update(t).digest('hex'),randomUUID(),a,'normal',now,now+600000);
  return {a,headers:{'x-echiquier-account':a,cookie:'__Host-echiquier-session='+t}};
 }
 const {a,headers}=account(),other=account(),url=app.url+'/echiquier/api';
 try{
  const get=(route,h=headers)=>fetch(url+route,{headers:h});
  assert.equal((await get('/progression')).status,200);
  assert.equal((await get('/progression')).status,429);
  assert.equal((await get('/export')).status,429);
  assert.equal((await get('/export',other.headers)).status,429);
  clock+=60000;
  const r=await get('/export');assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');
  const x=await r.json();assert.deepEqual(Object.keys(x).sort(),['account','match','profile']);assert.deepEqual(Object.keys(x.account).sort(),['accountId','createdAt','pseudo']);
  assert.equal(x.account.accountId,a);assert.equal(x.profile.balance,0);
  assert.doesNotMatch(JSON.stringify(x),/tokenHash|sessionId|credentialId|publicKey|recoveryCode|rngSeed/);
  assert.equal((await get('/progression')).status,429);
  assert.equal((await get('/progression',other.headers)).status,429);
  assert.equal((await get('/export',{})).status,401);
 }finally{db.close();await app.close();await rm(d,{recursive:true});}
});
