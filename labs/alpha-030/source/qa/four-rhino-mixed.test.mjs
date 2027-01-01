import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_TOPOLOGIES,createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,applyFourAction,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
const kings={h1:{seat:'s',type:'k'},n8:{seat:'e',type:'k'},g14:{seat:'n',type:'k'},a7:{seat:'w',type:'k'}};
const unit=(seat,type)=>({seat,type});
function fixture(pieces,turn='s',mode='ffa',kits={s:'rhino',e:'trinity',n:'ivara',w:'nyx'}){return createFourPosition({board:{...kings,...pieces},mode,topology:'cross',turn,kits,experimentalKits:true,rapid:true});}
const spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const move=(from,to)=>({kind:'move',from,to});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,a){const before=JSON.stringify(g),o=applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
function until(g,seat){for(let j=0;j<4&&g.turn!==seat;j++){const a=fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,seat);return g;}
const rows=(g,s,kind)=>g.statusBook?.[g.board[s]?.id]?.filter(r=>r.kind===kind)??[];
for(const mode of ['ffa','teams']){
 test(`Rhino respects Trinity actual linked immunity without latent freeze ${mode}`,()=>{
  let g=fixture({f4:unit('s','n'),f5:unit('e','p'),g5:unit('e','k'),n8:undefined,g6:unit('w','p')},'s',mode);
  assert.equal(has(g,spell('rhinocharge','f4','f5')),false);
  const out=act(g,spell('stomp','f4'));assert.equal(rows(out.state,'f5','immobile').length,0);assert.ok(rows(out.state,'g6','immobile').length);assert.ok(!out.events.some(e=>e.effect==='immobile'&&e.pieceId===g.board.f5.id));
  g=fixture({f4:unit('s','r'),f5:unit('w','n'),f6:unit('e','p'),g6:unit('e','k'),n8:undefined,e5:unit('w','p')},'s',mode);
  const impact=act(g,move('f4','f5'));assert.equal(rows(impact.state,'f6','immobile').length,0);assert.ok(rows(impact.state,'e5','immobile').length);
 });
 test(`Vampire refunds only actual captures, not absorption ${mode}`,()=>{
  let g=fixture({f5:unit('s','n'),f6:unit('e','r')},'s',mode);g=act(g,spell('ironskin','f5')).state;
  g=act(g,spell('vampire','f5')).state;g=until(g,'e');
  g.powerSlots.e.well.remaining=1;g.powerSlots.e.well.readyAt=g.turns.e+3;const a=move('f6','f5');
  assert.equal(rows(g,'f5','vampire').length,1);assert.equal(rows(g,'f5','absorb').length,1);
  const out=act(g,a);assert.equal(out.state.powerSlots.e.well.remaining,1);assert.equal(out.state.powerSlots.e.well.readyAt,g.powerSlots.e.well.readyAt);assert.ok(!out.events.some(e=>e.kind==='refund'||e.kind==='capture'));assert.equal(rows(out.state,'f5','vampire').length,1);assert.equal(rows(out.state,'f5','absorb').length,0);
  const control=structuredClone(g);control.statusBook[g.board.f5.id]=control.statusBook[g.board.f5.id].filter(r=>r.kind!=='absorb');const success=act(control,a);assert.equal(success.state.powerSlots.e.well.remaining,2);assert.ok(success.events.some(e=>e.kind==='refund'&&e.effect==='vampire'));assert.ok(success.events.some(e=>e.kind==='capture'));
 });
}
test('Ivara zipline and destruction stay independent from Rhino absorb, while Nyx purge removes absorb',()=>{
 let g=fixture({f5:unit('s','n'),g6:unit('n','n'),d5:unit('w','r')});g=act(g,spell('ironskin','f5')).state;g=until(g,'n');const destroyed=act(g,spell('artemis','g6','f5'));assert.ok(destroyed.events.some(e=>e.kind==='destroy'));assert.ok(!destroyed.events.some(e=>e.kind==='capture'||e.effect==='absorbConsumed'));assert.equal(destroyed.state.board.f5,undefined);assert.equal(destroyed.state.statusBook[g.board.f5.id],undefined);
 g=fixture({f5:unit('s','n'),d5:unit('w','r')});g=act(g,spell('ironskin','f5')).state;g=until(g,'n');g=act(g,spell('zipline','f7','f9')).state;assert.equal(g.ziplinePairs.length,1);g=act(g,spell('bolts','f5')).state;assert.equal(rows(g,'f5','absorb').length,0);assert.ok(rows(g,'f5','rangeReduction').length);assert.equal(g.ziplinePairs.length,1);
});
test('mixed full native quartet exact formation on all 8 maps, no fallback',()=>{
 const kits={s:'rhino',e:'trinity',n:'ivara',w:'nyx'};
 for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of FOUR_SEATS){const g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.deepEqual(g.kits,kits);assert.ok(FOUR_SEATS.every(c=>!fourIsCheck(g,c)&&fourPowerStatus(g,c).length===3));assert.deepEqual(g.ziplinePairs,[]);assert.deepEqual(g.statusBook,{});assert.equal(g.turn,firstSeat);}
});
