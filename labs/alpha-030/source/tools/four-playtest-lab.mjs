import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import {FOUR_SEATS,FOUR_MODES,FOUR_TOPOLOGIES,newFourGame,fourLegalActions,fourOutcome,applyFourAction,fourIsCheck} from '../public/echiquier/four-engine.mjs';
const pieceValue={p:1,n:3,b:3,r:5,q:9,k:0};
function rng(seed){let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
// Simple fixed policy (not strength-optimized): prioritise captures, occasionally breach/TP,
// otherwise uniformly weighted by destination. Report capped games as censored, never draws.
export function simulateFour({topology,mode,firstSeat,seed,maxPly=96,policy='mixed'}){
 if(!['mixed','uniform'].includes(policy)||!Number.isSafeInteger(seed)||!Number.isInteger(maxPly)||maxPly<1||maxPly>400)throw Error('Invalid simulation limits');
 const random=rng(seed),t=performance.now();let game=newFourGame({topology,mode,firstSeat}),legalSum=0,actions=0,firstThreat=null,firstCapture=null,firstCaptureDetail=null,firstBreach=null,firstOpening=null,breaches=0,teleports=0,captures=0,opened=0,checks=0;const seatActions=Object.fromEntries(FOUR_SEATS.map(s=>[s,0]));
 while(actions<maxPly&&!fourOutcome(game)){
  const legal=fourLegalActions(game);if(!legal.length)throw Error('Nonterminal without legal actions: '+JSON.stringify({topology,mode,seed,turn:game.turn}));
  legalSum+=legal.length;const weights=legal.map(a=>policy==='uniform'?1:a.kind==='breach'?3:a.kind==='teleport'?3:1+(a.enPassant?2:0)+(game.board[a.to]?2*(pieceValue[game.board[a.to].type]||1):0)+(a.promotion?5:0));let n=random()*weights.reduce((x,y)=>x+y,0),i=0;while(i<weights.length-1&&(n-=weights[i])>=0)i++;
  const a=legal[i],seat=game.turn,target=game.board[a.to],oldHp=Object.values(game.obstacles).filter(h=>h===0).length;const result=applyFourAction(game,a);if(!result.ok)throw Error('Engine rejected legal action '+JSON.stringify({a,result}));
  actions++;seatActions[seat]++;if(a.kind==='breach'){breaches++;firstBreach??=actions;}if(a.kind==='teleport')teleports++;if(a.kind==='move'&&(target||a.enPassant)){captures++;if(firstCapture===null){firstCapture=actions;firstCaptureDetail={seat,from:a.from,to:a.to,attacker:game.board[a.from]?.type??null,victim:target?.type??'p',victimSeat:target?.seat??null};}}game=result.state;
  const newHp=Object.values(game.obstacles).filter(h=>h===0).length;if(newHp>oldHp){opened+=newHp-oldHp;firstOpening??=actions;}
  if(game.active.some(s=>fourIsCheck(game,s))){checks++;firstThreat??=actions;}
 }
 return {topology,mode,firstSeat,seed,maxPly,policy,actions,seatActions,censored:!fourOutcome(game),result:fourOutcome(game),firstCapture,firstCaptureDetail,firstThreat,firstBreach,firstOpening,breaches,teleports,opened,captures,checks,legalMean:Number((legalSum/actions).toFixed(1)),elapsedMs:Math.round(performance.now()-t)};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const maxPly=Number(process.argv[2]||96),rows=[],ensemble=process.argv.includes('--ensemble');for(const topology of FOUR_TOPOLOGIES)for(const mode of FOUR_MODES)for(const firstSeat of FOUR_SEATS)for(const seed of ensemble?[42,7331]:[42])for(const policy of ensemble?['mixed','uniform']:['mixed'])rows.push(simulateFour({topology,mode,firstSeat,seed,maxPly,policy}));console.log(JSON.stringify(rows,null,2));}
