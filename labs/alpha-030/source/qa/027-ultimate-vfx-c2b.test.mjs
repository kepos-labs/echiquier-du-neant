import {FOUR_VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-c-registry.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
import {snapshotDuelUltimate} from '../public/echiquier/ultimate-vfx-duel.mjs';
import {createVisualRegistry,observeDuelVisuals,deriveCommittedVisuals} from '../public/echiquier/ultimate-vfx-registry.mjs';
import {DUEL_SLICE} from '../public/echiquier/ultimate-vfx-c2b-duel-observer.mjs';
const registry=createVisualRegistry([DUEL_SLICE]);
const spell=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra});
const U=(seat,type,logical)=>({seat,type,moved:true,...(logical?{logical}:{})});
const K={h1:U('s','k'),n8:U('e','k'),g14:U('n','k'),a7:U('w','k')};
const rotate=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(s,i)=>F.FOUR_SEATS[(F.FOUR_SEATS.indexOf(s)+i)%4];
const cases=[
 ['voruna',{e3:U('s','n'),f5:U('e','n')},spell('ulfrun','e3','f4',{target:'f5'}),['transfer','destroy','guard']],
 ['caliban',{e5:U('s','b','sentient'),e7:U('e','n')},spell('fusionstrike','e5','e7'),['status']],
 ['jade',{f5:U('s','q','seraph'),f6:U('e','r'),f7:U('n','n')},spell('ophanim','f5','f8'),['status']],
 ['gara',{f5:U('s','n'),f6:U('e','p'),g7:U('w','n')},spell('shatter','f5','f6',{direction:'f6'}),['destroy','status']],
 ['hydroid',{f5:U('s','n'),h7:U('e','n')},spell('tentacledeluge','g7'),['terrain','status']]
];
const batch=ctx=>deriveCommittedVisuals(ctx,registry).flatMap(x=>x.effects);
function four(kit,pieces,intent,i,mode){
 const actor=seat('s',i),before=F.createFourPosition({board:Object.fromEntries(Object.entries({...K,...pieces}).map(([s,p])=>[rotate(s,i),{...p,seat:seat(p.seat,i)}])),topology:'cross',turn:actor,mode,kits:{[actor]:kit},experimentalKits:true,heldKits:true,rapid:true});
 const request={...intent};for(const k of ['from','to','target','direction'])if(request[k])request[k]=rotate(request[k],i);
 const out=F.applyFourAction(before,request);assert.ok(out.ok,JSON.stringify({kit,i,mode,out:out.code,request}));
 return {board:'four',view:'live',committed:true,actor,before,after:out.state,intent:request,events:out.events,previousSeq:0,nextSeq:1};
}
for(const [kit,pieces,intent,kinds] of cases)for(const mode of ['ffa','teams'])for(let i=0;i<4;i++)test(kit+' '+mode+' '+i,()=>{
 const ctx=four(kit,pieces,intent,i,mode),effects=batch(ctx);assert.deepEqual(deriveCommittedVisuals(ctx,FOUR_VISUAL_REGISTRY).flatMap(x=>x.effects),effects);for(const k of kinds)assert.ok(effects.some(x=>x.kind===k),JSON.stringify({k,effects,events:ctx.events}));
 assert.deepEqual(batch({...ctx,committed:false}),[]);assert.deepEqual(batch({...ctx,view:'replay'}),[]);assert.deepEqual(batch({...ctx,events:[]}),[]);
 assert.deepEqual(batch({...ctx,nextSeq:2}),[]);
 if(kit==='jade'&&mode==='teams')assert.ok(!effects.some(x=>x.square===rotate('f7',i)));
 const gone=effects.filter(x=>x.kind==='destroy');for(const e of gone){assert.equal(ctx.before.board[e.square].id,e.id);assert.ok(!Object.values(ctx.after.board).some(p=>p.id===e.id));}
});
function source(kit,fen,intent,setup=()=>{}){const g=D.newGame(kit,'volt',fen,{rapid:true});setup(g);const project=()=>{const v=snapshotDuelUltimate(g);return {...v,observed:observeDuelVisuals(g,v,registry,intent)};},before=project();assert.ok(D.playSpell(g,intent.spellId,intent.from,intent.to));const after=project();return {board:'duel',view:'live',committed:true,actor:'w',before,after,intent,previousSeq:before.seq,nextSeq:after.seq};}
test('source Voruna actual mover, no fabricated destruction',()=>{const ctx=source('voruna','7k/8/3n4/8/2N5/8/8/K7 w - - 0 1',spell('ulfrun','hunt:c4:d6','d5'));const e=batch(ctx);assert.ok(e.some(x=>x.kind==='transfer'&&x.from==='c4'&&x.to==='d5'));assert.ok(!e.some(x=>x.kind==='destroy'));});
test('source Jade actual range cap',()=>{const ctx=source('jade','7k/8/8/3r4/8/3Q4/8/K7 w - - 0 1',spell('ophanim','d3','d6'),g=>g.fx[g.ids.d3]={special:'seraph'});assert.ok(batch(ctx).some(x=>x.kind==='status'&&x.status==='rangeCap'&&x.square==='d5'));});
test('source Caliban actual immobile',()=>{const ctx=source('caliban','7k/8/3n4/8/3B4/8/8/K7 w - - 0 1',spell('fusionstrike','d4','d6'),g=>g.fx[g.ids.d4]={special:'sentient'});assert.ok(batch(ctx).some(x=>x.kind==='status'&&x.status==='immobile'));});
test('source Gara cut freeze, destruction static',()=>{const ctx=source('gara','7k/8/3n4/3p4/3R4/8/8/K7 w - - 0 1',spell('shatter','cut:d4:d5','d5'));const e=batch(ctx);assert.ok(e.some(x=>x.kind==='status'));assert.ok(!e.some(x=>x.kind==='destroy'));});
test('source Hydroid real flood and no false destruction',()=>{const ctx=source('hydroid','7k/8/8/4p3/8/2N5/8/K7 w - - 0 1',spell('tentacledeluge','e4'),g=>{assert.ok(D.playSpell(g,'tempest','e3','e4'));assert.ok(D.playMove(g,'e5','e4'));});const e=batch(ctx);assert.ok(e.some(x=>x.kind==='terrain'));assert.ok(!e.some(x=>x.kind==='destroy'));});
import {putStatus} from '../public/echiquier/four-status.mjs';
test('real Caliban pawn death with physical glass removed',()=>{
 const ctx=four('caliban',{e5:U('s','b','sentient'),e7:U('e','p')},spell('fusionstrike','e5','e7'),0,'ffa');assert.ok(batch(ctx).some(e=>e.kind==='destroy'));
 const g=ctx.before;g.glassWalls=[{owner:'e',square:'e6',expiresAt:3}];const out=F.applyFourAction(g,ctx.intent);assert.ok(out.ok);const changed={...ctx,after:out.state,events:out.events};assert.ok(batch(changed).some(e=>e.kind==='terrain'&&e.square==='e6'&&e.source==='e'&&e.change==='remove'));
 assert.ok(!batch({...changed,events:changed.events.filter(e=>e.kind!=='glass-broken')}).some(e=>e.kind==='terrain'));
});
test('native Jade guard purge only actual protection, partner exempt',()=>{
 const ctx=four('jade',{f5:U('s','q','seraph'),f6:U('e','r'),f7:U('n','n')},spell('ophanim','f5','f8'),0,'teams');
 const g=ctx.before;for(const [sq,side,kind] of [['f6','e','absorb'],['f7','n','absoluteGuard']])g.statusBook=putStatus(g.statusBook,g,{pieceId:g.board[sq].id,source:side,kind,clock:'victim-end',duration:3,value:true});
 const out=F.applyFourAction(g,ctx.intent);assert.ok(out.ok);const changed={...ctx,after:out.state,events:out.events};const e=batch(changed);assert.ok(e.some(x=>x.kind==='guard'&&x.square==='f6'&&x.source==='e'&&x.change==='purge'));assert.ok(!e.some(x=>x.square==='f7'));assert.ok(!batch({...changed,events:changed.events.filter(e=>e.effect!=='stripProtection')}).some(e=>e.kind==='guard'));
});
test('Hydroid retained or expired prior flood without fictional renewal and real pawn destruction',()=>{
 const ctx=four('hydroid',{f5:U('s','n'),g6:U('e','p'),h7:U('e','n')},spell('tentacledeluge','g7'),0,'ffa');
 const g=ctx.before;g.floods.g6={owner:'s',expiresAt:1,placedAt:0};g.floods.g7={owner:'s',expiresAt:1,placedAt:0};const out=F.applyFourAction(g,ctx.intent);assert.ok(out.ok);const e=batch({...ctx,after:out.state,events:out.events});assert.ok(e.some(x=>x.kind==='destroy'&&x.square==='g6'));assert.ok(!e.some(x=>x.kind==='terrain'&&x.square==='g7'&&x.change==='renew'));
});
test('duplicate relevant rows refuse entire native animation',()=>{
 for(const [kit,pieces,intent] of cases){
  const ctx=four(kit,pieces,intent,0,'ffa');
  for(const e of ctx.events.filter(x=>['spell','destroy','effect','flood-placed'].includes(x.kind)))assert.deepEqual(batch({...ctx,events:[...ctx.events,e]}),[],JSON.stringify(e));
 }
});
test('native destroy requires exact victim, causal source, no grave or storage',()=>{
 const ctx=four('voruna',{e3:U('s','n'),f5:U('e','n')},spell('ulfrun','e3','f4',{target:'f5'}),0,'ffa'),p=ctx.before.board.f5;
 for(const destination of ['grave','stored','logical','origin','capture']){
  const forged=structuredClone(ctx),e=forged.events.find(x=>x.kind==='destroy');
  if(destination==='grave')forged.after.graves={e:[{id:p.id,type:p.type}]};
  if(destination==='stored')forged.after.grendel={entries:[{piece:p}]};
  if(destination==='logical')e.piece.logical='sentient';
  if(destination==='origin')e.from='e4';
  if(destination==='capture')forged.events.push({kind:'capture',seat:'s',square:'f5',piece:p});
  assert.ok(!batch(forged).some(x=>x.kind==='destroy'),destination);
 }
});
test('duel Hydroid actual non-flood hostile freezes and old flooded pawn cannot be falsely frozen',()=>{
 const ctx=source('hydroid','7k/8/8/4pn2/8/2N5/8/K7 w - - 0 1',spell('tentacledeluge','e4'),g=>{assert.ok(D.playSpell(g,'tempest','e3','e4'));assert.ok(D.playMove(g,'e5','e4'));});
 const n=ctx.before.pieces.find(p=>p.square==='f5'),pawn=ctx.before.pieces.find(p=>p.square==='e4');
 assert.ok(batch(ctx).some(e=>e.id===n.id&&e.kind==='status'));assert.ok(!batch(ctx).some(e=>e.id===pawn.id));
 const forged=structuredClone(ctx);forged.after.pieces.push(pawn);const old=forged.before.observed.c2b.units.find(u=>u.id===pawn.id),turn=forged.before.observed.c2b.camps.find(r=>r.seat==='b').turn;
 forged.after.observed.c2b.units.push({...old,freeze:turn+1,frozen:true});assert.ok(!batch(forged).some(e=>e.id===pawn.id));
});
