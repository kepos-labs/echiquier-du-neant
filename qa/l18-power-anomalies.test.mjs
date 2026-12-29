import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {privateIntents,projectPublic} from '../public/echiquier/match-codec.mjs';
const game=(w,fen,options={})=>E.newGame(w,'volt',fen+' 0 1',{rapid:true,seed:9,...options});
const find=(g,id,from,to)=>{const a=E.spellActions(g,id,from).find(a=>a.to===to);assert.ok(a,`${id} ${from} ${to}`);return a;};
const description=(w,id)=>E.FRAMES[w].spells.find(s=>s.id===id).desc;
const cases=[];
function prove(label,fn){fn();cases.push(label);}
prove('Nekros: occupied gap is allowed; two squares behind are needed',()=>{
 const g=game('nekros','7k/8/8/4n3/4B3/4P3/8/K7 w - -');
 const a=find(g,'soulpunch','e3','e5');assert.equal(a.ids.e7,g.ids.e5);assert.equal(a.ids.e3,undefined);assert.equal(a.ids.e4,g.ids.e4);
 const blocked=game('nekros','7k/4r3/8/4n3/4B3/4P3/8/K7 w - -');assert.ok(!E.spellActions(blocked,'soulpunch','e3').some(a=>a.to==='e5'));
 assert.match(description('nekros','soulpunch'),/deux cases derrière/);
});
prove('Nekros: pawn revival restricted to pawn home rank',()=>{
 const g=game('nekros','7k/8/8/8/8/8/8/K7 w - -');g.grave.w=[{color:'w',type:'p',id:'w:e2'}];
 const a=E.spellActions(g,'shadows');assert.ok(a.length);assert.ok(a.every(x=>x.to[1]==='2'));
 assert.match(description('nekros','shadows'),/rangée de départ des pions/);
});
prove('Vauban: Vortex may pull one allied piece',()=>{
 const g=game('vauban','7k/8/8/3P4/8/8/8/K7 w - -');const a=find(g,'bastille','mode:vortex','d4');assert.equal(a.transfers.length,1);assert.equal(a.ids.d4,g.ids.d5);assert.match(description('vauban','bastille'),/pièce de l’un des deux camps \(sauf les Rois\)/);
});
prove('Khora: single-target Ensnare; Whip at range one',()=>{
 const g=game('khora','7k/8/8/3n4/8/8/8/K7 w - -');assert.equal(find(g,'ensnare','d5','d5').freeze.length,1);
 const w=game('khora','7k/8/8/3n4/3Q4/8/8/K7 w - -');assert.equal(find(w,'whip','d4','d5').ids.d6,w.ids.d5);assert.match(description('khora','whip'),/ennemi autre que le Roi à portée 2/);
});
prove('Atlas: pawn straight-forward landslide only; no target required',()=>{
 const g=game('atlas','7k/8/8/8/8/8/3P4/K7 w - -');const a=find(g,'landslide','d2','d4');assert.equal(a.freeze.length,0);assert.ok(!E.spellActions(g,'landslide','d2').some(a=>a.to==='f4'));assert.match(description('atlas','landslide'),/exactement deux cases libres.*pion avance droit devant/);
});
prove('Zephyr: seam and rotation of both camps',()=>{
 const g=game('zephyr','7k/8/8/8/R6p/8/8/K7 w - -');assert.equal(find(g,'airburst','a4','h4').ids.f4,g.ids.h4);
 const a=find(g,'tornado','mode:right','d4');assert.equal(a.ids.b4,g.ids.a4);assert.equal(a.ids.a4,g.ids.h4);assert.match(description('zephyr','tornado'),/deux camps/);
});
prove('Grendel: three-turn storage, pawn proie alone destroyed on impact',()=>{
 const g=game('grendel','7k/8/3n4/3p4/3R4/8/8/K7 w - -');assert.ok(E.playSpell(g,'feast','d4','d5'));const entry=g.offboard['b:d5'];assert.equal(entry.until-entry.storedPly,6);assert.ok(E.playMove(g,'h8','g8'));
 const a=find(g,'regurgitate','belly:b%3Ad5:d4','d5');assert.equal(a.bellyDestroy,'b:d5');assert.equal(a.ids.d6,g.ids.d6);assert.ok(a.freeze.some(f=>f.id===g.ids.d6));assert.match(description('grendel','regurgitate'),/seule la proie est détruite/);
});
prove('Koumei: Bunraku without enemy depends on current engaged roll; future hidden',()=>{
 const row=dice=>({dice,challenge:'pawn',rewardSeed:1});const tape=(head,tail)=>[row(head),...Array.from({length:5},()=>row(tail))];const fen='7k/8/8/8/4P3/8/8/K7 w - -';
 const make=(head,tail)=>game('koumei',fen,{privateRollsV2:{w:tape(head,tail),b:[]}});
 const cold=make([1,1,1],[3,3,3]),blessed=make([6,6,2],[3,3,3]),future=make([6,6,2],[1,1,1]);assert.equal(E.spellActions(cold,'bunraku').length,0);assert.ok(E.spellActions(blessed,'bunraku').length);assert.deepEqual(privateIntents(blessed),privateIntents(future));assert.deepEqual(projectPublic(blessed),projectPublic(future));assert.match(description('koumei','bunraku'),/sauf si Béni/);
});
prove('Yareli: Riptide single enemy and northern priority',()=>{
 const g=game('yareli','7k/8/8/3p4/2p5/1N6/8/K7 w - -');g.fx[g.ids.b3]={special:'merulina'};const a=find(g,'riptide','d4','d4');assert.equal(a.transfers.length,1);assert.equal(a.ids.d4,g.ids.d5);assert.equal(a.ids.c4,g.ids.c4);assert.match(description('yareli','riptide'),/un seul ennemi/);
});
prove('Brysko: close target valid; no second target required',()=>{
 const g=game('brysko','7k/8/8/8/3p4/3R4/8/K7 w - -');const a=find(g,'deadhand','d3','d4');assert.ok(a.fx[g.ids.d4]);assert.match(description('brysko','deadhand'),/ou moins/);
});
console.log(`PASS L18 P4/P5 ${cases.length} targeted fixtures`);
