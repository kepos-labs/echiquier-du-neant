import {lateralTargets,airburstDestination,tornadoPlan} from './four-kit-zephyr.mjs?v=25.0';
import {INSERTION_V2_ID,INSERTION_V2_CLUSTERS,assertApprovedVariantSelection} from './four-approved-variants.mjs?v=25.0';
import {storedPieces,livePieces,linkEndpointActive,linkHasTime,linkClockKey} from './four-offboard.mjs?v=25.0';
import {seraph,jadeGrace,jadeBypass,wellTargets,symphonyTargets,ophanimPlans} from './four-kit-jade.mjs?v=25.0';
import {purgeJade} from './four-status.mjs?v=25.0';
import {enchantTargets,lanternTarget,razorTarget,razorActive,lanternAllows,pruneTitania} from './four-kit-titania.mjs?v=25.0';
import {brother,brotherLimit,activeBrother,brothersOf,lightGuard,lightKey,brotherTile,ejectionPlan,sanctuaryPlan,clashPlan,star,pruneBrothers,autonomousChoices} from './four-kit-siriusorion.mjs?v=25.0';
import {CENTER,newKoumei,koumeiRoll,grantDecree,aegisGuard,threadAt,threadBarrage,threadPlans,omikujiTargets,bunrakuPlan,koumeiKey} from './four-kit-koumei.mjs?v=25.0';
import {nekrosShadow,terrorPlans,soulPunchPlans,latestGrave,shadowsTargets} from './four-kit-nekros.mjs?v=25.0';
import {bellyGuard,stockSignature,feastTargets,nourishTargets,regurgitatePlans,stashBelly,thawBelly,grendelKey} from './four-kit-grendel.mjs?v=25.0';
import {templeSync,ripperTargets,soloPlan} from './four-kit-temple.mjs?v=25.0';
import {purgeAnchorRecall} from './four-status.mjs?v=25.0';
import {cadenceFree,fanTargets,artilleryTargets,anchorTargets,anchorRecallTarget,turretFor} from './four-kit-protea.mjs?v=25.0';
import {mushroom,activeMushroom,mushrooms,orthNeighbor,nearDawn,dawnActive,localOrder,sporeChain} from './four-kit-nokko.mjs?v=25.0';
import {purgeMetronome,purgeMalletFreeze} from './four-status.mjs?v=25.0';
import {ampActive,ampSpecialist,malletTargets,ampTargets,inMalletAura,resonatorPlans} from './four-kit-octavia.mjs?v=25.0';
import {givreBypass,narinEarly,neoteTargets,firstNeoteHit,naraemagiTargets,hakchumTargets,hakchumVictims,hakchumNeighbors} from './four-kit-narin.mjs?v=25.0';
import {wyrdTargets,doomTargets,rakhaliPlan} from './four-kit-dagath.mjs?v=25.0';
import {consumeDoomMark} from './four-status.mjs?v=25.0';
import {clone,followClones} from './four-kit-mirage.mjs?v=25.0';
import {redlineActive} from './four-kit-gauss.mjs?v=25.0';
import {twin,twinReturn} from './four-kit-wukong.mjs?v=25.0';
import {golem,petrified,petrifyGuard,landslideTargets,landslideHit,stoneTargets,petrifyTargets} from './four-kit-atlas.mjs?v=25.0';
import {xakuSlowActive,graspTargets,lostTargets,lostRetreat} from './four-kit-xaku.mjs?v=25.0';
import {weaver,weaverGuard,webAt,webTargets,mercyPlans,silkyTargets,silkyWebs} from './four-kit-oraxia.mjs?v=25.0';
import {sentient,logicalKind,adaptSource,adaptActive,adaptBlocks,progenyBlocks,razorDestinations,razorTargets,progenyPlan,fusionPlan} from './four-kit-caliban.mjs?v=25.0';
import {virulencePlan,larvaPlan,ravenousCells,ravenousPawn} from './four-kit-nidus.mjs?v=25.0';
import {wrathTargets,recompenseTargets,curseTargets,curseMaterial} from './four-kit-kullervo.mjs?v=25.0';
import {moltTargets,miasmaTargets} from './four-kit-saryn.mjs?v=25.0';
import {balefireTargets,pillageTargets,aegisTargets} from './four-kit-hildryn.mjs?v=25.0';
import {globeCells,avalancheTargets} from './four-kit-frost.mjs?v=25.0';
import {immolated,emberBonusReady,emberFireTargets,infernoTargets,emberGain,emberGainAmount,RES_COST} from './four-kit-ember.mjs?v=25.0';
import {novaSlowActive,novaSpeedActive,orbPlacements,orbTargets} from './four-kit-nova.mjs?v=25.0';
import {lightTargets,darkTargets,clearTargets,finalDarkTargets,danteIdle} from './four-kit-dante.mjs?v=25.0';
import {heavyImmune,desiccateTargets,devourPlan,sandstormPlan} from './four-kit-inaros.mjs?v=25.0';
import {inRift,banishTargets,stasisTargets,cataclysmTargets} from './four-kit-limbo.mjs?v=25.0';
import {tempestPair,tidalPlans,delugePlan} from './four-kit-hydroid.mjs?v=25.0';
import {furyActive,warcryTargets} from './four-kit-valkyr.mjs?v=25.0';
// 0.25 experimental classical four-seat rules. No imports from the 1v1 engine.
// The state and accepted intents are plain JSON; apply/settle are pure.
export const FOUR_ENGINE_VERSION='0.1.1';
export const FOUR_SEATS=Object.freeze(['s','e','n','w']);
export const FOUR_FILES='abcdefghijklmn';
export const FOUR_SIZE=14;
export const FOUR_MODES=Object.freeze(['ffa','teams']);
export const FOUR_TOPOLOGIES=Object.freeze(['obstacles','cross','ring','archipelago','fortified','expedition','island_deployment','archipelago_links']);
export const FOUR_PROMOTIONS=Object.freeze(['q','r','b','n']);
import {FOUR_KITS,FOUR_STARTER_KITS,FOUR_EXPERIMENTAL_KITS,FOUR_HELD_KITS,fourKitRule,fourKitCandidates,fourKitBlocksAttack,fourKitBlocksCapture,fourStatusBlocksMovement,fourStatusBlocksCapture,pruneFourEffects,fourEffectsPositionKey} from './four-kits.mjs?v=25.0';
import {adjacentHostiles,vitrifyPairs,shatterPlans} from './four-kit-gara.mjs?v=25.0';
import {ASH_CATEGORY,shurikenTargets,fatalTeleportTargets} from './four-kit-ash.mjs?v=25.0';
import {lullTargets,serenePlan} from './four-kit-baruuk.mjs?v=25.0';
import {retreat,axiosTargets,tharrosTargets,lastStandPlans} from './four-kit-styanax.mjs?v=25.0';
import {coilPairs,cathodeTargets,rotorChain} from './four-kit-gyre.mjs?v=25.0';
import {blessedAt,hallowedCells,smiteDestination,reckoningTargets} from './four-kit-oberon.mjs?v=25.0';
import {mirrorTargets,bloodlettingAllowed,talonsTargets} from './four-kit-garuda.mjs?v=25.0';
import {thrallTargets,markedThrall,reaveTargets,dansePlan} from './four-kit-revenant.mjs?v=25.0';
import {ballisticActive,reflexActive,ballisticTargets,peaceTargets,galleryTargets} from './four-kit-mesa.mjs?v=25.0';
import {tileAt,mineTargets,photonTargets,bastilleCells,vortexTarget} from './four-kit-vauban.mjs?v=25.0';
import {laika,laikaSquare,rayTargets,deadhandNeighbor,linkPairs,recallSquares} from './four-kit-brysko.mjs?v=25.0';
import {radiationBypass,orthHostiles,pillarTargets,containmentPlan,cruciblePlans} from './four-kit-qorvex.mjs?v=25.0';
import {crystalBypass,prismGuard,prunePrism,fracturePlan,prismTargets,crystallizeTargets} from './four-kit-citrine.mjs?v=25.0';
import {emptyWisp,vitalityAt,hasteActive,reservoirTargets,markerDestination,recallTarget,solarFile,sampleWisp,pruneWisp,wispKey} from './four-kit-wisp.mjs?v=25.0';
import {venari,cageAllows,whipTargets,ensnareTargets,cageCells} from './four-kit-khora.mjs?v=25.0';
import {balloonReserved,sketchCount,inked,effigySacrifice,pleinTargets,perspectivePlans,stashBalloon,ageBalloonStocks,returnBalloonGroup,balloonKey} from './four-kit-follie.mjs?v=25.0';
import {demon,infernalisTargets,remediumGrave,remediumReviveTargets,remediumMarkTargets,sulfurPlan} from './four-kit-uriel.mjs?v=25.0';
import {purgeRemedium} from './four-status.mjs?v=25.0';
import {equinoxDay,restPlan,pacifyTargets,maimActive,maimTargets} from './four-kit-equinox.mjs?v=25.0';
import {merulina,snaresTargets,bladesTargets,tideTarget} from './four-kit-yareli.mjs?v=25.0';
import {buildRosterFormation,buildKhoraNativeFormation,buildMirageNativeFormation,buildYareliNativeFormation,buildSiriusNativeFormation,buildCalibanNativeFormation,buildUrielNativeFormation,buildBryskoNativeFormation} from './four-formation.mjs?v=25.0';
import {dynarTargets,huntTargets,rakshNeighbor,isolated,vorunaBypass} from './four-kit-voruna.mjs?v=25.0';
import {ophidianTargets,vialTargets,probePlans,ophidianRefund,probeRefund} from './four-kit-lavos.mjs?v=25.0';
import {ammoActive,seekTargets,neutralizeTargets,markedCaptures} from './four-kit-cyte09.mjs?v=25.0';
import {fireWalkerTargets,chakramTargets,hasHalo} from './four-kit-nezha.mjs?v=25.0';
import {spectralTargets,effigyPlan,thornStepTargets} from './four-kit-chroma.mjs?v=25.0';
import {condemnTargets,pactTargets,penanceRefund} from './four-kit-harrow.mjs?v=25.0';
import {sonicTransfers,sonarBypass,bansheeTax,seatSilenced} from './four-kit-banshee.mjs?v=25.0';
import {chargeTargets,stompTargets,hasAbsorb} from './four-kit-rhino.mjs?v=25.0';
import {consumeGivre,replaceNarinAbsorb,purgeRenewal,purgeTempleMalus,clearAshThreat,consumeCathode,consumeAbsorb,consumeAmmo,consumeHalo,consumeThorn,putStatus,statusAt,expireStatuses,dropStatusSeat,statusKey,rangeFor,canCaptureByStatus,stripStatusProtection,guardBlocksCapture,danteGuardTypes} from './four-status.mjs?v=25.0';
export {FOUR_KITS,FOUR_STARTER_KITS,FOUR_EXPERIMENTAL_KITS};
const TYPES=['p','n','b','r','q','k'];
const ORTH=[[0,1],[1,0],[0,-1],[-1,0]],DIAG=[[1,1],[1,-1],[-1,-1],[-1,1]],KING=[...ORTH,...DIAG];
const KNIGHT=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
const FORWARD={s:[0,1],e:[-1,0],n:[0,-1],w:[1,0]};
const RIGHT={s:[1,0],e:[0,1],n:[-1,0],w:[0,-1]};
const CORNERS=['sw','se','ne','nw'];
const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&x<FOUR_SIZE&&y>=0&&y<FOUR_SIZE;
const coord=(x,y)=>inside(x,y)?FOUR_FILES[x]+(y+1):null;
const validSquare=s=>typeof s==='string'&&/^[a-n](?:[1-9]|1[0-4])$/.test(s);
const xy=s=>[FOUR_FILES.indexOf(s[0]),Number(s.slice(1))-1];
const offset=(s,dx,dy)=>{const [x,y]=xy(s);return coord(x+dx,y+dy);};
const own=(o,k)=>Object.hasOwn(o,k);
const plain=o=>o&&typeof o==='object'&&!Array.isArray(o)&&[Object.prototype,null].includes(Object.getPrototypeOf(o));
const seatValid=s=>FOUR_SEATS.includes(s);
const teamIndex=s=>FOUR_SEATS.indexOf(s)%2;
const partner=s=>FOUR_SEATS[(FOUR_SEATS.indexOf(s)+2)%4];
const enemy=(g,a,b)=>seatValid(a)&&seatValid(b)&&a!==b&&(g.mode==='ffa'||teamIndex(a)!==teamIndex(b));
function cornerAt(s){
 if(!validSquare(s))return null;
 const [x,y]=xy(s),side=x<3?'w':x>=11?'e':null,base=y<3?'s':y>=11?'n':null;
 return side&&base?base+side:null;
}
const cornerCells=Object.freeze(Object.fromEntries(CORNERS.map(c=>[c,Object.freeze(Array.from({length:196},(_,i)=>coord(i%14,Math.floor(i/14))).filter(s=>cornerAt(s)===c))])));
// Exact geometry from the independent map lab: central 4Ã—4 hole and four
// disjoint 2Ã—2 islands, each with two symmetric relay pairs.
const crossHoles=Object.freeze(Object.values(cornerCells).flat());
const ringHoles=Object.freeze([...crossHoles,...Array.from({length:16},(_,i)=>coord(i%4+5,Math.floor(i/4)+5))]);
const archipelagoHoles=Object.freeze(crossHoles.filter(s=>{
 const [x,y]=xy(s);return !((x<2||x>=12)&&(y<2||y>=12));
}));
const relays=Object.freeze([['e3','b1'],['l5','n2'],['j12','m14'],['c10','a13'],['c5','a2'],['j3','m1'],['l10','n13'],['e12','b14']].map(Object.freeze));
const longRelays=Object.freeze([['e4','j10'],['k5','e10'],['j11','e5'],['d10','j5']].map(Object.freeze));
const islandRefuges=Object.freeze(relays.slice(0,4));
const strategicRelays=Object.freeze([...islandRefuges,...longRelays]);
const noPortals=Object.freeze([]),noClusters=Object.freeze({});
// Add the two diagonal shoulders to each original 3Ã—3 cluster, closing
// the d3â†”c4 hinge without touching either formation's first two rows.
const shoulders=[['d3','c4'],['l4','k3'],['k12','l11'],['c11','d12']];
const reinforced=Object.freeze(Object.fromEntries(CORNERS.map((c,i)=>[c,Object.freeze([...cornerCells[c],...shoulders[i]])])));
// Map data, not a rules variant of the 1v1 motor. Relays never extend normal
// movement or attack geometry; they produce a distinct consuming action.
export const FOUR_MAPS=Object.freeze({
 obstacles:Object.freeze({width:14,height:14,holes:Object.freeze([]),clusters:cornerCells,initialHp:2,portals:noPortals}),
 cross:Object.freeze({width:14,height:14,holes:crossHoles,clusters:noClusters,initialHp:0,portals:noPortals}),
 ring:Object.freeze({width:14,height:14,holes:ringHoles,clusters:noClusters,initialHp:0,portals:noPortals}),
 archipelago:Object.freeze({width:14,height:14,holes:archipelagoHoles,clusters:noClusters,initialHp:0,portals:relays}),
 fortified:Object.freeze({width:14,height:14,holes:Object.freeze([]),clusters:reinforced,initialHp:2,portals:noPortals}),
 expedition:Object.freeze({width:14,height:14,holes:crossHoles,clusters:noClusters,initialHp:0,portals:noPortals,spawn:'split-6'}),
 island_deployment:Object.freeze({width:14,height:14,holes:archipelagoHoles,clusters:noClusters,initialHp:0,portals:relays,spawn:'island-2'}),
 archipelago_links:Object.freeze({width:14,height:14,holes:archipelagoHoles,clusters:noClusters,initialHp:0,portals:strategicRelays,longPortals:longRelays})
});
// Distinct approved local map. Ordinary map list and network admission stay unchanged.
export const FOUR_LAB_TOPOLOGIES=Object.freeze([INSERTION_V2_ID]);
export const FOUR_LAB_MAPS=Object.freeze({[INSERTION_V2_ID]:Object.freeze({...FOUR_MAPS.island_deployment,clusters:INSERTION_V2_CLUSTERS,initialHp:2})});
const allFourMaps=Object.freeze({...FOUR_MAPS,...FOUR_LAB_MAPS});
export const fourMapDescriptor=topology=>Object.hasOwn(allFourMaps,topology)?allFourMaps[topology]:null;
const mapHoles=Object.fromEntries(Object.entries(allFourMaps).map(([id,map])=>[id,new Set(map.holes)]));
const mapClusters=Object.fromEntries(Object.entries(allFourMaps).map(([id,map])=>[id,new Map(Object.entries(map.clusters).flatMap(([cluster,cells])=>cells.map(s=>[s,cluster])))]));
const restrictedPortals=Object.fromEntries(Object.entries(allFourMaps).map(([id,map])=>[id,new Set((map.longPortals??[]).flat())]));
const mapPortals=Object.fromEntries(Object.entries(allFourMaps).map(([id,map])=>[id,new Map(map.portals.flatMap(([a,b])=>[[a,b],[b,a]]))]));
export function fourSquareAt(seat,u,v){
 if(!seatValid(seat)||!Number.isInteger(u)||!Number.isInteger(v))return null;
 let x=3+u,y=v;
 for(let i=0;i<FOUR_SEATS.indexOf(seat);i++)[x,y]=[13-y,x];
 return coord(x,y);
}
function localRank(seat,s){
 const [x,y]=xy(s);
 return seat==='s'?y+1:seat==='e'?14-x:seat==='n'?14-y:x+1;
}
function localFile(seat,s){const [x,y]=xy(s);return seat==='s'?x+1:seat==='e'?y+1:seat==='n'?14-x:14-y;}
const lokiLateral=(seat,s)=>validSquare(s)&&[4,11].includes(localFile(seat,s));
const isInvocation=p=>p?.token==='decoy'||p?.token==='shadow'||p?.token==='molt'||p?.token==='prism'||p?.token==='turret'||p?.token==='effigy'||mushroom(p)||p?.token==='mallet'||clone(p)||p?.token==='oversphere';
const isImmobileInvocation=p=>p?.token==='decoy'||p?.token==='molt'||p?.token==='prism'||p?.token==='turret'||p?.token==='effigy'||mushroom(p)||p?.token==='mallet'||p?.token==='oversphere';
function obstacleCluster(g,s){const c=mapClusters[g.topology]?.get(s);return c&&g.obstacles[c]>0?c:null;}
export function fourCell(g,s){
 if(!validSquare(s)||!allFourMaps[g.topology]||mapHoles[g.topology].has(s))return 'void';
 if(obstacleCluster(g,s))return 'obstacle';
 if(g.glassWalls?.some(w=>w.square===s))return 'glass';
 if(g.iceWalls?.some(w=>w.square===s))return 'iceWall';
 if(g.pillars?.some(w=>w.square===s))return 'pillar';
 if(g.follieSketches?.[s]?.kind==='anvil')return 'anvil';
 if(g.stoneWalls?.some(w=>w.square===s))return 'stone';
 return g.board[s]?(g.board[s].seat===null?'statue':'piece'):'empty';
}
const geometryTraversable=(g,s)=>['empty','piece','statue'].includes(fourCell(g,s));
const fireBlocks=(g,s,seat,p)=>!!g.fires?.[s]&&!['nezha','ember','temple'].includes(g.kits?.[seat])&&!(g.kits?.[seat]==='uriel'&&(g.fires[s].owner===seat||demon(p)));
const bastilleBlocks=(g,s,seat)=>tileAt(g,s)?.kind==='bastille'&&enemy(g,seat,tileAt(g,s).owner);
const mineStops=(g,s,seat)=>tileAt(g,s)?.kind==='mine'&&enemy(g,seat,tileAt(g,s).owner);
const traversable=(g,s,seat=g.turn,p)=>geometryTraversable(g,s)&&!fireBlocks(g,s,seat,p)&&!bastilleBlocks(g,s,seat);
const available=(g,s,seat=g.turn,p)=>fourCell(g,s)==='empty'&&!fireBlocks(g,s,seat,p)&&!bastilleBlocks(g,s,seat);
const noStop=(g,s,seat)=>balloonReserved(g,s)||!!g.noStops?.[s]&&enemy(g,seat,g.noStops[s].owner);
const alchemicalStops=(g,s,seat=g.turn)=>mineStops(g,s,seat)||!!g.alchemical?.[s]&&enemy(g,seat,g.alchemical[s].owner);
const stopLanding=(g,seat,path,p)=>path.find(s=>alchemicalStops(g,s,seat)||threadBarrage(g,s,p??{seat,type:'p'},KIT_CONTEXT)||webAt(g,s,p??{seat,type:'p'},KIT_CONTEXT))??path.at(-1);
// A dynamic obstacle/token/anchor must never share a terrain slot. Pawns may
// ignite their traversed cell and Fire Walker its occupied departure, but only
// their own existing flame can be refreshed. Map relays and live zipline
// endpoints are reservations until the actual owner-start expiration.
const rotationReserved=(g,s)=>mapPortals[g.topology].has(s)||g.ziplinePairs?.some(p=>g.active.includes(p.owner)&&(p.a===s||p.b===s));
const reservedTerrain=(g,s)=>balloonReserved(g,s)||!!g.follieSketches?.[s]||rotationReserved(g,s)||g.novaPortals?.some(p=>p.a===s||p.b===s)||g.novaOrbs&&Object.values(g.novaOrbs).some(o=>o.square===s);
const terrainSlotFree=(g,s,seat=null,refresh=false,floodRefresh=false)=>geometryTraversable(g,s)&&!reservedTerrain(g,s)&&!tileAt(g,s)&&(!g.floods?.[s]||floodRefresh&&g.floods[s].owner===seat)&&!g.alchemical?.[s]&&!g.reaps?.[s]&&!brotherTile(g,s)&&!g.noStops?.[s]&&!g.infested?.[s]&&!g.cages?.some(r=>r.cells.includes(s))&&!g.jade?.wells.some(r=>r.square===s)&&!g.koumei?.threads.some(r=>r.cells.includes(s))&&!g.oraxia?.webs.some(r=>r.square===s)&&!g.wisp?.reservoirs.some(r=>r.square===s)&&!g.ice?.[s]&&!g.blessedZones?.some(w=>w.square===s)&&(!g.fires?.[s]||refresh&&g.fires[s].owner===seat);
const canPlaceBlessed=(g,s,seat)=>geometryTraversable(g,s)&&!reservedTerrain(g,s)&&!tileAt(g,s)&&!g.floods?.[s]&&!g.alchemical?.[s]&&!g.reaps?.[s]&&!brotherTile(g,s)&&!g.noStops?.[s]&&!g.infested?.[s]&&!g.cages?.some(r=>r.cells.includes(s))&&!g.jade?.wells.some(r=>r.square===s)&&!g.koumei?.threads.some(r=>r.cells.includes(s))&&!g.oraxia?.webs.some(r=>r.square===s)&&!g.wisp?.reservoirs.some(r=>r.square===s)&&!g.blessedZones?.some(w=>w.square===s&&w.owner!==seat)&&!isInvocation(g.board[s])&&!(g.board[s]?.type==='k'&&enemy(g,seat,g.board[s].seat))&&(!g.fires?.[s]||enemy(g,seat,g.fires[s].owner))&&(!g.ice?.[s]||enemy(g,seat,g.ice[s].owner));
const canIgnite=(g,s,seat,refresh=false)=>!!g.fires&&terrainSlotFree(g,s,seat,refresh);
const canPlaceAlchemy=(g,s)=>!!g.alchemical&&terrainSlotFree(g,s);
const squares=Object.freeze(Array.from({length:196},(_,i)=>coord(i%14,Math.floor(i/14))));
const canPlaceUnoccupiedTerrain=(g,s)=>fourCell(g,s)==='empty'&&terrainSlotFree(g,s);
const canPlaceCage=(g,s)=>terrainSlotFree(g,s)&&!isInvocation(g.board[s])&&g.board[s]?.type!=='k';
const canPlaceGlass=canPlaceUnoccupiedTerrain,canPlaceDecoy=canPlaceUnoccupiedTerrain,canPlaceIce=canPlaceUnoccupiedTerrain,novaSlotFree=(g,s)=>terrainSlotFree(g,s),canFlood=(g,s,seat,refresh=false)=>terrainSlotFree(g,s,seat,false,refresh);
const canRevive=(g,s,seat,type)=>available(g,s,seat)&&(!tileAt(g,s)||['mine','photon'].includes(tileAt(g,s).kind))&&!noStop(g,s,seat)&&!mapPortals[g.topology].has(s)&&!g.ziplinePairs?.some(p=>g.active.includes(p.owner)&&(p.a===s||p.b===s))&&!Object.values(g.novaOrbs??{}).some(o=>o.square===s)&&!g.ice?.[s]&&!corrosionStops(g,{seat,type},s)&&cageAllows(g,{seat,type},null,s,KIT_CONTEXT,false);
// Dynamic zipline is a separate, non-blocking pair graph. Static portals
// never chain into or out of this graph, and geography cannot be skipped.
function ziplineRoute(g,from,to){
 if(!validSquare(from)||!validSquare(to)||from===to||!traversable(g,from)||!traversable(g,to))return false;
 const [x,y]=xy(from),[a,b]=xy(to),dx=a-x,dy=b-y,n=Math.max(Math.abs(dx),Math.abs(dy));
 if(dx&&dy||n>4)return false;
 for(let i=1;i<n;i++)if(!traversable(g,offset(from,Math.sign(dx)*i,Math.sign(dy)*i)))return false;
 return true;
}
const activeZipline=(g,p)=>g.active.includes(p.owner)&&p.expiresAt>g.turns[p.owner];
function canPlaceZipline(g,from,to){
 return !!g.ziplinePairs&&canPlaceUnoccupiedTerrain(g,from)&&canPlaceUnoccupiedTerrain(g,to)&&ziplineRoute(g,from,to);
}
function ziplineExit(g,seat,from,p){
 if(!g.ziplinePairs||p.type!=='p'||p.seat!==seat||blinded(g,p))return null;
 const pair=g.ziplinePairs.find(z=>z.owner===seat&&activeZipline(g,z)&&(z.a===from||z.b===from));
 const to=pair?(pair.a===from?pair.b:pair.a):null;
 return to&&available(g,to)&&ziplineRoute(g,from,to)&&pawnLanding(p,to)&&ownAdvanceLegal(g,p,from,to)?to:null;
}
function expireZiplines(g,events,seat=null){
 if(!g.ziplinePairs)return false;
 const before=g.ziplinePairs;g.ziplinePairs=before.filter(p=>g.active.includes(p.owner)&&(seat===null||p.owner!==seat||activeZipline(g,p)));
 for(const p of before)if(!g.ziplinePairs.includes(p))events.push({kind:'zipline-expired',seat:p.owner,from:p.a,to:p.b});
 return before.length!==g.ziplinePairs.length;
}

function nextSeat(s,active){for(let i=1;i<=4;i++){const c=FOUR_SEATS[(FOUR_SEATS.indexOf(s)+i)%4];if(active.includes(c))return c;}return null;}

const kit=(g,seat)=>g.kits?.[seat]??'classic';
const slippery=(g,s,seat)=>!!g.ice?.[s]&&kit(g,seat)!=='frost';
// Resolve one physical slide against the complete pre-slide board; a wall is never a landing.
function iceDestination(g,p,from,to,board,power=false,directionFrom=from,allowMallet=false){
 if(!slippery(g,to,p.seat)||merulina(p)||!clone(p)&&(!allowMallet||p.token!=='mallet')&&(p.type==='n'&&!golem(p)&&!demon(p)||isInvocation(p)))return to;
 const source=g.ice[to].owner,view={...g,board};
 if(petrified(view,p)||statusAt(g.statusBook,view,p.id,'forceImmune').length||fourKitRule(g,p.seat)?.hooks.blocksForce?.(view,p,source,KIT_CONTEXT))return to;
 const [x,y]=xy(directionFrom),[u,v]=xy(to),dest=offset(to,Math.sign(u-x),Math.sign(v-y));
 if(!dest||dest===to||!available(view,dest,p.seat,p)||noStop(view,dest,p.seat)||power&&!pawnLanding(p,dest)||!cageAllows(g,p,to,dest,KIT_CONTEXT,false))return to;
 return dest;
}
function springPlan(g,p,from,entry,a,n,power=false){
 if(!g.follieSketches?.[entry]||g.follieSketches[entry].kind!=='spring'||g.follieSketches[entry].owner!==p.seat||a.castle)return null;
 const victim=g.board[a.ep?.square??entry];if(victim&&(captureRebounds(g,p,victim)))return null;
 const [x,y]=xy(from),[u,v]=xy(entry),dx=Math.sign(u-x),dy=Math.sign(v-y);if(!dx&&!dy)return null;const board={...g.board};delete board[from];if(a.ep)delete board[a.ep.square];delete board[entry];let end=entry;
 if(p.type==='k'&&fourIsCheck({...g,board:{...board,[entry]:p}},p.seat))return null;
 for(let k=1;k<=n;k++){const t=offset(entry,dx*k,dy*k);if(!available({...g,board},t,p.seat)||!cageAllows(g,p,entry,t,KIT_CONTEXT,false)||power&&!pawnLanding(p,t))return null;end=t;if(p.type==='k'&&fourIsCheck({...g,board:{...board,[end]:p}},p.seat))return null;if(alchemicalStops(g,t,p.seat))break;}
 board[end]=p;const slide=iceDestination(g,p,from,end,board,power);if(slide!==end){delete board[end];board[slide]=p;}const land=novaDestination(g,p,slide,board);if(noStop(g,land,p.seat)||power&&!pawnLanding(p,land))return null;return {entry,end,slide,land};
}
const razorLeap=(g,p)=>razorActive(g,p)&&!novaSlowActive(g,p.seat)&&rangeFor(g.statusBook,g,p.id,2)>=2;
const razorJump=(g,p,from,to)=>razorActive(g,p)&&Math.abs((xy(from)[0]-xy(to)[0])*(xy(from)[1]-xy(to)[1]))===2;
function normalIceLanding(g,p,from,to,a){if(!g.ice||a.castle||!slippery(g,to,p.seat)||(p.type==='n'&&!clone(p)&&!golem(p)&&!demon(p))||razorJump(g,p,from,to)||captureRebounds(g,p,g.board[a.ep?.square??to]))return to;const board={...g.board};delete board[from];if(a.ep)delete board[a.ep.square];board[to]=p;return iceDestination(g,p,from,to,board,false,a.bendFrom??from);}
function novaPortalAt(g,s){return g.novaPortals?.find(p=>p.a===s||p.b===s);}
function novaDestination(g,p,to,board,allowMallet=false){const pair=novaPortalAt(g,to);if(!pair||isImmobileInvocation(p)&&!(allowMallet&&p.token==='mallet'))return to;const view={...g,board};if(petrified(view,p)||statusAt(g.statusBook,view,p.id,'forceImmune').length||fourKitRule(g,p.seat)?.hooks.blocksForce?.(view,p,pair.owner,KIT_CONTEXT))return to;const dest=pair.a===to?pair.b:pair.a;return available(view,dest,p.seat,p)&&!noStop(view,dest,p.seat)&&pawnLanding(p,dest)&&cageAllows(g,p,to,dest,KIT_CONTEXT,false)?dest:to;}
function normalLanding(g,p,from,to,a){
 const slide=normalIceLanding(g,p,from,to,a);
 if(a.castle||captureRebounds(g,p,g.board[a.ep?.square??to])||!novaPortalAt(g,slide))return {slide,land:slide};
 const board={...g.board};delete board[from];if(a.ep)delete board[a.ep.square];if(slide!==to)delete board[to];board[slide]=p;
 return {slide,land:novaDestination(g,p,slide,board)};
}
const pawnLanding=(p,s)=>p.type!=='p'||localRank(p.seat,s)>1&&localRank(p.seat,s)<11;
const cappedToOne=(g,p)=>!ampSpecialist(g,p)&&!dawnActive(g,p)&&!immolated(g,p)&&(statusAt(g.statusBook,g,p.id,'warcryCap').some(r=>r.value===1)||statusAt(g.statusBook,g,p.id,'chromaSlow').some(r=>r.value===1)||statusAt(g.statusBook,g,p.id,'aegisCap').length>0||!heavyImmune(g,p)&&statusAt(g.statusBook,g,p.id,'ophanimCap').length>0||statusAt(g.statusBook,g,p.id,'doomSlow').length>0||p.type==='n'&&!golem(p)&&xakuSlowActive(g,p.seat)||p.type==='p'&&statusAt(g.statusBook,g,p.id,'floodSlow').length>0);
const blocksImmobilization=(g,p,source)=>immolated(g,p)||!!fourKitRule(g,p.seat)?.hooks.blocksImmobilization?.(g,p,source,KIT_CONTEXT);
const demonRange=(g,p,base)=>{const rows=g.statusBook?.[p.id];return rows?rangeFor({...g.statusBook,[p.id]:rows.filter(r=>r.kind!=='rangeReduction')},g,p.id,base):base;};
const blinded=(g,p)=>petrified(g,p)&&immolated(g,p)||statusAt(g.statusBook,g,p.id,'aegisLock').length>0||fourStatusBlocksMovement(g,p,source=>blocksImmobilization(g,p,source))||!!g.statusBook?.[p.id]&&statusAt(g.statusBook,g,p.id,'immobile').some(row=>!blocksImmobilization(g,p,row.source));
const forceAllowed=(g,p)=>p.seat!==null&&p.type!=='k'&&!isInvocation(p)&&!petrified(g,p)&&(!g.statusBook?.[p.id]||!statusAt(g.statusBook,g,p.id,'forceImmune').length)&&!fourKitRule(g,p.seat)?.hooks.blocksForce?.(g,p,g.turn,KIT_CONTEXT);
const forceAllowedShadow=(g,p)=>p.token==='shadow'&&p.seat!==null&&p.type==='n'&&!petrified(g,p)&&!statusAt(g.statusBook,g,p.id,'forceImmune').length&&!fourKitRule(g,p.seat)?.hooks.blocksForce?.(g,p,g.turn,KIT_CONTEXT);
const brotherForceAllowed=(g,p)=>forceAllowed(g,p)||p?.token==='shadow'&&p.seat!==null&&!statusAt(g.statusBook,g,p.id,'forceImmune').length&&!statusAt(g.statusBook,g,p.id,'petrified').length&&!fourKitRule(g,p.seat)?.hooks.blocksForce?.(g,p,g.turn,KIT_CONTEXT);
const enchantForceAllowed=(g,p)=>forceAllowed(g,p)||p?.token==='shadow'&&p.seat!==null&&!statusAt(g.statusBook,g,p.id,'forceImmune').length&&!statusAt(g.statusBook,g,p.id,'petrified').length&&!fourKitRule(g,p.seat)?.hooks.blocksForce?.(g,p,g.turn,KIT_CONTEXT);
const rayRange=(g,p,square,baseLimit=13)=>{baseLimit=Math.min(baseLimit,seraph(p)||weaver(p)?4:merulina(p)?3:13);if(immolated(g,p)||heavyImmune(g,p)||dawnActive(g,p)||ampSpecialist(g,p))return baseLimit;const gloom=g.gloom&&square&&KING.some(([dx,dy])=>{const q=g.board[offset(square,dx,dy)];return q&&enemy(g,p.seat,q.seat)&&g.gloom[q.id];});const base=Math.max(1,baseLimit-(novaSlowActive(g,p.seat)?1:0)-(xakuSlowActive(g,p.seat)&&!['p','k'].includes(p.type)?1:0)),cap=['r','b','q'].includes(p.type)&&Object.entries(g.disarms?.[p.seat]??{}).some(([source,until])=>g.active.includes(source)&&until>g.turns[p.seat])?Math.min(base,2):base;return Math.min(gloom?2:13,g.statusBook?.[p.id]?rangeFor(g.statusBook,g,p.id,cap):cap);};
function pinnedPawn(g,from,p){
 if(p.type!=='p'||p.seat===null||!g.kits)return false;
 return !!g.statusBook?.[p.id]&&statusAt(g.statusBook,g,p.id,'noAdvance').length>0||g.active.some(c=>fourKitRule(g,c)?.hooks.blocksPawnAdvance?.(g,c,from,p,KIT_CONTEXT));
}
const ownAdvanceLegal=(g,p,from,to)=>p.type!=='p'||!pinnedPawn(g,from,p)||localRank(p.seat,to)<=localRank(p.seat,from);
const homeHalf=(g,p)=>{const s=Object.entries(g.board).find(([,unit])=>unit.id===p.id)?.[0];return !!s&&localRank(p.seat,s)<=7;};
const nightHalf=(g,p)=>{const s=Object.entries(g.board).find(([,unit])=>unit.id===p.id)?.[0];return !!s&&!equinoxDay(p.seat,s,KIT_CONTEXT);};
const hasProtection=(g,p,s)=>{
 const rows=g.statusBook?.[p.id]??[],stripped=stripStatusProtection(g.statusBook??{},p.id,{halfGuardActive:homeHalf(g,p),nightGuardActive:nightHalf(g,p)});
 return bellyGuard(g,p,s,KIT_CONTEXT)||adaptActive(g,p)||aegisGuard(g,p,s)||weaverGuard(g,p,s,KIT_CONTEXT)||!!lightGuard(g,p,s)||!!p.golemGuard||jadeGrace(g,p,s,KIT_CONTEXT)||vitalityAt(g,p,s)||!!prismGuard(g,p,s,KIT_CONTEXT)||rows.length>(stripped[p.id]?.length??0)||!!Object.keys(g.effects?.[p.id]?.parade??{}).length||kit(g,p.seat)==='loki'&&lokiLateral(p.seat,s)&&g.lokiStripped?.[p.id]!==s;
};
const captureAllowed=(g,p,victim,ordinary=false,from=null,to=null)=>{
 if(!victim)return true;
 if(petrifyGuard(g,victim))return false;
 if(inRift(g,p)!==inRift(g,victim))return false;
 // A prohibition on the attacker is not a protection of the victim.
 if(g.statusBook&&!furyActive(g,p)&&!immolated(g,p)&&!heavyImmune(g,p)&&!dawnActive(g,p)&&!ampSpecialist(g,p)&&!canCaptureByStatus(g.statusBook,g,p.id))return false;
 if(victim.token==='mallet'&&!victim.expired&&ampActive(g,victim.seat))return false;
 if(ordinary&&sonarBypass(g,p,victim))return true;
 if(!inRift(g,p)&&!inRift(g,victim)&&(g.jade&&jadeBypass(g,p,victim,from??Object.entries(g.board).find(([,q])=>q.id===p.id)?.[0],KIT_CONTEXT)||crystalBypass(g,victim)||radiationBypass(g,victim)))return !statusAt(g.statusBook,g,victim.id,'absoluteGuard').length&&!statusAt(g.statusBook,g,victim.id,'invulnerable').length&&!statusAt(g.statusBook,g,victim.id,'defyGuard').length;
 const dest=to??Object.entries(g.board).find(([,q])=>q.id===victim.id)?.[0],src=from??Object.entries(g.board).find(([,q])=>q.id===p.id)?.[0];
 if(ordinary&&!inRift(g,p)&&!inRift(g,victim)&&(givreBypass(g,p,victim)||ammoActive(g,p)||vorunaBypass(g,p,victim,dest,KIT_CONTEXT)))return !statusAt(g.statusBook,g,victim.id,'absoluteGuard').length&&!statusAt(g.statusBook,g,victim.id,'invulnerable').length&&!statusAt(g.statusBook,g,victim.id,'defyGuard').length;
 const geometric=!!g.statusBook?.[victim.id]&&validSquare(src)&&validSquare(dest)?Math.max(...xy(src).map((v,i)=>Math.abs(v-xy(dest)[i]))):0;
 const closeRange=geometric>0&&geometric<=2,distant=geometric>1;
 const inFront=!!g.statusBook?.[victim.id]&&statusAt(g.statusBook,g,victim.id,'frontGuard').length>0&&validSquare(src)&&validSquare(dest)&&localRank(victim.seat,src)>localRank(victim.seat,dest);
 return !adaptBlocks(g,p,victim)&&!progenyBlocks(g,p,victim)&&!(p.type==='p'&&lightGuard(g,victim,dest))&&!fourStatusBlocksCapture(g,p,victim)&&!fourKitBlocksCapture(g,weaver(victim)?src:from,p,dest,victim,KIT_CONTEXT)&&!guardBlocksCapture(g.statusBook,g,p,victim,{ordinary,homeHalf:target=>homeHalf(g,target),nightHalf:target=>nightHalf(g,target),closeRange,distant,longRange:geometric>2,inFront});
};
// Promotion choices and capture resolution must agree on whether a pawn
// actually arrives, including Sonar's classical-protection bypass.
const absorbsCapture=(g,p,victim)=>!!victim&&!sonarBypass(g,p,victim)&&(inRift(g,p)||inRift(g,victim)||!jadeBypass(g,p,victim,g.jade?Object.entries(g.board).find(([,q])=>q.id===p.id)?.[0]:null,KIT_CONTEXT)&&!givreBypass(g,p,victim)&&!crystalBypass(g,victim)&&!radiationBypass(g,victim)&&!ammoActive(g,p)&&!(kit(g,p.seat)==='voruna'&&p.type==='n'&&vorunaBypass(g,p,victim,Object.entries(g.board).find(([,q])=>q.id===victim.id)?.[0],KIT_CONTEXT)))&&(!!victim.golemGuard||statusAt(g.statusBook,g,victim.id,'absorb').length>0||statusAt(g.statusBook,g,victim.id,'halo').length>0);
function evadesCapture(g,p,victim){if(!victim||g.xakuUsed?.[victim.seat]!==false||victim.logical||isInvocation(victim)||!['n','b'].includes(victim.type)||!enemy(g,p.seat,victim.seat)||sonarBypass(g,p,victim))return false;const source=Object.keys(g.board).find(s=>g.board[s].id===victim.id),king=Object.keys(g.board).find(s=>g.board[s].seat===p.seat&&g.board[s].type==='k');return !!source&&!!king&&!attacks(g,source,victim,king);}
const merulinaRebound=victim=>merulina(victim);
const captureRebounds=(g,p,victim)=>!!victim&&!!effigySacrifice(g,p,victim,Object.keys(g.board).find(s=>g.board[s].id===victim.id),KIT_CONTEXT)||merulinaRebound(victim)||absorbsCapture(g,p,victim)||evadesCapture(g,p,victim);
export function fourPowerStatus(g,seat=g.turn){
 if(!g.active.includes(seat))return [];
 const frame=fourKitRule(g,seat)?.meta;
 return frame?frame.spells.map(sp=>{
  const slot=g.powerSlots[seat][sp.id],early=sp.id==='hakchum'&&narinEarly(g,seat)?9:sp.id==='sulfur'&&g.urielState?.[seat]?.sulfur>=3?9:Infinity;
  return {...sp,...(g.proteaState?.[seat]?{free:cadenceFree(g,seat,sp.id),cadenceCount:g.proteaState[seat].cadenceCount,cadenceReady:g.proteaState[seat].cadenceReady}:{}),...(g.templeState?.[seat]?{lizzie:g.templeState[seat].lizzie,sync:templeSync(g,seat)}:{}),...(sp.id==='fireball'&&g.emberState?.[seat]?{bonus:emberBonusReady(g,seat),bonusStock:g.emberState[seat].bonus,flames:g.emberState[seat].flames}:{}),...(g.narinIce&&own(g.narinIce,seat)?{ice:g.narinIce[seat]}:{}),...(g.urielState?.[seat]?{sulfur:g.urielState[seat].sulfur}:{}),remaining:slot.remaining,wait:sp.id==='summonshadow'&&g.souls?.[seat]>=4?0:Math.max(0,Math.min(slot.readyAt,early)-g.turns[seat]),unlockWait:sp.id==='summonshadow'&&g.souls?.[seat]>=4?0:Math.max(0,Math.min(slot.unlockAt,early)-g.turns[seat]),...(g.shards&&own(g.shards,seat)?{shards:g.shards[seat]}:{}),...(g.restraints&&own(g.restraints,seat)?{restraint:g.restraints[seat],...(sp.id==='serenestorm'?{restraintBlocked:g.restraints[seat]!==0}:{})}:{})};
 }):[];
}
// Range effects may ignore units but never jump an intact cluster, absent
// cells or a portal. A short terrain-only route preserves their local range.
function terrainRange(g,from,to,max,p){
 const [x,y]=xy(from),[a,b]=xy(to);
 if(Math.max(Math.abs(x-a),Math.abs(y-b))>max||!traversable(g,to,g.turn,p))return false;
 let frontier=[from];const visited=new Set(frontier);
 for(let i=0;i<max;i++){
  const next=[];
  for(const s of frontier)for(const [dx,dy] of KING){
   const t=offset(s,dx,dy);if(!traversable(g,t,g.turn,p)||visited.has(t))continue;
   if(t===to)return true;visited.add(t);next.push(t);
  }
  frontier=next;if(!frontier.length)return false;
 }
 return false;
}
// Batched terrain distance: exactly the same unit-agnostic King-step
// traversability as terrainRange, but visits each cell once per anchor.
function terrainReach(g,from,max){
 const reached=new Set([from]);let frontier=[from];
 for(let depth=0;depth<max&&frontier.length;depth++){
  const next=[];
  for(const s of frontier)for(const [dx,dy] of KING){
   const t=offset(s,dx,dy);if(!traversable(g,t)||reached.has(t))continue;
   reached.add(t);next.push(t);
  }
  frontier=next;
 }
 reached.delete(from);return reached;
}
// Helpers are native four-seat geometry and legality; no 8x8 adapter.
const cageStepAllowed=(g,p,from,to)=>cageAllows(g,p,from,to,KIT_CONTEXT,false);
const sarynTerrainFree=(g,s)=>terrainSlotFree(g,s);
const corrosionStops=(g,p,s)=>p?.type==='p'&&g.corrosion?.[s]&&enemy(g,p.seat,g.corrosion[s].owner)&&!blessedAt(g,p,s);
const attackedByOwnNonRoyal=(g,seat,target)=>Object.entries(g.board).some(([from,p])=>p.seat===seat&&p.type!=='k'&&!isInvocation(p)&&attacks(g,from,p,target));
const classicalQuiet=(g,seat,from)=>pseudo(g,seat,false,from).filter(a=>a.intent.kind==='move'&&!a.castle&&!a.ep&&!a.intent.promotion&&!g.board[a.intent.to]).map(a=>a.intent);
const bellyLanding=(g,p,s)=>!!s&&available(g,s,p.seat)&&!noStop(g,s,p.seat)&&pawnLanding(p,s)&&!corrosionStops(g,p,s)&&cageAllows(g,p,null,s,KIT_CONTEXT,false);
const nekrosLanding=(g,p,s)=>!!s&&available(g,s,p.seat)&&!noStop(g,s,p.seat)&&pawnLanding(p,s)&&!corrosionStops(g,p,s);
const nekrosForceAllowed=(g,p)=>!statusAt(g.statusBook,g,p.id,'petrified').length&&(forceAllowed(g,p)||p.token==='shadow'&&g.active.includes(p.seat)&&!statusAt(g.statusBook,g,p.id,'forceImmune').length&&!fourKitRule(g,p.seat)?.hooks.blocksForce?.(g,p,g.turn,KIT_CONTEXT));
const koumeiLanding=(g,p,s)=>!!s&&available(g,s,p.seat)&&!noStop(g,s,p.seat)&&pawnLanding(p,s)&&!corrosionStops(g,p,s);
// Only source-prohibited slots are skipped; webs, threads, Photon and alchemy
// remain actual landing slots. Their common endpoint reactions run without
// fictitious intermediate traversal, slide or portal chaining.
const zephyrRotationSlot=(g,s)=>geometryTraversable(g,s)&&!g.corrosion?.[s]&&!balloonReserved(g,s)&&!g.noStops?.[s]&&!g.fires?.[s]&&!g.cages?.some(r=>r.cells.includes(s))&&!['mine','bastille'].includes(tileAt(g,s)?.kind)&&(!g.board[s]||forceAllowed(g,g.board[s])&&!blinded(g,g.board[s])&&!statusAt(g.statusBook,g,g.board[s].id,'immobile').length&&!inRift(g,g.board[s]));
const KIT_CONTEXT=Object.freeze({zephyrRotationSlot,zephyrPathStops:(g,s,p)=>alchemicalStops(g,s,p.seat)||threadBarrage(g,s,p,KIT_CONTEXT)||webAt(g,s,p,KIT_CONTEXT),springPlan,shadowForceAllowed:forceAllowedShadow,balloonLanding:(g,p,t)=>available(g,t,p.seat,p)&&!noStop(g,t,p.seat)&&(p.seat===null||pawnLanding(p,t)&&!corrosionStops(g,p,t)),bellyLanding,nekrosLanding,nekrosForceAllowed,koumeiLanding,bastilleBlocks,attacks,inRift,attackedByOwnNonRoyal,classicalQuiet,offset,localRank,fourCell,available,traversable,terrainRange,terrainReach,enemy,ORTH,DIAG,KING,FORWARD,RIGHT,validSquare,blinded,blocksImmobilization,blocksNoCapture:(g,p)=>furyActive(g,p)||immolated(g,p)||heavyImmune(g,p)||dawnActive(g,p)||ampSpecialist(g,p),hasProtection,forceAllowed,forceAllowedShadow,pawnLanding,ownAdvanceLegal,captureAllowed,powerStatus:fourPowerStatus,squares,canPlaceZipline,canPlaceDecoy,canPlaceGlass,canPlaceBlessed,isInvocation,localFile,lokiLateral,canIgnite,geometryTraversable,attackedByHostile,alchemicalStops,stopLanding,canPlaceAlchemy,sarynTerrainFree,canPlaceIce,canRevive,novaSlotFree,isCheck:fourIsCheck,brotherForceAllowed,enchantForceAllowed,rotationReserved,canFlood,canPlaceCage,cageStepAllowed,knightRoute,noStop});
const pruneEffects=pruneFourEffects;

// A Knight ignores ordinary intervening pieces and temporary glass, but not solid map geography.
// At least one of its two L routes must be traversable before its destination.
function knightRoute(g,from,to){
 const [x,y]=xy(from),[a,b]=xy(to),dx=a-x,dy=b-y;
 if(Math.abs(dx*dy)!==2||Math.abs(dx)+Math.abs(dy)!==3)return false;
 const sx=Math.sign(dx),sy=Math.sign(dy),nx=Math.abs(dx),ny=Math.abs(dy);
 const path=(horizontalFirst)=>{
  let cx=x,cy=y;const route=[];
  const h=()=>{for(let i=0;i<nx;i++){cx+=sx;route.push(coord(cx,cy));}};
  const v=()=>{for(let i=0;i<ny;i++){cy+=sy;route.push(coord(cx,cy));}};
  if(horizontalFirst){h();v();}else{v();h();}
  return route.slice(0,-1).every(s=>geometryTraversable(g,s)||['glass','iceWall','pillar','stone','anvil'].includes(fourCell(g,s)));
 };
 return path(true)||path(false);
}
function pawnCaptureDirections(g,from,p){
 const [fx,fy]=FORWARD[p.seat],[rx,ry]=RIGHT[p.seat];
 const normal=[{offset:[fx+rx,fy+ry],forward:true},{offset:[fx-rx,fy-ry],forward:true}];
 const extra=fourKitRule(g,p.seat)?.hooks.pawnCaptureDirections?.(g,p.seat,p,from,KIT_CONTEXT)??[];
 return normal.concat(extra.map(offset=>({offset,forward:false})),ravenousPawn(g,p,from)?[{offset:FORWARD[p.seat],forward:true,straight:true}]:[]);
}
// Snapshot only the current victim's turn, including multiple hostile Ash sources.
// A same-seat bonus or noncurrent forfeit never resamples a begun turn.
function sampleAshThreats(g,events){
 if(!own(g,'ashSample'))return;
 const seat=g.turn,turn=g.turns[seat];if(g.ashSample?.seat===seat&&g.ashSample.turn===turn)return;
 g.ashSample={seat,turn};const ashSeats=g.active.filter(c=>kit(g,c)==='ash'&&enemy(g,seat,c));
 if(!ashSeats.length)return;
 const pieces=Object.entries(g.board);
 for(const [square,p] of pieces)if(p.seat===seat&&p.type!=='k'&&!isInvocation(p))for(const source of ashSeats){
  if(!pieces.some(([from,q])=>q.seat===source&&!isInvocation(q)&&ASH_CATEGORY[q.type]>=ASH_CATEGORY[p.type]&&attacks(g,from,q,square)))continue;
  g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source,kind:'ashThreat',clock:'victim-end',duration:1,value:true});
  events.push({kind:'effect',effect:'ashThreat',source,seat,pieceId:p.id});
 }
}
function resolveAshThreats(g,before,events,bonus=false){
 if(!own(g,'ashSample'))return;
 const previous=new Map(Object.entries(before).map(([square,p])=>[p.id,square]));
 for(const [square,p] of Object.entries(g.board))if(p.seat===g.turn){
  const marked=statusAt(g.statusBook,g,p.id,'ashThreat');if(!marked.length)continue;
  const moved=previous.get(p.id)!==square||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===p.id);
  if(!moved&&bonus)continue;
  g.statusBook=clearAshThreat(g.statusBook,p.id);
  if(moved||furyActive(g,p))continue;
  for(const row of marked){g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:row.source,kind:'noCapture',clock:'victim-end',duration:2,value:true});events.push({kind:'effect',effect:'noCapture',source:row.source,seat:p.seat,pieceId:p.id,reason:'ashThreat'});}
 }
}
function attackedByHostile(g,seat,target){return Object.entries(g.board).some(([from,p])=>enemy(g,seat,p.seat)&&attacks(g,from,p,target));}
function attacks(g,from,p,target){
 if(!traversable(g,target,p.seat,p)||p.seat===null||isImmobileInvocation(p)||clone(p)||from===target||!cageAllows(g,p,from,target,KIT_CONTEXT))return false;
 if(inRift(g,p)!==inRift(g,g.board[target]))return false;
 if(petrified(g,p)||!lanternAllows(g,p,from,target)||fourKitBlocksAttack(g,from,p,target,KIT_CONTEXT))return false;
 const [x,y]=xy(from),[a,b]=xy(target),dx=a-x,dy=b-y;
 if(p.type==='p'){
  return pawnCaptureDirections(g,from,p).some(({offset:[x,y],forward})=>dx===x&&dy===y&&(forward||pawnLanding(p,target)));
 }
 if(golem(p))return Math.max(Math.abs(dx),Math.abs(dy))===1;
 if(razorActive(g,p))return Math.max(Math.abs(dx),Math.abs(dy))===1||razorLeap(g,p)&&knightRoute(g,from,target);
 if(p.type==='n'&&!demon(p))return !cappedToOne(g,p)&&knightRoute(g,from,target);
 if(p.type==='k')return Math.max(Math.abs(dx),Math.abs(dy))===1;
 if(reflexActive(g,p)&&Math.abs(dx)+Math.abs(dy)===1)return true;
 const straight=!dx||!dy,diagonal=Math.abs(dx)===Math.abs(dy);
 if(!((sentient(p)||demon(p))&&(straight||diagonal)||p.type==='r'&&straight||weaver(p)&&diagonal&&Math.abs(dx)===1||p.type==='b'&&diagonal||p.type==='q'&&(straight||diagonal)))return false;
 const n=Math.max(Math.abs(dx),Math.abs(dy));if(n>(demon(p)?demonRange(g,p,diagonal?2:1):rayRange(g,p,from,sentient(p)?(straight?1:3):twin(p)?(diagonal?2:3):(brotherLimit(p,dx,dy)??13))))return false;
 const sx=Math.sign(dx),sy=Math.sign(dy);
 for(let i=1;i<n;i++){const t=coord(x+sx*i,y+sy*i);if(!traversable(g,t,p.seat,p)||g.board[t]&&inRift(g,g.board[t])===inRift(g,p)||alchemicalStops(g,t,p.seat)||threadBarrage(g,t,p,KIT_CONTEXT)||webAt(g,t,p,KIT_CONTEXT)||!cageAllows(g,p,from,t,KIT_CONTEXT))return false;}
 return true;
}
export function fourIsCheck(g,seat=g.turn){
 if(!g.active.includes(seat))return false;
 const king=Object.entries(g.board).find(([,p])=>p.seat===seat&&p.type==='k')?.[0];
 if(!king)return true; // An active missing sovereign is never a safe position.
 return Object.entries(g.board).some(([from,p])=>enemy(g,seat,p.seat)&&attacks(g,from,p,king));
}
export function fourOutcome(g){return g.result??null;}

function bonusCandidates(g,seat){
 if(seatSilenced(g,seat))return [];
 if(kit(g,seat)==='follie'&&g.follieBalloons?.some(e=>e.owner===seat)){const k=Object.keys(g.board).find(s=>g.board[s].seat===seat&&g.board[s].type==='k');if(k)return [{intent:{kind:'bonus',bonusId:'balloonPop',from:k,to:k},operation:'folliePop'}];}
 if(emberBonusReady(g,seat))return emberFireTargets(g,seat,KIT_CONTEXT).map(s=>({intent:{kind:'bonus',bonusId:'fireball',from:s,to:s},operation:'emberFireBonus'}));
 if(fourKitRule(g,seat)?.features.includes('nova-system'))return orbTargets(g,seat,KIT_CONTEXT).map(to=>({intent:{kind:'bonus',bonusId:'orbmove',from:g.novaOrbs[seat].square,to},operation:'orbmove'}));
 if(fourKitRule(g,seat)?.features.includes('wisp-system'))return Object.keys(g.board).flatMap(from=>{const to=recallTarget(g,seat,KIT_CONTEXT,from);return to?[{intent:{kind:'bonus',bonusId:'willoRecall',from,to},operation:'willoRecall'}]:[];});
 if(g.proteaState?.[seat])return Object.keys(g.board).flatMap(from=>{const to=anchorRecallTarget(g,seat,KIT_CONTEXT,from);return to?[{intent:{kind:'bonus',bonusId:'anchorRecall',from,to},operation:'proteaRecall'}]:[];});
 if(!fourKitRule(g,seat)?.features.includes('thorn-bonus'))return [];
 return Object.keys(g.board).flatMap(from=>thornStepTargets(g,seat,KIT_CONTEXT,from).map(to=>({intent:{kind:'bonus',bonusId:'thornstep',from,to},operation:'thornstep'})));
}
function webIntermediate(g,p,from,to){if(!g.oraxia||!from||!to||from===to)return null;const [x,y]=xy(from),[u,v]=xy(to),dx=u-x,dy=v-y,n=Math.max(Math.abs(dx),Math.abs(dy));if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return null;for(let i=1;i<n;i++){const t=offset(from,i*Math.sign(dx),i*Math.sign(dy));if(webAt(g,t,p,KIT_CONTEXT))return t;}return null;}
function linePath(from,to){if(!from||!to||from===to)return [];const [x,y]=xy(from),[u,v]=xy(to),dx=u-x,dy=v-y,n=Math.max(Math.abs(dx),Math.abs(dy));if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return [to];return Array.from({length:n},(_,i)=>offset(from,(i+1)*Math.sign(dx),(i+1)*Math.sign(dy)));}
function pseudo(g,seat,includePowers=true,sourceOnly){
 const result=[],add=(intent,extra={})=>result.push({intent,...extra}),over=redlineActive(g,seat);
 function move(from,to,p,extra={}){
  // Corrosion prohibits the attempted pawn landing, even when absorption would cancel displacement.
  if(corrosionStops(g,p,to)||!lanternAllows(g,p,from,to))return;
  const rank=p.type==='p'?localRank(seat,normalLanding(g,p,from,to,extra).land):0,mutation=rank===9&&kit(g,seat)==='nidus';
  const choices=!extra.zephyrLateral&&(rank>=11||mutation)&&!captureRebounds(g,p,g.board[extra.ep?.square??to])?(mutation?['n','p']:FOUR_PROMOTIONS):null;
  if(choices){
   for(const promotion of choices)add({kind:'move',from,to,promotion,...(extra.ep?{enPassant:extra.ep.pawnId}:{})},extra);
  }else add({kind:'move',from,to,...(extra.ep?{enPassant:extra.ep.pawnId}:{})},extra);
  if(kit(g,seat)==='follie'&&g.follieSketches?.[to]?.kind==='spring'&&g.follieSketches[to].owner===seat&&!extra.castle)for(const n of [1,2]){const spring=springPlan(g,p,from,to,extra,n);if(!spring||spring.land===to||corrosionStops(g,p,spring.land))continue;const dest=spring.land,meta={...extra,spring};if(p.type==='p'&&localRank(seat,dest)>=11){for(const promotion of FOUR_PROMOTIONS)add({kind:'move',from,to:dest,promotion,...(extra.ep?{enPassant:extra.ep.pawnId}:{})},meta);}else add({kind:'move',from,to:dest,...(extra.ep?{enPassant:extra.ep.pawnId}:{})},meta);}
 }
 function attackOrMove(from,to,p){
  const cell=fourCell(g,to);
  if(!lanternAllows(g,p,from,to)||!cageAllows(g,p,from,to,KIT_CONTEXT))return false;
  if(cell==='void'||cell==='glass'||cell==='iceWall'||cell==='pillar'||cell==='stone'||cell==='anvil'||fireBlocks(g,to,p.seat,p)||bastilleBlocks(g,to,p.seat))return false;
  if(cell==='obstacle'){add({kind:'breach',from,to});return false;}
  const target=g.board[to];
  if(!target||target.type!=='k'&&(target.seat===null||enemy(g,seat,target.seat))&&captureAllowed(g,p,target,true,from,to))move(from,to,p);
  return cell==='empty'&&!alchemicalStops(g,to,p.seat)&&!threadBarrage(g,to,p,KIT_CONTEXT)&&!webAt(g,to,p,KIT_CONTEXT);
 }
 for(const [from,p] of Object.entries(g.board)){
  if(sourceOnly!==undefined&&from!==sourceOnly||p.seat!==seat||!activeBrother(g,p)||isImmobileInvocation(p)||blinded(g,p))continue;
  if(kit(g,seat)==='zephyr'&&['p','n','b'].includes(p.type))for(const to of lateralTargets(g,seat,KIT_CONTEXT,from)){const extra={zephyrLateral:true};const land=normalLanding(g,p,from,to,extra).land;if(pawnLanding(p,land)&&!noStop(g,land,p.seat))move(from,to,p,extra);}
  if(clone(p)){const [dx,dy]=FORWARD[seat],to=offset(from,dx,dy);if(to&&available(g,to,seat)&&cageAllows(g,p,from,to,KIT_CONTEXT))move(from,to,p);continue;}
  const exit=isInvocation(p)?null:mapPortals[g.topology].get(from);
  if(exit&&p.type!=='k'&&!(p.type==='p'&&restrictedPortals[g.topology].has(from))&&available(g,exit,p.seat,p)
     &&(p.type!=='p'||localRank(seat,exit)<11)&&ownAdvanceLegal(g,p,from,exit))add({kind:'teleport',from,to:exit});
  if(p.type==='p'){
   const travel=ziplineExit(g,seat,from,p);if(travel)add({kind:'zipline',from,to:travel});
   const [fx,fy]=FORWARD[seat],forward=offset(from,fx,fy);
   const clear=available(g,forward),battery=ballisticActive(g,p)&&g.board[forward]?.seat===seat&&traversable(g,forward,seat);
   if(!pinnedPawn(g,from,p)&&(clear||battery)&&cageAllows(g,p,from,forward,KIT_CONTEXT)){
    if(clear)move(from,forward,p);
    const double=offset(from,fx*2,fy*2);
    const haste=hasteActive(g,p),home=!p.moved&&localRank(seat,from)===2;if((haste||home||novaSpeedActive(g,seat)||over)&&(!novaSlowActive(g,seat)||immolated(g,p))&&(!(haste||over)||pawnLanding(p,double))&&(!(novaSpeedActive(g,seat)||over)||rangeFor(g.statusBook,g,p.id,2)>=2)&&!cappedToOne(g,p)&&available(g,double)&&cageAllows(g,p,from,double,KIT_CONTEXT)&&!alchemicalStops(g,forward,seat)&&!threadBarrage(g,forward,p,KIT_CONTEXT)&&!webAt(g,forward,p,KIT_CONTEXT))move(from,double,p,home&&!haste&&!over&&clear?{double:true,passed:forward}:{});
   }
   for(const {offset:[dx,dy],forward:isForward,straight} of pawnCaptureDirections(g,from,p)){
    const target=offset(from,dx,dy),cell=fourCell(g,target);
    if(!cageAllows(g,p,from,target,KIT_CONTEXT)||fireBlocks(g,target,p.seat,p)||bastilleBlocks(g,target,p.seat)||!isForward&&(!target||!pawnLanding(p,target)))continue;
    if(cell==='obstacle'){if(isForward&&!straight&&lanternAllows(g,p,from,target))add({kind:'breach',from,to:target});}
    else if(cell==='piece'||cell==='statue'){
     const victim=g.board[target];
     if(victim.type!=='k'&&(victim.seat===null||enemy(g,seat,victim.seat))&&captureAllowed(g,p,victim,true,from,target))move(from,target,p);
    }else if(cell==='empty'&&isForward&&!straight)for(const ep of Object.values(g.ep)){
     const victim=g.board[ep.square];
     if(ep.passed===target&&enemy(g,seat,ep.owner)&&victim?.seat===ep.owner&&victim.type==='p'&&victim.id===ep.pawnId&&captureAllowed(g,p,victim,true,from,ep.square))move(from,target,p,{ep});
    }
   }
   continue;
  }
  if(golem(p)){for(const [dx,dy] of KING)attackOrMove(from,offset(from,dx,dy),p);continue;}
  if(razorActive(g,p)){for(const [dx,dy] of KING)attackOrMove(from,offset(from,dx,dy),p);if(razorLeap(g,p))for(const [dx,dy] of KNIGHT){const to=offset(from,dx,dy);if(to&&knightRoute(g,from,to))attackOrMove(from,to,p);}continue;}
  if(p.type==='n'&&!demon(p)){
   if(cappedToOne(g,p))continue;
   for(const [dx,dy] of KNIGHT){const to=offset(from,dx,dy);if(to&&knightRoute(g,from,to))attackOrMove(from,to,p);}
   continue;
  }
  if(p.type==='k'){
   for(const [dx,dy] of KING)attackOrMove(from,offset(from,dx,dy),p);
   if(kit(g,seat)!=='equinox'&&!p.moved&&from===fourSquareAt(seat,4,0)&&!fourIsCheck(g,seat)){
    for(const dir of [-1,1]){
     const rookFrom=fourSquareAt(seat,dir===-1?0:7,0),rook=g.board[rookFrom];
     if(rook?.seat!==seat||rook.type!=='r'||weaver(rook)||rook.moved||blinded(g,rook))continue;
     const between=dir===-1?[1,2,3]:[5,6];
     if(!between.every(u=>available(g,fourSquareAt(seat,u,0))&&!alchemicalStops(g,fourSquareAt(seat,u,0),seat)&&!threadBarrage(g,fourSquareAt(seat,u,0),rook,KIT_CONTEXT)&&!webAt(g,fourSquareAt(seat,u,0),rook,KIT_CONTEXT)&&cageAllows(g,p,from,fourSquareAt(seat,u,0),KIT_CONTEXT)&&cageAllows(g,rook,rookFrom,fourSquareAt(seat,u,0),KIT_CONTEXT)))continue;
     const mid=fourSquareAt(seat,4+dir,0);if(novaPortalAt(g,mid)||novaPortalAt(g,fourSquareAt(seat,4+2*dir,0))||slippery(g,mid,seat)||slippery(g,fourSquareAt(seat,4+2*dir,0),seat))continue;const pathBoard={...g.board,[mid]:{...p,moved:true}};delete pathBoard[from];
     if(fourIsCheck({...g,board:pathBoard},seat))continue;
     move(from,fourSquareAt(seat,4+2*dir,0),p,{castle:{rookFrom,rookTo:mid}});
    }
   }
   continue;
  }
  if(reflexActive(g,p))for(const [dx,dy] of ORTH){const to=offset(from,dx,dy),q=g.board[to];if(q&&q.type!=='k'&&enemy(g,seat,q.seat))attackOrMove(from,to,p);}
  if(kit(g,seat)==='cyte09')for(const to of markedCaptures(g,seat,KIT_CONTEXT,from,p,rayRange(g,p,from)))if(!linePath(from,to).slice(0,-1).some(t=>threadBarrage(g,t,p,KIT_CONTEXT))&&!webIntermediate(g,p,from,to))move(from,to,p);
  for(const [dx,dy] of sentient(p)||demon(p)?KING:p.type==='b'?DIAG:p.type==='r'&&!weaver(p)?ORTH:KING){
   let crossedPawn=false;
   const limit=demon(p)?demonRange(g,p,dx&&dy?2:1):weaver(p)&&dx&&dy?1:rayRange(g,p,from,sentient(p)?(dx&&dy?3:1):twin(p)?(dx&&dy?2:3):(brotherLimit(p,dx,dy)??13));
   for(let n=1;n<=limit+(weaver(p)&&dx&&dy?0:hasteActive(g,p)?1:0);n++){
    const to=offset(from,dx*n,dy*n),target=g.board[to];
    if(!cageAllows(g,p,from,to,KIT_CONTEXT)||n>limit&&fourCell(g,to)!=='empty')break;
    if(fireBlocks(g,to,seat,p)||bastilleBlocks(g,to,seat))break;
    if(target&&inRift(g,target)!==inRift(g,p)){if(alchemicalStops(g,to,seat)||threadBarrage(g,to,p,KIT_CONTEXT)||webAt(g,to,p,KIT_CONTEXT))break;continue;}
    if(!crossedPawn&&kit(g,seat)==='revenant'&&target&&enemy(g,seat,target.seat)&&markedThrall(g,seat,target)){attackOrMove(from,to,p);if(alchemicalStops(g,to,seat)||threadBarrage(g,to,p,KIT_CONTEXT)||webAt(g,to,p,KIT_CONTEXT))break;crossedPawn=true;continue;}
    if(!crossedPawn&&(ballisticActive(g,p)&&target?.seat===seat&&traversable(g,to,seat)||fourKitRule(g,seat)?.hooks.canRayPass?.(g,seat,p,target,KIT_CONTEXT))){if(alchemicalStops(g,to,seat)||threadBarrage(g,to,p,KIT_CONTEXT)||webAt(g,to,p,KIT_CONTEXT))break;crossedPawn=true;continue;}
    if(crossedPawn&&!available(g,to))break; // Surcharge cannot capture or breach through a pawn.
    if(!attackOrMove(from,to,p))break;
   }
  }
  if(over&&p.type==='r'){
   const [fx,fy]=FORWARD[seat],[rx,ry]=RIGHT[seat],dirs=[[fx,fy],[-fx,-fy],[rx,ry],[-rx,-ry]],diags=[[fx+rx,fy+ry],[fx-rx,fy-ry],[-fx+rx,-fy+ry],[-fx-rx,-fy-ry]];
   for(const [dx,dy] of dirs)for(let n=1;n<=rayRange(g,p,from);n++){const bend=offset(from,dx*n,dy*n);if(!traversable(g,bend,seat)||!cageAllows(g,p,from,bend,KIT_CONTEXT,false)||alchemicalStops(g,bend,seat)||threadBarrage(g,bend,p,KIT_CONTEXT)||webAt(g,bend,p,KIT_CONTEXT))break;const q=g.board[bend];if(q){if(inRift(g,q)!==inRift(g,p))continue;break;}for(const [a,b] of diags){const dest=offset(bend,a,b);if(dest&&dest!==from&&available(g,dest,seat)&&cageAllows(g,p,from,dest,KIT_CONTEXT,false))move(from,dest,p,{bendFrom:bend});}}
  }
 }
 if(g.follieSketches&&kit(g,seat)==='follie')result.sort((a,b)=>Number(!!a.spring)-Number(!!b.spring));
 return includePowers?result.concat(fourKitCandidates(g,seat,KIT_CONTEXT),bonusCandidates(g,seat)):result;
}
function simulate(g,a){
 const {intent}=a;let board={...g.board};const obstacles={...g.obstacles},ep={...g.ep},events=[];let ownForced=null;
 let grendel=g.grendel?structuredClone(g.grendel):null;const restoredStill={};let stillStock=g.stillTurns?{...g.stillTurns}:null,riposteSource=null;
 let jade=g.jade?structuredClone(g.jade):null;
 const mesaState=g.mesaState?structuredClone(g.mesaState):null;
 const merulinaDissipated=g.merulinaDissipated?{...g.merulinaDissipated}:null;
 let brotherState=g.brotherState?structuredClone(g.brotherState):null;
 const vaubanTiles=g.vaubanTiles?structuredClone(g.vaubanTiles):null;
 let koumei=g.koumei?structuredClone(g.koumei):null,oraxia=g.oraxia?structuredClone(g.oraxia):null;let wisp=g.wisp?structuredClone(g.wisp):null;const cages=g.cages?structuredClone(g.cages):null,venariState=g.venariState?structuredClone(g.venariState):null;
 const bryskoState=g.bryskoState?structuredClone(g.bryskoState):null;
 const p=board[intent.from];let effects=g.effects?structuredClone(g.effects):null,slots=g.powerSlots?structuredClone(g.powerSlots):null;
 const shards=g.shards?{...g.shards}:null;let prismStripped=g.prismStripped?{...g.prismStripped}:null;
 let rifts=g.rifts?structuredClone(g.rifts):null;
 let titaniaState=g.titaniaState?structuredClone(g.titaniaState):null;
 let floods=g.floods?{...g.floods}:null,tidalLandingRequirement=null;
 let novaPortals=g.novaPortals?structuredClone(g.novaPortals):null,novaOrbs=g.novaOrbs?structuredClone(g.novaOrbs):null,novaSlow=g.novaSlow?structuredClone(g.novaSlow):null,novaSpeed=g.novaSpeed?{...g.novaSpeed}:null;
 let urielState=g.urielState?structuredClone(g.urielState):null;let infernalisId=null;
 let follieSketches=g.follieSketches?structuredClone(g.follieSketches):null,follieBalloons=g.follieBalloons?structuredClone(g.follieBalloons):null,perspectiveId=null;
 let templeState=g.templeState?structuredClone(g.templeState):null;
 let infested=g.infested?{...g.infested}:null;
 let ice=g.ice?{...g.ice}:null,iceWalls=g.iceWalls?structuredClone(g.iceWalls):null,smiteId=null;const pendingIceImmobilizations=[];
 let spores=g.spores?{...g.spores}:null,corrosion=g.corrosion?{...g.corrosion}:null;const incomingSpores=new Set();
 let xakuUsed=g.xakuUsed?{...g.xakuUsed}:null;
 let stoneWalls=g.stoneWalls?structuredClone(g.stoneWalls):null,landslideArrival=null,golemEarned=false;
 let cursePairs=g.cursePairs?structuredClone(g.cursePairs):null;
 let calibanState=g.calibanState?structuredClone(g.calibanState):null,razorArrival=null;
 let narinIce=g.narinIce?{...g.narinIce}:null,narinArrival=null;
 let nokkoState=g.nokkoState?structuredClone(g.nokkoState):null;const decompositionRestored=nokkoState?new Set():null;
 let mesmerCapture=null,savedTwin=null,wukongUsed=g.wukongUsed?{...g.wukongUsed}:null,malletCapture=null,resonatorVictim=null,resonatorLanding=null;const renewalMoves=[],afterJadeWell=[];
 const pillars=g.pillars?structuredClone(g.pillars):null;
 let ampZones=g.ampZones?structuredClone(g.ampZones):null;
 let progress=false,alchemical=g.alchemical?{...g.alchemical}:null,fires=g.fires?{...g.fires}:null,statusBook=g.statusBook?structuredClone(g.statusBook):null,ziplinePairs=g.ziplinePairs?structuredClone(g.ziplinePairs):null,disarms=g.disarms?structuredClone(g.disarms):null,lokiStripped=g.lokiStripped?{...g.lokiStripped}:null,glassWalls=g.glassWalls?structuredClone(g.glassWalls):null,restraints=g.restraints?{...g.restraints}:null,blessedZones=g.blessedZones?structuredClone(g.blessedZones):null,souls=g.souls?{...g.souls}:null,reaps=g.reaps?{...g.reaps}:null,gloom=g.gloom?{...g.gloom}:null,frontierShield=g.frontierShield?{...g.frontierShield}:null,emberState=g.emberState?structuredClone(g.emberState):null,graves=g.graves?structuredClone(g.graves):null,danteState=g.danteState?structuredClone(g.danteState):null,proteaState=g.proteaState?structuredClone(g.proteaState):null,noStops=g.noStops?{...g.noStops}:null;
 const stockView=()=>({...g,board,effects,statusBook,spores,gloom,lokiStripped,prismStripped,stillTurns:stillStock,wisp,proteaState,rifts,titaniaState,grendel,brotherState,jade,oraxia,koumei,calibanState,follieSketches,follieBalloons,noStops});
 const updateStock=v=>{board=v.board;effects=v.effects;statusBook=v.statusBook;spores=v.spores;gloom=v.gloom;lokiStripped=v.lokiStripped;prismStripped=v.prismStripped;wisp=v.wisp;proteaState=v.proteaState;follieBalloons=v.follieBalloons;stillStock=v.stillTurns;rifts=v.rifts;titaniaState=v.titaniaState;grendel=v.grendel;brotherState=v.brotherState;jade=v.jade;oraxia=v.oraxia;koumei=v.koumei;calibanState=v.calibanState;};
 const inkAround=(s,owner,immobile)=>{if(!g.active.includes(owner))return;for(const [dx,dy] of ORTH){const q=board[offset(s,dx,dy)];if(q&&q.type!=='k'&&enemy(g,owner,q.seat)){grantStatus(q,owner,'follieInk','source-start',2);grantStatus(q,owner,immobile?'immobile':'noCapture','victim-end',1);}}};
 const ignite=(square,seat,duration=1)=>{fires[square]={owner:seat,expiresAt:g.turns[seat]+duration};events.push({kind:'fire-placed',seat,square});};
 const spendRestraint=(seat,n)=>{if(restraints&&own(restraints,seat)){const old=restraints[seat];restraints[seat]=Math.max(0,old-n);if(restraints[seat]!==old)events.push({kind:'resource',resource:'restraint',seat,before:old,after:restraints[seat]});}};
 const narinMeter=(seat,value)=>{const before=narinIce[seat];narinIce[seat]=Math.min(4,Math.max(0,value));if(before!==narinIce[seat])events.push({kind:'resource',resource:'narinIce',seat,before,after:narinIce[seat]});};
 const clearEp=id=>{for(const [c,record] of Object.entries(ep))if(record.pawnId===id)delete ep[c];};
 const grantStatus=(target,source,kind,clock,duration,value=true,immediate=false)=>{
  if((ice||novaPortals)&&!immediate&&intent.kind==='spell'&&kind==='immobile'){pendingIceImmobilizations.push([target,source,kind,clock,duration,value]);return;}
  if(kind==='immobile'&&!immolated(g,target)&&blocksImmobilization({...g,board,...(koumei||grendel?{statusBook}: {})},target,source)||kind==='noCapture'&&furyActive({...g,board,...(koumei||grendel?{statusBook}: {})},target))return;
  statusBook=putStatus(statusBook,{...g,board},{pieceId:target.id,source,kind,clock,duration,value});
  events.push({kind:'effect',effect:kind,pieceId:target.id,seat:target.seat,source});
 };
 const infect=(target,source)=>{if(!spores||!target||target.type==='k'||isInvocation(target)||!enemy(g,source,target.seat))return;const old=spores[target.id]?.owner===source?spores[target.id].count:0,count=Math.min(2,old+1);spores[target.id]={owner:source,count};incomingSpores.add(target.id);if(old<2&&count===2)grantStatus(target,source,'noCapture','victim-end',target.seat===g.turn?2:1);events.push({kind:'spore',seat:target.seat,source,pieceId:target.id,count});};
 const purgeProtection=(target,square,source)=>{
  if(target.golemGuard&&board[square]?.id===target.id)board[square]={...board[square],golemGuard:false};
  const light=lightGuard({...g,brotherState},target,square);if(light)brotherState.stripped[target.id]=lightKey(light);
  if(adaptActive({...g,calibanState},target))calibanState[target.seat].stripped.push(target.id);
  const legacy=effects[target.id];if(legacy?.parade){delete legacy.parade;if(!Object.keys(legacy).length)delete effects[target.id];}
  statusBook=stripStatusProtection(statusBook,target.id,{halfGuardActive:homeHalf({...g,board},target),nightGuardActive:nightHalf({...g,board},target)});
  if(jade&&jadeGrace({...g,board,jade},target,square,KIT_CONTEXT))jade.stripped[target.id]=square;
  if(oraxia&&weaverGuard({...g,oraxia},target,square,KIT_CONTEXT))oraxia.stripped[target.id]=square;
  if(koumei&&aegisGuard({...g,koumei},target,square))koumei.stripped[target.id]=square;
  if(grendel&&bellyGuard({...g,grendel,board},target,square,KIT_CONTEXT))grendel.stripped[target.id]=stockSignature({...g,grendel},target.seat);
  if(wisp&&vitalityAt({...g,wisp},target,square))wisp.stripped[target.id]=square;
  const prism=prismGuard({...g,prismStripped},target,square,KIT_CONTEXT);if(prism&&prismStripped)prismStripped[target.id]=prism;
  if(lokiStripped&&kit(g,target.seat)==='loki'&&lokiLateral(target.seat,square))lokiStripped[target.id]=square;
  events.push({kind:'effect',effect:'stripProtection',pieceId:target.id,seat:target.seat,source});
 };
 const placeWebs=(cells,owner,duration)=>{for(const square of [...cells].sort((a,b)=>localFile(owner,a)-localFile(owner,b)||localRank(owner,a)-localRank(owner,b))){oraxia.webs.push({owner,square,expiresAt:g.turns[owner]+duration});events.push({kind:'web-placed',seat:owner,square});}while(oraxia.webs.filter(w=>w.owner===owner).length>2){const old=oraxia.webs.find(w=>w.owner===owner);oraxia.webs=oraxia.webs.filter(w=>w!==old);events.push({kind:'web-removed',seat:owner,square:old.square,reason:'cap'});}};
 const placeFlood=(cells,seat,duration,cap=Infinity)=>{for(const square of cells){floods[square]={owner:seat,expiresAt:g.turns[seat]+duration,placedAt:g.turns[seat]};events.push({kind:'flood-placed',seat,square});}const owned=Object.entries(floods).filter(([,r])=>r.owner===seat);const excess=Math.max(0,owned.length-cap);const old=owned.filter(([s])=>!cells.includes(s)).sort(([a,x],[b,y])=>x.placedAt-y.placedAt||localFile(seat,a)-localFile(seat,b)||localRank(seat,a)-localRank(seat,b));for(const [s] of old.slice(0,excess)){delete floods[s];events.push({kind:'flood-removed',seat,square:s,reason:'cap'});}};
 const syncTemple=(seat,id)=>{const data=templeState[seat],slot=slots[seat][id],before=data.lizzie;slot.readyAt=Math.max(slot.unlockAt,g.turns[seat]+1,slot.readyAt-1);data.lizzie=Math.min(3,before+1);if(data.lizzie>=3){const solo=slots[seat].templeSolo;solo.unlockAt=Math.min(solo.unlockAt,9);solo.readyAt=Math.min(solo.readyAt,9);}events.push({kind:'temple-sync',seat,spellId:id,before,after:data.lizzie});};
 const purgeRipper=(target,seat)=>{const legacy=effects[target.id];if(legacy?.blind){delete legacy.blind;if(!Object.keys(legacy).length)delete effects[target.id];}statusBook=purgeTempleMalus(statusBook,target.id);if(rifts?.[target.id]){delete rifts[target.id];events.push({kind:'rift-exit',seat,pieceId:target.id,reason:'ripper'});}if(spores)delete spores[target.id];if(gloom)delete gloom[target.id];events.push({kind:'effect',effect:'ripper-cleanse',seat,pieceId:target.id});};
 const forcedStep=(src,dest,source,spellId)=>{
  const target=board[src];delete board[src];board[dest]={...target,moved:true};clearEp(target.id);
  events.push({kind:'move',seat:source,from:src,to:dest,pieceSeat:target.seat,spellId});
 };
 const dropCurseFor=(id,reason)=>{if(!cursePairs)return false;let changed=false;for(const [source,pair] of Object.entries(cursePairs))if(pair.ids.includes(id)){delete cursePairs[source];changed=true;events.push({kind:'curse-ended',seat:source,pieceId:id,reason});}return changed;};
 const renewal=(p,s)=>{
  if(kit(g,p.seat)!=='oberon'||!blessedAt(g,p,s))return;
  if(rifts?.[p.id]){delete rifts[p.id];events.push({kind:'rift-exit',seat:p.seat,pieceId:p.id,reason:'renewal'});}
  const hadCurse=dropCurseFor(p.id,'renewal');
  const legacy=effects[p.id],rows=statusBook?.[p.id]?.length??0,hadBlind=!!legacy?.blind,hadSpores=!!spores?.[p.id];
  if(hadBlind){delete legacy.blind;if(!Object.keys(legacy).length)delete effects[p.id];}
  statusBook=purgeRenewal(statusBook,p.id);if(hadSpores)delete spores[p.id];
  if(hadCurse||hadBlind||hadSpores||rows>(statusBook[p.id]?.length??0))events.push({kind:'effect',effect:'renewal',pieceId:p.id,seat:p.seat,square:s});
 };
 const rhinoCapture=(target,victim,spellId)=>{
  if(!spellId&&kit(g,p.seat)==='rhino'&&p.type==='r'&&enemy(g,p.seat,victim.seat))for(const [dx,dy] of ORTH){
   const q=board[offset(target,dx,dy)];
   if(q?.type==='p'&&enemy(g,p.seat,q.seat))grantStatus(q,p.seat,'immobile','victim-end',1);
  }
 };
 // The physical shot may spend Ammo and create corrosion even if its victim is restored; rewards remain below the restoration branch.
 const shotAmmo=(target,victim,spellId)=>{
  if(!spellId&&ammoActive(g,p)){
   statusBook=consumeAmmo(statusBook,p.id);events.push({kind:'effect',effect:'ammoConsumed',pieceId:p.id,seat:p.seat});
   if((!isInvocation(victim)||victim.token==='mallet')&&enemy(g,p.seat,victim.seat))for(const [dx,dy] of ORTH){const q=board[offset(target,dx,dy)];if(q?.type==='p'&&!isInvocation(q)&&enemy(g,p.seat,q.seat))grantStatus(q,p.seat,'immobile','victim-end',1);}
  }
 };
 const sarynCapture=(land,victim,spellId)=>{
  if(corrosion&&!spellId&&kit(g,p.seat)==='saryn'&&enemy(g,p.seat,victim.seat)&&!blessedZones?.some(w=>w.square===land&&enemy(g,p.seat,w.owner))){corrosion[land]={owner:p.seat,expiresAt:g.turns[p.seat]+2};events.push({kind:'corrosion-placed',seat:p.seat,square:land});}
 };
 const excalParade=(victim,land,spellId)=>{
  const react=()=>fourKitRule(g,p.seat).hooks.onCapture({g,p,victim,effects,events,enemy});
  if(!spellId&&jade?.wells.some(w=>w.square===land&&enemy(g,w.owner,p.seat)))afterJadeWell.push(react);else react();
 };
 const capture=(target,victim,spellId,land=target,savedAt=null)=>{
  if(!spellId&&golem(p)&&!p.golemUsed&&!isInvocation(victim)&&enemy(g,p.seat,victim.seat)){golemEarned=true;events.push({kind:'golem-guard',seat:p.seat,pieceId:p.id});}
  // Restore before publishing any capture reward, grave or loss hook.
  if(!spellId&&nokkoState?.[victim.seat]&&!nokkoState[victim.seat].decompositionUsed&&!isInvocation(victim)&&['p','n','b','r'].includes(victim.type)&&enemy(g,p.seat,victim.seat)){
   const tile=localOrder(KIT_CONTEXT,victim.seat,target,mushrooms(g,victim.seat).map(([s])=>s))[0];
   if(tile&&tile!==land&&pawnLanding(victim,tile)&&traversable(g,tile,victim.seat)&&!noStop(g,tile,victim.seat)){
    const trialBoard={...board};delete trialBoard[target];delete trialBoard[intent.from];trialBoard[land]={...p,type:intent.promotion??p.type,moved:true};
    const trial={...g,board:trialBoard,statusBook,effects,nokkoState};const safe=g.active.filter(c=>enemy(g,victim.seat,c)&&!fourIsCheck(trial,c));
    trialBoard[tile]={...victim,moved:true};
    if(!safe.some(c=>fourIsCheck(trial,c))&&!fourIsCheck(trial,p.seat)&&!(g.mode==='teams'&&!fourIsCheck(g,partner(p.seat))&&fourIsCheck(trial,partner(p.seat)))){
     const token=board[tile];delete board[target];board[tile]={...victim,moved:true};if(effects)delete effects[token.id];if(statusBook)delete statusBook[token.id];clearEp(victim.id);progress=true;nokkoState[victim.seat].decompositionUsed=true;decompositionRestored.add(victim.id);shotAmmo(target,victim,spellId);sarynCapture(land,victim,spellId);
     events.push({kind:'decomposition',seat:victim.seat,pieceId:victim.id,from:target,to:tile,tokenId:token.id});return;
    }
   }
  }
  if(grendel&&p.type!=='k'&&p.token!=='shadow'&&!['golem','venari','shadow'].includes(victim.logical)&&!venari(victim)&&!isInvocation(victim)&&enemy(g,p.seat,victim.seat)&&statusAt(g.statusBook,g,victim.id,'bellyRiposte').some(x=>x.source===victim.seat))riposteSource=victim.seat;
  delete board[target];progress=true;clearEp(victim.id);
  if(!savedAt){if(effects)delete effects[victim.id];if(statusBook)delete statusBook[victim.id];if(spores)delete spores[victim.id];}
  shotAmmo(target,victim,spellId);
  if(savedAt){savedTwin={square:savedAt,piece:victim};wukongUsed[victim.seat]=true;events.push({kind:'capture-saved',seat:p.seat,square:target,returnSquare:savedAt,piece:{...victim}});sarynCapture(land,victim,spellId);if(kit(g,p.seat)==='excalibur')excalParade(victim,land,spellId);rhinoCapture(land,victim,spellId);return;}
  if(golem(victim)){events.push({kind:'golem-captured',seat:p.seat,square:target,piece:{...victim},...(spellId?{spellId}:{})});return;}
  if(bryskoState){const d=bryskoState.seats[victim.seat];if(d&&laika(victim)&&!d.used){d.used=true;d.pending=g.turns[victim.seat]+2;d.id=victim.id;events.push({kind:'laika-pending',seat:victim.seat,pieceId:victim.id});}if(d&&!spellId&&!isInvocation(victim)&&!venari(victim)&&!isInvocation(p)&&victim.type!=='p'&&enemy(g,p.seat,victim.seat)&&laikaSquare(g,victim.seat)){const slot=slots[victim.seat].takedown;slot.readyAt=Math.max(slot.unlockAt,g.turns[victim.seat]);events.push({kind:'takedown-reset',seat:victim.seat});}if(!spellId){for(const link of bryskoState.links.filter(r=>r.owner===p.seat&&linkEndpointActive(r,victim.id,g.turns[p.seat]))){const mate=Object.entries(board).find(([,u])=>u.id===(link.a===victim.id?link.b:link.a));if(mate){purgeProtection(mate[1],mate[0],p.seat);grantStatus(mate[1],p.seat,'immobile','victim-end',1);events.push({kind:'laika-link-triggered',seat:p.seat,pieceId:mate[1].id});}}}}
  if(venari(victim)){
   const value=venariState?.[victim.seat];if(value&&!value.used){value.used=true;value.pending=g.turns[victim.seat]+3;}
   events.push({kind:'venari-captured',seat:p.seat,square:target,piece:{...victim},...(spellId?{spellId}:{})});
   // Duel excludes Venari from material/reward credit, but Parade, Rhino and Saryn tactical capture reactions explicitly still apply.
   if(!isInvocation(p)){if(kit(g,p.seat)==='excalibur')excalParade(victim,land,spellId);rhinoCapture(land,victim,spellId);sarynCapture(land,victim,spellId);}return;
  }
  if(nekrosShadow(victim)){
   events.push({kind:'nekros-shadow-captured',seat:p.seat,square:target,piece:{...victim},...(spellId?{spellId}:{})});
   if(!isInvocation(p)){if(kit(g,p.seat)==='excalibur')fourKitRule(g,p.seat).hooks.onCapture({g,p,victim,effects,events,enemy});rhinoCapture(land,victim,spellId);sarynCapture(land,victim,spellId);}return;
  }
  if(isInvocation(victim)){if(clone(victim)&&p.type!=='k'&&enemy(g,p.seat,victim.seat)&&statusAt(g.statusBook,g,victim.id,'cloneTrap').length)grantStatus(p,victim.seat,'immobile','victim-end',2);if(victim.token==='mallet'&&!victim.expired&&!spellId&&p.type!=='k')malletCapture={id:p.id,source:victim.seat};if(victim.token==='molt')infect(p,victim.seat);events.push({kind:'token-captured',seat:p.seat,square:target,piece:{...victim},...(spellId?{spellId}:{})});return;}
  if(demon(victim)&&urielState?.[victim.seat]&&enemy(g,p.seat,victim.seat))urielState[victim.seat].grave.push({id:victim.id,demonName:victim.demonName});
  if(urielState?.[p.seat]&&!spellId&&!isInvocation(p)&&enemy(g,p.seat,victim.seat)&&(demon(p)||statusAt(g.statusBook,g,victim.id,'sulfurMark').some(r=>r.source===p.seat))){const data=urielState[p.seat],before=data.sulfur;data.sulfur=Math.min(3,before+1);for(const slot of Object.values(slots[p.seat]))slot.readyAt=Math.max(slot.unlockAt,g.turns[p.seat]+1,slot.readyAt-1);events.push({kind:'resource',resource:'sulfur',seat:p.seat,before,after:data.sulfur});}
  if(!spellId&&kit(g,p.seat)==='follie'&&enemy(g,p.seat,victim.seat)&&victim.type!=='p'&&!isInvocation(p)&&inked(g,p.seat,victim)){const slot=slots[p.seat].sketch,before=slot.remaining;slot.remaining=Math.min(4,before+1);if(slot.remaining!==before)events.push({kind:'resource',resource:'sketchCharge',seat:p.seat,before,after:slot.remaining});}
  events.push({kind:'capture',seat:p.seat,square:target,piece:{...victim},neutral:victim.seat===null,...(spellId?{spellId}:{})});
  if(graves&&own(graves,victim.seat)&&enemy(g,p.seat,victim.seat)&&!['golem','venari','shadow'].includes(victim.logical)&&!graves[victim.seat].some(e=>e.id===victim.id))graves[victim.seat].push({id:victim.id,type:victim.type});
  if(!spellId&&nokkoState?.[p.seat]&&enemy(g,p.seat,victim.seat)&&nearDawn(g,p.seat,intent.from,KIT_CONTEXT)){for(const slot of Object.values(slots[p.seat]))slot.readyAt=Math.max(slot.unlockAt,g.turns[p.seat]+1,slot.readyAt-1);events.push({kind:'refund',effect:'dawncap',seat:p.seat});}
  if(calibanState?.[victim.seat]&&sentient(victim)&&enemy(g,p.seat,victim.seat)){const data=calibanState[victim.seat];if(!data.grave.some(x=>x.id===victim.id))data.grave.push({id:victim.id,type:victim.type});data.stripped=data.stripped.filter(id=>id!==victim.id);events.push({kind:'sentient-captured',seat:victim.seat,pieceId:victim.id});}
  if(isInvocation(p))return;
  if(!spellId&&calibanState?.[victim.seat]&&enemy(g,p.seat,victim.seat)&&adaptSource(p)){const data=calibanState[victim.seat];data.generation=(data.generation??0)+1;data.adaptKind=logicalKind(p);data.windows=Object.fromEntries(g.active.filter(c=>enemy(g,victim.seat,c)).map(c=>[c,g.turns[c]+(c===p.seat?2:1)]));data.stripped=[];events.push({kind:'adaptation',seat:victim.seat,pieceKind:data.adaptKind,source:p.seat});}
  if(danteState&&own(danteState,p.seat)&&!spellId&&p.type==='p'&&enemy(g,p.seat,victim.seat)){
   const data=danteState[p.seat],before=data.pages;data.pages=(before+1)%2;events.push({kind:'resource',resource:'pages',seat:p.seat,before,after:data.pages});
   if(before===1){const chosen=slots[p.seat].lightverse.remaining<=slots[p.seat].darkverse.remaining?'lightverse':'darkverse',slot=slots[p.seat][chosen],old=slot.remaining;slot.remaining=Math.min(chosen==='lightverse'?3:2,old+1);if(slot.remaining!==old)events.push({kind:'resource',resource:'verseCharge',seat:p.seat,spellId:chosen,before:old,after:slot.remaining});}
  }
  if(enemy(g,p.seat,victim.seat)){spendRestraint(victim.seat,1);if(souls&&victim.type!=='p')for(const owner of g.active)if(own(souls,owner)&&souls[owner]<4){souls[owner]++;events.push({kind:'resource',resource:'souls',seat:owner,before:souls[owner]-1,after:souls[owner]});}}
  sarynCapture(land,victim,spellId);
  if(kit(g,p.seat)==='dagath'&&enemy(g,p.seat,victim.seat))for(const target of Object.values(board)){if(target.id!==victim.id&&statusAt(statusBook,{...g,board},target.id,'doomMark').some(r=>r.source===p.seat)){statusBook=consumeDoomMark(statusBook,target.id,p.seat);grantStatus(target,p.seat,'doomSlow','victim-end',2,1);}}
  if(kit(g,p.seat)==='excalibur')excalParade(victim,land,spellId);else fourKitRule(g,p.seat)?.hooks.onCapture?.({g,p,victim,effects,slots,events,enemy,spellId,wasImmobilized:()=>blinded(g,victim),grantStatus,from:intent.from,target,ctx:KIT_CONTEXT,shards,board,consumeCathodeMark:id=>{statusBook=consumeCathode(statusBook,id);}});
  if(!spellId&&enemy(g,p.seat,victim.seat)&&linkEndpointActive(cursePairs?.[p.seat],victim.id,g.turns[p.seat])){
   const pair=cursePairs[p.seat],otherId=pair.ids.find(id=>id!==victim.id),linked=Object.entries(board).find(([,unit])=>unit.id===otherId);
   delete cursePairs[p.seat];
   if(linked){const [s,target]=linked;if(target.type!=='k'&&enemy(g,p.seat,target.seat)&&curseMaterial(target)>0&&curseMaterial(victim)>0){events.push({kind:'curse-triggered',seat:p.seat,pieceId:victim.id,otherId});
    if(curseMaterial(target)<=curseMaterial(victim)){delete board[s];delete effects[target.id];delete statusBook[target.id];clearEp(target.id);events.push({kind:isInvocation(target)?'token-destroyed':'destroy',seat:p.seat,square:s,piece:{...target},spellId:'curse'});}
    else grantStatus(target,p.seat,'immobile','victim-end',2,true,true);
   }}
  }
  if(kit(g,victim.seat)==='revenant')mesmerCapture={victim,target,spellId};
  else{
   const react=()=>fourKitRule(g,victim.seat)?.hooks.onCaptured?.({g,p,victim,slots,events,enemy,spellId,grantStatus,target,ctx:KIT_CONTEXT});
   // Nova's fresh silence follows the actual capture, after an own Jade well.
   if(!spellId&&kit(g,victim.seat)==='nova'&&jade?.wells.some(w=>w.owner===p.seat&&w.square===land))afterJadeWell.push(react);else react();
  }
  if(!spellId&&kit(g,p.seat)==='valkyr'&&['n','b'].includes(p.type)&&enemy(g,p.seat,victim.seat))grantStatus(p,p.seat,'fury','source-start',1);
  rhinoCapture(land,victim,spellId);
 };
 if(intent.kind==='spell'){
  if(!slots||!effects)return null;
  const {spellId,from,to}=intent,q=board[to],caster=g.turn,meta=fourKitRule(g,caster).meta.spells.find(x=>x.id===spellId),slot=slots[caster][spellId];
  if(!meta||!slot||(!slot.remaining&&!cadenceFree(g,caster,spellId))||!fourKitRule(g,caster)?.casts[spellId]?.operations.includes(a.operation))return null;
  const free=cadenceFree(g,caster,spellId),roll=koumei?.seats[caster]?koumeiRoll(g,caster):null;if(koumei?.seats[caster]&&!roll)return null;const cd=meta.cd>0&&g.koumei?.seats[caster]?.decrees.includes('fortune')?Math.max(2,meta.cd-1):meta.cd;if(!free)slot.remaining--;slot.readyAt=g.turns[caster]+1+cd+bansheeTax(g,intent.spellId==='regurgitate'?{...intent,target:regurgitatePlans(g,caster,KIT_CONTEXT,from).find(x=>x.to===to&&x.stockId===intent.stockId)?.impact}:intent,KIT_CONTEXT,a.operation)+(roll?.bad?1:0);progress=true;
  if(roll){koumei.seats[caster].index++;events.push({kind:'koumei-roll',seat:caster,spellId,dice:roll.dice,sum:roll.sum,blessed:roll.blessed,bad:roll.bad});}
  if(proteaState?.[caster]){const data=proteaState[caster];if(free)data.cadenceReady=false;else{data.cadenceCount++;if(data.cadenceCount>=3){data.cadenceCount=0;data.cadenceReady=true;}}}
  if(kit(g,caster)==='octavia'&&g.turns[caster]%2===0)for(const [id,otherSlot] of Object.entries(slots[caster]))if(id!==spellId)otherSlot.readyAt=Math.max(otherSlot.unlockAt,g.turns[caster]+1,otherSlot.readyAt-1);
  events.push({kind:'spell',seat:caster,spellId,from,to});
  if(a.operation==='follieSketch'){
   if(from!==to||sketchCount(g,caster)>=2||!canPlaceDecoy(g,to)||!['effigy','spring','anvil'].includes(intent.mode))return null;
   if(intent.mode==='effigy'){const token={id:'effigy:'+caster+':'+g.ply+':'+to,seat:caster,type:'n',moved:true,token:'effigy',expiresAt:g.turns[caster]+2};board[to]=token;events.push({kind:'effigy-summoned',seat:caster,square:to,piece:{...token}});}else{follieSketches[to]={owner:caster,kind:intent.mode,expiresAt:g.turns[caster]+2};events.push({kind:'sketch-placed',seat:caster,square:to,mode:intent.mode});}
  }else if(a.operation==='folliePerspective'){
   const plan=a.plan;if(!plan||plan.to!==to||!perspectivePlans(g,caster,KIT_CONTEXT,from).some(x=>JSON.stringify(x)===JSON.stringify(plan)))return null;delete board[from];board[to]={...p,moved:true};clearEp(p.id);perspectiveId=p.id;events.push({kind:'move',seat:caster,from,to,spellId,...(plan.n?{springEntry:plan.base}: {})});if(plan.plan){const {end,slide,land}=plan.plan;if(slide!==end)events.push({kind:'ice-slide',seat:caster,pieceId:p.id,from:end,to:slide,source:g.ice[end].owner});if(land!==slide)events.push({kind:'wormhole-transfer',seat:caster,pieceId:p.id,from:slide,to:land,source:novaPortalAt(g,slide).owner});}
  }else if(a.operation==='follieBalloon'){
   const eligible=pleinTargets(g,caster,KIT_CONTEXT);if(!eligible.includes(from)||!eligible.includes(to))return null;const view=stockView();for(const t of new Set([from,to])){grantStatus(board[t],caster,'follieInk','source-start',2);view.statusBook=statusBook;clearEp(board[t].id);const e=stashBalloon(view,caster,t);events.push({kind:'balloon-stored',seat:caster,square:t,piece:{...e.piece}});}updateStock(view);
  }else if(a.operation==='bellyFeast'){
   if(!grendel||!feastTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;const target=board[to],view={...g,board,grendel,statusBook,effects,spores,gloom,lokiStripped,prismStripped,wisp,proteaState,titaniaState,cursePairs,bryskoState,brotherState,jade,oraxia,koumei,calibanState,stillTurns:stillStock};stashBelly(view,caster,to);clearEp(target.id);events.push({kind:'belly-stored',seat:caster,square:to,piece:{...target}});
  }else if(a.operation==='bellyNourish'){
   const targets=nourishTargets(g,caster,KIT_CONTEXT);if(!targets.includes(from)||!targets.includes(to))return null;for(const square of new Set([from,to]))grantStatus(board[square],caster,'bellyRiposte','source-start',1);for(const [id,p] of Object.entries(slots[caster]))if(id!=='nourish')p.readyAt=Math.max(p.unlockAt,g.turns[caster]+1,p.readyAt-2);const major=slots[caster].regurgitate;if(major.unlockAt>g.turns[caster]){const old=major.unlockAt;major.unlockAt=Math.max(g.turns[caster]+1,major.unlockAt-2);major.readyAt=major.readyAt===old?major.unlockAt:Math.max(major.unlockAt,g.turns[caster]+1,major.readyAt-2);}
  }else if(a.operation==='bellyRegurgitate'){
   const plan=regurgitatePlans(g,caster,KIT_CONTEXT,from).find(x=>x.to===to&&x.stockId===intent.stockId),entry=grendel?.entries.find(e=>e.piece.id===intent.stockId&&e.owner===caster);if(!entry||!plan)return null;
   if(plan.destroy){grendel.entries=grendel.entries.filter(e=>e!==entry);const q=board[plan.impact];purgeProtection(q,plan.impact,caster);grantStatus(q,caster,'immobile','victim-end',2);events.push({kind:'belly-destroyed',seat:caster,piece:{...entry.piece},impact:plan.impact});}
   else{const view={...g,board,grendel,statusBook,effects,spores,gloom,lokiStripped,prismStripped,wisp,proteaState,titaniaState,cursePairs,bryskoState,brotherState,jade,oraxia,koumei,calibanState,stillTurns:restoredStill};const returned=thawBelly(view,entry,plan.last,true);grantStatus(returned,caster,'immobile','victim-end',1);events.push({kind:'belly-returned',seat:caster,square:plan.last,piece:{...returned},reason:'regurgitate'});if(plan.impact){const q=board[plan.impact];if(plan.push)forcedStep(plan.impact,plan.push,caster,spellId);else grantStatus(q,caster,'immobile','victim-end',2);}}
  }else if(a.operation==='kullervoWrath'){
   if(!wrathTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;forcedStep(from,to,caster,spellId);
  }else if(a.operation==='kullervoRecompense'){
   if(!recompenseTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;delete board[from];clearEp(p.id);delete effects[p.id];delete statusBook[p.id];events.push({kind:'destroy',seat:caster,spellId,from,to,piece:{...p},sacrifice:true});grantStatus(q,caster,'absorb','source-start',3);
  }else if(a.operation==='kullervoCurse'){
   if(!curseTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;cursePairs[caster]={ids:[p.id,q.id].sort(),expiresAt:g.turns[caster]+3};events.push({kind:'curse-linked',seat:caster,ids:[p.id,q.id].sort()});
  }else if(a.operation==='nidusVirulence'){
   const plan=virulencePlan(g,caster,KIT_CONTEXT,from,to);if(!plan)return null;for(const [src,dest] of plan)forcedStep(src,dest,caster,spellId);
  }else if(a.operation==='nidusLarva'){
   const src=larvaPlan(g,caster,KIT_CONTEXT,to);if(from!==to||!src)return null;const target=board[src];forcedStep(src,to,caster,spellId);if(enemy(g,caster,target.seat))grantStatus(target,caster,'immobile','victim-end',1);
  }else if(a.operation==='nidusRavenous'){
   const cells=ravenousCells(g,caster,KIT_CONTEXT,to);if(from!==to||!infested||!cells.length)return null;for(const square of cells){infested[square]={owner:caster,expiresAt:g.turns[caster]+2};events.push({kind:'infested-placed',seat:caster,square});}
  }else if(a.operation==='nekrosTerror'||a.operation==='nekrosPunch'){
   const plan=(a.operation==='nekrosTerror'?terrorPlans(g,caster,KIT_CONTEXT,from):soulPunchPlans(g,caster,KIT_CONTEXT,from)).find(x=>x.to===to);if(!plan)return null;
   if(a.operation==='nekrosPunch'){delete board[from];clearEp(p.id);delete effects[p.id];if(statusBook)delete statusBook[p.id];if(spores)delete spores[p.id];events.push({kind:'sacrifice',seat:caster,spellId,square:from,piece:{...p}});}
   forcedStep(to,plan.dest,caster,spellId);
  }else if(a.operation==='nekrosRevive'){
   const entry=latestGrave(g,caster);if(from!==to||!entry||entry.id!==intent.graveId||!shadowsTargets(g,caster,KIT_CONTEXT,entry).includes(to)||Object.values(graves).flat().filter(e=>e.id===entry.id).length!==1)return null;
   graves[caster]=graves[caster].filter(e=>e.id!==entry.id);const shadow={id:entry.id,seat:caster,type:entry.type,moved:true,nekrosShadowUntil:g.turns[caster]+4};board[to]=shadow;delete effects[entry.id];if(statusBook)delete statusBook[entry.id];if(spores)delete spores[entry.id];if(rifts)delete rifts[entry.id];events.push({kind:'nekros-shadow-revived',seat:caster,square:to,graveId:entry.id,piece:{...shadow}});
  }else if(a.operation==='bryskoDeadhand'){
   if(!rayTargets(g,caster,KIT_CONTEXT,from,'deadhand').includes(to))return null;grantStatus(q,caster,'noCapture','victim-end',1);const t=deadhandNeighbor(g,caster,KIT_CONTEXT,to);if(t)grantStatus(board[t],caster,'noCapture','victim-end',1);
  }else if(a.operation==='bryskoLink'||a.operation==='bryskoRecall'){
   const state=bryskoState.seats[caster],center=intent.recall??laikaSquare(g,caster);if(!state||!center)return null;if(a.operation==='bryskoRecall'){if(!recallSquares(g,caster,KIT_CONTEXT).includes(center))return null;board[center]={id:state.id,seat:caster,type:'n',logical:'laika',moved:true};if(graves?.[caster])graves[caster]=graves[caster].filter(p=>p.id!==state.id);state.pending=null;events.push({kind:'laika-recalled',seat:caster,square:center,pieceId:state.id});}else if(intent.recall)return null;if(from!==to){if(!linkPairs(g,caster,KIT_CONTEXT,center).some(([a,b])=>a===from&&b===to))return null;const a=board[from].id,b=board[to].id;bryskoState.links=bryskoState.links.filter(r=>r.owner!==caster||![r.a,r.b].some(id=>id===a||id===b));bryskoState.links.push({owner:caster,a,b,expiresAt:g.turns[caster]+2});events.push({kind:'laika-link',seat:caster,first:a,second:b});}else if(a.operation!=='bryskoRecall'||from!==center)return null;
  }else if(a.operation==='bryskoCore'){
   if(!rayTargets(g,caster,KIT_CONTEXT,from,'corebreaker').includes(to))return null;delete board[to];clearEp(q.id);if(effects)delete effects[q.id];if(statusBook)delete statusBook[q.id];if(spores)delete spores[q.id];const token={id:'oversphere:'+caster+':'+g.ply+':'+to,seat:caster,type:'n',moved:true,token:'oversphere',expiresAt:g.turns[caster]+2};board[to]=token;events.push({kind:'destroy',seat:caster,spellId,from,to,piece:{...q}},{kind:'oversphere-summoned',seat:caster,square:to,piece:{...token}});
  }else if(a.operation==='urielInfernalis'){
   if(!infernalisTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;if(canIgnite(g,from,caster))ignite(from,caster);forcedStep(from,to,caster,spellId);infernalisId=p.id;
  }else if(a.operation==='urielRevive'){
   const entry=remediumGrave(g,caster);if(from!==to||!entry||!remediumReviveTargets(g,caster,KIT_CONTEXT).includes(to)||livePieces({...g,grendel,follieBalloons},board).some(u=>u.id===entry.id))return null;urielState[caster].grave.pop();if(graves?.[caster])graves[caster]=graves[caster].filter(x=>x.id!==entry.id);board[to]={...entry,seat:caster,type:'n',logical:'demon',moved:true};events.push({kind:'revive',seat:caster,spellId,square:to,graveId:entry.id,piece:{...board[to]}});
  }else if(a.operation==='urielRemedium'){
   if(from!==to||!remediumMarkTargets(g,caster,KIT_CONTEXT).includes(to))return null;for(const u of Object.values(board))if(u.seat===caster&&demon(u)){const legacy=effects[u.id];if(legacy?.blind){delete legacy.blind;if(!Object.keys(legacy).length)delete effects[u.id];}statusBook=purgeRemedium(statusBook,u.id);if(spores)delete spores[u.id];events.push({kind:'effect',effect:'remedium-cleanse',seat:caster,pieceId:u.id});}grantStatus(q,caster,'sulfurMark','source-start',2);grantStatus(q,caster,'noCapture','victim-end',1);
  }else if(a.operation==='urielSulfur'){
   const plan=sulfurPlan(g,caster,KIT_CONTEXT,to);if(from!==to||!plan||!plan.destroy.length&&!plan.freeze.length&&!plan.fire.length)return null;for(const s of plan.fire)ignite(s,caster,2);for(const s of plan.destroy){const v=board[s];delete board[s];clearEp(v.id);delete effects[v.id];if(statusBook)delete statusBook[v.id];events.push({kind:'destroy',seat:caster,spellId,from,to:s,piece:{...v}});}for(const s of plan.freeze)grantStatus(board[s],caster,'immobile','victim-end',1);const data=urielState[caster],before=data.sulfur;data.sulfur=0;events.push({kind:'resource',resource:'sulfur',seat:caster,before,after:0});
  }else if(a.operation==='calibanRazor'){
   if(!razorDestinations(g,caster,KIT_CONTEXT,from).includes(to))return null;const targets=razorTargets(g,caster,KIT_CONTEXT,to);if(targets.length?!targets.includes(intent.target):own(intent,'target'))return null;forcedStep(from,to,caster,spellId);razorArrival={id:p.id,target:intent.target};
  }else if(a.operation==='calibanProgeny'){
   const plan=progenyPlan(g,caster,KIT_CONTEXT);if(from!==to||!plan.targets.includes(to))return null;if(plan.revive){const data=calibanState[caster],entry=data.grave.pop();if(livePieces({...g,grendel,follieBalloons},board).some(unit=>unit.id===entry.id))return null;data.stripped=data.stripped.filter(id=>id!==entry.id);delete effects[entry.id];delete statusBook[entry.id];if(graves?.[caster])graves[caster]=graves[caster].filter(x=>x.id!==entry.id);board[to]={id:entry.id,seat:caster,type:'b',logical:'sentient',moved:true};events.push({kind:'sentient-revived',seat:caster,square:to,piece:{...board[to]}});}else grantStatus(q,caster,'calibanGuard','source-start',2);
  }else if(a.operation==='calibanFusion'){
   const plan=fusionPlan(g,caster,KIT_CONTEXT,from,to);if(!plan)return null;const broken=(glassWalls??[]).filter(w=>plan.walls.includes(w.square));
   // Fusion removes only the physical line segments, never as natural expiry.
   for(const square of plan.walls){const type=fourCell(g,square),entry=type==='anvil'?g.follieSketches?.[square]:[...(g.glassWalls??[]),...(g.iceWalls??[]),...(g.stoneWalls??[]),...(g.pillars??[])].find(w=>w.square===square);events.push({kind:({glass:'glass-broken',iceWall:'ice-wall-broken',stone:'stone-broken',pillar:'pillar-broken',anvil:'anvil-broken'})[type],seat:caster,square,owner:entry?.owner});}
   if(glassWalls)glassWalls=glassWalls.filter(w=>!plan.walls.includes(w.square));if(iceWalls)iceWalls=iceWalls.filter(w=>!plan.walls.includes(w.square));if(stoneWalls)stoneWalls=stoneWalls.filter(w=>!plan.walls.includes(w.square));if(pillars)pillars.splice(0,pillars.length,...pillars.filter(w=>!plan.walls.includes(w.square)));if(follieSketches)for(const square of plan.walls)if(follieSketches[square]?.kind==='anvil')delete follieSketches[square];
   for(const s of plan.guardCells)purgeProtection(board[s],s,caster);
   if(plan.destroy){delete board[to];clearEp(q.id);delete effects[q.id];delete statusBook[q.id];events.push({kind:'destroy',seat:caster,spellId,square:to,piece:{...q}});}
   else grantStatus(q,caster,'immobile','victim-end',2);
   for(const wall of broken)for(const [,target] of adjacentHostiles({...g,board},wall.owner,KIT_CONTEXT,[wall.square]))grantStatus(target,wall.owner,'noCapture','victim-end',target.seat===caster?2:1);
  }else if(a.operation==='koumeiThread'){
   const plan=threadPlans(g,caster,KIT_CONTEXT,from).find(x=>x.to===to);if(!plan)return null;koumei.threads=koumei.threads.filter(w=>w.owner!==caster);koumei.threads.push({owner:caster,cells:plan.cells,mode:plan.mode,expiresAt:g.turns[caster]+2});events.push({kind:'thread-placed',seat:caster,cells:plan.cells,mode:plan.mode});
  }else if(a.operation==='koumeiChallenge'){
   if(from!==to||!omikujiTargets(g,caster,KIT_CONTEXT).includes(from))return null;grantStatus(p,caster,'typedGuard','source-start',2,['p']);const data=koumei.seats[caster];data.challenge=roll.blessed?null:{id:roll.challenge,until:g.turns[caster]+5,rewardSeed:roll.rewardSeed};if(roll.blessed){const decree=grantDecree(data,roll.rewardSeed);if(decree)events.push({kind:'koumei-decree',seat:caster,decree,reason:'blessed'});}else events.push({kind:'koumei-challenge',seat:caster,id:roll.challenge,until:data.challenge.until});
  }else if(a.operation==='koumeiArea'){
   const plan=bunrakuPlan(g,caster,KIT_CONTEXT,from);if(from!==to||!plan)return null;const targets=plan.targets.map(s=>board[s]);for(const [src,dest] of plan.push)forcedStep(src,dest,caster,spellId);for(const q of targets)grantStatus(q,caster,'immobile','victim-end',1);if(roll.blessed){const decree=grantDecree(koumei.seats[caster],roll.rewardSeed);if(decree)events.push({kind:'koumei-decree',seat:caster,decree,reason:'blessed'});}
  }else if(a.operation==='placeWeb'){
   if(!oraxia||from!==to||!webTargets(g,caster,KIT_CONTEXT).includes(to))return null;placeWebs([to],caster,3);
  }else if(a.operation==='mercyJump'){
   const plan=mercyPlans(g,caster,KIT_CONTEXT,from).find(x=>x.target===intent.target&&x.to===to);if(!plan)return null;const q=board[plan.target];forcedStep(from,to,caster,spellId);if(plan.destroy){delete board[plan.target];clearEp(q.id);delete effects[q.id];if(statusBook)delete statusBook[q.id];events.push({kind:q.token==='shadow'?'token-destroyed':'destroy',seat:caster,spellId,from,to:plan.target,piece:{...q}});}else{purgeProtection(q,plan.target,caster);grantStatus(q,caster,'immobile','victim-end',2);}
  }else if(a.operation==='silkyTravel'){
   if(!oraxia||!silkyTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;const cells=silkyWebs(g,caster,KIT_CONTEXT,from,to);forcedStep(from,to,caster,spellId);placeWebs(cells,caster,2);
  }else if(a.operation==='vaubanMine'){
   if(from!==to||!vaubanTiles||!mineTargets(g,caster,KIT_CONTEXT).includes(to))return null;vaubanTiles[to]={kind:'mine',owner:caster};events.push({kind:'mine-placed',seat:caster,square:to});
  }else if(a.operation==='vaubanPhoton'){
   if(from!==to||!vaubanTiles||!photonTargets(g,caster,KIT_CONTEXT).includes(to))return null;vaubanTiles[to]={kind:'photon',owner:caster,expiresAt:g.turns[caster]+1};events.push({kind:'photon-placed',seat:caster,square:to});
  }else if(a.operation==='vaubanBastille'){
   const cells=bastilleCells(g,caster,KIT_CONTEXT,to);if(from!==to||intent.mode!=='bastille'||!vaubanTiles||!cells.length)return null;for(const square of cells){vaubanTiles[square]={kind:'bastille',owner:caster,expiresAt:g.turns[caster]+2,group:caster+':'+g.ply};events.push({kind:'bastille-placed',seat:caster,square});}
  }else if(a.operation==='vaubanVortex'){
   const src=vortexTarget(g,caster,KIT_CONTEXT,to);if(from!==to||intent.mode!=='vortex'||!src)return null;forcedStep(src,to,caster,spellId);
  }else if(a.operation==='brotherEjection'){
   const plan=ejectionPlan(g,caster,KIT_CONTEXT,from,to,intent.mode);if(!plan)return null;if(plan.hole){const entry=brotherState.holes.find(w=>w.owner===caster&&w.square===to);entry.square=plan.dst;entry.expiresAt++;events.push({kind:'blackhole-moved',seat:caster,from:to,to:plan.dst});if(plan.pull)forcedStep(plan.pull,plan.dst,caster,spellId);}else{if(plan.purge)purgeProtection(plan.target,to,caster);forcedStep(to,plan.dst,caster,spellId);}star(g,caster,intent.mode,brotherState);
  }else if(a.operation==='brotherSanctuary'){
   const plan=sanctuaryPlan(g,caster,KIT_CONTEXT,from,to,intent.mode);if(!plan)return null;const mark={owner:caster,square:to,expiresAt:g.turns[caster]+3};if(intent.mode==='light'){brotherState.lights.push({...mark,bornAt:g.turns[caster],expanded:false});}else{brotherState.holes.push(mark);if(plan.pull)forcedStep(plan.pull,to,caster,spellId);}events.push({kind:intent.mode==='light'?'lightwell-placed':'blackhole-placed',seat:caster,square:to});star(g,caster,plan.color,brotherState);
  }else if(a.operation==='brotherClash'){
   const plan=clashPlan(g,caster,KIT_CONTEXT);if(!plan||from!==to||(plan.kill.length?(intent.mode!=='destroy'||!plan.kill.includes(to)):(intent.mode!=='global'||p?.seat!==caster||p.type!=='k')))return null;const {sirius,orion}=plan.pair,A=board[sirius],B=board[orion];board[sirius]={...B,moved:true};board[orion]={...A,moved:true};events.push({kind:'brothers-swapped',seat:caster,from:sirius,to:orion,pieceIds:[A.id,B.id]});brotherState.teams[caster].stars=[];
   if(intent.mode==='destroy'){const target=board[to];delete board[to];clearEp(target.id);delete effects[target.id];delete statusBook[target.id];events.push({kind:isInvocation(target)?'token-destroyed':'destroy',seat:caster,spellId,square:to,piece:{...target}});}for(const square of plan.targets)if(square!==to||intent.mode!=='destroy')grantStatus(board[square],caster,'immobile','victim-end',1);
  }else if(a.operation==='titaniaEnchant'){
   if(!enchantTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;forcedStep(from,to,caster,spellId);grantStatus(p,caster,'noCapture','victim-end',1);
  }else if(a.operation==='titaniaLantern'){
   if(from!==to||!titaniaState||!lanternTarget(g,caster,q,KIT_CONTEXT))return null;titaniaState.lanterns=titaniaState.lanterns.filter(x=>x.owner!==caster||x.pieceId!==q.id);titaniaState.lanterns.push({owner:caster,targetSeat:q.seat,pieceId:q.id,expiresAt:g.turns[caster]+2});grantStatus(q,caster,'immobile','victim-end',2);events.push({kind:'lantern-marked',seat:caster,pieceId:q.id});
  }else if(a.operation==='titaniaRazor'){
   if(from!==to||!titaniaState||!razorTarget(g,caster,q,KIT_CONTEXT))return null;titaniaState.razors.push({owner:caster,pieceId:q.id,expiresAt:g.turns[caster]+2});grantStatus(q,caster,'razorGuard','source-start',2);events.push({kind:'razorwing-active',seat:caster,pieceId:q.id});
  }else if(a.operation==='yareliSnares'){
   if(from!==to||!snaresTargets(g,caster,KIT_CONTEXT).includes(to))return null;purgeProtection(q,to,caster);grantStatus(q,caster,'immobile','victim-end',1);
  }else if(a.operation==='yareliBlades'){
   if(from!==to||!bladesTargets(g,caster,KIT_CONTEXT).includes(to))return null;grantStatus(q,caster,'aqualames','source-start',1);
  }else if(a.operation==='yareliTide'){
   const src=tideTarget(g,caster,KIT_CONTEXT,to);if(from!==to||!src)return null;const t=board[src];forcedStep(src,to,caster,spellId);grantStatus(t,caster,'immobile','victim-end',1);
  }else if(a.operation==='placeJadeWell'){
   if(!jade||from!==to||!wellTargets(g,caster,KIT_CONTEXT).includes(to))return null;const owned=jade.wells.filter(w=>w.owner===caster);if(owned.length>=2)jade.wells=jade.wells.filter(w=>w!==owned[0]);jade.wells.push({owner:caster,square:to,expiresAt:g.turns[caster]+2});events.push({kind:'jade-well',seat:caster,square:to});
  }else if(a.operation==='jadeSymphony'){
   if(!jade||!symphonyTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;forcedStep(from,to,caster,spellId);jade.songs[caster]=jade.songs[caster]==='grace'?'fury':'grace';events.push({kind:'jade-song',seat:caster,song:jade.songs[caster]});
  }else if(a.operation==='jadeOphanim'){
   const plan=ophanimPlans(g,caster,KIT_CONTEXT,from).find(x=>x.to===to);if(!plan)return null;for(const square of plan.targets){purgeProtection(board[square],square,caster);grantStatus(board[square],caster,'ophanimCap','victim-end',2,1);}
  }else if(a.operation==='xakuGrasp'){
   if(!graspTargets(g,caster,KIT_CONTEXT,from,intent.model).includes(to))return null;forcedStep(from,to,caster,spellId);
  }else if(a.operation==='xakuLost'){
   if(from!==to||!lostTargets(g,caster,KIT_CONTEXT).includes(to))return null;if(intent.mode==='silence'){if(KIT_CONTEXT.blocksNoCapture(g,q))return null;grantStatus(q,caster,'noCapture','victim-end',1);}else if(intent.mode==='retreat'){const dest=lostRetreat(g,caster,KIT_CONTEXT,to);if(!dest)return null;forcedStep(to,dest,caster,spellId);}else return null;
  }else if(a.operation==='xakuVast'){
   if(from!==to||p?.seat!==caster||p.type!=='k')return null;for(const target of Object.values(board))if(target.type==='k'&&enemy(g,caster,target.seat))grantStatus(target,caster,'xakuSlow','victim-end',2);for(const [id,slot] of Object.entries(slots[caster]))if(slot.remaining>0){const before=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,g.turns[caster]+1,before-2);if(slot.readyAt<before)events.push({kind:'resource',resource:'vastCD',seat:caster,spellId:id,before,after:slot.readyAt});}
  }else if(a.operation==='atlasLandslide'){
   if(!landslideTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;forcedStep(from,to,caster,spellId);landslideArrival={id:p.id,from,chosen:to};
  }else if(a.operation==='atlasStone'){
   if(!stoneTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;const group=caster+':stone:'+g.ply;for(const square of [from,to]){stoneWalls.push({owner:caster,square,group,expiresAt:g.turns[caster]+2});events.push({kind:'stone-placed',seat:caster,square,group});}
  }else if(a.operation==='atlasPetrify'){
   if(from!==to||!petrifyTargets(g,caster,KIT_CONTEXT).includes(to))return null;grantStatus(q,caster,'petrified','victim-end',2);grantStatus(q,caster,'petrifyGuard','victim-end',2);grantStatus(q,caster,'immobile','victim-end',2,true,true);
  }else if(a.operation==='grantDefy'){
   if(from!==to||p?.seat!==caster||!twin(p))return null;grantStatus(p,caster,'defyGuard','source-start',2);grantStatus(p,caster,'defyDebt','source-start',3);
  }else if(a.operation==='grantKinetic'){
   if(from!==to||p?.seat!==caster||['k','q'].includes(p.type)||isInvocation(p))return null;grantStatus(p,caster,'kinetic','source-start',2);
  }else if(a.operation==='grantRedline'){
   if(from!==to||p?.seat!==caster||p.type!=='k')return null;grantStatus(p,caster,'redline','source-start',3);
  }else if(a.operation==='cloneTrap'||a.operation==='cloneEclipse'){
   if(from!==to||p?.seat!==caster||!clone(p))return null;grantStatus(p,caster,a.operation==='cloneTrap'?'cloneTrap':'invulnerable','source-start',2);
  }else if(a.operation==='dagathWyrd'){
   if(from!==to||!wyrdTargets(g,caster,KIT_CONTEXT).includes(to))return null;grantStatus(q,caster,'noCapture','victim-end',1);
  }else if(a.operation==='dagathDoom'){
   if(from!==to||!doomTargets(g,caster,KIT_CONTEXT).includes(to))return null;grantStatus(q,caster,'doomMark','source-start',3);
  }else if(a.operation==='dagathRakhali'){
   const plan=rakhaliPlan(g,caster,KIT_CONTEXT,from,to);if(!plan)return null;for(const [src,dest] of plan.moves)forcedStep(src,dest,caster,spellId);for(const id of plan.freeze){const target=Object.values(board).find(p=>p.id===id);if(target)grantStatus(target,caster,'immobile','victim-end',1);}
  }else if(a.operation==='neoteAdvance'){
   if(!neoteTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;forcedStep(from,to,caster,spellId);narinArrival={id:p.id,charged:false};
  }else if(a.operation==='naraemagiAbsorb'){
   if(!naraemagiTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;statusBook=consumeGivre(statusBook,q.id,caster);statusBook=replaceNarinAbsorb(statusBook,caster,p.id);grantStatus(p,caster,'absorb','source-start',2);narinMeter(caster,narinIce[caster]+1);
  }else if(a.operation==='hakchumTeleport'){
   if(!hakchumTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;const victims=hakchumVictims(g,caster,KIT_CONTEXT,to);if(victims.length?!victims.includes(intent.target):own(intent,'target'))return null;
   const charged=narinEarly(g,caster);if(intent.target){const target=board[intent.target];delete board[intent.target];delete effects[target.id];delete statusBook[target.id];clearEp(target.id);events.push({kind:target.token==='shadow'?'token-destroyed':'destroy',seat:caster,square:intent.target,piece:{...target},spellId});}
   if(charged)narinMeter(caster,0);forcedStep(from,to,caster,spellId);narinArrival={id:p.id,charged};
  }else if(a.operation==='banishPhase'){
   if(from!==to||!rifts||!banishTargets(g,caster,KIT_CONTEXT).includes(from))return null;rifts[p.id]={clock:p.seat,until:g.turns[p.seat]+3,group:null};events.push({kind:'rift-enter',seat:caster,pieceId:p.id});
  }else if(a.operation==='stasisPhase'){
   if(from!==to||p?.seat!==caster||p.type!=='k')return null;const targets=stasisTargets(g,caster,KIT_CONTEXT);if(!targets.length)return null;for(const square of targets)grantStatus(board[square],caster,'immobile','victim-end',2);
  }else if(a.operation==='cataclysmPhase'){
   if(from!==to||!rifts)return null;const targets=cataclysmTargets(g,from,KIT_CONTEXT);if(!targets.length)return null;for(const square of targets){const u=board[square];rifts[u.id]={clock:caster,until:g.turns[caster]+3,group:caster+':'+g.ply};events.push({kind:'rift-enter',seat:caster,pieceId:u.id});}
  }else if(a.operation==='summonMallet'){
   if(from!==to||!malletTargets(g,caster,KIT_CONTEXT).includes(to))return null;const token={id:'mallet:'+caster+':'+g.ply+':'+to,seat:caster,type:'n',moved:true,token:'mallet',expiresAt:g.turns[caster]+3};board[to]=token;events.push({kind:'mallet-summoned',seat:caster,square:to,piece:{...token}});
  }else if(a.operation==='resonatorMove'){
   const plan=resonatorPlans(g,caster,KIT_CONTEXT,from).find(x=>x.to===to);if(!plan)return null;delete board[from];board[to]={...p,moved:true};clearEp(p.id);if(p.token==='mallet'){statusBook=purgeMalletFreeze(statusBook,p.id);if(effects[p.id]?.blind){delete effects[p.id].blind;if(!Object.keys(effects[p.id]).length)delete effects[p.id];}}events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId});
   if(plan.pull){const [src,dest]=plan.pull;resonatorVictim=board[src].id;resonatorLanding={id:p.id,to};forcedStep(src,dest,caster,spellId);}
  }else if(a.operation==='grantAmp'){
   if(from!==to||!ampTargets(g,caster,KIT_CONTEXT).includes(to))return null;ampZones[caster]={center:to,expiresAt:g.turns[caster]+2};events.push({kind:'amp-placed',seat:caster,square:to});
  }else if(a.operation==='summonMushroom'){
   if(from!==to||!canPlaceDecoy(g,to)||mushrooms(g,caster).length>=2)return null;const token=spellId==='amanite'?'mushroom_amanite':'mushroom_dawn';board[to]={id:token+':'+caster+':'+g.ply+':'+to,seat:caster,type:'n',moved:true,token,expiresAt:g.turns[caster]+3,...(spellId==='amanite'?{amaniteUsed:false}:{})};events.push({kind:token+'-summoned',seat:caster,square:to,piece:{...board[to]}});
  }else if(a.operation==='sporeChain'){
   const chain=sporeChain(g,caster,KIT_CONTEXT,from,to);if(!chain.length)return null;grantStatus(board[chain[0]],caster,'noCapture','victim-end',1);
   for(const s of chain.slice(1)){const unit=board[s];if(activeMushroom(g,unit)){board[s]={...unit,expiresAt:g.turns[caster]+3,...(unit.token==='mushroom_amanite'?{amaniteUsed:false}:{})};events.push({kind:'mushroom-refreshed',seat:caster,square:s,pieceId:unit.id});}
    else if(unit.type==='p'&&blinded(g,unit)&&!blocksImmobilization(g,unit,caster)&&!immolated(g,unit)){delete board[s];delete statusBook[unit.id];delete effects[unit.id];clearEp(unit.id);events.push({kind:'destroy',seat:caster,square:s,piece:{...unit},spellId});}
    else grantStatus(unit,caster,'immobile','victim-end',1);}
  }else if(a.operation==='proteaFan'){
   if(!fanTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;for(const square of [from,to]){noStops[square]={owner:caster,expiresAt:g.turns[caster]+2};events.push({kind:'no-stop-placed',seat:caster,square});}
  }else if(a.operation==='summonTurret'){
   if(!artilleryTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;const token={id:'turret:'+caster+':'+g.ply+':'+to,seat:caster,type:'n',moved:true,token:'turret',expiresAt:g.turns[caster]+2};board[to]=token;events.push({kind:'turret-summoned',seat:caster,square:to,piece:{...token}});
  }else if(a.operation==='proteaAnchor'){
   if(from!==to||!anchorTargets(g,caster,KIT_CONTEXT).includes(from))return null;proteaState[caster].anchor={pieceId:p.id,square:from,expiresAt:g.turns[caster]+4};events.push({kind:'anchor-set',seat:caster,square:from,pieceId:p.id});
  }else if(a.operation==='equinoxRest'||a.operation==='equinoxRage'){
   const plan=restPlan(g,caster,KIT_CONTEXT,from);if(from!==to||plan?.operation!==a.operation)return null;
   if(a.operation==='equinoxRest')grantStatus(p,caster,'immobile','victim-end',1);else forcedStep(from,plan.dest,caster,spellId);
  }else if(a.operation==='equinoxMaim'){
   if(from!==to||!maimTargets(g,caster,KIT_CONTEXT).includes(to))return null;delete board[to];clearEp(q.id);delete effects[q.id];if(statusBook)delete statusBook[q.id];events.push({kind:'destroy',seat:caster,spellId,from,to,piece:{...q}});
  }else if(a.operation==='equinoxMend'){
   if(from!==to||p?.seat!==caster||p.type!=='k'||maimActive(g,caster,KIT_CONTEXT))return null;for(const target of Object.values(board))if(target.seat===caster&&target.type!=='k'&&!isInvocation(target))grantStatus(target,caster,'nightGuard','source-start',1,['p','n','b']);
  }else if(a.operation==='placePillar'){
   if(!pillars||from!==to||!pillarTargets(g,caster,KIT_CONTEXT).includes(to))return null;pillars.push({owner:caster,square:to,expiresAt:g.turns[caster]+3});events.push({kind:'pillar-placed',seat:caster,square:to});for(const s of orthHostiles(g,caster,KIT_CONTEXT,to))grantStatus(board[s],caster,'radiation','source-start',2);
  }else if(a.operation==='containmentPull'){
   const plan=containmentPlan(g,caster,KIT_CONTEXT,from,to);if(!plan)return null;for(const [src,dest] of plan){const target=board[src];forcedStep(src,dest,caster,spellId);grantStatus(target,caster,'radiation','source-start',2);}
  }else if(a.operation==='crucibleDestroy'||a.operation==='crucibleFreeze'){
   const plan=cruciblePlans(g,caster,KIT_CONTEXT,from).find(x=>x.operation===a.operation&&sameIntent(x.intent,intent));if(!plan)return null;if(plan.destroy){const target=board[plan.destroy];delete board[plan.destroy];clearEp(target.id);delete effects[target.id];if(statusBook)delete statusBook[target.id];events.push({kind:'destroy',seat:caster,spellId,from,to:plan.destroy,piece:{...target}});}
   for(const s of plan.freeze)grantStatus(board[s],caster,'immobile','victim-end',1);
  }else if(a.operation==='fractureCone'){
   const plan=fracturePlan(g,caster,KIT_CONTEXT,from);if(from!==to||!plan)return null;for(const square of plan.targets){const target=board[square];purgeProtection(target,square,caster);grantStatus(target,caster,'crystal','source-start',2);}
   if(plan.move)forcedStep(...plan.move,caster,spellId);
  }else if(a.operation==='summonPrism'){
   if(from!==to||!prismTargets(g,caster,KIT_CONTEXT).includes(to))return null;const token={id:'prism:'+caster+':'+g.ply+':'+to,seat:caster,type:'n',moved:true,token:'prism',expiresAt:g.turns[caster]+4};board[to]=token;events.push({kind:'prism-summoned',seat:caster,square:to,piece:{...token}});
  }else if(a.operation==='crystallizeArea'){
   const targets=crystallizeTargets(g,caster,KIT_CONTEXT,from,to);if(!targets.length)return null;if(shards[caster]>=3){shards[caster]=0;events.push({kind:'resource',resource:'shards',seat:caster,before:3,after:0});}for(const square of targets){const target=board[square];purgeProtection(target,square,caster);grantStatus(target,caster,'crystal','source-start',2);grantStatus(target,caster,'crystallized','source-start',2);grantStatus(target,caster,'immobile','victim-end',1);}
  }else if(a.operation==='whipPush'){
   const plan=whipTargets(g,caster,KIT_CONTEXT,from).find(x=>x.to===to);if(!plan)return null;forcedStep(to,plan.dest,caster,spellId);
  }else if(a.operation==='ensnarePair'){
   const targets=ensnareTargets(g,caster,KIT_CONTEXT,from);if(from!==to||!targets.length)return null;for(const square of targets)grantStatus(board[square],caster,'immobile','victim-end',1);
  }else if(a.operation==='placeCage'){
   const cells=cageCells(g,caster,KIT_CONTEXT,from);if(!cages||from!==to||!cells.length)return null;cages.push({owner:caster,center:from,cells,expiresAt:g.turns[caster]+2});events.push({kind:'cage-placed',seat:caster,center:from,cells});
  }else if(a.operation==='placeReservoir'){
   if(!wisp||from!==to||!reservoirTargets(g,caster,KIT_CONTEXT).includes(to)||!['haste','vitality'].includes(intent.mode))return null;
   const own=wisp.reservoirs.filter(r=>r.owner===caster);if(own.length>=2){const old=own[0];wisp.reservoirs=wisp.reservoirs.filter(r=>r!==old);events.push({kind:'reservoir-removed',seat:caster,square:old.square});}
   wisp.reservoirs.push({owner:caster,square:to,mode:intent.mode});events.push({kind:'reservoir-placed',seat:caster,square:to,mode:intent.mode});
  }else if(a.operation==='markWillo'){
   const square=markerDestination(g,caster,KIT_CONTEXT,from);if(!wisp||from!==to||!square)return null;wisp.markers[p.id]={square,turn:g.turns[caster]+1};events.push({kind:'willo-marked',seat:caster,pieceId:p.id,square});
  }else if(a.operation==='markSolar'){
   const file=solarFile(g,caster,KIT_CONTEXT,from);if(!wisp||from!==to||file===null)return null;wisp.solar.push({owner:caster,file,pending:g.active.filter(c=>enemy(g,caster,c))});events.push({kind:'solar-marked',seat:caster,file});
  }else if(a.operation==='mesaBattery'){
   if(from!==to||!mesaState||!ballisticTargets(g,caster,KIT_CONTEXT).includes(from))return null;mesaState.ballistic[p.id]=true;events.push({kind:'ballistic-armed',seat:caster,pieceId:p.id});
  }else if(a.operation==='mesaGallery'){
   if(!galleryTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;grantStatus(q,caster,'noCapture','victim-end',1);
  }else if(a.operation==='mesaPeace'){
   if(from!==to||!mesaState||!peaceTargets(g,caster,KIT_CONTEXT).includes(from))return null;mesaState.peace[caster]=p.id;events.push({kind:'peace-armed',seat:caster,pieceId:p.id});
  }else if(a.operation==='inarosDesiccate'){
   const targets=desiccateTargets(g,caster,KIT_CONTEXT,from);if(from!==to||!targets.length)return null;for(const square of targets)grantStatus(board[square],caster,'noCapture','victim-end',1);
  }else if(a.operation==='inarosDevour'){
   const dest=devourPlan(g,caster,KIT_CONTEXT,from,to);if(!dest)return null;forcedStep(to,dest,caster,spellId);const victim=board[dest];if(jade?.wells.some(w=>w.owner===victim.seat))afterJadeWell.push(()=>grantStatus(victim,caster,'immobile','victim-end',1,true,true));else grantStatus(victim,caster,'immobile','victim-end',1);
  }else if(a.operation==='zephyrAirburst'){
   const dest=airburstDestination(g,caster,KIT_CONTEXT,from,to);if(!dest)return null;forcedStep(to,dest,caster,spellId);
  }else if(a.operation==='zephyrTornado'){
   const plan=tornadoPlan(g,caster,KIT_CONTEXT,from,to);if(!plan)return null;const moving=plan.transfers.map(t=>({...t,p:board[t.from]}));for(const t of moving){delete board[t.from];clearEp(t.id);}
   for(const t of moving){board[t.to]={...t.p,moved:true};events.push({kind:'move',seat:caster,from:t.from,to:t.to,pieceSeat:t.p.seat,spellId});}events.push({kind:'zephyr-tornado',seat:caster,direction:plan.direction,transfers:plan.transfers});
  }else if(a.operation==='inarosSandstorm'){
   const plan=sandstormPlan(g,caster,KIT_CONTEXT,from);if(from!==to||!plan)return null;
   const moving=plan.moves.map(([src,dest])=>[src,dest,board[src]]);for(const [src,,target] of moving){delete board[src];clearEp(target.id);}
   for(const [src,dest,target] of moving){board[dest]={...target,moved:true};events.push({kind:'move',seat:caster,from:src,to:dest,pieceSeat:target.seat,spellId});}
   for(const id of plan.freeze){const target=Object.values(board).find(p=>p.id===id);if(target)grantStatus(target,caster,'immobile','victim-end',1);}
  }else if(a.operation==='danteLight'){
   if(from!==to||!lightTargets(g,caster,KIT_CONTEXT).includes(from))return null;grantStatus(p,caster,'danteLightGuard','source-start',2,danteGuardTypes(merulina(p)?'r':p.type));danteState[caster].lastVerse='light';
  }else if(a.operation==='danteDark'){
   if(from!==to||!darkTargets(g,caster,KIT_CONTEXT).includes(to))return null;grantStatus(q,caster,'darkVerse','victim-end',2);danteState[caster].lastVerse='dark';
  }else if(a.operation==='danteFinalLight'){
   if(danteState[caster].lastVerse!=='light')return null;const allowed=clearTargets(g,caster,KIT_CONTEXT);if(!allowed.includes(from)||!allowed.includes(to))return null;for(const square of new Set([from,to]))grantStatus(board[square],caster,'danteTriumph','source-start',1,['p','n','b']);
  }else if(a.operation==='danteFinalDark'){
   if(danteState[caster].lastVerse!=='dark'||from!==to||p?.seat!==caster||p.type!=='k')return null;const targets=finalDarkTargets(g,caster,KIT_CONTEXT);if(!targets.length)return null;for(const square of targets)grantStatus(board[square],caster,'immobile','victim-end',1);
  }else if(a.operation==='emberFire'){
   if(from!==to||emberBonusReady(g,caster)||!canPlaceDecoy(g,to))return null;ignite(to,caster,2);
  }else if(a.operation==='immolatePiece'){
   if(from!==to||p?.seat!==caster||p.type==='k'||isInvocation(p)||immolated(g,p))return null;emberState[caster].immolationId=p.id;events.push({kind:'immolation',seat:caster,pieceId:p.id});
  }else if(a.operation==='infernoRevive'){
   const entry=graves[caster].find(e=>e.id===intent.graveId);if(from!==to||!infernoTargets(g,caster,KIT_CONTEXT,entry).includes(to))return null;
   const base='revive:'+caster+':'+g.ply+':'+to;let id=base,n=0;const used=new Set([...Object.values(board).map(p=>p.id),...Object.values(graves).flat().map(e=>e.id)]);while(used.has(id))id=base+':'+(++n);
   graves[caster]=graves[caster].filter(e=>e.id!==entry.id);const before=emberState[caster].flames;emberState[caster].flames-=RES_COST[entry.type];board[to]={id,seat:caster,type:entry.type,moved:true};events.push({kind:'resource',resource:'flames',seat:caster,before,after:emberState[caster].flames},{kind:'revive',seat:caster,spellId,square:to,graveId:entry.id,piece:{...board[to]}});
  }else if(a.operation==='transfer'){
   delete board[from];board[to]={...p,moved:true};clearEp(p.id);
   events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId});
  }else if(a.operation==='swap'){
   if(spellId==='pacify'&&!pacifyTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   board[to]={...p,moved:true};board[from]={...q,moved:true};clearEp(p.id);clearEp(q.id);
   events.push({kind:'swap',seat:caster,from,to,spellId});
  }else if(a.operation==='blind'){
   if(!blocksImmobilization(g,q,p.seat)){
    const blind=(effects[q.id]??={}).blind??={};
    blind[p.seat]=Math.max(blind[p.seat]??0,g.turns[q.seat]+1);
    events.push({kind:'effect',effect:'blind',pieceId:q.id,seat:q.seat,source:p.seat});
   }
  }else if(a.operation==='remote')capture(to,q,spellId);
  else if(a.operation==='destroy'){
   if(!p||p.seat!==caster||p.type==='k'||!q||isInvocation(q)||!enemy(g,caster,q.seat)||!['p','n','b'].includes(q.type))return null;
   delete board[to];clearEp(q.id);delete effects[q.id];if(statusBook)delete statusBook[q.id];
   events.push({kind:'destroy',seat:caster,spellId,from,to,piece:{...q}});
  }else if(a.operation==='placeReap'){
   if(!reaps||from!==to||!canPlaceDecoy(g,to))return null;reaps[to]={owner:caster,expiresAt:g.turns[caster]+2};events.push({kind:'reap-placed',seat:caster,square:to});
  }else if(a.operation==='grantGloom'){
   if(!gloom||from!==to||p?.seat!==caster||p.type==='k'||isInvocation(p))return null;gloom[p.id]={owner:caster,expiresAt:g.turns[caster]+2};events.push({kind:'gloom-granted',seat:caster,pieceId:p.id});
  }else if(a.operation==='summonShadow'){
   if(from!==to||!canPlaceDecoy(g,to))return null;const token={id:'shadow:'+caster+':'+g.ply+':'+to,seat:caster,type:'n',moved:true,token:'shadow',expiresAt:g.turns[caster]+4};board[to]=token;events.push({kind:'shadow-summoned',seat:caster,square:to,piece:{...token}});
  }else if(a.operation==='infectSpore'){
   if(from!==to||!p||p.type==='k'||isInvocation(p)||!enemy(g,caster,p.seat))return null;infect(p,caster);
  }else if(a.operation==='summonMolt'){
   if(!moltTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;forcedStep(from,to,caster,spellId);const token={id:'molt:'+caster+':'+g.ply+':'+from,seat:caster,type:'n',moved:true,token:'molt',expiresAt:g.turns[caster]+2};board[from]=token;events.push({kind:'molt-summoned',seat:caster,square:from,piece:{...token}});
  }else if(a.operation==='miasmaGlobal'){
   if(from!==to||p?.seat!==caster||p.type!=='k')return null;const targets=miasmaTargets(g,caster,KIT_CONTEXT);if(!targets.length)return null;for(const [square,target] of targets){if(target.type==='p'&&spores[target.id].count===2){delete board[square];clearEp(target.id);delete effects[target.id];delete statusBook[target.id];delete spores[target.id];events.push({kind:'destroy',seat:caster,spellId,from,to:square,piece:{...target}});}else grantStatus(target,caster,'immobile','victim-end',1);}
  }else if(a.operation==='placeIce'){
   if(from!==to||!ice||!canPlaceIce(g,to))return null;ice[to]={owner:caster,expiresAt:g.turns[caster]+2};events.push({kind:'ice-placed',seat:caster,square:to});
  }else if(a.operation==='placeGlobe'){
   const cells=globeCells(g,caster,KIT_CONTEXT,from);if(from!==to||!iceWalls||!cells.length)return null;for(const square of cells){iceWalls.push({owner:caster,square,expiresAt:g.turns[caster]+2,group:caster+':'+g.ply});events.push({kind:'ice-wall-placed',seat:caster,square});}
  }else if(a.operation==='avalancheArea'){
   const targets=avalancheTargets(g,caster,KIT_CONTEXT,from);if(from!==to||!targets.length)return null;for(const target of targets)grantStatus(target,caster,'immobile','victim-end',target.seat===caster?2:1);
  }else if(a.operation==='templePyro'){
   // Candidate plan is regenerated by deltaForIntent, never accepted from the caller.
   const plan=a.plan;if(!templeState||!plan||plan.to!==to||plan.sync!==templeSync(g,caster)||!canIgnite(g,from,caster)||!available(g,from,caster)||to!==from&&(!canIgnite(g,to,caster)||!available(g,to,caster)))return null;ignite(from,caster);if(to!==from)ignite(to,caster);if(plan.first)grantStatus(board[plan.first],caster,'noCapture','victim-end',1);if(plan.sync)syncTemple(caster,spellId);
  }else if(a.operation==='templeRipper'){
   if(from!==to||!templeState||!ripperTargets(g,caster,KIT_CONTEXT).includes(from))return null;if(templeSync(g,caster)){purgeRipper(p,caster);grantStatus(p,caster,'absoluteGuard','source-start',2);syncTemple(caster,spellId);}else grantStatus(p,caster,'typedGuard','source-start',2,['p','n','b']);
  }else if(a.operation==='templeSolo'){
   const plan=soloPlan(g,caster,KIT_CONTEXT,from);if(!templeState||!plan||to!==plan.to)return null;for(const square of plan.fire)ignite(square,caster);for(const square of plan.others){const target=board[square];if(hasProtection(g,target,square))purgeProtection(target,square,caster);grantStatus(target,caster,'immobile','victim-end',1);}if(plan.victim){const victim=board[plan.victim];delete board[plan.victim];clearEp(victim.id);if(effects)delete effects[victim.id];if(statusBook)delete statusBook[victim.id];events.push({kind:'destroy',seat:caster,spellId,from,to:plan.victim,piece:{...victim}});}const data=templeState[caster],before=data.lizzie;data.lizzie=0;events.push({kind:'resource',resource:'lizzie',seat:caster,before,after:0});
  }else if(a.operation==='placeWormhole'){
   if(!novaPortals||from>=to||!novaSlotFree(g,from)||!novaSlotFree(g,to)||!available(g,from,caster)||!available(g,to,caster))return null;novaPortals.push({owner:caster,a:from,b:to,expiresAt:g.turns[caster]+2});events.push({kind:'wormhole-placed',seat:caster,from,to});
  }else if(a.operation==='placeOrb'){
   if(!novaOrbs||!orbPlacements(g,caster,KIT_CONTEXT,from).includes(to))return null;novaOrbs[caster]={square:to,readyAt:g.turns[caster]+1};events.push({kind:'orb-placed',seat:caster,square:to});
  }else if(a.operation==='molecularPrime'){
   if(from!==to||p?.seat!==caster||p.type!=='k'||!novaSlow)return null;if(intent.mode==='speed'){novaSpeed[caster]=g.turns[caster]+3;events.push({kind:'molecular-speed',seat:caster});}else if(intent.mode==='slow'){for(const victim of g.active.filter(c=>enemy(g,caster,c))){(novaSlow[victim]??={})[caster]=g.turns[victim]+2;events.push({kind:'molecular-slow',seat:victim,source:caster});}}else return null;
  }else if(a.operation==='tempestFlood'){
   if(!floods||!tempestPair(g,caster,KIT_CONTEXT,from,to))return null;placeFlood([from,to],caster,3,4);
  }else if(a.operation==='tidalFlood'){
   const plan=tidalPlans(g,caster,KIT_CONTEXT,from).find(x=>x.to===to);if(!floods||!plan)return null;if(plan.push){const [src,dest]=plan.push;forcedStep(src,dest,caster,spellId);tidalLandingRequirement={id:p.id,to};}forcedStep(from,to,caster,spellId);placeFlood([from,plan.mid],caster,2,4);
  }else if(a.operation==='delugeFlood'){
   const plan=delugePlan(g,caster,KIT_CONTEXT,from);if(from!==to||!floods||!plan)return null;placeFlood(plan.flood,caster,2);for(const square of plan.destroy){const victim=board[square];delete board[square];clearEp(victim.id);if(effects)delete effects[victim.id];if(statusBook)delete statusBook[victim.id];events.push({kind:'destroy',seat:caster,spellId,from,to:square,piece:{...victim}});}for(const square of plan.freeze)grantStatus(board[square],caster,'immobile','victim-end',1);
  }else if(a.operation==='summonDecoy'){
   if(from!==to||!canPlaceDecoy(g,to))return null;
   const token={id:'decoy:'+caster+':'+g.ply+':'+to,seat:caster,type:'n',moved:true,token:'decoy',expiresAt:g.turns[caster]+2};board[to]=token;
   events.push({kind:'decoy-summoned',seat:caster,square:to,piece:{...token}});
  }else if(a.operation==='globalDisarm'){
   if(!disarms||from!==to||p?.seat!==caster||p.type!=='k')return null;
   const targets=g.active.filter(c=>enemy(g,caster,c));for(const c of targets){const sources=disarms[c]??={};sources[caster]=Math.max(sources[caster]??0,g.turns[c]+2);}
   events.push({kind:'disarm',seat:caster,targets});
  }else if(a.operation==='placeZipline'){
   if(!ziplinePairs||!canPlaceZipline(g,from,to))return null;
   const [a,b]=[from,to].sort();ziplinePairs.push({owner:caster,a,b,expiresAt:g.turns[caster]+3});
   events.push({kind:'zipline-placed',seat:caster,from:a,to:b});
  }
  else if(['grantTypedPawnGuard','markVampire','grantHalfGuard'].includes(a.operation)){
   if(!statusBook||from!==to)return null;
   const grant=(target,kind,duration,value)=>{
    statusBook=putStatus(statusBook,{...g,board},{pieceId:target.id,source:caster,kind,clock:'source-start',duration,value});
    events.push({kind:'effect',effect:kind,pieceId:target.id,seat:target.seat,source:caster});
   };
   if(a.operation==='grantTypedPawnGuard'){
    if(p?.seat!==caster||p.type!=='p')return null;grant(p,'typedGuard',2,['p']);
   }else if(a.operation==='markVampire'){
    if(!p||p.type==='k'||isInvocation(p)||!enemy(g,caster,p.seat))return null;grant(p,'vampire',2,true);
   }else{
    if(p?.seat!==caster||p.type!=='k')return null;
    // The guard follows identity; its half-plane condition is evaluated
    // at capture, including after a forced movement across the midline.
    for(const target of Object.values(board))if(target.seat===caster&&target.type!=='k'&&!isInvocation(target))grant(target,'halfGuard',1,['p','n','b']);
   }
  }else if(a.operation==='markThrall'){
   if(from!==to||!thrallTargets(g,caster,KIT_CONTEXT).includes(from))return null;
   grantStatus(p,caster,'thrall','source-start',2);
  }else if(a.operation==='reaveTransfer'){
   const plan=reaveTargets(g,caster,KIT_CONTEXT,from).find(x=>x.to===to);if(!plan)return null;
   const victim=board[plan.mid];forcedStep(from,to,caster,spellId);
   if(enemy(g,caster,victim.seat)&&!isInvocation(victim))grantStatus(victim,caster,'noCapture','victim-end',1);
  }else if(a.operation==='dansePush'){
   const plan=dansePlan(g,caster,KIT_CONTEXT,from);if(from!==to||!plan)return null;
   for(const square of plan.destroy){const victim=board[square];delete board[square];clearEp(victim.id);delete effects[victim.id];if(statusBook)delete statusBook[victim.id];events.push({kind:'destroy',seat:caster,spellId,from,to:square,piece:{...victim}});}
   for(const [src,dest] of plan.moves)forcedStep(src,dest,caster,spellId);
  }else if(a.operation==='dynarTransfer'){
   if(!dynarTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   delete board[from];board[to]={...p,moved:true};clearEp(p.id);
   grantStatus(p,caster,'typedGuard','source-start',2,['r','q']);
   events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId});
  }else if(a.operation==='huntTransfer'){
   const target=intent.target,victim=board[target];
   if(!huntTargets(g,caster,KIT_CONTEXT,from,spellId).some(x=>x.target===target&&x.to===to))return null;
   const alone=isolated(g,target,KIT_CONTEXT),neighbor=rakshNeighbor(g,caster,KIT_CONTEXT,target);
   delete board[from];board[to]={...p,moved:true};clearEp(p.id);
   events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId,target});
   if(spellId==='raksh'){
    grantStatus(victim,caster,'noCapture','victim-end',1);
    if(neighbor)grantStatus(board[neighbor],caster,'noCapture','victim-end',1);
   }else{
    delete board[target];clearEp(victim.id);delete effects[victim.id];if(statusBook)delete statusBook[victim.id];
    events.push({kind:'destroy',seat:caster,spellId,from,to:target,piece:{...victim}});
    if(alone)grantStatus(p,caster,'invulnerable','source-start',2);
   }
  }else if(a.operation==='ophidianBite'){
   if(!ophidianTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   grantStatus(q,caster,'noCapture','victim-end',1);ophidianRefund(g,caster,slots,events);
  }else if(a.operation==='vialRush'){
   if(!vialTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   const [x,y]=xy(from),[u,v]=xy(to),mid=offset(from,Math.sign(u-x),Math.sign(v-y));delete board[from];board[to]={...p,moved:true};clearEp(p.id);
   for(const square of [from,mid]){alchemical[square]={owner:caster,expiresAt:g.turns[caster]+2};events.push({kind:'alchemical-placed',seat:caster,square});}
   events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId});
  }else if(a.operation==='probeLine'){
   const plan=probePlans(g,caster,KIT_CONTEXT).find(x=>sameIntent(x.intent,intent));if(!plan)return null;
   for(const [src,dest] of plan.moves)forcedStep(src,dest,caster,spellId);
   probeRefund(g,caster,slots,events);
  }else if(a.operation==='markCyte'){
   if(!seekTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   grantStatus(q,caster,'cyteMark','source-start',2);
  }else if(a.operation==='grantAmmo'){
   if(from!==to||p?.seat!==caster||['k','q'].includes(p.type)||isInvocation(p))return null;
   grantStatus(p,caster,'ammo','victim-end',3);
  }else if(a.operation==='neutralizeTarget'){
   if(!neutralizeTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   if(q.type==='r'){purgeProtection(q,to,caster);grantStatus(q,caster,'immobile','victim-end',2);}
   else {delete board[to];clearEp(q.id);delete effects[q.id];if(statusBook)delete statusBook[q.id];events.push({kind:'destroy',seat:caster,spellId,from,to,piece:{...q}});}
  }else if(a.operation==='fireWalker'){
   if(!fireWalkerTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   const [x,y]=xy(from),[u,v]=xy(to),mid=offset(from,Math.sign(u-x),Math.sign(v-y));
   delete board[from];board[to]={...p,moved:true};clearEp(p.id);ignite(from,caster);ignite(mid,caster);
   events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId});
  }else if(a.operation==='chakramTransfer'){
   const target=intent.target;if(!chakramTargets(g,caster,KIT_CONTEXT,from).some(x=>x.target===target&&x.to===to))return null;
   delete board[from];board[to]={...p,moved:true};clearEp(p.id);grantStatus(board[target],caster,'noCapture','victim-end',1);
   events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId,target});
  }else if(a.operation==='grantHalo'){
   if(from!==to||p?.seat!==caster||['k','q'].includes(p.type)||isInvocation(p)||hasHalo(g,caster))return null;
   grantStatus(p,caster,'halo','source-start',3);
  }else if(a.operation==='spectralSlow'){
   const targets=spectralTargets(g,caster,KIT_CONTEXT,from);if(from!==to||!targets.length)return null;
   for(const s of targets)grantStatus(board[s],caster,'chromaSlow','victim-end',1,1);
  }else if(a.operation==='grantThorns'){
   if(from!==to||p?.seat!==caster||['k','q'].includes(p.type)||isInvocation(p))return null;
   grantStatus(p,caster,'typedGuard','source-start',2,['p','n','b']);grantStatus(p,caster,'thornReady','victim-end',2);
  }else if(a.operation==='grantEffigy'){
   const plan=effigyPlan(g,caster,KIT_CONTEXT,from);if(from!==to||!plan)return null;
   for(const [src,dest] of plan.moves){const q=board[src];delete board[src];board[dest]={...q,moved:true};clearEp(q.id);events.push({kind:'move',seat:caster,from:src,to:dest,pieceSeat:q.seat,spellId});}
   for(const s of plan.freeze)grantStatus(board[s],caster,'immobile','victim-end',1);
   grantStatus(p,caster,'effigy','source-start',3);
  }else if(a.operation==='condemnTarget'){
   if(!condemnTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   grantStatus(q,caster,'immobile','victim-end',1);
  }else if(a.operation==='sacrificePawn'){
   if(from!==to||p?.seat!==caster||p.type!=='p'||isInvocation(p))return null;
   delete board[from];clearEp(p.id);delete effects[p.id];if(statusBook)delete statusBook[p.id];
   events.push({kind:'destroy',seat:caster,spellId,from,to,piece:{...p},sacrifice:true});
   penanceRefund(g,caster,slots,events);
  }else if(a.operation==='grantPact'){
   if(!pactTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   for(const target of from===to?[p]:[p,q]){
    grantStatus(target,caster,'absoluteGuard','source-start',1);
    grantStatus(target,caster,'noCapture','victim-end',2);
   }
  }else if(a.operation==='sonicPush'){
   const moves=sonicTransfers(g,caster,KIT_CONTEXT,from,to);if(!moves.length)return null;
   for(const [src,dest] of moves){const victim=board[src];delete board[src];board[dest]={...victim,moved:true};clearEp(victim.id);events.push({kind:'move',seat:caster,from:src,to:dest,pieceSeat:victim.seat,spellId});}
  }else if(a.operation==='markSonar'){
   if(from!==to||!p||p.type==='k'||isInvocation(p)||!enemy(g,caster,p.seat))return null;
   grantStatus(p,caster,'sonar','source-start',2);
  }else if(a.operation==='silenceSeats'){
   if(from!==to||p?.seat!==caster||p.type!=='k')return null;
   for(const q of Object.values(board))if(q.type==='k'&&enemy(g,caster,q.seat))grantStatus(q,caster,'silence','victim-end',2);
  }else if(a.operation==='chargePush'){
   if(!chargeTargets(g,caster,KIT_CONTEXT,from,p).includes(to))return null;
   if(q){
    if(q.seat===caster)ownForced=q.id;
    const [x,y]=xy(from),[u,v]=xy(to),behind=offset(to,Math.sign(u-x),Math.sign(v-y));
    board[behind]={...q,moved:true};clearEp(q.id);
    events.push({kind:'move',seat:caster,from:to,to:behind,pieceSeat:q.seat,spellId});
   }
   delete board[from];board[to]={...p,moved:true};clearEp(p.id);
   events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId});
  }else if(a.operation==='absorbGuard'){
   if(from!==to||p?.seat!==caster||isInvocation(p)||['k','q'].includes(p.type)||hasAbsorb(g,caster))return null;
   grantStatus(p,caster,'absorb','source-start',3);
  }else if(a.operation==='adjacentRangeCap'){
   if(from!==to||p?.seat!==caster||p.type==='k'||isInvocation(p))return null;
   const targets=warcryTargets(g,caster,KIT_CONTEXT,from);if(!targets.length)return null;
   for(const q of targets)grantStatus(q,caster,'warcryCap','victim-end',1,1);
  }else if(a.operation==='protectedTransfer'){
   if(p?.seat!==caster||['k','q'].includes(p.type)||isInvocation(p)||!available(g,to))return null;
   delete board[from];board[to]={...p,moved:true};clearEp(p.id);
   events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId});grantStatus(p,caster,'invulnerable','source-start',2);
  }else if(a.operation==='mirrorGuard'){
   if(!mirrorTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   forcedStep(from,to,caster,spellId);grantStatus(p,caster,'frontGuard','source-start',2);
  }else if(a.operation==='bloodlettingMove'){
   if(!bloodlettingAllowed(g,caster,KIT_CONTEXT,intent))return null;
   const square=intent.sacrifice,victim=board[square];delete board[square];clearEp(victim.id);delete effects[victim.id];if(statusBook)delete statusBook[victim.id];
   events.push({kind:'destroy',seat:caster,spellId,from:square,piece:{...victim},sacrifice:true});
   forcedStep(from,to,caster,spellId);
  }else if(a.operation==='talonsPair'){
   const targets=talonsTargets(g,caster,KIT_CONTEXT);if(!targets.includes(from)||!targets.includes(to))return null;
   for(const target of from===to?[p]:[p,q])grantStatus(target,caster,'talons','victim-end',2);
  }else if(a.operation==='coilPull'){
   if(!coilPairs(g,caster,KIT_CONTEXT).some(([a,b])=>a===from&&b===to))return null;
   forcedStep(to,from,caster,spellId);
  }else if(a.operation==='cathodeStep'){
   if(!cathodeTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   forcedStep(from,to,caster,spellId);grantStatus(p,caster,'cathode','victim-end',3);
  }else if(a.operation==='rotorChain'){
   if(from!==to)return null;const chain=rotorChain(g,caster,KIT_CONTEXT,from);if(!chain.length)return null;
   grantStatus(board[from],caster,'immobile','victim-end',1);
   for(const square of chain.slice(1))grantStatus(board[square],caster,'noCapture','victim-end',1);
  }else if(a.operation==='smitePush'){
   if(from!==to)return null;const dest=smiteDestination(g,caster,KIT_CONTEXT,from);if(!dest)return null;
   forcedStep(from,dest,caster,spellId);smiteId=p.id;
  }else if(a.operation==='hallowedLand'){
   if(from!==to||!blessedZones)return null;const cells=hallowedCells(g,caster,KIT_CONTEXT,from);if(!cells.length)return null;
   for(const w of blessedZones.filter(w=>w.owner===caster&&!cells.includes(w.square)))events.push({kind:'blessed-removed',seat:caster,square:w.square,reason:'replaced'});
   blessedZones=blessedZones.filter(w=>w.owner!==caster);
   for(const square of cells){if(ice?.[square]){events.push({kind:'ice-purged',seat:caster,square,source:ice[square].owner});delete ice[square];}if(fires?.[square]){events.push({kind:'fire-purged',seat:caster,square,source:fires[square].owner});delete fires[square];}
    if(corrosion?.[square]&&enemy(g,caster,corrosion[square].owner)){events.push({kind:'corrosion-purged',seat:caster,square,source:corrosion[square].owner});delete corrosion[square];}
    blessedZones.push({owner:caster,square,expiresAt:g.turns[caster]+3});events.push({kind:'blessed-placed',seat:caster,square});}
  }else if(a.operation==='reckoningArea'){
   if(from!==to)return null;const targets=reckoningTargets(g,caster,KIT_CONTEXT,from);if(!targets.length)return null;
   for(const target of targets)grantStatus(target,caster,'immobile','victim-end',1);
  }else if(a.operation==='balefireRetreat'){
   if(!balefireTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;const dest=retreat(g,caster,KIT_CONTEXT,to);if(dest)forcedStep(to,dest,caster,spellId);else grantStatus(q,caster,'noCapture','victim-end',1);
  }else if(a.operation==='pillageGuard'){
   if(!pillageTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;const protectedTarget=hasProtection(g,q,to);if(protectedTarget)purgeProtection(q,to,caster);grantStatus(p,caster,'typedGuard','source-start',2,protectedTarget?['p','n','b','r']:['p','n','b']);
  }else if(a.operation==='grantAegis'){
   const targets=aegisTargets(g,caster,KIT_CONTEXT,from);if(from!==to||targets===null)return null;grantStatus(p,caster,'invulnerable','source-start',2);grantStatus(p,caster,'aegisLock','source-start',2);for(const target of targets)grantStatus(board[target],caster,'aegisCap','victim-end',1,1);
  }else if(a.operation==='axiosRetreat'){
   if(!axiosTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   const dest=retreat(g,caster,KIT_CONTEXT,to);if(dest)forcedStep(to,dest,caster,spellId);else grantStatus(q,caster,'immobile','victim-end',1);
  }else if(a.operation==='tharrosPurge'){
   if(from!==to||!tharrosTargets(g,caster,KIT_CONTEXT).includes(to))return null;
   if(hasProtection(g,q,to))purgeProtection(q,to,caster);
   const dest=retreat(g,caster,KIT_CONTEXT,to);if(dest)forcedStep(to,dest,caster,spellId);else grantStatus(q,caster,'noCapture','victim-end',1);
  }else if(a.operation==='lastStandFile'){
   const plan=lastStandPlans(g,caster,KIT_CONTEXT).find(x=>sameIntent(x.intent,intent));if(!plan)return null;
   if(plan.pawn){const victim=board[plan.pawn];delete board[plan.pawn];clearEp(victim.id);delete effects[victim.id];if(statusBook)delete statusBook[victim.id];events.push({kind:'destroy',seat:caster,spellId,from,to:plan.pawn,piece:{...victim}});}
   for(const [src,dest] of plan.moves)forcedStep(src,dest,caster,spellId);
  }else if(a.operation==='grantShuriken'){
   if(!shurikenTargets(g,caster,KIT_CONTEXT,from).includes(to))return null;
   grantStatus(q,caster,'noAdvance','victim-end',2);
  }else if(a.operation==='grantSmoke'){
   if(from!==to||p?.seat!==caster||['k','q'].includes(p.type)||isInvocation(p))return null;
   grantStatus(p,caster,'smoke','source-start',2);
  }else if(a.operation==='fatalTeleport'){
   const plan=fatalTeleportTargets(g,caster,KIT_CONTEXT,from).find(x=>x.to===to);if(!plan)return null;
   forcedStep(from,plan.dest,caster,spellId);grantStatus(q,caster,'immobile','victim-end',1);
  }else if(a.operation==='grantElude'){
   if(from!==to||p?.seat!==caster||['k','q'].includes(p.type)||isInvocation(p))return null;
   grantStatus(p,caster,'elude','source-start',2);spendRestraint(caster,1);
  }else if(a.operation==='lullNeighbors'){
   if(from!==to)return null;const targets=lullTargets(g,caster,KIT_CONTEXT,from);if(!targets.length)return null;
   for(const target of targets)grantStatus(target,caster,'immobile','victim-end',1);
   spendRestraint(caster,targets.length);
  }else if(a.operation==='sereneRetreat'){
   const plan=serenePlan(g,caster,KIT_CONTEXT,from,to);if(!plan)return null;
   for(const [src,dest] of plan.moves){const target=board[src];delete board[src];board[dest]={...target,moved:true};clearEp(target.id);events.push({kind:'move',seat:caster,from:src,to:dest,pieceSeat:target.seat,spellId});}
   for(const square of plan.freeze)grantStatus(board[square],caster,'immobile','victim-end',2);
  }else if(a.operation==='grantSplinter'){
   if(from!==to||p?.seat!==caster||['k','q'].includes(p.type)||isInvocation(p))return null;
   grantStatus(p,caster,'typedGuard','source-start',2,['p']);
  }else if(a.operation==='placeGlass'){
   if(!glassWalls||!vitrifyPairs(g,caster,KIT_CONTEXT).some(([x,y])=>x===from&&y===to))return null;
   for(const square of [from,to].sort()){glassWalls.push({owner:caster,square,expiresAt:g.turns[caster]+2});events.push({kind:'glass-placed',seat:caster,square});}
  }else if(a.operation==='shatterWalls'||a.operation==='shatterCut'){
   const plan=shatterPlans(g,caster,KIT_CONTEXT).find(x=>x.operation===a.operation&&sameIntent(x.intent,intent));if(!plan)return null;
   if(plan.destroy){const victim=board[plan.destroy];delete board[plan.destroy];clearEp(victim.id);delete effects[victim.id];if(statusBook)delete statusBook[victim.id];events.push({kind:'destroy',seat:caster,spellId,from,to:plan.destroy,piece:{...victim}});}
   for(const square of plan.freeze)grantStatus(board[square],caster,'immobile','victim-end',1);
   if(plan.remove.length){
    glassWalls=glassWalls.filter(w=>w.owner!==caster);
    for(const square of plan.remove)events.push({kind:'glass-broken',seat:caster,square});
    for(const [,target] of adjacentHostiles({...g,board},caster,KIT_CONTEXT,plan.remove))grantStatus(target,caster,'noCapture','victim-end',1);
   }
  }else if(a.operation==='areaImmobilize'){
   if(from!==to||p?.seat!==caster)return null;
   const targets=stompTargets(g,caster,KIT_CONTEXT,from);if(!targets.length)return null;
   for(const [,q] of targets)grantStatus(q,caster,'immobile','victim-end',1);
  }
  else if(a.operation==='forcedTransferNoCapture'||a.operation==='stripRangePair'||a.operation==='globalAdjacentNoCapture'){
   if(!statusBook)return null;
   const hostile=x=>x&&x.type!=='k'&&!isInvocation(x)&&enemy(g,caster,x.seat),grant=(target,kind,value)=>{
    grantStatus(target,caster,kind,'victim-end',1,value);
   };
   if(a.operation==='forcedTransferNoCapture'){
    if(!hostile(p)||p.type!=='p'||!forceAllowed(g,p)||!available(g,to,p.seat)||!pawnLanding(p,to))return null;
    delete board[from];board[to]={...p,moved:true};clearEp(p.id);
    events.push({kind:'move',seat:caster,from,to,pieceSeat:p.seat,spellId});if(jade?.wells.some(w=>w.owner===p.seat))afterJadeWell.push(()=>grant(p,'noCapture',true));else grant(p,'noCapture',true);
   }else if(a.operation==='stripRangePair'){
    if(!hostile(p)||!hostile(q))return null;
    for(const target of from===to?[p]:[p,q]){
     purgeProtection(target,target===p?from:to,caster);
     grant(target,'rangeReduction',1);
    }
   }else{
    if(from!==to||p?.seat!==caster||p.type!=='k')return null;
    const targets=Object.entries(board).filter(([s,target])=>hostile(target)&&ORTH.some(([dx,dy])=>board[offset(s,dx,dy)]?.seat===target.seat&&!isInvocation(board[offset(s,dx,dy)])));
    if(!targets.length)return null;
    for(const [,target] of targets)grant(target,'noCapture',true);
   }
  }else return null;
 }else if(intent.kind==='bonus'){
  if(a.operation==='folliePop'&&intent.bonusId==='balloonPop'){
   const seat=g.turn;if(p?.seat!==seat||p.type!=='k'||intent.from!==intent.to)return null;const entries=follieBalloons.filter(e=>e.owner===seat),protect=g.active.filter(c=>c===seat||!fourIsCheck(g,c));const returned=returnBalloonGroup(stockView(),entries,true,protect,KIT_CONTEXT);if(!returned)return null;updateStock(returned.view);for(const l of returned.landed){inkAround(l.square,l.owner,true);events.push({kind:'balloon-returned',seat:l.owner,square:l.square,pieceId:l.pieceId,bonus:true});}progress=true;
  }else if(a.operation==='proteaRecall'&&intent.bonusId==='anchorRecall'){
   const seat=g.turn;if(anchorRecallTarget(g,seat,KIT_CONTEXT,intent.from)!==intent.to)return null;delete board[intent.from];board[intent.to]={...p,moved:true};clearEp(p.id);proteaState[seat].anchor=null;statusBook=purgeAnchorRecall(statusBook,p.id);if(rifts?.[p.id]){delete rifts[p.id];events.push({kind:'rift-exit',seat,pieceId:p.id,reason:'anchorRecall'});}if(effects[p.id]?.blind){delete effects[p.id].blind;if(!Object.keys(effects[p.id]).length)delete effects[p.id];}if(spores)delete spores[p.id];progress=true;events.push({kind:'bonus',bonusId:'anchorRecall',seat,from:intent.from,to:intent.to,pieceId:p.id});
  }else if(a.operation==='willoRecall'){
   if(intent.bonusId!=='willoRecall'||recallTarget(g,g.turn,KIT_CONTEXT,intent.from)!==intent.to)return null;delete board[intent.from];board[intent.to]={...p,moved:true};clearEp(p.id);delete wisp.markers[p.id];progress=true;events.push({kind:'bonus',bonusId:'willoRecall',seat:p.seat,from:intent.from,to:intent.to,pieceId:p.id});
  }else if(a.operation==='orbmove'){const caster=g.turn,orb=novaOrbs?.[caster];if(intent.bonusId!=='orbmove'||!orb||intent.from!==orb.square||!orbTargets(g,caster,KIT_CONTEXT).includes(intent.to))return null;const victim=board[intent.to];delete novaOrbs[caster];if(victim){delete board[intent.to];clearEp(victim.id);if(effects)delete effects[victim.id];if(statusBook)delete statusBook[victim.id];events.push({kind:'destroy',seat:caster,spellId:'orbmove',from:intent.from,to:intent.to,piece:{...victim}});}progress=true;events.push({kind:'bonus',bonusId:'orbmove',seat:caster,from:intent.from,to:intent.to});}
  else if(a.operation==='emberFireBonus'&&intent.bonusId==='fireball'){
   const seat=g.turn;if(intent.from!==intent.to||!emberBonusReady(g,seat)||!canPlaceDecoy(g,intent.to))return null;ignite(intent.to,seat,2);emberState[seat].bonus--;emberState[seat].bonusAt=g.turns[seat];progress=true;events.push({kind:'bonus',bonusId:'fireball',seat,from:intent.from,to:intent.to});
  }else{
   if(a.operation!=='thornstep'||intent.bonusId!=='thornstep'||!thornStepTargets(g,g.turn,KIT_CONTEXT,intent.from).includes(intent.to))return null;
   delete board[intent.from];board[intent.to]={...p,moved:true};clearEp(p.id);statusBook=consumeThorn(statusBook,p.id);progress=true;
   events.push({kind:'bonus',bonusId:'thornstep',seat:p.seat,from:intent.from,to:intent.to,pieceId:p.id});
  }
 }else if(intent.kind==='breach'){
  const corner=obstacleCluster(g,intent.to);if(!corner)return null;
  obstacles[corner]--;progress=true;
  events.push({kind:'breach',seat:p.seat,from:intent.from,to:intent.to,corner,hp:obstacles[corner]});
 }else if(intent.kind==='zipline'){
  if(!p||ziplineExit(g,g.turn,intent.from,p)!==intent.to)return null;
  delete board[intent.from];board[intent.to]={...p,moved:true};clearEp(p.id);progress=true;
  events.push({kind:'zipline',seat:p.seat,from:intent.from,to:intent.to,pieceId:p.id});
 }else if(intent.kind==='teleport'){
  // Neither capture nor pawn advance: moving through a relay consumes a turn.
  if(p.type==='k'||!available(g,intent.to)||mapPortals[g.topology].get(intent.from)!==intent.to)return null;
  delete board[intent.from];board[intent.to]={...p,moved:true};
  events.push({kind:'teleport',seat:p.seat,from:intent.from,to:intent.to});
 }else{
  const target=a.ep?.square??a.spring?.entry??intent.to,victim=board[target],sacrifice=effigySacrifice(g,p,victim,target,KIT_CONTEXT);
  if(sacrifice){const e=board[sacrifice];delete board[sacrifice];delete effects[e.id];if(statusBook)delete statusBook[e.id];if(p.type!=='k')grantStatus(p,e.seat,'follieInk','source-start',2);progress=true;events.push({kind:'effigy-sacrificed',seat:e.seat,square:sacrifice,pieceId:e.id,protectedId:victim.id});
  }else if(merulinaRebound(victim)){
   const {logical,...rest}=victim;board[target]={...rest,type:'n'};merulinaDissipated[victim.seat]=true;progress=true;events.push({kind:'effect',effect:'merulinaDissipated',seat:victim.seat,pieceId:victim.id,source:p.seat,from:intent.from,to:intent.to});
  }else if(absorbsCapture(g,p,victim)){
   const halo=statusAt(statusBook,g,victim.id,'halo').length>0;
   statusBook=halo?consumeHalo(statusBook,victim.id):consumeAbsorb(statusBook,victim.id);if(!halo&&victim.golemGuard)board[target]={...victim,golemGuard:false};if(a.ep)clearEp(victim.id);progress=true;
   events.push({kind:'effect',effect:halo?'haloConsumed':'absorbConsumed',pieceId:victim.id,seat:victim.seat,source:p.seat,from:intent.from,to:intent.to});
   if(halo&&p.type!=='k')grantStatus(p,victim.seat,'immobile','victim-end',2);
  }else if(evadesCapture(g,p,victim)){xakuUsed[victim.seat]=true;progress=true;events.push({kind:'effect',effect:'xakuEvade',seat:victim.seat,source:p.seat,pieceId:victim.id,from:intent.from,to:intent.to});}
  else{
  const {slide,land}=a.spring??normalLanding(g,p,intent.from,intent.to,a),nominal=a.spring?.end??intent.to;
  if(victim){let savedAt=null;if(twin(victim)&&wukongUsed?.[victim.seat]===false&&enemy(g,p.seat,victim.seat)){const trial={...board};delete trial[intent.from];delete trial[target];trial[land]={...p,type:intent.promotion??p.type,moved:true};savedAt=twinReturn(g,KIT_CONTEXT,trial,victim,p.seat,g.mode==='teams'&&fourIsCheck(g,partner(p.seat)));}capture(target,victim,undefined,land,savedAt);}
  delete board[intent.from];
  board[nominal]={...p,moved:true};
  if(slide!==nominal){if(p.type==='k'&&fourIsCheck({...g,board},p.seat))return null;delete board[nominal];board[slide]={...p,moved:true};clearEp(p.id);}
  if(land!==slide){if(p.type==='k'&&fourIsCheck({...g,board},p.seat))return null;delete board[slide];board[land]={...p,moved:true};clearEp(p.id);}
  board[land]={...p,type:intent.promotion??p.type,moved:true,...(golemEarned?{golemUsed:true,golemGuard:true}:{})};
  if(savedTwin)board[savedTwin.square]={...savedTwin.piece};
  events.push({kind:'move',seat:p.seat,from:intent.from,to:intent.to,...(land!==intent.to?{landing:land}:{}),...(a.spring?{springEntry:a.spring.entry}:{}),...(intent.promotion?{promotion:intent.promotion}:{}),...(a.ep?{enPassant:a.ep.pawnId}:{})});
  if(slide!==nominal)events.push({kind:'ice-slide',seat:p.seat,pieceId:p.id,from:nominal,to:slide,source:g.ice[nominal].owner});
  if(land!==slide)events.push({kind:'wormhole-transfer',seat:p.seat,pieceId:p.id,from:slide,to:land,source:novaPortalAt(g,slide).owner});
  if(a.castle){
   const rook=board[a.castle.rookFrom];delete board[a.castle.rookFrom];board[a.castle.rookTo]={...rook,moved:true};
   events.push({kind:'castle',seat:p.seat,rookFrom:a.castle.rookFrom,rookTo:a.castle.rookTo});renewalMoves.push([rook,a.castle.rookTo]);
  }
  renewalMoves.push([p,land]);
  if(frontierShield&&own(frontierShield,p.seat)&&!frontierShield[p.seat]&&!isInvocation(p)&&['n','b'].includes(p.type)&&localRank(p.seat,intent.from)<=7&&localRank(p.seat,land)>=8){frontierShield[p.seat]=true;const react=()=>{grantStatus(board[land],p.seat,'absorb','source-start',3);events.push({kind:'frontier-shield',seat:p.seat,pieceId:p.id});};if(jade?.wells.some(w=>w.square===land&&enemy(g,w.owner,p.seat)))afterJadeWell.push(react);else react();progress=true;}
  if(p.type==='p')progress=true;
  if(a.double&&!a.spring){if(board[land].type==='p'&&land===intent.to&&slide===intent.to)ep[p.seat]={owner:p.seat,pawnId:p.id,square:intent.to,passed:a.passed};if(kit(g,p.seat)==='nezha'&&canIgnite(g,a.passed,p.seat))ignite(a.passed,p.seat);}
  }
 }
 if(vaubanTiles&&Object.keys(g.vaubanTiles).length){const original=new Map(Object.entries(g.board).map(([s,p])=>[p.id,s]));const raw=new Map();for(const e of events)if(e.kind==='move'&&e.from&&e.to&&g.board[e.from])raw.set(g.board[e.from].id,e.to);for(const [square,u] of Object.entries(board)){const src=original.get(u.id);if(!src||decompositionRestored?.has(u.id)||savedTwin?.piece.id===u.id||src===square&&!raw.has(u.id))continue;const dest=raw.get(u.id)??square,delta=xy(dest).map((v,i)=>v-xy(src)[i]),n=Math.max(...delta.map(Math.abs));const isJump=['teleport','zipline','bonus'].includes(intent.kind)||['transposition','chakram','fatalteleport','sandstorm','tornado','raksh','ulfrun','reave','mercy','silky','hakchum','cloud','clash','pacify','prism'].includes(intent.spellId)||intent.kind==='move'&&u.type==='n'||a.operation==='swap'||!(delta[0]===0||delta[1]===0||Math.abs(delta[0])===Math.abs(delta[1]));let path=isJump?[dest]:Array.from({length:n},(_,i)=>offset(src,Math.sign(delta[0])*(i+1),Math.sign(delta[1])*(i+1)));if(a.bendFrom&&u.id===p?.id)path=[...linePath(src,a.bendFrom),...linePath(a.bendFrom,dest)];if(intent.spellId==='speed'&&u.id===p?.id){const step=offset(src,...FORWARD[u.seat]);path=step===dest?[dest]:[step,dest];}for(const t of path){if(bastilleBlocks(g,t,u.seat))return null;if(vaubanTiles[t]?.kind==='mine'&&enemy(g,u.seat,vaubanTiles[t].owner)){if(t!==dest)return null;events.push({kind:'mine-triggered',seat:u.seat,source:vaubanTiles[t].owner,square:t,pieceId:u.id});delete vaubanTiles[t];progress=true;}}}}
 if(oraxia&&(intent.kind==='spell'||intent.kind==='bonus')&&!['mercy','silky','transposition','chakram','fatalteleport','sandstorm','tornado','willoRecall','crush','polarize','pacify','raksh','ulfrun','reave','hakchum','anchorRecall','speed','cloud','clash','prism'].includes(intent.spellId??intent.bonusId)){
  const old=new Map(Object.entries(g.board).map(([s,p])=>[p.id,{s,p}]));for(const [s,p] of Object.entries(board)){const before=old.get(p.id);if(before&&!decompositionRestored?.has(p.id)&&savedTwin?.piece.id!==p.id&&before.s!==s&&webIntermediate(g,before.p,before.s,s))return null;}
 }
 if(koumei&&(intent.kind==='spell'||intent.kind==='bonus')&&!['transposition','chakram','fatalteleport','sandstorm','tornado','willoRecall','crush','polarize','pacify','raksh','ulfrun','anchorRecall','speed','reave','mercy','silky','hakchum','cloud','clash','prism'].includes(intent.spellId??intent.bonusId)){
  const old=new Map(Object.entries(g.board).map(([s,p])=>[p.id,{s,p}]));for(const [s,p] of Object.entries(board)){const before=old.get(p.id);if(before&&!decompositionRestored?.has(p.id)&&savedTwin?.piece.id!==p.id&&before.s!==s&&linePath(before.s,s).slice(0,-1).some(t=>threadBarrage(g,t,before.p,KIT_CONTEXT)))return null;}
 }
 if(ice&&(intent.kind==='spell'||intent.kind==='bonus')&&!['willoRecall','proteaRecall','brotherClash','folliePerspective','folliePop'].includes(a.operation)&&!['transposition','chakram','fatalteleport','sandstorm','tornado','hakchum','wrath','silky'].includes(intent.spellId)){
  const oldSquares=new Map(Object.entries(g.board).map(([s,u])=>[u.id,s])),slips=[];const view={...g,board,ice,iceWalls,stoneWalls,alchemical,fires,blessedZones,statusBook};
  for(const [s,u] of Object.entries(board)){const from=oldSquares.get(u.id);if(!from||from===s)continue;const dir=intent.spellId==='speed'?offset(from,...FORWARD[u.seat]):from;const to=iceDestination(view,u,from,s,board,true,dir,a.operation==='resonatorMove'&&u.id===p?.id);if(to!==s)slips.push({from:s,to,u});}
  for(const {from,to,u} of slips)if(slips.filter(x=>x.to===to).length===1&&!board[to]){delete board[from];board[to]=u;clearEp(u.id);events.push({kind:'ice-slide',seat:u.seat,pieceId:u.id,from,to,source:ice[from].owner});}
 }
 if(novaPortals?.length&&(intent.kind==='spell'||intent.kind==='bonus')&&!['willoRecall','proteaRecall','brotherClash','folliePerspective','folliePop'].includes(a.operation)&&!['transposition','chakram','fatalteleport','sandstorm','tornado','hakchum','wrath','silky'].includes(intent.spellId)){const oldSquares=new Map(Object.entries(g.board).map(([s,u])=>[u.id,s]));const moved=Object.entries(board).filter(([s,u])=>oldSquares.has(u.id)&&oldSquares.get(u.id)!==s);const view={...g,board,novaPortals,novaOrbs,alchemical,fires,blessedZones,statusBook};for(const [s,u] of moved){const to=novaDestination(view,u,s,board,a.operation==='resonatorMove'&&u.id===p?.id);if(to!==s){delete board[s];board[to]=u;clearEp(u.id);events.push({kind:'wormhole-transfer',seat:u.seat,pieceId:u.id,from:s,to,source:novaPortalAt(view,s).owner});}}}
 if(razorArrival?.target){const caster=g.turn,dest=Object.entries(board).find(([,unit])=>unit.id===razorArrival.id)?.[0],src=razorArrival.target,target=board[src],dir=ORTH.find(([dx,dy])=>offset(dest,dx,dy)===src),view={...g,board,ice,iceWalls,novaPortals,novaOrbs,alchemical,fires,blessedZones,cages,statusBook};
  if(dir&&target&&target.type!=='k'&&enemy(g,caster,target.seat)&&(forceAllowed(view,target)||target.token==='shadow'&&target.seat!==null&&!statusAt(view.statusBook,view,target.id,'forceImmune').length&&!statusAt(view.statusBook,view,target.id,'petrified').length&&!fourKitRule(view,target.seat)?.hooks.blocksForce?.(view,target,caster,KIT_CONTEXT))){const to=offset(src,...dir);if(available(view,to,target.seat)&&pawnLanding(target,to)&&cageAllows(view,target,src,to,KIT_CONTEXT,false)&&!corrosionStops(view,target,to)){const trial={...board};delete trial[src];trial[to]=target;const afterPush={...view,board:trial};let final=iceDestination(afterPush,target,src,to,trial,true);if(final!==to){delete trial[to];trial[final]=target;}const exit=novaDestination({...afterPush,board:trial},target,final,trial);if(!corrosionStops(view,target,exit)){forcedStep(src,to,caster,'razorwhirl');if(final!==to){delete board[to];board[final]={...target,moved:true};events.push({kind:'ice-slide',seat:target.seat,pieceId:target.id,from:to,to:final,source:ice[to].owner});}if(exit!==final){delete board[final];board[exit]={...target,moved:true};events.push({kind:'wormhole-transfer',seat:target.seat,pieceId:target.id,from:final,to:exit,source:novaPortalAt(view,final).owner});}}}}
 }
 if(infernalisId){const dest=Object.keys(board).find(s=>board[s].id===infernalisId);if(dest)for(const [dx,dy] of ORTH){const t=board[offset(dest,dx,dy)];if(t&&t.type!=='k'&&(!isInvocation(t)||t.token==='shadow')&&enemy(g,g.turn,t.seat))grantStatus(t,g.turn,'sulfurMark','source-start',2);}}
 if(resonatorLanding&&board[resonatorLanding.to]?.id!==resonatorLanding.id)return null;
 if(kit(g,g.turn)==='mirage'&&p?.seat===g.turn&&p.type==='q'&&!p.logical&&!isInvocation(p)){const queenAt=Object.keys(board).find(s=>board[s].id===p.id);if(queenAt&&queenAt!==intent.from){const view={...g,board,ice,iceWalls,alchemical,fires,novaPortals,blessedZones,statusBook,effects,cages};for(const step of followClones({...view,board:g.board},KIT_CONTEXT,board,intent.from,queenAt,g.turn,g.mode==='teams'&&fourIsCheck(g,partner(g.turn)),intent.spellId==='prism'?g.board[intent.to]?.id:null))events.push({kind:'clone-follow',seat:g.turn,...step});}}
 if(vaubanTiles)for(const [square,u] of Object.entries(board)){if(decompositionRestored?.has(u.id)||savedTwin?.piece.id===u.id||g.board[square]?.id===u.id)continue;if(bastilleBlocks(g,square,u.seat))return null;const tile=vaubanTiles[square];if(tile?.kind==='mine'&&enemy(g,u.seat,tile.owner)&&Object.values(g.board).some(p=>p.id===u.id)){delete vaubanTiles[square];progress=true;events.push({kind:'mine-triggered',seat:u.seat,source:tile.owner,square,pieceId:u.id});}}
 if(perspectiveId){const dest=Object.keys(board).find(t=>board[t].id===perspectiveId);if(dest)inkAround(dest,g.turn,false);}
 for(const args of pendingIceImmobilizations)grantStatus(...args,true);
 if(brotherState){pruneBrothers({...g,follieBalloons},board,brotherState);const caster=g.turn,t=brotherState.teams[caster];if(t&&(intent.kind==='move'&&brother(p)&&p.logical===g.brotherState.teams[caster]?.active||['brotherEjection','brotherSanctuary','brotherClash'].includes(a.operation))){const pair=brothersOf(board,caster),src=Object.entries(pair).find(([kind])=>kind!==t.active)?.[1],unit=board[src];
  const view={...g,board,obstacles,brotherState,statusBook,effects,ice,iceWalls,novaPortals,novaOrbs,alchemical,fires,glassWalls,pillars,noStops,cages,blessedZones,gloom,novaSlow,disarms,titaniaState,rifts,merulinaDissipated};
  if(unit&&!statusAt(statusBook,view,unit.id,'immobile').length&&!statusAt(statusBook,view,unit.id,'petrified').length&&!blinded(view,unit)&&g.active.every(c=>!fourIsCheck(view,c))){
   for(const to of autonomousChoices(view,caster,KIT_CONTEXT,src)){const trial={...board};delete trial[src];trial[to]={...unit,moved:true};const slide=iceDestination({...view,board:trial},unit,src,to,trial,true);if(slide!==to){delete trial[to];trial[slide]={...unit,moved:true};}let final=novaDestination({...view,board:trial},unit,slide,trial);if(final===src)final=slide;if(final!==slide){delete trial[slide];trial[final]={...unit,moved:true};}if(statusAt(statusBook,view,unit.id,'talons').some(row=>localRank(row.source,final)<localRank(row.source,src))||noStop(view,final,unit.seat)||!lanternAllows(view,unit,src,final)||g.active.some(c=>fourIsCheck({...view,board:trial},c)))continue;
    delete board[src];board[final]={...unit,moved:true};events.push({kind:'autonomous-step',seat:caster,pieceId:unit.id,from:src,to,...(final!==to?{landing:final}:{})});if(slide!==to)events.push({kind:'ice-slide',seat:caster,pieceId:unit.id,from:to,to:slide,source:ice[to].owner});if(final!==slide)events.push({kind:'wormhole-transfer',seat:caster,pieceId:unit.id,from:slide,to:final,source:novaPortalAt(view,slide).owner});break;}
  }
 }}

 if(merulinaDissipated&&intent.kind!=='bonus'){
  const old=new Map(Object.entries(g.board).map(([s,u])=>[u.id,s]));
  for(const [s,u] of Object.entries(board))if(u.seat===g.turn&&u.type!=='k'&&(old.has(u.id)&&(old.get(u.id)!==s||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===u.id))||events.some(e=>['revive','shadow-summoned','nekros-shadow-revived'].includes(e.kind)&&e.piece?.id===u.id))){
   for(const [dx,dy] of ORTH){const anchor=board[offset(s,dx,dy)];if(anchor&&enemy(g,u.seat,anchor.seat)&&statusAt(statusBook,{...g,board},anchor.id,'aqualames').length)grantStatus(u,anchor.seat,'noCapture','victim-end',2);}
  }
 }
 if(narinArrival){const caster=g.turn,dest=Object.entries(board).find(([,u])=>u.id===narinArrival.id)?.[0];if(!dest)return null;const view={...g,board,ice,iceWalls,novaPortals,novaOrbs,alchemical,fires,blessedZones,statusBook};const spellId=intent.spellId,targets=spellId==='neote'?[firstNeoteHit(view,caster,KIT_CONTEXT,dest)].filter(Boolean):hakchumNeighbors(view,caster,KIT_CONTEXT,dest);
  for(const s of targets){const target=board[s];purgeProtection(target,s,caster);grantStatus(target,caster,'givre','source-start',2);if(spellId==='neote')grantStatus(target,caster,'noCapture','victim-end',1);else if(!blocksImmobilization({...g,board,statusBook},target,caster))grantStatus(target,caster,'immobile','victim-end',1,true,true);}
  if(!narinArrival.charged)narinMeter(caster,narinIce[caster]+targets.length);
 }
 if(landslideArrival){const dest=Object.entries(board).find(([,unit])=>unit.id===landslideArrival.id)?.[0],view={...g,board,ice,iceWalls,stoneWalls,alchemical,fires,blessedZones,statusBook};if(!dest)return null;const hit=landslideHit(view,g.turn,KIT_CONTEXT,landslideArrival.from,landslideArrival.chosen,dest);if(hit&&!blocksImmobilization(view,board[hit],g.turn))grantStatus(board[hit],g.turn,'immobile','victim-end',1,true,true);}
 if(smiteId){const dest=Object.entries(board).find(([,u])=>u.id===smiteId)?.[0];for(const [dx,dy] of ORTH){const target=board[offset(dest,dx,dy)];if(target?.type==='p'&&!isInvocation(target)&&enemy(g,g.turn,target.seat))grantStatus(target,g.turn,'noCapture','victim-end',1);}}
 // Talons is a restriction on voluntary displacement, not on attacks.
 // Compare actual stable piece positions, so shield bounces and sacrifice
 // do not masquerade as movement, and forced own-pawn Rhino pushes are exempt.
 if(g.statusBook&&Object.values(g.kits??{}).includes('garuda')){
  for(const [src,unit] of Object.entries(g.board))if(unit.seat===g.turn&&ownForced!==unit.id){
   const marks=statusAt(g.statusBook,g,unit.id,'talons');if(!marks.length)continue;
   const dest=Object.entries(board).find(([,v])=>v.id===unit.id)?.[0];
   if(dest&&marks.some(row=>localRank(row.source,dest)<localRank(row.source,src)))return null;
  }
 }
 // The duel cleanses a real arrival before spore contagion and fresh post-move effects.
 if(jade){for(const [id,square] of Object.entries(jade.stripped))if(board[square]?.id!==id||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===id))delete jade.stripped[id];
  const initial=new Map(Object.entries(g.board).map(([s,p])=>[p.id,s]));for(const [square,target] of Object.entries(board)){const tile=jade.wells.find(w=>w.square===square);if(!tile||target.type==='k'||!target.seat||!initial.has(target.id)||initial.get(target.id)===square&&!events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===target.id))continue;if(tile.owner===target.seat){const legacy=effects[target.id];if(legacy?.blind){delete legacy.blind;if(!Object.keys(legacy).length)delete effects[target.id];}statusBook=purgeJade(statusBook,target.id);if(rifts?.[target.id]){delete rifts[target.id];events.push({kind:'rift-exit',seat:target.seat,pieceId:target.id,reason:'jade-cleanse'});}if(spores)delete spores[target.id];events.push({kind:'jade-cleanse',seat:target.seat,square});}else if(enemy(g,tile.owner,target.seat))purgeProtection(target,square,tile.owner);}
 }
 for(const react of afterJadeWell)react();
 if(oraxia){const old=new Map(Object.entries(g.board).map(([s,p])=>[p.id,s]));for(const [id,square] of Object.entries(oraxia.stripped))if(board[square]?.id!==id||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===id))delete oraxia.stripped[id];for(const [square,target] of Object.entries(board)){if(!old.has(target.id)||decompositionRestored?.has(target.id)||savedTwin?.piece.id===target.id||old.get(target.id)===square&&!events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===target.id))continue;const web=webAt({...g,oraxia},square,target,KIT_CONTEXT);if(!web)continue;oraxia.webs=oraxia.webs.filter(w=>w!==web);grantStatus(target,web.owner,'immobile','victim-end',target.seat===g.turn?2:1,true,true);progress=true;events.push({kind:'web-triggered',seat:target.seat,source:web.owner,square,pieceId:target.id});}}
 if(calibanState)for(const [seat,data] of Object.entries(calibanState))data.stripped=data.stripped.filter(id=>Object.values(board).some(unit=>unit.id===id&&unit.seat===seat&&sentient(unit)));
 if(g.cages?.length&&(['remote','destroy','condemnTarget','axiosRetreat','ophidianBite','grantShuriken','neutralizeTarget','chakramTransfer'].includes(a.operation)||intent.spellId==='sleep'||a.ep)){const target=a.ep?.square??(a.operation==='chakramTransfer'?intent.target:intent.to);if(!p||!cageAllows(g,p,intent.from,target,KIT_CONTEXT,false))return null;if(!a.ep){const [x,y]=xy(intent.from),[tx,ty]=xy(target),dx=tx-x,dy=ty-y,n=Math.max(Math.abs(dx),Math.abs(dy));if(!dx||!dy||Math.abs(dx)===Math.abs(dy))for(let k=1;k<n;k++)if(!cageAllows(g,p,intent.from,offset(intent.from,Math.sign(dx)*k,Math.sign(dy)*k),KIT_CONTEXT,false))return null;}}
 if(cages?.length){
  const old=new Map(Object.entries(g.board).map(([s,p])=>[p.id,{square:s,p}]));
  for(const [end,unit] of Object.entries(board)){
   const original=old.get(unit.id);if(!original||decompositionRestored?.has(unit.id)||savedTwin?.piece.id===unit.id)continue;const {square:from,p}=original;
   const chain=events.filter(e=>e.pieceId===p.id&&['ice-slide','wormhole-transfer'].includes(e.kind)),to=chain[0]?.from??end;
   if(from===to&&!chain.length)continue;
   const phase=intent.kind==='move'&&!a.zephyrLateral&&p.seat===g.turn&&p.type==='n'&&!demon(p);
   if(!cageAllows(g,p,from,to,KIT_CONTEXT,phase))return null;
   // Check the physical leg, not the imaginary straight ray after a Wormhole.
   if(!['teleport','zipline','bonus'].includes(intent.kind)&&!['swap','fatalTeleport','dynarTransfer','huntTransfer','reaveTransfer','chakramTransfer','inarosSandstorm','zephyrTornado','hakchumTeleport','brotherClash','folliePerspective'].includes(a.operation)&&!['discharge','cloud'].includes(intent.spellId)&&!(a.bendFrom&&p.id===g.board[intent.from]?.id)&&!(intent.kind==='move'&&p.type==='n'&&!demon(p))){
    const [x,y]=xy(from),[tx,ty]=xy(to),dx=tx-x,dy=ty-y,n=Math.max(Math.abs(dx),Math.abs(dy));
    if(!dx||!dy||Math.abs(dx)===Math.abs(dy))for(let k=1;k<n;k++)if(!cageAllows(g,p,from,offset(from,Math.sign(dx)*k,Math.sign(dy)*k),KIT_CONTEXT,false))return null;
   }
   for(const e of chain)if(!cageAllows(g,p,e.from,e.to,KIT_CONTEXT,false))return null;
  }
 }
 if(noStops||follieBalloons){
  const old=new Map(Object.entries(g.board).map(([s,u])=>[u.id,s]));
  for(const [square,target] of Object.entries(board))if(!decompositionRestored?.has(target.id)&&(old.get(target.id)!==square||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===target.id))&&(noStop({...g,noStops,follieBalloons},square,target.seat)||old.has(target.id)&&corrosionStops(g,g.board[old.get(target.id)],square)))return null;
  if(intent.kind!=='bonus'){
   const ordered=Object.entries(board).filter(([s,u])=>u.seat===g.turn&&u.type==='p'&&!isInvocation(u)&&(old.has(u.id)||intent.spellId==='inferno'||intent.spellId==='shadows'&&nekrosShadow(u))&&(old.get(u.id)!==s||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===u.id))).sort(([a],[b])=>localRank(g.turn,b)-localRank(g.turn,a)||localFile(g.turn,a)-localFile(g.turn,b));
   for(const [square,target] of ordered){if(board[square]?.id!==target.id)continue;const turret=turretFor({...g,board,obstacles,ice,iceWalls,alchemical,fires,glassWalls},g.turn,KIT_CONTEXT,square);if(!turret)continue;const token=board[turret];
    for(const [cell,unit] of [[square,target],[turret,token]]){delete board[cell];clearEp(unit.id);delete effects[unit.id];if(statusBook)delete statusBook[unit.id];if(spores)delete spores[unit.id];}
    progress=true;events.push({kind:'destroy',spellId:'artillery',seat:token.seat,square,piece:{...target}},{kind:'turret-fired',seat:token.seat,square:turret,pieceId:token.id,target:square});
   }
  }
 }
 if(reaps&&intent.kind!=='bonus')for(const [square,target] of Object.entries(board)){const mark=reaps[square];if(mark&&target.seat===g.turn&&target.type!=='k'&&enemy(g,mark.owner,target.seat)&&(Object.values(g.board).some(p=>p.id===target.id)||intent.spellId==='inferno'&&!isInvocation(target))&&g.board[square]?.id!==target.id){grantStatus(target,mark.owner,'noCapture','victim-end',2);delete reaps[square];progress=true;events.push({kind:'reap-triggered',seat:mark.owner,square,pieceId:target.id});}}
 // Light guard follows the current material, preserving source and clock.
 if(danteState&&statusBook)for(const target of Object.values(board))if(statusBook[target.id]?.some(row=>row.kind==='danteLightGuard'))statusBook[target.id]=statusBook[target.id].map(row=>row.kind==='danteLightGuard'?{...row,value:danteGuardTypes(merulina(target)?'r':target.type)}:row);
 if(gloom)for(const id of Object.keys(gloom))if(!Object.values(board).some(p=>p.id===id))delete gloom[id];
 if(spores){
  const oldSquares=new Map(Object.entries(g.board).map(([s,u])=>[u.id,s]));
  for(const [s,u] of Object.entries(board)){const old=oldSquares.get(u.id);if(old&&!decompositionRestored?.has(u.id)&&(old!==s||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===u.id))&&corrosionStops(g,g.board[old],s))return null;}
  const present=new Set(Object.values(board).filter(u=>u.seat!==null).map(u=>u.id));for(const id of Object.keys(spores))if(!present.has(id))delete spores[id];
  if(intent.kind!=='bonus')spreadSpores({...g,board,spores},g.turn,incomingSpores,oldSquares,infect,new Set(events.filter(e=>e.kind==='wormhole-transfer').map(e=>e.pieceId)));
 }
 // Tempo cleanse precedes new Mallet arrival effects, like the source after-move ordering.
 if(ampZones){
  const seat=g.turn,bonus=intent.kind==='bonus',old=new Map(Object.entries(g.board).map(([s,u])=>[u.id,s]));
  if(kit(g,seat)==='octavia'&&g.turns[seat]%2===1&&['move','teleport','zipline'].includes(intent.kind)&&!events.some(e=>['capture','capture-saved','token-captured','nekros-shadow-captured','destroy','decomposition'].includes(e.kind)))for(const [square,target] of Object.entries(board))if(target.seat===seat&&['p','n','b'].includes(g.board[old.get(target.id)]?.type)&&!isInvocation(target)&&old.has(target.id)&&old.get(target.id)!==square){const before=statusBook?.[target.id]?.length??0,hadSpores=!!spores?.[target.id];statusBook=purgeMetronome(statusBook,target.id);if(hadSpores)delete spores[target.id];if(hadSpores||before>(statusBook[target.id]?.length??0))events.push({kind:'effect',effect:'metronome-cleanse',seat,pieceId:target.id});}
  const after={...g,board,ampZones};
  for(const [square,target] of Object.entries(board))if(target.type!=='k'&&!isImmobileInvocation(target)&&target.seat!==null&&old.has(target.id)&&old.get(target.id)!==square){
   if(target.seat===seat)for(const owner of g.active)if(enemy(g,owner,seat)&&inMalletAura(after,owner,square,KIT_CONTEXT))grantStatus(target,owner,'noCapture','victim-end',bonus?1:2);
   if(target.id===resonatorVictim&&inMalletAura(after,seat,square,KIT_CONTEXT))grantStatus(target,seat,'noCapture','victim-end',1);
  }
 }
 for(const [unit,square] of renewalMoves)if(board[square]?.id===unit.id)renewal(unit,square);
 if(pillars?.length)for(const [square,target] of Object.entries(board)){if(target.seat!==g.turn||target.type==='k'||isInvocation(target)||g.board[square]?.id===target.id&&!events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===target.id)||!Object.values(g.board).some(p=>p.id===target.id))continue;for(const source of g.active)if(enemy(g,source,target.seat)&&pillars.some(p=>p.owner===source&&!p.expired&&ORTH.some(([dx,dy])=>offset(p.square,dx,dy)===square)))grantStatus(target,source,'radiation','source-start',2);}
 if(riposteSource&&Object.values(board).some(q=>q.id===p.id))grantStatus(p,riposteSource,'immobile','victim-end',2,true,true);
 if(nokkoState){const prior=new Map(Object.entries(g.board).map(([s,u])=>[u.id,s]));for(const [s,u] of Object.entries(board)){if(u.seat!==g.turn||u.type==='k'||isInvocation(u)||!prior.has(u.id)||prior.get(u.id)===s)continue;for(const [t,h] of Object.entries(board)){if(h.token==='mushroom_amanite'&&activeMushroom(g,h)&&!h.amaniteUsed&&enemy(g,h.seat,u.seat)&&orthNeighbor(KIT_CONTEXT,s,t)){board[t]={...h,amaniteUsed:true};if(!blocksImmobilization({...g,board,statusBook},u,h.seat))grantStatus(u,h.seat,'immobile','victim-end',2,true,true);progress=true;events.push({kind:'amanite-trigger',seat:h.seat,square:t,pieceId:u.id});}}}
 for(const [seat,data] of Object.entries(nokkoState))data.dawnIds=data.dawnIds.filter(id=>Object.values(board).some(p=>p.id===id&&p.seat===seat));}
 if(malletCapture){const attacker=Object.values(board).find(p=>p.id===malletCapture.id);if(attacker)grantStatus(attacker,malletCapture.source,'immobile','victim-end',2);}
 if(cursePairs){const activeIds=new Set(livePieces({...g,grendel,follieBalloons},board).map(unit=>unit.id));for(const pair of Object.values(cursePairs))for(const id of pair.ids)if(!activeIds.has(id))dropCurseFor(id,'endpoint-lost');}
 if(mesmerCapture){const {victim,target,spellId}=mesmerCapture;fourKitRule(g,victim.seat)?.hooks.onCaptured?.({g:{...g,board,statusBook},p,victim,slots,events,enemy,spellId,grantStatus,target,ctx:KIT_CONTEXT});}
 if(tidalLandingRequirement&&board[tidalLandingRequirement.to]?.id!==tidalLandingRequirement.id)return null;
 if(koumei){const old=new Map(Object.entries(g.board).map(([s,p])=>[p.id,{s,p}]));for(const [id,square] of Object.entries(koumei.stripped))if(board[square]?.id!==id||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===id))delete koumei.stripped[id];for(const [square,target] of Object.entries(board)){const before=old.get(target.id);if(!before||decompositionRestored?.has(target.id)||savedTwin?.piece.id===target.id||before.s===square&&!events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===target.id))continue;const transfers=events.filter(e=>e.pieceId===target.id&&['ice-slide','wormhole-transfer'].includes(e.kind)),initial=transfers[0]?.from??square;const jump=['teleport','zipline'].includes(intent.kind)||intent.kind==='move'&&before.p.type==='n'&&!demon(before.p)||['transposition','chakram','fatalteleport','sandstorm','tornado','willoRecall','crush','polarize','pacify','raksh','ulfrun','anchorRecall','reave','mercy','silky','hakchum','cloud','clash','prism'].includes(intent.spellId??intent.bonusId);let path=jump?[initial]:linePath(before.s,initial);if(a.bendFrom&&target.id===p?.id)path=[...linePath(before.s,a.bendFrom),...linePath(a.bendFrom,initial)];if(intent.spellId==='speed'&&target.id===p?.id){const step=offset(before.s,...FORWARD[target.seat]);path=step===initial?[initial]:[step,initial];}const traveled=[...path,...transfers.map(t=>t.to)];for(const t of new Set(traveled)){const thread=threadAt({...g,koumei},t,target,KIT_CONTEXT);if(!thread||thread.mode==='stasis'&&t!==square)continue;koumei.threads=koumei.threads.filter(x=>x!==thread);grantStatus(target,thread.owner,thread.mode==='slow'?'noCapture':'immobile','victim-end',target.seat===g.turn?2:1,true,true);progress=true;events.push({kind:'thread-triggered',seat:target.seat,source:thread.owner,square:t,mode:thread.mode,pieceId:target.id});}}}
 if(floods)for(const [square,target] of Object.entries(board)){const tile=floods[square];if(!tile||decompositionRestored?.has(target.id)||g.board[square]?.id===target.id||target.type==='k'||isInvocation(target)||!enemy(g,tile.owner,target.seat)||kit(g,target.seat)==='hydroid')continue;if(hasProtection({...g,board,statusBook,effects,lokiStripped},target,square))purgeProtection(target,square,tile.owner);if((target.type!=='n'||golem(target)||demon(target)))grantStatus(target,tile.owner,'floodSlow','victim-end',target.seat===g.turn&&intent.kind!=='bonus'?2:1,1);events.push({kind:'flood-arrival',seat:target.seat,source:tile.owner,square,pieceId:target.id});}
 if(grendel)for(const id of Object.keys(grendel.stripped))if(!Object.values(board).some(p=>p.id===id))delete grendel.stripped[id];
 if(emberState)for(const [seat,data] of Object.entries(emberState))if(data.immolationId&&!Object.values(board).some(p=>p.id===data.immolationId&&p.seat===seat&&p.type!=='k'))data.immolationId=null;
 if(proteaState)for(const [seat,data] of Object.entries(proteaState))if(data.anchor&&!Object.values(board).some(p=>p.seat===seat&&p.id===data.anchor.pieceId))data.anchor=null;
 if(intent.kind==='move'&&kit(g,g.turn)==='gauss'&&events.some(e=>{if(e.kind!=='move'&&e.kind!=='castle')return false;const from=e.kind==='castle'?e.rookFrom:e.from,to=e.kind==='castle'?e.rookTo:e.landing??e.to;return validSquare(from)&&validSquare(to)&&Math.max(...xy(from).map((v,i)=>Math.abs(v-xy(to)[i])))>=3;})){for(const [spellId,slot] of Object.entries(slots[g.turn])){const before=slot.readyAt;slot.readyAt=Math.max(slot.unlockAt,g.turns[g.turn]+1,before-1);if(slot.readyAt<before)events.push({kind:'resource',resource:'batteryCD',seat:g.turn,spellId,before,after:slot.readyAt});}}
 if(brotherState)for(const [square,unit] of Object.entries(board))if(brotherState.stripped[unit.id]&&((g.board[square]?.id!==unit.id&&!events.some(e=>e.kind==='balloon-returned'&&e.pieceId===unit.id))||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===unit.id)))delete brotherState.stripped[unit.id];
 if(lokiStripped)for(const [id,square] of Object.entries(lokiStripped))if((board[square]?.id!==id||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===id)))delete lokiStripped[id];
 if(titaniaState){if(g.titaniaState.lanterns.length)for(const [src,unit] of Object.entries(g.board))if(unit.seat===g.turn&&unit.type!=='k'){const dest=Object.keys(board).find(s=>board[s].id===unit.id);if(dest&&src!==dest&&!lanternAllows(g,unit,src,dest))return null;}pruneTitania(g,board,titaniaState);}
 if(rifts){const present=new Set(Object.values(board).filter(p=>p.seat!==null).map(p=>p.id));for(const id of Object.keys(rifts))if(!present.has(id))delete rifts[id];}
 if(wisp)pruneWisp({...g,board,wisp});
 if(prismStripped){for(const e of events)if(e.kind==='wormhole-transfer')delete prismStripped[e.pieceId];prunePrism({...g,board,prismStripped});}
 if(mesaState){const prior=new Map(Object.entries(g.board).map(([s,p])=>[p.id,s])),live=new Set(Object.values(board).filter(p=>p.seat!==null).map(p=>p.id));for(const key of ['moved','ballistic'])for(const id of Object.keys(mesaState[key]))if(!live.has(id))delete mesaState[key][id];const physical=(u,s)=>prior.has(u.id)&&(prior.get(u.id)!==s||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===u.id));if(intent.kind!=='bonus'&&kit(g,g.turn)==='mesa'){for(const [s,u] of Object.entries(board))if(u.seat===g.turn&&u.type==='b'){if(physical(u,s))mesaState.moved[u.id]=true;else delete mesaState.moved[u.id];}if(['move','teleport','zipline'].includes(intent.kind)&&!events.some(e=>['capture','token-captured','venari-captured','golem-captured','capture-saved','decomposition'].includes(e.kind))){for(const [s,u] of Object.entries(board))if(u.seat===g.turn&&physical(u,s)&&mesaState.ballistic[u.id]){delete mesaState.ballistic[u.id];events.push({kind:'ballistic-spent',seat:g.turn,pieceId:u.id});}}}}
 if(bryskoState){const live=new Set(livePieces({...g,grendel,follieBalloons},board).map(p=>p.id));bryskoState.links=bryskoState.links.filter(l=>live.has(l.a)&&live.has(l.b));}
 if(a.operation==='zephyrTornado'&&events.find(e=>e.kind==='zephyr-tornado').transfers.some(t=>board[t.to]?.id!==t.id))return null;
 return {board,obstacles,ep,events,progress,...(follieBalloons?{follieBalloons,follieSketches}:{}),...(grendel?{grendel}:{}),...(cursePairs?{cursePairs}:{}),...(infested?{infested}:{}),...(bryskoState?{bryskoState}:{}),...(urielState?{urielState}:{}),...(calibanState?{calibanState}:{}),...(koumei?{koumei}:{}),...(oraxia?{oraxia}:{}),...(vaubanTiles?{vaubanTiles}:{}),...(brotherState?{brotherState}:{}),...(titaniaState?{titaniaState}:{}),...(merulinaDissipated?{merulinaDissipated}:{}),...(jade?{jade}:{}),...(mesaState?{mesaState}:{}),...(xakuUsed?{xakuUsed}:{}),...(stoneWalls?{stoneWalls}:{}),...(wukongUsed?{wukongUsed}:{}),...(narinIce?{narinIce}:{}),...(rifts?{rifts}:{}),...(ampZones?{ampZones}:{}),...(nokkoState?{nokkoState}:{}),...(proteaState?{proteaState,noStops}:{}),...(templeState?{templeState}:{}),...(pillars?{pillars}:{}),...(shards?{shards,prismStripped}:{}),...(wisp?{wisp}:{}),...(cages?{cages,venariState}:{}),...(floods?{floods}:{}),...(novaPortals?{novaPortals,novaOrbs,novaSlow,novaSpeed}:{}),...(ice?{ice,iceWalls}:{}),...(spores?{spores,corrosion}:{}),...(alchemical?{alchemical}:{}),...(intent.kind==='bonus'?{bonus:true}:{}),...(fires?{fires}:{}),...(effects?{effects,powerSlots:slots}:{}),...(statusBook?{statusBook}:{}),...(ziplinePairs?{ziplinePairs}:{}),...(disarms?{disarms}:{}),...(lokiStripped?{lokiStripped}:{}),...(glassWalls?{glassWalls}:{}),...(restraints?{restraints}:{}),...(blessedZones?{blessedZones}:{}),...(souls?{souls,reaps,gloom}:{}),...(frontierShield?{frontierShield}:{}),...(emberState?{emberState}:{}),...(graves?{graves}:{}),...(danteState?{danteState,stillTurns:{...danteIdle(g,board,g.turn,intent.kind==='bonus',events),...restoredStill,...Object.fromEntries(events.filter(e=>e.kind==='balloon-returned'&&stillStock?.[e.pieceId]!==undefined).map(e=>[e.pieceId,stillStock[e.pieceId]]))}}:{})};
}
function spreadSpores(g,seat,incoming,oldSquares,infect,moved=new Set()){if(!g.spores)return;const entries=Object.entries(g.board).sort(([a],[b])=>a.localeCompare(b));for(const [s,p] of entries){const inf=g.spores[p.id];if(p.seat!==seat||!inf||incoming.has(p.id)||moved.has(p.id)||oldSquares.get(p.id)!==s)continue;const neighbor=entries.find(([t,q])=>q.seat===seat&&q.type!=='k'&&!isInvocation(q)&&(!g.spores[q.id]||g.spores[q.id].count<2)&&KING.some(([dx,dy])=>offset(s,dx,dy)===t));if(neighbor){infect(neighbor[1],inf.owner);incoming.add(neighbor[1].id);}}}
function legalContext(g){
 if(g.result||!g.active.includes(g.turn))return null;
 const seat=g.turn,ally=partner(seat),previousAllyCheck=g.mode==='teams'&&fourIsCheck(g,ally);
 return {seat,ally,previousAllyCheck};
}
function legalDelta(g,a,{seat,ally,previousAllyCheck}){
 const delta=simulate(g,a);if(!delta)return null;
 const after={...g,...(delta.follieBalloons?{follieBalloons:delta.follieBalloons,follieSketches:delta.follieSketches}:{}),...(delta.grendel?{grendel:delta.grendel}:{}),...(delta.cursePairs?{cursePairs:delta.cursePairs}:{}),...(delta.infested?{infested:delta.infested}:{}),...(delta.urielState?{urielState:delta.urielState}:{}),...(delta.bryskoState?{bryskoState:delta.bryskoState}:{}),...(delta.calibanState?{calibanState:delta.calibanState}:{}),...(delta.koumei?{koumei:delta.koumei}:{}),...(delta.oraxia?{oraxia:delta.oraxia}:{}),...(delta.vaubanTiles?{vaubanTiles:delta.vaubanTiles}:{}),...(delta.brotherState?{brotherState:delta.brotherState}:{}),...(delta.titaniaState?{titaniaState:delta.titaniaState}:{}),...(delta.merulinaDissipated?{merulinaDissipated:delta.merulinaDissipated}:{}),...(delta.jade?{jade:delta.jade}:{}),...(delta.mesaState?{mesaState:delta.mesaState}:{}),...(delta.xakuUsed?{xakuUsed:delta.xakuUsed}:{}),...(delta.stoneWalls?{stoneWalls:delta.stoneWalls}:{}),...(delta.wukongUsed?{wukongUsed:delta.wukongUsed}:{}),...(delta.narinIce?{narinIce:delta.narinIce}:{}),...(delta.rifts?{rifts:delta.rifts}:{}),...(delta.ampZones?{ampZones:delta.ampZones}:{}),...(delta.nokkoState?{nokkoState:delta.nokkoState}:{}),...(delta.proteaState?{proteaState:delta.proteaState,noStops:delta.noStops}:{}),...(delta.templeState?{templeState:delta.templeState}:{}),...(delta.pillars?{pillars:delta.pillars}:{}),...(delta.shards?{shards:delta.shards,prismStripped:delta.prismStripped}:{}),...(delta.cages?{cages:delta.cages,venariState:delta.venariState}:{}),...(delta.wisp?{wisp:delta.wisp}:{}),...(delta.floods?{floods:delta.floods}:{}),...(delta.novaPortals?{novaPortals:delta.novaPortals,novaOrbs:delta.novaOrbs,novaSlow:delta.novaSlow,novaSpeed:delta.novaSpeed}:{}),...(delta.ice?{ice:delta.ice,iceWalls:delta.iceWalls}:{}),...(delta.spores?{spores:delta.spores,corrosion:delta.corrosion}:{}),...(delta.alchemical?{alchemical:delta.alchemical}:{}),...(delta.fires?{fires:delta.fires}:{}),board:delta.board,obstacles:delta.obstacles,ep:delta.ep,...(delta.effects?{effects:delta.effects,powerSlots:delta.powerSlots}:{}),...(delta.statusBook?{statusBook:delta.statusBook}:{}),...(delta.ziplinePairs?{ziplinePairs:delta.ziplinePairs}:{}),...(delta.disarms?{disarms:delta.disarms}:{}),...(delta.lokiStripped?{lokiStripped:delta.lokiStripped}:{}),...(delta.glassWalls?{glassWalls:delta.glassWalls}:{}),...(delta.restraints?{restraints:delta.restraints}:{}),...(delta.blessedZones?{blessedZones:delta.blessedZones}:{}),...(delta.souls?{souls:delta.souls,reaps:delta.reaps,gloom:delta.gloom}:{}),...(delta.frontierShield?{frontierShield:delta.frontierShield}:{}),...(delta.emberState?{emberState:delta.emberState}:{}),...(delta.graves?{graves:delta.graves}:{}),...(delta.danteState?{danteState:delta.danteState,stillTurns:delta.stillTurns}:{})};
 if(fourIsCheck(after,seat))return null;
 if(!delta.bonus&&after.statusBook&&Object.values(after.statusBook).some(rows=>rows.some(r=>r.kind==='petrified'))){const end={...after,turns:{...g.turns,[seat]:g.turns[seat]+1}};end.statusBook=expireStatuses(after.statusBook,end,'end',seat);if(fourIsCheck(end,seat)||g.mode==='teams'&&!previousAllyCheck&&fourIsCheck(end,ally))return null;}
 if(delta.bonus&&g.active.some(c=>c!==seat&&!fourIsCheck(g,c)&&fourIsCheck(after,c)))return null;
 // A partner may already be checked by an independent enemy; helping is
 // optional, but a move may not put a previously safe partner in check.
 if(g.mode==='teams'&&!previousAllyCheck&&fourIsCheck(after,ally))return null;
 const row=delta.koumei?.seats[seat],ch=row?.challenge;if(ch&&a.intent.kind==='move'&&ch.until>g.turns[seat]){const original=g.board[a.intent.from],final=Object.entries(delta.board).find(([,p])=>p.id===original?.id)?.[0];if(original&&final&&final!==a.intent.from){let ok=ch.id==='pawn'&&original.type==='p'&&localRank(seat,final)>7||ch.id==='minor'&&['n','b'].includes(original.type)&&delta.events.some(e=>e.kind==='capture'&&!e.neutral&&e.piece?.seat&&enemy(g,seat,e.piece.seat)&&!['venari','golem','shadow'].includes(e.piece.logical))||ch.id==='center'&&original.type!=='p'&&CENTER.includes(final);if(ch.id==='check')for(const c of g.active.filter(c=>enemy(g,seat,c))){const king=Object.entries(after.board).find(([,p])=>p.seat===c&&p.type==='k')?.[0];if(!king)continue;const attackers=Object.entries(after.board).filter(([s,p])=>p.seat===seat&&attacks(after,s,p,king));const previously=Object.entries(g.board).some(([s,p])=>p.seat===seat&&attacks(g,s,p,king));if(attackers.length&&(!previously||attackers.some(([,p])=>p.id===original.id))){ok=true;break;}}if(ok){const decree=grantDecree(row,ch.rewardSeed);row.challenge=null;delta.events.push({kind:'koumei-challenge-completed',seat,id:ch.id});if(decree)delta.events.push({kind:'koumei-decree',seat,decree,reason:'challenge'});}}}
 return delta;
}
function legalCandidates(g){
 const ctx=legalContext(g);if(!ctx)return [];
 // A generated Wormhole placement cannot alter the board, attack geometry or an existing pairing. Its generator already excludes check and validates both empty endpoints. Apply still simulates the exact selected action.
 return pseudo(g,ctx.seat).filter(a=>a.operation==='placeWormhole'||legalDelta(g,a,ctx)!==null);
}
function hasLegalCandidate(g){
 const ctx=legalContext(g);if(!ctx)return false;
 const safe=a=>legalDelta(g,a,ctx)!==null;
 // Same candidate order as pseudo(). A ready/settled position only needs
 // existence, so avoid generating powers if a classical action already works.
 return pseudo(g,ctx.seat,false).some(safe)||fourKitCandidates(g,ctx.seat,KIT_CONTEXT).some(safe)||bonusCandidates(g,ctx.seat).some(safe);
}
function deltaForIntent(g,intent){
 const ctx=legalContext(g);if(!ctx||!plain(intent))return null;
 // Internal metadata is generated canonically, never trusted from the caller.
 // Duplicate Redline rook intents follow the duel's nominal-arrival-first,
 // shortest physical path rule. Every option is independently royal-legal;
 // stable generation order breaks ties, and no path is accepted from clients.
 const candidates=intent.kind==='spell'?fourKitCandidates(g,ctx.seat,KIT_CONTEXT):intent.kind==='bonus'?bonusCandidates(g,ctx.seat):pseudo(g,ctx.seat,false);
 const rook=g.board[intent.from],over=intent.kind==='move'&&rook?.type==='r'&&redlineActive(g,ctx.seat);
 const distance=(from,to)=>Math.max(...xy(from).map((v,i)=>Math.abs(v-xy(to)[i])));
 let best=null,score=Infinity;
 for(const a of candidates)if(sameIntent(a.intent,intent)){
  const delta=legalDelta(g,a,ctx);if(!delta)continue;
  if(!over)return delta;
  const length=a.bendFrom?distance(intent.from,a.bendFrom)+1:distance(intent.from,intent.to);
  const rank=(delta.board[intent.to]?.id===rook.id?0:100)+length;
  if(rank<score){best=delta;score=rank;}
  // The straight nominal distance is a lower bound for any bent path.
  if(score===distance(intent.from,intent.to))return best;
 }
 return best;
}
export function fourLegalActions(g){const intents=legalCandidates(g).map(a=>a.intent);if(!g.follieBalloons&&!redlineActive(g,g.turn))return intents;const seen=new Set();return intents.filter(a=>{const key=JSON.stringify(a);if(seen.has(key))return false;seen.add(key);return true;});}

// Relative rights and live en-passant records matter; monotonically changing
// turn counters and neutral piece IDs do not. Reset old keys on irreversible play.
function positionKey(g){
 const board=Object.keys(g.board).sort().map(s=>{const p=g.board[s];return [s,p.seat,p.type,p.seat!==null&&['p','k','r'].includes(p.type)?p.moved:false,...(isInvocation(p)?[p.token,...(clone(p)?[]:[Math.max(0,p.expiresAt-g.turns[p.seat])]),...(['prism','turret','mallet','oversphere','effigy'].includes(p.token)?[!!p.expired]:[]),...(mushroom(p)?[!!p.expired,!!p.amaniteUsed]:[])]:[]),...(venari(p)?['venari']:[]),...(nekrosShadow(p)?['nekrosShadow',Math.max(0,p.nekrosShadowUntil-g.turns[p.seat])]:[]),...(laika(p)?['laika']:[]),...(sentient(p)?['sentient']:[]),...(demon(p)?['demon',p.demonName,p.id]:[]),...(weaver(p)?['weaver']:[]),...(brother(p)?[brother(p)]:[]),...(merulina(p)?['merulina']:[]),...(seraph(p)?['seraph']:[]),...(twin(p)?['twin']:[]),...(golem(p)?['golem',!!p.golemUsed,!!p.golemGuard]:[])];});
 const ep=FOUR_SEATS.filter(c=>g.ep[c]).map(c=>{const e=g.ep[c];return [c,e.square,e.passed];});
 const key=[g.mode,g.topology,g.turn,g.active,board,CORNERS.map(c=>g.obstacles[c]),ep];
 if(g.kits){
  const powers=FOUR_SEATS.map(c=>[c,kit(g,c),fourPowerStatus(g,c).map(sp=>[sp.id,sp.remaining,sp.wait,sp.unlockWait])]);
  const effects=fourEffectsPositionKey(g,FOUR_SEATS);
  key.push(powers,effects);
  if(g.statusBook)key.push(statusKey(g.statusBook,g));
  if(g.urielState)key.push(FOUR_SEATS.filter(c=>own(g.urielState,c)).map(c=>[c,g.urielState[c]]));
  if(g.follieBalloons)key.push(balloonKey(g),Object.entries(g.follieSketches).sort().map(([t,x])=>[t,x.owner,x.kind,Math.max(0,x.expiresAt-g.turns[x.owner])]));
  if(g.templeState)key.push(FOUR_SEATS.filter(c=>own(g.templeState,c)).map(c=>[c,g.templeState[c].lizzie,g.templeState[c].lastActionWasMove]));
  if(g.ice)key.push(Object.entries(g.ice).sort(([a],[b])=>a.localeCompare(b)).map(([s,r])=>[s,r.owner,Math.max(0,r.expiresAt-g.turns[r.owner])]),g.iceWalls.map(w=>[w.square,w.owner,Math.max(0,w.expiresAt-g.turns[w.owner]),g.iceWalls.filter(x=>x.group===w.group).map(x=>x.square).sort()]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
  if(g.novaPortals)key.push(g.novaPortals.map(p=>[p.owner,p.a,p.b,Math.max(0,p.expiresAt-g.turns[p.owner])]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),FOUR_SEATS.flatMap(c=>g.novaOrbs[c]?[[c,g.novaOrbs[c].square,g.novaOrbs[c].readyAt-g.turns[c]]]:[]),FOUR_SEATS.flatMap(c=>g.novaSlow[c]?[[c,FOUR_SEATS.flatMap(owner=>g.novaSlow[c][owner]>g.turns[c]?[[owner,g.novaSlow[c][owner]-g.turns[c]]]:[])]]:[]),FOUR_SEATS.filter(c=>novaSpeedActive(g,c)).map(c=>[c,g.novaSpeed[c]-g.turns[c]]));
  if(g.rifts){const entries=Object.entries(g.board).filter(([,p])=>g.rifts[p.id]);key.push(entries.sort(([a],[b])=>a.localeCompare(b)).map(([s,p])=>{const r=g.rifts[p.id];return [s,r.clock,Math.max(0,r.until-g.turns[r.clock]),!!r.deferred,r.group?entries.filter(([,q])=>g.rifts[q.id].group===r.group).map(([t])=>t).sort():[]];}));}
  if(g.titaniaState){const keyFor=rows=>rows.map(r=>[r.owner,r.targetSeat??r.owner,Object.keys(g.board).find(s=>g.board[s].id===r.pieceId),Math.max(0,r.expiresAt-g.turns[r.owner])]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));key.push(keyFor(g.titaniaState.lanterns),keyFor(g.titaniaState.razors));}
  if(g.brotherState){const b=g.brotherState,keyOf=rows=>rows.map(w=>[w.owner,w.square,Math.max(0,w.expiresAt-g.turns[w.owner]),...(w.bornAt===undefined?[]:[Number(w.expanded)])]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));key.push(FOUR_SEATS.filter(c=>own(b.teams,c)).map(c=>[c,b.teams[c].active,b.teams[c].stars,...(b.teams[c].preferredActiveBrother?[b.teams[c].preferredActiveBrother]:[])]),keyOf(b.lights),keyOf(b.holes),Object.entries(g.board).sort(([a],[b])=>a.localeCompare(b)).flatMap(([s,p])=>b.stripped[p.id]?[[s,b.lights.find(w=>lightKey(w)===b.stripped[p.id])?.square??null]]:[]));}
  if(g.infested)key.push(Object.entries(g.infested).sort(([a],[b])=>a.localeCompare(b)).map(([s,r])=>[s,r.owner,Math.max(0,r.expiresAt-g.turns[r.owner])]));
  if(g.floods)key.push(Object.entries(g.floods).sort(([a],[b])=>a.localeCompare(b)).map(([s,r])=>[s,r.owner,Math.max(0,r.expiresAt-g.turns[r.owner]),[...new Set(Object.values(g.floods).filter(x=>x.owner===r.owner).map(x=>x.placedAt))].sort((a,b)=>a-b).indexOf(r.placedAt)]));
  if(g.mesaState)key.push(Object.entries(g.board).sort(([a],[b])=>a.localeCompare(b)).flatMap(([s,p])=>g.mesaState.moved[p.id]||g.mesaState.ballistic[p.id]?[[s,!!g.mesaState.moved[p.id],!!g.mesaState.ballistic[p.id]]]:[]),FOUR_SEATS.flatMap(c=>g.mesaState.peace[c]?[[c,Object.entries(g.board).find(([,p])=>p.id===g.mesaState.peace[c])?.[0]??null]]:[]));
  if(g.jade)key.push([FOUR_SEATS.flatMap(c=>g.jade.songs[c]?[[c,g.jade.songs[c]]]:[]),g.jade.wells.map(w=>[w.owner,w.square,w.expiresAt-g.turns[w.owner]]),Object.entries(g.board).filter(([s,p])=>g.jade.stripped[p.id]===s).map(([s])=>s).sort()]);
  if(g.oraxia)key.push([g.oraxia.webs.map(w=>[w.owner,w.square,Math.max(0,w.expiresAt-g.turns[w.owner])]),Object.entries(g.board).filter(([s,p])=>g.oraxia.stripped[p.id]===s).map(([s])=>s).sort()]);
  if(g.koumei)key.push(koumeiKey(g));
  if(g.grendel)key.push(grendelKey(g));
  if(g.wisp)key.push(wispKey(g));
  if(g.merulinaDissipated)key.push(FOUR_SEATS.flatMap(c=>own(g.merulinaDissipated,c)?[[c,g.merulinaDissipated[c]]]:[]));
  if(g.cages)key.push(g.cages.map(c=>[c.owner,c.center,c.cells,Math.max(0,c.expiresAt-g.turns[c.owner])]),FOUR_SEATS.flatMap(c=>g.venariState[c]?[[c,g.venariState[c].used,g.venariState[c].pending===null?null:Math.max(0,g.venariState[c].pending-g.turns[c])]]:[]));
  if(g.shards)key.push(FOUR_SEATS.flatMap(s=>own(g.shards,s)?[[s,g.shards[s]]]:[]),Object.entries(g.board).filter(([,p])=>g.prismStripped[p.id]).map(([s])=>s).sort());
  if(g.pillars)key.push(g.pillars.map(w=>[w.owner,w.square,Math.max(0,w.expiresAt-g.turns[w.owner]),!!w.expired]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
  if(g.alchemical)key.push(Object.entries(g.alchemical).sort(([a],[b])=>a.localeCompare(b)).map(([square,f])=>[square,f.owner,Math.max(0,f.expiresAt-g.turns[f.owner])]));
  if(g.spores)key.push(Object.entries(g.board).sort(([a],[b])=>a.localeCompare(b)).flatMap(([s,p])=>g.spores[p.id]?[[s,g.spores[p.id].owner,g.spores[p.id].count]]:[]),Object.entries(g.corrosion).sort(([a],[b])=>a.localeCompare(b)).map(([s,r])=>[s,r.owner,Math.max(0,r.expiresAt-g.turns[r.owner])]));
  if(g.fires)key.push(Object.entries(g.fires).sort(([a],[b])=>a.localeCompare(b)).map(([square,f])=>[square,f.owner,Math.max(0,f.expiresAt-g.turns[f.owner])]));
  if(g.disarms)key.push(FOUR_SEATS.flatMap(c=>g.disarms[c]?[[c,FOUR_SEATS.flatMap(source=>g.disarms[c][source]>g.turns[c]?[[source,g.disarms[c][source]-g.turns[c]]]:[])]]:[]));
  if(g.lokiStripped)key.push(Object.entries(g.board).filter(([s,p])=>g.lokiStripped[p.id]===s).map(([s])=>s).sort());
  if(g.blessedZones)key.push(g.blessedZones.map(w=>[w.owner,w.square,Math.max(0,w.expiresAt-g.turns[w.owner])]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
  if(g.souls)key.push(FOUR_SEATS.filter(c=>own(g.souls,c)).map(c=>[c,g.souls[c]]),Object.entries(g.reaps).sort().map(([s,m])=>[s,m.owner,Math.max(0,m.expiresAt-g.turns[m.owner])]),Object.entries(g.board).sort().flatMap(([s,p])=>g.gloom[p.id]?[[s,g.gloom[p.id].owner,Math.max(0,g.gloom[p.id].expiresAt-g.turns[g.gloom[p.id].owner])]]:[]));
  if(g.wukongUsed)key.push(FOUR_SEATS.filter(c=>own(g.wukongUsed,c)).map(c=>[c,g.wukongUsed[c]]));
  if(g.xakuUsed)key.push(FOUR_SEATS.filter(c=>own(g.xakuUsed,c)).map(c=>[c,g.xakuUsed[c]]));
  if(g.frontierShield)key.push(FOUR_SEATS.filter(c=>own(g.frontierShield,c)).map(c=>[c,g.frontierShield[c]]));
  if(g.nokkoState)key.push(FOUR_SEATS.filter(c=>own(g.nokkoState,c)).map(c=>[c,g.nokkoState[c].decompositionUsed,Object.entries(g.board).filter(([,p])=>p.seat===c&&dawnActive(g,p)).map(([s])=>s).sort()]));
  if(g.graves&&g.active.some(c=>kit(g,c)==='nekros')&&!Object.keys(g.emberState??{}).length)key.push(FOUR_SEATS.filter(c=>own(g.graves,c)).map(c=>[c,g.graves[c]]),Object.keys(g.board).sort().map(s=>[s,g.board[s].id]));
  if(g.emberState&&Object.keys(g.emberState).length)key.push(FOUR_SEATS.filter(c=>own(g.graves,c)).map(c=>[c,g.graves[c],...(g.emberState[c]?[g.emberState[c].flames,g.emberState[c].remainder,g.emberState[c].bonus,emberBonusReady(g,c),g.emberState[c].immolationId]:[])]),Object.keys(g.board).sort().map(s=>[s,g.board[s].id]));
  if(g.narinIce)key.push(FOUR_SEATS.filter(c=>own(g.narinIce,c)).map(c=>[c,g.narinIce[c]]));
  if(g.calibanState)key.push(FOUR_SEATS.filter(c=>own(g.calibanState,c)).map(c=>{const data=g.calibanState[c];return [c,data.grave,data.adaptKind,FOUR_SEATS.filter(s=>data.windows[s]>g.turns[s]).map(s=>[s,data.windows[s]-g.turns[s]]),Object.entries(g.board).filter(([,p])=>data.stripped.includes(p.id)).map(([s])=>s).sort()];}));
  if(g.cursePairs)key.push(FOUR_SEATS.filter(c=>own(g.cursePairs,c)).map(c=>{const pair=g.cursePairs[c],positions=[...Object.entries(g.board).filter(([,p])=>pair.ids.includes(p.id)).map(([s])=>s),...storedPieces(g).filter(p=>pair.ids.includes(p.id)).map(p=>'stock:'+p.id)].sort();return [c,positions,Math.max(0,pair.expiresAt-g.turns[c]),...(linkClockKey(pair,g.turns[c])?[linkClockKey(pair,g.turns[c])]:[])];}));
  if(g.danteState&&Object.keys(g.danteState).length)key.push(FOUR_SEATS.filter(c=>own(g.danteState,c)).map(c=>[c,g.danteState[c].pages,g.danteState[c].lastVerse]),Object.keys(g.board).sort().flatMap(s=>g.stillTurns[g.board[s].id]?[[s,g.stillTurns[g.board[s].id]]]:[]));
  if(g.vaubanTiles)key.push(Object.entries(g.vaubanTiles).sort(([a],[b])=>a.localeCompare(b)).map(([s,t])=>[s,t.kind,t.owner,t.expiresAt===undefined?null:Math.max(0,t.expiresAt-g.turns[t.owner]),t.group?Object.entries(g.vaubanTiles).filter(([,x])=>x.group===t.group).map(([s])=>s).sort():[]]));
  if(g.bryskoState){const where=id=>Object.keys(g.board).find(s=>g.board[s].id===id)??(storedPieces(g).some(p=>p.id===id)?'stock:'+id:null);key.push(FOUR_SEATS.flatMap(c=>g.bryskoState.seats[c]?[[c,g.bryskoState.seats[c].used,g.bryskoState.seats[c].pending===null?null:Math.max(0,g.bryskoState.seats[c].pending-g.turns[c])]]:[]),g.bryskoState.links.map(r=>[r.owner,...[where(r.a),where(r.b)].sort(),Math.max(0,r.expiresAt-g.turns[r.owner]),...(linkClockKey(r,g.turns[r.owner])?[linkClockKey(r,g.turns[r.owner])]:[])]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));}
  if(g.proteaState)key.push(FOUR_SEATS.filter(c=>own(g.proteaState,c)).map(c=>{const d=g.proteaState[c],a=d.anchor;return [c,d.cadenceCount,d.cadenceReady,a?[Object.keys(g.board).find(s=>g.board[s].id===a.pieceId),a.square,Math.max(0,a.expiresAt-g.turns[c])]:null];}),Object.entries(g.noStops).sort().map(([s,n])=>[s,n.owner,Math.max(0,n.expiresAt-g.turns[n.owner])]));
  if(g.ampZones)key.push(FOUR_SEATS.filter(c=>g.active.includes(c)&&kit(g,c)==='octavia').map(c=>[c,g.turns[c]%2,g.ampZones[c]?[g.ampZones[c].center,Math.max(0,g.ampZones[c].expiresAt-g.turns[c]),g.ampSample[c]===g.turns[c]]:null]));
  if(g.restraints)key.push(FOUR_SEATS.filter(s=>g.active.includes(s)&&own(g.restraints,s)).map(s=>[s,g.restraints[s]]));
  if(g.stoneWalls)key.push(g.stoneWalls.map(w=>[w.owner,w.square,Math.max(0,w.expiresAt-g.turns[w.owner]),g.stoneWalls.filter(x=>x.group===w.group).map(x=>x.square).sort()]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
  if(g.glassWalls)key.push(g.glassWalls.map(w=>[w.owner,w.square,Math.max(0,w.expiresAt-g.turns[w.owner])]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
  if(g.ziplinePairs)key.push(g.ziplinePairs.filter(p=>g.active.includes(p.owner)).map(p=>[p.owner,p.a,p.b,p.expiresAt-g.turns[p.owner]]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
 }
 return JSON.stringify(key);
}
function finish(g,result,events){g.result=result;g.ready=false;events.push({kind:'result',...result});}
function recordReady(g,events){
 const key=positionKey(g);g.seen[key]=(g.seen[key]??0)+1;
 if(g.seen[key]>=3){finish(g,{type:'draw',reason:'repetition'},events);return;}
 if(g.quiet>=50*g.active.length){finish(g,{type:'draw',reason:'no-progress'},events);return;}
 g.ready=true;
}
function eliminate(g,seat,events,reason='checkmate'){
 const statues=[];let kingSquare=null;
 for(const [s,p] of Object.entries(g.board))if(p.seat===seat){
  if(p.type==='k'){delete g.board[s];kingSquare=s;}
  else if(nekrosShadow(p)){delete g.board[s];events.push({kind:'nekros-shadow-expired',seat,square:s,pieceId:p.id,reason:'eliminated'});}
  else if(isInvocation(p)){delete g.board[s];events.push({kind:p.token+'-expired',seat,square:s,pieceId:p.id,reason:'eliminated'});}
  else{g.board[s]={...p,seat:null,moved:true};if(golem(p))g.board[s].golemGuard=false;else delete g.board[s].logical;delete g.board[s].demonName;statues.push(s);}
 }
 g.active=g.active.filter(c=>c!==seat);
 if(g.titaniaState)pruneTitania(g,g.board,g.titaniaState);
 if(g.brotherState)pruneBrothers(g,g.board,g.brotherState);
 if(g.vaubanTiles)for(const [s,t] of Object.entries(g.vaubanTiles))if(t.owner===seat&&t.kind!=='bastille')delete g.vaubanTiles[s];
 if(g.koumei){delete g.koumei.seats[seat];g.koumei.threads=g.koumei.threads.filter(w=>w.owner!==seat);for(const [id,square] of Object.entries(g.koumei.stripped))if(g.board[square]?.seat===null||g.board[square]?.id!==id)delete g.koumei.stripped[id];}

 if(g.bryskoState){delete g.bryskoState.seats[seat];const live=new Set(livePieces(g).filter(p=>p.seat!==seat).map(p=>p.id));g.bryskoState.links=g.bryskoState.links.filter(r=>r.owner!==seat&&live.has(r.a)&&live.has(r.b));}
 if(g.grendel){for(const e of [...g.grendel.entries]){if(e.piece.seat===seat){if(isInvocation(e.piece)||nekrosShadow(e.piece)){g.grendel.entries=g.grendel.entries.filter(x=>x!==e);events.push({kind:'belly-invocation-expired',seat,pieceId:e.piece.id,reason:'eliminated'});continue;}e.piece={...e.piece,seat:null,moved:true};if(golem(e.piece))e.piece.golemGuard=false;else delete e.piece.logical;delete e.piece.demonName;e.stock={};e.returnDue=true;events.push({kind:'belly-neutralized',seat,pieceId:e.piece.id});}if(e.owner===seat)e.returnDue=true;}
 for(const id of Object.keys(g.grendel.stripped))if(!Object.values(g.board).some(p=>p.id===id&&p.seat!==null))delete g.grendel.stripped[id];}

 pruneWisp(g);
 if(g.merulinaDissipated)delete g.merulinaDissipated[seat];
 if(g.cages){g.cages=g.cages.filter(c=>c.owner!==seat);delete g.venariState[seat];}
 if(g.shards){delete g.shards[seat];prunePrism(g);}
 if(g.pillars){for(const w of g.pillars.filter(w=>w.owner===seat))events.push({kind:'pillar-removed',seat,square:w.square,reason:'eliminated'});g.pillars=g.pillars.filter(w=>w.owner!==seat);}
 if(g.rifts)for(const id of Object.keys(g.rifts))if(!Object.values(g.board).some(p=>p.id===id&&p.seat!==null))delete g.rifts[id];
 if(g.jade){delete g.jade.songs[seat];g.jade.wells=g.jade.wells.filter(w=>w.owner!==seat);for(const [id,square] of Object.entries(g.jade.stripped))if(g.board[square]?.seat===null||g.board[square]?.id!==id)delete g.jade.stripped[id];}
 if(g.oraxia){g.oraxia.webs=g.oraxia.webs.filter(w=>w.owner!==seat);for(const [id,square] of Object.entries(g.oraxia.stripped))if(g.board[square]?.seat===null||g.board[square]?.id!==id)delete g.oraxia.stripped[id];}
 if(g.blessedZones){for(const w of g.blessedZones.filter(w=>w.owner===seat))events.push({kind:'blessed-removed',seat,square:w.square,reason:'eliminated'});g.blessedZones=g.blessedZones.filter(w=>w.owner!==seat);}
 if(g.souls){delete g.souls[seat];for(const [s,m] of Object.entries(g.reaps))if(m.owner===seat)delete g.reaps[s];for(const [id,m] of Object.entries(g.gloom))if(m.owner===seat)delete g.gloom[id];}
 if(g.urielState)delete g.urielState[seat];
 if(g.xakuUsed)delete g.xakuUsed[seat];
 if(g.wukongUsed)delete g.wukongUsed[seat];if(g.restraints)delete g.restraints[seat];if(g.ampZones){delete g.ampZones[seat];delete g.ampSample[seat];}if(g.templeState)delete g.templeState[seat];if(g.proteaState){delete g.proteaState[seat];for(const [s,n] of Object.entries(g.noStops))if(n.owner===seat)delete g.noStops[s];}if(g.frontierShield)delete g.frontierShield[seat];
 if(g.mesaState){delete g.mesaState.peace[seat];const live=new Set(Object.values(g.board).filter(p=>p.seat!==null).map(p=>p.id));for(const key of ['moved','ballistic'])for(const id of Object.keys(g.mesaState[key]))if(!live.has(id))delete g.mesaState[key][id];}
 if(g.follieBalloons){g.follieBalloons=g.follieBalloons.filter(e=>!(e.piece.seat===seat&&(isInvocation(e.piece)||nekrosShadow(e.piece)))).map(e=>{if(e.piece.seat!==seat)return e;const {logical,demonName,...p}=e.piece;return {...e,originalSeat:seat,piece:{...p,seat:null,moved:true,...(golem(e.piece)?{logical,golemGuard:false}:{})},stock:{},returnDue:true};});for(const [s,t] of Object.entries(g.follieSketches))if(t.owner===seat)delete g.follieSketches[s];}
 if(g.spores){const live=new Set(Object.values(g.board).filter(p=>p.seat!==null).map(p=>p.id));for(const [id,r] of Object.entries(g.spores))if(r.owner===seat||!live.has(id))delete g.spores[id];for(const [s,r] of Object.entries(g.corrosion))if(r.owner===seat)delete g.corrosion[s];}
 if(g.ice){for(const [s,r] of Object.entries(g.ice))if(r.owner===seat){delete g.ice[s];events.push({kind:'ice-expired',seat,square:s,reason:'eliminated'});}for(const w of g.iceWalls.filter(w=>w.owner===seat))events.push({kind:'ice-wall-expired',seat,square:w.square,reason:'eliminated'});g.iceWalls=g.iceWalls.filter(w=>w.owner!==seat);}
 if(g.nokkoState)delete g.nokkoState[seat];
 if(g.emberState)delete g.emberState[seat];if(g.graves)delete g.graves[seat];
 if(g.novaPortals){for(const p of g.novaPortals.filter(p=>p.owner===seat))events.push({kind:'wormhole-expired',seat,from:p.a,to:p.b,reason:'eliminated'});g.novaPortals=g.novaPortals.filter(p=>p.owner!==seat);if(g.novaOrbs[seat])events.push({kind:'orb-expired',seat,square:g.novaOrbs[seat].square,reason:'eliminated'});delete g.novaOrbs[seat];delete g.novaSlow[seat];delete g.novaSpeed[seat];for(const [victim,sources] of Object.entries(g.novaSlow)){delete sources[seat];if(!Object.keys(sources).length)delete g.novaSlow[victim];}}
 if(g.narinIce)delete g.narinIce[seat];
 if(g.calibanState){delete g.calibanState[seat];for(const data of Object.values(g.calibanState)){delete data.windows[seat];if(!Object.keys(data.windows).length){data.adaptKind=null;data.stripped=[];}}}
 if(g.cursePairs){const live=new Set(livePieces(g).filter(p=>p.seat!==seat).map(p=>p.id));for(const [source,pair] of Object.entries(g.cursePairs))if(source===seat||pair.ids.some(id=>!live.has(id)))delete g.cursePairs[source];}
 if(g.danteState){delete g.danteState[seat];g.stillTurns=danteIdle(g,g.board,seat,true);}
 if(g.infested)for(const [s,r] of Object.entries(g.infested))if(r.owner===seat){delete g.infested[s];events.push({kind:'infested-expired',seat,square:s,reason:'eliminated'});}
 if(g.floods)for(const [s,r] of Object.entries(g.floods))if(r.owner===seat){delete g.floods[s];events.push({kind:'flood-removed',seat,square:s,reason:'eliminated'});}
 if(g.stoneWalls){for(const w of g.stoneWalls.filter(w=>w.owner===seat))events.push({kind:'stone-removed',seat,square:w.square,reason:'eliminated'});g.stoneWalls=g.stoneWalls.filter(w=>w.owner!==seat);}
 if(g.glassWalls){for(const w of g.glassWalls.filter(w=>w.owner===seat))events.push({kind:'glass-removed',seat,square:w.square,reason:'eliminated'});g.glassWalls=g.glassWalls.filter(w=>w.owner!==seat);}
 if(g.alchemical)for(const [square,f] of Object.entries(g.alchemical))if(f.owner===seat){delete g.alchemical[square];events.push({kind:'alchemical-expired',seat,square,reason:'eliminated'});}
 if(g.fires)for(const [square,f] of Object.entries(g.fires))if(f.owner===seat){delete g.fires[square];events.push({kind:'fire-expired',seat,square,reason:'eliminated'});}
 pruneEffects(g);if(g.statusBook)g.statusBook=dropStatusSeat(g.statusBook,g,seat);expireZiplines(g,events);expireDisarms(g);
 if(g.lokiStripped)for(const [id,square] of Object.entries(g.lokiStripped))if(g.board[square]?.id!==id||g.board[square].seat===null)delete g.lokiStripped[id];
 delete g.ep[seat];g.passes=0;g.quiet=0;g.seen={};
 events.push({kind:'eliminated',seat,reason,kingSquare,statues});
 if(g.active.length===1){const winner=g.active[0];g.turn=winner;finish(g,{type:'win',winner,reason:'last-survivor'},events);return;}
 if(g.turn===seat)g.turn=nextSeat(seat,g.active);
}
function expireTitania(g,seat,events){if(!g.titaniaState)return false;let changed=false;for(const key of ['lanterns','razors'])for(const row of g.titaniaState[key].filter(r=>r.owner===seat&&r.expiresAt<=g.turns[seat])){const remaining=g.titaniaState[key].filter(r=>r!==row),state={...g.titaniaState,[key]:remaining};const safe=g.active.filter(c=>!fourIsCheck(g,c));if(safe.some(c=>fourIsCheck({...g,titaniaState:state},c))){events.push({kind:key+'-expiry-deferred',seat,pieceId:row.pieceId});continue;}g.titaniaState=state;g.seen={};g.quiet=0;changed=true;events.push({kind:key+'-expired',seat,pieceId:row.pieceId});}return changed;}
function expireBrothers(g,seat,events){if(!g.brotherState)return false;let changed=false;for(const key of ['lights','holes']){const due=g.brotherState[key].filter(w=>w.owner===seat&&w.expiresAt<=g.turns[seat]);if(due.length){g.brotherState[key]=g.brotherState[key].filter(w=>!due.includes(w));for(const w of due)events.push({kind:key+'-expired',seat,square:w.square});changed=true;}}for(const w of g.brotherState.lights)if(w.owner===seat&&!w.expanded&&g.turns[seat]>=w.bornAt+1){w.expanded=true;changed=true;events.push({kind:'lightwell-expanded',seat,square:w.square});}pruneBrothers(g,g.board,g.brotherState);return changed;}
function expireAdaptation(g,seat){if(!g.calibanState)return;for(const data of Object.values(g.calibanState)){if(data.windows[seat]<=g.turns[seat])delete data.windows[seat];if(!Object.keys(data.windows).length){data.adaptKind=null;data.stripped=[];}}}
function expireCurse(g,seat,events){const pair=g.cursePairs?.[seat];if(!pair||linkHasTime(pair,g.turns[seat]))return false;delete g.cursePairs[seat];events.push({kind:'curse-ended',seat,reason:'expired'});return true;}
function expireTimed(g,phase,seat){
 const stocked=ageBalloonStocks(g,phase,seat);if(stocked&&(g.cursePairs||g.bryskoState)){const live=new Set(livePieces(g).map(p=>p.id));if(g.cursePairs)for(const [owner,pair] of Object.entries(g.cursePairs))if(pair.ids.some(id=>!live.has(id)))delete g.cursePairs[owner];if(g.bryskoState)g.bryskoState.links=g.bryskoState.links.filter(r=>live.has(r.a)&&live.has(r.b));}if(!g.statusBook)return stocked;
 const before=Object.values(g.statusBook).reduce((n,rows)=>n+rows.length,0);g.statusBook=expireStatuses(g.statusBook,g,phase,seat);
 return stocked||Object.values(g.statusBook).reduce((n,rows)=>n+rows.length,0)!==before;
}
// Expired decoys stay opaque if their removal would newly check ANY
// previously safe active sovereign. Retry at the next owner start; a deferred
// already-due token does not keep a forced-stalemate counter alive forever.
function expireNekrosShadows(g,seat,events){if(kit(g,seat)!=='nekros')return false;let changed=false;for(const [square,p] of Object.entries(g.board).filter(([,p])=>p.seat===seat&&nekrosShadow(p)&&p.nekrosShadowUntil<=g.turns[seat]).sort(([a],[b])=>localRank(seat,a)-localRank(seat,b)||localFile(seat,a)-localFile(seat,b))){const safe=g.active.filter(c=>!fourIsCheck(g,c)),board={...g.board};delete board[square];if(safe.some(c=>fourIsCheck({...g,board},c))){events.push({kind:'nekros-shadow-expiry-deferred',seat,square,pieceId:p.id});continue;}g.board=board;if(g.cursePairs)for(const [source,pair] of Object.entries(g.cursePairs))if(pair.ids.includes(p.id)){delete g.cursePairs[source];events.push({kind:'curse-ended',seat:source,pieceId:p.id,reason:'endpoint-lost'});}if(g.bryskoState)g.bryskoState.links=g.bryskoState.links.filter(link=>link.a!==p.id&&link.b!==p.id);for(const name of ['effects','statusBook','spores','gloom','rifts','lokiStripped','prismStripped','stillTurns'])if(g[name])delete g[name][p.id];if(g.proteaState?.[seat]?.anchor?.pieceId===p.id)g.proteaState[seat].anchor=null;for(const [c,e] of Object.entries(g.ep))if(e.pawnId===p.id)delete g.ep[c];pruneWisp(g);prunePrism(g);g.seen={};g.quiet=0;changed=true;events.push({kind:'nekros-shadow-expired',seat,square,pieceId:p.id,reason:'lifetime'});}return changed;}
function expireDecoys(g,seat,events){if(!fourKitRule(g,seat)?.features.some(f=>['decoy-token','sevagoth-system','molt-token','citrine-system','turret-token','mushroom-system','mallet-token','brysko-system','follie-system'].includes(f)))return false;let changed=false;
 const due=Object.entries(g.board).filter(([,p])=>isInvocation(p)&&p.seat===seat&&p.expiresAt<=g.turns[seat]).sort(([a],[b])=>localRank(seat,a)-localRank(seat,b)||localFile(seat,a)-localFile(seat,b));
 for(const [square,p] of due){const safe=g.active.filter(c=>!fourIsCheck(g,c)),board={...g.board};delete board[square];const trial={...g,board};
  if(safe.some(c=>fourIsCheck(trial,c))){if((['prism','turret','mallet','oversphere','effigy'].includes(p.token)||mushroom(p))&&!p.expired){g.board={...g.board,[square]:{...p,expired:true}};prunePrism(g);g.seen={};g.quiet=0;changed=true;events.push({kind:p.token+'-function-expired',seat,square,pieceId:p.id});}events.push({kind:p.token+'-expiry-deferred',seat,square,pieceId:p.id});continue;}
  g.board=board;prunePrism(g);if(g.effects)delete g.effects[p.id];if(g.statusBook)delete g.statusBook[p.id];if(g.lokiStripped)delete g.lokiStripped[p.id];g.seen={};g.quiet=0;changed=true;
  events.push({kind:p.token+'-expired',seat,square,pieceId:p.id});
 }return changed;
}
function expireProtea(g,seat,events){if(!g.proteaState)return false;let changed=false;for(const [s,n] of Object.entries(g.noStops))if(n.owner===seat&&n.expiresAt<=g.turns[seat]){delete g.noStops[s];changed=true;events.push({kind:'no-stop-expired',seat,square:s});}const data=g.proteaState[seat];if(data?.anchor&&data.anchor.expiresAt<=g.turns[seat]){events.push({kind:'anchor-expired',seat,pieceId:data.anchor.pieceId});data.anchor=null;changed=true;}return changed;}
function startAmp(g,seat,events){
 if(!g.ampZones||kit(g,seat)!=='octavia'||g.ampSample[seat]===g.turns[seat])return false;g.ampSample[seat]=g.turns[seat];const zone=g.ampZones[seat];if(!zone)return false;
 if(zone.expiresAt<=g.turns[seat]){delete g.ampZones[seat];events.push({kind:'amp-expired',seat,square:zone.center});return true;}
 let changed=false;const area=[zone.center,...KING.map(([dx,dy])=>offset(zone.center,dx,dy))];
 for(const square of area.filter(Boolean).sort((a,b)=>localRank(seat,a)-localRank(seat,b)||localFile(seat,a)-localFile(seat,b))){const p=g.board[square];if(p?.seat!==seat||p.type==='k'||isInvocation(p))continue;
  const safe=g.active.filter(c=>!fourIsCheck(g,c)),book=putStatus(g.statusBook,g,{pieceId:p.id,source:seat,kind:'ampSpecialist',clock:'victim-end',duration:1,value:true});const trial={...g,statusBook:book};
  if(safe.some(c=>fourIsCheck(trial,c))){events.push({kind:'amp-buff-deferred',seat,pieceId:p.id});continue;}g.statusBook=book;changed=true;events.push({kind:'effect',effect:'ampSpecialist',seat,pieceId:p.id});
 }return changed;
}
function expireBlessed(g,seat,events){
 if(!g.blessedZones)return false;
 const due=g.blessedZones.filter(w=>w.owner===seat&&w.expiresAt<=g.turns[seat]);
 if(!due.length)return false;
 g.blessedZones=g.blessedZones.filter(w=>!due.includes(w));
 for(const w of due)events.push({kind:'blessed-expired',seat,square:w.square});
 g.seen={};g.quiet=0;return true;
}
function expireVauban(g,seat,events){if(!g.vaubanTiles)return false;let changed=false;for(const [s,t] of Object.entries(g.vaubanTiles))if(t.kind==='photon'&&t.owner===seat&&t.expiresAt<=g.turns[seat]){delete g.vaubanTiles[s];changed=true;const p=g.board[s];if(p?.type==='p'&&enemy(g,t.owner,p.seat)){const board={...g.board};delete board[s];const trial={...g,board};if(!fourIsCheck(trial,p.seat)&&!g.active.some(c=>!fourIsCheck(g,c)&&fourIsCheck(trial,c))){g.board=board;for(const [c,ep] of Object.entries(g.ep))if(ep.pawnId===p.id)delete g.ep[c];if(g.statusBook)delete g.statusBook[p.id];if(g.effects)delete g.effects[p.id];if(g.spores)delete g.spores[p.id];if(g.gloom)delete g.gloom[p.id];if(g.lokiStripped)delete g.lokiStripped[p.id];if(g.stillTurns)delete g.stillTurns[p.id];for(const d of Object.values(g.emberState??{}))if(d.immolationId===p.id)d.immolationId=null;for(const d of Object.values(g.proteaState??{}))if(d.anchor?.pieceId===p.id)d.anchor=null;pruneWisp(g);prunePrism(g);events.push({kind:'photon-destroyed',seat,square:s,piece:{...p}});}}events.push({kind:'photon-expired',seat,square:s});}const groups=new Set(Object.values(g.vaubanTiles).filter(t=>t.kind==='bastille'&&(!g.active.includes(t.owner)||t.owner===seat&&t.expiresAt<=g.turns[seat])).map(t=>t.group));for(const group of groups){const vaubanTiles={...g.vaubanTiles},cells=Object.keys(vaubanTiles).filter(s=>vaubanTiles[s].group===group);for(const s of cells)delete vaubanTiles[s];if(g.active.some(c=>!fourIsCheck(g,c)&&fourIsCheck({...g,vaubanTiles},c))){events.push({kind:'bastille-expiry-deferred',seat,squares:cells});continue;}g.vaubanTiles=vaubanTiles;changed=true;events.push({kind:'bastille-expired',seat,squares:cells});}if(changed){g.seen={};g.quiet=0;}return changed;}
function expirePillars(g,seat,events){
 if(!g.pillars)return false;let changed=false;const due=g.pillars.filter(w=>w.owner===seat&&w.expiresAt<=g.turns[seat]).sort((a,b)=>localRank(seat,a.square)-localRank(seat,b.square)||localFile(seat,a.square)-localFile(seat,b.square));
 for(const w of due){const remaining=g.pillars.filter(x=>x!==w),safe=g.active.filter(c=>!fourIsCheck(g,c));if(safe.some(c=>fourIsCheck({...g,pillars:remaining},c))){if(!w.expired){w.expired=true;changed=true;events.push({kind:'pillar-function-expired',seat,square:w.square});}events.push({kind:'pillar-expiry-deferred',seat,square:w.square});continue;}g.pillars=remaining;changed=true;events.push({kind:'pillar-expired',seat,square:w.square});}if(changed){g.seen={};g.quiet=0;}return changed;
}
function expireStone(g,seat,events){if(!g.stoneWalls)return false;let changed=false;const groups=new Set(g.stoneWalls.filter(w=>w.owner===seat&&w.expiresAt<=g.turns[seat]).map(w=>w.group));for(const group of groups){const due=g.stoneWalls.filter(w=>w.group===group),remaining=g.stoneWalls.filter(w=>w.group!==group),safe=g.active.filter(c=>!fourIsCheck(g,c));if(safe.some(c=>fourIsCheck({...g,stoneWalls:remaining},c))){events.push({kind:'stone-expiry-deferred',seat,squares:due.map(w=>w.square)});continue;}g.stoneWalls=remaining;for(const w of due)events.push({kind:'stone-expired',seat,square:w.square});g.seen={};g.quiet=0;changed=true;}return changed;}
function expireGlass(g,seat,events){
 if(!g.glassWalls)return false;
 const due=g.glassWalls.filter(w=>w.owner===seat&&w.expiresAt<=g.turns[seat]);
 if(!due.length)return false;
 const remaining=g.glassWalls.filter(w=>!due.includes(w)),safe=g.active.filter(c=>!fourIsCheck(g,c));
 if(safe.some(c=>fourIsCheck({...g,glassWalls:remaining},c))){events.push({kind:'glass-expiry-deferred',seat,squares:due.map(w=>w.square)});return false;}
 g.glassWalls=remaining;
 for(const w of due)events.push({kind:'glass-expired',seat,square:w.square});
 for(const [,target] of adjacentHostiles(g,seat,KIT_CONTEXT,due.map(w=>w.square))){
  if(statusAt(g.statusBook,g,target.id,'fury').length)continue;
  g.statusBook=putStatus(g.statusBook,g,{pieceId:target.id,source:seat,kind:'noCapture',clock:'victim-end',duration:1,value:true});
  events.push({kind:'effect',effect:'noCapture',seat:target.seat,pieceId:target.id,source:seat});
 }
 g.seen={};g.quiet=0;return true;
}
function expireAlchemy(g,seat,events){if(!g.alchemical)return false;let changed=false;
 const due=Object.entries(g.alchemical).filter(([,f])=>f.owner===seat&&f.expiresAt<=g.turns[seat]).sort(([a],[b])=>localRank(seat,a)-localRank(seat,b)||localFile(seat,a)-localFile(seat,b));
 for(const [square] of due){const safe=g.active.filter(c=>!fourIsCheck(g,c)),alchemical={...g.alchemical};delete alchemical[square];
  if(safe.some(c=>fourIsCheck({...g,alchemical},c))){events.push({kind:'alchemical-expiry-deferred',seat,square});continue;}
  g.alchemical=alchemical;g.seen={};g.quiet=0;changed=true;events.push({kind:'alchemical-expired',seat,square});
 }return changed;
}
function expireFires(g,seat,events){if(!g.fires)return false;let changed=false;
 const due=Object.entries(g.fires).filter(([,f])=>f.owner===seat&&f.expiresAt<=g.turns[seat]).sort(([a],[b])=>localRank(seat,a)-localRank(seat,b)||localFile(seat,a)-localFile(seat,b));
 for(const [square] of due){const safe=g.active.filter(c=>!fourIsCheck(g,c)),fires={...g.fires};delete fires[square];
  if(safe.some(c=>fourIsCheck({...g,fires},c))){events.push({kind:'fire-expiry-deferred',seat,square});continue;}
  g.fires=fires;g.seen={};g.quiet=0;changed=true;events.push({kind:'fire-expired',seat,square});
 }return changed;
}
function expireSevagoth(g,seat,events){
 if(!g.souls)return false;let changed=false;
 for(const [square,m] of Object.entries(g.reaps))if(m.owner===seat&&m.expiresAt<=g.turns[seat]){delete g.reaps[square];changed=true;events.push({kind:'reap-expired',seat,square});}
 for(const [square,p] of Object.entries(g.board).sort(([a],[b])=>localRank(seat,a)-localRank(seat,b)||localFile(seat,a)-localFile(seat,b))){const m=g.gloom[p.id];if(m?.owner!==seat||m.expiresAt>g.turns[seat])continue;const trial={...g,gloom:{...g.gloom}};delete trial.gloom[p.id];if(g.active.some(c=>!fourIsCheck(g,c)&&fourIsCheck(trial,c))){events.push({kind:'gloom-expiry-deferred',seat,pieceId:p.id});continue;}g.gloom=trial.gloom;changed=true;events.push({kind:'gloom-expired',seat,pieceId:p.id});}
 if(changed){g.seen={};g.quiet=0;}return changed;
}
function expireDisarms(g){if(!g.disarms)return;for(const [victim,sources] of Object.entries(g.disarms)){
 if(!g.active.includes(victim)){delete g.disarms[victim];continue;}for(const [source,until] of Object.entries(sources))if(!g.active.includes(source)||until<=g.turns[victim])delete sources[source];if(!Object.keys(sources).length)delete g.disarms[victim];
}}
function expireCorrosion(g,seat,events){if(!g.corrosion)return false;let changed=false;for(const [s,r] of Object.entries(g.corrosion))if(r.owner===seat&&r.expiresAt<=g.turns[seat]){delete g.corrosion[s];events.push({kind:'corrosion-expired',seat,square:s});changed=true;}return changed;}
function expireIce(g,seat,events){if(!g.ice)return false;let changed=false;for(const [s,r] of Object.entries(g.ice))if(r.owner===seat&&r.expiresAt<=g.turns[seat]){delete g.ice[s];events.push({kind:'ice-expired',seat,square:s});changed=true;}const groups=new Set(g.iceWalls.filter(w=>w.owner===seat&&w.expiresAt<=g.turns[seat]).map(w=>w.group));for(const group of groups){const due=g.iceWalls.filter(w=>w.group===group),remaining=g.iceWalls.filter(w=>w.group!==group),safe=g.active.filter(c=>!fourIsCheck(g,c));if(safe.some(c=>fourIsCheck({...g,iceWalls:remaining},c))){events.push({kind:'ice-wall-expiry-deferred',seat,squares:due.map(w=>w.square)});continue;}g.iceWalls=remaining;for(const w of due)events.push({kind:'ice-wall-expired',seat,square:w.square});g.seen={};g.quiet=0;changed=true;}return changed;}
// Only prolong forced passes toward a real, bounded resource opportunity.
// A positive income by itself is not a legal action or a reason to postpone a draw.
function futureEmberAction(g,seat){
 const data=g.emberState?.[seat];if(!data||seatSilenced(g,seat))return false;
 const gain=emberGainAmount(g,seat),trial={...g,emberState:{...g.emberState,[seat]:{...data}}},t=trial.emberState[seat];
 const ctx=legalContext(trial);if(!ctx)return false;
 if(!emberBonusReady(g,seat)&&(gain>0||data.bonus>0)){
  t.bonus=Math.max(1,data.bonus);t.bonusAt=-1;
  if(bonusCandidates(trial,seat).some(a=>legalDelta(trial,a,ctx)))return true;
  t.bonus=data.bonus;t.bonusAt=data.bonusAt;
 }
 const slot=g.powerSlots[seat].inferno;
 if(gain>0&&slot.remaining>0&&slot.readyAt<=g.turns[seat]){
  for(const entry of g.graves[seat])if(RES_COST[entry.type]>data.flames){
   t.flames=RES_COST[entry.type];
   for(const to of infernoTargets(trial,seat,KIT_CONTEXT,entry))if(legalDelta(trial,{intent:{kind:'spell',spellId:'inferno',from:to,to,graveId:entry.id},operation:'infernoRevive'},ctx))return true;
  }
 }
 return false;
}
function expireNovaStart(g,seat,events){if(!g.novaPortals)return false;const due=g.novaPortals.filter(p=>p.owner===seat&&p.expiresAt<=g.turns[seat]);g.novaPortals=g.novaPortals.filter(p=>!due.includes(p));for(const p of due)events.push({kind:'wormhole-expired',seat,from:p.a,to:p.b});return !!due.length;}
function expireNovaEnd(g,seat,events){if(!g.novaPortals)return;const orb=g.novaOrbs[seat];if(orb&&orb.readyAt<g.turns[seat]){delete g.novaOrbs[seat];events.push({kind:'orb-expired',seat,square:orb.square});}if(g.novaSpeed[seat]<=g.turns[seat])delete g.novaSpeed[seat];for(const [source,until] of Object.entries(g.novaSlow[seat]??{}))if(until<=g.turns[seat])delete g.novaSlow[seat][source];if(g.novaSlow[seat]&&!Object.keys(g.novaSlow[seat]).length)delete g.novaSlow[seat];}
function futureDanteIdle(g,seat){
 if(!g.danteState||!Object.keys(g.danteState).length)return false;
 const candidates=Object.values(g.board).filter(p=>p.seat===seat&&p.type!=='k'&&!isInvocation(p)&&(g.stillTurns[p.id]??0)<2);
 if(!candidates.length)return false;
 for(const owner of g.active){
  if(!enemy(g,owner,seat)||g.danteState[owner]?.lastVerse!=='dark'||seatSilenced(g,owner))continue;
  const slot=g.powerSlots[owner].finalverse;if(!slot.remaining||slot.readyAt>g.turns[owner])continue;
  const future=candidates.filter(p=>!blocksImmobilization(g,p,owner)&&!statusAt(g.statusBook,g,p.id,'darkVerse').some(r=>r.source===owner));if(!future.length)continue;
  const trial={...g,turn:owner,stillTurns:{...g.stillTurns}};for(const p of future)trial.stillTurns[p.id]=2;
  const ctx=legalContext(trial);if(!ctx)continue;
  const king=Object.keys(g.board).find(s=>g.board[s].seat===owner&&g.board[s].type==='k');
  if(legalDelta(trial,{intent:{kind:'spell',spellId:'finalverse',from:king,to:king},operation:'danteFinalDark'},ctx))return true;
 }
 return false;
}
function expireRifts(g,seat,events){if(!g.rifts)return false;const live=new Set(Object.values(g.board).filter(p=>p.seat!==null).map(p=>p.id));for(const id of Object.keys(g.rifts))if(!live.has(id))delete g.rifts[id];const groups=new Map();for(const [id,r] of Object.entries(g.rifts)){if(g.active.includes(r.clock)&&(r.until>g.turns[r.clock]||r.clock!==seat&&!r.deferred))continue;const key=r.group??'single:'+id;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(id);}let changed=false;for(const ids of groups.values()){const trial={...g,rifts:{...g.rifts}};for(const id of ids)delete trial.rifts[id];if(g.active.some(c=>!fourIsCheck(g,c)&&fourIsCheck(trial,c))){for(const id of ids)g.rifts[id]={...g.rifts[id],deferred:true};events.push({kind:'rift-expiry-deferred',pieceIds:ids});continue;}g.rifts=trial.rifts;for(const pieceId of ids)events.push({kind:'rift-exit',pieceId});changed=true;}if(changed){g.seen={};g.quiet=0;}return changed;}
function expireInfested(g,seat,events){if(!g.infested)return false;let changed=false;for(const [s,r] of Object.entries(g.infested))if(r.owner===seat&&r.expiresAt<=g.turns[seat]){delete g.infested[s];events.push({kind:'infested-expired',seat,square:s});changed=true;}return changed;}
function expireFloods(g,seat,events){if(!g.floods)return false;let changed=false;for(const [s,r] of Object.entries(g.floods))if(r.owner===seat&&r.expiresAt<=g.turns[seat]){delete g.floods[s];events.push({kind:'flood-expired',seat,square:s});changed=true;}return changed;}
function expireCages(g,seat,events){
 if(!g.cages)return false;const due=g.cages.filter(c=>c.owner===seat&&c.expiresAt<=g.turns[seat]);if(!due.length)return false;const remaining=g.cages.filter(c=>!due.includes(c)),safe=g.active.filter(c=>!fourIsCheck(g,c));if(safe.some(c=>fourIsCheck({...g,cages:remaining},c))){events.push({kind:'cage-expiry-deferred',seat});return false;}g.cages=remaining;g.seen={};g.quiet=0;events.push({kind:'cage-expired',seat,centers:due.map(c=>c.center)});return true;
}
function returnLaika(g,seat,events){const d=g.bryskoState?.seats[seat];if(!d||d.pending===null||g.turns[seat]<d.pending||laikaSquare(g,seat)||storedPieces(g).some(p=>p.seat===seat&&laika(p)))return;const anchors=Object.keys(g.board).filter(s=>{const p=g.board[s];return p.seat===seat&&['r','q','k'].includes(p.type)&&!p.logical&&!isInvocation(p);});const cells=[...new Set(anchors.flatMap(s=>KING.map(([dx,dy])=>offset(s,dx,dy))))].filter(s=>available(g,s,seat)&&!noStop(g,s,seat)).sort((a,b)=>localRank(seat,b)-localRank(seat,a)||localFile(seat,a)-localFile(seat,b));const safe=g.active.filter(c=>!fourIsCheck(g,c));for(const s of cells){const p={id:d.id,seat,type:'n',logical:'laika',moved:true};if(!anchors.some(a=>KING.some(([dx,dy])=>offset(a,dx,dy)===s)&&cageAllows(g,p,a,s,KIT_CONTEXT,false)))continue;const trial={...g,board:{...g.board,[s]:p}};if(safe.some(c=>fourIsCheck(trial,c))||g.active.some(c=>enemy(g,seat,c)&&Object.entries(trial.board).some(([t,u])=>u.seat===c&&u.type==='k'&&attacks(trial,s,p,t))))continue;g.board=trial.board;if(g.graves?.[seat])g.graves[seat]=g.graves[seat].filter(p=>p.id!==d.id);d.pending=null;g.seen={};g.quiet=0;g.passes=0;events.push({kind:'laika-returned',seat,square:s,pieceId:p.id});break;}}
function sampleBrysko(g,seat,events){if(!g.bryskoState)return;const d=g.bryskoState;d.links=d.links.filter(r=>r.owner!==seat||linkHasTime(r,g.turns[seat]));if(d.sample?.seat===seat&&d.sample.turn===g.turns[seat])return;d.sample={seat,turn:g.turns[seat]};for(const [s,p] of Object.entries(g.board))if(p.seat===seat&&p.type==='p'&&!isInvocation(p))for(const owner of g.active.filter(c=>enemy(g,seat,c))){if(ORTH.some(([x,y])=>{const q=g.board[offset(s,x,y)];return q?.seat===owner&&q.token==='oversphere'&&!q.expired;})){g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:owner,kind:'noCapture',clock:'victim-end',duration:1,value:true});events.push({kind:'oversphere-aura',seat,source:owner,pieceId:p.id});}}}
function returnVenari(g,seat,events){
 const v=g.venariState?.[seat];if(!v||v.pending===null||g.turns[seat]<v.pending)return;const king=Object.entries(g.board).find(([,p])=>p.seat===seat&&p.type==='k')?.[0];if(!king)return;const safe=g.active.filter(c=>!fourIsCheck(g,c));for(const s of KING.map(([dx,dy])=>offset(king,dx,dy)).filter(s=>available(g,s,seat)&&!noStop(g,s,seat)).sort((a,b)=>localFile(seat,a)-localFile(seat,b)||localRank(seat,a)-localRank(seat,b))){const p={id:seat+':venari-return',seat,type:'n',logical:'venari',moved:true};if(!cageAllows(g,p,king,s,KIT_CONTEXT,false))continue;const board={...g.board,[s]:p};if(safe.some(c=>fourIsCheck({...g,board},c)))continue;g.board=board;v.pending=null;g.seen={};g.quiet=0;g.passes=0;events.push({kind:'venari-returned',seat,square:s,pieceId:p.id});break;}
}
function resolveMesa(g,before,seat,events,pass=false){if(!g.mesaState)return;const old=new Map(Object.entries(before).map(([s,p])=>[p.id,s]));if(pass&&kit(g,seat)==='mesa')for(const p of Object.values(g.board))if(p.seat===seat&&p.type==='b')delete g.mesaState.moved[p.id];for(const [owner,id] of Object.entries(g.mesaState.peace)){if(!enemy(g,owner,seat))continue;const source=Object.entries(g.board).find(([,p])=>p.id===id&&p.seat===owner&&['b','q'].includes(p.type));if(!pass&&source)for(const [s,p] of Object.entries(g.board)){if(p.seat!==seat||p.type==='k'||isImmobileInvocation(p)||!(old.has(p.id)&&(old.get(p.id)!==s||events.some(e=>e.kind==='wormhole-transfer'&&e.pieceId===p.id))||events.some(e=>['revive','shadow-summoned','nekros-shadow-revived'].includes(e.kind)&&e.piece?.id===p.id))||!attacks(g,source[0],source[1],s)||blocksImmobilization(g,p,owner))continue;g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:owner,kind:'immobile',clock:'victim-end',duration:2,value:true});events.push({kind:'effect',effect:'immobile',seat,pieceId:p.id,source:owner,reason:'peacemaker'});}delete g.mesaState.peace[owner];events.push({kind:'peace-resolved',seat,source:owner});}}
function resolveSolar(g,seat,events){
 if(!g.wisp)return;for(const row of g.wisp.solar)if(row.pending.includes(seat)){
  for(const [square,p] of Object.entries(g.board))if(p.seat===seat&&p.type!=='k'&&!isInvocation(p)&&localFile(row.owner,square)===row.file&&!blocksImmobilization(g,p,row.owner)){g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:row.owner,kind:'immobile',clock:'victim-end',duration:2,value:true});events.push({kind:'effect',effect:'immobile',source:row.owner,seat,pieceId:p.id});}
  row.pending=row.pending.filter(c=>c!==seat);events.push({kind:'solar-resolved',seat,source:row.owner,file:row.file});
 }g.wisp.solar=g.wisp.solar.filter(r=>r.pending.length);
}
function expireFollie(g,seat,events){if(!g.follieBalloons)return false;let changed=false;const anvils=[];
 for(const [t,x] of Object.entries(g.follieSketches).sort(([a],[b])=>a.localeCompare(b)))if(x.owner===seat&&x.expiresAt<=g.turns[seat]){const terrain={...g.follieSketches};delete terrain[t];if(g.active.some(c=>!fourIsCheck(g,c)&&fourIsCheck({...g,follieSketches:terrain},c)))continue;g.follieSketches=terrain;changed=true;events.push({kind:'sketch-expired',seat,square:t,mode:x.kind});if(x.kind==='anvil')anvils.push(t);}
 const previous=g.active.find(c=>nextSeat(c,g.active)===seat),protect=g.active.filter(c=>c===previous||c!==seat&&!fourIsCheck(g,c));
 const due=g.follieBalloons.filter(e=>e.returnDue||!g.active.includes(e.owner)||e.owner===seat&&e.expiresAt<=g.turns[seat]);
 for(const owner of [...new Set(due.map(e=>e.owner))]){let group=due.filter(e=>e.owner===owner),plan=returnBalloonGroup(g,group,false,protect,KIT_CONTEXT);const done=[];if(plan){done.push(plan);}else for(const row of group){const q=returnBalloonGroup(done.at(-1)?.view??g,[row],false,protect,KIT_CONTEXT);if(q)done.push(q);}
  if(done.length){const final=done.at(-1).view;for(const key of ['board','follieBalloons','effects','statusBook','spores','gloom','lokiStripped','prismStripped','stillTurns','wisp','proteaState','rifts','titaniaState','grendel','brotherState','jade','oraxia','koumei','calibanState'])if(final[key]!==undefined)g[key]=final[key];const landed=done.flatMap(x=>x.landed);for(const l of landed){events.push({kind:'balloon-returned',seat:l.owner,square:l.square,pieceId:l.pieceId,bonus:false});if(g.active.includes(l.owner))for(const [dx,dy] of ORTH){const p=g.board[offset(l.square,dx,dy)];if(p&&p.type!=='k'&&enemy(g,l.owner,p.seat)){g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:l.owner,kind:'follieInk',clock:'source-start',duration:2,value:true});if(immolated(g,p)||!blocksImmobilization(g,p,l.owner))g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:l.owner,kind:'immobile',clock:'victim-end',duration:1,value:true});}}}changed=true;}
  for(const row of g.follieBalloons.filter(e=>group.some(x=>x.piece.id===e.piece.id)))row.returnDue=true;
 }for(const t of anvils){const [fx,fy]=FORWARD[seat],[rx,ry]=RIGHT[seat],p=[[fx,fy],[-fx,-fy],[rx,ry],[-rx,-ry]].map(([dx,dy])=>g.board[offset(t,dx,dy)]).find(p=>p?.type==='p'&&enemy(g,seat,p.seat));if(p){g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:seat,kind:'follieInk',clock:'source-start',duration:2,value:true});if(immolated(g,p)||!blocksImmobilization(g,p,seat))g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source:seat,kind:'immobile',clock:'victim-end',duration:1,value:true});}}if(changed){g.seen={};g.quiet=0;}return changed;}
function sampleDawn(g,seat){const data=g.nokkoState?.[seat];if(!data||data.dawnAt===g.turns[seat])return;data.dawnAt=g.turns[seat];data.dawnIds=[];for(const [s,p] of Object.entries(g.board)){if(p.seat!==seat||p.type==='k'||isInvocation(p)||!nearDawn(g,seat,s,KIT_CONTEXT))continue;const safe=g.active.filter(c=>c!==seat&&!fourIsCheck(g,c));data.dawnIds.push(p.id);if(safe.some(c=>fourIsCheck(g,c)))data.dawnIds.pop();}}
function returnBelly(g,seat,events){if(!g.grendel)return;for(const id of g.grendel.entries.map(e=>e.piece.id)){const entry=g.grendel.entries.find(e=>e.piece.id===id);if(!entry)continue;if(!entry.returnDue&&(entry.owner!==seat||entry.due>g.turns[seat]))continue;const p=entry.piece,physical=p.seat===null?{...p,seat:entry.originalSeat}:p,origin=entry.square,[x,y]=xy(origin),safe=g.active.filter(c=>!fourIsCheck(g,c));const [fx,fy]=FORWARD[entry.owner],[rx,ry]=RIGHT[entry.owner],dirs=[[fx,fy],[-fx,-fy],[rx,ry],[-rx,-ry],[fx+rx,fy+ry],[fx-rx,fy-ry],[-fx+rx,-fy+ry],[-fx-rx,-fy-ry]];const rank=t=>{const [u,v]=xy(t),dx=u-x,dy=v-y;return [Math.max(Math.abs(dx),Math.abs(dy)),dirs.findIndex(([a,b])=>a===Math.sign(dx)&&b===Math.sign(dy)),localFile(entry.owner,t),localRank(entry.owner,t)];};const candidates=[origin,...squares.filter(s=>s!==origin).sort((a,b)=>{const u=rank(a),v=rank(b);return u[0]-v[0]||u[1]-v[1]||u[2]-v[2]||u[3]-v[3];})];let returned=false;for(const square of candidates){if(!bellyLanding(g,physical,square))continue;const trial=structuredClone(g),record=trial.grendel.entries.find(e=>e.piece.id===p.id);thawBelly(trial,record,square);if(safe.some(c=>fourIsCheck(trial,c))){if(square===origin)break;continue;}Object.assign(g,trial);g.seen={};g.quiet=0;g.passes=0;events.push({kind:'belly-returned',seat:entry.owner,square,piece:{...g.board[square]},reason:'expiry'});returned=true;break;}if(!returned){entry.returnDue=true;events.push({kind:'belly-return-deferred',seat:entry.owner,pieceId:p.id});}}}
function expireKoumeiChallenge(g,seat,events){const row=g.koumei?.seats[seat];if(row?.challenge&&row.challenge.until<=g.turns[seat]){events.push({kind:'koumei-challenge-expired',seat,id:row.challenge.id});row.challenge=null;}}
function settle(g,events,skipInitialStart=false){
 if(g.result||g.ready)return;
 const forcedPassKeys=g.bryskoState||g.vaubanTiles||g.mesaState||g.rifts||own(g,'ashSample')||g.spores||g.emberState||g.danteState||g.templeState||g.grendel||g.follieBalloons?new Set():null;
 // At most three eliminations and an extra lap for expiring pawn records.
 for(let round=0;round<64&&!g.result&&!g.ready;round++){
  const seat=g.turn;
  if(!g.active.includes(seat))throw Error('Invalid four-seat turn');
  if(!(skipInitialStart&&round===0)){
  if(g.koumei){const due=g.koumei.threads.filter(w=>w.owner===seat&&w.expiresAt<=g.turns[seat]);if(due.length){const threads=g.koumei.threads.filter(w=>!due.includes(w)),view={...g,koumei:{...g.koumei,threads}};if(!g.active.some(c=>!fourIsCheck(g,c)&&fourIsCheck(view,c))){g.koumei.threads=threads;g.passes=0;g.seen={};g.quiet=0;for(const w of due)events.push({kind:'thread-expired',seat,cells:w.cells});}else events.push({kind:'thread-expiry-deferred',seat});}}
  if(g.oraxia){const due=g.oraxia.webs.filter(w=>w.owner===seat&&w.expiresAt<=g.turns[seat]);if(due.length){const webs=g.oraxia.webs.filter(w=>!due.includes(w)),view={...g,oraxia:{...g.oraxia,webs}};if(!g.active.some(c=>!fourIsCheck(g,c)&&fourIsCheck(view,c))){g.oraxia.webs=webs;g.passes=0;g.seen={};g.quiet=0;for(const w of due)events.push({kind:'web-removed',seat,square:w.square,reason:'expired'});}else events.push({kind:'web-expiry-deferred',seat,squares:due.map(w=>w.square)});}}
  if(expireVauban(g,seat,events))g.passes=0;if(expireRifts(g,seat,events))g.passes=0;if(expireTimed(g,'start',seat))g.passes=0;if(expireFollie(g,seat,events))g.passes=0;if(expireCurse(g,seat,events))g.passes=0;if(expireInfested(g,seat,events))g.passes=0;if(expireTitania(g,seat,events))g.passes=0;if(expireBrothers(g,seat,events))g.passes=0;if(expireFloods(g,seat,events))g.passes=0;if(expireNovaStart(g,seat,events))g.passes=0;if(expireIce(g,seat,events))g.passes=0;if(expireCorrosion(g,seat,events))g.passes=0;if(expireZiplines(g,events,seat))g.passes=0;if(expireDecoys(g,seat,events))g.passes=0;if(expireNekrosShadows(g,seat,events))g.passes=0;if(expireProtea(g,seat,events))g.passes=0;if(expireSevagoth(g,seat,events))g.passes=0;if(expireStone(g,seat,events))g.passes=0;if(expireGlass(g,seat,events))g.passes=0;if(expirePillars(g,seat,events))g.passes=0;if(expireBlessed(g,seat,events))g.passes=0;if(expireFires(g,seat,events))g.passes=0;if(expireAlchemy(g,seat,events))g.passes=0;
  if(g.jade){const n=g.jade.wells.length;g.jade.wells=g.jade.wells.filter(w=>w.owner!==seat||w.expiresAt>g.turns[seat]);if(g.jade.wells.length!==n)g.passes=0;}

  if(expireCages(g,seat,events))g.passes=0;returnBelly(g,seat,events);sampleWisp(g,seat);if(startAmp(g,seat,events))g.passes=0;
  if(own(g.ep,seat)){delete g.ep[seat];g.passes=0;events.push({kind:'ep-expired',seat});}
  }
  sampleDawn(g,seat);sampleAshThreats(g,events);sampleBrysko(g,seat,events);
  if(hasLegalCandidate(g)){recordReady(g,events);return;}
  if(fourIsCheck(g,seat)){
   if(g.mode==='teams'){
    const team=FOUR_SEATS.filter(c=>teamIndex(c)!==teamIndex(seat));
    finish(g,{type:'win',winner:team[0],team,loser:seat,reason:'checkmate'},events);return;
   }
   eliminate(g,seat,events);continue;
  }
  // No voluntary pass. Ash may continuously reapply a next-turn prohibition;
  // if the canonical forced-pass position recurs, further passes cannot help.
  if(forcedPassKeys){const passView=g.emberState?{...g,emberState:Object.fromEntries(Object.entries(g.emberState).map(([c,d])=>[c,{...d,flames:Math.min(5,d.flames),bonus:Math.min(1,d.bonus),remainder:d.bonus?0:d.remainder}]))}:g;const key=positionKey(passView);if(forcedPassKeys.has(key)){finish(g,{type:'draw',reason:'stalemate'},events);return;}forcedPassKeys.add(key);}
  resolveAshThreats(g,g.board,events);
  // No voluntary pass: only a forced stalemate at the beginning of a turn.
  if(g.spores){const old=new Map(Object.entries(g.board).map(([s,p])=>[p.id,s]));spreadSpores(g,seat,new Set(),old,(p,source)=>{if(!enemy(g,source,p.seat))return;const n=g.spores[p.id]?.owner===source?g.spores[p.id].count:0;g.spores[p.id]={owner:source,count:Math.min(2,n+1)};if(n===1&&!furyActive(g,p))g.statusBook=putStatus(g.statusBook,g,{pieceId:p.id,source,kind:'noCapture',clock:'victim-end',duration:2,value:true});events.push({kind:'spore',seat,source,pieceId:p.id,count:g.spores[p.id].count});});}
  const effectChanged=!!g.follieBalloons?.some(e=>!e.returnDue&&g.active.includes(e.owner)&&e.expiresAt>g.turns[e.owner])||!!Object.values(g.follieSketches??{}).some(e=>e.expiresAt>g.turns[e.owner])||!!g.grendel?.entries.some(e=>!e.returnDue&&e.due>g.turns[e.owner])||Object.keys(g.cursePairs??{}).length>0||Object.values(g.board).some(p=>nekrosShadow(p)&&p.nekrosShadowUntil>g.turns[p.seat])||!!g.bryskoState?.links.length||g.bryskoState?.seats[seat]?.pending>g.turns[seat]||Object.values(g.calibanState??{}).some(data=>Object.keys(data.windows).length)||!!g.koumei?.threads.some(w=>w.expiresAt>g.turns[w.owner])||!!g.koumei?.seats[seat]?.challenge||!!g.oraxia?.webs.some(w=>w.expiresAt>g.turns[w.owner])||Object.values(g.vaubanTiles??{}).some(t=>t.expiresAt!==undefined)||!!Object.keys(g.mesaState?.peace??{}).length||!!Object.keys(g.mesaState?.moved??{}).length||!!Object.keys(g.rifts??{}).length||!!g.spores||g.kits&&(Object.values(g.infested??{}).some(r=>r.expiresAt>g.turns[r.owner])||[...(g.brotherState?.lights??[]),...(g.brotherState?.holes??[]),...(g.titaniaState?.lanterns??[]),...(g.titaniaState?.razors??[])].some(r=>r.expiresAt>g.turns[r.owner])||Object.entries(g.ampZones??{}).some(([c,z])=>z.expiresAt>g.turns[c])||Object.values(g.noStops??{}).some(n=>n.expiresAt>g.turns[n.owner])||Object.entries(g.proteaState??{}).some(([c,d])=>d.anchor&&d.anchor.expiresAt>g.turns[c])||!!g.cages?.some(c=>c.expiresAt>g.turns[c.owner])||g.venariState?.[seat]?.pending>g.turns[seat]||!!g.wisp?.solar.length||!!Object.keys(g.wisp?.markers??{}).length||Object.values(g.floods??{}).some(r=>r.expiresAt>g.turns[r.owner])||g.novaPortals?.some(p=>p.expiresAt>g.turns[p.owner])||Object.keys(g.novaOrbs??{}).length||g.active.some(c=>novaSlowActive(g,c)||novaSpeedActive(g,c))||Object.values(g.ice??{}).some(r=>r.expiresAt>g.turns[r.owner])||g.iceWalls?.some(w=>w.expiresAt>g.turns[w.owner])||Object.values(g.alchemical??{}).some(t=>t.expiresAt>g.turns[t.owner])||Object.values(g.fires??{}).some(f=>f.expiresAt>g.turns[f.owner])||fourPowerStatus(g,seat).some(p=>(p.remaining||p.free)&&p.wait>0)||Object.keys(g.effects).length>0||!!Object.keys(g.statusBook??{}).length||!!g.ziplinePairs?.length||g.stoneWalls?.some(w=>w.expiresAt>g.turns[w.owner])||g.glassWalls?.some(w=>w.expiresAt>g.turns[w.owner])||g.pillars?.some(w=>!w.expired&&w.expiresAt>g.turns[w.owner])||g.blessedZones?.some(w=>w.expiresAt>g.turns[w.owner])||!!Object.keys(g.disarms??{}).length||(Object.values(g.reaps??{}).some(m=>m.expiresAt>g.turns[m.owner])||Object.values(g.gloom??{}).some(m=>m.expiresAt>g.turns[m.owner]))||g.active.some(c=>fourKitRule(g,c)?.features.some(f=>['decoy-token','sevagoth-system','molt-token','citrine-system','turret-token','mushroom-system','mallet-token','brysko-system'].includes(f)))&&Object.values(g.board).some(p=>isInvocation(p)&&p.expiresAt>g.turns[p.seat]));
  const futureDante=futureDanteIdle(g,seat);if(g.stillTurns)g.stillTurns=danteIdle(g,g.board,seat);
  const newEmberOption=futureEmberAction(g,seat);emberGain(g,seat,events);if(g.templeState?.[seat])g.templeState[seat].lastActionWasMove=false;
  resolveMesa(g,g.board,seat,events,true);resolveSolar(g,seat,events);g.turns[seat]++;expireKoumeiChallenge(g,seat,events);g.ply++;g.quiet++;g.passes++;pruneWisp(g);returnVenari(g,seat,events);
  pruneEffects(g);expireTimed(g,'end',seat);expireDisarms(g);expireNovaEnd(g,seat,events);
  if(effectChanged||newEmberOption||futureDante)g.passes=0;
  events.push({kind:'pass',seat,reason:'stalemate'});
  if(g.passes>=g.active.length&&!Object.keys(g.ep).length){finish(g,{type:'draw',reason:'stalemate'},events);return;}
  g.turn=nextSeat(seat,g.active);
 }
 if(!g.result&&!g.ready)throw Error('Unresolved four-seat turn');
}
export function settleFourTurn(state){const g=structuredClone(state),events=[];settle(g,events);return {state:g,events};}
// Explicit surrender, never an inference from connection state. A noncurrent
// FFA camp disappears without stealing the current camp's turn; recompute
// legal actions in the changed geometry, including any forced begin-turn result.
export function forfeitFourSeat(state,seat){
 if(state.result)return {ok:false,code:'TERMINAL'};
 if(!seatValid(seat)||!state.active.includes(seat))return {ok:false,code:'INACTIVE_SEAT'};
 const g=structuredClone(state),events=[];
 if(g.mode==='teams'){
  const team=FOUR_SEATS.filter(c=>teamIndex(c)!==teamIndex(seat));
  events.push({kind:'forfeit',seat});
  finish(g,{type:'win',winner:team[0],team,loser:seat,reason:'forfeit'},events);
 }else{
  g.ready=false;
  eliminate(g,seat,events,'forfeit');
  settle(g,events);
 }
 return {ok:true,state:g,events};
}
function sameIntent(a,b){
 return plain(b)&&Object.keys(b).length===Object.keys(a).length&&Object.keys(a).every(k=>own(b,k)&&a[k]===b[k]);
}
export function applyFourAction(state,intent){
 if(state.result)return {ok:false,code:'TERMINAL'};
 if(!state.ready)return {ok:false,code:'TURN_NOT_READY'};
 const delta=deltaForIntent(state,intent);
 if(!delta)return {ok:false,code:'ILLEGAL_ACTION'};
 const g=structuredClone(state),seat=g.turn;
 // Delta contains only shallow immutable views of the original board. Clone
 // values so callers mutating a returned state cannot mutate the input.
 g.board=structuredClone(delta.board);g.obstacles=delta.obstacles;g.ep=structuredClone(delta.ep);
 if(delta.effects){g.effects=delta.effects;g.powerSlots=delta.powerSlots;}
 if(delta.pillars)g.pillars=delta.pillars;
 if(delta.spores){g.spores=structuredClone(delta.spores);g.corrosion=structuredClone(delta.corrosion);}
 if(delta.ice){g.ice=structuredClone(delta.ice);g.iceWalls=delta.iceWalls;}
 if(delta.novaPortals){g.novaPortals=delta.novaPortals;g.novaOrbs=delta.novaOrbs;g.novaSlow=delta.novaSlow;g.novaSpeed=delta.novaSpeed;}
 if(delta.rifts)g.rifts=structuredClone(delta.rifts);
 if(delta.mesaState)g.mesaState=delta.mesaState;
 if(delta.vaubanTiles)g.vaubanTiles=delta.vaubanTiles;
 if(delta.floods)g.floods=structuredClone(delta.floods);
 if(delta.titaniaState)g.titaniaState=delta.titaniaState;if(delta.brotherState)g.brotherState=delta.brotherState;
 if(delta.merulinaDissipated)g.merulinaDissipated=delta.merulinaDissipated;
 if(delta.bryskoState)g.bryskoState=delta.bryskoState;
 if(delta.infested)g.infested=structuredClone(delta.infested);
 if(delta.wisp)g.wisp=delta.wisp;if(delta.cages){g.cages=delta.cages;g.venariState=delta.venariState;}
 if(delta.jade)g.jade=delta.jade;
 if(delta.oraxia)g.oraxia=delta.oraxia;
 if(delta.koumei)g.koumei=delta.koumei;
 if(delta.grendel)g.grendel=delta.grendel;
 if(delta.shards){g.shards=delta.shards;g.prismStripped=delta.prismStripped;}
 if(delta.alchemical)g.alchemical=structuredClone(delta.alchemical);if(delta.fires)g.fires=structuredClone(delta.fires);if(delta.statusBook)g.statusBook=delta.statusBook;if(delta.ziplinePairs)g.ziplinePairs=delta.ziplinePairs;if(delta.disarms)g.disarms=delta.disarms;if(delta.lokiStripped)g.lokiStripped=delta.lokiStripped;if(delta.stoneWalls)g.stoneWalls=delta.stoneWalls;if(delta.glassWalls)g.glassWalls=delta.glassWalls;if(delta.restraints)g.restraints=delta.restraints;if(delta.blessedZones)g.blessedZones=delta.blessedZones;
 if(delta.souls){g.souls=delta.souls;g.reaps=structuredClone(delta.reaps);g.gloom=structuredClone(delta.gloom);}
 if(delta.frontierShield)g.frontierShield=delta.frontierShield;if(delta.ampZones)g.ampZones=delta.ampZones;
 if(delta.nokkoState)g.nokkoState=delta.nokkoState;
 if(delta.emberState)g.emberState=delta.emberState;if(delta.graves)g.graves=delta.graves;if(delta.templeState)g.templeState=delta.templeState;
 if(delta.narinIce)g.narinIce=delta.narinIce;
 if(delta.calibanState)g.calibanState=delta.calibanState;
 if(delta.urielState)g.urielState=delta.urielState;
 if(delta.cursePairs)g.cursePairs=delta.cursePairs;
 if(delta.follieBalloons){g.follieBalloons=delta.follieBalloons;g.follieSketches=delta.follieSketches;}
 if(delta.danteState){g.danteState=delta.danteState;g.stillTurns=delta.stillTurns;}
if(delta.proteaState){g.proteaState=delta.proteaState;g.noStops=delta.noStops;}
 if(delta.wukongUsed)g.wukongUsed=delta.wukongUsed;
 if(delta.xakuUsed)g.xakuUsed=delta.xakuUsed;
 resolveAshThreats(g,state.board,delta.events,!!delta.bonus);
 if(delta.bonus){g.passes=0;g.seen={};g.ready=false;settle(g,delta.events,true);return {ok:true,state:g,events:delta.events};}
 emberGain(g,seat,delta.events);
 if(g.templeState?.[seat])g.templeState[seat].lastActionWasMove=['move','zipline','teleport'].includes(intent.kind);
 resolveMesa(g,state.board,seat,delta.events);resolveSolar(g,seat,delta.events);g.ply++;g.turns[seat]++;expireKoumeiChallenge(g,seat,delta.events);pruneWisp(g);g.passes=0;g.quiet=delta.progress?0:g.quiet+1;pruneEffects(g);expireTimed(g,'end',seat);expireAdaptation(g,seat);expireDisarms(g);expireNovaEnd(g,seat,delta.events);returnVenari(g,seat,delta.events);returnLaika(g,seat,delta.events);
 // A pawn may later use a relay to move backwards; on the portal map its
 // ordinary advance is not guaranteed irreversible. Keep repetition keys.
 if(delta.progress&&(allFourMaps[g.topology].portals.length===0&&!g.ziplinePairs?.length&&!g.novaPortals?.length||delta.events.some(e=>e.kind==='capture'||e.kind==='capture-saved'||e.kind==='token-captured'||e.kind==='nekros-shadow-captured'||e.kind==='venari-captured'||e.kind==='destroy'||e.kind==='breach'||e.kind==='spell'||e.promotion)))g.seen={};
 g.ready=false;g.turn=nextSeat(seat,g.active);
 const events=delta.events;settle(g,events);
 return {ok:true,state:g,events};
}

// Fixture constructor is not a deserializer or a transport validator. Accept
// synthetic positions for independent rules tests, but only legal geometry
// and one king per active camp. A terminal/stalemated fixture is settled by
// settleFourTurn explicitly; normal playable fixtures are recorded at start.
export function createFourPosition({board,mode='ffa',topology='obstacles',turn='s',active=FOUR_SEATS,obstacles,ep={},kits,rapid=false,experimentalKits=false,heldKits=false,koumeiSeed,laboratoryMap=false}={}){
 const approvedLab=FOUR_LAB_TOPOLOGIES.includes(topology)&&laboratoryMap===true&&experimentalKits===true;
 if(approvedLab)assertApprovedVariantSelection({topology,kits});
 if(!FOUR_MODES.includes(mode)||!FOUR_TOPOLOGIES.includes(topology)&&!approvedLab||!plain(board)
    ||!Array.isArray(active)||new Set(active).size!==active.length||active.length<2||active.some(c=>!seatValid(c))||!active.includes(turn)||mode==='teams'&&active.length!==4)throw Error('Invalid four-seat fixture');
 const g={version:FOUR_ENGINE_VERSION,mode,topology,turn,active:FOUR_SEATS.filter(c=>active.includes(c)),board:{},
  obstacles:Object.fromEntries(CORNERS.map(c=>[c,own(allFourMaps[topology].clusters,c)?obstacles?.[c]??allFourMaps[topology].initialHp:0])),
  turns:Object.fromEntries(FOUR_SEATS.map(c=>[c,0])),ep:{},ply:0,passes:0,quiet:0,seen:{},result:null,ready:false};
 for(const n of Object.values(g.obstacles))if(!Number.isInteger(n)||n<0||n>2)throw Error('Invalid obstacle HP');
 if(kits!==undefined){
  if(!plain(kits)||Object.entries(kits).some(([c,id])=>!seatValid(c)||!(id==='classic'||own(FOUR_STARTER_KITS,id)||experimentalKits===true&&(own(FOUR_EXPERIMENTAL_KITS,id)||heldKits===true&&own(FOUR_HELD_KITS,id))))||typeof rapid!=='boolean'||typeof experimentalKits!=='boolean'||typeof heldKits!=='boolean')throw Error('Invalid four-seat starter kit');
  if(Object.values(kits).some(id=>id!=='classic')){
   g.kits=Object.fromEntries(FOUR_SEATS.map(c=>[c,kits[c]??'classic']));
   if(heldKits===true&&Object.values(g.kits).some(id=>own(FOUR_HELD_KITS,id)))g.heldKits=true;
   g.rapid=rapid;g.effects={};
   if(heldKits===true&&Object.values(g.kits).some(id=>own(FOUR_HELD_KITS,id)))g.heldKits=true;
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('jade-system')))g.jade={songs:Object.fromEntries(g.active.filter(c=>kit(g,c)==='jade').map(c=>[c,'grace'])),wells:[],stripped:{}};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('oraxia-system')))g.oraxia={webs:[],stripped:{}};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('koumei-system')))g.koumei=newKoumei(koumeiSeed,g.active.filter(c=>kit(g,c)==='koumei'));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('grendel-system')))g.grendel={entries:[],stripped:{}};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('wisp-system')))g.wisp=emptyWisp();
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('yareli-system')))g.merulinaDissipated=Object.fromEntries(g.active.filter(c=>kit(g,c)==='yareli').map(c=>[c,false]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('brysko-system')))g.bryskoState={seats:Object.fromEntries(g.active.filter(c=>kit(g,c)==='brysko').map(c=>[c,{used:false,pending:null,id:null}])),links:[],sample:null};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('khora-system'))){g.cages=[];g.venariState=Object.fromEntries(g.active.filter(c=>kit(g,c)==='khora').map(c=>[c,{used:false,pending:null}]));}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('citrine-system'))){g.shards=Object.fromEntries(g.active.filter(c=>kit(g,c)==='citrine').map(c=>[c,0]));g.prismStripped={};}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('pillar-terrain')))g.pillars=[];
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('timed-status')))g.statusBook={};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('uriel-system')))g.urielState=Object.fromEntries(g.active.filter(c=>kit(g,c)==='uriel').map(c=>[c,{sulfur:0,grave:[]}]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('follie-system'))){g.follieBalloons=[];g.follieSketches={};}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('temple-system')))g.templeState=Object.fromEntries(g.active.filter(c=>kit(g,c)==='temple').map(c=>[c,{lizzie:0,lastActionWasMove:false}]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('ice-terrain'))){g.ice={};g.iceWalls=[];}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('nova-system'))){g.novaPortals=[];g.novaOrbs={};g.novaSlow={};g.novaSpeed={};}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('rift-plane')))g.rifts={};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('flood-terrain')))g.floods={};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('titania-state')))g.titaniaState={lanterns:[],razors:[]};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('brother-system')))g.brotherState={teams:Object.fromEntries(g.active.filter(c=>kit(g,c)==='siriusorion').map(c=>[c,{active:'sirius',stars:[]}])),lights:[],holes:[],stripped:{}};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('infested-terrain')))g.infested={};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('blessed-terrain')))g.blessedZones=[];
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('ash-snapshot')))g.ashSample=null;
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('sevagoth-system'))){g.souls=Object.fromEntries(g.active.filter(c=>kit(g,c)==='sevagoth').map(c=>[c,0]));g.reaps={};g.gloom={};}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('spore-memory'))){g.spores={};g.corrosion={};}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('vauban-terrain')))g.vaubanTiles={};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('protea-system'))){g.proteaState=Object.fromEntries(g.active.filter(c=>kit(g,c)==='protea').map(c=>[c,{cadenceCount:0,cadenceReady:false,anchor:null}]));g.noStops={};}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('mallet-token'))){g.ampZones={};g.ampSample={};}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('wukong-system')))g.wukongUsed=Object.fromEntries(g.active.filter(c=>kit(g,c)==='wukong').map(c=>[c,false]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('xaku-system')))g.xakuUsed=Object.fromEntries(g.active.filter(c=>kit(g,c)==='xaku').map(c=>[c,false]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('frontier-shield')))g.frontierShield=Object.fromEntries(g.active.filter(c=>kit(g,c)==='hildryn').map(c=>[c,false]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('mushroom-system')))g.nokkoState=Object.fromEntries(g.active.filter(c=>kit(g,c)==='nokko').map(c=>[c,{decompositionUsed:false,dawnAt:-1,dawnIds:[]}]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('ember-system'))){g.emberState=Object.fromEntries(g.active.filter(c=>kit(g,c)==='ember').map(c=>[c,{flames:0,remainder:0,bonus:0,bonusAt:-1,immolationId:null}]));g.graves=Object.fromEntries(g.active.map(c=>[c,[]]));}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('narin-resource')))g.narinIce=Object.fromEntries(g.active.filter(c=>kit(g,c)==='narin').map(c=>[c,0]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('caliban-system')))g.calibanState=Object.fromEntries(g.active.filter(c=>kit(g,c)==='caliban').map(c=>[c,{grave:[],adaptKind:null,windows:{},stripped:[]}]));
   if(!g.graves&&FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('nekros-shadows')))g.graves=Object.fromEntries(g.active.map(c=>[c,[]]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('curse-link')))g.cursePairs={};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('dante-system'))){g.danteState=Object.fromEntries(g.active.filter(c=>kit(g,c)==='dante').map(c=>[c,{pages:0,lastVerse:null}]));g.stillTurns={};}
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('mesa-system')))g.mesaState={moved:{},ballistic:{},peace:{}};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('restraint-resource')))g.restraints=Object.fromEntries(g.active.filter(c=>fourKitRule(g,c)?.features.includes('restraint-resource')).map(c=>[c,4]));
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('stone-terrain')))g.stoneWalls=[];
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('glass-terrain')))g.glassWalls=[];
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('dynamic-fire')))g.fires={};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('alchemical-terrain')))g.alchemical={};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('dynamic-zipline')))g.ziplinePairs=[];
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('seat-disarm')))g.disarms={};
   if(FOUR_SEATS.some(c=>fourKitRule(g,c)?.features.includes('dynamic-capture-guard')))g.lokiStripped={};
   g.powerSlots=Object.fromEntries(FOUR_SEATS.map(c=>[c,Object.fromEntries((fourKitRule(g,c)?.meta.spells??[]).map(sp=>{
    const unlockAt=rapid?0:sp.unlock-1;
    return [sp.id,{remaining:sp.uses,readyAt:unlockAt,unlockAt}];
   }))]));
  }
 }
 const ids=new Set();
 for(const [s,p] of Object.entries(board)){
  if(p===undefined)continue; // convenient explicit fixture deletion
  if(!plain(p)||!TYPES.includes(p.type)||p.seat!==null&&!g.active.includes(p.seat)||p.seat===null&&p.type==='k'||!available(g,s))throw Error('Invalid four-seat piece at '+s);
  const id=p.id??(p.seat??'neutral')+':'+s;
  if(typeof id!=='string'||!id||id.length>128||ids.has(id)||g.venariState&&/^[senw]:venari-return$/.test(id))throw Error('Invalid piece identity');
  if(p.moved!==undefined&&typeof p.moved!=='boolean')throw Error('Invalid moved flag');
  if(p.demonName!==undefined&&!demon(p))throw Error('Invalid demon identity');
  if(p.logical!==undefined&&!(g.oraxia&&kit(g,p.seat)==='oraxia'&&p.logical==='weaver'&&p.type==='r')&&!(g.merulinaDissipated&&kit(g,p.seat)==='yareli'&&merulina(p))&&!(g.brotherState&&g.heldKits&&kit(g,p.seat)==='siriusorion'&&brother(p))&&!(g.jade&&kit(g,p.seat)==='jade'&&p.logical==='seraph'&&p.type==='q')&&!(g.venariState&&kit(g,p.seat)==='khora'&&p.logical==='venari'&&p.type==='n')&&!(twin(p)&&kit(g,p.seat)==='wukong'&&experimentalKits)&&!(heldKits===true&&experimentalKits===true&&p.logical==='golem'&&p.type==='n'&&kit(g,p.seat)==='atlas')&&!(g.heldKits&&kit(g,p.seat)==='caliban'&&sentient(p))&&!(g.urielState&&kit(g,p.seat)==='uriel'&&demon(p))&&!(g.bryskoState&&kit(g,p.seat)==='brysko'&&laika(p)))throw Error('Invalid logical fixture');
  if(p.token==='clone'&&(!clone(p)||kit(g,p.seat)!=='mirage'||!experimentalKits||p.logical!==undefined))throw Error('Invalid clone fixture');ids.add(id);g.board[s]={id,seat:p.seat,type:p.type,moved:p.moved??false,...(p.logical?{logical:p.logical}:{}),...(p.logical==='golem'?{golemUsed:false,golemGuard:false}:{}),...(clone(p)?{token:'clone'}:{}),...(demon(p)?{demonName:p.demonName}:{})};
 }
 for(const c of Object.keys(g.jade?.songs??{}))if(Object.values(g.board).filter(p=>p.seat===c&&seraph(p)).length!==1)throw Error('Exactly one logical Seraph per Jade fixture');
 for(const c of Object.keys(g.merulinaDissipated??{}))if(Object.values(g.board).filter(p=>p.seat===c&&merulina(p)).length!==1)throw Error('Exactly one logical Merulina per Yareli fixture');
 for(const c of g.active.filter(c=>kit(g,c)==='oraxia'))if(Object.values(g.board).filter(p=>p.seat===c&&weaver(p)).length!==2)throw Error('Exactly two logical Weavers per Oraxia fixture');
 for(const c of Object.keys(g.calibanState??{}))if(Object.values(g.board).filter(p=>p.seat===c&&sentient(p)).length>2)throw Error('At most two logical Conculysts per Caliban fixture');
 for(const c of Object.keys(g.urielState??{})){const named=Object.values(g.board).filter(p=>p.seat===c&&demon(p));if(named.length>3||new Set(named.map(p=>p.demonName)).size!==named.length)throw Error('Invalid Uriel demon roster');}
 for(const c of Object.keys(g.bryskoState?.seats??{})){const units=Object.values(g.board).filter(p=>p.seat===c&&laika(p));if(units.length!==1)throw Error('Exactly one logical Laika per Brysko fixture');g.bryskoState.seats[c].id=units[0].id;}
 for(const c of Object.keys(g.venariState??{}))if(Object.values(g.board).filter(p=>p.seat===c&&venari(p)).length!==1)throw Error('Exactly one logical Venari per Khora fixture');
 if(g.brotherState){for(const c of Object.keys(g.brotherState.teams))for(const role of ['sirius','orion'])if(Object.values(g.board).filter(p=>p.seat===c&&brother(p)===role).length>1)throw Error('Duplicate logical brother');pruneBrothers(g,g.board,g.brotherState);}
 for(const c of g.active)if(Object.values(g.board).filter(p=>p.seat===c&&p.type==='k').length!==1)throw Error('Exactly one sovereign per active seat');
 if(!plain(ep))throw Error('Invalid en passant fixture');
 for(const [c,e] of Object.entries(ep)){
  const p=g.board[e?.square];
  if(!plain(e)||e.owner!==c||!g.active.includes(c)||!validSquare(e.passed)||!available(g,e.passed)
     ||p?.seat!==c||p.type!=='p'||p.id!==e.pawnId)throw Error('Invalid en passant identity');
  g.ep[c]={owner:c,pawnId:e.pawnId,square:e.square,passed:e.passed};
 }
 sampleDawn(g,g.turn);sampleAshThreats(g,[]);sampleBrysko(g,g.turn,[]);
 if(hasLegalCandidate(g))recordReady(g,[]);
 return g;
}
export function newFourGame({mode='ffa',topology='obstacles',firstSeat='s',kits,rapid=false,experimentalKits=false}={}){
 if(!FOUR_TOPOLOGIES.includes(topology))throw Error('Invalid four-seat fixture');
 if(Object.values(kits??{}).some(id=>['rhino','valkyr','gara','baruuk','styanax','gyre','oberon','garuda','revenant','khora','citrine','qorvex','dagath','mirage','gauss','wukong','xaku','equinox','mesa','yareli','vauban','uriel','brysko','follie'].includes(id))){
  if(experimentalKits!==true||rapid!==false||!plain(kits)||Object.entries(kits).some(([s,id])=>!seatValid(s)||!(id==='classic'||own(FOUR_STARTER_KITS,id)||own(FOUR_EXPERIMENTAL_KITS,id))))throw Error('Invalid experimental native kit selection');
  const selected=Object.fromEntries(FOUR_SEATS.map(s=>[s,kits[s]??'classic']));
  const nativeTwins=Object.values(selected).includes('wukong');const {board}=Object.values(selected).includes('brysko')?buildBryskoNativeFormation(selected,topology,{nativeTwins}):Object.values(selected).includes('uriel')?buildUrielNativeFormation(selected,topology,{nativeTwins}):Object.values(selected).includes('yareli')?buildYareliNativeFormation(selected,topology,{nativeTwins}):Object.values(selected).includes('mirage')?buildMirageNativeFormation(selected,topology,{nativeTwins}):Object.values(selected).includes('khora')?buildKhoraNativeFormation(selected,topology,{nativeTwins}):buildRosterFormation(selected,topology,{nativeTwins});
  const g=createFourPosition({board,mode,topology,turn:firstSeat,kits:selected,rapid,experimentalKits});
  if(FOUR_SEATS.some(s=>fourIsCheck(g,s))||!g.ready)throw Error('Native kit opening safety gate failed');
  return g;
 }
 const board={},row=['r','n','b','q','k','b','n','r'];
 const group=(x,y,row)=>[...row].map((type,i)=>[x+i,y,type]);
 const spawn=FOUR_MAPS[topology]?.spawn;
 if(spawn){
  const main=spawn==='split-6'?[...group(4,0,'qbkrn'),...group(4,1,'ppppp')]:[...group(3,0,'rbqkbnr'),...group(3,1,'ppppppp')];
  const outpost=spawn==='split-6'?[...group(3,3,'rbn'),...group(3,4,'ppp')]:[[1,0,'n'],[0,1,'p']];
  for(const seat of FOUR_SEATS){for(const [x,y,type] of main)board[fourSquareAt(seat,x-3,y)]={seat,type,moved:type!=='p'};for(const [x,y,type] of outpost)board[fourSquareAt(seat,x-3,y)]={seat,type,moved:true};}
  return settleFourTurn(createFourPosition({mode,topology,turn:firstSeat,board,kits,rapid,experimentalKits})).state;
 }
 for(const seat of FOUR_SEATS)for(let u=0;u<8;u++){
  board[fourSquareAt(seat,u,0)]={seat,type:row[u],moved:false};
  board[fourSquareAt(seat,u,1)]={seat,type:'p',moved:false};
 }
 return settleFourTurn(createFourPosition({mode,topology,turn:firstSeat,board,kits,rapid,experimentalKits})).state;
}

// Historical fixture helper; the normal experimental constructor now uses the same exact gate.
export function newKhoraHeldGame({mode='ffa',topology='obstacles',firstSeat='s',kits,heldKits=false}={}){
 if(heldKits!==true||!plain(kits)||Object.keys(kits).length!==4||!FOUR_SEATS.every(s=>own(kits,s))||!Object.values(kits).includes('khora'))throw Error('Invalid held native kit selection');
 return newFourGame({kits,mode,topology,firstSeat,experimentalKits:true});
}

// Explicit Titania laboratory; Avant-postes canonical capture-hold still refuses.
export function newTitaniaHeldGame({mode='ffa',topology='cross',firstSeat='s',kits,heldKits=false}={}){
 if(heldKits!==true||!plain(kits)||Object.keys(kits).length!==4||!FOUR_SEATS.every(s=>own(kits,s))||!Object.values(kits).includes('titania'))throw Error('Invalid held native kit selection');
 const {board}=buildRosterFormation(kits,topology);const g=createFourPosition({board,mode,topology,turn:firstSeat,kits,experimentalKits:true,heldKits:true});
 if(FOUR_SEATS.some(s=>fourIsCheck(g,s))||!g.ready||fourLegalActions(g).some(a=>a.kind==='move'&&(g.board[a.to]||a.enPassant)))throw Error('Native Titania opening safety gate failed');return g;
}
export function newSiriusHeldGame({mode='ffa',topology='cross',firstSeat='s',kits,heldKits=false}={}){if(heldKits!==true||!plain(kits)||Object.keys(kits).length!==4||!FOUR_SEATS.every(s=>own(kits,s))||!Object.values(kits).includes('siriusorion'))throw Error('Invalid held native kit selection');const {board}=buildSiriusNativeFormation(kits,topology);return createFourPosition({board,mode,topology,turn:firstSeat,kits,experimentalKits:true,heldKits:true});}
// Held logical laboratory only, not part of newFourGame.
export function newCalibanHeldGame({mode='ffa',topology='obstacles',firstSeat='s',kits,heldKits=false}={}){
 if(heldKits!==true||!plain(kits)||Object.keys(kits).length!==4||!FOUR_SEATS.every(s=>own(kits,s))||!Object.values(kits).includes('caliban'))throw Error('Invalid held native kit selection');
 const {board}=buildCalibanNativeFormation(kits,topology);
 return createFourPosition({board,mode,topology,turn:firstSeat,kits,experimentalKits:true,heldKits:true});
}
// Explicit Nidus laboratory only; registry HOLD split maps still refuse.
export function newNidusHeldGame({mode='ffa',topology='cross',firstSeat='s',kits,heldKits=false}={}){
 if(heldKits!==true||!plain(kits)||Object.keys(kits).length!==4||!FOUR_SEATS.every(s=>own(kits,s))||!Object.values(kits).includes('nidus'))throw Error('Invalid held native kit selection');
 const {board}=buildRosterFormation(kits,topology);
 const g=createFourPosition({board,mode,topology,turn:firstSeat,kits,experimentalKits:true,heldKits:true});
 if(FOUR_SEATS.some(s=>fourIsCheck(g,s))||!g.ready||fourLegalActions(g).some(a=>a.kind==='move'&&(g.board[a.to]||a.enPassant)))throw Error('Native Nidus opening safety gate failed');
 return g;
}
