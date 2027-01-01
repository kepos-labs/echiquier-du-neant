import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const unit=(seat,type,moved=true)=>({seat,type,moved});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const sp=(spellId,from,to,target)=>({kind:'spell',spellId,from,to,...(target?{target}:{})}),m=(from,to)=>({kind:'move',from,to});
const pos=(pieces={},opts={})=>E.createFourPosition({board:{...K,...pieces},topology:'cross',kits:{s:'nezha',e:'nyx',n:'mag',w:'trinity'},experimentalKits:true,rapid:true,...opts});
const has=(g,intent)=>E.fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
function run(g,intent){const before=JSON.stringify(g),out=E.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify(intent));assert.equal(JSON.stringify(g),before);return out;}
function add(g,s,kind,value=true,source='s',clock='victim-end',duration=1){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,clock,duration});}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces){const board=Object.fromEntries(Object.entries({...K,...pieces}).map(([s,p])=>[rotate(s,i),{...p,seat:p.seat===null?null:c(p.seat,i)}]));return E.createFourPosition({board,mode,topology:'cross',turn:c('s',i),kits:Object.fromEntries([['s','nezha'],['e','nyx'],['n','mag'],['w','trinity']].map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const s=x=>rotate(x,i),seat=c('s',i),enemy=c('e',i),cast=(id,from,to,target)=>sp(id,s(from),s(to),target?s(target):undefined);
 test(`${mode} rotation ${i}: Sillage initial double pawn creates fire on passed cell and blocks EP`,()=>{
  const g=fixture(i,mode,{e2:unit('s','p',false),f4:unit('e','p')});const h=run(g,m(s('e2'),s('e4'))).state;assert.deepEqual(h.fires[s('e3')],{owner:seat,expiresAt:1});assert.equal(h.ep[seat].passed,s('e3'));const ep={...m(s('f4'),s('e3')),enPassant:h.board[s('e4')].id};assert.ok(!has(h,ep));const clean=structuredClone(h);clean.fires={};assert.ok(has(clean,ep));
 });
 test(`${mode} rotation ${i}: Fire Walker creates departure and intermediate, not destination`,()=>{
  const g=fixture(i,mode,{e4:unit('s','r')});const h=run(g,cast('firewalker','e4','e6')).state;assert.deepEqual(Object.keys(h.fires).sort(),[s('e4'),s('e5')].sort());assert.equal(h.board[s('e6')].id,g.board[s('e4')].id);assert.equal(h.powerSlots[seat].firewalker.remaining,2);assert.equal(h.powerSlots[seat].firewalker.readyAt,4);
 });
 test(`${mode} rotation ${i}: Chakram selects explicit hostile and destination, debuff follows victim`,()=>{
  const g=fixture(i,mode,{e4:unit('s','n'),e6:unit('e','n'),g5:unit('s','p')});const intent=cast('chakram','e4','f6','e6');assert.ok(has(g,intent));assert.ok(!has(g,cast('chakram','e4','f6')));assert.ok(!E.applyFourAction(g,{...intent,extra:true}).ok);
  const h=run(g,intent).state;assert.equal(h.board[s('f6')].id,g.board[s('e4')].id);assert.equal(rows(h,s('e6'),'noCapture').length,1);assert.equal(rows(h,s('e6'),'noCapture')[0].source,seat);assert.ok(!has(h,m(s('e6'),s('g5'))));assert.equal(h.powerSlots[seat].chakram.readyAt,5);
 });
 test(`${mode} rotation ${i}: Halo consumes genuine capture attempt, freezes attacker`,()=>{
  const g=fixture(i,mode,{e4:unit('s','n'),e5:unit('e','r')});let h=run(g,cast('halo','e4','e4')).state;assert.equal(rows(h,s('e4'),'halo').length,1);
  const out=run(h,m(s('e5'),s('e4')));h=out.state;assert.equal(h.board[s('e4')].seat,seat);assert.equal(h.board[s('e5')].seat,enemy);assert.equal(rows(h,s('e4'),'halo').length,0);assert.equal(rows(h,s('e5'),'immobile').length,1);assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));
 });
}
const walk=(g,actions)=>actions.reduce((s,a)=>run(s,a).state,g);
const flame=(g,s,owner='s',expiresAt=1)=>{g.fires[s]={owner,expiresAt};};
test('fire expiry exact source-start and immutable output; deferred exposure all safe royals, retry then clean; elimination immediate',()=>{
 let g=pos({e4:unit('s','n')});g=run(g,sp('firewalker','e4','e6')).state;const previous=g;const one=run(g,m('n8','n9')).state;one.fires.e4.expiresAt=9;assert.equal(previous.fires.e4.expiresAt,1);
 g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a6')]);assert.equal(g.turn,'s');assert.deepEqual(g.fires,{});
 let trial=pos({h4:unit('e','r')});flame(trial,'h3','s',0);assert.equal(E.fourIsCheck(trial,'s'),false);trial.ready=false;let result=E.settleFourTurn(trial);assert.ok(result.events.some(x=>x.kind==='fire-expiry-deferred'));assert.ok(result.state.fires.h3);assert.equal(E.fourIsCheck(result.state,'s'),false);
 g=walk(result.state,[m('h1','g1'),m('n8','n9'),m('g14','g13'),m('a7','a6')]);assert.equal(g.fires.h3,undefined);
 trial=pos({g10:unit('e','r')});flame(trial,'g12','s',0);assert.equal(E.fourIsCheck(trial,'n'),false);trial.ready=false;result=E.settleFourTurn(trial);assert.ok(result.state.fires.g12);const forfeited=E.forfeitFourSeat(result.state,'s');assert.ok(forfeited.ok);assert.deepEqual(forfeited.state.fires,{});assert.ok(forfeited.events.some(x=>x.kind==='fire-expired'&&x.reason==='eliminated'));
});
test('fire is camp-specific in rays and attacks independent of current actor; Knights jump flames but cannot land on them',()=>{
 let g=pos({h4:unit('e','r'),e4:unit('e','n'),f5:unit('e','r')});flame(g,'h3');flame(g,'e5');flame(g,'f4');assert.equal(E.fourIsCheck(g,'s'),false);g.turn='e';g.ready=true;assert.ok(has(g,m('e4','f6')));flame(g,'f6');assert.ok(!has(g,m('e4','f6')));assert.ok(!has(g,m('f5','f6')));
 const immune=pos({h4:unit('e','r'),e4:unit('e','r')},{kits:{s:'nezha',e:'nezha'}});flame(immune,'h3');flame(immune,'e5');assert.equal(E.fourIsCheck(immune,'s'),true);immune.turn='e';immune.ready=true;assert.ok(has(immune,m('e4','e6')));
});
test('Fire Walker can block own newly opened royal ray in final simulation; cannot ignite reserved anchors or overwrite foreign fire',()=>{
 const g=pos({h3:unit('s','r'),h5:unit('e','r')});assert.equal(E.fourIsCheck(g,'s'),false);const h=run(g,sp('firewalker','h3','f3')).state;assert.ok(h.fires.h3);assert.equal(E.fourIsCheck(h,'s'),false);
 const reserved=pos({e4:unit('s','n')},{topology:'archipelago_links'});assert.ok(!has(reserved,sp('firewalker','e4','e6')));const foreign=pos({e4:unit('s','n')},{kits:{s:'nezha',e:'nezha'}});flame(foreign,'e5','e');assert.ok(!has(foreign,sp('firewalker','e4','e6')));
 const own=pos({e4:unit('s','n')});flame(own,'e5');assert.ok(has(own,sp('firewalker','e4','e6')));
});
test('Chakram target triple disambiguates same landing, rejects forged/partner/king, Banshee direct tax and noCapture expiry',()=>{
 const g=pos({e4:unit('s','n'),e6:unit('e','n'),g6:unit('w','b'),g5:unit('s','p')},{kits:{s:'nezha',e:'nyx',w:'banshee'}});const a=sp('chakram','e4','f6','e6'),b=sp('chakram','e4','f6','g6');assert.ok(has(g,a));assert.ok(has(g,b));assert.ok(!E.applyFourAction(g,sp('chakram','e4','f6','f5')).ok);
 const A=run(g,a).state,B=run(g,b).state;assert.equal(rows(A,'e6','noCapture').length,1);assert.equal(rows(A,'g6','noCapture').length,0);assert.equal(rows(B,'g6','noCapture').length,1);assert.equal(B.powerSlots.s.chakram.readyAt,6);assert.equal(A.powerSlots.s.chakram.readyAt,5);const expired=run(A,m('n8','n9')).state;assert.equal(rows(expired,'e6','noCapture').length,0);
 const partner=pos({e4:unit('s','n'),e6:unit('n','n')},{mode:'teams'});assert.ok(!has(partner,a));const blocker=pos({e4:unit('s','n'),e5:unit('s','p'),e6:unit('e','n')});assert.ok(!has(blocker,a));
});
test('forced moves use victim fire immunity not caster; coordinate effects Banshee/Mag/Nyx and swap block',()=>{
 let g=pos({e6:unit('e','p')},{turn:'n',kits:{s:'nezha',n:'mag',e:'nezha'}});flame(g,'e7');flame(g,'e8');assert.ok(has(g,sp('pull','e6','e8')));const h=run(g,sp('pull','e6','e8')).state;assert.equal(h.board.e8.seat,'e');
 g=pos({e6:unit('e','p')},{turn:'n',kits:{s:'nezha',n:'mag',e:'nyx'}});flame(g,'e7');assert.ok(!has(g,sp('pull','e6','e8')));
 g=pos({f6:unit('e','p')},{turn:'n',kits:{s:'nezha',n:'nyx',e:'nezha'}});flame(g,'e6');assert.ok(has(g,sp('mindcontrol','f6','e6')));
 g=pos({f6:unit('e','p')},{turn:'n',kits:{s:'nezha',n:'nyx'}});flame(g,'e6');assert.ok(!has(g,sp('mindcontrol','f6','e6')));
});
test('Halo promotion arrival exact, Sonar bypass/ordinary only; Nyx purge; no illegal rebound check escape',()=>{
 let g=pos({d4:unit('s','n'),e5:unit('e','p')});g=run(g,sp('halo','d4','d4')).state;assert.ok(has(g,m('e5','d4')));assert.ok(!has(g,{...m('e5','d4'),promotion:'q'}));const bounced=run(g,m('e5','d4'));assert.equal(bounced.state.board.e5.type,'p');assert.ok(rows(bounced.state,'e5','immobile').length);
 let f=pos({d4:unit('s','n'),e5:unit('e','p')},{kits:{s:'nezha',e:'banshee'}});f=run(f,sp('halo','d4','d4')).state;add(f,'d4','sonar',true,'e','source-start',2);assert.ok(!has(f,m('e5','d4')));const captured=run(f,{...m('e5','d4'),promotion:'q'});assert.equal(captured.state.board.d4.type,'q');assert.ok(captured.events.some(x=>x.kind==='capture'));assert.equal(rows(captured.state,'d4','immobile').length,0);
 let p=pos({e4:unit('s','n'),e5:unit('e','r')});p=run(p,sp('halo','e4','e4')).state;const cleared=run(p,sp('bolts','e4','e4')).state;assert.equal(rows(cleared,'e4','halo').length,0);
 let check=pos({m8:unit('s','r')});check=run(check,sp('halo','m8','m8')).state;assert.equal(E.fourIsCheck(check,'e'),true);assert.ok(!has(check,m('n8','m8')));check.statusBook={};assert.ok(has(check,m('n8','m8')));
 let king=pos({m8:unit('s','n')});king=run(king,sp('halo','m8','m8')).state;const out=run(king,m('n8','m8'));assert.equal(out.state.board.n8.type,'k');assert.equal(rows(out.state,'n8','immobile').length,0);
});
test('all 8 maps / 2 modes: four experimental Nezhas commit real Halo, 64 casts',()=>{
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES){let g=E.newFourGame({topology,mode,experimentalKits:true,rapid:true,kits:Object.fromEntries(E.FOUR_SEATS.map(s=>[s,'nezha']))});for(let i=0;i<4;i++){const cast=E.fourLegalActions(g).find(a=>a.kind==='spell'&&a.spellId==='halo');assert.ok(cast,`${topology} ${mode}`);g=run(g,cast).state;}assert.equal(g.ply,4);}
});
test('Halo source-start third turn and one active maximum; reflected victim-end next own turn and Lien vital immunity',()=>{
 let g=pos({e4:unit('s','n'),f4:unit('s','n')});g=run(g,sp('halo','e4','e4')).state;
 g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a6')]);assert.equal(rows(g,'e4','halo').length,1);g.powerSlots.s.halo.remaining=1;assert.ok(!has(g,sp('halo','f4','f4')));
 g=walk(g,[m('h1','h2'),m('n9','n8'),m('h14','g14'),m('a6','a7')]);assert.equal(rows(g,'e4','halo').length,1);
 g=walk(g,[m('h2','h1'),m('n8','n9'),m('g14','h14'),m('a7','a6')]);assert.equal(rows(g,'e4','halo').length,0);assert.ok(has(g,sp('halo','f4','f4')));
 let h=pos({e4:unit('s','n'),e5:unit('e','r')});h=run(h,sp('halo','e4','e4')).state;h=run(h,m('e5','e4')).state;h=walk(h,[m('g14','h14'),m('a7','a6'),m('h1','h2')]);assert.equal(h.turn,'e');assert.ok(rows(h,'e5','immobile').length);assert.ok(!E.fourLegalActions(h).some(a=>a.kind==='move'&&a.from==='e5'));h=run(h,m('n8','n9')).state;assert.equal(rows(h,'e5','immobile').length,0);
 const linked=pos({l7:unit('s','b'),m8:unit('e','p')},{kits:{s:'nezha',e:'trinity'}});const active=run(linked,sp('halo','l7','l7')).state;const result=run(active,m('m8','l7'));assert.equal(rows(result.state,'m8','immobile').length,0);assert.ok(result.events.some(x=>x.effect==='haloConsumed'));
});
test('Banshee Boom can push only fire-immune victim into flames, independent of caster; no overwriting',()=>{
 let g=pos({e4:unit('n','n'),e5:unit('e','n')},{turn:'n',kits:{s:'nezha',n:'banshee',e:'nezha'}});flame(g,'e6');assert.ok(has(g,sp('sonicboom','e4','e5')));assert.equal(run(g,sp('sonicboom','e4','e5')).state.board.e6.seat,'e');
 g=pos({e4:unit('n','n'),e5:unit('e','n')},{turn:'n',kits:{s:'nezha',n:'banshee'}});flame(g,'e6');assert.ok(!has(g,sp('sonicboom','e4','e5')));
});
test('EP fire pass immune hostile Nezha may capture; Halo EP absorbs and clears pawn id without capture',()=>{
 let g=pos({e2:unit('s','p',false),f4:unit('e','p')},{kits:{s:'nezha',e:'nezha'}});g=run(g,m('e2','e4')).state;const ep={...m('f4','e3'),enPassant:g.board.e4.id};assert.ok(has(g,ep));assert.equal(run(g,ep).state.board.e4,undefined);
 let h=pos({e4:{...unit('s','p'),id:'ep'},f4:unit('e','p')},{turn:'e',ep:{s:{owner:'s',pawnId:'ep',square:'e4',passed:'e3'}}});add(h,'e4','halo',true,'s','source-start',3);const out=run(h,{...m('f4','e3'),enPassant:'ep'});assert.equal(out.state.board.e4.id,'ep');assert.equal(out.state.board.f4.seat,'e');assert.equal(out.state.ep.s,undefined);assert.ok(!out.events.some(e=>e.kind==='capture'));
});
test('1v1 oracle: Knight jumps fire on intermediate cells but cannot land on a fire',async()=>{
 const C=await import('../public/echiquier/engine.mjs');const g=C.newGame('volt','nezha','7k/8/8/8/3N4/8/8/K7 w - - 0 1',{rapid:true});g.terrain.d5={kind:'fire',owner:'b',until:10};g.terrain.e4={kind:'fire',owner:'b',until:10};assert.ok(C.normalMoves(g,'d4').some(m=>m.to==='e6'));g.terrain.e6={kind:'fire',owner:'b',until:10};assert.ok(!C.normalMoves(g,'d4').some(m=>m.to==='e6'));
});
test('mixed native opening smoke all map/mode/seat rotations, actual four actions / 64 contexts',()=>{
 let count=0,fire=0;for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){const rot=E.FOUR_SEATS.indexOf(firstSeat),kits=Object.fromEntries(E.FOUR_SEATS.map((c,i)=>[c,['nezha','banshee','nyx','harrow'][(i-rot+4)%4]]));let g=E.newFourGame({topology,mode,firstSeat,experimentalKits:true,rapid:true,kits});
  for(let i=0;i<4;i++){const legal=E.fourLegalActions(g),intent=g.kits[g.turn]==='nezha'?(legal.find(x=>x.spellId==='firewalker')??legal.find(x=>x.spellId==='chakram')??legal.find(x=>x.spellId==='halo')??legal[0]):legal.find(x=>x.kind==='spell')??legal[0];assert.ok(intent);const out=run(g,intent);count++;fire+=out.events.filter(x=>x.kind==='fire-placed').length;g=out.state;}
 }assert.equal(count,256);assert.ok(fire>0);
});
test('Halo remote Blade and Artémis distinct, Harrow frozen victim rebound is not a capture/reward',()=>{
 let g=pos({e4:unit('s','n'),e6:unit('e','r')},{kits:{s:'nezha',e:'excalibur'}});g=run(g,sp('halo','e4','e4')).state;const blade=run(g,sp('blade','e6','e4'));assert.equal(blade.state.board.e4,undefined);assert.ok(blade.events.some(e=>e.kind==='capture'));assert.ok(!blade.events.some(e=>e.effect==='haloConsumed'));assert.equal(rows(blade.state,'e6','immobile').length,0);
 let h=pos({e4:unit('s','n'),g6:unit('e','b')},{kits:{s:'nezha',e:'ivara'}});h=run(h,sp('halo','e4','e4')).state;const destruction=run(h,sp('artemis','g6','e4'));assert.equal(destruction.state.board.e4,undefined);assert.ok(!destruction.events.some(e=>e.kind==='capture'||e.effect==='haloConsumed'));
 let b=pos({e4:unit('s','n'),e5:unit('e','r')},{kits:{s:'nezha',e:'harrow'}});b=run(b,sp('halo','e4','e4')).state;add(b,'e4','immobile',true,'e');const bounce=run(b,m('e5','e4'));assert.ok(!bounce.events.some(e=>e.kind==='capture'||e.kind==='refund'));assert.equal(rows(bounce.state,'e5','typedGuard').length,0);
});
test('fire prevents non-Nezha castling transit and new Ivara/Decoy anchors; static map reservations unchanged',()=>{
 let g=pos({g14:unit('n','k',false),d14:unit('n','r',false)},{turn:'n',kits:{s:'nezha',n:'mag'}});const king=E.fourSquareAt('n',4,0),rook=E.fourSquareAt('n',7,0),mid=E.fourSquareAt('n',5,0),dest=E.fourSquareAt('n',6,0);assert.equal(g.board[king].type,'k');assert.equal(g.board[rook].type,'r');assert.ok(has(g,m(king,dest)));flame(g,mid);assert.ok(!has(g,m(king,dest)));
 const a=pos({}, {turn:'n',kits:{s:'nezha',n:'ivara'}});flame(a,'e5');assert.ok(!has(a,sp('zipline','e4','e6')));assert.ok(!has(a,sp('zipline','e5','e6')));
 const d=pos({}, {turn:'n',kits:{s:'nezha',n:'loki'}});flame(d,'e5');assert.ok(!has(d,sp('decoy','e5','e5')));
});
