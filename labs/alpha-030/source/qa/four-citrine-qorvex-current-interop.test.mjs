import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
const S=['s','e','n','w'], rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const u=(seat,type)=>({seat,type}),kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
function fixture(i,mode,pieces,kits,turn='s'){const seat=s=>S[(S.indexOf(s)+i)%4];return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.seat+':'+s,seat:seat(p.seat),type:p.type,...(p.logical?{logical:p.logical}:{})}])),mode,topology:'cross',turn:seat(turn),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s),k])),experimentalKits:true,rapid:true});}
const cast=(i,spellId,from,to=from,extra={})=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i),...extra}),move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
function until(g,seat){for(let j=0;j<4&&g.turn!==seat;j++){const a=E.fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);assert.ok(a);g=play(g,a).state;}assert.equal(g.turn,seat);return g;}
const cagePet={seat:'s',type:'n',logical:'venari'};
const mark=(g,id,kind)=>g.statusBook[id]?.find(r=>r.kind===kind);
function status(g,id,kind,source){return {...g,statusBook:{...g.statusBook,[id]:[...(g.statusBook[id]??[]),{pieceId:id,source,kind,clock:'source-start',until:20,value:true}]}};}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Real shared crystal and radiation bypass only nonabsolute, attacker noCapture remains ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),A=S[i],B=S[(i+1)%4],N=S[(i+2)%4];let g=fixture(i,mode,{g5:u('s','r'),g6:u('e','n'),f8:u('n','n')},{s:'citrine',e:'rhino',n:'qorvex'});
  g=play(g,cast(i,'fractured','g5')).state;g=play(g,cast(i,'ironskin','g6')).state;g=play(g,cast(i,'chyrinka','f6')).state;g=until(g,A);
  assert.ok(mark(g,'e:g6','crystal'));assert.ok(mark(g,'e:g6','radiation'));assert.ok(mark(g,'e:g6','absorb'));
  const a=move(i,'g5','g6');refused(status(g,'s:g5','noCapture',B),a);refused(status(g,'e:g6','absoluteGuard',B),a);refused(status(g,'e:g6','invulnerable',B),a);
  const o=play(g,a);assert.equal(o.state.board[R('g6')].id,'s:g5');assert.ok(o.events.some(e=>e.kind==='capture'));assert.ok(!o.events.some(e=>e.effect==='absorbConsumed'));
 });
 test(`Cage geometry preserves Citrine mark-only and Qorvex valid alternate flank ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),N=S[(i+2)%4];let g=fixture(i,mode,{f4:cagePet,f9:u('n','r'),f8:u('e','p')},{s:'khora',n:'citrine'});g=play(g,cast(i,'strangledome','g7')).state;
  g=until(g,N);const f=play(g,cast(i,'fractured','f9'));assert.equal(f.state.board[R('f8')].id,'e:f8');assert.ok(mark(f.state,'e:f8','crystal'));assert.equal(f.state.board[R('f7')],undefined);
  g=fixture(i,mode,{f4:cagePet,f8:u('n','n'),g6:u('e','p'),e6:u('e','p')},{s:'khora',n:'qorvex'});g=play(g,cast(i,'strangledome','g7')).state;g=until(g,N);
  const o=play(g,cast(i,'containment','f8','f7'));assert.equal(o.state.board[R('g6')].id,'e:g6');assert.equal(o.state.board[R('f6')].id,'e:e6');assert.ok(mark(o.state,'e:e6','radiation'));assert.ok(!mark(o.state,'e:g6','radiation'));
 });
 test(`Pillar solid slot excluded from Inaros rotation; Hydroid can target opaque terminal without flooding it ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),N=S[(i+2)%4],B=S[(i+1)%4];let g=fixture(i,mode,{f6:u('n','n'),e7:u('e','p'),d7:u('w','n')},{w:'qorvex',n:'inaros'},'w');g=play(g,cast(i,'chyrinka','f7')).state;g=until(g,N);
  const o=play(g,cast(i,'sandstorm','f6'));assert.equal(o.state.board[R('g7')].id,'e:e7');assert.equal(o.state.board[R('f7')],undefined);assert.equal(E.fourCell(o.state,R('f7')),'pillar');
  g=fixture(i,mode,{f5:u('e','r'),d7:u('w','n')},{w:'qorvex',e:'hydroid'},'w');g=play(g,cast(i,'chyrinka','f7')).state;g=until(g,B);
  const d=play(g,cast(i,'tentacledeluge','f7'));assert.equal(E.fourCell(d.state,R('f7')),'pillar');assert.equal(d.state.floods[R('f7')],undefined);assert.ok(Object.keys(d.state.floods).length);
 });
}
function portal(i,g,a,b){const [from,to]=[rot(a,i),rot(b,i)].sort();return play(g,{kind:'spell',spellId:'wormhole',from,to}).state;}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Real prism strip clears on actual round-trip Wormhole and restores protection ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),A=S[i],N=S[(i+2)%4];let g=fixture(i,mode,{f4:u('s','r'),e5:u('s','p'),e7:u('e','n'),g6:u('e','p')},{s:'citrine',e:'nyx',n:'nova'});g.shards[A]=2;
  g=play(g,cast(i,'prismgem','g5')).state;g=until(g,N);g=portal(i,g,'f5','f6');g=until(g,A);
  g=play(g,move(i,'f4','f6')).state;assert.equal(g.board[R('f5')].id,'s:f4');
  const bolts=E.fourLegalActions(g).find(a=>a.spellId==='bolts'&&[a.from,a.to].includes(R('f5'))&&[a.from,a.to].includes(R('e5')));assert.ok(bolts);g=play(g,bolts).state;g=until(g,A);assert.ok(g.prismStripped['s:f4']);
  const o=play(g,move(i,'f5','f6'));assert.equal(o.state.board[R('f5')].id,'s:f4');assert.ok(o.events.some(e=>e.kind==='wormhole-transfer'));assert.equal(o.state.prismStripped['s:f4'],undefined);
  refused(o.state,move(i,'g6','f5'));const without={...o.state,shards:{...o.state.shards,[A]:0}};assert.ok(play(without,move(i,'g6','f5')).ok);
 });
 test(`Radiation refresh on real round-trip Wormhole ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),A=S[i],N=S[(i+2)%4],W=S[(i+3)%4];let g=fixture(i,mode,{f4:u('s','r'),e5:u('w','n')},{w:'qorvex',n:'nova'},'w');
  g=play(g,cast(i,'chyrinka','g5')).state;g=until(g,N);g=portal(i,g,'f5','f6');g=until(g,A);g=play(g,move(i,'f4','f6')).state;g=until(g,A);
  const old=mark(g,'s:f4','radiation');assert.ok(old);assert.equal(old.source,W);const o=play(g,move(i,'f5','f6'));assert.equal(o.state.board[R('f5')].id,'s:f4');assert.ok(o.events.some(e=>e.kind==='wormhole-transfer'));assert.equal(mark(o.state,'s:f4','radiation').until,old.until+1);
 });
}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Pillar reservations symmetric with current Frost/Nova/Wisp terrain, legal alternatives ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),A=S[i],B=S[(i+1)%4],N=S[(i+2)%4],W=S[(i+3)%4],kits={s:'qorvex',e:'frost',n:'nova',w:'wisp'},pieces={f4:u('s','n')};
 let g=fixture(i,mode,pieces,kits,'e');g=play(g,cast(i,'freeze','f6')).state;g=portal(i,g,'g6','j6');g=play(g,cast(i,'reservoir','e6','e6',{mode:'haste'})).state;assert.equal(g.turn,A);
 for(const cell of ['f6','g6','e6'])refused(g,cast(i,'chyrinka',cell));const p=play(g,cast(i,'chyrinka','f5'));assert.equal(E.fourCell(p.state,R('f5')),'pillar');
 g=fixture(i,mode,pieces,kits);g=play(g,cast(i,'chyrinka','f6')).state;assert.equal(g.turn,B);refused(g,cast(i,'freeze','f6'));g=play(g,cast(i,'freeze','e6')).state;assert.equal(g.turn,N);
 const [from,to]=[R('f6'),R('j6')].sort();refused(g,{kind:'spell',spellId:'wormhole',from,to});g=portal(i,g,'g6','j6');assert.equal(g.turn,W);refused(g,cast(i,'reservoir','f6','f6',{mode:'vitality'}));g=play(g,cast(i,'reservoir','e5','e5',{mode:'vitality'})).state;assert.equal(E.fourCell(g,R('f6')),'pillar');
});
