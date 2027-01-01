import {test} from 'node:test';import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startFourServer} from '../server/four-server.mjs';
import {FOUR_SEATS,FOUR_MAPS,fourSquareAt} from '../public/echiquier/four-engine.mjs';
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),m=(from,to)=>({kind:'move',from,to}),tp=(from,to)=>({kind:'teleport',from,to});
for(const mode of ['ffa','teams'])for(const ruleset of ['classic','starters'])test(`${mode}/${ruleset} four bearer seats: actual long link, contested exit, restricted pawn, projections and rematch`,async t=>{
 const app=await startFourServer({enableStarters:true});t.after(()=>app.close());
 const api=async(method,path,body=null,token=null)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body===null?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===null?{}:{body:JSON.stringify(body)})});return {http:r.status,...await r.json()};};
 const ok=v=>{assert.ok([200,201].includes(v.http),JSON.stringify(v));return v;};
 const cap=ok(await api('GET','/capabilities'));assert.ok(cap.topologies.includes('archipelago_links'));
 const host=ok(await api('POST','/rooms',{mode,topology:'archipelago_links',ruleset})),path='/rooms/'+host.roomCode,players=[host];
 for(let i=0;i<3;i++)players.push(ok(await api('POST',path+'/join',{})));assert.deepEqual(players.map(p=>p.seat),FOUR_SEATS);
 let state=players.at(-1).state;
 const get=async p=>ok(await api('GET',path,null,p.seatToken));
 const command=async(p,type,extra={},success=true)=>{const result=await api('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);if(success)state=ok(result);return result;};
 if(ruleset==='starters')for(const p of players)await command(p,'SET_KIT',{kit:'volt'});
 for(const p of players)await command(p,'SET_READY',{ready:true});assert.equal(state.game.topology,'archipelago_links');assert.equal(Object.keys(state.game.board).length,64);
 assert.equal(Boolean(state.game.kits),ruleset==='starters');
 const submit=async(p,intent)=>{state=await get(p);assert.ok(state.legal.some(a=>equal(a,intent)),JSON.stringify({turn:state.turn,intent,legal:state.legal}));await command(p,'SUBMIT_ACTION',{intent,expectedSeq:state.seq});};
 let blockExit=true;
 const quiet=async()=>{const p=players.find(p=>p.seat===state.turn);state=await get(p);if(p.seat==='n'){const desired=blockExit?(state.game.board.d13?.seat==='n'&&state.game.board.d13.type==='p'?m('d13','d11'):state.game.board.d11?.seat==='n'&&state.game.board.d11.type==='p'?m('d11','d10'):null):state.game.board.d10?.seat==='n'&&state.game.board.d10.type==='p'?m('d10','d9'):null;if(desired){await submit(p,desired);return;}}const gates=new Set(FOUR_MAPS.archipelago_links.portals.flat());const intent=[3,4,2,5,1,6,0,7].map(i=>m(fourSquareAt(p.seat,i,1),fourSquareAt(p.seat,i,2))).find(a=>!gates.has(a.to)&&state.legal.some(b=>equal(a,b)));assert.ok(intent,'quiet pawn move '+p.seat);await submit(p,intent);};
 const toSouth=async()=>{while(state.turn!=='s')await quiet();};
 await toSouth();await submit(host,m('e2','e4'));await toSouth();
 state=await get(host);assert.equal(state.game.board.e4.type,'p');assert.ok(!state.legal.some(a=>equal(a,tp('e4','j10'))));assert.equal((await command(host,'SUBMIT_ACTION',{expectedSeq:state.seq,intent:tp('e4','j10')},false)).http,422);
 await submit(host,m('j1','i3'));await toSouth();await submit(host,m('i3','j5'));await toSouth();
 state=await get(host);const relay=tp('j5','d10'),id=state.game.board.j5.id;assert.equal(state.game.board.d10.seat,'n');assert.ok(!state.legal.some(a=>equal(a,relay)));assert.equal((await command(host,'SUBMIT_ACTION',{expectedSeq:state.seq,intent:relay},false)).http,422);
 blockExit=false;await submit(host,m('e4','e5'));await toSouth();state=await get(host);assert.equal(state.game.board.d10,undefined);const seq=state.seq;
 assert.ok(state.legal.some(a=>equal(a,relay)));assert.ok(!state.legal.some(a=>equal(a,m('j5','d10'))));
 const outsider=players.find(p=>p!==host);assert.equal((await command(outsider,'SUBMIT_ACTION',{expectedSeq:seq,intent:relay},false)).http,403);
 await submit(host,relay);assert.equal(state.seq,seq+1);assert.equal(state.game.board.d10.id,id);assert.ok(!state.game.board.j5);assert.equal(state.turn,'e');assert.ok(state.lastEvent.events.some(e=>e.kind==='teleport'));
 for(const p of players){const v=await get(p);assert.deepEqual(v.game,state.game);if(p.seat!==state.turn)assert.deepEqual(v.legal,[]);if(ruleset==='starters')assert.equal(v.powers[p.seat].length,3);}
 if(ruleset==='starters'){const east=players[1];state=await get(east);const spell=state.legal.find(a=>a.kind==='spell'&&a.spellId==='speed');assert.ok(spell);await submit(east,spell);assert.equal(state.powers.e.find(x=>x.id==='speed').remaining,2);}
 // Explicit finish then same-room rematch; no new invite, no topology alias.
 if(mode==='teams')await command(host,'ABANDON',{expectedSeq:state.seq});else{for(const p of players.slice(0,3))await command(p,'ABANDON',{expectedSeq:state.seq});}
 assert.equal(state.status,'finished');for(const p of players)await command(p,'SET_REMATCH',{accept:true});assert.equal(state.status,'lobby');assert.equal(state.roomCode,host.roomCode);assert.equal(state.topology,'archipelago_links');assert.equal(state.ruleset,ruleset);assert.equal(state.round,2);
});
