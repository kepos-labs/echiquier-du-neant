import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import * as C from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
import {startFourServer} from '../server/four-server.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,turn='s',kits={s:'baruuk'},rapid=true,topology='cross'){return F.createFourPosition({board:Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}])),mode,topology,turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,rapid});}
const m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>F.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,intent){const before=JSON.stringify(g),out=F.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function until(g,turn){for(let j=0;j<4&&g.turn!==turn;j++){const a=F.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,turn);return g;}
function nextLap(g,c){return until(until(g,F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(c)+1)%4]),c)}
const rows=(g,id,kind)=>g.statusBook?.[id]?.filter(r=>r.kind===kind)??[];
const quiet=(g,from,to)=>assert.ok(C.playMove(g,from,to),from+' '+to),cast=(g,id,from,to=from)=>assert.ok(C.playSpell(g,id,from,to),id+' '+from+' '+to);
test('1v1 actual Elude blocks knight close range, allows long rook and reduces restraint on true capture',()=>{
 let g=C.newGame('baruuk','volt','7k/3r4/8/5n2/3N4/8/8/K7 w - - 0 1',{rapid:true});cast(g,'elude','d4');assert.equal(g.team.w.restraint,3);assert.ok(!C.normalMoves(g,'f5').some(x=>x.to==='d4'));assert.ok(C.normalMoves(g,'d7').some(x=>x.to==='d4'));quiet(g,'d7','d4');assert.equal(g.team.w.restraint,2);
});
test('1v1 actual remote Blade is capture, Artemis destruction is not',()=>{
 for(const kit of ['excalibur','ivara']){const g=C.newGame(kit,'baruuk','7k/8/8/3p4/2B5/8/8/K7 w - - 0 1',{rapid:true});cast(g,kit==='excalibur'?'blade':'artemis','c4','d5');assert.equal(g.chess.get('d5'),undefined);assert.equal(g.team.b.restraint,kit==='excalibur'?3:4);}
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Retenue normal time T8 achieved by actual hostile capture, Elude and eligible Lull, no fake counter ${mode}/${i}`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{f5:['s','n'],f6:['e','n'],e5:['w','p'],j4:['s','p'],j5:['e','r']},'s',{s:'baruuk'},false);assert.equal(g.restraints[s],4);assert.ok(!has(g,sp(i,'elude','f5')));
  g=act(g,m(i,'h1','h2')).state;const loss=act(g,m(i,'j5','j4'));g=loss.state;assert.equal(g.restraints[s],3);assert.ok(loss.events.some(e=>e.kind==='resource'&&e.before===4&&e.after===3));g=until(g,s);
  g=act(g,sp(i,'elude','f5')).state;assert.equal(g.restraints[s],2);g=until(g,s);while(g.turns[s]<4)g=nextLap(g,s);assert.equal(g.turns[s],4);
  const lull=act(g,sp(i,'lull','f5'));g=lull.state;assert.equal(g.restraints[s],0);assert.ok(rows(g,'e:f6','immobile').length&&rows(g,'w:e5','immobile').length);assert.ok(lull.events.some(e=>e.kind==='resource'&&e.before===2&&e.after===0));
  g=until(g,s);assert.equal(F.fourPowerStatus(g,s).find(p=>p.id==='serenestorm').restraintBlocked,false);assert.equal(has(g,sp(i,'serenestorm','f5','f6')),false);
  while(g.turns[s]<7)g=nextLap(g,s);assert.equal(g.turns[s],7);assert.equal(g.restraints[s],0);assert.ok(has(g,sp(i,'serenestorm','f5','f6')));const out=act(g,sp(i,'serenestorm','f5','f6'));assert.equal(out.state.powerSlots[s].serenestorm.remaining,0);assert.equal(out.state.restraints[s],0);assert.equal(out.state.board[rot('h6',i)].id,'e:f6');
 });
 test(`actual Elude geometry and real Sonar bypass; actual close Blade denied ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f5:['s','n'],g6:['e','p'],f9:['e','r']},'s',{s:'baruuk',e:'excalibur'});g=act(g,sp(i,'elude','f5')).state;assert.equal(has(g,m(i,'g6','f5')),false);assert.equal(has(g,sp(i,'blade','g6','f5')),false);assert.ok(has(g,m(i,'f9','f5')));let out=act(g,m(i,'f9','f5'));assert.equal(out.state.restraints[s],2);
  g=fixture(i,mode,{f5:['s','n'],g6:['e','p']},'s',{s:'baruuk',e:'banshee'});g=act(g,sp(i,'elude','f5')).state;g=act(g,sp(i,'sonar','f5')).state;g=until(g,e);assert.equal(rows(g,'s:f5','elude').length,1);assert.equal(rows(g,'s:f5','sonar').length,1);out=act(g,m(i,'g6','f5'));assert.equal(out.state.restraints[s],2);assert.ok(out.events.some(e=>e.kind==='refund'&&e.effect==='sonar'));
 });
 test(`Nyx actual Elude purge opens capture, no resource spend until real capture ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f5:['s','n'],g6:['e','p']},'s',{s:'baruuk',e:'nyx'});g=act(g,sp(i,'elude','f5')).state;assert.equal(has(g,m(i,'g6','f5')),false);const purge=act(g,sp(i,'bolts','f5'));g=purge.state;assert.equal(g.restraints[s],3);assert.equal(rows(g,'s:f5','elude').length,0);g=until(g,e);const out=act(g,m(i,'g6','f5'));assert.equal(out.state.restraints[s],2);assert.ok(out.events.some(e=>e.kind==='capture'));
 });
 test(`hostile real remote capture vs destruction and synthetic bounce: exact Retenue events ${mode}/${i}`,()=>{
  for(const kit of ['excalibur','ivara']){const s=seat('s',i),g=fixture(i,mode,{f5:['s','p'],g6:['e','n']},'e',{s:'baruuk',e:kit});const out=act(g,sp(i,kit==='excalibur'?'blade':'artemis','g6','f5'));assert.equal(out.state.restraints[s],kit==='excalibur'?3:4);assert.equal(out.events.filter(e=>e.kind==='resource').length,kit==='excalibur'?1:0);}
  const s=seat('s',i),g=fixture(i,mode,{f5:['s','p'],f6:['e','r']},'e',{s:'baruuk'});g.statusBook=putStatus(g.statusBook,g,{pieceId:'s:f5',source:s,kind:'absorb',clock:'source-start',duration:3,value:true});const out=act(g,m(i,'f6','f5'));assert.equal(out.state.restraints[s],4);assert.ok(out.events.some(e=>e.effect==='absorbConsumed'));assert.ok(!out.events.some(e=>e.kind==='resource'||e.kind==='capture'));
 });
}
test('1v1 actual Retenue goes 4→3→2→0, Serene pushes toward victim camp',()=>{
 let g=C.newGame('baruuk','volt','7k/8/8/3p1r2/3R1P2/3n4/8/K7 w - - 0 1',{rapid:true});cast(g,'elude','d4');assert.equal(g.team.w.restraint,3);quiet(g,'f5','f4');assert.equal(g.team.w.restraint,2);cast(g,'lull','d4');assert.equal(g.team.w.restraint,0);assert.ok(C.stunnedAt(g,'d5')&&C.stunnedAt(g,'d3'));quiet(g,'h8','g8');cast(g,'serenestorm','d4','d5');assert.equal(g.chess.get('d5'),undefined);assert.equal(g.chess.get('d7').type,'p');assert.equal(g.team.w.restraint,0);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Serene far-first own victim orientation, incomplete freeze measured by personal turns ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f5:['s','n'],f6:['e','p'],f7:['n','n'],f8:['w','n'],g6:['s','p']});g.restraints[s]=0;
  const out=act(g,sp(i,'serenestorm','f5','f6'));assert.equal(out.state.board[rot('d8',i)].id,'w:f8');assert.equal(out.state.board[rot('f6',i)].id,'e:f6');assert.equal(out.state.board[rot(mode==='teams'?'f7':'f9',i)].id,'n:f7');assert.ok(rows(out.state,'e:f6','immobile').length);
  g=out.state;assert.ok(!F.fourLegalActions(g).some(a=>a.kind==='move'&&a.from===rot('f6',i)));g=nextLap(g,e);assert.equal(rows(g,'e:f6','immobile').length,1);g=nextLap(g,e);assert.equal(rows(g,'e:f6','immobile').length,0);
 });
 test(`Serene no-op linked Trinity, glass blocks target acquisition; royal exposure refused ${mode}/${i}`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{f5:['s','n'],f6:['e','p'],n8:null,g7:['e','k']},'s',{s:'baruuk',e:'trinity'});g.restraints[s]=0;const a=sp(i,'serenestorm','f5','f6');assert.equal(has(g,a),false);assert.equal(F.applyFourAction(g,a).ok,false);assert.equal(has(g,sp(i,'lull','f5')),false);
  g=fixture(i,mode,{f4:['s','n'],e6:['e','n'],f7:['e','n']},'e',{s:'baruuk',e:'gara'});g.restraints[s]=0;g=act(g,sp(i,'vitrify','f6','e5')).state;g=until(g,s);assert.equal(has(g,sp(i,'serenestorm','f4','f5')),false);
  g=fixture(i,mode,{h1:null,h4:['s','k'],h8:['e','r'],h6:['e','p'],f6:['s','n']});g.restraints[s]=0;assert.equal(F.fourIsCheck(g,s),false);assert.equal(has(g,sp(i,'serenestorm','f6','g6')),false);
  if(mode==='teams'){g=fixture(i,mode,{g5:['e','r'],g7:['e','p'],e7:['s','n']});g.restraints[s]=0;assert.equal(F.fourIsCheck(g,seat('n',i)),false);assert.equal(has(g,sp(i,'serenestorm','e7','f7')),false);}
 });
}
test('actual HTTP gate refuses Baruuk and all three spell IDs atomically',async()=>{
 const app=await startFourServer({port:0,serveGame:true,enableStarters:true});const api=async(path,body,token)=>fetch(app.url+'/api/four'+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 try{const response=await api('/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(response.status,201);const {roomCode,seatToken,state}=await response.json(),path='/rooms/'+roomCode;const command=(type,data)=>api(path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...data},seatToken);assert.equal((await command('SET_KIT',{kit:'baruuk'})).status,422);for(const spellId of ['elude','lull','serenestorm'])assert.equal((await command('SUBMIT_ACTION',{expectedSeq:state.seq,intent:{kind:'spell',spellId,from:'f2',to:'f2'}})).status,400);assert.deepEqual(await(await api(path,undefined,seatToken)).json(),state);
 }finally{await app.close();}
});
test('1v1 Lull actual linked Trinity excluded before two-target quota',()=>{
 let g=C.newGame('baruuk','trinity','8/8/4k3/3p4/2pRb3/3n4/8/K7 w - - 0 1',{rapid:true});cast(g,'lull','d4');assert.equal(g.team.w.restraint,2);assert.equal(C.stunnedAt(g,'d5'),false);assert.ok(C.stunnedAt(g,'d3'));assert.ok(C.stunnedAt(g,'e4'));assert.equal(C.stunnedAt(g,'c4'),false);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`actual Lull excludes Fury and linked Trinity before rotated quota, exact clock ${mode}/${i}`,()=>{
 const s=seat('s',i),e=seat('e',i),w=seat('w',i);let g=fixture(i,mode,{f5:['s','r'],f6:['s','p'],e8:['e','n'],f4:['w','p'],a7:null,e3:['w','k'],g5:['e','n'],e5:['w','n'],d6:['w','n']},'e',{s:'baruuk',e:'valkyr',w:'trinity'});
 g=act(g,m(i,'e8','f6')).state;assert.ok(rows(g,'e:e8','fury').length);assert.equal(g.restraints[s],3);g=until(g,w);g=act(g,m(i,'d6','f7')).state;
 const out=act(g,sp(i,'lull','f5'));g=out.state;assert.equal(g.restraints[s],1);assert.equal(rows(g,'e:e8','immobile').length,0);assert.equal(rows(g,'w:f4','immobile').length,0);assert.equal(rows(g,'e:g5','immobile').length,1);assert.equal(rows(g,'w:e5','immobile').length,1);g=until(g,w);assert.equal(rows(g,'e:g5','immobile').length,0);assert.equal(rows(g,'w:e5','immobile').length,1);g=until(g,s);assert.equal(rows(g,'w:e5','immobile').length,0);
});
test('actual capture Leurre and eliminated statue never debit either remaining Baruuk resource',()=>{
 let g=fixture(0,'ffa',{f4:['s','r']},'e',{s:'baruuk',e:'loki',n:'baruuk'});g=act(g,sp(0,'decoy','f5')).state;g=until(g,'s');const token=act(g,m(0,'f4','f5'));assert.ok(token.events.some(e=>e.kind==='token-captured'));assert.ok(!token.events.some(e=>e.kind==='resource'));assert.deepEqual(token.state.restraints,{s:4,n:4});
 g=fixture(0,'ffa',{f5:['n','p'],f4:['s','r']},'s',{s:'baruuk',n:'baruuk'});const eliminated=F.forfeitFourSeat(g,'n');assert.ok(eliminated.ok);assert.deepEqual(eliminated.state.restraints,{s:4});const statue=act(eliminated.state,m(0,'f4','f5'));assert.ok(statue.events.some(e=>e.kind==='capture'&&e.neutral));assert.ok(!statue.events.some(e=>e.kind==='resource'));assert.deepEqual(statue.state.restraints,{s:4});
});
