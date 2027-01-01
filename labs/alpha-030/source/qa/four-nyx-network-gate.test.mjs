import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {startFourServer} from '../server/four-server.mjs';
import {FOUR_STARTER_KITS} from '../public/echiquier/four-engine.mjs';
test('Nyx is not admitted by the actual private starter arbiter, even with its starter gate opened',async()=>{
 const app=await startFourServer({port:0,serveGame:true,enableStarters:true});
 const request=async(path,body,token)=>fetch(app.url+'/api/four'+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 try{
  assert.deepEqual(Object.keys(FOUR_STARTER_KITS),['mag','volt','excalibur']);
  const create=await request('/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(create.status,201);
  const {roomCode,seatToken,state}=await create.json();
  const refused=await request('/rooms/'+roomCode+'/commands',{type:'SET_KIT',kit:'nyx',actionId:randomUUID(),expectedVersion:state.roomVersion},seatToken);
  assert.equal(refused.status,422);assert.match(JSON.stringify(await refused.json()),/KIT_UNAVAILABLE/);
  const resync=await request('/rooms/'+roomCode,undefined,seatToken);assert.deepEqual(await resync.json(),state);
  const page=await(await fetch(app.url+'/echiquier/four/')).text();assert.doesNotMatch(page,/Nyx/i);
  const ui=await readFile(new URL('../public/echiquier/four/four-ui.mjs',import.meta.url),'utf8');assert.match(ui,/FOUR_STARTER_KITS/);assert.doesNotMatch(ui,/experimentalKits\s*:\s*true/);
 }finally{await app.close();}
});
