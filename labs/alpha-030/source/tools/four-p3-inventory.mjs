import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {FRAMES,FRAME_TIERS,snapshot,playMove,playSpell,isCheck} from '../public/echiquier/engine.mjs';
import {lessons} from '../public/echiquier/academy-p3.mjs';
import {P3_ADAPTATION} from './four-p3-adaptation.mjs';
const seats=['s','e','n','w'],modes=['ffa','teams'];
const fields=['fen','turns','slots','terrain','offboard','fx','team','corrosion','frozen','ids','grave','burned','flames','bonus','bonusAt','stun'];
const fixtureEvidence=step=>{
 const g=step.createGame(),a=step.solution,before=snapshot(g),learner=g.chess.turn();
 assert.equal(step.verify(g).ok,false,step.id+' pre-action false');
 assert.ok(a.kind==='move'?playMove(g,a.from,a.to,a.promotion):playSpell(g,a.spellId,a.from,a.to),step.id+' actual action');
 assert.equal(isCheck(g,learner),false,step.id+' learner safe');assert.equal(step.verify(g).ok,true,step.id+' post-action true');
 const after=snapshot(g),delta=Object.fromEntries(fields.filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])).map(k=>[k,{before:before[k],after:after[k]}]));
 return {id:step.id,learner,objective:step.objective,solution:a,fenBefore:before.fen,fenAfter:after.fen,delta};
};
export function inventoryP3(){
 const ids=FRAME_TIERS[2].keys;assert.deepEqual(Object.keys(P3_ADAPTATION),ids);assert.deepEqual(lessons.map(l=>l.id),ids);
 const frames=ids.map(id=>{
  const f=FRAMES[id],l=lessons.find(x=>x.id===id),m=P3_ADAPTATION[id];assert.deepEqual(Object.keys(m),['passive',...f.spells.map(s=>s.id)]);assert.equal(l.steps.length,5);
  const evidence=l.steps.map(fixtureEvidence),rules=[{id:'passive',name:'Passif',desc:f.desc},...f.spells].map(rule=>({id:rule.id,name:rule.name,desc:rule.desc,...(rule.id==='passive'?{}:{uses:rule.uses,cd:rule.cd,unlock:rule.unlock}),sourceFixture:rule.id==='passive'?id+'-passif':id+'-'+rule.id,adaptation:m[rule.id],nativeStatus:'DEFERRED',nativePlan:seats.flatMap(seat=>modes.map(mode=>({seat,mode,oracle:m[rule.id].oracle,status:'NOT_RUN_NATIVE'})))}));
  for(const rule of rules)assert.ok(evidence.some(e=>e.id===rule.sourceFixture),id+' / '+rule.id);
  return {id,name:f.name,rules,evidence};
 });
 const counts={frames:frames.length,powers:frames.reduce((n,f)=>n+f.rules.length-1,0),passives:frames.length,fixtures1v1:frames.reduce((n,f)=>n+f.evidence.length,0),plannedNativeCases:frames.reduce((n,f)=>n+f.rules.reduce((k,r)=>k+r.nativePlan.length,0),0),nativeFullKitsValidated:0};
 assert.deepEqual(counts,{frames:24,powers:72,passives:24,fixtures1v1:120,plannedNativeCases:768,nativeFullKitsValidated:0});
 return {source:'0.25 P3 source 2f5ac28',scope:'1v1 engine evidence + independent four-seat proposals, not native compatibility',counts,frames};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const result=inventoryP3();if(process.argv.includes('--summary'))console.log(JSON.stringify(result.counts,null,2));else console.log(JSON.stringify(result,null,2));}
