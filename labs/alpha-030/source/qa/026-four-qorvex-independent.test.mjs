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
 const R=s=>rotate(s,i),S=seat('s',i),B=seat('e',i),N=seat('n',i),W=seat('w',i),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from:R(from),to:R(to)}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)}),beam=(from,dir,to=dir)=>({...sp('crucible',from,to),direction:R(dir)});
 test(mode+' '+i+' genuine Rhino shield bypass by third-seat remote Blade on shared Radiation, not absolute/noCapture',()=>{
  let g=fix(i,mode,{n8:undefined,n9:u('e','k'),f4:u('s','r'),g6:u('e','n'),g8:u('n','r')},{s:'qorvex',e:'rhino',n:'excalibur',w:'hildryn'});
  g=play(g,sp('chyrinka','f6')).state;g=play(g,sp('ironskin','g6')).state;assert.ok(rows(g,R('g6'),'radiation').length);assert.ok(rows(g,R('g6'),'absorb').length);
  const a=sp('blade','g8','g6'),absolute=structuredClone(g),silent=structuredClone(g);
  absolute.statusBook=putStatus(absolute.statusBook,absolute,{pieceId:absolute.board[R('g6')].id,source:B,kind:'absoluteGuard',clock:'source-start',duration:2,value:true});refused(absolute,a);
  silent.statusBook=putStatus(silent.statusBook,silent,{pieceId:silent.board[R('g8')].id,source:W,kind:'noCapture',clock:'victim-end',duration:1,value:true});refused(silent,a);
  const out=play(g,a);assert.equal(out.state.board[R('g6')],undefined);assert.equal(out.state.board[R('g8')].seat,N);assert.equal(out.events.filter(e=>e.kind==='capture').length,1);assert.ok(out.state.pillars.some(p=>p.square===R('f6')));
 });
 test(mode+' '+i+' lateral confinement priority north local, then alternate hostile instead of partner',()=>{
  const g=fix(i,mode,{f6:u('s','r'),e7:u('e','n'),e5:u('w','p'),d7:u('n','n'),d5:u('w','n')},{s:'qorvex',e:'mag',n:'nyx',w:'rhino'});
  const out=play(g,sp('containment','f6','e6'));assert.equal(out.state.board[R('e6')].id,g.board[R('e7')].id);
  assert.equal(out.state.board[R('d6')].id,g.board[R(mode==='ffa'?'d7':'d5')].id);assert.ok(!out.events.some(e=>['capture','destroy'].includes(e.kind)));assert.ok(rows(out.state,R('e6'),'radiation').length);
 });
 test(mode+' '+i+' inactive opaque Pillar blocks ordinary movement but cannot resonate even with foreign irradiated pawn',()=>{
  let g=fix(i,mode,{h1:undefined,f4:u('s','k'),g6:u('s','r'),f8:u('e','r'),e6:u('e','p')},{s:'qorvex',e:'rhino',n:'mag',w:'qorvex'});
  g=play(g,sp('chyrinka','f6')).state;g.pillars[0].expiresAt=1;
  for(const a of [m('n8','n9'),m('g14','h14'),m('a7','a6')])g=play(g,a).state;
  assert.equal(g.pillars[0].expired,true);assert.equal(E.fourCell(g,R('f6')),'pillar');assert.equal(E.fourIsCheck(g,S),false);refused(g,m('g6','e6'));
  g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[R('e6')].id,source:W,kind:'radiation',clock:'source-start',duration:2,value:true});
  refused(g,beam('g6','f6','e6'));const out=play(g,beam('g6','f6'));assert.equal(out.state.board[R('e6')].seat,B);assert.ok(rows(out.state,R('e6'),'immobile').length);assert.ok(!out.events.some(e=>e.kind==='destroy'));
 });
 test(mode+' '+i+' containment chooses first by terrain/force, then final corrosion veto never retargets',()=>{
  let g=fix(i,mode,{f4:u('s','r'),e5:u('e','p'),g5:u('w','n')},{s:'qorvex',e:'volt',n:'saryn',w:'rhino'});
  const a=sp('containment','f4','f5');g.corrosion[R('f5')]={owner:N,expiresAt:2};refused(g,a);
  const forcedBlocked=structuredClone(g);forcedBlocked.statusBook=putStatus(forcedBlocked.statusBook,forcedBlocked,{pieceId:forcedBlocked.board[R('e5')].id,source:B,kind:'forceImmune',clock:'source-start',duration:2,value:true});
  const fallback=play(forcedBlocked,a);assert.equal(fallback.state.board[R('f5')].id,g.board[R('g5')].id);assert.equal(fallback.state.board[R('e5')].id,g.board[R('e5')].id);
  const missing=structuredClone(g);delete missing.board[R('e5')];assert.equal(play(missing,a).state.board[R('f5')].id,g.board[R('g5')].id);
  const opaque=structuredClone(g);opaque.pillars.push({owner:S,square:R('f5'),expiresAt:3});refused(opaque,a);
  const clear=structuredClone(g);delete clear.corrosion[R('f5')];assert.equal(play(clear,a).state.board[R('f5')].id,g.board[R('e5')].id);
 });
 test(mode+' '+i+' real own moving victim refreshes Radiation only on true arrival, source clocks stay independent',()=>{
  let g=fix(i,mode,{f4:u('s','r'),g6:u('e','n'),j5:u('n','r')},{s:'qorvex',e:'volt',n:'qorvex',w:'mag'});
  g=play(g,sp('chyrinka','f6')).state;g=play(g,m('g6','h4')).state;g=play(g,sp('chyrinka','h5')).state;g=play(g,m('a7','a8')).state;
  assert.ok(rows(g,R('h4'),'radiation').some(r=>r.source===N));
  g=play(g,m('h1','h2')).state;const id=g.board[R('h4')].id;g=play(g,m('h4','g6')).state;
  assert.equal(g.board[R('g6')].id,id);assert.ok(rows(g,R('g6'),'radiation').some(r=>r.source===S&&r.until===g.turns[S]+2));assert.ok(rows(g,R('g6'),'radiation').some(r=>r.source===N));
 });
}
test('source true Chyrinka radiates, actual Rhino iron skin is bypassed and absolute / attacker sedation remains',()=>{
 let g=C.newGame('qorvex','rhino','7k/8/4n3/8/4R3/8/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'chyrinka','d6'));assert.ok(C.playSpell(g,'ironskin','e6'));assert.ok(g.fx[g.ids.e6].radiationUntil>g.ply);assert.ok(g.fx[g.ids.e6].shield);
 const target=g.ids.e6,attacker=g.ids.e4,old=g.fx[target];g.fx[target]={...old,defy:g.ply+2};assert.ok(!C.normalMoves(g,'e4').some(m=>m.to==='e6'));g.fx[target]=old;g.fx[attacker]={silence:g.turns.w+2};assert.ok(!C.normalMoves(g,'e4').some(m=>m.to==='e6'));delete g.fx[attacker];assert.ok(C.playMove(g,'e4','e6'));assert.equal(g.chess.get('e6').color,'w');
});
test('source real Crucible explicit direction destroys resonant irradiated pawn without cemetery gain',()=>{
 const g=C.newGame('qorvex','mag','7k/8/4p3/8/3R4/8/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'chyrinka','d6'));assert.ok(C.playMove(g,'h8','h7'));const variants=C.spellActions(g,'crucible','creuset:d4:d5');assert.deepEqual(variants.map(a=>a.to),['e6']);assert.ok(C.playSpell(g,'crucible','creuset:d4:d5','e6'));assert.equal(g.chess.get('e6'),undefined);assert.equal(g.grave.b.length,0);
});
test('source Containment picks prior flank, terminal corrosion refuses direction; documented native fallback is a divergence',()=>{
 const g=C.newGame('qorvex','mag','7k/8/8/8/2p1n3/3R4/8/K7 w - - 0 1',{rapid:true});assert.ok(C.spellActions(g,'containment','d3').some(a=>a.to==='d4'));g.corrosion.d4={owner:'w',until:10};assert.ok(!C.spellActions(g,'containment','d3').some(a=>a.to==='d4'));
});

test('source Containment with physical ice slip: hostile nominal corrosion allowed, final corrosion veto; force immunity genuine alternate',()=>{
 for(const tile of ['d4','e4']){
  const g=C.newGame('qorvex','mag','7k/8/8/8/2p5/3R4/8/K7 w - - 0 1',{rapid:true});g.terrain.d4={kind:'ice',owner:'w',until:10};g.corrosion[tile]={owner:'w',until:10};
  const action=C.spellActions(g,'containment','d3').find(a=>a.to==='d4');if(tile==='d4'){assert.ok(action);assert.equal(action.ids.e4,'b:c4');}else assert.equal(action,undefined);
 }
 const g=C.newGame('qorvex','trinity','8/8/8/8/1kp1n3/3R4/8/K7 w - - 0 1',{rapid:true});const action=C.spellActions(g,'containment','d3').find(a=>a.to==='d4');assert.ok(action);assert.deepEqual(action.transfers.map(({from,to})=>[from,to]),[['e4','d4']]);
});
