import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import * as D from '../public/echiquier/engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
import {transposedFormation,assemble} from '../tools/four-formation-oracle.mjs';
import {proposedKullervoFormation} from '../tools/four-kullervo-formation-variant.mjs';
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
const U=(seat,type)=>({seat,type,moved:true}),K={h1:U('s','k'),n8:U('e','k'),g14:U('n','k'),a7:U('w','k')};
function fixture(i,mode,pieces,kits={s:'kullervo',e:'ember',n:'mag',w:'frost'},turn='s'){
 const b=Object.fromEntries(Object.entries({...K,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{...p,seat:seat(p.seat,i)}]));
 return E.createFourPosition({board:b,mode,topology:'cross',turn:seat(turn,i),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s,i),k])),experimentalKits:true,heldKits:true,rapid:true});
}
const m=(i,from,to,promotion)=>({kind:'move',from:rot(from,i),to:rot(to,i),...(promotion?{promotion}:{})}),sp=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function run(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify(a));assert.equal(JSON.stringify(g),before);return o;}
function start(g,c){return E.settleFourTurn({...g,turn:c,ready:false}).state;}
const at=(g,i,s)=>g.board[rot(s,i)],rows=(g,i,s,k)=>statusAt(g.statusBook,g,at(g,i,s).id,k);
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`${mode} ${i}: Curse stronger Immolated target stores latent freeze, switching Immolation exposes it`,()=>{
  const s=seat('s',i),e=seat('e',i);
  let g=fixture(i,mode,{e5:U('s','r'),e7:U('e','p'),f7:U('e','r'),g7:U('e','n')},undefined,'e');
  g=run(g,sp(i,'immolate','f7')).state;g.turns[e]=8;g.powerSlots[e].immolate.readyAt=8;g=start(g,s);g=run(g,sp(i,'curse','e7','f7')).state;g=start(g,s);g=run(g,m(i,'e5','e7')).state;assert.ok(rows(g,i,'f7','immobile').length);assert.equal(rows(g,i,'f7','immobile')[0].until,g.turns[e]+2);g=start(g,e);assert.ok(has(g,m(i,'f7','f8')));g=run(g,sp(i,'immolate','g7')).state;g=start(g,e);assert.equal(has(g,m(i,'f7','f8')),false);assert.equal(g.graves[e].length,1);
 });
 test(`${mode} ${i}: Queen cannot be linked initially; promoted linked pawn retains ID and uses current value`,()=>{
  const s=seat('s',i),e=seat('e',i);
  let g=fixture(i,mode,{e5:U('s','r'),e8:U('e','r'),e7:U('e','p'),d8:U('e','q')});
  assert.equal(has(g,sp(i,'curse','e8','d8')),false);g=run(g,sp(i,'curse','e8','e7')).state;const id=at(g,i,'e7').id;g=start(g,e);g=run(g,m(i,'e7','d7','q')).state;assert.equal(at(g,i,'d7').id,id);assert.ok(g.cursePairs[s].ids.includes(id));g=start(g,s);const o=run(g,m(i,'e5','e8'));assert.equal(at(o.state,i,'d7').type,'q');assert.ok(rows(o.state,i,'d7','immobile').length);assert.equal(o.state.graves[e].length,1);assert.equal(o.state.cursePairs[s],undefined);
 });
 test(`${mode} ${i}: same hostile seat, no partner or cross-hostile pair; per-source curse siblings independent`,()=>{
  const s=seat('s',i),w=seat('n',i),e=seat('e',i);
  const g=fixture(i,mode,{e5:U('s','r'),e7:U('e','r'),f7:U('e','n'),g7:U('n','p'),f8:U('w','p')},{s:'kullervo',e:'ember',n:'kullervo',w:'mag'});
  assert.equal(has(g,sp(i,'curse','e7','g7')),false);assert.equal(has(g,sp(i,'curse','e7','f8')),false);let o=run(g,sp(i,'curse','e7','f7')).state;assert.equal(g.cursePairs[s],undefined);o=start(o,w);o=run(o,sp(i,'curse','e7','f7')).state;assert.deepEqual(o.cursePairs[w].ids,o.cursePairs[s].ids);const a=structuredClone(o);a.turns[w]=3;const b=start(a,w);assert.equal(b.cursePairs[w],undefined);assert.ok(b.cursePairs[s]);assert.ok(o.cursePairs[w]);assert.equal(o.cursePairs[s].expiresAt,3);assert.equal(b.graves[e].length,0);
 });
 test(`${mode} ${i}: explicit Wrath crosses intended Frost entry and Nova endpoints without involuntary landing; sacrifice doesn't give XP or grave`,()=>{
  const s=seat('s',i),e=seat('e',i),n=seat('n',i),w=seat('w',i);
  let g=fixture(i,mode,{e5:U('s','b'),e8:U('e','r'),g4:U('s','p')},{s:'kullervo',e:'ember',n:'nova',w:'frost'},'w');
  g=run(g,sp(i,'freeze','f7')).state;g=start(g,n);g=run(g,[sp(i,'wormhole','d7','g10'),sp(i,'wormhole','g10','d7')].find(a=>has(g,a))).state;g=start(g,s);let o=run(g,sp(i,'wrath','e5','f7'));assert.equal(at(o.state,i,'f7').seat,s);assert.equal(o.events.some(x=>x.kind==='ice-slide'||x.kind==='wormhole-transfer'),false);o=run(g,sp(i,'wrath','e5','d7'));assert.equal(at(o.state,i,'d7').seat,s);assert.equal(at(o.state,i,'g10'),undefined);assert.equal(o.events.some(x=>x.kind==='wormhole-transfer'),false);o=run(g,sp(i,'recompense','g4','e5'));assert.equal(at(o.state,i,'g4'),undefined);assert.equal(o.state.graves[s].length,0);assert.ok(o.events.some(x=>x.sacrifice));assert.ok(!o.events.some(x=>x.kind==='capture'||x.kind==='refund'));
 });
}
test('real source Kullervo 18 units exactly per seat, no Queen and four Bishops',()=>{
 const g=D.newGame('kullervo','kullervo');const ps=g.chess.board().flat().filter(Boolean);for(const c of ['w','b']){const a=ps.filter(p=>p.color===c);assert.equal(a.length,18);assert.deepEqual(['p','n','b','r','q','k'].map(t=>a.filter(p=>p.type===t).length),[8,3,4,2,0,1]);}for(const s of ['c3','f3','c6','f6'])assert.equal(g.chess.get(s).type,'b');
});
test('real source stronger Immolated target receives latent frozen status; promotion stays same identity with new value',()=>{
 let g=D.newGame('kullervo','ember','7k/8/4pr2/8/4R3/8/8/K7 b - - 0 1',{rapid:true});assert.ok(D.playSpell(g,'immolate','f6'));assert.ok(D.playSpell(g,'curse','e6','f6'));assert.ok(D.playMove(g,'h8','h7'));assert.ok(D.playMove(g,'e4','e6'));assert.equal(g.frozen[g.ids.f6].until,4);assert.equal(D.stunnedAt(g,'f6'),false);assert.equal(g.grave.b.length,1);
 g=D.newGame('kullervo','volt','7k/8/8/8/8/2r5/1pR5/4B2K w - - 0 1',{rapid:true});const id=g.ids.b2;assert.ok(D.playSpell(g,'curse','b2','c3'));assert.ok(D.playMove(g,'b2','b1','q'));assert.equal(g.ids.b1,id);assert.ok(D.playMove(g,'c2','c3'));assert.ok(g.frozen[id]);assert.equal(g.grave.b.length,1);
});
test('proposed QA formation additional mixed Kullervo/Rhino/Ember/Trinity across 8 maps; exact identities retained',()=>{
 const kits={s:'kullervo',e:'rhino',n:'ember',w:'trinity'};let starts=0,steps=0,firstActions=0;
 for(const topology of E.FOUR_TOPOLOGIES){const f=proposedKullervoFormation(topology),src=transposedFormation('kullervo',topology);assert.deepEqual(f.placements.map(u=>[u.id,u.type,u.group]),src.placements.map(u=>[u.id,u.type,u.group]));const {board}=assemble({s:f,e:transposedFormation('rhino',topology),n:transposedFormation('ember',topology),w:transposedFormation('trinity',topology)});
 for(const mode of E.FOUR_MODES)for(const firstSeat of E.FOUR_SEATS){let g=E.createFourPosition({board,kits,topology,mode,turn:firstSeat,experimentalKits:true,heldKits:true});assert.equal(Object.values(g.board).filter(x=>x.seat==='s').length,18);assert.ok(E.FOUR_SEATS.every(c=>!E.fourIsCheck(g,c)));const legal=E.fourLegalActions(g);assert.ok(legal.length);assert.ok(legal.every(a=>a.kind!=='move'||!g.board[a.to]));for(const a of legal){const o=run(g,a);assert.equal(o.state.result,null);assert.equal(o.state.active.length,4);firstActions++;}starts++;for(let t=0;t<4;t++){const a=E.fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=run(g,a).state;steps++;}}}
 assert.equal(starts,64);assert.equal(steps,256);console.log('Mixed Kullervo/Rhino/Ember/Trinity',starts,firstActions,steps);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test(`${mode} ${i}: originally blessed secondary stronger victim skips freeze at application, link consumed`,()=>{
  const s=seat('s',i),e=seat('e',i);let g=fixture(i,mode,{e4:U('s','r'),e6:U('e','p'),e8:U('e','r')},{s:'kullervo',e:'oberon',n:'ember',w:'frost'},'e');g=run(g,sp(i,'hallowed','e7')).state;g=start(g,s);g=run(g,sp(i,'curse','e6','e8')).state;g=start(g,s);g=run(g,m(i,'e4','e6')).state;assert.equal(g.cursePairs[s],undefined);assert.equal(rows(g,i,'e8','immobile').length,0);assert.equal(g.graves[e].length,1);
 });
 test(`${mode} ${i}: real mobile Shadow secondary destruction only; primary Shadow capture never triggers Curse`,()=>{
  const s=seat('s',i),e=seat('e',i);
  for(const primary of [false,true]){let g=fixture(i,mode,{n8:undefined,g7:U('e','k'),e7:U('e','r'),[primary?'f5':'e5']:U('s','r')},{s:'kullervo',e:'sevagoth',n:'ember',w:'frost'},'e');g=run(g,sp(i,'summonshadow','f7')).state;g=start(g,s);g=run(g,sp(i,'curse','e7','f7')).state;g=start(g,s);const o=run(g,m(i,primary?'f5':'e5',primary?'f7':'e7'));assert.equal(o.state.graves[e].length,primary?0:1);assert.equal(o.state.souls[e],primary?0:1);assert.equal(o.events.some(x=>x.kind==='curse-triggered'),!primary);assert.equal(o.state.cursePairs[s],undefined);if(primary)assert.equal(at(o.state,i,'e7').seat,e);else assert.equal(at(o.state,i,'f7'),undefined);}
 });
}
test('real source actual blessed freeze refusal, recompense no grave and true bounce',()=>{
 let g=D.newGame('kullervo','oberon','7k/8/4pr2/8/4R3/8/8/K7 b - - 0 1',{rapid:true});assert.ok(D.playSpell(g,'hallowed','e6'));assert.ok(D.playSpell(g,'curse','e6','f6'));assert.ok(D.playMove(g,'h8','h7'));assert.ok(D.playMove(g,'e4','e6'));assert.equal(g.frozen[g.ids.f6],undefined);
 g=D.newGame('kullervo','ember','7k/8/3r4/8/3N4/8/4P3/K7 w - - 0 1',{rapid:true});assert.ok(D.playSpell(g,'recompense','e2','d4'));assert.equal(g.grave.w.length,0);assert.ok(g.fx[g.ids.d4].shield);assert.ok(D.playMove(g,'d6','d4'));assert.equal(g.chess.get('d4').color,'w');assert.equal(g.chess.get('d6').color,'b');assert.equal(g.fx[g.ids.d4].shield,undefined);assert.equal(g.grave.w.length,0);
});
test('real source Shadow can be secondary destroyed; primary token excluded from curse material trigger',()=>{
 for(const primary of [false,true]){const fen=primary?'8/8/6k1/4r3/5R2/8/8/K7 b - - 0 1':'8/8/6k1/4r3/4R3/8/8/K7 b - - 0 1';const g=D.newGame('kullervo','sevagoth',fen,{rapid:true});assert.ok(D.playSpell(g,'summonshadow','f5'));assert.ok(D.playSpell(g,'curse','e5','f5'));assert.ok(D.playMove(g,'g6','h6'));assert.ok(D.playMove(g,primary?'f4':'e4',primary?'f5':'e5'));assert.equal(g.grave.b.length,primary?0:1);assert.equal(g.team.b.souls??0,primary?0:1);if(primary)assert.equal(g.chess.get('e5').color,'b');else assert.equal(g.chess.get('f5'),undefined);}
});
