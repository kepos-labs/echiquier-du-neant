// Optional Discovery-only CPU policies. Normal and Progression keep the
// historical chooser (no change to engine rules, economy or replay protocol).
import {cpuChoice,normalMoves,spellActions,availableSpells,simulateLegalOption,isCheck,outcome} from './engine.mjs?v=22.0';

// Deterministic work limits: at most this many root simulations; a selected
// bonus root may examine one consuming continuation. Raw legal generation is
// still the engine's full generator for the evaluated state, not a time limit.
export const STRATEGY_BUDGET=Object.freeze({rootStates:18,rootCheckReserve:6,rootRankedReserve:12,replyMateChecksPerRoot:4,bonusContinuations:1});
const VALUES={p:1,n:3.1,b:3.3,r:5,q:9,k:0},MATE=10000;
const opposite=c=>c==='w'?'b':'w';

function boardScore(ch,c,ids={},fx={}){
 let score=0;
 for(const p of ch.board().flat())if(p){
  const x=p.square.charCodeAt(0)-97,y=Number(p.square[1]),f=fx[ids[p.square]]||{};
  const value=f.token?0.5:(f.twin||f.brother)?5:VALUES[p.type];
  const center=p.type==='k'?0:(3.5-Math.abs(x-3.5)+3.5-Math.abs(y-4.5))*.025;
  const advance=p.type==='p'?(p.color==='w'?y-2:7-y)*.09:0;
  score+=(p.color===c?1:-1)*(value+center+advance);
 }
 return score;
}
const scoreState=(g,c)=>boardScore(g.chess,c,g.ids,g.fx);
const scoreAction=(a,c)=>boardScore(a.ch,c,a.ids,a.fx);
const order=(a,b)=>b.score-a.score||a.index-b.index;

// Fast check *hint* for ordering candidates. A check or mate is never claimed
// from the hint: simulations are committed on clones before terminal checks.
function hintsCheck(g,a,actor){
 if(a.bonus)return false;
 const phase={...g,chess:a.ch,ids:a.ids,fx:a.fx,terrain:a.next,team:a.team,corrosion:a.corrosion,offboard:a.offboard,ply:g.ply+1,turns:{...g.turns,[actor]:g.turns[actor]+1}};
 return isCheck(phase,opposite(actor));
}
function candidates(g,{checkHints=false}={}){
 const actor=g.chess.turn(),result=[];
 const add=(intent,a,sp)=>{
  if(!a)return;
  const board=scoreAction(a,actor);
  const utility=sp?(sp.id==='immolate'?.48:a.bonus?.12:0)+(a.freeze?.filter(f=>f.color!==actor).length||0)*.15:0;
  const cost=sp&&!a.bonus?(sp.uses===1?.7:.3):0;
  result.push({intent,a,board,score:board+utility-cost,index:result.length,checking:checkHints&&hintsCheck(g,a,actor)});
 };
 for(const m of normalMoves(g))add({type:'move',from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})},m.action);
 for(const sp of availableSpells(g))for(const a of spellActions(g,sp.id))add({type:'spell',id:sp.id,from:a.from,to:a.to},a,sp);
 return result.sort(order);
}
function simulate(g,choice){return simulateLegalOption(g,choice.a,choice.intent.id);}
function group(choice){return choice.intent.type==='spell'?'spell:'+choice.intent.id:'unit:'+choice.intent.from;}

// Keep some checking moves and high-scoring moves, then reserve room for
// different pieces/powers so a quiet king escape or defensive pawn is not
// crowded out entirely by all the ways a queen can capture/move.
function rootCandidates(ranked){
 const result=[],selected=new Set(),groups=new Set();
 const add=c=>{if(!selected.has(c.index)&&result.length<STRATEGY_BUDGET.rootStates){result.push(c);selected.add(c.index);groups.add(group(c));}};
 for(const c of ranked.filter(x=>x.checking).slice(0,STRATEGY_BUDGET.rootCheckReserve))add(c);
 for(const c of ranked){if(result.length>=STRATEGY_BUDGET.rootRankedReserve)break;add(c);}
 for(const c of ranked){if(result.length>=STRATEGY_BUDGET.rootStates)break;if(!groups.has(group(c)))add(c);}
 for(const c of ranked){if(result.length>=STRATEGY_BUDGET.rootStates)break;add(c);}
 return result;
}

