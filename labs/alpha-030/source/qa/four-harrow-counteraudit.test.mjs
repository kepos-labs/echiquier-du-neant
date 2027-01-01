import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import * as C from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
import {startFourServer} from '../server/four-server.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,turn='s',kits={s:'harrow',e:'rhino',n:'excalibur',w:'nyx'},rapid=true){return F.createFourPosition({board:Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}])),mode,topology:'cross',turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,rapid});}
const m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>F.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,intent){const before=JSON.stringify(g),out=F.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function until(g,turn){for(let j=0;j<4&&g.turn!==turn;j++){const a=F.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,turn);return g;}
function nextLap(g,seat){const following=F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(seat)+1)%4];return until(until(g,following),seat);}
const rows=(g,id,kind)=>g.statusBook?.[id]?.filter(r=>r.kind===kind)??[];
const quiet=(g,from,to)=>assert.ok(C.playMove(g,from,to),from+' '+to);
const cast=(g,id,from,to=from)=>assert.ok(C.playSpell(g,id,from,to),id+' '+from+' '+to);
test('1v1 actual Harrow Pacte protects against normal capture, then drawback expires after next personal turn',()=>{
 let g=C.newGame('harrow','volt','7k/8/8/3r4/3R4/8/8/K7 w - - 0 1',{rapid:true});cast(g,'pact','d4');assert.ok(!C.normalMoves(g,'d5').some(x=>x.to==='d4'));quiet(g,'h8','g8');assert.ok(!C.normalMoves(g,'d4').some(x=>x.to==='d5'));assert.ok(C.normalMoves(g,'d4').some(x=>x.to==='c4'));quiet(g,'a1','b1');quiet(g,'g8','h8');assert.ok(C.normalMoves(g,'d4').some(x=>x.to==='d5'));
});
test('1v1 Penance actually advances locked Pact and refunds Condemn without changing own cost',()=>{
 const g=C.newGame('harrow','volt','7k/8/3p4/8/3R4/8/PP6/K7 w - - 0 1',{rapid:true});cast(g,'condemn','d4','d6');quiet(g,'h8','g8');g.slots.w.pact.unlockAt=11;g.slots.w.pact.readyAt=11;cast(g,'penance','a2');assert.equal(g.slots.w.pact.unlockAt,9);assert.equal(g.slots.w.pact.readyAt,9);assert.equal(g.slots.w.condemn.remaining,3);assert.equal(g.slots.w.condemn.readyAt,2);assert.equal(g.slots.w.penance.readyAt,6);assert.equal(g.grave.w.length,0);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`actual ally/third-camp Blind produces Harrow true capture guard, no absorb rebound reward ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i),n=seat('n',i);let g=fixture(i,mode,{f4:['s','r'],f5:['e','p'],g7:['e','n'],d5:['e','r'],g6:['n','n']},'n');
  g=act(g,sp(i,'blind','g6','f5')).state;g=until(g,s);const capture=m(i,'f4','f5');const out=act(g,capture);assert.ok(out.events.some(e=>e.kind==='capture'));assert.equal(rows(out.state,'s:f4','typedGuard').length,1);assert.ok(!has(out.state,m(i,'g7','f5')));assert.ok(has(out.state,m(i,'d5','f5')));const expired=until(out.state,s);assert.equal(rows(expired,'s:f4','typedGuard').length,0);
  g=fixture(i,mode,{f4:['s','r'],f5:['e','p'],g6:['n','n']},'e');g=act(g,sp(i,'ironskin','f5')).state;g=act(g,sp(i,'blind','g6','f5')).state;g=until(g,s);const bounce=act(g,capture);assert.ok(bounce.events.some(e=>e.effect==='absorbConsumed'));assert.ok(!bounce.events.some(e=>e.kind==='capture'));assert.equal(rows(bounce.state,'s:f4','typedGuard').length,0);assert.equal(bounce.state.board[rot('f5',i)].id,'e:f5');
 });
 test(`Condemn Trinity immune consumes cast without latent status or capture guard ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{j7:['s','r'],m7:['e','p']},'s',{s:'harrow',e:'trinity'});g=act(g,sp(i,'condemn','j7','m7')).state;assert.equal(g.powerSlots[s].condemn.remaining,2);assert.equal(rows(g,'e:m7','immobile').length,0);assert.ok(has(g,m(i,'m7','l7')));g=until(g,s);const outcome=act(g,m(i,'j7','m7'));assert.equal(rows(outcome.state,'s:j7','typedGuard').length,0);
 });
 test(`normal-time Penance opens Pact two turns earlier, consumes pawn, refunds charge/CD ${mode}/${i}`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{e4:['s','r'],e6:['e','p'],f2:['s','p'],g2:['s','p']},'s',{s:'harrow'},false);assert.equal(has(g,sp(i,'penance','f2')),false);assert.equal(has(g,sp(i,'condemn','e4','e6')),false);
  for(let turn=0;turn<3;turn++)g=nextLap(g,s);assert.equal(g.turns[s],3);g=act(g,sp(i,'condemn','e4','e6')).state;g=until(g,s);assert.equal(g.turns[s],4);assert.equal(g.powerSlots[s].condemn.remaining,2);assert.equal(g.powerSlots[s].condemn.readyAt,7);
  const out=act(g,sp(i,'penance','f2'));g=out.state;assert.equal(g.powerSlots[s].condemn.remaining,3);assert.equal(g.powerSlots[s].condemn.readyAt,5);assert.equal(g.powerSlots[s].pact.unlockAt,9);assert.equal(g.powerSlots[s].pact.readyAt,9);assert.equal(g.powerSlots[s].penance.readyAt,9);assert.ok(out.events.some(e=>e.kind==='destroy'&&e.sacrifice));assert.ok(!out.events.some(e=>e.kind==='capture'));assert.equal(g.board[rot('f2',i)],undefined);
  g=until(g,s);assert.equal(F.fourPowerStatus(g,s).find(p=>p.id==='condemn').wait,0);for(let turn=5;turn<9;turn++)g=nextLap(g,s);assert.equal(g.turns[s],9);assert.ok(has(g,sp(i,'pact','e4')));const second=act(g,sp(i,'penance','g2')).state;assert.equal(second.powerSlots[s].pact.unlockAt,9);assert.equal(second.powerSlots[s].condemn.remaining,3);
 });
}
test('1v1 frozen-target fixture oracle: real capture earns Harrow guard, a shield replacement earns none',()=>{
 let g=C.newGame('harrow','rhino','7k/8/5n2/3p4/3R4/8/8/K7 w - - 0 1',{rapid:true});g.frozen[g.ids.d5]={color:'b',until:1};quiet(g,'d4','d5');assert.equal(g.fx[g.ids.d5].triumph,2);assert.ok(!C.normalMoves(g,'f6').some(a=>a.to==='d5'));
 g=C.newGame('harrow','rhino','7k/8/8/3p4/3R4/8/8/K7 b - - 0 1',{rapid:true});cast(g,'ironskin','d5');g.frozen[g.ids.d5]={color:'b',until:g.turns.b+1};quiet(g,'d4','d5');assert.equal(g.chess.get('d4').type,'r');assert.equal(g.fx[g.ids.d4]?.triumph,undefined);assert.equal(g.grave.b.length,0);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`actual Sonar then Pact: absolute guard bypassed by classical real capture only ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f4:['s','r'],g5:['e','p']},'e',{s:'harrow',e:'banshee'});g=act(g,sp(i,'sonar','f4')).state;g=until(g,s);g=act(g,sp(i,'pact','f4')).state;
  assert.equal(rows(g,'s:f4','absoluteGuard').length,1);assert.equal(rows(g,'s:f4','noCapture').length,1);assert.equal(rows(g,'s:f4','sonar').length,1);const capture=m(i,'g5','f4');assert.ok(has(g,capture));g.powerSlots[e].sonicboom.readyAt=8;const out=act(g,capture);assert.ok(out.events.some(e=>e.kind==='capture'));assert.ok(out.events.some(e=>e.effect==='sonar'&&e.kind==='refund'));assert.equal(out.state.powerSlots[e].sonicboom.readyAt,7);
 });
 test(`actual Nyx purge removes Pact's guard but preserves personal drawback and expiry ${mode}/${i}`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{e4:['s','r'],f4:['s','n'],e5:['w','p'],f6:['e','n']},'s',{s:'harrow',e:'nyx'});g=act(g,sp(i,'pact','e4','f4')).state;assert.ok(rows(g,'s:e4','absoluteGuard').length&&rows(g,'s:f4','absoluteGuard').length);
  g=act(g,sp(i,'bolts','e4','f4')).state;for(const id of ['s:e4','s:f4']){assert.equal(rows(g,id,'absoluteGuard').length,0);assert.equal(rows(g,id,'noCapture').length,1);}g=until(g,s);assert.equal(has(g,m(i,'e4','e5')),false);assert.ok(has(g,m(i,'e4','d4')));g=act(g,m(i,'e4','d4')).state;assert.equal(rows(g,'s:e4','noCapture').length,0);assert.equal(rows(g,'s:f4','noCapture').length,0);
 });
 test(`actual Pact cannot waive check and noCapture never erases attack geometry ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{h4:['e','r'],f4:['s','n']},'s',{s:'harrow'});assert.equal(F.fourIsCheck(g,s),true);assert.equal(has(g,sp(i,'pact','f4')),false);
  g=fixture(i,mode,{h1:null,h5:['s','k'],h6:['e','r']},'e',{e:'harrow'});g=act(g,sp(i,'pact','h6')).state;g=until(g,s);assert.equal(F.fourIsCheck(g,s),true);assert.equal(has(g,m(i,'h5','h6')),false);assert.equal(rows(g,'e:h6','noCapture').length,1);assert.equal(rows(g,'e:h6','absoluteGuard').length,1);
 });
}
test('actual HTTP starter gate rejects Harrow and all three spell IDs atomically',async()=>{
 const app=await startFourServer({port:0,serveGame:true,enableStarters:true});const api=async(path,body,token)=>fetch(app.url+'/api/four'+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 try{const response=await api('/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(response.status,201);const {roomCode,seatToken,state}=await response.json(),path='/rooms/'+roomCode;
 const command=(type,data)=>api(path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...data},seatToken);
 assert.equal((await command('SET_KIT',{kit:'harrow'})).status,422);for(const spellId of ['condemn','penance','pact'])assert.equal((await command('SUBMIT_ACTION',{expectedSeq:state.seq,intent:{kind:'spell',spellId,from:'f2',to:'f2'}})).status,400);assert.deepEqual(await(await api(path,undefined,seatToken)).json(),state);
 }finally{await app.close();}
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`actual Loki Leurre blocks Condemn and provides no capture reward ${mode}/${i}`,()=>{
 let g=fixture(i,mode,{f4:['s','r'],f6:['e','n']},'e',{s:'harrow',e:'loki'});g=act(g,sp(i,'decoy','f5')).state;g=until(g,seat('s',i));const token=g.board[rot('f5',i)].id;assert.equal(has(g,sp(i,'condemn','f4','f5')),false);assert.equal(has(g,sp(i,'condemn','f4','f6')),false);const out=act(g,m(i,'f4','f5'));assert.ok(out.events.some(e=>e.kind==='token-captured'&&e.piece.id===token));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.effect==='typedGuard'));assert.equal(rows(out.state,'s:f4','typedGuard').length,0);
});
