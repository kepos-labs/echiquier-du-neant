import test from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_MAPS,newFourGame,createFourPosition,fourLegalActions,fourIsCheck,fourOutcome,applyFourAction,settleFourTurn,fourSquareAt,fourCell} from '../public/echiquier/four-engine.mjs';
const m=(from,to,promotion,enPassant)=>({kind:'move',from,to,...(promotion?{promotion}:{}),...(enPassant?{enPassant}:{})});
const breach=(from,to)=>({kind:'breach',from,to});
const unit=(seat,type,moved=false)=>({seat,type,moved});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
function pos(pieces={},opts={}){
 return createFourPosition({board:{...K,...pieces},...opts});
}
function run(g,intent){
 const out=applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({intent,code:out.code,turn:g.turn}));return out;
}
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(x)===JSON.stringify(a));
test('14x14 square and cross have identical rotated 64-piece formations, disjoint arms, canonical orientation',()=>{
 const full=newFourGame(),cross=newFourGame({topology:'cross'});
 assert.equal(Object.keys(full.board).length,64);assert.deepEqual(full.board,cross.board);
 assert.deepEqual(FOUR_SEATS,['s','e','n','w']);
 const cells=['a1','n1','a14','n14'];
 for(const s of cells){assert.equal(fourCell(full,s),'obstacle');assert.equal(fourCell(cross,s),'void');}
 const counts={};for(const f of 'abcdefghijklmn')for(let r=1;r<=14;r++){const key=fourCell(full,f+r);counts[key]=(counts[key]??0)+1;}
 assert.equal(counts.obstacle,36);assert.equal(counts.piece,64);assert.equal(counts.empty,96);
 for(const seat of FOUR_SEATS){
  assert.equal(full.board[fourSquareAt(seat,4,0)].type,'k');
  assert.equal(full.board[fourSquareAt(seat,0,1)].type,'p');
  assert.equal(fourIsCheck(full,seat),false);
 }
 assert.equal(newFourGame({firstSeat:'w'}).turn,'w');
});
test('all four pawn orientations and promotion threshold relative rank 11',()=>{
 const starts={s:['e2','e4'],e:['m7','k7'],n:['j13','j11'],w:['b8','d8']};
 const promote={s:['e10','e11'],e:['e6','d6'],n:['e5','e4'],w:['j6','k6']};
 for(const seat of FOUR_SEATS){
  const [a,b]=starts[seat];const g=pos({[a]:unit(seat,'p')},{turn:seat});
  assert.ok(has(g,m(a,b)),seat);
  const [c,d]=promote[seat];const q=pos({[c]:unit(seat,'p',true)},{turn:seat});
  assert.deepEqual(fourLegalActions(q).filter(x=>x.from===c&&x.to===d).map(x=>x.promotion).sort(),['b','n','q','r']);
  const p=run(q,m(c,d,'n')).state;assert.equal(p.board[d].type,'n');
 }
});
test('two breach attacks on one corner destroy all 9 cells without moving or rewarding, input stays immutable',()=>{
 let g=pos({d2:unit('s','r')});
 assert.ok(has(g,breach('d2','c2')));assert.ok(!has(g,m('d2','c2')));
 const before=JSON.stringify(g),first=run(g,breach('d2','c2'));assert.equal(JSON.stringify(g),before);
 g=first.state;assert.equal(g.obstacles.sw,1);assert.equal(g.board.d2.seat,'s');assert.equal(fourCell(g,'a1'),'obstacle');
 for(const a of [m('n8','m8'),m('g14','g13'),m('a7','b7')])g=run(g,a).state;
 const second=run(g,breach('d2','c2'));g=second.state;
 assert.equal(g.obstacles.sw,0);assert.equal(fourCell(g,'a1'),'empty');assert.equal(fourCell(g,'c3'),'empty');assert.equal(g.board.d2.type,'r');
 assert.ok(second.events.some(e=>e.kind==='breach'&&e.corner==='sw'&&e.hp===0));
});
test('cross voids and intact clusters block rays and knight paths; L route around corner is permitted',()=>{
 const g=pos({d3:unit('s','n'),d2:unit('s','r')});
 assert.ok(has(g,m('d3','b4')));assert.ok(!has(g,m('d3','b2')));assert.ok(!has(g,breach('d3','b2')));
 assert.ok(has(g,breach('d2','c2')));assert.ok(!has(g,breach('d2','b2')));
 const cross=pos({d2:unit('s','r')},{topology:'cross'});
 assert.ok(!has(cross,breach('d2','c2')));assert.ok(!has(cross,m('d2','c2')));
});
test('breach cannot ignore present check or open a diagonal check on its own king',()=>{
 const checked=pos({h4:unit('e','r'),d2:unit('s','r')});
 assert.ok(fourIsCheck(checked,'s'));assert.ok(!has(checked,breach('d2','c2')));
 const reveal=createFourPosition({board:{...K,h1:undefined,d1:unit('s','k'),a4:unit('e','b'),e3:unit('s','r')},obstacles:{sw:1,se:2,ne:2,nw:2}});
 assert.equal(fourIsCheck(reveal,'s'),false);
 assert.ok(!has(reveal,breach('e3','c3')));assert.equal(applyFourAction(reveal,breach('e3','c3')).ok,false);
});
test('teams reject friend capture and a new royal check on a previously safe partner',()=>{
 const g=pos({d8:unit('e','r'),d10:unit('s','r'),g14:undefined,d14:unit('n','k'),e10:unit('n','n')},{mode:'teams'});
 assert.equal(fourIsCheck(g,'n'),false);
 assert.ok(!has(g,m('d10','e10')));assert.ok(!has(g,m('d10','c10')));
 const pre=pos({d8:unit('e','r'),g14:undefined,d14:unit('n','k'),e10:unit('s','r')},{mode:'teams'});
 assert.ok(fourIsCheck(pre,'n'));assert.ok(has(pre,m('e10','f10')));
});
test('mat waits until victim turn, third camp can break a check, then neutralize only if still mated',()=>{
 const g=createFourPosition({topology:'cross',turn:'e',board:{...K,g14:undefined,d14:unit('n','k'),d12:unit('s','r'),e12:unit('s','r'),k13:unit('n','n'),g9:unit('e','b')}});
 assert.ok(fourIsCheck(g,'n'));assert.ok(g.active.includes('n'));
 const save=run(g,m('g9','d12')).state;assert.ok(save.active.includes('n'));assert.equal(save.turn,'n');
 const mate=run(g,m('n8','n9'));assert.ok(!mate.state.active.includes('n'));assert.equal(mate.state.board.d14,undefined);assert.equal(mate.state.board.k13.seat,null);assert.equal(mate.state.turn,'w');
 const team=createFourPosition({mode:'teams',topology:'cross',turn:'e',board:{...K,g14:undefined,d14:unit('n','k'),d12:unit('w','r'),e12:unit('w','r')}});
 const end=run(team,m('n8','n9')).state;assert.equal(fourOutcome(end).type,'win');assert.deepEqual(fourOutcome(end).team,['e','w']);
});
test('stalemate at beginning forces pass, no voluntary pass action and no capture of royals',()=>{
 const g=createFourPosition({topology:'cross',turn:'n',board:{...K,g14:undefined,d14:unit('n','k'),e11:unit('s','r'),f11:unit('s','b')}});
 assert.equal(fourIsCheck(g,'n'),false);assert.equal(fourLegalActions(g).length,0);
 const next=settleFourTurn(g);assert.equal(next.state.turn,'w');assert.equal(next.state.turns.n,1);assert.ok(next.events.some(e=>e.kind==='pass'));
 assert.equal(applyFourAction(next.state,{kind:'pass'}).ok,false);
 const kings=pos({h13:unit('s','q')});assert.ok(!has(kings,m('h13','g14')));
});
test('cross-oriented en passant consumes explicit captured identity; expires at owner next turn',()=>{
 let g=pos({e2:unit('s','p'),f4:unit('e','p',true)});
 g=run(g,m('e2','e4')).state;const id=g.board.e4.id;
 assert.equal(g.ep.s.passed,'e3');assert.ok(has(g,m('f4','e3',undefined,id)));
 const taken=run(g,m('f4','e3',undefined,id)).state;assert.equal(taken.board.e4,undefined);assert.equal(taken.board.e3.seat,'e');assert.equal(taken.ep.s,undefined);
 for(const a of [m('n8','m8'),m('g14','g13'),m('a7','b7')])g=run(g,a).state;
 assert.equal(g.turn,'s');assert.equal(g.ep.s,undefined);
});
test('castling moves king and rook, transit under attack is forbidden',()=>{
 const g=pos({k1:unit('s','r')});
 assert.ok(has(g,m('h1','j1')));
 const p=run(g,m('h1','j1')).state;assert.equal(p.board.j1.type,'k');assert.equal(p.board.i1.type,'r');assert.equal(p.board.j1.moved,true);
 const blocked=pos({k1:unit('s','r'),i5:unit('e','r')});assert.ok(!has(blocked,m('h1','j1')));
});
test('threefold multi-camp canonical repetition and neutral statue ordinary capture',()=>{
 let g=pos();
 const loop=[m('h1','h2'),m('n8','m8'),m('g14','g13'),m('a7','b7'),m('h2','h1'),m('m8','n8'),m('g13','g14'),m('b7','a7')];
 // Kings' initial moved rights matter on first return; four rotations suffice.
 for(let i=0;i<4&&!fourOutcome(g);i++)for(const a of loop){if(fourOutcome(g))break;g=run(g,a).state;}
 assert.equal(fourOutcome(g).type,'draw');
 const statue=pos({d4:unit('s','r'),d5:unit(null,'n')});
 assert.ok(has(statue,m('d4','d5')));assert.equal(run(statue,m('d4','d5')).state.board.d5.seat,'s');
});
test('final FFA survivor wins; eliminated statues give no allied protection or capture bonus',()=>{
 const g=createFourPosition({topology:'cross',turn:'n',active:['s','n'],board:{h1:unit('s','k'),d14:unit('n','k'),d12:unit('s','r'),e12:unit('s','r'),k13:unit('n','n')}});
 const next=settleFourTurn(g);
 assert.deepEqual(next.state.active,['s']);assert.deepEqual(fourOutcome(next.state),{type:'win',winner:'s',reason:'last-survivor'});
 assert.equal(next.state.board.k13.seat,null);assert.equal(applyFourAction(next.state,m('h1','h2')).code,'TERMINAL');
 assert.deepEqual(fourLegalActions(next.state),[]);
});
test('a destroyed corner becomes actual passage in all orientations, never a cross void',()=>{
 const g=pos({d2:unit('s','r')},{obstacles:{sw:0,se:2,ne:2,nw:2}});
 assert.ok(has(g,m('d2','a2')));
 const after=run(g,m('d2','a2')).state;assert.equal(after.board.a2.seat,'s');assert.equal(fourCell(after,'b2'),'empty');
 assert.equal(fourCell(after,'n1'),'obstacle');
});
test('move and returned event references are detached; reject unknown intent fields and turn spoofing',()=>{
 const g=newFourGame(),input=JSON.stringify(g);
 for(const a of [{...m('e2','e4'),seat:'s'},m('m7','k7'),{kind:'breach',from:'e2',to:'a1'},{kind:'move',from:'__proto__',to:'e4'}]){
  assert.equal(applyFourAction(g,a).ok,false);
  assert.equal(JSON.stringify(g),input);
 }
 const out=run(g,m('e2','e4'));out.state.board.e4.type='q';out.state.active.pop();out.events[0].to='bogus';
 assert.equal(JSON.stringify(g),input);
});
test('deterministic 12-round bounded classical smoke over all map profiles and team relations',()=>{
 for(const topology of Object.keys(FOUR_MAPS))for(const mode of ['ffa','teams']){
  let g=newFourGame({topology,mode,firstSeat:'e'});
  for(let i=0;i<48&&!fourOutcome(g);i++){
   const choices=fourLegalActions(g);assert.ok(choices.length);const intent=choices[(i*17+3)%choices.length],seat=g.turn;
   const before=JSON.stringify(g),next=run(g,intent).state;
   assert.equal(JSON.stringify(g),before);assert.ok(next.ply>g.ply||fourOutcome(next));assert.ok(next.active.includes(seat));
   // If a non-participating victim is mated at begin-turn, cleanup can change
   // attacks again; royal safety is separately tested with direct fixtures.
   assert.equal(new Set(Object.values(next.board).map(p=>p.id)).size,Object.keys(next.board).length);
   g=next;
  }
 }
});
const tp=(from,to)=>({kind:'teleport',from,to});
test('Ring and Archipelago exact map lab geometry, same initial formation and rotating portals',()=>{
 const ring=newFourGame({topology:'ring'}),arch=newFourGame({topology:'archipelago'}),cross=newFourGame({topology:'cross'});
 assert.deepEqual(ring.board,cross.board);assert.deepEqual(arch.board,cross.board);
 const count=g=>Array.from({length:196},(_,i)=>'abcdefghijklmn'[i%14]+(Math.floor(i/14)+1)).filter(s=>fourCell(g,s)!=='void').length;
 assert.equal(count(ring),144);assert.equal(count(arch),176);
 assert.equal(FOUR_MAPS.ring.portals.length,0);assert.equal(FOUR_MAPS.archipelago.portals.length,8);
 assert.deepEqual(FOUR_MAPS.archipelago.portals,[['e3','b1'],['l5','n2'],['j12','m14'],['c10','a13'],['c5','a2'],['j3','m1'],['l10','n13'],['e12','b14']]);
 assert.equal(fourCell(ring,'f6'),'void');assert.equal(fourCell(ring,'i9'),'void');
 assert.equal(fourCell(arch,'a1'),'empty');assert.equal(fourCell(arch,'c2'),'void');
 for(const g of [ring,arch])for(const c of FOUR_SEATS)assert.equal(fourIsCheck(g,c),false);
});
test('Ring void interrupts rays and knights cannot skip absent geometry; no breach/teleport',()=>{
 const ring=pos({e7:unit('s','r'),e5:unit('s','n')},{topology:'ring'});
 assert.ok(!has(ring,m('e7','j7')));assert.ok(!has(ring,m('e7','f7')));
 assert.ok(!has(ring,m('e5','g6')));assert.ok(has(ring,m('e5','g4')));
 assert.ok(!fourLegalActions(ring).some(x=>x.kind==='breach'||x.kind==='teleport'));
});
test('Archipelago portals are bidirectional separate noncapture actions, no rays or normal knight leaps through void',()=>{
 const g=pos({e3:unit('s','r'),b2:unit('s','n')},{topology:'archipelago'});
 assert.ok(has(g,tp('e3','b1')));assert.ok(!has(g,m('e3','b1')));assert.ok(!has(g,m('b2','d3')));
 let p=run(g,tp('e3','b1'));assert.equal(p.state.board.b1.id,g.board.e3.id);
 assert.equal(p.state.board.e3,undefined);assert.equal(p.state.ply,g.ply+1);assert.equal(p.state.turn,'e');
 assert.ok(p.events.some(e=>e.kind==='teleport'));assert.ok(!p.events.some(e=>e.kind==='capture'));
 for(const a of [m('n8','m8'),m('g14','g13'),m('a7','b7')])p={state:run(p.state,a).state};
 assert.ok(has(p.state,tp('b1','e3')));assert.equal(run(p.state,tp('b1','e3')).state.board.e3.id,g.board.e3.id);
 const occupied=pos({e3:unit('s','r'),b1:unit('e','n')},{topology:'archipelago'});
 assert.ok(!has(occupied,tp('e3','b1')));
 const king=pos({h1:undefined,e3:unit('s','k')},{topology:'archipelago'});
 assert.ok(!has(king,tp('e3','b1')));
 const enemyKing=pos({n8:undefined,b1:unit('e','k'),e3:unit('s','r')},{topology:'archipelago'});
 assert.equal(fourIsCheck(enemyKing,'e'),false);
});
test('portal cannot open own/partner check, pawn may use but not bypass rank-11 promotion',()=>{
 const danger=pos({h1:undefined,e1:unit('s','k'),e3:unit('s','r'),e5:unit('e','r')},{topology:'archipelago'});
 assert.equal(fourIsCheck(danger,'s'),false);assert.ok(!has(danger,tp('e3','b1')));
 const ally=pos({g14:undefined,e14:unit('n','k'),e12:unit('s','r'),e8:unit('e','r')},{topology:'archipelago',mode:'teams'});
 assert.equal(fourIsCheck(ally,'n'),false);assert.ok(!has(ally,tp('e12','b14')));
 const pawn=pos({e3:unit('s','p'),c10:unit('s','p',true)},{topology:'archipelago'});
 assert.ok(has(pawn,tp('e3','b1')));assert.ok(!has(pawn,tp('c10','a13')));
 const after=run(pawn,tp('e3','b1')).state;assert.equal(after.board.b1.type,'p');assert.equal(after.board.b1.moved,true);
 const advance=pos({e2:unit('s','p')},{topology:'archipelago'});
 const next=run(advance,m('e2','e4')).state;assert.ok(Object.keys(next.seen).length>=2,'preserve prior positions on portal map, pawn advance could be reversible much later');
});
test('fortified shoulders block the concrete second-turn diagonal that bypasses ordinary corner rubble',()=>{
 for(const topology of ['obstacles','fortified']){
  let g=newFourGame({topology,mode:'ffa',firstSeat:'s'});
  g=run(g,m('e2','e3')).state;
  for(let j=0;j<3;j++){const a=fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='p'&&g.board[a.from]?.id!==g.board.b5?.id&&a.to!=='c4'&&a.to!=='d3');g=run(g,a).state;}
  assert.equal(has(g,m('f1','b5')),topology==='obstacles');
 }
 const f=newFourGame({topology:'fortified'});assert.equal(Object.values(FOUR_MAPS.fortified.clusters).flat().length,44);assert.equal(fourCell(f,'d3'),'obstacle');assert.equal(fourCell(f,'c4'),'obstacle');assert.equal(Object.keys(f.board).length,64);
 let g=pos({d2:unit('s','r')},{topology:'fortified'});g=run(g,breach('d2','d3')).state;assert.equal(g.obstacles.sw,1);g=createFourPosition({board:g.board,topology:'fortified',turn:'s',active:g.active,obstacles:g.obstacles});g=run(g,breach('d2','d3')).state;assert.equal(g.obstacles.sw,0);assert.equal(fourCell(g,'d3'),'empty');assert.equal(fourCell(g,'c4'),'empty');
});
