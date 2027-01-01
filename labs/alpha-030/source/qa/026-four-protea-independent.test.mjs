import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fix(i,mode,pieces,kits,turn='s',topology='cross'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rotate(s,i),{...p,seat:seat(p.seat,i)}])),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),turn:seat(turn,i),mode,topology,experimentalKits:true,rapid:true});}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>rotate(s,i),S=seat('s',i),B=seat('e',i),N=seat('n',i),W=seat('w',i),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from:R(from),to:R(to)}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)}),recall=(from,to)=>({kind:'bonus',bonusId:'anchorRecall',from:R(from),to:R(to)}),walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
 test(mode+' '+i+' true residual turret still opaque but must stop firing at actual owner-start, preceding interval still active',()=>{
  let g=fix(i,mode,{h4:u('e','r'),g3:u('s','n'),f3:u('w','p')},{s:'protea',e:'nyx',n:'mag',w:'rhino'});
  assert.ok(E.fourIsCheck(g,S));g=walk(g,[sp('artillery','g3','h3'),m('n8','n9'),m('g14','f14'),m('a7','a8'),m('g3','f5'),m('n9','n8'),m('f14','g14')]);
  assert.equal(g.turns[S],2);assert.equal(g.board[R('h3')].token,'turret');
  const before=play(g,m('f3','g3'));assert.equal(before.state.board[R('g3')],undefined);assert.equal(before.state.board[R('h3')],undefined);assert.ok(before.events.some(e=>e.kind==='turret-fired'));
  const boundary=play(g,m('a8','a9'));g=boundary.state;assert.equal(g.turn,S);assert.equal(g.board[R('h3')].token,'turret');assert.ok(boundary.events.some(e=>e.kind==='turret-expiry-deferred'));
  g=walk(g,[m('f5','d4'),m('n8','n9'),m('g14','f14')]);const after=play(g,m('f3','g3'));
  assert.equal(after.state.board[R('g3')].seat,W);assert.equal(after.state.board[R('h3')].token,'turret');assert.equal(after.state.board[R('h3')].expired,true);assert.ok(!after.events.some(e=>e.kind==='turret-fired'));assert.equal(E.fourIsCheck(after.state,S),false);
  g=walk(after.state,[m('h1','g1'),m('n9','n8'),m('f14','g14'),m('a9','a8')]);assert.equal(g.board[R('h3')],undefined);
 });
 test(mode+' '+i+' real own Recall into hostile turret line is free: no destruction, no tick, no restore',()=>{
  let g=fix(i,mode,{e2:u('s','p'),f5:u('e','n')},{s:'protea',e:'protea',n:'mag',w:'rhino'});
  g=walk(g,[sp('anchor','e2'),m('n8','n9'),m('g14','h14'),m('a7','a8'),m('e2','e3'),sp('artillery','f5','e4'),m('h14','g14'),m('a8','a9')]);
  const id=g.board[R('e3')].id,ply=g.ply,out=play(g,recall('e3','e2'));assert.equal(out.state.board[R('e2')].id,id);assert.equal(out.state.board[R('e4')].token,'turret');assert.equal(out.state.ply,ply);assert.ok(!out.events.some(e=>e.kind==='turret-fired'));
 });
 test(mode+' '+i+' actual Fan noStop precedes actual artillery: no laundering illegal pawn arrival by destruction',()=>{
  let g=fix(i,mode,{e5:u('s','n'),g7:u('e','p')},{s:'protea',e:'volt',n:'mag',w:'rhino'});
  g=walk(g,[sp('fan','f7','f8'),m('n8','n9'),m('g14','h14'),m('a7','a8'),sp('artillery','e5','f5')]);const a=m('g7','f7');refused(g,a);assert.equal(g.board[R('g7')].seat,B);assert.equal(g.board[R('f5')].token,'turret');
  const control=structuredClone(g);delete control.noStops[R('f7')];const legal=play(control,a);assert.equal(legal.state.board[R('f7')],undefined);assert.equal(legal.state.board[R('f5')],undefined);assert.ok(legal.events.some(e=>e.kind==='turret-fired'));
 });
 test(mode+' '+i+' real Inferno grave consumed once, revived new ID destroyed by turret with no capture/refund',()=>{
  let g=fix(i,mode,{l5:u('s','r'),l6:u('e','p'),m4:u('s','n'),f4:u('e','n')},{s:'protea',e:'ember',n:'mag',w:'rhino'});
  const old=g.board[R('l6')].id;g=walk(g,[m('l5','l6'),sp('immolate','f4'),m('g14','h14'),m('a7','a8'),sp('artillery','m4','m5')]);assert.deepEqual(g.graves[B],[{id:old,type:'p'}]);assert.equal(g.emberState[B].flames,1);
  const a={...sp('inferno','m6'),graveId:old};const out=play(g,a),revived=out.events.find(e=>e.kind==='revive'),destroyed=out.events.find(e=>e.kind==='destroy');assert.ok(revived&&destroyed);assert.notEqual(revived.piece.id,old);assert.equal(destroyed.piece.id,revived.piece.id);assert.equal(out.state.board[R('m6')],undefined);assert.equal(out.state.board[R('m5')],undefined);assert.equal(out.state.graves[B].length,0);assert.equal(out.state.emberState[B].flames,1); // +1 surviving immolated piece, not refund
  assert.ok(!out.events.some(e=>e.kind==='capture'));
 });
 test(mode+' '+i+' Recall genuine anchored identity remains after hostile Fan reserves destination and refuses without tick',()=>{
  let g=fix(i,mode,{e5:u('s','n')},{s:'protea',e:'protea',n:'mag',w:'rhino'});
  g=walk(g,[sp('anchor','e5'),m('n8','n9'),m('g14','h14'),m('a7','a8'),m('e5','f7'),sp('fan','e5','e6'),m('h14','g14'),m('a8','a9')]);
  const id=g.board[R('f7')].id;refused(g,recall('f7','e5'));assert.equal(g.proteaState[S].anchor.pieceId,id);
  const clear=structuredClone(g);delete clear.noStops[R('e5')];clear.statusBook=putStatus(clear.statusBook,clear,{pieceId:id,source:B,kind:'aegisLock',clock:'source-start',duration:2,value:true});
  const out=play(clear,recall('f7','e5'));assert.equal(out.state.board[R('e5')].id,id);assert.ok(rows(out.state,R('e5'),'aegisLock').length);assert.equal(out.state.ply,g.ply);assert.equal(out.state.proteaState[S].anchor,null);
 });
 test(mode+' '+i+' two actual sources one pawn arrival: local-rank priority fires one turret only, other survives',()=>{
  let g=fix(i,mode,{e5:u('s','n'),h8:u('n','n'),h6:u('e','p')},{s:'protea',e:'volt',n:'protea',w:'rhino'});
  g=walk(g,[sp('artillery','e5','f6'),m('n8','n9'),sp('artillery','h8','g7'),m('a7','a8'),m('h1','h2')]);
  const out=play(g,m('h6','g6'));assert.equal(out.state.board[R('g6')],undefined);assert.equal(out.state.board[R('f6')],undefined);assert.equal(out.state.board[R('g7')].token,'turret');assert.equal(out.events.filter(e=>e.kind==='turret-fired').length,1);assert.equal(out.events.find(e=>e.kind==='turret-fired').seat,S);
 });
 test(mode+' '+i+' genuine cadence: third paid cast arms, major is paid and preserves ready, next free stock/CD only',()=>{
  let g=fix(i,mode,{e5:u('s','n')},{s:'protea',e:'nyx',n:'mag',w:'rhino'});
  const round=(g,a,odd)=>{g=play(g,a).state;g=walk(g,[m(odd?'n8':'n9',odd?'n9':'n8'),m(odd?'g14':'h14',odd?'h14':'g14'),m(odd?'a7':'a8',odd?'a8':'a7')]);return g;};
  g=round(g,sp('fan','f6','g6'),true);g=round(g,sp('artillery','e5','f5'),false);g=round(g,m('h1','h2'),true);g=round(g,m('h2','h1'),false);
  g=round(g,sp('fan','f6','g6'),true);assert.equal(g.proteaState[S].cadenceReady,true);assert.equal(g.proteaState[S].cadenceCount,0);
  g=round(g,sp('anchor','e5'),false);assert.equal(g.powerSlots[S].anchor.remaining,0);assert.equal(g.proteaState[S].cadenceReady,true);assert.equal(g.proteaState[S].cadenceCount,1);
  const old=g.powerSlots[S].artillery.remaining,turn=g.turns[S],ply=g.ply,out=play(g,sp('artillery','e5','f5'));assert.equal(out.state.powerSlots[S].artillery.remaining,old);assert.equal(out.state.powerSlots[S].artillery.readyAt,turn+5);assert.equal(out.state.ply,ply+1);assert.equal(out.state.proteaState[S].cadenceReady,false);assert.equal(out.state.proteaState[S].cadenceCount,1);
 });
 test(mode+' '+i+' noStop rejects real final arrival before turret, Frost extra slide to tile canceled but corrosion final still veto',()=>{
  let g=fix(i,mode,{g5:u('e','p'),e4:u('s','n')},{s:'protea',e:'volt',n:'saryn',w:'frost'},'s');
  g=walk(g,[sp('fan','e5','e6'),m('n8','n9'),m('g14','h14'),sp('freeze','f5'),m('h1','h2')]);
  let out=play(g,m('g5','f5'));assert.equal(out.state.board[R('f5')].seat,B);assert.equal(out.state.board[R('e5')],undefined);assert.ok(!out.events.some(e=>e.kind==='ice-slide'));
  const blocked=structuredClone(g);blocked.corrosion[R('f5')]={owner:N,expiresAt:3};refused(blocked,m('g5','f5'));
 });
}
test('source true Recall bonus into enemy artillery line does not trigger it',()=>{
 let g=C.newGame('protea','protea','7k/8/8/5n2/8/8/4P3/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'anchor','e2'));assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.playMove(g,'e2','e3'));assert.ok(C.playSpell(g,'artillery','f5','e4'));const ply=g.ply;assert.ok(C.playSpell(g,'anchorRecall','e3','e2'));assert.equal(g.chess.get('e2').type,'p');assert.equal(g.fx[g.ids.e4].token,'turret');assert.equal(g.ply,ply);
});

test('duel genuine cadence paid third arms, major preserves, free artillery exact stock and own CD',()=>{
 const g=C.newGame('protea','mag','7k/8/8/8/4N3/8/8/K7 w - - 0 1',{rapid:true});let odd=true;function round(fn){assert.ok(fn());assert.ok(C.playMove(g,odd?'h8':'h7',odd?'h7':'h8'));odd=!odd;}
 round(()=>C.playSpell(g,'fan','f6','g6'));round(()=>C.playSpell(g,'artillery','e4','f4'));round(()=>C.playMove(g,'a1','a2'));round(()=>C.playMove(g,'a2','a1'));round(()=>C.playSpell(g,'fan','f6','g6'));assert.equal(g.team.w.cadenceReady,true);assert.equal(g.team.w.cadenceCount,0);
 round(()=>C.playSpell(g,'anchor','e4'));assert.equal(g.team.w.cadenceReady,true);assert.equal(g.team.w.cadenceCount,1);const stock=g.slots.w.artillery.remaining;assert.ok(C.playSpell(g,'artillery','e4','f4'));assert.equal(g.slots.w.artillery.remaining,stock);assert.equal(g.slots.w.artillery.readyAt,11);assert.equal(g.team.w.cadenceReady,false);assert.equal(g.team.w.cadenceCount,1);
});
test('source Fan noStop cancels extra slip and not ordinary ray traversal',()=>{
 const g=C.newGame('mag','protea','7k/8/8/8/4R3/8/8/K7 w - - 0 1',{rapid:true});g.terrain.e5={kind:'ice',owner:'b',until:10};g.terrain.e6={kind:'noStop',owner:'b',until:10};const legal=C.normalMoves(g,'e4');assert.ok(legal.some(a=>a.to==='e7'));assert.ok(!legal.some(a=>a.to==='e6'));assert.ok(C.playMove(g,'e4','e5'));assert.equal(g.chess.get('e5').type,'r');assert.equal(g.chess.get('e6'),undefined);
});
test('source anchor Recall retains hard Aegis lock and targeted Nyx reduction/noAdvance, clears ordinary freeze',()=>{
 const g=C.newGame('protea','nyx','7k/8/8/8/4R3/8/8/K7 w - - 0 1',{rapid:true});const id=g.ids.e4;g.fx[id]={anchor:'d4',anchorUntil:4,aegisUntil:9,defy:9,noAdvanceUntil:9,nyxRange:9,slow:9,silence:9};g.frozen[id]={color:'w',until:9};assert.ok(C.playSpell(g,'anchorRecall','e4','d4'));assert.equal(g.ids.d4,id);for(const field of ['aegisUntil','defy','noAdvanceUntil','nyxRange'])assert.equal(g.fx[id][field],9);assert.equal(g.fx[id].slow,undefined);assert.equal(g.fx[id].silence,undefined);assert.equal(g.frozen[id],undefined);assert.ok(C.stunnedAt(g,'d4'));
});
