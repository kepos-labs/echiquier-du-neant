import assert from 'node:assert/strict';
import * as E from '../public/echiquier/engine.mjs?v=20.0';

// Synthetic scenarios fixed before the new chooser was implemented. The first
// five are intentionally diagnostic, not a representative sample of players.
export const TACTICAL_CASES=[
 {id:'mate-classic',white:'excalibur',black:'excalibur',fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1',goal:'mate'},
 {id:'mate-power',white:'excalibur',black:'volt',fen:'7k/5B1p/5K2/8/8/8/8/6RR w - - 0 1',goal:'mate'},
 {id:'avoid-classic-mate',white:'mag',black:'excalibur',fen:'2r4k/p7/8/8/8/R7/5PPP/6K1 w - - 0 1',goal:'safe'},
 {id:'avoid-power-mate',white:'mag',black:'volt',fen:'7k/p7/8/8/R7/2r5/2P2PPP/6K1 w - - 0 1',goal:'safe'},
 {id:'avoid-blade-loss',white:'mag',black:'excalibur',fen:'7k/8/8/5p2/3BPn2/8/8/K7 w - - 0 1',goal:'power-loss'},
 {id:'safe-capture-control',white:'volt',black:'excalibur',fen:'8/8/8/8/8/5q1k/6P1/R6K w - - 0 1',goal:'safe'}
];
export const COST_CASES=[
 {id:'opening-starters',white:'mag',black:'volt',rapid:false},
 {id:'opening-anomalies-rapid',white:'follie',black:'grendel',rapid:true}
];
export const SEEDS=[1,42];
export const other=c=>c==='w'?'b':'w';
function mirrorFen(fen){const [board,turn,rights,ep,...clocks]=fen.split(' ');const swap=s=>s.replace(/[a-z]/gi,c=>c===c.toUpperCase()?c.toLowerCase():c.toUpperCase());return [swap(board.split('/').reverse().join('/')),other(turn),rights==='-'?'-':swap(rights),ep==='-'?'-':ep[0]+(9-Number(ep[1])),...clocks].join(' ');}
export function position(fixture,mirror,seed){
  const w=mirror?fixture.black:fixture.white,b=mirror?fixture.white:fixture.black;
  // Cost openings are sampled only on White; tactical FENs are mirrored.
  const fen=fixture.fen&&mirror?mirrorFen(fixture.fen):fixture.fen;
  return E.newGame(w,b,fen,{rapid:fixture.rapid??true,seed});
}
export function actionId(x){if(!x)return null;return x.type==='move'?x.from+x.to+(x.promotion||''):`${x.id}:${x.from}:${x.to}`;}
export function legalOptions(g){const a=E.normalMoves(g).map(m=>({type:'move',from:m.from,to:m.to,promotion:m.promotion,a:m.action}));for(const s of E.availableSpells(g))for(const x of E.spellActions(g,s.id))a.push({type:'spell',id:s.id,from:x.from,to:x.to,a:x});return a;}
export function resolveChoice(g,picked){return legalOptions(g).find(o=>actionId(o)===actionId(picked));}
const values={p:1,b:3.3,n:3.1,r:5,q:9,k:0};
function material(g,c){return g.chess.board().flat().filter(p=>p?.color===c).reduce((s,p)=>s+values[p.type],0);}
// Outcome oracle exhausts immediate legal replies on *small fixed fixtures only*.
// It measures tactical decisions using the real current rules, not independent
// rule correctness or human strength; bonus chains are outside the metric.
export function measureTactical(g,choice){
 const c=g.chess.turn(),resolved=resolveChoice(g,choice);assert.ok(resolved,'chooser must select a legal option');
 const next=E.simulateLegalOption(g,resolved.a,resolved.id);assert.ok(next);
 const terminal=E.outcome(next);
 const result={mate:terminal?.type==='win'&&terminal.winner===c,terminal:terminal?.type||null,opponentMateReplies:[],maxPowerLoss:0,maxClassicalLoss:0,materialAfter:material(next,c)-material(next,other(c))};
 if(terminal||next.chess.turn()===c)return result;
 const base=material(next,c);
 for(const r of legalOptions(next)){
  const child=E.simulateLegalOption(next,r.a,r.id);assert.ok(child);
  const loss=Math.max(0,base-material(child,c));
  if(r.type==='spell')result.maxPowerLoss=Math.max(result.maxPowerLoss,loss);else result.maxClassicalLoss=Math.max(result.maxClassicalLoss,loss);
  if(child.chess.turn()===c&&E.isCheck(child,c)){
   const out=E.outcome(child);if(out?.type==='win'&&out.winner===other(c))result.opponentMateReplies.push(actionId(r));
  }
 }
 result.maxPowerLoss=Number(result.maxPowerLoss.toFixed(3));result.maxClassicalLoss=Number(result.maxClassicalLoss.toFixed(3));
 return result;
}
export function meetsGoal(goal,m){return goal==='mate'?m.mate:goal==='safe'?m.opponentMateReplies.length===0:goal==='power-loss'?m.maxPowerLoss<=1:true;}
