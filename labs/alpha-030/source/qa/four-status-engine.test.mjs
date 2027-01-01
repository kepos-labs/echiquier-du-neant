import test from 'node:test';
import assert from 'node:assert/strict';
import {createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,fourIsCheck,applyFourAction,forfeitFourSeat,settleFourTurn} from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt,statusKey} from '../public/echiquier/four-status.mjs';
const unit=(seat,type,moved=false)=>({seat,type,moved});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const sp=(spellId,from,to)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to});
const pos=(pieces={},opts={})=>createFourPosition({board:{...K,...pieces},topology:'cross',kits:{s:'nyx'},experimentalKits:true,rapid:true,...opts});
const has=(g,intent)=>fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
function run(g,intent){const before=JSON.stringify(g),out=applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify(intent));assert.equal(JSON.stringify(g),before);return out;}
function add(g,s,kind,value=true,source='s',clock='victim-end',duration=1){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,clock,duration});}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);

test('Nyx explicit local admission only, no status book for classic or legacy kits',()=>{
 assert.throws(()=>newFourGame({kits:{s:'nyx'}}),/kit/i);
 assert.equal(Object.hasOwn(newFourGame(),'statusBook'),false);assert.equal(Object.hasOwn(newFourGame({kits:{s:'mag'},experimentalKits:true}),'statusBook'),false);
 const g=newFourGame({kits:{s:'nyx'},experimentalKits:true});assert.deepEqual(g.statusBook,{});assert.deepEqual(fourPowerStatus(g,'s').map(x=>[x.id,x.remaining,x.unlockWait]),[['mindcontrol',3,1],['bolts',2,4],['chaos',1,11]]);
});
test('forced transfer attaches noCapture to exact hostile pawn, clears EP, lasts victim end and keeps attack map',()=>{
 const g=pos({h6:{...unit('e','p',true),id:'tracked'},f5:unit('s','n')},{ep:{e:{owner:'e',pawnId:'tracked',square:'h6',passed:'i6'}}});
 const out=run(g,sp('mindcontrol','h6','g6'));assert.equal(out.events.find(x=>x.kind==='move').seat,'s');assert.equal(out.state.board.g6.id,'tracked');assert.deepEqual(out.state.ep,{});
 const h=out.state;assert.deepEqual(rows(h,'g6','noCapture').map(x=>[x.source,x.clock,x.until]),[['s','victim-end',1]]);assert.ok(!has(h,m('g6','f5')));
 const clear=structuredClone(h);clear.statusBook={};assert.ok(has(clear,m('g6','f5')));assert.ok(has(h,m('g6','f6')));
 assert.deepEqual(run(h,m('g6','f6')).state.statusBook,{});
 const immune=pos({h6:unit('e','p')});add(immune,'h6','forceImmune',true,'e');assert.ok(!has(immune,sp('mindcontrol','h6','g6')));
});
test('Chaos canonical own king sentinel, same-seat adjacency, no targets on own/partner/statue and cannot remove royal attack',()=>{
 const g=pos({m8:unit('e','p'),g13:unit('n','p'),f5:unit('w','p'),f6:unit(null,'p')},{mode:'teams'});
 assert.ok(has(g,sp('chaos','h1','h1')));assert.ok(!has(g,sp('chaos','m8','m8')));
 const h=run(g,sp('chaos','h1','h1')).state;assert.ok(rows(h,'m8','noCapture').length===1);assert.equal(rows(h,'g13','noCapture').length,0);assert.equal(rows(h,'f5','noCapture').length,0);assert.equal(rows(h,'f6','noCapture').length,0);
 const check=pos({h4:unit('e','r'),h5:unit('e','p')});assert.equal(fourIsCheck(check,'s'),true);assert.ok(!has(check,sp('chaos','h1','h1')));
});
test('Bolts purges legacy parade and guard, not unrelated statuses; range changes rays and royal attack but knight exempt',()=>{
 const g=pos({a8:unit('w','r'),d8:unit('s','n'),e8:unit('e','n')});
 // e8 would block the long ray; separate range fixture below.
 add(g,'a8','guard',['p','r'],'w');add(g,'a8','forceImmune',true,'w');g.effects[g.board.a8.id]={parade:{s:1,e:1,n:1}};
 const h=run(g,sp('bolts','a8','a8')).state;assert.equal(h.effects[g.board.a8.id],undefined);assert.equal(rows(h,'a8','guard').length,0);assert.equal(rows(h,'a8','forceImmune').length,1);assert.equal(rows(h,'a8','rangeReduction').length,1);
 const r=pos({a8:unit('w','r'),a5:unit('s','n')});assert.equal(fourIsCheck(r,'e'),true);const v=run(r,sp('bolts','a8','a8')).state;assert.equal(fourIsCheck(v,'e'),false);
 const w=structuredClone(v);w.turn='w';w.ready=true;assert.ok(!has(w,m('a8','n8')));assert.ok(has(w,m('a8','m8')));
 const q=pos({e5:unit('w','n'),e6:unit('s','n')});add(q,'e5','rangeCap',1);q.turn='w';q.ready=true;assert.ok(has(q,m('e5','g6')));
});
test('status source-start lasts until source start, victim-end cleanup on forced pass/capture/elimination and relative key',()=>{
 let g=pos({e5:unit('e','n'),e4:unit('s','r')});add(g,'e5','rangeCap',2,'s','source-start');add(g,'e5','noCapture',true,'s');const before=statusKey(g.statusBook,g);g=run(g,m('h1','h2')).state;assert.equal(rows(g,'e5','rangeCap').length,1);assert.notDeepEqual(statusKey(g.statusBook,g),before);
 g=run(g,m('n8','m8')).state;assert.equal(rows(g,'e5','noCapture').length,0);assert.equal(rows(g,'e5','rangeCap').length,1);
 g=run(g,m('g14','g13')).state;g=run(g,m('a7','b7')).state;assert.equal(g.turn,'s');assert.deepEqual(g.statusBook,{});
 let h=pos({e5:unit('e','n'),e4:unit('s','r')});add(h,'e5','rangeCap',1);assert.deepEqual(run(h,m('e4','e5')).state.statusBook,{});
 h=pos({e5:unit('e','n')});add(h,'e5','rangeCap',1);const dropped=forfeitFourSeat(h,'s');assert.ok(dropped.ok);assert.deepEqual(dropped.state.statusBook,{});
});

