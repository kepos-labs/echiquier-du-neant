import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {startPrivateServer} from '../server/private-server.mjs';
import {historicalMoves} from '../server/private-history.mjs';
import {route} from '../worker/private-relay-protocol.mjs';

test('authenticated history lists newest first and reconstructs the exact public board after an accepted action',async()=>{
 const app=await startPrivateServer({dbPath:':memory:',port:0});
 try{
  const req=async(method,path,body,token)=>{const r=await fetch(app.url+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json(),cache:r.headers.get('cache-control')};};
  const ok=(r,code=200)=>{assert.equal(r.status,code,JSON.stringify(r.body));return r.body;};
  const w=ok(await req('POST','/rooms',{version:1,preset:'intro'}),201),room='/rooms/'+w.roomCode;
  const b=ok(await req('POST',room+'/join',{version:1}),201),other=ok(await req('POST','/rooms',{version:1,preset:'intro'}),201);
  let state=b.state;
  const step=async(seat,type,extra={})=>state=ok(await req('POST',room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:state.roomVersion,type,...extra},seat.seatToken));
  const history=room+'/history/1/';
  for(const [seat,frame] of [[w,'mag'],[b,'volt']])await step(seat,'SELECT_FRAME',{frame});
  for(const seat of [w,b])await step(seat,'SET_READY',{ready:true});
  const first=await step(w,'SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});
  const second=await step(b,'SUBMIT_ACTION',{expectedSeq:1,intent:{kind:'spell',spellId:'speed',from:'g7',to:'h5'}});
  assert.equal((await req('GET',history+'list')).status,401);
  assert.equal((await req('GET',history+'1',undefined,other.seatToken)).status,401);
  const list=ok(await req('GET',history+'list',undefined,b.seatToken));
  assert.deepEqual(list.entries.map(e=>e.seq),[2,1]);assert.deepEqual(list.entries[0].intent,second.lastEvent.intent);
  for(const [s,expected] of [[1,first],[2,second]]){
   const response=await req('GET',history+s,undefined,w.seatToken);assert.equal(response.cache,'no-store');const h=ok(response);
   for(const k of ['board','terrain','offboard'])assert.deepEqual(h[k],expected.game[k],k);
   assert.equal(h.seq,s);assert.equal(h.round,1);
   assert.deepEqual(h.moves.map(m=>[m.from,m.to,m.type,m.color]),s===1?[['e2','e4','p','w']]:[['g7','h5','p','b']]);
   assert.doesNotMatch(JSON.stringify(h),/"(?:canonical|rngSeed|privateRollsV2|beforeDigest|afterDigest|actionId|tokenHash|seatToken|legal)"/);
  }
  assert.doesNotMatch(JSON.stringify(list),/"(?:canonical|rngSeed|privateRollsV2|beforeDigest|afterDigest|actionId|tokenHash|seatToken|legal)"/);
  assert.equal((await req('GET',history+'3',undefined,w.seatToken)).status,404);
  assert.equal((await req('GET',history+'1?x=1',undefined,w.seatToken)).status,400);
  assert.equal((await req('POST',history+'1',{version:1},w.seatToken)).status,405);
  await step(b,'RESIGN');await step(w,'SET_REMATCH',{accept:true});await step(b,'SET_REMATCH',{accept:true});
  assert.equal((await req('GET',history+'1',undefined,w.seatToken)).status,409);
  assert.deepEqual(ok(await req('GET',room+'/history/2/list',undefined,w.seatToken)).entries,[]);
 }finally{await app.close();}
});

test('both relay layers permit only exact authenticated history GET paths, no query or mutation',()=>{
 const base='https://neutral.pages.dev/rooms/ABCDEF0123456789/history/';
 for(const p of ['1/list','1/1','2/800'])assert.equal(route(new URL(base+p),'GET'),true,p);
 for(const p of ['1/0','1/801','0/list','1/admin','1/1?x=1','1/1/extra','1/01'])assert.equal(route(new URL(base+p),'GET'),false,p);
 assert.equal(route(new URL(base+'1/1'),'POST'),false);
});

test('history movement projection never invents a departure for capture, invocation or status changes',()=>{
 const p=(id,square,type='p',color='w',logicalKind=type)=>({id,square,type,color,logicalKind,statuses:[],privateRollsV2:'must not cross'});
 const move=(before,after)=>({before,after});
 const entry={changes:{pieces:[
  move(p('prom','a7'),p('prom','a8','q')),
  move(p('captured','a8','r','b'),null),
  move(p('swap1','b1','n'),p('swap1','b2','n')),
  move(p('swap2','b2','p'),p('swap2','b1','p')),
  move(null,p('summoned','d4')),
  move(p('frozen','h2'),{...p('frozen','h2'),statuses:[{kind:'root'}]}),
 ]}};
 const moves=historicalMoves(entry);
 assert.deepEqual(moves,[{from:'a7',to:'a8',type:'p',color:'w',logicalKind:'p'},{from:'b1',to:'b2',type:'n',color:'w',logicalKind:'n'},{from:'b2',to:'b1',type:'p',color:'w',logicalKind:'p'}]);
 assert.deepEqual(historicalMoves({changes:{pieces:entry.changes.pieces.slice(4)}}),[]);
 assert.doesNotMatch(JSON.stringify(moves),/privateRolls|statuses|"id"/);
});
