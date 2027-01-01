import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FOUR_SEATS,FOUR_STARTER_KITS,FOUR_KITS,createFourPosition,newFourGame,fourLegalActions,applyFourAction,fourPowerStatus,fourIsCheck} from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
const role={A:0,B:1,C:2,D:3};
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(r,i)=>FOUR_SEATS[(role[r]+i)%4];
const unit=(r,type)=>({role:r,type});
const a=t=>unit('A',t),b=t=>unit('B',t),c=t=>unit('C',t),d=t=>unit('D',t);
const kings={h1:a('k'),n8:b('k'),g14:c('k'),a7:d('k')};
function setup(i,mode,pieces,opts={}){
 const positions={...kings,...pieces};
 const board=Object.fromEntries(Object.entries(positions).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:p.role+':'+s,seat:seat(p.role,i),type:p.type}]));
 return createFourPosition({board,mode,topology:'cross',turn:seat('A',i),kits:{[seat('A',i)]:'wisp'},experimentalKits:true,heldKits:true,rapid:true,...opts});
}
const spell=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
const move=(i,from,to)=>({kind:'move',from:rot(from,i),to:rot(to,i)});
const has=(g,intent)=>fourLegalActions(g).some(a=>JSON.stringify(a)===JSON.stringify(intent));
const at=(g,i,s)=>g.board[rot(s,i)];
const status=(g,i,s,id)=>g.statusBook?.[at(g,i,s)?.id]?.find(row=>row.kind===id);
const ready=(g,i,id)=>fourPowerStatus(g,seat('A',i)).find(p=>p.id===id);
function action(g,intent){
 const immutable=JSON.stringify(g),out=applyFourAction(g,intent);
 assert.equal(JSON.stringify(g),immutable,'transaction pure');assert.ok(out.ok,JSON.stringify({intent,code:out.code,turn:g.turn}));
 return out.state;
}
function tickKing(g){
 const candidate=fourLegalActions(g).find(m=>m.kind==='move'&&g.board[m.from]?.type==='k'&&!g.board[m.to]);
 assert.ok(candidate,'legal quiet king move');return action(g,candidate);
}
function denied(g,intent){const before=JSON.stringify(g);assert.equal(has(g,intent),false);assert.equal(applyFourAction(g,intent).ok,false);assert.equal(JSON.stringify(g),before);}





