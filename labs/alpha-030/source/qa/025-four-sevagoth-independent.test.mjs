import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}), kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const r=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,opts={}){return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[r(s,i),{...p,seat:p.seat===null?null:seat(p.seat,i)}])), mode,topology:'cross',turn:seat('s',i),kits:{[seat('s',i)]:'sevagoth',[seat('e',i)]:'sevagoth',[seat('n',i)]:'sevagoth',[seat('w',i)]:'chroma'},experimentalKits:true,rapid:true,...opts});}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),B=seat('e',i),N=seat('n',i),W=seat('w',i),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from:R(from),to:R(to)}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)});
 test(mode+' '+i+' global souls actual remote capture, all living Sevagoth receive one, no phantom promotion',()=>{
  let g=fixture(i,mode,{f4:u('w','n'),f6:u('s','b')},{turn:W,kits:{[S]:'sevagoth',[B]:'sevagoth',[N]:'sevagoth',[W]:'excalibur'}});
  g.souls[S]=3;g.souls[N]=4;
  const out=act(g,sp('blade','f4','f6'));assert.equal(out.state.board[R('f6')],undefined);
  assert.deepEqual(out.state.souls,{[S]:4,[B]:1,[N]:4});
  assert.equal(out.events.filter(e=>e.resource==='souls').length,2);
  assert.ok(out.events.some(e=>e.kind==='capture'));
 });
 test(mode+' '+i+' shadow true landing onto enemy Reap silences next personal turn, no false trigger at summoning',()=>{
  let g=fixture(i,mode,{e5:u('e','p')});
  g=act(g,sp('summonshadow','g2')).state;g=act(g,sp('reap','f4')).state;
  g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;
  const out=act(g,m('g2','f4')),h=out.state;assert.equal(h.reaps[R('f4')],undefined);assert.equal(h.board[R('f4')].token,'shadow');
  assert.equal(rows(h,R('f4'),'noCapture')[0].until,g.turns[S]+2);assert.equal(out.events.filter(e=>e.kind==='reap-triggered').length,1);
  assert.deepEqual(h.souls,g.souls);
 });
 test(mode+' '+i+' Linceul anchor capture removes aura; no reward on shadow taking real Chroma heavy',()=>{
  let g=fixture(i,mode,{e5:u('s','p'),f5:u('e','r')});
  g=act(g,sp('gloom','e5')).state;const id=g.board[R('e5')].id;
  assert.ok(g.gloom[id]);assert.equal(has(g,m('f5','f8')),false);
  const out=act(g,m('f5','e5'));assert.equal(out.state.gloom[id],undefined);
  assert.equal(out.state.souls[S],0); // capture victim pawn
  let h=fixture(i,mode,{f4:u('w','r')});
  h=act(h,sp('summonshadow','g2')).state;
  h=act(h,m('n8','n9')).state;h=act(h,m('g14','h14')).state;h=act(h,m('a7','a8')).state;
  h.powerSlots[W].thorns.readyAt=8;
  const result=act(h,m('g2','f4'));assert.equal(result.state.powerSlots[W].thorns.readyAt,8);
  assert.equal(result.state.board[R('f4')].token,'shadow');assert.equal(result.events.some(e=>e.kind==='refund'||e.resource==='souls'),false);
 });
 test(mode+' '+i+' distinct result siblings and input state; simulation legal query and transition replay pure',()=>{
  let g=fixture(i,mode,{e5:u('s','p'),f6:u('e','n')});
  g=act(g,sp('reap','f5')).state;
  g=act(g,m('n8','n9')).state;g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;
  g=act(g,sp('gloom','e5')).state;const id=g.board[R('e5')].id;
  const before=JSON.stringify(g);E.fourLegalActions(g);assert.equal(JSON.stringify(g),before);
  const a=m('n9','n8'),b=m('n9','n10');const x=act(g,a),y=act(g,b);
  const replay=act(g,a);assert.deepEqual(replay,x);
  x.state.reaps[R('f5')].expiresAt=99;x.state.gloom[id].expiresAt=98;x.state.souls[S]=4;
  assert.equal(JSON.stringify(g),before);assert.equal(y.state.reaps[R('f5')].expiresAt,2);assert.equal(y.state.gloom[id].expiresAt,3);assert.equal(y.state.souls[S],0);
  assert.equal(replay.state.reaps[R('f5')].expiresAt,2);assert.equal(replay.state.gloom[id].expiresAt,3);
  assert.equal(E.applyFourAction(g,a).state.gloom[id].expiresAt,3);
 });
}
test('source 1v1 actual nonpawn captured via Excalibur power increments Sevagoth observer; Shadow victim absent grave',()=>{
 let g=C.newGame('sevagoth','volt','7k/8/8/8/2n5/8/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'summonshadow','b2'));assert.ok(C.playMove(g,'c4','b2'));assert.equal(g.grave.w.length,0);assert.equal(g.team.w.souls||0,0);
 g=C.newGame('excalibur','sevagoth','7k/8/8/3n4/8/3B4/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'blade','d3','d5'));assert.equal(g.team.b.souls,1);
});
test('FFA elimination cleans only eliminated owners, tokens/marks/aura and leaves other owner clocks/state untouched',()=>{
 let g=fixture(0,'ffa',{e5:u('s','p'),f6:u('e','n')});g=act(g,{kind:'spell',spellId:'summonshadow',from:'g2',to:'g2'}).state;
 const sid=g.board.e5.id,eid=g.board.f6.id;g.reaps.e4={owner:'s',expiresAt:2};g.reaps.f7={owner:'e',expiresAt:2};g.gloom[sid]={owner:'s',expiresAt:2};g.gloom[eid]={owner:'e',expiresAt:2};g.souls.s=3;g.souls.e=2;
 const before=JSON.stringify(g),out=E.forfeitFourSeat(g,'s');assert.ok(out.ok);assert.equal(JSON.stringify(g),before);assert.equal(out.state.souls.s,undefined);assert.equal(out.state.souls.e,2);
 assert.equal(out.state.reaps.e4,undefined);assert.ok(out.state.reaps.f7);assert.equal(out.state.gloom[sid],undefined);assert.ok(out.state.gloom[eid]);assert.equal(out.state.board.g2,undefined);assert.equal(out.state.board.e5.seat,null);
 out.state.reaps.f7.expiresAt=9;out.state.gloom[eid].expiresAt=9;assert.equal(JSON.stringify(g),before);
});
test('4th real soul before T13 unlocks only existing Shadow charge, no phantom repeat; king capture also counts',()=>{
 const g=fixture(0,'ffa',{g2:u('e','b')},{rapid:false});g.souls.s=3;
 const status=()=>E.fourPowerStatus(g,'s').find(x=>x.id==='summonshadow');assert.equal(status().wait,12);
 const out=act(g,{kind:'move',from:'h1',to:'g2'}),h=out.state;assert.equal(h.souls.s,4);
 assert.equal(E.fourPowerStatus(h,'s').find(x=>x.id==='summonshadow').wait,0);
 let cur=h;for(const [from,to] of [['n8','n9'],['g14','h14'],['a7','a8']])cur=act(cur,{kind:'move',from,to}).state;
 assert.equal(cur.turn,'s');assert.ok(has(cur,{kind:'spell',spellId:'summonshadow',from:'h2',to:'h2'}));
 cur=act(cur,{kind:'spell',spellId:'summonshadow',from:'h2',to:'h2'}).state;
 assert.equal(cur.powerSlots.s.summonshadow.remaining,0);assert.equal(cur.souls.s,4);
});
test('Linceul identity survives actual Nyx forced displacement or source retirement, expiration clears only own aura',()=>{
 let g=fixture(0,'ffa',{e5:u('s','p'),f5:u('e','n'),g7:u('n','n')},{kits:{s:'sevagoth',e:'nyx',n:'sevagoth',w:'classic'}});
 g=act(g,{kind:'spell',spellId:'gloom',from:'e5',to:'e5'}).state;
 const id=g.board.e5.id;
 const forced=act(g,{kind:'spell',spellId:'mindcontrol',from:'e5',to:'e6'});assert.equal(forced.state.board.e6.id,id);assert.deepEqual(forced.state.gloom[id],g.gloom[id]);
 const h=forced.state;h.gloom[h.board.g7.id]={owner:'n',expiresAt:2};
 h.reaps.f6={owner:'s',expiresAt:2};h.turn='s';h.ready=false;h.turns.s=2;const before=JSON.stringify(h),out=E.settleFourTurn(h);
 assert.equal(JSON.stringify(h),before);assert.equal(out.state.gloom[id],undefined);assert.equal(out.state.reaps.f6,undefined);assert.ok(out.state.gloom[h.board.g7.id]);out.state.gloom[h.board.g7.id].expiresAt=99;assert.equal(JSON.stringify(h),before);
});
test('Reap persists noCapture through actual next victim turn then expires, while third-seat movement unaffected',()=>{
 let g=fixture(0,'ffa',{e5:u('s','p'),e7:u('e','n'),g7:u('w','n')});
 const play=(a)=>{g=act(g,a).state};
 const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
 play(sp('reap','f5'));play(m('e7','f5'));assert.equal(rows(g,'f5','noCapture').length,1);
 play(m('g14','h14'));play(m('a7','a8'));play(m('h1','h2'));assert.equal(g.turn,'e');
 assert.equal(rows(g,'f5','noCapture').length,1);assert.equal(has(g,m('f5','g7')),false);assert.equal(has(g,m('f5','e7')),true);
 play(m('f5','e7'));assert.equal(rows(g,'e7','noCapture').length,0);
});
