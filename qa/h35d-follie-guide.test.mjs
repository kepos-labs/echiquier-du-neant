import assert from 'node:assert/strict';
import {newGame,spellActions,playSpell,playMove,info,FRAMES,snapshot} from '../public/echiquier/engine.mjs?v=20.0';
import {actionPreview} from '../public/echiquier/presentation.mjs?v=20.0';
import {cheb,man} from '../public/echiquier/terrain.mjs?v=20.0';
const g=(w,b,fen,rapid=true)=>newGame(w,b,fen+' 0 1',{rapid,seed:42});
const sp=(g,id,f,t=f)=>assert.ok(playSpell(g,id,f,t),id+' '+f+' '+t);
const mv=(g,f,t)=>assert.ok(playMove(g,f,t),f+' '+t);
const fx=(g,s)=>g.fx[g.ids[s]]||{};
{
 const a=g('follie','volt','7k/8/8/8/3R4/8/8/K7 w - -');a.terrain.f5={kind:'spring',owner:'w',until:10};
 const snapshotBefore=JSON.stringify(snapshot(a));
 const direct=spellActions(a,'perspective','d4').filter(x=>x.to==='g6'),bounce=spellActions(a,'perspective','d4').filter(x=>x.to==='h7');
 assert.equal(direct.length,1);assert.equal(direct[0].springEntry,undefined);
 assert.equal(bounce.length,1);assert.equal(bounce[0].springEntry,'f5');
 assert.equal(bounce[0].springRebound,2);
 const preview=(options,to)=>actionPreview(a,{action:options[0],spellId:'perspective',to});
 const path=p=>p.segments.map(s=>[s.kind,s.from,s.to]);
 assert.deepEqual(path(preview(direct,'g6')),[['move','d4','g6']]);
 const p=preview(bounce,'h7');
 assert.deepEqual(path(p),[['move','d4','f5'],['slide','f5','h7']]);
 assert.match(p.focus,/Tremplin en f5.*Arrivée en h7/);assert.ok(p.markers.some(x=>x.kind==='arrival'&&x.square==='h7'));assert.equal(JSON.stringify(snapshot(a)),snapshotBefore);
 sp(a,'perspective','d4','h7');assert.equal(a.ids.h7,'w:d4');
 console.log('PASS nonaligned rebound sign, direct priority, exact preview and commit, pure preview');
}
{
 const a=g('follie','volt','7k/8/8/4n3/3rp3/8/8/K6R w - -');a.terrain.c4={kind:'spring',owner:'w',until:10};
 sp(a,'pleinair','d4');assert.ok(a.offboard['b:d4']);mv(a,'h8','g8');
 // Synthetic obstruction deliberately forces the alternate legal return square.
 a.terrain.d4={kind:'wall',owner:'w',until:20};
 const ply=a.ply;
 sp(a,'balloonPop','global','global');assert.equal(a.ply,ply,'bonus does not advance ply');
 assert.equal(a.ids.d5,'b:d4','actually returns orthogonally north of reserved square');
 assert.equal(fx(a,'e5').ink,ply+4);assert.equal(a.frozen[a.ids.e5].until,a.turns.b+1);
 assert.equal(fx(a,'e4').ink,undefined);assert.equal(a.frozen[a.ids.e4],undefined,'neighbor of origin only unaffected');
 console.log('PASS actual alternate return, four half-moves ink, next-turn immobilisation, not origin adjacency');
}
{
 const a=g('mag','volt','7k/8/8/3p4/8/8/R7/K7 w - -',false),spell=FRAMES.mag.spells[0];
 assert.equal(info(a,spell).unlockWait,1);mv(a,'a2','b2');mv(a,'h8','g8');assert.equal(info(a,spell).wait,0);
 assert.equal(a.turns.w+1,2);sp(a,'pull','d5','d3');
 for(const [ownTurn,bFrom,bTo,wFrom,wTo,wait] of [[3,'g8','h8','a1','b1',3],[4,'h8','g8','b1','a1',2],[5,'g8','h8','a1','b1',1]]){
  mv(a,bFrom,bTo);assert.equal(a.turns.w+1,ownTurn);assert.equal(info(a,spell).wait,wait);mv(a,wFrom,wTo);
 }
 mv(a,'h8','g8');assert.equal(a.turns.w+1,6);assert.equal(info(a,spell).wait,0);assert.equal(info(a,spell).remaining,2);
 assert.equal(cheb('d4','f5'),2);assert.equal(man('d4','f5'),3);
 console.log('PASS exact T2/CD3 = unavailable T3–T5, available T6; range example');
}
