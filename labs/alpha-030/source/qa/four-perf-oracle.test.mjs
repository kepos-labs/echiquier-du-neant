import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {NYX_FOUR_KIT} from '../public/echiquier/four-kit-nyx.mjs';
import {digestReplay,denseFixture} from '../tools/four-perf-lab.mjs';

test('Bolts visits each anchor exactly once, intersects all anchor indices (not 32-bit truncated), retains pair order',()=>{
 const board={};for(let i=0;i<35;i++)board['A'+i]={seat:'s',type:'b'};
 for(const s of ['T0','T1','T2'])board[s]={seat:'e',type:'p'};
 board.D0={seat:'s',type:'n',token:'decoy'};board.D1={seat:'e',type:'n',token:'decoy'};
 const visited=[];const ctx={isInvocation:p=>p?.token==='decoy',enemy:(g,a,b)=>a!==b,terrainRange:()=>{throw Error('Repeated per-target range search');},terrainReach:(g,s,max)=>{
  assert.equal(max,3);visited.push(s);return new Set(s==='A34'?['T0','T1']:s==='A0'?['T2']:[]);
 }};
 const candidates=NYX_FOUR_KIT.casts.bolts.generate({board},'s',ctx);
 assert.equal(visited.length,35);assert.equal(new Set(visited).size,35);
 assert.deepEqual(candidates.map(a=>[a.intent.from,a.intent.to]),[['T0','T0'],['T0','T1'],['T1','T0'],['T1','T1'],['T2','T2']]);
});
test('929df3e byte-for-byte dense fixtures + 256 mixed Nyx replay actions, ordered legal lists, result/events and refused codes',()=>{
 assert.deepEqual(digestReplay(E),{sha256:'e9e4e970e5a00f559361257dd74848e90d3d19354476d87de82721d65495fdf2',steps:256});
});
test('exact intent still refuses malformed/extra/mismatched candidate, inactive turn, not-ready and terminal without changing state',()=>{
 const g=E.newFourGame({topology:'cross',kits:{s:'nyx'},experimentalKits:true,rapid:true}),before=JSON.stringify(g),legal=E.fourLegalActions(g),first=legal[0];
 for(const intent of [null,{},[],{...first,operation:'transfer'},{...first,to:first.from}])assert.deepEqual(E.applyFourAction(g,intent),{ok:false,code:'ILLEGAL_ACTION'});
 assert.equal(JSON.stringify(g),before);assert.deepEqual(E.applyFourAction({...g,ready:false},first),{ok:false,code:'TURN_NOT_READY'});
 assert.deepEqual(E.applyFourAction({...g,result:{type:'draw'}},first),{ok:false,code:'TERMINAL'});
 assert.deepEqual(E.applyFourAction({...g,active:g.active.filter(c=>c!==g.turn)},first),{ok:false,code:'ILLEGAL_ACTION'});
 const result=E.applyFourAction(g,first);assert.ok(result.ok);assert.equal(JSON.stringify(g),before);
});

test('apply simulates only exact matching intent once, not every legal candidate; invalid intent simulates none',()=>{
 const g=E.createFourPosition(denseFixture(E,'cross')),legal=E.fourLegalActions(g),before=JSON.stringify(g),action=legal.find(a=>a.spellId==='bolts');
 assert.equal(legal.filter(a=>a.spellId==='bolts').length,2304);
 const clone=globalThis.structuredClone;let simulated=0;
 globalThis.structuredClone=(value,...args)=>{if(value===g.statusBook)simulated++;return clone(value,...args);};
 try{
  assert.deepEqual(E.applyFourAction(g,{...action,to:'h1'}),{ok:false,code:'ILLEGAL_ACTION'});assert.equal(simulated,0);
  assert.ok(E.applyFourAction(g,action).ok);assert.equal(simulated,1);
 }finally{globalThis.structuredClone=clone;}
 assert.equal(JSON.stringify(g),before);
});
