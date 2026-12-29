// Offline batch auditor & deterministic synthetic QA generator for exported local AI replays.
// Strictly offline: zero network APIs, zero browser/profile/storage scanning, zero telemetry.
// Reuses ai-replay-verifier.mjs, ai-replay.mjs, match-schema.mjs, and engine.mjs without duplication.
import fs from 'node:fs/promises';
import {constants as fsConstants} from 'node:fs';
import path from 'node:path';
import {Chess} from '../public/echiquier/chess.mjs';
import {
  newGame,
  normalMoves,
  availableSpells,
  spellActions,
  info,
  playMove,
  playSpell,
  cpuChoice,
  outcome,
  isCheck,
  snapshot,
  FRAMES,
  FRAME_TIERS
} from '../public/echiquier/engine.mjs';
import {validateSnapshot} from '../public/echiquier/match-schema.mjs';
import {
  AI_REPLAY_SCHEMA,
  AI_REPLAY_BUNDLE_SCHEMA,
  AI_REPLAY_VERSION,
  AI_REPLAY_ENGINE_VERSION,
  AI_REPLAY_CODEC_VERSION,
  MAX_REPLAY_ACTIONS,
  VERIFICATION_SCOPE,
  PROOF_NOTE,
  verifyAiReplay,
  findForbiddenPrivacyKey
} from '../public/echiquier/ai-replay-verifier.mjs';
import {createAiReplaySession} from '../public/echiquier/ai-replay.mjs';
import {AI_DIAGNOSTIC_SCHEMA,AI_DIAGNOSTIC_VERSION,verifyAiDiagnostic} from '../public/echiquier/ai-diagnostic.mjs';

export const AUDIT_SCOPE='same-engine-replay+independent-invariants';
export const EPISTEMIC_DISCLAIMER=
  'Cet audit combine le rejeu strict dans le même moteur ('+AI_REPLAY_ENGINE_VERSION+
  ') et des invariants structurels indépendants (identité, conservation, séquence de tours et légalité classique lorsqu’elle s’applique strictement). '+
  'L’absence d’anomalie ne constitue ni un taux global de légalité ni une preuve formelle de justesse de toutes les variantes et pouvoirs.';

export const AUDIT_CATEGORIES=Object.freeze({
  OK_NO_FINDING:'OK_NO_FINDING',
  VERIFIER_DIVERGENCE:'VERIFIER_DIVERGENCE',
  INDEPENDENT_RULE_DEFECT:'INDEPENDENT_RULE_DEFECT',
  CORRUPT_INPUT:'CORRUPT_INPUT',
  UNSUPPORTED_VERSION:'UNSUPPORTED_VERSION'
});

export const DEFAULT_AUDIT_LIMITS=Object.freeze({
  maxFiles:64,
  maxDirectoryEntries:4096,
  maxFileBytes:4*1024*1024,
  maxTotalBytes:16*1024*1024,
  maxMatches:256,
  maxActionsPerMatch:MAX_REPLAY_ACTIONS,
  maxTotalActions:MAX_REPLAY_ACTIONS,
  maxReproducersPerCode:5,
  maxReproducersTotal:30
});

export const DEFAULT_SYNTHETIC_LIMITS=Object.freeze({
  defaultSeed:20260411,
  defaultMatches:15,
  maxMatches:40,
  defaultMaxActions:20,
  maxActions:64
});

const CORRUPT_VERIFIER_CODES=new Set([
  'INVALID_SCHEMA',
  'INVALID_SEQ',
  'INVALID_INTENT',
  'PRIVACY_FIELD_FORBIDDEN',
  'NON_AI_MATCH'
]);

const BONUS_PARENT=Object.freeze({
  orbmove:'antimatter',
  anchorRecall:'anchor',
  willoRecall:'willo',
  balloonPop:'pleinair',
  thornstep:'thorns'
});

// Warframes whose passives can legally alter normal move geometry, captures, promotions,
// or post-capture board placement even when terrain and piece fx appear clean.
const CLASSIC_SAFE_FRAMES=new Set(['ember','frost']);

const ACTIVE_TEAM_MODIFIER_KEYS=[
  'speed','gaussOver','slow','xakuSlow','disarm','blessing','nightShield',
  'adaptUntil','ampliUntil','venariPending','laikaPending','solarUntil',
  'peaceUntil','abilitiesDisabled'
];

const other=c=>c==='w'?'b':'w';
const isPlainRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));

function idOwnerColor(id){
  if(typeof id!=='string')return null;
  const parts=id.split(':');
  if(parts[0]==='w'||parts[0]==='b')return parts[0];
  if(parts[1]==='w'||parts[1]==='b')return parts[1];
  return null;
}

function spellUnlockedForKit(frameId,spellId,kitLevel){
  const frame=Object.hasOwn(FRAMES,frameId)?FRAMES[frameId]:null;
  if(!frame)return null;
  const parent=BONUS_PARENT[spellId]||spellId;
  const idx=frame.spells.findIndex(s=>s.id===parent);
  return idx>=0?idx<kitLevel:null; // unknown powers are not provably kit-locked
}

function versionKey(doc){
  if(doc?.schema===AI_REPLAY_SCHEMA&&doc.schemaVersion===AI_REPLAY_VERSION&&doc.engineVersion===AI_REPLAY_ENGINE_VERSION&&doc.codecVersion===AI_REPLAY_CODEC_VERSION)return 'current-replay';
  if(doc?.schema===AI_REPLAY_BUNDLE_SCHEMA&&doc.schemaVersion===AI_REPLAY_VERSION&&doc.engineVersion===AI_REPLAY_ENGINE_VERSION)return 'current-bundle';
  return 'unsupported-or-invalid';
}

function inspectFenPieces(fen){
  const fields=typeof fen==='string'?fen.trim().split(/\s+/):[];
  if(fields.length<6)return {valid:false,reason:'FEN malformé'};
  const ranks=fields[0].split('/');
  if(ranks.length!==8)return {valid:false,reason:'FEN sans 8 rangées'};
  let whiteKings=0,blackKings=0;
  const illegalPawns=[];
  for(let r=0;r<8;r++){
    const rankNum=8-r;
    let fileIdx=0;
    for(const ch of ranks[r]){
      if(ch>='1'&&ch<='8'){
        fileIdx+=Number(ch);
      }else if(/[pnbrqkPNBRQK]/.test(ch)){
        const sq='abcdefgh'[fileIdx]+rankNum;
        if(ch==='K')whiteKings++;
        else if(ch==='k')blackKings++;
        if((ch==='P'||ch==='p')&&(rankNum===1||rankNum===8)){
          illegalPawns.push({square:sq,piece:ch});
        }
        fileIdx++;
      }else{
        return {valid:false,reason:`Caractère FEN inconnu: ${ch}`};
      }
    }
    if(fileIdx!==8)return {valid:false,reason:`Largeur de rangée FEN invalide au rang ${rankNum}`};
  }
  return {
    valid:true,
    placement:fields[0],
    turn:fields[1],
    whiteKings,
    blackKings,
    illegalPawns
  };
}

