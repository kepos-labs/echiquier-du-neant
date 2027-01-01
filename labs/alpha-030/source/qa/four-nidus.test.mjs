import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as D from '../public/echiquier/engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
import {FOUR_HELD_KITS} from '../public/echiquier/four-kits.mjs';
import {prepareRosterFormation,rosterFormationStatus,buildRosterFormation} from '../public/echiquier/four-formation.mjs';
import {transposedFormation,assemble} from '../tools/four-formation-oracle.mjs';
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
const U=(seat,type)=>({seat,type,moved:true}),K={h1:U('s','k'),n8:U('e','k'),g14:U('n','k'),a7:U('w','k')};
function fixture(i,mode,pieces,kits={s:'nidus',e:'rhino',n:'ember',w:'frost'},turn='s',topology='cross'){
 const b=Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{...p,seat:seat(p.seat,i)}]));
 return E.createFourPosition({board:b,mode,topology,turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,heldKits:true,rapid:true});
}
const m=(i,from,to,promotion)=>({kind:'move',from:rot(from,i),to:rot(to,i),...(promotion?{promotion}:{})}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function run(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function start(g,c){return E.settleFourTurn({...g,turn:c,ready:false}).state;}
const at=(g,i,s)=>g.board[rot(s,i)],rows=(g,i,s,k)=>statusAt(g.statusBook,g,at(g,i,s).id,k);
function grant(g,i,s,source,kind,value=true,duration=4){g.statusBook=putStatus(g.statusBook,g,{pieceId:at(g,i,s).id,source:seat(source,i),kind,clock:'source-start',duration,value});}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`${mode} ${i}: Mutation optional n/p only real final local9, no extra turn or false promotion after bounce`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{e8:U('s','p'),f9:U('e','n')});const id=at(g,i,'e8').id;
  for(const type of ['p','n']){const o=run(g,m(i,'e8','e9',type));assert.equal(at(o.state,i,'e9').id,id);assert.equal(at(o.state,i,'e9').type,type);assert.equal(o.state.turns[s],g.turns[s]+1);assert.notEqual(o.state.turn,s);}
  assert.equal(has(g,m(i,'e8','e9')),false);assert.equal(has(g,m(i,'e8','e9','q')),false);assert.ok(has(g,m(i,'e8','f9','n')));grant(g,i,'f9','e','absorb');assert.ok(has(g,m(i,'e8','f9')));assert.equal(has(g,m(i,'e8','f9','n')),false);const o=run(g,m(i,'e8','f9'));assert.equal(at(o.state,i,'e8').id,id);assert.equal(at(o.state,i,'e8').type,'p');assert.equal(rows(o.state,i,'f9','absorb').length,0);
 });
 test(`${mode} ${i}: Virulence pair local file simultaneous, single option, no mutation/promotion/EP`,()=>{
  const s=seat('s',i);const g=fixture(i,mode,{e5:U('s','p'),e8:U('s','p'),f5:U('s','p'),e10:U('s','p')});assert.equal(has(g,sp(i,'virulence','e5','f5')),false);assert.equal(has(g,sp(i,'virulence','e5','e10')),false);const o=run(g,sp(i,'virulence','e5','e8'));assert.equal(at(o.state,i,'e6').type,'p');assert.equal(at(o.state,i,'e9').type,'p');assert.equal(o.state.ep[s],undefined);assert.equal(o.state.turns[s],1);assert.equal(o.state.powerSlots[s].virulence.remaining,2);const single=run(g,sp(i,'virulence','e5'));assert.equal(at(single.state,i,'e8').type,'p');assert.equal(at(single.state,i,'e6').type,'p');assert.equal(at(g,i,'e5').type,'p');
  const h=fixture(i,mode,{e5:U('s','p'),e6:U('s','p')});assert.equal(has(h,sp(i,'virulence','e5','e6')),false);
 });
 test(`${mode} ${i}: Larva orthogonal then local file/rank, own/hostile only; selected hostile freezes on next turn`,()=>{
  const s=seat('s',i),e=seat('e',i),n=seat('n',i);let g=fixture(i,mode,{d5:U('e','p'),e4:U('s','p'),d4:U('e','p'),f5:U('n','p')});const id=at(g,i,'d5').id;let o=run(g,sp(i,'larva','e5'));assert.equal(at(o.state,i,'e5').id,id);assert.equal(rows(o.state,i,'e5','immobile')[0].until,g.turns[e]+1);assert.equal(at(o.state,i,'e4').seat,s);assert.equal(at(o.state,i,'f5').seat,n);
  grant(g,i,'d5','e','forceImmune');o=run(g,sp(i,'larva','e5'));assert.equal(at(o.state,i,'e5').seat,s);assert.equal(rows(o.state,i,'e5','immobile').length,0);assert.equal(at(o.state,i,'d5').id,id);
  g=fixture(i,mode,{f5:U('n','p')});assert.equal(has(g,sp(i,'larva','e5')),mode==='ffa');
 });
 test(`${mode} ${i}: Ravenous complete 3x3, forward threat and capture belong to source only, exact expiry`,()=>{
  const s=seat('s',i),e=seat('e',i),n=seat('n',i);let g=fixture(i,mode,{e5:U('s','p'),e6:U('e','p'),f5:U('n','p'),f4:U('e','p')});assert.equal(has(g,m(i,'e5','e6')),false);g=run(g,sp(i,'ravenous','e5')).state;assert.equal(Object.keys(g.infested).length,9);assert.ok(Object.values(g.infested).every(r=>r.owner===s&&r.expiresAt===2));g=start(g,s);assert.ok(has(g,m(i,'e5','e6')));let o=run(g,m(i,'e5','e6'));assert.equal(at(o.state,i,'e6').seat,s);assert.equal(o.state.graves[e].length,1);g=start(g,n);assert.equal(has(g,m(i,'f5','f4')),false);g.turns[s]=2;g=start(g,s);assert.equal(Object.keys(g.infested).length,0);assert.equal(has(g,m(i,'e5','e6')),false);
  let h=fixture(i,mode,{n8:undefined,e6:U('e','k'),e5:U('s','p')});assert.equal(has(h,sp(i,'ravenous','e5')),false);h=run(h,sp(i,'ravenous','e4')).state;assert.ok(E.fourIsCheck(h,e));
 });
 test(`${mode} ${i}: actual terrain slot exclusive, Frost slide and Nova final local9 mutation, Larva never mutates`,()=>{
  const s=seat('s',i),e=seat('e',i),n=seat('n',i),w=seat('w',i);let g=fixture(i,mode,{e7:U('s','p'),f8:U('s','p')},{s:'nidus',e:'rhino',n:'nova',w:'frost'},'w');g=run(g,sp(i,'freeze','e8')).state;g=start(g,s);assert.equal(has(g,sp(i,'ravenous','e7')),false);let o=run(g,m(i,'e7','e8','n'));assert.equal(at(o.state,i,'e9').type,'n');assert.ok(o.events.some(x=>x.kind==='ice-slide'));let h=fixture(i,mode,{e7:U('s','p')},{s:'nidus',e:'rhino',n:'nova',w:'frost'},'n');h=run(h,[sp(i,'wormhole','e8','f9'),sp(i,'wormhole','f9','e8')].find(a=>has(h,a))).state;h=start(h,s);o=run(h,m(i,'e7','e8','p'));assert.equal(at(o.state,i,'f9').type,'p');assert.ok(o.events.some(x=>x.kind==='wormhole-transfer'));
  g=fixture(i,mode,{e8:U('s','p')});g=run(g,sp(i,'larva','e9')).state;assert.equal(at(g,i,'e9').type,'p');assert.equal(g.turns[s],1);
 });
 test(`${mode} ${i}: Voracity promotion on forward capture rank11 still classic q/r/b/n; no straight EP`,()=>{
  const s=seat('s',i);let g=fixture(i,mode,{e10:U('s','p'),e11:U('e','r')});g=run(g,sp(i,'ravenous','e10')).state;g=start(g,s);for(const type of E.FOUR_PROMOTIONS)assert.ok(has(g,m(i,'e10','e11',type)));assert.equal(has(g,m(i,'e10','e11','p')),false);assert.equal(at(run(g,m(i,'e10','e11','n')).state,i,'e11').type,'n');
 });
}
test('exact source 22 pieces, mutation p/n no extra turn, Virulence does not mutate',()=>{
 let g=D.newGame('nidus','nidus'),ps=g.chess.board().flat().filter(Boolean);for(const c of ['w','b']){const a=ps.filter(p=>p.color===c);assert.equal(a.length,22);assert.deepEqual(['p','n','b','r','q','k'].map(t=>a.filter(p=>p.type===t).length),[14,3,2,2,0,1]);}for(const promotion of ['p','n']){g=D.newGame('nidus','volt','7k/8/8/3P4/8/8/8/K7 w - - 0 1',{rapid:true});const id=g.ids.d5;assert.ok(D.playMove(g,'d5','d6',promotion));assert.equal(g.ids.d6,id);assert.equal(g.chess.get('d6').type,promotion);assert.equal(g.chess.turn(),'b');}g=D.newGame('nidus','volt','7k/8/8/3P4/8/3P4/8/K7 w - - 0 1',{rapid:true});assert.ok(D.playSpell(g,'virulence','d3','d5'));assert.equal(g.chess.get('d6').type,'p');assert.equal(g.chess.get('d4').type,'p');
});
test('source Larva tie orthogonal coordinate and Ravenous true forward royal threat/capture',()=>{
 let g=D.newGame('nidus','volt','7k/8/8/8/3P4/2p5/8/K7 w - - 0 1',{rapid:true});const id=g.ids.c3;assert.ok(D.playSpell(g,'larva','d3'));assert.equal(g.ids.d3,id);assert.ok(D.stunnedAt(g,'d3'));g=D.newGame('nidus','volt','7k/8/8/3p4/3P4/8/8/K7 w - - 0 1',{rapid:true});assert.equal(D.normalMoves(g,'d4').some(a=>a.to==='d5'),false);assert.ok(D.playSpell(g,'ravenous','d4'));assert.ok(D.playMove(g,'h8','h7'));assert.ok(D.playMove(g,'d4','d5'));assert.equal(g.chess.get('d5').color,'w');
});
test('Nidus held only, exact source 22, six maps admitted in 2 modes x 4 rotations, two split maps explicit HOLD; no fallback',()=>{
 assert.equal(E.FOUR_KITS.nidus,undefined);assert.equal(E.FOUR_EXPERIMENTAL_KITS.nidus,undefined);assert.equal(E.FOUR_STARTER_KITS.nidus,undefined);assert.deepEqual(FOUR_HELD_KITS.nidus.meta.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['virulence',3,2,3],['larva',2,5,4],['ravenous',1,11,0]]);assert.throws(()=>E.newFourGame({kits:{s:'nidus'},experimentalKits:true}));assert.throws(()=>E.createFourPosition({board:K,kits:{s:'nidus'},experimentalKits:true}));assert.throws(()=>E.newNidusHeldGame({kits:{s:'nidus',e:'volt',n:'mag',w:'excalibur'}}));
 let starts=0,steps=0,firstActions=0,hold=0,originalHold=0;for(const topology of E.FOUR_TOPOLOGIES)for(const kits of [{s:'nidus',e:'nidus',n:'nidus',w:'nidus'},{s:'nidus',e:'volt',n:'mag',w:'excalibur'}]){const status=rosterFormationStatus('nidus',topology);if(status.status==='capture-hold'){for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){assert.throws(()=>E.newNidusHeldGame({kits,topology,mode,firstSeat,heldKits:true}),/FORMATION_HOLD/);hold++;}continue;}const f=buildRosterFormation(kits,topology);for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){let g=E.createFourPosition({board:f.board,kits,topology,mode,turn:firstSeat,experimentalKits:true,heldKits:true});assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)));for(const c of E.FOUR_SEATS.filter(c=>kits[c]==='nidus')){const a=Object.values(g.board).filter(x=>x.seat===c);assert.equal(a.length,22);assert.equal(a.filter(x=>x.type==='p').length,14);assert.equal(a.filter(x=>x.type==='q').length,0);}const legal=E.fourLegalActions(g);assert.ok(legal.length);assert.ok(legal.every(a=>a.kind!=='move'||!g.board[a.to]&&!a.enPassant));for(const a of legal){const o=run(g,a);assert.equal(o.state.result,null);assert.equal(o.state.active.length,4);for(const victim of o.state.active)if(victim!==firstSeat&&E.fourIsCheck(o.state,victim))assert.ok(E.fourLegalActions({...o.state,turn:victim,ready:true}).length);firstActions++;}starts++;for(let t=0;t<4;t++){const a=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=run(g,a).state;steps++;}}}
 for(const topology of E.FOUR_TOPOLOGIES){const f=transposedFormation('nidus',topology),{board}=assemble(Object.fromEntries(E.FOUR_SEATS.map(c=>[c,f])));let captured=false;for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){const g=E.createFourPosition({board,kits:Object.fromEntries(E.FOUR_SEATS.map(c=>[c,'nidus'])),topology,mode,turn:firstSeat,experimentalKits:true,heldKits:true});if(E.fourLegalActions(g).some(a=>a.kind==='move'&&g.board[a.to]))captured=true;}assert.equal(captured,topology!=='fortified');if(captured)originalHold++;}
 assert.equal(starts,96);assert.equal(hold,32);assert.equal(originalHold,7);assert.equal(steps,384);console.log('Nidus reviewed native formation',starts,firstActions,steps,'HOLD',hold,'source original capture HOLD maps',originalHold);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`${mode} ${i}: Larva actual royal safety, no wrong retarget; Frost/Nova physical and cage filter`,()=>{
  const s=seat('s',i),e=seat('e',i),n=seat('n',i),w=seat('w',i);
  let g=fixture(i,mode,{h3:U('s','p'),h5:U('e','r'),f2:U('e','p')});assert.equal(has(g,sp(i,'larva','g3')),false);assert.equal(E.applyFourAction(g,sp(i,'larva','g3')).ok,false);assert.equal(g.powerSlots[s].larva.remaining,2);
  g=fixture(i,mode,{g12:U('e','p'),g10:U('w','r')});assert.equal(has(g,sp(i,'larva','f12')),mode==='ffa');
  g=fixture(i,mode,{e5:U('s','p'),e7:U('e','p')},{s:'nidus',e:'rhino',n:'nova',w:'frost'},'w');g=run(g,sp(i,'freeze','f6')).state;g=start(g,s);assert.equal(has(g,sp(i,'larva','f6')),false);
  g=fixture(i,mode,{e5:U('s','p'),g6:{...U('e','n'),logical:'venari'},f6:U('e','p')},{s:'nidus',e:'khora',n:'mag',w:'frost'},'e');g=run(g,sp(i,'strangledome','e6')).state;g=start(g,s);const o=run(g,sp(i,'larva','e6'));assert.equal(at(o.state,i,'e5').seat,s);assert.equal(at(o.state,i,'e6').seat,e);assert.equal(at(o.state,i,'f6'),undefined);
 });
 test(`${mode} ${i}: Ravenous forward control survives noCapture, terrain exclusive and elimination isolated`,()=>{
  const s=seat('s',i),e=seat('e',i),w=seat('w',i);let g=fixture(i,mode,{n8:undefined,e6:U('e','k'),e5:U('s','p')},{s:'nidus',e:'nidus',n:'ember',w:'frost'});grant(g,i,'e5','w','noCapture');let o=run(g,sp(i,'ravenous','e4'));g=o.state;assert.ok(E.fourIsCheck(g,e));assert.equal(Object.keys(g.infested).length,9);const before=JSON.stringify(g);if(mode==='ffa'){o=E.forfeitFourSeat(g,s);assert.equal(Object.keys(o.state.infested).length,0);assert.equal(JSON.stringify(g),before);}
  g=fixture(i,mode,{e5:U('s','p')},{s:'nidus',e:'nidus',n:'ember',w:'frost'});g=run(g,sp(i,'ravenous','e5')).state;g=start(g,w);assert.equal(has(g,sp(i,'freeze','f5')),false);g=start(g,e);assert.equal(has(g,sp(i,'ravenous','g5')),false);
  g=fixture(i,mode,{d4:U('s','p')},undefined,'s','fortified');assert.equal(E.fourCell(g,rot('c4',i)),'obstacle');assert.equal(has(g,sp(i,'ravenous','d4')),false);
 });
 test(`${mode} ${i}: true cross-axis EP cannot be captured straight in Ravenous`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{l5:U('s','p'),m6:{...U('e','p'),moved:false}});g=run(g,sp(i,'ravenous','l5')).state;g=start(g,e);g=run(g,m(i,'m6','k6')).state;assert.ok(g.ep[e]);g=start(g,s);const a=E.fourLegalActions(g).filter(x=>x.from===rot('l5',i)&&x.to===rot('l6',i));assert.equal(a.length,1);assert.equal(a[0].enPassant,undefined);const o=run(g,a[0]);assert.equal(at(o.state,i,'k6').seat,e);assert.equal(at(o.state,i,'l6').seat,s);
 });
}
import {startFourServer} from '../server/four-server.mjs';
test('Nidus dev module asset only and production whitelist unchanged',async t=>{const dev=await startFourServer({serveGame:true});t.after(()=>dev.close());const closed=await startFourServer({serveGame:false});t.after(()=>closed.close());const path='/echiquier/four-kit-nidus.mjs';assert.equal((await fetch(dev.url+path)).status,200);assert.equal((await fetch(closed.url+path)).status,404);assert.deepEqual(Object.keys(E.FOUR_STARTER_KITS),['mag','volt','excalibur']);});
test('explicit held constructor really creates six reviewed boards and refuses split map fallback',()=>{const kits={s:'nidus',e:'rhino',n:'mag',w:'excalibur'};for(const topology of E.FOUR_TOPOLOGIES){if(['expedition','island_deployment'].includes(topology)){assert.throws(()=>E.newNidusHeldGame({kits,topology,heldKits:true}),/FORMATION_HOLD/);continue;}const g=E.newNidusHeldGame({kits,topology,heldKits:true});assert.equal(Object.values(g.board).filter(x=>x.seat==='s').length,22);assert.equal(g.heldKits,true);assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)));}});
