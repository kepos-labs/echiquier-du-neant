import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as E from '../public/echiquier/engine.mjs';
import {encodeCanonical,decodeCanonical,replayJournal,applyIntent} from '../public/echiquier/match-codec.mjs';
import {verifyAiReplay} from '../public/echiquier/ai-replay-verifier.mjs';
import {createAiReplaySession} from '../public/echiquier/ai-replay.mjs';
import {FORMATION_NOTES} from '../public/echiquier/draft-overlays.mjs';
const historical=JSON.parse(await readFile(new URL('./fixtures/nidus-pre-balance.json',import.meta.url),'utf8'));
assert.equal(historical.sourceCommit,'43d10067db51c7e62df2b3db3582195036776e67');
const count=(g,c)=>{const a=g.chess.board().flat().filter(p=>p?.color===c);return Object.fromEntries([..."pnbrqk"].map(k=>[k,a.filter(p=>p.type===k).length]));};
const material=x=>x.p+3*(x.n+x.b)+5*x.r+9*x.q;
assert.equal(E.FORMATIONS.nidus,'RNBNKBNR');
const moved=['a','b','d','e','g','h'];
for(const c of ['w','b']){
 const g=E.newGame(c==='w'?'nidus':'mag',c==='b'?'nidus':'mag',undefined,{seed:1});
 const n=c==='w'?'1':'8',r=c==='w'?'3':'6';assert.deepEqual(count(g,c),{p:14,n:3,b:2,r:2,q:0,k:1});assert.equal(material(count(g,c)),39);
 assert.equal(g.chess.get('d'+n).type,'n');assert.equal(g.chess.get('a'+n).type,'r');assert.equal(g.chess.get('h'+n).type,'r');
 assert.equal(g.chess.fen().split(' ')[2],'KQkq');
 if(c==='b')assert.ok(E.playMove(g,'e2','e4'));
 for(const file of moved){const s=file+r;assert.equal(g.chess.get(s)?.type,'p',s);assert.equal(g.fx[g.ids[s]].hasMoved,true,s);assert.equal(E.normalMoves(g,s).some(m=>m.to===file+(c==='w'?'5':'4')),false,s+' no double step');}
 for(const file of ['c','f'])assert.equal(g.chess.get(file+r),undefined);
 for(const f of Object.keys(E.FRAMES)){const h=E.newGame(c==='w'?'nidus':f,c==='b'?'nidus':f,undefined,{seed:1});assert.equal(E.isCheck(h,'w'),false,`initial check white ${c} vs ${f}`);assert.equal(E.isCheck(h,'b'),false,`initial check black ${c} vs ${f}`);}
}
assert.match(E.FRAMES.nidus.desc,/2 Tours, 3 Cavaliers et 14 Pions/);assert.match(FORMATION_NOTES.nidus,/14 pions/);assert.match(FORMATION_NOTES.nidus,/a3\/b3\/d3\/e3\/g3\/h3/);
const solo=await readFile(new URL('../public/echiquier/game.mjs',import.meta.url),'utf8');assert.ok(solo.includes(FORMATION_NOTES.nidus),'selection and codex formation copy identical');
// Both camps retain the classical optional sixth-rank mutation; a spell cannot mutate.
for(const c of ['w','b']){const g=c==='w'?E.newGame('nidus','volt','4k3/8/8/4P3/8/8/8/4K3 w - - 0 1',{rapid:true}):E.newGame('volt','nidus','4k3/8/8/8/4p3/8/8/4K3 b - - 0 1',{rapid:true});const from=c==='w'?'e5':'e4',to=c==='w'?'e6':'e3';assert.deepEqual(E.normalMoves(g,from).filter(m=>m.to===to).map(m=>m.promotion).sort(),['n','p']);const classical=E.newGame(g.frames.w,g.frames.b,g.chess.fen(),{rapid:true});assert.ok(E.playMove(classical,from,to,'n'));assert.equal(classical.chess.get(to).type,'n');assert.ok(E.playSpell(g,'virulence',from,from));assert.equal(g.chess.get(to).type,'p');}
console.log('PASS Nidus 39 material, mirrored 14P/3N/2B/2R, castling rights, advanced single step, 134 pairings no initial check, mutation and UI copy');
for(const entry of historical.cases){const oldBytes=JSON.stringify(entry);assert.equal(E.startFen(entry.w,entry.b,true),entry.match.initial.fen);
 // The historical proof remains valid on exact 350c4b9 only. Current revision must not silently replay it.
 assert.equal(JSON.parse(entry.initial)[2],'0.14.1');assert.throws(()=>decodeCanonical(entry.initial),/Unsupported private snapshot version/);await assert.rejects(replayJournal(entry.initial,entry.entries),/Unsupported private snapshot version/);
 const result=verifyAiReplay(entry.match);assert.equal(result.ok,false);assert.equal(result.checkedActions,0);assert.equal(result.anomaly.code,'UNSUPPORTED_VERSION');
 const spoofLegacy=E.newGame(entry.w,entry.b,undefined,{seed:42,legacyNidusFormation:true});const spoofMatch=createAiReplaySession({game:spoofLegacy,mode:'cpu',customFen:false,matchId:'not-a-current-default',now:()=> '2026-12-28T16:00:00.000Z'}).getMatch();assert.equal(verifyAiReplay(spoofMatch).anomaly.code,'INITIAL_STATE_MISMATCH','legacy deployment cannot claim current default');
 // The existing explicit custom FEN route remains distinct, never a default legacy selector.
 const arbitraryFen=entry.match.initial.fen.replace(' w ',' b '),arbitrary=E.newGame(entry.w,entry.b,arbitraryFen,{seed:42});
 const spoof=createAiReplaySession({game:arbitrary,mode:'cpu',customFen:false,matchId:'not-a-default',now:()=> '2026-12-28T16:00:00.000Z'}).getMatch();assert.equal(verifyAiReplay(spoof).anomaly.code,'INITIAL_STATE_MISMATCH');
 const honestCustom=createAiReplaySession({game:arbitrary,mode:'cpu',customFen:true,matchId:'honest-custom',now:()=> '2026-12-28T16:00:00.000Z'}).getMatch();assert.equal(verifyAiReplay(honestCustom).ok,true);assert.equal(JSON.stringify(entry),oldBytes);
}
// New default AI with special opponent (initial typed effects must be set normally).
for(const [w,b,moves] of [['nidus','atlas',['a3a4','e7e6','b3b4','b7b5']],['mirage','nidus',['e2e4','a6a5','g2g4','b6b5']],['nidus','nidus',['a3a4','h6h5','b3b4','g6g5']]]){let g=E.newGame(w,b,undefined,{seed:42});const initial=encodeCanonical(g),entries=[],session=createAiReplaySession({game:g,mode:'cpu',track:'discovery',matchId:'fixture-nidus-new-'+w+'-'+b,now:()=> '2026-12-28T16:00:00.000Z'});for(const move of moves){const intent={kind:'move',from:move.slice(0,2),to:move.slice(2)},seat=g.chess.turn();const result=await applyIntent(g,{seat,expectedSeq:entries.length,actionId:'fixture-new-'+entries.length,intent});assert.ok(result.ok,move+' '+result.code);g=result.state;entries.push(result.entry);assert.ok(session.recordCommittedAction(g,{seat,intent}).ok)}session.markInterrupted();assert.equal(verifyAiReplay(session.getMatch()).ok,true);assert.equal(encodeCanonical(await replayJournal(initial,entries)),encodeCanonical(g));}
console.log('PASS historical 0.14.1 Nidus archives fail closed; new canonical+AI replays, both colors, typed opponents, default spoof rejection');
