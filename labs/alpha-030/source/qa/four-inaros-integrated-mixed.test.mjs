import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology:'cross',experimentalKits:true,rapid:true});
const m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);

const worm=(from,to)=>({kind:'spell',spellId:'wormhole',from:[from,to].sort()[0],to:[from,to].sort()[1]});
test('genuine sand rotation on real Wormhole, Frost ice, and orb does not chain or consume terrain',()=>{
 for(const spell of [worm('f6','h8'),sp('freeze','f6'),sp('antimatter','e6','f6')]){
  const kits={s:'inaros',e:spell.spellId==='freeze'?'frost':'nova',n:'saryn',w:'ember'};
  let g=fix({e5:u('s','n'),e6:u('e','r')},kits,'e');g=walk(g,[spell,m('g14','h14'),m('a7','a8')]);
  const id=g.board.e6.id,out=play(g,sp('sandstorm','e5'));assert.equal(out.state.board.f6.id,id);assert.ok(rows(out.state,'f6','immobile').length);assert.ok(!out.events.some(e=>['wormhole-transfer','ice-slide','capture','destroy'].includes(e.kind)));
  if(spell.spellId==='wormhole')assert.ok(out.state.novaPortals.some(p=>p.a==='f6'||p.b==='f6'));
  if(spell.spellId==='freeze')assert.ok(out.state.ice.f6);
  if(spell.spellId==='antimatter')assert.equal(out.state.novaOrbs.e.square,'f6');
 }
});
test('real Devour physical Wormhole transfer applies freeze to exit identity and no grave',()=>{
 let g=fix({e5:u('s','n'),e7:u('e','r')},{s:'inaros',e:'nova',n:'frost',w:'ember'},'e');
 g=walk(g,[worm('e6','g6'),m('g14','h14'),m('a7','a8')]);const id=g.board.e7.id,out=play(g,sp('devour','e5','e7'));
 assert.equal(out.state.board.g6.id,id);assert.ok(rows(out.state,'g6','immobile').length);assert.equal(out.events.filter(e=>e.kind==='wormhole-transfer').length,1);assert.ok(Object.values(out.state.graves).every(a=>a.length===0));
});
test('actual heavy Inaros ignores Slowva+Dark and latent noCapture but not real freeze or force',()=>{
 let g=fix({e5:u('s','r'),f5:u('n','n'),e8:u('w','n')},{s:'inaros',e:'nova',n:'dante',w:'frost'},'e');
 g=walk(g,[{...sp('molecular','n8'),mode:'slow'},sp('darkverse','e5'),m('a7','a8')]);assert.ok(rows(g,'e5','darkVerse').length);assert.ok(g.novaSlow.s.e);g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board.e5.id,source:'w',kind:'noCapture',clock:'victim-end',duration:1,value:true});assert.ok(has(g,m('e5','e8')));
 g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board.e5.id,source:'w',kind:'immobile',clock:'victim-end',duration:1,value:true});refused(g,m('e5','e8'));
});
