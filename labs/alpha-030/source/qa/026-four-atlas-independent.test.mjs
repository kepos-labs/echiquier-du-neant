import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as D from '../public/echiquier/engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
import {buildAtlasNativeFormation} from '../public/echiquier/four-formation.mjs';
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
const U=(seat,type)=>({seat,type,moved:true}),G=seat=>({...U(seat,'n'),logical:'golem'});
const K={h1:U('s','k'),n8:U('e','k'),g14:U('n','k'),a7:U('w','k')};
function fixture(i,mode,pieces,kits={s:'atlas',e:'trinity',n:'ember',w:'cyte09'},turn='s'){
 const b=Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{...p,seat:seat(p.seat,i)}]));
 return E.createFourPosition({board:b,mode,topology:'cross',turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,heldKits:true,rapid:true});
}
const m=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function run(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function start(g,c){return E.settleFourTurn({...g,turn:c,ready:false}).state;}
const at=(g,i,s)=>g.board[rot(s,i)],rows=(g,i,s,k)=>statusAt(g.statusBook,g,at(g,i,s).id,k);
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`${mode} ${i}: guarded Golem: Cyte ammo bypass and splash are not material reward`,()=>{
  const s=seat('s',i),e=seat('e',i),w=seat('w',i);
  let g=fixture(i,mode,{e5:G('s'),e6:U('e','p'),e9:U('w','r'),f6:U('s','p')});
  g=run(g,m(i,'e5','e6')).state;assert.ok(at(g,i,'e6').golemGuard);assert.equal(g.graves[e].length,1);
  g=start(g,w);g=run(g,sp(i,'resupply','e9')).state;g=start(g,w);
  const o=run(g,m(i,'e9','e6'));assert.equal(at(o.state,i,'e6').seat,w);assert.equal(o.state.graves[s].length,0);assert.ok(o.events.some(x=>x.kind==='golem-captured'));assert.ok(!o.events.some(x=>x.kind==='capture'||x.effect==='cyteRefund'));assert.ok(rows(o.state,i,'f6','immobile').length);assert.equal(rows(o.state,i,'e6','ammo').length,0);
 });
 test(`${mode} ${i}: petrification applied to already linked Trinity does not create latent freeze on leaving link`,()=>{
  const s=seat('s',i),e=seat('e',i);
  let g=fixture(i,mode,{h1:undefined,l7:U('s','k'),k7:G('s'),m8:U('e','p')});
  assert.ok(E.fourIsCheck(g,s));g=run(g,sp(i,'petrify','m8')).state;assert.equal(E.fourIsCheck(g,s),false);g=start(g,e);g=run(g,m(i,'m8','l8')).state;assert.ok(rows(g,i,'l8','petrified').length);g=start(g,e);assert.ok(has(g,m(i,'l8','k8')));
 });
 test(`${mode} ${i}: a stone pair blocks real movement, alternate terrain placement and royal beams; immutable siblings`,()=>{
  const s=seat('s',i),w=seat('w',i);
  const g=fixture(i,mode,{h4:U('e','r'),e5:G('s')},{s:'atlas',e:'trinity',n:'ember',w:'frost'});
  assert.ok(E.fourIsCheck(g,s));const o=run(g,sp(i,'tectonics','h2','h3'));assert.equal(E.fourIsCheck(o.state,s),false);assert.equal(E.fourCell(o.state,rot('h2',i)),'stone');assert.equal(g.stoneWalls.length,0);
  const z=run(g,sp(i,'tectonics','h2','i2'));assert.equal(z.state.stoneWalls.length,2);assert.equal(E.fourCell(o.state,rot('h3',i)),'stone');assert.equal(E.fourCell(z.state,rot('h3',i)),'empty');
  const next=start(o.state,w);assert.equal(has(next,sp(i,'freeze','h2')),false);assert.equal(has(next,sp(i,'freeze','h3')),false);
 });
}
test('real source Atlas has 16 pieces and exact Golem identities, no extra knights',()=>{
 const g=D.newGame('atlas','atlas');const board=g.chess.board().flat().filter(Boolean);assert.equal(board.filter(p=>p.color==='w').length,16);assert.equal(board.filter(p=>p.color==='b').length,16);for(const s of ['c3','f3','c6','f6'])assert.equal(D.logicalPiece(g,s).kind,'golem');for(const s of ['b1','g1','b8','g8'])assert.equal(g.chess.get(s),undefined);
});
test('real source Trinity initial linked immunity prevents latent frozen entry, but not stone marker',()=>{
 const g=D.newGame('atlas','trinity','8/8/5k2/4p3/8/2N2N2/8/K7 w - - 0 1',{rapid:true});assert.ok(D.playSpell(g,'petrify','e5','e5'));assert.equal(g.fx[g.ids.e5].petrified,2);assert.equal(g.frozen[g.ids.e5],undefined);assert.ok(D.playMove(g,'e5','e4'));assert.equal(D.stunnedAt(g,'e4'),false);assert.ok(D.playMove(g,'a1','a2'));assert.ok(D.normalMoves(g,'e4').some(a=>a.to==='e3'));
});
test('independent held mixed openings: eight maps, two modes and four rotations, no admission or substitution',()=>{
 let starts=0,steps=0,firstActions=0;
 for(const topology of E.FOUR_TOPOLOGIES){const kits={s:'atlas',e:'trinity',n:'rhino',w:'ember'};const assembled=buildAtlasNativeFormation(kits,topology);firstActions+=assembled.verified.firstActions;
 for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){let g=E.createFourPosition({board:assembled.board,kits,topology,mode,turn:firstSeat,experimentalKits:true,heldKits:true});assert.equal(Object.values(g.board).filter(x=>x.seat==='s').length,16);assert.equal(Object.values(g.board).filter(x=>x.logical==='golem').length,2);assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)));starts++;for(let t=0;t<4;t++){const a=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=run(g,a).state;steps++;}}}
 assert.equal(starts,64);assert.equal(steps,256);assert.ok(firstActions>1000);console.log('Mixed Atlas/Trinity/Rhino/Ember',starts,firstActions,steps);
});
test('real source Cyte ammo consumes on Golem (no grave, splash frozen)',()=>{
 const g=D.newGame('cyte09','atlas','7k/8/2np1n2/8/8/8/8/K1R5 w - - 0 1',{rapid:true});g.fx[g.ids.c6]={golem:true,golemUsed:true,shield:true};assert.ok(D.playSpell(g,'resupply','c1','c1'));assert.ok(D.playMove(g,'h8','h7'));const before=g.slots.w.resupply.readyAt;assert.ok(D.playMove(g,'c1','c6'));assert.equal(g.grave.b.length,0);assert.ok(D.stunnedAt(g,'d6'));assert.equal(g.fx[g.ids.c6].ammoUntil,undefined);assert.equal(g.slots.w.resupply.readyAt,before);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`${mode} ${i}: originally unlinked target retains latent frozen row, subsequently linked pawn moves without deleting stone`,()=>{
  const s=seat('s',i),e=seat('e',i);
  let g=fixture(i,mode,{h1:undefined,l7:U('s','k'),k7:G('s'),n8:undefined,n10:U('e','k'),m8:U('e','p')});
  g=run(g,sp(i,'petrify','m8')).state;assert.ok(rows(g,i,'m8','immobile').length);g=start(g,e);assert.equal(has(g,m(i,'m8','l8')),false);g=run(g,m(i,'n10','n9')).state;g=start(g,e);assert.ok(rows(g,i,'m8','immobile').length);assert.ok(rows(g,i,'m8','petrified').length);assert.ok(has(g,m(i,'m8','l8')));g=run(g,m(i,'m8','l8')).state;assert.equal(rows(g,i,'l8','petrified').length,0);assert.equal(rows(g,i,'l8','immobile').length,0);
 });
 test(`${mode} ${i}: Immolation never masks hard stone; genuine Renewal removes marker, guard and freeze`,()=>{
  const s=seat('s',i),e=seat('e',i);
  let g=fixture(i,mode,{e5:G('s'),e7:U('e','r')},{s:'atlas',e:'ember',n:'mag',w:'frost'},'e');g=run(g,sp(i,'immolate','e7')).state;g=start(g,s);g=run(g,sp(i,'petrify','e7')).state;g=start(g,e);assert.ok(rows(g,i,'e7','petrified').length);assert.ok(rows(g,i,'e7','immobile').length);assert.equal(has(g,m(i,'e7','e8')),false);
  g=fixture(i,mode,{e5:G('s'),e7:U('e','r')},{s:'atlas',e:'oberon',n:'mag',w:'frost'},'e');g=run(g,sp(i,'hallowed','e7')).state;g=start(g,s);g=run(g,sp(i,'petrify','e7')).state;assert.ok(rows(g,i,'e7','petrified').length);assert.equal(rows(g,i,'e7','immobile').length,0);g=start(g,e);g=run(g,m(i,'e7','e8')).state;for(const k of ['immobile','petrified','petrifyGuard'])assert.equal(rows(g,i,'e8',k).length,0);
 });
}
test('real source initially unlinked Trinity stores latent freeze, movement into link masks the existing freeze',()=>{
 const g=D.newGame('atlas','trinity','8/5k2/8/4p3/8/2N2N2/8/K7 w - - 0 1',{rapid:true});assert.ok(D.playSpell(g,'petrify','e5','e5'));assert.equal(g.frozen[g.ids.e5].until,2);assert.equal(D.stunnedAt(g,'e5'),true);assert.ok(D.playMove(g,'f7','f6'));assert.equal(g.frozen[g.ids.e5].until,2);assert.equal(D.stunnedAt(g,'e5'),false);assert.ok(D.playMove(g,'a1','a2'));assert.ok(D.playMove(g,'e5','e4'));
});
test('real source Atlas Golem saved capture by Nokko restores victim, grants own first guard only',()=>{
 const g=D.newGame('atlas','nokko','7k/8/8/8/2p5/2N2N2/8/K7 b - - 0 1',{rapid:true});const a=g.ids.c3,v=g.ids.c4;g.fx[a]={golem:true};assert.ok(D.playSpell(g,'dawncap','b5'));assert.ok(D.playMove(g,'c3','c4'));assert.equal(g.ids.b5,v);assert.equal(g.grave.b.length,0);assert.equal(g.fx[a].golemUsed,true);assert.equal(g.fx[a].shield,true);
});
