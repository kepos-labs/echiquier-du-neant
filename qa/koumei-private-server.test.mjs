import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {FRAMES} from '../public/echiquier/engine.mjs';
import {startPrivateServer} from '../server/private-server.mjs';
import {decodeCanonical,stateDigest,replayJournal} from '../public/echiquier/match-codec.mjs';
const dir=await mkdtemp(path.join(tmpdir(),'void-koumei-private-')),dbPath=path.join(dir,'rooms.sqlite');let app;
async function call(method,url,body,seatToken){const r=await fetch(app.url+url,{method,headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(seatToken?{authorization:'Bearer '+seatToken}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:r.status,body:await r.json()};}
const post=(url,body,t)=>call('POST',url,body,t),get=(url,t)=>call('GET',url,undefined,t);
const good=(r,status=200)=>{assert.equal(r.status,status,JSON.stringify(r.body));return r.body;};
const privateKoumeiDesc=FRAMES.koumei.desc+" En duel priv\u00e9, les d\u00e9s sont engag\u00e9s par l'arbitre ; leur r\u00e9sultat est affich\u00e9 apr\u00e8s validation du pouvoir.";
function assertRosterDescription(metadata,enabled){assert.equal(metadata.koumei.newRoomAvailable,enabled);assert.equal(metadata.koumei.desc,privateKoumeiDesc);for(const [id,f] of Object.entries(FRAMES)){if(id!=='koumei')assert.equal(metadata[id].desc,f.desc,id);assert.deepEqual(metadata[id].spells.map(sp=>sp.desc),f.spells.map(sp=>sp.desc),id);}}
function noSecrets(x){const deny=['privateRollsV1','privateRollsV2','rngSeed','rollIndex','seen','rewardSeed','canonical','initialCanonical','stateDigest','beforeDigest','afterDigest','tokenHash'];const traverse=v=>{if(v&&typeof v==='object')for(const [k,val] of Object.entries(v)){assert.ok(!deny.includes(k),k);traverse(val);}};traverse(x);}
function readRoom(code){const db=new DatabaseSync(dbPath,{readOnly:true});try{return JSON.parse(db.prepare('SELECT body FROM rooms WHERE code=?').get(code).body)}finally{db.close();}}
function journal(code){const db=new DatabaseSync(dbPath,{readOnly:true});try{return db.prepare('SELECT entry FROM journal WHERE code=? ORDER BY seq').all(code).map(r=>JSON.parse(r.entry))}finally{db.close();}}
try{
 app=await startPrivateServer({dbPath});assertRosterDescription(good(await get('/roster')),false);const disabled=good(await post('/rooms',{version:1,preset:'all-safe'}),201);assert.equal(disabled.state.roster.length,66);assert.ok(!disabled.state.roster.includes('koumei'));await app.close();
 app=await startPrivateServer({dbPath,enableKoumei:true});const metadata=good(await get('/roster'));assertRosterDescription(metadata,true);noSecrets(metadata);const standard=good(await post('/rooms',{version:1,preset:'standard'}),201);assert.equal(standard.state.roster.length,62);assert.ok(!standard.state.roster.includes('koumei'));
 assert.equal(good(await get('/rooms/'+disabled.roomCode,disabled.seatToken)).roster.length,66,'old lobby never silently expands');
 const white=good(await post('/rooms',{version:1,preset:'all-safe'}),201);assert.equal(white.state.roster.length,67,'opt-in admits Koumei');assert.ok(white.state.roster.includes('koumei'));
 const room='/rooms/'+white.roomCode,black=good(await post(room+'/join',{version:1}),201),tokens={w:white.seatToken,b:black.seatToken};let state=black.state;
 const send=async(seat,type,extra={},expected=200)=>{const cmd={version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type,...extra};const res=await post(room+'/commands',cmd,tokens[seat]);if(expected===200){state=good(res);noSecrets(state);}else assert.equal(res.status,expected,JSON.stringify(res.body));return cmd;};
 await send('w','SELECT_FRAME',{frame:'koumei'});await send('b','SELECT_FRAME',{frame:'koumei'});await send('w','SET_READY',{ready:true});await send('b','SET_READY',{ready:true});assert.equal(state.status,'playing');
 let saved=readRoom(white.roomCode),initial=saved.initialCanonical,g=decodeCanonical(initial);assert.deepEqual([g.privateRollsV2.w.length,g.privateRollsV2.b.length],[6,6]);assert.equal(g.rollIndex,0);assert.ok([...g.privateRollsV2.w,...g.privateRollsV2.b].every(row=>row.dice.every(n=>n>=1&&n<=6)));
 const move=async(seat,from,to)=>send(seat,'SUBMIT_ACTION',{expectedSeq:state.seq,intent:{kind:'move',from,to}});
 await move('w','e2','e4');await move('b','e7','e5');
 const preOffer=readRoom(white.roomCode).canonical;await send('w','OFFER_DRAW');await send('b','RESPOND_DRAW',{accept:false});assert.equal(readRoom(white.roomCode).canonical,preOffer,'draw offer/decline cannot replace rolls');
 const probesBefore=readRoom(white.roomCode);const probeState=good(await get(room,tokens.w));assert.ok(probeState.legal.some(i=>i.spellId==='kumihimo'));assert.equal(probeState.legal.some(i=>i.spellId==='bunraku'),false);
 for(let retry=0;retry<3;retry++)await send('w','SUBMIT_ACTION',{expectedSeq:state.seq,intent:{kind:'spell',spellId:'bunraku',from:'d4',to:'d4'}},422);
 assert.equal(readRoom(white.roomCode).canonical,probesBefore.canonical);assert.equal(journal(white.roomCode).length,2);
 const intent=probeState.legal.find(i=>i.spellId==='kumihimo');const committed=await send('w','SUBMIT_ACTION',{expectedSeq:state.seq,intent});assert.equal(state.seq,3);assert.deepEqual(state.game.log[2].dice,g.privateRollsV2.w[0].dice);
 const playedHistory=good(await get(room+'/history/1/list',tokens.b));
 assert.deepEqual(playedHistory.entries[0].visible.dice,state.game.log[2].dice);assert.ok(playedHistory.entries.slice(1).every(e=>!Object.hasOwn(e.visible,'dice')));noSecrets(playedHistory);
 const playedBoard=good(await get(room+'/history/1/3',tokens.w));assert.deepEqual(playedBoard.board,state.game.board);noSecrets(playedBoard);
 const duplicate=good(await post(room+'/commands',committed,tokens.w));assert.equal(duplicate.duplicate,true);assert.equal(duplicate.seq,3);noSecrets(duplicate);
 await app.close();app=await startPrivateServer({dbPath,enableKoumei:false});assert.equal(good(await get(room,tokens.w)).status,'playing'); // existing opt-in match survives flag off
 const blackView=good(await get(room,tokens.b));assert.ok(blackView.legal.some(i=>i.spellId==='kumihimo'));const bi=blackView.legal.find(i=>i.spellId==='kumihimo');state=blackView;await send('b','SUBMIT_ACTION',{expectedSeq:state.seq,intent:bi});assert.deepEqual(state.game.log[3].dice,g.privateRollsV2.b[0].dice);
 saved=readRoom(white.roomCode);const final=decodeCanonical(saved.canonical);assert.equal(final.rollIndex,2);assert.deepEqual(final.privateRollsV2,g.privateRollsV2);assert.equal(await stateDigest(await replayJournal(initial,journal(white.roomCode))),await stateDigest(final));
 assert.equal(good(await post('/rooms',{version:1,preset:'all-safe'}),201).state.roster.length,66);assertRosterDescription(good(await get('/roster')),false);
 const preDraw=readRoom(white.roomCode).canonical;await send('w','OFFER_DRAW');await send('b','RESPOND_DRAW',{accept:true});assert.equal(state.status,'finished');assert.equal(readRoom(white.roomCode).canonical,preDraw,'accepted draw leaves committed tape and counters unchanged');
 // Integrated A15b+A20b: a rematch of an admitted Koumei room stays valid after
 // disabling new admissions, resets private tapes/journal, and never replays old actions.
 const oldTape=decodeCanonical(preDraw).privateRollsV2;
 await send('w','SET_REMATCH',{accept:true});assert.equal(state.status,'finished');
 await send('b','SET_REMATCH',{accept:true});assert.equal(state.status,'playing');assert.equal(state.round,2);assert.equal(state.seq,0);assert.equal(state.game.log.length,0);assert.equal(state.roster.length,67);assert.equal(journal(white.roomCode).length,0);
 const fresh=decodeCanonical(readRoom(white.roomCode).canonical);assert.notDeepEqual(fresh.privateRollsV2,oldTape);assert.deepEqual([fresh.privateRollsV2.w.length,fresh.privateRollsV2.b.length],[6,6]);assert.equal(fresh.rollIndex,0);
 assert.equal((await post(room+'/commands',committed,tokens.w)).status,409,'old-round action cannot consume fresh dice');
 await move('w','e2','e4');await move('b','e7','e5');const firstNew=good(await get(room,tokens.w)).legal.find(i=>i.spellId==='kumihimo');assert.ok(firstNew);await send('w','SUBMIT_ACTION',{expectedSeq:state.seq,intent:firstNew});assert.deepEqual(state.game.log[2].dice,fresh.privateRollsV2.w[0].dice);
 console.log('PASS consented Koumei rematch with flag off, fresh tapes, old intent rejection and first committed new-round roll');
 console.log('PASS default-disabled, opt-in 67, both seats committed tape, rejected/duplicate probes, persisted independent seat dice and draw/replay, restart flag off');
}finally{await app?.close();assert.equal(path.dirname(path.resolve(dir)),path.resolve(tmpdir()));assert.ok(path.basename(dir).startsWith('void-koumei-private-'));await rm(dir,{recursive:true,force:true});}
