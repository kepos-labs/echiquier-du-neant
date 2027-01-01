import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/four-engine.mjs';
const K={i1:{seat:'s',type:'k'},n8:{seat:'e',type:'k'},g14:{seat:'n',type:'k'},a7:{seat:'w',type:'k'}};
const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra});
const u=(seat,type,extra={})=>({seat,type,moved:true,...extra});
const pos=(pieces,kits,turn='s',mode='ffa')=>E.createFourPosition({board:{...K,...pieces},kits,turn,mode,topology:'cross',experimentalKits:true,heldKits:true,rapid:true});
function play(g,a){const before=JSON.stringify(g),o=E.applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
function start(g,turn){const c=structuredClone(g);c.turn=turn;c.ready=false;return E.settleFourTurn(c).state;}
function distinct(g){const ids=Object.values(g.board).map(p=>p.id);assert.equal(ids.length,new Set(ids).size);for(const grave of Object.values(g.graves??{}))for(const entry of grave)assert.ok(!ids.includes(entry.id),'grave ID remained on board');}
for(const mode of E.FOUR_MODES)test(`${mode}: actual recalled Nekros shadow captures genuine Caliban Conculyst; no Adaptation, real grave and exact Progeny consumes it`,()=>{
 let g=pos({f5:u('s','b'),g5:u('e','r'),f3:u('e','b',{logical:'sentient'})},{s:'nekros',e:'caliban'},'e',mode);
 const original=g.board.f5.id,conculyst=g.board.f3.id;g=play(g,m('g5','f5')).state;g=start(g,'s');g=play(g,sp('shadows','e2','e2',{graveId:original})).state;g=start(g,'s');const o=play(g,m('e2','f3'));assert.equal(o.state.calibanState.e.adaptKind,null);assert.ok(o.events.some(e=>e.kind==='nekros-profanation'));assert.deepEqual(o.state.calibanState.e.grave,[{id:conculyst,type:'b'}]);assert.deepEqual(o.state.graves.e,[{id:conculyst,type:'b'}]);distinct(o.state);
 const ready=start(o.state,'e');const a=E.fourLegalActions(ready).find(x=>x.spellId==='progeny');assert.ok(a);g=play(ready,a).state;assert.ok(Object.values(g.board).some(p=>p.id===conculyst&&p.logical==='sentient'));assert.equal(g.graves.e.length,0);assert.equal(g.calibanState.e.grave.length,0);distinct(g);
});
for(const mode of E.FOUR_MODES)test(`${mode}: shared Nekros ledger and named Uriel Remedium restore ID exactly once`,()=>{
 let g=pos({g5:u('s','n',{logical:'demon',demonName:'Catenach'}),g4:u('s','n',{logical:'demon',demonName:'Gulphagor'}),g8:u('e','r')},{s:'uriel',e:'nekros'},'e',mode);const id=g.board.g5.id;
 g=play(g,m('g8','g5')).state;assert.deepEqual(g.graves.s,[{id,type:'n'}]);assert.deepEqual(g.urielState.s.grave,[{id,demonName:'Catenach'}]);distinct(g);
 g=start(g,'s');const a=E.fourLegalActions(g).find(a=>a.spellId==='remedium');assert.ok(a);g=play(g,a).state;assert.equal(g.graves.s.length,0);assert.equal(g.urielState.s.grave.length,0);assert.ok(Object.values(g.board).some(p=>p.id===id&&p.demonName==='Catenach'));distinct(g);
});
for(const mode of E.FOUR_MODES)test(`${mode}: shared Nekros ledger and Brysko Laika recall remove exactly one grave`,()=>{
 let g=pos({g5:u('s','n',{logical:'laika'}),g4:u('s','r'),g8:u('e','r')},{s:'brysko',e:'nekros'},'e',mode);const id=g.board.g5.id;
 g=play(g,m('g8','g5')).state;assert.deepEqual(g.graves.s,[{id,type:'n'}]);assert.equal(g.bryskoState.seats.s.id,id);distinct(g);
 g=start(g,'s');const a=E.fourLegalActions(g).find(a=>a.spellId==='takedown');assert.ok(a);g=play(g,a).state;assert.equal(g.graves.s.length,0);assert.ok(Object.values(g.board).some(p=>p.id===id&&p.logical==='laika'));distinct(g);
});
for(const mode of E.FOUR_MODES)test(`${mode}: Kullervo curse linked to recalled Nekros shadow expires with identity, no stale secondary destruction`,()=>{
 let g=pos({f5:u('s','p'),g5:u('e','r'),f2:u('s','p')},{s:'nekros',e:'kullervo'},'e',mode);const id=g.board.f5.id;
 g=play(g,m('g5','f5')).state;g=start(g,'s');g=play(g,sp('shadows','e2','e2',{graveId:id})).state;g=start(g,'e');g=play(g,sp('curse','e2','f2')).state;assert.ok(g.cursePairs.e.ids.includes(id));g.turns.s=g.board.e2.nekrosShadowUntil;g=start(g,'s');assert.ok(!g.board.e2);assert.equal(g.cursePairs.e,undefined);distinct(g);
});
for(const mode of E.FOUR_MODES)test(`${mode}: Kullervo curse tracks genuine Nidus mutation by ID/current value without extra grave`,()=>{
 let g=pos({e8:u('s','p'),e7:u('s','p'),g7:u('e','r')},{s:'nidus',e:'kullervo',n:'nekros'},'e',mode),mut=g.board.e8.id,dead=g.board.e7.id;
 g=play(g,sp('curse','e8','e7')).state;g=start(g,'s');g=play(g,{...m('e8','e9'),promotion:'n'}).state;assert.equal(g.board.e9.id,mut);assert.equal(g.board.e9.type,'n');g=start(g,'e');const o=play(g,m('g7','e7'));assert.equal(o.state.board.e9.id,mut);assert.ok(o.state.statusBook[mut]?.some(r=>r.kind==='immobile'));assert.deepEqual(o.state.graves.s,[{id:dead,type:'p'}]);assert.equal(o.state.cursePairs.e,undefined);distinct(o.state);
});
for(const mode of E.FOUR_MODES)test(`${mode}: Brysko Takedown linked to real Nekros shadow is released on expiry`,()=>{
 let g=pos({f5:u('s','p'),g5:u('e','r'),e3:u('e','n',{logical:'laika'}),f2:u('s','p')},{s:'nekros',e:'brysko'},'e',mode),id=g.board.f5.id;
 g=play(g,m('g5','f5')).state;g=start(g,'s');g=play(g,sp('shadows','e2','e2',{graveId:id})).state;g=start(g,'e');const a=E.fourLegalActions(g).find(a=>a.spellId==='takedown'&&[a.from,a.to].includes('e2')&&[a.from,a.to].includes('f2'));assert.ok(a);g=play(g,a).state;assert.ok(g.bryskoState.links.some(l=>l.a===id||l.b===id));g.turns.s=g.board.e2.nekrosShadowUntil;g=start(g,'s');assert.ok(!g.board.e2);assert.equal(g.bryskoState.links.length,0);distinct(g);
});
