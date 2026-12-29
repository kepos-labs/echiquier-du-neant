import test from 'node:test';
import assert from 'node:assert/strict';
import {freshProfile,settleMatch,beginMatch,purchase,renewContracts,PROFILE_KEY} from '../public/echiquier/progression.mjs';
import {newGame} from '../public/echiquier/engine.mjs?v=20.0';
import {exportProfile,prepareImport,commitImport,rawProfileBackup,MAX_PROFILE_BYTES} from '../public/echiquier/profile-transfer.mjs';
const store=(raw=null)=>{const s={raw,writes:0,getItem:k=>{assert.equal(k,PROFILE_KEY);return s.raw;},setItem:(k,v)=>{assert.equal(k,PROFILE_KEY);s.writes++;s.raw=v;}};return s;};
const earned=()=>{let p=freshProfile();const g=newGame('mag','volt','7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',{kitLevels:{w:1,b:1}});p=settleMatch(p,beginMatch(p,'mag',{id:'win1'}),g,'finished','2026-12-28');return purchase(p,'mag',2,'2026-12-28');};
test('exports and restores exact full profile after explicit commit, never on prepare',()=>{
 const source=store(JSON.stringify(earned())),target=store(JSON.stringify(freshProfile())),out=exportProfile(source),pending=prepareImport(target,out);
 assert.equal(source.writes,0);assert.equal(target.writes,0);
 assert.equal(pending.profile.balance,120);assert.equal(pending.profile.kits.mag,2);
 commitImport(target,pending);assert.equal(target.writes,1);assert.deepEqual(JSON.parse(target.raw),earned());
 assert.equal(exportProfile(target),out);
});
test('strict malformed version, fields, dates, balance, ledger and purchases reject without write',()=>{
 const source=store(JSON.stringify(earned())),target=store('corrupt but preserve'),raw=target.raw,out=exportProfile(source);
 for(const mutate of [x=>x.version=2,x=>x.profile.version=2,x=>x.profile.balance++,x=>x.profile.kits.mag=3,x=>x.profile.ledger.push(x.profile.ledger[0]),x=>x.profile.ledger[0].day='2026-02-31',x=>x.profile.ledger[0].breakdown.base=-1,x=>x.profile.ledger[0].breakdown.extra=0,x=>x.profile.purchases[0].stage=3,x=>x.profile.contracts.extra={progress:0,claimed:false},x=>x.profile.contracts.directWin={progress:1,claimed:true},x=>x.profile.renewedOn='2026-12-28',x=>x.profile.kits.unknown=2,x=>x.profile.extra='x',x=>x.profile.firstWinDay=null,x=>x.profile.ledger[0].breakdown.firstWin=0,x=>x.profile.ledger[0].id='x'.repeat(257),x=>x.profile.balance=Number.MAX_SAFE_INTEGER+1]){
  const x=JSON.parse(out);mutate(x);assert.throws(()=>prepareImport(target,JSON.stringify(x)));
 }
 for(const v of ['{','null','[]',' '.repeat(MAX_PROFILE_BYTES+1)])assert.throws(()=>prepareImport(target,v));
 assert.equal(target.writes,0);assert.equal(target.raw,raw);
});
test('changed storage or quota failure preserves current value',()=>{
 const target=store(JSON.stringify(freshProfile())),pending=prepareImport(target,exportProfile(store(JSON.stringify(earned()))));
 target.raw='other tab';assert.throws(()=>commitImport(target,pending));assert.equal(target.writes,0);assert.equal(target.raw,'other tab');
 const p2=prepareImport(target,exportProfile(store(JSON.stringify(earned()))));
 target.setItem=()=>{throw Error('quota');};assert.throws(()=>commitImport(target,p2));assert.equal(target.raw,'other tab');
});

test('corrupt local backup is byte-exact and non-mutating; valid replacement can repair after consent',()=>{
 const raw='not-json\noriginal',target=store(raw),source=store(null);
 assert.equal(rawProfileBackup(target),raw);assert.throws(()=>exportProfile(target));assert.equal(target.writes,0);
 const json=exportProfile(source);
 assert.equal(source.writes,0);
 const p=prepareImport(target,json);assert.equal(target.raw,raw);
 commitImport(target,p);assert.deepEqual(JSON.parse(target.raw),freshProfile());assert.equal(target.writes,1);
});

test('current engine-generated contracts, renewal and mastery history remain importable',()=>{
 let p=freshProfile();
 for(let i=0;i<5;i++){
  const g=newGame('mag','volt','7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',{kitLevels:{w:1,b:1}});
  p=settleMatch(p,beginMatch(p,'mag',{id:'win-'+i}),g,'finished','2026-12-28');
 }
 p=renewContracts(p,'2026-12-28');
 for(const id of ['mag','volt','excalibur'])for(const stage of [2,3])p=purchase(p,id,stage,'2026-12-28');
 const target=store(null),text=exportProfile(store(JSON.stringify(p)));
 commitImport(target,prepareImport(target,text));
 assert.deepEqual(JSON.parse(target.raw),p);
});
