import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const src=(w,b,fen)=>C.newGame(w,b,fen,{rapid:true});
const u=(seat,type,moved=true)=>({seat,type,moved});const K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,mode='ffa',turn='s',topology='cross')=>E.createFourPosition({board:{...K,...extra},kits,mode,turn,topology,experimentalKits:true,rapid:true});
const sp=(spellId,from,to=from,target)=>({kind:'spell',spellId,from,to,...(target?{target}:{})}),m=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.equal(out.ok,true,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){assert.equal(has(g,a),false);const before=JSON.stringify(g);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const can=(g,from,to)=>C.normalMoves(g,from).some(x=>x.to===to);
test('1v1 Chakra same landing from two explicit targets; Banshee tax distinguishes actual chosen target',()=>{
 let g=src('nezha','banshee','4k3/8/3n1b2/8/3R4/8/8/7K w - - 0 1');
 assert.ok(C.spellActions(g,'chakram','chakra:d4:d6').some(a=>a.to==='e6'));assert.ok(C.spellActions(g,'chakram','chakra:d4:f6').some(a=>a.to==='e6'));
 assert.ok(C.playSpell(g,'chakram','chakra:d4:d6','e6'));assert.ok(g.fx[g.ids.d6].silence);assert.equal(g.fx[g.ids.f6]?.silence,undefined);const cd=g.slots.w.chakram.readyAt;
 g=src('nezha','banshee','4k3/8/3n1b2/8/3R4/8/8/7K w - - 0 1');assert.ok(C.playSpell(g,'chakram','chakra:d4:f6','e6'));assert.ok(g.fx[g.ids.f6].silence);assert.equal(g.fx[g.ids.d6]?.silence,undefined);assert.equal(g.slots.w.chakram.readyAt,cd+1);
});
test('1v1 Fire Walker expiry restores royal line; four-camp explicit safety convention differs',()=>{
 const g=src('nezha','volt','4k3/8/8/4r3/8/4R3/8/4K3 w - - 0 1');assert.ok(C.playSpell(g,'firewalker','e3','c3'));assert.ok(g.terrain.e3);assert.ok(g.terrain.d3);assert.equal(C.isCheck(g,'w'),false);assert.ok(C.playMove(g,'e8','f8'));assert.equal(g.terrain.e3,undefined);assert.equal(g.terrain.d3,undefined);assert.equal(C.isCheck(g,'w'),true);
});
test('four-seat real flame expiry defers a previously safe third royal, then clears after king relocation',()=>{
 let g=fix({g12:u('s','r'),g10:u('e','r')},{s:'nezha'},'teams');assert.equal(E.fourIsCheck(g,'n'),false);g=play(g,sp('firewalker','g12','e12')).state;assert.ok(g.fires.g12&&g.fires.f12);assert.equal(E.fourIsCheck(g,'n'),false);
 g=walk(g,[m('n8','n9'),m('g14','g13')]);let out=play(g,m('a7','a6'));g=out.state;assert.ok(g.fires.g12);assert.equal(g.fires.f12,undefined);assert.ok(out.events.some(e=>e.kind==='fire-expiry-deferred'&&e.square==='g12'));assert.equal(E.fourIsCheck(g,'n'),false);
 g=walk(g,[m('h1','h2'),m('n9','n8'),m('g13','h13'),m('a6','a7')]);assert.equal(g.fires.g12,undefined);
});
test('four-seat actual Halo plus initial double step creates fire, immune hostile EP bounces rather than captures',()=>{
 let g=fix({e2:u('s','p',false),f4:u('e','p')},{s:'nezha',e:'nezha',n:'harrow',w:'ivara'});
 g=play(g,sp('halo','e2')).state;g=walk(g,[m('n8','n9'),m('g14','g13'),m('a7','a6')]);g=play(g,m('e2','e4')).state;
 const id=g.board.e4.id;assert.ok(g.fires.e3);assert.ok(rows(g,'e4','halo').length);const out=play(g,{...m('f4','e3'),enPassant:id});assert.equal(out.state.board.e4.id,id);assert.equal(out.state.board.f4.seat,'e');assert.equal(out.state.ep.s,undefined);assert.equal(rows(out.state,'e4','halo').length,0);assert.ok(rows(out.state,'f4','immobile').length);assert.ok(out.events.some(e=>e.effect==='haloConsumed'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));
});
test('1v1 Banshee real force into victim-owned fire, not actor immunity; Halo remote capture distinct from conventional rebound',()=>{
 let g=src('nezha','banshee','7k/4n3/8/8/4R3/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'firewalker','e4','e6'));assert.ok(g.terrain.e5);assert.ok(C.playSpell(g,'sonicboom','e7','e6'));assert.equal(g.chess.get('e5').color,'w');
 g=src('nezha','excalibur','7k/8/4r3/8/4N3/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'halo','e4'));assert.ok(C.playSpell(g,'blade','e6','e4'));assert.equal(g.chess.get('e4'),undefined);assert.equal(g.frozen[g.ids.e6],undefined);
 g=src('nezha','ivara','7k/8/2b5/8/4N3/8/8/K7 w - - 0 1');assert.ok(C.playSpell(g,'halo','e4'));assert.ok(C.playSpell(g,'artemis','c6','e4'));assert.equal(g.chess.get('e4'),undefined);assert.equal(g.grave.w.length,0);
});
test('four-seat actual fire path force uses victim camp; global mark can target immune occupant but geometrical attack remains blocked',()=>{
 let g=fix({e4:u('s','n'),e7:u('e','n'),e3:u('w','r')},{s:'nezha',e:'banshee',n:'banshee',w:'harrow'});const id=g.board.e4.id;
 g=play(g,sp('firewalker','e4','e6')).state;g=play(g,sp('sonicboom','e7','e6')).state;assert.equal(g.board.e5.id,id);assert.ok(g.fires.e5);g=play(g,sp('sonar','e5')).state;assert.ok(rows(g,'e5','sonar').length);
 refused(g,m('e3','e5'));refused(g,sp('condemn','e3','e5'));
 const noFire=structuredClone(g);noFire.fires={};assert.ok(has(noFire,m('e3','e5')));assert.ok(has(noFire,sp('condemn','e3','e5')));
});
test('1v1 Halo + real EP by immune Nezha stops capture, clears EP and freezes attacker',()=>{
 let g=src('nezha','nezha','7k/8/8/8/3p4/8/4P3/K7 w - - 0 1');assert.ok(C.playSpell(g,'halo','e2'));assert.ok(C.playMove(g,'h8','h7'));assert.ok(C.playMove(g,'e2','e4'));assert.ok(g.terrain.e3);assert.ok(can(g,'d4','e3'));assert.ok(C.playMove(g,'d4','e3'));assert.equal(g.chess.get('e4').color,'w');assert.equal(g.chess.get('d4').color,'b');assert.equal(g.chess.fen().split(' ')[3],'-');assert.ok(g.frozen[g.ids.d4]);
});
test('actual static relay reservation suppresses initial double-step ignition without suppressing legal EP; Fire Walker source reserved',()=>{
 let g=fix({e2:u('s','p',false),f4:u('e','p')},{s:'nezha',e:'nyx'},'ffa','s','archipelago');g=play(g,m('e2','e4')).state;
 assert.equal(g.fires.e3,undefined);const id=g.board.e4.id;assert.equal(g.ep.s.passed,'e3');assert.ok(has(g,{...m('f4','e3'),enPassant:id}));
 g=fix({e3:u('s','n')},{s:'nezha'},'ffa','s','archipelago');refused(g,sp('firewalker','e3','e5'));assert.ok(has(g,m('e3','f5')));
});
test('actual dynamic zipline reserved anchor can be occupied but cannot be ignited as departure or crossing',()=>{
 let g=fix({e3:u('s','r')},{s:'nezha',e:'ivara'},'ffa','e');g=play(g,sp('zipline','e4','e7')).state;
 g=walk(g,[m('g14','g13'),m('a7','a6'),m('e3','e4'),m('n8','n9'),m('g13','g14'),m('a6','a7')]);
 assert.equal(g.turn,'s');assert.ok(g.ziplinePairs.some(p=>[p.a,p.b].includes('e4')));refused(g,sp('firewalker','e4','f4'));refused(g,sp('firewalker','e4','g4'));
 g=fix({f5:u('s','n')},{s:'nezha',e:'ivara'},'ffa','e');g=play(g,sp('zipline','e5','e8')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);assert.equal(g.turn,'s');refused(g,sp('firewalker','f5','d5'));
});
test('four-seat nonimmune victim cannot be forced into actual flame by Banshee although same destination open if flame is removed',()=>{
 let g=fix({e4:u('s','n'),e7:u('e','n'),f5:u('w','n'),g5:u('n','n')},{s:'nezha',e:'mag',n:'banshee',w:'harrow'});g=play(g,sp('firewalker','e4','e6')).state;g=play(g,m('n8','m8')).state;
 // N pushes W f5 leftwards into e5; destination is empty flame.
 assert.ok(g.fires.e5);refused(g,sp('sonicboom','g5','f5'));const control=structuredClone(g);control.fires={};const out=play(control,sp('sonicboom','g5','f5'));assert.equal(out.state.board.e5.seat,'w');
});
test('actual Banshee Sonar marked before Halo enables true promotion, no bounce or immobilize',()=>{
 let g=fix({k5:u('s','n'),j4:u('w','p')},{s:'nezha',e:'nyx',n:'harrow',w:'banshee'},'ffa','w');g=play(g,sp('sonar','k5')).state;g=play(g,sp('halo','k5')).state;g=walk(g,[m('n8','n9'),m('g14','g13')]);
 assert.ok(rows(g,'k5','halo').length&&rows(g,'k5','sonar').length);const control=structuredClone(g);control.statusBook[control.board.k5.id]=control.statusBook[control.board.k5.id].filter(r=>r.kind!=='sonar');refused(control,m('j4','k5','q'));assert.ok(has(control,m('j4','k5')));
 const out=play(g,m('j4','k5','q'));assert.equal(out.state.board.k5.type,'q');assert.equal(rows(out.state,'k5','immobile').length,0);assert.ok(out.events.some(e=>e.kind==='capture'));assert.ok(out.events.some(e=>e.kind==='refund'&&e.effect==='sonar'));assert.ok(!out.events.some(e=>e.effect==='haloConsumed'));
});
test('actual third-party Ivara Sleep freezes Halo target; Harrow rebound gives neither capture nor Surbouclier',()=>{
 let g=fix({e4:u('s','n'),g6:u('n','b'),e5:u('w','r')},{s:'nezha',e:'mag',n:'ivara',w:'harrow'});g=play(g,sp('halo','e4')).state;g=play(g,m('n8','n9')).state;g=play(g,sp('sleep','g6','e4')).state;
 assert.ok(g.effects[g.board.e4.id].blind.n===g.turns.s+1);const out=play(g,m('e5','e4'));assert.ok(out.events.some(e=>e.effect==='haloConsumed'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));assert.equal(rows(out.state,'e5','typedGuard').length,0);assert.ok(rows(out.state,'e5','immobile').length);
});
test('actual hostile Loki token is neither Chakram target nor ray-through target; normal capture is token-captured only',()=>{
 let g=fix({e4:u('s','r'),e6:u('w','n')},{s:'nezha',w:'loki'},'ffa','w');g=play(g,sp('decoy','e5')).state;
 refused(g,sp('chakram','e4','f5','e5'));refused(g,sp('chakram','e4','f6','e6'));const out=play(g,m('e4','e5'));assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));
});
import {startFourServer} from '../server/four-server.mjs';import {randomUUID} from 'node:crypto';
test('real network all four seats refuse Nezha and triple target intents, dev asset only',async t=>{
 const app=await startFourServer({enableStarters:true,serveGame:true});t.after(()=>app.close());const prod=await startFourServer({enableStarters:true,serveGame:false});t.after(()=>prod.close());
 const asset=await fetch(app.url+'/echiquier/four-kit-nezha.mjs');assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/javascript/);assert.equal((await fetch(prod.url+'/echiquier/four-kit-nezha.mjs')).status,404);
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 const host=await send('POST','/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(host.http,201);const players=[host],path='/rooms/'+host.roomCode;for(let i=0;i<3;i++)players.push(await send('POST',path+'/join',{}));let state=players.at(-1).state;
 const cmd=(p,type,extra)=>send('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);
 for(const p of players){assert.equal((await cmd(p,'SET_KIT',{kit:'nezha'})).http,422);state=await cmd(p,'SET_KIT',{kit:'mag'});assert.equal(state.http,200);}
 for(const p of players){state=await cmd(p,'SET_READY',{ready:true});assert.equal(state.http,200);}
 const actor=players.find(p=>p.seat===state.turn),seq=state.seq;
 for(const intent of [sp('chakram','e4','f6','e6'),sp('halo','d2'),sp('firewalker','d2','d4'),{...m('e2','e4'),target:'e6'}]){const r=await cmd(actor,'SUBMIT_ACTION',{intent,expectedSeq:seq});assert.equal(r.http,400);assert.equal(r.error,'BAD_COMMAND');}
 const got=await send('GET',path,null,actor.seatToken);assert.equal(got.seq,seq);assert.deepEqual(got.game,state.game);
});
test('real Harrow Pacte capture drawback cannot spend a Nezha Halo as false capture attempt',()=>{
 let g=fix({e4:u('s','n'),e5:u('e','r')},{s:'nezha',e:'harrow',n:'ivara',w:'nyx'},'ffa','e');g=play(g,sp('pact','e5')).state;g=walk(g,[m('g14','g13'),m('a7','a6')]);g=play(g,sp('halo','e4')).state;
 assert.equal(g.turn,'e');assert.ok(rows(g,'e4','halo').length);assert.ok(rows(g,'e5','noCapture').length);assert.equal(rows(g,'e5','absoluteGuard').length,0);refused(g,m('e5','e4'));
 assert.ok(rows(g,'e4','halo').length);const legal=structuredClone(g);legal.statusBook[legal.board.e5.id]=legal.statusBook[legal.board.e5.id].filter(r=>r.kind!=='noCapture');assert.ok(play(legal,m('e5','e4')).events.some(e=>e.effect==='haloConsumed'));
});
