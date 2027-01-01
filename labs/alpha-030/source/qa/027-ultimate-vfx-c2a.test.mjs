import {FOUR_VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-c-registry.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../public/echiquier/engine.mjs';
import * as F from '../public/echiquier/four-engine.mjs';
import {putStatus} from '../public/echiquier/four-status.mjs';
import {snapshotDuelUltimate} from '../public/echiquier/ultimate-vfx-duel.mjs';
import {createVisualRegistry,observeDuelVisuals,deriveCommittedVisuals} from '../public/echiquier/ultimate-vfx-registry.mjs';
import {DUEL_SLICE} from '../public/echiquier/ultimate-vfx-c2a-duel-observer.mjs';
const registry=createVisualRegistry([DUEL_SLICE]);
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
const seatAt=(i)=>F.FOUR_SEATS[i%4],p=(seat,type,logical)=>({seat,type,moved:true,...(logical?{logical}:{})});
const kings={h1:p(0,'k'),n8:p(1,'k'),g14:p(2,'k'),a7:p(3,'k')};
const cases=[
 {kit:'saryn',sp:'miasma',branch:'mixed',f:{f6:p(1,'p'),g6:p(1,'n'),i8:p(3,'b')},from:'h1',to:'h1',d:{d5:'p',e5:'n',d3:'R'},df:'global',dt:'global',setup:'spores',destroy:'f6',status:'g6'},
 {kit:'equinox',sp:'mend',branch:'day',f:{f5:p(0,'p'),f4:p(0,'n'),g6:p(1,'n')},from:'g6',to:'g6',d:{d4:'p',c2:'N',b1:'R'},df:'d4',dt:'d4',destroy:'g6'},
 {kit:'equinox',sp:'mend',branch:'night',f:{i5:p(0,'n'),g5:p(0,'p'),j6:p(1,'p')},from:'h1',to:'h1',d:{f3:'N',e2:'P',d5:'p'},df:'global',dt:'global',guard:true},
 {kit:'ivara',sp:'artemis',branch:'destroy',f:{e5:p(0,'n'),g7:p(1,'n')},from:'e5',to:'g7',d:{d4:'B',f6:'n'},df:'d4',dt:'f6',destroy:'g7',ray:true},
 {kit:'wukong',sp:'staff',branch:'destroy',f:{e5:p(0,'q','twin'),g7:p(1,'n')},from:'e5',to:'g7',d:{d4:'Q',d6:'n'},df:'d4',dt:'d6',setup:'twin',destroy:'g7',ray:true},
 {kit:'cyte09',sp:'neutralize',branch:'destroy',f:{e3:p(0,'n'),e4:p(0,'p'),e6:p(1,'n')},from:'e3',to:'e6',d:{d2:'N',d3:'P',d5:'n'},df:'d2',dt:'d5',destroy:'e6',ray:true},
 {kit:'cyte09',sp:'neutralize',branch:'rook',f:{e6:p(0,'n'),e4:p(1,'r')},from:'e6',to:'e4',d:{d2:'N',d5:'r'},df:'d2',dt:'d5',setup:'shield',purge:true,status:'e4'}
];
const spell=(sp,from,to)=>({kind:'spell',spellId:sp,from,to});
function four(def,i,mode){const actor=seatAt(i),s=t=>rot(t,i),before=F.createFourPosition({board:Object.fromEntries(Object.entries({...kings,...def.f}).map(([sq,o])=>[s(sq),{...o,seat:seatAt(o.seat+i),id:sq}])),topology:'cross',turn:actor,mode,kits:{[actor]:def.kit},rapid:true,experimentalKits:true,heldKits:true});
 if(def.setup==='spores')before.spores={f6:{owner:actor,count:2},g6:{owner:actor,count:1},i8:{owner:seatAt(i+1),count:2}};
 if(def.setup==='shield')before.statusBook=putStatus(before.statusBook,before,{pieceId:'e4',source:seatAt(i+1),kind:'absoluteGuard',clock:'source-start',duration:3,value:true});
 if(def.multiGuard)before.statusBook=putStatus(before.statusBook,before,{pieceId:'e4',source:seatAt(i+3),kind:'absoluteGuard',clock:'source-start',duration:3,value:true});
 const intent=spell(def.sp,s(def.from),s(def.to)),saved=JSON.stringify(before),out=F.applyFourAction(before,intent);assert.ok(out.ok,JSON.stringify({def:def.branch,mode,i,intent,code:out.code}));assert.equal(JSON.stringify(before),saved);
 return {board:'four',view:'live',committed:true,actor,before,after:out.state,events:out.events,intent,previousSeq:0,nextSeq:1};}
const flip=(s,seat)=>s==='global'||seat==='w'?s:s[0]+(9-Number(s[1]));
function duel(def,seat){const board={a1:'K',h8:'k',...def.d},pieces=Object.fromEntries(Object.entries(board).map(([s,c])=>[flip(s,seat),seat==='w'?c:c===c.toUpperCase()?c.toLowerCase():c.toUpperCase()]));let fen=[];for(let r=8;r>=1;r--){let row='',empty=0;for(let f of 'abcdefgh'){const x=pieces[f+r];if(x){if(empty)row+=empty;empty=0;row+=x;}else empty++;}if(empty)row+=empty;fen.push(row);}
 const g=D.newGame(seat==='w'?def.kit:'volt',seat==='b'?def.kit:'volt',`${fen.join('/')} ${seat} - - 0 1`,{rapid:true}),sq=s=>flip(s,seat);
 if(def.setup==='spores'){g.fx[g.ids[sq('d5')]]={sporeOwner:seat,spores:2};g.fx[g.ids[sq('e5')]]={sporeOwner:seat,spores:1};}
 if(def.setup==='twin')g.fx[g.ids[sq('d4')]]={twin:true};
 if(def.setup==='shield')g.fx[g.ids[sq('d5')]]={shield:true,shieldUntil:10};
 const intent=spell(def.sp,sq(def.df),sq(def.dt));const snap=()=>{const v=snapshotDuelUltimate(g);return {...v,observed:observeDuelVisuals(g,v,registry,intent)};};const before=snap();assert.ok(D.playSpell(g,def.sp,intent.from,intent.to),JSON.stringify({def:def.branch,seat,intent,fen}));const after=snap();
 return {board:'duel',view:'live',committed:true,actor:seat,before,after,intent,previousSeq:before.seq,nextSeq:after.seq};}
const go=ctx=>deriveCommittedVisuals(ctx,registry),effects=ctx=>go(ctx).flatMap(e=>e.effects);
for(const def of cases)for(const mode of F.FOUR_MODES)for(let i=0;i<4;i++)test(`four ${def.kit}/${def.branch} ${mode} ${i}: only causal effects`,()=>{
 const ctx=four(def,i,mode),s=t=>rot(t,i),a=effects(ctx),saved=JSON.stringify(ctx);assert.deepEqual(deriveCommittedVisuals(ctx,FOUR_VISUAL_REGISTRY),go(ctx));
 if(def.destroy){const hit=a.find(x=>x.kind==='destroy');assert.deepEqual(hit,{kind:'destroy',id:def.destroy,square:s(def.destroy),...(def.ray?{sourceSquare:s(def.from)}:{})});assert.equal(ctx.after.board[s(def.destroy)],undefined);assert.equal(a.filter(x=>x.kind==='destroy').length,1);}
 if(def.status){const hit=a.find(x=>x.kind==='status');assert.deepEqual(hit,{kind:'status',id:def.status,square:s(def.status),status:'immobile',source:ctx.actor,change:'grant'});}
 if(def.guard)assert.deepEqual(a,[{kind:'seat-guard',seat:ctx.actor,guard:'minor',source:ctx.actor,change:'grant'}]);
 if(def.purge)assert.deepEqual(a.find(x=>x.kind==='guard'),{kind:'guard',id:def.status,square:s(def.status),guard:'absolute',source:seatAt(i+1),change:'purge'});
 assert.equal(a.some(x=>x.kind==='remote-capture'),false);assert.equal(JSON.stringify(ctx),saved);
 for(const c of [{committed:false},{nextSeq:2},{view:'replay'},{events:ctx.events.filter(e=>e.kind!=='spell')},{intent:{...ctx.intent,forged:true}}])assert.deepEqual(go({...ctx,...c}),[]);
 if(def.destroy){const wrong=structuredClone(ctx);wrong.events.find(e=>e.kind==='destroy').spellId='blade';assert.equal(effects(wrong).some(e=>e.kind==='destroy'),false);const dup=structuredClone(ctx);dup.events.push(dup.events.find(e=>e.kind==='destroy'));assert.equal(effects(dup).some(e=>e.kind==='destroy'),false);const restored=structuredClone(ctx);restored.after.board[s(def.destroy)]=restored.before.board[s(def.destroy)];assert.equal(effects(restored).some(e=>e.kind==='destroy'),false);}
 if(def.status){const wrong=structuredClone(ctx);wrong.events.find(e=>e.kind==='effect'&&e.effect==='immobile').source=seatAt(i+1);assert.equal(effects(wrong).some(x=>x.kind==='status'),false);}
});
for(const def of cases)for(const seat of ['w','b'])test(`duel ${def.kit}/${def.branch} ${seat}: no destruction claim from board loss alone`,()=>{
 const ctx=duel(def,seat),a=effects(ctx);
 assert.equal(a.some(x=>x.kind==='destroy'||x.kind==='remote-capture'),false);
 if(def.setup==='spores'||def.purge)assert.equal(a.filter(x=>x.kind==='status').length,1);
 if(def.guard)assert.deepEqual(a,[{kind:'seat-guard',seat,guard:'minor',source:seat,change:'grant'}]);
 if(!def.guard&&!def.status)assert.deepEqual(a,[]);
 for(const e of [{committed:false},{nextSeq:ctx.nextSeq+1},{view:'replay'},{intent:{...ctx.intent,forged:true}}])assert.deepEqual(go({...ctx,...e}),[]);
});
test('native impact is not a grave, stored unit, captured unit, or partner kill',()=>{
 const ctx=four(cases[3],0,'teams'),id='g7';
 for(const field of ['graves','follieBalloons','grendel']){const c=structuredClone(ctx),p=c.before.board.g7;if(field==='graves')c.after[field]={e:[{id,type:p.type}]};else if(field==='follieBalloons')c.after[field]=[{piece:p,owner:'w'}];else c.after[field]={entries:[{piece:p,owner:'w'}]};assert.deepEqual(go(c),[],field);}
 const capture=structuredClone(ctx);capture.events.push({kind:'capture',piece:capture.before.board.g7});assert.deepEqual(go(capture),[]);
 const ally=structuredClone(ctx);ally.before.board.g7.seat='n';ally.events.find(e=>e.kind==='destroy').piece.seat='n';assert.deepEqual(go(ally),[]);
 const invalid=F.applyFourAction(ctx.before,spell('artemis','e5','h1'));assert.equal(invalid.ok,false);
});
test('native source-aware status does not claim Immolation or an unearned purge',()=>{
 let ctx=four(cases[6],0,'ffa');const wrong=structuredClone(ctx);delete wrong.before.statusBook.e4;assert.equal(effects(wrong).some(e=>e.kind==='guard'),false);
 const fake=structuredClone(ctx);fake.after.emberState={e:{immolationId:'e4'}};assert.equal(effects(fake).some(e=>e.kind==='status'),false);
 const stale=structuredClone(ctx);stale.before.statusBook.e4[0].until=stale.after.turns.e;assert.equal(effects(stale).some(e=>e.kind==='guard'),false);
});

test('native Cyte purge preserves unique guard origin; multiple actual sources stay static',()=>{
 const ctx=four({...cases[6],multiGuard:true},0,'ffa');assert.equal(ctx.before.statusBook.e4.filter(r=>r.kind==='absoluteGuard').length,2);assert.equal(ctx.after.statusBook.e4.filter(r=>r.kind==='absoluteGuard').length,0);assert.equal(effects(ctx).some(e=>e.kind==='guard'),false);assert.equal(effects(ctx).filter(e=>e.kind==='status').length,1);
});
