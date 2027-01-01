import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as D from '../public/echiquier/engine.mjs';
const S=['s','e','n','w'], rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const u=(seat,type)=>({seat,type}),kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
function fixture(i,mode,pieces,kits,turn='s'){const seat=s=>S[(S.indexOf(s)+i)%4];return E.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.seat+':'+s,seat:seat(p.seat),type:p.type,...(p.logical?{logical:p.logical}:{})}])),mode,topology:'cross',turn:seat(turn),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s),k])),experimentalKits:true,rapid:true});}
const cast=(i,spellId,from,to=from,extra={})=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i),...extra}),move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
function until(g,seat){for(let j=0;j<4&&g.turn!==seat;j++){const a=E.fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);assert.ok(a);g=play(g,a).state;}assert.equal(g.turn,seat);return g;}
const pet={seat:'s',type:'n',logical:'venari'};
const mark=(g,id,kind)=>g.statusBook[id]?.find(r=>r.kind===kind);
function status(g,id,kind,source){g.statusBook[id]=[...(g.statusBook[id]??[]),{pieceId:id,source,kind,clock:'source-start',until:20,value:true}];}
function portal(i,g,a,b){const [from,to]=[rot(a,i),rot(b,i)].sort();return play(g,{kind:'spell',spellId:'wormhole',from,to}).state;}
test('Duel source Ripper removes new malus and Artillery ray respects a hostile cage',()=>{
 const g=D.newGame('temple','citrine','7k/8/8/8/3R4/8/8/K7 w - - 0 1',{rapid:true});const id=g.ids.d4;g.team.w.lastActionWasMove=true;g.fx[id]={darkVerse:9,crystalUntil:9,crystalOwner:'b',crystallizedUntil:9,radiationUntil:9,aegisUntil:9,ammoUntil:9};assert.ok(D.playSpell(g,'ripper','d4'));for(const k of ['darkVerse','crystalUntil','crystallizedUntil','radiationUntil'])assert.equal(g.fx[id][k],undefined);assert.equal(g.fx[id].aegisUntil,9);assert.equal(g.fx[id].ammoUntil,9);
 for(const cage of [false,true]){const h=D.newGame('khora','protea','7k/8/3P4/3n4/8/8/8/K7 w - - 0 1',{rapid:true});h.fx[h.ids.d5]={token:'turret',until:10};if(cage)h.terrain.d6={kind:'cage',owner:'w',group:'x',until:20};assert.ok(D.playMove(h,'d6','d7'));assert.equal(!!h.chess.get('d7'),cage);assert.equal(!!h.chess.get('d5'),cage);}
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`Real Crystal and Radiation cleared by Sync Ripper, hard lock and resources retained ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),A=S[i],B=S[(i+1)%4],W=S[(i+3)%4];let g=fixture(i,mode,{f3:u('s','r'),g4:u('e','n'),e6:u('w','n')},{s:'temple',e:'citrine',w:'qorvex'});
  g=play(g,move(i,'f3','f4')).state;g=play(g,cast(i,'fractured','g4')).state;g=until(g,W);g=play(g,cast(i,'chyrinka','e4')).state;assert.ok(g.templeState[A].lastActionWasMove);assert.ok(mark(g,'s:f3','crystal'));assert.ok(mark(g,'s:f3','radiation'));
  status(g,'s:f3','crystallized',B);status(g,'s:f3','darkVerse',B);status(g,'s:f3','aegisLock',W);status(g,'s:f3','ammo',A);
  const o=play(g,cast(i,'ripper','f4'));for(const k of ['crystal','crystallized','radiation','darkVerse'])assert.equal(mark(o.state,'s:f3',k),undefined);assert.ok(mark(o.state,'s:f3','aegisLock'));assert.ok(mark(o.state,'s:f3','ammo'));assert.ok(mark(o.state,'s:f3','absoluteGuard'));
 });
 test(`Real turret line cannot fire through hostile cage, absent cage positive ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),pieces={f4:pet,e6:u('e','n'),f9:u('n','p')},kits={s:'khora',e:'protea'};
  let g=fixture(i,mode,pieces,kits,'e');g=play(g,cast(i,'artillery','e6','f6')).state;assert.ok(play(g,move(i,'f9','f8')).events.some(e=>e.kind==='turret-fired'));
  g=fixture(i,mode,pieces,kits);g=play(g,cast(i,'strangledome','g7')).state;g=play(g,cast(i,'artillery','e6','f6')).state;const o=play(g,move(i,'f9','f8'));
  assert.equal(o.state.board[R('f8')].id,'n:f9');assert.equal(o.state.board[R('f6')].token,'turret');assert.ok(!o.events.some(e=>e.kind==='turret-fired'));
 });
 test(`Turret cannot hide an illegal Charge through cage by deleting mover ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),A=S[i],pieces={g3:pet,e4:u('n','n'),f8:u('e','p')},kits={s:'khora',n:'protea',e:'rhino'};
  let g=fixture(i,mode,pieces,kits,'n');g=play(g,cast(i,'artillery','e4','f4')).state;g=until(g,A);g=play(g,cast(i,'strangledome','g7')).state;
  const a=cast(i,'rhinocharge','f8','f5');const clear={...g,cages:[]};assert.ok(play(clear,a).events.some(e=>e.kind==='turret-fired'));refused(g,a);
 });
 test(`Consuming pawn Wormhole round-trip triggers active turret, unlike bonus Recall ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),A=S[i],N=S[(i+2)%4];let g=fixture(i,mode,{f2:u('s','p'),e5:u('e','n')},{e:'protea',n:'nova'},'n');g=portal(i,g,'f3','f4');g=until(g,A);
  g=play(g,move(i,'f2','f4')).state;assert.equal(g.board[R('f3')].id,'s:f2');g=play(g,cast(i,'artillery','e5','f5')).state;g=until(g,A);
  const o=play(g,move(i,'f3','f4'));assert.ok(o.events.some(e=>e.kind==='wormhole-transfer'));assert.ok(o.events.some(e=>e.kind==='turret-fired'));assert.equal(o.state.board[R('f3')],undefined);
  g=fixture(i,mode,{f4:u('s','r')},{s:'protea',n:'nova'});g=play(g,cast(i,'anchor','f4')).state;for(const [a,b] of [['n8','n9'],['g14','h14'],['a7','a8']])g=play(g,move(i,a,b)).state;g=play(g,move(i,'f4','g4')).state;g=play(g,move(i,'n9','n8')).state;g=portal(i,g,'f4','f8');g=play(g,move(i,'a8','a7')).state;
  status(g,'s:f4','aegisLock',S[(i+1)%4]);status(g,'s:f4','radiation',S[(i+1)%4]);const ply=g.ply,recall={kind:'bonus',bonusId:'anchorRecall',from:R('g4'),to:R('f4')};
  const r=play(g,recall);assert.equal(r.state.board[R('f4')].id,'s:f4');assert.equal(r.state.ply,ply);assert.ok(mark(r.state,'s:f4','aegisLock'));assert.ok(mark(r.state,'s:f4','radiation'));assert.ok(!r.events.some(e=>e.kind==='wormhole-transfer'||e.kind==='turret-fired'));
 });
 test(`Real Venari pending return skips hostile Fan reserved no-stop squares ${mode} ${i}`,()=>{
  const R=s=>rot(s,i),A=S[i];let g=fixture(i,mode,{f4:pet,e2:u('s','b'),f7:u('e','r')},{s:'khora',e:'protea'},'e');
  g=play(g,move(i,'f7','f4')).state;g=until(g,A);g=play(g,move(i,'e2','f3')).state;g=play(g,move(i,'f4','g4')).state;g=until(g,A);g=play(g,move(i,'f3','e2')).state;g=play(g,cast(i,'fan','g1','g2')).state;g=until(g,A);
  const o=play(g,move(i,'e2','f3'));assert.ok(o.events.some(e=>e.kind==='venari-returned'));assert.equal(o.state.board[R('h2')].id,A+':venari-return');assert.equal(o.state.board[R('g1')],undefined);assert.equal(o.state.board[R('g2')],undefined);
 });
}
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 const R=s=>rot(s,i),N=S[(i+2)%4],setup=(kit,pieces,a,b)=>until(play(fixture(i,mode,pieces,{s:'protea',n:kit}),cast(i,'fan',a,b)).state,N);
 test(`Fan no-stop source Fracture preserves mark-only ${mode} ${i}`,()=>{
  const g=setup('citrine',{f9:u('n','r'),f8:u('e','p')},'f7','g7'),o=play(g,cast(i,'fractured','f9'));assert.equal(o.state.board[R('f8')].id,'e:f8');assert.ok(mark(o.state,'e:f8','crystal'));
 });
 test(`Fan no-stop source Confinement preserves other line ${mode} ${i}`,()=>{
  const g=setup('qorvex',{f8:u('n','n'),g6:u('e','p'),e7:u('e','p')},'f6','f5'),o=play(g,cast(i,'containment','f8','f7'));assert.equal(o.state.board[R('g6')].id,'e:g6');assert.equal(o.state.board[R('f7')].id,'e:e7');assert.ok(mark(o.state,'e:e7','radiation'));
 });
 test(`Fan no-stop source Effigy retains partial push and freeze ${mode} ${i}`,()=>{
  const g=setup('chroma',{g5:u('n','r'),g6:u('e','n'),h5:u('e','p')},'g7','h7'),o=play(g,cast(i,'effigy','g5'));assert.equal(o.state.board[R('g6')].id,'e:g6');assert.ok(mark(o.state,'e:g6','immobile'));assert.equal(o.state.board[R('i5')].id,'e:h5');
 });
 test(`Fan no-stop source Balefire fallback, shared Styanax retreat ${mode} ${i}`,()=>{
  const g=setup('hildryn',{f8:u('n','n'),f6:u('e','p')},'g6','g7'),o=play(g,cast(i,'balefire','f8','f6'));assert.equal(o.state.board[R('f6')].id,'e:f6');assert.ok(mark(o.state,'e:f6','noCapture'));
 });
 test(`Fan no-stop source Danse destroys blocked pawn, Tidal optional push skips ${mode} ${i}`,()=>{
  let g=setup('revenant',{g4:u('n','r'),g5:u('e','p')},'g6','g7'),o=play(g,cast(i,'danse','g4'));assert.ok(o.events.some(e=>e.kind==='destroy'&&e.piece.id==='e:g5'));
  g=setup('hydroid',{g2:u('n','r'),g5:u('e','p')},'g6','g7');o=play(g,cast(i,'tidalsurge','g2','g4'));assert.equal(o.state.board[R('g4')].id,'n:g2');assert.equal(o.state.board[R('g5')].id,'e:g5');
 });
 test(`Fan no-stop source Sandstorm skips terrain slots ${mode} ${i}`,()=>{
  const g=setup('inaros',{f6:u('n','n'),e7:u('e','p')},'f7','g7'),o=play(g,cast(i,'sandstorm','f6'));assert.equal(o.state.board[R('g6')].id,'e:e7');assert.equal(o.state.board[R('f7')],undefined);
 });
 test(`Fan no-stop source Serene short retreat freezes at last valid step ${mode} ${i}`,()=>{
  const g=setup('baruuk',{f7:u('n','r'),f5:u('e','p')},'h5','h6');g.restraints[N]=0;const o=play(g,cast(i,'serenestorm','f7','f6'));assert.equal(o.state.board[R('g5')].id,'e:f5');assert.ok(mark(o.state,'e:f5','immobile'));
 });
 test(`Fan no-stop source Probe retains other valid target ${mode} ${i}`,()=>{
  const g=setup('lavos',{e6:u('n','n'),f6:u('e','p'),h6:u('e','p')},'g6','g7'),modeName=i%2?'file':'rank',o=play(g,cast(i,'probe','e6','e6',{mode:modeName}));assert.equal(o.state.board[R('f6')].id,'e:f6');assert.equal(o.state.board[R('i6')].id,'e:h6');
 });
}
