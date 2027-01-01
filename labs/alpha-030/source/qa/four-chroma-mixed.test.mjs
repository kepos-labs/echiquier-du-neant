import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';import {statusAt} from '../public/echiquier/four-status.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved});const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,mode='ffa',turn='s',topology='cross')=>E.createFourPosition({board:{...K,...extra},kits,mode,turn,topology,experimentalKits:true,rapid:true});
const sp=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})}),bonus=(from,to)=>({kind:'bonus',bonusId:'thornstep',from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.equal(out.ok,true,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){assert.equal(has(g,a),false);const before=JSON.stringify(g);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind),glass=g=>g.glassWalls.map(w=>w.square).sort();
test('real Thorn Step with Feu, Verre, foreign EP and Banshee aura refuses terrain, no tick/expiry/CD, consuming EP waits for normal boundary',()=>{
 let g=fix({e4:u('s','n'),f4:u('e','n'),f5:u('n','n'),e2:u('w','r'),f2:u('w','b'),b5:u('w','p',false),b4:u('s','p')},{s:'chroma',e:'nezha',n:'gara',w:'banshee'});g=play(g,sp('thorns','e4')).state;g=play(g,sp('firewalker','f4','h4')).state;g=play(g,sp('vitrify','e5','g5')).state;g=play(g,m('b5','d5')).state;
 assert.equal(g.turn,'s');assert.ok(g.fires.f4&&g.fires.g4);assert.deepEqual(glass(g),['e5','g5']);assert.ok(g.ep.w);refused(g,bonus('e4','f4'));refused(g,bonus('e4','e5'));
 const before=structuredClone(g),ep={...m('b4','c5'),enPassant:g.board.d5.id};assert.ok(has(g,ep));const step=bonus('e4','d4'),out=play(g,step);g=out.state;assert.equal(g.turn,'s');assert.equal(g.ply,before.ply);assert.deepEqual(g.turns,before.turns);assert.deepEqual(g.powerSlots,before.powerSlots);assert.deepEqual(g.fires,before.fires);assert.deepEqual(g.glassWalls,before.glassWalls);assert.deepEqual(g.ep,before.ep);assert.deepEqual(g.quiet,before.quiet);assert.ok(!out.events.some(e=>['fire-expired','glass-expired','ep-expired','pass','spell'].includes(e.kind)));assert.ok(has(g,ep));refused(g,bonus('d4','e4'));
 const take=play(g,ep);assert.equal(take.state.turn,'e');assert.equal(take.state.ply,before.ply+1);assert.deepEqual(take.state.fires,{});assert.deepEqual(glass(take.state),['e5','g5']);assert.equal(take.state.ep.w,undefined);assert.ok(take.events.some(e=>e.kind==='fire-expired'));assert.ok(!take.events.some(e=>e.kind==='glass-expired'));
});
test('real Effigy Chroma victim-force geometry remains camp-specific: Nezha can land on flame, nonimmune cannot',()=>{
 // E makes fire e5/f5 by moving a Knight to g5. S Chroma next lap cannot own that fire;
 // N casts Effigy first after E and pushes Nezha g5 back into f5.
 let g=fix({e5:u('e','n'),h5:u('n','r')},{s:'gara',e:'nezha',n:'chroma',w:'baruuk'},'ffa','e');g=play(g,sp('firewalker','e5','g5')).state;assert.ok(g.fires.f5);const out=play(g,sp('effigy','h5'));assert.equal(out.state.board.f5.seat,'e');assert.equal(rows(out.state,'f5','immobile').length,0);
 // Other camp is not immune: actual E fire + N Effigy push W Knight f6 down into f5.
 g=fix({e5:u('e','n'),f6:u('w','n'),f7:u('n','r')},{s:'gara',e:'nezha',n:'chroma',w:'baruuk'},'ffa','e');g=play(g,sp('firewalker','e5','g5')).state;const frozen=play(g,sp('effigy','f7'));assert.equal(frozen.state.board.f6.seat,'w');assert.ok(rows(frozen.state,'f6','immobile').length);assert.equal(frozen.state.board.f5,undefined);
});
for(const target of ['nezha','baruuk','harrow'])test(`real Effigy Chroma ordinary attempt vs ${target} protection preserves replacement/denial and cannot reset own CD`,()=>{
 let g=fix({e4:u('s','r'),e6:u('e','n')},{s:'chroma',e:target,n:'gara',w:'ivara'});g.powerSlots.s.spectral.readyAt=8;g=play(g,sp('effigy','e4')).state;
 g=play(g,sp(target==='nezha'?'halo':target==='baruuk'?'elude':'pact','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);assert.equal(g.turn,'s');const a=m('e4','e6');
 if(target==='harrow'||target==='baruuk'){refused(g,a);assert.ok(rows(g,'e6',target==='harrow'?'absoluteGuard':'elude').length);assert.equal(g.powerSlots.s.spectral.readyAt,8);return;}
 const out=play(g,a);assert.equal(out.state.board.e4.seat,'s');assert.equal(out.state.board.e6.seat,'e');assert.equal(out.state.powerSlots.s.spectral.readyAt,8);assert.ok(!out.events.some(e=>e.kind==='capture'||e.effect==='chromaReset'));assert.equal(rows(out.state,'e4','immobile').length,0);
 assert.ok(out.events.some(e=>e.effect==='haloConsumed'));
});
test('Chroma/Nezha/Gara/Baruuk mixed all maps and modes, four rotations and actual opening actions',()=>{
 const ids=['chroma','nezha','gara','baruuk'],geometry=board=>Object.fromEntries(Object.entries(board).map(([s,{seat,type,moved}])=>[s,{seat,type,moved}]));for(const topology of E.FOUR_TOPOLOGIES)for(const mode of E.FOUR_MODES)for(let i=0;i<4;i++){
  const kits=Object.fromEntries(E.FOUR_SEATS.map((c,j)=>[c,ids[(i+j)%4]])),firstSeat=E.FOUR_SEATS[i];let g=E.newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});assert.deepEqual(geometry(g.board),geometry(prepareRosterFormation(kits,topology).board));assert.deepEqual(g.kits,kits);assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)&&E.fourPowerStatus(g,c).length===3));assert.deepEqual(g.fires,{});assert.deepEqual(g.glassWalls,[]);assert.equal(g.restraints[E.FOUR_SEATS.find(c=>kits[c]==='baruuk')],4);
  for(let turn=0;turn<4;turn++){const a=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=play(g,a).state;}assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);assert.equal(g.result,null);
 }
});
test('range-three actual Chroma capture through no barrier bypasses Elude by ordinary distance, decreases only Baruuk restraint, not Chroma CD',()=>{
 let g=fix({e3:u('s','r'),e6:u('e','n')},{s:'chroma',e:'baruuk',n:'gara',w:'ivara'});g.powerSlots.s.spectral.readyAt=8;g=play(g,sp('effigy','e3')).state;g=play(g,sp('elude','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);assert.ok(rows(g,'e6','elude').length);assert.equal(g.restraints.e,3);const out=play(g,m('e3','e6'));assert.equal(out.state.board.e6.seat,'s');assert.equal(out.state.restraints.e,2);assert.equal(out.state.powerSlots.s.spectral.readyAt,8);assert.ok(out.events.some(e=>e.kind==='capture'));assert.ok(!out.events.some(e=>e.effect==='chromaReset'));
});