// Examine actual legal classical and power responses, estimate the worst
// board loss from all generated descriptors, and verify a bounded set of
// checking replies for immediate mate. Multi-bonus adversary chains and deeper
// search are deliberately outside the guarantee of this small policy.
function responseRisk(g,actor){
 const replies=candidates(g,{checkHints:true}),base=scoreState(g,actor);
 // A quiet capture can leave no legal classical or power reply. Only check
 // the terminal result in this rare case, not for every searched root.
 if(!replies.length&&outcome(g)?.reason==='Pat')return {pat:true,risk:0,mate:false};
 let risk=0;
 for(const r of replies)risk=Math.max(risk,base-scoreAction(r.a,actor)+(r.checking?.2:0));
 const checks=replies.filter(r=>r.checking).slice(0,STRATEGY_BUDGET.replyMateChecksPerRoot);
 for(const r of checks){
  const after=simulate(g,r);
  if(after?.chess.turn()===actor&&isCheck(after,actor)){
   const result=outcome(after);if(result?.type==='win'&&result.winner===opposite(actor))return {mate:true,risk};
  }
 }
 return {mate:false,risk};
}
function finishedScore(g,actor){
 // Actual terminal check only. Do not equate giving check with mate.
 if(g.chess.turn()===actor||!isCheck(g,opposite(actor)))return null;
 const result=outcome(g);
 return result?.type==='win'&&result.winner===actor?MATE:null;
}
function assess(g,choice,actor){
 let after=simulate(g,choice);if(!after)return -Infinity;
 let value=choice.score;
 if(after.chess.turn()===actor){
  // One bounded consuming continuation of our own free action. Do not treat
  // the retained side as the opponent; another full search will occur on the
  // next actual choice. We intentionally do not explore bonus action chains.
  const next=candidates(after,{checkHints:true}).filter(x=>!x.a.bonus);
  const follow=next.find(x=>x.checking)||next[0];
  if(!follow)return value-1;
  const simulated=simulate(after,follow);if(!simulated)return value-1;
  after=simulated;value=follow.score+.05;
 }
 const mate=finishedScore(after,actor);if(mate!==null)return mate+value;
 const danger=responseRisk(after,actor);
 if(danger.pat)return 0; // A confirmed draw is neutral, not material gain.
 return (danger.mate?-MATE:0)+value-danger.risk;
}
function seededRandom(g){let state=(g.rngSeed^Math.imul(g.ply+1,0x9e3779b9)^Math.imul(g.log.length+1,0x85ebca6b))>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
function easy(g,random){
 const ranked=candidates(g);if(!ranked.length)return null;
 const top=ranked.slice(0,6).filter(c=>c.score>=ranked[0].score-1);
 const source=random||seededRandom(g),sample=source();
 const n=Number.isFinite(sample)?Math.max(0,Math.min(top.length-1,Math.floor(sample*top.length))):0;
 return top[n].intent;
}
function hard(g){
 const actor=g.chess.turn(),root=rootCandidates(candidates(g,{checkHints:true}));
 let best=null,high=-Infinity;
 for(const c of root){const score=assess(g,c,actor);if(score>high){best=c;high=score;}if(score>MATE/2)break;}
 // Every returned intent came from the generator, even if an observational
 // simulation failed. No input state, RNG cursor or persistent data mutated.
 return (best||root[0])?.intent||null;
}

export function chooseCpuAction(g,{track,difficulty='normal',random}={}){
 if(outcome(g))return null;
 if(track!=='discovery'||!['easy','hard'].includes(difficulty))return cpuChoice(g,random);
 return difficulty==='easy'?easy(g,random):hard(g);
}