function checkRecordedReplayInvariants(match){
  const findings=[];
  if(!isPlainRecord(match)||!isPlainRecord(match.initial)||!Array.isArray(match.actions))return findings;

  const initInfo=inspectFenPieces(match.initial.fen);
  if(initInfo.valid){
    if(initInfo.whiteKings!==1||initInfo.blackKings!==1){
      findings.push({
        code:'INV_KING_COUNT',
        layer:'recorded',
        actionIndex:null,
        seq:0,
        message:`Nombre de rois invalide dans le FEN initial (blanc=${initInfo.whiteKings}, noir=${initInfo.blackKings}).`,
        details:{whiteKings:initInfo.whiteKings,blackKings:initInfo.blackKings,fen:match.initial.fen}
      });
    }
    if(initInfo.illegalPawns.length>0){
      findings.push({
        code:'INV_PAWN_RANK',
        layer:'recorded',
        actionIndex:null,
        seq:0,
        message:`Pion sur rangée 1 ou 8 dans le FEN initial.`,
        details:{illegalPawns:initInfo.illegalPawns,fen:match.initial.fen}
      });
    }
  }

  let prevPly=0;
  let prevTurns={w:0,b:0};
  let prevRollIndex=0;
  let prevTurn=initInfo.valid?initInfo.turn:null;
  const frames=match.initial.frames;
  const kitLevels=match.initial.kitLevels;

  for(let i=0;i<match.actions.length;i++){
    const a=match.actions[i];
    if(!isPlainRecord(a))continue;
    const seq=Number.isSafeInteger(a.seq)?a.seq:i+1;
    const fenInfo=inspectFenPieces(a.fen);
    if(fenInfo.valid){
      if(fenInfo.whiteKings!==1||fenInfo.blackKings!==1){
        findings.push({
          code:'INV_KING_COUNT',
          layer:'recorded',
          actionIndex:i,
          seq,
          message:`Nombre de rois invalide dans le FEN enregistré à l’index ${i} (blanc=${fenInfo.whiteKings}, noir=${fenInfo.blackKings}).`,
          details:{whiteKings:fenInfo.whiteKings,blackKings:fenInfo.blackKings,fen:a.fen}
        });
      }
      if(fenInfo.illegalPawns.length>0){
        findings.push({
          code:'INV_PAWN_RANK',
          layer:'recorded',
          actionIndex:i,
          seq,
          message:`Pion interdit en rangée 1 ou 8 dans le FEN enregistré à l’index ${i}.`,
          details:{illegalPawns:fenInfo.illegalPawns,fen:a.fen}
        });
      }
    }

    if((a.seat==='w'||a.seat==='b')&&typeof a.bonus==='boolean'&&Number.isSafeInteger(a.ply)&&isPlainRecord(a.turns)&&Number.isSafeInteger(a.turns.w)&&Number.isSafeInteger(a.turns.b)){
      const expectedPly=a.bonus?prevPly:prevPly+1;
      const expectedTurnsW=a.bonus?prevTurns.w:prevTurns.w+(a.seat==='w'?1:0);
      const expectedTurnsB=a.bonus?prevTurns.b:prevTurns.b+(a.seat==='b'?1:0);
      const expectedNextTurn=a.bonus?a.seat:other(a.seat);
      const clockOk=
        a.ply===expectedPly&&
        a.turns.w===expectedTurnsW&&
        a.turns.b===expectedTurnsB&&
        a.turns.w+a.turns.b===a.ply&&
        (prevTurn===null||prevTurn===a.seat)&&
        (!fenInfo.valid||fenInfo.turn===expectedNextTurn)&&
        (!Number.isSafeInteger(a.rollIndex)||a.rollIndex>=prevRollIndex);
      if(!clockOk){
        findings.push({
          code:'INV_TURN_AND_CLOCK',
          layer:'recorded',
          actionIndex:i,
          seq,
          message:`Séquence de tours/ply/trait incohérente dans le journal enregistré à l’index ${i}.`,
          details:{
            expected:{ply:expectedPly,turns:{w:expectedTurnsW,b:expectedTurnsB},prevTurn:a.seat,nextTurn:expectedNextTurn},
            actual:{ply:a.ply,turns:a.turns,prevTurn,nextTurn:fenInfo.valid?fenInfo.turn:null,rollIndex:a.rollIndex,prevRollIndex}
          }
        });
      }
      prevPly=a.ply;
      prevTurns={w:a.turns.w,b:a.turns.b};
      if(Number.isSafeInteger(a.rollIndex))prevRollIndex=a.rollIndex;
      if(fenInfo.valid)prevTurn=fenInfo.turn;
    }

    if(a.intent?.kind==='spell'&&(a.seat==='w'||a.seat==='b')&&frames&&kitLevels){
      const frameId=frames[a.seat];
      const kit=kitLevels[a.seat];
      if(Object.hasOwn(FRAMES,frameId)&&Number.isSafeInteger(kit)&&spellUnlockedForKit(frameId,a.intent.spellId,kit)===false){
        findings.push({
          code:'INV_LOCKED_KIT_CAST',
          layer:'recorded',
          actionIndex:i,
          seq,
          message:`Pouvoir verrouillé (${a.intent.spellId}) lancé pour ${frameId} au kit ${kit} (index ${i}).`,
          details:{frameId,spellId:a.intent.spellId,kitLevel:kit}
        });
      }
    }
  }
  return findings;
}

function getKingIds(state){
  const res={w:[],b:[]};
  for(const p of state.chess.board().flat().filter(Boolean)){
    if(p.type==='k')res[p.color].push(state.ids[p.square]);
  }
  return res;
}

function hasOnlyHasMovedFx(fxMap){
  for(const fx of Object.values(fxMap||{})){
    if(!fx)continue;
    for(const [k,v] of Object.entries(fx)){
      if(v===undefined)continue;
      if(k!=='hasMoved')return false;
    }
  }
  return true;
}

function hasActiveTeamModifier(teamSide,turnCount,ply){
  if(!teamSide)return false;
  if(Array.isArray(teamSide.decrees)&&teamSide.decrees.length>0)return true;
  if(teamSide.evadeUsed)return true;
  for(const key of ACTIVE_TEAM_MODIFIER_KEYS){
    const val=teamSide[key];
    if(typeof val!=='number')continue;
    const ref=(key==='blessing'||key==='nightShield'||key==='adaptUntil'||key==='ampliUntil')?ply:turnCount;
    if(val>ref)return true;
  }
  return false;
}

function evaluateClassicMoveCheck(beforeSnap,afterState,entry,actionIndex){
  const seq=entry.seq;
  if(entry.intent.kind!=='move'){
    return {status:'inconclusive',reason:'VARIANT_RULE_ACTIVE:spell'};
  }
  if(entry.bonus){
    return {status:'inconclusive',reason:'VARIANT_RULE_ACTIVE:bonus_action'};
  }
  if(Object.keys(beforeSnap.terrain||{}).length>0||Object.keys(beforeSnap.corrosion||{}).length>0){
    return {status:'inconclusive',reason:'VARIANT_RULE_ACTIVE:terrain_or_corrosion'};
  }
  if(Object.keys(beforeSnap.offboard||{}).length>0||Object.keys(afterState.offboard||{}).length>0){
    return {status:'inconclusive',reason:'VARIANT_RULE_ACTIVE:offboard'};
  }
  if(Object.keys(beforeSnap.frozen||{}).length>0||beforeSnap.stun!==null){
    return {status:'inconclusive',reason:'VARIANT_RULE_ACTIVE:immobilisation'};
  }
  if(!hasOnlyHasMovedFx(beforeSnap.fx)){
    return {status:'inconclusive',reason:'VARIANT_RULE_ACTIVE:piece_fx'};
  }
  if(
    hasActiveTeamModifier(beforeSnap.team?.w,beforeSnap.turns.w,beforeSnap.ply)||
    hasActiveTeamModifier(beforeSnap.team?.b,beforeSnap.turns.b,beforeSnap.ply)
  ){
    return {status:'inconclusive',reason:'VARIANT_RULE_ACTIVE:team_modifier'};
  }
  if(!CLASSIC_SAFE_FRAMES.has(beforeSnap.frames.w)||!CLASSIC_SAFE_FRAMES.has(beforeSnap.frames.b)){
    return {status:'inconclusive',reason:'VARIANT_RULE_ACTIVE:warframe_passive'};
  }

  // Strictly classic chess applies: independently verify with pure chess.js
  let probe;
  try{
    probe=new Chess(beforeSnap.fen);
  }catch(e){
    return {
      status:'failed',
      finding:{
        code:'INV_CLASSIC_MOVE_LEGALITY',
        layer:'independent-classic',
        actionIndex,
        seq,
        message:`FEN pré-coup invalide pour la vérification classique indépendante à l’index ${actionIndex}.`,
        details:{beforeFen:beforeSnap.fen,error:e.message}
      }
    };
  }

  let applied=null;
  try{
    applied=probe.move({
      from:entry.intent.from,
      to:entry.intent.to,
      ...(entry.intent.promotion?{promotion:entry.intent.promotion}:{})
    });
  }catch{
    applied=null;
  }

  if(!applied){
    return {
      status:'failed',
      finding:{
        code:'INV_CLASSIC_MOVE_LEGALITY',
        layer:'independent-classic',
        actionIndex,
        seq,
        message:`Coup accepté en position strictement classique mais rejeté par les règles classiques d’échecs à l’index ${actionIndex}.`,
        details:{beforeFen:beforeSnap.fen,intent:entry.intent}
      }
    };
  }

  const expectedPlacement=probe.fen().split(' ')[0];
  const actualPlacement=afterState.chess.fen({forceEnpassantSquare:true}).split(' ')[0];
  if(expectedPlacement!==actualPlacement){
    return {
      status:'failed',
      finding:{
        code:'INV_CLASSIC_MOVE_LEGALITY',
        layer:'independent-classic',
        actionIndex,
        seq,
        message:`Position résultante divergente des règles classiques d’échecs à l’index ${actionIndex}.`,
        details:{
          beforeFen:beforeSnap.fen,
          intent:entry.intent,
          expectedPlacement,
          actualPlacement
        }
      }
    };
  }

  return {status:'passed',reason:null};
}

