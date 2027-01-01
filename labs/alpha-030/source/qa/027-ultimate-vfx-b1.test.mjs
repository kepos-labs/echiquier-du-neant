import {FOUR_VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-b-registry.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,playSpell,playMove,frozenAt} from '../public/echiquier/engine.mjs';
import {createFourPosition,applyFourAction,fourLegalActions,FOUR_SEATS,FOUR_MODES} from '../public/echiquier/four-engine.mjs';
import {snapshotDuelUltimate} from '../public/echiquier/ultimate-vfx-duel.mjs';
import {createVisualRegistry,observeDuelVisuals,deriveCommittedVisuals,VISUAL_REGISTRY} from '../public/echiquier/ultimate-vfx-registry.mjs';
import {DUEL_SLICE as SLICE} from '../public/echiquier/ultimate-vfx-b1-duel-observer.mjs';
const registry=createVisualRegistry([SLICE]);
const other=c=>c==='w'?'b':'w';
const mirror=s=>s==='global'?s:s[0]+(9-Number(s[1]));
function fenFor(f,c){if(c==='w')return f;const [board]=f.split(' ');return board.split('/').reverse().join('/').replace(/[a-z]/gi,t=>t===t.toLowerCase()?t.toUpperCase():t.toLowerCase())+' b - - 0 1';}
const snap=(g,intent)=>{const a=snapshotDuelUltimate(g);return {...a,observed:observeDuelVisuals(g,a,registry,intent)};};
function duelContext(g,intent){const before=snap(g,intent);assert.ok(playSpell(g,intent.spellId,intent.from,intent.to),JSON.stringify({intent,fen:g.chess.fen()}));const after=snap(g,intent);return {board:'duel',view:'live',committed:true,actor:before.seat,before,after,intent,previousSeq:before.seq,nextSeq:after.seq};}
const caseDuel=[
 ['frost','avalanche','7k/8/8/4n3/3NP3/8/8/K7 w - - 0 1','d4','d4','immobile',['e4','e5']],
 ['loki','disarm','7k/8/3b4/8/4P3/8/8/K7 w - - 0 1','global','global','rangeCap',null],
 ['rhino','stomp','7k/8/8/8/8/2n5/4P3/K7 w - - 0 1','e2','e2','immobile',['c3']],
 ['oberon','reckoning','7k/8/8/4n3/4P3/8/8/K7 w - - 0 1','e4','e4','immobile',['e5']],
 ['banshee','silence','7k/8/3b4/8/4P3/8/8/K7 w - - 0 1','global','global','silence',null],
 ['nyx','chaos','7k/8/8/4np2/8/8/4P3/K7 w - - 0 1','global','global','noCapture',['e5','f5']],
 ['garuda','talons','7k/8/3n4/8/3R1p2/8/8/K7 w - - 0 1','d6','f4','retreatLock',['d6','f4']],
 ['gauss','redline','7k/8/3b4/8/4P3/8/8/K7 w - - 0 1','global','global','moveBoost',null]
];
for(const [kit,spellId,fen,start,end,status,cells] of caseDuel)for(const c of ['w','b'])test(`B1 duel ${kit} ${c}: real cast and exact ${status}`,()=>{
 const g=newGame(c==='w'?kit:'volt',c==='b'?kit:'volt',fenFor(fen,c),{rapid:true}),intent={kind:'spell',spellId,from:c==='w'?start:mirror(start),to:c==='w'?end:mirror(end)},ctx=duelContext(g,intent),v=deriveCommittedVisuals(ctx,registry);
 assert.equal(v.length,1);const e=v[0];assert.equal(e.seat,c);assert.equal(e.spellId,spellId);assert.equal(e.stage,'cast');assert.ok(e.effects.every(x=>x.source===c&&x.status===status&&x.change==='grant'));
 if(cells){const squares=cells.map(t=>c==='w'?t:mirror(t)).sort();assert.deepEqual(e.effects.map(x=>x.square).sort(),squares);assert.ok(e.effects.every(x=>x.kind==='status'&&x.id===g.ids[x.square]));if(status==='immobile')assert.ok(squares.every(s=>frozenAt(g,s)));}
 else {assert.deepEqual(e.effects.map(x=>x.seat),[spellId==='redline'?c:other(c)]);assert.ok(e.effects.every(x=>x.kind==='seat-status'));}
 assert.deepEqual(deriveCommittedVisuals({...ctx,view:'replay'},registry),[]);assert.deepEqual(deriveCommittedVisuals({...ctx,committed:false},registry),[]);assert.deepEqual(deriveCommittedVisuals({...ctx,nextSeq:ctx.nextSeq+1},registry),[]);
 assert.deepEqual(deriveCommittedVisuals(ctx,VISUAL_REGISTRY),[],'B1 still inactive in central registry');
 const denied=newGame(c==='w'?kit:'volt',c==='b'?kit:'volt',fenFor(fen,c),{rapid:false}),before=snap(denied,intent);assert.equal(playSpell(denied,spellId,intent.from,intent.to),false);assert.deepEqual(deriveCommittedVisuals({...ctx,before,after:snap(denied,intent),committed:false},registry),[]);
});
const rot=(s,i)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let j=0;j<i;j++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
const seat=(r,i)=>FOUR_SEATS[(r+i)%4];const u=(r,type)=>({r,type});
const kings={h1:u(0,'k'),n8:u(1,'k'),g14:u(2,'k'),a7:u(3,'k')};
function fourFixture(kit,i,mode,pieces,rapid=true,extraKits={}){return createFourPosition({board:Object.fromEntries(Object.entries({...kings,...pieces}).filter(([,p])=>p).map(([s,p])=>[rot(s,i),{id:s,seat:seat(p.r,i),type:p.type,moved:true}])),mode,topology:'cross',turn:seat(0,i),kits:{[seat(0,i)]:kit,...Object.fromEntries(Object.entries(extraKits).map(([r,k])=>[seat(Number(r),i),k]))},rapid,experimentalKits:true});}
const fourIntent=(i,spellId,from,to=from)=>({kind:'spell',spellId,from:rot(from,i),to:rot(to,i)});
function fourContext(g,intent){const before=JSON.stringify(g),r=applyFourAction(g,intent);assert.equal(JSON.stringify(g),before);assert.ok(r.ok,JSON.stringify({intent,code:r.code}));return {ctx:{board:'four',view:'live',committed:true,actor:g.turn,before:g,after:r.state,intent,events:r.events,previousSeq:0,nextSeq:1},r};}
const caseFour=[
 ['frost','avalanche','f6','f6','immobile',{f6:u(0,'n'),g6:u(0,'p'),f7:u(1,'n'),e6:u(2,'n'),g7:u(3,'p')},['g6','f7','e6','g7'],null],
 ['loki','disarm','h1','h1','rangeCap',{e5:u(0,'p'),g6:u(1,'n')},null,null],
 ['rhino','stomp','f5','f5','immobile',{f5:u(0,'p'),d6:u(1,'n'),h6:u(3,'p'),f7:u(2,'p'),f8:u(1,'n')},['d6','h6','f7'],['d6','h6']],
 ['oberon','reckoning','f5','f5','immobile',{f5:u(0,'r'),f6:u(1,'n'),e5:u(2,'p'),h5:u(3,'n'),g6:u(1,'p')},['f6','e5'],['f6']],
 ['banshee','silence','h1','h1','silence',{m8:u(1,'n'),g13:u(2,'p'),b7:u(3,'p')},null,null],
 ['nyx','chaos','h1','h1','noCapture',{e6:u(1,'n'),f6:u(1,'p'),i5:u(3,'n'),i6:u(3,'p'),h8:u(2,'n'),i8:u(2,'p'),d4:u(0,'p'),e5:u(0,'p'),g4:u(0,'p'),f7:u(0,'p'),m8:u(1,'p'),k10:u(1,'n'),l10:u(3,'n')},['e6','f6','i5','i6','h8','i8','m8'],['e6','f6','i5','i6','m8']],
 ['garuda','talons','f6','g4','retreatLock',{f4:u(0,'r'),f6:u(1,'n'),g4:u(3,'p'),e4:u(2,'p')},['f6','g4'],null],
 ['gauss','redline','h1','h1','moveBoost',{e5:u(0,'p'),f5:u(0,'r')},null,null]
];
for(const [kit,spellId,from,to,status,pieces,ffa,teams] of caseFour)for(const mode of FOUR_MODES)for(let i=0;i<4;i++)test(`B1 four ${kit} ${mode} rotation ${i}: true cast exact ${status}`,()=>{
 const g=fourFixture(kit,i,mode,pieces),a=fourIntent(i,spellId,from,to),{ctx,r}=fourContext(g,a),v=deriveCommittedVisuals(ctx,registry);assert.deepEqual(deriveCommittedVisuals(ctx,FOUR_VISUAL_REGISTRY),v);assert.equal(v.length,1);const e=v[0];assert.equal(e.seat,seat(0,i));assert.equal(e.spellId,spellId);assert.ok(e.effects.every(x=>x.status===status&&x.source===seat(0,i)&&x.change==='grant'));
 if(ffa){const squares=(mode==='teams'&&teams?teams:ffa).map(s=>rot(s,i)).sort();assert.deepEqual(e.effects.map(x=>x.square).sort(),squares);assert.ok(e.effects.every(x=>x.kind==='status'&&x.id===r.state.board[x.square].id));}
 else{const victims=(spellId==='redline'?[0]:mode==='teams'?[1,3]:[1,2,3]).map(s=>seat(s,i)).sort();assert.deepEqual(e.effects.map(x=>x.seat).sort(),victims);assert.ok(e.effects.every(x=>x.kind==='seat-status'));}
 assert.deepEqual(deriveCommittedVisuals({...ctx,events:ctx.events.filter(e=>e.kind!=='spell')},registry),[]);assert.deepEqual(deriveCommittedVisuals({...ctx,committed:false},registry),[]);assert.deepEqual(deriveCommittedVisuals({...ctx,view:'replay'},registry),[]);assert.deepEqual(deriveCommittedVisuals(ctx,VISUAL_REGISTRY),[]);
 const refused=fourFixture(kit,i,mode,pieces,false),bad=applyFourAction(refused,a);assert.equal(bad.ok,false);assert.deepEqual(deriveCommittedVisuals({...ctx,before:refused,after:refused,committed:false,events:[]},registry),[]);
});

