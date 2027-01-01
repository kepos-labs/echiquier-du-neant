import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
const U=(seat,type)=>({seat,type,moved:true}),K={h1:U('s','k'),n8:U('e','k'),g14:U('n','k'),a7:U('w','k')};
function fixture(i,mode,pieces,topology='obstacles',nativeKits={s:'nidus',e:'rhino',n:'ember',w:'frost'}){
 const board=Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{...p,seat:seat(p.seat,i)}]));
 const kits=Object.fromEntries(Object.entries(nativeKits).map(([s,k])=>[seat(s,i),k]));
 return E.createFourPosition({board,kits,mode,topology,turn:seat('s',i),experimentalKits:true,heldKits:true,rapid:true});
}
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o.state;}
const action=(i,kind,from,to,extra={})=>({kind,from:rot(from,i),to:rot(to,i),...extra});
const has=(g,a)=>E.fourLegalActions(g).some(x=>Object.keys(a).length===Object.keys(x).length&&Object.keys(a).every(k=>a[k]===x[k]));
function ravenous(g,i,s){g=play(g,action(i,'spell',s,s,{spellId:'ravenous'}));return E.settleFourTurn({...g,turn:seat('s',i),ready:false}).state;}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`${mode} ${i}: Ravenous forward capture does not create forward breach`,()=>{
 let g=fixture(i,mode,{b11:U('s','p')});const front=action(i,'breach','b11','b12');assert.equal(has(g,front),false);
 g=ravenous(g,i,'b10');assert.equal(Object.keys(g.infested).length,9);assert.equal(E.fourCell(g,rot('b12',i)),'obstacle');
 assert.ok(has(g,action(i,'breach','b11','a12')));assert.ok(has(g,action(i,'breach','b11','c12')));
 const before=JSON.stringify(g);assert.equal(has(g,front),false);assert.equal(E.applyFourAction(g,front).ok,false);assert.equal(JSON.stringify(g),before);
 const breach=play(g,action(i,'breach','b11','a12'));assert.equal(Object.values(breach.obstacles).filter(hp=>hp===1).length,1);
 g=ravenous(fixture(i,mode,{e5:U('s','p'),e6:U('e','r')},'cross'),i,'e5');const capture=action(i,'move','e5','e6');assert.ok(has(g,capture));assert.equal(play(g,capture).board[rot('e6',i)].seat,seat('s',i));
 g=ravenous(fixture(i,mode,{e5:U('s','p'),e6:U('e','k'),n8:undefined},'cross'),i,'e4');assert.ok(E.fourIsCheck(g,seat('e',i)));
 g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[rot('e5',i)].id,source:seat('w',i),kind:'noCapture',clock:'source-start',duration:2,value:true});assert.ok(E.fourIsCheck(g,seat('e',i)));
});

for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`${mode} ${i}: Virulence pair order-independent across actual Frost and Nova`,()=>{
 const s=seat('s',i),n=seat('n',i),w=seat('w',i);
 function start(g,c){return E.settleFourTurn({...g,turn:c,ready:false}).state;}
 let g=fixture(i,mode,{e5:U('s','p'),e8:U('s','p')},'cross',{s:'nidus',e:'rhino',n:'nova',w:'frost'});
 const ids=['e5','e8'].map(x=>g.board[rot(x,i)].id);g=start(g,w);g=play(g,action(i,'spell','e6','e6',{spellId:'freeze'}));
 g=start(g,n);const pairs=[action(i,'spell','e9','f9',{spellId:'wormhole'}),action(i,'spell','f9','e9',{spellId:'wormhole'})];g=play(g,pairs.find(a=>has(g,a)));g=start(g,s);
 for(const [a,b] of [['e5','e8'],['e8','e5']]){const next=play(g,action(i,'spell',a,b,{spellId:'virulence'}));for(const [idx,dest] of ['e7','f9'].entries()){assert.equal(next.board[rot(dest,i)].id,ids[idx]);assert.equal(next.board[rot(dest,i)].type,'p');}assert.equal(next.ep[s],undefined);assert.equal(next.turns[s],g.turns[s]+1);assert.equal(next.powerSlots[s].virulence.remaining,g.powerSlots[s].virulence.remaining-1);}
});
