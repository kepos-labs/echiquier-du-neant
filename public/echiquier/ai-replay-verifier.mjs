// Pure deterministic verifier for local AI (Céphalon) match replays.
// No DOM, no storage, no network. Distinguishes same-engine divergence detection
// from independent external legality proof.
import {newGame,normalMoves,spellActions,playMove,playSpell,outcome,FRAMES} from './engine.mjs?v=22.0';
import {encodeCanonical} from './match-codec.mjs?v=22.0';
import {ENGINE_REVISION,CODEC_VERSION,MAX_ACTIONS,SQUARE,DECREES} from './match-schema.mjs?v=22.0';
import {cpuAcceptsDraw} from './match-end.mjs?v=22.0';

export const AI_REPLAY_SCHEMA='echiquier.ai-replay.match';
export const AI_REPLAY_BUNDLE_SCHEMA='echiquier.ai-replay.bundle';
export const AI_REPLAY_VERSION=1;
export const AI_REPLAY_ENGINE_VERSION=ENGINE_REVISION;
export const AI_REPLAY_CODEC_VERSION=CODEC_VERSION;
export const MAX_REPLAY_ACTIONS=MAX_ACTIONS;

export const VERIFICATION_SCOPE='same-engine-replay';
export const PROOF_NOTE='Vérifie l’absence de divergence par rejeu strict dans le même moteur ('+ENGINE_REVISION+') ; ne constitue pas une preuve indépendante de légalité externe ni une garantie anti-triche.';

const SIDE=['w','b'];
const TRACKS=['discovery','progression'];
const STATUSES=['in_progress','interrupted','finished','abandoned'];
const PROMOTIONS=['q','r','b','n','p'];
const HEX64=/^[0-9a-f]{64}$/;
const MATCH_ID=/^[A-Za-z0-9_-]{1,128}$/;
const ANCHOR=/^[A-Za-z0-9:_%-]+$/;
const ISO_TS=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

export const FORBIDDEN_PRIVACY_KEYS=Object.freeze([
  'pseudo','username','displayName','playerName','handle','email','mail',
  'ip','ipAddress','fingerprint','userAgent','origin','url','referrer',
  'profile','balance','vestiges','ledger','contracts','purchases',
  'seatToken','token','auth','cookie','secret','account','accountId'
]);

const SHA_K=new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
]);
const SHA_H0=new Uint32Array([
  0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19
]);

// Synchronous pure-JS SHA-256 (FIPS 180-4) so canonical digests match Web Crypto
// stateDigest without async races or HTTPS-only crypto.subtle restrictions.
export function sha256Hex(text){
  const bytes=new TextEncoder().encode(String(text));
  const len=bytes.length;
  const bitLenHi=Math.floor(len/0x20000000);
  const bitLenLo=(len<<3)>>>0;
  const total=((len+9+63)&~63);
  const buf=new Uint8Array(total);
  buf.set(bytes);
  buf[len]=0x80;
  const view=new DataView(buf.buffer);
  view.setUint32(total-8,bitLenHi,false);
  view.setUint32(total-4,bitLenLo,false);

  const h=new Uint32Array(SHA_H0);
  const w=new Uint32Array(64);
  for(let off=0;off<total;off+=64){
    for(let i=0;i<16;i++)w[i]=view.getUint32(off+i*4,false);
    for(let i=16;i<64;i++){
      const s0=((w[i-15]>>>7)|(w[i-15]<<25))^((w[i-15]>>>18)|(w[i-15]<<14))^(w[i-15]>>>3);
      const s1=((w[i-2]>>>17)|(w[i-2]<<15))^((w[i-2]>>>19)|(w[i-2]<<13))^(w[i-2]>>>10);
      w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;
    }
    let a=h[0],b=h[1],c=h[2],d=h[3],e=h[4],f=h[5],g=h[6],j=h[7];
    for(let i=0;i<64;i++){
      const S1=((e>>>6)|(e<<26))^((e>>>11)|(e<<21))^((e>>>25)|(e<<7));
      const ch=(e&f)^(~e&g);
      const temp1=(j+S1+ch+SHA_K[i]+w[i])>>>0;
      const S0=((a>>>2)|(a<<30))^((a>>>13)|(a<<19))^((a>>>22)|(a<<10));
      const maj=(a&b)^(a&c)^(b&c);
      const temp2=(S0+maj)>>>0;
      j=g;g=f;f=e;e=(d+temp1)>>>0;d=c;c=b;b=a;a=(temp1+temp2)>>>0;
    }
    h[0]=(h[0]+a)>>>0;h[1]=(h[1]+b)>>>0;h[2]=(h[2]+c)>>>0;h[3]=(h[3]+d)>>>0;
    h[4]=(h[4]+e)>>>0;h[5]=(h[5]+f)>>>0;h[6]=(h[6]+g)>>>0;h[7]=(h[7]+j)>>>0;
  }
  let out='';
  for(let i=0;i<8;i++)out+=h[i].toString(16).padStart(8,'0');
  return out;
}

