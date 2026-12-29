import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {pieceStatuses} from '../public/echiquier/presentation.mjs';
const lab=(f,fen,op='volt')=>E.newGame(f,op,fen+' 0 1',{rapid:true,seed:9});
const cast=(g,id,a,b=a)=>assert.ok(E.playSpell(g,id,a,b),id+' '+a+' '+b);
const move=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+' '+b);
const can=(g,a,b)=>E.normalMoves(g,a).some(x=>x.to===b);
const fx=(g,s)=>g.fx[g.ids[s]]||{};
const cases=[
 ['trinity','well','7k/8/8/8/3p4/4P3/8/K7 w - -','e3','e3','e3','d4','wellGuard'],
 ['valkyr','hysteria','7k/8/4r3/8/3R4/8/8/K7 w - -','d4','e5','e5','e6','defy'],
 ['garuda','mirror','7k/8/3r4/8/3R4/8/8/K7 w - -','d4','d5','d5','d6','frontGuard'],
 ['hildryn','pillage','7k/8/3r4/8/3R4/8/8/K7 w - -','d4','d6','d4','d6','pillageHeavy'],
 ['hildryn','aegis','7k/8/3r4/8/3R4/8/8/K7 w - -','d4','d4','d4','d6','defy'],
 ['chroma','thorns','7k/8/8/8/3p4/4N3/8/K7 w - -','e3','e3','e3','d4','triumph'],
 ['voruna','dynar','7k/8/8/4r3/8/3N4/8/K7 w - -','d3','e4','e4','e5','dynarGuard'],
 ['voruna','ulfrun','7k/3r4/8/4n3/8/3N4/8/K7 w - -','hunt:d3:e5','d5','d5','d7','defy'],
];
for(const [f,id,fen,a,b,at,enemy,key] of cases)test(f+' '+id+' protects both opposing turns then expires',()=>{
 const g=lab(f,fen,id==='pillage'?'rhino':'volt');
 if(id==='pillage')g.fx[g.ids.d6]={shield:true,shieldUntil:10};
 cast(g,id,a,b);assert.equal(fx(g,at)[key],4);assert.ok(!can(g,enemy,at));
 if(id==='well')assert.ok(pieceStatuses(g,at).some(s=>s.label==='Puits de vie'&&s.turns===2));
 if(id==='aegis'){assert.equal(fx(g,at).aegisUntil,4);assert.equal(fx(g,enemy).slow,1);}
 if(id==='pillage')assert.equal(fx(g,at).triumph,4);
 move(g,'h8','g8');
 if(id==='aegis')assert.ok(E.stunnedAt(g,at));
 if(id==='thorns')assert.ok(E.spellActions(g,'thornstep').length);
 move(g,'a1','b1');assert.equal(g.ply,3);assert.ok(!can(g,enemy,at));
 if(id==='aegis')assert.ok(!(fx(g,enemy).slow>g.turns.b));
 move(g,'g8','h8');assert.equal(g.ply,4);assert.ok(!(fx(g,at)[key]>g.ply));
 if(id==='aegis')assert.ok(!E.stunnedAt(g,at));
 if(id==='thorns')assert.equal(E.spellActions(g,'thornstep').length,0);
 if(id==='well')assert.ok(!pieceStatuses(g,at).some(s=>s.label==='Puits de vie'));
 move(g,'b1','a1');assert.ok(can(g,enemy,at));
});
test('Pillage never adds heavy protection without an actual purge',()=>{
 const g=lab('hildryn','7k/8/3r4/8/3R4/8/8/K7 w - -');cast(g,'pillage','d4','d6');assert.equal(fx(g,'d4').triumph,4);assert.equal(fx(g,'d4').pillageHeavy,undefined);assert.ok(can(g,'d6','d4'));
});
test('Ulfrun never grants protection on a nonisolated victim',()=>{
 const g=lab('voruna','7k/8/8/4np2/8/3N4/8/K7 w - -');cast(g,'ulfrun','hunt:d3:e5','d5');assert.equal(fx(g,'d5').defy,undefined);
});
for(const [f,id,fen,from,to,key,cap] of [
 ['cyte09','resupply','7k/8/8/2pn4/8/8/3R4/K7 w - -','d2','d2','ammoUntil','d5'],
 ['gyre','cathode','7k/8/8/6n1/8/3B4/8/K7 w - -','d3','e3','cathodeUntil','g5'],
])for(const consume of [true,false])test(f+' '+id+' second personal window '+(consume?'single use':'expires'),()=>{
 const g=lab(f,fen);if(f==='gyre')g.slots.w.coil.remaining=1;
 cast(g,id,from,to);assert.equal(fx(g,to)[key],5);move(g,'h8','g8');move(g,'a1','b1');move(g,'g8','h8');assert.equal(g.ply,4);assert.ok(fx(g,to)[key]>g.ply);
 if(consume){move(g,to,cap);assert.equal(fx(g,cap)[key],undefined);if(f==='cyte09')assert.ok(E.stunnedAt(g,'c5'));else assert.equal(g.slots.w.coil.remaining,2);}
 else {move(g,'b1','a1');assert.ok(!(fx(g,to)[key]>g.ply));if(f==='gyre')assert.equal(g.slots.w.coil.remaining,1);}
});
