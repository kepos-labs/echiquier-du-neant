import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as D from '../public/echiquier/engine.mjs';
import {prepareKhoraNativeFormation,prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
import {actualFormation,transposedFormation} from '../tools/four-formation-oracle.mjs';
const seats=['s','e','n','w'], rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const u=(seat,type)=>({seat,type});const kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')},venari=seat=>({seat,type:'n',logical:'venari'});
function fixture(i,mode,pieces,kits={},turn='s',topology='cross'){
 const seat=s=>seats[(seats.indexOf(s)+i)%4];
 return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.seat+':'+s,seat:seat(p.seat),type:p.type,...(p.logical?{logical:p.logical}:{})}])),mode,topology,turn:seat(turn),kits:Object.fromEntries(Object.entries({s:'khora',...kits}).map(([s,k])=>[seat(s),k])),experimentalKits:true,heldKits:true,rapid:true});
}
const cast=(i,spellId,from,to=from,extra={})=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i),...extra}),move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
function until(g,seat){const events=[];for(let j=0;j<4&&g.turn!==seat;j++){const a=E.fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);assert.ok(a);const r=play(g,a);g=r.state;events.push(...r.events);}assert.equal(g.turn,seat);return {g,events};}
const row=(g,s,kind)=>(g.statusBook?.[g.board[s]?.id]??[]).find(x=>x.kind===kind);
test('Default admission gates stay closed, every exact source unit and logical Venari retained on 8 shapes / 128 independent starts',()=>{
 const source=actualFormation('khora');assert.equal(source.units.length,16);assert.equal(source.rights,'KQ');assert.deepEqual(source.units.filter(u=>u.type!==u.logicalKind).map(u=>[u.id,u.logicalKind]),[['w:d3','venari']]);
 for(const id of ['khora','wisp']){assert.ok(E.FOUR_KITS[id]);assert.ok(E.FOUR_EXPERIMENTAL_KITS[id]);assert.throws(()=>E.newFourGame({kits:{s:id}}));}
 let starts=0,intents=0;
 for(const topology of E.FOUR_TOPOLOGIES)for(const kits of [Object.fromEntries(seats.map(s=>[s,'khora'])),{s:'khora',e:'wisp',n:'oberon',w:'rhino'}]){
  const {board,manifest}=prepareKhoraNativeFormation(kits,topology),{placements}=transposedFormation('khora',topology);assert.throws(()=>prepareRosterFormation(kits,topology));
  const split=['expedition','island_deployment'].includes(topology);
  for(const [i,s] of seats.entries())if(kits[s]==='khora'){
   assert.equal(Object.values(board).filter(p=>p.seat===s).length,16);
   for(const p of placements){const sq=rot(p.localSquare,i),id=s+':'+p.id,actual=board[sq];assert.equal(actual.id,id);assert.equal(actual.type,p.type);assert.equal(actual.moved,p.moved);assert.equal(actual.logical,p.id==='w:d3'?'venari':undefined);assert.equal(manifest[id].sourceId,p.id);assert.equal(manifest[id].square,sq);}
   for(const id of ['w:a1','w:e1','w:h1'])assert.equal(board[manifest[s+':'+id].square].moved,split);
   assert.equal(Object.values(board).filter(p=>p.seat===s&&p.logical==='venari').length,1);
  }
  for(const mode of E.FOUR_MODES)for(const turn of seats){let g=E.createFourPosition({board,mode,topology,turn,kits,experimentalKits:true,heldKits:true});assert.deepEqual(g.board,board);assert.ok(!seats.some(c=>E.fourIsCheck(g,c)));const legal=E.fourLegalActions(g);assert.ok(legal.length);assert.ok(!legal.some(a=>a.kind==='move'&&(g.board[a.to]||a.enPassant)));starts++;
   if(topology==='expedition'||topology==='island_deployment'){const group=topology==='expedition'?'d':'r',members=Object.values(manifest).filter(p=>p.seat===turn&&p.group===group);assert.equal(members.length,group==='d'?6:2);assert.ok(members.some(p=>legal.some(a=>a.from===p.square)));if(group==='r')assert.ok(members.every(p=>legal.some(a=>a.kind==='teleport'&&a.from===p.square)));}
   for(const a of legal){const out=play(g,a);assert.equal(out.state.result,null);assert.equal(out.state.active.length,4);intents++;}
  }
 }
 assert.equal(starts,128);assert.equal(intents,3006);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Real cage and Wisp movement: hostile exit only, no entry, other hostile stuck, partner passage ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),S=seats[i],B=seats[(i+1)%4],N=seats[(i+2)%4],W=seats[(i+3)%4];let g=fixture(i,mode,{f4:venari('s'),g6:u('e','n'),e5:u('e','n'),h7:u('n','n'),g8:u('w','n')},{e:'wisp'});
 const cage=play(g,cast(i,'strangledome','g7'));g=cage.state;assert.deepEqual(g.cages[0].cells.slice().sort(),['f7','g6','g8','h7'].map(R).sort());assert.equal(g.cages[0].expiresAt,2);
 refused(g,move(i,'e5','f7'));const capture=play(g,move(i,'g6','f4'));assert.ok(capture.events.some(e=>e.kind==='venari-captured'));assert.ok(!capture.events.some(e=>e.kind==='capture'));
 const escaped=play(g,move(i,'g6','i5'));g=escaped.state;assert.equal(g.board[R('i5')].id,'e:g6');assert.equal(g.turn,N);
 if(mode==='teams'){const o=play(g,move(i,'h7','j8'));assert.equal(o.state.board[R('j8')].id,'n:h7');g=o.state;}else{refused(g,move(i,'h7','j8'));g=until(g,W).g;}
 refused(g,move(i,'g8','i9'));


});
test('1v1 source Excalibur Parade and Rhino tactical freeze explicitly trigger on real Venari capture, no grave',()=>{
 let g=D.newGame('excalibur','khora','7k/8/3n4/8/8/3R4/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.d6]={venari:true};assert.ok(D.playMove(g,'d3','d6'));assert.ok(g.fx[g.ids.d6].parade>g.turns.b);assert.equal(g.grave.b.length,0);assert.equal(g.team.b.venariPending,3);
 g=D.newGame('rhino','khora','7k/8/3np3/8/8/3R4/8/K7 w - - 0 1',{rapid:true});g.fx[g.ids.d6]={venari:true};assert.ok(D.playMove(g,'d3','d6'));assert.ok(D.stunnedAt(g,'e6'));assert.equal(g.grave.b.length,0);assert.equal(g.team.b.venariPending,3);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Real Venari capture preserves source tactical Parade/Rhino reaction but never resource/actual credit, ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),ESeat=seats[(i+1)%4],S=seats[i],N=seats[(i+2)%4];
 for(const actor of ['excalibur','rhino']){
  let g=fixture(i,mode,{f4:venari('s'),f7:u('e','r'),g4:u('s','p')},{e:actor,n:'sevagoth'},'e');
  const o=play(g,move(i,'f7','f4'));assert.equal(o.state.board[R('f4')].id,'e:f7');assert.ok(o.events.some(e=>e.kind==='venari-captured'));assert.equal(o.state.venariState[S].pending,3);assert.equal(o.state.souls[N],0);assert.ok(!o.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.kind==='resource'));
  if(actor==='excalibur'){assert.equal(o.events.filter(e=>e.effect==='parade').length,1);assert.ok(o.state.effects['e:f7'].parade[S]);}else{assert.equal(o.events.filter(e=>e.effect==='immobile'&&e.pieceId==='s:g4').length,1);assert.ok(row(o.state,R('g4'),'immobile'));}
  // Synthetic absorption counterfactual, never triggers the capture-specific passives or return.
  const guarded=structuredClone(g);guarded.statusBook['s:f4']=[{pieceId:'s:f4',source:S,kind:'absorb',clock:'source-start',until:5,value:true}];const bounce=play(guarded,move(i,'f7','f4'));
  assert.equal(bounce.state.board[R('f4')].id,'s:f4');assert.ok(bounce.events.some(e=>e.effect==='absorbConsumed'));assert.ok(!bounce.events.some(e=>['venari-captured','capture','refund','resource'].includes(e.kind)||e.effect==='parade'||e.effect==='immobile'));assert.equal(bounce.state.venariState[S].pending,null);
 }
});
test('Venari true distant capture can gain Excalibur Parade without material credit; Cyte ammo consumes and freezes adjacent pawn without refund',()=>{
 let g=fixture(0,'ffa',{f4:venari('s'),f6:u('e','r')},{e:'excalibur',n:'sevagoth'},'e');let o=play(g,cast(0,'blade','f6','f4'));assert.ok(o.events.some(e=>e.kind==='venari-captured'));assert.equal(o.events.filter(e=>e.effect==='parade').length,1);assert.equal(o.state.souls.n,0);assert.ok(!o.events.some(e=>e.kind==='capture'));
 g=fixture(0,'ffa',{f4:venari('s'),f7:u('e','r'),g4:u('s','p')},{e:'cyte09',n:'sevagoth'},'e');g=play(g,cast(0,'resupply','f7')).state;g=until(g,'e').g;o=play(g,move(0,'f7','f4'));assert.ok(o.events.some(e=>e.effect==='ammoConsumed'));assert.ok(row(o.state,'g4','immobile'));assert.ok(!o.events.some(e=>e.kind==='capture'||e.kind==='refund'));assert.equal(o.state.souls.n,0);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Real cage source-ray and fallback invariants Chroma/Gyre/Styanax ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),N=seats[(i+2)%4];
 let g=fixture(i,mode,{f4:venari('s'),g5:u('n','r'),g6:u('e','n'),h5:u('e','p')},{n:'chroma'});g=play(g,cast(i,'strangledome','g7')).state;g=until(g,N).g;
 const effigy=play(g,cast(i,'effigy','g5'));assert.equal(effigy.state.board[R('g6')].id,'e:g6');assert.ok(row(effigy.state,R('g6'),'immobile'));assert.equal(effigy.state.board[R('i5')].id,'e:h5');assert.ok(row(effigy.state,R('g5'),'effigy'));
 const positions={f4:venari('s'),f5:u('e','r'),e8:u('n','n')},kits={e:'gyre'};
 const clear=fixture(i,mode,positions,kits,'e');assert.equal(play(clear,cast(i,'coil','f8','e8')).state.board[R('f8')].id,'n:e8');
 g=fixture(i,mode,positions,kits);g=play(g,cast(i,'strangledome','g7')).state;refused(g,cast(i,'coil','f8','e8'));
 const line={f4:venari('s'),f6:u('e','r'),e6:u('e','n'),g6:u('n','p')},st={e:'styanax'};
 const baseline=fixture(i,mode,line,st,'e'),intent=E.fourLegalActions(baseline).find(a=>a.spellId==='laststand');assert.ok(intent);assert.ok(play(baseline,intent).events.some(e=>e.kind==='destroy'&&e.piece.id==='n:g6'));
 g=fixture(i,mode,line,st);g=play(g,cast(i,'strangledome','g7')).state;
 const after=E.applyFourAction(g,intent);if(mode==='ffa')assert.equal(after.ok,false);else{assert.ok(after.ok);assert.ok(!after.events.some(e=>e.kind==='destroy'));assert.equal(after.state.board[R('g7')].id,'n:g6');}
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Real Venari unique return precisely after three turns, second capture no return/Sevagoth reward ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),S=seats[i],N=seats[(i+2)%4],B=seats[(i+1)%4];let g=fixture(i,mode,{f4:venari('s'),e2:u('s','b'),f7:u('e','r')},{e:'lavos',n:'sevagoth'},'e');
 const first=play(g,move(i,'f7','f4'));g=first.state;assert.ok(first.events.some(e=>e.kind==='venari-captured'));assert.equal(g.venariState[S].pending,3);assert.equal(g.souls[N],0);assert.ok(!first.events.some(e=>e.kind==='refund'||e.kind==='capture'));
 g=until(g,S).g;let next=play(g,move(i,'e2','f3'));assert.ok(!next.events.some(e=>e.kind==='venari-returned'));g=play(next.state,move(i,'f4','g4')).state;
 g=until(g,S).g;next=play(g,move(i,'f3','e2'));assert.ok(!next.events.some(e=>e.kind==='venari-returned'));g=until(next.state,S).g;
 next=play(g,move(i,'e2','f3'));g=next.state;assert.ok(next.events.some(e=>e.kind==='venari-returned'&&e.pieceId===S+':venari-return'));assert.equal(g.turn,B);const pet=Object.entries(g.board).find(([,p])=>p.logical==='venari');assert.equal(pet[0],R('g1'));assert.equal(pet[1].id,S+':venari-return');assert.equal(g.venariState[S].pending,null);
 const second=play(g,move(i,'g4','g1'));assert.ok(second.events.some(e=>e.kind==='venari-captured'));assert.ok(!second.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.kind==='resource'));assert.equal(second.state.venariState[S].pending,null);assert.equal(second.state.venariState[S].used,true);assert.equal(second.state.souls[N],0);
});
test('Actual Wisp Willo marker before real Khora Cage: bonus cannot leave, ordinary Phasing can; Vitality still protects real Phasing arrival',()=>{
 let g=fixture(0,'ffa',{f4:venari('s'),g6:u('w','n')},{w:'wisp'},'w');g=play(g,cast(0,'willo','g6')).state;assert.equal(g.wisp.markers['w:g6'].square,'i6');g=play(g,cast(0,'strangledome','g7')).state;g=until(g,'w').g;
 refused(g,{kind:'bonus',bonusId:'willoRecall',from:'g6',to:'i6'});assert.equal(play(g,move(0,'g6','i5')).state.board.i5.id,'w:g6');
 g=fixture(0,'ffa',{d4:venari('s'),g6:u('w','n'),f4:u('e','p')},{w:'wisp'},'w');g=play(g,cast(0,'reservoir','e5','e5',{mode:'vitality'})).state;g=play(g,cast(0,'strangledome','g7')).state;g=until(g,'w').g;g=play(g,move(0,'g6','e5')).state;g=until(g,'e').g;refused(g,move(0,'f4','e5'));
});
test('Cage expiry at actual second owner start deferred atomically until no new royal ray',()=>{
 let g=fixture(0,'ffa',{h1:null,f4:u('s','k'),g4:venari('s'),f8:u('e','r')});assert.equal(E.fourIsCheck(g,'s'),true);
 g=play(g,cast(0,'strangledome','g7')).state;assert.equal(E.fourIsCheck(g,'s'),false);g=until(g,'s').g;assert.equal(g.cages[0].expiresAt,2);
 g=play(g,move(0,'g4','i5')).state;const deferred=until(g,'s');g=deferred.g;assert.equal(g.turns.s,2);assert.equal(g.cages.length,1);assert.ok(deferred.events.some(e=>e.kind==='cage-expiry-deferred'));assert.equal(E.fourIsCheck(g,'s'),false);assert.equal(E.fourIsCheck({...g,cages:[]},'s'),true);
 g=play(g,move(0,'f4','e4')).state;const expired=until(g,'s');assert.equal(expired.g.cages.length,0);assert.ok(expired.events.some(e=>e.kind==='cage-expired'&&e.centers.includes('g7')));
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Cage rejects Cyte pierced shield capture and Volt explicit step ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),B=seats[(i+1)%4],N=seats[(i+2)%4];
 const pieces={f4:venari('s'),f5:u('e','r'),f6:u('e','p'),f8:u('n','n')},kits={e:'cyte09',n:'rhino'};
 for(const cage of [false,true]){
  let g=fixture(i,mode,pieces,kits,cage?'s':'e');if(cage)g=play(g,cast(i,'strangledome','g7')).state;
  g=play(g,cast(i,'seek','f5','f8')).state;assert.equal(g.turn,N);g=play(g,cast(i,'ironskin','f8')).state;g=until(g,B).g;
  assert.ok(row(g,R('f8'),'absorb'));assert.ok(row(g,R('f8'),'cyteMark'));
  if(cage){assert.equal(g.cages.length,1);refused(g,move(i,'f5','f8'));}
  else{const o=play(g,move(i,'f5','f8'));assert.ok(o.events.some(e=>e.effect==='absorbConsumed'));assert.equal(o.state.board[R('f5')].id,'e:f5');}
 }
 const v={f4:venari('s'),h6:u('e','p')},vk={e:'volt'};
 let g=fixture(i,mode,v,vk,'e');assert.equal(play(g,cast(i,'speed','h6','f5')).state.board[R('f5')].id,'e:h6');
 g=fixture(i,mode,v,vk);g=play(g,cast(i,'strangledome','g7')).state;refused(g,cast(i,'speed','h6','f5'));
});
