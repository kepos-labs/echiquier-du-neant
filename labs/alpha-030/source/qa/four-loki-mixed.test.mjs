import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_TOPOLOGIES,createFourPosition,newFourGame,fourLegalActions,fourPowerStatus,applyFourAction,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {prepareRosterFormation} from '../public/echiquier/four-formation-board.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
import {startFourServer} from '../server/four-server.mjs';
import {randomUUID} from 'node:crypto';
const u=(seat,type)=>({seat,type}),kings={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const sp=(spellId,from,to=from)=>({kind:'spell',spellId,from,to}),mv=(from,to)=>({kind:'move',from,to});
const fix=(extra,kits,mode='ffa')=>createFourPosition({board:{...kings,...extra},kits,mode,topology:'cross',rapid:true,experimentalKits:true});
const has=(g,a)=>fourLegalActions(g).some(x=>JSON.stringify(x)===JSON.stringify(a));
function play(g,a){const before=JSON.stringify(g),out=applyFourAction(g,a);assert.ok(out.ok,JSON.stringify({turn:g.turn,a,code:out.code}));assert.equal(JSON.stringify(g),before);return out;}
function refused(g,a){assert.equal(has(g,a),false);const before=JSON.stringify(g);assert.equal(applyFourAction(g,a).ok,false);assert.equal(JSON.stringify(g),before);}
const rows=(g,s,kind)=>g.statusBook?.[g.board[s]?.id]?.filter(r=>r.kind===kind)??[];
for(const mode of ['ffa','teams']){
 test(`Rhino cannot charge, stomp or trigger Impact on a Decoy in ${mode}`,()=>{
  let g=fix({f6:u('e','r'),f3:u('e','n'),e5:u('s','p')},{s:'loki',e:'rhino',n:'ivara',w:'trinity'},mode);
  g=play(g,sp('decoy','f5')).state;refused(g,sp('rhinocharge','f3','f5'));
  // Move e5 away in the control so the only hostile within terrain reach is the token.
  const onlyToken=structuredClone(g);delete onlyToken.board.e5;refused(onlyToken,sp('stomp','f6'));
  const out=play(g,mv('f6','f5'));assert.equal(out.state.board.f5.type,'r');assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.effect==='immobile'));assert.equal(rows(out.state,'e5','immobile').length,0);
 });
 test(`Trinity cannot mark Decoy, actual Decoy capture cannot spend a stale mark or refund ${mode}`,()=>{
  let g=fix({f6:u('e','r')},{s:'loki',e:'trinity',n:'rhino',w:'nyx'},mode);g=play(g,sp('decoy','f5')).state;refused(g,sp('vampire','f5'));
  g.powerSlots.e.well.remaining=1;g.powerSlots.e.well.readyAt=5;
  // Adversarial state: deliberately seed a stale mark. Actual legal play cannot mark a token.
  g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board.f5.id,source:'e',kind:'vampire',clock:'source-start',duration:2,value:true});
  const out=play(g,mv('f6','f5'));assert.ok(out.events.some(e=>e.kind==='token-captured'));assert.ok(!out.events.some(e=>e.kind==='capture'||e.kind==='refund'));assert.equal(out.state.powerSlots.e.well.remaining,1);assert.equal(out.state.powerSlots.e.well.readyAt,5);assert.equal(out.state.statusBook[g.board.f5.id],undefined);
 });
}
test('Nyx one pair strips Loki lateral capture guard and Rhino absorb independently, not Decoy or allied status; zipline reservation survives',()=>{
 let g=fix({d5:u('s','n'),f5:u('e','n'),e6:u('w','r')},{s:'loki',e:'rhino',n:'ivara',w:'nyx'});
 g=play(g,sp('decoy','d6')).state;g=play(g,sp('ironskin','f5')).state;g=play(g,sp('zipline','g8','g10')).state;
 const id=g.board.d5.id;refused(g,sp('bolts','d5','d6'));assert.equal(rows(g,'f5','absorb').length,1);const out=play(g,sp('bolts','d5','f5'));
 assert.equal(out.state.lokiStripped[id],'d5');assert.equal(rows(out.state,'f5','absorb').length,0);assert.equal(rows(out.state,'f5','rangeReduction').length,1);assert.equal(rows(out.state,'d5','rangeReduction').length,1);assert.deepEqual(out.state.ziplinePairs,g.ziplinePairs);assert.equal(out.state.board.d6.token,'decoy');
});
test('Native Loki combinations preserve reviewed formation on eight maps and all rotations',()=>{
 for(const ids of [['loki','rhino','trinity','nyx'],['loki','ivara','rhino','trinity']])for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  const kits=Object.fromEntries(FOUR_SEATS.map((c,j)=>[c,ids[(i+j)%4]])),firstSeat=FOUR_SEATS[i];let g=newFourGame({topology,mode,firstSeat,kits,experimentalKits:true});
  assert.deepEqual(g.board,prepareRosterFormation(kits,topology).board);assert.deepEqual(g.kits,kits);assert.ok(FOUR_SEATS.every(c=>!fourIsCheck(g,c)&&fourPowerStatus(g,c).length===3));assert.deepEqual(g.disarms,{});assert.deepEqual(g.lokiStripped,{});
  for(let turn=0;turn<4;turn++){const a=fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);g=play(g,a).state;}
 }
});
test('real four-seat arbitre refuses all native experimental selections and Loki spell intents without state mutation',async t=>{
 const app=await startFourServer({enableStarters:true});t.after(()=>app.close());
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 const host=await send('POST','/rooms',{mode:'teams',topology:'cross',ruleset:'starters'});const players=[host],path='/rooms/'+host.roomCode;for(let i=0;i<3;i++)players.push(await send('POST',path+'/join',{}));let state=players.at(-1).state;
 const cmd=(p,type,extra)=>send('POST',path+'/commands',{type,actionId:randomUUID(),expectedVersion:state.roomVersion,...extra},p.seatToken);
 for(const p of players){for(const kit of ['loki','nyx','ivara','rhino','trinity'])assert.equal((await cmd(p,'SET_KIT',{kit})).http,422);state=await cmd(p,'SET_KIT',{kit:'mag'});assert.equal(state.http,200);}
 for(const p of players){state=await cmd(p,'SET_READY',{ready:true});assert.equal(state.http,200);}
 const actor=players.find(p=>p.seat===state.turn),seq=state.seq;
 for(const intent of [sp('decoy','f5'),sp('disarm','h1'),sp('transposition','d1','g1')])assert.equal((await cmd(actor,'SUBMIT_ACTION',{intent,expectedSeq:seq})).http,400);
 const observed=await send('GET',path,null,actor.seatToken);assert.equal(observed.seq,seq);assert.ok(!Object.hasOwn(observed.game,'disarms'));assert.ok(!Object.hasOwn(observed.game,'lokiStripped'));
});
