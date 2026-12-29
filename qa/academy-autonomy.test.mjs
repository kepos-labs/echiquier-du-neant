import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs';
import {loadAcademyRegistry,resolveAcademyPower} from '../public/echiquier/academy-core.mjs';
import {AUTONOMY_PUZZLES,getAutonomyPuzzle,evaluateAutonomyPosition,chooseAutonomyReply,createAutonomyProgress,AUTONOMY_STORAGE_KEY} from '../public/echiquier/academy-autonomy.mjs';
import {createTutorialController} from '../public/echiquier/tutorial.mjs';
const registry=await loadAcademyRegistry();
const M=(from,to,promotion)=>({kind:'move',from,to,promotion});
const S=(id,from,to)=>({kind:'spell',id,from,to});
const play=(g,a)=>a.kind==='move'?E.playMove(g,a.from,a.to,a.promotion):E.playSpell(g,a.id,a.from,a.to);
const paths={
 'mag-front':[S('pull','c6','c4')], 'mag-cordon':[M('c3','d3')],
 'mag-capture':[S('pull','e6','e4'),M('d3','e4')],
 'mag-exchange':[S('crush','d6','e6'),M('c5','d6'),M('d6','d7')],
 'volt-front':[S('speed','d2','c4')], 'volt-traverse':[M('a4','c4')],
 'volt-contour':[S('shield','a1','b2'),M('b2','b5')],
 'volt-jump':[S('discharge','c1','c3'),M('c3','e4'),M('e4','f6')],
 'excal-front':[S('dash','c2','c5')], 'excal-check':[S('blade','d3','e2')],
 'excal-parade':[M('d4','d5'),M('d5','d3')],
 'excal-promote':[S('dash','d2','d5'),M('d5','d6'),M('d6','d7'),M('d7','d8','q')]
};
const alternatives={
 'mag-front':[S('pull','e6','e4')],
 'mag-exchange':[S('crush','e6','d6'),M('c5','d6'),M('d6','d7')],
 'volt-front':[S('speed','d2','e4')], 'volt-traverse':[M('a4','d4')],
 'volt-contour':[M('a1','a5'),M('a5','b5')],
 'excal-front':[S('dash','e2','e5')],
 'excal-promote':[S('dash','d2','d5'),M('d5','d6'),M('d6','d7'),M('d7','d8','r')]
};
function solve(p,path){
 const g=p.createGame(),original=E.snapshot(g);
 assert.deepEqual(E.snapshot(p.createGame()),original);
 assert.equal(evaluateAutonomyPosition(p,g).status,'continue',p.id+' cannot pass at start');
 for(const [i,a] of path.entries()){
  assert.ok(play(g,a),p.id+' learner '+JSON.stringify(a));
  const before=E.snapshot(g),v=evaluateAutonomyPosition(p,g);
  assert.deepEqual(E.snapshot(g),before,p.id+' pure predicate');
  if(i===path.length-1){assert.equal(v.status,'success',p.id+' reached state '+JSON.stringify(v));break;}
  assert.equal(v.status,'continue',p.id+' premature result '+JSON.stringify(v));
  const r=chooseAutonomyReply(p,g);
  assert.ok(r,p.id+' legal black reply');
  assert.deepEqual(E.snapshot(g),before,'reply selection pure');
  assert.deepEqual(chooseAutonomyReply(p,g),r,'reply deterministic');
  assert.ok(play(g,{kind:'move',...r}),'actual reply is legal');
  assert.equal(g.chess.turn(),'w');
 }
}
test('12 independent state puzzles across 3 starters and 3 non-locking levels',()=>{
 assert.equal(AUTONOMY_PUZZLES.length,12);
 assert.deepEqual(new Set(AUTONOMY_PUZZLES.map(p=>p.frameId)),new Set(['mag','volt','excalibur']));
 for(const frame of ['mag','volt','excalibur']){
  const ps=AUTONOMY_PUZZLES.filter(p=>p.frameId===frame);
  assert.equal(ps.length,4);assert.deepEqual(new Set(ps.map(p=>p.level)),new Set([1,2,3]));
 }
 for(const p of AUTONOMY_PUZZLES){assert.equal(getAutonomyPuzzle(p.id),p);assert.equal(p.hints.length,2);assert.ok(p.title&&p.objective&&p.maxTurns<=5);assert.ok(paths[p.id]);solve(p,paths[p.id]);}
 for(const [id,path] of Object.entries(alternatives))solve(getAutonomyPuzzle(id),path);
 assert.equal(getAutonomyPuzzle('unknown'),null);
});
test('all 201 published powers resolve to the actual expected Academy exercise; invalid pair fails closed',()=>{
 let count=0;
 for(const [frame,def] of Object.entries(E.FRAMES))for(const spell of def.spells){
  const found=resolveAcademyPower(registry,frame,spell.id);
  assert.ok(found,frame+':'+spell.id);assert.equal(found.lesson.id,frame);
  assert.equal(found.step.expectedMode,'spell');assert.equal(found.step.expectedSpell,spell.id);
  assert.equal(found.lesson.steps[found.index],found.step);count++;
 }
 assert.equal(count,201);assert.equal(resolveAcademyPower(registry,'mag','blade'),null);
 assert.equal(resolveAcademyPower(registry,'__proto__','blade'),null);
 assert.equal(resolveAcademyPower(registry,'volt',null),null);
 assert.equal(registry.list.reduce((n,l)=>n+l.steps.length,0),341);
});
function storage(initial={}){const data=new Map(Object.entries(initial));return{data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}}
test('autonomy progress counts only valid puzzle IDs, isolated from existing modules, profile and replay',()=>{
 const s=storage({'echiquier-du-neant.academy.v1':'existing','profile':'existing','replay':'existing'});
 const p=createAutonomyProgress(s);
 assert.deepEqual(p.snapshot(),[]);assert.equal(p.mark('unknown'),false);assert.equal(p.mark('mag-front'),true);
 p.mark('mag-front');assert.deepEqual(p.snapshot(),['mag-front']);
 assert.deepEqual(createAutonomyProgress(s).snapshot(),['mag-front']);assert.equal(s.data.size,4);
 assert.equal(s.data.get('echiquier-du-neant.academy.v1'),'existing');assert.equal(s.data.get('profile'),'existing');assert.equal(s.data.get('replay'),'existing');
 const invalid=storage({[AUTONOMY_STORAGE_KEY]:JSON.stringify({version:1,complete:['mag-front','mag-front','bogus',null]})});assert.deepEqual(createAutonomyProgress(invalid).snapshot(),['mag-front']);
});
function harness(st=storage(),allowed=true){
 let game=null;
 const c=createTutorialController({isDiscoveryTrack:()=>allowed,isAcademyTrack:()=>allowed,academyStorage:st,academyRegistry:registry,getGame:()=>game,loadGame:g=>game=g,applyReply:r=>E.playMove(game,r.from,r.to,r.promotion),onExit:()=>{game=null;},doc:null,reducedMotion:()=>true});
 return{c,st,game:()=>game};
}
test('autonomy permits every legal move and power, optional hints do not change actions, wrong legal action fails by state',()=>{
 const {c,game,st}=harness();
 assert.ok(c.startAutonomy('mag-front'));assert.equal(c.getState().mode,'autonomy');assert.equal(c.isGuided(),false);assert.equal(c.getState().hintLevel,0);
 const moves=E.normalMoves(game()),spells=E.spellActions(game(),'pull');
 assert.ok(moves.length&&spells.length);assert.equal(c.allowedActions('move',null,moves),moves);assert.equal(c.allowedActions('spell','pull',spells),spells);
 assert.ok(c.revealAutonomyHint());assert.equal(c.getState().hintLevel,1);assert.ok(c.revealAutonomyHint());assert.equal(c.getState().hintLevel,2);assert.equal(c.revealAutonomyHint(),false);
 const wrong=moves.find(a=>a.from==='a1');assert.ok(play(game(),{kind:'move',...wrong}));c.onActionCommitted(game());assert.equal(c.getState().status,'retry');assert.equal(st.data.size,0);
 c.resetCurrentStep();assert.equal(c.getState().hintLevel,0);assert.ok(play(game(),paths['mag-front'][0]));c.onActionCommitted(game());assert.equal(c.getState().status,'autonomy_done');assert.deepEqual(c.getAutonomyProgress(),['mag-front']);assert.deepEqual(c.getAcademyProgress(),{});assert.equal(st.data.size,1);
 c.exit();assert.equal(c.isActive(),false);assert.equal(c.isGuided(),false);
});
test('multi-turn autonomy automatically replies and only validates a real state goal, reset without spoilers',()=>{
 const {c,game}=harness();c.startAutonomy('mag-capture');
 assert.ok(play(game(),paths['mag-capture'][0]));c.onActionCommitted(game());
 assert.equal(c.getState().status,'playing');assert.equal(game().chess.turn(),'w');assert.equal(game().log.length,2);
 assert.ok(play(game(),paths['mag-capture'][1]));c.onActionCommitted(game());assert.equal(c.getState().status,'autonomy_done');
 assert.deepEqual(c.getAutonomyProgress(),['mag-capture']);
 c.replayCurrentLesson();assert.equal(c.getState().status,'playing');assert.equal(game().log.length,0);
 assert.equal(c.getState().hintLevel,0);
});
test('direct power starts exact step rather than earliest unfinished, validates only that exercise, refuses invalid or forbidden entry',async()=>{
 const {c,game}=harness();
 assert.equal(await c.openAcademyPower('mag','blade'),false);assert.equal(c.isActive(),false);
 assert.ok(await c.openAcademyPower('volt','discharge'));const found=resolveAcademyPower(registry,'volt','discharge');
 assert.equal(c.getState().stepIndex,found.index);assert.equal(c.getState().mode,'academy');assert.equal(c.isGuided(),true);
 assert.ok(play(game(),{kind:'spell',id:found.step.solution.spellId,from:found.step.solution.from,to:found.step.solution.to}));c.onActionCommitted(game());
 assert.deepEqual(c.getAcademyProgress().volt,[found.step.id]);assert.deepEqual(c.getAutonomyProgress(),[]);
 const blocked=harness(storage(),false);assert.equal(await blocked.c.openAcademyPower('mag','pull'),false);assert.equal(blocked.c.startAutonomy('mag-front'),false);
});

