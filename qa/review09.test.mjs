import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
let n=0;function test(name,fn){try{fn();console.log('PASS '+name);n++}catch(e){console.error('FAIL '+name+': '+e.message);process.exitCode=1;}}
const lab=(w,b,fen,seed=123)=>E.newGame(w,b,fen,{rapid:true,seed});
const mv=(g,f,t,p)=>assert.ok(E.playMove(g,f,t,p),f+' '+t),sp=(g,id,f,t=f)=>assert.ok(E.playSpell(g,id,f,t),id+' '+f+' '+t),can=(g,f,t)=>E.normalMoves(g,f).some(m=>m.to===t),has=(g,id,f,t=f)=>E.spellActions(g,id,f).some(a=>a.to===t);
test('H01 mate wins over 100 half-move draw',()=>{let g=E.newGame('volt','mag','7k/8/5KQ1/8/8/8/8/8 w - - 99 1');mv(g,'g6','g7');assert.deepEqual(E.outcome(g),{type:'win',winner:'w',reason:'Échec et mat'});});
test('H01 ordinary nonterminal 100 half-move still draws',()=>{let g=E.newGame('volt','mag','4k3/8/8/8/8/3R4/8/K7 w - - 99 1');mv(g,'d3','d4');assert.equal(E.outcome(g).type,'draw');});
test('H02 Festin cannot be cast by immobilized source',()=>{let g=lab('grendel','excalibur','4k3/8/8/3n4/3R4/8/8/K7 b - - 0 1');sp(g,'blind','d5','d4');assert.ok(E.stunnedAt(g,'d4'));assert.equal(has(g,'feast','d4','d5'),false);});
test('H03 Festin source cannot cross Limbo planes',()=>{let g=lab('grendel','limbo','4k3/8/8/3n4/3R4/8/8/K7 b - - 0 1');sp(g,'banish','d4');assert.equal(has(g,'feast','d4','d5'),false);});
test('H04 Clash without both brothers is unavailable, retains charges and stars',()=>{let g=lab('siriusorion','volt','4k3/8/8/8/3Q4/8/8/K7 w - - 0 1');g.fx[g.ids.d4]={brother:'sirius'};g.team.w.stars=['sirius','orion'];assert.equal(E.spellActions(g,'clash').length,0);assert.equal(E.playSpell(g,'clash','global'),false);assert.equal(g.slots.w.clash.remaining,1);assert.deepEqual(g.team.w.stars,['sirius','orion']);});
test('H05 Clash automatic step follows swap by explicit rule',()=>{let g=lab('siriusorion','volt','4k3/8/8/8/3Q4/1Q6/8/K7 w - - 0 1');g.fx[g.ids.d4]={brother:'sirius'};g.fx[g.ids.b3]={brother:'orion'};g.team.w.stars=['sirius','orion'];sp(g,'clash','global');assert.equal(E.logicalPiece(g,'b3')?.kind,'sirius');assert.ok(Object.keys(g.ids).some(s=>s!=='d4'&&E.logicalPiece(g,s)?.kind==='orion'));});
test('H06 weak thread permits current capture but silences next personal turn',()=>{let g=lab('koumei','volt','k2r4/8/8/8/8/3N4/8/7K w - - 0 1',9);sp(g,'kumihimo','c5','e5');assert.equal(g.terrain.d5.mode,'slow');mv(g,'d8','d3');assert.equal(g.chess.get('d3')?.type,'r');assert.ok(g.fx[g.ids.d3].silence>g.turns.b);});
test('H07 effigy capture log names real protection',()=>{let g=lab('follie','volt','k2r4/8/8/8/8/3N4/8/7K w - - 0 1');sp(g,'sketch','mode:effigy','c3');mv(g,'d8','d3');assert.ok(g.log.at(-1).text.includes('Autoportrait'));assert.equal(g.log.at(-1).text.includes('bouclier'),false);});
test('H08 normal brother move adds no stars',()=>{let g=lab('siriusorion','volt','4k3/8/8/8/3Q4/1Q6/8/K7 w - - 0 1');g.fx[g.ids.d4]={brother:'sirius'};g.fx[g.ids.b3]={brother:'orion'};mv(g,'d4','e4');assert.deepEqual(g.team.w.stars,[]);});
test('Independent Xaku does not copy Sirius or Orion as queen',()=>{let g=lab('xaku','siriusorion','k7/8/8/8/3Pq3/8/8/K7 w - - 0 1');g.fx[g.ids.e4]={brother:'sirius'};assert.equal(has(g,'grasp','copy:d4:e4','d7'),false);assert.ok(has(g,'grasp','copy:d4:e4','g7'));g.fx[g.ids.e4]={brother:'orion'};assert.equal(has(g,'grasp','copy:d4:e4','g7'),false);assert.ok(has(g,'grasp','copy:d4:e4','d7'));});
test('Independent Follie rebound triggers mandatory Frost slide',()=>{let g=lab('follie','frost','4k3/8/8/8/8/8/3P4/K7 w - - 0 1');g.terrain.d3={kind:'spring',owner:'w',until:10};g.terrain.d5={kind:'ice',owner:'b',until:10};assert.ok(can(g,'d2','d6'));mv(g,'d2','d6');assert.equal(g.chess.get('d6')?.type,'p');});
test('Independent royal rebound plus ice into attack rejected',()=>{let g=lab('follie','frost','7k/8/r7/8/8/8/3K4/8 w - - 0 1');g.terrain.d3={kind:'spring',owner:'w',until:10};g.terrain.d5={kind:'ice',owner:'b',until:10};assert.equal(can(g,'d2','d5'),false);assert.equal(can(g,'d2','d6'),false);});
test('H10 snapshot includes entire state and is detached',()=>{let g=lab('koumei','follie');const s=E.snapshot(g);for(const k of ['ids','fx','corrosion','burned','bonusAt','seen','offboard','rngSeed','rollIndex','team','ply'])assert.ok(k in s,k);s.ids.a2='bad';assert.notEqual(g.ids.a2,'bad');});
test('H09/H10 CPU choice deterministic and completely nonmutating',()=>{let g=lab('koumei','follie',undefined,7);const before=JSON.stringify(E.snapshot(g)),a=E.cpuChoice(g),b=E.cpuChoice(g);assert.equal(JSON.stringify(E.snapshot(g)),before);assert.deepEqual([a.type,a.id,a.from,a.to],[b.type,b.id,b.from,b.to]);});
test('H11 Cataclysm restores the blocking pawn and rook together regardless of move history',()=>{
 for(const [a,b] of [['a6','b6'],['d6','e6']]){
  const g=lab('volt','limbo','8/7R/k2r4/3p3R/8/N1B5/3K4/8 b - - 0 1');
  g.slots.b.banish.remaining=0;
  sp(g,'cataclysm','d5');mv(g,'d2','c2');mv(g,a,b);mv(g,'c2','d2');mv(g,b,a);mv(g,'h5','h6');
  assert.equal(E.outcome(g),null);
  for(const s of ['d6','d5'])assert.equal(g.fx[g.ids[s]].rift,undefined);
  assert.ok(can(g,'d6','h6'));
 }
});
test('H12 Iron Skin expires in balloons before the next capture',()=>{
 const g=lab('rhino','follie','7k/8/8/8/3N3r/8/8/K7 w - - 0 1'),id=g.ids.d4;
 sp(g,'ironskin','d4');sp(g,'sketch','mode:spring','c4');mv(g,'a1','b1');sp(g,'pleinair','d4');
 mv(g,'b1','a1');mv(g,'h8','g8');mv(g,'a1','b1');
 assert.equal(g.ids.d4,id);mv(g,'h4','d4');assert.equal(g.ids.d4,'b:h4');
 assert.ok(g.grave.w.some(p=>p.id===id));
});
test('H13 direct Perspective wins over an ambiguous spring path through a thread',()=>{
 const g=lab('follie','koumei','7k/8/8/8/R7/8/8/7K w - - 0 1',9);
 sp(g,'sketch','mode:spring','b4');sp(g,'kumihimo','c3','c5');
 const options=E.spellActions(g,'perspective').filter(a=>a.from==='a4'&&a.to==='d4');
 assert.equal(options.length,1);assert.equal(options[0].springEntry,undefined);
 sp(g,'perspective','a4','d4');
 assert.equal(g.terrain.c4.kind,'thread');assert.equal(g.fx[g.ids.d4].silence,undefined);
 assert.deepEqual(g.terrain,options[0].next);
});
test('H11 unsafe Cataclysm exit postpones the whole zone, then releases it',()=>{
 const g=lab('volt','limbo','7k/8/3rn3/8/8/8/2K5/8 b - - 0 1');
 sp(g,'cataclysm','d5');mv(g,'c2','c1');mv(g,'h8','g8');mv(g,'c1','c2');mv(g,'g8','h8');mv(g,'c2','d2');
 assert.equal(E.isCheck(g,'w'),false);
 for(const s of ['d6','e6'])assert.equal(g.fx[g.ids[s]].rift,7);
 mv(g,'h8','g8');assert.equal(E.isCheck(g,'w'),true);
 for(const s of ['d6','e6'])assert.equal(g.fx[g.ids[s]].rift,undefined);
});
test('H12 Belly suspends the same shield instead of expiring it',()=>{
 const g=lab('rhino','grendel','7k/8/8/3r4/3N4/8/8/K7 w - - 0 1');
 sp(g,'ironskin','d4');sp(g,'feast','d5','d4');
 mv(g,'a1','b1');mv(g,'h8','g8');mv(g,'b1','a1');mv(g,'g8','h8');mv(g,'a1','b1');
 assert.equal(g.fx[g.ids.d4].shieldUntil,12);
 mv(g,'d5','d4');assert.equal(g.ids.d4,'w:d4');assert.equal(g.ids.d5,'b:d5');
});
test('H13 Perspective keeps the rebound beyond direct range',()=>{
 const g=lab('follie','volt','7k/8/8/8/R7/8/8/7K w - - 0 1');
 sp(g,'sketch','mode:spring','d4');mv(g,'h8','g8');
 sp(g,'perspective','a4','f4');assert.equal(g.ids.f4,'w:a4');
});
console.log(n+' audit review cases');
