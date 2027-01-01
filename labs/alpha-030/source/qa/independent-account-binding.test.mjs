import test from 'node:test';
import assert from 'node:assert/strict';
import {startAccountServer} from '../server/accounts/account-server.mjs';
import {initializeDeletionJournal} from '../server/accounts/deletion-journal.mjs';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('stale tab across account switch cannot read or modify the new cookie account',async()=>{
 const d=await mkdtemp(join(tmpdir(),'audit-cross-account-')),dbPath=join(d,'accounts.db');
 const deletionJournalPath=dbPath+'.deletions';initializeDeletionJournal(deletionJournalPath);
 const app=await startAccountServer({dbPath,deletionJournalPath,allowInsecureLoopback:true,authOptions:{maxRequestsPerMinute:100}});
 const db=new DatabaseSync(dbPath),url=app.url+'/echiquier/api';
 function account(){
  const id=randomUUID(),token=randomBytes(32).toString('base64url'),now=Date.now();
  db.prepare('INSERT INTO auth_accounts(accountId,pseudo,createdAt) VALUES(?,?,?)').run(id,'Fixture',now);
  db.prepare('INSERT INTO auth_sessions(tokenHash,sessionId,accountId,scope,createdAt,expires,reauthenticatedAt) VALUES(?,?,?,?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),randomUUID(),id,'normal',now,now+600000,now);
  return {id,cookie:'__Host-echiquier-session='+token};
 }
 const a=account(),b=account();
 const start={actionId:randomUUID(),frame:'mag',opponent:'volt'};
 const call=async(route,body,{cookie=b.cookie,expected=a.id}={})=>{
  const headers={...(cookie?{cookie}:{}),...(expected?{'x-echiquier-account':expected}:{}),...(body===undefined?{}:{origin:app.origin,'x-echiquier-csrf':'1','content-type':'application/json'})};
  const r=await fetch(url+route,{method:body===undefined?'GET':'POST',headers,...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,body:await r.json()};
 };
 try{
  assert.equal((await call('/auth/session')).body.account.accountId,b.id);
  for(const [route,body] of [['/progression',undefined],['/progression/start',start],['/export',undefined],['/auth/passkeys',undefined],['/auth/login/options',{}],['/auth/login/verify',{}],['/auth/recover',{code:'a'.repeat(43)}],['/auth/passkey/options',{}],['/auth/passkey/verify',{}],['/auth/passkeys/revoke',{credentialId:'abc'}],['/auth/recovery/rotate',{}],['/auth/delete-account',{confirmation:'SUPPRIMER'}],['/auth/logout-all',{}],['/auth/logout',{}]]){
   const r=await call(route,body);assert.deepEqual(r,{status:409,body:{error:'ACCOUNT_CHANGED'}},route);
  }
  assert.equal((await call('/progression/start',start,{expected:null})).status,409);
  assert.equal((await call('/progression/start',start,{expected:a.id+','+b.id})).status,409);
  assert.equal((await call('/auth/login/options',{}, {expected:null})).status,409);
  assert.equal((await call('/auth/login/options',{}, {cookie:null,expected:null})).status,200);
  assert.equal(db.prepare('select count(*) n from auth_accounts').get().n,2);
  assert.equal(db.prepare('select count(*) n from auth_sessions').get().n,2);
  assert.equal(db.prepare('select count(*) n from prog_matches').get().n,0);
  assert.equal(db.prepare('select count(*) n from auth_recovery').get().n,0);
  const own=await call('/progression/start',start,{expected:b.id});assert.equal(own.status,200);assert.equal(own.body.accountId,b.id);assert.equal(own.body.match.status,'playing');
  const same=await call('/progression',undefined,{expected:b.id});assert.equal(same.body.accountId,b.id);
  const exported=await call('/export',undefined,{expected:b.id});assert.equal(exported.body.account.accountId,b.id);
  assert.equal(db.prepare('select accountId from prog_matches').get().accountId,b.id);
 }finally{db.close();await app.close();await rm(d,{recursive:true});}
});
