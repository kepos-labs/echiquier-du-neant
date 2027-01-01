import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const unit=(seat,type,moved=true)=>({seat,type,moved});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to});
const pos=(pieces={},opts={})=>E.createFourPosition({board:{...K,...pieces},topology:'cross',kits:{s:'cyte09',e:'nyx',n:'mag',w:'trinity'},experimentalKits:true,rapid:true,...opts});
const has=(g,intent)=>E.fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
function run(g,intent){const before=JSON.stringify(g),out=E.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify(intent));assert.equal(JSON.stringify(g),before);return out;}
function add(g,s,kind,value=true,source='s',clock='victim-end',duration=1){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,clock,duration});}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces){const board=Object.fromEntries(Object.entries({...K,...pieces}).map(([s,p])=>[rotate(s,i),{...p,seat:p.seat===null?null:c(p.seat,i)}]));return E.createFourPosition({board,mode,topology:'cross',turn:c('s',i),kits:Object.fromEntries([['s','cyte09'],['e','nyx'],['n','mag'],['w','trinity']].map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const s=x=>rotate(x,i),seat=c('s',i),enemy=c('e',i),cast=(id,from,to=from)=>sp(id,s(from),s(to));
 test(`${mode} rotation ${i}: Seek pierce one unit classical, exact identity target and no movement of obstacle`,()=>{
  let g=fixture(i,mode,{e3:unit('s','r'),e4:unit('s','p'),e6:unit('e','n')});assert.ok(!has(g,m(s('e3'),s('e6'))));g=run(g,cast('seek','e3','e6')).state;assert.ok(rows(g,s('e6'),'cyteMark').length);const cpy=structuredClone(g);cpy.turn=seat;cpy.ready=true;const out=run(cpy,m(s('e3'),s('e6')));assert.equal(out.state.board[s('e4')].seat,seat);assert.equal(out.state.board[s('e6')].id,cpy.board[s('e3')].id);assert.ok(out.events.some(x=>x.kind==='capture'));
 });
 test(`${mode} rotation ${i}: Resupply bypass nonabsolute protective status, freeze true hostile adjacent only`,()=>{
  let g=fixture(i,mode,{e3:unit('s','r'),e6:unit('e','n'),f6:unit('e','p'),d6:unit('w','p')});add(g,s('e6'),'absorb',true,enemy,'source-start',3);g=run(g,cast('resupply','e3')).state;assert.ok(rows(g,s('e3'),'ammo').length);g.turn=seat;g.ready=true;
  const out=run(g,m(s('e3'),s('e6'))),h=out.state;assert.equal(h.board[s('e6')].id,g.board[s('e3')].id);assert.equal(rows(h,s('e6'),'ammo').length,0);assert.ok(rows(h,s('f6'),'immobile').length);assert.ok(rows(h,s('d6'),'immobile').length);assert.ok(!out.events.some(x=>x.effect==='absorbConsumed'));
 });
 test(`${mode} rotation ${i}: Neutralize through one blocker destroys minor without capture or refund`,()=>{
  const g=fixture(i,mode,{e3:unit('s','n'),e4:unit('s','p'),e6:unit('e','n')});const out=run(g,cast('neutralize','e3','e6'));assert.equal(out.state.board[s('e6')],undefined);assert.equal(out.state.board[s('e3')].id,g.board[s('e3')].id);assert.ok(out.events.some(x=>x.kind==='destroy'));assert.ok(!out.events.some(x=>x.kind==='capture'||x.kind==='refund'));
 });
 test(`${mode} rotation ${i}: passive effective capture range3 reduces cooldown but not unlock`,()=>{
  const g=fixture(i,mode,{e3:unit('s','r'),e6:unit('e','n')});g.powerSlots[seat].seek.readyAt=8;g.powerSlots[seat].neutralize.unlockAt=10;g.powerSlots[seat].neutralize.readyAt=10;
  const out=run(g,m(s('e3'),s('e6'))),h=out.state;assert.equal(h.powerSlots[seat].seek.readyAt,7);assert.equal(h.powerSlots[seat].neutralize.readyAt,10);assert.ok(out.events.some(e=>e.effect==='cyteRefund'));
 });
}
const walk=(g,actions)=>actions.reduce((s,a)=>run(s,a).state,g);
const mark=(g,s,source='s')=>add(g,s,'cyteMark',true,source,'source-start',2);
const ammo=(g,s,source='s')=>add(g,s,'ammo',true,source,'victim-end',3);
test('Seek source start exact, identity after forced move, no sharing, king anchor and frozen source',()=>{
 let g=pos({e3:unit('s','r'),e4:unit('s','p'),e6:unit('e','n')});g=run(g,sp('seek','e3','e6')).state;g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a8')]);assert.equal(g.turn,'s');assert.ok(rows(g,'e6','cyteMark').length);g=walk(g,[m('h1','h2'),m('n9','n8'),m('h14','g14'),m('a8','a7')]);assert.equal(rows(g,'e6','cyteMark').length,0);
 const other=pos({e3:unit('s','r'),e4:unit('s','p'),e6:unit('e','n')},{kits:{s:'cyte09',w:'cyte09'}});mark(other,'e6','w');assert.ok(!has(other,m('e3','e6')));
 const k=pos({h3:unit('e','n')});assert.ok(has(k,sp('seek','h1','h3')));const frozen=pos({e3:unit('s','r'),e6:unit('e','n')});add(frozen,'e3','immobile',true,'e');assert.ok(has(frozen,sp('seek','e3','e6')));assert.ok(!has(frozen,sp('neutralize','e3','e6')));
 const moved=pos({e3:unit('s','r'),e5:unit('e','p')},{kits:{s:'cyte09',n:'nyx'},turn:'n'});mark(moved,'e5');const h=run(moved,sp('mindcontrol','e5','e6')).state;assert.equal(rows(h,'e6','cyteMark')[0].source,'s');
});
test('piercing through partner/statue/decoy/glass only one; never King/two blockers/void/cluster/fire, no attack extension',()=>{
 const partner=pos({e3:unit('s','r'),e4:unit('n','p'),e6:unit('e','n')},{mode:'teams'});mark(partner,'e6');assert.ok(has(partner,m('e3','e6')));assert.equal(run(partner,m('e3','e6')).state.board.e4.seat,'n');
 const statue=pos({e3:unit('s','r'),e4:unit(null,'p'),e6:unit('e','n')});mark(statue,'e6');assert.ok(has(statue,m('e3','e6')));
 const glass=pos({e3:unit('s','r'),e6:unit('e','n')},{kits:{s:'cyte09',e:'gara'}});glass.glassWalls.push({square:'e4',owner:'e',expiresAt:2});mark(glass,'e6');const hit=run(glass,m('e3','e6'));assert.equal(hit.state.glassWalls.length,1);
 let token=pos({e3:unit('s','r'),e6:unit('e','n')},{turn:'e',kits:{s:'cyte09',e:'loki'}});token=run(token,sp('decoy','e4')).state;token.turn='s';token.ready=true;mark(token,'e6');assert.ok(has(token,m('e3','e6')));assert.ok(run(token,m('e3','e6')).state.board.e4.token);
 const two=pos({e3:unit('s','r'),e4:unit('s','p'),e5:unit('w','p'),e6:unit('e','n')});mark(two,'e6');assert.ok(!has(two,m('e3','e6')));assert.ok(!has(two,sp('neutralize','e3','e6')));
 const king=pos({h1:undefined,e4:unit('s','k'),e3:unit('s','r'),e6:unit('e','n')});mark(king,'e6');assert.ok(!has(king,m('e3','e6')));assert.ok(!has(king,sp('neutralize','e3','e6')));
 const ring=pos({e6:unit('s','r'),j6:unit('e','n')},{topology:'ring'});mark(ring,'j6');assert.ok(!has(ring,m('e6','j6')));
 const cluster=pos({b4:unit('s','b'),d2:unit('e','n')},{topology:'fortified'});mark(cluster,'d2');assert.ok(!has(cluster,m('b4','d2')));
 const flame=pos({e3:unit('s','r'),e6:unit('e','n')},{kits:{s:'cyte09',e:'nezha'}});flame.fires.e4={owner:'e',expiresAt:1};mark(flame,'e6');assert.ok(!has(flame,m('e3','e6')));assert.ok(!has(flame,sp('neutralize','e3','e6')));assert.ok(has(flame,sp('seek','e3','e6')));
 const royal=pos({n8:undefined,e8:unit('e','k'),e3:unit('s','r'),e4:unit('s','p')});mark(royal,'e8');assert.equal(E.fourIsCheck(royal,'e'),false);assert.ok(!has(royal,m('e3','e8')));assert.ok(!has(royal,sp('seek','e3','e8')));
});
test('marked capture obeys class ray and actual range caps; own or previously safe partner check never opened',()=>{
 const cap=pos({e3:unit('s','r'),e4:unit('s','p'),e6:unit('e','n')});mark(cap,'e6');add(cap,'e3','rangeCap',2,'e');assert.ok(!has(cap,m('e3','e6')));
 const wrong=pos({e3:unit('s','b'),e4:unit('s','p'),e6:unit('e','n')});mark(wrong,'e6');assert.ok(!has(wrong,m('e3','e6')));
 const own=pos({h3:unit('s','r'),h5:unit('e','r'),f3:unit('s','p'),e3:unit('e','n')});mark(own,'e3');assert.equal(E.fourIsCheck(own,'s'),false);assert.ok(!has(own,m('h3','e3')));const safe=structuredClone(own);delete safe.board.h5;assert.ok(has(safe,m('h3','e3')));
 const ally=pos({g10:unit('e','r'),g12:unit('s','r'),h12:unit('s','p'),j12:unit('e','n')},{mode:'teams'});mark(ally,'j12');assert.equal(E.fourIsCheck(ally,'n'),false);assert.ok(!has(ally,m('g12','j12')));
});
test('Resupply only ordinary nonabsolute bypass: absolute/invulnerable/noCapture stay blocked, real Elude/Parade/Halo bypass',()=>{
 for(const type of ['absoluteGuard','invulnerable']){const g=pos({e3:unit('s','r'),e6:unit('e','n')});ammo(g,'e3');add(g,'e6',type,true,'e','source-start',2);assert.ok(!has(g,m('e3','e6')));assert.equal(rows(g,'e3','ammo').length,1);}
 const prohib=pos({e3:unit('s','r'),e6:unit('e','n')});ammo(prohib,'e3');add(prohib,'e3','noCapture',true,'e');assert.ok(!has(prohib,m('e3','e6')));
 const close=pos({e3:unit('s','r'),e4:unit('e','n')},{kits:{s:'cyte09',e:'baruuk'}});add(close,'e4','elude',true,'e','source-start',2);assert.ok(!has(close,m('e3','e4')));ammo(close,'e3');assert.ok(has(close,m('e3','e4')));
 const halo=pos({e3:unit('s','p'),f4:unit('e','n')},{kits:{s:'cyte09',e:'nezha'}});add(halo,'f4','halo',true,'e','source-start',3);halo.effects[halo.board.f4.id]={parade:{s:1}};ammo(halo,'e3');const out=run(halo,m('e3','f4'));assert.equal(out.state.board.f4.seat,'s');assert.ok(!out.events.some(x=>x.effect==='haloConsumed'));assert.equal(rows(out.state,'f4','immobile').length,0);
});
test('Ammo next two own windows exactly, no second activation, ward/sacrifice/destroy do not consume',()=>{
 let g=pos({e3:unit('s','r'),e6:unit('e','n'),f6:unit('e','p'),e7:unit('e','p')});g=run(g,sp('resupply','e3')).state;g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a8')]);assert.ok(rows(g,'e3','ammo').length);g=walk(g,[m('h1','h2'),m('n9','n8'),m('h14','g14'),m('a8','a7')]);assert.equal(g.turn,'s');assert.ok(rows(g,'e3','ammo').length);
 const expired=walk(g,[m('h2','h1')]);assert.equal(rows(expired,'e3','ammo').length,0);const hit=run(g,m('e3','e6'));assert.ok(rows(hit.state,'f6','immobile').length);assert.equal(rows(hit.state,'e6','ammo').length,0);
 let d=pos({e3:unit('s','r'),e6:unit('e','n')});ammo(d,'e3');const destroyed=run(d,sp('neutralize','e3','e6')).state;assert.ok(rows(destroyed,'e3','ammo').length);
});
test('Neutralize rook purge exact active protections, Loki lateral and Trinity half conditional, Fury immunity preserved',()=>{
 let g=pos({e6:unit('s','n'),e4:unit('e','r')},{kits:{s:'cyte09',e:'loki'}});add(g,'e4','absoluteGuard',true,'e','source-start',2);g.effects[g.board.e4.id]={parade:{s:1}};
 const h=run(g,sp('neutralize','e6','e4')).state;assert.equal(rows(h,'e4','absoluteGuard').length,0);assert.equal(rows(h,'e4','immobile').length,1);assert.equal(h.lokiStripped[g.board.e4.id],'e4');assert.equal(h.effects[g.board.e4.id],undefined);
 const fury=pos({e6:unit('s','n'),e4:unit('e','r')},{kits:{s:'cyte09',e:'valkyr'}});add(fury,'e4','fury',true,'e','source-start',2);const f=run(fury,sp('neutralize','e6','e4')).state;assert.equal(rows(f,'e4','fury').length,1);assert.equal(rows(f,'e4','immobile').length,0);
 for(const [from,to,active] of [['b5','b8',false],['j5','j8',true]]){const t=pos({[from]:unit('s','n'),[to]:unit('e','r')},{kits:{s:'cyte09',e:'trinity'}});add(t,to,'halfGuard',['p','n','b'],'e','source-start',1);const out=run(t,sp('neutralize',from,to));assert.equal(rows(out.state,to,'halfGuard').length,active?0:1);assert.ok(rows(out.state,to,'immobile').length);}
});
test('Ammo EP capture uses actual pawn square for adjacent freeze; promotion through absorb is genuine and required',()=>{
 const g=pos({e4:unit('s','p'),f4:{...unit('e','p'),id:'ep'},g4:unit('w','p')},{ep:{e:{owner:'e',pawnId:'ep',square:'f4',passed:'f5'}}});ammo(g,'e4');const out=run(g,{...m('e4','f5'),enPassant:'ep'});assert.equal(out.state.board.f4,undefined);assert.ok(rows(out.state,'g4','immobile').length);assert.equal(rows(out.state,'f5','ammo').length,0);
 const p=pos({e10:unit('s','p'),f11:unit('e','n')});add(p,'f11','absorb',true,'e','source-start',3);ammo(p,'e10');assert.ok(!has(p,m('e10','f11')));assert.ok(has(p,{...m('e10','f11'),promotion:'q'}));const h=run(p,{...m('e10','f11'),promotion:'q'}).state;assert.equal(h.board.f11.type,'q');assert.equal(rows(h,'f11','ammo').length,0);
});
test('Ammo actual token/statue captures consume once without gel/refund; true hostile capture only effects',()=>{
 const stone=pos({e3:unit('s','r'),e6:unit(null,'p'),f6:unit('e','p')});ammo(stone,'e3');stone.powerSlots.s.seek.readyAt=8;const h=run(stone,m('e3','e6'));assert.equal(rows(h.state,'e6','ammo').length,0);assert.equal(rows(h.state,'f6','immobile').length,0);assert.equal(h.state.powerSlots.s.seek.readyAt,8);
 let token=pos({e3:unit('s','r'),f6:unit('e','p')},{turn:'e',kits:{s:'cyte09',e:'loki'}});token=run(token,sp('decoy','e6')).state;token.turn='s';token.ready=true;ammo(token,'e3');const out=run(token,m('e3','e6'));assert.ok(out.events.some(x=>x.kind==='token-captured'));assert.equal(rows(out.state,'e6','ammo').length,0);assert.equal(rows(out.state,'f6','immobile').length,0);assert.ok(!out.events.some(x=>x.kind==='refund'));
});
test('Banshee direct selected target tax, no AoE tax and enemy-only targeting',()=>{
 const g=pos({e3:unit('s','r'),e6:unit('e','n'),f6:unit('e','b')},{kits:{s:'cyte09',e:'banshee'}});assert.equal(run(g,sp('seek','e3','e6')).state.powerSlots.s.seek.readyAt,5);assert.equal(run(g,sp('neutralize','e3','e6')).state.powerSlots.s.neutralize.readyAt,2);
 const p=pos({e3:unit('s','r'),e6:unit('n','n')},{mode:'teams'});assert.ok(!has(p,sp('seek','e3','e6')));assert.ok(!has(p,sp('neutralize','e3','e6')));
});
test('all 8 maps ×2 modes ×4 rotations: actual mixed openings 256 actions (Cyte, Nezha, Nyx, Harrow)',()=>{
 let count=0;for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){const rot=E.FOUR_SEATS.indexOf(firstSeat),kits=Object.fromEntries(E.FOUR_SEATS.map((c,i)=>[c,['cyte09','nezha','nyx','harrow'][(i-rot+4)%4]]));let g=E.newFourGame({topology,mode,firstSeat,experimentalKits:true,rapid:true,kits});
  for(let i=0;i<4;i++){const legal=E.fourLegalActions(g),intent=legal.find(a=>a.kind==='spell'&&a.spellId==='resupply')??legal.find(a=>a.kind==='spell')??legal[0];assert.ok(intent);g=run(g,intent).state;count++;}
 }assert.equal(count,256);
});
test('Ammo respects Lien vital and partner separation, bypasses active Loki pawn guard but not noCapture',()=>{
 const g=pos({m5:unit('s','r'),m6:unit('e','n'),m7:unit('e','p'),l6:unit('n','p')},{mode:'teams',kits:{s:'cyte09',e:'trinity'}});ammo(g,'m5');const h=run(g,m('m5','m6')).state;assert.equal(rows(h,'m7','immobile').length,0);assert.equal(rows(h,'l6','immobile').length,0);
 const a=pos({e3:unit('s','p'),f4:unit('e','r')},{kits:{s:'cyte09',e:'loki'}});assert.ok(!has(a,m('e3','f4')));ammo(a,'e3');assert.ok(has(a,m('e3','f4')));add(a,'e3','noCapture',true,'e');assert.ok(!has(a,m('e3','f4')));
});
test('Neutralize cannot expose own or partner, cannot evade an existing rook check merely by immobilisation',()=>{
 const own=pos({h5:unit('e','r'),h3:unit('w','n'),g3:unit('s','r')});assert.equal(E.fourIsCheck(own,'s'),false);assert.ok(!has(own,sp('neutralize','g3','h3')));delete own.board.h5;assert.ok(has(own,sp('neutralize','g3','h3')));
 const ally=pos({g10:unit('e','r'),g12:unit('w','n'),f12:unit('s','r')},{mode:'teams'});assert.equal(E.fourIsCheck(ally,'n'),false);assert.ok(!has(ally,sp('neutralize','f12','g12')));
 const check=pos({h4:unit('e','r'),g4:unit('s','n')});assert.equal(E.fourIsCheck(check,'s'),true);assert.ok(!has(check,sp('neutralize','g4','h4')));
 const q=pos({e3:unit('s','n'),e6:unit('e','q')});assert.ok(!has(q,sp('neutralize','e3','e6')));
});
test('1v1 oracle: Seek pierces one glass without extending attack or destroying terrain, king can anchor',async()=>{
 const C=await import('../public/echiquier/engine.mjs'),T=await import('../public/echiquier/terrain.mjs');const g=C.newGame('cyte09','volt','7k/8/3n4/8/3R4/8/8/K7 w - - 0 1',{rapid:true});g.terrain.d5={kind:'glass',owner:'b',until:20};assert.ok(C.playSpell(g,'seek','d4','d6'));assert.ok(C.playMove(g,'h8','h7'));assert.equal(T.attacked(g,T.boardMap(g.chess),'d6','w'),false);assert.ok(C.normalMoves(g,'d4').some(m=>m.to==='d6'));assert.ok(C.playMove(g,'d4','d6'));assert.equal(g.terrain.d5.kind,'glass');
 const k=C.newGame('cyte09','volt','7k/8/8/8/n7/8/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(k,'seek','a1','a4'));
});
test('Seek can really mark through King/static cluster but special capture and neutralize remain impossible',()=>{
 let g=pos({h1:undefined,e4:unit('s','k'),e3:unit('s','r'),e6:unit('e','n')});assert.ok(has(g,sp('seek','e3','e6')));g=run(g,sp('seek','e3','e6')).state;g.turn='s';g.ready=true;assert.ok(rows(g,'e6','cyteMark').length);assert.ok(!has(g,m('e3','e6')));assert.ok(!has(g,sp('neutralize','e3','e6')));
 let wall=pos({b4:unit('s','n'),d2:unit('e','n')},{topology:'fortified'});assert.ok(has(wall,sp('seek','b4','d2')));wall=run(wall,sp('seek','b4','d2')).state;wall.turn='s';wall.ready=true;assert.ok(rows(wall,'d2','cyteMark').length);assert.ok(!has(wall,sp('neutralize','b4','d2')));
});
test('actual Valkyr Fury from successful knight capture remains real but does not confer destruction immunity',()=>{
 let g=pos({e3:unit('s','r'),e6:unit('s','p'),f8:unit('e','n')},{turn:'e',kits:{s:'cyte09',e:'valkyr'}});g=run(g,m('f8','e6')).state;assert.ok(rows(g,'e6','fury').length);g=walk(g,[m('g14','h14'),m('a7','a8')]);assert.equal(g.turn,'s');assert.ok(rows(g,'e6','fury').length);const out=run(g,sp('neutralize','e3','e6'));assert.equal(out.state.board.e6,undefined);assert.ok(out.events.some(x=>x.kind==='destroy'));assert.ok(!out.events.some(x=>x.kind==='capture'||x.kind==='refund'));
});
