// Bounded local AI (Céphalon) replay journal and manual JSON export.
// Strictly excludes local duel and PvP; zero network calls, zero profile/PII fields.
import {outcome} from './engine.mjs?v=22.0';
import {
  AI_REPLAY_SCHEMA,
  AI_REPLAY_BUNDLE_SCHEMA,
  AI_REPLAY_VERSION,
  AI_REPLAY_ENGINE_VERSION,
  AI_REPLAY_CODEC_VERSION,
  VERIFICATION_SCOPE,
  PROOF_NOTE,
  createInitialDescriptor,
  extractActionSnapshot,
  findForbiddenPrivacyKey
} from './ai-replay-verifier.mjs?v=22.0';

export const AI_REPLAY_STORAGE_KEY='echiquier-du-neant.ai-replay.v1';
export const AI_REPLAY_STORE_SCHEMA='echiquier.ai-replay.store';
export const DEFAULT_MAX_MATCHES=20;
export const DEFAULT_MAX_BYTES=512*1024;

const utf8Bytes=s=>new TextEncoder().encode(s).length;

export function generateLocalMatchId(){
  if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
  const bytes=new Uint8Array(16);
  if(globalThis.crypto?.getRandomValues){
    globalThis.crypto.getRandomValues(bytes);
  }else{
    for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256);
  }
  bytes[6]=(bytes[6]&0x0f)|0x40;
  bytes[8]=(bytes[8]&0x3f)|0x80;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}

const makeError=(message,code)=>Object.assign(new Error(message),{code});
const emptyStore=()=>({schema:AI_REPLAY_STORE_SCHEMA,schemaVersion:AI_REPLAY_VERSION,matches:[]});
const isPlainRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const VALID_TRACKS=['discovery','progression'];
const VALID_STATUSES=['in_progress','interrupted','finished','abandoned'];

const keys=(obj,allowed,required=allowed)=>isPlainRecord(obj)&&Object.keys(obj).every(k=>allowed.includes(k))&&required.every(k=>Object.hasOwn(obj,k));
const version=n=>Number.isSafeInteger(n)&&n>0;
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const str=(s,max=256)=>typeof s==='string'&&s.length>0&&s.length<=max;
const hash=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const stamp=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(s);
const anchor=s=>str(s)&&/^[A-Za-z0-9:_%-]+$/.test(s);
const matchId=s=>str(s,128)&&/^[A-Za-z0-9_-]+$/.test(s);
const sides=['w','b'];
const pair=(obj,test)=>keys(obj,sides)&&sides.every(k=>test(obj[k]));
const requiredAction=['seq','seat','actor','intent','bonus','ply','turns','fen','rollIndex','stateHash'];
const requiredMatch=['schema','schemaVersion','engineVersion','codecVersion','matchId','mode','track','status','startedAt','updatedAt','initial','actions','result'];
export const isReplayCompatible=m=>m?.schema===AI_REPLAY_SCHEMA&&m.schemaVersion===AI_REPLAY_VERSION&&m.engineVersion===AI_REPLAY_ENGINE_VERSION&&m.codecVersion===AI_REPLAY_CODEC_VERSION;

