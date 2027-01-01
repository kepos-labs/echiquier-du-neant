import {test} from 'node:test';import assert from 'node:assert/strict';
import {createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,fourIsCheck,applyFourAction,forfeitFourSeat,settleFourTurn,FOUR_SEATS} from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';import * as E from '../public/echiquier/engine.mjs';import {startFourServer} from '../server/four-server.mjs';import {randomUUID} from 'node:crypto';
const u=(seat,type,moved=false)=>({seat,type,moved});const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),zip=(from,to)=>({kind:'zipline',from,to});
const fix=(extra={},opts={})=>createFourPosition({board:{...K,...extra},topology:'cross',experimentalKits:true,kits:{s:'ivara'},rapid:true,...opts});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o;}
function refused(g,a){const old=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),old);}
const grant=(g,s,source,kind,value,duration=1)=>{g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,clock:'victim-end',duration});};
function loop(g,to='s'){while(g.turn!==to){const a=fourLegalActions(g).find(x=>x.kind==='move'&&g.board[x.from]?.type==='k'&&!g.board[x.to]);assert.ok(a);g=play(g,a).state;}return g;}

test('1v1 source oracle: royal Sleep, immobilized source divergence, destruction bypass and no capture credit',()=>{
 const royal=E.newGame('ivara','volt','7k/8/8/8/3n4/8/8/K7 w - - 0 1',{rapid:true});assert.ok(E.spellActions(royal,'sleep','a1').some(a=>a.to==='d4'));assert.ok(E.playSpell(royal,'sleep','a1','d4'));
 const source=()=>E.newGame('ivara','volt','7k/8/5n2/8/3B4/8/8/K7 w - - 0 1',{rapid:true});
 for(const id of ['sleep','artemis']){const g=source();g.frozen[g.ids.d4]={color:'w',until:1};assert.ok(E.spellActions(g,id,'d4').some(a=>a.to==='f6'),'documented four-seat conservative divergence');}
 const g=source();g.fx[g.ids.f6]={shield:true,shieldUntil:10,parade:3};const id=g.ids.f6;assert.ok(E.playSpell(g,'artemis','d4','f6'));assert.equal(g.chess.get('f6'),undefined);assert.ok(!g.grave.b.some(x=>x.id===id));
});
test('Maraude backward attacks remain when immobilized and disarmed; neutral target is an ordinary capture',()=>{
 const board={n8:undefined,d6:u('e','k'),e8:u('s','p')},g=fix(board,{turn:'e',kits:{s:'ivara',w:'nyx'}});g.effects[g.board.e8.id]={blind:{w:1}};grant(g,'e8','w','noCapture',true);assert.equal(fourIsCheck(g,'e'),false);refused(g,m('d6','d7'));
 const classic=fix(board,{turn:'e',kits:{s:'classic',w:'nyx'}});classic.effects[classic.board.e8.id]={blind:{w:1}};grant(classic,'e8','w','noCapture',true);assert.ok(has(classic,m('d6','d7')));
 const neutral=fix({e8:u('s','p'),d7:u(null,'n')});const out=play(neutral,m('e8','d7'));assert.equal(out.state.board.d7.seat,'s');assert.ok(out.events.some(e=>e.kind==='capture'&&e.neutral));
});
test('zipline may cross an intermediate static gate but cannot use gate endpoints; distinct route no EP or chain',()=>{
 let g=fix({e3:u('s','p')},{topology:'archipelago'});refused(g,sp('zipline','d3','e3'));g=play(g,sp('zipline','e2','e4')).state;
 g=loop(g);g=play(g,m('e3','e4')).state;g=loop(g);const id=g.board.e4.id;
 const out=play(g,zip('e4','e2'));assert.equal(out.state.board.e2.id,id);assert.equal(out.state.board.e2.moved,true);assert.equal(out.state.ep.s,undefined);assert.equal(out.state.board.b1,undefined);assert.ok(!out.events.some(e=>e.kind==='teleport'||e.kind==='capture'));
 let h=fix({e3:u('s','p')});h=play(h,sp('zipline','e4','e5')).state;h=loop(h);h=play(h,m('e3','e4')).state;h=loop(h);
 assert.ok(has(h,m('e4','e5'))&&has(h,zip('e4','e5')));const normal=play(h,m('e4','e5')),line=play(h,zip('e4','e5'));assert.deepEqual(normal.state.board,line.state.board);assert.ok(normal.events.some(e=>e.kind==='move'));assert.ok(line.events.some(e=>e.kind==='zipline'));
});
test('forced pass on the last available source turn does not remove zipline until actual source-start',()=>{
 const g=fix({}, {board:{d1:u('s','k'),f2:u('e','k'),g14:u('n','k'),a7:u('w','k'),e10:u('w','r'),f3:u('w','n')}});
 for(const slot of Object.values(g.powerSlots.s))slot.remaining=0;g.ziplinePairs=[{owner:'s',a:'e4',b:'e7',expiresAt:g.turns.s+1}];g.ready=false;
 assert.equal(fourIsCheck(g,'s'),false);assert.equal(fourLegalActions(g).length,0);
 const passed=settleFourTurn(g);let h=passed.state;assert.equal(h.turn,'e');assert.ok(passed.events.some(e=>e.kind==='pass'&&e.seat==='s'));assert.equal(h.turns.s,1);assert.equal(h.ziplinePairs.length,1);
 h=play(h,m('f2','g2')).state;h=play(h,m('g14','g13')).state;const next=play(h,m('a7','b7'));assert.equal(next.state.ziplinePairs.length,0);assert.ok(next.events.some(e=>e.kind==='zipline-expired'&&e.seat==='s'));
});
test('Sleep source royal allowed but target royal impossible; frozen caster cannot create immobile state; no parry by freezing attacks',()=>{
 const roy=fix({h1:undefined,d4:u('s','k'),f6:u('e','n')});assert.ok(has(roy,sp('sleep','d4','f6')));const h=play(roy,sp('sleep','d4','f6')).state;assert.ok(h.effects[h.board.f6.id].blind.s>h.turns.e);refused(roy,sp('artemis','d4','f6'));
 const target=fix({h1:undefined,d4:u('s','k'),n8:undefined,f6:u('e','k')});refused(target,sp('sleep','d4','f6'));
 const pinned=fix({g7:u('s','b'),h8:u('e','r')});assert.ok(fourIsCheck(pinned,'s'));refused(pinned,sp('sleep','g7','h8'));
 const frozen=fix({e4:u('s','b'),f5:u('e','p')},{kits:{s:'ivara',w:'nyx'}});grant(frozen,'e4','w','immobile',true);refused(frozen,sp('sleep','e4','f5'));refused(frozen,sp('artemis','e4','f5'));
});
test('Artemis is destruction even on guarded target, source disarmed allowed, no capture credit and no own-partner check exposure',()=>{
 const g=fix({e4:u('s','p'),f5:u('e','n')},{kits:{s:'ivara',w:'nyx'}});const src=g.board.e4.id,id=g.board.f5.id;grant(g,'e4','w','noCapture',true);grant(g,'f5','e','guard',['p']);grant(g,'f5','e','forceImmune',true);g.effects[id]={parade:{s:1}};
 refused(g,m('e4','f5'));const out=play(g,sp('artemis','e4','f5'));assert.equal(out.state.board.e4.id,src);assert.equal(out.state.board.f5,undefined);assert.equal(out.state.effects[id],undefined);assert.equal(out.state.statusBook[id],undefined);assert.ok(out.events.some(e=>e.kind==='destroy'&&e.piece.id===id));assert.ok(!out.events.some(e=>e.kind==='capture'));
 const exposed=fix({e8:u('s','b'),g10:u('e','p'),g8:u('e','r')},{mode:'teams'});assert.equal(fourIsCheck(exposed,'n'),false);refused(exposed,sp('artemis','e8','g10'));
});
test('local Ivara gate only: actual 4 seats stock server rejects Ivara and zipline travel/spells',async t=>{
 assert.throws(()=>newFourGame({kits:{s:'ivara'}}));const app=await startFourServer({enableStarters:true});t.after(()=>app.close());
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 const host=await send('POST','/rooms',{mode:'teams',topology:'archipelago_links',ruleset:'starters'});assert.equal(host.http,201);const players=[host],path='/rooms/'+host.roomCode;for(let i=0;i<3;i++)players.push(await send('POST',path+'/join',{}));let state=players.at(-1).state;
 const cmd=(p,type,extra)=>send('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);
 for(const p of players){assert.equal((await cmd(p,'SET_KIT',{kit:'ivara'})).http,422);state=await cmd(p,'SET_KIT',{kit:'mag'});assert.equal(state.http,200);}
 for(const p of players){state=await cmd(p,'SET_READY',{ready:true});assert.equal(state.http,200);}
 const actor=players.find(p=>p.seat===state.turn),seq=state.seq;
 for(const intent of [zip('e4','e7'),sp('zipline','e4','e7'),sp('sleep','e4','f5'),sp('artemis','e4','f5')]){const result=await cmd(actor,'SUBMIT_ACTION',{intent,expectedSeq:seq});assert.equal(result.http,400);assert.equal(result.error,'BAD_COMMAND');}
 const observed=await send('GET',path,null,actor.seatToken);assert.equal(observed.seq,seq);assert.ok(!Object.hasOwn(observed.game,'ziplinePairs'));
});
