import {test} from 'node:test';import assert from 'node:assert/strict';
import {createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,fourIsCheck,applyFourAction,forfeitFourSeat,FOUR_SEATS,FOUR_TOPOLOGIES} from '../public/echiquier/four-engine.mjs';
import {putStatus,statusAt,statusKey,rangeFor} from '../public/echiquier/four-status.mjs';
import {startFourServer} from '../server/four-server.mjs';import {randomUUID} from 'node:crypto';
const unit=(seat,type)=>({seat,type});const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const m=(from,to)=>({kind:'move',from,to}),sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
const fixture=(extra={},opts={})=>createFourPosition({board:{...K,...extra},topology:'cross',experimentalKits:true,kits:{s:'nyx'},rapid:true,...opts});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(a)===JSON.stringify(x));
function play(g,a){const before=JSON.stringify(g),o=applyFourAction(g,a);assert.ok(o.ok,JSON.stringify({turn:g.turn,a,code:o.code}));assert.equal(JSON.stringify(g),before);return o.state;}
function refused(g,a){const old=JSON.stringify(g);assert.equal(has(g,a),false);assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),old);}
const rows=(g,s,kind)=>statusAt(g.statusBook,g,g.board[s].id,kind);
const grant=(g,s,source,kind,value,duration=1,clock='victim-end')=>{g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[s].id,source,kind,value,duration,clock});};

