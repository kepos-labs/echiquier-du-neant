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
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'oberon'},experimentalKits:true,rapid:true,...opts});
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





test('Oberon exact metadata and closed normal gate',()=>{
 assert.ok(FOUR_KITS.oberon);assert.equal(FOUR_STARTER_KITS.oberon,undefined);
 assert.throws(()=>newFourGame({kits:{s:'oberon'}}));
 assert.deepEqual(FOUR_KITS.oberon.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['smite',3,2,3],['hallowed',3,4,3],['reckoning',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Oberon Smite actual victim retreat and adjacent hostile pawns '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('r'),g6:b('n'),h7:d('p'),i6:c('p'),g5:b('p')});
  const m=spell(i,'smite','g6');assert.ok(has(g,m));
  const out=action(g,m);assert.equal(at(out,i,'h6').id,'B:g6');
  assert.ok(status(out,i,'h7','noCapture'));assert.equal(Boolean(status(out,i,'i6','noCapture')),mode==='ffa');assert.equal(status(out,i,'g5','noCapture'),undefined);
  assert.equal(ready(out,i,'smite').remaining,2);
  const blocked=setup(i,mode,{f5:a('r'),g6:b('n'),h6:a('p')});denied(blocked,m);
 });
 test('Oberon zone local row, replacement + expiry '+mode+' '+i,()=>{
  let g=setup(i,mode,{f5:a('r')});
  g=action(g,spell(i,'hallowed','f5'));
  assert.deepEqual(g.blessedZones.map(w=>w.square).sort(),['e5','f5','g5'].map(s=>rot(s,i)).sort());
  assert.equal(ready(g,i,'hallowed').remaining,2);
  let expire=g;for(let j=0;j<11;j++)expire=tickKing(expire);
  assert.equal(expire.blessedZones.length,0);
  let copy=structuredClone(g);copy.turn=seat('A',i);copy.powerSlots[seat('A',i)].hallowed.readyAt=0;
  copy=action(copy,spell(i,'hallowed','f6'));assert.deepEqual(copy.blessedZones.map(w=>w.square).sort(),['e6','f6','g6'].map(s=>rot(s,i)).sort());
 });
 test('Oberon Reckoning local versus global zone target '+mode+' '+i,()=>{
  const g=setup(i,mode,{f5:a('r'),f6:b('n'),e5:c('p'),h5:d('n'),g6:b('p')});
  const local=action(g,spell(i,'reckoning','f5'));assert.ok(status(local,i,'f6','immobile'));assert.equal(status(local,i,'h5','immobile'),undefined);
  let zone=action(g,spell(i,'hallowed','g5'));for(let j=0;j<3;j++)zone=tickKing(zone);
  denied(zone,spell(i,'reckoning','f5'));
  const out=action(zone,spell(i,'reckoning','h1'));assert.ok(status(out,i,'f6','immobile'));assert.ok(status(out,i,'h5','immobile'));assert.equal(status(out,i,'g6','immobile'),undefined);
 });
 test('Oberon Renewal removes hostile malus on actual classic arrival not protection '+mode+' '+i,()=>{
  let g=setup(i,mode,{f4:a('r')});
  g=action(g,spell(i,'hallowed','f5'));for(let j=0;j<3;j++)g=tickKing(g);
  for(const [kind,value] of [['noCapture',true],['rangeReduction',1],['absorb',true],['vampire',true]])g.statusBook=putStatus(g.statusBook,g,{pieceId:'A:f4',source:kind==='absorb'?seat('A',i):seat('B',i),kind,clock:'source-start',duration:3,value});
  const out=action(g,move(i,'f4','f5'));
  assert.equal(status(out,i,'f5','noCapture'),undefined);assert.equal(status(out,i,'f5','vampire'),undefined);
  assert.ok(status(out,i,'f5','rangeReduction'));assert.ok(status(out,i,'f5','absorb'));
 });
}
import {FOUR_TOPOLOGIES,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Oberon existing freeze suspended on zone, returns on exit and expiry '+mode+' '+i,()=>{
 let g=setup(i,mode,{f5:a('r')});
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'A:f5',source:seat('B',i),kind:'immobile',clock:'victim-end',duration:8,value:true});
 denied(g,move(i,'f5','f6'));g=action(g,spell(i,'hallowed','f5'));for(let j=0;j<3;j++)g=tickKing(g);
 assert.ok(status(g,i,'f5','immobile'));assert.ok(has(g,move(i,'f5','f6')));
 let exit=action(g,move(i,'f5','f6'));for(let j=0;j<3;j++)exit=tickKing(exit);
 assert.ok(status(exit,i,'f6','immobile'));denied(exit,move(i,'f6','f5'));
 let expire=g;for(let j=0;j<8;j++)expire=tickKing(expire);
 assert.equal(expire.blessedZones.length,0);assert.ok(status(expire,i,'f5','immobile'));denied(expire,move(i,'f5','f6'));
 const sameBoard=structuredClone(expire);sameBoard.blessedZones=g.blessedZones;assert.deepEqual(FOUR_SEATS.map(s=>fourIsCheck(expire,s)),FOUR_SEATS.map(s=>fourIsCheck(sameBoard,s)));
 // Moving on the zone instead permanently cleanses the suspended status.
 const clean=action(g,move(i,'f5','g5'));assert.equal(status(clean,i,'g5','immobile'),undefined);
});
test('Oberon protects only owner, partner on same zone may be forced and cannot renew',()=>{
 let g=setup(0,'teams',{f5:a('r'),g5:c('n'),f7:b('r'),g7:b('r')},{kits:{s:'oberon',e:'styanax',n:'oberon'}});
 g=action(g,spell(0,'hallowed','f5'));
 denied(g,spell(0,'axios','f7','f5'));assert.ok(has(g,spell(0,'axios','g7','g5')));
 const forced=action(g,spell(0,'axios','g7','g5'));assert.equal(forced.board.g6.id,'C:g5');
 let p=setup(0,'teams',{f4:c('r')},{kits:{s:'oberon',n:'oberon'}});
 p=action(p,spell(0,'hallowed','f5'));p=tickKing(p);
 p.statusBook=putStatus(p.statusBook,p,{pieceId:'C:f4',source:'e',kind:'noCapture',clock:'victim-end',duration:3,value:true});
 const moved=action(p,move(0,'f4','f5'));assert.ok(status(moved,0,'f5','noCapture'));
});
test('Oberon zone cleans hostile fire but rejects partner fire and new overlapping terrain',()=>{
 for(const mode of ['ffa','teams']){
  let g=setup(0,mode,{f5:c('n')},{kits:{s:'oberon',n:'nezha'},turn:'n'});
  g=action(g,spell(0,'firewalker','f5','f7'));g=tickKing(g);
  assert.ok(g.fires.f5);const m=spell(0,'hallowed','f5');
  if(mode==='teams')denied(g,m);else{const out=action(g,m);assert.equal(out.fires.f5,undefined);assert.ok(out.fires.f6);assert.ok(out.blessedZones.some(w=>w.square==='f5'));}
 }
 for(const [kit,id,from,to,pieces] of [['loki','decoy','f5','f5',{}],['ivara','zipline','f5','f8',{}],['gara','vitrify','f5','g6',{f6:b('n')}],['nezha','firewalker','f5','f7',{f5:b('n')}]]){
  let g=setup(0,'ffa',pieces,{kits:{s:'oberon',e:kit}});
  g=action(g,spell(0,'hallowed','f5'));denied(g,spell(0,id,from,to));
 }
});
test('Hallowed rejects existing decoy, terrain reservations, other zone, hostile king; partner king allowed',()=>{
 for(const [kit,id,from,to,pieces] of [['loki','decoy','f5','f5',{}],['ivara','zipline','f5','f8',{}],['gara','vitrify','f5','g6',{f6:b('n')}],['oberon','hallowed','f5','f5',{}]]){
  let g=setup(0,'ffa',pieces,{kits:{s:'oberon',e:kit},turn:'e'});g=action(g,spell(0,id,from,to));while(g.turn!=='s')g=tickKing(g);
  denied(g,spell(0,'hallowed','f5'));
 }
 const p=setup(0,'ffa',{}, {topology:'archipelago_links'});denied(p,spell(0,'hallowed','e4'));
 const f=setup(0,'ffa',{}, {topology:'fortified'});denied(f,spell(0,'hallowed','d3'));
 const h=setup(0,'ffa',{}, {topology:'ring'});denied(h,spell(0,'hallowed','e6'));
 for(const mode of ['ffa','teams']){
  const g=setup(0,mode,{g14:null,f5:c('k')});const m=spell(0,'hallowed','f5');
  if(mode==='ffa')denied(g,m);else assert.ok(has(g,m));
 }
});
test('Oberon terrain purge cannot expose own sovereign; Smite/ Reckoning safety',()=>{
 let g=setup(0,'ffa',{h1:null,h4:a('k'),h6:b('n'),h8:d('r'),n8:null,n7:b('k')},{kits:{s:'oberon',e:'nezha'},turn:'e'});
 g=action(g,spell(0,'firewalker','h6','j6'));g=tickKing(g);g=tickKing(g);
 assert.equal(fourIsCheck(g,'s'),false);denied(g,spell(0,'hallowed','h6'));
 for(let i=0;i<4;i++){
  const sm=setup(i,'ffa',{h1:null,h4:a('k'),h8:b('r'),h6:b('p'),f6:a('n')});denied(sm,spell(i,'smite','h6'));
  const r=setup(i,'ffa',{h1:null,h4:a('k'),f5:b('n'),f4:a('r')});assert.equal(fourIsCheck(r,seat('A',i)),true);denied(r,spell(i,'reckoning','f4'));
  const partner=setup(i,'teams',{h1:null,g1:a('k'),g14:null,h14:c('k'),h5:b('r'),h8:b('p'),f8:a('n')});denied(partner,spell(i,'smite','h8'));
 }
});
test('Oberon Renewal legacy blind and range cap, no false purge on shield rebound',()=>{
 let g=setup(0,'ffa',{f4:a('r')});g=action(g,spell(0,'hallowed','f4'));for(let j=0;j<3;j++)g=tickKing(g);
 g.effects['A:f4']={blind:{e:g.turns.s+2}};
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'A:f4',source:'e',kind:'warcryCap',clock:'victim-end',duration:2,value:1});
 const clean=action(g,move(0,'f4','g4'));assert.equal(clean.effects['A:f4'],undefined);assert.equal(status(clean,0,'g4','warcryCap'),undefined);
 let shield=setup(0,'ffa',{f4:a('r'),f5:b('p')},{kits:{s:'oberon',e:'rhino'}});
 shield=action(shield,spell(0,'hallowed','f5'));shield=action(shield,spell(0,'ironskin','f5'));shield=tickKing(shield);shield=tickKing(shield);
 shield.statusBook=putStatus(shield.statusBook,shield,{pieceId:'A:f4',source:'e',kind:'vampire',clock:'source-start',duration:3,value:true});
 const out=action(shield,move(0,'f4','f5'));assert.equal(out.board.f4.id,'A:f4');assert.ok(status(out,0,'f4','vampire'));
});
test('Oberon Banshee tax primary Smite only; Reckoning incidental zone no tax',()=>{
 const g=setup(0,'ffa',{f5:a('r'),g6:b('n'),g7:b('b'),h7:d('p')},{kits:{s:'oberon',e:'banshee'}});
 assert.equal(ready(action(g,spell(0,'smite','g6')),0,'smite').wait,4);
 const r=setup(0,'ffa',{f5:a('r'),f6:b('n'),g6:b('b')},{kits:{s:'oberon',e:'banshee'}});
 assert.equal(ready(action(r,spell(0,'reckoning','f5')),0,'reckoning').wait,0);
});
test('Oberon zone cleanup on forfeit and eight map opening exact/mixed',()=>{
 let g=setup(0,'ffa',{});g=action(g,spell(0,'hallowed','f5'));const out=forfeitFourSeat(g,'s');assert.ok(out.ok);assert.equal(out.state.blessedZones.length,0);
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'oberon'])),{s:'oberon',e:'nezha',n:'gara',w:'trinity'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='oberon'?FOUR_SEATS:['s']){
  let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});
  assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);
 }
});
test('Oberon Reckoning useless when all targets immune or outside active zone; Smite cannot force blessed victim',()=>{
 const immune=setup(0,'ffa',{f5:a('r'),f6:b('p'),n8:null,g7:b('k')},{kits:{s:'oberon',e:'trinity'}});denied(immune,spell(0,'reckoning','f5'));
 let zone=setup(0,'ffa',{f5:a('r'),f6:b('n')});zone=action(zone,spell(0,'hallowed','j5'));for(let j=0;j<3;j++)zone=tickKing(zone);
 denied(zone,spell(0,'reckoning','f5'));denied(zone,spell(0,'reckoning','h1'));
 let warded=setup(0,'ffa',{f5:a('r'),f6:b('n')},{kits:{s:'oberon',e:'oberon'},turn:'e'});warded=action(warded,spell(0,'hallowed','f6'));while(warded.turn!=='s')warded=tickKing(warded);
 denied(warded,spell(0,'smite','f6'));
});

test('Oberon real classic capture on blessed ground purges Chroma reaction immediately',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f5:b('r')},{kits:{s:'oberon',e:'chroma'}});
 g=action(g,spell(0,'hallowed','f5'));for(let j=0;j<3;j++)g=tickKing(g);
 const out=applyFourAction(g,move(0,'f4','f5'));assert.ok(out.ok);
 assert.ok(out.events.some(e=>e.effect==='chromaSlow'));assert.ok(out.events.some(e=>e.effect==='renewal'));
 assert.equal(status(out.state,0,'f5','chromaSlow'),undefined);assert.equal(out.state.board.f5.id,'A:f4');
});
