import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const unit=(seat,type)=>({seat,type,moved:true});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const sp=(spellId,from,to)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to});
const pos=(pieces={},opts={})=>E.createFourPosition({board:{...K,...pieces},topology:'cross',kits:{s:'harrow',e:'trinity',n:'nyx',w:'rhino'},experimentalKits:true,rapid:true,...opts});
const has=(g,intent)=>E.fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
function run(g,intent){const before=JSON.stringify(g),out=E.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify(intent));assert.equal(JSON.stringify(g),before);return out;}
function add(g,s,kind,value=true,source='s',clock='victim-end',duration=1){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,clock,duration});}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces){const board=Object.fromEntries(Object.entries({...K,...pieces}).map(([s,p])=>[rotate(s,i),{...p,seat:p.seat===null?null:c(p.seat,i)}]));return E.createFourPosition({board,mode,topology:'cross',turn:c('s',i),kits:Object.fromEntries([['s','harrow'],['e','trinity'],['n','nyx'],['w','rhino']].map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const s=x=>rotate(x,i),seat=c('s',i),enemy=c('e',i),cast=(id,from,to)=>sp(id,s(from),s(to));
 test(`${mode} rotation ${i}: Condemn orthogonal clear first hostile, retains attack`,()=>{
  const g=fixture(i,mode,{e4:unit('s','r'),e6:unit('e','n'),e7:unit('w','p')});assert.ok(!has(g,cast('condemn','e4','e7')));
  const h=run(g,cast('condemn','e4','e6')).state;assert.ok(rows(h,s('e6'),'immobile').length);assert.ok(!E.fourLegalActions(h).some(a=>a.kind==='move'&&a.from===s('e6')));assert.equal(h.powerSlots[seat].condemn.remaining,2);assert.equal(h.powerSlots[seat].condemn.readyAt,4);
 });
 test(`${mode} rotation ${i}: Penance consumes pawn, refunds charge/Cooldown/ultimate unlock`,()=>{
  const g=fixture(i,mode,{e4:unit('s','p')});g.powerSlots[seat].condemn.remaining=1;g.powerSlots[seat].condemn.readyAt=5;g.powerSlots[seat].pact.unlockAt=11;g.powerSlots[seat].pact.readyAt=11;
  const out=run(g,cast('penance','e4','e4'));const h=out.state;assert.equal(h.board[s('e4')],undefined);assert.equal(h.powerSlots[seat].condemn.remaining,2);assert.equal(h.powerSlots[seat].condemn.readyAt,3);assert.equal(h.powerSlots[seat].pact.unlockAt,9);assert.equal(h.powerSlots[seat].pact.readyAt,9);assert.equal(h.powerSlots[seat].penance.readyAt,5);assert.ok(!out.events.some(e=>e.kind==='capture'));
 });
 test(`${mode} rotation ${i}: Pacte absolute guard then capture drawback`,()=>{
  const g=fixture(i,mode,{e4:unit('s','r'),f4:unit('s','n'),e5:unit('e','r')});const h=run(g,cast('pact','e4','f4')).state;
  for(const at of ['e4','f4']){assert.equal(rows(h,s(at),'absoluteGuard').length,1);assert.equal(rows(h,s(at),'noCapture').length,1);}assert.ok(!has(h,m(s('e5'),s('e4'))));
 });
 test(`${mode} rotation ${i}: passive true capture of frozen target protects from hostile minor not heavy`,()=>{
  const g=fixture(i,mode,{e4:unit('s','r'),e5:unit('e','p'),f7:unit('e','n'),d5:unit('e','r')});add(g,s('e5'),'immobile',true,seat);
  const h=run(g,m(s('e4'),s('e5'))).state;assert.equal(rows(h,s('e5'),'typedGuard').length,1);assert.ok(!has(h,m(s('f7'),s('e5'))));assert.ok(has(h,m(s('d5'),s('e5'))));
 });
}
 test('Condemn against linked Trinity pawn consumes spell but no effective immobilisation',()=>{
  const g=pos({j7:unit('s','r'),m7:unit('e','p')});const out=run(g,sp('condemn','j7','m7'));assert.equal(out.state.powerSlots.s.condemn.remaining,2);assert.equal(rows(out.state,'m7','immobile').length,0);assert.ok(has(out.state,m('m7','l7')));
 });
 test('Passive does not reward absorb rebound, immune linked pawn or decoy',()=>{
  const g=pos({e4:unit('s','r'),e5:unit('w','n')});add(g,'e5','immobile');add(g,'e5','absorb',true,'w','source-start',3);const out=run(g,m('e4','e5'));assert.ok(!out.events.some(e=>e.kind==='capture'));assert.equal(rows(out.state,'e4','typedGuard').length,0);
  const h=pos({j7:unit('s','r'),m7:unit('e','p')});add(h,'m7','immobile');assert.equal(rows(run(h,m('j7','m7')).state,'m7','typedGuard').length,0);
 });
 test('Penance exposed own king and partner unsafe; sacrifice clears identity/EP/status',()=>{
  const g=pos({h3:unit('s','p'),h4:unit('e','r')});assert.ok(!has(g,sp('penance','h3','h3')));
  const h=pos({e4:{...unit('s','p'),id:'p'}},{ep:{s:{owner:'s',pawnId:'p',square:'e4',passed:'e3'}}});add(h,'e4','noCapture',true,'e');const result=run(h,sp('penance','e4','e4'));assert.equal(result.state.ep.s,undefined);assert.equal(result.state.statusBook.p,undefined);
 });
const walk=(g,actions)=>actions.reduce((s,a)=>run(s,a).state,g);
test('Pacte lasts before next personal turn, then exact one turn noCapture; ordinary choice/mobility and attacks retained',()=>{
 let g=pos({e4:unit('s','n'),f4:unit('s','r'),e5:unit('w','p')});g=run(g,sp('pact','e4','f4')).state;
 g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a6')]);assert.equal(g.turn,'s');assert.equal(rows(g,'e4','absoluteGuard').length,0);assert.equal(rows(g,'e4','noCapture').length,1);assert.ok(has(g,m('e4','d6')));
 g=run(g,m('e4','d6')).state;assert.equal(rows(g,'d6','noCapture').length,0);assert.equal(rows(g,'f4','noCapture').length,0);
 const q=pos({e4:unit('s','r'),e5:unit('e','p')});add(q,'e4','noCapture',true,'s','victim-end',2);assert.ok(!has(q,m('e4','e5')));assert.ok(has(q,m('e4','d4')));
 const check=pos({h4:unit('e','r')},{kits:{s:'harrow',e:'harrow'}});add(check,'h4','noCapture',true,'e');assert.equal(E.fourIsCheck(check,'s'),true);
});
test('Pacte guard blocks ordinary king and remote Blade; Sonar bypass classical only, Nyx purge not drawback',()=>{
 let g=pos({e4:unit('s','p'),e5:unit('e','r'),e6:unit('w','n'),f5:unit('n','n')},{kits:{s:'harrow',e:'banshee',n:'nyx',w:'excalibur'}});g=run(g,sp('pact','e4','e4')).state;
 assert.ok(!has(g,m('e5','e4')));add(g,'e4','sonar',true,'e','source-start',2);assert.ok(has(g,m('e5','e4')));const r=run(g,m('e5','e4'));assert.ok(r.events.some(e=>e.kind==='capture'));
 const remote=structuredClone(g);remote.turn='w';remote.ready=true;delete remote.board.e5;assert.ok(!has(remote,sp('blade','e6','e4')));
 const nyx=structuredClone(g);nyx.turn='n';nyx.ready=true;const purged=run(nyx,sp('bolts','e4','e4')).state;assert.equal(rows(purged,'e4','absoluteGuard').length,0);assert.equal(rows(purged,'e4','noCapture').length,1);
 let king=pos({n8:undefined,g5:unit('s','p'),h6:unit('e','k')},{kits:{s:'harrow'}});king=run(king,sp('pact','g5','g5')).state;assert.ok(!has(king,m('h6','g5')));king.statusBook={};assert.ok(has(king,m('h6','g5')));
});
test('Artémis destruction (not capture) of protected Harrow piece is not a guard or reward event',()=>{
 let g=pos({e4:unit('s','n'),g6:unit('e','b')},{kits:{s:'harrow',e:'ivara'}});g=run(g,sp('pact','e4','e4')).state;
 const h=run(g,sp('artemis','g6','e4'));assert.equal(h.state.board.e4,undefined);assert.ok(h.events.some(e=>e.kind==='destroy'));assert.ok(!h.events.some(e=>e.kind==='capture'||e.kind==='refund'));
});
test('Loki decoy capture as Harrow has no Surbouclier even with synthetic immobilisation marker',()=>{
 let g=pos({e4:unit('s','r')},{turn:'e',kits:{s:'harrow',e:'loki'}});g=run(g,sp('decoy','e5','e5')).state;g=walk(g,[m('g14','h14'),m('a7','a6')]);assert.equal(g.turn,'s');add(g,'e5','immobile',true,'s');const out=run(g,m('e4','e5'));assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.equal(rows(out.state,'e5','typedGuard').length,0);
});
test('Harrow passive genuine legacy Blind and expiry; ordinary king capture excluded',()=>{
 let g=pos({e4:unit('s','r'),e5:unit('e','p')});g.effects[g.board.e5.id]={blind:{s:1}};g=run(g,m('e4','e5')).state;assert.ok(rows(g,'e5','typedGuard').length);g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a6')]);assert.equal(rows(g,'e5','typedGuard').length,0);
 const king=pos({h2:unit('e','p')});add(king,'h2','immobile');const out=run(king,m('h1','h2'));assert.equal(rows(out.state,'h2','typedGuard').length,0);
});
test('Penance own partner and royal safety, caps/floor; Condemn exact Banshee tax, no source/pawn range cheat',()=>{
 const partner=pos({g10:unit('e','r'),g12:unit('s','p')},{mode:'teams'});assert.equal(E.fourIsCheck(partner,'n'),false);assert.ok(!has(partner,sp('penance','g12','g12')));
 const g=pos({e4:unit('s','p'),f4:unit('s','r'),f6:unit('e','b')},{kits:{s:'harrow',e:'banshee'}});assert.equal(run(g,sp('condemn','f4','f6')).state.powerSlots.s.condemn.readyAt,5);
 g.powerSlots.s.pact.unlockAt=1;g.powerSlots.s.pact.readyAt=1;const h=run(g,sp('penance','e4','e4')).state;assert.equal(h.powerSlots.s.pact.unlockAt,1);assert.equal(h.powerSlots.s.condemn.remaining,3);assert.ok(!has(g,sp('pact','h1','h1')));
});
test('all 8 maps / 2 modes: four experimental Harrows commit actual Penance, 64 commits',()=>{
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES){let g=E.newFourGame({topology,mode,experimentalKits:true,rapid:true,kits:Object.fromEntries(E.FOUR_SEATS.map(s=>[s,'harrow']))});for(let i=0;i<4;i++){const cast=E.fourLegalActions(g).find(a=>a.kind==='spell'&&a.spellId==='penance');assert.ok(cast,`${topology} ${mode}`);g=run(g,cast).state;}assert.equal(g.ply,4);}
});
test('Condemn no king/partner/source immobilised, no diagonal or range-four; Pact own one or two excluding Queen/King',()=>{
 const g=pos({e4:unit('s','p'),e5:unit('n','p'),e6:unit('e','p'),f4:unit('s','q'),d4:unit('s','n'),h5:unit('s','n')},{mode:'teams'});assert.ok(!has(g,sp('condemn','e4','e5')));assert.ok(!has(g,sp('condemn','e4','e6')));assert.ok(!has(g,sp('condemn','h1','e5')));assert.ok(has(g,sp('pact','e4','e4')));assert.ok(has(g,sp('pact','e4','d4')));assert.ok(!has(g,sp('pact','e4','h5')));assert.ok(!has(g,sp('pact','e4','f4')));assert.ok(!has(g,sp('pact','e4','e5')));
 const clear=pos({e4:unit('s','r'),e6:unit('e','p')});assert.ok(has(clear,sp('condemn','e4','e6')));add(clear,'e4','immobile',true,'e');assert.ok(!has(clear,sp('condemn','e4','e6')));
 const ring=pos({e6:unit('s','r'),j6:unit('e','p')},{topology:'ring'});assert.ok(!has(ring,sp('condemn','e6','j6')));
});
test('1v1 oracle: Condemn linked Trinity pawn is legal/consumed, immunity prevents frozen state',async()=>{
 const C=await import('../public/echiquier/engine.mjs');const g=C.newGame('harrow','trinity','4k3/3p4/8/3R4/8/8/8/K7 w - - 0 1',{rapid:true});assert.ok(C.spellActions(g,'condemn','d5').some(x=>x.to==='d7'));assert.ok(C.playSpell(g,'condemn','d5','d7'));assert.equal(g.slots.w.condemn.remaining,2);assert.equal(C.stunnedAt(g,'d7'),false);assert.ok(C.normalMoves(g,'d7').length);
});
