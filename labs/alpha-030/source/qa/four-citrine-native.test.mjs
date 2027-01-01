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
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'citrine'},experimentalKits:true,rapid:true,...opts});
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
test('Citrine metadata and closed normal gate',()=>{
 assert.ok(FOUR_KITS.citrine);assert.equal(FOUR_STARTER_KITS.citrine,undefined);assert.throws(()=>newFourGame({kits:{s:'citrine'}}));
 assert.deepEqual(FOUR_KITS.citrine.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['fractured',3,2,3],['prismgem',2,4,4],['crystallize',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Citrine fracture cone purges, pushes caster-forward, excludes partner '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('r'),e5:b('n'),f5:b('p'),g5:c('n')});g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:e5',source:seat('B',i),kind:'absorb',clock:'source-start',duration:3,value:true});
  g=action(g,spell(i,'fractured','f4'));assert.equal(at(g,i,'f6').id,'B:f5');assert.equal(status(g,i,'e5','absorb'),undefined);assert.ok(status(g,i,'e5','crystal'));assert.ok(status(g,i,'f6','crystal'));assert.equal(!!status(g,i,'g5','crystal'),mode==='ffa');
 });
 test('Citrine real prism and capture one shard+CD and pulse '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('r'),f6:b('n'),g6:b('p'),e6:c('n')});g=action(g,spell(i,'prismgem','g5'));assert.equal(at(g,i,'g5').token,'prism');assert.equal(at(g,i,'g5').expiresAt,4);g=cycle(g,i);denied(g,spell(i,'prismgem','g4'));
  g=action(g,move(i,'f4','f6'));assert.equal(g.shards[seat('A',i)],1);assert.ok(status(g,i,'g6','noCapture'));assert.equal(ready(g,i,'prismgem').wait,2);
 });
 test('Citrine boosted crystallization distinct hostile targets and charge spend '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('r'),f5:b('p'),g5:b('n'),e5:d('n'),f6:c('p')});g.shards[seat('A',i)]=3;
  g=action(g,spell(i,'crystallize','f4','f5'));assert.equal(g.shards[seat('A',i)],0);for(const s of ['f5','g5','e5'])assert.ok(status(g,i,s,'crystallized'));assert.equal(status(g,i,'f6','crystallized'),undefined);
 });
}
import {FOUR_TOPOLOGIES,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Native exact Citrine openings 80 all map/mode/rotation and mixed',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'citrine'])),{s:'citrine',e:'rhino',n:'oberon',w:'valkyr'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='citrine'?FOUR_SEATS:['s']){
  let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.equal(g.turn,firstSeat);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);
 }
});
test('Crystal shared vulnerability bypasses newly gained absorb, but not absolute guard or noCapture',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f5:b('p'),g7:c('r')},{kits:{s:'citrine',e:'rhino',n:'classic'}});g=action(g,spell(0,'fractured','f4'));assert.equal(g.board.f6.id,'B:f5');
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:f5',source:'e',kind:'absorb',clock:'source-start',duration:2,value:true});g=tickKing(g); // C turn
 // C rook uses aligned destination; make it a true straight geometry in fixture.
 g.board.f7=g.board.g7;delete g.board.g7;assert.ok(has(g,move(0,'f7','f6')));
 const absolute=structuredClone(g);absolute.statusBook=putStatus(absolute.statusBook,absolute,{pieceId:'B:f5',source:'e',kind:'absoluteGuard',clock:'source-start',duration:1,value:true});denied(absolute,move(0,'f7','f6'));
 const silenced=structuredClone(g);silenced.statusBook=putStatus(silenced.statusBook,silenced,{pieceId:'C:g7',source:'e',kind:'noCapture',clock:'victim-end',duration:1,value:true});denied(silenced,move(0,'f7','f6'));
 g=action(g,move(0,'f7','f6'));assert.equal(g.board.f6.id,'C:g7');assert.equal(g.shards.s,0);
});
test('Major mark owner classic capture gets one shard and parade, near prism not double counted',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f6:b('n'),g7:b('p')});g=cycle(action(g,spell(0,'prismgem','g5')),0);g=cycle(action(g,spell(0,'crystallize','f4','f6')),0);
 let result=applyFourAction(g,move(0,'f4','f6'));assert.ok(result.ok);g=result.state;assert.equal(g.shards.s,1);assert.equal(result.events.filter(e=>e.effect==='geoluminescence').length,1);assert.deepEqual(Object.keys(g.effects['A:f4'].parade).sort(),['e','n','w']);
});
test('Prism immutable token, capture no passives, expiration and source cleanup',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g7:b('r')},{kits:{s:'citrine',e:'garuda'}});g=action(g,spell(0,'prismgem','g5'));const out=applyFourAction(g,move(0,'g7','g5'));assert.ok(out.ok);assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.equal(out.events.some(e=>e.kind==='capture'),false);assert.equal(out.state.shards.s,0);
 g=setup(0,'ffa',{f4:a('r')});g=cycle(action(g,spell(0,'prismgem','g5')),0);assert.equal(fourLegalActions(g).some(a=>a.from==='g5'&&a.kind!=='spell'),false);for(let n=0;n<3;n++)g=cycle(tickKing(g),0);assert.equal(g.board.g5,undefined);
 g=setup(0,'ffa',{f4:a('r')});g=action(g,spell(0,'prismgem','g5'));const forfeited=forfeitFourSeat(g,'s');assert.ok(forfeited.ok);assert.equal(forfeited.state.board.g5,undefined);assert.equal(forfeited.state.shards.s,undefined);
});
test('Prism aura threshold protects own nonroyal pawn capture only; Nyx strip follows square/prism',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f6:a('n'),g7:b('p'),h6:b('b')},{kits:{s:'citrine',e:'nyx'}});g=action(g,spell(0,'prismgem','g5'));g.shards.s=2;denied(g,move(0,'g7','f6'));
 g=action(g,spell(0,'bolts','f6','f6'));assert.ok(g.prismStripped['A:f6']);g=cycle(g,0);g=action(g,move(0,'f6','h7'));assert.equal(g.prismStripped['A:f6'],undefined);
});
test('Prism expiry deferred to maintain royal safety, actual blocking token no attack',()=>{
 let g=setup(0,'ffa',{h1:null,f4:a('k'),f8:b('r'),g4:a('n')});assert.ok(fourIsCheck(g,'s'));g=action(g,spell(0,'prismgem','f6'));assert.equal(fourIsCheck(g,'s'),false);g.board.f6.expiresAt=1;g=cycle(g,0);assert.equal(g.board.f6.token,'prism');
});
test('Crystal mark expiration exactly source-start2 and foreign marks never give owner CD',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f5:b('n')});g=cycle(action(g,spell(0,'fractured','f4')),0);assert.ok(status(g,0,'f5','crystal'));g=cycle(tickKing(g),0);assert.equal(status(g,0,'f5','crystal'),undefined);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Citrine immunity and royal safety '+mode+i,()=>{
 let g=setup(i,mode,{f4:a('r'),f5:b('p'),n8:null,g5:b('k')},{kits:{[seat('A',i)]:'citrine',[seat('B',i)]:'trinity'}});
 let result=action(g,spell(i,'fractured','f4'));assert.equal(at(result,i,'f5').id,'B:f5');assert.ok(status(result,i,'f5','crystal'));
 result=action(g,spell(i,'crystallize','f4','f5'));assert.equal(status(result,i,'f5','immobile'),undefined);assert.ok(status(result,i,'f5','crystallized'));
 const positions=mode==='teams'?{g14:null,e5:c('k'),f4:a('r'),f5:b('p'),h5:b('r')}:{h1:null,e5:a('k'),f4:a('r'),f5:b('p'),h5:b('r')};
 g=setup(i,mode,positions);denied(g,spell(i,'fractured','f4'));
 g=setup(i,mode,{h1:null,e5:a('k'),f4:a('r'),f7:b('n')});assert.ok(fourIsCheck(g,seat('A',i)));denied(g,spell(i,'crystallize','f4','f7'));
});
test('Prism aura threshold and only own adjacent nonroyal pawn protection; major from Prism',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f6:a('n'),g7:b('p'),e7:d('b')});g=action(g,spell(0,'prismgem','g5'));g.shards.s=1;assert.ok(has(g,move(0,'g7','f6')));g.shards.s=2;denied(g,move(0,'g7','f6'));
 g=cycle(g,0);g.shards.s=3;g=action(g,spell(0,'crystallize','g5','g7'));assert.equal(g.shards.s,0);assert.ok(status(g,0,'g7','crystallized'));
 g=setup(0,'ffa',{f4:a('r'),f6:a('n'),g7:b('b')});g=action(g,spell(0,'prismgem','g5'));g.shards.s=2;assert.ok(has(g,move(0,'g7','f6')));
});
test('Prism rejects portal and terrain; crystal purge direct and tax only selected target',()=>{
 let g=setup(0,'ffa',{e1:a('r')},{topology:'archipelago'});denied(g,spell(0,'prismgem','e3'));
 g=setup(0,'ffa',{f4:a('r'),f5:b('p'),g5:b('b')},{kits:{s:'citrine',e:'banshee'}});const before=g.turns.s;let out=action(g,spell(0,'fractured','f4'));assert.equal(out.powerSlots.s.fractured.readyAt,before+4);
 out=action(g,spell(0,'crystallize','f4','f5'));assert.equal(out.powerSlots.s.crystallize.readyAt,before+2);
});
test('Citrine source multiple marks, pulse and CD cap never accelerate initial unlock',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f6:b('n')},{kits:{s:'citrine',e:'rhino',n:'citrine'}});g.shards.s=3;g.powerSlots.s.crystallize.unlockAt=10;g.powerSlots.s.crystallize.readyAt=10;
 for(const source of ['s','n'])g.statusBook=putStatus(g.statusBook,g,{pieceId:'B:f6',source,kind:'crystal',clock:'source-start',duration:2,value:true});
 g=action(g,move(0,'f4','f6'));assert.equal(g.shards.s,3);assert.equal(g.shards.n,0);assert.equal(g.powerSlots.s.crystallize.readyAt,10);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Citrine true Gara terrain blocks center push but not mark '+mode+i,()=>{
 let g=setup(i,mode,{f4:a('r'),f5:b('p')},{kits:{[seat('A',i)]:'citrine',[seat('B',i)]:'gara'},turn:seat('B',i)});g=action(g,spell(i,'vitrify','f6','g5'));g=cycle(g,i);g=action(g,spell(i,'fractured','f4'));assert.equal(at(g,i,'f5').id,'B:f5');assert.ok(status(g,i,'f5','crystal'));
});
test('Prism pulse nearest immune target is not silently retargeted',()=>{
 let g=setup(0,'ffa',{f4:a('r'),f6:b('n'),g6:d('n'),h6:b('p')},{kits:{s:'citrine',w:'valkyr'}});g=cycle(action(g,spell(0,'prismgem','g5')),0);
 g.statusBook=putStatus(g.statusBook,g,{pieceId:'D:g6',source:'w',kind:'fury',clock:'source-start',duration:1,value:true});g=action(g,move(0,'f4','f6'));assert.equal(status(g,0,'g6','noCapture'),undefined);assert.equal(status(g,0,'h6','noCapture'),undefined);assert.equal(g.shards.s,1);
});
test('Prism due retains body only, stops aura/pulse/ancre/cap precisely at own start, then disappears safely',()=>{
 let g=setup(0,'ffa',{h1:null,f4:a('k'),f8:b('r'),g5:a('b'),h6:b('p')});g=action(g,spell(0,'prismgem','f6'));g.shards.s=2;g.board.f6.expiresAt=1;
 // Dawn not reached: own turn counter has incremented but hostile pawn remains blocked.
 denied(g,move(0,'h6','g5'));assert.equal(g.board.f6.expired,undefined);
 g=cycle(g,0);assert.equal(g.board.f6.expired,true);assert.equal(fourIsCheck(g,'s'),false);denied(g,spell(0,'crystallize','f6','h6'));
 const attack=structuredClone(g);attack.turn='e';assert.ok(has(attack,move(0,'h6','g5')));const hit=applyFourAction(attack,move(0,'f8','f6'));assert.ok(hit.ok);assert.ok(hit.events.some(e=>e.kind==='token-captured'));assert.equal(hit.events.some(e=>e.kind==='capture'),false);
 const newPrism=structuredClone(g);newPrism.powerSlots.s.prismgem.readyAt=newPrism.turns.s;assert.ok(has(newPrism,spell(0,'prismgem','g4')));const summoned=action(newPrism,spell(0,'prismgem','g4'));assert.equal(summoned.board.f6.expired,true);assert.equal(summoned.board.g4.token,'prism');
 g=action(g,move(0,'g5','h6'));assert.equal(g.shards.s,2);g=cycle(g,0);g=action(g,move(0,'f4','e4'));g=cycle(g,0);assert.equal(g.board.f6,undefined);
});
test('Prism has no knight control, and pulse never tags nearer partner',()=>{
 let g=setup(0,'ffa',{j6:a('r')});g=action(g,spell(0,'prismgem','l7'));assert.equal(fourIsCheck(g,'e'),false);
 g=setup(0,'teams',{f4:a('r'),f6:b('n'),g6:c('p'),h6:d('n')});g=cycle(action(g,spell(0,'prismgem','g5')),0);g=action(g,move(0,'f4','f6'));assert.equal(status(g,0,'g6','noCapture'),undefined);assert.ok(status(g,0,'h6','noCapture'));
});
