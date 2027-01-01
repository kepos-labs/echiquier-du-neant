import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa',topology='cross')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology,experimentalKits:true,rapid:true});
const m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})}),sp=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra});
const blood=(from,to,sacrifice)=>sp('bloodletting',from,to,{sacrifice});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
const source=(w,b,fen)=>C.newGame(w,b,fen,{rapid:true});
test('source real Mirror directional, front rejected, flank/rear capture in both white and black orientations',()=>{
 for(const fen of ['7k/8/8/3r4/8/3N4/8/K7 w - - 0 1','7k/8/8/8/5r2/3N4/8/K7 w - - 0 1','7k/8/8/8/8/3N4/3r4/K7 w - - 0 1']){
  const g=source('garuda','volt',fen);assert.ok(C.playSpell(g,'mirror','d3','d4'));
  const r=g.chess.board().flat().find(p=>p?.color==='b'&&p.type==='r').square;
  assert.equal(C.normalMoves(g,r).some(a=>a.to==='d4'),r!=='d5');
 }
 const g=source('volt','garuda','7k/8/3n4/8/3R4/8/8/K7 b - - 0 1');assert.ok(C.playSpell(g,'mirror','d6','d5'));assert.ok(!C.normalMoves(g,'d4').some(a=>a.to==='d5'));
});
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`real Mirror front protection vs Voruna isolated true capture and same-seat support ${mode}/${i}`,()=>{
 for(const supporter of ['s','w']){
  const g0=E.createFourPosition({board:Object.fromEntries(Object.entries({...K,f4:u('s','n'),g7:u('e','n'),e5:u(supporter,'p')}).map(([s,p])=>[rot(s,i),{...p,seat:seat(p.seat,i)}])),kits:Object.fromEntries([['s','garuda'],['e','voruna'],['n','gyre'],['w','chroma']].map(([s,k])=>[seat(s,i),k])),turn:seat('s',i),mode,topology:'cross',experimentalKits:true,rapid:true});
  const g=play(g0,sp('mirror',rot('f4',i),rot('f5',i))).state;assert.ok(rows(g,rot('f5',i),'frontGuard').length);
  const a=m(rot('g7',i),rot('f5',i));if(supporter==='s'){refused(g,a);continue;}
  const out=play(g,a);assert.equal(out.state.board[rot('f5',i)].seat,seat('e',i));assert.equal(out.events.filter(e=>e.effect==='bloodThirst').length,1);assert.equal(out.state.powerSlots[seat('s',i)].mirror.readyAt,g.powerSlots[seat('s',i)].mirror.readyAt-1);assert.ok(!out.events.some(e=>e.effect==='cathodeRefund'));
 }
});
test('source and four-seat atomic sacrifice can parry newly exposed line only by final joint placement; cannot move onto sacrificed square',()=>{
 let g=source('garuda','volt','7k/8/8/7r/8/7P/6R1/7K w - - 0 1');assert.ok(!C.playSpell(g,'bloodletting','blood:h3:g2','g3'));assert.ok(!C.playSpell(g,'bloodletting','blood:h3:g2','h3'));assert.ok(C.playSpell(g,'bloodletting','blood:h3:g2','h2'));assert.equal(g.chess.get('h3'),undefined);assert.equal(g.chess.get('h2').type,'r');
 let h=fix({h3:u('s','p'),g2:u('s','r'),h5:u('e','r')},{s:'garuda',e:'volt',n:'styanax',w:'chroma'});const id=h.board.g2.id;assert.equal(E.fourIsCheck(h,'s'),false);
 refused(h,blood('g2','g3','h3'));refused(h,blood('g2','h3','h3'));
 const out=play(h,blood('g2','h2','h3'));assert.equal(out.state.board.h3,undefined);assert.equal(out.state.board.h2.id,id);assert.ok(!E.fourIsCheck(out.state,'s'));assert.ok(out.events.some(e=>e.kind==='destroy'&&e.sacrifice));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));
 h=fix({g12:u('s','p'),f13:u('s','r'),g10:u('e','r')},{s:'garuda',e:'volt',n:'styanax',w:'chroma'},'s','teams');assert.equal(E.fourIsCheck(h,'n'),false);refused(h,blood('f13','f12','g12'));const ally=play(h,blood('f13','g13','g12'));assert.ok(!E.fourIsCheck(ally.state,'n'));
});
test('real two-source Talons restrict both local axes and expire on distinct victim boundaries; duplicated selection stores one row',()=>{
 let g=fix({e3:u('s','r'),c5:u('w','r'),e5:u('e','n')},{s:'garuda',e:'volt',n:'chroma',w:'garuda'});
 g=play(g,sp('talons','e5')).state;assert.equal(rows(g,'e5','talons').length,1);
 g=walk(g,[m('n8','n9'),m('g14','g13'),sp('talons','e5'),m('h1','h2')]);assert.equal(rows(g,'e5','talons').length,2);
 refused(g,m('e5','d7'));refused(g,m('e5','f3'));assert.ok(has(g,m('e5','g6')));
 g=walk(g,[m('n9','n8'),m('g13','g12'),m('a7','a8'),m('h2','h1')]);assert.deepEqual(rows(g,'e5','talons').map(r=>r.source),['w']);
 assert.ok(has(g,m('e5','f3')));refused(g,m('e5','d7'));const out=play(g,m('e5','f3'));assert.equal(rows(out.state,'f3','talons').length,0);
});
test('real Gyre Coil forced backward movement of Talons-marked victim is allowed, but voluntary retreat remains forbidden',()=>{
 let g=fix({e3:u('s','r'),e6:u('e','n'),f4:u('n','r')},{s:'garuda',e:'volt',n:'gyre',w:'chroma'});
 g=play(g,sp('talons','e6')).state;g=play(g,m('n8','n9')).state;
 const out=play(g,sp('coil','e5','e6'));g=out.state;assert.equal(g.board.e5.id,'e:e6');assert.ok(rows(g,'e5','talons').length);assert.ok(!out.events.some(e=>e.kind==='refund'||e.kind==='capture'));
 g=walk(g,[m('a7','a8'),m('h1','h2')]);assert.equal(g.turn,'e');refused(g,m('e5','f3'));assert.ok(has(g,m('e5','f7')));
});
test('source true distinct Talons pair; native two hostile seats receive independent victim clocks and Banshee tax once',()=>{
 const g=source('garuda','volt','7k/8/3n1p2/8/3R1R2/8/8/K7 w - - 0 1');
 assert.ok(C.playSpell(g,'talons','d6','f6'));assert.equal(g.fx[g.ids.d6].talonsOwner,'w');assert.equal(g.fx[g.ids.f6].talonsOwner,'w');assert.ok(!C.normalMoves(g,'d6').some(a=>a.to==='e4'));assert.ok(C.normalMoves(g,'d6').some(a=>a.to==='e8'));
 let h=fix({e3:u('s','r'),h3:u('s','r'),f4:u('s','b'),e6:u('e','p'),f7:u('e','b'),h6:u('w','p'),i7:u('w','b'),g5:u('n','n')},{s:'garuda',e:'banshee',n:'volt',w:'banshee'},'s','teams');
 refused(h,sp('talons','e6','g5'));refused(h,sp('talons','e6','n8'));
 const out=play(h,sp('talons','e6','h6'));h=out.state;assert.equal(rows(h,'e6','talons').length,1);assert.equal(rows(h,'h6','talons').length,1);assert.equal(E.fourPowerStatus(out.state,'s').find(x=>x.id==='talons').wait,1);assert.equal(rows(h,'g5','talons').length,0);
 h=walk(h,[m('n8','n9'),m('g14','g13'),m('a7','a8'),m('h1','h2'),m('n9','n8')]);assert.equal(rows(h,'e6','talons').length,0);assert.ok(rows(h,'h6','talons').length);
});
