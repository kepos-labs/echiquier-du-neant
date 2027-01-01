import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const unit=(seat,type,moved=true)=>({seat,type,moved});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to}),bonus=(from,to)=>({kind:'bonus',bonusId:'thornstep',from,to});
const pos=(pieces={},opts={})=>E.createFourPosition({board:{...K,...pieces},topology:'cross',kits:{s:'chroma',e:'nyx',n:'mag',w:'trinity'},experimentalKits:true,rapid:true,...opts});
const has=(g,intent)=>E.fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
function run(g,intent){const before=JSON.stringify(g),out=E.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify(intent));assert.equal(JSON.stringify(g),before);return out;}
function add(g,s,kind,value=true,source='s',clock='victim-end',duration=1){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,clock,duration});}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces){const board=Object.fromEntries(Object.entries({...K,...pieces}).map(([s,p])=>[rotate(s,i),{...p,seat:p.seat===null?null:c(p.seat,i)}]));return E.createFourPosition({board,mode,topology:'cross',turn:c('s',i),kits:Object.fromEntries([['s','chroma'],['e','nyx'],['n','mag'],['w','trinity']].map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const s=x=>rotate(x,i),seat=c('s',i),enemy=c('e',i),cast=(id,from,to=from)=>sp(id,s(from),s(to));
 test(`${mode} rotation ${i}: Spectral two forward targets slow actual classical movement/attack`,()=>{
  const g=fixture(i,mode,{e4:unit('s','r'),e5:unit('e','n'),e6:unit('w','r')});const h=run(g,cast('spectral','e4')).state;assert.ok(rows(h,s('e5'),'chromaSlow').length);assert.ok(rows(h,s('e6'),'chromaSlow').length);assert.equal(h.powerSlots[seat].spectral.readyAt,4);assert.ok(!E.fourLegalActions(h).some(a=>a.kind==='move'&&a.from===s('e5')));
 });
 test(`${mode} rotation ${i}: Ward protects against minors, Thorn Step free once at next source turn`,()=>{
  let g=fixture(i,mode,{e4:unit('s','n'),e6:unit('e','r')});g=run(g,cast('thorns','e4')).state;assert.ok(rows(g,s('e4'),'typedGuard').length);assert.ok(rows(g,s('e4'),'thornReady').length);assert.equal(g.powerSlots[seat].thorns.remaining,1);assert.equal(g.powerSlots[seat].thorns.readyAt,6);
  for(const [a,b] of [['n8','n9'],['g14','h14'],['a7','a8']])g=run(g,m(s(a),s(b))).state;assert.equal(g.turn,seat);const before=g.ply,slots=structuredClone(g.powerSlots[seat]);const step=bonus(s('e4'),s('f4'));assert.ok(has(g,step));const out=run(g,step);const h=out.state;assert.equal(h.ply,before);assert.equal(h.turn,seat);assert.deepEqual(h.powerSlots[seat],slots);assert.equal(h.board[s('f4')].id,g.board[s('e4')].id);assert.equal(rows(h,s('f4'),'thornReady').length,0);assert.ok(!has(h,bonus(s('f4'),s('e4'))));
 });
 test(`${mode} rotation ${i}: Effigy pushes hostile outward and buffs own heavy, blocked hostile frozen`,()=>{
  const g=fixture(i,mode,{e4:unit('s','r'),e5:unit('e','n'),f4:unit('w','n'),g4:unit('s','p')});const h=run(g,cast('effigy','e4')).state;assert.equal(h.board[s('e6')].id,g.board[s('e5')].id);assert.equal(h.board[s('f4')].id,g.board[s('f4')].id);assert.ok(rows(h,s('f4'),'immobile').length);assert.ok(rows(h,s('e4'),'effigy').length);
 });
 test(`${mode} rotation ${i}: passive effective capture of own rook resets cooldowns and slows hostile`,()=>{
  const g=fixture(i,mode,{e4:unit('s','r'),e5:unit('e','r')});g.turn=enemy;g.ready=true;g.powerSlots[seat].spectral.readyAt=8;g.powerSlots[seat].effigy.unlockAt=10;g.powerSlots[seat].effigy.readyAt=10;
  const out=run(g,m(s('e5'),s('e4'))),h=out.state;assert.equal(h.powerSlots[seat].spectral.readyAt,0);assert.equal(h.powerSlots[seat].effigy.readyAt,10);assert.ok(rows(h,s('e4'),'chromaSlow').length);assert.equal(rows(h,s('e4'),'chromaSlow')[0].until,3);
 });
}
const walk=(g,actions)=>actions.reduce((s,a)=>run(s,a).state,g);
const mark=(g,s)=>add(g,s,'thornReady',true,g.board[s].seat,'victim-end',1);
test('Thorn step exact next turn, no tick/EP/due expiry, no forged or duplicate bonus, no bonus while silenced or immobilised',()=>{
 let g=pos({e4:unit('s','n'),e6:unit('e','r'),m6:{...unit('e','p'),id:'ep'},f5:unit('s','p')},{ep:{e:{owner:'e',pawnId:'ep',square:'m6',passed:'n6'}}});g=run(g,sp('thorns','e4')).state;
 // Advance with a synthetic current entitlement to isolate clocks; keep foreign EP unrelated.
 g.turn='s';g.ready=true;g.ep.e={owner:'e',pawnId:'ep',square:'m6',passed:'n6'};
 const clock=structuredClone(g.turns),book=structuredClone(g.statusBook),quiet=g.quiet,ply=g.ply;
 const intent=bonus('e4','f4');assert.ok(has(g,intent));assert.ok(!E.applyFourAction(g,{...intent,extra:true}).ok);assert.ok(!E.applyFourAction(g,sp('thornstep','e4','f4')).ok);assert.ok(!E.applyFourAction(g,{...intent,bonusId:'fake'}).ok);
 const out=run(g,intent),h=out.state;assert.deepEqual(h.turns,clock);assert.equal(h.ply,ply);assert.equal(h.quiet,quiet);assert.deepEqual(h.ep,g.ep);assert.deepEqual(rows(h,'f4','typedGuard'),book[g.board.e4.id].filter(r=>r.kind==='typedGuard'));assert.ok(!out.events.some(x=>x.kind==='ep-expired'||x.kind==='spell'||x.kind==='pass'));assert.equal(h.turn,'s');assert.ok(!E.applyFourAction(h,intent).ok);
 const disabled=structuredClone(g);add(disabled,'h1','silence',true,'e');assert.ok(!has(disabled,intent));const frozen=structuredClone(g);add(frozen,'e4','immobile',true,'e');assert.ok(!has(frozen,intent));const ended={...g,result:{type:'draw'}};assert.equal(E.applyFourAction(ended,intent).code,'TERMINAL');
});
test('Thorn step forbids new hostile/partner/own checks, tolerates independent pre-existing check',()=>{
 const hostile=pos({n8:undefined,e8:unit('e','k'),e4:unit('s','r'),e5:unit('s','n'),c6:unit('w','n')});mark(hostile,'e5');assert.equal(E.fourIsCheck(hostile,'e'),false);assert.ok(!has(hostile,bonus('e5','f5')));assert.ok(has(hostile,bonus('e5','e6')));
 const partner=pos({g10:unit('e','r'),g12:unit('s','n')},{mode:'teams'});mark(partner,'g12');assert.ok(!has(partner,bonus('g12','h12')));assert.ok(has(partner,bonus('g12','g13')));
 const own=pos({h3:unit('s','n'),h5:unit('e','r')});mark(own,'h3');assert.ok(!has(own,bonus('h3','g3')));assert.ok(has(own,bonus('h3','h4')));
 const independent=pos({n8:undefined,e8:unit('e','k'),e10:unit('w','r'),f4:unit('s','n'),f6:unit('e','r')});mark(independent,'f4');assert.equal(E.fourIsCheck(independent,'e'),true);assert.ok(has(independent,bonus('f4','g4')));
});
test('Thorn marker expires without spending, Nyx removes guard not entitlement, attacked only by hostile camp',()=>{
 let g=pos({e4:unit('s','n'),e6:unit('e','r')});g=run(g,sp('thorns','e4')).state;g=run(g,sp('bolts','e4','e4')).state;assert.equal(rows(g,'e4','typedGuard').length,0);assert.equal(rows(g,'e4','thornReady').length,1);g=walk(g,[m('g14','h14'),m('a7','a8')]);assert.ok(has(g,bonus('e4','f4')));g=run(g,m('h1','h2')).state;assert.equal(rows(g,'e4','thornReady').length,0);
 const partner=pos({e4:unit('s','n'),e6:unit('n','r')},{mode:'teams'});mark(partner,'e4');assert.ok(!has(partner,bonus('e4','f4')));
});
test('Effigy traverses exactly one own real piece including King, no capture/attack through it, not partner/decoy/glass',()=>{
 let g=pos({h1:undefined,e5:unit('s','k'),e4:unit('s','r'),e7:unit('e','n')});g=run(g,sp('effigy','e4')).state;g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a8')]);assert.ok(has(g,m('e4','e6')));assert.ok(!has(g,m('e4','e7')));
 const partner=pos({e4:unit('s','r'),e5:unit('n','p')},{mode:'teams'});add(partner,'e4','effigy',true,'s','source-start',3);assert.ok(!has(partner,m('e4','e6')));
 const glass=pos({e4:unit('s','r')},{kits:{s:'chroma',e:'gara'}});add(glass,'e4','effigy',true,'s','source-start',3);glass.glassWalls.push({square:'e5',owner:'e',expiresAt:2});assert.ok(!has(glass,m('e4','e6')));
 let kingcheck=pos({n8:undefined,e8:unit('e','k'),e4:unit('s','r'),e5:unit('s','p')});add(kingcheck,'e4','effigy',true,'s','source-start',3);assert.equal(E.fourIsCheck(kingcheck,'e'),false);
});
test('Effigy is immobilisation immunity not noCapture/force immunity, target blocked by Trinity freeze immunity, no AoE kings',()=>{
 let g=pos({e4:unit('s','r'),e5:unit('e','n')});add(g,'e4','immobile',true,'e');g=run(g,sp('effigy','e4')).state;g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a8')]);assert.ok(has(g,m('e4','f4')));add(g,'e4','noCapture',true,'e');g.board.f4=unit('e','p');g.board.f4.id='enemy';assert.ok(!has(g,m('e4','f4')));
 const linked=pos({l7:unit('s','r'),m7:unit('e','p')},{kits:{s:'chroma',e:'trinity'}});const out=run(linked,sp('effigy','l7'));assert.equal(out.state.board.m7.seat,'e');assert.equal(rows(out.state,'m7','immobile').length,0);
});
test('Slow cap lasts upcoming two capturer turns, pawn double gone but attack retained; ranged knight attacks actually suppressed',()=>{
 let g=pos({e4:unit('s','r'),e5:unit('e','r')},{turn:'e'});g=run(g,m('e5','e4')).state;g=walk(g,[m('g14','h14'),m('a7','a8'),m('h1','h2')]);assert.ok(!has(g,m('e4','e6')));assert.ok(has(g,m('e4','e5')));g=walk(g,[m('n8','n9'),m('h14','g14'),m('a8','a7'),m('h2','h1')]);assert.ok(rows(g,'e4','chromaSlow').length);g=run(g,m('n9','n8')).state;assert.equal(rows(g,'e4','chromaSlow').length,0);
 const p=pos({e2:unit('s','p',false),f3:unit('e','n')});add(p,'e2','chromaSlow',1,'e');assert.ok(!has(p,m('e2','e4')));assert.ok(has(p,m('e2','f3')));
 const knight=pos({f2:unit('e','n')});assert.equal(E.fourIsCheck(knight,'s'),true);add(knight,'f2','chromaSlow',1,'s');assert.equal(E.fourIsCheck(knight,'s'),false);
});
test('Chroma victim passive not triggered by absorb rebound, remote Blade, destruction or King slow; own bypass actual only',()=>{
 let g=pos({e4:unit('s','r'),e5:unit('e','r')},{turn:'e'});g.powerSlots.s.spectral.readyAt=8;add(g,'e4','absorb',true,'s','source-start',3);const bounce=run(g,m('e5','e4'));assert.equal(bounce.state.powerSlots.s.spectral.readyAt,8);assert.ok(!bounce.events.some(e=>e.effect==='chromaReset'));
 let king=pos({m8:unit('s','r')},{turn:'e'});king.powerSlots.s.spectral.readyAt=6;const actual=run(king,m('n8','m8'));assert.equal(actual.state.powerSlots.s.spectral.readyAt,0);assert.equal(rows(actual.state,'m8','chromaSlow').length,0);
 let r=pos({e4:unit('s','r'),e6:unit('e','n')},{turn:'e',kits:{s:'chroma',e:'excalibur'}});r.powerSlots.s.spectral.readyAt=8;const remote=run(r,sp('blade','e6','e4'));assert.equal(remote.state.powerSlots.s.spectral.readyAt,8);assert.ok(!remote.events.some(e=>e.effect==='chromaReset'));
});
test('all 8 maps ×2 modes × all rotations: mixed actual native opening 256 consuming actions',()=>{
 let count=0;for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){const rot=E.FOUR_SEATS.indexOf(firstSeat),kits=Object.fromEntries(E.FOUR_SEATS.map((c,i)=>[c,['chroma','nyx','banshee','harrow'][(i-rot+4)%4]]));let g=E.newFourGame({topology,mode,firstSeat,experimentalKits:true,rapid:true,kits});
  for(let i=0;i<4;i++){const legal=E.fourLegalActions(g),intent=legal.find(a=>a.kind==='spell'&&a.spellId==='thorns')??legal.find(a=>a.kind==='spell')??legal[0];assert.ok(intent);g=run(g,intent).state;count++;}
 }assert.equal(count,256);
});
test('1v1 oracle: Effigy noncapturing ray can cross own king, no capture through',async()=>{
 const C=await import('../public/echiquier/engine.mjs');const g=C.newGame('chroma','volt','7k/8/8/3K4/3R4/8/8/8 w - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'effigy','d4','d4'));assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.normalMoves(g,'d4').some(m=>m.to==='d6'));
});
test('bonus may be sole legal action; if no consuming continuation, canonical settle forces one actual pass',()=>{
 let g=E.createFourPosition({board:{h1:unit('s','k'),h3:unit('e','k'),g4:unit('e','r'),i4:unit('e','r'),f4:unit('e','r'),f5:unit('s','p')},active:['s','e'],topology:'ring',turn:'s',kits:{s:'chroma'},experimentalKits:true,rapid:true});
 for(const slot of Object.values(g.powerSlots.s))slot.remaining=0;mark(g,'f5');g.ready=false;assert.equal(E.fourIsCheck(g,'s'),false);g=E.settleFourTurn(g).state;assert.equal(g.turn,'s');assert.ok(g.ready);const legal=E.fourLegalActions(g);assert.ok(legal.some(x=>x.kind==='bonus'));assert.ok(legal.every(x=>x.kind==='bonus'));
 const result=run(g,bonus('f5','g5'));assert.equal(result.state.turn,'e');assert.equal(result.state.turns.s,1);assert.equal(result.state.ply,1);assert.equal(result.events.filter(x=>x.kind==='bonus').length,1);assert.equal(result.events.filter(x=>x.kind==='pass').length,1);
});
test('bonus JSON replay exact and no second begin-turn expiry even if due records exist',()=>{
 const g=pos({e4:unit('s','n'),e6:unit('e','r'),j4:{...unit('s','p'),id:'own-ep'}});mark(g,'e4');g.ep.s={owner:'s',pawnId:'own-ep',square:'j4',passed:'j3'};
 // A synthetic due source-start status verifies a bonus cannot run the start boundary a second time.
 add(g,'j4','typedGuard',['p'],'s','source-start',1);g.turns.s=1;g.statusBook[g.board.e4.id].find(r=>r.kind==='thornReady').until=2;
 const intent=bonus('e4','f4'),a=run(g,intent),b=run(JSON.parse(JSON.stringify(g)),JSON.parse(JSON.stringify(intent)));assert.deepEqual(a,b);assert.equal(a.state.turn,'s');assert.equal(a.state.ep.s.pawnId,'own-ep');assert.ok(rows(a.state,'j4','typedGuard').length);assert.equal(a.events.filter(e=>e.kind==='ep-expired').length,0);assert.equal(Object.keys(a.state.seen).length,1);
});
test('Thorn step can resolve actor check yet forbids new hostile royal checks; pawn no implicit capture/promotion',()=>{
 const g=pos({h5:unit('e','r'),g3:unit('s','n'),f3:unit('e','r')});mark(g,'g3');assert.equal(E.fourIsCheck(g,'s'),true);assert.ok(has(g,bonus('g3','h3')));assert.equal(E.fourIsCheck(run(g,bonus('g3','h3')).state,'s'),false);
 const pawn=pos({e10:unit('s','p'),e8:unit('e','r')});mark(pawn,'e10');assert.ok(!has(pawn,bonus('e10','e11')));
});
test('Chroma victim slow and Harrow successful capture guard coexist; spectral ignores partner and cannot cross glass',()=>{
 const g=pos({e4:unit('s','r'),e5:unit('e','r')},{turn:'e',kits:{s:'chroma',e:'harrow'}});add(g,'e4','immobile',true,'e');g.powerSlots.s.thorns.readyAt=8;const h=run(g,m('e5','e4')).state;assert.ok(rows(h,'e4','typedGuard').length);assert.ok(rows(h,'e4','chromaSlow').length);assert.equal(h.powerSlots.s.thorns.readyAt,0);
 const p=pos({e4:unit('s','n'),e5:unit('n','n')},{mode:'teams'});assert.ok(!has(p,sp('spectral','e4')));const wall=pos({e4:unit('s','n'),e6:unit('e','n')},{kits:{s:'chroma',e:'gara'}});wall.glassWalls.push({square:'e5',owner:'e',expiresAt:2});assert.ok(!has(wall,sp('spectral','e4')));
});
test('Loki decoy blocks Effigy ray, actual token capture not victim passive',()=>{
 let g=pos({e4:unit('s','r')},{turn:'e',kits:{s:'chroma',e:'loki'}});g=run(g,sp('decoy','e5')).state;g=walk(g,[m('g14','h14'),m('a7','a8')]);add(g,'e4','effigy',true,'s','source-start',3);assert.ok(!has(g,m('e4','e6')));const out=run(g,m('e4','e5'));assert.ok(out.events.some(x=>x.kind==='token-captured'));assert.ok(!out.events.some(x=>x.effect==='chromaReset'));
});
test('canonical repetition key distinguishes marker and bonus cannot advance cooldown/unlock or local ply',()=>{
 let g=pos({e4:unit('s','n'),e6:unit('e','r')});g.ready=false;g.seen={};const unmarked=E.settleFourTurn(g).state;
 let marked=structuredClone(g);mark(marked,'e4');marked.powerSlots.s.spectral.readyAt=1;marked.powerSlots.s.spectral.unlockAt=1;marked.ready=false;marked.seen={};marked=E.settleFourTurn(marked).state;
 const noMarker=structuredClone(marked);noMarker.statusBook={};noMarker.ready=false;noMarker.seen={};const same=E.settleFourTurn(noMarker).state;assert.notEqual(Object.keys(marked.seen)[0],Object.keys(same.seen)[0]);assert.match(Object.keys(marked.seen)[0],/thornReady/);
 const powers=E.fourPowerStatus(marked),ply=marked.ply,turn=marked.turns.s;const h=run(marked,bonus('e4','f4')).state;assert.deepEqual(E.fourPowerStatus(h),powers);assert.equal(h.ply,ply);assert.equal(h.turns.s,turn);assert.equal(E.fourPowerStatus(h).find(p=>p.id==='spectral').unlockWait,1);assert.ok(!has(h,sp('spectral','f4')));assert.ok(!Object.keys(h.seen)[0].includes('thornReady'));assert.ok(unmarked.ready);
});
