import {newFourLabGame,FOUR_LOCAL_ADMISSIONS} from '../public/echiquier/four-local-admission.mjs';
import {FOUR_KITS,FOUR_TOPOLOGIES,fourLegalActions,applyFourAction} from '../public/echiquier/four-engine.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const result=[],matrix=process.argv.includes('--admission-matrix');
const rows=matrix?Object.entries(FOUR_LOCAL_ADMISSIONS).flatMap(([kit,maps])=>maps.map(topology=>({kit,topology}))):[...Object.keys(FOUR_KITS),...Object.keys(FOUR_LOCAL_ADMISSIONS)].map(kit=>({kit,topology:kit==='xaku'?'island_deployment':kit==='oraxia'?'fortified':'cross'}));
const only=process.argv.find(v=>v.startsWith('--kit='))?.slice(6),selected=only?rows.filter(r=>r.kit===only):rows;assert.ok(selected.length);
for(const {kit,topology} of selected){
 const kits={s:kit,e:'mag',n:'volt',w:'excalibur'};
 try{const g=newFourLabGame({kits,topology,mode:'ffa',firstSeat:'s',localExperimental:true,koumeiSeed:0x26666666}),a=fourLegalActions(g).find(a=>a.kind==='move');const o=applyFourAction(g,a);assert.ok(o.ok);assert.deepEqual(applyFourAction(g,a),o);result.push({kit,topology,pieces:Object.keys(g.board).length,intent:a,replay:true});console.log('GO',kit,topology);}catch(e){result.push({kit,topology,hold:e.code??e.message,detail:e.detail});console.log('HOLD',kit,topology,e.code??e.message);}
}
assert.equal(result.length,only?selected.length:matrix?88:67);writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');if(result.some(r=>r.hold))process.exitCode=2;