export function canonicalStateHash(game){
  return sha256Hex(encodeCanonical(game));
}

export function createInitialDescriptor(game,{customFen=false}={}){
  return {
    frames:{w:game.frames.w,b:game.frames.b},
    rapid:!!game.rapid,
    kitLevels:{w:game.kitLevels.w,b:game.kitLevels.b},
    rngSeed:game.rngSeed>>>0,
    fen:game.chess.fen({forceEnpassantSquare:true}),
    customFen:!!customFen,
    stateHash:canonicalStateHash(game)
  };
}

export function extractActionSnapshot(game,{seq,seat,actor,intent}){
  const lastLog=game.log.at(-1);
  if(!lastLog)throw new Error('Cannot extract replay action from empty game log');
  const cleanIntent=intent.kind==='move'
    ? {kind:'move',from:intent.from,to:intent.to,...(intent.promotion?{promotion:intent.promotion}:{})}
    : {kind:'spell',spellId:intent.spellId,from:intent.from,to:intent.to};
  return {
    seq,
    seat,
    actor,
    intent:cleanIntent,
    bonus:!!lastLog.bonus,
    ply:game.ply,
    turns:{w:game.turns.w,b:game.turns.b},
    fen:game.chess.fen({forceEnpassantSquare:true}),
    rollIndex:game.rollIndex,
    ...(Array.isArray(lastLog.dice)?{dice:lastLog.dice.slice(0,3)}:{}),
    ...(DECREES.includes(lastLog.decree)?{decree:lastLog.decree}:{}),
    stateHash:canonicalStateHash(game)
  };
}

const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const hasStrictKeys=(x,allowed,required=allowed)=>isRecord(x)&&Object.keys(x).every(k=>allowed.includes(k))&&required.every(k=>Object.hasOwn(x,k));
const isAnchor=x=>typeof x==='string'&&x.length>0&&x.length<=256&&ANCHOR.test(x);

export function findForbiddenPrivacyKey(value,depth=0,path=''){
  if(depth>16||value===null||typeof value!=='object')return null;
  if(Array.isArray(value)){
    for(let i=0;i<value.length;i++){
      const found=findForbiddenPrivacyKey(value[i],depth+1,`${path}[${i}]`);
      if(found)return found;
    }
    return null;
  }
  for(const [k,v] of Object.entries(value)){
    if(FORBIDDEN_PRIVACY_KEYS.includes(k))return path?`${path}.${k}`:k;
    const found=findForbiddenPrivacyKey(v,depth+1,path?`${path}.${k}`:k);
    if(found)return found;
  }
  return null;
}

function validIntent(x){
  if(!isRecord(x)||!['move','spell'].includes(x.kind))return false;
  if(x.kind==='move'){
    return hasStrictKeys(x,['kind','from','to','promotion'],['kind','from','to'])
      &&typeof x.from==='string'&&SQUARE.test(x.from)
      &&typeof x.to==='string'&&SQUARE.test(x.to)
      &&(!Object.hasOwn(x,'promotion')||PROMOTIONS.includes(x.promotion));
  }
  return hasStrictKeys(x,['kind','spellId','from','to'])
    &&isAnchor(x.spellId)&&isAnchor(x.from)&&isAnchor(x.to);
}

function failResult(match,checkedActions,anomaly){
  return {
    ok:false,
    verificationScope:VERIFICATION_SCOPE,
    proofNote:PROOF_NOTE,
    matchId:typeof match?.matchId==='string'?match.matchId:null,
    engineVersion:AI_REPLAY_ENGINE_VERSION,
    checkedActions,
    totalActions:Array.isArray(match?.actions)?match.actions.length:0,
    finalStatus:typeof match?.status==='string'?match.status:null,
    finalOutcome:null,
    finalStateHash:null,
    anomaly
  };
}

