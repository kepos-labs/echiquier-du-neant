import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology:'cross',experimentalKits:true,rapid:true});
const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
test('actual Vial enemy stops Garuda Mirror on first tile, no intent beyond; partner Vial exempt',()=>{
 let g=fix({f4:u('s','n'),f5:u('e','n')},{s:'garuda',e:'lavos',n:'oberon',w:'sevagoth'},'e');
 g=play(g,sp('vial','f5','h5')).state;g=walk(g,[m('g14','g13'),m('a7','a8')]);
 assert.ok(g.alchemical.f5);refused(g,sp('mirror','f4','f6'));const out=play(g,sp('mirror','f4','f5'));assert.equal(out.state.board.f5.id,g.board.f4.id);assert.ok(rows(out.state,'f5','frontGuard').length);assert.ok(out.state.alchemical.f5);
 g=fix({f4:u('s','n'),f5:u('n','n')},{s:'garuda',e:'oberon',n:'lavos',w:'sevagoth'},'n','teams');g=play(g,sp('vial','f5','h5')).state;g=play(g,m('a7','a8')).state;assert.ok(g.alchemical.f5);
 const allied=play(g,sp('mirror','f4','f6'));assert.equal(allied.state.board.f6.id,g.board.f4.id);assert.ok(rows(allied.state,'f6','frontGuard').length);assert.ok(allied.state.alchemical.f5);
});
test('real Talons remains through classical entry into own Oberon sanctuary; backwards move remains disallowed',()=>{
 let g=fix({e3:u('s','r'),e6:u('e','n')},{s:'garuda',e:'oberon',n:'lavos',w:'sevagoth'},'e');
 g=play(g,sp('hallowed','f7')).state;g=walk(g,[m('g14','g13'),m('a7','a8'),sp('talons','e6')]);assert.ok(rows(g,'e6','talons').length);
 const out=play(g,m('e6','f8'));g=out.state;assert.ok(rows(g,'f8','talons').length);assert.ok(g.blessedZones.some(z=>z.square==='f8'));assert.ok(!out.events.some(e=>e.effect==='renewal'));
 g=walk(g,[m('g13','g12'),m('a8','a7'),m('h1','h2')]);refused(g,m('f8','e6'));assert.ok(rows(g,'f8','talons').length);
});
test('real Sevagoth Reap remains unconsumed on illegal Talons retreat, valid forward entry consumes once',()=>{
 for(const tile of ['g4','g8']){
  let g=fix({f3:u('s','r'),f6:u('e','n'),g6:u('n','r')},{s:'garuda',e:'volt',n:'sevagoth',w:'oberon'},'n');g=play(g,sp('reap',tile)).state;g=walk(g,[m('a7','a8'),sp('talons','f6')]);assert.ok(g.reaps[tile]);const a=m('f6',tile);
  if(tile==='g4'){refused(g,a);assert.ok(g.reaps[tile]);assert.equal(rows(g,'f6','noCapture').length,0);continue;}
  const out=play(g,a);assert.equal(out.state.reaps[tile],undefined);assert.ok(rows(out.state,tile,'noCapture').length);assert.ok(rows(out.state,tile,'talons').length);assert.equal(out.events.filter(e=>e.kind==='reap-triggered').length,1);
 }
});