// Read-only applicability guard for the documented kings-only exception.
// A scheduled Venari return is a state property, not inferred from the verdict.
function pendingVenariKingsOnly(state){
 const pending=['w','b'].some(c=>state.frames[c]==='khora'&&
   Number.isSafeInteger(state.team[c]?.venariPending)&&state.team[c].venariPending>=0);
 if(!pending||Object.keys(state.offboard||{}).length)return false;
 const material=state.chess.board().flat().filter(p=>p&&!state.fx[state.ids[p.square]]?.token);
 return material.length===2&&['w','b'].every(c=>material.some(p=>p.type==='k'&&p.color===c));
}

// Pure detector: the observed verdict is supplied explicitly. A correct engine
// can return null/another terminal rule; neither is evidence of this defect.
export function detectPendingVenariDraw(state,verdict){
 return verdict?.type==='draw'&&verdict.reason==='Rois seuls'&&pendingVenariKingsOnly(state);
}

function checkStepInvariants({beforeSnap,afterState,entry,actionIndex,initialKingIds}){
  const findings=[];
  const seq=entry.seq;
  const seat=entry.seat;
  const afterFen=afterState.chess.fen({forceEnpassantSquare:true});
  const fenInfo=inspectFenPieces(afterFen);

  // 1. King count & pawn rank bounds
  if(!fenInfo.valid||fenInfo.whiteKings!==1||fenInfo.blackKings!==1){
    findings.push({
      code:'INV_KING_COUNT',
      layer:'independent-state',
      actionIndex,
      seq,
      message:`Invariant roi violé après l’action ${actionIndex} (blanc=${fenInfo.whiteKings}, noir=${fenInfo.blackKings}).`,
      details:{whiteKings:fenInfo.whiteKings,blackKings:fenInfo.blackKings,fen:afterFen}
    });
  }
  if(fenInfo.valid&&fenInfo.illegalPawns.length>0){
    findings.push({
      code:'INV_PAWN_RANK',
      layer:'independent-state',
      actionIndex,
      seq,
      message:`Pion présent sur rangée 1 ou 8 après l’action ${actionIndex}.`,
      details:{illegalPawns:fenInfo.illegalPawns,fen:afterFen}
    });
  }

  // 2. Strict piece <-> ID bijection on active board
  const boardPieces=afterState.chess.board().flat().filter(Boolean);
  const boardSquares=new Set(boardPieces.map(p=>p.square));
  const idEntries=Object.entries(afterState.ids||{});
  const boardIds=new Set();
  let bijectionError=null;

  if(idEntries.length!==boardPieces.length){
    bijectionError=`Nombre d’identités (${idEntries.length}) différent du nombre de pièces (${boardPieces.length}).`;
  }
  if(!bijectionError){
    for(const [sq,id] of idEntries){
      if(!boardSquares.has(sq)){
        bijectionError=`Identité orpheline sur la case vide ${sq} (${id}).`;
        break;
      }
      if(boardIds.has(id)){
        bijectionError=`Identité dupliquée sur le plateau : ${id}.`;
        break;
      }
      const piece=afterState.chess.get(sq);
      if(!piece||idOwnerColor(id)!==piece.color){
        bijectionError=`Couleur d’identité incohérente sur ${sq} (${id} vs ${piece?.color}).`;
        break;
      }
      boardIds.add(id);
    }
  }
  if(bijectionError){
    findings.push({
      code:'INV_PIECE_IDENTITY_BIJECTION',
      layer:'independent-state',
      actionIndex,
      seq,
      message:`Bijection pièces/identités violée à l’index ${actionIndex} : ${bijectionError}`,
      details:{error:bijectionError,boardCount:boardPieces.length,idCount:idEntries.length}
    });
  }

  // 3. King identity conservation across the entire match
  const currentKings=getKingIds(afterState);
  if(
    currentKings.w.length!==1||
    currentKings.b.length!==1||
    currentKings.w[0]!==initialKingIds.w[0]||
    currentKings.b[0]!==initialKingIds.b[0]
  ){
    findings.push({
      code:'INV_KING_IDENTITY_CONSERVED',
      layer:'independent-state',
      actionIndex,
      seq,
      message:`Identité royale altérée à l’index ${actionIndex}.`,
      details:{expected:initialKingIds,actual:currentKings}
    });
  }

  // 4. Disjointness across active board, offboard, grave, and fx
  const offboardEntries=Object.entries(afterState.offboard||{});
  const offboardIds=new Set();
  const graveIds=new Set();
  let disjointError=null;

  if(offboardEntries.length>4){
    disjointError=`Capacité offboard dépassée (${offboardEntries.length} > 4).`;
  }
  if(!disjointError){
    for(const [key,item] of offboardEntries){
      if(!item||item.id!==key){
        disjointError=`Clé offboard incohérente (${key}).`;
        break;
      }
      if(item.p?.type==='k'){
        disjointError=`Roi présent en zone offboard (${key}).`;
        break;
      }
      if(boardIds.has(key)||offboardIds.has(key)){
        disjointError=`Identité présente simultanément sur le plateau et en offboard (${key}).`;
        break;
      }
      if(idOwnerColor(key)!==item.p?.color||item.owner===item.p?.color){
        disjointError=`Propriétaire/couleur offboard invalide (${key}).`;
        break;
      }
      offboardIds.add(key);
    }
  }
  if(!disjointError){
    for(const side of ['w','b']){
      for(const gPiece of afterState.grave?.[side]||[]){
        if(!gPiece||gPiece.type==='k'||gPiece.color!==side||idOwnerColor(gPiece.id)!==side){
          disjointError=`Entrée cimetière invalide (${side}: ${gPiece?.id}).`;
          break;
        }
        if(boardIds.has(gPiece.id)||offboardIds.has(gPiece.id)||graveIds.has(gPiece.id)){
          disjointError=`Identité dupliquée entre plateau/offboard/cimetière (${gPiece.id}).`;
          break;
        }
        graveIds.add(gPiece.id);
      }
      if(disjointError)break;
    }
  }
  if(!disjointError){
    for(const fxId of Object.keys(afterState.fx||{})){
      if(!boardIds.has(fxId)||offboardIds.has(fxId)){
        disjointError=`Effet fx attaché à une identité hors plateau (${fxId}).`;
        break;
      }
    }
  }
  if(disjointError){
    findings.push({
      code:'INV_OFFBOARD_GRAVE_DISJOINT',
      layer:'independent-state',
      actionIndex,
      seq,
      message:`Disjonction plateau/offboard/cimetière/fx violée à l’index ${actionIndex} : ${disjointError}`,
      details:{error:disjointError}
    });
  }

  // 5. Piece identity conservation on non-destructive normal moves
  const pureNormalMove=
    entry.intent.kind==='move'&&
    !entry.bonus&&
    Object.keys(beforeSnap.offboard||{}).length===0&&
    Object.keys(afterState.offboard||{}).length===0&&
    Object.keys(beforeSnap.terrain||{}).length===0&&
    hasOnlyHasMovedFx(beforeSnap.fx)&&
    !beforeSnap.team?.w?.venariPending&&
    !beforeSnap.team?.b?.venariPending&&
    !beforeSnap.team?.w?.laikaPending&&
    !beforeSnap.team?.b?.laikaPending&&
    CLASSIC_SAFE_FRAMES.has(beforeSnap.frames.w)&&
    CLASSIC_SAFE_FRAMES.has(beforeSnap.frames.b)&&
    Object.keys(beforeSnap.corrosion||{}).length===0&&
    Object.keys(beforeSnap.frozen||{}).length===0&&beforeSnap.stun===null&&
    !hasActiveTeamModifier(beforeSnap.team?.w,beforeSnap.turns.w,beforeSnap.ply)&&
    !hasActiveTeamModifier(beforeSnap.team?.b,beforeSnap.turns.b,beforeSnap.ply);

  if(pureNormalMove){
    const beforeBoardIds=new Set(Object.values(beforeSnap.ids||{}));
    const afterBoardAndGrave=new Set([...boardIds,...graveIds]);
    const missing=[...beforeBoardIds].filter(id=>!afterBoardAndGrave.has(id));
    const created=[...boardIds].filter(id=>!beforeBoardIds.has(id));
    if(missing.length>0||created.length>0){
      findings.push({
        code:'INV_IDENTITY_CONSERVATION',
        layer:'independent-state',
        actionIndex,
        seq,
        message:`Conservation d’identité violée sur coup normal à l’index ${actionIndex} (manquantes=${missing.length}, créées=${created.length}).`,
        details:{missing,created}
      });
    }
  }

  // 6. Turn, ply, bonus, side-to-move, and rollIndex monotonicity
  const expectedPly=entry.bonus?beforeSnap.ply:beforeSnap.ply+1;
  const expectedW=entry.bonus?beforeSnap.turns.w:beforeSnap.turns.w+(seat==='w'?1:0);
  const expectedB=entry.bonus?beforeSnap.turns.b:beforeSnap.turns.b+(seat==='b'?1:0);
  const expectedNextTurn=entry.bonus?seat:other(seat);
  const rollAdvanced=afterState.rollIndex-beforeSnap.rollIndex;
  const rollAllowed=rollAdvanced===0||(rollAdvanced===1&&beforeSnap.frames[seat]==='koumei'&&entry.intent.kind==='spell');

  if(
    afterState.ply!==expectedPly||
    afterState.turns.w!==expectedW||
    afterState.turns.b!==expectedB||
    afterState.turns.w+afterState.turns.b!==afterState.ply||
    afterState.chess.turn()!==expectedNextTurn||
    !rollAllowed
  ){
    findings.push({
      code:'INV_TURN_AND_CLOCK',
      layer:'independent-state',
      actionIndex,
      seq,
      message:`Horloge de tours/ply/trait incohérente après l’action ${actionIndex}.`,
      details:{
        expected:{ply:expectedPly,turns:{w:expectedW,b:expectedB},nextTurn:expectedNextTurn},
        actual:{ply:afterState.ply,turns:{...afterState.turns},nextTurn:afterState.chess.turn(),rollIndex:afterState.rollIndex,prevRollIndex:beforeSnap.rollIndex}
      }
    });
  }

  // 7. Spell slots non-negative & kit lock respected
  let slotViolation=null;
  for(const side of ['w','b']){
    for(const [spId,slot] of Object.entries(afterState.slots?.[side]||{})){
      if(!Number.isSafeInteger(slot.remaining)||slot.remaining<0){
        slotViolation=`Charges négatives pour ${side}.${spId} (${slot.remaining}).`;
        break;
      }
    }
    if(slotViolation)break;
  }
  if(slotViolation){
    findings.push({
      code:'INV_SLOT_AND_KIT_BOUNDS',
      layer:'independent-state',
      actionIndex,
      seq,
      message:`Invariant de charges de pouvoirs violé à l’index ${actionIndex} : ${slotViolation}`,
      details:{error:slotViolation}
    });
  }
  if(entry.intent.kind==='spell'&&spellUnlockedForKit(beforeSnap.frames[seat],entry.intent.spellId,beforeSnap.kitLevels[seat])===false){
    findings.push({
      code:'INV_LOCKED_KIT_CAST',
      layer:'independent-state',
      actionIndex,
      seq,
      message:`Pouvoir verrouillé par le niveau de kit (${entry.intent.spellId}) à l’index ${actionIndex}.`,
      details:{frame:beforeSnap.frames[seat],spellId:entry.intent.spellId,kitLevel:beforeSnap.kitLevels[seat]}
    });
  }

  // 8. Royal safety: actor cannot leave own king in check; bonus action cannot check opponent
  if(isCheck(afterState,seat)){
    findings.push({
      code:'INV_ROYAL_SAFETY',
      layer:'engine-royal-predicate',
      actionIndex,
      seq,
      message:`Le camp actif (${seat}) laisse son propre roi en échec à l’index ${actionIndex}.`,
      details:{seat,fen:afterFen}
    });
  }
  if(entry.bonus&&isCheck(afterState,other(seat))){
    findings.push({
      code:'INV_ROYAL_SAFETY',
      layer:'engine-royal-predicate',
      actionIndex,
      seq,
      message:`Action bonus met le roi adverse en échec avant l’action principale à l’index ${actionIndex}.`,
      details:{seat,fen:afterFen}
    });
  }

  // Explicit documented exception: a pending Venari return prevents a kings-only draw.
  if(pendingVenariKingsOnly(afterState)&&detectPendingVenariDraw(afterState,outcome(afterState))){
    findings.push({code:'INV_PENDING_VENARI_DRAW',layer:'documented-terminal-rule',actionIndex,seq,message:'Nulle rois seuls avec retour de Venari encore programme.'});
  }

  // 9. Strict private-state schema validation (reuse match-schema.mjs)
  try{
    validateSnapshot(snapshot(afterState));
  }catch(e){
    findings.push({
      code:'INV_SNAPSHOT_SCHEMA',
      layer:'schema-contract',
      actionIndex,
      seq,
      message:`Instantané d’état non conforme au schéma canonique à l’index ${actionIndex} : ${e.message}`,
      details:{error:e.message}
    });
  }

  // 10. Strictly classic chess legality (only when unambiguously applicable)
  const classicCheck=evaluateClassicMoveCheck(beforeSnap,afterState,entry,actionIndex);
  if(classicCheck.status==='failed'&&classicCheck.finding){
    findings.push(classicCheck.finding);
  }

  return {findings,classicCheck};
}


