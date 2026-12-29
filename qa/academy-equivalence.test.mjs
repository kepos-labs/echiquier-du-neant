import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {lessons as p12} from '../public/echiquier/academy-p12.mjs';
import {lessons as p5} from '../public/echiquier/academy-p5.mjs';
const all=[...p12,...p5].flatMap(l=>l.steps),step=id=>all.find(s=>s.id===id);
const play=(g,i)=>i.kind==='move'?E.playMove(g,i.from,i.to,i.promotion):E.playSpell(g,i.spellId,i.from,i.to);
const boardResult=g=>{const {log,last,seen,...rest}=E.snapshot(g);return rest;};
for(const id of ['mag-polarize','mag-crush','harrow-pact','nyx-bolts','koumei-kumihimo','koumei-stasis','koumei-challenge-barrage'])test(`${id}: inverse selection with exactly identical mechanical outcome is accepted`,()=>{
 const s=step(id),a=s.createGame(),b=s.createGame(),i=s.solution;assert.ok(play(a,i));assert.ok(play(b,{...i,from:i.to,to:i.from}));assert.deepEqual(boardResult(a),boardResult(b),'only journal and anchor order differ');const before=E.snapshot(b);assert.deepEqual(s.verify(b),{ok:true});assert.deepEqual(E.snapshot(b),before,'verification remains pure');
});
test('Excalibur blind retains required source: the lesson specifically demonstrates a blocked line',()=>{
 const s=step('excalibur-blind'),a=s.createGame(),b=s.createGame();assert.ok(play(a,s.solution));assert.ok(play(b,{...s.solution,from:'d5'}));assert.deepEqual(boardResult(a),boardResult(b));assert.equal(s.verify(b).ok,false);
});
test('Sirius Clash verifies the exchange and autonomous step positions, not merely survival',()=>{
 const s=step('sirius-clash'),g=s.createGame();assert.ok(play(g,s.solution));assert.equal(g.ids.d3,'w:d5');assert.equal(g.ids.e5,'w:d3');assert.deepEqual(s.verify(g),{ok:true});assert.match(s.successText(g),/Orion.*e5/);
 // Synthetic sensitivity probe: both brothers survive but occupy the wrong identities' final squares.
 [g.ids.d3,g.ids.e5]=[g.ids.e5,g.ids.d3];const before=E.snapshot(g);assert.equal(s.verify(g).ok,false);assert.deepEqual(E.snapshot(g),before);
});
test('Anomaly modules expose canonical power T, CD and charges; Glouton needs only one prey',()=>{
 for(const l of p5)for(const sp of E.FRAMES[l.id].spells){assert.ok(l.cooldownNote.includes(sp.name));assert.ok(l.cooldownNote.includes(`T${sp.unlock||1}`));assert.ok(l.cooldownNote.includes(`${sp.uses} charge`));assert.ok(l.cooldownNote.includes(sp.cd?`CD ${sp.cd}`:'pas de CD'));}
 assert.match(step('grendel-passive').objective,/non vide|une proie/);assert.match(step('grendel-passive').successText(),/une proie|non vide/);
});
