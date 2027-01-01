import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {createProgressionService} from '../server/accounts/progression.mjs';
const id=()=>randomUUID();
function fixture(t,opts={}) {
 const db=new DatabaseSync(':memory:');
 db.exec("PRAGMA foreign_keys=ON; CREATE TABLE auth_accounts(accountId TEXT PRIMARY KEY,pseudo TEXT,createdAt INTEGER); INSERT INTO auth_accounts VALUES('alice','A',0),('bob','B',0)");
 t.after(()=>db.close());
 const service=createProgressionService(db,opts);
 return {db,service};
}
test('fresh cloud account never accepts imported balance or unowned frame',async t=>{
 const {service:s}=fixture(t);
 let x=await s.getProfile('alice'); assert.equal(x.profile.balance,0);
 assert.deepEqual(x.profile.kits,{mag:1,volt:1,excalibur:1}); assert.equal(x.match,null);
 await assert.rejects(s.start('alice',{actionId:id(),frame:'ember',opponent:'volt'}),e=>e.status===422);
 await assert.rejects(s.start('alice',{actionId:id(),frame:'mag',opponent:'volt',seed:123}),e=>e.status===400);
 await assert.rejects(s.purchase('alice',{actionId:id(),frame:'mag',stage:2}),e=>e.status===422);
 await assert.rejects(s.getProfile('ghost'),e=>e.status===401);
});
test('canonical Normal game and concurrency, no forged outcome or foreign access, resume after service restart',async t=>{
 const {db,service:s}=fixture(t); const start={actionId:id(),frame:'mag',opponent:'volt'};
 let x=await s.start('alice',start),m=x.match;
 assert.equal(m.seq,0); assert.equal(m.turn,'w');assert.equal(m.kit,1);
 assert.equal(m.game.players.b.kit,1); assert.equal(m.game.players.w.kit,1);
 const duplicate=await s.start('alice',start); assert.equal(duplicate.match.id,m.id);
 await assert.rejects(s.start('alice',{...start,actionId:id()}),e=>e.status===409);
 const action={actionId:id(),matchId:m.id,expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}};
 await assert.rejects(s.submit('bob',action),e=>e.status===404);
 await assert.rejects(s.submit('alice',{...action,result:{winner:'w'}}),e=>e.status===400);
 await assert.rejects(s.submit('alice',{...action,intent:{kind:'move',from:'e2',to:'e8'}}),e=>e.status===422);
 const r=await Promise.allSettled([s.submit('alice',action),s.submit('alice',action),s.submit('alice',{...action,actionId:id()})]);
 const success=r.filter(r=>r.status==='fulfilled');
 assert.equal(success.length,2);
 assert.equal(r.filter(r=>r.status==='rejected'&&r.reason.status===409).length,1);
 x=await s.getProfile('alice'); assert.equal(x.match.seq,2); assert.equal(x.match.turn,'w');
 assert.equal(x.profile.balance,0);
 assert.ok(!JSON.stringify(x).includes('rngSeed'));
 const restored=createProgressionService(db);
 assert.deepEqual((await restored.getProfile('alice')).match,x.match);
 const abandon={actionId:id(),matchId:m.id,expectedSeq:x.match.seq};
 const end=await restored.abandon('alice',abandon);
 assert.equal(end.match.status,'abandoned'); assert.equal(end.profile.balance,0); assert.equal(end.profile.ledger.length,1);
 await restored.abandon('alice',abandon);
 assert.equal((await restored.getProfile('alice')).profile.ledger.length,1);
 await assert.rejects(restored.abandon('alice',{...abandon,actionId:id()}),e=>e.status===409);
});