const knownSpells=new Set(['move',...Object.keys(BONUS_PARENT),...Object.values(FRAMES).flatMap(f=>f.spells.map(sp=>sp.id))]);
const codeLabels={
 INVALID_SCHEMA:'Structure de document invalide',PRIVACY_FIELD_FORBIDDEN:'Champ de vie privee interdit',
 NON_AI_MATCH:'Mode autre que IA',UNSUPPORTED_VERSION:'Version de rejeu incompatible',
 INITIAL_STATE_MISMATCH:'Etat initial divergent',INVALID_SEQ:'Sequence non conforme',
 TERMINAL_BEFORE_END:'Action apres une fin de partie',WRONG_SEAT:'Camp au trait divergent',
 WRONG_ACTOR:'Acteur divergent',INVALID_INTENT:'Intention malformee',ILLEGAL_ACTION:'Intention refusee par le moteur',
 TRANSITION_MISMATCH:'Transition enregistree divergente',STATE_HASH_MISMATCH:'Empreinte etat divergente',
 TERMINAL_STATE_MISMATCH:'Resultat terminal divergent',DRAW_POLICY_MISMATCH:'Politique de nulle divergente',
 INPUT_UNREADABLE:'Entree locale non admissible ou illisible',INPUT_LIMIT_EXCEEDED:'Limite de lecture/audit depassee',
 EMPTY_INPUT:'Aucune entree exploitable',INVALID_JSON:'JSON invalide',
 INV_KING_COUNT:'Nombre de rois incorrect',INV_PAWN_RANK:'Pion en rangee interdite',
 INV_TURN_AND_CLOCK:'Horloge de tours/ply incorrecte',INV_LOCKED_KIT_CAST:'Pouvoir de kit verrouille',
 INV_CLASSIC_MOVE_LEGALITY:'Coup/placement classique divergent',INV_PIECE_IDENTITY_BIJECTION:'Bijection pieces-identites invalide',
 INV_KING_IDENTITY_CONSERVED:'Identite royale modifiee',INV_OFFBOARD_GRAVE_DISJOINT:'Disjonction plateau/hors-jeu/cimetiere invalide',
 INV_IDENTITY_CONSERVATION:'Conservation des identites invalide',INV_SLOT_AND_KIT_BOUNDS:'Charges de pouvoirs invalides',
 INV_ROYAL_SAFETY:'Predicate royale du moteur en desaccord',INV_SNAPSHOT_SCHEMA:'Contrat de snapshot invalide',
 INV_PENDING_VENARI_DRAW:'Nulle rois seuls malgre un retour Venari programme',
 AUDIT_INCOMPLETE:'Rejeu secondaire incomplet',UNKNOWN_ANOMALY:'Anomalie non categorisee'
};
const safeCode=code=>Object.hasOwn(codeLabels,code)?code:'UNKNOWN_ANOMALY';
const safeIndex=x=>Number.isSafeInteger(x)&&x>=0&&x<=MAX_REPLAY_ACTIONS+1?x:null;
const safeFrame=id=>typeof id==='string'&&Object.hasOwn(FRAMES,id)?id:null;
function safeFinding(f){
 const code=safeCode(f.code),layer=['recorded','independent-classic','independent-state','schema-contract','engine-royal-predicate','documented-terminal-rule'].includes(f.layer)?f.layer:null;
 return {code,layer,actionIndex:safeIndex(f.actionIndex),seq:safeIndex(f.seq),message:codeLabels[code]};
}
// Reports contain only enumerated labels, bounded counters and anonymous ordinal references.
// Never emit replay fragments, recorded positions, raw errors or caller-supplied identity/path text.
function minimizedResult(raw,sourceFile='<inline>'){
 const code=raw.primaryCode?safeCode(raw.primaryCode):null;
 const frames=raw.frames&&safeFrame(raw.frames.w)&&safeFrame(raw.frames.b)?{w:raw.frames.w,b:raw.frames.b}:null;
 const anomaly=raw.verifierAnomaly?{code:safeCode(raw.verifierAnomaly.code),actionIndex:safeIndex(raw.verifierAnomaly.actionIndex),seq:safeIndex(raw.verifierAnomaly.seq)}:null;
 return {sourceFile,version:['current-replay','current-bundle'].includes(raw.version)?raw.version:'unsupported-or-invalid',
  frames,category:Object.values(AUDIT_CATEGORIES).includes(raw.category)?raw.category:AUDIT_CATEGORIES.VERIFIER_DIVERGENCE,primaryCode:code,message:code?codeLabels[code]:'Aucune anomalie detectee sur les controles appliques.',
  actionIndex:safeIndex(raw.actionIndex),seq:safeIndex(raw.seq),
  seat:['w','b'].includes(raw.seat)?raw.seat:null,actor:['human','cpu'].includes(raw.actor)?raw.actor:null,
  activeWarframe:safeFrame(raw.activeWarframe),spellId:knownSpells.has(raw.spellId)?raw.spellId:null,
  sameEngineOk:!!raw.sameEngineOk,verifierAnomaly:anomaly,independentFindings:(raw.independentFindings||[]).map(safeFinding),
  actionsAudited:raw.actionsAudited,classicChecks:raw.classicChecks,scope:AUDIT_SCOPE};
}
function hardLimits(limits={}){
 if(!isPlainRecord(limits)||Object.keys(limits).some(k=>!Object.hasOwn(DEFAULT_AUDIT_LIMITS,k)))throw Error('Audit limit inconnue');
 const cfg={...DEFAULT_AUDIT_LIMITS,...limits};
 for(const [key,value] of Object.entries(cfg))if(!Number.isSafeInteger(value)||value<1||value>DEFAULT_AUDIT_LIMITS[key])throw Error('Audit limit hors borne: '+key);
 return cfg;
}
export function auditAiReplayMatch(match,{onAfterStep=null}={}){
 return minimizedResult(runAuditMatch(match,onAfterStep));
}
function runAuditMatch(match,onAfterStep){
 try{return auditAiReplayMatchRaw(match,{onAfterStep});}
 catch{return makeInputFailureRecord({category:AUDIT_CATEGORIES.VERIFIER_DIVERGENCE,code:'AUDIT_INCOMPLETE'});}
}
function auditAiReplayMatchRaw(match,{sourceFile='<inline>',onAfterStep=null}={}){
  const vKey=versionKey(match);
  const frames=isPlainRecord(match?.initial?.frames)&&safeFrame(match.initial.frames.w)&&safeFrame(match.initial.frames.b)
    ? {w:match.initial.frames.w,b:match.initial.frames.b}
    : null;
  const matchId=typeof match?.matchId==='string'?match.matchId:null;

  // Reuse existing same-engine verifier (no duplication of schema/privacy/replay rules).
  const verifier=verifyAiReplay(match);

  const classicChecks={
    applicable:0,
    passed:0,
    failed:0,
    inconclusive:0,
    inconclusiveByReason:{}
  };

  if(!verifier.ok){
    const code=verifier.anomaly?.code||'INVALID_SCHEMA';
    if(code==='UNSUPPORTED_VERSION'){
      return {
        sourceFile,
        matchId,
        version:vKey,
        frames,
        category:AUDIT_CATEGORIES.UNSUPPORTED_VERSION,
        primaryCode:code,
        message:verifier.anomaly.message,
        actionIndex:null,
        seq:null,
        activeWarframe:null,
        spellId:null,
        sameEngineOk:false,
        verifierAnomaly:verifier.anomaly,
        independentFindings:[],
        actionsAudited:0,
        classicChecks,
        scope:AUDIT_SCOPE
      };
    }
    if(CORRUPT_VERIFIER_CODES.has(code)){
      return {
        sourceFile,
        matchId,
        version:vKey,
        frames,
        category:AUDIT_CATEGORIES.CORRUPT_INPUT,
        primaryCode:code,
        message:verifier.anomaly.message,
        actionIndex:verifier.anomaly.actionIndex??null,
        seq:verifier.anomaly.seq??null,
        activeWarframe:null,
        spellId:null,
        sameEngineOk:false,
        verifierAnomaly:verifier.anomaly,
        independentFindings:[],
        actionsAudited:0,
        classicChecks,
        scope:AUDIT_SCOPE
      };
    }
  }

  // Recorded-replay independent invariants (works even if same-engine replay failed mid-match)
  const recordedFindings=checkRecordedReplayInvariants(match);
  const stepFindings=[];
  let actionsAudited=0;

  // Independent step-by-step state audit for all actions that same-engine replay can execute
  const stepsToAudit=verifier.ok?match.actions.length:Math.min(verifier.checkedActions,match.actions.length);
  if(frames&&isPlainRecord(match.initial)&&typeof match.initial.fen==='string'){
    let state=null;
    try{
      state=newGame(
        match.initial.frames.w,
        match.initial.frames.b,
        match.initial.customFen?match.initial.fen:undefined,
        {rapid:match.initial.rapid,seed:match.initial.rngSeed,kitLevels:match.initial.kitLevels}
      );
    }catch{
      state=null;
    }

    if(state){
      const initialKingIds=getKingIds(state);
      for(let i=0;i<stepsToAudit;i++){
        const entry=match.actions[i];
        const beforeSnap=snapshot(state);
        const intent=entry.intent;
        const ok=intent.kind==='move'
          ? playMove(state,intent.from,intent.to,intent.promotion)
          : playSpell(state,intent.spellId,intent.from,intent.to);
        if(!ok)break;

        if(typeof onAfterStep==='function'){
          onAfterStep({matchId,actionIndex:i,seq:entry.seq,entry,beforeSnapshot:beforeSnap,afterState:state});
        }

        const {findings,classicCheck}=checkStepInvariants({
          beforeSnap,
          afterState:state,
          entry,
          actionIndex:i,
          initialKingIds
        });
        actionsAudited++;

        if(classicCheck.status==='inconclusive'){
          classicChecks.inconclusive++;
          classicChecks.inconclusiveByReason[classicCheck.reason]=(classicChecks.inconclusiveByReason[classicCheck.reason]||0)+1;
        }else{
          classicChecks.applicable++;
          if(classicCheck.status==='passed')classicChecks.passed++;
          else classicChecks.failed++;
        }

        if(findings.length>0){
          stepFindings.push(...findings);
          // Stop stepping after a state invariant breach to prevent cascading noise
          break;
        }
      }
    }
  }

  // Merge recorded and step findings without duplicating identical (code, actionIndex)
  const seenKey=new Set();
  const independentFindings=[];
  for(const f of [...stepFindings,...recordedFindings]){
    const k=`${f.code}@${f.actionIndex}`;
    if(seenKey.has(k))continue;
    seenKey.add(k);
    independentFindings.push(f);
  }

  // Determine primary category & failing action context
  let category=AUDIT_CATEGORIES.OK_NO_FINDING;
  let primaryCode=null;
  let message='Aucune divergence moteur ni violation d’invariant indépendant détectée.';
  let actionIndex=null;
  let seq=null;

  if(!verifier.ok){
    category=AUDIT_CATEGORIES.VERIFIER_DIVERGENCE;
    primaryCode=verifier.anomaly.code;
    message=verifier.anomaly.message;
    actionIndex=verifier.anomaly.actionIndex??null;
    seq=verifier.anomaly.seq??null;
  }else if(actionsAudited!==stepsToAudit&&independentFindings.length===0){
    category=AUDIT_CATEGORIES.VERIFIER_DIVERGENCE;primaryCode='AUDIT_INCOMPLETE';message='Rejeu secondaire incomplet.';
  }else if(independentFindings.length>0){
    category=AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT;
    primaryCode=independentFindings[0].code;
    message=independentFindings[0].message;
    actionIndex=independentFindings[0].actionIndex??null;
    seq=independentFindings[0].seq??null;
  }

  const failingEntry=(Number.isSafeInteger(actionIndex)&&Array.isArray(match.actions))?match.actions[actionIndex]:null;
  const seat=failingEntry?.seat??null;
  const activeWarframe=(frames&&(seat==='w'||seat==='b'))?frames[seat]:null;
  const spellId=failingEntry?.intent
    ? (failingEntry.intent.kind==='spell'?failingEntry.intent.spellId:'move')
    : null;

  return {
    sourceFile,
    matchId,
    version:vKey,
    frames,
    category,
    primaryCode,
    message,
    actionIndex,
    seq,
    seat,
    actor:failingEntry?.actor??null,
    activeWarframe,
    spellId,
    sameEngineOk:verifier.ok,
    verifierAnomaly:verifier.anomaly,
    independentFindings,
    actionsAudited,
    classicChecks,
    scope:AUDIT_SCOPE
  };
}

