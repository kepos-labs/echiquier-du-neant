import * as E from '../public/echiquier/engine.mjs?v=22.0';
import {FOUR_SEATS,FOUR_MAPS,FOUR_TOPOLOGIES,fourSquareAt} from '../public/echiquier/four-engine.mjs';
import assert from 'node:assert/strict';
const ord=s=>Number(s[1])*10+s.charCodeAt(0)-97;
const square=(x,y)=>String.fromCharCode(97+x)+(y+1);
const local=s=>[s.charCodeAt(0)-97,Number(s.slice(1))-1];
const standardTargets=Object.freeze({
 expedition: {rear:['d1','f1','e1','h1','g1'],rearXY:[[4,0],[5,0],[6,0],[7,0],[8,0]],front:['d2','e2','f2','g2','h2'],frontXY:[[4,1],[5,1],[6,1],[7,1],[8,1]],det:['a1','c1','b1','a2','b2','c2'],detXY:[[3,3],[4,3],[5,3],[3,4],[4,4],[5,4]]},
 island_deployment:{rear:['a1','c1','d1','e1','f1','g1','h1'],rearXY:Array.from({length:7},(_,i)=>[3+i,0]),front:['b2','c2','d2','e2','f2','g2','h2'],frontXY:Array.from({length:7},(_,i)=>[3+i,1])}
});
// Source is the real 1v1 initialization, not a row of letters. Preserve
// original ids/logical metadata in an independent manifest, never make an
// unsupported logical piece appear to be a certified classical piece.
export function actualFormation(frame){
 if(!Object.hasOwn(E.FRAMES,frame))throw Error('UNKNOWN_FRAME');
 const g=E.newGame(frame,'volt',undefined,{seed:1}),fen=g.chess.fen(),rights=fen.split(' ')[2].replace(/[^KQ]/g,'');
 const units=g.chess.board().flat().filter(p=>p?.color==='w').map(p=>Object.freeze({source:p.square,id:g.ids[p.square],type:p.type,logicalKind:E.logicalPiece(g,p.square).kind,fx:structuredClone(g.fx[g.ids[p.square]]??{}),moved:!!g.fx[g.ids[p.square]]?.hasMoved}));
 return {frame,formation:E.FORMATIONS[frame],fen:fen.split(' ')[0].split('/').slice(-3).join('/'),rights,units:units.sort((a,b)=>ord(a.source)-ord(b.source)),team:structuredClone(g.team.w)};
}
function available(topology,s){const m=FOUR_MAPS[topology];return !m.holes.includes(s)&&!Object.values(m.clusters).some(c=>c.includes(s));}
function choices(items,k,start=0,picked=[],out=[]){if(picked.length===k){out.push(picked.slice());return out;}for(let i=start;i<=items.length-(k-picked.length);i++){picked.push(items[i]);choices(items,k,i+1,picked,out);picked.pop();}return out;}
function orderedAssignment(units,targets){
 // Monotonic minimum file-distance assignment, deterministic tie break.
 if(units.length>targets.length)throw Error('ROW_CAPACITY');const sorted=units.slice().sort((a,b)=>ord(a.source)-ord(b.source));
 const best=choices(targets,sorted.length).map(t=>({t,cost:t.reduce((s,p,i)=>s+Math.abs(p[0]-(local(sorted[i].source)[0]+3)),0)})).sort((a,b)=>a.cost-b.cost||JSON.stringify(a.t).localeCompare(JSON.stringify(b.t)))[0];
 return sorted.map((u,i)=>[u,best.t[i]]);
}
const sourceDistance=(u,source)=>{let [x,y]=local(u.source),[a,b]=local(source);return Math.abs(x-a)+2*Math.abs(y-b);};
const logicalSpecial=u=>u.logicalKind!==u.type;
function pick(unassigned,source,want,allowSpecial=true){
 const sorted=[...unassigned.values()].filter(u=>u.type!=='k'&&(want===null||(want==='p'?u.type==='p':u.type!=='p'))&&(allowSpecial||!logicalSpecial(u))).sort((a,b)=>sourceDistance(a,source)-sourceDistance(b,source)||ord(a.source)-ord(b.source));
 return sorted[0]??null;
}
function makePlacement(src,topology,advancedOverride,rearOverride){
 const unassigned=new Map(src.units.map(u=>[u.source,u])),placements=[],used=new Set();
 const split=!!FOUR_MAPS[topology].spawn;
 const put=(u,xy,group,why)=>{
  if(!u||!unassigned.has(u.source))throw Error('DUPLICATE_ID');const [x,y]=xy,s=square(x,y);
  if(!available(topology,s)||used.has(s))throw Error('BLOCKED_OR_OCCUPIED:'+s);
  if(u.type==='k'&&(group!=='main'||y!==0))throw Error('ROYAL_OUTSIDE_BASTION');
  let moved=u.moved||split&&(group!=='main'||u.type!=='p');
  if(u.type==='p'&&(y>1||group==='reserve'||group==='detachment'))moved=true;
  if(u.type==='k')moved=split||!src.rights;
  if(u.type==='r'&&(u.source==='a1'||u.source==='h1'))moved=split||!src.rights.includes(u.source==='a1'?'Q':'K');
  // No relocated rook may inherit a castling right from a different source.
  if(u.type==='r'&&(split||u.source!=='a1'&&u.source!=='h1'))moved=true;
  if(u.type==='k'&&u.source!=='e1')moved=true;
  placements.push({...u,xy,localSquare:s,group,why,moved});unassigned.delete(u.source);used.add(s);
 };
 if(!split){
  for(const u of src.units.filter(u=>local(u.source)[1]<2)){const [x,y]=local(u.source),xy=rearOverride?.[u.source]??[x+3,y];if(!Array.isArray(xy)||xy[1]!==y||y!==0&&xy[0]!==x+3||['k','r'].includes(u.type)&&xy[0]!==x+3)throw Error('INVALID_REAR_VARIANT');put(u,xy,'main',xy[0]===x+3?'direct':'rear-variant');}
  const advanced=src.units.filter(u=>local(u.source)[1]===2),opts=Array.from({length:8},(_,i)=>[i+3,2]).filter(([x,y])=>available(topology,square(x,y)));
  const assigned=advancedOverride?advanced.map(u=>[u,advancedOverride[u.source]]):orderedAssignment(advanced,opts);
  for(const [u,xy] of assigned){if(!Array.isArray(xy)||xy[1]!==2)throw Error('INVALID_ADVANCED_VARIANT');const direct=xy[0]===local(u.source)[0]+3;put(u,xy,'main',direct?'direct':advancedOverride?'advanced-variant':'fortified-fold');}
 }else if(topology==='expedition'){
  const t=standardTargets.expedition;
  // Preserve exact existing map formation for starters. Prioritise all existing
  // requested source identities before filling holes, to avoid accidentally
  // reassociating another unit that had a valid canonical slot.
  for(let i=0;i<t.rear.length;i++){const u=unassigned.get(t.rear[i]);if(u)put(u,t.rearXY[i],'main','split-anchor');}
  for(let i=0;i<t.front.length;i++){const u=unassigned.get(t.front[i]);if(u)put(u,t.frontXY[i],'main','split-anchor');}
  const det=t.det.map((source,i)=>({source,xy:t.detXY[i],want:i<3?'nonpawn':'p'}));
  for(const item of det){const u=unassigned.get(item.source);if(u)put(u,item.xy,'detachment','split-anchor');}
  for(const item of det)if(!used.has(square(...item.xy))){let u=pick(unassigned,item.source,item.want,false)??pick(unassigned,item.source,item.want)??pick(unassigned,item.source,null,false)??pick(unassigned,item.source,null);if(!u){
    // If no spare unit because an unusual back rank omitted one, relocate a
    // non-royal main unit of closest matching type, keeping total material.
    const options=placements.filter(p=>p.group==='main'&&p.type!=='k').sort((a,b)=>Number((a.type==='p')!==(item.want==='p'))-Number((b.type==='p')!==(item.want==='p'))||Number(logicalSpecial(a))-Number(logicalSpecial(b))||sourceDistance(a,item.source)-sourceDistance(b,item.source)||ord(a.source)-ord(b.source));
    const prior=options[0];if(!prior)throw Error('DETACHMENT_CAPACITY');placements.splice(placements.indexOf(prior),1);used.delete(prior.localSquare);u=src.units.find(x=>x.source===prior.source);unassigned.set(u.source,u);
   }put(u,item.xy,'detachment','split-reassigned');}
  // Preserve every other remaining source, using vacant main slots first then
  // a third rank of free cells. Never put royal in reserve or delete extras.
  const spare=[...t.rearXY,...t.frontXY,...Array.from({length:8},(_,i)=>[i+3,2])].filter(x=>!used.has(square(...x))&&available(topology,square(...x)));
  for(const u of [...unassigned.values()].sort((a,b)=>ord(a.source)-ord(b.source))){
   const i=spare.findIndex(([x,y])=>u.type==='k'?y===0:u.type==='p'?y>=Math.max(1,local(u.source)[1]):y!==1);const j=i>=0?i:spare.findIndex(([,y])=>u.type!=='p'||y>=Math.max(1,local(u.source)[1]));if(j<0)throw Error('SPLIT_EXTRA_CAPACITY');put(u,spare.splice(j,1)[0],'main','split-extra');}
 }else if(topology==='island_deployment'){
  const t=standardTargets.island_deployment;
  const preferred=unassigned.get('b1');const reserve=preferred&&preferred.type!=='p'&&preferred.type!=='k'&&!logicalSpecial(preferred)?preferred:[...unassigned.values()].filter(u=>u.type==='n'&&!logicalSpecial(u)).sort((a,b)=>sourceDistance(a,'b1')-sourceDistance(b,'b1')||ord(a.source)-ord(b.source))[0]??pick(unassigned,'b1','nonpawn',false)??pick(unassigned,'b1','nonpawn');
  const pawn=unassigned.get('a2')?.type==='p'?unassigned.get('a2'):pick(unassigned,'a2','p');
  if(!reserve||!pawn)throw Error('RESERVE_CAPACITY');
  put(reserve,[1,0],'reserve','relay-ready');put(pawn,[0,1],'reserve','relay-ready');
  for(let i=0;i<t.rear.length;i++){const u=unassigned.get(t.rear[i]);if(u)put(u,t.rearXY[i],'main','island-anchor');}
  for(let i=0;i<t.front.length;i++){const u=unassigned.get(t.front[i]);if(u)put(u,t.frontXY[i],'main','island-anchor');}
  // Reserve every mainland exit of any island; in the S bastion this excludes
  // e3 and j3, which could otherwise trap reserve units in their own start.
  const endpoints=new Set(FOUR_MAPS[topology].portals.flat());
  const spare=[...t.rearXY,...t.frontXY,...Array.from({length:8},(_,i)=>[i+3,2])].filter(x=>!used.has(square(...x))&&available(topology,square(...x))&&!endpoints.has(square(...x)));
  for(const u of [...unassigned.values()].sort((a,b)=>ord(a.source)-ord(b.source))){
   const i=spare.findIndex(([,y])=>u.type==='k'?y===0:u.type==='p'?y>=Math.max(1,local(u.source)[1]):y===0||y===2);const j=i>=0?i:spare.findIndex(([,y])=>u.type!=='p'||y>=Math.max(1,local(u.source)[1]));if(j<0)throw Error('ISLAND_EXTRA_CAPACITY');put(u,spare.splice(j,1)[0],'main','island-extra');}
 }else throw Error('UNKNOWN_SPLIT_TOPOLOGY');
 if(unassigned.size||placements.length!==src.units.length)throw Error('LOST_IDENTITY');
 const ids=new Set(placements.map(u=>u.id));assert.equal(ids.size,src.units.length);
 return placements;
}
export function transposedFormation(frame,topology,{advancedOverride,rearOverride}={}){
 if(!FOUR_TOPOLOGIES.includes(topology))throw Error('UNKNOWN_MAP');
 if((advancedOverride||rearOverride)&&FOUR_MAPS[topology].spawn)throw Error('NO_ADVANCED_OVERRIDE_ON_SPLIT');
 const src=actualFormation(frame),placements=makePlacement(src,topology,advancedOverride,rearOverride);
 return {frame,topology,source:src,placements,logicalUnsupported:src.units.filter(logicalSpecial).map(u=>({source:u.source,id:u.id,kind:u.logicalKind})),adapted:placements.filter(p=>p.why!=='direct').map(p=>({source:p.source,to:p.localSquare,why:p.why}))};
}
export function seatFormation(formation,seat){
 return formation.placements.map(u=>({...u,square:fourSquareAt(seat,u.xy[0]-3,u.xy[1]),seat,seatId:seat+':'+u.id}));
}
export function assemble(formationsBySeat){
 const board={},manifest={};
 for(const seat of FOUR_SEATS)for(const u of seatFormation(formationsBySeat[seat],seat)){
  if(board[u.square])throw Error('CROSS_SEAT_COLLISION:'+u.square);
  board[u.square]={seat,type:u.type,moved:u.moved,id:u.seatId};manifest[u.seatId]=u;
 }
 return {board,manifest};
}
