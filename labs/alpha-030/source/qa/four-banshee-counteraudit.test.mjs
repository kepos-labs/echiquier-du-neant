import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,turn='s',kits={s:'banshee',e:'rhino'},topology='cross'){
 const board=Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}]));
 return F.createFourPosition({board,mode,topology,obstacles:{sw:0,se:0,ne:0,nw:0},turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,rapid:true});
}
const m=(i,from,to,extra={})=>({kind:'move',from:rot(from,i),to:rot(to,i),...extra});
const spell=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>F.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,intent){const before=JSON.stringify(g),out=F.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function until(g,turn){for(let j=0;j<4&&g.turn!==turn;j++){const a=F.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,turn);return g;}
const kinds=(g,id)=>g.statusBook[id]?.map(row=>row.kind)??[];
const candidates=(g,a)=>F.fourLegalActions(g).filter(x=>x.kind==='move'&&x.from===a.from&&x.to===a.to);
function assertPromotion(g,a,sourceId,victimId){
 assert.deepEqual(candidates(g,a).map(x=>x.promotion),['q','r','b','n']);assert.equal(F.applyFourAction(g,a).ok,false);
 for(const promotion of ['q','r','b','n']){
  const out=act(g,{...a,promotion});assert.equal(out.state.board[a.from],undefined);assert.equal(out.state.board[a.to].id,sourceId);assert.equal(out.state.board[a.to].type,promotion);assert.equal(out.state.statusBook[victimId],undefined);
  assert.ok(out.events.some(e=>e.kind==='capture'&&e.piece.id===victimId));assert.ok(out.events.some(e=>e.kind==='refund'&&e.effect==='sonar'));assert.ok(!out.events.some(e=>e.effect==='absorbConsumed'));
  assert.ok(!F.fourIsCheck(out.state,g.turn));assert.equal(out.state.powerSlots[g.turn].sonicboom.readyAt,g.powerSlots[g.turn].sonicboom.readyAt-1);
 }
}
test('1v1 actual Rhino cast plus Banshee mark produces four promotions and real capture refund',()=>{
 let g=E.newGame('banshee','rhino','r6k/1P6/8/8/8/8/8/4K3 b - - 0 1',{rapid:true});assert.ok(E.playSpell(g,'ironskin','a8'));assert.ok(E.playSpell(g,'sonar','a8'));assert.ok(E.playMove(g,'h8','h7'));
 assert.deepEqual(E.normalMoves(g,'b7').filter(a=>a.to==='a8').map(a=>a.promotion),['q','r','b','n']);g.slots.w.sonicboom.readyAt=8;assert.ok(E.playMove(g,'b7','a8','n'));assert.equal(g.chess.get('a8').type,'n');assert.equal(g.grave.b.length,1);assert.equal(g.slots.w.sonicboom.readyAt,7);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Sonar + actual Iron Skin demands real promotion; no mark still bounces ${mode}/${i}`,()=>{
 let g=fixture(i,mode,{f10:['s','p'],g11:['e','r']},'e');g=act(g,spell(i,'ironskin','g11')).state;g=until(g,seat('s',i));const a=m(i,'f10','g11');
 assert.deepEqual(candidates(g,a),[a]);const bounced=act(g,a);assert.equal(bounced.state.board[a.from].type,'p');assert.equal(bounced.state.board[a.to].id,'e:g11');assert.ok(!bounced.events.some(e=>e.kind==='capture'||e.kind==='refund'));assert.ok(bounced.events.some(e=>e.effect==='absorbConsumed'));
 g=act(g,spell(i,'sonar','g11')).state;g=until(g,seat('s',i));assert.deepEqual(kinds(g,'e:g11').sort(),['absorb','sonar']);g.powerSlots[seat('s',i)].sonicboom.readyAt=8;
 assertPromotion(g,a,'s:f10','e:g11');
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`cross-axis natural en passant + Sonar + Iron Skin promotion ${mode}/${i}`,()=>{
 let g=fixture(i,mode,{k10:['s','p'],m11:['e','p']},'e',{s:'banshee',e:'rhino'},'obstacles');g=act(g,spell(i,'ironskin','m11')).state;g=until(g,seat('s',i));g=act(g,spell(i,'sonar','m11')).state;
 g=act(g,m(i,'m11','k11')).state;g=until(g,seat('s',i));assert.deepEqual(kinds(g,'e:m11').sort(),['absorb','sonar']);const a=m(i,'k10','l11',{enPassant:'e:m11'});
 assert.equal(g.ep[seat('e',i)].passed,a.to);g.powerSlots[seat('s',i)].sonicboom.readyAt=8;
 assertPromotion(g,a,'s:k10','e:m11');
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Sonar promotion still rejects sovereign exposure; unmarked bounce stays legal ${mode}/${i}`,()=>{
 let g=fixture(i,mode,{h10:['s','p'],g11:['e','n'],h12:['e','r']},'e');g=act(g,spell(i,'ironskin','g11')).state;g=until(g,seat('s',i));const a=m(i,'h10','g11');assert.equal(F.fourIsCheck(g,seat('s',i)),false);assert.ok(has(g,a));
 g=act(g,spell(i,'sonar','g11')).state;g=until(g,seat('s',i));assert.deepEqual(candidates(g,a),[]);for(const promotion of F.FOUR_PROMOTIONS)assert.equal(F.applyFourAction(g,{...a,promotion}).ok,false);const control=structuredClone(g);delete control.board[rot('h12',i)];assert.deepEqual(candidates(control,a).map(x=>x.promotion),['q','r','b','n']);
});
test('1v1 direct-source tax max one; same Banshee incidentally pushed by Boom not taxed',()=>{
 let g=E.newGame('nyx','banshee','7k/8/8/2bpq3/8/3R4/8/7K w - - 0 1',{rapid:true});assert.ok(E.playSpell(g,'bolts','c5','d5'));assert.equal(g.slots.w.bolts.readyAt,6);
 g=E.newGame('banshee','banshee','7k/8/8/3p4/3b4/3R4/8/K7 w - - 0 1',{rapid:true});assert.ok(E.playSpell(g,'sonicboom','d3','d4'));assert.equal(g.slots.w.sonicboom.readyAt,4);assert.equal(g.chess.get('d5').type,'b');assert.equal(g.chess.get('d6').type,'p');
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`direct multi-Banshee tax once, own/AoE not taxed ${mode}/${i}`,()=>{
 let g=fixture(i,mode,{f5:['e','p'],g5:['e','b'],e6:['w','p'],f6:['w','q'],e4:['s','n']},'s',{s:'nyx',e:'banshee',w:'banshee'});
 const direct=act(g,spell(i,'bolts','f5','e6'));assert.equal(direct.state.powerSlots[seat('s',i)].bolts.readyAt,6);
 const area=act(g,spell(i,'chaos','h1'));assert.equal(area.state.powerSlots[seat('s',i)].chaos.readyAt,1);
 g=fixture(i,mode,{f4:['s','r'],f5:['e','b'],f6:['w','p']},'s',{s:'banshee',e:'banshee',w:'banshee'});const boom=act(g,spell(i,'sonicboom','f4','f5'));assert.equal(boom.state.powerSlots[seat('s',i)].sonicboom.readyAt,4);assert.equal(boom.state.board[rot('f6',i)].id,'e:f5');assert.equal(boom.state.board[rot('f7',i)].id,'w:f6');
});
test('1v1 actual Silence leaves ordinary moves and attack geometry, counts victim turns',()=>{
 let g=E.newGame('banshee','volt','7k/6p1/8/8/8/8/8/K7 w - - 0 1',{rapid:true});g.slots.b.speed.readyAt=1;assert.ok(E.playSpell(g,'silence','global','global'));assert.equal(g.team.b.abilitiesDisabled,2);assert.ok(E.normalMoves(g,'g7').length);assert.equal(E.playSpell(g,'speed','g7','g5'),false);assert.ok(E.playMove(g,'h8','h7'));assert.ok(E.playMove(g,'a1','a2'));assert.equal(E.info(g,E.FRAMES.volt.spells[0]).wait,0);assert.equal(E.playSpell(g,'speed','g7','g5'),false);assert.ok(E.playMove(g,'h7','h8'));assert.ok(E.playMove(g,'a2','a1'));assert.equal(g.turns.b,2);assert.ok(E.spellActions(g,'speed','g7').length);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`actual Silence and ally overlap, independent victim clocks and CD ${mode}/${i}`,()=>{
 const s=seat('s',i),e=seat('e',i),n=seat('n',i),w=seat('w',i);let g=fixture(i,mode,{m7:['e','p'],b8:['w','p']},'s',{s:'banshee',e:'volt',n:'banshee',w:'mag'});g.powerSlots[e].speed.readyAt=1;
 const attackBefore=g.active.map(c=>F.fourIsCheck(g,c));g=act(g,spell(i,'silence','h1')).state;assert.deepEqual(g.active.map(c=>F.fourIsCheck(g,c)),attackBefore);assert.ok(!F.fourLegalActions(g).some(a=>a.kind==='spell'));assert.ok(F.fourLegalActions(g).some(a=>a.kind==='move'));g=until(g,n);
 const second=spell(i,'silence','g14');assert.equal(has(g,second),mode==='teams');if(mode==='teams'){g=act(g,second).state;assert.equal(kinds(g,'e:n8').filter(k=>k==='silence').length,2);assert.equal(kinds(g,'w:a7').filter(k=>k==='silence').length,2);}g=until(g,e);
 assert.equal(F.fourPowerStatus(g,e).find(p=>p.id==='speed').wait,0);assert.ok(!F.fourLegalActions(g).some(a=>a.kind==='spell'));
 g=until(until(g,n),e);assert.equal(kinds(g,'e:n8').filter(k=>k==='silence').length,mode==='teams'?1:0);
 if(mode==='teams'){assert.ok(!F.fourLegalActions(g).some(a=>a.kind==='spell'));g=until(until(g,w),e);}
 assert.equal(kinds(g,'e:n8').filter(k=>k==='silence').length,0);assert.ok(F.fourLegalActions(g).some(a=>a.kind==='spell'&&a.spellId==='speed'));
});