import {newGame} from '../public/echiquier/engine.mjs?v=22.0';
import {encodeCanonical} from '../public/echiquier/match-codec.mjs';
import {createServer} from 'node:http';
test('exactly once terminal reward, UTC contracts, concurrent purchase, and account deletion',async t=>{
 let clock=Date.UTC(2026,11,29,23,59); const {db,service:s}=fixture(t,{now:()=>clock});
 async function win(){
  const {match:m}=await s.start('alice',{actionId:id(),frame:'mag',opponent:'volt'});
  const g=newGame('mag','volt','7k/8/5KQ1/8/8/8/8/8 w - - 0 1',{seed:1,kitLevels:{w:1,b:1}});
  // Test-only injection into trusted DB: force a legitimate mating position.
  db.prepare('UPDATE prog_matches SET canonical=? WHERE accountId=?').run(encodeCanonical(g),'alice');
  const a={actionId:id(),matchId:m.id,expectedSeq:0,intent:{kind:'move',from:'g6',to:'g7'}};
  const results=await Promise.all([s.submit('alice',a),s.submit('alice',a)]);
  assert.ok(results.every(x=>x.match.status==='finished'&&x.match.result.winner==='w'));
  const replay=await s.submit('alice',a);assert.equal(replay.duplicate,true);
  await assert.rejects(s.submit('alice',{...a,actionId:id()}),e=>e.status===409);
  return replay;
 }
 let x=await win();assert.equal(x.profile.balance,180);assert.equal(x.profile.ledger.length,1);assert.equal(x.profile.firstWinDay,'2026-12-29');
 x=await win();assert.equal(x.profile.balance,420);assert.equal(x.profile.ledger[1].total,240);assert.equal(x.profile.contracts.finished.claimed,true);
 const buy={actionId:id(),frame:'mag',stage:2};
 const race=await Promise.allSettled([s.purchase('alice',buy),s.purchase('alice',buy),s.purchase('alice',{...buy,actionId:id()})]);
 assert.equal(race.filter(x=>x.status==='fulfilled').length,2);
 x=await s.getProfile('alice');assert.equal(x.profile.balance,360);assert.equal(x.profile.kits.mag,2);assert.equal(x.profile.purchases.length,1);
 x=await s.purchase('alice',{actionId:id(),frame:'mag',stage:3});assert.equal(x.profile.balance,290);assert.equal(x.profile.purchases[1].bonus,50);
 x=await s.renew('alice',{actionId:id()});assert.equal(x.profile.contracts.finished.claimed,false);
 clock+=120000;x=await s.getProfile('alice');assert.equal(x.profile.firstWinDay,'2026-12-29');
 db.prepare('DELETE FROM auth_accounts WHERE accountId=?').run('alice');
 for(const table of ['prog_profiles','prog_matches','prog_receipts','prog_purchases','prog_ledger','prog_starts'])assert.equal(db.prepare('SELECT count(*) n FROM '+table+" WHERE accountId='alice'").get().n,0);
});
test('HTTP handler requires session, exact fields, bounded body and no-store',async t=>{
 const {service:s}=fixture(t);
 assert.equal(typeof s.handle,'function');
 const auth={requireSession(req,{mutation}){if(req.headers.authorization!=='Bearer ok'||mutation&&req.headers['x-echiquier-csrf']!=='1')throw Object.assign(Error(),{status:401,code:'AUTH'});return {accountId:'alice'};}};
 const server=createServer(async(req,res)=>{if(!await s.handle(req,res,new URL(req.url,'http://localhost'),auth)){res.statusCode=404;res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const url='http://127.0.0.1:'+server.address().port+'/echiquier/api/progression';
 const post=(path,input)=>fetch(url+path,{method:'POST',headers:{authorization:'Bearer ok','x-echiquier-csrf':'1','content-type':'application/json'},body:JSON.stringify(input)});
 assert.equal((await fetch(url)).status,401);
 let r=await fetch(url,{headers:{authorization:'Bearer ok'}});assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');
 assert.equal((await post('/start',{actionId:id(),frame:'mag',opponent:'volt',balance:100})).status,400);
 assert.equal((await post('/start',{actionId:id(),frame:'mag',opponent:'volt',junk:'x'.repeat(5000)})).status,413);
 r=await post('/start',{actionId:id(),frame:'mag',opponent:'volt'});assert.equal(r.status,200);assert.equal((await r.json()).match.status,'playing');
});
test('receipt quota never traps an active player; explicit abandon remains possible',async t=>{
 const {service:s}=fixture(t,{maxReceipts:2});
 const {match:m}=await s.start('alice',{actionId:id(),frame:'mag',opponent:'volt'});
 await s.renew('alice',{actionId:id()});
 await assert.rejects(s.submit('alice',{actionId:id(),matchId:m.id,expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}}),e=>e.status===429);
 const end=await s.abandon('alice',{actionId:id(),matchId:m.id,expectedSeq:0});
 assert.equal(end.match.status,'abandoned');assert.equal(end.profile.balance,0);
 await assert.rejects(s.start('alice',{actionId:id(),frame:'mag',opponent:'volt'}),e=>e.status===429);
});
test('abandon racing a worker is terminal and does not apply the stale CPU result',async t=>{
 const {service:s}=fixture(t);
 const {match:m}=await s.start('alice',{actionId:id(),frame:'mag',opponent:'volt'});
 const a=s.submit('alice',{actionId:id(),matchId:m.id,expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});
 const reject=assert.rejects(a,e=>e.status===409);
 const end=await s.abandon('alice',{actionId:id(),matchId:m.id,expectedSeq:0});
 assert.equal(end.match.status,'abandoned');await reject;
 const view=await s.getProfile('alice');assert.equal(view.match.seq,0);assert.equal(view.profile.ledger.length,1);assert.equal(view.profile.balance,0);
});
test('seven-day inactivity TTL releases global capacity exactly at deadline and survives restart',async t=>{
 let clock=Date.UTC(2026,11,29), theStart=clock, ttl=7*86400000;
 const {db,service:s}=fixture(t,{now:()=>clock,maxActive:1});
 const {match:m}=await s.start('alice',{actionId:id(),frame:'mag',opponent:'volt'});
 clock=theStart+ttl-1;
 assert.equal((await s.getProfile('alice')).match.status,'playing');
 await assert.rejects(s.start('bob',{actionId:id(),frame:'mag',opponent:'volt'}),e=>e.status===429);
 clock++;
 const restored=createProgressionService(db,{now:()=>clock,maxActive:1});
 const next=await restored.start('bob',{actionId:id(),frame:'mag',opponent:'volt'});
 assert.equal(next.match.status,'playing');
 const expired=await restored.getProfile('alice');assert.equal(expired.match.status,'expired');assert.equal(expired.match.result.type,'cancelled');assert.equal(expired.match.reward,null);assert.deepEqual(expired.match.legal,[]);assert.equal(expired.profile.balance,0);assert.equal(expired.profile.ledger.length,0);
 await assert.rejects(restored.submit('alice',{actionId:id(),matchId:m.id,expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}}),e=>e.status===409);
});
test('inactivity deadline cannot be crossed by a worker completion; successful moves extend deadline',async t=>{
 let clock=1000000,ttl=7*86400000;
 const {service:s}=fixture(t,{now:()=>clock});
 const {match:m}=await s.start('alice',{actionId:id(),frame:'mag',opponent:'volt'});
 clock+=ttl-1;
 const moved=await s.submit('alice',{actionId:id(),matchId:m.id,expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});
 const deadline=clock+ttl;
 clock=deadline-1;assert.equal((await s.getProfile('alice')).match.status,'playing');
 const legal=moved.match.legal.find(i=>i.kind==='move');
 const flight=s.submit('alice',{actionId:id(),matchId:m.id,expectedSeq:moved.match.seq,intent:legal});
 const rejected=assert.rejects(flight,e=>e.status===409);
 clock=deadline;assert.equal((await s.getProfile('alice')).match.status,'expired');
 await rejected;
 const end=await s.getProfile('alice');assert.equal(end.match.seq,moved.match.seq);assert.equal(end.profile.balance,0);
});
test('negotiated draw obeys canonical 7/8 round threshold, no Vestiges or contracts, idempotent and beats a stale worker',async t=>{
 const {db,service:s}=fixture(t);
 const {match:m}=await s.start('alice',{actionId:id(),frame:'mag',opponent:'volt'});
 assert.equal(typeof s.offerDraw,'function');
 await assert.rejects(s.offerDraw('alice',{actionId:id(),matchId:m.id,expectedSeq:0}),e=>e.code==='DRAW_REFUSED');
 const {playMove}=await import('../public/echiquier/engine.mjs?v=22.0');
 const g=newGame('mag','volt',undefined,{seed:55,kitLevels:{w:1,b:1}});
 const moves=[['g1','f3'],['g8','f6'],['f3','g1'],['f6','g8'],['b1','c3'],['b8','c6'],['c3','b1'],['c6','b8'],['a2','a3'],['a7','a6'],['h2','h3'],['h7','h6'],['g1','f3'],['g8','f6'],['f3','g1'],['f6','g8']];
 const load=()=>db.prepare('UPDATE prog_matches SET canonical=?,seq=? WHERE accountId=?').run(encodeCanonical(g),g.log.length,'alice');
 for(const [from,to] of moves.slice(0,14))assert.equal(playMove(g,from,to),true);
 load();
 await assert.rejects(s.offerDraw('alice',{actionId:id(),matchId:m.id,expectedSeq:14}),e=>e.code==='DRAW_REFUSED');
 for(const [from,to] of moves.slice(14))assert.equal(playMove(g,from,to),true);
 load();
 const flight=s.submit('alice',{actionId:id(),matchId:m.id,expectedSeq:16,intent:{kind:'move',from:'e2',to:'e4'}});
 const stale=assert.rejects(flight,e=>e.status===409);
 const offer={actionId:id(),matchId:m.id,expectedSeq:16};
 const agreed=await s.offerDraw('alice',offer);
 assert.equal(agreed.match.status,'draw_agreed');assert.equal(agreed.match.result.type,'draw');assert.equal(agreed.match.reward,null);assert.equal(agreed.profile.balance,0);assert.equal(agreed.profile.contracts.finished.progress,0);assert.equal(agreed.profile.ledger.length,0);
 assert.equal((await s.offerDraw('alice',offer)).duplicate,true);await stale;
 await assert.rejects(s.offerDraw('alice',{...offer,actionId:id()}),e=>e.status===409);
});
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,basename} from 'node:path';
test('cold SQLite reopen commits expiration even when the first stale command is refused',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'void-progression-ttl-'));const path=join(dir,'accounts.sqlite');
 let db=new DatabaseSync(path),clock=1000000;
 try{
  db.exec("PRAGMA foreign_keys=ON; CREATE TABLE auth_accounts(accountId TEXT PRIMARY KEY,pseudo TEXT,createdAt INTEGER); INSERT INTO auth_accounts VALUES('alice','A',0),('bob','B',0)");
  let service=createProgressionService(db,{now:()=>clock,maxActive:1});
  const m=(await service.start('alice',{actionId:id(),frame:'mag',opponent:'volt'})).match;
  db.close();clock+=7*86400000;db=new DatabaseSync(path);service=createProgressionService(db,{now:()=>clock,maxActive:1});
  await assert.rejects(service.abandon('alice',{actionId:id(),matchId:m.id,expectedSeq:0}),e=>e.status===409);
  assert.equal(db.prepare("SELECT status FROM prog_matches WHERE accountId='alice'").get().status,'expired');
  assert.equal((await service.getProfile('alice')).profile.ledger.length,0);
  assert.equal((await service.start('bob',{actionId:id(),frame:'mag',opponent:'volt'})).match.status,'playing');
 }finally{
  db.close();
  assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('void-progression-ttl-'));await rm(dir,{recursive:true,force:true});
 }
});
