// Pure assembler: imports static formation data only. No kit implementation,
// no 1v1 engine, no runtime registration or fallback. A caller must also run
// the exact native-engine safety gate before exposing a playable position.
import {FOUR_FORMATION_REGISTRY as registry} from './four-formation-registry.mjs?v=25.0';
import {SIRIUS_NATIVE_SHAPES as siriusShapes} from './four-siriusorion-native-shapes.mjs?v=25.0';
import {KHORA_NATIVE_SHAPES as khoraShapes} from './four-khora-native-shapes.mjs?v=25.0';
import {MIRAGE_NATIVE_SHAPES as mirageShapes} from './four-mirage-native-shapes.mjs?v=25.0';
import {ATLAS_NATIVE_SHAPES as atlasShapes} from './four-atlas-native-shapes.mjs?v=25.0';
import {YARELI_NATIVE_SHAPES as yareliShapes} from './four-yareli-native-shapes.mjs?v=25.0';
import {BRYSKO_NATIVE_SHAPES as bryskoShapes} from './four-brysko-native-shapes.mjs?v=25.0';
import {CALIBAN_NATIVE_SHAPES as calibanShapes} from './four-caliban-native-shapes.mjs?v=25.0';
import {URIEL_NATIVE_SHAPES as urielShapes} from './four-uriel-native-shapes.mjs?v=25.0';
const seats=['s','e','n','w'],types=new Set(['p','n','b','r','q','k']),own=(o,k)=>Object.hasOwn(o,k);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&[Object.prototype,null].includes(Object.getPrototypeOf(v));
const square=/^[a-n](?:[1-9]|1[0-4])$/;
const rotate=(s,n)=>{let x=s.charCodeAt(0)-97,y=Number(s.slice(1))-1;for(let i=0;i<n;i++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1);};
export class RosterFormationError extends Error{
 constructor(code,detail={}){super(code);this.name='RosterFormationError';this.code=code;this.detail=Object.freeze({...detail});}
}
export const refuseRosterFormation=(code,detail)=>{throw new RosterFormationError(code,detail);};
export function rosterFormationStatus(frame,topology){
 const index=registry.topologies.indexOf(topology),id=frame==='classic'?'mag':frame;
 if(index<0||typeof id!=='string'||!own(registry.frames,id))return null;
 const f=registry.frames[id],[status,geometry,shape,variant,proofSha,variantSha]=f.maps[index];
 return Object.freeze({frame:id,requested:frame,topology,status,geometry,shape,variant,proofSha,variantSha,sourceSha:f.sourceSha,count:f.count,rights:f.rights,logical:f.logic});
}
const prepare=(khora,mirage,defaults=[],twins=false)=>(kits,topology,{nativeTwins=twins}={})=>assembleRosterFormation(kits,topology,khora,mirage,nativeTwins,...defaults);
export const prepareRosterFormation=prepare(false,false);
export const prepareKhoraNativeFormation=prepare(true,false);
export const prepareMirageNativeFormation=prepare(true,true);
export const prepareAtlasNativeFormation=prepare(true,true,[true],true);
export const prepareYareliNativeFormation=prepare(true,true,[false,true],true);
export const prepareSiriusNativeFormation=prepare(true,true,[true,true,true],true);
export const prepareCalibanNativeFormation=prepare(true,true,[true,true,true,true,true,true],true);
export const prepareUrielNativeFormation=prepare(true,true,[false,true,false,false,true,true]);
export const prepareBryskoNativeFormation=prepareUrielNativeFormation;
// The local-only admission facade supplies the exact audited extra shapes; old constructors never use this path.
export function prepareLocalNativeFormation(kits,topology,{approvedShapes={}}={}){return assembleRosterFormation(kits,topology,true,true,true,true,true,true,true,true,true,approvedShapes);}
function assembleRosterFormation(kits,topology,khoraNative,mirageNative=false,nativeTwins=false,atlasNative=false,yareliNative=atlasNative,siriusNative=false,calibanNative=false,urielNative=false,bryskoNative=false,approvedShapes=null){
 if(!registry.topologies.includes(topology))refuseRosterFormation('FORMATION_UNKNOWN_MAP',{topology});
 if(!plain(kits)||Object.keys(kits).length!==4||!seats.every(s=>own(kits,s)&&typeof kits[s]==='string'))refuseRosterFormation('FORMATION_INVALID_SELECTION');
 const selection=Object.fromEntries(seats.map(s=>[s,rosterFormationStatus(kits[s],topology)]));
 for(const seat of seats)if(!selection[seat])refuseRosterFormation('FORMATION_UNKNOWN_FRAME',{seat,frame:kits[seat]});
 if(seats.some(s=>selection[s].frame==='gauss'&&selection[s].variant==='gauss-rear-v1')){
  const blocked=seats.find(s=>registry.proof.gaussVariantHold.includes(selection[s].frame));
  if(blocked)refuseRosterFormation('FORMATION_KNOWN_COMBO_HOLD',{seat:blocked,frame:selection[blocked].frame,with:'gauss',topology});
 }
 const board={},manifest={},ids=new Set();
 for(const [n,seat] of seats.entries()){
  const f=selection[seat],data=registry.frames[f.frame];
  const invalid=()=>refuseRosterFormation('FORMATION_INVALID_REGISTRY',{seat,frame:f.frame,topology});
  const specs={atlas:[atlasNative,atlasShapes,'n',[['c3','golem'],['f3','golem']]],khora:[khoraNative,khoraShapes,'n',[['d3','venari']]],mirage:[mirageNative,mirageShapes,'n',[['c3','clone'],['f3','clone']]],yareli:[yareliNative,yareliShapes,'q',[['a1','merulina']]],siriusorion:[siriusNative,siriusShapes,'q',[['d1','sirius'],['d3','orion']]],caliban:[calibanNative,calibanShapes,'b',[['c1','sentient'],['f1','sentient']]],uriel:[urielNative,urielShapes,'n',[['b1','demon'],['c3','demon'],['f3','demon']]],brysko:[bryskoNative,bryskoShapes,'n',[['e3','laika']]]};
  const extra=approvedShapes?.[f.frame];
  const spec=extra?[true,extra.native,extra.type,extra.logic]:specs[f.frame],explicit=!!(spec?.[0]&&f.status==='logical-hold'&&(extra||f.frame==='siriusorion'||f.geometry==='PASS_CLASSICAL_FORMATION')&&JSON.stringify(f.logical)===JSON.stringify(spec[3]));
  const approvedVariant=!!(extra&&['kullervo','zephyr'].includes(f.frame)&&!f.logical.length&&extra.variant===true&&f.status==='capture-hold');
  const split=['expedition','island_deployment'].includes(topology),common=registry.shapes[registry.frames.mag.maps[registry.topologies.indexOf(topology)][2]];
  const nativeTwin=nativeTwins===true&&f.frame==='wukong'&&f.logical.length===2&&f.logical.every(([s,k])=>['d1','d3'].includes(s)&&k==='twin')&&f.status==='logical-hold';
  if(!nativeTwin&&!explicit&&(f.logical.length||f.status==='logical-hold'))refuseRosterFormation('FORMATION_LOGICAL_HOLD',{seat,frame:f.frame,topology,logical:f.logical});
  if(!nativeTwin&&!explicit&&!approvedVariant&&(!['pass','reviewed-variant'].includes(f.status)||!Number.isInteger(f.shape)))refuseRosterFormation('FORMATION_HOLD',{seat,frame:f.frame,topology,status:f.status,geometry:f.geometry});
  const native=explicit||approvedVariant?spec[1]:null,shape=native?native.shapes[topology]:nativeTwin?{units:[...common.units,['w:d3','q',split?'d3':'g3',split?1:0,'m']]}:registry.shapes[f.shape];
  if(!shape||shape.units.length!==data.count||native&&(native.registrySha!==registry.manifestSha||native.sourceSha!==data.sourceSha||shape.proof!==f.proofSha))invalid();
  const logicalUnits=explicit?new Map(spec[3].map(([sq,kind])=>['w:'+sq,kind])):null;
  let kings=0;const localIds=new Set();
  for(const [sourceId,type,localSquare,moved,group,logical,demonName] of shape.units){
   if(typeof sourceId!=='string'||!/^w:[a-h][1-3]$/.test(sourceId)||localIds.has(sourceId)||!types.has(type)||!square.test(localSquare)||![0,1].includes(moved)||!['m','d','r'].includes(group))refuseRosterFormation('FORMATION_INVALID_REGISTRY',{seat,frame:f.frame,topology});
   localIds.add(sourceId);
   if(type==='k'){kings++;if(group!=='m'||!localSquare.endsWith('1'))refuseRosterFormation('FORMATION_INVALID_ROYAL',{seat,frame:f.frame,topology});}
   if(type==='p'&&Number(localSquare.slice(1))<Number(sourceId.slice(-1)))refuseRosterFormation('FORMATION_PAWN_REGRESSION',{seat,frame:f.frame,topology});
   const s=rotate(localSquare,n),id=seat+':'+sourceId;
   if(own(board,s)||ids.has(id))refuseRosterFormation('FORMATION_COLLISION',{seat,frame:f.frame,topology,square:s});
   if(logical!==undefined&&(!logicalUnits||logicalUnits.get(sourceId)!==logical||type!==spec[2]))invalid();if(logicalUnits?.has(sourceId)&&logicalUnits.get(sourceId)!==logical)invalid();if(logical==='demon'&&({'w:b1':'Catenach','w:c3':'Gulphagor','w:f3':'Vythelas'})[sourceId]!==demonName||logical!=='demon'&&demonName!==undefined)invalid();
   ids.add(id);board[s]={seat,type,id,moved:!!moved,...(nativeTwin&&['w:d1','w:d3'].includes(sourceId)?{logical:'twin'}:logical==='clone'?{token:'clone'}:logical?{logical}:{}),...(demonName?{demonName}:{})};
   manifest[id]={seat,frame:f.frame,sourceId,sourceSquare:sourceId.slice(2),group,square:s,...(nativeTwin&&['w:d1','w:d3'].includes(sourceId)?{logical:'twin'}:logical?{logical}:{}),...(demonName?{demonName}:{})};
  }
  if(logicalUnits&&shape.units.filter(u=>u[5]!==undefined).length!==logicalUnits.size)invalid();
  if(kings!==1)refuseRosterFormation('FORMATION_INVALID_ROYAL',{seat,frame:f.frame,topology});
 }
 return {board,manifest,selection,topology,registrySha:registry.manifestSha};
}
