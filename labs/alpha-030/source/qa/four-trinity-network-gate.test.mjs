import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startFourServer} from '../server/four-server.mjs';
test('Trinity remains unavailable in actual starter arbiter with gate enabled',async()=>{
 const app=await startFourServer({port:0,serveGame:true,enableStarters:true});
 const request=async(path,body,token)=>fetch(app.url+'/api/four'+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 try{
  const create=await request('/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(create.status,201);
  const {roomCode,seatToken,state}=await create.json();
  const refused=await request('/rooms/'+roomCode+'/commands',{type:'SET_KIT',kit:'trinity',actionId:randomUUID(),expectedVersion:state.roomVersion},seatToken);
  assert.equal(refused.status,422);assert.match(JSON.stringify(await refused.json()),/KIT_UNAVAILABLE/);
  const sync=await request('/rooms/'+roomCode,undefined,seatToken);assert.deepEqual(await sync.json(),state);
  const dep=await fetch(app.url+'/echiquier/four-kit-trinity.mjs?v=25.0');assert.equal(dep.status,200,'static dependency only for existing UI graph');
 }finally{await app.close();}
});