function makeInputFailureRecord({sourceFile,category,code,message,version='unknown',details=null}){
  return {
    sourceFile,
    matchId:null,
    version,
    frames:null,
    category,
    primaryCode:code,
    message,
    actionIndex:null,
    seq:null,
    seat:null,
    actor:null,
    activeWarframe:null,
    spellId:null,
    sameEngineOk:false,
    verifierAnomaly:{code,message,...(details?{details}:{})},
    independentFindings:[],
    actionsAudited:0,
    classicChecks:{applicable:0,passed:0,failed:0,inconclusive:0,inconclusiveByReason:{}},
    scope:AUDIT_SCOPE
  };
}

export function auditAiReplayBatch(items,{limits={},onAfterStep=null}={}){
  const cfg=hardLimits(limits);
  const byCategory={
    [AUDIT_CATEGORIES.OK_NO_FINDING]:0,
    [AUDIT_CATEGORIES.VERIFIER_DIVERGENCE]:0,
    [AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT]:0,
    [AUDIT_CATEGORIES.CORRUPT_INPUT]:0,
    [AUDIT_CATEGORIES.UNSUPPORTED_VERSION]:0
  };
  const byAnomalyCode={};
  const byVersion={};
  const byFindingCode={};
  const byWarframe={};
  const bySpell={};
  const byActionIndex={};
  const minimizedExamples=[];
  const reproCountByCode={};

  let totalActionsAudited=0;
  let classicApplicable=0;
  let classicPassed=0;
  let classicFailed=0;
  let classicInconclusive=0;
  const classicInconclusiveByReason={};

  let evaluated=0,matchCount=0,actionsQueued=0,inputFailureRecords=0,sameEngineVerifiedMatches=0,matchesWithAuditedActions=0;
  if(!Array.isArray(items))throw Error('Audit input list requise');

  const bump=(obj,key,delta=1)=>{obj[key]=(obj[key]||0)+delta;};
  const ensureWf=wf=>{
    if(!byWarframe[wf])byWarframe[wf]={matches:0,actions:0,findings:0,byCode:{}};
    return byWarframe[wf];
  };
  const ensureSpell=sp=>{
    if(!bySpell[sp])bySpell[sp]={actions:0,findings:0,byCode:{}};
    return bySpell[sp];
  };

  const batchCap=cfg.maxMatches+cfg.maxFiles+1;
  if(items.length>batchCap)items=[{precomputedFailure:makeInputFailureRecord({category:AUDIT_CATEGORIES.CORRUPT_INPUT,code:'INPUT_LIMIT_EXCEEDED'})}];
  for(const item of items){
    let raw,stop=false;
    if(item.precomputedFailure){raw=item.precomputedFailure;}
    else if(++matchCount>cfg.maxMatches){raw=makeInputFailureRecord({category:AUDIT_CATEGORIES.CORRUPT_INPUT,code:'INPUT_LIMIT_EXCEEDED'});stop=true;}
    else if(Array.isArray(item.match?.actions)&&(item.match.actions.length>cfg.maxActionsPerMatch||actionsQueued+item.match.actions.length>cfg.maxTotalActions)){raw=makeInputFailureRecord({category:AUDIT_CATEGORIES.CORRUPT_INPUT,code:'INPUT_LIMIT_EXCEEDED'});}
    else {
      actionsQueued+=Array.isArray(item.match?.actions)?item.match.actions.length:0;
      if(item.diagnostic&&!verifyAiDiagnostic(item.diagnostic).ok)raw=makeInputFailureRecord({category:AUDIT_CATEGORIES.CORRUPT_INPUT,code:'INVALID_DIAGNOSTIC'});
      else raw=runAuditMatch(item.match,onAfterStep);
    }
    evaluated++;if(item.precomputedFailure||raw.primaryCode==='INPUT_LIMIT_EXCEEDED')inputFailureRecords++;
    const ref=typeof item.sourceRef==='string'&&/^file#[1-9]\d{0,2}(?:\/match#[1-9]\d{0,2})?$/.test(item.sourceRef)?item.sourceRef:'lot#'+evaluated;
    const res=minimizedResult(raw,ref);

    byCategory[res.category]=(byCategory[res.category]||0)+1;
    if(res.sameEngineOk)sameEngineVerifiedMatches++;if(res.actionsAudited>0)matchesWithAuditedActions++;
    bump(byVersion,res.version);
    totalActionsAudited+=res.actionsAudited;
    classicApplicable+=res.classicChecks.applicable;
    classicPassed+=res.classicChecks.passed;
    classicFailed+=res.classicChecks.failed;
    classicInconclusive+=res.classicChecks.inconclusive;
    for(const [reason,count] of Object.entries(res.classicChecks.inconclusiveByReason||{})){
      bump(classicInconclusiveByReason,reason,count);
    }

    // Track Warframes & spells seen across valid/replayed actions
    if(res.frames&&(res.sameEngineOk||res.actionsAudited>0)){
      const uniqueFrames=new Set([res.frames.w,res.frames.b]);
      for(const wf of uniqueFrames)ensureWf(wf).matches++;
    }
    if(!item.precomputedFailure&&Array.isArray(item.match?.actions)){
      for(const a of item.match.actions.slice(0,res.actionsAudited)){
        if(!isPlainRecord(a)||!isPlainRecord(a.intent))continue;
        const spKey=a.intent.kind==='spell'&&knownSpells.has(a.intent.spellId)?a.intent.spellId:a.intent.kind==='move'?'move':'unknown';
        ensureSpell(spKey).actions++;
        if(res.frames&&(a.seat==='w'||a.seat==='b')){
          ensureWf(res.frames[a.seat]).actions++;
        }
      }
    }

    for(const f of res.independentFindings)bump(byFindingCode,f.code);
    if(res.category!==AUDIT_CATEGORIES.OK_NO_FINDING){
      const code=res.primaryCode||'UNKNOWN_ANOMALY';
      bump(byAnomalyCode,code);
      const idxKey=res.actionIndex===null?'header_or_terminal':String(res.actionIndex);
      bump(byActionIndex,idxKey);

      if(res.activeWarframe){
        const wfStats=ensureWf(res.activeWarframe);
        wfStats.findings++;
        bump(wfStats.byCode,code);
      }else if(res.frames){
        for(const wf of new Set([res.frames.w,res.frames.b])){
          const wfStats=ensureWf(wf);
          wfStats.findings++;
          bump(wfStats.byCode,code);
        }
      }
      if(res.spellId){
        const spStats=ensureSpell(res.spellId);
        spStats.findings++;
        bump(spStats.byCode,code);
      }

      if(
        minimizedExamples.length<cfg.maxReproducersTotal&&
        (reproCountByCode[code]||0)<cfg.maxReproducersPerCode
      ){
        reproCountByCode[code]=(reproCountByCode[code]||0)+1;
        minimizedExamples.push({
          category:res.category,
          code,
          message:res.message,
          sourceFile:res.sourceFile,
          version:res.version,
          warframes:res.frames,
          activeWarframe:res.activeWarframe,
          seat:res.seat,
          actor:res.actor,
          spellId:res.spellId,
          actionIndex:res.actionIndex,
          seq:res.seq,
          verifierAnomaly:res.verifierAnomaly,
          independentFindingCount:res.independentFindings.length,
          independentFindings:res.independentFindings.slice(0,8)
        });
      }
    }
    if(stop)break;
  }

  const failingMatches=
    byCategory[AUDIT_CATEGORIES.VERIFIER_DIVERGENCE]+
    byCategory[AUDIT_CATEGORIES.INDEPENDENT_RULE_DEFECT]+
    byCategory[AUDIT_CATEGORIES.CORRUPT_INPUT]+
    byCategory[AUDIT_CATEGORIES.UNSUPPORTED_VERSION];

  return {
    ok:failingMatches===0&&evaluated>0,
    scope:AUDIT_SCOPE,
    engineVersion:AI_REPLAY_ENGINE_VERSION,
    epistemicDisclaimer:EPISTEMIC_DISCLAIMER,
    proofNote:PROOF_NOTE,
    limits:cfg,
    summary:{
      matchesEvaluated:evaluated, // legacy field: includes anonymous input failure records
      entriesEvaluated:evaluated,
      inputFailureRecords,
      sameEngineVerifiedMatches,
      matchesWithAuditedActions,
      byCategory,
      totalActionsAudited,
      classicChecks:{
        applicable:classicApplicable,
        passed:classicPassed,
        failed:classicFailed,
        inconclusive:classicInconclusive,
        inconclusiveByReason:classicInconclusiveByReason
      }
    },
    aggregations:{
      byAnomalyCode,
      byFindingCode,
      byVersion,
      byWarframe,
      bySpell,
      byActionIndex
    },
    minimizedExamples
  };
}


