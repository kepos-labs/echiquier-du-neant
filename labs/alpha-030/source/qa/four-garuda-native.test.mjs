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
 const board=Object.fromEntries(Object.entries(positions).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.role+':'+s,seat:seat(p.role,i),type:p.type}]));
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'garuda'},experimentalKits:true,rapid:true,...opts});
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





const blood=(i,from,to,sacrifice)=>({...spell(i,'bloodletting',from,to),sacrifice:rot(sacrifice,i)});
test('Garuda exact metadata and original starter gate',()=>{
 assert.ok(FOUR_KITS.garuda);assert.equal(FOUR_STARTER_KITS.garuda,undefined);
 assert.throws(()=>newFourGame({kits:{s:'garuda'}}));
 assert.deepEqual(FOUR_KITS.garuda.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['mirror',3,2,3],['bloodletting',2,5,5],['talons',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Garuda Mirror protects strictly ahead, not flank '+mode+' '+i,()=>{
  const g=setup(i,mode,{f4:a('n'),f7:b('r'),h5:b('r'),h4:a('q')});
  denied(g,spell(i,'mirror','h4','h5'));denied(g,spell(i,'mirror','f4','g5'));
  const out=action(g,spell(i,'mirror','f4','f5'));assert.ok(status(out,i,'f5','frontGuard'));
  denied(out,move(i,'f7','f5'));assert.ok(has(out,move(i,'h5','f5')));
  let expire=out;for(let j=0;j<7;j++)expire=tickKing(expire);assert.equal(status(expire,i,'f5','frontGuard'),undefined);
 });
 test('Garuda Bloodletting exact sacrifice, ordinary quiet native geometry '+mode+' '+i,()=>{
  const g=setup(i,mode,{f3:a('p'),f4:a('n'),h4:a('q'),e5:b('p')});
  const m=blood(i,'f4','g6','f3');assert.ok(has(g,m));
  denied(g,spell(i,'bloodletting','f4','g6'));denied(g,blood(i,'f4','e5','f3'));denied(g,blood(i,'h1','g1','f3'));
  const out=applyFourAction(g,m);assert.ok(out.ok);assert.equal(at(out.state,i,'f3'),undefined);assert.equal(at(out.state,i,'g6').id,'A:f4');
  assert.ok(out.events.some(e=>e.kind==='destroy'&&e.sacrifice));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));
  assert.equal(ready(out.state,i,'bloodletting').remaining,1);
 });
 test('Garuda Talons voluntary retreat blocked, attacks intact, two personal turns '+mode+' '+i,()=>{
  const g=setup(i,mode,{f4:a('r'),f6:b('n'),g4:d('p'),e4:c('p')});
  const m=spell(i,'talons','f6','g4');assert.ok(has(g,m));assert.ok(has(g,spell(i,'talons','f6')));
  assert.equal(has(g,spell(i,'talons','e4')),mode==='ffa');
  const out=action(g,m);assert.ok(status(out,i,'f6','talons'));assert.ok(status(out,i,'g4','talons'));
  denied(out,move(i,'f6','e4'));assert.ok(has(out,move(i,'f6','g8')));
  let next=tickKing(out);assert.ok(status(next,i,'f6','talons'));for(let n=0;n<3;n++)next=tickKing(next);
  assert.equal(next.turn,seat('B',i));assert.ok(status(next,i,'f6','talons'));next=tickKing(next);assert.equal(status(next,i,'f6','talons'),undefined);
 });
 test('Garuda Soif de sang real classic loss nonpawn only '+mode+' '+i,()=>{
  let g=setup(i,mode,{f5:a('n'),f6:b('r')},{turn:seat('B',i)});
  const s=seat('A',i);g.powerSlots[s].mirror.readyAt=5;g.powerSlots[s].talons.unlockAt=11;g.powerSlots[s].talons.readyAt=11;
  const out=action(g,move(i,'f6','f5'));assert.equal(out.powerSlots[s].mirror.readyAt,4);assert.equal(out.powerSlots[s].talons.readyAt,11);
  g=setup(i,mode,{f5:a('p'),f6:b('r')},{turn:seat('B',i)});g.powerSlots[s].mirror.readyAt=5;
  assert.equal(action(g,move(i,'f6','f5')).powerSlots[s].mirror.readyAt,5);
 });
}
import {FOUR_TOPOLOGIES} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Talons true two hostile Garuda sources combine and expire independently',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f6:b('r'),f8:c('r')},{kits:{s:'garuda',n:'garuda'}});
 g=action(g,spell(0,'talons','f6'));assert.equal(g.statusBook['B:f6'].filter(r=>r.kind==='talons').length,1);g=tickKing(g);
 g=action(g,spell(0,'talons','f6'));g=tickKing(g);g=tickKing(g);
 assert.equal(g.statusBook['B:f6'].filter(r=>r.kind==='talons').length,2);
 denied(g,move(0,'f6','f5'));denied(g,move(0,'f6','f7'));assert.ok(has(g,move(0,'f6','g6')));
 g=tickKing(g);for(let n=0;n<3;n++)g=tickKing(g);
 assert.equal(g.statusBook['B:f6'].filter(r=>r.kind==='talons').length,1);
 assert.ok(has(g,move(0,'f6','f5')));denied(g,move(0,'f6','f7'));
});
test('Talons denies voluntary Chroma bonus retreat but allows lateral bonus, retains mark',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f6:b('r')},{kits:{s:'garuda',e:'chroma'},turn:'e'});
 g=action(g,spell(0,'thorns','f6'));g=tickKing(g);g=tickKing(g);g=action(g,spell(0,'talons','f6'));
 const bonus=to=>({kind:'bonus',bonusId:'thornstep',from:'f6',to});
 denied(g,bonus('f5'));assert.ok(has(g,bonus('e6')));
 const out=action(g,bonus('e6'));assert.equal(out.turn,'e');assert.ok(status(out,0,'e6','talons'));assert.equal(status(out,0,'e6','thornReady'),undefined);
});
test('Talons permits actual forced own Rhino target retreat and opponent Gyre forced movement',()=>{
 let g=setup(0,'ffa',{e5:a('r'),f5:b('n'),f6:b('n')},{kits:{s:'garuda',e:'rhino'}});
 g=action(g,spell(0,'talons','f5'));denied(g,move(0,'f5','e3'));
 const out=action(g,spell(0,'rhinocharge','f6','f5'));assert.equal(out.board.f4.id,'B:f5');assert.ok(status(out,0,'f4','talons'));
 let force=setup(0,'ffa',{e5:a('r'),f5:b('p'),f2:c('r')},{kits:{s:'garuda',n:'gyre'}});
 force=action(force,spell(0,'talons','f5'));force=tickKing(force);
 const moved=action(force,spell(0,'coil','f4','f5'));assert.equal(moved.board.f4.id,'B:f5');assert.ok(status(moved,0,'f4','talons'));
});
for(let i=0;i<4;i++)test('Mirror rear and remote capture direction, actual Nyx/Sonar bypass '+i,()=>{
 let g=setup(i,'ffa',{f4:a('n'),f2:b('r')});g=action(g,spell(i,'mirror','f4','f5'));assert.ok(has(g,move(i,'f2','f5')));
 const long=setup(i,'ffa',{f4:a('n'),f10:b('r')});const warded=action(long,spell(i,'mirror','f4','f5'));denied(warded,move(i,'f10','f5'));
 const remote=setup(i,'ffa',{f4:a('n'),g6:b('n'),g5:b('n')},{kits:{[seat('A',i)]:'garuda',[seat('B',i)]:'excalibur'}});
 const r=action(remote,spell(i,'mirror','f4','f5'));denied(r,spell(i,'blade','g6','f5'));assert.ok(has(r,spell(i,'blade','g5','f5')));
 for(const kit of ['nyx','banshee']){
  let h=setup(i,'ffa',{f4:a('n'),f7:b('r')},{kits:{[seat('A',i)]:'garuda',[seat('B',i)]:kit}});
  h=action(h,spell(i,'mirror','f4','f5'));denied(h,move(i,'f7','f5'));
  h=action(h,spell(i,kit==='nyx'?'bolts':'sonar','f5'));while(h.turn!==seat('B',i))h=tickKing(h);
  assert.ok(has(h,move(i,'f7','f5')));assert.equal(Boolean(status(h,i,'f5','frontGuard')),kit==='banshee');
 }
});
test('Bloodletting pre-sacrifice quiet path, no castling/EP/promotion/teleport, and no new EP right',()=>{
 let g=setup(0,'ffa',{f2:a('p'),g2:a('p'),h1:null,h2:a('k')});
 const out=action(g,blood(0,'f2','f4','g2'));assert.equal(out.board.f4.id,'A:f2');assert.equal(out.ep.s,undefined);
 const blocked=setup(0,'ffa',{f4:a('r'),f5:a('p')});denied(blocked,blood(0,'f4','f6','f5'));denied(blocked,blood(0,'f4','f5','f5'));
 const promo=setup(0,'ffa',{f10:a('p'),g3:a('p')});denied(promo,blood(0,'f10','f11','g3'));
 const portal=setup(0,'ffa',{e4:a('n'),f2:a('p')},{topology:'archipelago_links'});denied(portal,blood(0,'e4','j10','f2'));
 const ep=setup(0,'ffa',{f5:a('p'),f6:b('p'),g2:a('p')},{ep:{e:{owner:'e',pawnId:'B:f6',square:'f6',passed:'g6'}}});denied(ep,blood(0,'f5','g6','g2'));
});
for(let i=0;i<4;i++)test('Bloodletting atomic royal safety and own sacrifice no reward '+i,()=>{
 for(const mode of ['ffa','teams']){
  const g=setup(i,mode,{h1:null,h4:a('k'),h6:a('p'),h8:b('r'),f6:a('n'),g5:a('r')});
  denied(g,blood(i,'f6','g8','h6'));const out=action(g,blood(i,'g5','h5','h6'));assert.equal(at(out,i,'h6'),undefined);assert.equal(at(out,i,'h5').id,'A:g5');
 }
 const p=setup(i,'teams',{g14:null,e8:c('k'),k8:b('r'),h8:a('p'),f4:a('n')});denied(p,blood(i,'f4','g6','h8'));
});
test('Passive does not refund absorbed capture or remote destruction/capture',()=>{
 let g=setup(0,'ffa',{f5:a('n'),f6:b('r')},{turn:'e'});g.powerSlots.s.mirror.readyAt=5;
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'A:f5',source:'s',kind:'absorb',clock:'source-start',duration:3,value:true});
 assert.equal(action(g,move(0,'f6','f5')).powerSlots.s.mirror.readyAt,5);
 for(const kit of ['ivara','excalibur']){
  let h=setup(0,'ffa',{f5:a('n'),g6:b('n')},{kits:{s:'garuda',e:kit},turn:'e'});h.powerSlots.s.mirror.readyAt=5;
  h=action(h,spell(0,kit==='ivara'?'artemis':'blade','g6','f5'));assert.equal(h.powerSlots.s.mirror.readyAt,5);
 }
});
test('Garuda eight maps exact starts, all rotations/modes + mixed Garuda/Chroma/Rhino/Gyre',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'garuda'])),{s:'garuda',e:'chroma',n:'rhino',w:'gyre'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='garuda'?FOUR_SEATS:['s']){
  let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});
  assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);
 }
});
test('Talons does not remove geometric check or block bounced attempted capture',()=>{
 const checked=setup(0,'ffa',{h1:null,h4:a('k'),f5:b('n'),f4:a('r')});
 assert.ok(fourIsCheck(checked,'s'));denied(checked,spell(0,'talons','f5'));
 let g=setup(0,'ffa',{e6:a('r'),f6:b('r'),f5:c('p')},{kits:{s:'garuda',n:'rhino'},turn:'n'});
 g=action(g,spell(0,'ironskin','f5'));g=tickKing(g);g=action(g,spell(0,'talons','f6'));
 const out=action(g,move(0,'f6','f5'));assert.equal(out.board.f6.id,'B:f6');assert.equal(out.board.f5.id,'C:f5');assert.equal(status(out,0,'f5','absorb'),undefined);
});
test('Bloodletting cannot masquerade as actual castling; pre-existing king castle is legal only as normal move',()=>{
 const g=setup(0,'ffa',{k1:a('r'),f3:a('p')});
 const castle=fourLegalActions(g).find(i=>i.kind==='move'&&i.from==='h1'&&i.to==='j1');assert.ok(castle);
 denied(g,blood(0,'h1','j1','f3'));
});
test('Mirror protects even against king from strictly ahead, not against side; Talons Banshee pair tax once',()=>{
 const front=setup(0,'ffa',{f4:a('n'),n8:null,g6:b('k')});const p=action(front,spell(0,'mirror','f4','f5'));denied(p,move(0,'g6','f5'));
 const side=setup(0,'ffa',{f4:a('n'),n8:null,g5:b('k')});const q=action(side,spell(0,'mirror','f4','f5'));assert.ok(has(q,move(0,'g5','f5')));
 const g=setup(0,'ffa',{f4:a('r'),f6:b('n'),g6:b('b'),h4:d('p')},{kits:{s:'garuda',e:'banshee'}});
 assert.equal(ready(action(g,spell(0,'talons','f6','h4')),0,'talons').wait,1);
});
