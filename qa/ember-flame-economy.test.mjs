import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {actionPreview,resourceWidgets,pieceStatuses} from '../public/echiquier/presentation.mjs';
import {attacked,boardMap,captureAllowed,forceImmune,reach,sourceCanAct} from '../public/echiquier/terrain.mjs';
import {encodeCanonical,decodeCanonical} from '../public/echiquier/match-codec.mjs';
const lab=(w='ember',b='volt',fen='7k/8/8/8/3R4/8/PP6/K7 w - - 0 1')=>E.newGame(w,b,fen,{rapid:true,seed:4});
const move=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+'→'+b);
const spell=(g,id,a,b=a)=>assert.ok(E.playSpell(g,id,a,b),id+' '+a+'→'+b);
const fire=(g,s,owner,until=99)=>{g.terrain[s]={kind:'fire',owner,until};};
test('Immolation single ally, immediate end-of-turn tick, replacement and repeat target',()=>{
 const g=lab();assert.equal(E.FRAMES.ember.spells.find(x=>x.id==='immolate').uses,3);assert.equal(E.FRAMES.ember.spells.find(x=>x.id==='immolate').unlock,8);
 assert.equal(E.playSpell(g,'immolate','a1','a1'),false);
 spell(g,'immolate','d4');assert.equal(g.flames.w,1);assert.equal(g.team.w.immolationId,g.ids.d4);
 move(g,'h8','h7');assert.equal(g.flames.w,1);
 spell(g,'immolate','a2');assert.equal(g.flames.w,2);assert.equal(E.burnedAt(g,'d4'),false);assert.equal(E.burnedAt(g,'a2'),true);
 move(g,'h7','h8');spell(g,'immolate','d4');assert.equal(g.flames.w,3);assert.equal(g.bonus.w,1);assert.equal(g.slots.w.immolate.remaining,0);
});
test('independent stacked sources, mirror and owner-specific existing fire including king',()=>{
 const g=lab('ember','ember','7k/8/8/4n3/3R4/8/P7/K7 w - - 0 1');
 fire(g,'d4','w');fire(g,'e5','w');fire(g,'a1','b');
 spell(g,'immolate','d4');assert.equal(g.flames.w,3);assert.equal(g.bonus.w,1);assert.equal(g.flames.b,0);
 move(g,'h8','h7');assert.equal(g.flames.b,1);assert.equal(g.flames.w,3);
 const ply=g.ply,charges=g.slots.w.fireball.remaining;spell(g,'fireball','b3');
 assert.equal(g.ply,ply);assert.equal(g.flames.w,3);assert.equal(g.slots.w.fireball.remaining,charges);assert.equal(g.bonus.w,0);
 move(g,'d4','d3');assert.equal(g.flames.w,5);assert.equal(g.team.w.flameRemainder,2);
});
test('capture immune to control, not capture; removal and resurrection does not reactivate',()=>{
 const g=lab('ember','volt','7k/8/8/8/3R3r/8/P7/K7 w - - 0 1');
 g.frozen[g.ids.d4]={color:'w',until:10};g.fx[g.ids.d4]={silence:10,slow:10};
 spell(g,'immolate','d4');assert.equal(E.stunnedAt(g,'d4'),false);assert.ok(pieceStatuses(g,'d4').some(x=>x.label.includes('Immolation')));
 move(g,'h4','d4');assert.equal(g.team.w.immolationId,undefined);assert.equal(g.flames.w,1);
 g.flames.w=5;move(g,'a2','a3');move(g,'h8','h7');
 const id=g.grave.w.find(x=>x.type==='r').id;spell(g,'inferno','grave:'+id,'b1');assert.equal(E.burnedAt(g,'b1'),false);assert.equal(g.flames.w,1);
});
test('preview, persistence and repetition are exact and pure',()=>{
 const g=E.newGame('ember','volt',undefined,{rapid:true,seed:4});const before=encodeCanonical(g);
 const a=E.spellActions(g,'immolate','a2').find(x=>x.to==='a2');assert.ok(a);assert.ok(actionPreview(g,{action:a,spellId:'immolate',to:'a2'}));assert.equal(encodeCanonical(g),before);
 spell(g,'immolate','a2');const blob=encodeCanonical(g),decoded=decodeCanonical(blob);assert.equal(encodeCanonical(decoded),blob);assert.equal(decoded.team.w.immolationId,g.ids.a2);assert.equal(decoded.team.w.flameRemainder,1);
 assert.ok(resourceWidgets(g,'w').some(x=>x.label==='Flammes'));
 const alt=structuredClone(g.team.w);g.team.w.flameRemainder=2;assert.notEqual(E.privateRepetitionKey(g),E.privateRepetitionKey(decoded));g.team.w=alt;
});

