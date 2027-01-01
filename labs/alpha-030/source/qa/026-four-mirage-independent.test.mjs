import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as C from '../public/echiquier/engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),cl=seat=>({...u(seat,'n'),token:'clone'});
const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fix(i,mode,pieces,kits,turn='s',topology='cross'){return E.createFourPosition({board:Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rotate(s,i),{...p,seat:c(p.seat,i)}])),mode,turn:c(turn,i),topology,kits:Object.fromEntries(Object.entries({s:'mirage',e:'nyx',n:'mag',w:'rhino',...kits}).map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);

test('duel clone physical N is not Cavalier: real Frost freeze then manual clone glides one additional step',()=>{
 const g=C.newGame('mirage','frost','7k/8/8/8/8/2N5/8/3QK3 b - - 0 1',{rapid:true});const id=g.ids.c3;g.fx[id]={token:'clone'};
 assert.ok(C.playSpell(g,'freeze','c4'));assert.ok(C.playMove(g,'c3','c4'));assert.equal(g.ids.c5,id);assert.equal(g.fx[id].token,'clone');
});
test('duel Prism exchanged clone can physically glide while follower does not',()=>{
 const g=C.newGame('mirage','frost','7k/8/8/8/3Q4/2N3N1/8/K7 w - - 0 1',{rapid:true});const id=g.ids.c3,other=g.ids.g3;g.fx[id]={token:'clone'};g.fx[other]={token:'clone'};
 g.terrain.d4={kind:'ice',owner:'b',until:20};g.terrain.f2={kind:'ice',owner:'b',until:20};
 assert.ok(C.playSpell(g,'prism','d4','c3'));assert.equal(g.ids.e5,id);assert.equal(g.ids.f2,other);assert.equal(g.ids.e1,undefined);
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': actual manual clone ice then Nova portal, no second slide/portal or follower',()=>{
  let g=fix(i,mode,{e5:cl('s'),i5:cl('s')},{e:'frost',n:'nova'},'e');
  g=play(g,cast('freeze','e6')).state;const pair=[r('e7'),r('g8')].sort();g=play(g,sp('wormhole',...pair)).state;g=play(g,mv('a7','a8')).state;
  const id=g.board[r('e5')].id,other=g.board[r('i5')].id;const out=play(g,mv('e5','e6'));g=out.state;
  assert.equal(g.board[r('g8')]?.id,id);assert.equal(g.board[r('i5')].id,other);assert.equal(out.events.filter(e=>e.kind==='ice-slide').length,1);assert.equal(out.events.filter(e=>e.kind==='wormhole-transfer').length,1);assert.ok(!out.events.some(e=>e.kind==='clone-follow'));
 });
 test(mode+' rotation '+i+': Prism both physical movers retime, follower does not, swapped clone excluded once',()=>{
  let g=fix(i,mode,{e5:u('s','q'),g7:cl('s'),i5:cl('s')},{e:'frost',n:'nova'});
  // Occupied ice is a valid midgame setup. Swap sends clone g7 to e5, then slide d4.
  g.ice[r('e5')]={owner:seat('e'),expiresAt:4};
  g.novaPortals=[{owner:seat('n'),a:r('d4'),b:r('h7'),expiresAt:4}];
  g.ice[r('j6')]={owner:seat('e'),expiresAt:4}; // follow must stop here, not slide
  const queen=g.board[r('e5')].id,swapped=g.board[r('g7')].id,other=g.board[r('i5')].id;
  const out=play(g,cast('prism','e5','g7'));g=out.state;
  assert.equal(g.board[r('g7')].id,queen);assert.equal(g.board[r('h7')]?.id,swapped);assert.equal(g.board[r('j6')].id,other);
  assert.equal(out.events.filter(e=>e.kind==='clone-follow').length,1);assert.ok(out.events.some(e=>e.kind==='ice-slide'&&e.pieceId===swapped));assert.ok(out.events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===swapped));
 });
}
test('duel true promotion has no follower until a real queen move',()=>{
 const g=C.newGame('mirage','mag','7k/4P3/8/8/8/2N5/8/K7 w - - 0 1',{rapid:true});const id=g.ids.c3;g.fx[id]={token:'clone'};
 assert.ok(C.playMove(g,'e7','e8','q'));assert.equal(g.ids.c3,id);assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.playMove(g,'e8','f8'));assert.equal(g.ids.d3,id);
});
test('duel actual Sleight then remote Blade freezes caster, no grave for clone',()=>{
 const g=C.newGame('mirage','excalibur','7k/8/2r5/8/2N5/8/8/K7 w - - 0 1',{rapid:true});const id=g.ids.c4,att=g.ids.c6;g.fx[id]={token:'clone'};
 assert.ok(C.playSpell(g,'sleight','c4'));assert.ok(C.playSpell(g,'blade','c6','c4'));assert.equal(g.ids.c4,undefined);assert.equal(g.ids.c6,att);assert.ok(g.frozen[att]);assert.ok(!g.grave.w.some(p=>p.id===id));
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': optional follower cannot expose previously safe own or partner king, other clone follows',()=>{
  let g=fix(i,mode,{h3:cl('s'),h5:u('e','r'),e5:u('s','q'),d5:cl('s')},{e:'mag'});
  assert.ok(!E.fourIsCheck(g,seat('s')));const out=play(g,mv('e5','f5'));assert.equal(out.state.board[r('h3')].token,'clone');assert.equal(out.state.board[r('e5')].token,'clone');assert.equal(out.events.filter(e=>e.kind==='clone-follow').length,1);assert.ok(!E.fourIsCheck(out.state,seat('s')));
  if(mode==='teams'){g=fix(i,mode,{g11:cl('s'),g8:u('e','r'),e5:u('s','q'),d5:cl('s')},{e:'mag'});assert.ok(!E.fourIsCheck(g,seat('n')));const partner=play(g,mv('e5','f5'));assert.equal(partner.state.board[r('g11')].token,'clone');assert.ok(!E.fourIsCheck(partner.state,seat('n')));}
 });
 test(mode+' rotation '+i+': actual Queen promotion does not trigger follower, later true queen move does',()=>{
  let g=fix(i,mode,{f10:u('s','p'),e5:cl('s')},{e:'mag'});const id=g.board[r('e5')].id;
  let out=play(g,mv('f10','f11','q'));g=out.state;assert.equal(g.board[r('e5')].id,id);assert.ok(!out.events.some(e=>e.kind==='clone-follow'));
  g=play(g,mv('n8','n9')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;
  out=play(g,mv('f11','g11'));assert.equal(out.state.board[r('f5')].id,id);assert.equal(out.events.filter(e=>e.kind==='clone-follow').length,1);
 });
 test(mode+' rotation '+i+': true remote Blade trap with active terrain, King exempt and no loss credit',()=>{
  let g=fix(i,mode,{e5:cl('s'),e7:u('e','r')},{e:'excalibur',n:'ember',w:'frost'});
  const id=g.board[r('e5')].id,att=g.board[r('e7')].id;g=play(g,cast('sleight','e5')).state;
  const out=play(g,cast('blade','e7','e5'));g=out.state;assert.equal(g.board[r('e7')].id,att);assert.equal(g.board[r('e5')],undefined);
  assert.ok(rows(g,r('e7'),'immobile').length);assert.equal(g.graves[seat('s')].length,0);assert.ok(out.events.some(x=>x.kind==='token-captured'&&x.piece.id===id));assert.ok(!out.events.some(e=>e.kind==='capture'));
  g=fix(i,mode,{n8:null,e6:K.n8,e5:cl('s')},{e:'excalibur'});g=play(g,cast('sleight','e5')).state;g=play(g,mv('e6','e5')).state;assert.equal(rows(g,r('e5'),'immobile').length,0);
 });
 test(mode+' rotation '+i+': actual Eclipse excludes Nyx and resists real ammo, ordinary Knight remains no-slide',()=>{
  let g=fix(i,mode,{e5:cl('s'),e8:u('e','r')},{e:'nyx'});g=play(g,cast('eclipse','e5')).state;refused(g,cast('bolts','e5'));refused(g,mv('e8','e5'));
  g=fix(i,mode,{e5:cl('s'),e8:u('e','r')},{e:'cyte09'},'e');g=play(g,cast('resupply','e8')).state;
  g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a6')).state;g=play(g,cast('eclipse','e5')).state;assert.ok(rows(g,r('e8'),'ammo').length);refused(g,mv('e8','e5'));
  g=fix(i,mode,{f4:u('s','n')},{e:'frost'},'e');g=play(g,cast('freeze','e6')).state;g=play(g,mv('g14','g13')).state;g=play(g,mv('a7','a8')).state;const knight=g.board[r('f4')].id;const out=play(g,mv('f4','e6'));assert.equal(out.state.board[r('e6')].id,knight);assert.ok(!out.events.some(e=>e.kind==='ice-slide'));
 });
}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const r=x=>rotate(x,i),seat=x=>c(x,i),cast=(id,from,to=from)=>sp(id,r(from),r(to)),mv=(a,b,p)=>m(r(a),r(b),p);
 test(mode+' rotation '+i+': physical clone slide cannot use nominal royal parry if final opens ray',()=>{
  let g=fix(i,mode,{h1:null,h6:K.h1,e5:cl('s'),d6:u('e','r')},{e:'frost'});
  assert.ok(E.fourIsCheck(g,seat('s')));const a=mv('e5','e6');assert.ok(has(g,a));
  g.ice[r('e6')]={owner:seat('e'),expiresAt:4};refused(g,a);
  const control=structuredClone(g);control.board[r('e7')]={...u(seat('s'),'p'),id:'slide-block'};
  assert.ok(has(control,a));const out=play(control,a);assert.equal(out.state.board[r('e6')].token,'clone');assert.ok(!E.fourIsCheck(out.state,seat('s')));
 });
}
test('source formation exactly 18 units, two permanent clones by ID; 64 real mixed individual starts, one canonical replay each',()=>{
 const source=C.newGame('mirage','mirage',undefined,{rapid:true});
 const sourceUnits=Object.entries(source.ids).filter(([sq])=>source.chess.get(sq)?.color==='w').map(([sq,id])=>[sq,source.chess.get(sq).type,source.fx[id]?.token??null]).sort();assert.equal(sourceUnits.length,18);assert.deepEqual(sourceUnits.filter(x=>x[2]==='clone').map(x=>x[0]),['c3','f3']);let count=0;
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){
  const g=E.newFourGame({topology,mode,firstSeat,kits:{[firstSeat]:'mirage'},experimentalKits:true}),local=Object.values(g.board).filter(x=>x.seat===firstSeat);
  assert.deepEqual(local.map(p=>[p.id.split(':').at(-1),p.type,p.token??null]).sort(),sourceUnits);
  assert.ok(local.filter(p=>p.token==='clone').every(p=>!Object.hasOwn(p,'expiresAt')));assert.ok(E.FOUR_SEATS.every(x=>!E.fourIsCheck(g,x)));
  const move=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(move);assert.deepEqual(play(g,move),play(JSON.parse(JSON.stringify(g)),move));count++;
 }
 assert.equal(count,64);
});
