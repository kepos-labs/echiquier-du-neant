import test from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_MAPS,FOUR_STARTER_KITS,forfeitFourSeat,newFourGame,createFourPosition,fourLegalActions,fourPowerStatus,fourIsCheck,applyFourAction,fourSquareAt} from '../public/echiquier/four-engine.mjs';
const m=(from,to,promotion,enPassant)=>({kind:'move',from,to,...(promotion?{promotion}:{}),...(enPassant?{enPassant}:{})});
const sp=(spellId,from,to)=>({kind:'spell',spellId,from,to});
const unit=(seat,type,moved=false)=>({seat,type,moved});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
function pos(pieces={},opts={}){return createFourPosition({board:{...K,...pieces},rapid:true,...opts});}
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(x)===JSON.stringify(a));
function run(g,a){const before=JSON.stringify(g),out=applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
const status=(g,seat,id)=>fourPowerStatus(g,seat).find(s=>s.id===id);
const next=c=>FOUR_SEATS[(FOUR_SEATS.indexOf(c)+1)%4];
const opp=c=>FOUR_SEATS[(FOUR_SEATS.indexOf(c)+2)%4];
const local=(seat,s)=>fourSquareAt(seat,'defghijk'.indexOf(s[0]),Number(s.slice(1))-1);
const rotated=(seat,frame,parts,opts={})=>pos(Object.fromEntries(parts.map(([square,owner,type])=>[local(seat,square),unit(owner==='own'?seat:owner==='enemy'?next(seat):owner,type)])),{turn:seat,kits:{[seat]:frame},...opts});
test('optional starters preserve classical state/action shape; 1v1 exact nine spell metadata',()=>{
 const classic=newFourGame(),explicit=newFourGame({kits:{s:'classic',e:'classic',n:'classic',w:'classic'}});
 assert.deepEqual(classic,explicit);assert.equal(Object.hasOwn(classic,'kits'),false);
 assert.deepEqual(fourPowerStatus(classic),[]);assert.ok(!fourLegalActions(classic).some(a=>a.kind==='spell'));
 const exact={mag:[['pull',3,3,2],['polarize',2,4,4],['crush',1,0,10]],volt:[['speed',3,3,1],['shield',2,4,5],['discharge',1,0,10]],excalibur:[['dash',2,4,2],['blind',2,4,5],['blade',1,0,12]]};
 for(const [kit,rules] of Object.entries(exact))assert.deepEqual(FOUR_STARTER_KITS[kit].spells.map(s=>[s.id,s.uses,s.cd,s.unlock]),rules);
 assert.throws(()=>newFourGame({kits:{s:'koumei'}}));
});
test('all nine starter powers execute exact canonical intents under four rotations on standard, fortified and split maps, no mutation',()=>{
 for(const topology of ['obstacles','fortified','expedition','island_deployment'])for(const c of FOUR_SEATS){
  const cases=[
   ['mag','pull',[['e6','enemy','p']],'e6','e4','move'],
   ['mag','polarize',[['e4','own','r'],['f4','own','n']],'e4','f4','swap'],
   ['mag','crush',[['e6','enemy','n'],['f6','enemy','r'],['e4','own','n']],'e6','f6','swap'],
   ['volt','speed',[['e3','own','p']],'e3','d5','move'],
   ['volt','shield',[['e4','own','r']],'e4','f5','move'],
   ['volt','discharge',[['e4','own','n'],['e5','own','p']],'e4','e6','move'],
   ['excalibur','dash',[['e3','own','p']],'e3','e6','move'],
   ['excalibur','blind',[['e4','own','r'],['g5','enemy','n'],['f4','own','p']],'e4','g5','blind'],
   ['excalibur','blade',[['e4','own','r'],['e6','enemy','n']],'e4','e6','blade'],
  ];
  for(const [kit,id,parts,a,b,kind] of cases){
   const g=rotated(c,kit,parts,{topology}),from=local(c,a),to=local(c,b),source=g.board[from],target=g.board[to];
   const out=run(g,sp(id,from,to)),h=out.state;
   assert.equal(h.turns[c],1);assert.equal(status(h,c,id).remaining,status(g,c,id).remaining-1);
   assert.ok(out.events.some(e=>e.kind==='spell'&&e.spellId===id));
   if(kind==='move'){assert.equal(h.board[to].id,source.id);assert.equal(h.board[from],undefined);assert.equal(h.board[to].moved,true);}
   if(kind==='swap'){assert.equal(h.board[to].id,source.id);assert.equal(h.board[from].id,target.id);}
   if(kind==='blind'){assert.equal(h.board[from].id,source.id);assert.equal(h.effects[target.id].blind[c],1);}
   if(kind==='blade'){assert.equal(h.board[from].id,source.id);assert.equal(h.board[to],undefined);assert.ok(h.effects[source.id].parade[next(c)]>0);}
  }
 }
});
test('Mag Polarity derived per hostile Mag camp, pawn attacks/captures allowed, no team or summed coalition pin',()=>{
 const g=pos({e5:unit('s','p'),d5:unit('e','n'),f5:unit('e','r'),f6:unit('n','n')},{kits:{e:'mag'}});
 assert.ok(!has(g,m('e5','e6')));assert.ok(has(g,m('e5','f6')));
 const mixed=pos({e5:unit('s','p'),d5:unit('e','n'),f5:unit('w','r')},{kits:{e:'mag',w:'mag'}});
 assert.ok(has(mixed,m('e5','e6')),'do not sum two separate Mag passives');
 const friend=pos({e5:unit('s','p'),d5:unit('n','n'),f5:unit('n','r')},{mode:'teams',kits:{n:'mag'}});
 assert.ok(has(friend,m('e5','e6')),'teammate Mag does not pin partner');
 const pinned=pos({e4:unit('s','p'),d4:unit('e','n'),f4:unit('e','r')},{kits:{e:'mag',s:'excalibur'}});
 assert.ok(!has(pinned,sp('dash','e4','e7')));
});
test('Volt crosses one own pawn only for noncapture moves; partner pawns and second pawn stop, attack rays unchanged',()=>{
 const g=pos({d4:unit('s','r'),e4:unit('s','p'),g4:unit('e','n')},{kits:{s:'volt'}});
 assert.ok(has(g,m('d4','f4')));assert.ok(!has(g,m('d4','g4')));assert.ok(!has(g,m('d4','e4')));
 const two=pos({d4:unit('s','r'),e4:unit('s','p'),f4:unit('s','p')},{kits:{s:'volt'}});
 assert.ok(!has(two,m('d4','g4')));
 const ally=pos({d4:unit('s','r'),e4:unit('n','p')},{kits:{s:'volt'},mode:'teams'});
 assert.ok(!has(ally,m('d4','f4')));
 const check=pos({d4:unit('s','r'),e4:unit('s','p'),n8:undefined,g4:unit('e','k')},{kits:{s:'volt'}});
 assert.equal(fourIsCheck(check,'e'),false);
});
test('Mag enemy selection excludes partners and cross-hostile pairs; all spell moves are royal-safe',()=>{
 const g=pos({e5:unit('n','p'),d5:unit('e','n'),d6:unit('w','r'),d4:unit('s','r')},{mode:'teams',kits:{s:'mag'}});
 assert.ok(!has(g,sp('pull','e5','e3')));assert.ok(!has(g,sp('crush','d5','d6')));
 const check=pos({h4:unit('e','r'),d4:unit('s','n'),e4:unit('s','r')},{kits:{s:'mag'}});
 assert.equal(fourIsCheck(check,'s'),true);assert.ok(!has(check,sp('polarize','d4','e4')));
 const ally=pos({g14:undefined,d14:unit('n','k'),d8:unit('e','r'),d10:unit('s','r'),e10:unit('s','n')},{mode:'teams',kits:{s:'volt'}});
 assert.equal(fourIsCheck(ally,'n'),false);assert.ok(!has(ally,sp('shield','d10','e11')));
});
test('Blind blocks movement/other voluntary action until victim completes own turn but still attacks',()=>{
 const g=pos({d4:unit('s','r'),e5:unit('e','n')},{kits:{s:'excalibur',e:'volt'}});
 const h=run(g,sp('blind','d4','e5')).state,id=h.board.e5.id;
 assert.equal(h.turn,'e');assert.ok(h.effects[id].blind.s===1);
 assert.ok(!fourLegalActions(h).some(a=>a.from==='e5'));
 const done=run(h,m('n8','m8')).state;assert.ok(!done.effects[id]?.blind);
 const checked=pos({h3:unit('e','r'),g3:unit('s','r')},{kits:{s:'excalibur'}});
 assert.equal(fourIsCheck(checked,'s'),true,'rook checks king');
 assert.ok(!has(checked,sp('blind','g3','h3')),'blind retains attacks, not a way to clear check');
});
test('Parade protects a captured piece against every enemy until each personal next turn, not from neutral pieces',()=>{
 let h=pos({e4:unit('s','r'),e5:unit('e','n'),f4:unit('e','p'),f6:unit('n','p'),d4:unit('w','p')},{kits:{s:'excalibur'}});
 h=run(h,m('e4','e5')).state;const id=h.board.e5.id;
 assert.deepEqual(h.effects[id].parade,{e:1,n:1,w:1});
 assert.ok(!has(h,m('f4','e5')));h=run(h,m('n8','m8')).state;
 assert.equal(h.effects[id].parade.e,undefined);assert.ok(!has(h,m('f6','e5')));
 h=run(h,m('g14','g13')).state;assert.ok(!has(h,m('d4','e5')));
 h=run(h,m('a7','b7')).state;assert.ok(!h.effects[id]?.parade);
 const neutral=pos({e4:unit('s','r'),e5:unit(null,'n')},{kits:{s:'excalibur'}});
 const after=run(neutral,m('e4','e5')).state;assert.ok(!after.effects[after.board.e5.id]?.parade);
});
test('normal unlock and CD use personal turns, no bonus/automatic extra action; rapid only bypasses unlock',()=>{
 let g=pos({e6:unit('e','p'),f6:unit('e','p')},{kits:{s:'mag'},rapid:false});
 assert.equal(status(g,'s','pull').unlockWait,1);assert.ok(!has(g,sp('pull','e6','e4')));
 for(const a of [m('h1','h2'),m('n8','m8'),m('g14','g13'),m('a7','b7')])g=run(g,a).state;
 assert.equal(g.turn,'s');assert.equal(status(g,'s','pull').wait,0);
 g=run(g,sp('pull','e6','e4')).state;assert.equal(g.turn,'e');assert.equal(status(g,'s','pull').wait,3);assert.equal(status(g,'s','pull').remaining,2);
 for(const a of [m('m8','n8'),m('g13','g14'),m('b7','a7')])g=run(g,a).state;
 assert.equal(g.turn,'s');assert.equal(status(g,'s','pull').wait,3);assert.ok(!has(g,sp('pull','f6','f4')));
 const rapid=pos({e6:unit('e','p')},{kits:{s:'mag'},rapid:true});
 assert.equal(status(rapid,'s','pull').unlockWait,0);
 assert.equal(status(run(rapid,sp('pull','e6','e4')).state,'s','pull').wait,3);
});
test('starter geography, pawn no power promotion/home-back, and relay/debris do not grant spell travel',()=>{
 const promotion=pos({e8:unit('s','p')},{kits:{s:'excalibur'}});
 assert.ok(!has(promotion,sp('dash','e8','e11')));
 const blocked=pos({e5:unit('s','n')},{kits:{s:'volt'},topology:'ring'});
 assert.ok(has(blocked,sp('discharge','e5','g5'))); // continuous row 5
 assert.ok(has(blocked,sp('discharge','e5','e7'))); // continuous column e
 const hole=pos({f5:unit('s','n')},{kits:{s:'volt'},topology:'ring'});
 assert.ok(!has(hole,sp('discharge','f5','f7')));
 const corner=pos({d2:unit('s','n')},{kits:{s:'volt'},topology:'obstacles'});
 assert.ok(!has(corner,sp('discharge','d2','b2')));
 const relay=pos({e3:unit('s','r')},{kits:{s:'volt'},topology:'archipelago'});
 assert.ok(fourLegalActions(relay).some(a=>a.kind==='teleport'&&a.from==='e3'&&a.to==='b1'));
 assert.ok(!has(relay,sp('shield','e3','b1')));
 const across=pos({d3:unit('s','r'),b2:unit('e','n')},{kits:{s:'excalibur'},topology:'archipelago'});
 assert.ok(!has(across,sp('blind','d3','b2')));
});
test('blind follows the same piece through third-seat forced movement, expires on victim action only',()=>{
 let g=pos({e5:unit('s','r'),f6:unit('n','p')},{kits:{s:'excalibur',e:'mag'}});
 const id=g.board.f6.id;
 g=run(g,sp('blind','e5','f6')).state;
 assert.equal(g.turn,'e');assert.equal(g.effects[id].blind.s,1);
 g=run(g,sp('pull','f6','h6')).state;
 assert.equal(g.turn,'n');assert.equal(g.board.h6.id,id);assert.equal(g.effects[id].blind.s,1);
 assert.ok(!fourLegalActions(g).some(a=>a.from==='h6'));
 g=run(g,m('g14','g13')).state;
 assert.equal(g.effects[id],undefined);
});
test('forced enemy pawn displacement invalidates its outstanding en-passant record; no spell creates new record',()=>{
 let g=pos({e2:unit('s','p')},{kits:{e:'mag'}});
 g=run(g,m('e2','e4')).state;assert.ok(g.ep.s);
 g=run(g,sp('pull','e4','g4')).state;
 assert.equal(g.board.g4.id,'s:e2');assert.equal(g.ep.s,undefined);assert.deepEqual(g.ep,{});
});
test('Parade also protects from hostile pawn Lame exaltée and only applies to enemy seats in teams',()=>{
 let g=pos({e4:unit('s','r'),e5:unit('e','n'),f4:unit('e','p')},{mode:'teams',kits:{s:'excalibur',e:'excalibur'}});
 g=run(g,m('e4','e5')).state;
 assert.deepEqual(g.effects[g.board.e5.id].parade,{e:1,w:1});
 assert.ok(!has(g,sp('blade','f4','e5')));
 const remote=pos({e4:unit('s','r'),e6:unit('e','n')},{kits:{s:'excalibur'}});
 const result=run(remote,sp('blade','e4','e6')).state;
 assert.equal(result.board.e4.id,remote.board.e4.id);
 assert.deepEqual(result.effects[result.board.e4.id].parade,{e:1,n:1,w:1});
});
test('charge is unavailable during three complete personal turns and eligible again without changing opponents clocks',()=>{
 let g=pos({e6:unit('e','p'),f6:unit('e','p')},{kits:{s:'mag'}});
 g=run(g,sp('pull','e6','e4')).state;
 const reply=[
  [m('n8','m8'),m('g14','g13'),m('a7','b7'),m('h1','h2')],
  [m('m8','n8'),m('g13','g14'),m('b7','a7'),m('h2','h1')],
  [m('n8','m8'),m('g14','g13'),m('a7','b7'),m('h1','h2')],
 ];
 for(let i=0;i<3;i++){
  for(const a of reply[i].slice(0,3))g=run(g,a).state;
  assert.equal(g.turn,'s');assert.equal(status(g,'s','pull').wait,3-i);assert.ok(!has(g,sp('pull','f6','f4')));
  g=run(g,reply[i][3]).state;
 }
 for(const a of [m('m8','n8'),m('g13','g14'),m('b7','a7')])g=run(g,a).state;
 assert.equal(status(g,'s','pull').wait,0);assert.ok(has(g,sp('pull','f6','f4')));
 const out=run(g,sp('pull','f6','f4')).state;
 assert.equal(status(out,'s','pull').remaining,1);
});

test('all seven maps retain classic shape and split starting deployments retain selected kits, personal unlocks and identity',()=>{
 for(const topology of Object.keys(FOUR_MAPS))for(const mode of ['ffa','teams'])for(const firstSeat of FOUR_SEATS){
  const classic=newFourGame({topology,mode,firstSeat});
  assert.deepEqual(classic,newFourGame({topology,mode,firstSeat,kits:{s:'classic',e:'classic',n:'classic',w:'classic'}}));
  assert.equal(Object.keys(classic.board).length,64);
  assert.deepEqual(fourPowerStatus(classic),[]);
  const kits=Object.fromEntries(FOUR_SEATS.map((c,i)=>[c,['mag','volt','excalibur','mag'][i]]));
  for(const rapid of [false,true]){
   const g=newFourGame({topology,mode,firstSeat,kits,rapid});
   assert.deepEqual(g.board,classic.board);assert.deepEqual(g.kits,kits);assert.equal(g.turn,firstSeat);
   for(const c of FOUR_SEATS){
    const powers=fourPowerStatus(g,c);assert.equal(powers.length,3);assert.ok(powers.every(p=>p.remaining===p.uses&&p.unlockWait===(rapid?0:p.unlock-1)));
   }
   const choices=fourLegalActions(g);assert.ok(choices.length);const action=choices.find(a=>a.kind==='spell')??choices[0];
   const out=run(g,action);assert.equal(out.state.turns[firstSeat],1);assert.deepEqual(out.state.kits,kits);
  }
 }
});
test('forfeit prunes blind sources and parade targets without changing a different active turn',()=>{
 const g=pos({e5:unit('s','r'),f6:unit('n','p')},{kits:{s:'excalibur',e:'mag'}});
 const blinded=run(g,sp('blind','e5','f6')).state,id=blinded.board.f6.id;
 assert.equal(blinded.effects[id].blind.s,1);
 const eliminated=forfeitFourSeat(blinded,'s');assert.ok(eliminated.ok);assert.equal(eliminated.state.turn,'e');assert.equal(eliminated.state.effects[id],undefined);
 const h=run(pos({e4:unit('s','r'),e5:unit('e','n')},{kits:{s:'excalibur'}}),m('e4','e5')).state;
 const protectedId=h.board.e5.id, out=forfeitFourSeat(h,'n');assert.ok(out.ok);assert.equal(out.state.turn,'e');assert.deepEqual(out.state.effects[protectedId].parade,{e:1,w:1});
 const lost=forfeitFourSeat(out.state,'s');assert.ok(lost.ok);assert.equal(lost.state.board.e5.seat,null);assert.equal(lost.state.effects[protectedId],undefined);
});
test('repetitions retain reversible portal pawn travel on both portal maps; spells consume irreversible charges',()=>{
 for(const topology of ['archipelago','island_deployment']){
  const g=pos({e5:unit('s','p')},{topology,kits:{s:'volt'}}), oldKeys=Object.keys(g.seen);
  assert.equal(oldKeys.length,1);
  const h=run(g,m('e5','e6')).state;assert.ok(Object.hasOwn(h.seen,oldKeys[0]));
  const k=run(g,sp('speed','e5','e7')).state;assert.ok(!Object.hasOwn(k.seen,oldKeys[0]));
 }
});
