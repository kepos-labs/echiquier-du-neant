import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Run the actual client journal functions in isolation, using a minimal DOM and
// explicit deferred responses. No browser, polling timer, SQLite or network.
const source=readFileSync(new URL('../server/ui/private-client.mjs',import.meta.url),'utf8');
const start=source.indexOf('async function loadJournal(){'),end=source.indexOf('function returnFromHistoryControl(){',start);
assert.ok(start>=0&&end>start,'client journal functions available');
function harness(){
 const nodes={journalRetry:{hidden:true},journalStatus:{textContent:''},eventLog:{rows:[],replaceChildren(...rows){this.rows=rows;},prepend(row){this.rows.unshift(row);}}};
 const requests=[];const request=()=>new Promise(resolve=>requests.push(resolve));
 const context=vm.createContext({AbortController,request,$:id=>nodes[id]});
 vm.runInContext(`let session={code:'TEST',seat:'w'},state={round:1,seq:3,game:{},lastEvent:{seq:3}},online=true,journalController=null,journalFailed=false,journalKey='TEST:1',journalSeq=0,historyPreview=null;const journalRows=new Map();const historyKey=()=>session.code+':'+state.round;const historyRoute=tail=>'/rooms/'+session.code+'/history/'+state.round+'/'+tail;const journalRow=e=>{journalRows.set(e.seq,e.seq);return e.seq;};const renderMatch=()=>renderJournal();function clearHistoryPreview(){} function resetJournal(){throw Error('unexpected reset');}\n`+source.slice(start,end),context);
 const run=code=>vm.runInContext(code,context);
 return{nodes,requests,run,status:()=>JSON.parse(run('JSON.stringify({journalSeq,journalFailed,loading:!!journalController,keys:[...journalRows.keys()]})'))};
}
const list=seq=>({roomCode:'TEST',round:1,seq,entries:Array.from({length:seq},(_,i)=>({seq:seq-i}))});

test('valid list ahead of live does not expose future rows or permanently disable journal',async()=>{
 const h=harness(),p=h.run('loadJournal()');assert.equal(h.requests.length,1);
 const ahead=list(4);h.requests[0](ahead);await p;
 assert.deepEqual(h.nodes.eventLog.rows,[3,2,1]);assert.deepEqual(h.status(),{journalSeq:3,journalFailed:false,loading:false,keys:[3,2,1]});assert.equal(h.requests.length,1);assert.equal(h.nodes.journalRetry.hidden,true);assert.equal(ahead.entries.length,4);
 h.run('state={...state,seq:4,lastEvent:{seq:4}};renderJournal()');
 assert.deepEqual(h.nodes.eventLog.rows,[4,3,2,1]);assert.equal(h.status().journalSeq,4);assert.equal(h.requests.length,1);
});
test('ahead by two actions waits for live, then one catch-up read; malformed list still fails closed',async()=>{
 const h=harness(),p=h.run('loadJournal()');h.requests[0](list(5));await p;
 assert.deepEqual(h.nodes.eventLog.rows,[3,2,1]);assert.equal(h.requests.length,1);
 h.run('state={...state,seq:5,lastEvent:{seq:5}};renderJournal()');assert.equal(h.requests.length,2);
 h.requests[1](list(5));await new Promise(r=>setImmediate(r));assert.deepEqual(h.nodes.eventLog.rows,[5,4,3,2,1]);assert.equal(h.status().journalFailed,false);assert.equal(h.requests.length,2);
 const bad=harness(),q=bad.run('loadJournal()');bad.requests[0]({...list(4),entries:[{seq:4},{seq:3},{seq:1},{seq:1}]});await q;assert.equal(bad.status().journalFailed,true);assert.equal(bad.nodes.journalRetry.hidden,false);assert.deepEqual(bad.nodes.eventLog.rows,[]);
});
test('a stale history list cannot regress below the live sequence at dispatch or trigger a hot retry loop',async()=>{
 const h=harness(),p=h.run('loadJournal()');
 h.requests[0](list(1));await p;
 assert.equal(h.requests.length,1,'unexpected stale response requires explicit retry, never immediate re-request');
 assert.equal(h.status().journalFailed,true);assert.equal(h.nodes.journalRetry.hidden,false);
 assert.deepEqual(h.nodes.eventLog.rows,[]);
 const retry=h.run('loadJournal()');h.requests[1](list(3));await retry;
 assert.equal(h.status().journalFailed,false);assert.equal(h.requests.length,2);
 assert.deepEqual(h.nodes.eventLog.rows,[3,2,1]);
});
test('a genuinely delayed list matching its dispatch sequence may catch up once after a live advance',async()=>{
 const h=harness(),p=h.run('loadJournal()');
 h.run('state={...state,seq:5,lastEvent:{seq:5}};renderJournal()');
 assert.equal(h.requests.length,1);
 h.requests[0](list(3));await p;
 assert.equal(h.status().journalFailed,false);assert.equal(h.requests.length,2);
 assert.deepEqual(h.nodes.eventLog.rows,[3,2,1]);
 h.requests[1](list(5));await new Promise(r=>setImmediate(r));
 assert.equal(h.status().journalFailed,false);assert.equal(h.requests.length,2);
 assert.deepEqual(h.nodes.eventLog.rows,[5,4,3,2,1]);
});
