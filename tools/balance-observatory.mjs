#!/usr/bin/env node
// Offline, bounded self-play. Deliberately never imports profile, network or browser storage.
import {writeFileSync,readFileSync,statSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {FRAMES,FRAME_TIERS,classifyFrame,newGame,outcome,playMove,playSpell} from '../public/echiquier/engine.mjs';
import {chooseCpuAction} from '../public/echiquier/cpu-strategy.mjs';
import {AI_REPLAY_ENGINE_VERSION,AI_REPLAY_CODEC_VERSION,canonicalStateHash} from '../public/echiquier/ai-replay-verifier.mjs';

export const BALANCE_SCHEMA='echiquier.balance.observatory';
export const BALANCE_VERSION=1;
export const BALANCE_LIMITS=Object.freeze({games:12,maxActions:240});
const SIDES=['w','b'];
const count=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const seedValid=n=>count(n,0,0xffffffff);
const stratumFor=(a,b)=>[classifyFrame(a),classifyFrame(b)].sort((x,y)=>x-y).join('-');
const hasFrame=f=>typeof f==='string'&&Object.hasOwn(FRAMES,f);
export const BALANCE_CAVEATS=Object.freeze([
 'Auto-jeu du même Céphalon aux deux couleurs, pas un échantillon de joueurs ni de PvP.',
 'Le choix, les biais et les lacunes tactiques de cette IA dominent certains résultats : aucun classement de puissance ni nerf/buff automatique.',
 'Chaque paire/graine est jouée dans les deux sens ; les deux observations peuvent être corrélées. Les intervalles Wilson 95 % sont descriptifs, sous hypothèse binomiale i.i.d. non vérifiée, et non une garantie de précision.',
 'Les résultats plafonnés ou anomalies sont séparés des vraies nulles ; leur exclusion des taux terminaux peut induire un biais de sélection.',
 'La fréquence des pouvoirs compte les lancements effectivement commis, y compris bonus ; absence d’usage ne signifie pas que le pouvoir est inutilisable.'
]);

// Enumerate every distinct unordered pair exactly once, round-robin among the
// 15 unordered tier strata. Large strata continue after the smaller run out.
// Offset therefore partitions a stable full enumeration; no mirrors duplicated.
export function balancePairs(){
 const strata=[];
 for(let i=0;i<FRAME_TIERS.length;i++)for(let j=i;j<FRAME_TIERS.length;j++){
  const bucket=[];
  for(const a of FRAME_TIERS[i].keys)for(const b of FRAME_TIERS[j].keys){
   if(i===j&&FRAME_TIERS[i].keys.indexOf(a)>=FRAME_TIERS[j].keys.indexOf(b))continue;
   bucket.push({a,b,stratum:stratumFor(a,b)});
  }
  strata.push(bucket);
 }
 const pairs=[];
 for(let k=0;k<Math.max(...strata.map(s=>s.length));k++)for(const s of strata)if(s[k])pairs.push(s[k]);
 return pairs;
}

export function createBalanceSchedule({offset=0,pairCount=1,seeds=[17]}={}){
 const pairs=balancePairs();
 if(!count(offset,0,pairs.length-1))throw Error('Offset hors catalogue');
 if(!count(pairCount,1,BALANCE_LIMITS.games/2)||offset+pairCount>pairs.length)throw Error('Limite de paires atteinte');
 if(!Array.isArray(seeds)||!seeds.length||seeds.length>BALANCE_LIMITS.games/2||!seeds.every(seedValid)||new Set(seeds).size!==seeds.length)throw Error('Liste de graines invalides ou dupliquées');
 if(pairCount*seeds.length*2>BALANCE_LIMITS.games)throw Error('Limite de parties atteinte : choisir un autre lot');
 return pairs.slice(offset,offset+pairCount).flatMap(({a,b,stratum},i)=>seeds.flatMap(seed=>[
  {pairIndex:offset+i,stratum,seed,white:a,black:b},
  {pairIndex:offset+i,stratum,seed,white:b,black:a}
 ]));
}

export function runBalanceGame(game,{maxActions=12,difficulty='easy'}={}){
 const {pairIndex,stratum,seed,white,black}=game??{};
 const pairs=balancePairs(),pair=pairs[pairIndex];
 if(!count(pairIndex,0,pairs.length-1)||!hasFrame(white)||!hasFrame(black)||!seedValid(seed)||stratum!==pair.stratum||
  !((white===pair.a&&black===pair.b)||(white===pair.b&&black===pair.a)))throw Error('Partie hors catalogue');
 if(!count(maxActions,1,BALANCE_LIMITS.maxActions)||!['easy','normal'].includes(difficulty))throw Error('Limite d’actions ou difficulté invalide');
 const g=newGame(white,black,undefined,{seed,rapid:false,kitLevels:{w:3,b:3}});
 const initialStateHash=canonicalStateHash(g);
 const actions=[];
 let terminal=outcome(g),anomaly=null;
 while(!terminal&&actions.length<maxActions){
  const side=g.chess.turn();
  const choice=chooseCpuAction(g,{track:'discovery',difficulty});
  if(!choice){anomaly={code:'NO_CPU_CHOICE',seq:actions.length+1,side};break;}
  const intent=choice.type==='move'?{kind:'move',from:choice.from,to:choice.to,...(choice.promotion?{promotion:choice.promotion}:{})}:
   choice.type==='spell'?{kind:'spell',spellId:choice.id,from:choice.from,to:choice.to}:null;
  const committed=intent&&(intent.kind==='move'?playMove(g,intent.from,intent.to,intent.promotion):playSpell(g,intent.spellId,intent.from,intent.to));
  if(!committed){anomaly={code:'CPU_ACTION_REFUSED',seq:actions.length+1,side,intent};break;}
  actions.push({side,intent,bonus:!!g.log.at(-1)?.bonus});
  terminal=outcome(g);
 }
 return {pairIndex,stratum,seed,white,black,engineVersion:AI_REPLAY_ENGINE_VERSION,codecVersion:AI_REPLAY_CODEC_VERSION,difficulty,maxActions,
  initialStateHash,finalStateHash:canonicalStateHash(g),status:anomaly?'anomaly':terminal?'terminal':'action_cap',outcome:terminal,anomaly,plies:g.ply,actions};
}

// Exact repeat of a bounded game, not a legality oracle independent of engine.
export function verifyBalanceGame(record){
 try{
  if(record?.engineVersion!==AI_REPLAY_ENGINE_VERSION||record.codecVersion!==AI_REPLAY_CODEC_VERSION||!Array.isArray(record.actions)||record.actions.length>record.maxActions)return {ok:false,code:'INVALID_OR_INCOMPATIBLE'};
  const actual=runBalanceGame(record,{maxActions:record.maxActions,difficulty:record.difficulty});
  return {ok:JSON.stringify(record)===JSON.stringify(actual),code:JSON.stringify(record)===JSON.stringify(actual)?null:'DIVERGENCE',actualFinalStateHash:actual.finalStateHash};
 }catch{return {ok:false,code:'INVALID_OR_INCOMPATIBLE'};}
}

const sample=()=>({games:0,terminal:0,capped:0,anomalies:0,whiteWins:0,blackWins:0,draws:0,actions:0,plies:0});
function addSample(s,g){
 s.games++;s.actions+=g.actions.length;s.plies+=g.plies;
 if(g.status==='action_cap')s.capped++;
 else if(g.status==='anomaly')s.anomalies++;
 else if(g.status==='terminal'){
  s.terminal++;
  if(g.outcome.type==='draw')s.draws++;else if(g.outcome.winner==='w')s.whiteWins++;else s.blackWins++;
 }
}
function wilson95(w,n){
 if(!n)return null;
 const z=1.959963984540054,p=w/n,d=1+z*z/n,center=(p+z*z/(2*n))/d,radius=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
 return {wins:w,n,rate:p,low:Math.max(0,center-radius),high:Math.min(1,center+radius),method:'Wilson95-descriptive-iid-assumption-unverified'};
}
const makeFrame=()=>({games:0,terminal:0,wins:0,losses:0,draws:0,capped:0,anomalies:0,actions:0,bonusActions:0,powerUses:{},byColor:{w:{games:0,terminal:0,wins:0},b:{games:0,terminal:0,wins:0}}});
const tally=(s,g,side)=>{
 s.games++;s.byColor[side].games++;
 if(g.status==='terminal'){
  s.terminal++;s.byColor[side].terminal++;
  if(g.outcome.type==='draw')s.draws++;
  else if(g.outcome.winner===side){s.wins++;s.byColor[side].wins++;}
  else s.losses++;
 }else if(g.status==='action_cap')s.capped++;
 else s.anomalies++;
 for(const a of g.actions)if(a.side===side){
  s.actions++;if(a.bonus)s.bonusActions++;
  if(a.intent.kind==='spell')s.powerUses[a.intent.spellId]=(s.powerUses[a.intent.spellId]??0)+1;
 }
};
export function summarizeBalance(games){
 const total=sample(),byStratum={},frameStats={};
 for(const g of games){
  addSample(total,g);addSample(byStratum[g.stratum]??=sample(),g);
  for(const side of SIDES)tally(frameStats[side==='w'?g.white:g.black]??=makeFrame(),g,side);
 }
 for(const s of Object.values(frameStats))s.winInterval=wilson95(s.wins,s.terminal);
 return {sample:total,whiteWinInterval:wilson95(total.whiteWins,total.terminal),byStratum,frameStats,
  observedFrames:Object.keys(frameStats).sort(),unobservedFrames:Object.keys(FRAMES).filter(f=>!Object.hasOwn(frameStats,f)).sort()};
}

export function runBalanceBatch(options={}){
 const {offset=0,pairCount=1,seeds=[17],maxActions=12,difficulty='easy'}=options;
 const schedule=createBalanceSchedule({offset,pairCount,seeds});
 const games=schedule.map(g=>runBalanceGame(g,{maxActions,difficulty}));
 return {schema:BALANCE_SCHEMA,version:BALANCE_VERSION,engineVersion:AI_REPLAY_ENGINE_VERSION,codecVersion:AI_REPLAY_CODEC_VERSION,
  parameters:{offset,pairCount,seeds:[...seeds],maxActions,difficulty,rapid:false,kitLevels:3,swappedColors:true},
  catalogue:{frames:Object.keys(FRAMES).length,tierStrata:15,distinctUnorderedPairs:balancePairs().length},caveats:[...BALANCE_CAVEATS],...summarizeBalance(games),games};
}
function parseCli(args){
 const result={};for(const arg of args){
  const match=arg.match(/^--(offset|pairs|seeds|max-actions|difficulty|output|verify)=(.+)$/);
  if(!match||Object.hasOwn(result,match[1]))throw Error('Option inconnue, vide ou répétée : '+arg);
  result[match[1]]=match[2];
 }
 return result;
}
function cli(args){
 if(args.includes('--help')){
  console.log('node tools/balance-observatory.mjs [--offset=0] [--pairs=1] [--seeds=17,42] [--max-actions=12] [--difficulty=easy|normal] [--output=report.json]');return;
 }
 const opt=parseCli(args);
 if(opt.verify){
  if(Object.keys(opt).length!==1||statSync(opt.verify).size>4*1024*1024)throw Error('Rapport trop grand ou options de vérification incompatibles');
  const doc=JSON.parse(readFileSync(opt.verify,'utf8'));
  if(doc.schema!==BALANCE_SCHEMA||doc.version!==BALANCE_VERSION||doc.engineVersion!==AI_REPLAY_ENGINE_VERSION||!Array.isArray(doc.games)||doc.games.length>BALANCE_LIMITS.games)throw Error('Rapport incompatible');
  const p=doc.parameters;
  const actual=runBalanceBatch(p);
  if(JSON.stringify(actual)!==JSON.stringify(doc))throw Error('Divergence du rejeu de lot');
  console.log('OK : lot intégral reproduit, même moteur/IA.');return;
 }
 // Reject incomplete/ambiguous integer inputs before launching any games.
 // Number('') is 0, so a missing seed must never be treated as an explicit zero.
 const integer=(value,label)=>{if(!/^\d+$/.test(value))throw Error('Entier décimal invalide : '+label);return Number(value);};
 const num=(k,fallback)=>opt[k]===undefined?fallback:integer(opt[k],k);
 const seeds=opt.seeds===undefined?[17]:opt.seeds.split(',').map(x=>integer(x,'graine'));
 const report=runBalanceBatch({offset:num('offset',0),pairCount:num('pairs',1),seeds,maxActions:num('max-actions',12),difficulty:opt.difficulty??'easy'});
 const json=JSON.stringify(report,null,2);
 if(opt.output){writeFileSync(opt.output,json+'\n',{flag:'wx',encoding:'utf8'});console.log(JSON.stringify({parameters:report.parameters,sample:report.sample,observedFrames:report.observedFrames},null,2));}
 else console.log(json);
 if(report.sample.anomalies)process.exitCode=1;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{cli(process.argv.slice(2));}catch(e){console.error('Observatoire : '+e.message);process.exitCode=2;}
}
