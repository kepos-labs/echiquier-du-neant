import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {lessons as p12} from '../public/echiquier/academy-p12.mjs';
import {lessons as p3} from '../public/echiquier/academy-p3.mjs';
import {lessons as p4} from '../public/echiquier/academy-p4.mjs';
import {lessons as p5} from '../public/echiquier/academy-p5.mjs';
const lessons=[...p12,...p3,...p4,...p5];
const all=E.FRAME_TIERS.flatMap(t=>t.keys);
const snap=g=>JSON.stringify(E.snapshot(g));
function play(g,a){return a.kind==='spell'?E.playSpell(g,a.spellId,a.from,a.to):E.playMove(g,a.from,a.to,a.promotion)}
function legal(g){return [...E.normalMoves(g).map(m=>({kind:'move',from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})})),...E.availableSpells(g).flatMap(s=>E.spellActions(g,s.id).map(a=>({kind:'spell',spellId:s.id,from:a.from,to:a.to})))];}
const same=(a,b)=>a.kind===b.kind&&a.from===b.from&&a.to===b.to&&a.spellId===b.spellId&&(a.promotion??null)===(b.promotion??null);
test('67 independent Academy modules correspond exactly to current roster',()=>{
 assert.equal(lessons.length,67);assert.deepEqual([...new Set(lessons.map(l=>l.id))].sort(),[...all].sort());
 let sp=0,misc=0;
 for(const l of lessons){assert.equal(l.isolated,true,l.id);assert.ok(l.steps.length>=4,l.id);const wanted=E.FRAMES[l.id].spells.map(s=>s.id);const seen=new Set(l.steps.filter(s=>s.expectedMode==='spell').map(s=>s.expectedSpell));for(const id of wanted)assert.ok(seen.has(id),l.id+':'+id);sp+=wanted.length;misc+=l.steps.length-wanted.length;assert.equal(new Set(l.steps.map(s=>s.id)).size,l.steps.length,l.id);}
 assert.equal(sp,201);assert.ok(misc>=67);console.log(JSON.stringify({frames:lessons.length,principalPowers:sp,additionalExercises:misc,steps:sp+misc}));
});
for(const l of lessons)for(const step of l.steps)test(l.id+' / '+step.id,()=>{
 const a=step.solution;assert.ok(a&&['move','spell'].includes(a.kind),'explicit QA intent');assert.ok(step.title&&step.objective&&step.hint&&typeof step.successText==='function');
 const g=step.createGame(),h=step.createGame();assert.equal(g.frames.w,l.id);const active=step.learnerSide??'w',opposite=active==='w'?'b':'w';assert.equal(g.chess.turn(),active);assert.equal(E.isCheck(g,opposite),false,'initial opposite king must be safe');
 const before=snap(g);assert.equal(snap(h),before,'fresh deterministic state');
 assert.equal(step.verify(g).ok,false,'exercise cannot validate before player action');assert.equal(snap(g),before,'verification must not mutate');
 const options=legal(g);assert.equal(snap(g),before,'legal query pure');assert.ok(options.some(x=>same(x,a)),'solution must be a real legal intent');
 assert.ok(play(g,a),'commit accepted');const after=snap(g);assert.notEqual(after,before);assert.equal(E.isCheck(g,active),false);
 const v=step.verify(g);assert.ok(v.ok,v.reason);assert.equal(snap(g),after,'success validation pure');assert.ok(step.successText(g));
 assert.equal(snap(h),before,'other creation unaffected');assert.equal(snap(step.createGame()),before,'reset exactly recreates start');
});
