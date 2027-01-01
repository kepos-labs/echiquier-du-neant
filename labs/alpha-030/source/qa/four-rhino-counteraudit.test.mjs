import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import * as E from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
import {startFourServer} from '../server/four-server.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,turn='s',rhino='s'){
 const board=Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}]));
 return F.createFourPosition({board,mode,topology:'cross',turn:seat(turn,i),kits:{[seat(rhino,i)]:'rhino'},experimentalKits:true,rapid:true});
}
const m=(i,from,to,extra={})=>({kind:'move',from:rot(from,i),to:rot(to,i),...extra});
const skin=(i,s)=>({kind:'spell',spellId:'ironskin',from:rot(s,i),to:rot(s,i)});
function act(g,intent){const before=JSON.stringify(g),out=F.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function until(g,turn){for(let j=0;j<4&&g.turn!==turn;j++){const a=F.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,turn);return g;}
function bounce(g,a,source,target){const stateBoard=structuredClone(g.board);const result=act(g,a);assert.deepEqual(result.state.board,stateBoard);assert.equal(result.state.ply,g.ply+1);assert.equal(result.state.turns[g.turn],g.turns[g.turn]+1);assert.deepEqual(result.events.filter(e=>e.kind==='capture'||e.kind==='move'||e.kind==='promotion'),[]);assert.equal(result.events.filter(e=>e.effect==='absorbConsumed').length,1);assert.equal(result.state.statusBook[target],undefined);assert.equal(result.events.find(e=>e.effect==='absorbConsumed').source,source);return result.state;}
test('1v1 actual casts, promotion and natural en-passant replacement',()=>{
 let g=E.newGame('rhino','volt','7k/8/8/8/8/8/p7/1R1K4 w - - 0 1',{rapid:true});
 assert.ok(E.playSpell(g,'ironskin','b1'));const before=g.ids.b1;
 assert.deepEqual(E.normalMoves(g,'a2').filter(a=>a.to==='b1').map(a=>a.promotion),[undefined]);assert.ok(E.playMove(g,'a2','b1','n'));
 assert.equal(g.ids.b1,before);assert.equal(g.chess.get('a2').type,'p');assert.equal(g.chess.get('b1').type,'r');assert.equal(g.fx[before].shield,undefined);assert.equal(g.grave.w.length,0);
 g=E.newGame('rhino','volt','7k/8/8/8/3p4/8/4P3/K7 w - - 0 1',{rapid:true});
 assert.ok(E.playSpell(g,'ironskin','e2'));assert.ok(E.playMove(g,'h8','g8'));assert.ok(E.playMove(g,'e2','e4'));
 assert.match(g.chess.fen(),/ b - e3 /);assert.ok(E.playMove(g,'d4','e3'));assert.match(g.chess.fen(),/ w - - /);assert.equal(g.chess.get('d4').type,'p');assert.equal(g.chess.get('e4').type,'p');assert.equal(g.fx[g.ids.e4].shield,undefined);assert.equal(g.grave.w.length,0);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`4p actual casts, replacement, nonphantom promotion and EP ${mode}/${i}`,()=>{
  let g=fixture(i,mode,{f10:['s','p'],g11:['e','r']},'e','e');g=act(g,skin(i,'g11')).state;g=until(g,seat('s',i));
  const a=m(i,'f10','g11');assert.deepEqual(F.fourLegalActions(g).filter(x=>x.from===a.from&&x.to===a.to),[a]);
  const fake={...a,promotion:'q'};assert.equal(F.applyFourAction(g,fake).ok,false);
  g=bounce(g,a,seat('s',i),'e:g11');assert.equal(g.board[a.from].type,'p');
  g=fixture(i,mode,{f2:['s','p'],g4:['e','p']});g=act(g,skin(i,'f2')).state;g=until(g,seat('s',i));g=act(g,m(i,'f2','f4')).state;
  assert.equal(g.ep[seat('s',i)].passed,rot('f3',i));const ep=m(i,'g4','f3',{enPassant:'s:f2'});assert.ok(F.fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(ep)));g=bounce(g,ep,seat('e',i),'s:f2');assert.equal(g.ep[seat('s',i)],undefined);
 });
}
test('network gates: Rhino entry and forged spell rejected atomically',async()=>{
 const app=await startFourServer({port:0,serveGame:true,enableStarters:true});
 const api=async(path,body,token)=>fetch(app.url+'/api/four'+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 try{
  const created=await api('/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(created.status,201);const {roomCode,seatToken,state}=await created.json(),path='/rooms/'+roomCode;
  const command=(type,data)=>api(path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...data},seatToken);
  assert.equal((await command('SET_KIT',{kit:'rhino'})).status,422);
  assert.equal((await command('SUBMIT_ACTION',{expectedSeq:state.seq,intent:{kind:'spell',spellId:'ironskin',from:'f2',to:'f2'}})).status,400);
  const current=await api(path,undefined,seatToken);assert.deepEqual(await current.json(),state);
  const cap=await(await api('/capabilities')).json();assert.deepEqual(cap.rulesets,['classic','starters']);
 }finally{await app.close();}
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`royal check is tested against replacement not hypothetical capture ${mode}/${i}`,()=>{
 let g=fixture(i,mode,{h1:null,h5:['s','k'],h6:['e','r']},'e','e');g=act(g,skin(i,'h6')).state;g=until(g,seat('s',i));
 assert.ok(F.fourIsCheck(g,seat('s',i)));const a=m(i,'h5','h6');assert.ok(!F.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)));const before=JSON.stringify(g);assert.equal(F.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);
 const ordinary=structuredClone(g);ordinary.statusBook={};assert.ok(F.fourLegalActions(ordinary).some(x=>JSON.stringify(a)===JSON.stringify(x)));const safe=act(ordinary,a).state;assert.ok(!F.fourIsCheck(safe,seat('s',i)));
});
test('1v1 actual shielded checking rook remains a checker; replacing its capture is illegal',()=>{
 const g=E.newGame('volt','rhino','7k/8/8/8/3r4/3K4/8/8 b - - 0 1',{rapid:true});assert.ok(E.playSpell(g,'ironskin','d4'));assert.ok(E.isCheck(g,'w'));assert.ok(!E.normalMoves(g,'d3').some(a=>a.to==='d4'));assert.equal(E.playMove(g,'d3','d4'),false);assert.equal(g.fx[g.ids.d4].shield,true);
});