const reservoir=(i,mode,to)=>({...spell(i,'reservoir',to),mode});
const recall=(i,from,to)=>({kind:'bonus',bonusId:'willoRecall',from:rot(from,i),to:rot(to,i)});
const cycle=(g,i)=>{while(g.turn!==seat('A',i))g=tickKing(g);return g;};
test('Wisp requires experimental opt-in; starter closed',()=>{
 assert.ok(FOUR_KITS.wisp);assert.equal(FOUR_STARTER_KITS.wisp,undefined);
 assert.throws(()=>newFourGame({kits:{s:'wisp'}}));assert.ok(newFourGame({kits:{s:'wisp'},experimentalKits:true}).ready);
 assert.throws(()=>createFourPosition({board:{h1:{type:'k',seat:'s'},n8:{type:'k',seat:'e'},g14:{type:'k',seat:'n'},a7:{type:'k',seat:'w'}},kits:{s:'wisp'}}));
 let g=setup(0,'ffa',{});assert.deepEqual(fourPowerStatus(g).map(p=>[p.id,p.uses,p.unlock,p.cd]),[['reservoir',3,2,3],['willo',2,5,4],['solar',1,12,0]]);
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
 test('Reservoir own half, type and two cap, exact replacement '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('p')});denied(g,reservoir(i,'haste','f8'));denied(g,reservoir(i,'wrong','f5'));denied(g,reservoir(i,'haste','f4'));
  for(const [type,cell] of [['haste','e4'],['vitality','g4'],['haste','h4']]){g.powerSlots[seat('A',i)].reservoir.readyAt=0;g=cycle(action(g,reservoir(i,type,cell)),i);}
  assert.deepEqual(g.wisp.reservoirs.map(r=>r.square),['g4','h4'].map(s=>rot(s,i)));
 });
 test('Willo identity bonus next exact turn, no tick or repeat '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('b')});g=action(g,spell(i,'willo','f4'));g=cycle(g,i);const before=g.ply,turns={...g.turns};g=action(g,recall(i,'f4','f6'));assert.equal(at(g,i,'f6').id,'A:f4');assert.equal(g.ply,before);assert.deepEqual(g.turns,turns);denied(g,recall(i,'f6','f6'));
 });
 test('Solar independent hostile end turns and partner exemption '+mode+i,()=>{
  let g=setup(i,mode,{f4:a('p'),f6:b('n'),f7:c('n'),f8:d('n')});g=action(g,spell(i,'solar','f4'));assert.equal(status(g,i,'f6','immobile'),undefined);g=tickKing(g);assert.ok(status(g,i,'f6','immobile'));assert.equal(status(g,i,'f7','immobile'),undefined);g=tickKing(g);assert.equal(!!status(g,i,'f7','immobile'),mode==='ffa');g=tickKing(g);assert.ok(status(g,i,'f8','immobile'));assert.equal(g.wisp.solar.length,0);
 });
}
import {FOUR_TOPOLOGIES,forfeitFourSeat} from '../public/echiquier/four-engine.mjs';
import {buildRosterFormation} from '../public/echiquier/four-formation.mjs';
import {FOUR_HELD_KITS} from '../public/echiquier/four-kits.mjs';
import {phasingAllows} from '../public/echiquier/four-kit-wisp.mjs';
test('Phasing pure boundary contract, never entry or partner exit',()=>{
 assert.equal(FOUR_HELD_KITS.wisp,undefined,'Wisp no longer held after explicit native admission');
 for(const type of ['p','n','b','r','q','k']){
  assert.equal(phasingAllows({type,ownWisp:true,fromHostileCage:'x',toHostileCage:null}),type==='n');
  assert.equal(phasingAllows({type,ownWisp:true,fromHostileCage:null,toHostileCage:'x'}),false);
  assert.equal(phasingAllows({type,ownWisp:false,fromHostileCage:'x',toHostileCage:null}),false);
  assert.equal(phasingAllows({type,ownWisp:true,fromHostileCage:'x',toHostileCage:'y'}),false);
 }
});
test('80 exact Wisp formation contexts and experimental constructor',()=>{
 const sets=[Object.fromEntries(FOUR_SEATS.map(s=>[s,'wisp'])),{s:'wisp',e:'rhino',n:'oberon',w:'ash'}];
 for(const kits of sets)for(const topology of FOUR_TOPOLOGIES)for(const mode of ['ffa','teams'])for(const firstSeat of kits.e==='wisp'?FOUR_SEATS:['s']){
  const {board}=buildRosterFormation(kits,topology);let g=createFourPosition({board,mode,topology,turn:firstSeat,kits,experimentalKits:true,heldKits:true});assert.deepEqual(g.board,board);assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));
  for(let turn=0;turn<4;turn++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&!g.board[a.to]&&['p','n'].includes(g.board[a.from].type));assert.ok(m);g=action(g,m);assert.equal(g.active.length,4);assert.equal(g.result,null);}
  assert.equal(g.turn,firstSeat);assert.equal(g.ply,4);assert.ok(newFourGame({topology,mode,firstSeat,kits,experimentalKits:true}).ready);
 }
});
for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test('Haste real reservoir then pawn double without EP '+mode+i,()=>{
 let g=setup(i,mode,{f4:a('p')});g=cycle(action(g,reservoir(i,'haste','f5')),i);g=cycle(action(g,move(i,'f4','f5')),i);assert.equal(g.wisp.haste['A:f4'],g.turns[seat('A',i)]);
 const out=action(g,move(i,'f5','f7'));assert.equal(at(out,i,'f7').id,'A:f4');assert.equal(out.ep[seat('A',i)],undefined);assert.equal(out.wisp.haste['A:f4'],undefined);
});
test('Haste extends quiet only, cannot breach, capture, or project attack beyond disarm cap',()=>{
 let g=setup(0,'ffa',{f4:a('r')},{kits:{s:'wisp',e:'loki'},turn:'e'});g.wisp.reservoirs.push({owner:'s',square:'f4',mode:'haste'});
 g=action(g,spell(0,'disarm','n8'));g=cycle(g,0);assert.ok(has(g,move(0,'f4','f7')));denied(g,move(0,'f4','f8'));
 g.board.f7={id:'hostile',type:'n',seat:'e',moved:true};denied(g,move(0,'f4','f7'));
 delete g.board.n8;g.board.f7={id:'B:n8',type:'k',seat:'e',moved:true};assert.equal(fourIsCheck(g,'e'),false);
});
test('Vitality own dynamic protection, pawn only, Nyx strip persists until real move',()=>{
 let g=setup(0,'ffa',{f4:a('r'),g3:d('p'),g5:b('p'),h5:b('n')},{kits:{s:'wisp',e:'nyx'},turn:'w'});g.wisp.reservoirs.push({owner:'s',square:'f4',mode:'vitality'});
 // West pawn may capture f4 only if advancing east: use East pawn instead.
 g.turn='e';assert.equal(has(g,move(0,'g5','f4')),false);
 g=action(g,spell(0,'bolts','f4','f4'));assert.equal(g.wisp.stripped['A:f4'],'f4');
 g=cycle(g,0);g=action(g,move(0,'f4','f5'));assert.equal(g.wisp.stripped['A:f4'],undefined);
});
test('Willo occupied marker, expiration, and moving unit identity',()=>{
 let g=setup(0,'ffa',{f4:a('b'),f6:b('n')});g=cycle(action(g,spell(0,'willo','f4')),0);denied(g,recall(0,'f4','f6'));g=cycle(tickKing(g),0);assert.deepEqual(g.wisp.markers,{});
 g=setup(0,'ffa',{f4:a('b')});g=action(g,spell(0,'willo','f4'));g.board.e4=g.board.f4;delete g.board.f4;g=cycle(g,0);assert.ok(has(g,recall(0,'e4','f6')));denied(g,recall(0,'f4','f6'));
});
test('Willo portal landing does not auto-transit, cannot reserve map portal',()=>{
 let g=setup(0,'ffa',{e1:a('b')},{topology:'archipelago'});denied(g,reservoir(0,'haste','e3'));
 g=cycle(action(g,spell(0,'willo','e1')),0);const out=action(g,recall(0,'e1','e3'));assert.equal(out.board.e3?.id,'A:e1');assert.equal(out.board.b1,undefined);assert.equal(out.ply,g.ply);
});
test('Solar hostile sovereign veto, immunity and no partner',()=>{
 let g=setup(0,'ffa',{n8:null,f8:b('k'),f4:a('p')});denied(g,spell(0,'solar','f4'));
 g=setup(0,'teams',{g14:null,f14:c('k'),f4:a('p'),f6:b('p'),n8:null,g6:b('k')},{kits:{s:'wisp',e:'trinity'}});
 g=action(g,spell(0,'solar','f4'));g=tickKing(g);assert.equal(status(g,0,'f6','immobile'),undefined);
});
test('Wisp state purged when source forfeits',()=>{
 let g=setup(0,'ffa',{f4:a('p')});g=action(g,reservoir(0,'haste','f5'));const out=forfeitFourSeat(g,'s');assert.ok(out.ok);assert.deepEqual(out.state.wisp.reservoirs,[]);
});
import {startFourServer} from '../server/four-server.mjs';
import {randomUUID} from 'node:crypto';
test('Held Wisp cannot enter real starter server through forged fixture opt-in',async t=>{
 const app=await startFourServer({enableStarters:true});t.after(()=>app.close());
 const rpc=async(method,path,body,token)=>{const r=await fetch(app.url+'/api/four'+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return{status:r.status,...await r.json()}};
 const room=await rpc('POST','/rooms',{mode:'ffa',topology:'cross',ruleset:'starters'});assert.equal(room.status,201);
 const path='/rooms/'+room.roomCode,base=room.state.roomVersion;
 for(const kit of ['wisp','khora'])for(const extra of [{},{experimentalKits:true,heldKits:true}]){const r=await rpc('POST',path+'/commands',{type:'SET_KIT',kit,actionId:randomUUID(),expectedVersion:base,...extra},room.seatToken);assert.ok([400,422].includes(r.status));}
 const got=await rpc('GET',path,null,room.seatToken);assert.equal(got.roomVersion,base);assert.equal(got.seats.find(x=>x.seat===room.seat).kit,null);
});
test('Willo rejects a bonus that gives check; own king and partner safety tested on every rotation',()=>{
 for(const mode of ['ffa','teams'])for(let i=0;i<4;i++){
  let g=setup(i,mode,{h1:null,f4:a('k'),f6:a('r'),f8:b('r')});g.wisp.markers['A:f6']={square:rot('g6',i),turn:g.turns[seat('A',i)]};denied(g,recall(i,'f6','g6'));
  g=setup(i,mode,{n8:null,g8:b('k'),f4:a('r')});g.wisp.markers['A:f4']={square:rot('g4',i),turn:g.turns[seat('A',i)]};denied(g,recall(i,'f4','g4'));
 }
 for(let i=0;i<4;i++){let g=setup(i,'teams',{g14:null,f4:c('k'),f6:a('r'),f8:b('r')});g.wisp.markers['A:f6']={square:rot('g6',i),turn:g.turns[seat('A',i)]};denied(g,recall(i,'f6','g6'));}
});
test('Solar moved-off column escapes, arriving hostile gets effect and expires after next personal turn',()=>{
 let g=setup(0,'ffa',{f4:a('p'),f6:b('n'),g8:b('r')});g=action(g,spell(0,'solar','f4'));g=action(g,move(0,'f6','h7'));assert.equal(status(g,0,'h7','immobile'),undefined);
 g=setup(0,'ffa',{f4:a('p'),g6:b('r')});g=action(g,spell(0,'solar','f4'));g=action(g,move(0,'g6','f6'));assert.ok(status(g,0,'f6','immobile'));while(g.turn!=='e')g=tickKing(g);assert.equal(fourLegalActions(g).some(a=>a.from==='f6'),false);g=tickKing(g);assert.equal(status(g,0,'f6','immobile'),undefined);
});
