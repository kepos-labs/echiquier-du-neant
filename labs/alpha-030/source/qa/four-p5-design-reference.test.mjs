import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_MAPS,FOUR_STARTER_KITS,newFourGame,createFourPosition,fourCell,fourIsCheck,fourLegalActions} from '../public/echiquier/four-engine.mjs';
import * as E from '../public/echiquier/engine.mjs';
import {rollFor} from '../public/echiquier/wave8-actions.mjs';
import {startFourServer} from '../server/four-server.mjs';
import {randomUUID} from 'node:crypto';
// Executable reference fixtures, NOT four-camp P5 implementation. The current
// four-camp engine is used only as classical geometry/royal oracle, while 1v1
// actions below establish the source behavior. Production must remain HOLD.
const unit=(seat,type)=>({seat,type});
const kings={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};
const xy=s=>[s.charCodeAt(0)-97,Number(s.slice(1))-1];
const name=(x,y)=>x>=0&&y>=0&&x<14&&y<14?String.fromCharCode(97+x)+(y+1):null;
function rotate(s,n){let [x,y]=xy(s);for(let i=0;i<n;i++)[x,y]=[13-y,x];return name(x,y);}
const rotateSeat=(c,n)=>FOUR_SEATS[(FOUR_SEATS.indexOf(c)+n)%4];
function rotateBoard(board,n){return Object.fromEntries(Object.entries(board).map(([s,p])=>[rotate(s,n),p?{...p,seat:p.seat===null?null:rotateSeat(p.seat,n)}:undefined]));}
const ref=(board,n=0,mode='ffa',topology='cross')=>createFourPosition({board:rotateBoard(board,n),mode,topology,turn:rotateSeat('s',n)});
const safe=g=>g.active.every(c=>!fourIsCheck(g,c));
const move1=(g,from,to)=>assert.ok(E.playMove(g,from,to));
const spell1=(g,id,from,to=from)=>assert.ok(E.playSpell(g,id,from,to),id+' '+from+' '+to);
const lab=(frame,fen,op='volt',extra={})=>E.newGame(frame,op,fen+' w - - 0 1',{rapid:true,seed:1,...extra});
const p5=['zephyr','follie','siriusorion','grendel','koumei'];

