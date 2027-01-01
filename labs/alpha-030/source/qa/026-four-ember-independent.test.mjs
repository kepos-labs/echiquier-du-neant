import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}), kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const r=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,kits,pieces,turn='s',rapid=true){return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[r(s,i),{...p,seat:seat(p.seat,i)}])), mode,topology:'cross',turn:seat(turn,i),kits:Object.fromEntries(E.FOUR_SEATS.map((s,j)=>[seat(s,i),kits[j]])),experimentalKits:true,rapid});}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i), S=seat('s',i),B=seat('e',i),N=seat('n',i),W=seat('w',i),sp=(spellId,from,to=from,graveId)=>({kind:'spell',spellId,from:R(from),to:R(to),...(graveId?{graveId}:{})}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)}),bonus=s=>({kind:'bonus',bonusId:'fireball',from:R(s),to:R(s)});
 test(mode+' '+i+' actual foreign immune occupant contributes only to fire owner, residual gains independent of other Ember',()=>{
  let g=fixture(i,mode,['ember','nezha','ember','classic'],{e3:u('s','b'),f6:u('e','r')});
  g=act(g,sp('fireball','f4')).state;g=act(g,m('f6','f4')).state;g=act(g,sp('fireball','g4')).state;g=act(g,m('a7','a8')).state;
  assert.equal(g.emberState[S].flames,0);assert.equal(g.emberState[N].flames,0);
  const a=sp('immolate','e3'),out=act(g,a),h=out.state;assert.equal(h.emberState[S].flames,2);assert.equal(h.emberState[S].remainder,2);assert.equal(h.emberState[N].flames,0);
  assert.equal(out.events.filter(e=>e.resource==='flames').length,1);assert.equal(h.emberState[S].immolationId,h.board[R('e3')].id);
 });
 test(mode+' '+i+' actual hostile King capture yields exact pawn grave, revive on own fire charges before gain; identity/slots independent',()=>{
  let g=fixture(i,mode,['ember','nezha','classic','classic'],{n8:undefined,e3:u('e','k'),e2:u('s','p')},'e');
  const id=g.board[R('e2')].id;g.statusBook=putStatus(g.statusBook,g,{pieceId:id,source:B,kind:'noCapture',clock:'source-start',duration:2,value:true});
  g=act(g,m('e3','e2')).state;assert.deepEqual(g.graves[S],[{id,type:'p'}]);assert.equal(g.statusBook[id],undefined);
  g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;g.emberState[S].flames=1;
  g.fires[R('d2')]={owner:S,expiresAt:3};
  const a=sp('inferno','d2','d2',id),out=act(g,a),again=act(g,a),h=out.state;
  const fresh=h.board[R('d2')];assert.notEqual(fresh.id,id);assert.equal(fresh.moved,true);assert.equal(fresh.type,'p');assert.equal(h.statusBook[fresh.id],undefined);
  assert.equal(h.emberState[S].flames,1);assert.deepEqual(out.events.filter(e=>e.resource==='flames').map(e=>[e.before,e.after]),[[1,0],[0,1]]);
  assert.equal(h.graves[S].length,0);assert.equal(h.powerSlots[S].inferno.remaining,0);assert.equal(h.ep[S],undefined);
  h.emberState[S].flames=99;h.graves[S].push({id:'fake',type:'q'});assert.equal(g.emberState[S].flames,1);assert.equal(g.graves[S][0].id,id);assert.equal(again.state.graves[S].length,0);
 });
 test(mode+' '+i+' bonus priority genuine slot ready; charge normal after bonus, no recipient or unrelated clock mutation',()=>{
  let g=fixture(i,mode,['ember','nezha','ember','classic'],{f4:u('s','n')});g.emberState[S].flames=7;g.emberState[S].bonus=2;g.emberState[S].remainder=1;
  g.emberState[N].flames=2;g.fires[R('d5')]={owner:N,expiresAt:2};
  assert.ok(!has(g,sp('fireball','f5')));const out=act(g,bonus('f5')),h=out.state;assert.equal(h.ply,g.ply);assert.deepEqual(h.turns,g.turns);assert.equal(h.emberState[S].flames,7);assert.equal(h.emberState[S].bonus,1);assert.equal(h.powerSlots[S].fireball.remaining,3);assert.deepEqual(h.emberState[N],g.emberState[N]);assert.deepEqual(h.fires[R('d5')],g.fires[R('d5')]);
  assert.ok(!has(h,bonus('g5')));const real=act(h,sp('fireball','g5'));assert.equal(real.state.powerSlots[S].fireball.remaining,2);assert.equal(real.state.ply,g.ply+1);assert.equal(real.state.emberState[S].bonus,1);
 });
 test(mode+' '+i+' Ember and Nezha immune to foreign fire; passive partner not immune, check ray unchanged for immune',()=>{
  let g=fixture(i,mode,['ember','nezha','classic','classic'],{e4:u('s','r'),e7:u('w','k'),a7:undefined,g4:u('n','r')});
  g.fires[R('e5')]={owner:B,expiresAt:2};g.fires[R('g5')]={owner:S,expiresAt:2};assert.equal(E.fourIsCheck(g,W),true);assert.ok(has(g,m('e4','e6')));
  g.turn=N;g.ready=true;assert.ok(!has(g,m('g4','g6')));
  g=fixture(i,mode,['ember','nezha','classic','classic'],{e4:u('e','r'),e7:u('s','k'),h1:undefined},'e');
  g.fires[R('e5')]={owner:S,expiresAt:2};assert.equal(E.fourIsCheck(g,S),true);assert.ok(has(g,m('e4','e6')));
 });
 test(mode+' '+i+' Immolation masks latent restriction and capture protection independently; replacement restores prior nonexpired effect',()=>{
  let g=fixture(i,mode,['ember','nyx','classic','classic'],{e4:u('s','r'),f4:u('s','p'),e7:u('e','n')});
  const id=g.board[R('e4')].id,put=(kind,value=true)=>{g.statusBook=putStatus(g.statusBook,g,{pieceId:id,source:B,kind,clock:'source-start',duration:5,value});};
  put('noCapture');put('immobile');put('rangeCap',1);
  g=act(g,sp('immolate','e4')).state;g=act(g,m('n8','n9')).state;g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;
  assert.ok(has(g,m('e4','e7')));assert.equal(rows(g,R('e4'),'immobile').length,1);
  g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[R('e7')].id,source:B,kind:'absoluteGuard',clock:'source-start',duration:5,value:true});
  assert.ok(!has(g,m('e4','e7')));
  g=act(g,sp('immolate','f4')).state;
  assert.ok(!has(g,sp('mindcontrol','f4','f5')));g=act(g,m('n9','n8')).state;g=act(g,m('h14','g14')).state;g=act(g,m('a8','a7')).state;
  assert.ok(!has(g,m('e4','e5')));assert.equal(rows(g,R('e4'),'noCapture').length,1);
 });
}
test('source Ember Inferno allows accessible fire but rejects ice even when empty (future Frost integration oracle)',()=>{
 const g=C.newGame('ember','frost','7k/8/8/8/8/8/8/K7 w - - 0 1',{rapid:true});g.grave.w=[{id:'p-test',type:'p',color:'w'}];g.flames.w=1;
 g.terrain.e2={kind:'ice',owner:'b',until:10};g.terrain.f2={kind:'fire',owner:'b',until:10};
 assert.ok(!C.spellActions(g,'inferno','grave:p-test').some(x=>x.to==='e2'));assert.ok(C.spellActions(g,'inferno','grave:p-test').some(x=>x.to==='f2'));assert.ok(C.playSpell(g,'inferno','grave:p-test','f2'));assert.equal(g.chess.get('f2').type,'p');
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i),S=seat('s',i),B=seat('e',i),sp=(spellId,from,to=from,graveId)=>({kind:'spell',spellId,from:R(from),to:R(to),...(graveId?{graveId}:{})}),bonus=s=>({kind:'bonus',bonusId:'fireball',from:R(s),to:R(s)});
 test(mode+' '+i+' Inferno genuinely parries check and no fake remote spawn; bonus also parries before T2 without consuming slot',()=>{
  let g=fixture(i,mode,['ember','classic','classic','classic'],{h4:u('e','r')});g.graves[S]=[{id:'test-pawn',type:'p'}];g.emberState[S].flames=1;
  assert.equal(E.fourIsCheck(g,S),true);assert.ok(!has(g,sp('inferno','e2','e2','test-pawn')));assert.ok(has(g,sp('inferno','h2','h2','test-pawn')));
  const out=act(g,sp('inferno','h2','h2','test-pawn'));assert.equal(E.fourIsCheck(out.state,S),false);assert.equal(out.state.board[R('h2')].seat,S);assert.equal(out.state.graves[S].length,0);
  g=fixture(i,mode,['ember','classic','classic','classic'],{h4:u('e','r')},'s',false);g.emberState[S].bonus=1;
  assert.equal(E.fourPowerStatus(g,S).find(x=>x.id==='fireball').wait,1);assert.ok(!has(g,bonus('e5')));assert.ok(has(g,bonus('h3')));
  const bonusOut=act(g,bonus('h3'));assert.equal(bonusOut.state.powerSlots[S].fireball.remaining,3);assert.equal(bonusOut.state.powerSlots[S].fireball.readyAt,1);assert.equal(bonusOut.state.ply,g.ply);assert.equal(bonusOut.state.turn,S);
 });
}
test('real forced pass after last bonus, exactly one personal gain and no duplicate bonus tick',()=>{
 const board={h1:u('s','k'),h3:u('e','k'),g4:u('e','r'),i4:u('e','r'),f4:u('e','r'),f5:u('s','p')};
 let g=E.createFourPosition({board,active:['s','e'],topology:'ring',turn:'s',kits:{s:'ember'},experimentalKits:true,rapid:true});
 for(const slot of Object.values(g.powerSlots.s))slot.remaining=0;g.emberState.s.immolationId=g.board.f5.id;g.emberState.s.bonus=1;g.emberState.s.flames=3;
 const legal=E.fourLegalActions(g);assert.ok(legal.length>0&&legal.every(a=>a.kind==='bonus'));
 const a={kind:'bonus',bonusId:'fireball',from:'d4',to:'d4'},out=act(g,a);assert.equal(out.state.ply,g.ply+1);assert.equal(out.state.turn,'e');assert.equal(out.state.emberState.s.flames,4);assert.equal(out.state.emberState.s.bonus,0);
 assert.equal(out.events.filter(e=>e.kind==='pass').length,1);assert.equal(out.events.filter(e=>e.resource==='flames').length,1);assert.ok(out.events.findIndex(e=>e.kind==='bonus')<out.events.findIndex(e=>e.kind==='pass'));
});
test('source future Saryn merge: Inferno cannot revive pawn onto hostile corrosion, nonpawn permitted',()=>{
 const g=C.newGame('ember','saryn','7k/8/8/8/8/8/8/K7 w - - 0 1',{rapid:true});g.grave.w=[{id:'p-test',type:'p',color:'w'},{id:'r-test',type:'r',color:'w'}];g.flames.w=5;g.corrosion.e2={owner:'b',until:10};
 assert.ok(!C.spellActions(g,'inferno','grave:p-test').some(x=>x.to==='e2'));assert.ok(C.spellActions(g,'inferno','grave:r-test').some(x=>x.to==='e2'));
});
test('source Immolation masks Gloom dynamic range but not Ash pawn advance restriction',()=>{
 let g=C.newGame('ember','sevagoth','7k/8/8/4n3/3R4/8/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.e5]={gloom:10,gloomOwner:'b'};
 assert.ok(!C.normalMoves(g,'d4').some(x=>x.to==='d7'));assert.ok(C.playSpell(g,'immolate','d4'));assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.normalMoves(g,'d4').some(x=>x.to==='d7'));
 g=C.newGame('ember','ash','7k/8/8/8/8/8/4P3/K7 w - - 0 1',{rapid:true});const id=g.ids.e2;g.fx[id]={noAdvanceUntil:5};assert.ok(C.playSpell(g,'immolate','e2'));assert.ok(C.playMove(g,'h8','h7'));assert.ok(!C.normalMoves(g,'e2').some(x=>['e3','e4'].includes(x.to)));assert.equal(g.fx[id].noAdvanceUntil,5);
});
test('source future Sevagoth merge: true Inferno revival on hostile Reap triggers next-personal-turn denial',()=>{
 const g=C.newGame('ember','sevagoth','7k/8/8/8/8/8/8/K7 w - - 0 1',{rapid:true});g.grave.w=[{id:'p-test',type:'p',color:'w'}];g.flames.w=1;g.terrain.e2={kind:'reap',owner:'b',until:10};
 assert.ok(C.playSpell(g,'inferno','grave:p-test','e2'));assert.equal(g.terrain.e2,undefined);assert.equal(g.fx['p-test'].silence,2);assert.equal(g.fx['p-test'].hasMoved,true);
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>r(s,i),S=seat('s',i),B=seat('e',i),sp=(spellId,from,to=from,graveId)=>({kind:'spell',spellId,from:R(from),to:R(to),...(graveId?{graveId}:{})}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)});
 test(mode+' '+i+' second real capture of resurrected piece adds fresh ID once, never old duplicate',()=>{
  let g=fixture(i,mode,['ember','classic','classic','classic'],{e5:u('s','n'),e7:u('e','r')},'e');
  const old=g.board[R('e5')].id;
  g=act(g,m('e7','e5')).state;assert.deepEqual(g.graves[S],[{id:old,type:'n'}]);
  g=act(g,m('g14','h14')).state;g=act(g,m('a7','a8')).state;g.emberState[S].flames=2;
  g=act(g,sp('inferno','e2','e2',old)).state;const fresh=g.board[R('e2')].id;assert.notEqual(fresh,old);assert.equal(g.graves[S].length,0);
  const out=act(g,m('e5','e2'));assert.equal(out.state.board[R('e2')].seat,B);assert.deepEqual(out.state.graves[S],[{id:fresh,type:'n'}]);assert.equal(out.events.filter(e=>e.kind==='capture').length,1);
  assert.ok(!out.state.graves[S].some(e=>e.id===old));
 });
}
