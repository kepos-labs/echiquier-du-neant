// Integration façade, not called by current four-seat engine. This module
// joins the pure static assembler to the exact native CLASSICAL safety oracle.
// It intentionally does not pass kits into createFourPosition: formation
// suitability is independent of future kit authorization/adaptation.
import {FOUR_ENGINE_VERSION,FOUR_SEATS,FOUR_MODES,FOUR_TOPOLOGIES,createFourPosition,fourLegalActions,fourIsCheck,applyFourAction} from './four-engine.mjs?v=25.0';
import {FOUR_FORMATION_REGISTRY as registry} from './four-formation-registry.mjs?v=25.0';
import {prepareRosterFormation,prepareKhoraNativeFormation,prepareMirageNativeFormation,prepareAtlasNativeFormation,prepareYareliNativeFormation,prepareSiriusNativeFormation,prepareCalibanNativeFormation,prepareUrielNativeFormation,prepareBryskoNativeFormation,refuseRosterFormation} from './four-formation-board.mjs?v=25.0';
export {RosterFormationError,rosterFormationStatus,prepareRosterFormation,prepareAtlasNativeFormation} from './four-formation-board.mjs?v=25.0';
export function verifyRosterFormation(board,topology,manifest=null,heldKits=null){
 if(registry.nativeEngine!==FOUR_ENGINE_VERSION||registry.topologies.join(',')!==FOUR_TOPOLOGIES.join(','))refuseRosterFormation('FORMATION_ENGINE_MISMATCH');
 if(!FOUR_TOPOLOGIES.includes(topology))refuseRosterFormation('FORMATION_UNKNOWN_MAP',{topology});
 let firstActions=0,starts=0;
 for(const mode of FOUR_MODES)for(const firstSeat of FOUR_SEATS){
  let g;try{g=createFourPosition({board,mode,topology,turn:firstSeat,...(heldKits?{kits:heldKits,experimentalKits:true,heldKits:true}:{})});}catch{refuseRosterFormation('FORMATION_INVALID_BOARD',{mode,firstSeat,topology});}
  const checked=FOUR_SEATS.filter(s=>fourIsCheck(g,s));
  if(checked.length)refuseRosterFormation('FORMATION_INITIAL_CHECK',{topology,mode,firstSeat,checked});
  const legal=fourLegalActions(g);
  if(!legal.length)refuseRosterFormation('FORMATION_NO_OPENING_ACTION',{topology,mode,firstSeat});
  if(manifest&&topology==='island_deployment'){const reserve=Object.values(manifest).filter(p=>p.seat===firstSeat&&p.group==='r');if(reserve.length!==2||reserve.some(p=>!legal.some(a=>a.kind==='teleport'&&a.from===p.square)))refuseRosterFormation('FORMATION_RESERVE_BLOCKED',{topology,mode,firstSeat});}
  if(manifest&&topology==='expedition'){const det=Object.values(manifest).filter(p=>p.seat===firstSeat&&p.group==='d');if(det.length!==6||!det.some(p=>legal.some(a=>a.from===p.square)))refuseRosterFormation('FORMATION_DETACHMENT_BLOCKED',{topology,mode,firstSeat});}
  for(const intent of legal){
   if(intent.kind==='move'&&(g.board[intent.to]||intent.enPassant))refuseRosterFormation('FORMATION_INITIAL_CAPTURE',{topology,mode,firstSeat,intent});
   const result=applyFourAction(g,intent);
   if(!result.ok)refuseRosterFormation('FORMATION_ENGINE_REFUSED',{topology,mode,firstSeat,intent});
   const next=result.state;
   if(next.result||next.active.length!==4)refuseRosterFormation('FORMATION_EARLY_TERMINAL',{topology,mode,firstSeat,intent,result:next.result,active:next.active});
   for(const victim of next.active)if(victim!==firstSeat&&fourIsCheck(next,victim)&&!fourLegalActions({...next,turn:victim,ready:true}).length)refuseRosterFormation('FORMATION_NO_DIRECT_REPLY',{topology,mode,firstSeat,intent,victim});
   firstActions++;
  }
  starts++;
 }
 return {starts,firstActions,engine:FOUR_ENGINE_VERSION};
}
export function buildRosterFormation(kits,topology,{nativeTwins=false}={}){
 const assembled=prepareRosterFormation(kits,topology,{nativeTwins});
 return {...assembled,verified:verifyRosterFormation(assembled.board,topology,assembled.manifest,nativeTwins?kits:null)};
}

// Explicit native gates preserve each role's source proof and options.
const buildNative=(id,prepare,error='FORMATION_INVALID_SELECTION',defaultTwins=false)=>(kits,topology,{nativeTwins=defaultTwins}={})=>{
 if(!Object.values(kits??{}).includes(id))refuseRosterFormation(error);
 const assembled=prepare(kits,topology,{nativeTwins});return {...assembled,verified:verifyRosterFormation(assembled.board,topology,assembled.manifest,kits)};
};
export const buildBryskoNativeFormation=buildNative('brysko',prepareBryskoNativeFormation);
export const buildKhoraNativeFormation=buildNative('khora',prepareKhoraNativeFormation);
export const buildMirageNativeFormation=buildNative('mirage',prepareMirageNativeFormation);
export const buildYareliNativeFormation=buildNative('yareli',prepareYareliNativeFormation);
export const buildUrielNativeFormation=buildNative('uriel',prepareUrielNativeFormation);
export function verifyAtlasNativeFormation(board,topology,manifest,kits){return verifyRosterFormation(board,topology,manifest,kits);}
const buildAtlas=buildNative('atlas',prepareAtlasNativeFormation,'FORMATION_ATLAS_REQUIRED',true);
export const buildAtlasNativeFormation=(kits,topology)=>buildAtlas(kits,topology);
export function newAtlasHeldGame({kits,topology='cross',mode='ffa',firstSeat='s',heldKits=false}={}){if(heldKits!==true)refuseRosterFormation('FORMATION_ATLAS_HELD');const {board}=buildAtlasNativeFormation(kits,topology);return createFourPosition({board,topology,mode,turn:firstSeat,kits,experimentalKits:true,heldKits:true});}
const buildSirius=buildNative('siriusorion',prepareSiriusNativeFormation,'FORMATION_INVALID_SELECTION',true),buildCaliban=buildNative('caliban',prepareCalibanNativeFormation,'FORMATION_INVALID_SELECTION',true);
export const buildSiriusNativeFormation=(kits,topology)=>buildSirius(kits,topology);
export const buildCalibanNativeFormation=(kits,topology)=>buildCaliban(kits,topology);