test('native noCapture preserves geometric attacks and prevents ordinary capture of hostile or neutral; guard blocks selected classic attackers',()=>{
 let g=pos({e4:unit('s','r'),e5:unit('e','n'),f4:unit(null,'p')});add(g,'e4','noCapture',true,'e');assert.ok(!has(g,m('e4','e5')));assert.ok(!has(g,m('e4','f4')));assert.ok(has(g,m('e4','d4')));
 let h=pos({e4:unit('s','r'),e5:unit('e','n')});add(h,'e5','guard',['r'],'e');assert.ok(!has(h,m('e4','e5')));const clear=structuredClone(h);clear.statusBook={};assert.ok(has(clear,m('e4','e5')));
 const q=pos({h4:unit('e','r')});add(q,'h4','noCapture',true,'s');assert.equal(fourIsCheck(q,'s'),true);
});
test('force immunity applies to legacy Mag transfer and pair swap in experimental sessions',()=>{
 const g=pos({e6:unit('e','p'),f6:unit('e','n'),d5:unit('s','r')},{kits:{s:'mag',w:'nyx'}});add(g,'e6','forceImmune',true,'e');assert.ok(!has(g,sp('pull','e6','e4')));assert.ok(!has(g,sp('crush','e6','f6')));
 const clear=structuredClone(g);clear.statusBook={};assert.ok(has(clear,sp('crush','e6','f6')));assert.ok(has(clear,sp('pull','e6','e4')));
});

test('forced stalemate pass expires victim-end status, without clearing a third camp status',()=>{
 const g=pos({g14:undefined,d14:unit('n','k'),e11:unit('s','r'),f11:unit('s','b'),g13:unit('n','p'),m8:unit('e','p')},{turn:'n'});
 add(g,'g13','immobile',true,'s');add(g,'m8','noCapture',true,'s');g.ready=false;
 assert.equal(fourIsCheck(g,'n'),false);assert.equal(fourLegalActions(g).length,0);
 const out=settleFourTurn(g);assert.equal(out.state.turn,'w');assert.equal(out.state.turns.n,1);assert.ok(out.events.some(e=>e.kind==='pass'&&e.seat==='n'));
 assert.equal(rows(out.state,'g13','immobile').length,0);assert.equal(rows(out.state,'m8','noCapture').length,1);
});
