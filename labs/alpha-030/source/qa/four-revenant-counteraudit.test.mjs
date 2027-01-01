import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as T from '../public/echiquier/terrain.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa',topology='cross')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology,experimentalKits:true,rapid:true});
const m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
const source=(w,b,fen)=>C.newGame(w,b,fen,{rapid:true});
test('source Mesmer evaluates Trinity final adjacency, Fury acquired on capture, remote Blade keeps caster square',()=>{
 let g=source('revenant','trinity','8/8/8/8/8/4p3/3P4/K3k3 b - - 0 1');assert.ok(C.playMove(g,'e3','d2'));assert.equal(g.frozen[g.ids.d2],undefined);
 g=source('revenant','trinity','8/8/8/8/5k2/4p3/3P4/K7 b - - 0 1');assert.ok(C.playMove(g,'e3','d2'));assert.ok(g.frozen[g.ids.d2]);
 g=source('revenant','valkyr','7k/8/8/8/4n3/8/3P4/K7 b - - 0 1');assert.ok(C.playMove(g,'e4','d2'));assert.ok(g.fx[g.ids.d2]?.furyUntil>g.ply);assert.equal(g.frozen[g.ids.d2],undefined);
 g=source('revenant','excalibur','7k/8/8/8/3r4/8/3P4/K7 b - - 0 1');assert.ok(C.playSpell(g,'blade','d4','d2'));assert.ok(g.frozen[g.ids.d4]);assert.equal(g.chess.get('d2'),undefined);
});
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(`actual Mesmer on all promotion choices follows final identity, not pawn aura ${mode}/${i}`,()=>{
 for(const type of E.FOUR_PROMOTIONS){
  const g=E.createFourPosition({board:Object.fromEntries(Object.entries({...K,n8:null,e1:u('e','k'),d2:u('s','p'),e3:u('e','p')}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{...p,seat:seat(p.seat,i)}])),kits:Object.fromEntries([['s','revenant'],['e','trinity'],['n','gyre'],['w','chroma']].map(([s,k])=>[seat(s,i),k])),turn:seat('e',i),mode,topology:'cross',experimentalKits:true,rapid:true});
  const from=rot('e3',i),to=rot('d2',i),id=g.board[from].id;const out=play(g,m(from,to,type));assert.equal(out.state.board[to].id,id);assert.equal(out.state.board[to].type,type);assert.ok(rows(out.state,to,'immobile').length);assert.ok(out.events.some(e=>e.kind==='capture'));
 }
});
test('real Cyte destruction or former Revenant statue capture never triggers Mesmer',()=>{
 let g=fix({f2:u('s','p'),f4:u('e','r')},{s:'revenant',e:'cyte09',n:'gyre',w:'chroma'},'e');const destroyed=play(g,sp('neutralize','f4','f2'));assert.equal(destroyed.state.board.f2,undefined);assert.equal(rows(destroyed.state,'f4','immobile').length,0);assert.ok(!destroyed.events.some(e=>e.kind==='capture'||e.kind==='refund'));
 g=fix({f2:u('s','p'),f4:u('e','r')},{s:'revenant',e:'cyte09',n:'gyre',w:'chroma'},'e');g=E.forfeitFourSeat(g,'s').state;assert.equal(g.board.f2.seat,null);const out=play(g,m('f4','f2'));assert.ok(out.events.some(e=>e.kind==='capture'&&e.neutral));assert.equal(rows(out.state,'f2','immobile').length,0);assert.ok(!out.events.some(e=>e.kind==='refund'));
});
test('actual Thrall follows forced relocation; quiet transit does not extend an attack until real relocation',()=>{
 let g=fix({n8:undefined,e8:u('e','k'),e2:u('s','r'),d4:u('s','p'),e3:u('e','p'),h6:u('e','p')},{s:'revenant',e:'volt',n:'mag',w:'chroma'});const id=g.board.e3.id;
 g=play(g,sp('thrall','e3')).state;g=play(g,m('h6','g6')).state;g=play(g,sp('pull','e3','e5')).state;g=play(g,m('a7','a8')).state;assert.equal(g.board.e5.id,id);assert.equal(rows(g,'e5','thrall')[0].source,'s');assert.equal(E.fourIsCheck(g,'e'),false);
 refused(g,m('e2','e8'));const out=play(g,m('e2','e6'));assert.equal(out.state.board.e5.id,id);assert.equal(out.state.board.e6.seat,'s');assert.equal(E.fourIsCheck(out.state,'e'),true);
});
test('source and four-seat actual Danse immunity divergence; far protected pawn destruction is not a capture, near pawn moves into vacancy',()=>{
 let g=source('revenant','trinity','8/8/8/3nk3/3RpN2/8/8/K7 w - - 0 1');
 assert.ok(C.playSpell(g,'danse','d4'));assert.equal(g.chess.get('e4'),undefined);assert.equal(g.chess.get('d6').type,'n');
 let h=fix({f5:u('s','r'),g5:u('e','p'),h5:u('s','n'),n8:undefined,g6:u('e','k'),f6:u('w','n')},{s:'revenant',e:'trinity',n:'gyre',w:'chroma'});
 let out=play(h,sp('danse','f5'));assert.equal(out.state.board.g5.id,h.board.g5.id);assert.equal(out.state.board.f7.id,h.board.f6.id);assert.ok(!out.events.some(e=>e.kind==='destroy'||e.kind==='capture'));
 h=fix({f4:u('s','r'),f5:u('e','p'),f6:u('e','p'),f7:u('s','n')},{s:'revenant',e:'rhino',n:'gyre',w:'chroma'},'e');h=play(h,sp('ironskin','f6')).state;h=walk(h,[m('g14','g13'),m('a7','a8')]);assert.ok(rows(h,'f6','absorb').length);
 out=play(h,sp('danse','f4'));assert.equal(out.state.board.f6.id,h.board.f5.id);assert.equal(out.state.statusBook[h.board.f6.id],undefined);assert.equal(out.events.filter(e=>e.kind==='destroy').length,1);assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.effect==='absorbConsumed'));
});
test('actual hostile alchemical stop on Reave midpoint, source Danse stopping tile blocks ray before target',()=>{
 let g=source('revenant','lavos','7k/8/8/3p4/3R4/8/8/K7 w - - 0 1');g.terrain.d5={kind:'alchemical',owner:'b',until:4};assert.equal(C.playSpell(g,'danse','d4'),false);
 let h=fix({f3:u('s','r'),e4:u('e','n'),f5:u('e','p'),e3:u('n','r')},{s:'revenant',e:'lavos',n:'gyre',w:'chroma'},'e');h=play(h,sp('vial','e4','g4')).state;h=play(h,sp('coil','f4','f5')).state;h=play(h,m('a7','a8')).state;
 assert.ok(h.alchemical.f4);assert.ok(h.board.f4);refused(h,sp('reave','f3','f5'));const out=play(h,sp('danse','f3'));assert.equal(out.state.board.f4.id,h.board.f4.id);assert.equal(out.state.board.d3.id,h.board.e3.id); // another real target moves; stopped ray is untouched
});
test('real Reave partner transit neither silence nor Banshee tax; hostile transit cannot expose safe partner royal',()=>{
 let g=fix({f4:u('s','r'),f5:u('n','p'),g5:u('n','b')},{s:'revenant',e:'volt',n:'banshee',w:'chroma'},'s','teams');
 let out=play(g,sp('reave','f4','f6'));assert.equal(out.state.board.f5.id,g.board.f5.id);assert.equal(rows(out.state,'f5','noCapture').length,0);assert.equal(E.fourPowerStatus(out.state,'s').find(x=>x.id==='reave').wait,4);
 g=fix({g14:undefined,f4:u('n','k'),f6:u('s','r'),f8:u('e','r'),g6:u('w','p')},{s:'revenant',e:'volt',n:'banshee',w:'chroma'},'s','teams');
 const a=sp('reave','f6','h6');assert.equal(E.fourIsCheck(g,'n'),false);refused(g,a);const control=structuredClone(g);delete control.board.f8;out=play(control,a);assert.equal(out.state.board.h6.id,g.board.f6.id);assert.ok(rows(out.state,'g6','noCapture').length);
});
test('source actual Thrall quiet transit and direct Reave: no extended rays or capture through marked pawn',()=>{
 let g=source('revenant','volt','7k/3n4/8/8/3p4/3R4/8/K7 w - - 0 1');const victim=g.ids.d4;assert.ok(C.playSpell(g,'thrall','d4'));assert.ok(C.playMove(g,'h8','h7'));const pos=T.boardMap(g.chess);assert.equal(T.attacked(g,pos,'d7','w',g.terrain,'d3'),false);assert.ok(C.normalMoves(g,'d3').some(a=>a.to==='d5'));assert.ok(!C.normalMoves(g,'d3').some(a=>a.to==='d7'));assert.ok(C.playMove(g,'d3','d5'));assert.equal(g.ids.d4,victim);
 g=source('revenant','volt','7k/8/8/3p4/3R4/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'reave','d4','d6'));assert.equal(g.chess.get('d5').type,'p');assert.ok(g.fx[g.ids.d5].silence>g.turns.b);assert.equal(g.grave.b.length,0);
});
