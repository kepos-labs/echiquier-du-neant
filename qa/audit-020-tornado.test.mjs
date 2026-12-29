import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';

// Contract since ROSTER-0.7: rotate pieces exclusively within the cycle of
// unconstrained cells. A wall or a reserved Balloon square is never part of it.
const positions={w:'4k3/8/8/8/P1n4R/8/8/4K3 w - - 0 1',b:'4k3/8/8/p1N4r/8/8/8/4K3 b - - 0 1'};
const rank=c=>c==='w'?'4':'5';
for(const color of ['w','b'])for(const kind of ['wall','glass','anvil','pillar'])for(const mode of ['right','left']){
 test(`Zephyr ${color} Tornado ${mode} skips ${kind}`,()=>{
  const opp=color==='w'?'b':'w', frame={wall:'frost',glass:'gara',anvil:'follie',pillar:'qorvex'}[kind],r=rank(color),s=f=>f+r;
  const g=E.newGame(color==='w'?'zephyr':frame,color==='b'?'zephyr':frame,positions[color],{rapid:true,seed:1});
  g.terrain[s('b')]={kind,owner:opp,until:10};
  const ids={...g.ids},before=JSON.stringify(E.snapshot(g)),legal=E.spellActions(g,'tornado','mode:'+mode);
  assert.ok(legal.some(a=>a.to===s('a')),'a non-rotating wall must not disable all mobile cells');
  assert.equal(JSON.stringify(E.snapshot(g)),before,'query is pure');
  assert.ok(E.playSpell(g,'tornado','mode:'+mode,s('a')));
  assert.equal(g.terrain[s('b')].kind,kind); assert.equal(g.chess.get(s('b')),undefined);
  const expected=mode==='right'?{a:'h',c:'a',d:'c'}:{h:'a',a:'c',g:'h'};
  for(const [to,from] of Object.entries(expected))assert.equal(g.ids[s(to)],ids[s(from)],`${from} -> ${to}`);
  assert.equal(g.chess.turn(),opp); assert.equal(g.slots[color].tornado.remaining,0);
  assert.equal(E.isCheck(g,color),false);
 });
}
for(const mode of ['right','left'])test(`Zephyr Tornado ${mode} skips genuine Follie reservation`,()=>{
 const g=E.newGame('zephyr','follie','4k3/8/8/8/PNn4R/8/8/4K3 b - - 0 1',{rapid:true,seed:1});
 const id=g.ids.b4;g.fx[id]={ink:10,inkOwner:'b'};
 assert.ok(E.playSpell(g,'pleinair','b4','b4'));assert.equal(g.offboard[id].square,'b4');
 const ids={...g.ids};assert.ok(E.spellActions(g,'tornado','mode:'+mode).some(a=>a.to==='a4'));
 assert.ok(E.playSpell(g,'tornado','mode:'+mode,'a4'));
 assert.equal(g.chess.get('b4'),undefined);assert.equal(g.offboard[id].square,'b4');
 const expected=mode==='right'?{a4:'h4',c4:'a4',d4:'c4'}:{h4:'a4',a4:'c4',g4:'h4'};
 for(const [to,from] of Object.entries(expected))assert.equal(g.ids[to],ids[from]);
 assert.ok(E.playSpell(g,'balloonPop','global','global'));assert.equal(g.ids.b4,id);assert.equal(g.offboard[id],undefined);
});
