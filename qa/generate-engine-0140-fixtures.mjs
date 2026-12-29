// Reproduce only synthetic legacy game fixtures from a clean, exact checkout.
// Usage: node qa/generate-engine-0140-fixtures.mjs <legacy checkout> qa/fixtures/engine-0140.json
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const sourceCommit='1f6da29a96c43bbf1dd71067e4684c75d701a603';
assert.ok(process.argv[2],'Explicit legacy checkout required');
const legacy=path.resolve(process.argv[2]);
const git=(...args)=>execFileSync('git',['-C',legacy,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),sourceCommit);
assert.equal(git('status','--porcelain','--untracked-files=all'),'','Legacy source must be clean');
const moduleAt=name=>import(pathToFileURL(path.join(legacy,'public','echiquier',name)).href);
const E=await moduleAt('engine.mjs'),C=await moduleAt('match-codec.mjs'),S=await moduleAt('match-schema.mjs'),V=await moduleAt('ai-replay-verifier.mjs'),A=await moduleAt('ai-replay.mjs');
assert.equal(S.ENGINE_REVISION,'0.14.0');assert.equal(S.CODEC_VERSION,1);
const appVersion=JSON.parse(await readFile(path.join(legacy,'package.json'),'utf8')).version;
assert.equal(appVersion,'0.16.6');
const options={rapid:true,seed:1},now=()=> '2026-12-28T15:40:00.000Z';
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};
const store=A.createAiReplayStore(storage);
async function snapshot(g){const canonical=C.encodeCanonical(g),hydrated=C.decodeCanonical(canonical);assert.equal(C.encodeCanonical(hydrated),canonical);assert.deepEqual(E.snapshot(hydrated),E.snapshot(g));const digest=await C.stateDigest(g);assert.equal(await C.stateDigest(hydrated),digest);return {canonical,digest};}
async function apply(g,from,to,n,label){const r=await C.applyIntent(g,{seat:g.chess.turn(),expectedSeq:n,actionId:`${label}-${n}`,intent:{kind:'move',from,to}});assert.ok(r.ok,r.code);return r;}

// A real 0.14.0 replay: no draw on the third equivalent position due to raw e3.
let ep=E.newGame('excalibur','excalibur',undefined,options);
const initialEP=await snapshot(ep),session=A.createAiReplaySession({game:ep,mode:'cpu',track:'discovery',store,now,matchId:'fixture-0140-ep-cycle'});
const epEntries=[];let afterFirst,afterCycle;
for(const [from,to] of [['e2','e4'],['g8','f6'],['g1','f3'],['f6','g8'],['f3','g1'],['g8','f6'],['g1','f3'],['f6','g8'],['f3','g1']]){
  const r=await apply(ep,from,to,epEntries.length,'legacy-ep');epEntries.push(r.entry);ep=r.state;
  const recorded=session.recordCommittedAction(ep,{seat:r.entry.seat,intent:r.entry.intent});assert.ok(recorded.ok);assert.ok(recorded.storageResult.ok);
  if(epEntries.length===1){afterFirst=await snapshot(ep);assert.equal(ep.chess.fen({forceEnpassantSquare:true}).split(' ')[3],'e3');}
  if(epEntries.length===5){afterCycle=await snapshot(ep);assert.equal(ep.chess.fen({forceEnpassantSquare:true}).split(' ')[3],'-');}
}
assert.equal(E.outcome(ep),null,'legacy inert EP gives a false negative for triple repetition');
assert.equal(ep.seen.get(E.privateRepetitionKey(ep)),2);
const finalEP=await snapshot(ep);assert.equal(await C.stateDigest(await C.replayJournal(initialEP.canonical,epEntries)),finalEP.digest);
assert.ok(session.markInterrupted().ok);const oldAI=session.getMatch();assert.equal(V.verifyAiReplay(oldAI).ok,true);assert.equal(V.verifyAiReplay(oldAI).checkedActions,9);
const oldAIBundle=JSON.parse(store.exportAllJson(now));assert.equal(V.verifyAiReplayBundle(oldAIBundle).ok,true);assert.deepEqual(JSON.parse(store.exportMatchJson(oldAI.matchId)),oldAI);

// A synthetic last-Venari position: mark the piece as the normal Khora
// formation does and re-record the custom baseline before generating actions.
const venari=E.newGame('khora','excalibur','8/8/8/3k4/3N4/8/8/K7 b - - 0 1',options);
venari.fx[venari.ids.d4]={venari:true};venari.seen=new Map([[E.privateRepetitionKey(venari),1]]);
const initialVenari=await snapshot(venari),v=await apply(venari,'d5','d4',0,'legacy-venari');
assert.equal(v.state.team.w.venariPending,3);assert.deepEqual(E.outcome(v.state),{type:'draw',reason:'Rois seuls'});
const finalVenari=await snapshot(v.state);assert.equal(await C.stateDigest(await C.replayJournal(initialVenari.canonical,[v.entry])),finalVenari.digest);

const fixture={sourceCommit,appVersion,engineRevision:S.ENGINE_REVISION,codecVersion:S.CODEC_VERSION,
  ep:{initial:initialEP,afterFirst,afterCycle,final:finalEP,entries:epEntries,outcome:E.outcome(ep),recordedVisits:2},
  venari:{initial:initialVenari,final:finalVenari,entries:[v.entry],outcome:E.outcome(v.state)},
  aiStore:JSON.parse(storage.getItem(A.AI_REPLAY_STORAGE_KEY)),aiBundle:oldAIBundle};
const serialized=JSON.stringify(fixture,null,2)+'\n';
if(process.argv[3])await writeFile(path.resolve(process.argv[3]),serialized,'utf8');
else process.stdout.write(serialized);
