import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs?v=22.0';
import {FOUR_SEATS,FOUR_MODES,FOUR_TOPOLOGIES,FOUR_MAPS,newFourGame,createFourPosition,fourLegalActions,fourIsCheck,applyFourAction} from '../public/echiquier/four-engine.mjs';
import {actualFormation,transposedFormation,seatFormation,assemble} from '../tools/four-formation-oracle.mjs';
const types=units=>units.map(u=>u.type).sort();
const norm=b=>Object.entries(b).map(([s,p])=>[s,p.seat,p.type,p.moved]).sort((a,b)=>a[0].localeCompare(b[0]));
const full=formation=>assemble(Object.fromEntries(FOUR_SEATS.map(c=>[c,formation])));
const ids=Object.keys(E.FRAMES);
test('67 real initial formations preserve exact material (not 16-piece assumptions) and identity; special units explicitly typed',()=>{
 assert.equal(ids.length,67);
 for(const id of ids){const f=actualFormation(id),g=E.newGame(id,'volt',undefined,{seed:1}),black=E.newGame('volt',id,undefined,{seed:1});
  assert.equal(f.formation,E.FORMATIONS[id]);assert.equal(f.fen,g.chess.fen().split(' ')[0].split('/').slice(-3).join('/'));
  assert.equal(new Set(f.units.map(x=>x.id)).size,f.units.length);assert.equal(f.units.filter(p=>p.type==='k').length,1);
  // White and black material in the real 1v1 initialization are mirror-consistent.
  assert.deepEqual(types(f.units),types(black.chess.board().flat().filter(p=>p?.color==='b')));
  for(const u of f.units){assert.equal(u.id,g.ids[u.source]);assert.equal(u.type,g.chess.get(u.source).type);assert.equal(u.logicalKind,E.logicalPiece(g,u.source).kind);assert.deepEqual(u.fx,g.fx[u.id]??{});}
 }
 const non16=Object.fromEntries(ids.filter(id=>actualFormation(id).units.length!==16).map(id=>[id,actualFormation(id).units.length]));assert.deepEqual(non16,{nekros:17,nidus:22,mirage:18,xaku:18,wukong:17,kullervo:18,siriusorion:17});
 assert.deepEqual(ids.filter(id=>actualFormation(id).units.some(u=>u.logicalKind!==u.type)).sort(),['atlas','brysko','caliban','jade','khora','mirage','oraxia','siriusorion','uriel','wukong','yareli']);
});
test('536 transpositions × four rotations preserve IDs, material, pawn advancement and royal/castling semantics; all mixed seat-slot unions disjoint',()=>{
 for(const topology of FOUR_TOPOLOGIES){
  const unions=Object.fromEntries(FOUR_SEATS.map(s=>[s,new Set()]));
  for(const frame of ids){
   const f=transposedFormation(frame,topology),source=f.source;
   assert.equal(f.placements.length,source.units.length);assert.deepEqual(types(f.placements),types(source.units));assert.equal(new Set(f.placements.map(u=>u.id)).size,source.units.length);
   for(const p of f.placements){
    const orig=source.units.find(u=>u.id===p.id);assert.ok(orig);assert.equal(p.type,orig.type);assert.equal(p.logicalKind,orig.logicalKind);assert.deepEqual(p.fx,orig.fx);
    if(p.type==='p'){assert.ok(p.xy[1]>=Number(p.source[1])-1);if(orig.moved||p.xy[1]>1||p.group==='reserve')assert.equal(p.moved,true);}
    if(p.type==='k'){assert.equal(p.group,'main');assert.equal(p.xy[1],0);}
    if(FOUR_MAPS[topology].spawn&&['k','r'].includes(p.type))assert.equal(p.moved,true);
    if(!FOUR_MAPS[topology].spawn&&p.type==='k'&&!source.rights)assert.equal(p.moved,true);
    if(!FOUR_MAPS[topology].spawn&&p.type==='r'&&['a1','h1'].includes(p.source))assert.equal(p.moved,!source.rights.includes(p.source==='a1'?'Q':'K'));
   }
   if(topology==='expedition')assert.equal(f.placements.filter(p=>p.group==='detachment').length,6);
   if(topology==='island_deployment'){
    const reserves=f.placements.filter(p=>p.group==='reserve');assert.equal(reserves.length,2);assert.equal(reserves.filter(p=>p.type==='p').length,1);assert.ok(reserves.every(p=>p.type!=='k'&&FOUR_MAPS[topology].portals.some(a=>a.includes(p.localSquare))));
   }
   const a=full(f);assert.equal(Object.keys(a.board).length,source.units.length*4);
   for(const seat of FOUR_SEATS)for(const p of seatFormation(f,seat)){assert.ok(!FOUR_MAPS[topology].holes.includes(p.square));assert.ok(!Object.values(FOUR_MAPS[topology].clusters).some(c=>c.includes(p.square)));unions[seat].add(p.square);}
   for(const mode of FOUR_MODES)for(const seat of FOUR_SEATS){
    const g=createFourPosition({board:a.board,topology,mode,turn:seat});assert.equal(Object.keys(g.board).length,source.units.length*4);
   }
  }
  for(const [i,s] of FOUR_SEATS.entries())for(const t of FOUR_SEATS.slice(i+1))assert.ok([...unions[s]].every(sq=>!unions[t].has(sq)),topology+' seat-union collision '+s+' '+t);
 }
});
test('starter formations preserve current engine geometry/moved flags exactly on all 8 maps',()=>{
 for(const topology of FOUR_TOPOLOGIES)for(const frame of ['mag','volt','excalibur']){
  const f=transposedFormation(frame,topology),a=full(f);
  assert.deepEqual(norm(a.board),norm(newFourGame({topology}).board));
 }
});
test('Gauss four kings in initial check, Nidus mirror pawn exchange, fortified folding, and candidate row3 Nidus variant reproduce findings',()=>{
 const g=full(transposedFormation('gauss','cross')),a=createFourPosition({board:g.board,topology:'cross',mode:'ffa',turn:'s'});
 assert.deepEqual(FOUR_SEATS.filter(s=>fourIsCheck(a,s)),FOUR_SEATS);
 const n=full(transposedFormation('nidus','cross')),p=createFourPosition({board:n.board,topology:'cross',mode:'ffa',turn:'s'});
 assert.ok(fourLegalActions(p).some(x=>x.from==='d3'&&x.to==='c4'));
 const f=transposedFormation('nidus','fortified'),advanced=f.placements.filter(u=>u.source.endsWith('3'));
 assert.equal(advanced.length,6);assert.deepEqual(advanced.map(u=>u.localSquare).sort(),['e3','f3','g3','h3','i3','j3']);
 const override={a3:[3,2],b3:[4,2],d3:[6,2],e3:[7,2],g3:[8,2],h3:[9,2]};
 const v=transposedFormation('nidus','cross',{advancedOverride:override}),classic=transposedFormation('mag','cross');
 for(const mode of FOUR_MODES)for(const seat of FOUR_SEATS)for(const mixed of [true,false]){
  const {board}=assemble(Object.fromEntries(FOUR_SEATS.map(c=>[c,mixed&&c!==seat?classic:v]))),g=createFourPosition({board,mode,turn:seat,topology:'cross'});
  assert.ok(FOUR_SEATS.every(c=>!fourIsCheck(g,c)));
  for(const i of fourLegalActions(g)){assert.ok(!g.board[i.to]);const z=applyFourAction(g,i).state;assert.ok(!z.result&&z.active.length===4);for(const t of z.active)if(t!==seat&&fourIsCheck(z,t))assert.ok(fourLegalActions({...z,turn:t,ready:true}).length);}
 }
});
test('Gauss minimal rear swap + advanced flank variant: 6 maps, two modes and four rotations, no capture/check on initial placement or direct mate in a first action',()=>{
 const variant={advancedOverride:{d3:[6,2],e3:[8,2]},rearOverride:{b1:[5,0],c1:[4,0],d1:[6,0],f1:[8,0],g1:[9,0]}};
 for(const topology of FOUR_TOPOLOGIES.filter(t=>!FOUR_MAPS[t].spawn)){
  const f=transposedFormation('gauss',topology,variant),classic=transposedFormation('mag',topology);
  assert.equal(f.source.rights,'KQ');assert.equal(f.placements.find(p=>p.source==='b1').localSquare,'f1');assert.equal(f.placements.find(p=>p.source==='c1').localSquare,'e1');
  for(const s of ['d3','e3'])assert.equal(f.placements.find(p=>p.source===s).moved,true);
  for(const [s,t] of [['a1','d1'],['e1','h1'],['h1','k1']]){const p=f.placements.find(p=>p.source===s);assert.equal(p.localSquare,t);assert.equal(p.moved,false);}
  for(const mode of FOUR_MODES)for(const seat of FOUR_SEATS)for(const mixed of [true,false]){
   const {board}=assemble(Object.fromEntries(FOUR_SEATS.map(c=>[c,mixed&&c!==seat?classic:f]))),g=createFourPosition({board,mode,turn:seat,topology});
   assert.ok(FOUR_SEATS.every(c=>!fourIsCheck(g,c)));
   for(const i of fourLegalActions(g)){assert.ok(!g.board[i.to]);const z=applyFourAction(g,i).state;assert.ok(!z.result&&z.active.length===4);for(const t of z.active)if(t!==seat&&fourIsCheck(z,t))assert.ok(fourLegalActions({...z,turn:t,ready:true}).length);}
  }
 }
});
test('Gauss variant cross: all 67 opposing formations in all three relative positions and both modes; five pair holds remain explicit',()=>{
 const topology='cross',classic=transposedFormation('mag',topology),gauss=transposedFormation('gauss',topology,{advancedOverride:{d3:[6,2],e3:[8,2]},rearOverride:{b1:[5,0],c1:[4,0],d1:[6,0],f1:[8,0],g1:[9,0]}}),held=[];
 for(const id of ids){const peer=id==='gauss'?gauss:transposedFormation(id,topology);
  for(const mode of FOUR_MODES)for(const relative of ['e','n','w']){
   const {board}=assemble(Object.fromEntries(FOUR_SEATS.map(c=>[c,c==='s'?gauss:c===relative?peer:classic]))),g=createFourPosition({board,mode,topology,turn:'s'});
   const unsafe=FOUR_SEATS.some(c=>fourIsCheck(g,c))||FOUR_SEATS.some(turn=>fourLegalActions({...g,turn,ready:true}).some(i=>i.kind==='move'&&g.board[i.to]));
   if(unsafe)held.push(id);
  }
 }
 assert.equal(held.length,30);assert.deepEqual([...new Set(held)].sort(),['jade','kullervo','siriusorion','wukong','xaku']);
});