// Storage shape validation only. Never invoke the current engine or its frame/decree
// catalogs to decide whether historical JSON is readable. Unknown versions are
// preserved only when their representation is this closed, safe envelope.
function validStoredAction(a){
  if(!keys(a,[...requiredAction,'dice','decree'],requiredAction)||!version(a.seq)||!sides.includes(a.seat)||!['human','cpu'].includes(a.actor)||typeof a.bonus!=='boolean'||!integer(a.ply)||!pair(a.turns,integer)||!str(a.fen,256)||!integer(a.rollIndex)||!hash(a.stateHash))return false;
  if(Object.hasOwn(a,'dice')&&(!Array.isArray(a.dice)||a.dice.length!==3||!a.dice.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=6)))return false;
  if(Object.hasOwn(a,'decree')&&!anchor(a.decree))return false;
  const i=a.intent;
  if(i?.kind==='move')return keys(i,['kind','from','to','promotion'],['kind','from','to'])&&[i.from,i.to].every(s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s))&&(!Object.hasOwn(i,'promotion')||str(i.promotion,1));
  return i?.kind==='spell'&&keys(i,['kind','spellId','from','to'])&&[i.spellId,i.from,i.to].every(anchor);
}
function isStoredMatchValid(m){
  if(!keys(m,requiredMatch)||m.schema!==AI_REPLAY_SCHEMA||!version(m.schemaVersion)||!version(m.codecVersion)||!str(m.engineVersion,64)||!/^[A-Za-z0-9._+-]+$/.test(m.engineVersion)||m.mode!=='cpu'||!matchId(m.matchId)||!VALID_TRACKS.includes(m.track)||!VALID_STATUSES.includes(m.status)||!stamp(m.startedAt)||!stamp(m.updatedAt))return false;
  const init=m.initial;
  if(!keys(init,['frames','rapid','kitLevels','rngSeed','fen','customFen','stateHash'])||!pair(init.frames,k=>str(k,128))||typeof init.rapid!=='boolean'||!pair(init.kitLevels,version)||!integer(init.rngSeed)||init.rngSeed>0xffffffff||!str(init.fen,256)||typeof init.customFen!=='boolean'||!hash(init.stateHash))return false;
  if(!Array.isArray(m.actions)||!m.actions.every(validStoredAction))return false;
  if(m.status==='in_progress'||m.status==='interrupted'){
    if(m.result!==null)return false;
  }else if(!keys(m.result,['kind','type','winner','reason','resignedBy'],['kind','type','reason'])||!str(m.result.reason,1024)||!['win','draw'].includes(m.result.type)||!['engine','draw_agreed','abandon'].includes(m.result.kind)||Object.hasOwn(m.result,'winner')&&!sides.includes(m.result.winner)||Object.hasOwn(m.result,'resignedBy')&&!sides.includes(m.result.resignedBy))return false;
  if(m.result!==null){
    const r=m.result;
    if(r.type==='win'?!sides.includes(r.winner):Object.hasOwn(r,'winner'))return false;
    if(m.status==='abandoned'&&(r.kind!=='abandon'||r.type!=='win'||!sides.includes(r.resignedBy)))return false;
    if(m.status==='finished'&&(r.kind==='abandon'||Object.hasOwn(r,'resignedBy')||r.kind==='draw_agreed'&&r.type!=='draw'))return false;
  }
  return !findForbiddenPrivacyKey(m);
}

function validateStoreEnvelope(raw){
  if(!isPlainRecord(raw)||Object.keys(raw).some(k=>!['schema','schemaVersion','matches'].includes(k))||raw.schema!==AI_REPLAY_STORE_SCHEMA||!version(raw.schemaVersion)||!Array.isArray(raw.matches)){
    throw makeError('Journal de rejeu IA illisible : données locales laissées intactes.','AI_REPLAY_CORRUPT');
  }
  const seenIds=new Set();
  for(const m of raw.matches){
    if(!isStoredMatchValid(m)||seenIds.has(m.matchId)){
      throw makeError('Journal de rejeu IA illisible : données locales laissées intactes.','AI_REPLAY_CORRUPT');
    }
    seenIds.add(m.matchId);
  }
  return raw;
}