export function verifyAiReplay(match){
  if(!isRecord(match)){
    return failResult(match,0,{code:'INVALID_SCHEMA',actionIndex:null,seq:null,message:'Le document de rejeu doit être un objet JSON.'});
  }
  const forbidden=findForbiddenPrivacyKey(match);
  if(forbidden){
    return failResult(match,0,{code:'PRIVACY_FIELD_FORBIDDEN',actionIndex:null,seq:null,message:`Champ interdit (identité ou profil local) détecté : ${forbidden}.`});
  }
  if(match.schema!==AI_REPLAY_SCHEMA||match.schemaVersion!==AI_REPLAY_VERSION||match.engineVersion!==AI_REPLAY_ENGINE_VERSION||match.codecVersion!==AI_REPLAY_CODEC_VERSION){
    return failResult(match,0,{
      code:'UNSUPPORTED_VERSION',
      actionIndex:null,
      seq:null,
      message:'Schéma, version ou révision moteur non prise en charge.',
      expected:{schema:AI_REPLAY_SCHEMA,schemaVersion:AI_REPLAY_VERSION,engineVersion:AI_REPLAY_ENGINE_VERSION,codecVersion:AI_REPLAY_CODEC_VERSION},
      actual:{schema:match.schema,schemaVersion:match.schemaVersion,engineVersion:match.engineVersion,codecVersion:match.codecVersion}
    });
  }
  if(match.mode!=='cpu'){
    return failResult(match,0,{
      code:'NON_AI_MATCH',
      actionIndex:null,
      seq:null,
      message:'Seules les parties contre le Céphalon (mode "cpu") sont admises dans le journal IA.',
      expected:'cpu',
      actual:match.mode
    });
  }
  const topAllowed=['schema','schemaVersion','engineVersion','codecVersion','matchId','mode','track','status','startedAt','updatedAt','initial','actions','result'];
  if(!hasStrictKeys(match,topAllowed,topAllowed)){
    return failResult(match,0,{code:'INVALID_SCHEMA',actionIndex:null,seq:null,message:'Clés racine manquantes ou inconnues dans le rejeu.'});
  }
  if(typeof match.matchId!=='string'||!MATCH_ID.test(match.matchId)){
    return failResult(match,0,{code:'INVALID_SCHEMA',actionIndex:null,seq:null,message:'Identifiant local de match invalide.'});
  }
  if(!TRACKS.includes(match.track)||!STATUSES.includes(match.status)){
    return failResult(match,0,{code:'INVALID_SCHEMA',actionIndex:null,seq:null,message:'Mode de parcours ou statut de match invalide.'});
  }
  if(typeof match.startedAt!=='string'||!ISO_TS.test(match.startedAt)||typeof match.updatedAt!=='string'||!ISO_TS.test(match.updatedAt)){
    return failResult(match,0,{code:'INVALID_SCHEMA',actionIndex:null,seq:null,message:'Horodatage UTC invalide.'});
  }
  if(!Array.isArray(match.actions)||match.actions.length>MAX_REPLAY_ACTIONS){
    return failResult(match,0,{code:'INVALID_SCHEMA',actionIndex:null,seq:null,message:'Liste d’actions invalide ou trop longue.'});
  }

  const init=match.initial;
  const initKeys=['frames','rapid','kitLevels','rngSeed','fen','customFen','stateHash'];
  if(!hasStrictKeys(init,initKeys,initKeys)
    ||!hasStrictKeys(init.frames,SIDE,SIDE)
    ||!Object.hasOwn(FRAMES,init.frames.w)||!Object.hasOwn(FRAMES,init.frames.b)
    ||typeof init.rapid!=='boolean'
    ||!hasStrictKeys(init.kitLevels,SIDE,SIDE)
    ||!Number.isSafeInteger(init.kitLevels.w)||init.kitLevels.w<1||init.kitLevels.w>3
    ||!Number.isSafeInteger(init.kitLevels.b)||init.kitLevels.b<1||init.kitLevels.b>3
    ||!Number.isSafeInteger(init.rngSeed)||init.rngSeed<0||init.rngSeed>0xffffffff
    ||typeof init.fen!=='string'||!init.fen.length||init.fen.length>256
    ||typeof init.customFen!=='boolean'
    ||typeof init.stateHash!=='string'||!HEX64.test(init.stateHash)){
    return failResult(match,0,{code:'INVALID_SCHEMA',actionIndex:null,seq:0,message:'Descripteur d’état initial invalide.'});
  }
  if(match.track==='progression'&&(init.rapid||init.kitLevels.w!==init.kitLevels.b)){
    return failResult(match,0,{code:'INITIAL_STATE_MISMATCH',actionIndex:null,seq:0,message:'Paramètres initiaux incohérents avec le mode Progression.'});
  }

  let state,actualInitFen,actualInitHash;
  try{
    // Historical deployments are verified only by their exact historical engine.
    state=newGame(init.frames.w,init.frames.b,init.customFen?init.fen:undefined,{rapid:init.rapid,seed:init.rngSeed,kitLevels:init.kitLevels});
    actualInitFen=state.chess.fen({forceEnpassantSquare:true});
    actualInitHash=canonicalStateHash(state);
  }catch(e){
    return failResult(match,0,{code:'INITIAL_STATE_MISMATCH',actionIndex:null,seq:0,message:'Reconstruction de l’état initial impossible : '+e.message});
  }
  if(actualInitFen!==init.fen||actualInitHash!==init.stateHash){
    return failResult(match,0,{
      code:'INITIAL_STATE_MISMATCH',
      actionIndex:null,
      seq:0,
      message:'L’état initial reconstruit diverge de l’empreinte enregistrée.',
      expected:{fen:init.fen,stateHash:init.stateHash},
      actual:{fen:actualInitFen,stateHash:actualInitHash}
    });
  }

  const actionAllowed=['seq','seat','actor','intent','bonus','ply','turns','fen','rollIndex','stateHash','dice','decree'];
  const actionRequired=['seq','seat','actor','intent','bonus','ply','turns','fen','rollIndex','stateHash'];

  for(let i=0;i<match.actions.length;i++){
    const entry=match.actions[i];
    const expectedSeq=i+1;
    if(!hasStrictKeys(entry,actionAllowed,actionRequired)
      ||!Number.isSafeInteger(entry.seq)
      ||!SIDE.includes(entry.seat)
      ||!['human','cpu'].includes(entry.actor)
      ||typeof entry.bonus!=='boolean'
      ||!Number.isSafeInteger(entry.ply)||entry.ply<0||entry.ply>MAX_REPLAY_ACTIONS
      ||!hasStrictKeys(entry.turns,SIDE,SIDE)
      ||!Number.isSafeInteger(entry.turns.w)||entry.turns.w<0
      ||!Number.isSafeInteger(entry.turns.b)||entry.turns.b<0
      ||typeof entry.fen!=='string'||!entry.fen.length
      ||!Number.isSafeInteger(entry.rollIndex)||entry.rollIndex<0
      ||typeof entry.stateHash!=='string'||!HEX64.test(entry.stateHash)){
      return failResult(match,i,{code:'INVALID_SCHEMA',actionIndex:i,seq:expectedSeq,message:`Structure d’action invalide à l’index ${i}.`});
    }
    if(entry.seq!==expectedSeq){
      return failResult(match,i,{code:'INVALID_SEQ',actionIndex:i,seq:expectedSeq,message:`Numéro de séquence attendu ${expectedSeq}, reçu ${entry.seq}.`,expected:expectedSeq,actual:entry.seq});
    }
    const preOutcome=outcome(state);
    if(preOutcome){
      return failResult(match,i,{code:'TERMINAL_BEFORE_END',actionIndex:i,seq:entry.seq,message:`Action présente après une position déjà terminale (${preOutcome.reason}) à l’index ${i}.`,actual:preOutcome});
    }
    const expectedSeat=state.chess.turn();
    if(entry.seat!==expectedSeat){
      return failResult(match,i,{code:'WRONG_SEAT',actionIndex:i,seq:entry.seq,message:`Camp au trait attendu "${expectedSeat}", reçu "${entry.seat}" à l’index ${i}.`,expected:expectedSeat,actual:entry.seat});
    }
    const expectedActor=expectedSeat==='w'?'human':'cpu';
    if(entry.actor!==expectedActor){
      return failResult(match,i,{code:'WRONG_ACTOR',actionIndex:i,seq:entry.seq,message:`Acteur attendu "${expectedActor}", reçu "${entry.actor}" à l’index ${i}.`,expected:expectedActor,actual:entry.actor});
    }
    if(!validIntent(entry.intent)){
      return failResult(match,i,{code:'INVALID_INTENT',actionIndex:i,seq:entry.seq,message:`Intention malformée à l’index ${i}.`,actual:entry.intent});
    }

    const intent=entry.intent;
    const isLegal=intent.kind==='move'
      ? normalMoves(state,intent.from).some(m=>m.to===intent.to&&(m.promotion??null)===(intent.promotion??null))
      : spellActions(state,intent.spellId,intent.from).some(a=>a.to===intent.to);
    if(!isLegal){
      return failResult(match,i,{code:'ILLEGAL_ACTION',actionIndex:i,seq:entry.seq,message:`Intention illégale dans cette position à l’index ${i}.`,actual:intent});
    }

    const committed=intent.kind==='move'
      ? playMove(state,intent.from,intent.to,intent.promotion)
      : playSpell(state,intent.spellId,intent.from,intent.to);
    if(!committed){
      return failResult(match,i,{code:'ILLEGAL_ACTION',actionIndex:i,seq:entry.seq,message:`Le moteur a refusé l’exécution de l’action à l’index ${i}.`,actual:intent});
    }

    const lastLog=state.log.at(-1);
    const actualFen=state.chess.fen({forceEnpassantSquare:true});
    const actualBonus=!!lastLog?.bonus;
    const actualDice=Array.isArray(lastLog?.dice)?lastLog.dice.slice(0,3):undefined;
    const actualDecree=DECREES.includes(lastLog?.decree)?lastLog.decree:undefined;
    const diceMatch=actualDice===undefined
      ? !Object.hasOwn(entry,'dice')
      : Array.isArray(entry.dice)&&entry.dice.length===3&&entry.dice.every((v,idx)=>v===actualDice[idx]);
    const decreeMatch=actualDecree===undefined
      ? !Object.hasOwn(entry,'decree')
      : entry.decree===actualDecree;

    if(actualBonus!==entry.bonus||state.ply!==entry.ply||state.turns.w!==entry.turns.w||state.turns.b!==entry.turns.b||actualFen!==entry.fen||state.rollIndex!==entry.rollIndex||!diceMatch||!decreeMatch){
      return failResult(match,i,{
        code:'TRANSITION_MISMATCH',
        actionIndex:i,
        seq:entry.seq,
        message:`Transition divergente à l’index ${i}.`,
        expected:{bonus:entry.bonus,ply:entry.ply,turns:entry.turns,fen:entry.fen,rollIndex:entry.rollIndex,dice:entry.dice,decree:entry.decree},
        actual:{bonus:actualBonus,ply:state.ply,turns:{...state.turns},fen:actualFen,rollIndex:state.rollIndex,dice:actualDice,decree:actualDecree}
      });
    }

    const actualHash=canonicalStateHash(state);
    if(actualHash!==entry.stateHash){
      return failResult(match,i,{
        code:'STATE_HASH_MISMATCH',
        actionIndex:i,
        seq:entry.seq,
        message:`Empreinte d’état canonique divergente à l’index ${i}.`,
        expected:entry.stateHash,
        actual:actualHash
      });
    }
  }

  const finalOutcome=outcome(state);
  const finalStateHash=canonicalStateHash(state);

  if(match.status==='finished'){
    const res=match.result;
    if(!isRecord(res)||!['engine','draw_agreed'].includes(res.kind)){
      return failResult(match,match.actions.length,{code:'TERMINAL_STATE_MISMATCH',actionIndex:null,seq:match.actions.length,message:'Résultat terminal manquant ou invalide pour une partie terminée.'});
    }
    if(res.kind==='engine'){
      const allowed=res.type==='win'?['kind','type','winner','reason']:['kind','type','reason'];
      if(!finalOutcome||!hasStrictKeys(res,allowed,allowed)||res.type!==finalOutcome.type||res.reason!==finalOutcome.reason||(res.type==='win'&&res.winner!==finalOutcome.winner)){
        return failResult(match,match.actions.length,{
          code:'TERMINAL_STATE_MISMATCH',
          actionIndex:null,
          seq:match.actions.length,
          message:'L’état terminal moteur ne correspond pas au résultat enregistré.',
          expected:res,
          actual:finalOutcome
        });
      }
    }else{
      if(!hasStrictKeys(res,['kind','type','reason'])||res.type!=='draw'||res.reason!=='Accord mutuel'||finalOutcome!==null){
        return failResult(match,match.actions.length,{code:'TERMINAL_STATE_MISMATCH',actionIndex:null,seq:match.actions.length,message:'Nulle négociée incompatible avec l’état final.'});
      }
      if(!cpuAcceptsDraw(state)){
        return failResult(match,match.actions.length,{code:'DRAW_POLICY_MISMATCH',actionIndex:null,seq:match.actions.length,message:'Le Céphalon n’accepte pas la nulle dans cette position (règle des 8 tours / matériel).'});
      }
    }
  }else if(match.status==='abandoned'){
    const res=match.result;
    if(finalOutcome!==null||!hasStrictKeys(res,['kind','type','winner','resignedBy','reason'])||res.kind!=='abandon'||res.type!=='win'||res.winner!=='b'||res.resignedBy!=='w'||res.reason!=='Abandon'){
      return failResult(match,match.actions.length,{code:'TERMINAL_STATE_MISMATCH',actionIndex:null,seq:match.actions.length,message:'Statut abandonné incohérent avec l’état final.'});
    }
  }else{
    if(match.result!==null||finalOutcome!==null){
      return failResult(match,match.actions.length,{code:'TERMINAL_STATE_MISMATCH',actionIndex:null,seq:match.actions.length,message:'Une partie interrompue ou en cours ne peut pas être déjà terminale.'});
    }
  }

  return {
    ok:true,
    verificationScope:VERIFICATION_SCOPE,
    proofNote:PROOF_NOTE,
    matchId:match.matchId,
    engineVersion:AI_REPLAY_ENGINE_VERSION,
    checkedActions:match.actions.length,
    totalActions:match.actions.length,
    finalStatus:match.status,
    finalOutcome,
    finalStateHash,
    anomaly:null
  };
}

