import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved});const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,mode='ffa',turn='s',topology='cross')=>E.createFourPosition({board:{...K,...extra},kits,mode,turn,topology,experimentalKits:true,rapid:true});
const sp=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.equal(out.ok,true,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){assert.equal(has(g,a),false);const before=JSON.stringify(g);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind),glass=g=>g.glassWalls.map(w=>w.square).sort();
function distinct(g){for(const s of glass(g))assert.equal(g.fires[s],undefined);for(const p of g.ziplinePairs??[])for(const s of [p.a,p.b]){assert.equal(g.fires[s],undefined);assert.ok(!glass(g).includes(s));}}
for(const mode of ['ffa','teams'])test(`real Fire Walker first, Gara cannot overlay, Knight jumps both, Ivara anchors and independent expiry ${mode}`,()=>{
 let g=fix({e4:u('s','n'),f4:u('e','n'),d4:u('n','n')},{s:'nezha',e:'gara',n:'valkyr',w:'ivara'},mode);g=play(g,sp('firewalker','e4','e6')).state;assert.ok(g.fires.e4&&g.fires.e5);
 const candidate=sp('vitrify','e4','f5');refused(g,candidate);const clean=structuredClone(g);clean.fires={};assert.ok(has(clean,candidate));
 g=play(g,sp('vitrify','f5','g4')).state;assert.deepEqual(glass(g),['f5','g4']);distinct(g);refused(g,m('d4','f5'));
 g=play(g,m('d4','f3')).state; // Knight may leap across the flame but not land on glass.
 refused(g,sp('zipline','e4','e7'));refused(g,sp('zipline','f5','f7'));refused(g,sp('zipline','d5','g5'));let out=play(g,sp('zipline','h6','h9'));g=out.state;assert.equal(g.turn,'s');assert.deepEqual(g.fires,{});assert.deepEqual(glass(g),['f5','g4']);assert.ok(g.ziplinePairs.length===1);distinct(g);
 g=walk(g,[m('h1','i1'),m('n8','n9'),m('g14','g13'),m('a7','a6')]);assert.deepEqual(glass(g),['f5','g4']);out=play(g,m('i1','h1'));assert.equal(out.state.turn,'e');assert.deepEqual(glass(out.state),[]);assert.ok(out.events.filter(e=>e.kind==='glass-expired').length===2);assert.ok(out.state.ziplinePairs.length===1);distinct(out.state)
});
test('real Gara glass first: Nezha immune to fire is not immune to glass at intermediate/landing/Chakram target path; Knight leaps glass',()=>{
 let g=fix({f5:u('s','n'),e4:u('e','n'),e7:u('n','n')},{s:'gara',e:'nezha',n:'valkyr',w:'ivara'});g=play(g,sp('vitrify','e5','g5')).state;
 refused(g,sp('firewalker','e4','e6'));refused(g,sp('chakram','e4','f7',{target:'e7'}));refused(g,m('e4','g5'));assert.ok(has(g,m('e4','f6')));
 const clean=structuredClone(g);clean.glassWalls=[];assert.ok(has(clean,sp('firewalker','e4','e6')));assert.ok(has(clean,sp('chakram','e4','f7',{target:'e7'})));
 g=play(g,m('e4','f6')).state;assert.deepEqual(glass(g),['e5','g5']);assert.deepEqual(g.fires,{});
});
test('source 1v1 Gara Vitrify respects existing fire and Nezha cannot Walker through Vitrify',()=>{
 let g=C.newGame('nezha','gara','7k/8/8/8/3Nn3/8/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'firewalker','d4','d6'));assert.equal(C.playSpell(g,'vitrify','d4','e5'),false);assert.ok(C.playSpell(g,'vitrify','e5','f4'));
 g=C.newGame('gara','nezha','7k/8/8/8/4n3/4N3/8/K7 w - - 0 1',{rapid:true});assert.ok(C.playSpell(g,'vitrify','d3','e2'));assert.equal(C.playSpell(g,'firewalker','e4','e2'),false);
});
test('real Valkyr Fury suppresses Chakra noCapture while still consuming targeted spell, then expires on owner start',()=>{
 let g=fix({f5:u('s','n'),h6:u('w','p'),h8:u('e','r')},{s:'valkyr',e:'nezha',n:'gara',w:'ivara'});g=play(g,m('f5','h6')).state;assert.ok(rows(g,'h6','fury').length);
 const intent=sp('chakram','h8','i6',{target:'h6'});assert.ok(has(g,intent));refused(g,sp('chakram','h8','i6',{direction:'h6'}));refused(g,{...intent,direction:'h6'});
 const out=play(g,intent);assert.equal(out.state.board.i6.seat,'e');assert.equal(out.state.powerSlots.e.chakram.remaining,1);assert.equal(rows(out.state,'h6','noCapture').length,0);assert.ok(rows(out.state,'h6','fury').length);assert.ok(!out.events.some(e=>e.effect==='noCapture'));assert.ok(out.events.some(e=>e.kind==='move'&&e.target==='h6'));g=walk(out.state,[m('g14','g13'),m('a7','a6')]);assert.equal(g.turn,'s');assert.equal(rows(g,'h6','fury').length,0);assert.equal(rows(g,'h6','noCapture').length,0);
});
test('real Halo rebounds Valkyr minor capture, grants neither Fury nor capture reward',()=>{
 let g=fix({h6:u('s','p'),f5:u('w','n')},{s:'nezha',e:'gara',n:'ivara',w:'valkyr'});g=play(g,sp('halo','h6')).state;g=walk(g,[m('n8','n9'),m('g14','g13')]);const out=play(g,m('f5','h6'));
 assert.equal(out.state.board.h6.seat,'s');assert.equal(out.state.board.f5.seat,'w');assert.ok(rows(out.state,'f5','immobile').length);assert.equal(rows(out.state,'f5','fury').length,0);assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));
});
test('native triple target and direction are independently exact, same endpoint cannot silently merge',()=>{
 let g=fix({e4:u('s','n'),e6:u('e','n'),g6:u('w','b'),g5:u('s','p')},{s:'nezha',e:'gara',n:'valkyr',w:'banshee'});
 const a=sp('chakram','e4','f6',{target:'e6'}),b=sp('chakram','e4','f6',{target:'g6'});assert.ok(has(g,a)&&has(g,b));assert.equal(E.fourLegalActions(g).filter(x=>x.spellId==='chakram'&&x.from==='e4'&&x.to==='f6').length,2);refused(g,sp('chakram','e4','f6',{direction:'e6'}));const A=play(g,a).state,B=play(g,b).state;assert.ok(rows(A,'e6','noCapture').length);assert.ok(rows(B,'g6','noCapture').length);assert.equal(rows(A,'g6','noCapture').length,0);assert.equal(rows(B,'e6','noCapture').length,0);assert.equal(A.powerSlots.s.chakram.readyAt+1,B.powerSlots.s.chakram.readyAt);
 g=fix({e4:u('s','n'),f5:u('e','p')},{s:'gara',e:'nezha',n:'valkyr',w:'banshee'});const x=sp('shatter','e4','f5',{direction:'e5'}),y=sp('shatter','e4','f5',{direction:'f4'});assert.ok(has(g,x)&&has(g,y));refused(g,sp('shatter','e4','f5',{target:'e5'}));assert.ok(play(g,x).events.some(e=>e.kind==='destroy'));assert.ok(play(g,y).events.some(e=>e.kind==='destroy'));
});
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
test('Nezha/Gara/Valkyr/Ivara reviewed exact formations, 8 maps × modes × rotations, actual opening moves',()=>{
 const ids=['nezha','gara','valkyr','ivara'];for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
  const kits=Object.fromEntries(E.FOUR_SEATS.map((c,j)=>[c,ids[(i+j)%4]])),firstSeat=E.FOUR_SEATS[i];let g=E.newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)&&E.fourPowerStatus(g,c).length===3));assert.deepEqual(g.fires,{});assert.deepEqual(g.glassWalls,[]);assert.deepEqual(g.ziplinePairs,[]);
  for(let turn=0;turn<4;turn++){const a=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=play(g,a).state;distinct(g);}assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);assert.equal(g.result,null);
 }
});
test('real mixed Knight has both L paths traversing temporary terrain yet legal jump; glass still blocks Banshee far push',()=>{
 let g=fix({e4:u('s','n'),g5:u('e','n'),f4:u('n','n')},{s:'nezha',e:'gara',n:'valkyr',w:'ivara'});g=play(g,sp('firewalker','e4','e6')).state;g=play(g,sp('vitrify','f5','g4')).state;
 // f4→d5: horizontal route e4 fire, vertical route f5 glass + e5 fire. Neither is solid map geometry.
 assert.ok(g.fires.e4&&g.fires.e5&&glass(g).includes('f5'));assert.ok(has(g,m('f4','d5')));g=play(g,m('f4','d5')).state;assert.equal(g.board.d5.seat,'n');
 g=fix({f5:u('s','n'),e4:u('e','n'),e6:u('n','n')},{s:'gara',e:'banshee',n:'nezha',w:'valkyr'});g=play(g,sp('vitrify','e5','g5')).state;refused(g,sp('sonicboom','e4','e5'));const clear=structuredClone(g);clear.glassWalls=[];assert.equal(play(clear,sp('sonicboom','e4','e5')).state.board.e7.seat,'n');
});
test('real cumulative shielding: fire expires safely behind glass; last glass pair defers atomically then clears when partner king leaves ray',()=>{
 let g=fix({g10:u('s','r'),g8:u('e','r'),f12:u('n','n')},{s:'nezha',e:'valkyr',n:'gara',w:'ivara'},'teams');assert.equal(E.fourIsCheck(g,'n'),false);
 g=play(g,sp('firewalker','g10','e10')).state;g=play(g,m('n8','n9')).state;g=play(g,sp('vitrify','g12','f13')).state;let out=play(g,m('a7','a6'));g=out.state;assert.deepEqual(g.fires,{});assert.deepEqual(glass(g),['f13','g12']);assert.equal(E.fourIsCheck(g,'n'),false);assert.ok(out.events.filter(e=>e.kind==='fire-expired').length===2);
 g=walk(g,[m('h1','h2'),m('n9','n8'),m('g14','g13'),m('a6','a7'),m('h2','h1')]);out=play(g,m('n8','n9'));g=out.state;assert.equal(g.turn,'n');assert.deepEqual(glass(g),['f13','g12']);assert.ok(out.events.some(e=>e.kind==='glass-expiry-deferred'));assert.equal(E.fourIsCheck(g,'n'),false);
 g=walk(g,[m('g13','h13'),m('a7','a6'),m('h1','h2')]);out=play(g,m('n9','n8'));assert.deepEqual(glass(out.state),[]);assert.ok(out.events.filter(e=>e.kind==='glass-expired').length===2);assert.equal(E.fourIsCheck(out.state,'n'),false);
});
