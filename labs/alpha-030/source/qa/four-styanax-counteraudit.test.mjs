import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import * as C from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
import {startFourServer} from '../server/four-server.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,turn='s',kits={s:'styanax'},rapid=true,topology='cross'){return F.createFourPosition({board:Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}])),mode,topology,turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,rapid});}
const m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>F.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,intent){const before=JSON.stringify(g),out=F.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function until(g,turn){for(let j=0;j<4&&g.turn!==turn;j++){const a=F.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,turn);return g;}
const rows=(g,id,kind)=>g.statusBook?.[id]?.filter(r=>r.kind===kind)??[];
const cast=(g,id,from,to=from)=>assert.ok(C.playSpell(g,id,from,to),id+' '+from+' '+to);
test('1v1 actual Phalanx prevents Axios retreat but not immobilisation, lone pawn moves',()=>{
 let g=C.newGame('styanax','styanax','7k/8/8/3pp3/3R4/8/8/K7 w - - 0 1',{rapid:true});cast(g,'axios','d4','d5');assert.equal(g.chess.get('d5').type,'p');assert.ok(C.stunnedAt(g,'d5'));
 g=C.newGame('styanax','styanax','7k/8/8/3p4/3R4/8/8/K7 w - - 0 1',{rapid:true});cast(g,'axios','d4','d5');assert.equal(g.chess.get('d5'),undefined);assert.equal(g.chess.get('d6').type,'p');
});
test('1v1 actual Tharros purges Iron Skin and pushes; Last Stand destroys nearest visible pawn with no Retenue capture',()=>{
 let g=C.newGame('styanax','rhino','7k/8/8/3n4/3R4/8/8/K7 b - - 0 1',{rapid:true});cast(g,'ironskin','d5');const id=g.ids.d5;cast(g,'tharros','d5');assert.equal(g.chess.get('d6').type,'n');assert.equal(g.ids.d6,id);assert.equal(g.fx[id]?.shield,undefined);
 g=C.newGame('styanax','baruuk','7k/3n4/8/3p4/3R4/3p4/3P4/K7 b - - 0 1',{rapid:true});cast(g,'elude','d3');assert.equal(g.team.b.restraint,3);cast(g,'laststand','d1');assert.equal(g.chess.get('d3'),undefined);assert.equal(g.chess.get('d6').type,'p');assert.equal(g.chess.get('d8').type,'n');assert.equal(g.team.b.restraint,3);assert.equal(g.grave.b.length,0);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Phalanx belongs only to pawn's own seat; Axios/Tharros fallbacks have distinct clocks ${mode}/${i}`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{f5:['s','p'],f6:['s','p'],h5:['e','n'],g5:['e','r']},'e',{s:'styanax',e:'styanax'});
  const axios=act(g,sp(i,'axios','g5','f5'));assert.equal(axios.state.board[rot('f5',i)].id,'s:f5');assert.equal(rows(axios.state,'s:f5','immobile').length,1);assert.equal(rows(axios.state,'s:f5','noCapture').length,0);
  const tharros=act(g,sp(i,'tharros','f5'));assert.equal(tharros.state.board[rot('f5',i)].id,'s:f5');assert.equal(rows(tharros.state,'s:f5','noCapture').length,1);assert.equal(rows(tharros.state,'s:f5','immobile').length,0);let q=until(tharros.state,s);assert.equal(rows(q,'s:f5','noCapture').length,1);q=until(q,seat('e',i));assert.equal(rows(q,'s:f5','noCapture').length,0);
  g=fixture(i,mode,{f5:['s','p'],f6:['n','p'],g5:['e','n']},'e',{s:'styanax',e:'styanax'});const out=act(g,sp(i,'axios','g5','f5'));assert.equal(out.state.board[rot('f4',i)].id,'s:f5');assert.equal(rows(out.state,'s:f5','immobile').length,0);
 });
 test(`actual Nezha Fire Walker permits forced victim retreat only for Nezha; scan and glass block ${mode}/${i}`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{f5:['s','r'],f6:['e','p'],g6:['e','n']},'e',{s:'styanax',e:'nezha'});g=act(g,sp(i,'firewalker','g6','i6')).state;g=until(g,s);const a=sp(i,'axios','f5','f6');assert.ok(g.fires[rot('g6',i)]);const out=act(g,a);assert.equal(out.state.board[rot('g6',i)].id,'e:f6');assert.equal(rows(out.state,'e:f6','immobile').length,0);
  g=fixture(i,mode,{f5:['s','r'],f6:['w','p'],e6:['e','n']},'e',{s:'styanax',e:'nezha'});g=act(g,sp(i,'firewalker','e6','c6')).state;g=until(g,s);const blocked=act(g,a);assert.equal(blocked.state.board[rot('f6',i)].id,'w:f6');assert.equal(rows(blocked.state,'w:f6','immobile').length,1);
  g=fixture(i,mode,{f5:['s','r'],f6:['e','p'],g5:['n','n']},'n',{s:'styanax',e:'nezha',n:'gara'});g=act(g,sp(i,'vitrify','g6','h5')).state;g=until(g,s);const glass=act(g,a);assert.equal(glass.state.board[rot('f6',i)].id,'e:f6');assert.equal(rows(glass.state,'e:f6','immobile').length,1);assert.equal(F.fourCell(glass.state,rot('g6',i)),'glass');
 });
 test(`actual Hysteria then Fury: Tharros useful only through purge; no false freeze/disarm or capture ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f5:['s','r'],g5:['s','p'],h5:['s','p'],f8:['e','n']},'e',{s:'styanax',e:'valkyr'});
  g=act(g,sp(i,'hysteria','f8','f7')).state;g=until(g,e);g=act(g,m(i,'f7','g5')).state;g=until(g,s);assert.equal(rows(g,'e:f8','fury').length,1);assert.equal(rows(g,'e:f8','invulnerable').length,1);
  assert.equal(has(g,sp(i,'axios','f5','g5')),false);const a=sp(i,'tharros','g5');assert.ok(has(g,a));const out=act(g,a);assert.equal(out.state.board[rot('g5',i)].id,'e:f8');assert.equal(rows(out.state,'e:f8','invulnerable').length,0);assert.equal(rows(out.state,'e:f8','fury').length,0); // expires naturally at victim start, not purged
  assert.ok(!out.events.some(e=>e.effect==='noCapture'||e.effect==='immobile'));assert.equal(rows(out.state,'e:f8','noCapture').length,0);assert.ok(out.events.some(e=>e.effect==='stripProtection'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.effect==='absorbConsumed'));
 });
}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Last Stand canonical nearest visible pawn, protected Baruuk destruction without capture reward ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f2:['s','p'],f4:['s','r'],f3:['e','p'],f5:['e','p'],f7:['w','n'],f9:['n','n']},'e',{s:'styanax',e:'baruuk'});
  g=act(g,sp(i,'elude','f3')).state;g=act(g,m(i,'g14','h14')).state;g=act(g,m(i,'a7','a6')).state;assert.equal(g.restraints[e],3);assert.equal(rows(g,'e:f3','elude').length,1);const a=sp(i,'laststand','f1');assert.ok(has(g,a));assert.ok(!has(g,sp(i,'laststand','f2')));assert.ok(!has(g,sp(i,'laststand','f4')));
  const out=act(g,a);assert.equal(out.state.board[rot('f3',i)],undefined);assert.equal(out.state.board[rot('g5',i)].id,'e:f5');assert.equal(out.state.board[rot('e7',i)].id,'w:f7');assert.equal(out.state.board[rot(mode==='teams'?'f9':'f10',i)].id,'n:f9');assert.equal(out.state.restraints[e],3);assert.equal(out.events.filter(e=>e.kind==='destroy').length,1);assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.kind==='resource'));
 });
 test(`Last Stand veto hostile king beyond hole, exempts partner; direct Banshee tax only target spells ${mode}/${i}`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{f2:['s','p'],f4:['s','r'],f5:['e','p'],g14:null,f12:['n','k']},'s',{s:'styanax'},true,'ring');assert.equal(has(g,sp(i,'laststand','f1')),mode==='teams');
  g=fixture(i,mode,{f4:['s','r'],f5:['s','p'],f6:['e','p'],g6:['e','b']},'s',{s:'styanax',e:'banshee'});assert.equal(act(g,sp(i,'axios','f5','f6')).state.powerSlots[s].axios.readyAt,5);assert.equal(act(g,sp(i,'tharros','f6')).state.powerSlots[s].tharros.readyAt,6);const last=act(g,sp(i,'laststand','f1'));assert.equal(last.state.powerSlots[s].laststand.readyAt,1);assert.ok(last.events.some(e=>e.kind==='destroy'));
 });
 test(`Tharros real Halo/Elude/Pact purge without rebound or resource, Loki lateral only while on stripped square ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);for(const [kit,spellId,kind] of [['nezha','halo','halo'],['baruuk','elude','elude'],['harrow','pact','absoluteGuard']]){
   let g=fixture(i,mode,{f5:['s','r'],g6:['s','n'],f6:['e','p']},'e',{s:'styanax',e:kit});g=act(g,sp(i,spellId,'f6')).state;g=until(g,s);assert.equal(rows(g,'e:f6',kind).length,1);const out=act(g,sp(i,'tharros','f6'));assert.equal(rows(out.state,'e:f6',kind).length,0);assert.ok(rows(out.state,'e:f6','noCapture').length);assert.ok(out.events.some(e=>e.effect==='stripProtection'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.kind==='resource'||e.effect==='absorbConsumed'||e.effect==='haloConsumed'));if(kit==='baruuk')assert.equal(out.state.restraints[e],3);
  }
  let g=fixture(i,mode,{f3:['s','n'],g4:['s','p'],f4:['e','n']},'s',{s:'styanax',e:'loki'});const out=act(g,sp(i,'tharros','f4'));assert.equal(out.state.lokiStripped['e:f4'],rot('f4',i));assert.ok(out.events.some(e=>e.effect==='stripProtection'));
  g=fixture(i,mode,{f3:['s','n'],f4:['e','n']},'s',{s:'styanax',e:'loki'});const moved=act(g,sp(i,'tharros','f4'));assert.equal(moved.state.board[rot('g4',i)].id,'e:f4');assert.equal(moved.state.lokiStripped['e:f4'],undefined);
 });
}
test('actual HTTP gate Styanax kit and three spell IDs rejected atomically',async()=>{
 const app=await startFourServer({port:0,serveGame:true,enableStarters:true});const api=async(path,body,token)=>fetch(app.url+'/api/four'+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 try{const response=await api('/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(response.status,201);const {roomCode,seatToken,state}=await response.json(),path='/rooms/'+roomCode;const command=(type,data)=>api(path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...data},seatToken);assert.equal((await command('SET_KIT',{kit:'styanax'})).status,422);for(const spellId of ['axios','tharros','laststand'])assert.equal((await command('SUBMIT_ACTION',{expectedSeq:state.seq,intent:{kind:'spell',spellId,from:'f2',to:'f2'}})).status,400);assert.deepEqual(await(await api(path,undefined,seatToken)).json(),state);
 }finally{await app.close();}
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`actual forced move or destruction cannot expose own or formerly safe allied sovereign ${mode}/${i}`,()=>{
 const s=seat('s',i);for(const [pieces,intent] of [[{h1:null,h4:['s','k'],h8:['e','r'],h6:['e','p'],f6:['s','n']},sp(i,'axios','f6','h6')],[{h1:null,h4:['s','k'],h8:['e','r'],h6:['e','p'],g6:['s','n']},sp(i,'tharros','h6')],[{h1:null,h4:['s','k'],h2:['s','p'],h8:['e','r'],h6:['e','p'],i8:['s','p']},sp(i,'laststand','h1')]]){
  const g=fixture(i,mode,pieces);assert.equal(F.fourIsCheck(g,s),false);assert.equal(has(g,intent),false);assert.equal(F.applyFourAction(g,intent).ok,false);const control=structuredClone(g);delete control.board[rot('h8',i)];assert.ok(has(control,intent));const out=act(control,intent);assert.ok(!F.fourIsCheck(out.state,s));
 }
 if(mode==='teams'){const n=seat('n',i),g=fixture(i,mode,{g14:null,e8:['n','k'],k8:['e','r'],h8:['e','p'],h6:['s','p'],h4:['s','n']});const a=sp(i,'laststand','h1');assert.equal(F.fourIsCheck(g,n),false);assert.equal(has(g,a),false);const control=structuredClone(g);delete control.board[rot('k8',i)];assert.ok(has(control,a));assert.ok(!F.fourIsCheck(act(control,a).state,n));}
});