export function verifyAiReplayBundle(bundle){
  if(!isRecord(bundle)){
    return {ok:false,verificationScope:VERIFICATION_SCOPE,proofNote:PROOF_NOTE,verifiedCount:0,totalCount:0,results:[],anomaly:{code:'INVALID_SCHEMA',message:'Le bundle doit être un objet JSON.'}};
  }
  const forbidden=findForbiddenPrivacyKey(bundle);
  if(forbidden){
    return {ok:false,verificationScope:VERIFICATION_SCOPE,proofNote:PROOF_NOTE,verifiedCount:0,totalCount:0,results:[],anomaly:{code:'PRIVACY_FIELD_FORBIDDEN',message:`Champ interdit détecté dans le bundle : ${forbidden}.`}};
  }
  if(bundle.schema!==AI_REPLAY_BUNDLE_SCHEMA||bundle.schemaVersion!==AI_REPLAY_VERSION||bundle.engineVersion!==AI_REPLAY_ENGINE_VERSION){
    return {ok:false,verificationScope:VERIFICATION_SCOPE,proofNote:PROOF_NOTE,verifiedCount:0,totalCount:0,results:[],anomaly:{code:'UNSUPPORTED_VERSION',message:'Version de bundle non prise en charge.'}};
  }
  if(!Array.isArray(bundle.matches)||bundle.matchCount!==bundle.matches.length){
    return {ok:false,verificationScope:VERIFICATION_SCOPE,proofNote:PROOF_NOTE,verifiedCount:0,totalCount:0,results:[],anomaly:{code:'INVALID_SCHEMA',message:'Liste de matchs du bundle invalide.'}};
  }
  const seenMatchIds=new Set();
  for(const match of bundle.matches){
    const id=match?.matchId;
    if(typeof id!=='string'||!MATCH_ID.test(id))continue; // Report malformed records individually below.
    if(seenMatchIds.has(id))return {ok:false,verificationScope:VERIFICATION_SCOPE,proofNote:PROOF_NOTE,verifiedCount:0,totalCount:bundle.matches.length,results:[],anomaly:{code:'DUPLICATE_MATCH_ID',message:'Identifiant local de match dupliqué dans le bundle.'}};
    seenMatchIds.add(id);
  }
  const results=bundle.matches.map(m=>verifyAiReplay(m));
  const verifiedCount=results.filter(r=>r.ok).length;
  const firstFail=results.find(r=>!r.ok);
  return {
    ok:verifiedCount===results.length,
    verificationScope:VERIFICATION_SCOPE,
    proofNote:PROOF_NOTE,
    verifiedCount,
    totalCount:results.length,
    results,
    anomaly:firstFail?firstFail.anomaly:null
  };
}