export function createAiReplayStore(storage,{maxMatches=DEFAULT_MAX_MATCHES,maxBytes=DEFAULT_MAX_BYTES}={}){
  const capMatches=Math.max(1,Math.floor(maxMatches));
  const capBytes=Math.max(1024,Math.floor(maxBytes));

  function read(){
    if(!storage||typeof storage.getItem!=='function'){
      throw makeError('Stockage local indisponible pour le journal IA.','AI_REPLAY_STORAGE');
    }
    let text;
    try{text=storage.getItem(AI_REPLAY_STORAGE_KEY);}catch{
      throw makeError('Stockage local indisponible pour le journal IA.','AI_REPLAY_STORAGE');
    }
    if(text===null)return emptyStore();
    let parsed;
    try{parsed=JSON.parse(text);}catch{
      throw makeError('Journal de rejeu IA illisible : données locales laissées intactes.','AI_REPLAY_CORRUPT');
    }
    return validateStoreEnvelope(parsed);
  }

  function safeList(){
    try{
      const doc=read();
      const totalBytes=utf8Bytes(JSON.stringify(doc));
      return {ok:true,matches:doc.matches,incompatibleCount:doc.matches.filter(m=>!isReplayCompatible(m)).length,storeSchemaVersion:doc.schemaVersion,totalBytes,error:'',code:null};
    }catch(e){
      return {ok:false,matches:[],incompatibleCount:0,totalBytes:0,error:e.message,code:e.code||'AI_REPLAY_STORAGE'};
    }
  }

  function writeEnvelope(matches,storeSchemaVersion=AI_REPLAY_VERSION){
    if(!storage||typeof storage.setItem!=='function'){
      return {ok:false,code:'AI_REPLAY_STORAGE',error:'Stockage local indisponible.'};
    }
    if(!matches.length){
      try{
        if(typeof storage.removeItem==='function')storage.removeItem(AI_REPLAY_STORAGE_KEY);
        else storage.setItem(AI_REPLAY_STORAGE_KEY,JSON.stringify(emptyStore()));
        return {ok:true,totalMatches:0,totalBytes:0};
      }catch{
        return {ok:false,code:'STORAGE_WRITE_FAILED',error:'Impossible de nettoyer le stockage local.'};
      }
    }
    const serialized=JSON.stringify({schema:AI_REPLAY_STORE_SCHEMA,schemaVersion:storeSchemaVersion,matches});
    try{
      storage.setItem(AI_REPLAY_STORAGE_KEY,serialized);
      return {ok:true,totalMatches:matches.length,totalBytes:utf8Bytes(serialized)};
    }catch{
      return {ok:false,code:'STORAGE_WRITE_FAILED',error:'Quota local atteint ou écriture refusée.'};
    }
  }

  function saveMatch(match){
    if(!match||typeof match!=='object'||match.schema!==AI_REPLAY_SCHEMA||match.mode!=='cpu'){
      return {ok:false,code:'NON_AI_MATCH',error:'Seules les parties contre le Céphalon peuvent être enregistrées.'};
    }
    const forbidden=findForbiddenPrivacyKey(match);
    if(forbidden){
      return {ok:false,code:'PRIVACY_FIELD_FORBIDDEN',error:`Champ interdit détecté : ${forbidden}.`};
    }
    let current;
    try{
      current=read();
    }catch(e){
      return {ok:false,code:e.code||'AI_REPLAY_STORAGE',error:e.message};
    }

    if(!isStoredMatchValid(match)||!isReplayCompatible(match))return {ok:false,code:'INVALID_MATCH',error:'Nouveau match incompatible ou malformé.'};
    if(current.matches.some(m=>m.matchId===match.matchId&&!isReplayCompatible(m)))return {ok:false,code:'HISTORICAL_ID_COLLISION',error:'Un match historique portant cet identifiant est conservé intact.'};
    const clean=structuredClone(match);
    const next=[clean,...current.matches.filter(m=>m&&m.matchId!==clean.matchId)];
    let evictedCount=0;

    while(next.length>capMatches){
      next.pop();
      evictedCount++;
    }

    const serialize=list=>JSON.stringify({schema:AI_REPLAY_STORE_SCHEMA,schemaVersion:current.schemaVersion,matches:list});
    while(next.length>1&&utf8Bytes(serialize(next))>capBytes){
      next.pop();
      evictedCount++;
    }
    if(utf8Bytes(serialize(next))>capBytes){
      return {ok:false,code:'MATCH_TOO_LARGE',error:'Ce match dépasse la limite locale d’octets.'};
    }

    while(next.length>=1){
      const written=writeEnvelope(next,current.schemaVersion);
      if(written.ok){
        return {ok:true,evictedCount,totalMatches:written.totalMatches,totalBytes:written.totalBytes};
      }
      if(next.length===1){
        return {ok:false,code:written.code,error:written.error};
      }
      next.pop();
      evictedCount++;
    }
    return {ok:false,code:'STORAGE_WRITE_FAILED',error:'Sauvegarde locale impossible.'};
  }

  function deleteMatch(matchId){
    let current;
    try{current=read();}catch(e){return {ok:false,code:e.code||'AI_REPLAY_STORAGE',error:e.message};}
    const next=current.matches.filter(m=>m&&m.matchId!==matchId);
    const written=writeEnvelope(next,current.schemaVersion);
    return written.ok?{ok:true,removed:next.length!==current.matches.length,totalMatches:written.totalMatches}:written;
  }

  function clear(){
    if(!storage)return {ok:false,code:'AI_REPLAY_STORAGE',error:'Stockage local indisponible.'};
    try{
      if(typeof storage.removeItem==='function')storage.removeItem(AI_REPLAY_STORAGE_KEY);
      else storage.setItem(AI_REPLAY_STORAGE_KEY,JSON.stringify(emptyStore()));
      return {ok:true};
    }catch{
      return {ok:false,code:'STORAGE_WRITE_FAILED',error:'Suppression locale impossible.'};
    }
  }

  function exportMatchJson(matchOrId){
    const match=typeof matchOrId==='string'
      ? read().matches.find(m=>m&&m.matchId===matchOrId)
      : matchOrId;
    if(!match)throw makeError('Match introuvable dans le journal local.','MATCH_NOT_FOUND');

    if(match.mode!=='cpu')throw makeError('Export réservé aux matchs contre le Céphalon.','NON_AI_MATCH');
    const forbidden=findForbiddenPrivacyKey(match);
    if(forbidden)throw makeError(`Champ interdit détecté : ${forbidden}.`,'PRIVACY_FIELD_FORBIDDEN');
    if(!isStoredMatchValid(match))throw makeError('Match illisible : export refusé.','AI_REPLAY_CORRUPT');
    return JSON.stringify(match,null,2);
  }

  // Voluntary diagnostic: keep the exact replay contract and remove the two
  // correlatable metadata fields. Fresh export-only UUID is never stored.
  // Anomaly exports deliberately do not require a successful replay.
  function exportDiagnosticMatchJson(matchOrId){
    const report=JSON.parse(exportMatchJson(matchOrId));
    if(!isReplayCompatible(report))throw makeError('Révision incompatible : utiliser la révision exacte pour créer le signalement.','UNSUPPORTED_VERSION');
    report.matchId=generateLocalMatchId();
    report.startedAt='1970-01-01T00:00:00.000Z';
    report.updatedAt=report.startedAt;
    return JSON.stringify(report,null,2);
  }

  function exportAllJson(now=()=>new Date().toISOString()){
    const doc=read();
    const bundle={
      schema:AI_REPLAY_BUNDLE_SCHEMA,
      schemaVersion:AI_REPLAY_VERSION,
      engineVersion:AI_REPLAY_ENGINE_VERSION,
      exportedAt:now(),
      matchCount:doc.matches.length,
      verificationScope:VERIFICATION_SCOPE,
      proofNote:PROOF_NOTE,
      matches:doc.matches
    };
    const forbidden=findForbiddenPrivacyKey(bundle);
    if(forbidden)throw makeError(`Champ interdit détecté : ${forbidden}.`,'PRIVACY_FIELD_FORBIDDEN');
    return JSON.stringify(bundle,null,2);
  }

  return {
    maxMatches:capMatches,
    maxBytes:capBytes,
    read,
    safeList,
    saveMatch,
    deleteMatch,
    clear,
    exportMatchJson,
    exportDiagnosticMatchJson,
    exportAllJson
  };
}

