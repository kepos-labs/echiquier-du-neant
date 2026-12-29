import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {startPrivateServer} from '../server/private-server.mjs';

test('black host, complementary seat, same lobby rematch and camp exchange',async t=>{
 const app=await startPrivateServer();t.after(()=>app.close());
 async function request(url,body,token,status=200){
  const res=await fetch(app.url+url,{method:body?'POST':'GET',headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await res.json();assert.equal(res.status,status,JSON.stringify(data));return data;
 }
 const claim=randomBytes(32).toString('base64url'),guestClaim=randomBytes(32).toString('base64url');
 const creation={version:1,preset:'intro',hostColor:'b',claim};
 const host=await request('/rooms',creation,null,201);
 assert.equal(host.seat,'b');assert.equal(host.state.seats.w,null);assert.equal(host.state.hostSeat,'b');
 const path='/rooms/'+host.roomCode,join={version:1,claim:guestClaim};
 assert.equal((await request('/rooms',creation,null,201)).seatToken,host.seatToken);
 const guest=await request(path+'/join',join,null,201);
 assert.equal(guest.seat,'w');
 assert.equal((await request(path+'/join',join,null,201)).seatToken,guest.seatToken);
 let state=guest.state;
 const cmd=(type,extra={})=>({version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type,...extra});
 async function step(player,type,extra={}){state=await request(path+'/commands',cmd(type,extra),player.seatToken);return state;}
 await request(path+'/commands',cmd('SET_SIDE',{color:'w'}),guest.seatToken,403);
 await step(host,'SELECT_FRAME',{frame:'mag'});await step(guest,'SELECT_FRAME',{frame:'volt'});
 await step(host,'SET_READY',{ready:true});await step(guest,'SET_READY',{ready:true});
 assert.equal(state.status,'playing');assert.equal(state.game.players.b.frame,'mag');assert.equal(state.turn,'w');
 await step(guest,'RESIGN');await step(host,'SET_REMATCH',{accept:true});
 const second=cmd('SET_REMATCH',{accept:true});state=await request(path+'/commands',second,guest.seatToken);
 assert.equal(state.status,'lobby');assert.equal(state.roomCode,host.roomCode);assert.equal(state.round,2);assert.equal(state.game,null);
 assert.equal(state.seats.w.ready,false);assert.equal(state.seats.b.ready,false);
 assert.equal((await request(path+'/commands',second,guest.seatToken)).duplicate,true);
 await step(guest,'SET_READY',{ready:true});const swap=cmd('SET_SIDE',{color:'w'});
 state=await request(path+'/commands',swap,host.seatToken);
 assert.equal(state.localSeat,'w');assert.equal(state.hostSeat,'w');assert.equal(state.seats.w.frame,'mag');assert.equal(state.seats.b.frame,'volt');assert.equal(state.seats.b.ready,false);
 assert.equal((await request(path+'/commands',swap,host.seatToken)).duplicate,true);
 assert.equal((await request(path+'/commands',second,guest.seatToken)).duplicate,true);
 assert.equal((await request(path,undefined,guest.seatToken)).localSeat,'b');
 assert.equal((await request('/rooms',creation,null,201)).seatToken,host.seatToken);
 assert.equal((await request(path+'/join',join,null,201)).seatToken,guest.seatToken);
 await step(host,'SELECT_FRAME',{frame:'excalibur'});await step(guest,'SET_READY',{ready:true});await step(host,'SET_READY',{ready:true});
 assert.equal(state.status,'playing');assert.equal(state.round,2);assert.equal(state.game.players.w.frame,'excalibur');assert.equal(state.game.players.b.frame,'volt');
 assert.equal(state.seq,0);assert.equal(state.turn,'w');
});
