import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
const base={h1:['s','k'],n8:['e','k'],g14:['n','k'],a7:['w','k']};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>F.FOUR_SEATS[(FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces,turn='s',kits={s:'gara',e:'banshee',n:'rhino',w:'trinity'},topology='cross'){return F.createFourPosition({board:Object.fromEntries(Object.entries({...base,...pieces}).filter(([,p])=>p).map(([s,[c,type]])=>[rot(s,i),{id:c+':'+s,seat:seat(c,i),type}])),mode,topology,turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,rapid:true});}
const FOUR_SEATS=F.FOUR_SEATS;
const m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)}),cut=(i,from,direction,to)=>({...sp(i,'shatter',from,to),direction:rot(direction,i)});
const has=(g,a)=>F.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function act(g,intent){const before=JSON.stringify(g),out=F.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify({turn:g.turn,intent,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function until(g,turn){for(let j=0;j<4&&g.turn!==turn;j++){const a=F.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);assert.ok(a);g=act(g,a).state;}assert.equal(g.turn,turn);return g;}
function nextLap(g,c){return until(until(g,FOUR_SEATS[(FOUR_SEATS.indexOf(c)+1)%4]),c)}
const rows=(g,id,kind)=>g.statusBook?.[id]?.filter(r=>r.kind===kind)??[];
const quiet=(g,from,to)=>assert.ok(C.playMove(g,from,to),from+' '+to),cast=(g,id,from,to=from)=>assert.ok(C.playSpell(g,id,from,to),id+' '+from+' '+to);
test('1v1 actual Vitrify two walls expire on two source starts, glass disarms neighbors independently',()=>{
 let g=C.newGame('gara','volt','7k/8/8/2r5/3N1p2/8/8/K7 w - - 0 1',{rapid:true});cast(g,'vitrify','d5','e4');assert.equal(g.terrain.d5.until,4);assert.ok(!C.normalMoves(g,'c5').some(x=>x.to==='d5'||x.to==='e5'));quiet(g,'h8','g8');assert.equal(Object.keys(g.terrain).length,2);quiet(g,'a1','a2');quiet(g,'g8','h8');assert.deepEqual(g.terrain,{});assert.equal(g.fx[g.ids.c5].silence,g.turns.b+1);assert.equal(g.fx[g.ids.f4].silence,g.turns.b+1);
});
test('1v1 historical Shatter ambiguity: no direct target, occupied direction sentinel nevertheless taxed',()=>{
 const g=C.newGame('gara','banshee','7k/8/8/3b4/3N4/8/8/K7 w - - 0 1',{rapid:true});const action=C.spellActions(g,'shatter','cut:d4:d5').find(a=>a.to==='d5');assert.deepEqual(action.directTargets,[]);cast(g,'shatter','cut:d4:d5','d5');assert.equal(g.slots.w.shatter.readyAt,2);assert.equal(g.chess.get('d5').type,'b');assert.ok(C.stunnedAt(g,'d5'));
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Shatter direction sentinel is not direct Banshee target, even on bishop/queen ${mode}/${i}`,()=>{
  const s=seat('s',i);for(const type of ['b','q']){const g=fixture(i,mode,{f5:['s','n'],f6:['e',type]});const a=cut(i,'f5','f6','f6');const out=act(g,a);assert.equal(out.state.powerSlots[s].shatter.readyAt,1);assert.equal(out.state.board[rot('f6',i)].type,type);assert.ok(rows(out.state,'e:f6','immobile').length);assert.ok(!out.events.some(e=>e.kind==='destroy'||e.kind==='capture'));}
  const g=fixture(i,mode,{f5:['s','n'],f6:['e','p'],g6:['e','b'],e6:['e','q']});const selected=act(g,cut(i,'f5','f6','f6'));assert.equal(selected.state.powerSlots[s].shatter.readyAt,2);assert.ok(selected.events.some(e=>e.kind==='destroy'&&e.piece.id==='e:f6'));assert.ok(!selected.events.some(e=>e.kind==='capture'||e.kind==='refund'));
 });
 test(`actual glass Shatter directly selected Banshee pawn taxed once, incidental other target not taxed ${mode}/${i}`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{f5:['s','n'],g4:['e','p'],h4:['e','b'],g3:['e','q'],h5:['w','p']});g=act(g,sp(i,'vitrify','f6','g5')).state;for(const [from,to] of [['n8','n9'],['g14','h14'],['a7','a6']])g=act(g,m(i,from,to)).state;
  const direct=act(g,sp(i,'shatter','g4'));assert.equal(direct.state.powerSlots[s].shatter.readyAt,g.turns[s]+2);assert.equal(direct.state.glassWalls.length,0);assert.ok(direct.events.some(e=>e.kind==='destroy'&&e.piece.id==='e:g4'));assert.ok(!direct.events.some(e=>e.kind==='capture'||e.kind==='refund'));
  const incidental=act(g,sp(i,'shatter','h5'));assert.equal(incidental.state.powerSlots[s].shatter.readyAt,g.turns[s]+1);assert.ok(rows(incidental.state,'e:g4','immobile').length);assert.ok(rows(incidental.state,'e:g4','noCapture').length);assert.equal(incidental.state.glassWalls.length,0);
 });
 test(`Glass blocks castling while active; expiration restores exact route ${mode}/${i}`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{d1:['s','r']},'s',{s:'gara'});const castle=m(i,'h1','f1');assert.ok(has(g,castle));g=act(g,sp(i,'vitrify','g1','h2')).state;g=until(g,s);assert.equal(has(g,castle),false);assert.equal(g.glassWalls.length,2);
  // Hold castle rights by moving the rook? No: only a pawn/other piece may wait.
  const second=fixture(i,mode,{d1:['s','r'],f2:['s','p']},'s',{s:'gara'});g=act(second,sp(i,'vitrify','g1','h2')).state;g=until(g,s);g=act(g,m(i,'f2','f3')).state;g=until(g,s);assert.equal(g.glassWalls.length,0);assert.ok(has(g,castle));const out=act(g,castle);assert.ok(out.events.some(e=>e.kind==='castle'));assert.equal(out.state.board[rot('f1',i)].id,'s:h1');assert.equal(out.state.board[rot('g1',i)].id,'s:d1');
 });
 test(`Knight jumps both routes across glass; cannot attack or land through solid endpoints ${mode}/${i}`,()=>{
  let g=fixture(i,mode,{g6:['s','n'],f7:['e','n']},'s',{s:'gara'});g=act(g,sp(i,'vitrify','f6','g7')).state;assert.ok(has(g,m(i,'f7','h6')));assert.equal(F.fourCell(g,rot('f6',i)),'glass');assert.equal(F.fourCell(g,rot('g7',i)),'glass');
  g=fixture(i,mode,{f5:['s','n'],f7:['e','n']},'s',{s:'gara'});g=act(g,sp(i,'vitrify','f6','g5')).state;assert.equal(has(g,m(i,'f7','g5')),false);assert.ok(!F.fourLegalActions(g).some(a=>a.kind==='breach'&&a.to===rot('g5',i)));
 });
}
test('1v1 actual own king may enter check on glass expiry, native four-seat policy intentionally protects all previously safe kings',()=>{
 let g=C.newGame('gara','volt','3r3k/8/2N5/8/3K4/8/8/8 w - - 0 1',{rapid:true});assert.ok(C.isCheck(g));cast(g,'vitrify','d6','c5');assert.ok(!C.isCheck(g,'w'));quiet(g,'h8','g8');quiet(g,'d4','d3');quiet(g,'g8','h8');assert.equal(Object.keys(g.terrain).length,0);assert.ok(C.isCheck(g,'w'));
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`wall expiry protects another camp sovereign and defers atomic pair without premature passive ${mode}/${i}`,()=>{
 const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{n8:null,f8:['e','k'],e6:['s','p'],f4:['n','r'],g6:['w','r'],m7:['e','p'],g13:['n','p'],b8:['w','p'],f2:['s','p']},'s',{s:'gara'});
 assert.equal(F.fourIsCheck(g,e),true);g=act(g,sp(i,'vitrify','f6','e5')).state;assert.equal(F.fourIsCheck(g,e),false);
 for(const [from,to] of [['m7','l7'],['g13','g12'],['b8','c8'],['f2','f3'],['l7','k7'],['g12','g11']])g=act(g,m(i,from,to)).state;
 const deferred=act(g,m(i,'c8','d8'));g=deferred.state;assert.equal(g.turn,s);assert.equal(g.glassWalls.length,2);assert.equal(F.fourIsCheck(g,e),false);assert.equal(rows(g,'w:g6','noCapture').length,0);assert.ok(deferred.events.some(e=>e.kind==='glass-expiry-deferred'));
 for(const [from,to] of [['h1','h2'],['k7','j7'],['f4','g4']])g=act(g,m(i,from,to)).state;const expired=act(g,m(i,'d8','e8'));assert.equal(expired.state.glassWalls.length,0);assert.ok(rows(expired.state,'w:g6','noCapture').length);assert.equal(expired.events.filter(e=>e.kind==='glass-expired').length,2);assert.equal(F.fourIsCheck(expired.state,e),false);
});
