#!/usr/bin/env node
// Pure offline CLI verifier for exported local AI match replay JSON files.
// Usage: node tools/verify-ai-replay.mjs <path-to-replay.json>
import fs from 'node:fs/promises';
import {AI_DIAGNOSTIC_SCHEMA,verifyAiDiagnostic,MAX_DIAGNOSTIC_BYTES} from '../public/echiquier/ai-diagnostic.mjs';
import {
  AI_REPLAY_BUNDLE_SCHEMA,
  verifyAiReplay,
  verifyAiReplayBundle
} from '../public/echiquier/ai-replay-verifier.mjs';

const file=process.argv[2];
if(!file){
  console.error('Usage: node tools/verify-ai-replay.mjs <replay-or-bundle-or-diagnostic.json>');
  process.exit(2);
}

let parsed;
try{
  if((await fs.stat(file)).size>MAX_DIAGNOSTIC_BYTES)throw Error('Document trop volumineux');
  parsed=JSON.parse(await fs.readFile(file,'utf8'));
}catch(e){
  console.error('ERROR: Unable to read/parse JSON:',e.message);
  process.exit(2);
}

if(parsed?.schema===AI_DIAGNOSTIC_SCHEMA){
  const report=verifyAiDiagnostic(parsed);
  if(!report.ok){console.error('FAIL diagnostic',JSON.stringify(report));process.exit(1);}
  console.log('OK diagnostic : focus='+report.focus.seq+' ('+report.focus.status+'), cohérent avec le rejeu strict du même moteur.');
  if(!report.verdict.replayOk){
    console.error('DIVERGENCE reproduite : '+report.verdict.code+' ('+report.verdict.checkedActions+' actions vérifiées).');
    process.exit(1);
  }
  process.exit(0);
}
const isBundle=parsed&&typeof parsed==='object'&&parsed.schema===AI_REPLAY_BUNDLE_SCHEMA;
const verdict=isBundle?verifyAiReplayBundle(parsed):verifyAiReplay(parsed);

if(verdict.ok){
  if(isBundle){
    console.log(`OK [same-engine-replay] ${verdict.verifiedCount}/${verdict.totalCount} match(s) verified without divergence.`);
  }else{
    console.log(`OK [same-engine-replay] match=${verdict.matchId} actions=${verdict.checkedActions} status=${verdict.finalStatus}`);
  }
  console.log(verdict.proofNote);
  process.exit(0);
}else{
  console.error('FAIL',JSON.stringify(verdict,null,2));
  process.exit(1);
}
