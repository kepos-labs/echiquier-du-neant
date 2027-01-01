import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type)=>({seat,type,moved:true}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const pos=(pieces,opts={})=>E.createFourPosition({board:{...K,...pieces},topology:'cross',kits:{s:'nokko',e:'mag',n:'ember',w:'rhino'},experimentalKits:true,rapid:true,...opts});
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function run(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
test('Nokko summons an immobile Amanite; actual hostile landing triggers exactly once',()=>{let g=pos({e5:u('s','r'),g7:u('e','r')});g=run(g,sp('amanite','f5')).state;assert.equal(g.board.f5.token,'mushroom_amanite');assert.equal(g.board.f5.expiresAt,3);g=run(g,m('g7','g5')).state;assert.equal(g.board.f5.amaniteUsed,true);assert.ok(statusAt(g.statusBook,g,g.board.g5.id,'immobile').length);});
test('Nokko real classical capture saves original identity and no grave',()=>{let g=pos({e5:u('s','n'),g5:u('e','r')});const id=g.board.e5.id;g=run(g,sp('dawncap','e4')).state;const o=run(g,m('g5','e5'));assert.equal(o.state.board.e4.id,id);assert.equal(o.state.board.e5.seat,'e');assert.equal(o.state.nokkoState.s.decompositionUsed,true);assert.equal(o.state.graves.s.length,0);assert.ok(!o.events.some(e=>e.kind==='capture'));});
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
function rotate(i,mode,pieces,opts={}){const board=Object.fromEntries(Object.entries({...K,...pieces}).map(([s,p])=>[rot(s,i),{...p,seat:seat(p.seat,i)}]));return E.createFourPosition({board,mode,topology:'cross',turn:seat('s',i),kits:{[seat('s',i)]:'nokko',[seat('e',i)]:'mag',[seat('n',i)]:'ember',[seat('w',i)]:'rhino'},experimentalKits:true,rapid:true,...opts});}
const power=(i,id,from,to=from)=>sp(id,rot(from,i),rot(to,i)),move=(i,from,to)=>m(rot(from,i),rot(to,i));
const at=(g,i,s)=>g.board[rot(s,i)];
function start(g,c){g.turn=c;g.ready=false;return E.settleFourTurn(g).state;}
function grant(g,s,kind,source,value=true,duration=5){g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,clock:'source-start',duration,value});}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('rotation '+i+' '+mode+' summon, cap, terrain, one trigger, hostile landing',()=>{
  let g=rotate(i,mode,{e5:u('s','n'),g7:u('e','r'),g4:u('n','n')});const s=seat('s',i),e=seat('e',i);g=run(g,power(i,'amanite','f5')).state;
  assert.equal(at(g,i,'f5').token,'mushroom_amanite');g=run(g,move(i,'g7','g5')).state;assert.ok(at(g,i,'f5').amaniteUsed);assert.ok(statusAt(g.statusBook,g,at(g,i,'g5').id,'immobile').length);
  g=start(g,s);assert.equal(has(g,move(i,'f5','h6')),false);assert.equal(has(g,power(i,'dawncap','f5')),false);g=run(g,power(i,'dawncap','e4')).state;g=start(g,s);assert.equal(has(g,power(i,'amanite','f4')),false);assert.equal(has(g,power(i,'dawncap','f4')),false);
 });
 test('rotation '+i+' '+mode+' decomposition restores identity once; grave and hooks not triggered',()=>{
  let g=rotate(i,mode,{e5:u('s','n'),g5:u('e','r'),f7:u('e','r')});const s=seat('s',i),e=seat('e',i),id=at(g,i,'e5').id;
  grant(g,rot('e5',i),'rangeCap',e,1);g=run(g,power(i,'dawncap','e4')).state;
  let o=run(g,move(i,'g5','e5'));g=o.state;assert.equal(at(g,i,'e4').id,id);assert.equal(at(g,i,'e4').moved,true);assert.ok(statusAt(g.statusBook,g,id,'rangeCap').length);assert.equal(g.nokkoState[s].decompositionUsed,true);assert.equal(g.graves[s].length,0);assert.ok(!o.events.some(e=>e.kind==='capture'));
  g=start(g,s);g=run(g,power(i,'amanite','f4')).state;g=start(g,e);o=run(g,move(i,'e5','e4'));assert.equal(o.state.graves[s].length,1);assert.equal(at(o.state,i,'f4').token,'mushroom_amanite');
 });
 test('rotation '+i+' '+mode+' chain chooses hostile and own mushroom, ignores partner, resets TTL',()=>{
  let g=rotate(i,mode,{e5:u('s','r'),e7:u('e','n'),f7:u('w','p'),f6:u('n','p')});const s=seat('s',i),e=seat('e',i);
  g=run(g,power(i,'amanite','e6')).state;g=start(g,s);g.board[rot('e6',i)]={...at(g,i,'e6'),amaniteUsed:true};
  const o=run(g,power(i,'sporesource','e5','e7'));g=o.state;assert.ok(statusAt(g.statusBook,g,at(g,i,'e7').id,'noCapture').length);assert.equal(at(g,i,'e6').amaniteUsed,false);assert.equal(at(g,i,'e6').expiresAt,g.turns[s]+2);
  if(mode==='teams')assert.equal(statusAt(g.statusBook,g,at(g,i,'f6').id,'immobile').length,0);
  assert.equal(E.applyFourAction(g,{...power(i,'sporesource','e5','e7'),chain:['f6']}).ok,false);
 });
 test('rotation '+i+' '+mode+' dawn start snapshot, mask without purge, CD refund on classical capture',()=>{
  let g=rotate(i,mode,{e5:u('s','r'),e8:u('e','n')});const s=seat('s',i),e=seat('e',i);
  grant(g,rot('e5',i),'noCapture',e);grant(g,rot('e5',i),'rangeCap',e,1);
  g=run(g,power(i,'dawncap','f5')).state;g=start(g,s);
  const id=at(g,i,'e5').id;assert.deepEqual(g.nokkoState[s].dawnIds,[id]);assert.ok(statusAt(g.statusBook,g,id,'noCapture').length);
  const before=g.powerSlots[s].dawncap.readyAt;g=run(g,move(i,'e5','e8')).state;assert.equal(g.powerSlots[s].dawncap.readyAt,before-1);assert.ok(statusAt(g.statusBook,g,id,'rangeCap').length);
  g=start(g,s);assert.equal(g.nokkoState[s].dawnIds.includes(id),false);
 });
}
test('source-matched chain destroys already immobilized secondary pawn, not a capture',()=>{let g=pos({e5:u('s','r'),e7:u('e','n'),e8:u('e','p')});grant(g,'e8','immobile','s');const o=run(g,sp('sporesource','e5','e7'));assert.equal(o.state.board.e8,undefined);assert.equal(o.state.graves.e.length,0);assert.ok(o.events.some(x=>x.kind==='destroy'&&x.square==='e8'));});
test('remote and shield rebounds do not consume decomposition',()=>{let g=pos({e5:u('s','n'),g5:u('e','r')},{kits:{s:'nokko',e:'excalibur',n:'ember'}});g=run(g,sp('dawncap','e4')).state;let h=run(g,sp('blade','g5','e5')).state;assert.equal(h.nokkoState.s.decompositionUsed,false);assert.equal(h.graves.s.length,1);grant(g,'e5','absorb','s');h=run(g,m('g5','e5')).state;assert.equal(h.nokkoState.s.decompositionUsed,false);assert.equal(h.graves.s.length,0);});
test('expired opaque body loses active cap and cannot be refreshed or used for decomposition; owner elimination removes it',()=>{let g=pos({h4:u('e','r'),e4:u('s','r'),g4:u('n','p')},{kits:{s:'mag',e:'rhino',n:'nokko'},turn:'n'});g=run(g,sp('amanite','h3')).state;g.turns.n=3;g=start(g,'n');assert.equal(g.board.h3.expired,true);assert.equal(E.fourIsCheck(g,'s'),false);assert.ok(has(g,sp('dawncap','g12')));let o=E.forfeitFourSeat(g,'n');assert.equal(o.state.board.h3,undefined);assert.equal(o.state.nokkoState.n,undefined);});
test('metadata, native admission and network gate',()=>{assert.equal(E.FOUR_STARTER_KITS.nokko,undefined);assert.throws(()=>E.newFourGame({kits:{s:'nokko'}}));assert.deepEqual(E.FOUR_KITS.nokko.spells.map(p=>[p.id,p.uses,p.unlock,p.cd]),[['amanite',3,2,3],['dawncap',2,5,4],['sporesource',1,11,0]]);});
test('all eight maps, both modes and four first camps, exact native gate and one classical cycle',()=>{for(const topology of E.FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of E.FOUR_SEATS){let g=E.newFourGame({topology,mode,firstSeat,kits:Object.fromEntries(E.FOUR_SEATS.map(s=>[s,'nokko'])),experimentalKits:true});assert.equal(Object.values(g.board).length,64);assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)));for(let t=0;t<4;t++){const a=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=run(g,a).state;}}});
test('nearest invalid pawn return does not search alternate mushroom',()=>{let g=pos({e2:u('s','p'),e5:u('e','r')});g=run(g,sp('amanite','f4')).state;g=start(g,'s');g=run(g,sp('dawncap','e1')).state;const o=run(g,m('e5','e2'));assert.equal(o.state.nokkoState.s.decompositionUsed,false);assert.equal(o.state.graves.s.length,1);assert.equal(o.state.board.e1.token,'mushroom_dawn');assert.equal(o.state.board.f4.token,'mushroom_amanite');});
test('decomposition veto if return newly checks another hostile king, keep normal capture legal',()=>{let g=pos({e5:u('s','r'),g5:u('e','r'),g11:u('s','p')});g=run(g,sp('amanite','g12')).state;const o=run(g,m('g5','e5'));assert.equal(o.state.nokkoState.s.decompositionUsed,false);assert.equal(o.state.board.g12.token,'mushroom_amanite');assert.equal(o.state.graves.s.length,1);});
test('Frost real ice-slide final destination triggers Amanite, not transient square',()=>{let g=pos({e5:u('s','r'),g7:u('e','r')},{kits:{s:'nokko',e:'mag',n:'frost'}});g=run(g,sp('amanite','f4')).state;g.ice.g5={owner:'n',expiresAt:2};const o=run(g,m('g7','g5'));assert.equal(o.state.board.g4.id,'e:g7');assert.ok(o.state.board.f4.amaniteUsed);});
test('partner arrival does not trigger Amanite',()=>{let g=pos({e5:u('s','r'),g7:u('n','r'),i5:u('e','r')},{mode:'teams'});g=run(g,sp('amanite','f5')).state;g=start(g,'n');g=run(g,m('g7','g5')).state;assert.equal(g.board.f5.amaniteUsed,false);g=start(g,'e');g=run(g,m('i5','g5')).state;assert.equal(g.board.f5.amaniteUsed,true);});
test('capturing a mushroom is token-only: no real-capture hook or grave, no Décomposition',()=>{let g=pos({e5:u('s','n'),g5:u('e','r')},{kits:{s:'nokko',e:'excalibur',n:'ember'}});g=run(g,sp('amanite','f5')).state;const o=run(g,m('g5','f5'));assert.equal(o.state.board.f5.seat,'e');assert.equal(o.state.nokkoState.s.decompositionUsed,false);assert.equal(o.state.graves.s.length,0);assert.ok(o.events.some(x=>x.kind==='token-captured'));assert.ok(!o.events.some(x=>x.kind==='capture'));assert.equal(o.state.effects[o.state.board.f5.id],undefined);});
test('two Amanites trigger on the same arrival',()=>{let g=pos({e5:u('s','r'),g7:u('e','r')});g=run(g,sp('amanite','f5')).state;g=start(g,'s');g.powerSlots.s.amanite.readyAt=g.turns.s;g=run(g,sp('amanite','g4')).state;const o=run(g,m('g7','g5'));assert.ok(o.state.board.f5.amaniteUsed&&o.state.board.g4.amaniteUsed);assert.equal(o.events.filter(x=>x.kind==='amanite-trigger').length,2);});
test('mixed exact formation on all maps, FFA and teams, complete first cycle',()=>{for(const topology of E.FOUR_TOPOLOGIES)for(const mode of ['ffa','teams']){let g=E.newFourGame({topology,mode,firstSeat:'s',kits:{s:'nokko',e:'frost',n:'ember',w:'rhino'},experimentalKits:true});assert.equal(Object.values(g.board).length,64);assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)));for(let t=0;t<4;t++){const a=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=run(g,a).state;}}});
test('third-party Mag force does not trigger Amanite',()=>{let g=pos({e5:u('s','r'),i5:u('e','p')},{kits:{s:'nokko',e:'volt',n:'ember',w:'mag'}});g=run(g,sp('amanite','f5')).state;g=start(g,'w');const o=run(g,sp('pull','i5','g5'));assert.equal(o.state.board.g5.seat,'e');assert.equal(o.state.board.f5.amaniteUsed,false);});
test('new Fury from actual knight capture is respected by arrival trigger, consumes Amanite only',()=>{let g=pos({e5:u('s','r'),f7:u('e','n'),g5:u('n','p')},{kits:{s:'nokko',e:'valkyr',n:'ember'}});g=run(g,sp('amanite','f5')).state;const o=run(g,m('f7','g5')),id=o.state.board.g5.id;assert.ok(statusAt(o.state.statusBook,o.state,id,'fury').length);assert.equal(statusAt(o.state.statusBook,o.state,id,'immobile').length,0);assert.equal(o.state.board.f5.amaniteUsed,true);});
import {startFourServer} from '../server/four-server.mjs';
test('Nokko JS exact dev asset only, no API or network kit admission',async t=>{const dev=await startFourServer({serveGame:true});t.after(()=>dev.close());const closed=await startFourServer({serveGame:false});t.after(()=>closed.close());const path='/echiquier/four-kit-nokko.mjs';assert.equal((await fetch(dev.url+path)).status,200);assert.equal((await fetch(closed.url+path)).status,404);});
