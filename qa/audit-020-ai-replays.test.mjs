import assert from 'node:assert/strict';
import test from 'node:test';
import {newGame,playMove} from '../public/echiquier/engine.mjs?v=20.0';
import {createAiReplaySession,createAiReplayStore} from '../public/echiquier/ai-replay.mjs?v=20.0';
import {verifyAiReplay,verifyAiReplayBundle} from '../public/echiquier/ai-replay-verifier.mjs?v=20.0';

function fixture(id){
 const g=newGame('mag','volt',undefined,{seed:7}),s=createAiReplaySession({game:g,mode:'cpu',matchId:id});
 assert.ok(playMove(g,'e2','e4'));
 assert.ok(s.recordCommittedAction(g,{seat:'w',intent:{kind:'move',from:'e2',to:'e4'}}).ok);
 return s.getMatch();
}
function corrupt(match){
 const bad=structuredClone(match);
 // Chess accepts this FEN syntactically; the canonical domain forbids a castling right without its rook.
 bad.initial.customFen=true;bad.initial.fen='4k3/8/8/8/8/8/8/4K3 w K - 0 1';
 return bad;
}
test('canonical initial validation is a structured replay refusal, not an exception',()=>{
 const good=fixture('good'),bad=corrupt(good);
 assert.equal(verifyAiReplay(good).ok,true);
 const result=verifyAiReplay(bad);
 assert.equal(result.ok,false);assert.equal(result.anomaly.code,'INITIAL_STATE_MISMATCH');
 assert.equal(result.checkedActions,0);assert.equal(result.anomaly.seq,0);
});
test('bundle isolates rejected initial state and still verifies its healthy peers',()=>{
 let raw=null;const store=createAiReplayStore({getItem:()=>raw,setItem:(_,v)=>{raw=v;}});
 const bad=corrupt(fixture('bad')),good=fixture('good');
 assert.ok(store.saveMatch(good).ok);assert.ok(store.saveMatch(bad).ok);
 const rawBefore=raw,bundle=JSON.parse(store.exportAllJson()),result=verifyAiReplayBundle(bundle);
 assert.equal(result.ok,false);assert.equal(result.totalCount,2);assert.equal(result.verifiedCount,1);
 assert.equal(result.results[0].matchId,'bad');assert.equal(result.results[0].anomaly.code,'INITIAL_STATE_MISMATCH');
 assert.equal(result.results[1].matchId,'good');assert.equal(result.results[1].ok,true);
 assert.equal(raw,rawBefore);
});

test('bundle cannot double-count the same local match identity',()=>{
 let raw=null;const store=createAiReplayStore({getItem:()=>raw,setItem:(_,v)=>{raw=v;}});
 assert.ok(store.saveMatch(fixture('same')).ok);
 const bundle=JSON.parse(store.exportAllJson());bundle.matches.push(structuredClone(bundle.matches[0]));bundle.matchCount=2;
 const result=verifyAiReplayBundle(bundle);
 assert.equal(result.ok,false);assert.equal(result.anomaly.code,'DUPLICATE_MATCH_ID');
 assert.equal(result.verifiedCount,0);
});
import {chooseCpuAction} from '../public/echiquier/cpu-strategy.mjs?v=20.0';
import {outcome} from '../public/echiquier/engine.mjs?v=20.0';
test('all CPU policies refuse a terminal draw that still exposes geometric moves',()=>{
 const g=newGame('mag','volt','4k3/8/8/8/8/8/8/4K3 b - - 0 1',{seed:7});
 assert.equal(outcome(g)?.type,'draw');
 for(const track of ['discovery','progression'])for(const difficulty of ['easy','normal','hard']){
  assert.equal(chooseCpuAction(g,{track,difficulty}),null,`${track}/${difficulty}`);
 }
});
