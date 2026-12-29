import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs?v=20.0';
const lab=(w,fen,b='volt')=>E.newGame(w,b,fen+' 0 1',{rapid:true,seed:42});
const has=(g,id,from,to=from)=>E.spellActions(g,id,from).some(a=>a.to===to);
const cast=(g,id,from,to=from)=>assert.ok(E.playSpell(g,id,from,to),id+' '+from+' '+to);
const move=(g,from,to)=>assert.ok(E.playMove(g,from,to),from+' '+to);
const fx=(g,s)=>g.fx[g.ids[s]]||{};
{
 const g=lab('excalibur','7k/8/8/3n4/8/3R4/8/K7 w - -','rhino');g.fx[g.ids.d5]={shield:true,shieldUntil:10};
 cast(g,'blade','d3','d5');assert.equal(g.chess.get('d5'),undefined);assert.equal(g.chess.get('d3').type,'r');
 console.log('PASS blade bypasses absorbing classic shield, source stays');
}
{
 const g=lab('volt','7k/8/8/8/8/8/4P3/K7 w - -');g.terrain.e3={kind:'mine',owner:'b',until:10};
 cast(g,'speed','e2','d3');assert.equal(g.chess.get('e3').type,'p');assert.equal(g.chess.get('d3'),undefined);assert.equal(g.terrain.e3,undefined);
 console.log('PASS R3 resolves previous HOLD: speed crosses e3, consumes the mine, and stops before lateral destination d3');
}
{
 const g=lab('styanax','7k/8/3p4/8/1p1R4/3p4/3P4/K7 w - -');
 cast(g,'laststand','d4');assert.equal(g.chess.get('d3'),undefined);assert.equal(g.chess.get('d7').type,'p');
 console.log('PASS laststand removes first pawn nearest caster first rank and repels remaining');
}
{
 const g=lab('garuda','7k/8/3r4/8/3R4/8/8/K7 w - -');
 cast(g,'talons','d6','d6');assert.equal(E.normalMoves(g,'d6').some(a=>a.to==='d5'),false);move(g,'d6','e6');move(g,'a1','b1');
 assert.equal(E.normalMoves(g,'e6').some(a=>a.to==='e5'),false);move(g,'e6','d6');move(g,'b1','a1');
 assert.ok(E.normalMoves(g,'d6').some(a=>a.to==='d5'));
 console.log('PASS talons same pawn twice, two personal turns then expiry');
}
{
 const g=lab('trinity','7k/8/3n4/8/3R4/8/8/K7 w - -');
 cast(g,'vampire','d6');assert.equal(fx(g,'d6').vampire,4);move(g,'h8','h7');move(g,'a1','a2');move(g,'h7','h8');
 assert.ok(!(fx(g,'d6').vampire>g.ply));
 console.log('PASS vampire expires at second next own turn');
}
{
 const g=lab('banshee','7k/8/3n4/8/3R4/8/8/K7 w - -');
 cast(g,'sonar','d6');assert.equal(fx(g,'d6').sonar,4);move(g,'h8','h7');move(g,'a1','a2');move(g,'h7','h8');
 assert.ok(!(fx(g,'d6').sonar>g.ply));
 console.log('PASS sonar expires at second next own turn');
}
{
 const g=lab('styanax','7k/8/8/3n4/8/3K4/8/8 w - -');
 assert.ok(has(g,'axios','d3','d5'));cast(g,'axios','d3','d5');assert.equal(g.chess.get('d6').type,'n');
 const h=lab('hildryn','7k/8/8/3n4/8/3K4/8/8 w - -');
 assert.ok(has(h,'balefire','d3','d5'));cast(h,'balefire','d3','d5');assert.equal(h.chess.get('d6').type,'n');
 console.log('PASS royal source legal for Axios and Balefire');
}