export function createAiReplaySession({
  game,
  mode,
  track='discovery',
  customFen=false,
  store=null,
  now=()=>new Date().toISOString(),
  matchId=generateLocalMatchId()
}){
  // Strictly ignore local duel, PvP, or any non-CPU match.
  if(mode!=='cpu'||!game)return null;
  if(!['discovery','progression'].includes(track))return null;

  const startedAt=now();
  const initial=createInitialDescriptor(game,{customFen});
  const match={
    schema:AI_REPLAY_SCHEMA,
    schemaVersion:AI_REPLAY_VERSION,
    engineVersion:AI_REPLAY_ENGINE_VERSION,
    codecVersion:AI_REPLAY_CODEC_VERSION,
    matchId,
    mode:'cpu',
    track,
    status:'in_progress',
    startedAt,
    updatedAt:startedAt,
    initial,
    actions:[],
    result:null
  };

  let persisted=false;
  let lastError='';

  function persist(){
    if(!store)return {ok:true,evictedCount:0,totalMatches:0,totalBytes:0};
    const res=store.saveMatch(match);
    if(res.ok){persisted=true;lastError='';}
    else lastError=res.error||'Erreur de stockage local.';
    return res;
  }

  function recordCommittedAction(postGame,{seat,intent}){
    const seq=match.actions.length+1;
    const actor=seat==='w'?'human':'cpu';
    let entry;
    try{
      entry=extractActionSnapshot(postGame,{seq,seat,actor,intent});
    }catch(e){
      lastError=e.message;
      return {ok:false,error:e.message};
    }
    match.actions.push(entry);
    match.updatedAt=now();
    const out=outcome(postGame);
    if(out){
      match.status='finished';
      match.result={
        kind:'engine',
        type:out.type,
        ...(out.winner?{winner:out.winner}:{}),
        reason:out.reason
      };
    }else if(match.status==='interrupted'){
      match.status='in_progress';
      match.result=null;
    }
    const storageResult=persist();
    return {ok:true,match:structuredClone(match),storageResult};
  }

  function finishVoluntary(kind){
    if(match.status==='finished'||match.status==='abandoned')return {ok:false};
    match.updatedAt=now();
    if(kind==='abandon'){
      match.status='abandoned';
      match.result={kind:'abandon',type:'win',winner:'b',resignedBy:'w',reason:'Abandon'};
    }else if(kind==='draw_agreed'){
      match.status='finished';
      match.result={kind:'draw_agreed',type:'draw',reason:'Accord mutuel'};
    }else{
      return {ok:false};
    }
    const storageResult=persist();
    return {ok:true,match:structuredClone(match),storageResult};
  }

  function markInterrupted(){
    if(match.status!=='in_progress'||!match.actions.length)return {ok:false};
    match.status='interrupted';
    match.result=null;
    match.updatedAt=now();
    const storageResult=persist();
    return {ok:true,match:structuredClone(match),storageResult};
  }

  function resumeInterrupted(){
    if(match.status!=='interrupted'||match.result!==null)return {ok:false};
    match.status='in_progress';
    match.updatedAt=now();
    const storageResult=persist();
    return {ok:true,match:structuredClone(match),storageResult};
  }

  return {
    matchId,
    recordCommittedAction,
    finishVoluntary,
    markInterrupted,
    resumeInterrupted,
    getMatch:()=>structuredClone(match),
    hasPersisted:()=>persisted,
    lastStorageError:()=>lastError
  };
}
