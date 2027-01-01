import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_MAPS,createFourPosition,fourLegalActions,applyFourAction} from '../public/echiquier/four-engine.mjs';
// Independent oracle: local rank line geometry, static holes/walls/reservations,
// and owner/partner relation. No engine geometry or status helper imported.
const camps=['s','e','n','w'];
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const unit=(seat,type)=>({seat,type});
const kings={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
function fixture(i,mode,topology,extras={},extraKits={}){
 const seat=s=>camps[(camps.indexOf(s)+i)%4];
 const board=Object.fromEntries(Object.entries({...kings,...extras}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.seat+':'+s,seat:seat(p.seat),type:p.type}]));
 return createFourPosition({board,mode,topology,turn:seat('s'),kits:Object.fromEntries(Object.entries({s:'oberon',...extraKits}).map(([s,id])=>[seat(s),id])),experimentalKits:true,rapid:true});
}
function act(g,intent){const snapshot=JSON.stringify(g),out=applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),snapshot);return out;}
const spell=(id,s)=>({kind:'spell',spellId:id,from:s,to:s});
const move=(from,to)=>({kind:'move',from,to});
function cycle(g){for(let n=0;n<3;n++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(m);g=act(g,m).state;}return g;}
for(const [topology,map] of Object.entries(FOUR_MAPS))for(const mode of ['ffa','teams'])test(`Oberon independent exact Hallowed placement oracle ${topology} ${mode}, 4 rotations`,()=>{
 for(let i=0;i<4;i++){
  const g=fixture(i,mode,topology), forbidden=new Set([...map.holes,...Object.values(map.clusters).flat(),...map.portals.flat()]);
  for(const [s,p] of Object.entries(g.board))if(p.type==='k'&&p.seat!==g.turn&&(mode==='ffa'||(camps.indexOf(p.seat)-i+4)%2===1))forbidden.add(s);
  const expected=[];for(let x=1;x<13;x++)for(let y=1;y<=14;y++){
   const row=[x-1,x,x+1].map(n=>rot(String.fromCharCode(97+n)+y,i));if(row.every(s=>!forbidden.has(s)))expected.push(row[1]);
  }
  const actual=fourLegalActions(g).filter(a=>a.kind==='spell'&&a.spellId==='hallowed').map(a=>{assert.equal(a.from,a.to);return a.from});
  assert.deepEqual(actual.sort(),expected.sort());
 }
});
test('Renewal exact source fields: arrival purges selected hostile malus, NOT Nyx/Cyte/Sonar/positive; outside arrival purges none',()=>{
 let g=fixture(0,'ffa','cross',{f4:unit('s','r')},{e:'cyte09',n:'nyx',w:'trinity'});
 g=cycle(act(g,spell('hallowed','f5')).state);
 const id='s:f4',types=['noCapture','immobile','warcryCap','chromaSlow','vampire','rangeReduction','cyteMark','sonar','absorb','guard'];
 // Outside source cannot move while frozen; a separate case exercises that boundary.
 const rows=types.filter(k=>k!=='immobile').map(kind=>({pieceId:id,source:['absorb','guard'].includes(kind)?'s':'e',kind,clock:'source-start',until:10,value:kind==='guard'?['p']:['warcryCap','chromaSlow','rangeReduction'].includes(kind)?1:true}));
 g.statusBook[id]=rows;
 const landed=act(g,move('f4','f5'));
 assert.equal(landed.state.board.f5.id,id);assert.deepEqual(landed.state.statusBook[id].map(r=>r.kind).sort(),['rangeReduction','cyteMark','sonar','absorb','guard'].sort());
 assert.equal(landed.events.filter(e=>e.effect==='renewal').length,1);assert.equal(landed.events.some(e=>e.kind==='capture'||e.kind==='destroy'),false);
 const outside=act(g,move('f4','g4'));
 assert.deepEqual(outside.state.statusBook[id].map(r=>r.kind).sort(),rows.map(r=>r.kind).sort());assert.equal(outside.events.some(e=>e.effect==='renewal'),false);
});

for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Oberon force into zone is not a Renewal; immunity only owner ${mode} ${i}`,()=>{
 const rotate=s=>rot(s,i), cast=(center)=>spell('hallowed',rotate(center));
 const force=s=>({kind:'spell',spellId:'pull',from:rotate(s),to:rotate(String.fromCharCode(s.charCodeAt(0)+2)+s.slice(1))});
 let g=fixture(i,mode,'cross',{f5:unit('s','p')},{e:'mag'});g=act(g,cast('h5')).state;
 const id='s:f5',source=camps[(i+1)%4];g.statusBook[id]=[{pieceId:id,source,kind:'noCapture',clock:'source-start',until:10,value:true}];
 const moved=act(g,force('f5'));
 assert.equal(moved.state.board[rotate('h5')].id,id);assert.equal(moved.state.statusBook[id][0].kind,'noCapture');assert.equal(moved.events.some(e=>e.effect==='renewal'||e.kind==='capture'||e.kind==='destroy'),false);
 for(const victim of ['s','n']){
  let protectedPosition=fixture(i,mode,'cross',{f5:unit(victim,'p')},{e:'mag'});protectedPosition=act(protectedPosition,cast('f5')).state;
  const intent=force('f5'),out=applyFourAction(protectedPosition,intent);
  assert.equal(out.ok,victim==='n');
  if(out.ok){assert.equal(out.state.board[rotate('h5')].id,victim+':f5');assert.equal(out.events.some(e=>e.kind==='capture'||e.kind==='destroy'),false);}
 }
});
test('Oberon real motion on own zone purges both freeze systems; exit only suspends',()=>{
 let g=fixture(0,'ffa','cross',{f5:unit('s','r')},{e:'excalibur',n:'styanax'});g=cycle(act(g,spell('hallowed','f5')).state);
 const id='s:f5';g.effects[id]={blind:{e:10},parade:{}};g.statusBook[id]=[{pieceId:id,source:'n',kind:'immobile',clock:'victim-end',until:10,value:true}];
 const cleaned=act(g,move('f5','g5'));assert.equal(cleaned.state.statusBook[id],undefined);assert.equal(cleaned.state.effects[id]?.blind,undefined);
 const exit=act(g,move('f5','f6'));assert.ok(exit.state.statusBook[id].some(r=>r.kind==='immobile'));assert.ok(exit.state.effects[id].blind.e);
 const returned=cycle(exit.state);assert.equal(applyFourAction(returned,move('f6','f5')).ok,false);
});
