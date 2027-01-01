import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,turn='s',kits={s:'ash'},rapid=true,topology='cross'){return F.createFourPosition({board:Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}])),mode,topology,turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,rapid});}
const m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)}),bonus=(i,from,to)=>({kind:'bonus',bonusId:'thornstep',from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>F.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,intent){const before=JSON.stringify(g),out=F.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function until(g,turn){for(let j=0;j<4&&g.turn!==turn;j++){const a=F.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,turn);return g;}
const rows=(g,id,kind)=>g.statusBook?.[id]?.filter(r=>r.kind===kind)??[];
const cast=(g,id,from,to=from)=>assert.ok(C.playSpell(g,id,from,to),id+' '+from+' '+to),quiet=(g,from,to)=>assert.ok(C.playMove(g,from,to));
test('1v1 actual Ash Hémorragie snapshot, delayed noCapture, moving escapes; Shuriken and Fatal source mobility',()=>{
 let g=C.newGame('ash','volt','7k/8/3n4/5P2/3R4/8/8/K7 b - - 0 1',{rapid:true});const id=g.ids.d6;assert.equal(g.fx[id].ashThreatTurn,g.turns.b);assert.ok(C.normalMoves(g,'d6').some(a=>a.to==='f5'));quiet(g,'h8','g8');quiet(g,'a1','a2');assert.equal(g.fx[id].silence,g.turns.b+1);assert.ok(!C.normalMoves(g,'d6').some(a=>a.to==='f5'));quiet(g,'d6','e8');assert.equal(g.fx[id]?.ashThreatTurn,undefined);
 for(const [id,fen,from,to] of [['shuriken','7k/8/3p4/8/3R4/8/8/K7 w - - 0 1','d4','d6'],['fatalteleport','7k/8/8/4n3/3R4/8/8/K7 w - - 0 1','d4','e5']]){g=C.newGame('ash','volt',fen,{rapid:true});g.frozen[g.ids[from]]={color:'w',until:1};assert.equal(C.playSpell(g,id,from,to),id==='shuriken');}
});
test('Ash is a complete experimental kit with source metadata and default gate',()=>{assert.ok(F.FOUR_KITS.ash);assert.equal(F.FOUR_STARTER_KITS.ash,undefined);assert.throws(()=>F.newFourGame({kits:{s:'ash'}}));assert.deepEqual(F.FOUR_KITS.ash.spells.map(p=>[p.id,p.uses,p.cd,p.unlock]),C.FRAMES.ash.spells.map(p=>[p.id,p.uses,p.cd,p.unlock]));});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Hémorragie victim-start sample, delayed effect, moving identity escapes, category and ally ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i),n=seat('n',i);let g=fixture(i,mode,{f4:['s','r'],f6:['e','n'],g4:['s','p']},'e');assert.equal(rows(g,'e:f6','ashThreat').length,1);assert.equal(rows(g,'e:f6','noCapture').length,0);assert.ok(has(g,m(i,'f6','g4')));
  const moved=act(g,m(i,'f6','g8')).state;assert.equal(rows(moved,'e:f6','ashThreat').length,0);assert.equal(rows(moved,'e:f6','noCapture').length,0);
  g=act(g,m(i,'n8','n9')).state;assert.equal(rows(g,'e:f6','noCapture').length,1);assert.equal(rows(g,'e:f6','ashThreat').length,0);g=until(g,e);assert.equal(has(g,m(i,'f6','g4')),false);assert.ok(has(g,m(i,'f6','g8')));g=act(g,m(i,'f6','g8')).state;assert.equal(rows(g,'e:f6','noCapture').length,0);
  g=fixture(i,mode,{f4:['s','n'],g6:['e','r']},'e');assert.equal(rows(g,'e:g6','ashThreat').length,0);
  g=fixture(i,mode,{f4:['s','r'],f6:['n','n']},'n');assert.equal(rows(g,'n:f6','ashThreat').length,mode==='ffa'?1:0);
 });
 test(`Shuriken two victim turns, forbids forward only including own advance powers ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f4:['s','r'],f6:['e','p'],e5:['s','n']},'s',{s:'ash',e:'volt'});g=act(g,sp(i,'shuriken','f4','f6')).state;assert.equal(rows(g,'e:f6','noAdvance').length,1);assert.equal(has(g,m(i,'f6','e6')),false);assert.ok(has(g,m(i,'f6','e5')));assert.ok(!F.fourLegalActions(g).some(a=>a.kind==='spell'&&a.spellId==='speed'&&a.from===rot('f6',i)));g=until(g,s);g=until(g,e);assert.equal(rows(g,'e:f6','noAdvance').length,1);g=until(g,s);assert.equal(rows(g,'e:f6','noAdvance').length,0);
 });
 test(`Smoke unequal adjacent/remote capture, actual Nyx purge and Banshee bypass ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f5:['s','n'],g6:['e','p'],f7:['e','r']},'s',{s:'ash',e:'excalibur'});g=act(g,sp(i,'smoke','f5')).state;assert.ok(has(g,m(i,'g6','f5')));assert.equal(has(g,m(i,'f7','f5')),false);assert.equal(has(g,sp(i,'blade','f7','f5')),false);assert.ok(has(g,sp(i,'blade','g6','f5')));
  for(const [kit,id] of [['nyx','bolts'],['banshee','sonar']]){g=fixture(i,mode,{f5:['s','n'],f7:['e','r']},'s',{s:'ash',e:kit});g=act(g,sp(i,'smoke','f5')).state;assert.equal(has(g,m(i,'f7','f5')),false);g=act(g,sp(i,id,'f5')).state;g=until(g,e);assert.equal(rows(g,'s:f5','smoke').length,kit==='nyx'?0:1);assert.ok(has(g,m(i,'f7','f5')));}
 });
 test(`Fatal Teleport ignores its ray, lands behind hostile in caster orientation without capture, immobilises victim ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f4:['s','r'],f5:['s','p'],g6:['e','n']});const a=sp(i,'fatalteleport','f4','g6');assert.ok(has(g,a));const out=act(g,a);assert.equal(out.state.board[rot('g7',i)].id,'s:f4');assert.equal(out.state.board[rot('g6',i)].id,'e:g6');assert.equal(rows(out.state,'e:g6','immobile').length,1);assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='destroy'));assert.equal(out.state.powerSlots[s].fatalteleport.remaining,0);
  g=fixture(i,mode,{f4:['s','r'],g6:['n','n']});assert.equal(has(g,a),mode==='ffa');
  g=fixture(i,mode,{f4:['s','r'],g6:['e','n'],g7:['s','p']});assert.equal(has(g,a),false);
  g=fixture(i,mode,{f4:['s','r'],g6:['e','n']});g.statusBook=putStatus(g.statusBook,g,{pieceId:'s:f4',source:e,kind:'immobile',clock:'victim-end',duration:1,value:true});assert.equal(has(g,a),false);
 });
}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Hémorragie multiple hostile Ash sources and real Chroma bonus does not resample ${mode}/${i}`,()=>{
 const s=seat('s',i),e=seat('e',i),w=seat('w',i);let g=fixture(i,mode,{f4:['s','r'],f6:['e','n'],e5:['w','b']},'e',{s:'ash',w:'ash'});assert.deepEqual(rows(g,'e:f6','ashThreat').map(r=>r.source).sort(),(mode==='ffa'?[s,w]:[s]).sort());g=act(g,m(i,'n8','n9')).state;assert.deepEqual(rows(g,'e:f6','noCapture').map(r=>r.source).sort(),(mode==='ffa'?[s,w]:[s]).sort());
 g=fixture(i,mode,{f4:['s','r'],h7:['s','b'],f6:['e','n']},'e',{s:'ash',e:'chroma'});g=act(g,sp(i,'thorns','f6')).state;for(const [from,to] of [['g14','h14'],['a7','a6'],['h1','h2']])g=act(g,m(i,from,to)).state;assert.equal(g.turn,e);assert.equal(rows(g,'e:f6','noCapture').length,1);assert.equal(rows(g,'e:f6','ashThreat').length,1);const b=bonus(i,'f6','g6');assert.ok(has(g,b));const out=act(g,b);g=out.state;assert.equal(g.turn,e);assert.equal(rows(g,'e:f6','ashThreat').length,0);assert.equal(rows(g,'e:f6','noCapture').length,1);assert.ok(!out.events.some(x=>x.effect==='ashThreat'));g=act(g,m(i,'n8','n9')).state;assert.equal(rows(g,'e:f6','noCapture').length,0);assert.equal(rows(g,'e:f6','ashThreat').length,0);
});
test('noncurrent elimination removes only its Ash sample source and does not resample begun turn',()=>{
 let g=fixture(0,'ffa',{f4:['s','r'],f6:['e','n'],e5:['w','b']},'e',{s:'ash',w:'ash'});assert.deepEqual(rows(g,'e:f6','ashThreat').map(r=>r.source),['s','w']);const out=F.forfeitFourSeat(g,'w');assert.ok(out.ok);assert.equal(out.state.turn,'e');assert.deepEqual(rows(out.state,'e:f6','ashThreat').map(r=>r.source),['s']);assert.ok(!out.events.some(e=>e.effect==='ashThreat'));g=act(out.state,m(0,'n8','n9')).state;assert.deepEqual(rows(g,'e:f6','noCapture').map(r=>r.source),['s']);
});
test('Forced pass consumes current Ash snapshot, grants next-turn noCapture and does not invent a move',()=>{
 let g=fixture(0,'ffa',{g14:null,d14:['n','k'],e11:['s','r'],f11:['s','b'],d13:['n','n']},'n');assert.ok(rows(g,'n:d13','ashThreat').length);g.statusBook=putStatus(g.statusBook,g,{pieceId:'n:d13',source:'s',kind:'immobile',clock:'victim-end',duration:1,value:true});g.ready=false;g.seen={};assert.equal(F.fourLegalActions(g).length,0);assert.equal(F.fourIsCheck(g,'n'),false);const out=F.settleFourTurn(g);assert.equal(out.state.turn,'w');assert.equal(out.state.turns.n,1);assert.ok(out.events.some(e=>e.kind==='pass'&&e.seat==='n'));assert.equal(rows(out.state,'n:d13','ashThreat').length,0);assert.equal(rows(out.state,'n:d13','noCapture').length,1);assert.equal(rows(out.state,'n:d13','immobile').length,0);
});
test('Two all-immobile camps do not draw prematurely when Shuriken unlocks at next Ash turn',()=>{
 const board={d1:{seat:'s',type:'k'},e1:{seat:'s',type:'p'},d2:{seat:'s',type:'p'},e2:{seat:'s',type:'p'},n4:{seat:'e',type:'k'},m4:{seat:'e',type:'p'},m5:{seat:'e',type:'p'},n5:{seat:'e',type:'p'},f8:{seat:'s',type:'r'},f6:{seat:'e',type:'p'}};
 let g=F.createFourPosition({board,mode:'ffa',topology:'cross',turn:'s',active:['s','e'],kits:{s:'ash'},experimentalKits:true});for(const p of Object.values(g.board))if(p.type!=='k')g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:p.seat==='s'?'e':'s',kind:'immobile',clock:'victim-end',duration:4,value:true});g.ready=false;g.seen={};assert.equal(F.fourLegalActions(g).length,0);assert.equal(F.fourIsCheck(g,'s'),false);
 const out=F.settleFourTurn(g);assert.equal(out.state.result,null);assert.equal(out.state.turn,'s');assert.equal(out.state.turns.s,1);assert.equal(out.state.turns.e,1);assert.equal(out.events.filter(e=>e.kind==='pass').length,2);assert.ok(has(out.state,sp(0,'shuriken','f8','f6')));assert.ok(rows(out.state,'e:f6','noCapture').length);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Ash royal safety, actual terrain block and Trinity fallback immunity ${mode}/${i}`,()=>{
 const s=seat('s',i);let g=fixture(i,mode,{h1:null,h4:['s','k'],h6:['s','r'],h8:['e','r'],f6:['e','n']});const a=sp(i,'fatalteleport','h6','f6');assert.equal(F.fourIsCheck(g,s),false);assert.equal(has(g,a),false);const control=structuredClone(g);delete control.board[rot('h8',i)];assert.ok(has(control,a));
 if(mode==='teams'){g=fixture(i,mode,{g14:null,e8:['n','k'],k8:['e','r'],h8:['s','n'],h6:['w','n']});const b=sp(i,'fatalteleport','h8','h6');assert.equal(F.fourIsCheck(g,seat('n',i)),false);assert.equal(has(g,b),false);const control=structuredClone(g);delete control.board[rot('k8',i)];assert.ok(has(control,b));}
 g=fixture(i,mode,{f4:['s','r'],f6:['e','p'],g5:['n','n']},'n',{s:'ash',n:'gara'});g=act(g,sp(i,'vitrify','f5','g6')).state;g=until(g,s);assert.equal(has(g,sp(i,'shuriken','f4','f6')),false);assert.ok(has(g,sp(i,'fatalteleport','f4','f6')));
 g=fixture(i,mode,{f4:['s','r'],f6:['e','p'],g7:['n','n']},'n',{s:'ash',n:'gara'});g=act(g,sp(i,'vitrify','f7','g6')).state;g=until(g,s);assert.equal(has(g,sp(i,'fatalteleport','f4','f6')),false);
 g=fixture(i,mode,{f4:['s','r'],f6:['e','p'],n8:null,g7:['e','k']},'s',{s:'ash',e:'trinity'});const linked=act(g,sp(i,'fatalteleport','f4','f6'));assert.equal(linked.state.board[rot('f7',i)].id,'s:f4');assert.equal(rows(linked.state,'e:f6','immobile').length,0);
});
test('Ash forced-pass recurrence: same geometry with different CD horizons waits for unlock, no premature draw',()=>{
 const board={d1:{seat:'s',type:'k'},e1:{seat:'s',type:'p'},d2:{seat:'s',type:'p'},e2:{seat:'s',type:'p'},n4:{seat:'e',type:'k'},m4:{seat:'e',type:'p'},m5:{seat:'e',type:'p'},n5:{seat:'e',type:'p'},f8:{seat:'s',type:'r'},f6:{seat:'e',type:'p'}};
 let g=F.createFourPosition({board,mode:'ffa',topology:'cross',turn:'s',active:['s','e'],kits:{s:'ash'},experimentalKits:true,rapid:true});g.powerSlots.s.shuriken.readyAt=2;g.powerSlots.s.smoke.remaining=0;g.powerSlots.s.fatalteleport.remaining=0;for(const p of Object.values(g.board))if(p.type!=='k')g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:p.seat==='s'?'e':'s',kind:'immobile',clock:'victim-end',duration:4,value:true});g.ready=false;g.seen={};assert.equal(F.fourLegalActions(g).length,0);
 const out=F.settleFourTurn(g);assert.equal(out.state.result,null);assert.equal(out.state.turn,'s');assert.equal(out.state.turns.s,2);assert.equal(out.state.turns.e,2);assert.equal(out.events.filter(e=>e.kind==='pass').length,4);assert.ok(has(out.state,sp(0,'shuriken','f8','f6')));
});
test('Ash-only repeated forced-pass state with exhausted powers and recurring noCapture ends in stalemate, not unresolved loop',()=>{
 const u=(seat,type)=>({seat,type});const board={d14:u('s','k'),e14:u('s','p'),d13:u('s','p'),e13:u('s','p'),a7:u('e','k'),a5:u('e','p'),a6:u('e','p'),a8:u('e','p'),b6:u('e','p'),b7:u('e','p'),b8:u('e','p'),a4:u('s','r'),b4:u('e','r'),b5:u(null,'n'),c4:u(null,'n')};
 let g=F.createFourPosition({board,mode:'ffa',topology:'cross',turn:'s',active:['s','e'],kits:{s:'ash',e:'ash'},experimentalKits:true,rapid:true});for(const c of ['s','e'])for(const slot of Object.values(g.powerSlots[c]))slot.remaining=0;
 for(const [sq,source] of [['a4','e'],['b4','s']])g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[sq].id,source,kind:'noCapture',clock:'victim-end',duration:1,value:true});g.ready=false;g.seen={};assert.equal(F.fourLegalActions(g).length,0);assert.equal(F.fourIsCheck(g,'s'),false);assert.equal(F.fourIsCheck(g,'e'),false);
 const out=F.settleFourTurn(g);assert.deepEqual(out.state.result,{type:'draw',reason:'stalemate'});assert.equal(out.events.filter(e=>e.kind==='pass').length,4); // one lap also creates the first stationary pawn marker
});
test('actual forced movement before victim turn sampled at new square; synthetic Fury immune resolution',()=>{
 let g=fixture(0,'ffa',{g4:['s','r'],f6:['e','p'],f4:['w','r']},'w',{s:'ash',w:'styanax'});assert.equal(rows(g,'e:f6','ashThreat').length,0);g=act(g,sp(0,'axios','f4','f6')).state;assert.equal(g.board.g6.id,'e:f6');g=act(g,m(0,'h1','h2')).state;assert.equal(g.turn,'e');assert.equal(rows(g,'e:f6','ashThreat').length,1);
 g=fixture(0,'ffa',{f4:['s','r'],f6:['e','n']},'e',{s:'ash',e:'valkyr'});assert.equal(rows(g,'e:f6','ashThreat').length,1);g.statusBook=putStatus(g.statusBook,g,{pieceId:'e:f6',source:'e',kind:'fury',clock:'source-start',duration:1,value:true});const out=act(g,m(0,'n8','n9'));assert.equal(rows(out.state,'e:f6','ashThreat').length,0);assert.equal(rows(out.state,'e:f6','noCapture').length,0);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`actual shield bounce stays stationary for Hémorragie, glass blocks threat sample ${mode}/${i}`,()=>{
 const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f4:['s','r'],f6:['e','n'],g4:['n','p']},'n',{s:'ash',n:'rhino'});g=act(g,sp(i,'ironskin','g4')).state;g=until(g,e);assert.equal(rows(g,'e:f6','ashThreat').length,1);const out=act(g,m(i,'f6','g4'));assert.ok(out.events.some(x=>x.effect==='absorbConsumed'));assert.equal(out.state.board[rot('f6',i)].id,'e:f6');assert.equal(rows(out.state,'e:f6','noCapture').length,1);
 g=fixture(i,mode,{f4:['s','r'],f6:['e','n'],g5:['n','n']},'n',{s:'ash',n:'gara'});g=act(g,sp(i,'vitrify','f5','g6')).state;g=until(g,e);assert.equal(rows(g,'e:f6','ashThreat').length,0);
});
test('Actual Cyte resupply can bypass Smoke on classical capture, not noCapture',()=>{
 let g=fixture(0,'ffa',{f5:['s','n'],f7:['e','r']},'e',{s:'ash',e:'cyte09'});g=act(g,sp(0,'resupply','f7')).state;g=until(g,'s');g=act(g,sp(0,'smoke','f5')).state;assert.ok(rows(g,'s:f5','smoke').length);assert.ok(rows(g,'e:f7','ammo').length);const a=m(0,'f7','f5');assert.ok(has(g,a));const control=structuredClone(g);control.statusBook=putStatus(control.statusBook,control,{pieceId:'e:f7',source:'s',kind:'noCapture',clock:'victim-end',duration:1,value:true});assert.equal(has(control,a),false);const out=act(g,a);assert.ok(out.events.some(e=>e.kind==='capture'));assert.equal(rows(out.state,'e:f7','ammo').length,0);
});
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Ash standard historical geometry and mixed exact registry across 8 maps, rotations/modes, full opening cycle',()=>{
 for(const ids of [['ash','ash','ash','ash'],['ash','nezha','gara','cyte09']])for(const topology of F.FOUR_TOPOLOGIES)for(const mode of F.FOUR_MODES)for(const firstSeat of (ids[1]==='ash'?F.FOUR_SEATS:['s'])){
  const kits=Object.fromEntries(F.FOUR_SEATS.map((c,i)=>[c,ids[i]]));let g=F.newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.kits,kits);const expected=prepareRosterFormation(kits,topology).board;
  if(ids.includes('gara'))assert.deepEqual(g.board,expected);else{const geometry=board=>Object.fromEntries(Object.entries(board).map(([square,{seat,type,moved}])=>[square,{seat,type,moved}]));assert.deepEqual(geometry(g.board),geometry(expected));assert.equal(new Set(Object.values(g.board).map(p=>p.id)).size,Object.keys(g.board).length);}
  assert.ok(F.FOUR_SEATS.every(c=>!F.fourIsCheck(g,c)&&F.fourPowerStatus(g,c).length===3));assert.equal(g.ashSample.seat,firstSeat);assert.equal(g.ashSample.turn,0);
  for(let turn=0;turn<4;turn++){const a=F.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);assert.equal(g.result,null);
 }
});
import {randomUUID} from 'node:crypto';
import {startFourServer} from '../server/four-server.mjs';
test('Actual local HTTP starter gate refuses Ash and all three spell IDs atomically',async()=>{
 const app=await startFourServer({port:0,serveGame:true,enableStarters:true});const api=async(path,body,token)=>fetch(app.url+'/api/four'+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'content-type':'application/json'}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 try{const response=await api('/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(response.status,201);const {roomCode,seatToken,state}=await response.json(),path='/rooms/'+roomCode;const command=(type,data)=>api(path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...data},seatToken);assert.equal((await command('SET_KIT',{kit:'ash'})).status,422);for(const spellId of ['shuriken','smoke','fatalteleport'])assert.equal((await command('SUBMIT_ACTION',{expectedSeq:state.seq,intent:{kind:'spell',spellId,from:'f2',to:'f2'}})).status,400);assert.deepEqual(await(await api(path,undefined,seatToken)).json(),state);
 }finally{await app.close();}
});
