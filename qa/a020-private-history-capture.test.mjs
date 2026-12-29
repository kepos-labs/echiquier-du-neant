import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startPrivateServer} from '../server/private-server.mjs';
import {journalSummary} from '../server/private-history.mjs';
test('A020: authenticated journal identifies the removed ordinary and en passant captures in either camp, including Zephyr seam',async()=>{
 const app=await startPrivateServer({dbPath:':memory:'});
 try{
  const req=async(method,path,body,token)=>{const r=await fetch(app.url+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json();assert.ok(r.ok,JSON.stringify({error:data.error,intent:body?.intent}));return data;};
  for(const [moves,color,target,removed,wFrame='mag',bFrame='volt'] of [
   [[['e2','e4'],['a7','a6'],['e4','e5'],['d7','d5'],['e5','d6']],'b','d6','d5'],
   [[['a2','a3'],['e7','e5'],['a3','a4'],['e5','e4'],['d2','d4'],['e4','d3']],'w','d3','d4'],
   [[['a3','a4'],['b7','b6'],['a4','a5'],['h7','h5'],['a5','h6']],'b','h6','h5','zephyr','excalibur'],
   [[['b2','b3'],['a6','a5'],['b3','b4'],['a5','a4'],['h2','h4'],['a4','h3']],'w','h3','h4','excalibur','zephyr'],
   [[['e2','e4'],['d7','d5'],['e4','d5']],'b','d5','d5']
  ]){
   const w=await req('POST','/rooms',{version:1,preset:'all-safe'}),room='/rooms/'+w.roomCode;
   const b=await req('POST',room+'/join',{version:1});let st=b.state;
   const cmd=async(seat,type,payload={})=>st=await req('POST',room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:st.roomVersion,type,...payload},seat.seatToken);
   for(const [seat,frame] of [[w,wFrame],[b,bFrame]])await cmd(seat,'SELECT_FRAME',{frame});
   for(const seat of [w,b])await cmd(seat,'SET_READY',{ready:true});
   for(let i=0;i<moves.length;i++){
    const [from,to]=moves[i];await cmd(i%2?b:w,'SUBMIT_ACTION',{expectedSeq:i,intent:{kind:'move',from,to}});
   }
   assert.ok(!st.game.board.some(p=>p.square===removed&&p.color===color),'the arbiter actually removed the pawn');
   assert.equal(st.game.players[color].grave.at(-1).type,'p');
   const list=await req('GET',room+'/history/1/list',undefined,w.seatToken);
   assert.equal(list.entries[0].intent.to,target);
   assert.deepEqual(list.entries[0].captures,[{type:'p',color}]);
   assert.deepEqual(st.lastEvent.captures,list.entries[0].captures,'live command/poll projection must match historical list');
   const polled=await req('GET',room,undefined,w.seatToken);
   assert.deepEqual(polled.lastEvent.captures,list.entries[0].captures);
   assert.deepEqual(list.entries.slice(1).flatMap(e=>e.captures),[]);
  }
 }finally{await app.close();}
});
test('A020: an adjacent sacrifice with no successful pawn movement is not an en passant capture',()=>{
 const pawn={id:'victim',type:'p',color:'b',square:'d5'};
 const e={seq:1,seat:'w',intent:{kind:'move',from:'e5',to:'d6'},changes:{players:[{before:{seat:'b',grave:[]},after:{seat:'b',grave:[pawn]}}],pieces:[{before:pawn,after:null}]}};
 assert.deepEqual(journalSummary(e).captures,[]);
});