const sameLocalPath=(a,b)=>process.platform==='win32'?path.normalize(a).toLowerCase()===path.normalize(b).toLowerCase():path.normalize(a)===path.normalize(b);
async function checkedLocalPath(raw){
 if(typeof raw!=='string'||!raw||/^[/\\]{2}/.test(raw))throw Error('Not local path');
 const resolved=path.resolve(raw);
 if(/^[/\\]{2}/.test(resolved))throw Error('Not local path');
 const stat=await fs.lstat(resolved);
 if(stat.isSymbolicLink()||!sameLocalPath(await fs.realpath(resolved),resolved))throw Error('Link path refused');
 return {resolved,stat};
}
async function boundedJsonRead(file,limit){
 const {resolved,stat:before}=await checkedLocalPath(file);
 if(!before.isFile())throw Error('Not regular file');
 if(before.size>limit)return {limit:true};
 const handle=await fs.open(resolved,fsConstants.O_RDONLY|(fsConstants.O_NOFOLLOW||0));
 try{
  const opened=await handle.stat();
  if(!opened.isFile()||opened.dev!==before.dev||opened.ino!==before.ino||opened.size>limit)return {limit:true};
  const buffer=Buffer.alloc(limit+1);let length=0;
  while(length<=limit){
   const {bytesRead}=await handle.read(buffer,length,buffer.length-length,length);
   if(!bytesRead)break;length+=bytesRead;
  }
  if(length>limit)return {limit:true};
  const after=await handle.stat();
  if(opened.size!==length||opened.mtimeMs!==after.mtimeMs||after.size!==length)throw Error('File changed during read');
  try{return {bytes:length,parsed:JSON.parse(buffer.toString('utf8',0,length))};}
  catch{return {bytes:length,invalid:true};}
 }finally{await handle.close();}
}
export async function auditJsonInputs(inputPaths,{limits={},onAfterStep=null}={}){
 const cfg=hardLimits(limits),files=[],items=[];
 let sourceRef;
 const failure=(code,category=AUDIT_CATEGORIES.CORRUPT_INPUT,version='unknown')=>items.push({
  sourceRef,precomputedFailure:makeInputFailureRecord({category,code,version})
 });
 const done=()=>auditAiReplayBatch(items,{limits:cfg,onAfterStep});
 if(!Array.isArray(inputPaths)||inputPaths.length>cfg.maxFiles){failure('INPUT_LIMIT_EXCEEDED');return done();}
 let directoryEntries=0;
 for(const raw of inputPaths){
  try{
   const {resolved,stat}=await checkedLocalPath(raw);
   if(stat.isDirectory()){
    const current=[];
    const dir=await fs.opendir(resolved);
    for await(const entry of dir){
     if(++directoryEntries>cfg.maxDirectoryEntries){failure('INPUT_LIMIT_EXCEEDED');return done();}
     if(!entry.name.toLowerCase().endsWith('.json'))continue;
     if(entry.isSymbolicLink()){failure('INPUT_UNREADABLE');if(items.length>cfg.maxFiles){failure('INPUT_LIMIT_EXCEEDED');return done();}continue;}
     if(!entry.isFile())continue;
     current.push(path.join(resolved,entry.name));
     if(files.length+current.length>cfg.maxFiles){failure('INPUT_LIMIT_EXCEEDED');return done();}
    }
    files.push(...current.sort((a,b)=>a.localeCompare(b)));
   }else if(stat.isFile()&&path.extname(resolved).toLowerCase()==='.json'){
    if(files.length>=cfg.maxFiles){failure('INPUT_LIMIT_EXCEEDED');return done();}
    files.push(resolved);
   }else failure('INPUT_UNREADABLE');
  }catch{failure('INPUT_UNREADABLE');}
 }
 if(!files.length&&!items.length){failure('EMPTY_INPUT');return done();}
 let totalBytes=0,matchCount=0;
 for(const [fileIndex,file] of files.entries()){
  sourceRef='file#'+(fileIndex+1);
  if(matchCount>=cfg.maxMatches){failure('INPUT_LIMIT_EXCEEDED');break;}
  let read;
  try{
   const limit=Math.min(cfg.maxFileBytes,cfg.maxTotalBytes-totalBytes);
   if(limit<=0){failure('INPUT_LIMIT_EXCEEDED');break;}
   read=await boundedJsonRead(file,limit);
  }catch{failure('INPUT_UNREADABLE');continue;}
  if(read.limit){failure('INPUT_LIMIT_EXCEEDED');continue;}
  totalBytes+=read.bytes;
  if(read.invalid){failure('INVALID_JSON');continue;}
  const parsed=read.parsed;
  if(!isPlainRecord(parsed)){failure('INVALID_SCHEMA');continue;}
  if(parsed.schema===AI_DIAGNOSTIC_SCHEMA){
   if(findForbiddenPrivacyKey(parsed)){failure('PRIVACY_FIELD_FORBIDDEN');continue;}
   if(parsed.version!==AI_DIAGNOSTIC_VERSION||versionKey(parsed.replay)!=='current-replay'){
    failure('UNSUPPORTED_VERSION',AUDIT_CATEGORIES.UNSUPPORTED_VERSION);continue;
   }
   matchCount++;items.push({match:parsed.replay,diagnostic:parsed,sourceRef});
  }else if(parsed.schema===AI_REPLAY_BUNDLE_SCHEMA){
   if(findForbiddenPrivacyKey(parsed)){failure('PRIVACY_FIELD_FORBIDDEN');continue;}
   if(parsed.schemaVersion!==AI_REPLAY_VERSION||parsed.engineVersion!==AI_REPLAY_ENGINE_VERSION){
    failure('UNSUPPORTED_VERSION',AUDIT_CATEGORIES.UNSUPPORTED_VERSION);continue;
   }
   if(!Array.isArray(parsed.matches)||parsed.matchCount!==parsed.matches.length||parsed.matches.length===0){
    failure('INVALID_SCHEMA',AUDIT_CATEGORIES.CORRUPT_INPUT,'current-bundle');continue;
   }
   if(parsed.matches.length>cfg.maxMatches-matchCount){
    failure('INPUT_LIMIT_EXCEEDED');break;
   }
   for(const [i,match] of parsed.matches.entries()){matchCount++;items.push({match,sourceRef:sourceRef+'/match#'+(i+1)});}
  }else{matchCount++;items.push({match:parsed,sourceRef});}
 }
 if(!items.length)failure('EMPTY_INPUT');
 return done();
}
function makePrng(seed){
  let s=(Number(seed)>>>0)||0x9e3779b9;
  return ()=>{
    s=(Math.imul(s,1664525)+1013904223)>>>0;
    return s/4294967296;
  };
}