for(const c of ['w','b'])test(`B1 duel Oberon ${c}: real prior Sol beni, global Judgement does not create terrain`,()=>{
 const fen='7k/8/8/4n3/4Pp2/8/8/K7 w - - 0 1',g=newGame(c==='w'?'oberon':'volt',c==='b'?'oberon':'volt',fenFor(fen,c),{rapid:true}),t=s=>c==='w'?s:mirror(s);
 assert.ok(playSpell(g,'hallowed',t('e4')));assert.ok(playMove(g,t('h8'),t('h7')));const terrain=JSON.stringify(g.terrain),intent={kind:'spell',spellId:'reckoning',from:'global',to:'global'},ctx=duelContext(g,intent),v=deriveCommittedVisuals(ctx,registry);
 assert.equal(v.length,1);assert.deepEqual(v[0].effects.map(e=>e.square).sort(),[t('e5'),t('f4')].sort());assert.ok(v[0].effects.every(e=>e.kind==='status'&&e.id===g.ids[e.square]&&frozenAt(g,e.square)));assert.equal(JSON.stringify(g.terrain),terrain);
});
for(const mode of FOUR_MODES)for(let i=0;i<4;i++)test(`B1 four Oberon ${mode} rotation ${i}: real Hallowed then global Reckoning`,()=>{
 const parts=caseFour.find(x=>x[0]==='oberon')[5];let g=fourFixture('oberon',i,mode,parts);g=fourContext(g,fourIntent(i,'hallowed','g5')).r.state;
 for(let tick=0;g.turn!==seat(0,i)&&tick<3;tick++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from].type==='k'&&!g.board[a.to]);assert.ok(m);const r=applyFourAction(g,m);assert.ok(r.ok);g=r.state;}
 assert.equal(g.turn,seat(0,i));const zone=JSON.stringify(g.blessedZones),{ctx,r}=fourContext(g,fourIntent(i,'reckoning','h1')),v=deriveCommittedVisuals(ctx,registry);assert.equal(v.length,1);assert.ok(v[0].effects.every(e=>e.kind==='status'&&e.id===r.state.board[e.square].id));assert.deepEqual(v[0].effects.map(e=>e.square).sort(),(mode==='teams'?['f6','h5']:['f6','h5','e5']).map(s=>rot(s,i)).sort());assert.equal(JSON.stringify(r.state.blessedZones),zone);
});
test('B1 duel Frost real Trinity pawn immunity is not a phantom halo',()=>{
 const g=newGame('frost','trinity','8/8/5k2/4p3/3NP3/8/8/K7 w - - 0 1',{rapid:true}),ctx=duelContext(g,{kind:'spell',spellId:'avalanche',from:'d4',to:'d4'}),v=deriveCommittedVisuals(ctx,registry);
 assert.equal(frozenAt(g,'e5'),false);assert.equal(frozenAt(g,'e4'),true);assert.deepEqual(v[0].effects.map(e=>e.square),['e4']);
});
for(const mode of FOUR_MODES)test(`B1 four Frost real Trinity hostile immunity vs partner ${mode}`,()=>{
 const g=fourFixture('frost',0,mode,{g14:null,g8:u(2,'k'),f7:u(2,'p'),e6:u(0,'b')},true,{2:'trinity'}),{ctx,r}=fourContext(g,fourIntent(0,'avalanche','e6')),v=deriveCommittedVisuals(ctx,registry);
 if(mode==='teams'){assert.equal(v.length,1);assert.deepEqual(v[0].effects.map(e=>e.id),[r.state.board.f7.id]);}else assert.deepEqual(v,[]);
});
test('B1 duel Nyx Chaos true noCapture status ignores Inaros immune heavy unit',()=>{
 const g=newGame('nyx','inaros','7k/8/8/4rp2/8/8/4P3/K7 w - - 0 1',{rapid:true}),ctx=duelContext(g,{kind:'spell',spellId:'chaos',from:'global',to:'global'}),v=deriveCommittedVisuals(ctx,registry);assert.equal(v.length,1);assert.deepEqual(v[0].effects.map(e=>e.square),['f5']);
});
for(const mode of FOUR_MODES)test(`B1 four Nyx Chaos true noCapture effect ignores immune Inaros heavy ${mode}`,()=>{
 const g=fourFixture('nyx',0,mode,{e6:u(1,'r'),f6:u(1,'p'),e5:u(0,'p')},true,{1:'inaros'}),{ctx,r}=fourContext(g,fourIntent(0,'chaos','h1')),v=deriveCommittedVisuals(ctx,registry);assert.equal(v.length,1);assert.deepEqual(v[0].effects.map(e=>e.square),['f6']);assert.ok(r.state.statusBook?.e6?.some(x=>x.kind==='noCapture'),'book may record inactive malus, but renderer must not announce it');
});
test('B1 Garuda true repeated target yields one effect in duel and four',()=>{
 const g=newGame('garuda','volt','7k/8/3n4/8/3R1p2/8/8/K7 w - - 0 1',{rapid:true}),i={kind:'spell',spellId:'talons',from:'d6',to:'d6'},v=deriveCommittedVisuals(duelContext(g,i),registry);assert.deepEqual(v[0].effects.map(e=>e.square),['d6']);
 const q=fourFixture('garuda',0,'teams',{f4:u(0,'r'),f6:u(1,'n'),g4:u(3,'p')}),{ctx}=fourContext(q,fourIntent(0,'talons','f6','f6')),w=deriveCommittedVisuals(ctx,registry);assert.deepEqual(w[0].effects.map(e=>e.square),['f6']);
});
test('B1 final real ID, source-scoped event and matching status all required; late unrelated rows stay static',()=>{
 const g=fourFixture('frost',0,'ffa',{f6:u(0,'n'),g6:u(1,'p')}),{ctx}=fourContext(g,fourIntent(0,'avalanche','f6')),v=deriveCommittedVisuals(ctx,registry);assert.equal(v[0].effects.length,1);const id=v[0].effects[0].id;
 const noEffect={...ctx,events:ctx.events.filter(e=>e.kind!=='effect')};assert.deepEqual(deriveCommittedVisuals(noEffect,registry),[]);
 const otherSource={...ctx,events:ctx.events.map(e=>e.kind==='effect'?{...e,source:'w'}:e)};assert.deepEqual(deriveCommittedVisuals(otherSource,registry),[]);
 const noRow=structuredClone(ctx.after);delete noRow.statusBook[id];assert.deepEqual(deriveCommittedVisuals({...ctx,after:noRow},registry),[]);
 const wrong=structuredClone(ctx.after);wrong.board.g6.id='wrong:id';assert.deepEqual(deriveCommittedVisuals({...ctx,after:wrong},registry),[]);
 const dup={...ctx,events:[...ctx.events,...ctx.events.filter(e=>e.kind==='effect')]};assert.equal(deriveCommittedVisuals(dup,registry)[0].effects.length,1);
 const duel=newGame('frost','volt','7k/8/8/4n3/3N4/8/8/K7 w - - 0 1',{rapid:true}),d=duelContext(duel,{kind:'spell',spellId:'avalanche',from:'d4',to:'d4'}),fake=structuredClone(d.after);fake.pieces.find(p=>p.square==='e5').id='wrong:id';assert.deepEqual(deriveCommittedVisuals({...d,after:fake},registry),[]);
 assert.deepEqual(deriveCommittedVisuals({...d,after:{...d.after,entry:{type:'spell',id:'avalanche',color:'b'}}},registry),[]);
});

for(const mode of FOUR_MODES)test(`B1 four Frost real Ember Immolation does not present inactive freeze ${mode}`,()=>{
 let g=fourFixture('frost',0,mode,{f6:u(0,'n'),g6:u(0,'p'),f7:u(1,'p')},true,{1:'ember'});
 const start=fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from].type==='k'&&!g.board[a.to]);assert.ok(start);let r=applyFourAction(g,start);assert.ok(r.ok);g=r.state;assert.equal(g.turn,'e');
 r=applyFourAction(g,fourIntent(0,'immolate','f7'));assert.ok(r.ok);g=r.state;
 for(let tick=0;g.turn!=='s'&&tick<3;tick++){const m=fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.from].type==='k'&&!g.board[a.to]);assert.ok(m);r=applyFourAction(g,m);assert.ok(r.ok);g=r.state;}
 assert.equal(g.turn,'s');assert.equal(g.emberState.e.immolationId,g.board.f7.id);
 const {ctx}=fourContext(g,fourIntent(0,'avalanche','f6'));const v=deriveCommittedVisuals(ctx,registry);assert.equal(v.length,1);assert.deepEqual(v[0].effects.map(e=>e.square),['g6']);
});
