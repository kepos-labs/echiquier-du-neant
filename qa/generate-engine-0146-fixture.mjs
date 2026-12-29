import assert from 'node:assert/strict';
import path from 'node:path';import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {writeFile,readFile} from 'node:fs/promises';
// Actual frozen 0.14.6 source and complete standard-formation replay, never a relabel.
const legacy=path.resolve(process.argv[2]||'.'),sourceCommit='374c484247fde269a14c9403d2ef3641c8b17d58';
const git=(...args)=>execFileSync('git',['-C',legacy,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),sourceCommit);assert.equal(git('status','--porcelain','--untracked-files=all'),'','Legacy source must be clean');
const moduleAt=name=>import(pathToFileURL(path.join(legacy,'public','echiquier',name)).href);
const E=await moduleAt('engine.mjs'),C=await moduleAt('match-codec.mjs'),S=await moduleAt('match-schema.mjs'),V=await moduleAt('ai-replay-verifier.mjs'),A=await moduleAt('ai-replay.mjs');assert.equal(S.ENGINE_REVISION,'0.14.6');assert.equal(S.CODEC_VERSION,1);
const appVersion=JSON.parse(await readFile(path.join(legacy,'package.json'),'utf8')).version,now=()=> '2026-12-29T00:00:00.000Z';
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)},store=A.createAiReplayStore(storage);const opts={rapid:true,seed:9051};
const spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),move=(from,to)=>({kind:'move',from,to});
async function snapshot(g){const canonical=C.encodeCanonical(g),digest=await C.stateDigest(g);assert.equal(C.encodeCanonical(C.decodeCanonical(canonical)),canonical);assert.equal(V.sha256Hex(canonical),digest);return {canonical,digest};}
let g=E.newGame('titania','hildryn',undefined,opts);const initial=await snapshot(g),entries=[],session=A.createAiReplaySession({game:g,mode:'cpu',track:'discovery',store,customFen:false,now,matchId:'fixture-0146-titania-hildryn'});
const intents=[move('e2','e4'),move('e7','e6'),move('d1','f3'),move('a7','a6'),move('f3','f5'),move('h7','h6'),spell('razorwing','f5'),spell('pillage','e6','f5'),move('a2','a3')];let afterFirst;
for(const intent of intents){const r=await C.applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'fixture-0146-'+entries.length,intent});assert.ok(r.ok,JSON.stringify(intent)+' '+r.code);g=r.state;entries.push(r.entry);assert.ok(session.recordCommittedAction(g,{seat:r.entry.seat,intent}).ok);if(entries.length===7){assert.equal(g.fx[g.ids.f5].razor,10);afterFirst=await snapshot(g);}}
assert.equal(g.ply,9);assert.equal(g.fx[g.ids.f5].razor,10);assert.equal(g.fx[g.ids.e6].pillageHeavy,undefined);
assert.equal(E.normalMoves(g,'e6').some(a=>a.to==='f5'),false,'0.14.6 did not distinguish Razorwing geometry from pawn immunity when purging');
session.markInterrupted();const final=await snapshot(g),match=session.getMatch();assert.equal(V.verifyAiReplay(match).ok,true);assert.equal(V.verifyAiReplay(match).checkedActions,entries.length);assert.equal(C.encodeCanonical(await C.replayJournal(initial.canonical,entries)),final.canonical);
const bundle=JSON.parse(store.exportAllJson(now));assert.equal(V.verifyAiReplayBundle(bundle).ok,true);
const result={sourceCommit,appVersion,engineRevision:S.ENGINE_REVISION,codecVersion:S.CODEC_VERSION,cases:[{id:'titania-hildryn',initial,afterFirst,final,entries,match}],aiStore:JSON.parse(storage.getItem(A.AI_REPLAY_STORAGE_KEY)),aiBundle:bundle};
const serialized=JSON.stringify(result,null,2)+'\n';if(process.argv[3])await writeFile(path.resolve(process.argv[3]),serialized,'utf8');else process.stdout.write(serialized);
