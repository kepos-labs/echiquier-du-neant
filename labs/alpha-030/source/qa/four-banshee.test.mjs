import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const unit=(seat,type)=>({seat,type,moved:true});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const sp=(spellId,from,to)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to});
const pos=(pieces={},opts={})=>E.createFourPosition({board:{...K,...pieces},topology:'cross',kits:{s:'banshee',e:'rhino',n:'mag',w:'trinity'},experimentalKits:true,rapid:true,...opts});
const has=(g,intent)=>E.fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
function run(g,intent){const before=JSON.stringify(g),out=E.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify(intent));assert.equal(JSON.stringify(g),before);return out;}
function add(g,s,kind,value=true,source='s',clock='source-start',duration=2){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,clock,duration});}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces){const board=Object.fromEntries(Object.entries({...K,...pieces}).map(([s,p])=>[rotate(s,i),{...p,seat:p.seat===null?null:c(p.seat,i)}]));return E.createFourPosition({board,mode,topology:'cross',turn:c('s',i),kits:Object.fromEntries([['s','banshee'],['e','rhino'],['n','mag'],['w','trinity']].map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const s=x=>rotate(x,i),seat=c('s',i),cast=(id,from,to)=>sp(id,s(from),s(to));
 test(`${mode} rotation ${i}: Sonic Boom pushes far first, mixed hostiles and identity`,()=>{
  const g=fixture(i,mode,{e4:unit('s','r'),e5:unit('e','p'),e6:unit('w','n')});
  const out=run(g,cast('sonicboom','e4','e5'));assert.equal(out.state.board[s('e7')].id,g.board[s('e6')].id);assert.equal(out.state.board[s('e6')].id,g.board[s('e5')].id);assert.equal(out.state.board[s('e5')],undefined);assert.equal(out.state.powerSlots[seat].sonicboom.remaining,2);assert.equal(out.state.powerSlots[seat].sonicboom.readyAt,4);
 });
 test(`${mode} rotation ${i}: Sonar bypass typed guard and absorb only on actual classical capture`,()=>{
  let g=fixture(i,mode,{e4:unit('s','r'),e5:unit('e','n')});add(g,s('e5'),'guard',['r'],c('e',i));add(g,s('e5'),'absorb',true,c('e',i));
  const unchanged=structuredClone(g);assert.ok(!has(unchanged,m(s('e4'),s('e5'))));
  g=run(g,cast('sonar','e5','e5')).state;assert.equal(rows(g,s('e5'),'sonar')[0].source,seat);assert.equal(rows(g,s('e5'),'absorb').length,1);assert.equal(rows(g,s('e5'),'guard').length,1);
  g.turn=seat;g.ready=true;g.powerSlots[seat].sonicboom.readyAt=8;assert.ok(has(g,m(s('e4'),s('e5'))));
  const out=run(g,m(s('e4'),s('e5')));assert.equal(out.state.board[s('e5')].seat,seat);assert.ok(out.events.some(x=>x.kind==='capture'));assert.ok(!out.events.some(x=>x.effect==='absorbConsumed'));assert.equal(out.state.powerSlots[seat].sonicboom.readyAt,7);
 });
 test(`${mode} rotation ${i}: Silence blocks every hostile personally, partner not silenced`,()=>{
  const g=fixture(i,mode,{m8:unit('e','n'),g13:unit('n','p'),b7:unit('w','p')});
  const out=run(g,cast('silence','h1','h1'));const h=out.state;
  for(const [where,other] of [['n8','e'],['g14','n'],['a7','w']])assert.equal(rows(h,s(where),'silence').length,mode==='teams'&&other==='n'?0:1);
  assert.ok(E.fourLegalActions(h).every(a=>a.kind!=='spell'));assert.ok(E.fourLegalActions(h).some(a=>a.kind==='move'));assert.equal(h.powerSlots[seat].silence.remaining,0);
 });
}
 test('passive: hostile direct target near own bishop taxed, incidental global not taxed, multiple Banshees cap +1',()=>{
  const g=pos({e6:unit('s','p'),f6:unit('s','b'),e5:unit('w','p'),f5:unit('w','q'),d6:unit('e','n')},{turn:'e',kits:{s:'banshee',e:'nyx',w:'banshee'}});
  const h=run(g,sp('bolts','e6','e5')).state;assert.equal(h.powerSlots.e.bolts.readyAt,6);
  const k=run(g,sp('chaos','n8','n8')).state;assert.equal(k.powerSlots.e.chaos.readyAt,1);
 });
 test('Sonar noCapture still blocks, mark is source specific, not a purge',()=>{
  let g=pos({e4:unit('s','r'),e5:unit('e','n')});g=run(g,sp('sonar','e5','e5')).state;g.turn='s';g.ready=true;add(g,'e4','noCapture',true,'e','victim-end');assert.ok(!has(g,m('e4','e5')));
 });
 test('Sonic Boom may not expose own king or previously safe partner',()=>{
  const g=pos({h4:unit('e','r'),h3:unit('e','n'),g3:unit('s','r')});assert.equal(E.fourIsCheck(g,'s'),false);assert.ok(!has(g,sp('sonicboom','g3','h3')));
 });
const walk=(g,actions)=>actions.reduce((s,a)=>run(s,a).state,g);
test('Silence exact victim turns with actual laps, CD countdown and independent second hostile source',()=>{
 let g=pos({m8:unit('e','n'),g13:unit('n','p'),b7:unit('w','p')});g.powerSlots.e.rhinocharge.readyAt=1;
 g=run(g,sp('silence','h1','h1')).state;assert.ok(!has(g,sp('ironskin','m8','m8')));
 g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a6'),m('h1','h2')]);assert.equal(g.turn,'e');assert.equal(E.fourPowerStatus(g,'e').find(p=>p.id==='rhinocharge').wait,0);assert.ok(!has(g,sp('ironskin','m8','m8')));
 add(g,'n8' in g.board?'n8':'n9','silence',true,'w','victim-end',3);
 g=walk(g,[m('n9','n8'),m('h14','g14'),m('a6','a7'),m('h2','h1')]);assert.equal(g.turn,'e');assert.equal(rows(g,'n8','silence').length,1);assert.equal(rows(g,'n8','silence')[0].source,'w');assert.ok(!has(g,sp('ironskin','m8','m8')));
 const dropped=E.forfeitFourSeat(g,'w');assert.ok(dropped.ok);assert.ok(has(dropped.state,sp('ironskin','m8','m8')));
});
test('Sonar exact two source starts, persists through other Nyx purge, no partner/third-camp bypass',()=>{
 let g=pos({e5:unit('e','n'),e4:unit('s','n'),d5:unit('w','r')},{kits:{s:'banshee',n:'nyx',w:'trinity'}});add(g,'e5','guard',['r','n'],'e');
 g=run(g,sp('sonar','e5','e5')).state;assert.ok(rows(g,'e5','sonar').length);const outsider=structuredClone(g);outsider.turn='w';outsider.ready=true;assert.ok(!has(outsider,m('d5','e5')));
 g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a6')]);assert.equal(g.turn,'s');assert.ok(rows(g,'e5','sonar').length);
 g=walk(g,[m('h1','h2'),m('n9','n8'),m('h14','g14'),m('a6','a7')]);assert.equal(g.turn,'s');assert.equal(rows(g,'e5','sonar').length,0);
 const marked=pos({e5:unit('e','n'),e4:unit('s','n'),d5:unit('n','r')},{kits:{s:'banshee',n:'nyx'}});add(marked,'e5','sonar',true,'s');add(marked,'e5','guard',['n'],'e');marked.turn='n';marked.ready=true;
 const result=run(marked,sp('bolts','e5','e5')).state;assert.equal(rows(result,'e5','guard').length,0);assert.equal(rows(result,'e5','sonar').length,1);
});
test('Sonar bypasses legacy Parade on ordinary pawn including EP; remote Blade remains blocked and no Sonar reward',()=>{
 let g=pos({e4:unit('s','p'),f4:{...unit('e','p'),id:'ep'},g5:unit('w','p')},{kits:{s:'banshee',e:'excalibur',w:'excalibur'},ep:{e:{owner:'e',pawnId:'ep',square:'f4',passed:'f5'}}});
 g.effects.ep={parade:{s:1,w:1}};add(g,'f4','sonar',true,'s');
 const h=run(g,{...m('e4','f5'),enPassant:'ep'}).state;assert.equal(h.board.f4,undefined);assert.equal(h.board.f5.seat,'s');assert.equal(h.ep.e,undefined);
 const r=pos({e5:unit('e','p'),e4:unit('w','p')},{turn:'w',kits:{s:'banshee',e:'excalibur',w:'excalibur'}});r.effects[r.board.e5.id]={parade:{w:1}};add(r,'e5','sonar',true,'s');assert.ok(!has(r,sp('blade','e4','e5')));
});
test('Sonic Boom rejects partner-only, force immunity, king/void and immobilized initiator; positive control',()=>{
 const g=pos({f12:unit('s','r'),g12:unit('e','p'),g10:unit('e','r')},{mode:'teams'});assert.equal(E.fourIsCheck(g,'n'),false);assert.ok(!has(g,sp('sonicboom','f12','g12')));
 const positive=structuredClone(g);delete positive.board.g10;assert.ok(has(positive,sp('sonicboom','f12','g12')));
 const ally=pos({e4:unit('s','r'),e5:unit('n','p')},{mode:'teams'});assert.ok(!has(ally,sp('sonicboom','e4','e5')));
 const immune=pos({e4:unit('s','r'),e5:unit('e','p')});add(immune,'e5','forceImmune',true,'e');assert.ok(!has(immune,sp('sonicboom','e4','e5')));immune.statusBook={};add(immune,'e4','immobile',true,'e','victim-end');assert.ok(!has(immune,sp('sonicboom','e4','e5')));
 const ring=pos({e6:unit('s','r'),h6:undefined},{topology:'ring'});assert.ok(!has(ring,sp('sonicboom','e6','f6')));
});
test('Sonar and Silence do not change actual royal attacks, cannot evade check',()=>{
 const g=pos({h4:unit('e','r')});assert.equal(E.fourIsCheck(g,'s'),true);assert.ok(!has(g,sp('sonar','h4','h4')));assert.ok(!has(g,sp('silence','h1','h1')));
});
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++)test(`${mode} rotation ${i}: Onde sourde applies to directly targeted Banshee bishop, never indirect blast`,()=>{
 const seat=c('s',i),p=c('e',i),s=x=>rotate(x,i);let g=fixture(i,mode,{e5:unit('s','p'),f5:unit('s','b'),e6:unit('e','n')});g.turn=p;g.ready=true;
 const out=run(g,sp('rhinocharge',s('e6'),s('e5')));assert.equal(out.state.powerSlots[p].rhinocharge.readyAt,5);const noTax=run(g,sp('stomp',s('e6'),s('e6')));assert.equal(noTax.state.powerSlots[p].stomp.readyAt,1);assert.equal(out.state.board[s('e4')].seat,seat);
});
test('all 8 maps / 2 modes: four experimental Banshees commit real casts, at least one full lap',()=>{
 for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES){let g=E.newFourGame({topology,mode,experimentalKits:true,rapid:true,kits:Object.fromEntries(E.FOUR_SEATS.map(s=>[s,'banshee']))});for(let i=0;i<4;i++){const cast=E.fourLegalActions(g).find(a=>a.kind==='spell'&&a.spellId==='sonar');assert.ok(cast,`${topology} ${mode}`);g=run(g,cast).state;}assert.equal(g.ply,4);}
});