function buildSyntheticMatchups(matchCount,rng){
  const tiers=FRAME_TIERS.map(t=>t.keys);
  const pickFrom=(list,idx)=>list[idx%list.length];

  // Curated representative pairs covering all 5 tiers, classic baselines, terrain, formations, anomalies, kits 1..3
  const curated=[
    {w:'ember',b:'frost',track:'progression',rapid:false,kitLevels:{w:1,b:1}},   // Tier 3 classic baseline + progression kit 1
    {w:'mag',b:'volt',track:'progression',rapid:false,kitLevels:{w:2,b:2}},      // Tier 1 starters + kit 2
    {w:'excalibur',b:'mag',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},    // Tier 1 rapid spells
    {w:'banshee',b:'harrow',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},   // Tier 2 directes
    {w:'ember',b:'nova',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},       // Tier 3 terrain + bonus
    {w:'limbo',b:'saryn',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},      // Tier 3 rift + corrosion
    {w:'rhino',b:'nidus',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},      // Tier 4 asymmetric + mutation
    {w:'mirage',b:'khora',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},     // Tier 4 clones + venari
    {w:'koumei',b:'follie',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},    // Tier 5 RNG dice + offboard balloons
    {w:'grendel',b:'zephyr',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},   // Tier 5 belly + cylinder wrap
    {w:'siriusorion',b:'atlas',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},// Tier 5 autonomous brother + Tier 4 golems
    {w:'caliban',b:'yareli',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},   // Tier 4 specials (sentient + merulina)
    {w:'uriel',b:'brysko',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},     // Tier 4 demons + laika
    {w:'vauban',b:'equinox',track:'discovery',rapid:true,kitLevels:{w:3,b:3}},   // Tier 5 wheel/kit anomalies
    {w:'frost',b:'ember',track:'progression',rapid:false,kitLevels:{w:3,b:3}}    // Tier 3 progression kit 3
  ].filter(p=>FRAMES[p.w]&&FRAMES[p.b]);

  // Ensure even small matchCount (e.g., 5 or 6) covers all 5 tiers!
  const tierSeeds=[
    curated[1], // Tier 1
    curated[3], // Tier 2
    curated[4], // Tier 3
    curated[6], // Tier 4
    curated[8], // Tier 5
    curated[0], // Classic progression kit 1
    ...curated.filter((_,i)=>![0,1,3,4,6,8].includes(i))
  ].filter(Boolean);

  const plan=[];
  for(let i=0;i<matchCount;i++){
    if(i<tierSeeds.length){
      plan.push(tierSeeds[i]);
    }else{
      const tW=tiers[i%tiers.length];
      const tB=tiers[(i+2)%tiers.length];
      const w=pickFrom(tW,Math.floor(rng()*tW.length));
      const b=pickFrom(tB,Math.floor(rng()*tB.length));
      const kit=((i%3)+1);
      const isProg=i%4===0;
      plan.push({
        w,
        b,
        track:isProg?'progression':'discovery',
        rapid:!isProg,
        kitLevels:{w:kit,b:kit}
      });
    }
  }
  return plan;
}

