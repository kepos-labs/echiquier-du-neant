import assert from 'node:assert/strict';
import {newGame,normalMoves,spellActions,availableSpells,outcome,isCheck,playMove,playSpell,FRAMES} from '../public/echiquier/engine.mjs?v=20.0';
import {chooseCpuAction} from '../public/echiquier/cpu-strategy.mjs?v=20.0';
import {encodeCanonical,decodeCanonical,PRIVATE_ENGINE_VERSION} from '../public/echiquier/match-codec.mjs?v=20.0';
import {createAiReplaySession} from '../public/echiquier/ai-replay.mjs?v=20.0';
import {verifyAiReplay} from '../public/echiquier/ai-replay-verifier.mjs?v=20.0';

// One circular permutation, each frame in each seat; seeds and policy schedules fixed.
const frames=Object.keys(FRAMES),offsetArg=process.argv.find(x=>x.startsWith('--offset='))?.slice(9),offset=offsetArg===undefined?17:Number(offsetArg);
assert.ok(Number.isInteger(offset)&&offset>0&&offset<frames.length,'offset must distinguish both camps');
const pairs=frames.map((w,j)=>[w,frames[(j+offset)%frames.length]]);
assert.equal(new Set(pairs.map(p=>p[1])).size,frames.length);assert.ok(pairs.every(([w,b])=>w!==b));
const pairArg=process.argv.find(x=>x.startsWith('--pair='))?.slice(7),stopArg=process.argv.find(x=>x.startsWith('--limit='))?.slice(8);
const rng=seed=>()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296;};
const moveIntent=m=>({kind:'move',from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})});
const same=(a,b)=>a.kind===b.kind&&a.from===b.from&&a.to===b.to&&(a.promotion??null)===(b.promotion??null)&&a.spellId===b.spellId;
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
const powerPairs=new Set(),powerIds=new Set();
const report={engine:PRIVATE_ENGINE_VERSION,offset,pairs:0,actions:0,spells:0,moves:0,bonuses:0,captureActions:0,realCpu:{easy:0,normal:0,hard:0},terminals:0};
for(const [j,[w,b]] of pairs.entries()){
 if(pairArg!==undefined&&pairArg!==String(j)&&pairArg!==w+':'+b)continue;
 const seed=(((j+1)*0x9e3779b9)^(offset===17?0:Math.imul(offset,0x85ebca6b)))>>>0,random=rng(seed),rapid=j%4!==0,kit=j%5===0?2:3,limit=stopArg===undefined?12+j%5:Number(stopArg);
 assert.ok(Number.isInteger(limit)&&limit>=0&&limit<=16);
 const trace=[],g=newGame(w,b,undefined,{seed,rapid,kitLevels:{w:kit,b:kit}}),session=createAiReplaySession({game:g,mode:'cpu',matchId:'cross-'+j,now:()=> '2026-12-29T00:00:00.000Z'});
 try{
  ownInvariants(g);
  for(let turn=0;turn<limit&&!outcome(g);turn++){
   const before=encodeCanonical(g);assert.equal(encodeCanonical(decodeCanonical(before)),before,'pre-state roundtrip');
   const actor=g.chess.turn(),oldPly=g.ply,oldTurns={...g.turns},oldLog=g.log.length;
   const moves=normalMoves(g).map(m=>({intent:moveIntent(m),descriptor:m.action})),spells=availableSpells(g).flatMap(s=>spellActions(g,s.id).map(a=>({intent:{kind:'spell',spellId:s.id,from:a.from,to:a.to},descriptor:a}))),all=[...moves,...spells];
   assert.ok(all.length,'nonterminal has at least one action');
   const bonuses=all.filter(x=>x.descriptor?.bonus),captures=all.filter(x=>x.descriptor?.captures?.some(p=>!p.saved&&!p.token));
   const preferSpell=(j+turn)%3!==0,preferred=preferSpell&&spells.length?spells:moves.length?moves:all;
   let selected,policy='sample-'+(preferSpell?'spell':'move');
   if(bonuses.length){selected=bonuses[Math.floor(random()*bonuses.length)];policy='bonus';}
   else if(captures.length&&(j+turn)%2===0){selected=captures[Math.floor(random()*captures.length)];policy='capture';}
   else if(actor==='b'&&turn===3&&j%19===0){policy='hard';}
   else if(actor==='b'&&turn===3&&j%11===0){policy='normal';}
   else if(actor==='b'&&(turn+j)%6===1){policy='easy';}
   if(['hard','normal','easy'].includes(policy)){
    const choice=chooseCpuAction(g,{track:'discovery',difficulty:policy});assert.ok(choice,'no CPU choice');
    const intent=choice.type==='move'?moveIntent(choice):{kind:'spell',spellId:choice.id,from:choice.from,to:choice.to};selected=all.find(x=>same(x.intent,intent));assert.ok(selected,'CPU chose an intent absent from legal generation');report.realCpu[policy]++;
   }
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
   if(intent.kind==='spell'){const key=g.frames[actor]+':'+intent.spellId;powerIds.add(key);for(const previous of trace.slice(0,-1)){if(previous.actor!==actor&&previous.intent.kind==='spell')powerPairs.add(g.frames[previous.actor]+':'+previous.intent.spellId+' -> '+key);}}
   report.actions++;report[intent.kind==='spell'?'spells':'moves']++;if(bonus)report.bonuses++;
   if(descriptor?.captures?.some(p=>!p.saved&&!p.token))report.captureActions++;
  }
  const verdict=verifyAiReplay(session.getMatch());assert.ok(verdict.ok,'strict replay divergence: '+JSON.stringify(verdict));
  report.pairs++;if(outcome(g))report.terminals++;
 }catch(e){console.error(JSON.stringify({error:e.message,j,w,b,seed,rapid,kit,limit,trace,report},null,2));throw e;}
}
assert.ok(report.pairs>0,'no selected pair');
report.uniquePowers=powerIds.size;report.orderedPowerCooccurrences=powerPairs.size;
console.log('PASS cross-roster deterministic matrix',JSON.stringify(report));
