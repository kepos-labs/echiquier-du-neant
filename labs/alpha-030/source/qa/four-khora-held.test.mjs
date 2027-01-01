import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_STARTER_KITS,FOUR_KITS,createFourPosition,newFourGame,fourLegalActions,applyFourAction,fourPowerStatus,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
const role={A:0,B:1,C:2,D:3};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(r,i)=>FOUR_SEATS[(role[r]+i)%4];
const unit=(r,type)=>({role:r,type});
const a=t=>unit('A',t),b=t=>unit('B',t),c=t=>unit('C',t),d=t=>unit('D',t);
const kings={h1:a('k'),n8:b('k'),g14:c('k'),a7:d('k')};
function setup(i,mode,pieces,opts={}){
 const positions={...kings,...pieces};
 const board=Object.fromEntries(Object.entries(positions).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.role+':'+s,seat:seat(p.role,i),type:p.type,...(p.logical?{logical:p.logical}:{})}]));
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'khora'},experimentalKits:true,heldKits:true,rapid:true,...opts});
}
const spell=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
const has=(g,intent)=>fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
const at=(g,i,s)=>g.board[rot(s,i)];
const status=(g,i,s,id)=>g.statusBook?.[at(g,i,s)?.id]?.find(row=>row.kind===id);
const ready=(g,i,id)=>fourPowerStatus(g,seat('A',i)).find(p=>p.id===id);
function action(g,intent){
 const immutable=JSON.stringify(g),out=applyFourAction(g,intent);
 assert.equal(JSON.stringify(g),immutable,'transaction pure');assert.ok(out.ok,JSON.stringify({intent,code:out.code,turn:g.turn}));
 return out.state;
}
function tickKing(g){
 const candidate=fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);
 assert.ok(candidate,'legal quiet king move');return action(g,candidate);
}
function denied(g,intent){const before=JSON.stringify(g);assert.equal(has(g,intent),false);assert.equal(applyFourAction(g,intent).ok,false);assert.equal(JSON.stringify(g),before);}






