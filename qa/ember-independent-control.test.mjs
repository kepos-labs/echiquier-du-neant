import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {boardMap,captureAllowed,forceImmune,reach,sourceCanAct,attacked,inRift} from '../public/echiquier/terrain.mjs';
const lab=(op,fen)=>E.newGame('ember',op,fen+' 0 1',{rapid:true,seed:9});
const mv=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+' -> '+b);
const sp=(g,id,a,b=a)=>assert.ok(E.playSpell(g,id,a,b),id+' '+a+' '+b);
const has=(g,id,a,b=a)=>E.spellActions(g,id,a).some(x=>x.to===b);
const imm=(g,s)=>sp(g,'immolate',s);
const normal=(g,a,b)=>E.normalMoves(g,a).some(x=>x.to===b);

test('approved charge and T8 gate; only allied nonroyals selectable',()=>{
 const p=E.FRAMES.ember.spells.find(x=>x.id==='immolate');assert.equal(p.uses,3);assert.equal(p.unlock,8);
 const g=lab('volt','7k/8/8/3n4/3Q4/8/4P3/K7 w - -');assert.ok(has(g,'immolate','d4'));assert.ok(has(g,'immolate','e2'));assert.equal(has(g,'immolate','a1'),false);assert.equal(has(g,'immolate','d5'),false);assert.equal(has(g,'immolate','h8'),false);
 const slow=E.newGame('ember','volt','7k/8/8/8/3Q4/8/4P3/K7 w - - 0 1',{seed:9});assert.equal(E.info(slow,p).unlockWait,7);assert.equal(E.spellActions(slow,'immolate').length,0);
});
test('Immolation earns at end of Ember turns, neither on opponent turn nor in bonus actions',()=>{
 const g=lab('volt','7k/8/8/8/3P4/8/8/K7 w - -');imm(g,'d4');assert.equal(g.flames.w,1);mv(g,'h8','g8');assert.equal(g.flames.w,1);mv(g,'a1','b1');assert.equal(g.flames.w,2);mv(g,'g8','h8');mv(g,'b1','a1');assert.equal(g.flames.w,3);assert.equal(g.bonus.w,1);mv(g,'h8','g8');
 const ply=g.ply,turn=g.turns.w,charge=g.slots.w.fireball.remaining;sp(g,'fireball','e4');assert.equal(g.flames.w,3);assert.equal(g.bonus.w,0);assert.equal(g.ply,ply);assert.equal(g.turns.w,turn);assert.equal(g.slots.w.fireball.remaining,charge);assert.equal(g.chess.turn(),'w');
});
test('each piece on own fire adds one at end of Ember turn, not foreign fire; Immolation adds independently',()=>{
 const g=lab('ember','7k/8/8/8/3R1B1N/8/8/K7 w - -');for(const [s,owner] of [['d4','w'],['f4','w'],['h4','b']])g.terrain[s]={kind:'fire',owner,until:20};imm(g,'d4');assert.equal(g.flames.w,3);assert.equal(g.bonus.w,1);assert.equal(g.flames.b,0);
});
test('mirror Embers keep independent marks and earnings',()=>{
 const g=lab('ember','7k/8/5p2/8/3P4/8/8/K7 w - -');imm(g,'d4');assert.equal(g.flames.w,1);assert.equal(g.flames.b,0);imm(g,'f6');assert.equal(g.flames.w,1);assert.equal(g.flames.b,1);mv(g,'a1','b1');assert.equal(g.flames.w,2);assert.equal(g.flames.b,1);
});
test('opposing Frost immobilizes ordinary neighbor but not active Immolation',()=>{
 const g=lab('frost','7k/8/8/8/3Rp3/4P3/8/K7 w - -');imm(g,'d4');sp(g,'avalanche','e4');assert.equal(E.stunnedAt(g,'d4'),false);assert.equal(E.stunnedAt(g,'e3'),true);assert.ok(sourceCanAct(g,'d4',g.chess.get('d4')));assert.ok(normal(g,'d4','d5'));
});
test('Loki global range penalty affects ordinary ally but not Immolation, including attack map',()=>{
 const g=lab('loki','7k/8/8/8/3R4/R7/8/K7 w - -');imm(g,'d4');sp(g,'disarm','global');const pos=boardMap(g.chess);assert.equal(reach(g,'d4',pos.d4),7);assert.equal(reach(g,'a3',pos.a3),2);assert.ok(normal(g,'d4','d7'));assert.equal(normal(g,'a3','a7'),false);assert.ok(attacked(g,pos,'d7','w',g.terrain,'d4'));assert.equal(attacked(g,pos,'a7','w',g.terrain,'a3'),false);
});
test('Mag force predicate and legal action agree; ordinary ally remains attractable',()=>{
 const g=lab('mag','7k/8/8/8/3P1P2/8/8/K7 w - -');imm(g,'d4');assert.ok(forceImmune(g,g.chess.get('d4'),'d4','b'));assert.equal(forceImmune(g,g.chess.get('f4'),'f4','b'),false);assert.equal(has(g,'pull','d4','d6'),false);assert.ok(has(g,'pull','f4','f6'));
});
test('hostile ice does not change final destination of marked piece following chosen movement',()=>{
 const g=lab('frost','7k/8/8/8/8/8/4R3/K7 w - -');imm(g,'e2');sp(g,'freeze','e3');mv(g,'e2','e3');assert.equal(g.chess.get('e3')?.type,'r');assert.equal(g.chess.get('e4'),undefined);
});
test('already-present control is ignored after Immolation, but ordinary capture of marked piece remains legal',()=>{
 const g=lab('volt','7k/8/3r4/8/3R1P2/8/8/K7 w - -'),id=g.ids.d4;g.frozen[id]={color:'w',until:10};g.fx[id]={silence:10,slow:10};imm(g,'d4');
 const pos=boardMap(g.chess);assert.equal(E.stunnedAt(g,'d4'),false);assert.ok(sourceCanAct(g,'d4',pos.d4));assert.equal(reach(g,'d4',pos.d4),7);assert.ok(captureAllowed(g,pos,'d4','d6',true));assert.ok(normal(g,'d6','d4'));const before=g.flames.w;mv(g,'d6','d4');mv(g,'a1','b1');assert.equal(g.flames.w,before,'captured Immolation stops earnings');
});