test('controller handles every solution and alternate without substituting a board or validating another exercise',()=>{
 for(const [id,path] of [...Object.entries(paths),...Object.entries(alternatives)]){
  const {c,game,st}=harness();
  c.startAutonomy(id);
  const sameGame=game();
  for(const [i,a] of path.entries()){
   assert.ok(play(game(),a),id);
   c.onActionCommitted(game());
   assert.equal(game(),sameGame,id+' same canonical object');
   assert.equal(c.getState().status,i===path.length-1?'autonomy_done':'playing',id);
  }
  assert.deepEqual(c.getAutonomyProgress(),[id]);assert.deepEqual(c.getAcademyProgress(),{});
  assert.equal(st.data.size,1);
 }
});
test('a cancelled deterministic reply never acts on a replacement puzzle',async()=>{
 let game=null,replyCalls=0;
 const c=createTutorialController({isAcademyTrack:()=>true,isDiscoveryTrack:()=>true,academyStorage:storage(),academyRegistry:registry,getGame:()=>game,loadGame:g=>game=g,applyReply:r=>{replyCalls++;return E.playMove(game,r.from,r.to,r.promotion)},onExit:()=>{game=null},doc:null,replyDelayMs:20,reducedMotion:()=>false});
 assert.ok(c.startAutonomy('mag-capture'));assert.ok(play(game,paths['mag-capture'][0]));c.onActionCommitted(game);
 assert.equal(c.getState().status,'waiting_reply');assert.equal(c.isInputLocked(),true);assert.deepEqual(c.allowedActions('move',null,[{from:'h8',to:'g8'}]),[]);
 c.replayCurrentLesson();const reset=E.snapshot(game);await new Promise(r=>setTimeout(r,45));
 assert.equal(replyCalls,0);assert.deepEqual(E.snapshot(game),reset);assert.equal(c.getState().status,'playing');c.cleanup();
});