const v={role:'A',type:'n',logical:'venari'};
const cycle=(g,i)=>{while(g.turn!==seat('A',i))g=tickKing(g);return g;};
test('Khora native experimental opt-in only',()=>{
 assert.ok(FOUR_KITS.khora);assert.throws(()=>newFourGame({kits:{s:'khora'}}));assert.ok(newFourGame({kits:{s:'khora'},experimentalKits:true}).ready);
 let g=setup(0,'ffa',{f4:v});assert.equal(at(g,0,'f4').logical,'venari');assert.deepEqual(fourPowerStatus(g).map(p=>[p.id,p.uses,p.unlock,p.cd]),[['whip',3,2,3],['ensnare',2,5,5],['strangledome',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Khora Whip real Venari and victim-oriented retreat '+mode+i,()=>{
  let g=setup(i,mode,{f4:v,f6:b('n'),e4:a('n'),g4:c('p')});denied(g,spell(i,'whip','e4','f6'));assert.equal(has(g,spell(i,'whip','f4','g4')),mode==='ffa');g=action(g,spell(i,'whip','f4','f6'));assert.equal(at(g,i,'g6').id,'B:f6');assert.equal(at(g,i,'f4').logical,'venari');
 });
 test('Khora real cage constrains hostile, Wisp escapes, partner passes '+mode+i,()=>{
  let g=setup(i,mode,{f4:v,g6:b('n'),h7:c('n'),i7:d('r')},{kits:{[seat('A',i)]:'khora',[seat('B',i)]:'wisp'}});g=action(g,spell(i,'strangledome','g7'));assert.equal(g.cages[0].cells.length,4);
  assert.ok(has(g,move(i,'g6','e5')));g=action(g,move(i,'g6','e5'));
  assert.equal(has(g,move(i,'h7','j8')),mode==='teams');g=tickKing(g);denied(g,move(i,'i7','h7'));
 });
}
import {FOUR_TOPOLOGIES} from '../public/echiquier/four-engine.mjs';
import {prepareKhoraHeldFormation} from './khora-held-formation.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Exact Khora logical formation 80 fixture openings across every map, no fallback',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'khora'])),{s:'khora',e:'wisp',n:'oberon',w:'rhino'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='khora'?FOUR_SEATS:['s']){
  assert.throws(()=>prepareRosterFormation(kits,topology));const {board,manifest}=prepareKhoraHeldFormation(kits,topology);let g=createFourPosition({board,mode,topology,turn:firstSeat,kits,experimentalKits:true,heldKits:true});assert.deepEqual(g.board,board);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));assert.equal(fourLegalActions(g).some(a=>a.kind==='move'&&g.board[a.to]),false);
  for(const [id,p] of Object.entries(manifest).filter(([,p])=>p.logical)){assert.equal(p.sourceId,'w:d3');assert.equal(g.board[p.square].id,id);assert.equal(g.board[p.square].logical,'venari');}
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);assert.ok(newFourGame({topology,mode,firstSeat,kits,experimentalKits:true}).ready);
 }
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Venari real capture returns once after three own turns '+mode+i,()=>{
 let g=setup(i,mode,{f4:v,f6:b('r')},{turn:seat('B',i)});let res=applyFourAction(g,move(i,'f6','f4'));assert.ok(res.ok);assert.equal(res.events.some(e=>e.kind==='capture'),false);assert.equal(res.events.some(e=>e.kind==='venari-captured'),true);g=res.state;
 assert.equal(g.venariState[seat('A',i)].pending,3);g=cycle(g,i);for(let n=0;n<3;n++){g=tickKing(g);assert.equal(Object.values(g.board).some(p=>p.seat===seat('A',i)&&p.logical==='venari'),n===2);if(n<2)g=cycle(g,i);}
 const vv=Object.values(g.board).find(p=>p.logical==='venari');assert.equal(vv.id,seat('A',i)+':venari-return');assert.equal(g.venariState[seat('A',i)].used,true);assert.equal(g.venariState[seat('A',i)].pending,null);
});
test('Venari destruction is not capture, no pending; true remote Blade triggers',()=>{
 let g=setup(0,'ffa',{f4:v,h6:b('b')},{kits:{s:'khora',e:'ivara'},turn:'e'});g=action(g,spell(0,'artemis','h6','f4'));assert.equal(g.venariState.s.pending,null);assert.equal(g.venariState.s.used,false);
 g=setup(0,'ffa',{f4:v,f6:b('r')},{kits:{s:'khora',e:'excalibur'},turn:'e'});g=action(g,spell(0,'blade','f6','f4'));assert.equal(g.venariState.s.pending,3);
});
test('Wisp cannot enter cage, cannot teleport through hostile cage, ring geometry denies cage in void',()=>{
 let g=setup(0,'ffa',{f4:v,e5:b('n'),g6:b('n')},{kits:{s:'khora',e:'wisp'}});g=action(g,spell(0,'strangledome','g7'));denied(g,move(0,'e5','h7'));assert.ok(has(g,move(0,'g6','e5'))===false); // occupied landing
 let r=setup(0,'ffa',{f4:v},{topology:'ring'});denied(r,spell(0,'strangledome','g7'));
});
test('Cage expiry deferred atomically if it would newly reveal check',()=>{
 let g=setup(0,'ffa',{h1:null,f4:a('k'),g4:v,f8:b('r')});g=action(g,spell(0,'strangledome','g7'));assert.equal(fourIsCheck(g,'s'),false);g.cages[0].expiresAt=1;g=cycle(g,0);assert.equal(g.cages.length,1);
});
test('Ensnare primary and one same-camp neighbor, immunity and no partner',()=>{
 let g=setup(0,'teams',{f4:v,f6:b('n'),g6:b('p'),e6:d('n'),f7:c('p')});denied(g,spell(0,'ensnare','f7'));g=action(g,spell(0,'ensnare','f6'));assert.ok(status(g,0,'f6','immobile'));assert.ok(status(g,0,'g6','immobile'));assert.equal(status(g,0,'e6','immobile'),undefined);assert.equal(status(g,0,'f7','immobile'),undefined);
});
test('Cage true remote attack and ray crossing, ordinary expiry',()=>{
 let g=setup(0,'ffa',{f4:v,f6:b('r'),f8:d('p'),g5:b('p')},{kits:{s:'khora',e:'excalibur'}});g=action(g,spell(0,'strangledome','g7'));denied(g,spell(0,'blade','f6','f8'));denied(g,move(0,'f6','f8'));g=cycle(tickKing(g),0);assert.equal(g.cages.length,1);g=cycle(tickKing(g),0);assert.equal(g.cages.length,0);
});
test('Wisp cannot use Willo recall to bypass cage from occupied group',()=>{
 let g=setup(0,'ffa',{f4:v,g6:b('n')},{kits:{s:'khora',e:'wisp'}});g=action(g,spell(0,'strangledome','g7'));g.wisp.markers['B:g6']={square:'e5',turn:g.turns.e};denied(g,{kind:'bonus',bonusId:'willoRecall',from:'g6',to:'e5'});assert.ok(has(g,move(0,'g6','e5')));
});
test('Venari return blocked near King is deferred; second capture cannot return',()=>{
 let g=setup(0,'ffa',{f4:v,f6:b('r'),g1:a('p'),g2:a('p'),h2:a('p'),i1:a('p'),i2:a('p')},{turn:'e'});g=action(g,move(0,'f6','f4'));g=cycle(g,0);
 // Due fixture: all five neighboring cells occupied, then move one own pawn.
 g.venariState.s.pending=g.turns.s+1;g=action(g,spell(0,'ensnare','f4'));assert.notEqual(g.venariState.s.pending,null);assert.equal(Object.values(g.board).some(p=>p.logical==='venari'),false);g=cycle(g,0);
 g=action(g,move(0,'h2','h3'));const vv=Object.entries(g.board).find(([,p])=>p.logical==='venari');assert.ok(vv);assert.equal(vv[1].id,'s:venari-return');assert.equal(g.venariState.s.pending,null);
 // Separate synthetic post-return fixture, genuine hostile capture.
 let r=setup(0,'ffa',{f4:v,f6:b('r')},{turn:'e'});r.venariState.s.used=true;r=action(r,move(0,'f6','f4'));assert.equal(r.venariState.s.pending,null);
});
import {prepareKhoraNativeFormation} from '../public/echiquier/four-formation-board.mjs';
import {buildKhoraNativeFormation} from '../public/echiquier/four-formation.mjs';
test('Native static exact Khora shape equals independent historical fixture and passes full opening safety gate, 8 maps',()=>{
 for(const kits of [Object.fromEntries(FOUR_SEATS.map(s=>[s,'khora'])),{s:'khora',e:'wisp',n:'oberon',w:'rhino'}])for(const topology of FOUR_TOPOLOGIES){
  const exact=prepareKhoraHeldFormation(kits,topology),native=prepareKhoraNativeFormation(kits,topology);assert.deepEqual(native.board,exact.board);
  const proved=buildKhoraNativeFormation(kits,topology);assert.equal(proved.verified.starts,8);assert.ok(proved.verified.firstActions>0);assert.deepEqual(proved.board,exact.board);
  assert.throws(()=>prepareRosterFormation(kits,topology));assert.deepEqual(newFourGame({topology,kits,experimentalKits:true}).board,native.board);
 }
});
test('Native exact Khora castling rights source and split degradation',()=>{
 for(const topology of FOUR_TOPOLOGIES){const {board,manifest}=prepareKhoraNativeFormation(Object.fromEntries(FOUR_SEATS.map(s=>[s,'khora'])),topology),split=['expedition','island_deployment'].includes(topology);for(const seat of FOUR_SEATS){for(const id of ['w:a1','w:e1','w:h1']){const p=Object.values(manifest).find(p=>p.seat===seat&&p.sourceId===id);assert.equal(board[p.square].moved,split);}const v=Object.values(manifest).find(p=>p.seat===seat&&p.sourceId==='w:d3');assert.equal(v.logical,'venari');assert.equal(board[v.square].logical,'venari');}}
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Mixed cage with Nyx force boundary and Banshee partial push '+mode+i,()=>{
 const caster=mode==='ffa'?'B':'C',victim=mode==='ffa'?'C':'D',ct=seat(caster,i),enemyPawn=unit(victim,'p'),enemyKnight=unit(victim,'n');
 let g=setup(i,mode,{f4:v,g6:enemyPawn,e6:unit(caster,'n')},{kits:{[seat('A',i)]:'khora',[ct]:'nyx'}});g=action(g,spell(i,'strangledome','g7'));while(g.turn!==ct)g=tickKing(g);
 denied(g,spell(i,'mindcontrol','g6','h6'));assert.equal(at(g,i,'g6').id,victim+':g6');
 g=setup(i,mode,{f4:v,g6:enemyPawn,g5:unit(caster,'r'),f5:enemyKnight},{kits:{[seat('A',i)]:'khora',[ct]:'banshee'}});g=action(g,spell(i,'strangledome','g7'));while(g.turn!==ct)g=tickKing(g);
 denied(g,spell(i,'sonicboom','g5','g6'));assert.ok(has(g,spell(i,'sonicboom','g5','f5')));
 g=setup(i,mode,{f4:v,g6:enemyPawn,f6:unit(caster,'r'),h6:enemyKnight},{kits:{[seat('A',i)]:'khora',[ct]:'banshee'}});g=action(g,spell(i,'strangledome','g7'));while(g.turn!==ct)g=tickKing(g);g=action(g,spell(i,'sonicboom','f6','g6'));assert.equal(at(g,i,'g6').id,victim+':g6');assert.equal(at(g,i,'i6').id,victim+':h6');
});
test('Native cage is mutually exclusive with new Wisp/Lavos/Gara/Oberon terrain',()=>{
 for(const kit of ['wisp','lavos','gara','oberon']){
  let g=setup(0,'ffa',{f4:v,j7:b('n')},{kits:{s:'khora',e:kit}});g=action(g,spell(0,'strangledome','g7'));
  if(kit==='wisp')denied(g,{kind:'spell',spellId:'reservoir',from:'h7',to:'h7',mode:'haste'});
  if(kit==='gara')denied(g,spell(0,'vitrify','h7','i7'));
  if(kit==='oberon')denied(g,spell(0,'hallowed','h7'));
  if(kit==='lavos'){g.board.i7=g.board.j7;delete g.board.j7;denied(g,spell(0,'vial','i7','g7'));}
 }
});
test('Styanax/Baruuk/Lavos recognize blocked retreat at cage boundary, preserve fallback',()=>{
 let g=setup(0,'ffa',{f4:v,g4:b('r'),g6:c('p')},{kits:{s:'khora',e:'styanax'}});g=action(g,spell(0,'strangledome','g7'));
 // A hostile outside cage cannot directly target into a ray-bound cage with Axios.
 denied(g,spell(0,'axios','g4','g6'));
 // Adjacent Tharros isn't a line-directed shot: blocked retreat yields noCapture.
 g.board.g5=g.board.g4;delete g.board.g4;g=action(g,spell(0,'tharros','g6'));assert.equal(g.board.g6.id,'C:g6');assert.ok(status(g,0,'g6','noCapture'));
 g=setup(0,'ffa',{f4:v,g4:b('r'),g6:c('p')},{kits:{s:'khora',e:'baruuk'}});g=action(g,spell(0,'strangledome','g7'));g.restraints.e=0;
 g=action(g,spell(0,'serenestorm','g4','g5'));assert.equal(g.board.g6.id,'C:g6');assert.ok(status(g,0,'g6','immobile'));
 g=setup(0,'ffa',{f4:v,g4:b('r'),g6:c('p'),g14:null,k14:c('k')},{kits:{s:'khora',e:'lavos'}});g=action(g,spell(0,'strangledome','g7'));g=action(g,{...spell(0,'probe','g4'),mode:'file'});assert.equal(g.board.g6.id,'C:g6');
});
import {newKhoraHeldGame} from '../public/echiquier/four-engine.mjs';
test('Native experimental constructor and historical fixture helper, no default admission',()=>{
 const kits={s:'khora',e:'wisp',n:'oberon',w:'rhino'};
 assert.throws(()=>newKhoraHeldGame({kits}));assert.throws(()=>newKhoraHeldGame({kits:{...kits,s:'wisp'},heldKits:true}));
 let g=newKhoraHeldGame({kits,heldKits:true,topology:'island_deployment',mode:'teams',firstSeat:'n'});assert.equal(g.ready,true);assert.equal(g.turn,'n');assert.deepEqual(g.board,prepareKhoraNativeFormation(kits,'island_deployment').board);g=action(g,fourLegalActions(g).find(a=>a.kind==='move'));assert.equal(g.ply,1);
 assert.throws(()=>newFourGame({kits}));assert.deepEqual(newFourGame({kits,experimentalKits:true}).board,prepareKhoraNativeFormation(kits,'obstacles').board);
});