test('two actual Nyx controls on one pawn: ID follows both moves, sources survive independently on one victim clock',()=>{
 let g=fixture({f8:unit('n','p'),e5:unit('e','n'),g5:unit('s','n')},{kits:{s:'nyx',e:'nyx'}});const id=g.board.f8.id;
 g=play(g,sp('mindcontrol','f8','f7'));g=play(g,sp('mindcontrol','f7','f6'));
 assert.equal(g.turn,'n');assert.equal(g.board.f6.id,id);assert.deepEqual(rows(g,'f6','noCapture').map(x=>[x.source,x.until]),[['s',1],['e',1]]);
 assert.ok(!has(g,m('f6','e5'))&&!has(g,m('f6','g5')));
 const dropped=forfeitFourSeat(g,'s');assert.ok(dropped.ok);g=dropped.state;assert.equal(g.turn,'n');assert.equal(g.board.g5.seat,null);assert.deepEqual(rows(g,'f6','noCapture').map(x=>x.source),['e']);assert.ok(!has(g,m('f6','e5'))&&!has(g,m('f6','g5')));
 g=play(g,m('g14','g13'));assert.equal(rows(g,'f6','noCapture').length,0);
});
test('two actual Bolts reduce max slider by one rather than stacking; strip preserves unrelated statuses; victim end restores ray',()=>{
 let g=fixture({a8:unit('w','r'),a5:unit('s','p'),c9:unit('e','p')},{kits:{s:'nyx',e:'nyx'}});const id=g.board.a8.id;
 grant(g,'a8','w','guard',['p','r']);grant(g,'a8','w','forceImmune',true,3);grant(g,'a8','n','noCapture',true,3);g.effects[id]={parade:{s:1,e:1,n:1}};
 assert.equal(fourIsCheck(g,'e'),true);g=play(g,sp('bolts','a8'));assert.equal(fourIsCheck(g,'e'),false);assert.equal(rows(g,'a8','guard').length,0);assert.equal(rows(g,'a8','forceImmune').length,1);assert.equal(rows(g,'a8','noCapture').length,1);assert.equal(g.effects[id],undefined);
 g=play(g,sp('bolts','a8'));assert.equal(rows(g,'a8','rangeReduction').length,2);assert.equal(rangeFor(g.statusBook,g,id,13),12);
 g=play(g,m('g14','g13'));assert.equal(g.turn,'w');assert.equal(fourIsCheck(g,'e'),false);assert.ok(has(g,m('a8','m8')));
 g=play(g,m('a7','b7'));assert.equal(rows(g,'a8','rangeReduction').length,0);assert.equal(rows(g,'a8','noCapture').length,1);assert.equal(fourIsCheck(g,'e'),true,'range restoration on the actual victim boundary');
});
test('Bolts can parry a 13-square ray, Chaos cannot remove geometric check or target partner',()=>{
 // W rook a8 reaches S king n8; S pawn a5 is the Bolts anchor.
 const h=fixture({h1:undefined,n8:unit('s','k'),n6:unit('e','k'),a8:unit('w','r'),a5:unit('s','p'),a9:unit('w','p')},{board:{n8:unit('s','k'),n6:unit('e','k'),g14:unit('n','k'),a7:unit('w','k'),a8:unit('w','r'),a5:unit('s','p'),a9:unit('w','p')}});
 assert.equal(fourIsCheck(h,'s'),true);refused(h,sp('chaos','n8'));assert.ok(has(h,sp('bolts','a8')));const out=play(h,sp('bolts','a8'));assert.equal(fourIsCheck(out,'s'),false);
 const ally=fixture({e6:unit('n','n'),f6:unit('n','p'),d5:unit('s','r')},{mode:'teams'});refused(ally,sp('chaos','h1'));refused(ally,sp('bolts','e6'));
});
test('Bolts needs one physical common anchor, no cross-island range or portal traversal; future force immunity only blocks force',()=>{
 const islands=fixture({b2:unit('e','n'),d3:unit('s','r')},{topology:'archipelago'});refused(islands,sp('bolts','b2'));
 const pair=fixture({e8:unit('e','n'),j8:unit('w','n'),d8:unit('s','r'),k8:unit('s','r')});assert.ok(has(pair,sp('bolts','e8')));assert.ok(has(pair,sp('bolts','j8')));refused(pair,sp('bolts','e8','j8'));
 const immunity=fixture({f6:unit('e','p'),g6:unit('e','n'),d6:unit('s','r')});grant(immunity,'f6','e','forceImmune',true,4);refused(immunity,sp('mindcontrol','f6','e6'));assert.ok(has(immunity,sp('bolts','f6')));assert.ok(has(immunity,sp('chaos','h1')));
});
test('Nyx spells cannot be forged via stock server even with starters enabled; exact kit gate remains',async t=>{
 const app=await startFourServer({enableStarters:true});t.after(()=>app.close());
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 assert.equal((await send('POST','/rooms',{mode:'ffa',topology:'cross',ruleset:'experimental'})).http,422);
 assert.equal((await send('POST','/rooms',{mode:'ffa',topology:'cross',ruleset:'starters',experimentalKits:true})).http,400);
 const host=await send('POST','/rooms',{mode:'ffa',topology:'cross',ruleset:'starters'});assert.equal(host.http,201);
 const players=[host],path='/rooms/'+host.roomCode;for(let i=0;i<3;i++)players.push(await send('POST',path+'/join',{}));let state=players.at(-1).state;
 const cmd=(p,type,extra)=>send('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);
 for(const p of players){assert.equal((await cmd(p,'SET_KIT',{kit:'nyx'})).http,422);state=await cmd(p,'SET_KIT',{kit:'volt'});assert.equal(state.http,200);}
 for(const p of players){state=await cmd(p,'SET_READY',{ready:true});assert.equal(state.http,200);}
 const actor=players.find(p=>p.seat===state.turn),before=state.seq;const denied=await cmd(actor,'SUBMIT_ACTION',{intent:sp('chaos','h1'),expectedSeq:before});assert.equal(denied.http,400);assert.equal(denied.error,'BAD_COMMAND');
 const snapshot=await send('GET',path,null,actor.seatToken);assert.equal(snapshot.seq,before);assert.ok(!Object.hasOwn(snapshot.game,'statusBook'));assert.ok(!JSON.stringify(snapshot).includes('mindcontrol'));
});
