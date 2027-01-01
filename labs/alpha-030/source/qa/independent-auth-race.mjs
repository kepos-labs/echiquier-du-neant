import test from 'node:test';
import assert from 'node:assert/strict';
import {startAccountServer} from '../server/accounts/account-server.mjs';
import {initializeDeletionJournal} from '../server/accounts/deletion-journal.mjs';
import {createAuthService} from '../server/accounts/auth.mjs';
import {createProgressionService} from '../server/accounts/progression.mjs';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {request} from 'node:http';
const origin='https://auth.example.invalid';
function seed(db,{now=Date.now(),ttl=600000}={}){
 const a=randomUUID(),token=randomBytes(32).toString('base64url');
 db.prepare('INSERT INTO auth_accounts(accountId,pseudo,createdAt) VALUES(?,?,?)').run(a,'AuditFixture',now);
 db.prepare('INSERT INTO auth_sessions(tokenHash,sessionId,accountId,scope,createdAt,expires) VALUES(?,?,?,?,?,?)').run(createHash('sha256').update(token).digest('hex'),randomUUID(),a,'normal',now,now+ttl);
 return {a,token,headers:{origin,'x-echiquier-csrf':'1','content-type':'application/json','x-echiquier-account':a,cookie:'__Host-echiquier-session='+token}};
}
const start=()=>({actionId:randomUUID(),frame:'mag',opponent:'volt'});
test('incomplete authenticated HTTP body cannot create a game after logout-all',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'024-audit-')),dbPath=join(dir,'a.db');
 const deletionJournalPath=dbPath+'.deletions';initializeDeletionJournal(deletionJournalPath);
 const app=await startAccountServer({dbPath,deletionJournalPath,allowInsecureLoopback:true});
 const db=new DatabaseSync(dbPath),{headers}=seed(db),url=app.url+'/echiquier/api';headers.origin=app.origin;
 try{
  const payload=JSON.stringify(start());
  const req=request(url+'/progression/start',{method:'POST',headers:{...headers,'content-length':Buffer.byteLength(payload)}});
  const result=new Promise((resolve,reject)=>{req.on('response',r=>{let text='';r.on('data',x=>text+=x);r.on('end',()=>resolve({status:r.statusCode,body:JSON.parse(text)}));});req.on('error',reject);});
  req.write(payload.slice(0,1));
  await new Promise(r=>setTimeout(r,200));
  const logout=await fetch(url+'/auth/logout-all',{method:'POST',headers,body:'{}'});
  assert.equal(logout.status,200);assert.equal(db.prepare('select count(*) n from auth_sessions').get().n,0);
  req.end(payload.slice(1));
  const outcome=await result;
  assert.equal(outcome.status,401);assert.equal(db.prepare('select count(*) n from prog_matches').get().n,0);
 }finally{db.close();await app.close();await rm(dir,{recursive:true});}
});
test('revoked or expired session cannot commit an inflight CPU turn; game remains resumable',async()=>{
 const db=new DatabaseSync(':memory:');let now=1_000_000;
 const auth=createAuthService({db,origin,now:()=>now}),progression=createProgressionService(db,{now:()=>now});
 try{
  // Exercise the service commit boundary deterministically: get a real valid cookie, then
  // synchronously revoke after worker launch, before worker completion.
  for(const mode of ['revoked','expired']){
   const {a,headers}=seed(db,{now,ttl:1000});
   const {match:m}=await progression.start(a,start());
   const req={headers:{...headers},socket:{remoteAddress:'127.0.0.1'}};
   const verify=()=>auth.requireSession(req,{mutation:true});
   const action={actionId:randomUUID(),matchId:m.id,expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}};
   const flight=progression.submit(a,action,verify);
   if(mode==='revoked')db.prepare('DELETE FROM auth_sessions WHERE accountId=?').run(a);else now+=1000;
   await assert.rejects(flight,e=>e.status===401);
   const v=await progression.getProfile(a);assert.equal(v.match.status,'playing');assert.equal(v.match.seq,0);assert.equal(v.profile.balance,0);
   assert.equal(db.prepare('select count(*) n from prog_receipts where accountId=?').get(a).n,1);
   const t=randomBytes(32).toString('base64url');
   db.prepare('INSERT INTO auth_sessions(tokenHash,sessionId,accountId,scope,createdAt,expires) VALUES(?,?,?,?,?,?)').run(createHash('sha256').update(t).digest('hex'),randomUUID(),a,'normal',now,now+1000);
   req.headers.cookie='__Host-echiquier-session='+t;
   const resumed=await progression.submit(a,action,verify);assert.equal(resumed.match.seq,2);assert.equal(resumed.match.status,'playing');
  }
 }finally{db.close();}
});
