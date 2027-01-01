import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,turn='s',kits={s:'styanax',e:'chroma'},rapid=true,topology='cross'){return F.createFourPosition({board:Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}])),mode,topology,turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,rapid});}
const m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)}),bonus=(i,from,to)=>({kind:'bonus',bonusId:'thornstep',from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>F.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,intent){const before=JSON.stringify(g),out=F.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function until(g,turn){for(let j=0;j<4&&g.turn!==turn;j++){const a=F.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,turn);return g;}
const rows=(g,id,kind)=>g.statusBook?.[id]?.filter(r=>r.kind===kind)??[];
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`actual Tharros strips Chroma guard but preserves independent Thorn bonus and timers ${mode}/${i}`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{f5:['s','r'],f6:['e','n'],g6:['s','p']},'e');g=act(g,sp(i,'thorns','f6')).state;g=act(g,m(i,'g14','h14')).state;g=act(g,m(i,'a7','a6')).state;assert.equal(rows(g,'e:f6','typedGuard').length,1);assert.equal(rows(g,'e:f6','thornReady').length,1);
  g=act(g,sp(i,'tharros','f6')).state;assert.equal(g.turn,e);assert.equal(rows(g,'e:f6','typedGuard').length,0);assert.equal(rows(g,'e:f6','thornReady').length,1);assert.equal(rows(g,'e:f6','noCapture').length,1);
  const a=bonus(i,'f6','e6');assert.ok(has(g,a));const out=act(g,a);assert.equal(out.state.turn,e);assert.equal(out.state.ply,g.ply);assert.deepEqual(out.state.turns,g.turns);assert.deepEqual(out.state.powerSlots,g.powerSlots);assert.equal(rows(out.state,'e:f6','thornReady').length,0);assert.equal(rows(out.state,'e:f6','noCapture').length,1);assert.equal(out.state.board[rot('e6',i)].id,'e:f6');assert.ok(!has(out.state,bonus(i,'e6','f6')));
  // Forced displacement follows identity, never consumes the independent entitlement.
  g=fixture(i,mode,{f5:['s','p'],g5:['s','r'],f6:['e','n']},'e');g=act(g,sp(i,'thorns','f6')).state;g=act(g,m(i,'g14','h14')).state;g=act(g,m(i,'a7','a6')).state;g=act(g,sp(i,'tharros','f6')).state;assert.equal(g.board[rot('g6',i)].id,'e:f6');assert.equal(rows(g,'e:f6','typedGuard').length,0);assert.equal(rows(g,'e:f6','thornReady').length,1);assert.ok(has(g,bonus(i,'g6','h6')));
 });
 test(`actual Chroma Effigy respects Styanax same-owner phalanx, Last Stand movement never refunds Chroma ${mode}/${i}`,()=>{
  const e=seat('e',i);let g=fixture(i,mode,{f4:['e','r'],f5:['s','p'],g5:['s','p']},'e');const out=act(g,sp(i,'effigy','f4'));assert.equal(out.state.board[rot('f5',i)].id,'s:f5');assert.equal(out.state.board[rot('g5',i)].id,'s:g5');assert.ok(rows(out.state,'s:f5','immobile').length);assert.ok(rows(out.state,'s:g5','immobile').length);
  const control=structuredClone(g);delete control.board[rot('g5',i)];const moved=act(control,sp(i,'effigy','f4'));assert.equal(moved.state.board[rot('f6',i)].id,'s:f5');assert.equal(rows(moved.state,'s:f5','immobile').length,0);
  g=fixture(i,mode,{f2:['s','p'],f4:['s','r'],f3:['e','p'],f6:['e','r'],f8:['e','q'],g14:null,h14:['n','k']});g.powerSlots[e].thorns.readyAt=8;const last=act(g,sp(i,'laststand','f1'));assert.equal(last.state.board[rot('f3',i)],undefined);assert.equal(last.state.board[rot('g6',i)].id,'e:f6');assert.equal(last.state.board[rot('g8',i)].id,'e:f8');assert.equal(last.state.powerSlots[e].thorns.readyAt,8);assert.ok(!last.events.some(e=>e.kind==='capture'||e.kind==='refund'));
 });
}
test('Styanax Chroma Nezha Baruuk native formation and 256 real ordinary actions on all maps/modes/seats',()=>{
 const ids=['styanax','chroma','nezha','baruuk'];for(const topology of F.FOUR_TOPOLOGIES)for(const mode of F.FOUR_MODES)for(let i=0;i<4;i++){
  const kits=Object.fromEntries(F.FOUR_SEATS.map((c,j)=>[c,ids[(i+j)%4]])),firstSeat=F.FOUR_SEATS[i];let g=F.newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.deepEqual(g.kits,kits);assert.deepEqual(g.restraints,Object.fromEntries(F.FOUR_SEATS.filter(c=>kits[c]==='baruuk').map(c=>[c,4])));assert.deepEqual(g.fires,{});assert.ok(F.FOUR_SEATS.every(c=>!F.fourIsCheck(g,c)));
  for(let turn=0;turn<4;turn++){const a=F.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);assert.equal(g.result,null);
 }
});
