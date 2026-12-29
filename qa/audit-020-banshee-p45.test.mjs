import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
const cases=[
 {frame:'yareli',spell:'seasnares',fen:'7k/8/8/3b4/8/3Q4/8/K7',from:'d5',to:'d5',typed:['d3','merulina']},
 {frame:'caliban',spell:'fusionstrike',fen:'7k/8/8/3b4/8/3B4/8/K7',from:'d3',to:'d5',typed:['d3','sentient']},
 {frame:'uriel',spell:'remedium',fen:'7k/8/8/3b4/8/3N4/8/K7',from:'d5',to:'d5',typed:['d3','demon']},
 {frame:'brysko',spell:'deadhand',fen:'7k/8/8/3b4/8/3R4/8/K7',from:'d3',to:'d5'},
 {frame:'brysko',spell:'corebreaker',fen:'7k/8/8/3b4/8/3R4/8/K7',from:'d3',to:'d5'},
 {frame:'zephyr',spell:'airburst',fen:'7k/8/8/8/3R1b2/8/8/K7',from:'d4',to:'f4'},
 {frame:'rhino',spell:'rhinocharge',fen:'7k/8/8/3b4/8/3P4/8/K7',from:'d3',to:'d5'},
 {frame:'brysko',spell:'takedown',fen:'7k/8/8/3bn3/8/3N4/8/K7',from:'d5',to:'e5',typed:['d3','laika']},
 {frame:'brysko',spell:'takedown',fen:'7k/8/8/8/8/b1p5/8/K6R',from:'summon:b1:a3',to:'c3'},
];
const mirror=board=>board.split('/').reverse().join('/').replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());
const reflect=(s,w)=>w?s:s.replace(/[a-h][1-8]/g,x=>x[0]+(9-Number(x[1])));
for(const color of ['w','b'])for(const x of cases)test(`Banshee tax on ${x.frame} ${x.spell} ${color} ${x.from}`,()=>{
 const w=color==='w',g=E.newGame(w?x.frame:'banshee',w?'banshee':x.frame,(w?x.fen:mirror(x.fen))+' '+color+' - - 0 1',{rapid:true,seed:1});
 if(x.typed)g.fx[g.ids[reflect(x.typed[0],w)]]={special:x.typed[1]};
 const sp=E.FRAMES[x.frame].spells.find(p=>p.id===x.spell);
 assert.ok(E.playSpell(g,x.spell,reflect(x.from,w),reflect(x.to,w)),'legal selected target');
 assert.equal(g.slots[color][x.spell].readyAt,2+sp.cd,'a single additional cooldown even for two targets');
});
test('Banshee does not tax collateral neighbor of Dead Hand',()=>{
 const g=E.newGame('brysko','banshee','7k/3b4/3p4/3p4/8/3R4/8/K7 w - - 0 1',{rapid:true,seed:1});
 assert.ok(E.playSpell(g,'deadhand','d3','d5'));assert.equal(g.slots.w.deadhand.readyAt,4);assert.ok(g.fx[g.ids.d6].silence>g.turns.b);
});
test('Banshee does not tax Remedium resurrection on empty square',()=>{
 const g=E.newGame('uriel','banshee','7k/8/8/8/8/8/8/K6R w - - 0 1',{rapid:true,seed:1});
 g.grave.w.push({color:'w',type:'n',id:'w:demon-grave',special:'demon'});assert.ok(E.playSpell(g,'remedium','b1','b1'));assert.equal(g.slots.w.remedium.readyAt,6);
});
