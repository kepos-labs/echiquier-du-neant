import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {attacked,boardMap,other} from '../public/echiquier/terrain.mjs';
const rank={p:0,n:1,b:1,r:2,q:2,k:3};
const fen=(pieces,turn)=>Array.from({length:8},(_,i)=>{let row='',empty=0;for(const f of 'abcdefgh'){const p=pieces[f+(8-i)];if(p){if(empty)row+=empty;empty=0;row+=p;}else empty++;}return row+(empty||'');}).join('/')+' '+turn+' - - 0 1';
const symbol=(p,c)=>c==='w'?p.toUpperCase():p;
const lab=(pieces,turn,ash='w',op='volt')=>E.newGame(ash==='w'?'ash':op,ash==='b'?'ash':op,fen(pieces,turn),{rapid:true,seed:9});
const threat=(g,s)=>g.fx[g.ids[s]]?.ashThreatTurn;
const silence=(g,s)=>g.fx[g.ids[s]]?.silence;
const move=(g,a,b)=>assert.ok(E.playMove(g,a,b),a+' '+b);
const spell=(g,id,a,b)=>assert.ok(E.playSpell(g,id,a,b),id+' '+a+' '+b);
function fixture(ash,a,b,turn=other(ash)){
 const enemy=other(ash),source=({p:ash==='w'?'c3':'c5',n:'b3',b:'c3',r:'d2',q:'d2',k:'c4'})[a],target='d4';
 const pieces={[ash==='w'?'a2':'a8']:symbol('k',ash),[ash==='w'?'h8':'h1']:symbol('k',enemy),[ash==='w'?'h2':'h7']:symbol('p',ash),[source]:symbol(a,ash),[target]:symbol(b,enemy)};
 if(a==='k')delete pieces[ash==='w'?'a2':'a8'];if(b==='k')delete pieces[ash==='w'?'h8':'h1'];
 return{g:lab(pieces,turn,ash),source,target};
}
test('all 60 initial-position comparisons use base categories, both camps, and leave attacks unchanged',()=>{
 for(const ash of ['w','b'])for(const a of Object.keys(rank))for(const b of ['p','n','b','r','q']){const {g,source,target}=fixture(ash,a,b);assert.ok(attacked(g,boardMap(g.chess),target,ash,g.terrain,source),`${ash}:${a}->${b} original attack`);assert.equal(threat(g,target),rank[a]>=rank[b]?0:undefined,`${ash}:${a}->${b} category`);}
});
test('enemy King never qualifies; attack map unchanged',()=>{
 for(const ash of ['w','b']){const {g,source,target}=fixture(ash,'r','k');assert.ok(attacked(g,boardMap(g.chess),target,ash,g.terrain,source));assert.equal(threat(g,target),undefined);}
});
test('sample at opposing turn start after Ash action in both colors; any qualifying attacker is sufficient',()=>{
 for(const ash of ['w','b'])for(const [a,b] of [['p','q'],['n','r'],['b','n'],['r','q'],['q','p']]){const {g,target}=fixture(ash,a,b,ash);move(g,ash==='w'?'h2':'h7',ash==='w'?'h3':'h6');assert.equal(threat(g,target),rank[a]>=rank[b]?g.turns[other(ash)]:undefined,`${ash}:${a}->${b}`);}
 const g=lab({a2:'K',h8:'k',c3:'P',d2:'R',d4:'q'},'b');const pos=boardMap(g.chess);assert.ok(attacked(g,pos,'d4','w',g.terrain,'c3'));assert.ok(attacked(g,pos,'d4','w',g.terrain,'d2'));assert.equal(threat(g,'d4'),0);
});
test('immobile target receives capture prohibition only on the next personal turn; moving target escapes',()=>{
 const setup=()=>lab({a2:'K',h8:'k',d4:'R',d5:'n',f6:'P'},'b');
 let g=setup();assert.equal(threat(g,'d5'),0);move(g,'h8','g8');assert.equal(silence(g,'d5'),g.turns.b+1);move(g,'a2','a1');assert.equal(E.stunnedAt(g,'d5'),false);assert.ok(E.normalMoves(g,'d5').some(x=>x.to==='f4'));assert.ok(!E.normalMoves(g,'d5').some(x=>x.to==='f6'));move(g,'d5','f4');assert.equal(silence(g,'f4')>g.turns.b,false);
 g=setup();move(g,'d5','f4');assert.equal(silence(g,'f4'),undefined);
});
test('bonus relocation clears only moved target; stationary target remains marked until main turn',()=>{
 for(const recalled of ['d5','f5']){const g=lab({a2:'K',h8:'k',d4:'R',d5:'r',f5:'r'},'b','w','protea');assert.equal(threat(g,'d5'),0);const dest=recalled[0]+'7';g.fx[g.ids[recalled]]={...g.fx[g.ids[recalled]],anchor:dest,anchorUntil:3};spell(g,'anchorRecall',recalled,dest);assert.equal(g.chess.turn(),'b');assert.equal(threat(g,recalled==='d5'?dest:'d5'),recalled==='d5'?undefined:0);move(g,'h8','g8');assert.equal(silence(g,recalled==='d5'?dest:'d5'),recalled==='d5'?undefined:g.turns.b+1);}
});
test('special units use underlying type; tokens excluded and heavy immunity preserved',()=>{
 let g=lab({a2:'K',h8:'k',c3:'B',d4:'n',h2:'P'},'w','w','atlas');g.fx[g.ids.d4]={golem:true};move(g,'h2','h3');assert.equal(threat(g,'d4'),0,'base n: equal-category bishop threatens Golem');
 g=lab({a2:'K',h8:'k',c3:'P',d4:'q',h2:'P'},'w','w','wukong');g.fx[g.ids.d4]={twin:true};move(g,'h2','h3');assert.equal(threat(g,'d4'),undefined,'base q: pawn cannot threaten Twin');
 g=lab({a2:'K',h8:'k',d2:'R',d4:'n',h2:'P'},'w','w','mirage');g.fx[g.ids.d4]={token:'clone'};move(g,'h2','h3');assert.equal(threat(g,'d4'),undefined);
 g=lab({a2:'K',h8:'k',d2:'R',d4:'r'},'b','w','inaros');assert.equal(threat(g,'d4'),0);move(g,'h8','g8');assert.equal(silence(g,'d4'),undefined,'Inaros immunity preserved');
});

test('marks are sampled at the beginning, not recomputed at enemy action end',()=>{
 let g=lab({a2:'K',h8:'k',d2:'R',d3:'b',d5:'n'},'b');assert.equal(threat(g,'d5'),undefined);move(g,'d3','e4');assert.equal(silence(g,'d5'),undefined);move(g,'a2','a1');assert.equal(threat(g,'d5'),g.turns.b);
 g=lab({a2:'K',h8:'k',d2:'R',e4:'b',d5:'n'},'b');assert.equal(threat(g,'d5'),0);move(g,'e4','d3');assert.equal(silence(g,'d5'),g.turns.b+1);
});

test('in live resolution a pawn leaves the Queen able to capture; a King can mark an enemy pawn',()=>{
 let g=lab({a2:'K',h8:'k',c3:'P',d4:'q'},'b');move(g,'h8','g8');assert.equal(silence(g,'d4'),undefined);move(g,'a2','b1');assert.ok(E.normalMoves(g,'d4').some(m=>m.to==='c3'));
 g=lab({c4:'K',h8:'k',d4:'p'},'b');assert.equal(threat(g,'d4'),0);move(g,'h8','g8');assert.equal(silence(g,'d4'),g.turns.b+1);
});
