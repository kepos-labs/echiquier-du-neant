import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as D from '../public/echiquier/engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
import {buildCalibanNativeFormation} from '../public/echiquier/four-formation.mjs';
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
const U=(seat,type)=>({seat,type,moved:true}),C=seat=>({...U(seat,'b'),logical:'sentient'}),K={h1:U('s','k'),n8:U('e','k'),g14:U('n','k'),a7:U('w','k')};
function fixture(i,mode,pieces,kits={s:'caliban',e:'ember',n:'mag',w:'frost'},turn='s',topology='cross'){
 const b=Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{...p,seat:seat(p.seat,i)}]));
 return E.createFourPosition({board:b,mode,topology,turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,heldKits:true,rapid:true});
}
const m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)}),sp=(i,spellId,from,to=from,target)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i),...(target?{target:rot(target,i)}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function run(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function start(g,c){return E.settleFourTurn({...g,turn:c,ready:false}).state;}
const at=(g,i,s)=>g.board[rot(s,i)],rows=(g,i,s,k)=>statusAt(g.statusBook,g,at(g,i,s).id,k);
function grant(g,i,s,source,kind,value=true,duration=4){g.statusBook=putStatus(g.statusBook,g,{pieceId:at(g,i,s).id,source:seat(source,i),kind,clock:'source-start',duration,value});}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`${mode} ${i}: Fusion preserves latent freeze under Immolation; actual reassign unmasks it, Hallowed initial immunity skips it`,()=>{
  const s=seat('s',i),e=seat('e',i);
  let g=fixture(i,mode,{e5:C('s'),e7:U('e','n'),g7:U('e','r')},undefined,'e');g=run(g,sp(i,'immolate','e7')).state;g.turns[e]=8;g.powerSlots[e].immolate.readyAt=8;g=start(g,s);g=run(g,sp(i,'fusionstrike','e5','e7')).state;assert.ok(rows(g,i,'e7','immobile').length);assert.equal(rows(g,i,'e7','immobile')[0].until,g.turns[e]+2);g=start(g,e);assert.ok(has(g,m(i,'e7','f9')));g=run(g,sp(i,'immolate','g7')).state;g=start(g,e);assert.equal(has(g,m(i,'e7','f9')),false);
  g=fixture(i,mode,{e5:C('s'),e7:U('e','n')},{s:'caliban',e:'oberon',n:'mag',w:'frost'},'e');g=run(g,sp(i,'hallowed','e7')).state;g=start(g,s);g=run(g,sp(i,'fusionstrike','e5','e7')).state;assert.equal(rows(g,i,'e7','immobile').length,0);
 });
 test(`${mode} ${i}: Razor pushes mobile Shadow same ID/TTL, no ice slide, Nova transition, no material reward`,()=>{
  const s=seat('s',i),e=seat('e',i),n=seat('n',i),w=seat('w',i);
  const base=fixture(i,mode,{n8:undefined,f9:U('e','k'),e5:C('s')},{s:'caliban',e:'sevagoth',n:'nova',w:'frost'},'e');let g=run(base,sp(i,'summonshadow','e8')).state;const id=at(g,i,'e8').id,ttl=at(g,i,'e8').expiresAt;
  g=start(g,w);g=run(g,sp(i,'freeze','e9')).state;g=start(g,s);let o=run(g,sp(i,'razorwhirl','e5','e7','e8'));assert.equal(at(o.state,i,'e9').id,id);assert.equal(at(o.state,i,'e9').expiresAt,ttl);assert.equal(at(o.state,i,'e10'),undefined);assert.equal(o.events.some(x=>x.kind==='ice-slide'||x.kind==='capture'||x.kind==='refund'),false);assert.equal(o.state.souls[e],0);
  g=run(base,sp(i,'summonshadow','e8')).state;g=start(g,n);g=run(g,[sp(i,'wormhole','e9','g10'),sp(i,'wormhole','g10','e9')].find(a=>has(g,a))).state;g=start(g,s);o=run(g,sp(i,'razorwhirl','e5','e7','e8'));assert.equal(at(o.state,i,'g10').id,id);assert.equal(at(o.state,i,'g10').expiresAt,ttl);assert.equal(at(o.state,i,'e9'),undefined);assert.ok(o.events.some(x=>x.kind==='wormhole-transfer'&&x.pieceId===id));assert.equal(o.state.souls[e],0);
  g=run(base,sp(i,'summonshadow','e8')).state;grant(g,i,'e8','e','forceImmune');g=start(g,s);o=run(g,sp(i,'razorwhirl','e5','e7','e8'));assert.equal(at(o.state,i,'e8').id,id);assert.equal(at(o.state,i,'e7').logical,'sentient');
 });
 test(`${mode} ${i}: true losses replace Adaptation type, separate per-hostile windows, expiry and purge by ID`,()=>{
  const s=seat('s',i),e=seat('e',i),n=seat('n',i),w=seat('w',i);
  let g=fixture(i,mode,{a7:undefined,a8:U('w','k'),e5:C('s'),f4:C('s'),e7:U('s','p'),g7:U('e','r'),i4:U('e','r'),g5:U('w','r'),d5:U('s','p'),f6:U('w','n')},{s:'caliban',e:'rhino',n:'ember',w:'hildryn'},'e');g=run(g,m(i,'g7','e7')).state;assert.equal(g.calibanState[s].adaptKind,'r');assert.equal(g.calibanState[s].windows[e],2);assert.equal(g.calibanState[s].windows[w],1);assert.equal(g.calibanState[s].windows[n],mode==='ffa'?1:undefined);g=start(g,w);g=run(g,sp(i,'pillage','g5','e5')).state;assert.deepEqual(g.calibanState[s].stripped,[at(g,i,'e5').id]);g=start(g,e);assert.ok(has(g,m(i,'e7','e5')));assert.equal(has(g,m(i,'i4','f4')),false);g=start(g,w);g=run(g,m(i,'f6','d5')).state;assert.equal(g.calibanState[s].adaptKind,'n');assert.deepEqual(g.calibanState[s].stripped,[]);const h=structuredClone(g);h.turns[e]=g.calibanState[s].windows[e]-1;g=start(h,e);g=run(g,m(i,'i4','j4')).state;assert.equal(g.calibanState[s].windows[e],undefined);assert.ok(g.calibanState[s].windows[w]);assert.equal(g.calibanState[s].adaptKind,'n');
 });
 test(`${mode} ${i}: Progeny LIFO original two IDs, no stale rows or duplicated graves`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{e5:C('s'),f4:C('s'),g5:U('e','r'),h5:U('e','n')},undefined,'e');const a=at(g,i,'e5').id,b=at(g,i,'f4').id;grant(g,i,'f4','e','rangeReduction',1);g=run(g,m(i,'g5','e5')).state;g=start(g,e);g=run(g,m(i,'h5','f4')).state;assert.deepEqual(g.calibanState[s].grave.map(x=>x.id),[a,b]);g=start(g,s);let o=run(g,sp(i,'progeny','e2'));assert.equal(at(o.state,i,'e2').id,b);assert.equal(rows(o.state,i,'e2','rangeReduction').length,0);assert.deepEqual(o.state.calibanState[s].grave.map(x=>x.id),[a]);g=start(o.state,s);g.powerSlots[s].progeny.readyAt=g.turns[s];o=run(g,sp(i,'progeny','f2'));assert.equal(at(o.state,i,'f2').id,a);assert.equal(o.state.calibanState[s].grave.length,0);assert.equal(o.state.graves[s].length,0);assert.equal(Object.values(o.state.board).filter(x=>x.id===a||x.id===b).length,2);
 });
}
test('real source Caliban exact 16 units per seat and two native original identities',()=>{
 const g=D.newGame('caliban','caliban'),ps=g.chess.board().flat().filter(Boolean);for(const c of ['w','b'])assert.equal(ps.filter(p=>p.color===c).length,16);for(const s of ['c1','f1','c8','f8'])assert.equal(D.logicalPiece(g,s).kind,'sentient');
});
test('real source Fusion Immolation latent, not ordinary visible freeze',()=>{
 const g=D.newGame('caliban','ember','7k/8/3n4/8/3B4/8/8/K7 b - - 0 1',{rapid:true});g.fx[g.ids.d4]={special:'sentient'};assert.ok(D.playSpell(g,'immolate','d6'));assert.ok(D.playSpell(g,'fusionstrike','d4','d6'));assert.equal(g.frozen[g.ids.d6].until,3);assert.equal(D.stunnedAt(g,'d6'),false);
});
test('real source Razor pushes Shadow exactly, ignores ice on Shadow, permits portal',()=>{
 for(const terrain of [null,'ice','portal']){const g=D.newGame('caliban','sevagoth','8/8/5k2/8/8/3B4/8/K7 b - - 0 1',{rapid:true});g.fx[g.ids.d3]={special:'sentient'};assert.ok(D.playSpell(g,'summonshadow','e5'));const id=g.ids.e5,ttl=g.fx[id].expires;if(terrain==='ice')g.terrain.f5={kind:'ice',owner:'w',until:10};if(terrain==='portal'){g.terrain.f5={kind:'portal',owner:'w',until:10,exit:'h5'};g.terrain.h5={kind:'portal',owner:'w',until:10,exit:'f5'};}assert.ok(D.playSpell(g,'razorwhirl','whirl:d3:d5','e5'));const target=terrain==='portal'?'h5':'f5';assert.equal(g.ids[target],id);assert.equal(g.fx[id].expires,ttl);assert.equal(g.grave.b.length,0);}
});
test('independent held mixed openings across all 8 maps: Caliban/Rhino/Ember/Trinity exact IDs and no initial threat',()=>{
 const kits={s:'caliban',e:'rhino',n:'ember',w:'trinity'};let starts=0,steps=0,firstActions=0;for(const topology of E.FOUR_TOPOLOGIES){const f=buildCalibanNativeFormation(kits,topology);firstActions+=f.verified.firstActions;for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){let g=E.createFourPosition({board:f.board,kits,topology,mode,turn:firstSeat,experimentalKits:true,heldKits:true});assert.equal(Object.values(g.board).filter(x=>x.seat==='s').length,16);assert.equal(Object.values(g.board).filter(x=>x.logical==='sentient').length,2);assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)));starts++;for(let t=0;t<4;t++){const a=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=run(g,a).state;steps++;}}}assert.equal(starts,64);assert.equal(steps,256);console.log('Mixed Caliban/Rhino/Ember/Trinity',starts,firstActions,steps);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`${mode} ${i}: Fusion full line veto hostile royal, excludes partner royal; real Gara owner reaction and Frost globe, static cluster untouched`,()=>{
  const s=seat('s',i),n=seat('n',i),w=seat('w',i);
  let g=fixture(i,mode,{e5:C('s'),e7:U('e','p'),g14:undefined,e10:U('n','k')});assert.equal(has(g,sp(i,'fusionstrike','e5','e7')),mode==='teams');if(mode==='teams'){g=run(g,sp(i,'fusionstrike','e5','e7')).state;assert.equal(at(g,i,'e10').type,'k');}
  g=fixture(i,mode,{e5:C('s'),e7:U('e','p'),d6:U('e','p'),f6:U('n','r')},{s:'caliban',e:'rhino',n:'gara',w:'frost'},'n');g=run(g,[sp(i,'vitrify','e6','g6'),sp(i,'vitrify','g6','e6')].find(a=>has(g,a))).state;g=start(g,s);let o=run(g,sp(i,'fusionstrike','e5','e7'));assert.equal(at(o.state,i,'e7'),undefined);assert.equal(E.fourCell(o.state,rot('e6',i)),'empty');assert.equal(E.fourCell(o.state,rot('g6',i)),'glass');assert.ok(rows(o.state,i,'d6','noCapture').some(r=>r.source===n));assert.equal(rows(o.state,i,'e5','noCapture').some(r=>r.source===n),mode==='ffa');assert.ok(o.events.some(x=>x.kind==='glass-broken'&&x.owner===n));
  g=fixture(i,mode,{e4:C('s'),e8:U('e','n'),d6:U('w','p')},undefined,'w');g=run(g,sp(i,'globe','d6')).state;assert.equal(g.iceWalls.length,3);g=start(g,s);o=run(g,sp(i,'fusionstrike','e4','e8'));assert.equal(o.state.iceWalls.length,0);assert.ok(rows(o.state,i,'e8','immobile').length);assert.deepEqual(o.state.obstacles,g.obstacles);
  g=fixture(i,mode,{d4:C('s'),b4:U('e','p')},undefined,'s','fortified');assert.equal(E.fourCell(g,rot('c4',i)),'obstacle');const before=JSON.stringify(g);assert.equal(has(g,sp(i,'fusionstrike','d4','b4')),false);assert.equal(E.applyFourAction(g,sp(i,'fusionstrike','d4','b4')).ok,false);assert.equal(JSON.stringify(g),before);
 });
}
test('real source Adaptation last loss type and expiry, original Conculysts LIFO with no stale state',()=>{
 let g=D.newGame('caliban','volt','7k/8/8/8/2B1P1r1/8/8/K7 b - - 0 1',{rapid:true});g.fx[g.ids.c4]={special:'sentient'};assert.ok(D.playMove(g,'g4','e4'));assert.equal(g.team.w.adaptKind,'r');assert.equal(g.team.w.adaptUntil,3);assert.ok(D.playMove(g,'a1','a2'));assert.equal(D.normalMoves(g,'e4').some(x=>x.to==='c4'),false);
 g=D.newGame('caliban','volt','7k/8/8/4n3/2B2Br1/8/8/K7 b - - 0 1',{rapid:true});const a=g.ids.c4,b=g.ids.f4;g.fx[a]={special:'sentient'};g.fx[b]={special:'sentient'};assert.ok(D.playMove(g,'g4','f4'));assert.ok(D.playMove(g,'a1','a2'));assert.ok(D.playMove(g,'e5','c4'));assert.equal(g.team.w.adaptKind,'n');assert.deepEqual(g.grave.w.map(x=>x.id),[b,a]);assert.ok(D.playSpell(g,'progeny','e2'));assert.equal(g.ids.e2,a);assert.deepEqual(g.fx[a],{special:'sentient'});assert.deepEqual(g.grave.w.map(x=>x.id),[b]);assert.ok(D.playMove(g,'h8','h7'));g.slots.w.progeny.readyAt=g.turns.w;assert.ok(D.playSpell(g,'progeny','d2'));assert.equal(g.ids.d2,b);assert.equal(g.grave.w.length,0);
});
test('real source Fusion Hallowed immunity skips frozen, hostile monarch on same line veto',()=>{
 let g=D.newGame('caliban','oberon','7k/8/3n4/8/3B4/8/8/K7 b - - 0 1',{rapid:true});g.fx[g.ids.d4]={special:'sentient'};assert.ok(D.playSpell(g,'hallowed','d6'));assert.ok(D.playSpell(g,'fusionstrike','d4','d6'));assert.equal(g.frozen[g.ids.d6],undefined);
 g=D.newGame('caliban','volt','3k4/8/3n4/8/3B4/8/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.d4]={special:'sentient'};assert.equal(D.playSpell(g,'fusionstrike','d4','d6'),false);
});
