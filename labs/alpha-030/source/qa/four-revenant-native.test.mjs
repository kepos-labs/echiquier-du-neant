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
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'revenant'},experimentalKits:true,rapid:true,...opts});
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





test('Revenant metadata and gate',()=>{
 assert.ok(FOUR_KITS.revenant);assert.equal(FOUR_STARTER_KITS.revenant,undefined);assert.throws(()=>newFourGame({kits:{s:'revenant'}}));
 assert.deepEqual(FOUR_KITS.revenant.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['thrall',3,2,3],['reave',2,5,4],['danse',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Thrall quiet through once, no extended attack '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('r'),f5:b('p'),f7:b('n'),e5:c('p')});
  assert.equal(has(g,spell(i,'thrall','e5')),mode==='ffa');g=action(g,spell(i,'thrall','f5'));assert.equal(status(g,i,'f5','thrall').source,seat('A',i));
  while(g.turn!==seat('A',i))g=tickKing(g);assert.ok(has(g,move(i,'f4','f5')));assert.ok(has(g,move(i,'f4','f6')));denied(g,move(i,'f4','f7'));
  g=action(g,move(i,'f4','f6'));assert.equal(at(g,i,'f5').id,'B:f5');while(g.turn!==seat('A',i))g=tickKing(g);assert.equal(status(g,i,'f5','thrall'),undefined);
 });
 test('Reave traverses piece preserves identity '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('r'),f5:b('p'),g4:c('n')});assert.ok(has(g,spell(i,'reave','f4','h4')));
  g=action(g,spell(i,'reave','f4','f6'));assert.equal(at(g,i,'f6').id,'A:f4');assert.equal(at(g,i,'f5').id,'B:f5');assert.ok(status(g,i,'f5','noCapture'));
 });
 test('Danse far first, blocked pawn destruction, partner exclusion '+mode+i,()=>{
  let g=setup(i,mode,{f5:a('r'),f6:b('n'),f7:b('n'),g5:b('p'),h5:a('n'),e5:c('p')});
  let out=applyFourAction(g,spell(i,'danse','f5'));assert.ok(out.ok);g=out.state;assert.equal(at(g,i,'f8').id,'B:f7');assert.equal(at(g,i,'f7').id,'B:f6');assert.equal(at(g,i,'g5'),undefined);assert.equal(out.events.filter(e=>e.kind==='destroy').length,1);assert.equal(out.events.filter(e=>e.kind==='capture').length,0);
  assert.equal(at(g,i,mode==='ffa'?'d5':'e5').id,'C:e5');
 });
 test('Mesmer home capture freezes next attacker turn '+mode+i,()=>{
  let g=setup(i,mode,{f2:a('p'),f4:b('r')},{turn:seat('B',i)});g=action(g,move(i,'f4','f2'));assert.equal(status(g,i,'f2','immobile').until,g.turns[seat('B',i)]+1);
  while(g.turn!==seat('B',i))g=tickKing(g);assert.equal(fourLegalActions(g).some(a=>a.from===rot('f2',i)),false);g=tickKing(g);assert.equal(status(g,i,'f2','immobile'),undefined);
 });
}
import {FOUR_TOPOLOGIES} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Revenant native exact openings across eight maps, rotations/modes, mixed',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'revenant'])),{s:'revenant',e:'rhino',n:'styanax',w:'valkyr'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='revenant'?FOUR_SEATS:['s']){
  let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);
 }
});
test('Thrall preserves geometrical royal blocking, cannot chain through two marked pawns',()=>{
 let g=setup(0,'ffa',{n8:null,f8:b('k'),f4:a('r'),f5:b('p'),f6:d('p')});
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:f5',source:'s',kind:'thrall',clock:'source-start',duration:2,value:true});
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'D:f6',source:'s',kind:'thrall',clock:'source-start',duration:2,value:true});
 assert.equal(fourIsCheck(g,'e'),false);denied(g,move(0,'f4','f7'));assert.ok(has(g,move(0,'f4','f5')));
});
test('Reave direct hostile silence, partner unaffected, cannot cross king or statue',()=>{
 let g=setup(0,'teams',{f4:a('r'),f5:c('p'),g4:b('n'),e4:d('k'),a7:null});
 let moved=action(g,spell(0,'reave','f4','f6'));assert.equal(status(moved,0,'f5','noCapture'),undefined);
 denied(g,spell(0,'reave','f4','d4'));
 g.board.g4={id:'statue',seat:null,type:'n',moved:true};denied(g,spell(0,'reave','f4','h4'));
});
test('Danse immunity does not destroy pawn; capture-only absorption does not protect from explicit destruction',()=>{
 let g=setup(0,'ffa',{f5:a('r'),g5:b('p'),h5:a('n'),n8:null,g6:b('k'),f6:d('n')},{kits:{s:'revenant',e:'trinity'}});
 let result=action(g,spell(0,'danse','f5'));assert.equal(at(result,0,'g5').id,'B:g5');assert.equal(at(result,0,'f7').id,'D:f6');
 g=setup(0,'ffa',{f5:a('r'),g5:b('p'),h5:a('n')},{kits:{s:'revenant',e:'rhino'}});
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:g5',source:'e',kind:'absorb',clock:'source-start',duration:3,value:true});
 result=action(g,spell(0,'danse','f5'));assert.equal(at(result,0,'g5'),undefined);assert.equal(result.statusBook['B:g5'],undefined);
});
test('Mesmer only effective capture: remote Blade, rank3, king, absorption, Fury',()=>{
 let g=setup(0,'ffa',{f2:a('p'),f4:b('r')},{kits:{s:'revenant',e:'excalibur'},turn:'e'});g=action(g,spell(0,'blade','f4','f2'));assert.ok(status(g,0,'f4','immobile'));
 g=setup(0,'ffa',{f3:a('p'),f4:b('r')},{turn:'e'});g=action(g,move(0,'f4','f3'));assert.equal(status(g,0,'f3','immobile'),undefined);
 g=setup(0,'ffa',{f2:a('p'),f3:b('k'),n8:null},{turn:'e'});g=action(g,move(0,'f3','f2'));assert.equal(status(g,0,'f2','immobile'),undefined);
 g=setup(0,'ffa',{f2:a('p'),f4:b('r')},{turn:'e'});g.statusBook=putStatus(g.statusBook,g,{pieceId:'A:f2',source:'s',kind:'absorb',clock:'source-start',duration:2,value:true});g=action(g,move(0,'f4','f2'));assert.equal(status(g,0,'f4','immobile'),undefined);
 g=setup(0,'ffa',{f2:a('p'),g4:b('n')},{kits:{s:'revenant',e:'valkyr'},turn:'e'});g=action(g,move(0,'g4','f2'));assert.ok(status(g,0,'f2','fury'));assert.equal(status(g,0,'f2','immobile'),undefined);
});
test('Mesmer Trinity capture final adjacent to own king vs departure adjacent',()=>{
 let g=setup(0,'ffa',{h1:null,j1:a('k'),f2:a('p'),g3:b('p'),n8:null,g1:b('k')},{kits:{s:'revenant',e:'trinity'},turn:'e'});g=action(g,move(0,'g3','f2'));assert.equal(status(g,0,'f2','immobile'),undefined);
 g=setup(0,'ffa',{f2:a('p'),g3:b('p'),n8:null,h4:b('k')},{kits:{s:'revenant',e:'trinity'},turn:'e'});g=action(g,move(0,'g3','f2'));assert.ok(status(g,0,'f2','immobile'));
});
for(let i=0;i<4;i++)test('Reave and Danse cannot expose own or partner king '+i,()=>{
 for(const mode of ['ffa','teams']){
  const g=setup(i,mode,{h1:null,f4:a('k'),f6:a('r'),f8:b('r'),g6:b('p')});denied(g,spell(i,'reave','f6','h6'));
 }
 const g=setup(i,'teams',{g14:null,f4:c('k'),f6:b('p'),f8:b('r'),e6:a('n')});denied(g,spell(i,'danse','e6'));
});
test('Banshee tax on hostile Thrall and Reave intermediate only; not Danse area',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f5:b('p'),g5:b('b')},{kits:{s:'revenant',e:'banshee'}});
 const t=g.turns.s;let next=action(g,spell(0,'thrall','f5'));assert.equal(next.powerSlots.s.thrall.readyAt,t+5);
 next=action(g,spell(0,'reave','f4','f6'));assert.equal(next.powerSlots.s.reave.readyAt,t+6);
 next=action(g,spell(0,'danse','f4'));assert.equal(next.powerSlots.s.danse.readyAt,t+1);
});
test('Reave/Thrall/Danse refuse blocked geometry independent of map',()=>{
 const g=setup(0,'ffa',{f4:a('r'),f5:b('p')},{kits:{s:'revenant',e:'gara'}});g.glassWalls=[{owner:'e',square:'f6',expiresAt:2}];
 denied(g,spell(0,'reave','f4','f6'));const out=action(g,spell(0,'danse','f4'));assert.equal(at(out,0,'f5'),undefined);
 let r=setup(0,'ffa',{b4:a('r'),d2:b('p')},{topology:'ring'});denied(r,spell(0,'thrall','d2'));
});
test('Danse no-op with only Trinity force immune pawn; Reave noCapture respects Fury',()=>{
 let g=setup(0,'ffa',{f5:a('r'),g5:b('p'),h5:a('n'),n8:null,g6:b('k')},{kits:{s:'revenant',e:'trinity'}});denied(g,spell(0,'danse','f5'));
 g=setup(0,'ffa',{f4:a('r'),f5:b('n')},{kits:{s:'revenant',e:'valkyr'}});g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:f5',source:'e',kind:'fury',clock:'source-start',duration:1,value:true});
 g=action(g,spell(0,'reave','f4','f6'));assert.equal(status(g,0,'f5','noCapture'),undefined);
});
