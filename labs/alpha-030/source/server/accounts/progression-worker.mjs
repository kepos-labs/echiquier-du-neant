import {parentPort,workerData} from 'node:worker_threads';
import {decodeCanonical,encodeCanonical,applyIntent} from '../../public/echiquier/match-codec.mjs';
import {chooseCpuAction} from '../../public/echiquier/cpu-strategy.mjs';
import {outcome} from '../../public/echiquier/engine.mjs?v=22.0';
try{
 const {canonical,intent,expectedSeq}=workerData;
 let g=decodeCanonical(canonical);
 const applied=await applyIntent(g,{seat:'w',actionId:'player',expectedSeq,intent});
 if(!applied.ok)parentPort.postMessage({ok:false,code:'ILLEGAL_ACTION'});
 else{
  g=applied.state;
  let count=0;
  while(!outcome(g)&&g.chess.turn()==='b'){
   if(++count>16||g.log.length>=800)throw Error('CPU chain/limit');
   const c=chooseCpuAction(g,{track:'progression',difficulty:'normal'});
   if(!c)throw Error('No CPU action');
   const i=c.type==='move'?{kind:'move',from:c.from,to:c.to,...(c.promotion?{promotion:c.promotion}:{})}:{kind:'spell',spellId:c.id,from:c.from,to:c.to};
   const next=await applyIntent(g,{seat:'b',actionId:'cpu-'+g.log.length,expectedSeq:g.log.length,intent:i});
   if(!next.ok)throw Error('CPU illegal action');
   g=next.state;
  }
  parentPort.postMessage({ok:true,canonical:encodeCanonical(g)});
 }
}catch{parentPort.postMessage({ok:false,code:'CPU_ERROR'});}
