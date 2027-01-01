import test from 'node:test';
import assert from 'node:assert/strict';
import {createVisualRegistry} from '../public/echiquier/ultimate-vfx-registry.mjs';
import {createUltimateBatchMotion} from '../public/echiquier/ultimate-vfx-batch-motion.mjs';
const signatures=createVisualRegistry([{id:'c0fixture',kitIds:['fixture'],signatures:[{kitId:'fixture',spellId:'trial',stages:['cast'],limits:{transfer:3,destroy:3,'remote-capture':3,absorbed:1,link:2,anchor:2,status:3,terrain:2},values:{status:['immobile'],terrain:['flood']},appearance:{color:'#bb9977',motif:'cFixture',duration:400}}],observeDuel:()=>null,deriveFour:()=>[],deriveDuel:()=>[]}]).signatures;
function fixture(){
 const callbacks=new Map(),animations=[],media={matches:false,addEventListener(){},removeEventListener(){}},win={matchMedia:()=>media,addEventListener(){},removeEventListener(){}};
 const doc={defaultView:win,timeline:{currentTime:42},addEventListener:(k,fn)=>callbacks.set(k,fn),removeEventListener:k=>callbacks.delete(k),createElement:()=>element(0)};
 const element=x=>({ownerDocument:doc,isConnected:true,dataset:{},style:{},children:[],getBoundingClientRect:()=>({left:x,top:0,width:40,height:40}),classList:{add(){},remove(){}},setAttribute(){},append(e){this.children.push(e);e.parentElement=this},remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this)},animate(frames,opts){let finish;const a={target:this,frames,opts,finished:new Promise(r=>finish=r),cancel(){this.canceled=true;finish()},finish};animations.push(a);return a;}});
 const board=element(0),squares=new Map(),pieces=new Map();
 for(const [i,s,id] of [[0,'a1','B'],[1,'b1','A'],[2,'c1',null],[3,'d1','C'],[4,'e1',null]]){const cell=element(i*40),btn=element(i*40);cell.append(btn);board.append(cell);squares.set(s,btn);if(id){const p=element(i*40);p.dataset.vfxPieceId=id;btn.append(p);pieces.set(id,p);}}
 const ctl=createUltimateBatchMotion(board,{getSquare:s=>squares.get(s),getPiece:s=>s.children[0],getPieceSquare:id=>[...squares].find(([s,b])=>b.children[0]?.dataset.vfxPieceId===id)?.[0],signatures});
 return {board,squares,pieces,animations,ctl,callbacks};
}
const env=effects=>[{seat:'w',spellId:'trial',stage:'cast',effects}];
test('C0 composed swap, status, destruction, link and terrain use only exact final IDs, one animation per moved unit',()=>{
 const f=fixture(),effects=[{kind:'transfer',id:'A',from:'a1',to:'b1',transport:'swap'},{kind:'transfer',id:'B',from:'b1',to:'a1',transport:'swap'},{kind:'status',id:'A',square:'b1',status:'immobile',source:'w',change:'grant'},{kind:'destroy',id:'dead',square:'c1',sourceSquare:'d1',attackerId:'C'},{kind:'link',ids:['A','C'],source:'w',change:'mark'},{kind:'terrain',square:'e1',terrain:'flood',source:'w',change:'place'}];
 assert.equal(f.ctl.playBatch(env(effects)),true);assert.deepEqual([...f.ctl.ownedIds()].sort(),['A','B']);
 assert.equal(f.animations.filter(a=>a.target===f.pieces.get('A')).length,1);assert.equal(f.animations.filter(a=>a.target===f.pieces.get('B')).length,1);assert.equal(f.animations.filter(a=>a.target===f.pieces.get('C')).length,0);
 assert.equal(f.animations.filter(a=>a.target.dataset.ultimateVfxId==='dead').length,0);assert.ok(f.animations.every(a=>a.opts.duration===400));
 f.ctl.cancel();assert.equal(f.board.dataset.ultimateBatchActive,undefined);assert.equal(f.ctl.ownedIds().size,0);assert.ok(f.animations.every(a=>a.canceled));
});
test('C0 wrong final ID, missing link target, surviving destruction target, repeated transform and no-capture are fail-closed',()=>{
 const f=fixture();for(const effects of [
 [{kind:'transfer',id:'A',from:'a1',to:'d1'}],
 [{kind:'link',ids:['A','notThere'],source:'w',change:'mark'}],
 [{kind:'destroy',id:'A',square:'b1'}],
 [{kind:'remote-capture',id:'A',from:'a1',to:'b1'}],
 [{kind:'transfer',id:'A',from:'a1',to:'b1'},{kind:'transfer',id:'A',from:'c1',to:'b1'}],
 [{kind:'absorbed',id:'A',square:'c1'}]
 ])assert.equal(f.ctl.playBatch(env(effects)),false);
 assert.equal(f.animations.length,0);
});
test('C0 teleport uses endpoints and no invented path, absorbed marks real surviving target without transform',()=>{
 const f=fixture();assert.ok(f.ctl.playBatch(env([{kind:'transfer',id:'C',from:'a1',to:'d1',transport:'teleport'},{kind:'absorbed',id:'A',square:'b1'}])));
 const a=f.animations.find(a=>a.target===f.pieces.get('C'));assert.ok(a);assert.ok(!a.frames.some(frame=>String(frame.transform).includes('translate')));assert.equal(f.animations.filter(a=>a.target===f.pieces.get('A')).length,0);f.ctl.cancel();
});
