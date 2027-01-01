import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),t=(seat,moved=true)=>({...u(seat,'q',moved),logical:'twin'});
const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fix(i,mode,pieces,kits,turn='s',topology='cross'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rotate(s,i),{...p,seat:c(p.seat,i)}])),mode,turn:c(turn,i),topology,kits:Object.fromEntries(Object.entries({s:'wukong',e:'nyx',n:'mag',w:'rhino',...kits}).map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);

test('duel real Dynar protection does not name logical Twin even though represented by Q',()=>{
 for(const twin of [true,false]){
  const g=C.newGame('wukong','voruna','7k/8/5p2/8/3Q4/8/8/K7 b - - 0 1',{rapid:true});if(twin)g.fx[g.ids.d4]={twin:true};
  assert.ok(C.playSpell(g,'dynar','f6','e5'));const movable=C.normalMoves(g,'d4').some(m=>m.to==='e5');assert.equal(movable,twin);
  if(twin){assert.ok(C.playMove(g,'d4','e5'));assert.equal(g.chess.get('e5')?.color,'w');}
 }
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': genuine Voruna Dynar blocks ordinary queen but not Twin',()=>{
  for(const twin of [true,false]){
   let g=fix(i,mode,{e5:twin?t('s'):u('s','q'),g7:u('e','p')},{e:'voruna'},'e');
   g=play(g,cast('dynar','g7','f6')).state;
   g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
   assert.ok(rows(g,r('f6'),'typedGuard').length);
   const a=mv('e5','f6');
   if(twin){assert.ok(has(g,a));const out=play(g,a);assert.equal(out.state.board[r('f6')].logical,'twin');}
   else refused(g,a);
  }
 });
}
test('duel real Defy protected two rounds, exact debt only second subsequent turn',()=>{
 const g=C.newGame('wukong','volt','7k/8/4r3/8/4Q3/8/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.e4]={twin:true};
 assert.ok(C.playSpell(g,'defy','e4'));assert.ok(!C.normalMoves(g,'e6').some(a=>a.to==='e4'));assert.ok(C.playMove(g,'h8','h7'));
 assert.ok(C.normalMoves(g,'e4').some(a=>a.to==='e6'));assert.ok(C.playMove(g,'a1','a2'));assert.ok(C.playMove(g,'h7','h8'));
 assert.ok(!C.normalMoves(g,'e4').some(a=>a.to==='e6'));assert.ok(C.normalMoves(g,'e4').some(a=>a.to==='f4'));
 assert.ok(C.playMove(g,'a2','a1'));assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.normalMoves(g,'e4').some(a=>a.to==='e6'));
});
import {putStatus} from '../public/echiquier/four-status.mjs';
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': actual Defy guard expires before debt, debt exactly one personal turn with attacks intact',()=>{
  let g=fix(i,mode,{e5:t('s'),e7:u('e','r')},{e:'nyx'});
  g=play(g,cast('defy','e5')).state;refused(g,mv('e7','e5'));
  g=play(g,mv('n8','n9')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
  assert.ok(has(g,mv('e5','e7')));assert.ok(rows(g,r('e5'),'defyGuard').length);
  g=play(g,mv('h1','i1')).state;g=play(g,mv('n9','n8')).state;g=play(g,mv('g13','g14')).state;g=play(g,mv('a8','a9')).state;
  assert.equal(rows(g,r('e5'),'defyGuard').length,0);assert.ok(rows(g,r('e5'),'defyDebt').length);
  refused(g,mv('e5','e7'));assert.ok(has(g,mv('e5','f5')));
  g=play(g,mv('i1','h1')).state;g=play(g,mv('n8','n9')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a9','a8')).state;
  assert.equal(rows(g,r('e5'),'defyDebt').length,0);assert.ok(has(g,mv('e5','e7')));
 });
 test(mode+' rotation '+i+': Immortel actual Ammo action and actual capture, stable ID/moved/status; no loss nor CD',()=>{
  let g=fix(i,mode,{e5:t('s',false),e8:u('e','r'),f5:u('s','p')},{e:'cyte09',n:'ember',w:'sevagoth'},'e');
  const id=g.board[r('e5')].id,att=g.board[r('e8')].id;
  g=play(g,cast('resupply','e8')).state;
  g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a6')).state;g=play(g,mv('h1','i1')).state;
  // A persistent seeded victim status tests identity preservation independently of exact source cast durations.
  g.statusBook=putStatus(g.statusBook,g,{pieceId:id,source:seat('e'),kind:'immobile',clock:'source-start',duration:3,value:true});
  const old=structuredClone(g.statusBook[id]);const slot=g.powerSlots[seat('e')].resupply.readyAt;
  const out=play(g,mv('e8','e5'));g=out.state;const arrival=Object.keys(g.board).find(s=>g.board[s].id===id);
  assert.ok(arrival);assert.equal(g.board[arrival].logical,'twin');assert.equal(g.board[arrival].moved,false);assert.deepEqual(g.statusBook[id],old);assert.equal(g.board[r('e5')].id,att);
  assert.ok(g.wukongUsed[seat('s')]);assert.equal(g.graves[seat('s')].length,0);assert.equal(g.souls[seat('w')],0);assert.equal(g.powerSlots[seat('e')].resupply.readyAt,slot);
  assert.ok(out.events.some(e=>e.kind==='capture-saved'&&e.piece.id===id));assert.ok(!out.events.some(e=>e.kind==='capture'));assert.equal(rows(g,r('e5'),'ammo').length,0);
  assert.ok(rows(g,r('f5'),'immobile').length);
 });
 test(mode+' rotation '+i+': Immortel actual Saryn film / Rhino freeze / Excal Parade no reward of loss',()=>{
  for(const kit of ['saryn','rhino','excalibur']){
   let g=fix(i,mode,{e5:t('s'),e8:u('e','r'),f5:u('s','p')},{e:kit,n:'ember',w:'sevagoth'},'e');
   const out=play(g,mv('e8','e5'));g=out.state;assert.ok(g.wukongUsed[seat('s')]);assert.equal(g.graves[seat('s')].length,0);assert.equal(g.souls[seat('w')],0);
   assert.ok(out.events.some(e=>e.kind==='capture-saved'));assert.ok(!out.events.some(e=>e.kind==='capture'));
   if(kit==='saryn')assert.equal(g.corrosion[r('e5')].owner,seat('e'));
   if(kit==='rhino')assert.ok(rows(g,r('f5'),'immobile').length);
   if(kit==='excalibur')assert.ok(g.effects[g.board[r('e5')].id].parade[seat('s')]);
  }
 });
}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': immobilized Twin cannot Cloud but static Staff still destroys, no capture or refund',()=>{
  let g=fix(i,mode,{e5:t('s'),g7:u('e','n'),f5:u('s','q')},{e:'banshee',n:'ember',w:'sevagoth'});
  g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[r('e5')].id,source:seat('e'),kind:'immobile',clock:'source-start',duration:3,value:true});
  assert.ok(has(g,cast('staff','e5','g7')));refused(g,cast('cloud','e5','e7'));refused(g,cast('staff','f5','g7'));
  const out=play(g,cast('staff','e5','g7'));assert.equal(out.state.board[r('g7')],undefined);assert.equal(out.state.board[r('e5')].logical,'twin');assert.ok(out.events.some(e=>e.kind==='destroy'));assert.ok(!out.events.some(e=>e.kind==='capture'));assert.equal(out.state.graves[seat('e')].length,0);assert.equal(out.state.souls[seat('w')],0);
 });
 test(mode+' rotation '+i+': Cloud from real casts Frost ice then Nova portal, no chaining, no identity change',()=>{
  let g=fix(i,mode,{e5:t('s')},{e:'frost',n:'nova'},'e');
  g=play(g,cast('freeze','e7')).state;
  // Pair endpoints canonical lexical order, unaffected by rotation.
  const ends=[r('e8'),r('g8')].sort();g=play(g,sp('wormhole',...ends)).state;
  g=play(g,mv('a7','a8')).state;const id=g.board[r('e5')].id;
  const out=play(g,cast('cloud','e5','e7'));assert.equal(out.state.board[r('g8')].id,id);assert.equal(out.state.board[r('g8')].logical,'twin');
  assert.equal(out.events.filter(e=>e.kind==='ice-slide').length,1);assert.equal(out.events.filter(e=>e.kind==='wormhole-transfer').length,1);assert.ok(!out.events.some(e=>e.kind==='capture'));
 });
 test(mode+' rotation '+i+': Cloud crosses intact cluster but not static void, never captures or breaches',()=>{
  let g=fix(i,mode,{d2:t('s')},{},'s','fortified');assert.equal(E.fourCell(g,r('d3')),'obstacle');
  const hp=structuredClone(g.obstacles);const out=play(g,cast('cloud','d2','d4'));assert.equal(out.state.board[r('d4')].logical,'twin');assert.deepEqual(out.state.obstacles,hp);
  g=fix(i,mode,{d2:t('s')},{},'s','cross');assert.equal(E.fourCell(g,r('c3')),'void');refused(g,cast('cloud','d2','b4'));
 });
}
import {guardBlocksCapture} from '../public/echiquier/four-status.mjs';
test('typed guard keeps existing Shadow minor policy and does not infer a future logical substitution',()=>{
 const g=fix(0,'ffa',{e5:t('s'),g5:u('e','p')},{}),p=g.board.g5;
 g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:'e',kind:'typedGuard',clock:'source-start',duration:2,value:['p','n','b']});
 assert.ok(guardBlocksCapture(g.statusBook,g,{seat:'w',type:'n',token:'shadow'},p));assert.equal(guardBlocksCapture(g.statusBook,g,g.board.e5,p),false);
});
test('source formation 17 real identities with two twins only; exact mixed maps, explicit Island HOLD',()=>{
 assert.equal(C.startFen('wukong','wukong'),'rnbqkbnr/pppppppp/3q4/8/8/3Q4/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
 const source=C.newGame('wukong','wukong',undefined,{rapid:true});
 const sourceUnits=Object.entries(source.ids).filter(([sq])=>source.chess.get(sq)?.color==='w').map(([sq,id])=>[sq,source.chess.get(sq).type,!!source.fx[id]?.twin]).sort();let pass=0,hold=0;
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){
  const opts={topology,mode,firstSeat,kits:{[firstSeat]:'wukong'},experimentalKits:true};
  if(topology==='island_deployment'){assert.throws(()=>E.newFourGame(opts),/FORMATION_INITIAL_CAPTURE/);hold++;continue;}
  const g=E.newFourGame(opts),local=Object.values(g.board).filter(x=>x.seat===firstSeat);
  assert.deepEqual(local.map(p=>[p.id.split(':').at(-1),p.type,p.logical==='twin']).sort(),sourceUnits);
  assert.ok(E.FOUR_SEATS.every(x=>!E.fourIsCheck(g,x)));
  const move=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(move);assert.deepEqual(play(g,move),play(JSON.parse(JSON.stringify(g)),move));pass++;
 }
 assert.equal(pass,56);assert.equal(hold,8);
});