export function generateSyntheticAiReplayBundle({
  seed=DEFAULT_SYNTHETIC_LIMITS.defaultSeed,
  matchCount=DEFAULT_SYNTHETIC_LIMITS.defaultMatches,
  maxActions=DEFAULT_SYNTHETIC_LIMITS.defaultMaxActions,
  cpuPolicy='hybrid'
}={}){
  if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff){
    throw new Error('Graine seed invalide (entier 0..4294967295 attendu).');
  }
  if(!Number.isSafeInteger(matchCount)||matchCount<1||matchCount>DEFAULT_SYNTHETIC_LIMITS.maxMatches){
    throw new Error(`Nombre de matchs hors borne (1..${DEFAULT_SYNTHETIC_LIMITS.maxMatches}).`);
  }
  if(!Number.isSafeInteger(maxActions)||maxActions<1||maxActions>DEFAULT_SYNTHETIC_LIMITS.maxActions){
    throw new Error(`Limite d’actions par match hors borne (1..${DEFAULT_SYNTHETIC_LIMITS.maxActions}).`);
  }
  if(!['hybrid','full'].includes(cpuPolicy)){
    throw new Error('Politique CPU invalide (hybrid ou full attendu).');
  }

  const rng=makePrng(seed);
  const plan=buildSyntheticMatchups(matchCount,rng);
  const baseEpoch=Date.UTC(2026,0,1,0,0,0);
  const matches=[];

  const pickFastDeterministicIntent=(g,step)=>{
    const spells=availableSpells(g);
    const bonusSpells=spells.filter(sp=>info(g,sp)?.bonus);
    if(bonusSpells.length>0){
      const freePowers=bonusSpells.flatMap(sp=>
        spellActions(g,sp.id).map(a=>({kind:'spell',spellId:sp.id,from:a.from,to:a.to}))
      );
      if(freePowers.length>0){
        return freePowers[Math.floor(rng()*freePowers.length)];
      }
    }
    if(step%3===0&&spells.length>0){
      const ready=spells.filter(sp=>{
        const st=info(g,sp);
        return st&&!st.disabled&&!st.lockedShop&&!st.restraintBlocked&&(st.bonus||(!st.wait&&(st.remaining>0||st.free)));
      });
      if(ready.length>0){
        const sp=ready[Math.floor(rng()*ready.length)];
        const acts=spellActions(g,sp.id);
        if(acts.length>0){
          const a=acts[Math.floor(rng()*acts.length)];
          return {kind:'spell',spellId:sp.id,from:a.from,to:a.to};
        }
      }
    }
    const moves=normalMoves(g);
    if(moves.length>0){
      const captures=moves.filter(m=>m.captured);
      const pool=(captures.length>0&&step%2===1)?captures:moves;
      const m=pool[Math.floor(rng()*pool.length)];
      return {kind:'move',from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})};
    }
    for(const sp of spells){
      const acts=spellActions(g,sp.id);
      if(acts.length>0){
        const a=acts[Math.floor(rng()*acts.length)];
        return {kind:'spell',spellId:sp.id,from:a.from,to:a.to};
      }
    }
    return null;
  };

  for(let idx=0;idx<plan.length;idx++){
    const cfg=plan[idx];
    const matchSeed=((seed+Math.imul(idx+1,2654435761))>>>0);
    const g=newGame(cfg.w,cfg.b,undefined,{
      rapid:cfg.rapid,
      seed:matchSeed,
      kitLevels:cfg.kitLevels
    });
    let tick=0;
    const now=()=>new Date(baseEpoch+idx*60000+(tick++)*1000).toISOString();
    const session=createAiReplaySession({
      game:g,
      mode:'cpu',
      track:cfg.track,
      matchId:`synth-${seed}-${idx+1}`,
      now
    });

    let cpuFullUsed=0;
    const useCpuLookaheadInMatch=cpuPolicy==='full'||idx%3===0;
    for(let step=0;step<maxActions&&!outcome(g);step++){
      const seat=g.chess.turn();
      let intent=null;

      if(seat==='b'&&useCpuLookaheadInMatch&&(cpuPolicy==='full'||cpuFullUsed<1)){
        const cpu=cpuChoice(g,rng);
        cpuFullUsed++;
        if(cpu){
          intent=cpu.type==='spell'
            ? {kind:'spell',spellId:cpu.id,from:cpu.from,to:cpu.to}
            : {kind:'move',from:cpu.from,to:cpu.to,...(cpu.promotion?{promotion:cpu.promotion}:{})};
        }
      }else{
        intent=pickFastDeterministicIntent(g,step);
      }

      if(!intent)break;
      const committed=intent.kind==='move'
        ? playMove(g,intent.from,intent.to,intent.promotion)
        : playSpell(g,intent.spellId,intent.from,intent.to);
      if(!committed)break;
      session.recordCommittedAction(g,{seat,intent});
    }

    if(!outcome(g)){
      session.markInterrupted();
    }
    matches.push(session.getMatch());
  }

  const bundle={
    schema:AI_REPLAY_BUNDLE_SCHEMA,
    schemaVersion:AI_REPLAY_VERSION,
    engineVersion:AI_REPLAY_ENGINE_VERSION,
    exportedAt:new Date(baseEpoch).toISOString(),
    matchCount:matches.length,
    verificationScope:VERIFICATION_SCOPE,
    proofNote:PROOF_NOTE,
    matches
  };
  const forbidden=findForbiddenPrivacyKey(bundle);
  if(forbidden){
    throw new Error(`Champ interdit inattendu dans le bundle synthétique : ${forbidden}`);
  }
  return bundle;
}