test('all five 1v1 kits exact slots; 4-camp starter whitelist intentionally excludes them',()=>{
 const expected={zephyr:[[3,3,2],[2,4,5],[1,0,11]],follie:[[3,3,2],[4,2,2],[1,0,11]],siriusorion:[[3,3,2],[2,4,5],[1,0,11]],grendel:[[3,3,2],[2,4,5],[1,0,11]],koumei:[[3,3,2],[2,5,4],[1,0,11]]};
 for(const id of p5){assert.deepEqual(E.FRAMES[id].spells.map(sp=>[sp.uses,sp.cd,sp.unlock]),expected[id]);assert.equal(Object.hasOwn(FOUR_STARTER_KITS,id),false);assert.throws(()=>newFourGame({kits:{s:id}}),id==='follie'?/^Error: Invalid experimental native kit selection$/:/^Error: Invalid four-seat starter kit$/);}
});
test('Zephyr source seam and 14x14 lateral seam geometry at four rotations; no formation transplant through rempart',()=>{
 const g=lab('zephyr','4k3/8/8/8/RP6/8/8/4K3');const id=g.ids.a4;spell1(g,'tailwind','a4','f4');assert.equal(g.ids.f4,id);
 for(let n=0;n<4;n++){
  const cross=newFourGame({topology:'cross'}),fort=newFourGame({topology:'fortified'});
  assert.notEqual(fourCell(cross,rotate('a6',n)),'void');assert.notEqual(fourCell(cross,rotate('n6',n)),'void');
  assert.equal(fourCell(cross,rotate('a2',n)),'void');assert.equal(fourCell(cross,rotate('n2',n)),'void');
  // 1v1 outer pawn advance would put 2 pawns on intact 14x14 shoulders.
  assert.equal(fourCell(fort,rotate('d3',n)),'obstacle');assert.equal(fourCell(fort,rotate('k3',n)),'obstacle');
  // Current classic cannot wrap, including the opposite four-seat orientation.
  const fixture=ref({...kings,a6:unit('s','r'),b6:unit('s','p')},n);assert.ok(!fourLegalActions(fixture).some(a=>a.from===rotate('a6',n)&&a.to===rotate('n6',n)),'central blocker stops classical ray; future one-step seam remains physical');
 }
});
test('Follie source grouped return, and independent safe pair across two hostile owners at all rotations',()=>{
 const g=lab('follie','7k/8/8/r7/8/n7/7P/K7');spell1(g,'sketch','mode:effigy','b4');move1(g,'h8','g8');const ids=[g.ids.a5,g.ids.a3];spell1(g,'pleinair','a5','a3');move1(g,'g8','f8');const ply=g.ply;spell1(g,'balloonPop','global');assert.equal(g.ply,ply);assert.deepEqual([g.ids.a5,g.ids.a3],ids);
 // Pair is E rook + W knight. Return rook alone exposes S, together safe.
 for(let n=0;n<4;n++)for(const mode of ['ffa','teams']){
  const rookOnly=ref({...kings,h5:unit('e','r')},n,mode);assert.ok(fourIsCheck(rookOnly,rotateSeat('s',n)));
  const pair=ref({...kings,h5:unit('e','r'),h3:unit('w','n')},n,mode);assert.ok(safe(pair));
  const reverse=ref({...kings,h3:unit('w','n'),h5:unit('e','r')},n,mode);assert.ok(safe(reverse));
 }
});
test('Grendel source storage freezes, 4-seat reference deadlines use actual seat clocks and not ply',()=>{
 const g=lab('grendel','7k/8/8/3n4/3R4/8/8/K7');const id=g.ids.d5;g.fx[id]={silence:2};spell1(g,'feast','d4','d5');assert.equal(g.offboard[id].fx.silence,2);assert.equal(g.ids.d5,undefined);
 // Numeric reference: expiry is holder personal turn count, remaining status
 // on victim and parade clocks computed individually, independent of global ply.
 const stored={s:2,e:3,n:3,w:2},later={s:5,e:7,n:3,w:4};const deadline={clock:'e',at:5};const thaw=({clock,at})=>later[clock]+Math.max(0,at-stored[clock]);
 assert.equal(stored.s+3,5);assert.equal(thaw(deadline),9);assert.equal(thaw({clock:'w',at:3}),5);assert.equal(thaw({clock:'n',at:4}),4);
 // Balloon differs: same victim deadline 5 has expired against later.e=7.
 assert.ok(deadline.at<=later[deadline.clock]);
 // The holder is gone: prey remains active; returning as a statue would be wrong.
 const active=['e','n','w'],prey={id:'e:fixed',seat:'e',type:'n'},ownerGone='s';assert.ok(!active.includes(ownerGone)&&active.includes(prey.seat));
 const post=createFourPosition({board:{n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k'),d5:prey,n4:{id:'s:eliminated',seat:null,type:'r'}},active,turn:'e'});assert.equal(post.board.d5.seat,'e');assert.equal(post.board.d5.id,prey.id);assert.equal(post.board.n4.seat,null);assert.equal(fourIsCheck(post,'e'),false,'returned victim statue is neutral and contributes no attacks');
});
test('Sirius source inactive still attacks and no paid action; reference autonomous step would check third royal',()=>{
 const g=lab('siriusorion','4k3/8/8/8/3Q4/1Q6/8/K7');g.fx[g.ids.d4]={brother:'sirius'};g.fx[g.ids.b3]={brother:'orion'};g.team.w.activeBrother='sirius';assert.equal(E.normalMoves(g,'b3').length,0);assert.ok(E.normalMoves(g,'d4').length>0);
 const inactive=lab('siriusorion','3k4/8/8/8/3Q4/1Q6/8/K7');inactive.fx[inactive.ids.d4]={brother:'orion'};inactive.fx[inactive.ids.b3]={brother:'sirius'};inactive.team.w.activeBrother='sirius';assert.equal(E.normalMoves(inactive,'d4').length,0);assert.equal(E.isCheck(inactive,'b'),true,'inactive Orion retains 4-square orthogonal attack');
 const source=lab('siriusorion','4k3/8/8/8/3Q4/1Q6/8/K7');source.fx[source.ids.d4]={brother:'sirius'};source.fx[source.ids.b3]={brother:'orion'};spell1(source,'sanctuary','mode:light','e4');assert.deepEqual(source.team.w.stars,['sirius']);
 for(let n=0;n<4;n++){
  const board={...kings,n8:undefined,f9:unit('e','k'),e4:unit('s','q')};const before=ref(board,n);assert.ok(safe(before));
  const after=ref({...board,e4:undefined,f5:unit('s','q')},n);assert.ok(fourIsCheck(after,rotateSeat('e',n)),'Orion orthogonal reach 4 from f5 would illegally give a free check');
 }
});
test('Koumei source committed H29 roll preserves defense; 4-camp classical geometry oracle for equivalent trap',()=>{
 const tape=dice=>Array.from({length:6},()=>({dice,challenge:'pawn',rewardSeed:1}));const h29='r7/8/8/8/8/8/2k5/K7';
 const cold=lab('koumei',h29,'volt',{privateRollsV2:{w:tape([1,1,1]),b:[]}}),blessed=lab('koumei',h29,'volt',{privateRollsV2:{w:tape([6,6,2]),b:[]}});
 assert.equal(E.outcome(cold)?.type,'win');assert.equal(E.outcome(blessed),null);assert.deepEqual(rollFor(blessed).dice,[6,6,2]);assert.equal(E.normalMoves(blessed).length,0);assert.ok(E.spellActions(blessed,'kumihimo').length>0);
 for(let n=0;n<4;n++)for(const mode of ['ffa','teams']){
  const board={d1:unit('s','k'),f2:unit('e','k'),g14:unit('n','k'),a7:unit('w','k'),d10:unit('w','r')},g=ref(board,n,mode);assert.ok(fourIsCheck(g,rotateSeat('s',n)));assert.equal(fourLegalActions(g).length,0);
  // A neutral blocker is ONLY a geometric oracle, not a thread implementation.
  // A blessed thread across c5-d5-e5 must break this hostile rook ray, low roll must not.
  const blocked=ref({...board,d5:unit(null,'n')},n,mode);assert.equal(fourIsCheck(blocked,rotateSeat('s',n)),false);
 }
});
test('Koumei future reference: center is rotationally invariant on ring, blocked cross-camp push destinations are shared',()=>{
 const ring=newFourGame({topology:'ring'}),cross=newFourGame({topology:'cross'});
 const closestCenter=g=>{const cells=Array.from({length:196},(_,i)=>name(i%14,Math.floor(i/14))).filter(s=>fourCell(g,s)!=='void');const distance=s=>{const [x,y]=xy(s);return Math.max(Math.abs(x-6.5),Math.abs(y-6.5));};const min=Math.min(...cells.map(distance));return cells.filter(s=>distance(s)===min);};
 const center=closestCenter(cross),ringCenter=closestCenter(ring);assert.deepEqual(center.sort(),['g7','g8','h7','h8']);assert.equal(ringCenter.length,20);assert.ok(ringCenter.every(s=>ringCenter.includes(rotate(s,1))));
 // In teams, E pawn g6 and W pawn i6 retreat toward each home and collide on h6.
 // Reference resolution requires both stay and both freeze, not seat-priority capture.
 const dest=(from,dir)=>{const [x,y]=xy(from);return name(x+dir, y);};assert.equal(dest('g6',1),'h6');assert.equal(dest('i6',-1),'h6');
});
test('gated four-seat network refuses P5 kit; no new public fields or hidden dice admitted',async t=>{
 const app=await startFourServer({enableStarters:true});t.after(()=>app.close());
 const send=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {http:r.status,...await r.json()};};
 const host=await send('POST','/rooms',{mode:'ffa',topology:'cross',ruleset:'starters'});assert.equal(host.http,201);
 const path='/rooms/'+host.roomCode;for(const kit of p5){const r=await send('POST',path+'/commands',{type:'SET_KIT',kit,actionId:randomUUID(),expectedVersion:host.state.roomVersion},host.seatToken);assert.equal(r.http,422);}
 const state=await send('GET',path,null,host.seatToken);assert.equal(state.roomVersion,host.state.roomVersion);assert.ok(!JSON.stringify(state).includes('privateRolls'));
});
