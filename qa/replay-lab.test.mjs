import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,normalMoves,spellActions,playMove,playSpell} from '../public/echiquier/engine.mjs';
import {createAiReplaySession,createAiReplayStore,AI_REPLAY_STORAGE_KEY} from '../public/echiquier/ai-replay.mjs';
import {verifyAiReplay,canonicalStateHash} from '../public/echiquier/ai-replay-verifier.mjs';
import {createReplayLab} from '../public/echiquier/replay-lab.mjs';
import {projectPublic} from '../public/echiquier/match-codec.mjs';

const move=(from,to,promotion)=>({kind:'move',from,to,...(promotion?{promotion}:{})});
const spell=(spellId,from,to=from)=>({kind:'spell',spellId,from,to});
function match(w='mag',b='volt',intents=[],fen){
 const g=newGame(w,b,fen,{rapid:true,seed:12345679});
 const db=new Map([['profile','unchanged']]);
 const store=createAiReplayStore({getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)});
 const s=createAiReplaySession({game:g,mode:'cpu',track:'discovery',customFen:!!fen,store,matchId:'replay-test'});
 for(const i of intents){
  const seat=g.chess.turn();
  assert.ok(i.kind==='move'?playMove(g,i.from,i.to,i.promotion):playSpell(g,i.spellId,i.from,i.to),JSON.stringify(i));
  assert.ok(s.recordCommittedAction(g,{seat,intent:i}).ok);
 }
 if(s.getMatch().status==='in_progress')s.markInterrupted();
 const replay=s.getMatch();
 assert.ok(verifyAiReplay(replay).ok);
 return {replay,g,db};
}
test('verified positions are exact at every action index, independent of order and caller mutation',()=>{
 const {replay}=match('mag','volt',[move('e2','e4'),move('d7','d5'),move('e4','d5'),move('g8','f6')]);
 const lab=createReplayLab(replay);
 assert.equal(lab.length,4);
 for(const i of [0,4,1,3,2,0,4]){
  const state=lab.stateAt(i);
  assert.equal(canonicalStateHash(state),i===0?replay.initial.stateHash:replay.actions[i-1].stateHash);
  state.chess.remove('a1');
  assert.equal(canonicalStateHash(lab.stateAt(i)),i===0?replay.initial.stateHash:replay.actions[i-1].stateHash);
 }
 replay.actions[0].intent.to='e3';
 assert.equal(canonicalStateHash(lab.stateAt(4)),replay.actions[3].stateHash);
 for(const i of [-1,0.5,5,NaN])assert.throws(()=>lab.stateAt(i),RangeError);
});
test('refuses incompatibility, corrupted terminal metadata and unsupported live matches',()=>{
 const {replay}=match('mag','volt',[move('e2','e4')]);
 for(const patch of [
  {engineVersion:'0.0.0'},{mode:'local'},{status:'finished'},
  {status:'in_progress'},{actions:[{...replay.actions[0],stateHash:'0'.repeat(64)}]}
 ])assert.throws(()=>createReplayLab({...replay,...patch}));
});
test('journal shows actual capture, affected squares and unchanged turn order',()=>{
 const {replay}=match('mag','volt',[move('e2','e4'),move('d7','d5'),move('e4','d5')]);
 const event=createReplayLab(replay).eventAt(3);
 assert.deepEqual(event.squares,['d5','e4']);
 assert.equal(event.seq,3);
 assert.equal(event.seat,'w');
 assert.ok(event.lines.some(x=>x.includes('captur')&&x.includes('d5')));
 assert.ok(event.lines.some(x=>x.includes('e4')&&x.includes('d5')));
 assert.equal(event.bonus,false);
 assert.equal(createReplayLab(replay).eventAt(0),null);
});
test('spell terrain, charge use, bonus and action index have factual deltas',()=>{
 const {replay}=match('ember','volt',[
 spell('immolate','a2'),move('a7','a6'),spell('immolate','b2'),move('b7','b6'),
 spell('immolate','c2'),move('c7','c6'),spell('fireball','e4'),move('e2','e3')]);
 const lab=createReplayLab(replay);
 const event=lab.eventAt(7);
 assert.equal(event.bonus,true);
 assert.equal(lab.stateAt(6).ply,lab.stateAt(7).ply);
 assert.ok(event.squares.includes('e4'));
 assert.ok(event.lines.some(x=>/terrain/i.test(x)&&x.includes('e4')));
 assert.ok(lab.eventAt(1).lines.some(x=>/charge/i.test(x)));
});
test('outside-board storage, composite intents and promotions are faithfully replayable',()=>{
 const {replay}=match('grendel','volt',[spell('feast','d4','d5'),move('e8','f8')],'4k3/8/8/3n4/3R4/8/8/K7 w - - 0 1');
 const lab=createReplayLab(replay);
 assert.ok(lab.eventAt(1).lines.some(x=>/hors.plateau/i.test(x)));
 const sandbox=lab.sandboxAt(2);
 assert.ok(sandbox.legalActions().some(a=>a.spellId==='regurgitate'&&a.from.startsWith('belly:')));
 const p=match('mag','volt',[move('e7','e8','n')],'7k/4P3/8/8/8/8/8/K7 w - - 0 1');
 assert.equal(createReplayLab(p.replay).stateAt(1).chess.get('e8').type,'n');
});
test('sandbox has only current engine actions, independent memory, reset, no writes',()=>{
 const {replay,db}=match('mag','volt',[move('e2','e4'),move('d7','d5')]);
 const before=JSON.stringify([...db]);
 const lab=createReplayLab(replay), sandbox=lab.sandboxAt(0);
 assert.ok(sandbox.legalActions().some(x=>x.from==='d2'&&x.to==='d4'));
 assert.equal(sandbox.play(move('d2','d5')),false);
 assert.equal(sandbox.play(move('d2','d4')),true);
 assert.equal(sandbox.state().chess.get('d4').type,'p');
 assert.equal(sandbox.play(move('d4','d5')),false);
 assert.equal(lab.stateAt(0).chess.get('d2').type,'p');
 sandbox.state().chess.remove('d4');
 assert.equal(sandbox.state().chess.get('d4').type,'p');
 assert.equal(sandbox.state().chess.turn(),'b');
 sandbox.reset();
 assert.equal(canonicalStateHash(sandbox.state()),replay.initial.stateHash);
 assert.equal(JSON.stringify([...db]),before);
 assert.ok(db.has(AI_REPLAY_STORAGE_KEY));
});
test('moments link to objective first spell/capture/check only, no evaluation or invented events',()=>{
 const {replay}=match('mag','volt',[move('e2','e4'),move('d7','d5'),move('e4','d5'),move('g8','f6'),spell('pull','h7','h5')]);
 assert.deepEqual(createReplayLab(replay).moments().map(x=>[x.kind,x.index]),[['capture',3],['spell',5]]);
 const mate=match('mag','volt',[move('f2','f3'),move('e7','e5'),move('g2','g4'),move('d8','h4')]);
 assert.deepEqual(createReplayLab(mate.replay).moments().map(x=>[x.kind,x.index]),[['check',4]]);
});
test('Koumei committed dice and composite mode/bonus are faithfully shown without future rolls',()=>{
 const k=match('koumei','volt',[spell('omikuji','e2'),move('a7','a6'),spell('kumihimo','a3','c3')]);
 const lab=createReplayLab(k.replay);
 for(const i of [1,3]){
  assert.deepEqual(lab.eventAt(i).dice,k.replay.actions[i-1].dice);
  assert.equal(canonicalStateHash(lab.stateAt(i)),k.replay.actions[i-1].stateHash);
  assert.equal(Object.hasOwn(lab.eventAt(i),'rngSeed'),false);
 }
 const sb=lab.sandboxAt(0);
 assert.ok(sb.play(spell('omikuji','e2')));
 assert.deepEqual(sb.event().dice,k.replay.actions[0].dice);
 assert.equal(canonicalStateHash(sb.state()),k.replay.actions[0].stateHash);
 const f=match('follie','volt',[spell('sketch','mode:spring','c6'),move('e8','f8'),spell('pleinair','d6'),move('f8','e8'),spell('balloonPop','global'),move('a1','b1')],'4k3/8/3n4/8/3R4/8/8/K7 w - - 0 1');
 const fLab=createReplayLab(f.replay);
 assert.equal(fLab.eventAt(1).intent.from,'mode:spring');
 assert.equal(fLab.eventAt(5).bonus,true);
 assert.equal(canonicalStateHash(fLab.stateAt(6)),f.replay.actions[5].stateHash);
});
test('terminal sandbox refuses all actions rather than altering a finished game',()=>{
 const {replay}=match('mag','volt',[move('f2','f3'),move('e7','e5'),move('g2','g4'),move('d8','h4')]);
 const sandbox=createReplayLab(replay).sandboxAt(4);
 assert.deepEqual(sandbox.legalActions(),[]);
 assert.equal(sandbox.play(move('a2','a3')),false);
 assert.equal(canonicalStateHash(sandbox.state()),replay.actions[3].stateHash);
});
test('flood and corrosion coexist as distinct raw terrain layers on the same square',()=>{
 const {replay}=match('saryn','hydroid',[
  spell('tempest','e5','f5'),move('a1','a2'),move('d5','e5'),
  move('d4','e5'),move('e8','f8'),move('a2','a3')
 ],'4k3/8/8/3r4/3Q4/8/8/K7 b - - 0 1');
 const lab=createReplayLab(replay);
 const four=lab.eventAt(4).lines.filter(s=>s.startsWith('Terrain e5'));
 assert.equal(four.length,2,JSON.stringify(four));
 assert.ok(four.some(s=>s.includes('Case inondée')&&s.includes('1 t')),JSON.stringify(four));
 assert.ok(four.some(s=>s.includes('Corrosion')&&s.includes('2 t')),JSON.stringify(four));
 const six=lab.eventAt(6).lines.filter(s=>s.startsWith('Terrain e5'));
 assert.ok(six.some(s=>/Case inondée.+aucun/.test(s)),JSON.stringify(six));
 assert.equal(six.some(s=>/Corrosion.+aucun/.test(s)),false,JSON.stringify(six));
 assert.deepEqual(projectPublic(lab.stateAt(6)).terrain.filter(t=>t.square==='e5').map(t=>t.terrainKind),['corrosion']);
 assert.deepEqual(projectPublic(lab.stateAt(4)).terrain.filter(t=>t.square==='e5').map(t=>[t.terrainKind,t.turns]),[['flood',1],['corrosion',2]]);
});
test('named demons remain identified in capture, resurrection and offboard transitions',()=>{
 const {replay}=match('uriel','mag',[move('c3','c4'),move('d7','d5'),move('a2','a3'),move('d5','c4'),spell('remedium','a2')]);
 const lab=createReplayLab(replay),captured=projectPublic(lab.stateAt(4)).players.w.grave[0];
 assert.equal(captured.special,'demon');assert.equal(captured.demonName,'Gulphagor');
 assert.ok(lab.eventAt(4).lines.some(s=>s.includes('Démon Gulphagor')&&s.includes('cimetière')));
 assert.ok(lab.eventAt(5).lines.some(s=>s.includes('Démon Gulphagor')&&s.includes('revient du cimetière')));
 assert.equal(lab.stateAt(5).ids.a2,'w:c3');
 const {replay:belly}=match('uriel','grendel',[move('c3','c4'),move('c7','c5'),move('a2','a3'),spell('feast','c5','c4'),move('a3','a4')]);
 const other=createReplayLab(belly),stored=projectPublic(other.stateAt(5)).offboard[0];
 assert.equal(stored.demonName,'Gulphagor');
 assert.ok(other.eventAt(4).lines.some(s=>s.includes('Démon Gulphagor')&&s.includes('hors-plateau')));
 const sandbox=other.sandboxAt(5),reg=sandbox.legalActions().find(a=>a.spellId==='regurgitate');
 assert.ok(reg);assert.ok(sandbox.play(reg));
 assert.equal(sandbox.state().offboard['w:c3'],undefined);
 sandbox.reset();assert.equal(projectPublic(sandbox.state()).offboard[0].demonName,'Gulphagor');
});
test('Nokko actual capture rescue does not fabricate a grave entry, tracks spent passive and capture marker',()=>{
 const {replay}=match('nokko','volt',[spell('amanite','f3'),move('d6','d4')],'7k/8/3r4/8/3N4/8/8/K7 w - - 0 1');
 const lab=createReplayLab(replay),after=lab.stateAt(2);
 assert.equal(after.team.w.decompositionUsed,true);assert.equal(after.ids.f3,'w:d4');assert.equal(after.grave.w.length,0);
 const event=lab.eventAt(2);
 assert.ok(event.lines.some(s=>s.includes('Décomposition vitale')&&s.includes('utilisée')));
 assert.ok(!event.lines.some(s=>s.includes('au cimetière')));
 assert.ok(lab.moments().some(m=>m.kind==='capture'&&m.index===2&&m.label.includes('Décomposition')));
 const sb=lab.sandboxAt(1);
 assert.ok(sb.play(move('d6','d4')));assert.ok(sb.event().lines.some(s=>s.includes('Décomposition vitale')));
 sb.reset();assert.equal(!!sb.state().team.w.decompositionUsed,false);
});
