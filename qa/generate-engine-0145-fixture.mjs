// Record the actual 0.14.5 candidate, not an edited 0.14.6 replay.
import assert from 'node:assert/strict';
import path from 'node:path';import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';import {writeFile,readFile} from 'node:fs/promises';
const legacy=path.resolve(process.argv[2]||'.');const sourceCommit='170b2d93b8dd59c17e448d2534fafd4e3791afed';
const git=(...args)=>execFileSync('git',['-C',legacy,...args],{encoding:'utf8'}).trim();assert.equal(git('rev-parse','HEAD'),sourceCommit);assert.equal(git('status','--porcelain','--untracked-files=all'),'','Legacy source must be clean');
const moduleAt=name=>import(pathToFileURL(path.join(legacy,'public','echiquier',name)).href);
const E=await moduleAt('engine.mjs'),C=await moduleAt('match-codec.mjs'),S=await moduleAt('match-schema.mjs'),V=await moduleAt('ai-replay-verifier.mjs'),A=await moduleAt('ai-replay.mjs');assert.equal(S.ENGINE_REVISION,'0.14.5');assert.equal(S.CODEC_VERSION,1);
const appVersion=JSON.parse(await readFile(path.join(legacy,'package.json'),'utf8')).version,now=()=> '2026-12-28T23:15:00.000Z';
const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)},store=A.createAiReplayStore(storage);const opts={rapid:true,seed:9051};
const spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),move=(from,to)=>({kind:'move',from,to});
async function snapshot(g){const canonical=C.encodeCanonical(g),digest=await C.stateDigest(g);assert.equal(C.encodeCanonical(C.decodeCanonical(canonical)),canonical);assert.equal(V.sha256Hex(canonical),digest);return {canonical,digest};}
let g=E.newGame('loki','nova',undefined,opts);const initial=await snapshot(g),entries=[],session=A.createAiReplaySession({game:g,mode:'cpu',track:'discovery',store,customFen:false,now,matchId:'fixture-0145-loki-nova'});
const intents=[move('a2','a3'),spell('wormhole','e3','f5'),move('e2','e3'),move('a7','a6'),spell('transposition','f5','b2')];let afterFirst;
for(const intent of intents){const r=await C.applyIntent(g,{seat:g.chess.turn(),expectedSeq:entries.length,actionId:'fixture-0145-'+entries.length,intent});assert.ok(r.ok,JSON.stringify(intent)+' '+r.code);g=r.state;entries.push(r.entry);assert.ok(session.recordCommittedAction(g,{seat:r.entry.seat,intent}).ok);if(entries.length===3){assert.equal(g.ids.f5,'w:e2');afterFirst=await snapshot(g);}}
assert.equal(g.ids.b2,'w:e2');assert.equal(g.ids.e3,'w:b2');assert.equal(g.ids.f5,undefined,'0.14.5 incorrectly traverses the portal on Transposition');
session.markInterrupted();const final=await snapshot(g),match=session.getMatch();assert.equal(V.verifyAiReplay(match).ok,true);assert.equal(V.verifyAiReplay(match).checkedActions,entries.length);assert.equal(C.encodeCanonical(await C.replayJournal(initial.canonical,entries)),final.canonical);
const bundle=JSON.parse(store.exportAllJson(now));assert.equal(V.verifyAiReplayBundle(bundle).ok,true);
const result={sourceCommit,appVersion,engineRevision:S.ENGINE_REVISION,codecVersion:S.CODEC_VERSION,cases:[{id:'loki-nova',initial,afterFirst,final,entries,match}],aiStore:JSON.parse(storage.getItem(A.AI_REPLAY_STORAGE_KEY)),aiBundle:bundle};
const serialized=JSON.stringify(result,null,2)+'\n';if(process.argv[3])await writeFile(path.resolve(process.argv[3]),serialized,'utf8');else process.stdout.write(serialized);
