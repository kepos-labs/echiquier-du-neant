import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fix(i,mode,pieces,kits,turn='s',topology='cross',rapid=true){return E.createFourPosition({board:Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rotate(s,i),{...p,seat:seat(p.seat,i)}])),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),turn:seat(turn,i),mode,topology,experimentalKits:true,rapid});}
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const R=s=>rotate(s,i),S=seat('s',i),B=seat('e',i),N=seat('n',i),W=seat('w',i),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from:R(from),to:R(to)}),m=(from,to)=>({kind:'move',from:R(from),to:R(to)}),walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
 test(mode+' '+i+' genuine Rhino bounce counts paid normal action for Sync but retains exact occupants and no reward',()=>{
  let g=fix(i,mode,{f4:u('s','r'),f6:u('e','n')},{s:'temple',e:'rhino',n:'mag',w:'frost'},'e');
  g=walk(g,[sp('ironskin','f6'),m('g14','h14'),m('a7','a8')]);
  const out=play(g,m('f4','f6'));assert.equal(out.state.board[R('f4')].seat,S);assert.equal(out.state.board[R('f6')].seat,B);assert.equal(out.state.templeState[S].lastActionWasMove,true);assert.ok(!out.events.some(e=>e.kind==='capture'));
  g=walk(out.state,[m('n8','n9'),m('h14','g14'),m('a8','a9')]);const ripper=play(g,sp('ripper','f4'));assert.equal(ripper.state.templeState[S].lizzie,1);assert.ok(rows(ripper.state,R('f4'),'absoluteGuard').length);assert.equal(ripper.state.templeState[S].lastActionWasMove,false);
 });
 test(mode+' '+i+' actual Solo line of effect crosses real Gara glass without opening ray or overwriting terrain',()=>{
  let g=fix(i,mode,{f4:u('s','r'),g5:u('e','n'),f6:u('e','p')},{s:'temple',e:'gara',n:'mag',w:'rhino'},'e');
  g=walk(g,[sp('vitrify','f5','g4'),m('g14','h14'),m('a7','a8')]);assert.equal(E.fourCell(g,R('f5')),'glass');refused(g,m('f4','f6'));
  const out=play(g,sp('templeSolo','f4','f5'));assert.equal(E.fourCell(out.state,R('f5')),'glass');assert.equal(out.state.fires[R('f5')],undefined);assert.ok(out.state.fires[R('f7')]);assert.ok(rows(out.state,R('f6'),'immobile').length);
 });
 test(mode+' '+i+' true Ripper Sync retains hard lock and resources, clears genuine spores and seeded status matrix',()=>{
  let g=fix(i,mode,{f5:u('s','n'),g6:u('e','n')},{s:'temple',e:'saryn',n:'rhino',w:'ash'},'s');
  g=walk(g,[m('h1','h2'),sp('spores','f5'),m('g14','h14'),m('a7','a8')]);const id=g.board[R('f5')].id;
  for(const kind of ['aegisLock','thornReady','absoluteGuard','ammo','fury','forceImmune','ashThreat','noAdvance','sonar','cyteMark','noCapture','immobile'])g.statusBook=putStatus(g.statusBook,g,{pieceId:id,source:W,kind,clock:'source-start',duration:3,value:true});
  assert.ok(g.spores[id]);const out=play(g,sp('ripper','f5'));assert.equal(out.state.spores[id],undefined);
  const kinds=out.state.statusBook[id].map(x=>x.kind);for(const keep of ['aegisLock','thornReady','absoluteGuard','ammo','fury','forceImmune'])assert.ok(kinds.includes(keep),keep);for(const clear of ['ashThreat','noAdvance','sonar','cyteMark','noCapture','immobile'])assert.ok(!kinds.includes(clear),clear);
 });
 test(mode+' '+i+' third-seat actual force/bonus preserves prior Temple Sync, and foreign zipline is not usable',()=>{
  let g=fix(i,mode,{f5:u('s','p'),e6:u('w','n')},{s:'temple',e:'nyx',n:'ivara',w:'ember'});
  g=walk(g,[m('h1','h2'),sp('mindcontrol','f5','f6'),sp('zipline','g5','g7')]);
  assert.equal(g.templeState[S].lastActionWasMove,true);g.emberState[W].bonus=1;
  const bonus={kind:'bonus',bonusId:'fireball',from:R('e5'),to:R('e5')};g=play(g,bonus).state;assert.equal(g.templeState[S].lastActionWasMove,true);
  g=play(g,m('a7','a8')).state;assert.equal(g.turn,S);assert.equal(g.templeState[S].lastActionWasMove,true);
  g.ziplinePairs=[{owner:N,a:R('f6'),b:R('f8'),expiresAt:3}];refused(g,{kind:'zipline',from:R('f6'),to:R('f8')});
  // Synthetic future own relay is not obtainable by Temple today; exercise generic Sync consumer only.
  g.ziplinePairs[0].owner=S;const z=play(g,{kind:'zipline',from:R('f6'),to:R('f8')});assert.equal(z.state.templeState[S].lastActionWasMove,true);
 });
 test(mode+' '+i+' Sync second fire may be absent only when no admissible alternative; exact one charge and gain',()=>{
  let g=fix(i,mode,{f5:u('s','n')},{s:'temple',e:'mag',n:'volt',w:'excalibur'});const center=R('f6');
  for(const f of 'defgh')for(let y=4;y<=8;y++){const s=R(f+y);if(s!==center&&!g.board[s]&&E.fourCell(g,s)==='empty')g.board[s]={id:'statue:'+s,seat:null,type:'n',moved:true};}
  g.templeState[S].lastActionWasMove=true;const a=sp('pyrotechnics','f6');assert.ok(has(g,a));const out=play(g,a);assert.equal(Object.values(out.state.fires).filter(f=>f.owner===S).length,1);assert.equal(out.state.templeState[S].lizzie,1);assert.equal(out.state.powerSlots[S].pyrotechnics.remaining,2);
 });
 test(mode+' '+i+' unboosted Solo T13 no earlier without Lizzie; genuine all-quiet turns exact',()=>{
  let g=fix(i,mode,{f4:u('s','n')},{s:'temple',e:'mag',n:'volt',w:'excalibur'},'s','cross',false);
  for(let turn=0;turn<12;turn++){
   assert.equal(has(g,sp('templeSolo','f4','f5')),false);const odd=turn%2===0;
   g=walk(g,[m(odd?'h1':'h2',odd?'h2':'h1'),m(odd?'n8':'n9',odd?'n9':'n8'),m(odd?'g14':'h14',odd?'h14':'g14'),m(odd?'a7':'a8',odd?'a8':'a7')]);
   // Quiet repetition would naturally end this synthetic timing oracle; vary the key by clearing repetition, never changing counters or clocks.
   g.seen={};
  }
  assert.equal(g.turns[S],12);assert.equal(g.templeState[S].lizzie,0);assert.ok(has(g,sp('templeSolo','f4','f5')));assert.equal(play(g,sp('templeSolo','f4','f5')).state.powerSlots[S].templeSolo.remaining,0);
 });
 test(mode+' '+i+' source Solo chooses first true minor, real mobile Shadow survives and is frozen (native convention)',()=>{
  let g=fix(i,mode,{n8:undefined,g5:u('e','k'),f4:u('s','n'),f7:u('w','p')},{s:'temple',e:'sevagoth',n:'mag',w:'rhino'},'e');
  g=walk(g,[sp('summonshadow','f5'),m('g14','h14'),m('a7','a8')]);g.templeState[S].lizzie=3;
  const out=play(g,sp('templeSolo','f4','f5'));assert.equal(out.state.board[R('f5')].token,'shadow');assert.equal(out.state.board[R('f7')],undefined);assert.ok(rows(out.state,R('f5'),'immobile').length);assert.ok(!out.events.some(e=>e.kind==='capture'));assert.equal(out.state.souls[B],0);
 });
}
test('source actual Solo through glass, ice wall, pillar and fire retains opaque terrain and still freezes next hostile',()=>{
 for(const kind of ['glass','pillar','fire','iceWall']){
  const g=C.newGame('temple','mag','7k/8/3p4/8/3N4/8/8/K7 w - - 0 1',{rapid:true});g.terrain.d5={kind,owner:'b',until:10};assert.ok(C.playSpell(g,'templeSolo','d4','d5'));assert.equal(g.terrain.d5.kind,kind);assert.equal(g.terrain.d7.kind,'fire');assert.ok(C.frozenAt(g,'d6'));
 }
});
test('source real ordinary shield bounce still counts as move for Sync',()=>{
 let g=C.newGame('temple','rhino','7k/8/4n3/8/4R3/8/8/K7 b - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'ironskin','e6'));assert.ok(C.playMove(g,'e4','e6'));assert.equal(g.chess.get('e4').color,'w');assert.equal(g.chess.get('e6').color,'b');assert.equal(g.team.w.lastActionWasMove,true);
 assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.playSpell(g,'ripper','e4'));assert.equal(g.team.w.lizzie,1);assert.equal(g.team.w.lastActionWasMove,false);
});
test('source Shadow is treated as minor for boosted Solo; explicitly different native rule freezes it instead',()=>{
 const g=C.newGame('temple','sevagoth','8/8/3p4/4k3/3N4/8/8/K7 b - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'summonshadow','d5'));g.team.w.lizzie=3;assert.ok(C.playSpell(g,'templeSolo','d4','d5'));assert.equal(g.chess.get('d5'),undefined);assert.ok(C.frozenAt(g,'d6'));
});

test('duel Ripper Sync clears targeted statuses and ordinary freeze but not Aegis lock, ammo or shield',()=>{
 const g=C.newGame('temple','nyx','7k/8/8/8/4N3/8/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playMove(g,'a1','a2'));assert.ok(C.playMove(g,'h8','h7'));const id=g.ids.e4;
 g.fx[id]={aegisUntil:20,ammoUntil:20,shield:true,shieldUntil:20,slow:20,darkVerse:20,radiationUntil:20,crystalUntil:20,noAdvanceUntil:20,ashThreatTurn:20};g.frozen[id]={color:'w',until:20};
 assert.ok(C.playSpell(g,'ripper','e4'));for(const key of ['slow','darkVerse','radiationUntil','crystalUntil','noAdvanceUntil','ashThreatTurn'])assert.equal(g.fx[id][key],undefined,key);
 for(const key of ['aegisUntil','ammoUntil','shieldUntil'])assert.equal(g.fx[id][key],20,key);assert.ok(g.fx[id].shield&&g.fx[id].defy>g.ply);assert.equal(g.frozen[id],undefined);assert.ok(C.stunnedAt(g,'e4'));assert.equal(g.team.w.lizzie,1);
});