test('latent restrictions and exact reach are masked only while active',()=>{
 const g=lab('ember','volt','7k/8/3p4/8/3R4/8/PP6/K7 w - - 0 1'),id=g.ids.d4;
 g.frozen[id]={color:'w',until:10};g.fx[id]={silence:10,slow:10};g.team.w.disarm=10;
 assert.equal(reach(g,'d4',g.chess.get('d4')),1);assert.equal(captureAllowed(g,boardMap(g.chess),'d4','d6',true),false);
 spell(g,'immolate','d4');assert.equal(g.frozen[id].until,10);assert.equal(g.fx[id].silence,10);
 assert.equal(reach(g,'d4',g.chess.get('d4')),7);assert.equal(captureAllowed(g,boardMap(g.chess),'d4','d6',true),true);
 assert.equal(sourceCanAct(g,'d4',g.chess.get('d4')),true);assert.equal(forceImmune(g,g.chess.get('d4'),'d4','b'),true);assert.equal(forceImmune(g,g.chess.get('d4'),'d4','w'),false);
 assert.equal(attacked(g,boardMap(g.chess),'h4','w'),true);
 move(g,'h8','h7');assert.ok(E.normalMoves(g,'d4').some(m=>m.to==='d6'));
 spell(g,'immolate','b2');assert.equal(E.stunnedAt(g,'d4'),true);assert.equal(reach(g,'d4',g.chess.get('d4')),1);assert.equal(g.fx[id].silence,10);
});
test('hostile terrain cannot force the active piece but allied terrain still can',()=>{
 for(const owner of ['w','b']){
  const g=lab('ember','frost');g.terrain.d5={kind:'ice',owner,until:20};
  spell(g,'immolate','d4');move(g,'h8','h7');move(g,'d4','d5');
  assert.equal(g.chess.get(owner==='w'?'d6':'d5')?.type,'r');
 }
 for(const owner of ['w','b']){
  const g=lab('ember','nova');g.terrain.d5={kind:'portal',owner,until:20,exit:'f5'};g.terrain.f5={kind:'portal',owner,until:20,exit:'d5'};
  spell(g,'immolate','d4');move(g,'h8','h7');move(g,'d4','d5');assert.equal(g.chess.get(owner==='w'?'f5':'d5')?.type,'r');
 }
});
test('Grendel offboard loss clears active identity, no tick or resurrect on return',()=>{
 const g=lab('ember','grendel','7k/8/8/3r4/3P4/8/8/K7 w - - 0 1'),id=g.ids.d4;
 spell(g,'immolate','d4');spell(g,'feast','d5','d4');assert.ok(g.offboard[id]);assert.equal(g.team.w.immolationId,undefined);assert.equal(g.flames.w,1);
 move(g,'a1','b1');assert.equal(g.flames.w,1);
 const r=E.spellActions(g,'regurgitate').find(x=>x.from.startsWith('belly:')&&x.from.endsWith(':d5'));assert.ok(r);spell(g,'regurgitate',r.from,r.to);assert.equal(g.team.w.immolationId,undefined);
});
test('Follie storage respects existing displacement immunity',()=>{
 const g=lab('ember','follie','7k/8/8/3r4/3P4/8/8/K7 w - - 0 1');g.fx[g.ids.d4]={ink:20,inkOwner:'b'};spell(g,'immolate','d4');assert.equal(E.spellActions(g,'pleinair','d4').length,0);delete g.team.w.immolationId;assert.ok(E.spellActions(g,'pleinair','d4').length>0);
});
test('non-rapid T8 and final occupancy, not passage, grant gains',()=>{
 const g=E.newGame('ember','volt',undefined,{seed:4});assert.equal(E.info(g,E.FRAMES.ember.spells[1]).unlockWait,7);
 const q=lab('ember','volt');fire(q,'d5','w');move(q,'d4','d6');assert.equal(q.flames.w,0);move(q,'h8','h7');move(q,'d6','d5');assert.equal(q.flames.w,1);
});

test('Atlas petrification is distinct from ordinary immobilisation',()=>{
 const g=lab('ember','atlas','7k/8/8/3r4/3R4/8/P7/K7 w - - 0 1');
 spell(g,'immolate','d4');spell(g,'petrify','d4');
 assert.ok(g.fx[g.ids.d4].petrified>g.turns.w);
 assert.equal(E.normalMoves(g,'d4').length,0);assert.equal(E.stunnedAt(g,'d4'),true);
 assert.equal(sourceCanAct(g,'d4',g.chess.get('d4')),false);assert.equal(attacked(g,boardMap(g.chess),'h4','w'),false);
});
test('Inferno preview shows gross cost with simultaneous gain, not the net delta',()=>{
 const g=lab('ember','volt','7k/8/8/8/3R4/8/P7/K7 w - - 0 1');
 g.grave.w.push({color:'w',type:'p',id:'w:b2'});fire(g,'d4','w');spell(g,'immolate','d4');move(g,'h8','h7');
 const a=E.spellActions(g,'inferno','grave:w:b2').find(x=>x.to==='b2');assert.ok(a);
 const preview=actionPreview(g,{action:a,spellId:'inferno',to:'b2'});
 assert.match(preview.summary,/1 Flamme consommée/);assert.match(preview.summary,/[+]2 Flammes/);
 spell(g,'inferno','grave:w:b2','b2');assert.equal(g.flames.w,3);assert.equal(g.bonus.w,1);
});
