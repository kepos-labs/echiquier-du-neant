import test from 'node:test';
import assert from 'node:assert/strict';
import {freshProfile,beginMatch,settleMatch,createStore,purchase,PROFILE_KEY,noteProfileStorageChange} from '../public/echiquier/progression.mjs';
import {commitImport,prepareImport,exportProfile} from '../public/echiquier/profile-transfer.mjs';
import {newGame} from '../public/echiquier/engine.mjs?v=20.0';

const date='2026-12-28',mate=(frame,kit)=>newGame(frame,'volt','7k/6Q1/6K1/8/8/8/8/8 b - - 0 1',{kitLevels:{w:kit,b:kit}});
const earned=()=>{let p=freshProfile();for(let i=0;i<3;i++)p=settleMatch(p,beginMatch(p,'mag',{id:'win-'+i}),mate('mag',1),'finished',date);return p;};
const storageFor=p=>{const s={raw:JSON.stringify(p),writes:0,getItem:k=>{assert.equal(k,PROFILE_KEY);return s.raw;},setItem:(k,v)=>{assert.equal(k,PROFILE_KEY);s.writes++;s.raw=v;}};return s;};
const imported=()=>exportProfile(storageFor(freshProfile()));
for(const frame of ['valkyr','mag'])test('import invalidates match started with '+frame+'; no write, no reward, export remains valid',()=>{
 let p=earned();
 if(frame==='valkyr')p=purchase(p,frame,1,date);
 else for(const stage of [2,3])p=purchase(p,frame,stage,date);
 const s=storageFor(p),store=createStore(s),match=beginMatch(store.read(),frame,{id:'old'});
 const g=mate(frame,match.kit);
 commitImport(s,prepareImport(s,imported()));const raw=s.raw;
 assert.throws(()=>store.transact(current=>settleMatch(current,match,g,'finished',date)),e=>e.code==='PROFILE_CHANGED');
 assert.equal(s.writes,1);assert.equal(s.raw,raw);assert.equal(exportProfile(s),imported());
});
test('same snapshot settles normally, retry idempotent and changed snapshot never credits again',()=>{
 const s=storageFor(freshProfile()),store=createStore(s),match=beginMatch(store.read(),'mag',{id:'first'}),g=mate('mag',1);
 const finish=()=>store.transact(p=>settleMatch(p,match,g,'finished',date));
 assert.equal(finish().balance,180);assert.equal(finish().balance,180);assert.equal(s.writes,1);
 const other=earned();commitImport(s,prepareImport(s,exportProfile(storageFor(other))));
 const raw=s.raw;assert.throws(finish,e=>e.code==='PROFILE_CHANGED');assert.equal(s.writes,2);assert.equal(s.raw,raw);
});
test('storage change after read but before write is caught, not overwritten',()=>{
 const s=storageFor(freshProfile()),store=createStore(s),match=beginMatch(store.read(),'mag',{id:'raced'}),g=mate('mag',1);
 const replacement=JSON.stringify(earned());
 assert.throws(()=>store.transact(p=>{const next=settleMatch(p,match,g,'finished',date);s.raw=replacement;return next;}),e=>e.code==='PROFILE_CHANGED');
 assert.equal(s.raw,replacement);assert.equal(s.writes,0);
});

test('observed change remains invalidated even if imported data returns to original snapshot',()=>{
 const s=storageFor(freshProfile()),store=createStore(s),match=beginMatch(store.read(),'mag',{id:'aba'}),g=mate('mag',1);
 const original=s.raw,other=JSON.stringify(earned());
 noteProfileStorageChange(match,other,original);noteProfileStorageChange(match,original,other);
 assert.throws(()=>store.transact(p=>settleMatch(p,match,g,'finished',date)),e=>e.code==='PROFILE_CHANGED');
 assert.equal(s.writes,0);assert.equal(s.raw,original);
 const current=beginMatch(store.read(),'mag',{id:'untouched'});
 noteProfileStorageChange(current,original,other); // delayed event terminating in the current snapshot
 assert.equal(store.transact(p=>settleMatch(p,current,g,'finished',date)).balance,180);
});
