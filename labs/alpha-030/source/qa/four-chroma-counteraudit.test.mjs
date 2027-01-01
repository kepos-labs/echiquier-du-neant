import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const src=(w,b,fen)=>C.newGame(w,b,fen,{rapid:true});
const u=(seat,type,moved=true)=>({seat,type,moved});const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,mode='ffa',turn='s',topology='cross')=>E.createFourPosition({board:{...K,...extra},kits,mode,turn,topology,experimentalKits:true,rapid:true});
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})}),bonus=(from,to)=>({kind:'bonus',bonusId:'thornstep',from,to});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.equal(out.ok,true,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){assert.equal(has(g,a),false);const before=JSON.stringify(g);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind),can=(g,from,to)=>C.normalMoves(g,from).some(x=>x.to===to);
test('1v1 Thorn Step genuine marker, same actor/ply/CD, no repeated bonus, consumption followed by ordinary action',()=>{
 let g=src('chroma','banshee','7k/8/8/3rb3/8/3N4/8/7K w - - 0 1');assert.ok(C.playSpell(g,'thorns','d3','d3'));assert.ok(C.playMove(g,'h8','h7'));const before=g.ply,turns={...g.turns},slots=JSON.stringify(g.slots.w);
 assert.ok(C.playSpell(g,'thornstep','d3','c3'));assert.equal(g.ply,before);assert.deepEqual(g.turns,turns);assert.equal(g.chess.turn(),'w');assert.equal(JSON.stringify(g.slots.w),slots);assert.equal(g.log.at(-1).bonus,true);assert.equal(C.playSpell(g,'thornstep','c3','b3'),false);assert.ok(C.playMove(g,'c3','b5'));assert.equal(g.ply,before+1);
});
test('four-seat actual Thorns + foreign double-step EP, bonus preserves EP, replay reaches exact postconsume state',()=>{
 const initial=fix({e4:u('s','n'),e6:u('w','r'),f6:u('w','b'),m5:u('e','p',false),k4:u('s','p')},{s:'chroma',e:'nyx',n:'gara',w:'banshee'}),start=JSON.stringify(initial);
 const prefix=[sp('thorns','e4'),m('m5','k5'),m('g14','g13'),m('a7','a6')];let g=walk(initial,prefix);assert.equal(g.turn,'s');assert.ok(g.ep.e);const id=g.board.k5.id;const ep={...m('k4','l5'),enPassant:id};assert.ok(has(g,ep));assert.ok(Object.keys(g.seen).some(key=>key.includes('thornReady')));const step=bonus('e4','f4'),before=g.ply,clocks=JSON.stringify(g.turns),slots=JSON.stringify(g.powerSlots),quiet=g.quiet,marker=g.board.e4.id;
 const out=play(g,step);g=out.state;assert.equal(g.turn,'s');assert.equal(g.ply,before);assert.equal(JSON.stringify(g.turns),clocks);assert.equal(JSON.stringify(g.powerSlots),slots);assert.equal(g.quiet,quiet);assert.equal(g.ep.e.pawnId,id);assert.ok(has(g,ep));assert.equal(g.board.f4.id,marker);assert.equal(rows(g,'f4','thornReady').length,0);assert.equal(Object.keys(g.seen).length,1);assert.ok(Object.keys(g.seen).every(key=>!key.includes('thornReady')));assert.ok(rows(g,'f4','typedGuard').length);assert.ok(!out.events.some(e=>e.kind==='pass'||e.kind==='ep-expired'));refused(g,bonus('f4','e4'));
 const captured=play(g,ep);assert.equal(captured.state.board.k5,undefined);assert.equal(captured.state.turn,'e');assert.equal(captured.state.ply,before+1);assert.equal(captured.state.ep.e,undefined);
 const replay=walk(JSON.parse(start),JSON.parse(JSON.stringify([...prefix,step,ep])));assert.deepEqual(replay,captured.state);
});
for(const mode of ['ffa','teams'])test(`real marker cannot expose a previously safe third or allied king in ${mode}`,()=>{
 let g=fix({g12:u('s','n'),g10:u('e','r')},{s:'chroma',e:'nyx',n:'gara',w:'ivara'},mode);assert.equal(E.fourIsCheck(g,'n'),false);g=play(g,sp('thorns','g12')).state;g=walk(g,[m('n8','n9'),m('g14','g13'),m('a7','a6')]);assert.equal(g.turn,'s');assert.ok(rows(g,'g12','thornReady').length);assert.equal(E.fourIsCheck(g,'n'),false);refused(g,bonus('g12','h12'));const out=play(g,bonus('g12','g11'));assert.equal(E.fourIsCheck(out.state,'n'),false);
});
test('four actual seats: a naturally available bonus is sole legal action, consumption forces precisely one real pass',()=>{
 const kits={s:'chroma'};let g=fix({n8:undefined,h3:u('e','k'),g4:u('e','r'),i4:u('e','r'),f4:u('e','r'),f5:u('s','p')},kits,'ffa','s','ring');
 g=play(g,sp('thorns','f5')).state;g=walk(g,[m('f4','f3'),m('g14','g13'),m('a7','a6')]);assert.equal(g.turn,'s');const before=g.ply,turn=g.turns.s,legal=E.fourLegalActions(g);assert.ok(legal.length&&legal.every(x=>x.kind==='bonus'));const out=play(g,bonus('f5','g5'));assert.equal(out.state.turn,'e');assert.equal(out.state.turns.s,turn+1);assert.equal(out.state.ply,before+1);assert.equal(out.events.filter(e=>e.kind==='bonus').length,1);assert.equal(out.events.filter(e=>e.kind==='pass').length,1);
});
test('1v1 Chroma loss resets victim CD without refund/unlock, Valkyr minor Fury does not bypass Chroma slow',()=>{
 let g=src('valkyr','chroma','7k/8/8/5r2/3N4/8/8/K7 w - - 0 1');g.slots.b.spectral.readyAt=8;g.slots.b.effigy.unlockAt=10;g.slots.b.effigy.readyAt=10;const remaining=g.slots.b.spectral.remaining;
 assert.ok(C.playMove(g,'d4','f5'));assert.equal(g.slots.b.spectral.readyAt,0);assert.equal(g.slots.b.spectral.remaining,remaining);assert.equal(g.slots.b.effigy.readyAt,10);assert.ok(g.fx[g.ids.f5].furyUntil>g.ply);assert.equal(g.fx[g.ids.f5].slow,3);
 assert.ok(C.playMove(g,'h8','h7'));assert.equal(C.normalMoves(g,'f5').length,0);
});
test('four-seat actual capture resets only victim Chroma slots, Fury does not cancel slow; exact two next personal turns',()=>{
 let g=fix({f5:u('s','n'),h6:u('e','r')},{s:'valkyr',e:'chroma',n:'chroma',w:'banshee'});g.powerSlots.e.spectral.readyAt=8;g.powerSlots.e.effigy.unlockAt=10;g.powerSlots.e.effigy.readyAt=10;g.powerSlots.n.spectral.readyAt=9;const other=structuredClone(g.powerSlots.n),remaining=g.powerSlots.e.spectral.remaining;
 const out=play(g,m('f5','h6'));g=out.state;assert.equal(g.powerSlots.e.spectral.readyAt,0);assert.equal(g.powerSlots.e.spectral.remaining,remaining);assert.equal(g.powerSlots.e.effigy.readyAt,10);assert.deepEqual(g.powerSlots.n,other);assert.equal(out.events.filter(e=>e.effect==='chromaReset').length,1);assert.equal(out.events.find(e=>e.effect==='chromaReset').seat,'e');assert.ok(rows(g,'h6','fury').length&&rows(g,'h6','chromaSlow').length);
 g=walk(g,[m('n8','n9'),m('g14','g13'),m('a7','a6')]);assert.equal(g.turn,'s');assert.equal(rows(g,'h6','fury').length,0);assert.ok(rows(g,'h6','chromaSlow').length);assert.ok(!E.fourLegalActions(g).some(a=>a.kind==='move'&&a.from==='h6'));
 g=walk(g,[m('h1','h2'),m('n9','n8'),m('g13','g14'),m('a6','a7')]);assert.ok(rows(g,'h6','chromaSlow').length);assert.ok(!E.fourLegalActions(g).some(a=>a.kind==='move'&&a.from==='h6'));
 g=walk(g,[m('h2','h1'),m('n8','n9'),m('g14','g13'),m('a7','a6')]);assert.equal(rows(g,'h6','chromaSlow').length,0);assert.ok(E.fourLegalActions(g).some(a=>a.kind==='move'&&a.from==='h6'));
});
test('actual Effigy bypass own King for quiet ray only; no attack extension or capture-through, even under hostile noCapture',()=>{
 let g=fix({h1:undefined,e5:u('s','k'),e4:u('s','r'),e7:u('e','p'),n8:undefined,e8:u('e','k')},{s:'chroma',e:'nyx',n:'gara',w:'ivara'});assert.equal(E.fourIsCheck(g,'e'),false);g=play(g,sp('effigy','e4')).state;assert.ok(rows(g,'e4','effigy').length);assert.equal(E.fourIsCheck(g,'e'),false);
 g=play(g,sp('chaos','e8')).state;assert.ok(rows(g,'e4','noCapture').length);g=walk(g,[m('g14','g13'),m('a7','a6')]);assert.ok(has(g,m('e4','e6')));refused(g,m('e4','e7'));const out=play(g,m('e4','e6'));assert.equal(out.state.board.e5.type,'k');assert.equal(out.state.board.e6.type,'r');
});
test('actual terminal after opposing team forfeit rejects otherwise offered bonus and keeps canonical result',()=>{
 let g=fix({e4:u('s','n'),e6:u('e','r')},{s:'chroma',e:'nyx',n:'gara',w:'ivara'},'teams');g=play(g,sp('thorns','e4')).state;g=walk(g,[m('n8','n9'),m('g14','g13'),m('a7','a6')]);const a=bonus('e4','f4');assert.ok(has(g,a));const out=E.forfeitFourSeat(g,'w');assert.ok(out.ok);assert.ok(out.state.result);assert.equal(E.applyFourAction(out.state,a).code,'TERMINAL');assert.equal(E.fourLegalActions(out.state).length,0);
});
test('real Thorn marker cannot reveal own or targeted opponent royal; unrelated check and own parry remain legal',()=>{
 let g=fix({h3:u('s','n'),h5:u('e','r')},{s:'chroma',e:'nyx',n:'gara',w:'ivara'});g=play(g,sp('thorns','h3')).state;g=walk(g,[m('n8','n9'),m('g14','g13'),m('a7','a6')]);assert.equal(E.fourIsCheck(g,'s'),false);refused(g,bonus('h3','g3'));assert.ok(has(g,bonus('h3','h4')));
 g=fix({n8:undefined,e8:u('e','k'),e4:u('s','r'),e5:u('s','n'),c6:u('w','n')},{s:'chroma',e:'nyx',n:'gara',w:'ivara'});g=play(g,sp('thorns','e5')).state;g=walk(g,[m('e8','e9'),m('g14','g13'),m('a7','a6')]);assert.equal(E.fourIsCheck(g,'e'),false);refused(g,bonus('e5','f5'));assert.ok(has(g,bonus('e5','e6')));
 g=fix({f4:u('s','n'),f6:u('e','r'),e10:u('w','r')},{s:'chroma',e:'nyx',n:'gara',w:'ivara'});g=play(g,sp('thorns','f4')).state;g=walk(g,[m('n8','n9'),m('g14','g13'),m('e10','g10')]);assert.equal(E.fourIsCheck(g,'n'),true);assert.ok(has(g,bonus('f4','e4')));assert.equal(E.fourIsCheck(play(g,bonus('f4','e4')).state,'n'),true);
 g=fix({g3:u('s','n'),g5:u('e','r'),i5:u('w','r')},{s:'chroma',e:'nyx',n:'gara',w:'ivara'});g=play(g,sp('thorns','g3')).state;g=walk(g,[m('n8','n9'),m('g14','h14'),m('i5','h5')]);assert.equal(E.fourIsCheck(g,'s'),true);const out=play(g,bonus('g3','h3'));assert.equal(out.state.turn,'s');assert.equal(E.fourIsCheck(out.state,'s'),false);
});
import {startFourServer} from '../server/four-server.mjs';import {randomUUID} from 'node:crypto';
test('real four-seat arbitre refuses Chroma and forged bonus/bonusId fields, local asset only',async t=>{
 const app=await startFourServer({enableStarters:true,serveGame:true});t.after(()=>app.close());const prod=await startFourServer({enableStarters:true,serveGame:false});t.after(()=>prod.close());
 const asset=await fetch(app.url+'/echiquier/four-kit-chroma.mjs');assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/javascript/);assert.equal((await fetch(prod.url+'/echiquier/four-kit-chroma.mjs')).status,404);
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 const host=await send('POST','/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(host.http,201);const players=[host],path='/rooms/'+host.roomCode;for(let i=0;i<3;i++)players.push(await send('POST',path+'/join',{}));let state=players.at(-1).state;
 const cmd=(p,type,extra)=>send('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);
 for(const p of players){assert.equal((await cmd(p,'SET_KIT',{kit:'chroma'})).http,422);state=await cmd(p,'SET_KIT',{kit:'mag'});assert.equal(state.http,200);}
 for(const p of players){state=await cmd(p,'SET_READY',{ready:true});assert.equal(state.http,200);}
 const actor=players.find(p=>p.seat===state.turn),seq=state.seq;
 for(const intent of [bonus('e4','f4'),sp('thornstep','e4','f4'),sp('thorns','e4'),sp('spectral','e4'),sp('effigy','e4'),{...m('e2','e4'),bonusId:'thornstep'},{...sp('pull','e4','e2'),bonusId:'thornstep'}]){const r=await cmd(actor,'SUBMIT_ACTION',{intent,expectedSeq:seq});assert.equal(r.http,400);assert.equal(r.error,'BAD_COMMAND');}
 const got=await send('GET',path,null,actor.seatToken);assert.equal(got.seq,seq);assert.deepEqual(got.game,state.game);
});
test('documented pilot divergence: source Spectral hits through glass while native four-camp solid terrain stops it',()=>{
 let source=src('chroma','gara','7k/8/3n4/4n3/3R4/8/8/K7 b - - 0 1');assert.ok(C.playSpell(source,'vitrify','d5','e6'));assert.ok(C.playSpell(source,'spectral','d4','d4'));assert.ok(source.fx[source.ids.d6].slow);
 let g=fix({d4:u('s','r'),e5:u('e','n'),d6:u('e','n')},{s:'chroma',e:'gara'},'ffa','e');g=play(g,sp('vitrify','d5','e6')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);refused(g,sp('spectral','d4'));const clear=structuredClone(g);clear.glassWalls=[];assert.ok(has(clear,sp('spectral','d4')));
});
test('1v1 Effigy can cross actual own King but attack map does not expand through it',()=>{
 const g=src('chroma','volt','3k4/8/8/3K4/3R4/8/8/8 w - - 0 1');assert.equal(C.isCheck(g,'b'),false);assert.ok(C.playSpell(g,'effigy','d4','d4'));assert.equal(C.isCheck(g,'b'),false);assert.ok(C.playMove(g,'d8','d7'));assert.ok(can(g,'d4','d6'));
});
