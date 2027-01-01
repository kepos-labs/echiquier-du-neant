import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons} from '../public/echiquier/academy-p3.mjs';
import {playSpell} from '../public/echiquier/engine.mjs';
import {snapshotDuelUltimate} from '../public/echiquier/ultimate-vfx-duel.mjs';
import {createVisualRegistry,deriveCommittedVisuals} from '../public/echiquier/ultimate-vfx-registry.mjs';
import {sanitizeVisualBatch} from '../public/echiquier/ultimate-vfx-schema.mjs';
import {createUltimateBatchCursor} from '../public/echiquier/ultimate-vfx-batch-cursor.mjs';
import {createFourPosition,applyFourAction} from '../public/echiquier/four-engine.mjs';
import {createUltimateBatchMotion} from '../public/echiquier/ultimate-vfx-batch-motion.mjs';
const spec={kitId:'protea',spellId:'anchor',stages:['cast','bonus','trigger','return'],bonusIds:['anchorRecall'],limits:{transfer:1,anchor:1,store:2,return:2,summon:2,revive:1,resource:2,cooldown:2,roll:1,status:1},values:{container:['balloon'],logical:['shadow'],resource:['charge'],slot:['fan'],decree:['strength'],status:['immobile']},appearance:{color:'#bb9977',motif:'anchor',duration:400}};
const episode=(ctx,stage='bonus',index)=>{const a=ctx.board==='duel'?ctx.before.pieces.find(p=>p.square===ctx.intent.from):ctx.before.board[ctx.intent.from];return [{seat:ctx.actor,spellId:'anchor',stage,effects:[{kind:'transfer',id:a.id,from:ctx.intent.from,to:ctx.intent.to,...(index===undefined?{}:{eventIndex:index})}]}];};
const slice={id:'d0fixture',kitIds:['protea'],signatures:[spec],observation:{},observeDuel:()=>null,deriveDuel:ctx=>episode(ctx),deriveFour:ctx=>episode(ctx,'bonus',ctx.events.findIndex(e=>e.kind==='bonus'))};
const registry=createVisualRegistry([slice]);
const stamp=(seq,extra={})=>({session:1,round:1,seq,committed:true,actor:'w',...extra});
test('D0 actual Academy anchor recall is a distinct same-ply public bonus commit; forged/undeclared bonus static',()=>{
 const step=lessons.find(l=>l.id==='protea').steps.find(s=>s.solution?.spellId==='anchorRecall'),intent=step.solution,g=step.createGame(),before=snapshotDuelUltimate(g);assert.ok(playSpell(g,intent.spellId,intent.from,intent.to));const after=snapshotDuelUltimate(g),ctx={board:'duel',view:'live',committed:true,actor:before.seat,previousSeq:before.seq,nextSeq:after.seq,before,after,intent};
 assert.equal(after.ply,before.ply);assert.equal(after.entry.bonus,true);assert.equal(after.seq,before.seq+1);assert.deepEqual(deriveCommittedVisuals(ctx,registry),episode(ctx));
 const wrong=[{intent:{...intent,spellId:'fan'}},{after:{...after,entry:{...after.entry,bonus:false}}},{after:{...after,ply:after.ply+1}},{nextSeq:ctx.nextSeq+1}];for(const patch of wrong)assert.deepEqual(deriveCommittedVisuals({...ctx,...patch},registry),[]);
 assert.throws(()=>createVisualRegistry([{...slice,signatures:[{...spec,bonusIds:[]}]}]));
 const cur=createUltimateBatchCursor({signatures:registry.signatures});cur.reset(stamp(0));assert.equal(cur.acceptBatch(stamp(1),deriveCommittedVisuals(ctx,registry)).length,1);assert.deepEqual(cur.acceptBatch(stamp(1),episode(ctx)),[]);
});
test('D0 actual native recall bonus requires exact event ordinal and same clock',()=>{
 const u=(seat,type)=>({seat,type,moved:true}),before=createFourPosition({board:{h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k'),e5:u('s','n')},mode:'teams',topology:'cross',turn:'s',kits:{s:'protea'},rapid:true,experimentalKits:true,heldKits:true});before.proteaState.s.anchor={pieceId:before.board.e5.id,square:'d5',expiresAt:before.turns.s+4};
 const intent={kind:'bonus',bonusId:'anchorRecall',from:'e5',to:'d5'},r=applyFourAction(before,intent);assert.ok(r.ok,JSON.stringify(r));const ctx={board:'four',view:'live',committed:true,actor:'s',previousSeq:0,nextSeq:1,before,after:r.state,intent,events:r.events};assert.equal(ctx.after.ply,before.ply);assert.ok(deriveCommittedVisuals(ctx,registry).length);
 const missingIndex=createVisualRegistry([{...slice,deriveFour:c=>episode(c)}]);assert.deepEqual(deriveCommittedVisuals(ctx,missingIndex),[]);
 assert.deepEqual(deriveCommittedVisuals({...ctx,intent:{...intent,bonusId:'thornstep'}},registry),[]);assert.deepEqual(deriveCommittedVisuals({...ctx,events:[]},registry),[]);
 const wrongClock={...ctx,after:{...ctx.after,ply:ctx.after.ply+1}};assert.deepEqual(deriveCommittedVisuals(wrongClock,registry),[]);
});
const env=(effects,extra={})=>[{seat:'w',spellId:'anchor',stage:'cast',effects,...extra}];
test('D0 conflicting storage/death and arrival cannot animate same ID or same departure',()=>{
 const s=registry.signatures,store={kind:'store',id:'A',from:'a1',container:'balloon',source:'w'},ret={kind:'return',id:'A',to:'b1',container:'balloon',source:'w'};
 assert.deepEqual(sanitizeVisualBatch(env([store,ret]),s,'w'),[]);assert.deepEqual(sanitizeVisualBatch(env([store,{...store,id:'B'}]),s,'w'),[]);assert.deepEqual(sanitizeVisualBatch(env([store,{kind:'transfer',id:'B',from:'a1',to:'c1'}]),s,'w'),[]);
 assert.equal(sanitizeVisualBatch(env([store,{...ret,id:'B'}]),s,'w').length,1);
});
function fixture(){
 const animations=[],media={matches:false,addEventListener(){},removeEventListener(){}},win={matchMedia:()=>media,addEventListener(){},removeEventListener(){}},doc={defaultView:win,timeline:{currentTime:42},addEventListener(){},removeEventListener(){},createElement:()=>element(0)};
 const element=x=>({ownerDocument:doc,isConnected:true,dataset:{},style:{},children:[],getBoundingClientRect:()=>({left:x,top:0,width:40,height:40}),classList:{add(){},remove(){}},setAttribute(){},append(e){this.children.push(e);e.parentElement=this},remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this)},animate(frames,opts){let finish;const a={target:this,frames,opts,finished:new Promise(r=>finish=r),cancel(){this.canceled=true;finish()},finish};animations.push(a);return a;}});
 const board=element(0),seat=element(0),squares=new Map(),pieces=new Map();seat.dataset.vfxSeat='w';
 for(const [i,s,id] of [[0,'a1',null],[1,'b1','A'],[2,'c1','B'],[3,'d1','C']]){const cell=element(i*40),btn=element(i*40);cell.append(btn);board.append(cell);squares.set(s,btn);if(id){const p=element(i*40);p.dataset.vfxPieceId=id;btn.append(p);pieces.set(id,p);}}
 const ctl=createUltimateBatchMotion(board,{getSquare:s=>squares.get(s),getPiece:s=>s.children[0],getPieceSquare:id=>[...squares].find(([s,b])=>b.children[0]?.dataset.vfxPieceId===id)?.[0],getSeatBadge:()=>seat,signatures:registry.signatures});
 return {board,seat,squares,pieces,animations,ctl};
}
test('D0 store has only exact departure, return/summon real final IDs; resource/cooldown and revealed dice are seat HUD only',()=>{
 const f=fixture(),effects=[{kind:'store',id:'gone',from:'a1',container:'balloon',source:'w'},{kind:'return',id:'A',to:'b1',container:'balloon',source:'w'},{kind:'summon',id:'B',to:'c1',logical:'shadow'},{kind:'revive',id:'C',graveId:'grave1',to:'d1'},{kind:'resource',name:'charge',before:3,after:1,change:'spent'},{kind:'cooldown',slot:'fan',before:3,after:1},{kind:'roll',dice:[1,6,3],decree:'strength'}];
 assert.ok(f.ctl.playBatch(env(effects)));assert.deepEqual([...f.ctl.ownedIds()].sort(),['A','B','C']);assert.ok(f.animations.filter(a=>a.target===f.pieces.get('A')).length===1);assert.ok(f.animations.filter(a=>a.target===f.pieces.get('B')).length===1);assert.ok(f.animations.filter(a=>a.target===f.pieces.get('C')).length===1);
 assert.equal(f.seat.children.length,1);const text=f.seat.children[0].textContent;assert.match(text,/1.*6.*3/);assert.match(text,/2/);assert.match(text,/FAN/i);assert.ok(f.animations.every(a=>a.target.dataset.ultimateBatchId!=='gone'));
 f.ctl.cancel();assert.equal(f.seat.children.length,0);assert.equal(f.board.dataset.ultimateBatchActive,undefined);
});
test('D0 invalid offboard, missing final arrival or incorrect seat card fail closed',()=>{
 const f=fixture();assert.equal(f.ctl.playBatch(env([{kind:'store',id:'A',from:'a1',container:'balloon',source:'w'}])),false);assert.equal(f.ctl.playBatch(env([{kind:'return',id:'wrong',to:'b1',container:'balloon',source:'w'}])),false);f.seat.dataset.vfxSeat='b';assert.equal(f.ctl.playBatch(env([{kind:'resource',name:'charge',before:3,after:1,change:'spent'}])),false);assert.equal(f.animations.length,0);
});
test('D0 Harrow actual clock-bound expiry has no event row: require reviewed stateStages declaration and exact scheduled state proof',()=>{
 const u=(seat,type)=>({seat,type,moved:true}),state=createFourPosition({board:{h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k'),e5:u('s','n')},mode:'teams',topology:'cross',turn:'s',kits:{s:'harrow'},rapid:true,experimentalKits:true,heldKits:true});
 let before=state;for(const intent of [{kind:'spell',spellId:'pact',from:'e5',to:'e5'},{kind:'move',from:'n8',to:'m8'},{kind:'move',from:'g14',to:'g13'}]){const r=applyFourAction(before,intent);assert.ok(r.ok);before=r.state;}
 const intent={kind:'move',from:'a7',to:'b7'},r=applyFourAction(before,intent);assert.ok(r.ok);assert.deepEqual(r.events.map(e=>e.kind),['move']);const after=r.state,id=before.board.e5.id;
 const signature={kitId:'harrow',spellId:'pact',stages:['cast','expiry'],limits:{status:1},values:{status:['noCapture']},appearance:{color:'#bb9977',motif:'pact',duration:400}},proof=c=>c.before.turn!== 's'&&c.after.turn==='s'&&c.before.statusBook[id].some(x=>x.kind==='absoluteGuard'&&x.source==='s'&&x.until===c.after.turns.s)&&!c.after.statusBook[id].some(x=>x.kind==='absoluteGuard')&&c.after.statusBook[id].some(x=>x.kind==='noCapture'&&x.source==='s'&&x.until===c.after.turns.s+1)?[{seat:'s',spellId:'pact',stage:'expiry',effects:[{kind:'status',id,square:'e5',status:'noCapture',source:'s',change:'grant'}]}]:[];
 const mk=signature=>createVisualRegistry([{id:'clockFixture',kitIds:['harrow'],signatures:[signature],observation:{},observeDuel:()=>null,deriveDuel:()=>[],deriveFour:proof}]);const ctx={board:'four',view:'live',committed:true,actor:before.turn,previousSeq:0,nextSeq:1,before,after,intent,events:r.events};assert.deepEqual(deriveCommittedVisuals(ctx,mk(signature)),[]);assert.deepEqual(deriveCommittedVisuals(ctx,mk({...signature,stateStages:['expiry']})),proof(ctx));assert.throws(()=>mk({...signature,stateStages:['bonus']}));assert.deepEqual(deriveCommittedVisuals({...ctx,committed:false},mk({...signature,stateStages:['expiry']})),[]);
});
