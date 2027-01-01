import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {FRAMES,FRAME_TIERS,FORMATIONS} from '../public/echiquier/engine.mjs';
import {FOUR_SEATS,FOUR_MODES,FOUR_TOPOLOGIES,FOUR_STARTER_KITS,newFourGame,fourPowerStatus,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {startFourServer} from '../server/four-server.mjs';
const approved=['mag','volt','excalibur'];
const all=Object.keys(FRAMES),locked=all.filter(id=>!approved.includes(id));
test('exact canonical 67-frame/201-power catalog, not a four-player admission claim',()=>{
 assert.equal(all.length,67);assert.equal(new Set(FRAME_TIERS.flatMap(t=>t.keys)).size,67);
 assert.deepEqual(FRAME_TIERS.map(t=>t.keys.length),[3,14,24,21,5]);
 const spells=all.flatMap(id=>FRAMES[id].spells.map(sp=>sp.id));assert.equal(spells.length,201);assert.equal(new Set(spells).size,201);
 assert.deepEqual(Object.keys(FORMATIONS).sort(),[...all].sort());
 assert.deepEqual(Object.keys(FOUR_STARTER_KITS),approved);
 for(const id of approved)for(const sp of FRAMES[id].spells){const actual=FOUR_STARTER_KITS[id].spells.find(x=>x.id===sp.id);for(const k of ['id','name','uses','cd','unlock'])assert.equal(actual[k],sp[k],id+':'+sp.id+':'+k);}
});
test('all 64 not-yet-certified frames refuse native selection on every map, orientation and mode',()=>{
 let attempts=0;for(const id of locked)for(const topology of FOUR_TOPOLOGIES)for(const mode of FOUR_MODES)for(const seat of FOUR_SEATS){
  assert.throws(()=>newFourGame({topology,mode,firstSeat:seat,kits:{[seat]:id}}),/kit/i,id+':'+topology+':'+mode+':'+seat);attempts++;
 }assert.equal(attempts,64*8*2*4);
});
test('each of the three admitted starters starts independently in all 64 configurations; other camps classical',()=>{
 let count=0;for(const id of approved)for(const topology of FOUR_TOPOLOGIES)for(const mode of FOUR_MODES)for(const seat of FOUR_SEATS){
  const g=newFourGame({topology,mode,firstSeat:seat,kits:{[seat]:id}});assert.equal(g.turn,seat);
  assert.equal(g.active.length,4);assert.ok(FOUR_SEATS.every(c=>!fourIsCheck(g,c)));
  for(const c of FOUR_SEATS)assert.equal(fourPowerStatus(g,c).length,c===seat?3:0);
  count++;
 }assert.equal(count,3*8*2*4);
});
test('real authoritative server refuses every unadmitted frame without changing lobby version or readiness',async t=>{
 const app=await startFourServer({enableStarters:true});t.after(()=>app.close());
 const rpc=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return{status:r.status,...await r.json()}};
 const room=await rpc('POST','/rooms',{mode:'ffa',topology:'cross',ruleset:'starters'});assert.equal(room.status,201);
 const path='/rooms/'+room.roomCode,base=room.state.roomVersion;
 for(const id of locked){const r=await rpc('POST',path+'/commands',{type:'SET_KIT',kit:id,actionId:randomUUID(),expectedVersion:base},room.seatToken);assert.equal(r.status,422,id);}
 const got=await rpc('GET',path,null,room.seatToken);assert.equal(got.roomVersion,base);assert.equal(got.seats.find(x=>x.seat===room.seat).kit,null);
});