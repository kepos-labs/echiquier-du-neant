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

const revive=(g,s,entry=0)=>({...sp('inferno',s),graveId:g.graves.s[entry].id});
test('genuine grave from capture, real Frost ice denies revival, foreign fire allowed and fresh pawn identity',()=>{
 let g=fix({e4:u('s','p'),e5:u('e','r'),d3:u('s','n')},{s:'ember',e:'sevagoth',n:'frost',w:'nezha'},'e');
 g=walk(g,[m('e5','e4'),sp('freeze','f2'),m('a7','a8'),sp('immolate','d3'),m('n8','n9'),m('g14','h14'),m('a8','a9')]);
 const old=g.graves.s[0].id;assert.equal(g.graves.s[0].type,'p');assert.ok(g.ice.f2);refused(g,revive(g,'f2'));g.fires.g2={owner:'w',expiresAt:g.turns.w+2};
 const o=play(g,revive(g,'g2'));assert.equal(o.state.board.g2.type,'p');assert.notEqual(o.state.board.g2.id,old);assert.equal(o.state.graves.s.length,0);assert.ok(o.state.fires.g2);
});
test('Inferno real Moisson arrival consumes hostile mark and denies capture next personal turn, new identity',()=>{
 let g=fix({e4:u('s','p'),e5:u('e','r'),d3:u('s','n')},{s:'ember',e:'sevagoth',n:'frost',w:'saryn'},'e');
 g=walk(g,[m('e5','e4'),m('g14','h14'),m('a7','a8'),sp('immolate','d3'),sp('reap','e2'),m('h14','g14'),m('a8','a9')]);assert.ok(g.reaps.e2);const old=g.graves.s[0].id;
 const o=play(g,revive(g,'e2'));assert.notEqual(o.state.board.e2.id,old);assert.equal(o.state.reaps.e2,undefined);assert.ok(rows(o.state,'e2','noCapture').length);assert.ok(o.events.some(e=>e.kind==='reap-triggered'));assert.equal(o.state.graves.s.length,0);
});
test('actual Shadow capture of real Ember piece records grave but no soul or reward; Shadow never makes grave',()=>{
 let g=fix({n8:undefined,e4:u('e','k'),g5:u('s','r')},{s:'ember',e:'sevagoth',n:'frost',w:'saryn'},'e');g=walk(g,[sp('summonshadow','f3'),m('g14','h14'),m('a7','a8'),m('h1','i1')]);const old=g.board.g5.id;
 const o=play(g,m('f3','g5'));assert.equal(o.state.board.g5.token,'shadow');assert.deepEqual(o.state.graves.s,[{id:old,type:'r'}]);assert.deepEqual(o.state.souls,g.souls);
});
test('real Immolation negates Gloom and Aegis cap but never latent Ash pawn advance',()=>{
 let g=fix({e5:u('s','r'),f5:u('e','n'),f6:u('n','n')},{s:'ember',e:'sevagoth',n:'hildryn',w:'ash'},'e');
 g=walk(g,[sp('gloom','f5'),sp('aegis','f6'),m('a7','a8')]);assert.ok(rows(g,'e5','aegisCap').length);assert.ok(!has(g,m('e5','e8')));g=play(g,sp('immolate','e5')).state;g=walk(g,[m('n8','n9'),m('g14','h14'),m('a8','a9')]);assert.ok(g.gloom[g.board.f5.id]);assert.ok(has(g,m('e5','e8')));
 g=fix({e5:u('s','p')},{s:'ember',e:'frost',n:'sevagoth',w:'ash'},'s');g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board.e5.id,source:'w',kind:'noAdvance',clock:'victim-end',duration:2,value:true});g=play(g,sp('immolate','e5')).state;g=walk(g,[m('n8','n9'),m('g14','h14'),m('a7','a8')]);assert.ok(rows(g,'e5','noAdvance').length);refused(g,m('e5','e6'));
});
test('Inferno pawn refuses hostile corrosion even when new identity; nonpawn on same tile permitted',()=>{
 let g=fix({d3:u('s','n')},{s:'ember',e:'saryn',n:'frost',w:'ash'});g.graves.s=[{id:'p-test',type:'p'},{id:'r-test',type:'r'}];g.emberState.s.flames=5;g.corrosion.e2={owner:'e',expiresAt:2};
 refused(g,revive(g,'e2'));const o=play(g,revive(g,'e2',1));assert.equal(o.state.board.e2.type,'r');assert.equal(o.state.graves.s.length,1);assert.ok(o.state.corrosion.e2);
});

test('mixed forced passes: bounded positive Ember gain without reachable power even with Ash snapshot and Saryn spore book',()=>{
 const g=E.createFourPosition({board:{h1:u('s','k'),h3:u('e','k'),d2:u('s','p')},active:['s','e'],topology:'cross',turn:'s',kits:{s:'ember',e:'ash',n:'saryn'},experimentalKits:true,rapid:true});
 for(const f of E.FOUR_FILES)for(let y=1;y<=14;y++){const s=f+y;if(E.fourCell(g,s)!=='empty')continue;g.board[s]={id:'block:'+s,seat:y===3||y===4?'e':'s',type:'n',moved:true,token:'decoy',expiresAt:0};}
 for(const s of ['d3','e3','c3'])if(g.board[s]?.token)g.board[s].seat='s';
 for(const c of g.active)for(const slot of Object.values(g.powerSlots[c]))slot.remaining=0;
 g.emberState.s.immolationId=g.board.d2.id;g.emberState.s.flames=10;g.emberState.s.bonus=2;g.ready=false;
 // A dormant Saryn record book is retained as in elimination; no spread opportunity.
 g.spores={};g.corrosion={};assert.equal(E.fourLegalActions(g).length,0);const out=E.settleFourTurn(g);
 assert.equal(out.state.result?.reason,'stalemate');assert.ok(out.state.emberState.s.flames>10);assert.ok(out.events.filter(e=>e.kind==='pass').length<12);
});
