import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
const S=['s','e','n','w'], rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const u=(seat,type)=>({seat,type}),kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
function fixture(i,mode,pieces,kits,turn='s'){const seat=s=>S[(S.indexOf(s)+i)%4];return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,f4:{seat:'s',type:'n',logical:'venari'},...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.seat+':'+s,seat:seat(p.seat),type:p.type,...(p.logical?{logical:p.logical}:{})}])),mode,topology:'cross',turn:seat(turn),kits:Object.fromEntries(Object.entries({s:'khora',...kits}).map(([s,k])=>[seat(s),k])),experimentalKits:true,heldKits:true,rapid:true});}
const cast=(i,spellId,from,to=from,extra={})=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i),...extra}),move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){assert.equal(E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),false);assert.equal(E.applyFourAction(g,a).ok,false);}
function until(g,seat){for(let j=0;j<4&&g.turn!==seat;j++){const a=E.fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);assert.ok(a);g=play(g,a).state;}assert.equal(g.turn,seat);return g;}
const cage=(i,g)=>play(g,cast(i,'strangledome','g7')).state;
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Hildryn clear ray and Inaros Devour cannot cross Khora cage ${mode} ${i}`,()=>{
  for(const [kit,spell] of [['hildryn','balefire'],['inaros','devour']]){
   const b={f6:u('e','r'),f8:u('n','n')},kits={e:kit};const a=cast(i,spell,'f6','f8');
   assert.ok(play(fixture(i,mode,b,kits,'e'),a).ok);
   refused(cage(i,fixture(i,mode,b,kits)),a);
  }
 });
 test(`Real partial fallback Danse and Tidal push respects cage ${mode} ${i}`,()=>{
  const R=s=>rot(s,i);
  let g=until(cage(i,fixture(i,mode,{g4:u('n','r'),g5:u('e','p')},{n:'revenant'})),S[(i+2)%4]);
  // east seat pawn pushed north by Danse from south; its camp is independent of ray orientation.
  const a=cast(i,'danse','g4'),o=play(g,a);assert.ok(o.events.some(e=>e.kind==='destroy'&&e.piece.id==='e:g5'));assert.equal(o.state.board[R('g6')],undefined);
  g=until(cage(i,fixture(i,mode,{g2:u('n','r'),g5:u('e','p')},{n:'hydroid'})),S[(i+2)%4]);
  const tidal=play(g,cast(i,'tidalsurge','g2','g4'));assert.equal(tidal.state.board[R('g4')].id,'n:g2');assert.equal(tidal.state.board[R('g5')].id,'e:g5');assert.equal(tidal.state.board[R('g6')],undefined);assert.equal(tidal.state.floods[R('g2')].owner,S[(i+2)%4]);
 });
 test(`Ice slide stops at cage boundary rather than rejecting landing ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),ESeat=S[(i+1)%4];let g=fixture(i,mode,{f5:u('e','r')},{w:'frost'},'w');
  g=play(g,cast(i,'freeze','f6')).state;g=cage(i,g);assert.equal(g.turn,ESeat);
  const a=play(g,move(i,'f5','f6'));assert.equal(a.state.board[R('f6')].id,'e:f5');assert.equal(a.state.board[R('f7')],undefined);assert.ok(!a.events.some(e=>e.kind==='ice-slide'));
 });
}
test('Real Willo recall is explicit teleport: no ice slide nor Wormhole chaining',()=>{
 for(const [kit,spell] of [['frost','freeze'],['nova','wormhole']]){
  let g=fixture(0,'ffa',{e6:u('e','r')},{e:'wisp',n:kit},'e');
  g=play(g,cast(0,'willo','e6')).state;
  g=play(g,spell==='freeze'?cast(0,spell,'c6'):cast(0,spell,'c6','j6')).state;
  g=until(g,'e');const a={kind:'bonus',bonusId:'willoRecall',from:'e6',to:'c6'},o=play(g,a);
  assert.equal(o.state.board.c6.id,'e:e6');assert.ok(!o.events.some(e=>e.kind==='ice-slide'||e.kind==='wormhole-transfer'));
 }
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Physical landing then Wormhole jump crosses no imaginary cage ray ${mode} ${i}`,()=>{
 const R=s=>rot(s,i);let g=fixture(i,mode,{f5:u('e','r')},{w:'nova'},'w');const [from,to]=[R('f6'),R('f9')].sort();g=play(g,{kind:'spell',spellId:'wormhole',from,to}).state;g=cage(i,g);
 const a=play(g,move(i,'f5','f6'));assert.equal(a.state.board[R('f9')].id,'e:f5');assert.ok(a.events.some(e=>e.kind==='wormhole-transfer'&&e.from===R('f6')&&e.to===R('f9')));
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Saryn real Venari capture applies source corrosion without material/reward ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),ESeat=S[(i+1)%4],Khora=S[i];
 let g=fixture(i,mode,{f7:u('e','r')},{e:'saryn',n:'ember',w:'sevagoth'},'e');
 const o=play(g,move(i,'f7','f4'));assert.equal(o.state.corrosion[R('f4')].owner,ESeat);
 assert.ok(o.events.some(e=>e.kind==='venari-captured'));assert.ok(!o.events.some(e=>['capture','refund','resource'].includes(e.kind)));assert.equal(o.state.graves[Khora].length,0);assert.equal(o.state.souls[S[(i+3)%4]],0);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Saryn Venari corrosion follows real ice then Wormhole, opposed pawn blocked after link expires; absorption no corrosion ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),ESeat=S[(i+1)%4],Khora=S[i];
 let g=fixture(i,mode,{f4:undefined,e2:{seat:'s',type:'n',logical:'venari'},i5:u('s','p'),f7:u('e','r'),e7:u('w','p')},{e:'saryn',n:'frost',w:'nova'},'n');
 g=play(g,cast(i,'freeze','f4')).state;const [from,to]=[R('f3'),R('j6')].sort();g=play(g,{kind:'spell',spellId:'wormhole',from,to}).state;
 g=play(g,move(i,'e2','f4')).state;assert.equal(g.turn,ESeat);
 const guarded=structuredClone(g);guarded.statusBook['s:e2']=[{pieceId:'s:e2',source:Khora,kind:'absorb',clock:'source-start',until:5,value:true}];const bounce=play(guarded,move(i,'f7','f4'));
 assert.equal(bounce.state.board[R('f4')].id,'s:e2');assert.ok(bounce.events.some(e=>e.effect==='absorbConsumed'));assert.ok(!bounce.events.some(e=>e.kind==='venari-captured'||e.kind==='corrosion-placed'));assert.deepEqual(bounce.state.corrosion,{});
 const o=play(g,move(i,'f7','f4'));assert.equal(o.state.board[R('j6')].id,'e:f7');assert.ok(o.events.some(e=>e.kind==='ice-slide'));assert.ok(o.events.some(e=>e.kind==='wormhole-transfer'));assert.equal(o.state.corrosion[R('j6')].owner,ESeat);assert.equal(o.state.corrosion[R('f4')],undefined);
 g=until(o.state,Khora);const quiet=E.fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from]?.type==='k'&&!g.board[a.to]);g=until(play(g,quiet).state,Khora);
 assert.equal(g.novaPortals.length,0);assert.ok(g.corrosion[R('j6')]);refused(g,move(i,'i5','j6'));const clear=structuredClone(g);clear.corrosion={};assert.ok(play(clear,move(i,'i5','j6')).ok);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Inaros Sandstorm skips cage slots but preserves simultaneous rotation ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),N=S[(i+2)%4];const g=until(cage(i,fixture(i,mode,{f6:u('n','n'),e7:u('e','p')},{n:'inaros'})),N);
 const o=play(g,cast(i,'sandstorm','f6'));assert.equal(o.state.board[R('g7')].id,'e:e7');assert.equal(o.state.board[R('f7')],undefined);
});
test('Duel source Inferno from off-board cannot enter hostile Cage',async()=>{
 const D=await import('../public/echiquier/engine.mjs'),g=D.newGame('khora','ember','7k/8/8/8/8/8/8/K7 b - - 0 1',{rapid:true});g.grave.b=[{id:'b:lost',type:'p',color:'b'}];g.flames.b=1;
 assert.ok(D.spellActions(g,'inferno','grave:b:lost').some(a=>a.to==='d7'));g.terrain.d7={kind:'cage',owner:'w',group:'x',until:20};
 assert.ok(!D.spellActions(g,'inferno','grave:b:lost').some(a=>a.to==='d7'));assert.ok(D.spellActions(g,'inferno','grave:b:lost').some(a=>a.to==='e7'));
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`Inferno real grave and flames refuse hostile cage atomically, fresh ID outside allowed ${mode} ${i}`,()=>{
 const R=s=>rot(s,i),ESeat=S[(i+1)%4],Khora=S[i];
 let g=fixture(i,mode,{k7:u('n','r'),k6:u('e','p'),m9:u('e','r')},{e:'ember'},'e');
 g=play(g,cast(i,'immolate','m9')).state;g=play(g,move(i,'k7','k6')).state;g=until(g,Khora);g=play(g,cast(i,'strangledome','m5')).state;
 assert.equal(g.turn,ESeat);assert.equal(g.graves[ESeat][0].id,'e:k6');assert.ok(g.emberState[ESeat].flames>=1);
 const a={...cast(i,'inferno','m4'),graveId:'e:k6'},before=JSON.stringify(g);refused(g,a);assert.equal(JSON.stringify(g),before);
 const b=play(g,{...cast(i,'inferno','m7'),graveId:'e:k6'});assert.equal(b.state.graves[ESeat].length,0);assert.equal(b.state.board[R('m7')].type,'p');assert.notEqual(b.state.board[R('m7')].id,'e:k6');
});
