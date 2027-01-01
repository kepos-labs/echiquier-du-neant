import {test} from 'node:test';import assert from 'node:assert/strict';
import {createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,fourIsCheck,applyFourAction,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt} from '../public/echiquier/four-status.mjs';import {startFourServer} from '../server/four-server.mjs';import {randomUUID} from 'node:crypto';
import * as E from '../public/echiquier/engine.mjs';import {boardMap,protectionPurge} from '../public/echiquier/terrain.mjs';
const u=(seat,type,moved=false)=>({seat,type,moved});const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')},m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const fix=(extra={},opts={})=>createFourPosition({board:{...K,...extra},topology:'cross',experimentalKits:true,kits:{s:'trinity'},rapid:true,...opts});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const old=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),old);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const grant=(g,s,source,kind,value,duration=1,clock='victim-end')=>{g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,clock,duration});};

test('1v1 source oracle: Nyx stripping only effective Blessing, own guard source and no phantom strip',()=>{
 const g=E.newGame('nyx','trinity','7k/8/3n4/8/3n4/3R4/8/K7 b - - 0 1',{rapid:true});assert.ok(E.playSpell(g,'blessing','global','global'));
 assert.equal(protectionPurge(g,boardMap(g.chess),'d4','w').active,false);assert.equal(protectionPurge(g,boardMap(g.chess),'d4','w').extras.stripBlessing,undefined);
 assert.equal(protectionPurge(g,boardMap(g.chess),'d6','w').active,true);assert.equal(protectionPurge(g,boardMap(g.chess),'d6','w').extras.stripBlessing,g.team.b.blessing);
 assert.ok(E.playSpell(g,'bolts','d4','d6'));assert.equal(g.fx[g.ids.d4].stripBlessing,undefined);assert.ok(g.fx[g.ids.d6].stripBlessing);
});
test('Blessing outside half is inactive and must survive an ineffective purge to protect on later forced home reentry',()=>{
 let g=fix({e8:u('s','n'),e7:u('s','n'),f5:u('w','n'),g8:u('e','n'),f8:u('n','n')},{kits:{s:'trinity',e:'nyx',n:'mag'}});
 g=play(g,sp('blessing','h1')).state;const id=g.board.e8.id;g=play(g,sp('bolts','e8')).state;g=play(g,sp('crush','e8','e7')).state;
 assert.equal(g.turn,'w');assert.equal(g.board.e7.id,id);refused(g,m('f5','e7'));
  assert.equal(rows(g,'e7','halfGuard').length,1);
  // In one pair, actual halfGuard in home territory is stripped while the
  // latent guard outside persists; unrelated typed/ordinary protections are
  // still removed regardless of half, per source protectionPurge.
  let pair=fix({e8:u('s','p'),e7:u('s','n'),g8:u('e','n')},{kits:{s:'trinity',e:'nyx'}});
  grant(pair,'e8','s','typedGuard',['p'],2,'source-start');grant(pair,'e8','s','guard',['r'],2,'source-start');
  pair=play(pair,sp('blessing','h1')).state;pair=play(pair,sp('bolts','e8','e7')).state;
  assert.equal(rows(pair,'e8','halfGuard').length,1);assert.equal(rows(pair,'e7','halfGuard').length,0);assert.equal(rows(pair,'e8','typedGuard').length,0);assert.equal(rows(pair,'e8','guard').length,0);
});
test('Lien vital recalculates on a forced arrival: previously distant blind follows ID but pawn now ignores it',()=>{
 let g=fix({k2:u('s','p'),i4:u('n','n')},{turn:'n',kits:{s:'trinity',n:'excalibur',w:'mag'}});const id=g.board.k2.id;
 g=play(g,sp('blind','i4','k2')).state;assert.ok(g.effects[id].blind.n===1);g=play(g,sp('pull','k2','i2')).state;
 assert.equal(g.turn,'s');assert.equal(g.board.i2.id,id);assert.ok(g.effects[id].blind.n===1);assert.ok(has(g,m('i2','i3')));
 g=play(g,m('i2','i3')).state;assert.equal(g.effects[id],undefined);
});
test('real Vampire marks survive Nyx purge; multiple caster sources refund only actual capturing seat and preserve locked T',()=>{
 let g=fix({e4:u('s','r'),e6:u('e','p'),f7:u('n','n')},{kits:{s:'trinity',n:'nyx',w:'trinity'}});
 g.powerSlots.s.well.remaining=0;g.powerSlots.s.well.readyAt=5;g.powerSlots.s.blessing.readyAt=10;g.powerSlots.s.blessing.unlockAt=10;g.powerSlots.w.well.remaining=1;
 grant(g,'e6','e','guard',['p'],2,'source-start'); // unrelated guard stripped, mark must remain
 g=play(g,sp('vampire','e6')).state;g=play(g,m('n8','m8')).state;g=play(g,sp('bolts','e6')).state;assert.equal(rows(g,'e6','guard').length,0);assert.deepEqual(rows(g,'e6','vampire').map(x=>x.source),['s']);
 g=play(g,sp('vampire','e6')).state;assert.deepEqual(rows(g,'e6','vampire').map(x=>x.source),['s','w']);const slotsW=JSON.stringify(g.powerSlots.w),id=g.board.e6.id;
 const out=play(g,m('e4','e6'));assert.equal(out.state.statusBook[id],undefined);assert.equal(out.state.powerSlots.s.well.remaining,1);assert.equal(out.state.powerSlots.s.well.readyAt,3);assert.equal(out.state.powerSlots.s.blessing.unlockAt,10);assert.equal(out.state.powerSlots.s.blessing.readyAt,10);assert.equal(JSON.stringify(out.state.powerSlots.w),slotsW);assert.equal(out.events.filter(e=>e.kind==='refund').length,1);
});
test('typed guard and dynamic aura do not make a capture-guarded King immune; source forfeit prunes marked rows',()=>{
 let g=fix({e4:u('s','p'),f5:u('e','p'),f6:u('e','n')},{kits:{s:'trinity',e:'excalibur'}});g=play(g,sp('well','e4')).state;
 refused(g,m('f5','e4'));refused(g,sp('blade','f5','e4'));const copy=structuredClone(g);delete copy.statusBook[copy.board.e4.id];assert.ok(has(copy,m('f5','e4'))&&has(copy,sp('blade','f5','e4')));
 const checked=fix({h4:u('e','r')});assert.equal(fourIsCheck(checked,'s'),true);refused(checked,sp('blessing','h1'));
 const v=play(fix({e6:u('e','n')}),sp('vampire','e6')).state;const f=forfeitFourSeat(v,'s');assert.ok(f.ok);assert.deepEqual(f.state.statusBook,{});
});
test('Puits de vie blocks a genuine rotated en-passant capture on the protected pawn identity',()=>{
 let g=fix({e2:u('s','p'),f2:u('e','p')});g=play(g,sp('well','e2')).state;g=play(g,m('n8','m8')).state;g=play(g,m('g14','g13')).state;g=play(g,m('a7','b7')).state;
 g=play(g,m('e2','e4')).state;const id=g.board.e4.id,ep={kind:'move',from:'f2',to:'e3',enPassant:id};assert.equal(g.ep.s.pawnId,id);assert.equal(g.ep.s.passed,'e3');refused(g,ep);
 const without=structuredClone(g);delete without.statusBook[id];assert.ok(has(without,ep));const captured=play(without,ep);assert.equal(captured.state.board.e4,undefined);assert.equal(captured.state.board.e3.seat,'e');
});
test('Trinity gate: all four ordinary starter seats reject kit and new spells without mutation',async t=>{
 const app=await startFourServer({enableStarters:true});t.after(()=>app.close());
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 const host=await send('POST','/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(host.http,201);const players=[host],path='/rooms/'+host.roomCode;for(let i=0;i<3;i++)players.push(await send('POST',path+'/join',{}));let state=players.at(-1).state;
 const cmd=(p,type,extra)=>send('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);
 assert.throws(()=>newFourGame({kits:{s:'trinity'}}));for(const p of players){assert.equal((await cmd(p,'SET_KIT',{kit:'trinity'})).http,422);state=await cmd(p,'SET_KIT',{kit:'mag'});assert.equal(state.http,200);}
 for(const p of players){state=await cmd(p,'SET_READY',{ready:true});assert.equal(state.http,200);}
 const actor=players.find(p=>p.seat===state.turn),seq=state.seq;
 for(const intent of [sp('well','e4'),sp('vampire','d5'),sp('blessing','h1')]){const result=await cmd(actor,'SUBMIT_ACTION',{intent,expectedSeq:seq});assert.equal(result.http,400);assert.equal(result.error,'BAD_COMMAND');}
 const observed=await send('GET',path,null,actor.seatToken);assert.equal(observed.seq,seq);assert.ok(!Object.hasOwn(observed.game,'statusBook'));
});
