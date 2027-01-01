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
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'qorvex'},experimentalKits:true,rapid:true,...opts});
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





const cycle=(g,i)=>{while(g.turn!==seat('A',i))g=tickKing(g);return g;};
const beam=(i,from,dir,to=dir)=>({...spell(i,'crucible',from,to),direction:rot(dir,i)});
test('Qorvex metadata and closed normal gate',()=>{
 assert.ok(FOUR_KITS.qorvex);assert.equal(FOUR_STARTER_KITS.qorvex,undefined);assert.throws(()=>newFourGame({kits:{s:'qorvex'}}));
 assert.deepEqual(FOUR_KITS.qorvex.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['chyrinka',3,2,3],['containment',2,5,4],['crucible',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Qorvex pillar solid and radiates own hostile neighbors only '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('r'),g6:b('n'),e6:c('n')});g=action(g,spell(i,'chyrinka','f6'));assert.equal(g.pillars[0].square,rot('f6',i));assert.equal(g.pillars[0].expiresAt,3);assert.ok(status(g,i,'g6','radiation'));assert.equal(!!status(g,i,'e6','radiation'),mode==='ffa');
  g=cycle(g,i);denied(g,move(i,'f4','f6'));denied(g,move(i,'f4','f7'));
 });
 test('Qorvex containment corridor local left priority and partner exclusion '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('r'),e5:b('n'),g5:d('n'),e6:c('p'),g6:b('n')});g=action(g,spell(i,'containment','f4','f5'));assert.equal(at(g,i,'f5').id,'B:e5');assert.equal(at(g,i,'g5').id,'D:g5');assert.equal(at(g,i,'f6').id,mode==='ffa'?'C:e6':'B:g6');assert.ok(status(g,i,'f5','radiation'));
 });
 test('Qorvex Crucible beam, resonant pillars and explicit destruction '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('r'),g6:b('p'),h7:d('n'),f8:b('n')});g=cycle(action(g,spell(i,'chyrinka','f6')),i);g.powerSlots[seat('A',i)].chyrinka.readyAt=0;g=cycle(action(g,spell(i,'chyrinka','h6')),i); // first mark expired; second refreshes g6
  denied(g,beam(i,'f4','f5'));const out=applyFourAction(g,beam(i,'f4','f5','g6'));assert.ok(out.ok);g=out.state;assert.equal(at(g,i,'g6'),undefined);assert.ok(status(g,i,'h7','immobile'));assert.ok(status(g,i,'f8','immobile'));assert.equal(out.events.filter(e=>e.kind==='capture').length,0);
 });
}
import {FOUR_TOPOLOGIES,fourCell,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Native exact Qorvex openings 80 all map/mode/rotation and mixed',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'qorvex'])),{s:'qorvex',e:'rhino',n:'oberon',w:'hildryn'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='qorvex'?FOUR_SEATS:['s']){
  let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);
 }
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Residual radiation on real hostile move, no royal or partner mark '+mode+i,()=>{
 let g=setup(i,mode,{f4:a('r'),g4:b('n'),e4:c('n')});g=action(g,spell(i,'chyrinka','f6'));assert.equal(status(g,i,'g4','radiation'),undefined);
 g=action(g,move(i,'g4','e5'));assert.equal(status(g,i,'e5','radiation'),undefined); // diagonal from pillar, not orthogonal
 g=action(g,move(i,'e4','g5'));assert.equal(status(g,i,'g5','radiation'),undefined); // diagonal
 g=cycle(g,i);g=tickKing(g);g=action(g,move(i,'e5','g6'));assert.ok(status(g,i,'g6','radiation'));g=action(g,move(i,'g5','e6'));assert.equal(!!status(g,i,'e6','radiation'),mode==='ffa');
});
test('Radiation shared vulnerability bypasses absorb not absolute or noCapture',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g6:b('n'),g8:c('r')},{kits:{s:'qorvex',e:'rhino'}});g=action(g,spell(0,'chyrinka','f6'));g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:g6',source:'e',kind:'absorb',clock:'source-start',duration:3,value:true});g=tickKing(g);
 let absolute=structuredClone(g);absolute.statusBook=putStatus(absolute.statusBook,absolute,{pieceId:'B:g6',source:'e',kind:'absoluteGuard',clock:'source-start',duration:3,value:true});denied(absolute,move(0,'g8','g6'));
 let silenced=structuredClone(g);silenced.statusBook=putStatus(silenced.statusBook,silenced,{pieceId:'C:g8',source:'e',kind:'noCapture',clock:'victim-end',duration:1,value:true});denied(silenced,move(0,'g8','g6'));
 g=action(g,move(0,'g8','g6'));assert.equal(g.board.g6.id,'C:g8');assert.equal(g.statusBook['B:g6'],undefined);
});
test('Beam traverses rempart but stops at void; no resonance across ring hole',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f11:a('r'),g10:b('n')},{topology:'ring'});g=cycle(action(g,spell(0,'chyrinka','f5')),0);g.powerSlots.s.chyrinka.readyAt=0;g=cycle(action(g,spell(0,'chyrinka','f10')),0);
 const out=action(g,beam(0,'f4','f5'));assert.equal(status(out,0,'g10','immobile'),undefined);denied(g,beam(0,'f4','f5','g10'));
 // A rempart shoulder at d3 is solid, not a hole. Beam passes through f6 pillar in prior tests; here crosses fixed rempart.
 g=setup(0,'ffa',{d1:a('r'),d4:b('n')},{topology:'fortified'});g=action(g,beam(0,'d1','d2'));assert.ok(status(g,0,'d4','immobile'));
});
test('Containment complete topology and any royal veto; Crucible hostile king veto, empty line valid',()=>{
 let g=setup(0,'ffa',{f4:a('r'),e5:b('n')},{topology:'ring'});denied(g,spell(0,'containment','f4','f5'));
 g=setup(0,'teams',{f4:a('r'),e5:b('n'),g14:null,g6:c('k')});denied(g,spell(0,'containment','f4','f5'));
 g=setup(0,'ffa',{f4:a('r'),n8:null,f7:b('k')});denied(g,beam(0,'f4','f5'));
 g=setup(0,'ffa',{f4:a('r')});assert.ok(action(g,beam(0,'f4','f5')));
});
test('Pillar function expires precisely owner-start, opaque residual, new cap and no phantom passive',()=>{
 let g=setup(0,'ffa',{h1:null,f4:a('k'),f8:b('r'),g4:a('n'),g7:b('n')});assert.ok(fourIsCheck(g,'s'));g=action(g,spell(0,'chyrinka','f6'));g.pillars[0].expiresAt=1;assert.equal(fourCell(g,'f6'),'pillar');assert.equal(g.pillars[0].expired,undefined);const beforeDawn=action(g,move(0,'g7','e6'));assert.ok(status(beforeDawn,0,'e6','radiation'));
 g=cycle(g,0);assert.equal(g.pillars[0].expired,true);assert.equal(fourCell(g,'f6'),'pillar');assert.equal(fourIsCheck(g,'s'),false);
 const fresh=structuredClone(g);fresh.powerSlots.s.chyrinka.readyAt=fresh.turns.s;fresh.pillars.push({owner:'s',square:'g5',expiresAt:3});assert.ok(has(fresh,spell(0,'chyrinka','e4')));const capped=structuredClone(fresh);capped.pillars[0].expired=false;denied(capped,spell(0,'chyrinka','e4'));
 g=action(g,move(0,'f4','e4'));g=action(g,move(0,'g7','e6'));assert.equal(status(g,0,'e6','radiation'),undefined);g=cycle(g,0);assert.equal(fourCell(g,'f6'),'empty');
});
test('Pillar is incapturable and does not share glass/portal, Cyte pierces exactly one opaque pillar',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f8:c('p'),f5:b('r')},{kits:{s:'qorvex',e:'cyte09'}});g=action(g,spell(0,'chyrinka','f6'));denied(g,move(0,'f5','f6'));
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'C:f8',source:'e',kind:'cyteMark',clock:'source-start',duration:2,value:true});assert.ok(has(g,move(0,'f5','f8')));const sovereign=structuredClone(g);delete sovereign.board.g14;sovereign.board.f8={id:'C:g14',seat:'n',type:'k',moved:true};assert.equal(fourIsCheck(sovereign,'n'),false);
 const double=structuredClone(g);double.pillars.push({owner:'s',square:'f7',expiresAt:3});denied(double,move(0,'f5','f8'));
 g=setup(0,'ffa',{e1:a('r')},{topology:'archipelago'});denied(g,spell(0,'chyrinka','e3'));
});
test('Beam Banshee tax on primary destruction only, empty/freeze no tax',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g6:b('p'),h6:b('b')},{kits:{s:'qorvex',e:'banshee'}});g=cycle(action(g,spell(0,'chyrinka','f6')),0);const t=g.turns.s;let out=action(g,beam(0,'f4','f5','g6'));assert.equal(out.powerSlots.s.crucible.readyAt,t+2);
 g=setup(0,'ffa',{f4:a('r'),f5:b('n'),g5:b('b')},{kits:{s:'qorvex',e:'banshee'}});out=action(g,beam(0,'f4','f5'));assert.equal(out.powerSlots.s.crucible.readyAt,g.turns.s+1);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Qorvex containment and freeze cannot fake royal safety '+mode+i,()=>{
 const positions=mode==='teams'?{g14:null,e2:c('k'),f4:a('r'),e5:b('p'),e8:b('r')}:{h1:null,e2:a('k'),f4:a('r'),e5:b('p'),e8:b('r')};
 let g=setup(i,mode,positions);denied(g,spell(i,'containment','f4','f5'));
 g=setup(i,mode,{h1:null,e5:a('k'),f4:a('r'),f7:b('n')});assert.ok(fourIsCheck(g,seat('A',i)));denied(g,beam(i,'f4','f5'));
});
test('Radiation passive on real consuming and bonus own action, not third forced or absorbed',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g4:b('n')},{kits:{s:'qorvex',e:'chroma'}});g=action(g,spell(0,'chyrinka','f5'));g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:g4',source:'e',kind:'thornReady',clock:'victim-end',duration:1,value:true});
 const before=g.ply;g=action(g,{kind:'bonus',bonusId:'thornstep',from:'g4',to:'g5'});assert.equal(g.ply,before);assert.ok(status(g,0,'g5','radiation'));
 g=setup(0,'ffa',{f4:a('r'),g5:b('p')},{kits:{s:'qorvex',n:'nyx'}});g=action(g,spell(0,'chyrinka','f6'));g=tickKing(g);g=action(g,spell(0,'mindcontrol','g5','g6'));assert.equal(g.board.g6.id,'B:g5');assert.equal(status(g,0,'g6','radiation'),undefined);
 g=setup(0,'ffa',{f4:a('r'),g4:b('r'),g6:c('p')});g=action(g,spell(0,'chyrinka','f6'));
 // A caged/irradiated victim would bypass absorption, so clear the original mark in a synthetic control.
 delete g.statusBook['C:g6'];g.statusBook=putStatus(g.statusBook,g,{pieceId:'C:g6',source:'n',kind:'absorb',clock:'source-start',duration:2,value:true});g=action(g,move(0,'g4','g6'));assert.equal(g.board.g4.id,'B:g4');assert.equal(status(g,0,'g4','radiation'),undefined);
});
test('Containment respects final Saryn corrosion without retargeting; multiple sources independent',()=>{
 let g=setup(0,'ffa',{f4:a('r'),e5:b('p'),g5:c('n')},{kits:{s:'qorvex',w:'saryn'}});g.corrosion.f5={owner:'w',expiresAt:2};denied(g,spell(0,'containment','f4','f5'));assert.equal(g.board.e5.id,'B:e5');assert.equal(g.board.g5.id,'C:g5');
 g=setup(0,'ffa',{f4:a('r'),g6:b('n'),i5:d('r')},{kits:{s:'qorvex',w:'qorvex'}});g=action(g,spell(0,'chyrinka','f6'));g=tickKing(g);g=tickKing(g);g=action(g,spell(0,'chyrinka','h6'));assert.deepEqual(g.statusBook['B:g6'].filter(r=>r.kind==='radiation').map(r=>r.source).sort(),['s','w']);const out=forfeitFourSeat(g,'w');assert.ok(out.ok);assert.deepEqual(out.state.statusBook['B:g6'].filter(r=>r.kind==='radiation').map(r=>r.source),['s']);assert.equal(out.state.pillars.some(p=>p.owner==='w'),false);
});
test('Crucible explicit distinct direction, foreign Radiation pawn eligible, no arbitrary destruction',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g6:b('p'),f7:d('p'),g8:b('n')},{kits:{s:'qorvex',w:'qorvex'}});g=cycle(action(g,spell(0,'chyrinka','f6')),0);delete g.statusBook['B:g6'];g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:g6',source:'w',kind:'radiation',clock:'source-start',duration:2,value:true});
 denied(g,beam(0,'f4','f5','g8'));denied(g,beam(0,'f4','g4','g6'));const legal=fourLegalActions(g).filter(a=>a.spellId==='crucible');assert.equal(new Set(legal.map(a=>JSON.stringify(a))).size,legal.length);assert.ok(has(g,beam(0,'f4','f5','g6')));
});
test('Pillar normal expiry exact and knights may jump intermediate but cannot land or breach',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g4:a('n')});g=cycle(action(g,spell(0,'chyrinka','g5')),0);assert.ok(has(g,move(0,'g4','h6')));denied(g,move(0,'g4','g5'));denied(g,{kind:'breach',from:'g4',to:'g5'});g=cycle(tickKing(g),0);assert.ok(g.pillars.length);g=cycle(tickKing(g),0);assert.equal(g.pillars.length,0);
});
test('Corrosion overlay remains beneath opaque pillar and reappears after removal, no pawn landing',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g4:b('p')},{kits:{s:'qorvex',w:'saryn'}});g.corrosion.f6={owner:'w',expiresAt:2};g=action(g,spell(0,'chyrinka','f6'));assert.equal(fourCell(g,'f6'),'pillar');assert.equal(g.corrosion.f6.owner,'w');const out=forfeitFourSeat(g,'s');assert.ok(out.ok);assert.equal(fourCell(out.state,'f6'),'empty');assert.equal(out.state.corrosion.f6.owner,'w');
});
test('Containment and Crucible respect true Trinity immunity before side quota',()=>{
 let g=setup(0,'ffa',{f4:a('r'),e5:b('p'),g5:d('n'),n8:null,d5:b('k')},{kits:{s:'qorvex',e:'trinity'}});g=action(g,spell(0,'containment','f4','f5'));assert.equal(g.board.e5.id,'B:e5');assert.equal(g.board.f5.id,'D:g5');
 g=setup(0,'ffa',{f4:a('r'),f6:b('p'),n8:null,g6:b('k')},{kits:{s:'qorvex',e:'trinity'}});g=action(g,beam(0,'f4','f5'));assert.equal(status(g,0,'f6','immobile'),undefined);
});
test('True Hildryn frontier shield on irradiated arrival is bypassed without bounce',()=>{
 let g=setup(0,'ffa',{f4:a('r'),h4:b('n')},{kits:{s:'qorvex',e:'hildryn'}});g=action(g,spell(0,'chyrinka','f6'));g=action(g,move(0,'h4','f5'));assert.ok(status(g,0,'f5','radiation'));assert.ok(status(g,0,'f5','absorb'));assert.equal(g.frontierShield.e,true);g=cycle(g,0);g=action(g,move(0,'f4','f5'));assert.equal(g.board.f5.id,'A:f4');assert.equal(g.board.f4,undefined);
});
test('Radiation expires at second source-start, independent of victim turns',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g6:b('n')});g=cycle(action(g,spell(0,'chyrinka','f6')),0);assert.ok(status(g,0,'g6','radiation'));g=cycle(tickKing(g),0);assert.equal(status(g,0,'g6','radiation'),undefined);
});
test('Normal pillar expiry reveals still-active Saryn corrosion and blocks pawn landing',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g6:b('p')},{kits:{s:'qorvex',w:'saryn'}});g.corrosion.f6={owner:'w',expiresAt:2};g=action(g,spell(0,'chyrinka','f6'));g.pillars[0].expiresAt=1;g=cycle(g,0);assert.equal(fourCell(g,'f6'),'empty');assert.ok(g.corrosion.f6);g=tickKing(g);denied(g,move(0,'g6','f6'));const clear=structuredClone(g);delete clear.corrosion.f6;assert.ok(has(clear,move(0,'g6','f6')));
});
