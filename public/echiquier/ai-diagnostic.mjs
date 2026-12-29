// Local, export-only diagnostic envelope; never use on the private PvP protocol.
// Keep the original anonymized replay untouched; add a canonically reconstructed
// focus (or explicitly unavailable state) and a restricted verification receipt.
import {newGame,playMove,playSpell} from './engine.mjs?v=22.0';
import {encodeCanonical} from './match-codec.mjs?v=22.0';
import {verifyAiReplay,MAX_REPLAY_ACTIONS} from './ai-replay-verifier.mjs?v=22.0';
import {createAiReplayStore,isReplayCompatible} from './ai-replay.mjs?v=22.0';

export const AI_DIAGNOSTIC_SCHEMA='echiquier.ai-replay.diagnostic';
export const AI_DIAGNOSTIC_VERSION=1;
export const MAX_DIAGNOSTIC_BYTES=48*1024*1024;
const EPOCH='1970-01-01T00:00:00.000Z';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const explicitFailure=new Set(['INVALID_SCHEMA','INVALID_INTENT','PRIVACY_FIELD_FORBIDDEN','UNSUPPORTED_VERSION','NON_AI_MATCH']);
const changedTransition=new Set(['TRANSITION_MISMATCH','STATE_HASH_MISMATCH']);
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const exact=(obj,keys)=>record(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const bytes=text=>new TextEncoder().encode(text).length;

function sanitizeReplayShape(replay){
 if(!isReplayCompatible(replay))throw Error('Révision de rejeu incompatible');
 // Existing closed storage schema/forbidden-key validations, no persistence.
 const clean=JSON.parse(createAiReplayStore(null).exportMatchJson(replay));
 if(!UUID.test(clean.matchId)||clean.startedAt!==EPOCH||clean.updatedAt!==EPOCH)throw Error('Rejeu non anonymisé : produire le signalement local avant le diagnostic');
 if(clean.actions.length>MAX_REPLAY_ACTIONS)throw Error('Trop d’actions');
 return clean;
}
function apply(g,{intent}){
 return intent.kind==='move'?playMove(g,intent.from,intent.to,intent.promotion):playSpell(g,intent.spellId,intent.from,intent.to);
}
function getFocus(replay,verdict,requested){
 const anomaly=verdict.anomaly;
 const seq=requested??(anomaly?.code==='INITIAL_STATE_MISMATCH'?0:Number.isInteger(anomaly?.actionIndex)?anomaly.actionIndex+1:replay.actions.length);
 if(!Number.isSafeInteger(seq)||seq<0||seq>replay.actions.length||seq>verdict.checkedActions+1)throw Error('Action de diagnostic hors périmètre vérifié');
 if(anomaly?.code==='INITIAL_STATE_MISMATCH')return {seq,status:'unavailable',before:null,after:null};
 const init=replay.initial;
 const g=newGame(init.frames.w,init.frames.b,init.customFen?init.fen:undefined,{rapid:init.rapid,seed:init.rngSeed,kitLevels:init.kitLevels});
 if(seq===0)return {seq,status:'initial',before:null,after:encodeCanonical(g)};
 for(let i=0;i<seq-1;i++)if(!apply(g,replay.actions[i]))throw Error('Reconstruction du préfixe vérifié impossible');
 const before=encodeCanonical(g);
 if(seq<=verdict.checkedActions){
  if(!apply(g,replay.actions[seq-1]))throw Error('Reconstruction de la transition vérifiée impossible');
  return {seq,status:'verified',before,after:encodeCanonical(g)};
 }
 // Only reproduce the post-state when the canonical verifier actually
 // attempted the transition and identified a different recorded result.
 // For an illegal/wrong-side/wrong-seq intent retain the verified before only.
 if(changedTransition.has(anomaly?.code)&&apply(g,replay.actions[seq-1]))return {seq,status:'divergent',before,after:encodeCanonical(g)};
 return {seq,status:'refused',before,after:null};
}
export function buildAiDiagnostic(anonymizedReplay,{focusSeq}={}){
 const replay=sanitizeReplayShape(anonymizedReplay);
 const v=verifyAiReplay(replay);
 if(explicitFailure.has(v.anomaly?.code))throw Error('Rejeu malformé ou incompatible : '+v.anomaly.code);
 const diagnostic={schema:AI_DIAGNOSTIC_SCHEMA,version:AI_DIAGNOSTIC_VERSION,replay,focus:getFocus(replay,v,focusSeq),
  verdict:{scope:v.verificationScope,replayOk:v.ok,checkedActions:v.checkedActions,code:v.anomaly?.code??null}};
 if(bytes(JSON.stringify(diagnostic))>MAX_DIAGNOSTIC_BYTES)throw Error('Diagnostic trop volumineux');
 return diagnostic;
}

// The original replay is validated afresh; never trust a provided canonical
// string, alleged pass/fail or focus receipt. Report validity and replay
// validity are distinct: a truthful reproduction of an anomaly is valid.
export function verifyAiDiagnostic(doc){
 try{
  if(!exact(doc,['schema','version','replay','focus','verdict'])||doc.schema!==AI_DIAGNOSTIC_SCHEMA||doc.version!==AI_DIAGNOSTIC_VERSION||
    !exact(doc.focus,['seq','status','before','after'])||!exact(doc.verdict,['scope','replayOk','checkedActions','code'])||
    bytes(JSON.stringify(doc))>MAX_DIAGNOSTIC_BYTES)return {ok:false,code:'INVALID_DIAGNOSTIC'};
  const actual=buildAiDiagnostic(doc.replay,{focusSeq:doc.focus.seq});
  const equal=(a,b)=>Object.keys(a).every(k=>a[k]===b[k]);
  if(!equal(actual.focus,doc.focus)||!equal(actual.verdict,doc.verdict))return {ok:false,code:'DIAGNOSTIC_DIVERGENCE'};
  return {ok:true,code:null,verdict:actual.verdict,focus:{seq:actual.focus.seq,status:actual.focus.status}};
 }catch{return {ok:false,code:'INVALID_DIAGNOSTIC'};}
}
