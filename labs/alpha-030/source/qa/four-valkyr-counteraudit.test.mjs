import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {createFourPosition,applyFourAction,fourLegalActions,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {statusAt,putStatus} from '../public/echiquier/four-status.mjs';
const src=(w,b,fen)=>E.newGame(w,b,fen,{rapid:true});
const u=(seat,type)=>({seat,type});
const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,mode='ffa',turn='s')=>createFourPosition({board:{...K,...extra},kits,mode,turn,topology:'cross',experimentalKits:true,rapid:true});
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),m=(from,to)=>({kind:'move',from,to});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(x)===JSON.stringify(a));
function play(g,a){const before=JSON.stringify(g),out=applyFourAction(g,a);assert.equal(out.ok,true,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const can=(g,from,to)=>E.normalMoves(g,from).some(x=>x.to===to);
test('1v1 Hysteria forbids Lame and normal capture, but Artemis destroys; Nyx strip and Sonar bypass differ',()=>{
 let g=src('valkyr','excalibur','4k3/8/4r3/8/3N4/8/8/4K3 w - - 0 1');assert.ok(E.playSpell(g,'hysteria','d4','e4'));assert.equal(can(g,'e6','e4'),false);assert.equal(E.playSpell(g,'blade','e6','e4'),false);
 g=src('valkyr','ivara','4k3/8/2b5/8/3N4/8/8/4K3 w - - 0 1');assert.ok(E.playSpell(g,'hysteria','d4','e4'));assert.ok(E.playSpell(g,'artemis','c6','e4'));assert.equal(g.chess.get('e4'),undefined);assert.equal(g.grave.w.length,0);
 g=src('valkyr','nyx','4k3/8/4r3/8/3N4/8/8/4K3 w - - 0 1');assert.ok(E.playSpell(g,'hysteria','d4','e4'));assert.ok(E.playSpell(g,'bolts','e4','e4'));assert.equal(g.fx[g.ids.e4]?.defy,undefined);
 g=src('valkyr','banshee','4k3/8/4r3/8/3N4/8/8/4K3 w - - 0 1');assert.ok(E.playSpell(g,'hysteria','d4','e4'));assert.ok(E.playSpell(g,'sonar','e4','e4'));assert.ok(E.playMove(g,'e1','f1'));assert.ok(can(g,'e6','e4'));assert.ok(E.playMove(g,'e6','e4'));
});
test('1v1 Hysteria protection is not a force immunity; Rhino pushes protected real unit retaining identity/effect',()=>{
 let g=src('valkyr','rhino','4k3/8/4n3/8/3N4/8/8/4K3 w - - 0 1');const id=g.ids.d4;assert.ok(E.playSpell(g,'hysteria','d4','e4'));assert.ok(E.playSpell(g,'rhinocharge','e6','e4'));assert.equal(g.ids.e3,id);assert.ok(g.fx[id].defy>g.ply);
});
test('four-seat Hysteria protection follows identity through Rhino displacement; capture and Nyx subsequently obey guard',()=>{
 let g=fix({f5:u('s','n'),g7:u('e','n'),g3:u('w','r'),e4:u('n','r')},{s:'valkyr',e:'rhino',n:'nyx'});
 const id=g.board.f5.id;g=play(g,sp('hysteria','f5','g5')).state;g=play(g,sp('rhinocharge','g7','g5')).state;
 assert.equal(g.board.g4.id,id);assert.ok(rows(g,'g4','invulnerable').length);const noPurge=structuredClone(g);assert.ok(has(g,sp('bolts','g4')));g=play(g,sp('bolts','g4')).state;assert.equal(rows(g,'g4','invulnerable').length,0);assert.ok(has(g,m('g3','g4')));
 // At actual W turn, guard still live in counterfactual despite force relocation.
 noPurge.turn='w';refused(noPurge,m('g3','g4'));
});
test('four-seat Warcry cannot target allied/royal pieces even while hostile knight is capped; caps expire independently',()=>{
 let g=fix({h4:u('s','r'),g4:u('e','n'),h5:u('n','n'),i4:u('w','r')},{s:'valkyr'},'teams');g=play(g,sp('warcry','h4')).state;
 assert.ok(rows(g,'g4','warcryCap').length);assert.equal(rows(g,'h5','warcryCap').length,0);assert.ok(rows(g,'i4','warcryCap').length);
 refused(g,m('g4','e5'));g=play(g,m('n8','m8')).state;assert.equal(rows(g,'g4','warcryCap').length,0);assert.ok(rows(g,'i4','warcryCap').length);
 g=play(g,m('g14','g13')).state;refused(g,m('i4','i7'));g=play(g,m('a7','b7')).state;assert.equal(rows(g,'i4','warcryCap').length,0);
});
test('1v1 Fury deletes incoming immobilization and Chaos capture ban before expiration; adjacent unprotected pawn still silenced',()=>{
 let g=src('valkyr','excalibur','4k3/8/8/5pr1/3N4/8/8/4K3 w - - 0 1');assert.ok(E.playMove(g,'d4','f5'));assert.equal(g.fx[g.ids.f5].furyUntil,2);assert.ok(E.playSpell(g,'blind','g5','f5'));assert.equal(g.frozen[g.ids.f5],undefined);assert.ok(E.normalMoves(g,'f5').length);
 g=src('valkyr','nyx','4k3/8/8/5pn1/3N1P2/8/8/4K3 w - - 0 1');assert.ok(E.playMove(g,'d4','f5'));assert.ok(E.playSpell(g,'chaos','global','global'));assert.equal(g.fx[g.ids.f5].silence,undefined);assert.ok(g.fx[g.ids.f4].silence>g.turns.w);
});
test('1v1 Warcry removes Knight check, restores attack map after victim turn; no suppression of king',()=>{
 const g=src('valkyr','volt','4k3/8/8/2n5/2R1K3/8/8/8 w - - 0 1');assert.equal(E.isCheck(g,'w'),true);assert.ok(E.playSpell(g,'warcry','c4','c4'));assert.equal(E.isCheck(g,'w'),false);assert.ok(!E.normalMoves(g,'c5').length);assert.ok(E.playMove(g,'e8','f8'));assert.equal(E.isCheck(g,'w'),true);
});
test('four-seat Fury protects through last hostile turn, not only next; Nyx noCapture affects adjacent ordinary pawn',()=>{
 let g=fix({f5:u('s','n'),h6:u('w','p'),h7:u('s','p')},{s:'valkyr',w:'nyx'});
 g=play(g,m('f5','h6')).state;assert.ok(rows(g,'h6','fury').length);g=play(g,m('n8','m8')).state;g=play(g,m('g14','g13')).state;assert.ok(rows(g,'h6','fury').length);
 const out=play(g,sp('chaos','a7'));assert.equal(out.state.turn,'s');assert.equal(rows(out.state,'h6','fury').length,0);assert.equal(rows(out.state,'h6','noCapture').length,0);assert.ok(rows(out.state,'h7','noCapture').length);assert.ok(!out.events.some(e=>e.effect==='noCapture'&&e.pieceId===g.board.h6.id));
});
test('four-seat Fury still cannot initiate prohibited capture before earning it; direct mark on ordinary bishop is not immunity',()=>{
 let g=fix({f5:u('s','b'),h7:u('e','p')},{s:'valkyr',e:'nyx'});const id=g.board.f5.id;
 g.statusBook=putStatus(g.statusBook,g,{pieceId:id,source:'e',kind:'noCapture',clock:'victim-end',duration:1,value:true});refused(g,m('f5','h7'));
 const control=structuredClone(g);delete control.statusBook[id];const out=play(control,m('f5','h7'));assert.ok(rows(out.state,'h7','fury').length);
});
test('four-seat Sonar bypasses Hysteria but not third-party Nyx capture prohibition on attacker',()=>{
 let g=fix({f5:u('s','n'),g7:u('e','r'),g8:u('e','p')},{s:'valkyr',e:'banshee',n:'nyx'});
 g=play(g,sp('hysteria','f5','g5')).state;g=play(g,sp('sonar','g5')).state;g=play(g,sp('chaos','g14')).state;g=play(g,m('a7','a6')).state;g=play(g,m('h1','h2')).state;
 assert.equal(g.turn,'e');assert.ok(rows(g,'g5','invulnerable').length);assert.ok(rows(g,'g5','sonar').length);assert.ok(rows(g,'g7','noCapture').length);refused(g,m('g7','g5'));
 const control=structuredClone(g);delete control.statusBook[g.board.g7.id];const out=play(control,m('g7','g5'));assert.equal(out.state.board.g5.seat,'e');assert.ok(out.events.some(e=>e.kind==='refund'&&e.effect==='sonar'));
});
import {startFourServer} from '../server/four-server.mjs';import {randomUUID} from 'node:crypto';
test('closed actual network gate: all four seats cannot select Valkyr and forged spell intents fail; dev asset only',async t=>{
 const app=await startFourServer({enableStarters:true,serveGame:true});t.after(()=>app.close());
 const prod=await startFourServer({enableStarters:true,serveGame:false});t.after(()=>prod.close());
 const asset=await fetch(app.url+'/echiquier/four-kit-valkyr.mjs');assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/javascript/);assert.equal((await fetch(prod.url+'/echiquier/four-kit-valkyr.mjs')).status,404);
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 const host=await send('POST','/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(host.http,201);const players=[host],path='/rooms/'+host.roomCode;for(let i=0;i<3;i++)players.push(await send('POST',path+'/join',{}));let state=players.at(-1).state;
 const cmd=(p,type,extra)=>send('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);
 for(const p of players){assert.equal((await cmd(p,'SET_KIT',{kit:'valkyr'})).http,422);state=await cmd(p,'SET_KIT',{kit:'mag'});assert.equal(state.http,200);}
 for(const p of players){state=await cmd(p,'SET_READY',{ready:true});assert.equal(state.http,200);}
 const actor=players.find(p=>p.seat===state.turn),seq=state.seq;
 for(const intent of [sp('ripline','d1','d3'),sp('warcry','d2'),sp('hysteria','d2','d3')]){const r=await cmd(actor,'SUBMIT_ACTION',{intent,expectedSeq:seq});assert.equal(r.http,400);assert.equal(r.error,'BAD_COMMAND');}
 const got=await send('GET',path,null,actor.seatToken);assert.equal(got.seq,seq);assert.deepEqual(got.game,state.game);
});
test('Warcry restricts ordinary knight geometry and attack map without turning into blanket spell/force lock, source and 4c',()=>{
 let source=src('valkyr','valkyr','4k3/8/8/2n5/2R1K3/8/8/8 w - - 0 1');assert.ok(E.playSpell(source,'warcry','c4','c4'));assert.ok(!E.normalMoves(source,'c5').length);assert.ok(E.playSpell(source,'hysteria','c5','d5'));
 let g=fix({h4:u('s','n'),g4:u('e','n')},{s:'valkyr',e:'valkyr'});g=play(g,sp('warcry','h4')).state;refused(g,m('g4','e5'));const out=play(g,sp('hysteria','g4','f4'));assert.ok(rows(out.state,'f4','invulnerable').length);assert.equal(rows(out.state,'f4','warcryCap').length,0);
 g=fix({h4:u('s','n'),i4:u('w','n'),g4:u('e','b')},{s:'valkyr',e:'banshee'});g=play(g,sp('warcry','h4')).state;g=play(g,sp('sonicboom','g4','h4')).state;
 assert.equal(g.board.j4.seat,'w');assert.ok(rows(g,'j4','warcryCap').length);assert.equal(g.board.i4.seat,'s');
});
test('1v1 noncapture replacement and decoy capture never grant Fury; real bishop capture does',()=>{
 let g=src('valkyr','rhino','4k3/8/8/5p2/3N4/8/8/4K3 b - - 0 1');assert.ok(E.playSpell(g,'ironskin','f5','f5'));assert.ok(E.playMove(g,'d4','f5'));assert.equal(g.chess.get('d4').type,'n');assert.equal(g.fx[g.ids.d4]?.furyUntil,undefined);
 g=src('valkyr','loki','4k3/8/8/8/3N4/8/8/4K3 b - - 0 1');assert.ok(E.playSpell(g,'decoy','f5','f5'));assert.ok(E.playMove(g,'d4','f5'));assert.equal(g.fx[g.ids.f5]?.furyUntil,undefined);
 g=src('valkyr','mag','4k3/8/5p2/8/3B4/8/8/4K3 w - - 0 1');assert.ok(E.playMove(g,'d4','f6'));assert.equal(g.fx[g.ids.f6]?.furyUntil,2);
});
