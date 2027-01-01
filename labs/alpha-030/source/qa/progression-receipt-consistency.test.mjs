import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';import {join,dirname,resolve,basename} from 'node:path';import {tmpdir} from 'node:os';
import {createProgressionService} from '../server/accounts/progression.mjs';
import {newGame,FRAME_TIERS,playMove} from '../public/echiquier/engine.mjs';
import {encodeCanonical} from '../public/echiquier/match-codec.mjs';
import {priceFor} from '../public/echiquier/progression.mjs';
import {validateProgressionSnapshot} from '../public/echiquier/account-progression-ui.mjs';
const id=()=>randomUUID(),account='synthetic-receipt-fixture';
async function fixture(t){
 const dir=await mkdtemp(join(tmpdir(),'four-progression-receipt-')),dbPath=join(dir,'fixture.sqlite');let db=new DatabaseSync(dbPath);
 db.exec("PRAGMA foreign_keys=ON; CREATE TABLE auth_accounts(accountId TEXT PRIMARY KEY,pseudo TEXT,createdAt INTEGER); INSERT INTO auth_accounts VALUES('synthetic-receipt-fixture','QA',0)");
 let clock=Date.UTC(2026,11,29,12,0);const make=()=>createProgressionService(db,{now:()=>clock});let service=make();
 t.after(async()=>{db.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('four-progression-receipt-'));await rm(dir,{recursive:true,force:true});});
 async function win(){
  const {match:m}=await service.start(account,{actionId:id(),frame:'mag',opponent:'volt'});
  const g=newGame('mag','volt','7k/8/5KQ1/8/8/8/8/8 w - - 0 1',{seed:1,kitLevels:{w:1,b:1}});
  // Controlled, legitimate mating position, same fixture principle as existing progression-server test.
  db.prepare('UPDATE prog_matches SET canonical=? WHERE accountId=?').run(encodeCanonical(g),account);
  const action={actionId:id(),matchId:m.id,expectedSeq:0,intent:{kind:'move',from:'g6',to:'g7'}};
  const snapshot=await service.submit(account,action);assert.equal(snapshot.match.status,'finished');assert.equal(snapshot.match.result.winner,'w');return {snapshot,action};
 }
 return {get service(){return service},win,advance(ms){clock+=ms;},inject(g){db.prepare('UPDATE prog_matches SET canonical=?,seq=? WHERE accountId=?').run(encodeCanonical(g),g.log.length,account);},reopen(){db.close();db=new DatabaseSync(dbPath);service=make();}};
}

test('terminal UI reward must correspond exactly to the actual authoritative match ledger',async t=>{
 const f=await fixture(t);const {snapshot}=await f.win();assert.equal(snapshot.profile.balance,180);assert.equal(validateProgressionSnapshot(snapshot),snapshot);
 for(const [name,mutate] of [
  ['wrong total',s=>s.match.reward.total++],
  ['other match',s=>s.match.reward.id='not-this-match'],
  ['wrong frame',s=>s.match.reward.frame='volt'],
  ['wrong outcome',s=>s.match.reward.result='loss'],
  ['contradictory breakdown',s=>{s.match.reward.breakdown.base++;s.match.reward.breakdown.affinity--}],
  ['missing reward',s=>s.match.reward=null],
  ['missing ledger',s=>s.profile.ledger=[]],
  ['not eligible status',s=>s.match.status='draw_agreed'],
 ]){const bad=structuredClone(snapshot);mutate(bad);assert.throws(()=>validateProgressionSnapshot(bad),e=>e.code==='BAD_RESPONSE',name);}
 const ordered=structuredClone(snapshot);const b=ordered.match.reward.breakdown;ordered.match.reward.breakdown={contracts:b.contracts,firstWin:b.firstWin,affinity:b.affinity,base:b.base};assert.equal(validateProgressionSnapshot(ordered),ordered);
});

test('same receipt survives real SQLite reopen, retry and subsequent chassis purchase without changing economy',async t=>{
 const f=await fixture(t);const first=await f.win();assert.equal(first.snapshot.profile.balance,180);const second=await f.win();assert.equal(second.snapshot.profile.balance,420);assert.equal(second.snapshot.profile.ledger.length,2);
 f.reopen();let s=await f.service.getProfile(account);assert.equal(validateProgressionSnapshot(s),s);assert.deepEqual(s.match.reward,second.snapshot.match.reward);
 s=await f.service.submit(account,second.action);assert.equal(s.duplicate,true);assert.equal(s.profile.ledger.length,2);assert.equal(s.profile.balance,420);assert.equal(validateProgressionSnapshot(s),s);
 const frame=FRAME_TIERS[1].keys[0],cost=priceFor(frame,1);s=await f.service.purchase(account,{actionId:id(),frame,stage:1});assert.equal(s.profile.balance,420-cost);assert.equal(s.profile.kits[frame],1);assert.equal(validateProgressionSnapshot(s),s);
 s=await f.service.start(account,{actionId:id(),frame,opponent:'volt'});assert.equal(s.match.frame,frame);assert.equal(s.match.kit,1);assert.equal(validateProgressionSnapshot(s),s);
 s=await f.service.abandon(account,{actionId:id(),matchId:s.match.id,expectedSeq:0});assert.equal(s.match.status,'abandoned');assert.equal(s.match.reward.total,0);assert.equal(validateProgressionSnapshot(s),s);
});

test('negotiated draw and expired match have no rewards, prior ledger still remains valid',async t=>{
 const f=await fixture(t);await f.win();let s=await f.service.start(account,{actionId:id(),frame:'mag',opponent:'volt'});
 const g=newGame('mag','volt',undefined,{seed:55,kitLevels:{w:1,b:1}});
 for(const [from,to] of [['g1','f3'],['g8','f6'],['f3','g1'],['f6','g8'],['b1','c3'],['b8','c6'],['c3','b1'],['c6','b8'],['a2','a3'],['a7','a6'],['h2','h3'],['h7','h6'],['g1','f3'],['g8','f6'],['f3','g1'],['f6','g8']])assert.equal(playMove(g,from,to),true);f.inject(g);
 s=await f.service.offerDraw(account,{actionId:id(),matchId:s.match.id,expectedSeq:16});assert.equal(s.match.status,'draw_agreed');assert.equal(s.match.reward,null);assert.equal(s.profile.ledger.length,1);assert.equal(validateProgressionSnapshot(s),s);
 const bad=structuredClone(s);bad.match.reward=structuredClone(s.profile.ledger[0]);assert.throws(()=>validateProgressionSnapshot(bad),e=>e.code==='BAD_RESPONSE');
 s=await f.service.start(account,{actionId:id(),frame:'mag',opponent:'volt'});f.advance(7*86400000);f.reopen();s=await f.service.getProfile(account);assert.equal(s.match.status,'expired');assert.equal(s.match.reward,null);assert.equal(s.profile.ledger.length,1);assert.equal(validateProgressionSnapshot(s),s);
});
