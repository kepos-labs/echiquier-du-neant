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
test('real Wormhole return resets seeded idle on physical move despite same final square and does not spread spores',()=>{
 let g=fix({f5:u('e','r'),g7:u('e','n')},{s:'saryn',e:'volt',n:'nova',w:'dante'},'n');g=walk(g,[worm('f6','f7'),m('a7','a8'),sp('spores','f5'),m('f5','f6'),m('g14','h14'),m('a8','a9'),m('h1','h2')]);
 const id=g.board.f7.id,neighbor=g.board.g7.id;g.stillTurns[id]=2;assert.ok(g.spores[id]);assert.equal(g.spores[neighbor],undefined);
 const out=play(g,m('f7','f6'));assert.equal(out.state.board.f7.id,id);assert.ok(out.events.some(e=>e.kind==='wormhole-transfer'));assert.equal(out.state.stillTurns[id]??0,0);assert.equal(out.state.spores[neighbor],undefined);
});
test('real Dark Verse remains attached to immolated unit, range restored, Final all-immune refused',()=>{
 let g=fix({e5:u('s','n'),f5:u('e','r')},{s:'dante',e:'ember',n:'nova',w:'hildryn'});
 g=play(g,sp('darkverse','f5')).state;assert.ok(rows(g,'f5','darkVerse').length);assert.ok(!has(g,m('f5','f8')));g=walk(g,[sp('immolate','f5'),m('g14','h14'),m('a7','a8')]);
 refused(g,sp('finalverse','h1'));g=play(g,m('h1','h2')).state;assert.ok(rows(g,'f5','darkVerse').length);assert.ok(has(g,m('f5','f8')));
});
test('real Light Verse pawn promotion via Frost slide compares current material after final landing',()=>{
 let g=fix({e9:u('s','p'),f11:u('e','r')},{s:'dante',e:'volt',n:'frost',w:'hildryn'},'n');
 g=walk(g,[sp('freeze','e10'),m('a7','a8'),sp('lightverse','e9'),m('n8','n9'),m('g14','h14'),m('a8','a9')]);let out=play(g,m('e9','e10','q'));assert.equal(out.state.board.e11.type,'q');assert.deepEqual(rows(out.state,'e11','danteLightGuard')[0].value,['b','n','p','q','r']);refused(out.state,m('f11','e11'));
});
test('actual Saryn corrosion veto ordinary Dante pawn capture without Page or idle mutation',()=>{
 let g=fix({e4:u('s','p'),f5:u('e','n')},{s:'dante',e:'volt',n:'nova',w:'saryn'});g.corrosion.f5={owner:'w',expiresAt:2};g.stillTurns[g.board.e4.id]=2;
 refused(g,m('e4','f5'));assert.equal(g.danteState.s.pages,0);assert.equal(g.stillTurns[g.board.e4.id],2);delete g.corrosion.f5;const out=play(g,m('e4','f5'));assert.equal(out.state.danteState.s.pages,1);assert.equal(out.state.stillTurns[out.state.board.f5.id]??0,0);
});
test('real Inferno revival begins idle age zero and no idle tick for Ember fireball bonus',()=>{
 let g=fix({e4:u('s','p'),e5:u('e','r'),d3:u('s','n')},{s:'ember',e:'volt',n:'dante',w:'nova'},'e');
 g=walk(g,[m('e5','e4'),m('g14','h14'),m('a7','a8'),sp('immolate','d3'),m('n8','n9'),m('h14','g14'),m('a8','a9')]);const old=g.graves.s[0].id,out=play(g,{...sp('inferno','e2'),graveId:old});const id=out.state.board.e2.id;assert.equal(out.state.stillTurns[id]??0,0);g=walk(out.state,[m('n9','n8'),m('g14','h14'),m('a9','a8')]);g.emberState.s.bonus=1;
 const bonus=play(g,{kind:'bonus',bonusId:'fireball',from:'f5',to:'f5'});assert.deepEqual(bonus.state.stillTurns,g.stillTurns);assert.equal(bonus.state.ply,g.ply);
});

test('mixed bounded forced pass: Ember persistent income, Dante idle saturation and spore memory cannot cause endless passes',()=>{
 const g=E.createFourPosition({board:{h1:u('s','k'),h3:u('e','k'),d2:u('s','p')},active:['s','e'],topology:'cross',turn:'s',kits:{s:'ember',e:'dante',n:'saryn',w:'ash'},experimentalKits:true,rapid:true});
 for(const f of E.FOUR_FILES)for(let y=1;y<=14;y++){const s=f+y;if(E.fourCell(g,s)!=='empty')continue;g.board[s]={id:'block:'+s,seat:y===3||y===4?'e':'s',type:'n',moved:true,token:'decoy',expiresAt:0};}
 for(const s of ['d3','e3','c3'])if(g.board[s]?.token)g.board[s].seat='s';
 for(const c of g.active)for(const slot of Object.values(g.powerSlots[c]))slot.remaining=0;
 g.emberState.s.immolationId=g.board.d2.id;g.emberState.s.flames=10;g.emberState.s.bonus=2;g.danteState.e.lastVerse='dark';g.ready=false;g.spores={};g.corrosion={};g.ashSample=null;
 const out=E.settleFourTurn(g);assert.equal(out.state.result?.reason,'stalemate');assert.ok(out.state.emberState.s.flames>10);assert.ok(out.events.filter(e=>e.kind==='pass').length<12);assert.equal(out.state.stillTurns[g.board.d2.id],2);
});
