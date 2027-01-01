import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const unit=(seat,type,moved=true)=>({seat,type,moved});
const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const sp=(spellId,from,to=from,mode)=>({kind:'spell',spellId,from,to,...(mode?{mode}:{})}),m=(from,to)=>({kind:'move',from,to});
const pos=(pieces={},opts={})=>E.createFourPosition({board:{...K,...pieces},topology:'cross',kits:{s:'lavos',e:'nyx',n:'mag',w:'trinity'},experimentalKits:true,rapid:true,...opts});
const has=(g,intent)=>E.fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
function run(g,intent){const before=JSON.stringify(g),out=E.applyFourAction(g,intent);assert.ok(out.ok,JSON.stringify(intent));assert.equal(JSON.stringify(g),before);return out;}
function add(g,s,kind,value=true,source='s',clock='victim-end',duration=1){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,clock,duration});}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const rotate=(s,i)=>{let x=E.FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return E.FOUR_FILES[x]+(y+1);};
const c=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function fixture(i,mode,pieces){const board=Object.fromEntries(Object.entries({...K,...pieces}).map(([s,p])=>[rotate(s,i),{...p,seat:p.seat===null?null:c(p.seat,i)}]));return E.createFourPosition({board,mode,topology:'cross',turn:c('s',i),kits:Object.fromEntries([['s','lavos'],['e','nyx'],['n','mag'],['w','trinity']].map(([s,k])=>[c(s,i),k])),experimentalKits:true,rapid:true});}
for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
 const s=x=>rotate(x,i),seat=c('s',i),enemy=c('e',i),cast=(id,from,to=from,kind)=>sp(id,s(from),s(to),kind);
 test(`${mode} rotation ${i}: Ophidian noCapture next victim turn, reduces Vial cooldown without unlock`,()=>{
  const g=fixture(i,mode,{e4:unit('s','n'),g6:unit('e','r')});g.powerSlots[seat].vial.readyAt=8;g.powerSlots[seat].vial.unlockAt=2;const h=run(g,cast('ophidian','e4','g6')).state;assert.ok(rows(h,s('g6'),'noCapture').length);assert.equal(h.powerSlots[seat].vial.readyAt,7);assert.equal(h.powerSlots[seat].vial.unlockAt,2);
 });
 test(`${mode} rotation ${i}: Vial leaves two stoppage tiles, no fake beyond move in hostile ray`,()=>{
  const g=fixture(i,mode,{e4:unit('s','n'),e3:unit('e','r')});const h=run(g,cast('vial','e4','e6')).state;assert.deepEqual(Object.keys(h.alchemical).sort(),[s('e4'),s('e5')].sort());assert.equal(h.board[s('e6')].id,g.board[s('e4')].id);assert.ok(has(h,m(s('e3'),s('e4'))));assert.ok(!has(h,m(s('e3'),s('e5'))));assert.equal(h.alchemical[s('e4')].expiresAt,2);
 });
 test(`${mode} rotation ${i}: Probe line orientation and own camp forced direction, reset/refund`,()=>{
  const g=fixture(i,mode,{e5:unit('s','n'),f5:unit('e','p'),h5:unit('w','p')});g.powerSlots[seat].ophidian.remaining=0;g.powerSlots[seat].ophidian.readyAt=8;g.powerSlots[seat].vial.readyAt=8;const kind=i%2?'file':'rank';const out=run(g,cast('probe','e5','e5',kind)),h=out.state;assert.equal(h.powerSlots[seat].ophidian.remaining,1);assert.equal(h.powerSlots[seat].ophidian.readyAt,1);assert.equal(h.powerSlots[seat].vial.readyAt,1);assert.equal(h.board[s('g5')].id,g.board[s('h5')].id);assert.equal(h.board[s('f5')].id,g.board[s('f5')].id);assert.equal(h.board[s('h5')],undefined);
 });
 test(`${mode} rotation ${i}: Catalyseur actual nonpawn capture reduces CD`,()=>{
  const g=fixture(i,mode,{e3:unit('s','r'),e6:unit('e','n')});g.powerSlots[seat].vial.readyAt=8;g.powerSlots[seat].probe.unlockAt=10;g.powerSlots[seat].probe.readyAt=10;const h=run(g,m(s('e3'),s('e6'))).state;assert.equal(h.powerSlots[seat].vial.readyAt,7);assert.equal(h.powerSlots[seat].probe.readyAt,10);
 });
}
const walk=(g,actions)=>actions.reduce((s,a)=>run(s,a).state,g);
const tile=(g,s,owner='s',expiresAt=2)=>{g.alchemical[s]={owner,expiresAt};};
test('Alchemy expiry at second source start, immutability and deferred new checks; elimination immediate',()=>{
 let g=pos({e4:unit('s','n')});g=run(g,sp('vial','e4','e6')).state;const copied=run(g,m('n8','n9')).state;copied.alchemical.e4.expiresAt=9;assert.equal(g.alchemical.e4.expiresAt,2);
 g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a8')]);assert.equal(g.turn,'s');assert.ok(g.alchemical.e4);g=walk(g,[m('h1','h2'),m('n9','n8'),m('h14','g14'),m('a8','a7')]);assert.deepEqual(g.alchemical,{});
 let trial=pos({h4:unit('e','r')});tile(trial,'h3','s',0);assert.equal(E.fourIsCheck(trial,'s'),false);trial.ready=false;let r=E.settleFourTurn(trial);assert.ok(r.events.some(x=>x.kind==='alchemical-expiry-deferred'));assert.ok(r.state.alchemical.h3);
 g=walk(r.state,[m('h1','g1'),m('n8','n9'),m('g14','g13'),m('a7','a8')]);assert.equal(g.alchemical.h3,undefined);
 trial=pos({g10:unit('e','r')});tile(trial,'g12','s',0);assert.equal(E.fourIsCheck(trial,'n'),false);trial.ready=false;r=E.settleFourTurn(trial);assert.ok(r.state.alchemical.g12);const forfeited=E.forfeitFourSeat(r.state,'s');assert.ok(forfeited.ok);assert.deepEqual(forfeited.state.alchemical,{});
});
test('Alchemy classical target/capture landing permitted, beyond denied, partner and owner exempt, knights jump',()=>{
 const g=pos({e4:unit('e','r'),e6:unit('s','p'),f4:unit('e','n')},{turn:'e'});tile(g,'e5');assert.ok(has(g,m('e4','e5')));assert.ok(!has(g,m('e4','e6')));tile(g,'f5');tile(g,'g4');assert.ok(has(g,m('f4','g6')));tile(g,'g6');assert.ok(has(g,m('f4','g6')));
 const cap=pos({e4:unit('e','r'),e5:unit('s','p')},{turn:'e'});tile(cap,'e5');assert.ok(has(cap,m('e4','e5')));
 const ally=pos({e4:unit('n','r'),e6:unit('e','p')},{turn:'n',mode:'teams'});tile(ally,'e5');assert.ok(has(ally,m('e4','e6')));
 const self=pos({e4:unit('s','r'),e6:unit('e','p')});tile(self,'e5');assert.ok(has(self,m('e4','e6')));
 const check=pos({h4:unit('e','r')});tile(check,'h3');assert.equal(E.fourIsCheck(check,'s'),false);delete check.alchemical.h3;tile(check,'h1');assert.equal(E.fourIsCheck(check,'s'),true);
});
test('Alchemy stops pawn double and keeps EP absent; no castling, Volt jump cannot cross own pawn on hostile stopping tile',()=>{
 const d=pos({e2:unit('s','p',false)},{kits:{s:'volt',e:'lavos'}});tile(d,'e3','e');assert.ok(has(d,m('e2','e3')));assert.ok(!has(d,m('e2','e4')));assert.equal(run(d,m('e2','e3')).state.ep.s,undefined);
 const castle=pos({h1:unit('s','k',false),k1:unit('s','r',false)},{kits:{s:'volt',e:'lavos'}});assert.ok(has(castle,m('h1','j1')));tile(castle,'i1','e');assert.ok(!has(castle,m('h1','j1')));
 const v=pos({e4:unit('s','r'),e5:unit('s','p')},{kits:{s:'volt',e:'lavos'}});assert.ok(has(v,m('e4','e6')));tile(v,'e5','e');assert.ok(!has(v,m('e4','e6')));
});
test('finite path powers canonical actual stopping landing, no fake endpoint or extra action; pull uses victim relation',()=>{
 let g=pos({e4:unit('s','p')},{kits:{s:'excalibur',e:'lavos'}});tile(g,'e5','e');assert.ok(has(g,sp('dash','e4','e5')));assert.ok(!has(g,sp('dash','e4','e7')));const h=run(g,sp('dash','e4','e5')).state;assert.equal(h.board.e5.id,g.board.e4.id);
 g=pos({e4:unit('s','p')},{kits:{s:'volt',e:'lavos'}});tile(g,'e5','e');assert.equal(E.fourLegalActions(g).filter(a=>a.spellId==='speed'&&a.from==='e4').length,1);assert.ok(has(g,sp('speed','e4','e5')));
 g=pos({e4:unit('s','n')},{kits:{s:'volt',e:'lavos'}});tile(g,'e5','e');assert.ok(has(g,sp('discharge','e4','e5')));assert.ok(!has(g,sp('discharge','e4','e6')));
 g=pos({e6:unit('e','p')},{kits:{s:'mag',w:'lavos'}});tile(g,'e5','w');assert.ok(has(g,sp('pull','e6','e5')));assert.ok(!has(g,sp('pull','e6','e4')));
 g=pos({e6:unit('e','p')},{mode:'teams',kits:{s:'mag',w:'lavos'}});tile(g,'e5','w');assert.ok(has(g,sp('pull','e6','e4')));assert.ok(!has(g,sp('pull','e6','e5')));
});
test('Rhino charge/Ripline/Baruuk forced stop; Ripline LOS requires target before obstruction',()=>{
 let g=pos({e4:unit('s','n'),e6:unit('e','p')},{kits:{s:'rhino',e:'lavos'}});tile(g,'e5','e');assert.ok(has(g,sp('rhinocharge','e4','e5')));assert.ok(!has(g,sp('rhinocharge','e4','e6')));assert.equal(run(g,sp('rhinocharge','e4','e5')).state.board.e6.seat,'e');
 g=pos({e4:unit('s','n'),e7:unit('e','p')},{kits:{s:'valkyr',e:'lavos'}});tile(g,'e5','e');assert.ok(!has(g,sp('ripline','e4','e5')));assert.ok(!has(g,sp('ripline','e4','e6')));delete g.alchemical.e5;tile(g,'e6','e');assert.ok(has(g,sp('ripline','e4','e6')));
 g=pos({e4:unit('s','n'),e5:unit('e','p')},{kits:{s:'baruuk',w:'lavos'}});g.restraints.s=0;tile(g,'f5','w');const out=run(g,sp('serenestorm','e4','e5'));assert.equal(out.state.board.f5.seat,'e');assert.ok(rows(out.state,'f5','immobile').length);
});
test('ray powers and Cyte pierce stop at intermediate hostile alchemy, target on tile legal',()=>{
 for(const [kit,id,from,to,mid,source,target] of [['ivara','sleep','e3','g5','f4','b','n'],['ivara','artemis','e3','g5','f4','n','n'],['harrow','condemn','e3','e5','e4','n','n'],['excalibur','blade','e3','e5','e4','n','n'],['styanax','axios','e3','g5','f4','n','n'],['cyte09','neutralize','e3','g5','f4','n','n'],['lavos','ophidian','e3','g5','f4','n','n']]){
  const g=pos({[from]:unit('s',source),[to]:unit('e',target)},{kits:{s:kit,w:'lavos'}});assert.ok(has(g,sp(id,from,to)),id);tile(g,mid,'w');assert.ok(!has(g,sp(id,from,to)),id);delete g.alchemical[mid];tile(g,to,'w');assert.ok(has(g,sp(id,from,to)),id);
 }
 const cyte=pos({e3:unit('s','r'),e4:unit('s','p'),e6:unit('e','n')},{kits:{s:'cyte09',w:'lavos'}});add(cyte,'e6','cyteMark',true,'s','source-start',2);tile(cyte,'e5','w');assert.ok(!has(cyte,m('e3','e6')));
 const chak=pos({e3:unit('s','n'),g5:unit('e','n')},{kits:{s:'nezha',w:'lavos'}});const intent={...sp('chakram','e3','h5'),target:'g5'};assert.ok(has(chak,intent));tile(chak,'f4','w');assert.ok(!has(chak,intent));
});
test('Vial placement symmetrically excludes alchemy/fire/glass/anchors; owner cannot overwrite own alchemy',()=>{
 const g=pos({e4:unit('s','n')},{kits:{s:'lavos',e:'nezha',w:'gara'}});g.fires.e5={owner:'e',expiresAt:1};assert.ok(!has(g,sp('vial','e4','e6')));delete g.fires.e5;g.glassWalls.push({square:'e5',owner:'w',expiresAt:2});assert.ok(!has(g,sp('vial','e4','e6')));g.glassWalls=[];tile(g,'e5');assert.ok(!has(g,sp('vial','e4','e6')));
 const v=pos({e4:unit('s','n')},{kits:{s:'nezha',e:'lavos'}});tile(v,'e5','e');assert.ok(!has(v,sp('firewalker','e4','e6')));
 const d=pos({e4:unit('s','n')},{kits:{s:'gara',e:'lavos'}});tile(d,'e5','e');assert.ok(!has(d,sp('vitrify','e5','f4')));
 const a=pos({}, {kits:{s:'ivara',e:'lavos'}});tile(a,'e5','e');assert.ok(!has(a,sp('zipline','e5','e6')));assert.ok(has(a,sp('zipline','e4','e6')));
 const l=pos({}, {kits:{s:'loki',e:'lavos'}});tile(l,'e5','e');assert.ok(!has(l,sp('decoy','e5')));
 const reserved=pos({e4:unit('s','n')},{topology:'archipelago_links'});assert.ok(!has(reserved,sp('vial','e4','e6')));
});
test('Probe no enemy reset valid, mode exact, refund only exhausted, enemy king veto and partner/force immunity',()=>{
 const g=pos({e5:unit('s','n')});g.powerSlots.s.ophidian.remaining=2;g.powerSlots.s.ophidian.readyAt=8;g.powerSlots.s.vial.unlockAt=10;g.powerSlots.s.vial.readyAt=10;const r=sp('probe','e5','e5','rank');assert.ok(has(g,r));assert.ok(!E.applyFourAction(g,{...r,mode:'diagonal'}).ok);assert.ok(!E.applyFourAction(g,{...r,extra:1}).ok);assert.ok(!has(g,sp('probe','e5')));const out=run(g,r);assert.equal(out.state.powerSlots.s.ophidian.remaining,2);assert.equal(out.state.powerSlots.s.ophidian.readyAt,1);assert.equal(out.state.powerSlots.s.vial.readyAt,10);
 const royal=pos({n8:undefined,g5:unit('e','k'),e5:unit('s','n')});assert.ok(!has(royal,r));
 const ally=pos({e5:unit('s','n'),f5:unit('n','p'),g5:unit('e','p')},{mode:'teams',kits:{s:'lavos',e:'styanax'}});add(ally,'g5','forceImmune',true,'e');const a=run(ally,r).state;assert.equal(a.board.f5.seat,'n');assert.equal(a.board.g5.seat,'e');
});
test('Ophidian immune Fury still refunds, only direct target Banshee taxed; Catalyseur excludes pawn/neutral/token',()=>{
 const g=pos({e4:unit('s','n'),g6:unit('e','n')},{kits:{s:'lavos',e:'valkyr'}});add(g,'g6','fury',true,'e','source-start',2);g.powerSlots.s.vial.readyAt=8;const h=run(g,sp('ophidian','e4','g6')).state;assert.equal(rows(h,'g6','noCapture').length,0);assert.equal(h.powerSlots.s.vial.readyAt,7);
 const b=pos({e4:unit('s','n'),g6:unit('e','b')},{kits:{s:'lavos',e:'banshee'}});assert.equal(run(b,sp('ophidian','e4','g6')).state.powerSlots.s.ophidian.readyAt,5);
 for(const [seat,type] of [['e','p'],[null,'n']]){const p=pos({e4:unit('s','r'),e5:unit(seat,type)});p.powerSlots.s.vial.readyAt=8;const out=run(p,m('e4','e5'));assert.equal(out.state.powerSlots.s.vial.readyAt,8);}
});
test('8 maps ×2 modes ×4 rotations: 256 actual mixed native opening actions',()=>{
 let count=0;for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){const rot=E.FOUR_SEATS.indexOf(firstSeat),kits=Object.fromEntries(E.FOUR_SEATS.map((c,i)=>[c,['lavos','nezha','cyte09','harrow'][(i-rot+4)%4]]));let g=E.newFourGame({topology,mode,firstSeat,experimentalKits:true,rapid:true,kits});
  for(let i=0;i<4;i++){const legal=E.fourLegalActions(g),intent=legal.find(a=>a.kind==='spell'&&a.spellId==='vial')??legal.find(a=>a.kind==='spell')??legal[0];assert.ok(intent);g=run(g,intent).state;count++;}
 }assert.equal(count,256);
});
test('Vial final terrain can parry exposed own ray, Probe cannot expose own or safe partner king',()=>{
 const g=pos({h3:unit('s','n'),h5:unit('e','r')});assert.equal(E.fourIsCheck(g,'s'),false);const h=run(g,sp('vial','h3','f3')).state;assert.ok(h.alchemical.h3);assert.equal(E.fourIsCheck(h,'s'),false);
 const own=pos({e3:unit('s','n'),h3:unit('e','b'),h5:unit('w','r')});assert.equal(E.fourIsCheck(own,'s'),false);assert.ok(!has(own,sp('probe','e3','e3','rank')));delete own.board.h5;assert.ok(has(own,sp('probe','e3','e3','rank')));
 const partner=pos({e12:unit('s','n'),g12:unit('e','b'),g10:unit('w','r')},{mode:'teams'});assert.equal(E.fourIsCheck(partner,'n'),false);assert.ok(!has(partner,sp('probe','e12','e12','rank')));
});
test('Catalyseur token capture no refund and probe non-direct Banshee no tax; immunity exact',()=>{
 let g=pos({e3:unit('s','r')},{turn:'e',kits:{s:'lavos',e:'loki'}});g=run(g,sp('decoy','e6')).state;g.turn='s';g.ready=true;g.powerSlots.s.vial.readyAt=8;const out=run(g,m('e3','e6'));assert.ok(out.events.some(x=>x.kind==='token-captured'));assert.equal(out.state.powerSlots.s.vial.readyAt,8);
 const b=pos({e5:unit('s','n'),g5:unit('e','b')},{kits:{s:'lavos',e:'banshee'}});const reset=run(b,sp('probe','e5','e5','rank'));assert.equal(reset.events.find(x=>x.effect==='probeReset').cdReduction.probe,0);
 const k=pos({g2:unit('e','n')});assert.ok(has(k,sp('ophidian','h1','g2')));
});
test('alchemy repetition state contains exact identity and relative timer; bonus does not tick unrelated alchemy',()=>{
 let g=pos({e4:unit('s','r')});g.ready=false;g.seen={};const before=E.settleFourTurn(g).state;tile(g,'e5');g.ready=false;g.seen={};const after=E.settleFourTurn(g).state;assert.notEqual(Object.keys(before.seen)[0],Object.keys(after.seen)[0]);
 const c=pos({e4:unit('s','n'),e6:unit('e','r')},{kits:{s:'chroma',e:'lavos'}});tile(c,'f4','e',2);add(c,'e4','thornReady',true,'s','victim-end',1);const intent={kind:'bonus',bonusId:'thornstep',from:'e4',to:'f4'};assert.ok(has(c,intent));const out=run(c,intent);assert.equal(out.state.ply,c.ply);assert.deepEqual(out.state.alchemical,c.alchemical);assert.equal(out.state.board.f4.seat,'s');
});
test('1v1 oracle: alchemical tile intercepts a farther ordinary request, ray not extended, Ripline LOS blocks',async()=>{
 const C=await import('../public/echiquier/engine.mjs'),T=await import('../public/echiquier/terrain.mjs');const g=C.newGame('volt','lavos','7k/8/8/8/8/3R4/8/K7 w - - 0 1',{rapid:true});g.terrain.d4={kind:'alchemical',owner:'b',until:10};const chosen=C.normalMoves(g,'d3').find(m=>m.to==='d6');assert.ok(chosen);assert.equal(chosen.action.land,'d4');assert.equal(T.attacked(g,T.boardMap(g.chess),'d6','w'),false);
 const v=C.newGame('valkyr','lavos','7k/8/3n4/8/8/3N4/8/K7 w - - 0 1',{rapid:true});v.terrain.d4={kind:'alchemical',owner:'b',until:10};assert.ok(!C.spellActions(v,'ripline','d3').some(a=>a.to==='d5'));
 const p=C.newGame('lavos','volt','7k/8/8/8/3N4/8/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(p,'probe','mode:rank','d4'));
});
test('Probe canonical anchor per line, no duplicates, mode rank/file distinct and no forged representative',()=>{
 const g=pos({e5:unit('s','n'),f5:unit('s','p'),e6:unit('s','n')});const probes=E.fourLegalActions(g).filter(x=>x.spellId==='probe');assert.equal(probes.filter(x=>x.mode==='rank'&&x.from==='e5').length,1);assert.ok(!has(g,sp('probe','f5','f5','rank')));assert.ok(has(g,sp('probe','e5','e5','file')));assert.ok(!has(g,sp('probe','e6','e6','file')));
});
