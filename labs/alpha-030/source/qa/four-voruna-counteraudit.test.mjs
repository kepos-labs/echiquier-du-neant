import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../public/echiquier/engine.mjs';
import * as E from '../public/echiquier/four-engine.mjs';
import {statusAt} from '../public/echiquier/four-status.mjs';
const u=(seat,type,moved=true)=>({seat,type,moved}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fix=(extra,kits,turn='s',mode='ffa',topology='cross')=>E.createFourPosition({board:{...K,...extra},kits,turn,mode,topology,experimentalKits:true,rapid:true});
const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from,target)=>({kind:'spell',spellId,from,to,...(target?{target}:{})});
const has=(g,a)=>E.fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x)),rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
function play(g,a){const before=JSON.stringify(g),out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){const before=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(E.applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const walk=(g,actions)=>actions.reduce((s,a)=>play(s,a).state,g);
const source=(w,b,fen)=>C.newGame(w,b,fen,{rapid:true});
test('source actual Halo isolated bypass versus same-color adjacent ally including royal',()=>{
 let g=source('voruna','nezha','7k/8/3n4/8/2N5/8/8/K7 b - - 0 1');
 assert.ok(C.playSpell(g,'halo','d6'));assert.ok(C.playMove(g,'c4','d6'));assert.equal(g.chess.get('d6').color,'w');
 g=source('voruna','nezha','7k/8/3np3/8/2N5/8/8/K7 b - - 0 1');
 assert.ok(C.playSpell(g,'halo','d6'));assert.ok(C.playMove(g,'c4','d6'));assert.equal(g.chess.get('d6').color,'b');assert.equal(g.chess.get('c4').color,'w');
 g=source('voruna','nezha','8/4k3/3n4/8/2N5/8/8/K7 b - - 0 1');
 assert.ok(C.playSpell(g,'halo','d6'));assert.ok(C.playMove(g,'c4','d6'));assert.equal(g.chess.get('d6').color,'b');
});
test('source actual Ulfrun destruction bypasses absolute Pacte; no capture grave and only isolated target grants guard',()=>{
 for(const fen of ['7k/8/3n4/8/2N5/8/8/K7 b - - 0 1','7k/8/3np3/8/2N5/8/8/K7 b - - 0 1']){
  let g=source('voruna','harrow',fen);assert.ok(C.playSpell(g,'pact','d6'));assert.ok(C.playSpell(g,'ulfrun','hunt:c4:d6','d5'));assert.equal(g.chess.get('d6'),undefined);assert.equal(g.chess.get('d5').color,'w');assert.equal(g.grave.b.length,0);assert.equal(!!g.fx[g.ids.d5]?.defy,!fen.includes('np'));
 }
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 const rotate=s=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
 const seat=s=>E.FOUR_SEATS[(E.FOUR_SEATS.indexOf(s)+i)%4];
 const rfix=(extra,kits,turn='e')=>E.createFourPosition({board:Object.fromEntries(Object.entries({...K,...extra}).filter(([,p])=>p).map(([s,p])=>[rotate(s),{...p,seat:seat(p.seat)}])),kits:Object.fromEntries(Object.entries(kits).map(([s,k])=>[seat(s),k])),turn:seat(turn),mode,topology:'cross',experimentalKits:true,rapid:true});
 const cast=(id,a,b=a,t)=>sp(id,rotate(a),rotate(b),t&&rotate(t)),mv=(a,b)=>m(rotate(a),rotate(b));
 test(`actual Halo isolation by victim seat not team, royal neighbor cancels bypass ${mode}/${i}`,()=>{
  for(const [extra,isolated] of [[{g5:u('w','p')},true],[{g5:u('e','p')},false],[{n8:null,g6:u('e','k')},false]]){
   let g=rfix({e3:u('s','n'),f5:u('e','n'),...extra},{s:'voruna',e:'nezha',n:'styanax',w:'chroma'});
   g=play(g,cast('halo','f5')).state;g=walk(g,[mv('g14','g13'),mv('a7','a8')]);
   const out=play(g,mv('e3','f5'));assert.equal(out.state.board[rotate('f5')].seat,seat(isolated?'s':'e'));assert.equal(out.events.some(e=>e.kind==='capture'),isolated);assert.equal(out.events.some(e=>e.effect==='haloConsumed'),!isolated);
  }
 });
}
test('real Ulfrun protected minor destroys without Retenue; protection of isolated hunter survives until exact source boundary',()=>{
 let g=fix({e3:u('s','n'),f5:u('e','n'),f7:u('w','r')},{s:'voruna',e:'baruuk',n:'styanax',w:'chroma'},'e');
 g=play(g,sp('elude','f5')).state;g=walk(g,[m('g14','g13'),m('a7','a8')]);assert.equal(g.restraints.e,3);
 const out=play(g,sp('ulfrun','e3','f4','f5'));g=out.state;assert.equal(g.board.f5,undefined);assert.equal(g.restraints.e,3);assert.ok(rows(g,'f4','invulnerable').length);assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'||e.kind==='resource'));
 g=walk(g,[m('n8','n9'),m('g13','g12')]);refused(g,m('f7','f4'));g=play(g,m('a8','a7')).state;
 g=walk(g,[m('h1','h2'),m('n9','n8'),m('g12','g13'),m('a7','a8')]);assert.equal(rows(g,'f4','invulnerable').length,0);
});
test('real hostile Nyx Chaos and Halo: capture ban beats isolated bypass; destruction remains distinct',()=>{
 let g=fix({e3:u('s','n'),e4:u('s','p'),f5:u('e','n')},{s:'voruna',e:'nezha',n:'nyx',w:'chroma'},'e');
 g=play(g,sp('halo','f5')).state;g=play(g,sp('chaos','g14')).state;g=play(g,m('a7','a8')).state;assert.ok(rows(g,'e3','noCapture').length);refused(g,m('e3','f5'));const out=play(g,sp('ulfrun','e3','f4','f5'));assert.equal(out.state.board.f5,undefined);assert.ok(rows(out.state,'f4','invulnerable').length);
});
test('real glass and fire forbid hunt landing and remove no terrain; targets are explicit and cannot be forged',()=>{
 let g=fix({e3:u('s','n'),f5:u('e','n'),g5:u('n','n')},{s:'voruna',e:'gara',n:'nezha',w:'styanax'},'e');
 g=play(g,sp('vitrify','f4','e5')).state;g=play(g,sp('firewalker','g5','g7')).state;g=play(g,m('a7','a8')).state;
 assert.ok(g.fires.g5);assert.ok(g.glassWalls.some(w=>w.square==='f4'));for(const id of ['raksh','ulfrun']){refused(g,sp(id,'e3','f4','f5'));refused(g,sp(id,'e3','g5','f5'));}
 refused(g,{...sp('ulfrun','e3','e4','f5'),target:'g5'});assert.equal(g.board.f5.seat,'e');
});
test('source real Raksh chooses N before S; four-camp uses caster-local rotation rather than board-global direction',()=>{
 let g=source('volt','voruna','7k/8/8/3P4/3P4/3P4/2n5/K7 b - - 0 1');
 assert.ok(C.playSpell(g,'raksh','hunt:c2:d4','c4'));
 assert.equal(g.chess.get('c4').color,'b');assert.ok(g.fx[g.ids.d4]?.silence);assert.ok(g.fx[g.ids.d5]?.silence);assert.equal(g.fx[g.ids.d3]?.silence,undefined);
 let h=fix({e3:u('s','n'),f5:u('e','p'),f6:u('e','p'),f4:u('e','p')},{s:'voruna',e:'volt',n:'mag',w:'nezha'});
 h=play(h,sp('raksh','e3','e5','f5')).state;assert.ok(rows(h,'f5','noCapture').length&&rows(h,'f6','noCapture').length);assert.equal(rows(h,'f4','noCapture').length,0);
});
import {startFourServer} from '../server/four-server.mjs';
import {randomUUID} from 'node:crypto';
test('four actual seats reject Voruna and forged target fields; local asset is available, production route absent',async t=>{
 const app=await startFourServer({enableStarters:true,serveGame:true});t.after(()=>app.close());
 const prod=await startFourServer({enableStarters:true,serveGame:false});t.after(()=>prod.close());
 const asset=await fetch(app.url+'/echiquier/four-kit-voruna.mjs?v=25.0');assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/javascript/);assert.equal((await fetch(prod.url+'/echiquier/four-kit-voruna.mjs')).status,404);
 assert.deepEqual(Object.keys(E.FOUR_STARTER_KITS),['mag','volt','excalibur']);
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 const host=await send('POST','/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});assert.equal(host.http,201);const players=[host],path='/rooms/'+host.roomCode;for(let i=0;i<3;i++)players.push(await send('POST',path+'/join',{}));let state=players.at(-1).state;
 const cmd=(p,type,extra)=>send('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);
 for(const p of players){assert.equal((await cmd(p,'SET_KIT',{kit:'voruna'})).http,422);state=await cmd(p,'SET_KIT',{kit:'mag'});assert.equal(state.http,200);}
 for(const p of players){state=await cmd(p,'SET_READY',{ready:true});assert.equal(state.http,200);}
 const actor=players.find(p=>p.seat===state.turn),seq=state.seq;
 for(const intent of [sp('dynar','e3','f4'),sp('raksh','e3','f4','f5'),sp('ulfrun','e3','f4','f5'),{...m('e2','e4'),target:'f5'},{...sp('pull','e3','e5'),target:'f5'}]){const r=await cmd(actor,'SUBMIT_ACTION',{intent,expectedSeq:seq});assert.equal(r.http,400);assert.equal(r.error,'BAD_COMMAND');}
 const got=await send('GET',path,null,actor.seatToken);assert.equal(got.seq,seq);assert.deepEqual(got.game,state.game);
});
test('source and four-seat actual Dynar blocks rook capture (not knight) then expires exactly',()=>{
 const sourceGame=source('voruna','volt','7k/8/8/8/5r2/2N5/8/K7 w - - 0 1');assert.ok(C.playSpell(sourceGame,'dynar','c3','d4'));assert.ok(!C.normalMoves(sourceGame,'f4').some(a=>a.to==='d4'));
 let g=fix({e3:u('s','n'),i4:u('e','r'),g6:u('n','n')},{s:'voruna',e:'volt',n:'styanax',w:'nezha'});
 g=play(g,sp('dynar','e3','f4')).state;refused(g,m('i4','f4'));g=play(g,m('n8','n9')).state;assert.ok(has(g,m('g6','f4')));g=walk(g,[m('g14','g13'),m('a7','a8'),m('h1','h2')]);refused(g,m('i4','f4'));
 g=walk(g,[m('n9','n8'),m('g13','g12'),m('a8','a7')]);assert.equal(rows(g,'f4','typedGuard').length,0);g=play(g,m('h2','h1')).state;assert.ok(has(g,m('i4','f4')));
});