test('bonus uses cumulative gains even after Inferno spends the current balance',()=>{
 const g=lab('volt','7k/8/8/8/3P4/8/8/K7 w - -');g.grave.w=[{id:'w:e2',type:'p',color:'w'}];imm(g,'d4');mv(g,'h8','g8');mv(g,'a1','b1');mv(g,'g8','h8');mv(g,'b1','a1');mv(g,'h8','g8');assert.equal(g.flames.w,3);assert.equal(g.bonus.w,1);
 sp(g,'inferno','grave:w:e2','e2');assert.equal(g.flames.w,3);mv(g,'g8','h8');mv(g,'a1','b1');mv(g,'h8','g8');mv(g,'b1','a1');assert.equal(g.flames.w,5);assert.equal(g.bonus.w,2);
});
test('replacement ends effective immunity; preexisting controls are retained rather than purged',()=>{
 const g=lab('volt','7k/8/8/8/3R4/4P3/8/K7 w - -'),id=g.ids.d4;g.frozen[id]={color:'w',until:10};g.fx[id]={silence:10,slow:10};imm(g,'d4');assert.equal(E.stunnedAt(g,'d4'),false);assert.equal(g.frozen[id]?.until,10);assert.equal(g.fx[id].silence,10);assert.equal(g.fx[id].slow,10);mv(g,'h8','g8');imm(g,'e3');assert.equal(E.stunnedAt(g,'d4'),true);assert.equal(reach(g,'d4',g.chess.get('d4')),1);assert.equal(g.frozen[id]?.until,10);assert.equal(g.fx[id].silence,10);
});
test('hostile portal displacement is suppressed, friendly force immunity is not granted',()=>{
 const g=lab('nova','7k/8/8/8/8/8/4R3/K7 w - -');imm(g,'e2');assert.equal(forceImmune(g,g.chess.get('e2'),'e2','w'),false);sp(g,'wormhole','e3','e5');mv(g,'e2','e3');assert.equal(g.chess.get('e3')?.type,'r');assert.equal(g.chess.get('e5'),undefined);
});
test('Follie storage blocked by adversarial force immunity; ordinary inked target still eligible',()=>{
 const g=lab('follie','7k/8/8/8/3N1N2/8/8/K7 w - -');g.fx[g.ids.d4]={ink:20,inkOwner:'b'};g.fx[g.ids.f4]={ink:20,inkOwner:'b'};imm(g,'d4');assert.equal(has(g,'pleinair','d4'),false);assert.ok(has(g,'pleinair','f4'));
});
test('Grendel Feast is storage, not a force move, and Immolation is lost off board',()=>{
 const g=lab('grendel','7k/8/8/3r4/3P4/8/8/K7 w - -');imm(g,'d4');assert.ok(has(g,'feast','d5','d4'));sp(g,'feast','d5','d4');assert.equal(g.chess.get('d4'),undefined);assert.equal(Object.values(g.offboard).length,1);mv(g,'a1','b1');assert.equal(g.flames.w,1);const id=Object.keys(g.offboard)[0];sp(g,'regurgitate','belly:'+encodeURIComponent(id)+':d5','e5');assert.equal(Object.values(g.offboard).length,0);mv(g,'b1','a1');assert.equal(g.flames.w,1,'return does not restore Immolation');
});
test('Oraxia Mercy uses effective control, not ignored stale silence/freeze',()=>{
 const g=lab('oraxia','7k/8/2n5/8/3P1P2/8/8/K7 w - -');for(const s of ['d4','f4']){g.fx[g.ids[s]]={silence:12};g.frozen[g.ids[s]]={color:'w',until:12};}imm(g,'d4');const actions=E.spellActions(g,'mercy');assert.ok(!actions.some(a=>a.from==='mercy:c6:d4'));assert.ok(actions.some(a=>a.from==='mercy:c6:f4'));
});
test('Nokko chain cannot destroy a pawn based on an ignored frozen timer',()=>{
 const g=lab('nokko','7k/8/2r5/8/2PP4/8/8/K7 w - -');g.frozen[g.ids.d4]={color:'w',until:12};imm(g,'d4');const a=E.spellActions(g,'sporesource','c6').find(a=>a.to==='c4');assert.ok(a);assert.ok(!(a.destroy||[]).includes('d4'));sp(g,'sporesource','c6','c4');assert.equal(g.chess.get('d4')?.type,'p');
});
test('Petrification is not ordinary immobilization; its non-attacking and movement restriction remain',()=>{
 const g=lab('atlas','7k/8/3r4/8/3R4/8/8/K7 w - -');imm(g,'d4');sp(g,'petrify','d4');assert.ok(g.fx[g.ids.d4].petrified>g.turns.w);assert.equal(E.normalMoves(g,'d4').length,0);assert.equal(attacked(g,boardMap(g.chess),'d5','w',g.terrain,'d4'),false);
});
test('Faillle and pawn advance interdiction are separate from Immolation controls',()=>{
 let g=lab('limbo','7k/8/3r4/8/3R4/8/8/K7 w - -');imm(g,'d4');sp(g,'banish','d4');assert.ok(inRift(g,'d4'));assert.equal(captureAllowed(g,boardMap(g.chess),'d4','d6',true),false);
 g=lab('ash','7k/8/3r4/8/3P4/8/8/K7 w - -');imm(g,'d4');sp(g,'shuriken','d6','d4');assert.equal(normal(g,'d4','d5'),false);
});
