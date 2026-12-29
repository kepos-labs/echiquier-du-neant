import assert from 'node:assert/strict';
import {newGame,normalMoves,spellActions,availableSpells,outcome,isCheck,playMove,playSpell,FRAMES} from '../public/echiquier/engine.mjs?v=20.0';
import {encodeCanonical,decodeCanonical,PRIVATE_ENGINE_VERSION} from '../public/echiquier/match-codec.mjs?v=20.0';
import {createAiReplaySession} from '../public/echiquier/ai-replay.mjs?v=20.0';
import {verifyAiReplay} from '../public/echiquier/ai-replay-verifier.mjs?v=20.0';

// Long games, standard unlocks and kits. Deliberately target new combinations of
// control/protection, storage, revival/summon, topology and timed resources.
const pairs=[['ember','wukong'],['grendel','yareli'],['koumei','follie'],['nidus','nekros'],['atlas','khora'],['frost','gauss'],['limbo','xaku'],['sevagoth','nokko'],['mirage','oraxia'],['zephyr','mesa'],['siriusorion','caliban'],['dante','trinity'],['ash','hildryn'],['uriel','brysko']];
assert.ok(pairs.every(([w,b])=>w!==b&&Object.hasOwn(FRAMES,w)&&Object.hasOwn(FRAMES,b)));
const pairArg=process.argv.find(x=>x.startsWith('--pair='))?.slice(7),stopArg=process.argv.find(x=>x.startsWith('--limit='))?.slice(8);
const rng=seed=>()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
const moveIntent=m=>({kind:'move',from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})});
function ownInvariants(g){
 const pieces=g.chess.board().flat().filter(Boolean),ids=Object.values(g.ids),dead=[...g.grave.w,...g.grave.b].map(x=>x.id),stored=Object.keys(g.offboard);
 assert.equal(pieces.filter(p=>p.color==='w'&&p.type==='k').length,1,'white king');
 assert.equal(pieces.filter(p=>p.color==='b'&&p.type==='k').length,1,'black king');
 assert.equal(ids.length,pieces.length,'board identity count');
 for(const p of pieces)assert.ok(g.ids[p.square]&&typeof g.ids[p.square]==='string','missing identity '+p.square);
 assert.equal(new Set([...ids,...dead,...stored]).size,ids.length+dead.length+stored.length,'unique live/dead/stored identities');
 assert.ok(pieces.every(p=>p.type!=='p'||!['1','8'].includes(p.square[1])),'unpromoted pawn on terminal rank');
 assert.equal(g.turns.w+g.turns.b,g.ply,'turn/ply');
 assert.equal(g.log.filter(e=>!e.bonus).length,g.ply,'consuming action/ply');
 assert.equal(g.log.length+1,[...g.seen.values()].reduce((a,b)=>a+b,0),'repetition visit count');
 for(const c of ['w','b'])for(const slot of Object.values(g.slots[c]))assert.ok(slot.remaining>=0,'negative charge');
}
const report={engine:PRIVATE_ENGINE_VERSION,pairs:0,actions:0,spells:0,moves:0,bonuses:0,captureActions:0,majorSpells:0,terrainStates:0,offboardStates:0,terminals:0};
const powersSeen=new Set();
for(const [j,[w,b]] of pairs.entries()){
 if(pairArg!==undefined&&pairArg!==String(j)&&pairArg!==w+':'+b)continue;
 const seed=(0x927ac421^Math.imul(j+1,0x85ebca6b))>>>0,random=rng(seed),rapid=false,kit=3,limit=stopArg===undefined?42+3*(j%7):Number(stopArg);
 assert.ok(Number.isInteger(limit)&&limit>=0&&limit<=60);
 const trace=[],g=newGame(w,b,undefined,{seed,rapid,kitLevels:{w:kit,b:kit}}),session=createAiReplaySession({game:g,mode:'cpu',matchId:'long-'+j,now:()=> '2026-12-29T00:00:00.000Z'});
 try{
  ownInvariants(g);
  for(let turn=0;turn<limit&&!outcome(g);turn++){
   const before=encodeCanonical(g);assert.equal(encodeCanonical(decodeCanonical(before)),before,'pre-state roundtrip');
   const actor=g.chess.turn(),oldPly=g.ply,oldTurns={...g.turns},oldLog=g.log.length;
   const moves=normalMoves(g).map(m=>({intent:moveIntent(m),descriptor:m.action})),spells=availableSpells(g).flatMap(s=>spellActions(g,s.id).map(a=>({intent:{kind:'spell',spellId:s.id,from:a.from,to:a.to},descriptor:a}))),all=[...moves,...spells];
   assert.ok(all.length,'nonterminal has at least one action');
   const bonuses=all.filter(x=>x.descriptor?.bonus),captures=all.filter(x=>x.descriptor?.captures?.some(p=>!p.saved&&!p.token)),majorIds=new Set(FRAMES[g.frames[actor]].spells.filter((sp,i)=>i===2||sp.uses===1&&sp.unlock>=8).map(sp=>sp.id)),majors=spells.filter(x=>majorIds.has(x.intent.spellId));
   const preferSpell=(j+turn)%4!==0,preferred=preferSpell&&spells.length?spells:moves.length?moves:all;
   let selected,policy='sample-'+(preferSpell?'spell':'move');
   if(bonuses.length){selected=bonuses[Math.floor(random()*bonuses.length)];policy='bonus';}
   else if(majors.length){selected=majors[Math.floor(random()*majors.length)];policy='major';}
   else if(captures.length&&(turn+j)%3!==0){selected=captures[Math.floor(random()*captures.length)];policy='capture';}
   if(!selected)selected=preferred[Math.floor(random()*preferred.length)];
   assert.equal(encodeCanonical(g),before,'generation / CPU mutated input');
   const {intent,descriptor}=selected;const entry={actor,policy,intent,preFen:g.chess.fen({forceEnpassantSquare:true}),bonus:!!descriptor?.bonus};trace.push(entry);
   const ok=intent.kind==='move'?playMove(g,intent.from,intent.to,intent.promotion):playSpell(g,intent.spellId,intent.from,intent.to);
   assert.ok(ok,'generated action refused');entry.postFen=g.chess.fen({forceEnpassantSquare:true});
   assert.equal(g.log.length,oldLog+1,'exactly one committed action');
   const bonus=!!g.log.at(-1).bonus;assert.equal(bonus,!!descriptor?.bonus,'bonus consistency');
   assert.equal(g.ply,oldPly+(bonus?0:1),'bonus / consuming ply');
   assert.equal(g.turns[actor],oldTurns[actor]+(bonus?0:1),'personal clock');
   assert.equal(g.turns[actor==='w'?'b':'w'],oldTurns[actor==='w'?'b':'w'],'opponent clock unchanged');
   assert.equal(g.chess.turn(),bonus?actor:actor==='w'?'b':'w','turn follows bonus flag');
   assert.equal(isCheck(g,actor),false,'committed action exposes own king');
   ownInvariants(g);
   const post=encodeCanonical(g);assert.equal(encodeCanonical(decodeCanonical(post)),post,'post-state roundtrip');
   const recorded=session.recordCommittedAction(g,{seat:actor,intent});assert.ok(recorded.ok,'journal recording failed: '+recorded.error);
   report.actions++;report[intent.kind==='spell'?'spells':'moves']++;if(bonus)report.bonuses++;
   if(intent.kind==='spell'){powersSeen.add(g.frames[actor]+':'+intent.spellId);if(majorIds.has(intent.spellId))report.majorSpells++;}
   if(Object.keys(g.terrain).length)report.terrainStates++;if(Object.keys(g.offboard).length)report.offboardStates++;
   if(descriptor?.captures?.some(p=>!p.saved&&!p.token))report.captureActions++;
  }
  const verdict=verifyAiReplay(session.getMatch());assert.ok(verdict.ok,'strict replay divergence: '+JSON.stringify(verdict));
  report.pairs++;if(outcome(g))report.terminals++;console.log('PASS pair',j,w,b,trace.length,'actions',outcome(g)?.reason??'ongoing');
 }catch(e){console.error(JSON.stringify({error:e.message,j,w,b,seed,rapid,kit,limit,trace,report},null,2));throw e;}
}
assert.ok(report.pairs>0,'no selected pair');
report.uniquePowers=powersSeen.size;console.log('PASS long targeted deterministic matrix',JSON.stringify(report));
