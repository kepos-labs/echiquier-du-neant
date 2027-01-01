import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFourPosition,fourLegalActions,applyFourAction} from '../public/echiquier/four-engine.mjs';
const seats=['s','e','n','w'], rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const u=(seat,type)=>({seat,type});const kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
function fixture(i,mode,pieces,kits,turn='s'){
 const seat=s=>seats[(seats.indexOf(s)+i)%4];
 return createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).map(([s,p])=>[rot(s,i),{id:p.seat+':'+s,seat:seat(p.seat),type:p.type}])),mode,topology:'cross',turn:seat(turn),kits:Object.fromEntries(Object.entries({s:'oberon',...kits}).map(([s,k])=>[seat(s),k])),experimentalKits:true,rapid:true});
}
const cast=(i,spellId,from,to=from,target)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i),...(target?{target:rot(target,i)}:{})});
const move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
function play(g,a){const before=JSON.stringify(g),out=applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),false);assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
function until(g,seat){for(let j=0;j<4&&g.turn!==seat;j++){const a=fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);assert.ok(a);g=play(g,a).state;}assert.equal(g.turn,seat);return g;}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Real Lavos/Blessed reciprocal reservation, enemy and possible partner, ${mode} ${i}`,()=>{
 const S=seats[i],R=s=>rot(s,i);
 for(const source of ['e','n']){
  const L=seats[(seats.indexOf(source)+i)%4],ks={[source]:'lavos'};
  let g=fixture(i,mode,{f4:u(source,'n')},ks);g=until(play(g,cast(i,'hallowed','f5')).state,L);
  refused(g,cast(i,'vial','f4','f6'));assert.deepEqual(g.alchemical,{});
  let start=fixture(i,mode,{f5:u(source,'n')},ks);start=until(play(start,cast(i,'hallowed','f5')).state,L);refused(start,cast(i,'vial','f5','f7'));
  let arrival=fixture(i,mode,{f3:u(source,'n')},ks);arrival=until(play(arrival,cast(i,'hallowed','f5')).state,L);
  const done=play(arrival,cast(i,'vial','f3','f5'));assert.equal(done.state.board[R('f5')].id,source+':f3');assert.deepEqual(Object.keys(done.state.alchemical).sort(),[R('f3'),R('f4')].sort());assert.equal(done.state.blessedZones.length,3);assert.ok(!done.events.some(e=>['renewal','capture','destroy'].includes(e.effect??e.kind)));
  const reverse=fixture(i,mode,{f4:u(source,'n')},ks,source);let back=until(play(reverse,cast(i,'vial','f4','f6')).state,S);
  refused(back,cast(i,'hallowed','f5'));assert.deepEqual(Object.keys(back.alchemical).sort(),[R('f4'),R('f5')].sort());
  back=play(back,cast(i,'hallowed','f6')).state;assert.ok(back.blessedZones.every(w=>!back.alchemical[w.square]));
 }
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Immune Gyre direct target and real stacked Gyre/Voruna malus cleans on arrival ${mode} ${i}`,()=>{
 const S=seats[i],W=seats[(i+3)%4],R=s=>rot(s,i),id='s:f5';
 let g=fixture(i,mode,{f5:u('s','r'),e4:u('e','n'),f6:u('n','p'),h6:u('w','n')},{e:'gyre',w:'voruna'});
 const baseline=fixture(i,mode,{f5:u('s','r'),e4:u('e','n'),f6:u('n','p'),h6:u('w','n')},{e:'gyre',w:'voruna'},'e');
 assert.ok(play(baseline,cast(i,'coil','f4','f5')).state.board[R('f4')]);
 g=play(g,cast(i,'hallowed','f5')).state;
 refused(g,cast(i,'coil','f4','f5'));
 const protectedPrimary=play(g,cast(i,'rotor','f5'));assert.ok(!protectedPrimary.state.statusBook[id]?.some(x=>x.kind==='immobile'));assert.ok(protectedPrimary.events.some(e=>e.effect==='noCapture'));
 // A protected primary can only be chosen if a later target is affected.
 const direct=play(g,cast(i,'rotor','f6'));g=direct.state;
 assert.ok(g.statusBook[id]?.some(x=>x.kind==='noCapture'));assert.ok(!g.statusBook[id].some(x=>x.kind==='immobile'));
 g=until(g,W);
 const raksh=play(g,cast(i,'raksh','h6','g5','f5'));g=raksh.state;
 assert.equal(g.turn,S);assert.equal(g.statusBook[id].filter(x=>x.kind==='noCapture').length,2);
 const out=play(g,move(i,'f5','e5'));assert.equal(out.state.board[R('e5')].id,id);assert.ok(out.events.some(e=>e.effect==='renewal'));assert.ok(!out.state.statusBook[id]?.some(x=>x.kind==='noCapture'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='destroy'||e.kind==='refund'));
});
