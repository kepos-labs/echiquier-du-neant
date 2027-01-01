import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_TOPOLOGIES,createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,applyFourAction,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>FOUR_SEATS[(FOUR_SEATS.indexOf(s)+i)%4];
const fixture=(i,mode,pieces,turn,kits)=>createFourPosition({board:Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}])),mode,topology:'cross',turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,rapid:true});
const sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)}),m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,a){const before=JSON.stringify(g),o=applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
function until(g,seat){for(let j=0;j<4&&g.turn!==seat;j++){const a=fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,seat);return g;}
const rows=(g,id,kind)=>g.statusBook?.[id]?.filter(r=>r.kind===kind)??[];
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Sonar bypasses Loki active lateral guard only for own actual classic capture; Decoy is neither target nor refund ${mode}/${i}`,()=>{
  let g=fixture(i,mode,{d5:['s','n'],e4:['e','p'],f6:['e','r'],e6:['w','b']},'s',{s:'loki',e:'banshee',n:'trinity',w:'nyx'});
  g=act(g,sp(i,'decoy','f5')).state;const token=g.board[rot('f5',i)].id,mark=sp(i,'sonar','d5'),capture={...m(i,'e4','d5'),promotion:'n'},decoyCapture=m(i,'f6','f5');
  assert.equal(has(g,capture),false);assert.equal(has(g,sp(i,'sonar','f5')),false);assert.equal(has(g,sp(i,'sonicboom','f6','f5')),false);assert.equal(has(g,decoyCapture),true);
  const stale=structuredClone(g);stale.statusBook=putStatus(stale.statusBook,stale,{pieceId:token,source:seat('e',i),kind:'sonar',clock:'source-start',duration:2,value:true});stale.powerSlots[seat('e',i)].sonicboom.readyAt=8;
  const out=act(stale,decoyCapture);assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));assert.equal(out.state.powerSlots[seat('e',i)].sonicboom.readyAt,8);assert.equal(out.state.statusBook[token],undefined);
  g=act(g,mark).state;g=until(g,seat('e',i));assert.equal(rows(g,'s:d5','sonar').length,1);assert.equal(g.lokiStripped['s:d5'],undefined);assert.ok(has(g,capture));g.powerSlots[seat('e',i)].sonicboom.readyAt=8;
  const real=act(g,capture);assert.ok(real.events.some(e=>e.kind==='capture'));assert.ok(real.events.some(e=>e.kind==='refund'&&e.effect==='sonar'));assert.equal(real.state.powerSlots[seat('e',i)].sonicboom.readyAt,7);
  // Mere victim mark never neutralizes a disarm on the actual attacker.
  const disarmed=structuredClone(g);disarmed.statusBook=putStatus(disarmed.statusBook,disarmed,{pieceId:'e:e4',source:seat('w',i),kind:'noCapture',clock:'victim-end',duration:1,value:true});assert.equal(has(disarmed,capture),false);
 });
 test(`Nyx pair purges Loki wall + Rhino absorb, preserves real Sonar and Decoy ${mode}/${i}`,()=>{
  let g=fixture(i,mode,{f4:['e','n'],e5:['w','n'],e3:['s','p'],f6:['n','r']},'w',{s:'banshee',e:'loki',n:'nyx',w:'rhino'});
  g=act(g,sp(i,'ironskin','e5')).state;g=act(g,sp(i,'sonar','f4')).state;g=act(g,sp(i,'decoy','g4')).state;const token=g.board[rot('g4',i)].id;
  assert.equal(rows(g,'w:e5','absorb').length,1);assert.equal(rows(g,'e:f4','sonar').length,1);assert.equal(g.lokiStripped['e:f4'],undefined);assert.equal(has(g,sp(i,'bolts','f4','g4')),false);
  const purge=act(g,sp(i,'bolts','f4','e5'));g=purge.state;assert.equal(rows(g,'w:e5','absorb').length,0);assert.equal(rows(g,'e:f4','sonar').length,1);assert.equal(g.lokiStripped['e:f4'],rot('f4',i));assert.equal(g.board[rot('g4',i)].id,token);assert.ok(rows(g,'w:e5','rangeReduction').length&&rows(g,'e:f4','rangeReduction').length);
  g=until(g,seat('s',i));assert.ok(has(g,m(i,'e3','f4')));const capture=act(g,m(i,'e3','f4'));assert.ok(capture.events.some(e=>e.kind==='refund'&&e.effect==='sonar'));assert.equal(capture.state.lokiStripped['e:f4'],undefined);
 });
}
test('Decoy-only direction neither pushes nor marks token; capture is reward-free',()=>{
 let g=fixture(0,'ffa',{f4:['e','n'],f6:['e','r']},'s',{s:'loki',e:'banshee',n:'trinity',w:'nyx'});g=act(g,sp(0,'decoy','f5')).state;assert.ok(!has(g,sp(0,'sonar','f5')));assert.ok(!has(g,sp(0,'sonicboom','f4','f5')));const out=act(g,m(0,'f6','f5'));assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(!out.events.some(e=>e.kind==='refund'));
});
test('full Banshee-Loki-Rhino-Nyx native mix uses exact formations on all maps and seats',()=>{
 const kits={s:'banshee',e:'loki',n:'rhino',w:'nyx'};
 for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of FOUR_SEATS){const g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.deepEqual(g.kits,kits);assert.ok(FOUR_SEATS.every(c=>!fourIsCheck(g,c)&&fourPowerStatus(g,c).length===3));assert.deepEqual(g.statusBook,{});assert.deepEqual(g.disarms,{});assert.deepEqual(g.lokiStripped,{});}
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Sonar mark never opens a third camp remote blade against Loki guard ${mode}/${i}`,()=>{
 let g=fixture(i,mode,{d5:['s','n'],e4:['e','p'],e5:['w','p']},'e',{s:'loki',e:'banshee',w:'excalibur'});g=act(g,sp(i,'sonar','d5')).state;g=until(g,seat('w',i));const blade=sp(i,'blade','e5','d5');assert.equal(rows(g,'s:d5','sonar').length,1);assert.equal(has(g,blade),false);const control=structuredClone(g);control.lokiStripped['s:d5']=rot('d5',i);assert.ok(has(control,blade));const out=act(control,blade);assert.ok(out.events.some(e=>e.kind==='capture'));assert.ok(!out.events.some(e=>e.kind==='refund'&&e.effect==='sonar'));
});
