// Local laboratory only. No server route imports this module. The legacy native
// registry/fixture constructors remain closed; admission is by exact kit/map proof.
import {FOUR_SEATS,FOUR_MODES,FOUR_TOPOLOGIES,FOUR_LAB_TOPOLOGIES,fourMapDescriptor,FOUR_STARTER_KITS,FOUR_EXPERIMENTAL_KITS,createFourPosition,fourIsCheck,fourLegalActions,applyFourAction} from './four-engine.mjs?v=25.0';
import {prepareLocalNativeFormation} from './four-formation-board.mjs?v=25.0';
import {FOUR_FORMATION_REGISTRY as registry} from './four-formation-registry.mjs?v=25.0';
import {FOUR_LOCAL_ADMISSION_D} from './four-local-admission-d.mjs?v=25.0';
import {FOUR_LOCAL_ADMISSION_B} from './four-local-admission-b.mjs?v=25.0';
import {FOUR_LOCAL_ADMISSION_C} from './four-local-admission-c.mjs?v=25.0';
import {JADE_NATIVE_SHAPES} from './four-jts-native-shapes.mjs?v=25.0';
import {ORAXIA_NATIVE_SHAPES} from './four-oraxia-native-shapes.mjs?v=25.0';
import {ZEPHYR_APPROVED_SHAPES} from './four-zephyr-approved-shapes.mjs?v=25.0';
import {INSERTION_V2_ID,approvedVariantMapAlias,assertApprovedVariantSelection,approvedKullervoShape} from './four-approved-variants.mjs?v=25.0';
export const FOUR_LOCAL_ADMISSIONS=Object.freeze({...FOUR_LOCAL_ADMISSION_D,...FOUR_LOCAL_ADMISSION_B,...FOUR_LOCAL_ADMISSION_C,
 grendel:Object.freeze([...FOUR_TOPOLOGIES]),kullervo:Object.freeze([...FOUR_TOPOLOGIES,...FOUR_LAB_TOPOLOGIES]),
 jade:Object.freeze([...FOUR_LOCAL_ADMISSION_B.jade,INSERTION_V2_ID]),zephyr:Object.freeze([...FOUR_TOPOLOGIES,...FOUR_LAB_TOPOLOGIES])
});
// Pure source shape assembly; cannot authorize a kit or map by itself.
function localShapes(topology){const canonical=approvedVariantMapAlias(topology),k=approvedKullervoShape(topology);return {
 jade:{native:JADE_NATIVE_SHAPES,type:'q',logic:[['d2','seraph']]},oraxia:{native:ORAXIA_NATIVE_SHAPES,type:'r',logic:[['a2','weaver'],['h2','weaver']]},
 kullervo:{variant:true,native:{sourceSha:k.sourceSha,registrySha:k.registrySha,shapes:{[canonical]:{proof:k.proofSha,units:k.units}}}},
 zephyr:{variant:true,native:ZEPHYR_APPROVED_SHAPES}
};}
const own=(o,k)=>Object.hasOwn(o,k),plain=x=>x!==null&&typeof x==='object'&&[null,Object.prototype].includes(Object.getPrototypeOf(x));
const fail=(code,detail={})=>{throw Object.assign(new Error(code),{code,detail});};
const hostile=(g,a,b)=>a!==b&&FOUR_SEATS.includes(a)&&FOUR_SEATS.includes(b)&&(g.mode==='ffa'||FOUR_SEATS.indexOf(a)%2!==FOUR_SEATS.indexOf(b)%2);
const captures=new Set(['capture','golem-captured','venari-captured','nekros-shadow-captured']);
const actualLosses=(g,events,seat,victim)=>events.filter(e=>(captures.has(e.kind)||e.kind==='destroy'&&!e.piece?.token&&!e.sacrifice)&&e.seat===seat&&hostile(g,seat,e.piece?.seat)&&(!victim||e.piece.seat===victim));
const ordinary=a=>a.kind!=='spell';
export function localOpeningGate(g,manifest=null){
 if(!g.ready||g.result||g.active.length!==4||FOUR_SEATS.some(s=>fourIsCheck(g,s)))fail('LOCAL_INVALID_START',{mode:g.mode,firstSeat:g.turn});
 const actions=fourLegalActions(g);if(!actions.length)fail('LOCAL_NO_OPENING_ACTION');
 const seats=Object.values(manifest??{}).filter(p=>p.seat===g.turn),reserve=seats.filter(p=>p.group==='r'),det=seats.filter(p=>p.group==='d');
 if(manifest&&fourMapDescriptor(g.topology)?.spawn==='island-2'&&(reserve.length!==2||reserve.some(p=>!actions.some(a=>a.kind==='teleport'&&a.from===p.square))))fail('LOCAL_RESERVE_BLOCKED');
 if(manifest&&fourMapDescriptor(g.topology)?.spawn==='split-6'&&(det.length!==6||!det.some(p=>actions.some(a=>a.from===p.square))))fail('LOCAL_DETACHMENT_BLOCKED');
 let safeOrdinary=0,riskyOrdinary=0,paidRisk=0;const paidCaptures=[];
 for(const a of actions){
  const o=applyFourAction(g,a);if(!o.ok)fail('LOCAL_ENGINE_REFUSED',{intent:a,code:o.code});
  const losses=actualLosses(g,o.events,g.turn);let paid=null;if(losses.length){
   if(ordinary(a))fail('LOCAL_INITIAL_CAPTURE',{intent:a});
   paid={intent:a,captured:losses.map(e=>({kind:e.kind,seat:e.piece.seat,type:e.piece.type,id:e.piece.id,victimTurns:g.turns[e.piece.seat]})),chargeBefore:g.powerSlots?.[g.turn]?.[a.spellId]?.remaining??null,chargeAfter:o.state.powerSlots?.[g.turn]?.[a.spellId]?.remaining??null};
  }
  if(o.state.result||o.state.active.length!==4)fail('LOCAL_EARLY_TERMINAL',{intent:a});
  for(const victim of o.state.active)if(hostile(o.state,g.turn,victim)&&fourIsCheck(o.state,victim)&&!fourLegalActions({...o.state,turn:victim,ready:true}).length)fail('LOCAL_NO_DIRECT_REPLY',{intent:a,victim});
  // Only actual immediate hostile replies, not speculative forced turns.
  const next=o.state,reply=hostile(next,next.turn,g.turn)&&fourLegalActions(next).some(b=>{
   if(ordinary(b)&&!next.board[b.to]&&!b.enPassant)return false;
   const r=applyFourAction(next,b);return r.ok&&actualLosses(next,r.events,next.turn,g.turn).length>0;
  });
  if(paid)paidCaptures.push(Object.freeze({...paid,immediateHostileReply:reply}));if(ordinary(a)){if(reply)riskyOrdinary++;else safeOrdinary++;}else if(reply)paidRisk++;
 }
 if(!safeOrdinary)fail('LOCAL_FORCED_LOSS',{riskyOrdinary});
 return Object.freeze({actions:actions.length,safeOrdinary,riskyOrdinary,paidCaptures:Object.freeze(paidCaptures),paidRisk});
}
// Extra source-role proof is local-only, after the common assembler validates collisions.
function assertExactSourceTypes(board,manifest){
 const types=new Map();for(const p of Object.values(manifest)){if(!types.has(p.frame)){const data=registry.frames[p.frame],ranks=data.fen.split('/'),source=new Map();for(let r=0;r<ranks.length;r++){let x=0;for(const c of ranks[r]){if(/[1-8]/.test(c))x+=Number(c);else source.set('w:'+String.fromCharCode(97+x++)+(ranks.length-r),c.toLowerCase());}if(x!==8)fail('LOCAL_INVALID_SOURCE_FEN',{frame:p.frame});}if(source.size!==data.count)fail('LOCAL_INVALID_SOURCE_FEN',{frame:p.frame});types.set(p.frame,source);}if(types.get(p.frame).get(p.sourceId)!==board[p.square]?.type)fail('LOCAL_SOURCE_TYPE_MISMATCH',{id:p.sourceId,frame:p.frame});}
}
export function newFourLabGame({kits,topology='cross',mode='ffa',firstSeat='s',localExperimental=false,koumeiSeed,...extra}={}){
 if(localExperimental!==true||Object.keys(extra).length||!plain(kits)||Object.keys(kits).length!==4||!FOUR_SEATS.every(s=>own(kits,s)&&typeof kits[s]==='string')||!FOUR_TOPOLOGIES.includes(topology)&&!FOUR_LAB_TOPOLOGIES.includes(topology)||!FOUR_MODES.includes(mode)||!FOUR_SEATS.includes(firstSeat))fail('LOCAL_INVALID_SELECTION');
 assertApprovedVariantSelection({topology,kits});
 // This native logical shape historically fails Insertion before any move; never infer its permission from geometry.
 if(topology==='island_deployment'&&Object.values(kits).includes('wukong'))fail('LOCAL_KIT_MAP_HOLD',{frame:'wukong',topology});
 for(const s of FOUR_SEATS){const id=kits[s];if(!(id==='classic'||own(FOUR_STARTER_KITS,id)||own(FOUR_EXPERIMENTAL_KITS,id)||own(FOUR_LOCAL_ADMISSIONS,id)&&FOUR_LOCAL_ADMISSIONS[id].includes(topology)))fail('LOCAL_KIT_MAP_HOLD',{seat:s,frame:id,topology});}
 if(Object.values(kits).includes('koumei')&&(!Number.isInteger(koumeiSeed)||koumeiSeed<1||koumeiSeed>0xffffffff))fail('LOCAL_SEED_REQUIRED');
 const canonical=approvedVariantMapAlias(topology),{board,manifest}=prepareLocalNativeFormation(kits,canonical,{approvedShapes:localShapes(topology)});assertExactSourceTypes(board,manifest);let selected;
 for(const m of FOUR_MODES)for(const first of FOUR_SEATS){
  const g=createFourPosition({board,kits,topology,mode:m,turn:first,experimentalKits:true,heldKits:true,koumeiSeed,laboratoryMap:FOUR_LAB_TOPOLOGIES.includes(topology)});const proof=localOpeningGate(g,manifest);if(proof.paidCaptures.length)fail('LOCAL_PAID_CAPTURE_REVIEW',{topology,mode:m,firstSeat:first,proof});if(m===mode&&first===firstSeat)selected=g;
 }
 return selected;
}
