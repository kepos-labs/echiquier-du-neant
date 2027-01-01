import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_MODES,FOUR_TOPOLOGIES,newFourGame,fourLegalActions,applyFourAction,fourIsCheck,fourPowerStatus,FOUR_STARTER_KITS} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
const kits=Object.fromEntries(FOUR_SEATS.map(s=>[s,'rhino']));
const n=(board,s,type)=>Object.values(board).filter(p=>p.seat===s&&p.type===type).length;
test('Rhino requires deliberate experimental authorization and has no fallback for unsupported kit or map',()=>{
 assert.throws(()=>newFourGame({kits}));
 assert.throws(()=>newFourGame({kits,experimentalKits:true,rapid:true}));
 assert.throws(()=>newFourGame({kits:{...kits,e:'atlas'},experimentalKits:true}));
 assert.throws(()=>newFourGame({kits,topology:'bad',experimentalKits:true}));
 assert.deepEqual(Object.keys(FOUR_STARTER_KITS),['mag','volt','excalibur']);
});
for(const topology of FOUR_TOPOLOGIES)test('four Rhino actual openings '+topology,()=>{
 const expected=prepareRosterFormation(kits,topology);
 for(const mode of FOUR_MODES)for(const firstSeat of FOUR_SEATS){
  let g=newFourGame({kits,mode,topology,firstSeat,experimentalKits:true});
  assert.equal(g.turn,firstSeat);assert.deepEqual(g.board,expected.board);
  assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  for(const s of FOUR_SEATS){assert.equal(n(g.board,s,'r'),3);assert.equal(n(g.board,s,'p'),9);assert.equal(n(g.board,s,'b'),0);assert.equal(fourPowerStatus(g,s).length,3);}
  // Full opening cycle of four actual, non-random actions: prefer developing
  // a knight or pawn to a free square rather than breach or premature contact.
  for(let turn=0;turn<4;turn++){
   const before=g.turn;
   const legal=fourLegalActions(g);
   const chosen=legal.find(a=>a.kind==='move'&&!g.board[a.to]&&['n','p'].includes(g.board[a.from].type))??legal[0];
   assert.ok(chosen);
   const out=applyFourAction(g,chosen);assert.ok(out.ok);g=out.state;
   assert.equal(g.active.length,4);assert.equal(g.result,null);assert.notEqual(g.turn,before);
  }
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);
 }
});
test('mixed Rhino starter and Nyx starts use their exact registry formations',()=>{
 const mixed={s:'rhino',e:'nyx',n:'mag',w:'volt'};
 const expected=prepareRosterFormation(mixed,'cross');
 const g=newFourGame({kits:mixed,mode:'teams',topology:'cross',experimentalKits:true});
 assert.deepEqual(g.board,expected.board);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
});