test('Parade requires a classical capture followed by the classical retreat, not just the final arrangement',()=>{
 const p=getAutonomyPuzzle('excal-parade');
 for(const path of [[M('d4','d3'),S('blade','d3','d5')],[S('blade','d4','d5'),M('d4','d3')]]){
  const g=p.createGame();
  assert.ok(play(g,path[0]));assert.equal(evaluateAutonomyPosition(p,g).status,'continue');
  const r=chooseAutonomyReply(p,g);assert.ok(r);assert.ok(play(g,{kind:'move',...r}));
  assert.ok(play(g,path[1]));assert.equal(evaluateAutonomyPosition(p,g).status,'retry','non-classical or reverse-order solution must not earn Parade');
 }
 solve(p,paths['excal-parade']);
});

test('promotion also succeeds after a classical opening and with all four promotions',()=>{
 const p=getAutonomyPuzzle('excal-promote');
 for(const promotion of ['q','r','b','n'])solve(p,[M('d2','d4'),S('dash','d4','d7'),M('d7','d8',promotion)]);
 assert.match(p.hints[0],/trois cases/i);
 assert.ok(!p.hints[0].includes('au départ'),'hint must not prescribe an unnecessary initial dash');
});

test('autonomy progress accumulates across already-open tabs and merges fresh reads',()=>{
 const s=storage(),a=createAutonomyProgress(s),b=createAutonomyProgress(s);
 assert.ok(a.mark('mag-front'));assert.ok(b.mark('volt-front'));
 assert.deepEqual(a.snapshot(),['mag-front','volt-front']);assert.ok(a.has('volt-front'));
 assert.deepEqual(b.snapshot(),['mag-front','volt-front']);
 assert.deepEqual(createAutonomyProgress(s).snapshot(),['mag-front','volt-front']);
});

