import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lessons} from '../public/echiquier/academy-p3.mjs';
import * as E from '../public/echiquier/engine.mjs';
const find=id=>lessons.flatMap(l=>l.steps).find(s=>s.id===id);
const can=(g,from,to)=>E.normalMoves(g,from).some(x=>x.to===to);
const play=(step,g=step.createGame())=>{const a=step.solution;assert.ok(a.kind==='move'?E.playMove(g,a.from,a.to):E.playSpell(g,a.spellId,a.from,a.to));assert.ok(step.verify(g).ok);return g;};
test('fire and snow globe interrupt real enemy capture lines; transpose bypasses occupied path',()=>{
 for(const [id,from,to] of [['ember-fireball','e6','e3'],['frost-globe','d6','d3']]){const s=find(id),g=s.createGame();assert.equal(g.chess.get(to)?.color,'w');const pre=s.createGame();assert.ok(E.playMove(pre,'a1','b1'));assert.ok(can(pre,from,to),id);play(s,g);assert.ok(!can(g,from,to),id);}
 const s=find('loki-transposition'),g=s.createGame();assert.equal(g.chess.get('e4')?.type,'p');play(s,g);assert.equal(g.chess.get('e4')?.type,'p');assert.equal(g.chess.get('d4')?.type,'b');assert.equal(g.chess.get('f4')?.type,'r');
});
test('prepared status is not in FEN: immunity, exact marker, duration, and real resource cap',()=>{
 const s=find('baruuk-defi'),g=s.createGame();assert.equal(E.burnedAt(g,'d5'),true);play(s,g);assert.equal(E.stunnedAt(g,'d5'),false);assert.equal(E.stunnedAt(g,'c4'),true);
 const o=find('octavia-defi'),og=o.createGame();assert.equal(og.fx[og.ids.e6].willoDest,'e4');assert.equal(og.chess.get('e4'),undefined);play(o,og);assert.equal(og.chess.turn(),'b');assert.equal(og.fx[og.ids.e4].silence,1);
 const r=play(find('octavia-resonator'));assert.equal(r.fx[r.ids.a5].silence,1);assert.equal(r.turns.b,0);
 const a=play(find('ash-shuriken'));assert.equal(a.fx[a.ids.d6].noAdvanceUntil-a.turns.b,2);
 const n=play(find('narin-defi'));assert.equal(n.team.w.ice,4);assert.ok(['c4','d5','e4'].every(s=>E.stunnedAt(n,s)));
 const d=find('dante-passif'),dg=d.createGame();assert.equal(dg.slots.w.lightverse.remaining,1);play(d,dg);assert.equal(dg.slots.w.lightverse.remaining,2);
 const v=find('sevagoth-summonshadow'),vg=play(v);assert.equal(vg.fx[vg.ids.b2].expires-vg.ply,7);
});
