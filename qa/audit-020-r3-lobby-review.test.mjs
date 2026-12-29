import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,basename} from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';
import {createDeterministicClientEnv} from './private-sync-vm.mjs';
const secret=()=>randomBytes(32).toString('base64url');
async function api(app,path,body,token){const res=await fetch(app.url+path,{method:body?'POST':'GET',headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:res.status,body:await res.json()};}
const cmd=(type,v,extra={},id=randomUUID())=>({version:1,actionId:id,expectedVersion:v,type,...extra});
async function ok(app,path,body,token,status=200){const res=await api(app,path,body,token);assert.equal(res.status,status,JSON.stringify(res.body));return res.body;}
for(const color of ['w','b'])test(`modern ${color}: swap before join, restart, stable independent identities and receipt collisions`,async()=>{
 const dir=await mkdtemp(join(tmpdir(),'void-r3-lobby-'));let app;const db=join(dir,'rooms.sqlite');
 try{
  app=await startPrivateServer({dbPath:db});const creation={version:1,preset:'intro',hostColor:color,claim:secret()},joinBody={version:1,claim:secret()};
  const h=await ok(app,'/rooms',creation,null,201),path='/rooms/'+h.roomCode,route=path+'/commands',other=color==='w'?'b':'w';
  const swap=cmd('SET_SIDE',0,{color:other});let state=await ok(app,route,swap,h.seatToken);assert.equal(state.localSeat,other);assert.equal(state.seats[color],null);
  assert.equal((await api(app,'/rooms',{...creation,hostColor:other})).body.error,'CLAIM_CONFLICT');
  assert.equal((await api(app,'/rooms',{version:1,preset:'intro',claim:creation.claim})).body.error,'CLAIM_CONFLICT');
  await app.close();app=await startPrivateServer({dbPath:db});const recovered=await ok(app,'/rooms',creation,null,201);assert.equal(recovered.seat,other);assert.equal(recovered.seatToken,h.seatToken);
  const same=await ok(app,route,swap,h.seatToken);assert.equal(same.duplicate,true);assert.equal(same.localSeat,other);assert.equal(same.acceptedVersion,1);
  const g=await ok(app,path+'/join',joinBody,null,201);assert.equal(g.seat,color);assert.notEqual(h.seatToken,g.seatToken);
  assert.equal((await api(app,path+'/join',{version:1,claim:creation.claim})).body.error,'ROOM_FULL');
  assert.equal((await api(app,route,cmd('SET_SIDE',g.state.roomVersion,{color:other}),g.seatToken)).body.error,'HOST_ONLY');
  assert.equal((await api(app,route,cmd('SET_CONFIG',g.state.roomVersion,{preset:'all-safe'}),g.seatToken)).body.error,'HOST_ONLY');
  // An ID is scoped to the participant identity, not current colour. The other participant reusing that exact ID can still make a distinct valid command.
  const hSelect=cmd('SELECT_FRAME',g.state.roomVersion,{frame:'mag'},swap.actionId);assert.equal((await api(app,route,hSelect,h.seatToken)).body.error,'ACTION_ID_CONFLICT');
  const gSelect=cmd('SELECT_FRAME',g.state.roomVersion,{frame:'volt'},swap.actionId);state=await ok(app,route,gSelect,g.seatToken);assert.equal(state.seats[color].frame,'volt');
  state=await ok(app,route,cmd('SELECT_FRAME',state.roomVersion,{frame:'mag'}),h.seatToken);
  state=await ok(app,route,cmd('SET_SIDE',state.roomVersion,{color}),h.seatToken);assert.equal(state.localSeat,color);assert.equal(state.seats[other].frame,'volt');
  await app.close();app=await startPrivateServer({dbPath:db});assert.equal((await ok(app,path+'/join',joinBody,null,201)).seatToken,g.seatToken);assert.equal((await ok(app,path+'/join',joinBody,null,201)).seat,other);
  const duplicate=await ok(app,route,gSelect,g.seatToken);assert.equal(duplicate.duplicate,true);assert.equal(duplicate.localSeat,other);assert.equal(duplicate.seats[other].frame,'volt');
  assert.equal((await ok(app,path,undefined,h.seatToken)).hostSeat,color);
 }finally{await app?.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('void-r3-lobby-'));await rm(dir,{recursive:true,force:true});}
});
test('race swap versus last ready: exactly one commit, no split camp or double match',async t=>{
 const app=await startPrivateServer();t.after(()=>app.close());for(const first of ['swap','ready']){
  const h=await ok(app,'/rooms',{version:1,preset:'intro',hostColor:'b'},null,201),p='/rooms/'+h.roomCode,r=p+'/commands';const g=await ok(app,p+'/join',{version:1},null,201);let state=g.state;
  state=await ok(app,r,cmd('SELECT_FRAME',state.roomVersion,{frame:'mag'}),h.seatToken);state=await ok(app,r,cmd('SELECT_FRAME',state.roomVersion,{frame:'volt'}),g.seatToken);state=await ok(app,r,cmd('SET_READY',state.roomVersion,{ready:true}),h.seatToken);
  const v=state.roomVersion,swap=()=>api(app,r,cmd('SET_SIDE',v,{color:'w'}),h.seatToken),ready=()=>api(app,r,cmd('SET_READY',v,{ready:true}),g.seatToken);
  const responses=await Promise.all(first==='swap'?[swap(),ready()]:[ready(),swap()]);assert.deepEqual(responses.map(x=>x.status).sort(),[200,409]);assert.equal(responses.find(x=>x.status===409).body.error,'STALE_STATE');
  const hv=await ok(app,p,undefined,h.seatToken),gv=await ok(app,p,undefined,g.seatToken);assert.equal(hv.roomVersion,v+1);assert.notEqual(hv.localSeat,gv.localSeat);assert.equal(hv.hostSeat,hv.localSeat);assert.equal(hv.seats[hv.localSeat].frame,'mag');assert.equal(gv.seats[gv.localSeat].frame,'volt');
  if(hv.status==='lobby'){assert.equal(hv.localSeat,'w');assert.equal(hv.seats.w.ready,false);assert.equal(hv.seats.b.ready,false);}else{assert.equal(hv.status,'playing');assert.equal(hv.localSeat,'b');assert.equal(hv.game.players.b.frame,'mag');assert.equal(hv.turn,'w');assert.equal((await api(app,r,cmd('SET_SIDE',hv.roomVersion,{color:'w'}),h.seatToken)).body.error,'NOT_LOBBY');}
 }
});
test('legacy persisted room keeps white host and immediate rematch with same tokens; modern gate does not rewrite it',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'void-r3-lobby-')),db=join(dir,'rooms.sqlite');let app=await startPrivateServer({dbPath:db});t.after(async()=>{await app.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('void-r3-lobby-'));await rm(dir,{recursive:true,force:true});});const claim=secret(),h=await ok(app,'/rooms',{version:1,preset:'intro',claim},null,201),p='/rooms/'+h.roomCode,r=p+'/commands';assert.equal(h.state.hostSeat,undefined);const g=await ok(app,p+'/join',{version:1,claim:secret()},null,201);let state=g.state;
 await app.close();app=await startPrivateServer({dbPath:db});assert.equal((await ok(app,p,undefined,h.seatToken)).hostSeat,undefined);assert.equal((await ok(app,'/rooms',{version:1,preset:'intro',claim},null,201)).seatToken,h.seatToken);
 assert.equal((await api(app,r,cmd('SET_SIDE',state.roomVersion,{color:'b'}),h.seatToken)).body.error,'NOT_LOBBY');
 for(const [a,type,data] of [[h,'SELECT_FRAME',{frame:'mag'}],[g,'SELECT_FRAME',{frame:'volt'}],[h,'SET_READY',{ready:true}],[g,'SET_READY',{ready:true}],[h,'RESIGN',{}],[h,'SET_REMATCH',{accept:true}],[g,'SET_REMATCH',{accept:true}]])state=await ok(app,r,cmd(type,state.roomVersion,data),a.seatToken);
 assert.equal(state.status,'playing');assert.equal(state.hostSeat,undefined);assert.equal(state.round,2);assert.equal((await ok(app,p,undefined,h.seatToken)).localSeat,'w');
});
test('client refuses conflicting localSeat in initial modern admission while preserving the original claim',async t=>{
 const app=await startPrivateServer();t.after(()=>app.close());let corrupted=0;
 const client=createDeterministicClientEnv({origin:app.url,fetchHook:async(path,opts,run)=>{const response=await run();if(path!=='/rooms'||opts.method!=='POST'||!response.ok||corrupted++)return response;const reply=await response.json();reply.seat='b'; // actual white host and projection still say white; token itself is legitimate
  return new Response(JSON.stringify(reply),{status:response.status,headers:response.headers});}});
 await client.runClient();client.getEl('createForm').onsubmit({preventDefault(){}});await client.waitForIdle();assert.equal(corrupted,1);assert.equal(client.sessionStorage.getItem('void-chess.private.session.v1'),null,'inconsistent admission may not become an authenticated browser session');assert.ok(client.sessionStorage.getItem('void-chess.private.session.v1.pending'));
 await client.advanceBy(client.activePollDelay());await client.waitForIdle();const saved=JSON.parse(client.sessionStorage.getItem('void-chess.private.session.v1'));assert.equal(saved.seat,'w');assert.equal(client.getEl('lobby').hidden,false);const attempts=client.fetchCalls.filter(x=>x.method==='POST'&&x.path==='/rooms');assert.equal(attempts.length,2);assert.deepEqual(attempts[0].body,attempts[1].body);
});
test('client keeps participant role when projection is inconsistent, then accepts a genuine swap',async t=>{
 const app=await startPrivateServer();t.after(()=>app.close());const h=await ok(app,'/rooms',{version:1,preset:'intro',hostColor:'w'},null,201),p='/rooms/'+h.roomCode,r=p+'/commands';const g=await ok(app,p+'/join',{version:1},null,201);let malformed=false;
 const client=createDeterministicClientEnv({origin:app.url,initialSession:{code:h.roomCode,seat:'w',token:h.seatToken},fetchHook:async(path,opts,run)=>{const response=await run();if(path!==p||opts.method!=='GET'||!response.ok||!malformed)return response;const reply=await response.json();reply.localSeat='b'; // hostSeat still white, would turn the host into its own guest
 return new Response(JSON.stringify(reply),{status:response.status,headers:response.headers});}});
 await client.runClient();assert.match(client.getEl('localSeat').textContent,/Blancs/);assert.equal(client.getEl('hostSide').hidden,false);
 const selected=await ok(app,r,cmd('SELECT_FRAME',g.state.roomVersion,{frame:'mag'}),h.seatToken);malformed=true;await client.advanceBy(client.activePollDelay());
 assert.equal(JSON.parse(client.sessionStorage.getItem('void-chess.private.session.v1')).seat,'w');assert.equal(client.getEl('hostSide').hidden,false);assert.equal(client.getEl('connection').classList.contains('offline'),true);
 malformed=false;await ok(app,r,cmd('SET_SIDE',selected.roomVersion,{color:'b'}),h.seatToken);await client.advanceBy(client.activePollDelay());await client.waitForIdle();assert.equal(JSON.parse(client.sessionStorage.getItem('void-chess.private.session.v1')).seat,'b');assert.equal(client.getEl('hostSide').hidden,false);assert.match(client.getEl('localSeat').textContent,/Noirs/);assert.equal(client.getEl('connection').classList.contains('offline'),false);
});
test('modern same-room rematch survives restart; previous history and receipts cannot alter new round',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'void-r3-lobby-'));let app;const db=join(dir,'rooms.sqlite');
 try{
  const creation={version:1,preset:'intro',hostColor:'b',claim:secret()},joinBody={version:1,claim:secret()};app=await startPrivateServer({dbPath:db});
  const h=await ok(app,'/rooms',creation,null,201),p='/rooms/'+h.roomCode,r=p+'/commands',g=await ok(app,p+'/join',joinBody,null,201);let state=g.state;
  for(const [a,type,data] of [[h,'SELECT_FRAME',{frame:'mag'}],[g,'SELECT_FRAME',{frame:'volt'}],[h,'SET_READY',{ready:true}],[g,'SET_READY',{ready:true}]])state=await ok(app,r,cmd(type,state.roomVersion,data),a.seatToken);
  const old=cmd('SUBMIT_ACTION',state.roomVersion,{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});state=await ok(app,r,old,g.seatToken);assert.equal((await ok(app,p+'/history/1/list',undefined,h.seatToken)).entries.length,1);
  state=await ok(app,r,cmd('RESIGN',state.roomVersion),h.seatToken);const vote=cmd('SET_REMATCH',state.roomVersion,{accept:true});state=await ok(app,r,vote,h.seatToken);const accept=cmd('SET_REMATCH',state.roomVersion,{accept:true});state=await ok(app,r,accept,g.seatToken);assert.equal(state.status,'lobby');assert.equal(state.round,2);const swap=cmd('SET_SIDE',state.roomVersion,{color:'w'});state=await ok(app,r,swap,h.seatToken);
  await app.close();app=await startPrivateServer({dbPath:db});assert.equal((await ok(app,'/rooms',creation,null,201)).seatToken,h.seatToken);assert.equal((await ok(app,p+'/join',joinBody,null,201)).seatToken,g.seatToken);
  assert.equal((await api(app,p+'/history/1/list',undefined,h.seatToken)).body.error,'HISTORY_ROUND_CHANGED');assert.equal((await api(app,p+'/history/2/list',undefined,h.seatToken)).body.error,'HISTORY_NOT_STARTED');
  assert.equal((await api(app,r,old,g.seatToken)).body.error,'STALE_STATE');for(const [a,body] of [[h,vote],[g,accept],[h,swap]]){const receipt=await ok(app,r,body,a.seatToken);assert.equal(receipt.duplicate,true);assert.equal(receipt.status,'lobby');assert.equal(receipt.round,2);}
  for(const [a,type,data] of [[h,'SELECT_FRAME',{frame:'excalibur'}],[g,'SET_READY',{ready:true}],[h,'SET_READY',{ready:true}]])state=await ok(app,r,cmd(type,state.roomVersion,data),a.seatToken);
  assert.equal(state.status,'playing');assert.equal(state.game.players.w.frame,'excalibur');assert.equal(state.game.players.b.frame,'volt');assert.equal(state.seq,0);assert.equal((await ok(app,p+'/history/2/list',undefined,h.seatToken)).entries.length,0);
 }finally{await app?.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('void-r3-lobby-'));await rm(dir,{recursive:true,force:true});}
});
