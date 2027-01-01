import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';import * as T from '../public/echiquier/terrain.mjs';import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const src=(w,b,fen)=>C.newGame(w,b,fen,{rapid:true});
const u=(seat,type,moved=true)=>({seat,type,moved});const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,mode='ffa',turn='s',topology='cross')=>E.createFourPosition({board:{...K,...extra},kits,mode,turn,topology,experimentalKits:true,rapid:true});
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.equal(out.ok,true,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){assert.equal(has(g,a),false);const before=JSON.stringify(g);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind),can=(g,from,to)=>C.normalMoves(g,from).some(x=>x.to===to);
test('1v1 actual king anchor marks identity; different shooter pierces a single own pawn without expanding royal attacks',()=>{
 let g=src('cyte09','volt','7k/8/8/8/1K2n3/8/4P3/4R3 w - - 0 1');assert.ok(C.playSpell(g,'seek','b4','e4'));assert.ok(C.playMove(g,'h8','h7'));assert.equal(T.attacked(g,T.boardMap(g.chess),'e4','w'),false);assert.ok(can(g,'e1','e4'));assert.ok(C.playMove(g,'e1','e4'));assert.equal(g.chess.get('e2').type,'p');assert.equal(g.chess.get('e4').type,'r');
});
test('four-seat real king anchor then third-party forced relocation, marked identity follows and different ranged shooter captures through one real unit',()=>{
 let g=fix({h1:undefined,b4:u('s','k'),e1:u('s','r'),e2:u('s','p'),e4:u('e','p')},{s:'cyte09',e:'nyx',n:'mag',w:'ivara'});const id=g.board.e4.id,blocker=g.board.e2.id;
 g=play(g,sp('seek','b4','e4')).state;g=play(g,m('n8','n9')).state;g=play(g,sp('pull','e4','e6')).state;assert.equal(g.board.e6.id,id);assert.equal(rows(g,'e6','cyteMark')[0].source,'s');g=play(g,m('a7','a6')).state;
 assert.ok(has(g,m('e1','e6')));const out=play(g,m('e1','e6'));assert.equal(out.state.board.e2.id,blocker);assert.equal(out.state.board.e6.seat,'s');assert.equal(out.state.statusBook[id],undefined);assert.equal(out.events.filter(e=>e.effect==='cyteRefund').length,1);
});
test('four-seat real Vitrify after mark; shot pierces exactly one real glass, preserves it, second blocker denies',()=>{
 let g=fix({e3:u('s','r'),e6:u('e','n'),f4:u('e','n')},{s:'cyte09',e:'gara',n:'nyx',w:'ivara'});g=play(g,sp('seek','e3','e6')).state;g=play(g,sp('vitrify','e4','f5')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);assert.ok(g.glassWalls.some(w=>w.square==='e4'));assert.ok(has(g,m('e3','e6')));
 const two=structuredClone(g);two.board.e5={...u('n','p'),id:'second-blocker'};refused(two,m('e3','e6'));refused(two,sp('neutralize','e3','e6'));const out=play(g,m('e3','e6'));assert.equal(out.state.board.e6.seat,'s');assert.ok(out.state.glassWalls.some(w=>w.square==='e4'));assert.ok(out.events.some(e=>e.effect==='cyteRefund')&&!out.events.some(e=>e.kind==='glass-removed'));
});
test('actual linked relay endpoints are neither straight alignment nor a capture route',()=>{
 const g=fix({e3:u('s','r'),b1:u('e','n')},{s:'cyte09'},'ffa','s','archipelago');refused(g,sp('seek','e3','b1'));refused(g,sp('neutralize','e3','b1'));refused(g,m('e3','b1'));refused(g,{kind:'teleport',from:'e3',to:'b1'});
 const clean=structuredClone(g);delete clean.board.b1;const out=play(clean,{kind:'teleport',from:'e3',to:'b1'});assert.equal(out.state.board.b1.seat,'s');assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));
});
test('actual Resupply + Halo capture promotion bypasses absorption, consumes Ammo, freezes adjacent hostile pawn',()=>{
 let g=fix({e10:u('s','p'),f11:u('e','n'),g11:u('e','p')},{s:'cyte09',e:'nezha',n:'gara',w:'harrow'});g=play(g,sp('resupply','e10')).state;g=play(g,sp('halo','f11')).state;g=walk(g,[m('g14','h14'),m('a7','a6')]);assert.ok(rows(g,'e10','ammo').length&&rows(g,'f11','halo').length);refused(g,m('e10','f11'));const out=play(g,m('e10','f11','q'));assert.equal(out.state.board.f11.type,'q');assert.equal(rows(out.state,'f11','ammo').length,0);assert.ok(rows(out.state,'g11','immobile').length);assert.ok(out.events.some(e=>e.effect==='ammoConsumed'));assert.ok(!out.events.some(e=>e.effect==='haloConsumed'));
});
for(const target of ['harrow','valkyr'])test(`actual Resupply does not bypass ${target} absolute protection`,()=>{
 const pieces=target==='harrow'?{e3:u('s','r'),e6:u('e','n')}:{e3:u('s','r'),e5:u('e','n')};let g=fix(pieces,{s:'cyte09',e:target,n:'nyx',w:'ivara'});g=play(g,sp('resupply','e3')).state;
 g=play(g,target==='harrow'?sp('pact','e6'):sp('hysteria','e5','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);assert.ok(rows(g,'e3','ammo').length);assert.ok(rows(g,'e6',target==='harrow'?'absoluteGuard':'invulnerable').length);refused(g,m('e3','e6'));
 const clear=structuredClone(g);delete clear.statusBook[clear.board.e6.id];assert.ok(has(clear,m('e3','e6')));
});
test('actual foreign double step and Resupply EP; freeze uses real captured square, not arrival, no false distant refund',()=>{
 let g=fix({k4:u('s','p'),m5:u('e','p',false),j5:u('w','p')},{s:'cyte09',e:'harrow',n:'nyx',w:'ivara'});g=play(g,sp('resupply','k4')).state;g=play(g,m('m5','k5')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);const id=g.board.k5.id;const out=play(g,{...m('k4','l5'),enPassant:id});assert.equal(out.state.board.k5,undefined);assert.equal(out.state.board.l5.seat,'s');assert.ok(rows(out.state,'j5','immobile').length);assert.equal(rows(out.state,'l5','ammo').length,0);assert.ok(!out.events.some(e=>e.effect==='cyteRefund'));
});
test('1v1 actual Resupply bypasses Halo and freezes adjacent pawn, but not absolute Pacte or Hysteria',()=>{
 let g=src('cyte09','nezha','7k/8/3np3/8/3R4/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'resupply','d4'));assert.ok(C.playSpell(g,'halo','d6'));assert.ok(C.playMove(g,'d4','d6'));assert.equal(g.chess.get('d6').color,'w');assert.ok(g.frozen[g.ids.e6]);assert.equal(g.fx[g.ids.d6]?.ammoUntil,undefined);
 g=src('cyte09','harrow','7k/8/3n4/8/3R4/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'resupply','d4'));assert.ok(C.playSpell(g,'pact','d6','d6'));assert.equal(can(g,'d4','d6'),false);
 g=src('cyte09','valkyr','7k/8/8/3n4/3R4/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'resupply','d4'));assert.ok(C.playSpell(g,'hysteria','d5','d6'));assert.equal(can(g,'d4','d6'),false);
});
test('real third-party Nyx capture prohibition prevents Ammo from attacking while status remains unspent',()=>{
 let g=fix({e3:u('s','r'),e2:u('s','p'),e6:u('e','n')},{s:'cyte09',e:'volt',n:'nyx',w:'ivara'});g=play(g,sp('resupply','e3')).state;g=play(g,m('n8','n9')).state;g=play(g,sp('chaos','g14')).state;g=play(g,m('a7','a6')).state;assert.ok(rows(g,'e3','ammo').length&&rows(g,'e3','noCapture').length);refused(g,m('e3','e6'));const legal=structuredClone(g);legal.statusBook[legal.board.e3.id]=legal.statusBook[legal.board.e3.id].filter(r=>r.kind!=='noCapture');assert.ok(has(legal,m('e3','e6')));
});
test('actual Ammo on real Loki decoy or freshly neutralized statue consumes without adjacent freeze or CD refund',()=>{
 let g=fix({e3:u('s','r'),f6:u('w','p')},{s:'cyte09',e:'loki',n:'gara',w:'ivara'});g=play(g,sp('resupply','e3')).state;g=play(g,sp('decoy','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);let out=play(g,m('e3','e6'));assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(out.events.some(e=>e.effect==='ammoConsumed'));assert.ok(!out.events.some(e=>e.kind==='refund'||e.effect==='immobile'));assert.equal(rows(out.state,'f6','immobile').length,0);
 g=fix({e3:u('s','r'),e6:u('e','n'),f6:u('w','p')},{s:'cyte09',e:'gara',n:'nyx',w:'ivara'});g=play(g,sp('resupply','e3')).state;g=E.forfeitFourSeat(g,'e').state;assert.equal(g.board.e6.seat,null);g=walk(g,[m('g14','g13'),m('a7','a6')]);out=play(g,m('e3','e6'));assert.ok(out.events.some(e=>e.kind==='capture'&&e.neutral));assert.ok(out.events.some(e=>e.effect==='ammoConsumed'));assert.ok(!out.events.some(e=>e.kind==='refund'||e.effect==='immobile'));assert.equal(rows(out.state,'f6','immobile').length,0);
});
test('actual Neutralize rook Pacte purge preserves capture drawback and freezes; source oracle agrees',()=>{
 let g=fix({e3:u('s','r'),e6:u('e','r')},{s:'cyte09',e:'harrow',n:'gara',w:'ivara'},'ffa','e');g=play(g,sp('pact','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a8')]);assert.ok(rows(g,'e6','absoluteGuard').length&&rows(g,'e6','noCapture').length);const out=play(g,sp('neutralize','e3','e6'));assert.equal(rows(out.state,'e6','absoluteGuard').length,0);assert.ok(rows(out.state,'e6','noCapture').length&&rows(out.state,'e6','immobile').length);assert.equal(out.state.board.e6.id,g.board.e6.id);
 const source=src('cyte09','harrow','7k/8/3r4/8/3R4/8/8/K7 b - - 0 1');assert.ok(C.playSpell(source,'pact','d6','d6'));assert.ok(C.playSpell(source,'neutralize','d4','d6'));assert.equal(source.fx[source.ids.d6]?.defy,undefined);assert.ok(source.fx[source.ids.d6].silence);assert.ok(source.frozen[source.ids.d6]);
});
test('actual mark cannot legalize a pinned shooter exposing own or partner royal',()=>{
 let g=fix({h3:u('s','r'),h5:u('e','r'),f3:u('s','p'),e3:u('e','n')},{s:'cyte09',e:'harrow',n:'gara',w:'ivara'});g=play(g,sp('seek','h3','e3')).state;g=walk(g,[m('n8','n9'),m('g14','g13'),m('a7','a6')]);assert.equal(E.fourIsCheck(g,'s'),false);refused(g,m('h3','e3'));
 g=fix({g12:u('s','r'),g10:u('e','r'),h12:u('s','p'),j12:u('e','n')},{s:'cyte09',e:'nyx',n:'gara',w:'ivara'},'teams');g=play(g,sp('seek','g12','j12')).state;g=walk(g,[m('n8','n9'),m('g14','g13'),m('a7','a6')]);assert.equal(E.fourIsCheck(g,'n'),false);refused(g,m('g12','j12'));const clear=structuredClone(g);delete clear.board.g10;assert.ok(has(clear,m('g12','j12')));
});
test('real fire along one diagonal is signal-only: Seek mark survives but Neither marked shot nor Neutralize pierces fire',()=>{
 let g=fix({d4:u('s','b'),e4:u('e','n'),f6:u('e','n')},{s:'cyte09',e:'nezha',n:'gara',w:'ivara'});g=play(g,sp('seek','d4','f6')).state;g=play(g,sp('firewalker','e4','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);assert.ok(g.fires.e5);assert.ok(rows(g,'f6','cyteMark').length);refused(g,m('d4','f6'));refused(g,sp('neutralize','d4','f6'));const clear=structuredClone(g);clear.fires={};assert.ok(has(clear,m('d4','f6')));assert.ok(has(clear,sp('neutralize','d4','f6')));
});
test('actual immobilized anchor can signal Seek but cannot cast Neutralize through same route',()=>{
 let g=fix({e3:u('s','r'),e4:u('e','n'),e6:u('e','r')},{s:'cyte09',e:'excalibur',n:'gara',w:'ivara'},'ffa','e');g=play(g,sp('blind','e4','e3')).state;g=walk(g,[m('g14','g13'),m('a7','a8')]);assert.ok(g.effects[g.board.e3.id].blind.e>g.turns.s);refused(g,sp('neutralize','e3','e6'));const out=play(g,sp('seek','e3','e6'));assert.ok(rows(out.state,'e6','cyteMark').length);
});
test('source token capture consumes Ammo and causes incidental gel, documented pilot divergence filters token reward',()=>{
 const g=src('cyte09','loki','7k/8/4p3/8/3R4/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'resupply','d4'));assert.ok(C.playSpell(g,'decoy','d6'));assert.ok(C.playMove(g,'d4','d6'));assert.equal(g.grave.b.length,0);assert.equal(g.fx[g.ids.d6]?.ammoUntil,undefined);assert.ok(g.frozen[g.ids.e6]);
});
import {startFourServer} from '../server/four-server.mjs';import {randomUUID} from 'node:crypto';
test('actual four-seat gate denies Cyte kit and all forged spells with state unchanged, local asset only',async t=>{
 const app=await startFourServer({enableStarters:true,serveGame:true});t.after(()=>app.close());const prod=await startFourServer({enableStarters:true,serveGame:false});t.after(()=>prod.close());
 const asset=await fetch(app.url+'/echiquier/four-kit-cyte09.mjs');assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/javascript/);assert.equal((await fetch(prod.url+'/echiquier/four-kit-cyte09.mjs')).status,404);
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 const host=await send('POST','/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(host.http,201);const players=[host],path='/rooms/'+host.roomCode;for(let i=0;i<3;i++)players.push(await send('POST',path+'/join',{}));let state=players.at(-1).state;
 const cmd=(p,type,extra)=>send('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);
 for(const p of players){assert.equal((await cmd(p,'SET_KIT',{kit:'cyte09'})).http,422);state=await cmd(p,'SET_KIT',{kit:'mag'});assert.equal(state.http,200);}
 for(const p of players){state=await cmd(p,'SET_READY',{ready:true});assert.equal(state.http,200);}
 const actor=players.find(p=>p.seat===state.turn),seq=state.seq;
 for(const intent of [sp('seek','e3','e6'),sp('resupply','e3'),sp('neutralize','e3','e6'),{...m('e2','e4'),piercing:true},{...m('e2','e4'),ammo:true}]){const r=await cmd(actor,'SUBMIT_ACTION',{intent,expectedSeq:seq});assert.equal(r.http,400);assert.equal(r.error,'BAD_COMMAND');}
 const got=await send('GET',path,null,actor.seatToken);assert.equal(got.seq,seq);assert.deepEqual(got.game,state.game);
});
