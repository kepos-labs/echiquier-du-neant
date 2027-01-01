import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
test('noncurrent FFA forfeit preserves current seat, removes king, neutralizes own units and EP, resets repetitions',()=>{
 assert.equal(typeof E.forfeitFourSeat,'function');
 const initial=E.newFourGame({topology:'cross',firstSeat:'s'});
 const state=E.applyFourAction(initial,{kind:'move',from:'e2',to:'e4'}).state;
 assert.equal(state.turn,'e');assert.ok(state.ep.s);
 const before=JSON.stringify(state),squares=Object.keys(state.board).filter(s=>state.board[s].seat==='s');
 const result=E.forfeitFourSeat(state,'s');
 assert.equal(result.ok,true);assert.equal(JSON.stringify(state),before);
 const g=result.state;assert.equal(g.turn,'e');assert.equal(g.ply,state.ply);assert.deepEqual(g.turns,state.turns);assert.deepEqual(g.active,['e','n','w']);assert.equal(g.ep.s,undefined);assert.equal(Object.keys(g.seen).length,1);assert.equal(g.quiet,0);assert.equal(g.passes,0);assert.equal(g.result,null);
 for(const sq of squares){const p=state.board[sq];if(p.type==='k')assert.equal(g.board[sq],undefined);else{assert.equal(g.board[sq].seat,null);assert.equal(g.board[sq].id,p.id);assert.equal(g.board[sq].moved,true);}}
 assert.ok(result.events.some(e=>e.kind==='eliminated'&&e.seat==='s'&&e.reason==='forfeit'));
 assert.equal(E.forfeitFourSeat(g,'s').ok,false);
 assert.equal(E.forfeitFourSeat(g,'x').ok,false);
});
test('current FFA forfeit advances to next active camp; last survivor wins, no voluntary pass',()=>{
 const g=E.newFourGame({firstSeat:'s'});
 const a=E.forfeitFourSeat(g,'s').state;assert.equal(a.turn,'e');
 const b=E.forfeitFourSeat(a,'n').state;assert.equal(b.turn,'e');
 const c=E.forfeitFourSeat(b,'e').state;assert.deepEqual(c.active,['w']);assert.deepEqual(E.fourOutcome(c),{type:'win',winner:'w',reason:'last-survivor'});
 assert.equal(c.ply,0);assert.equal(E.forfeitFourSeat(c,'w').code,'TERMINAL');
});
test('2v2 forfeit from noncurrent seat wins opposing team immediately, no mutation or invented move',()=>{
 const g=E.newFourGame({mode:'teams',firstSeat:'e'}),before=JSON.stringify(g);
 const out=E.forfeitFourSeat(g,'w');assert.ok(out.ok);assert.equal(JSON.stringify(g),before);
 assert.deepEqual(E.fourOutcome(out.state),{type:'win',winner:'s',team:['s','n'],loser:'w',reason:'forfeit'});
 assert.equal(out.state.ply,0);assert.equal(out.state.ready,false);assert.deepEqual(E.fourLegalActions(out.state),[]);
 assert.deepEqual(E.forfeitFourSeat(g,'s').state.result.team,['e','w']);
});