test('autonomy progress does not overwrite unknown or unreadable local data',()=>{
 const invalid=JSON.stringify({version:2,complete:['mag-front'],other:'keep'}),s=storage({[AUTONOMY_STORAGE_KEY]:invalid}),p=createAutonomyProgress(s);
 assert.ok(p.mark('volt-front'));assert.deepEqual(p.snapshot(),['volt-front']);assert.ok(p.storageIssue());
 assert.equal(s.data.get(AUTONOMY_STORAGE_KEY),invalid,'preserve incompatible bytes');
 let writes=0,broken=true;const transient={getItem:()=>{if(broken)throw Error('unavailable');return null;},setItem:()=>{writes++;}};
 const q=createAutonomyProgress(transient);assert.ok(q.mark('mag-front'));assert.equal(writes,0,'a failed read cannot authorize an overwrite');
 broken=false;assert.ok(q.mark('mag-front'));assert.equal(writes,1,'a repeated successful mark can persist previously local progress');
});

test('autonomy storage event reconciles divergent successful marks without looping',()=>{
 const s=storage(),a=createAutonomyProgress(s),b=createAutonomyProgress(s);
 a.mark('mag-front');const stale=JSON.stringify({version:1,complete:['volt-front','invalid']});
 // Model concurrent writers that both read the old value before writing.
 s.data.set(AUTONOMY_STORAGE_KEY,stale);
 a.syncStorage(stale);assert.deepEqual(createAutonomyProgress(s).snapshot(),['mag-front','volt-front']);
 const prior=s.data.get(AUTONOMY_STORAGE_KEY);b.syncStorage(prior);assert.equal(s.data.get(AUTONOMY_STORAGE_KEY),prior);
 assert.deepEqual(b.snapshot(),['mag-front','volt-front']);
});


test('explicit storage purge clears only autonomy memory and never rewrites the deleted key',()=>{
 const s=storage({profile:'keep','echiquier-du-neant.academy.v1':'keep'}),a=createAutonomyProgress(s),b=createAutonomyProgress(s);
 a.mark('mag-front');assert.deepEqual(b.snapshot(),['mag-front']);
 s.data.delete(AUTONOMY_STORAGE_KEY);assert.ok(b.syncStorage(null));assert.deepEqual(b.snapshot(),[]);
 assert.equal(s.data.has(AUTONOMY_STORAGE_KEY),false);
 b.mark('volt-front');const fresh=s.data.get(AUTONOMY_STORAGE_KEY);
 assert.deepEqual(b.snapshot(),['volt-front']);
 // The tab that performed removal does not receive its own event. The
 // subsequent event indicates recreation from absent, not a merge update.
 a.syncStorage(fresh,null);assert.deepEqual(a.snapshot(),['volt-front']);
 assert.deepEqual(createAutonomyProgress(s).snapshot(),['volt-front']);
 assert.equal(s.data.get('profile'),'keep');assert.equal(s.data.get('echiquier-du-neant.academy.v1'),'keep');
});

test('direct observation of an explicitly removed key does not resurrect old successes',()=>{
 const s=storage(),p=createAutonomyProgress(s);p.mark('mag-front');
 s.data.delete(AUTONOMY_STORAGE_KEY);
 assert.deepEqual(p.snapshot(),[]);assert.equal(s.data.has(AUTONOMY_STORAGE_KEY),false);
 p.mark('volt-front');assert.deepEqual(createAutonomyProgress(s).snapshot(),['volt-front']);
});

test('storage read/write failures and an older creation event preserve unsaved local successes',()=>{
 let raw=null,canRead=true,canWrite=true;
 const s={getItem:()=>{if(!canRead)throw Error('offline');return raw;},setItem:(k,v)=>{if(!canWrite)throw Error('full');raw=v;}};
 const p=createAutonomyProgress(s);p.mark('mag-front');const prior=raw;
 canRead=false;p.mark('volt-front');assert.deepEqual(p.snapshot(),['mag-front','volt-front']);
 canRead=true;canWrite=false;
 // A delayed creation event with the same previously persisted contents is
 // not a purge, even if a separate completion failed to save.
 p.syncStorage(prior,null);assert.deepEqual(p.snapshot(),['mag-front','volt-front']);
 assert.equal(raw,prior);assert.ok(p.storageIssue());
 canWrite=true;p.mark('volt-front');assert.deepEqual(JSON.parse(raw).complete,['mag-front','volt-front']);
});


test('a queued pre-purge write event cannot recreate a key that is now absent',()=>{
 const s=storage(),p=createAutonomyProgress(s);
 p.mark('mag-front');const old=s.data.get(AUTONOMY_STORAGE_KEY);
 s.data.delete(AUTONOMY_STORAGE_KEY);
 p.syncStorage(old,null);
 assert.deepEqual(p.snapshot(),[]);assert.equal(s.data.has(AUTONOMY_STORAGE_KEY),false);
});
