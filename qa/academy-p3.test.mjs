import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lessons} from '../public/echiquier/academy-p3.mjs';
import * as E from '../public/echiquier/engine.mjs';
import {applyIntent,encodeCanonical,replayJournal,stateDigest} from '../public/echiquier/match-codec.mjs';
const play=(g,a)=>a.kind==='move'?E.playMove(g,a.from,a.to,a.promotion):E.playSpell(g,a.spellId,a.from,a.to);
const intents=g=>[...E.normalMoves(g).map(m=>({kind:'move',from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})})),...E.availableSpells(g).flatMap(s=>E.spellActions(g,s.id).map(a=>({kind:'spell',spellId:s.id,from:a.from,to:a.to})))];
const eq=(a,b)=>a.kind===b.kind&&a.spellId===b.spellId&&a.from===b.from&&a.to===b.to&&a.promotion===b.promotion;
test('current specialist roster, 72 power lessons, 24 passives, 24 distinct tactical challenges',()=>{
 assert.deepEqual(lessons.map(l=>l.id),E.FRAME_TIERS[2].keys);assert.equal(lessons.length,24);const all=lessons.flatMap(l=>l.steps);assert.equal(new Set(all.map(s=>s.id)).size,120);assert.equal(all.length,120);
 for(const l of lessons){assert.equal(l.isolated,true);assert.equal(l.steps.length,5);assert.deepEqual(l.steps.slice(0,3).map(s=>s.expectedSpell),E.FRAMES[l.id].spells.map(sp=>sp.id));assert.equal(l.steps[3].id,l.id+'-passif');assert.equal(l.steps[4].id,l.id+'-defi');assert.ok(l.tagline&&l.cooldownNote);}
});
for(const lesson of lessons)for(const step of lesson.steps)test(`${step.id}: solution, réel effet, refus, reset, canon et rejeu`,async()=>{
 const g=step.createGame(),a=step.solution,baseline=E.snapshot(g);assert.deepEqual(E.snapshot(step.createGame()),baseline,'deterministic isolated fixture');assert.equal(g.frames.w,lesson.id);assert.equal(g.chess.turn(),step.learnerSide||'w');assert.match(step.focusSquare,/^[a-h][1-8]$/);assert.equal(step.expectedMode,a.kind);if(a.kind==='spell')assert.equal(step.expectedSpell,a.spellId);assert.ok(step.title&&step.objective&&step.hint&&typeof step.successText(g)==='string');
 assert.equal(step.verify(g).ok,false,'empty action is not success');assert.deepEqual(E.snapshot(g),baseline,'validation is pure');
 assert.equal(play(g,{...a,to:'z9'}),false,'illegal target rejected by engine');assert.deepEqual(E.snapshot(g),baseline);
 const choices=intents(g);assert.ok(choices.some(x=>eq(a,x)),'solution offered through ordinary controls');const alternate=choices.find(x=>!eq(x,a)&&x.kind!==a.kind)||choices.find(x=>!eq(x,a)&&x.from!==a.from)||choices.find(x=>!eq(x,a));assert.ok(alternate,'wrong legal action available');
 const wrong=step.createGame();assert.ok(play(wrong,alternate));const wrongAfter=E.snapshot(wrong);assert.equal(step.verify(wrong).ok,false,'wrong action must not validate');assert.deepEqual(E.snapshot(wrong),wrongAfter);
 const initial=encodeCanonical(g);assert.ok(play(g,a),'direct engine execution');assert.equal(E.isCheck(g,step.learnerSide||'w'),false,'own king remains safe');const solved=E.snapshot(g);assert.equal(step.verify(g).ok,true,'specific observed result');assert.deepEqual(E.snapshot(g),solved,'successful validation is pure');
 const replayStart=step.createGame(),r=await applyIntent(replayStart,{seat:replayStart.chess.turn(),actionId:'academy-p3-'+step.id,expectedSeq:replayStart.log.length,intent:a});assert.ok(r.ok,r.code);assert.equal(step.verify(r.state).ok,true);assert.equal(await stateDigest(r.state),await stateDigest(g));assert.equal(await stateDigest(await replayJournal(initial,[r.entry])),await stateDigest(g));
 assert.deepEqual(E.snapshot(step.createGame()),baseline,'fresh reset unchanged after wrong/correct action');
});
test('P3 attente et évacuation : les variantes équivalentes réalisent le même objectif',()=>{
 const find=id=>lessons.flatMap(l=>l.steps).find(s=>s.id===id);
 for(const [id,from,tos,wrong] of [
  ['ash-passif','h8',['h7','g7'],{kind:'move',from:'d6',to:'e6'}],
  ['saryn-defi','h8',['h7','g7'],{kind:'move',from:'e6',to:'e5'}],
  ['gara-passif','a1',['a2','b2'],{kind:'spell',spellId:'shatter',from:'c4',to:'c4'}],
  ['ash-defi','d6',['f6','c6','h6','a6'],{kind:'move',from:'h8',to:'g8'}],
 ]){
  const step=find(id);
  for(const to of tos){const g=step.createGame();assert.ok(play(g,{kind:'move',from,to}),id+' '+to);assert.equal(step.verify(g).ok,true,id+' '+to);}
  const g=step.createGame();assert.ok(play(g,wrong),id+' wrong action');assert.equal(step.verify(g).ok,false,id+' wrong result');
 }
 const step=find('ash-defi'),g=step.createGame();assert.ok(play(g,{kind:'move',from:'d6',to:'d7'}));assert.equal(step.verify(g).ok,false,'la Tour reste sous attaque de la Tour blanche');
});
