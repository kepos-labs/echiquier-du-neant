import assert from 'node:assert/strict';import * as E from '../public/echiquier/engine.mjs';
let n=0;const test=(name,fn)=>{fn();console.log('PASS '+name);n++},lab=(a,b,fen)=>E.newGame(a,b,fen+' 0 1',{rapid:true,seed:9}),sp=(g,id,a,b=a)=>assert.ok(E.playSpell(g,id,a,b),id+' '+a+' '+b),mv=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+' '+b),can=(g,a,b)=>E.normalMoves(g,a).some(m=>m.to===b),has=(g,id,a,b=a)=>E.spellActions(g,id,a).some(x=>x.to===b),kind=(g,s)=>E.logicalPiece(g,s)?.kind,fx=(g,s)=>g.fx[g.ids[s]]||{},typed=(g,s,k)=>g.fx[g.ids[s]]={...fx(g,s),special:k};
test('67 exactly, 201 principal powers and all tiers',()=>{assert.equal(Object.keys(E.FRAMES).length,67);assert.equal(Object.values(E.FRAMES).reduce((n,f)=>n+f.spells.length,0),201);assert.deepEqual(E.FRAME_TIERS.map(t=>t.keys.length),[3,14,24,21,5]);});
test('Caliban can destroy Qorvex pillar before freezing aligned minor',()=>{let g=lab('caliban','qorvex','7k/8/8/3n4/8/8/3B4/K7 b - -');typed(g,'d2','sentient');sp(g,'chyrinka','d4');sp(g,'fusionstrike','d2','d5');assert.ok(!g.terrain.d4&&E.stunnedAt(g,'d5'));});
test('Cyte marker can penetrate one Qorvex pillar but not a second',()=>{let g=lab('cyte09','qorvex','7k/8/8/3n4/8/8/3R4/K7 b - -');sp(g,'chyrinka','d4');sp(g,'seek','d2','d5');mv(g,'h8','g8');assert.ok(can(g,'d2','d5'));g.terrain.d3={kind:'pillar',owner:'b',until:20};assert.ok(!can(g,'d2','d5'));});
test('Xaku copies Conculyste geometry, not an unrestricted bishop',()=>{let g=lab('xaku','caliban','7k/8/8/4b3/3P4/8/8/K7 w - -');typed(g,'e5','sentient');const options=E.spellActions(g,'grasp').filter(a=>a.from==='copy:d4:e5');assert.ok(options.some(a=>a.to==='d5'));assert.ok(!options.some(a=>a.to==='d6'));});
test('Yareli Mermaid still ignores ice while Hydroid flood reduces nonknight range',()=>{let g=lab('yareli','hydroid','7k/8/8/8/3Q4/8/8/K7 w - -');typed(g,'d4','merulina');g.terrain.d5={kind:'ice',owner:'b',until:10};mv(g,'d4','d5');assert.equal(kind(g,'d5'),'merulina');g=lab('yareli','hydroid','7k/8/8/8/3Q4/8/8/K7 w - -');typed(g,'d4','merulina');g.fx[g.ids.d4].floodSlow=3;assert.ok(can(g,'d4','d6'));assert.ok(!can(g,'d4','d7'));});
test('Nokko resurrection does not duplicate identity after Laika capture',()=>{let g=lab('nokko','brysko','7k/8/8/3n4/8/2P5/8/K7 b - -');typed(g,'d5','laika');g.chess.put({type:'n',color:'w'},'b3');g.ids.b3='w:mushroom-test';g.fx[g.ids.b3]={token:'mushroom_dawn',expires:8};const id=g.ids.c3;mv(g,'d5','c3');assert.equal(g.ids.b3,id);assert.equal(kind(g,'c3'),'laika');assert.equal(new Set(Object.values(g.ids)).size,Object.keys(g.ids).length);});
test('Oraxia web blocks rook path during castle but no second-move coincidence',()=>{let g=E.newGame('volt','oraxia','4k3/8/8/8/8/8/8/4K2R w K - 0 1',{rapid:true,seed:9});g.terrain.f1={kind:'web',owner:'b',until:8};assert.ok(!can(g,'e1','g1'));});
test('Grendel preserves demon identity through Feast and return',()=>{let g=lab('grendel','uriel','7k/8/8/3n4/3R4/8/8/K7 w - -');typed(g,'d5','demon');let id=g.ids.d5;sp(g,'feast','d4','d5');assert.equal(g.offboard[id].fx.special,'demon');mv(g,'h8','g8');mv(g,'a1','b1');mv(g,'g8','h8');mv(g,'b1','a1');mv(g,'h8','g8');mv(g,'a1','b1');assert.ok(Object.values(g.ids).includes(id));assert.equal(kind(g,Object.keys(g.ids).find(s=>g.ids[s]===id)),'demon');});
test('Full roster formation FEN and logical identity round-trip, both colors',()=>{for(const id of Object.keys(E.FRAMES)){const g=E.newGame(id,id,undefined,{rapid:true,seed:1});const snap=JSON.stringify(E.snapshot(g));const moves=E.normalMoves(g);for(const s of E.availableSpells(g))E.spellActions(g,s.id);assert.equal(JSON.stringify(E.snapshot(g)),snap,id);assert.ok(moves.length||E.availableSpells(g).some(s=>E.spellActions(g,s.id).length),id);assert.equal(g.chess.board().flat().filter(p=>p?.type==='k').length,2,id);}});
test('H15 Tidal Surge only crosses one orthogonal midpoint',()=>{
 const g=lab('hydroid','rhino','7k/8/8/8/3R4/8/8/K7 w - -');
 const before=E.snapshot(g);
 assert.equal(E.playSpell(g,'tidalsurge','d4','e5'),false);
 assert.deepEqual(E.snapshot(g),before);
 assert.deepEqual(E.spellActions(g,'tidalsurge','d4').map(a=>a.to).sort(),['b4','d2','d6','f4']);
 sp(g,'tidalsurge','d4','f4');assert.deepEqual(Object.keys(g.terrain).sort(),['d4','e4']);
});
test('H16 forced flood strips Iron Skin and slows only the next personal turn',()=>{
 const g=lab('hydroid','rhino','7k/8/8/8/1R2r3/8/6N1/K7 w - -');
 sp(g,'tempest','f4','f5');sp(g,'ironskin','e4');sp(g,'tidalsurge','b4','d4');
 assert.equal(g.ids.f4,'b:e4');assert.ok(!fx(g,'f4').shield);
 assert.equal(fx(g,'f4').floodSlow,g.turns.b+1);
 mv(g,'h8','g8');mv(g,'g2','f4');assert.equal(g.ids.f4,'w:g2');
});
test('H16 dry push and Hydroid on hostile flood keep protection',()=>{
 for(const wet of [false,true]){
  const g=lab('hydroid',wet?'hydroid':'rhino','7k/8/8/8/1R2r3/8/8/K7 w - -');
  g.fx[g.ids.e4]={shield:true,shieldUntil:6};
  if(wet)g.terrain.f4={kind:'flood',owner:'w',until:6};
  sp(g,'tidalsurge','b4','d4');assert.ok(fx(g,'f4').shield);assert.ok(!fx(g,'f4').floodSlow);
 }
});
test('H17 Caliban mirror adapts to a Conculyst from the initial formation',()=>{
 const g=E.newGame('caliban','caliban');
 for(const u of ['d2d4','e7e5','c1f4','d7d6','f4e5','c8f5'])mv(g,u.slice(0,2),u.slice(2));
 assert.equal(kind(g,'e5'),'sentient');assert.equal(E.playMove(g,'e5','f5'),false);
});
for(const k of ['demon','laika'])test('H17 Adaptation distinguishes '+k+' from its knight proxy',()=>{
 const knight=k==='laika',g=lab(knight?'brysko':'uriel','caliban',knight?'7k/8/4b3/6N1/3p4/1N6/8/K7 w - -':'7k/8/8/4b3/3p2N1/2N5/8/K7 w - -');
 const a=knight?'b3':'c3',b=knight?'e6':'e5';typed(g,a,k);typed(g,b,'sentient');
 mv(g,a,'d4');mv(g,'h8','g8');assert.equal(g.team.b.adaptKind,k);assert.ok(!can(g,'d4',b));assert.ok(can(g,knight?'g5':'g4',b));
});
test('H17 royal and summoned attackers do not grant Adaptation',()=>{
 const g=lab('volt','caliban','7k/8/8/8/3p4/3K4/8/8 w - -');
 mv(g,'d3','d4');assert.equal(g.team.b.adaptKind,undefined);
 const h=lab('khora','caliban','7k/8/8/8/3p4/1N6/8/K7 w - -');
 h.fx[h.ids.b3]={venari:true};mv(h,'b3','d4');assert.equal(h.team.b.adaptKind,undefined);
});
test('H16 a forced knight loses its shield but not its range',()=>{
 const g=lab('hydroid','rhino','7k/8/8/8/1R2n3/8/6N1/K7 w - -');
 sp(g,'tempest','f4','f5');sp(g,'ironskin','e4');sp(g,'tidalsurge','b4','d4');
 assert.equal(g.ids.f4,'b:e4');assert.ok(!fx(g,'f4').shield);assert.ok(can(g,'f4','g2'));
});
test('H18 Core Breaker requires both endpoints outside the Rift',()=>{
 for(const square of ['d5','d3',null]){
  const g=lab('brysko','limbo','7k/8/8/3np3/8/3R4/8/K7 b - -');
  if(square)sp(g,'banish',square);else mv(g,'h8','g8');
  const before=E.snapshot(g);assert.equal(E.playSpell(g,'corebreaker','d3','d5'),!square);
  if(square)assert.deepEqual(E.snapshot(g),before);else assert.equal(kind(g,'d5'),'oversphere');
 }
});
console.log(n+' full-roster interaction cases');