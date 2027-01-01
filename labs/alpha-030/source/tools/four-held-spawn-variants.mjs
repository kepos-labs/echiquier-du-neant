import {FOUR_SEATS,FOUR_MODES,FOUR_TOPOLOGIES,FOUR_MAPS,createFourPosition,fourCell,fourLegalActions,fourIsCheck,applyFourAction} from '../public/echiquier/four-engine.mjs';
import {FOUR_FORMATION_REGISTRY as registry} from '../public/echiquier/four-formation-registry.mjs';
import {transposedFormation,assemble,seatFormation} from './four-formation-oracle.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const XY=s=>[s.charCodeAt(0)-97,Number(s.slice(1))-1],sq=(x,y)=>x>=0&&x<14&&y>=0&&y<14?String.fromCharCode(97+x)+(y+1):null;
const orth=[[1,0],[-1,0],[0,1],[0,-1]],diag=[[1,1],[1,-1],[-1,1],[-1,-1]],king=[...orth,...diag],
 fwd={s:[0,1],e:[-1,0],n:[0,-1],w:[1,0]};
const sameTeam=(g,a,b)=>a===b||g.mode==='teams'&&FOUR_SEATS.indexOf(a)%2===FOUR_SEATS.indexOf(b)%2;
const hard=(g,s)=>!s||['void','obstacle'].includes(fourCell(g,s));
const geom=(dx,dy)=>({orth:!dx||!dy,diag:Math.abs(dx)===Math.abs(dy),dist:Math.max(Math.abs(dx),Math.abs(dy))});
function knightRoute(g,from,to){let [x,y]=XY(from),[a,b]=XY(to),dx=a-x,dy=b-y;if(Math.abs(dx*dy)!==2||Math.abs(dx)+Math.abs(dy)!==3)return false;
 const sx=Math.sign(dx),sy=Math.sign(dy),nx=Math.abs(dx),ny=Math.abs(dy);
 return [true,false].some(h=>{let cx=x,cy=y,steps=[];const H=()=>{for(let i=0;i<nx;i++){cx+=sx;steps.push(sq(cx,cy));}},V=()=>{for(let i=0;i<ny;i++){cy+=sy;steps.push(sq(cx,cy));}};if(h){H();V();}else{V();H();}return steps.slice(0,-1).every(s=>!hard(g,s));});
}
// Bounded, conservative STARTING geometry of the source logical pieces.
 // No kit effects, autonomies, extra move or actual native port. A clear
 // result is evidence against proxy false positives, not kit admission.
function envelope(g,manifest,from,to,{capture=false}={}){
 const p=g.board[from],u=manifest[p?.id];if(!p||!u||from===to||hard(g,to))return false;
 const [x,y]=XY(from),[a,b]=XY(to),dx=a-x,dy=b-y,k=u.logicalKind,{orth:O,diag:D,dist:n}=geom(dx,dy);
 if(k==='clone')return false;
 if(k==='golem')return n===1;
 if(k==='sirius'||k==='orion')if(capture&&k==='orion')return false; // source starts Sirius active.
 if(p.type==='p'){const [fx,fy]=fwd[p.seat];return fx?dx===fx&&Math.abs(dy)===1:dy===fy&&Math.abs(dx)===1;}
 if(['venari','laika','shadow'].includes(k)||p.type==='n'&&k==='n')return knightRoute(g,from,to);
 if(p.type==='k')return n===1;
 let cap;
 switch(k){case'twin':cap=O?3:D?2:0;break;case'sirius':cap=D?7:O?1:0;break;case'orion':cap=O?4:D?1:0;break;case'seraph':cap=O||D?4:0;break;case'merulina':cap=O||D?3:0;break;case'weaver':cap=O?4:D?1:0;break;case'sentient':cap=D?3:O?1:0;break;case'demon':cap=D?2:O?1:0;break;default:cap=p.type==='r'&&O||p.type==='b'&&D||p.type==='q'&&(O||D)?13:0;}
 if(!cap||n>cap)return false;const sx=Math.sign(dx),sy=Math.sign(dy);for(let i=1;i<n;i++){const t=sq(x+sx*i,y+sy*i);if(hard(g,t)||g.board[t])return false;}return true;
}
function sourceEnvelope(g,manifest){
 const captures=[],checks=[];for(const [from,p] of Object.entries(g.board))for(const [to,v] of Object.entries(g.board)){
  if(sameTeam(g,p.seat,v.seat))continue;
  if(v.type==='k'){if(envelope(g,manifest,from,to))checks.push({from,to,seat:p.seat,victim:v.seat,source:manifest[p.id].source,kind:manifest[p.id].logicalKind});}
  else if(envelope(g,manifest,from,to,{capture:true}))captures.push({from,to,seat:p.seat,victim:v.seat,type:v.type,source:manifest[p.id].source,kind:manifest[p.id].logicalKind});
 }return {checks,captures};
}
export const formationCopy=(f,positions)=>({...f,placements:f.placements.map((u,i)=>({...u,xy:positions[i],localSquare:sq(...positions[i]),why:positions[i][0]===u.xy[0]?u.why:'held-variant'}))});
const serial=positions=>positions.map(p=>p.join(',')).join('|');
function allowed(f,u){
 const y=u.xy[1],t=f.topology;let xs;
 if(u.group==='reserve')return [u.xy[0]];
 if(t==='expedition'){if(u.group==='detachment')xs=[3,4,5];else xs=y<2?[4,5,6,7,8]:[3,4,5,6,7,8,9,10];}
 else if(t==='island_deployment')xs=y<2?[3,4,5,6,7,8,9]:[3,4,5,6,7,8,9,10];
 else xs=[3,4,5,6,7,8,9,10];
 return xs.filter(x=>{const s=sq(x,y),m=FOUR_MAPS[t];return !m.holes.includes(s)&&!Object.values(m.clusters).some(c=>c.includes(s))&&!(t==='island_deployment'&&u.group==='main'&&m.portals.some(p=>p.includes(s)));});
}
function mutable(f,u){return u.type!=='k'&&u.group!=='reserve'&&!(u.type==='r'&&!u.moved&&!FOUR_MAPS[f.topology].spawn);}
export function neighbours(f,positions){
 const out=[],used=new Set(positions.map(p=>sq(...p))),items=f.placements,allow=items.map(u=>allowed(f,u));
 for(const [i,u] of items.entries())if(mutable(f,u)){
  for(const x of allow[i])if(x!==positions[i][0]&&!used.has(sq(x,positions[i][1]))){const p=positions.map(q=>q.slice());p[i][0]=x;out.push(p);}
  for(let j=i+1;j<items.length;j++){let v=items[j];if(!mutable(f,v)||u.group!==v.group||positions[i][1]!==positions[j][1]||u.type===v.type&&u.logicalKind===v.logicalKind&&u.moved===v.moved||!allow[i].includes(positions[j][0])||!allow[j].includes(positions[i][0]))continue;
   const p=positions.map(q=>q.slice());[p[i],p[j]]=[p[j],p[i]];out.push(p);}
 }
 return out;
}
export const metrics=(f,p)=>({changed:p.reduce((n,v,i)=>n+(v[0]!==f.placements[i].xy[0]),0),distance:p.reduce((n,v,i)=>n+Math.abs(v[0]-f.placements[i].xy[0]),0)});
function boardFor(f,c,kind,seat='s'){return assemble(Object.fromEntries(FOUR_SEATS.map(s=>[s,kind==='same'||s===seat?f:c])));}
export function precheck(f,c,{logical=f.logicalUnsupported.length!==0,deep=false}={}){
 for(const kind of ['same','mixed'])for(const mode of ['ffa','teams']){
  let a;try{a=boardFor(f,c,kind);}catch{return {ok:false,reason:'collision'};}
  let g;try{g=createFourPosition({board:a.board,mode,topology:f.topology,turn:'s'});}catch{return {ok:false,reason:'invalid-board'};}
  if(logical){const e=sourceEnvelope(g,a.manifest);if(e.checks.length||e.captures.length)return {ok:false,reason:'logical-envelope',kind,mode,...e};}
  else{
   const checked=FOUR_SEATS.filter(s=>fourIsCheck(g,s));if(checked.length)return {ok:false,reason:'initial-check',kind,mode,checked};
   // A same-mirror shape rotates exactly; mixed verify all four possible starters.
   for(const turn of kind==='same'?['s']:FOUR_SEATS){const q={...g,turn,ready:true},legal=fourLegalActions(q);if(!legal.length)return {ok:false,reason:'no-action',turn,kind,mode};
    const captures=legal.filter(i=>i.kind==='move'&&q.board[i.to]);if(captures.length)return {ok:false,reason:'initial-capture',turn,kind,mode,captures};
   }
  }
 }
 return {ok:true};
}
export function verifyVariant(f,c){
 const logical=f.logicalUnsupported.length!==0;let count=0,starts=0,min=Infinity,max=0;
 for(const kind of ['same','mixed'])for(const mode of FOUR_MODES)for(const seat of FOUR_SEATS){
  const a=boardFor(f,c,kind,seat);assert.equal(Object.keys(a.board).length,kind==='same'?f.source.units.length*4:f.source.units.length+3*c.source.units.length);
  for(const firstSeat of kind==='same'?[seat]:FOUR_SEATS){
   const g=createFourPosition({board:a.board,mode,topology:f.topology,turn:firstSeat});
   if(logical){const e=sourceEnvelope(g,a.manifest);assert.equal(e.checks.length,0);assert.equal(e.captures.length,0);starts++;continue;}
   const legal=fourLegalActions(g);starts++;min=Math.min(min,legal.length);max=Math.max(max,legal.length);
   assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));assert.ok(legal.length>0&&legal.every(i=>i.kind!=='move'||!g.board[i.to]));
   for(const intent of legal){const n=applyFourAction(g,intent).state;assert.ok(n.active.length===4&&!n.result);for(const t of n.active)if(t!==firstSeat&&fourIsCheck(n,t))assert.ok(fourLegalActions({...n,turn:t,ready:true}).length);count++;}
   if(f.topology==='island_deployment'){const reserve=Object.values(a.manifest).filter(p=>p.seat===firstSeat&&p.group==='reserve');assert.equal(reserve.length,2);assert.ok(reserve.every(p=>legal.some(i=>i.kind==='teleport'&&i.from===p.square)));}
   if(f.topology==='expedition'){const det=Object.values(a.manifest).filter(p=>p.seat===firstSeat&&p.group==='detachment');assert.equal(det.length,6);assert.ok(det.some(p=>legal.some(i=>i.from===p.square)));}
  }
 }
 return {starts,firstActions:count,legalRange:logical?null:[min,max],geometry:logical?'SOURCE_ENVELOPE_ONLY':'NATIVE_CLASSICAL'};
}
export function variantFromChanges(f,changes){
 const positions=f.placements.map(u=>changes[u.source]?XY(changes[u.source]):u.xy.slice());return formationCopy(f,positions);
}
export function changes(f,positions){return Object.fromEntries(f.placements.flatMap((u,i)=>u.xy[0]!==positions[i][0]?[[u.source,sq(...positions[i])]]:[]));}
export function validateInvariant(before,after){
 assert.equal(before.placements.length,after.placements.length);
 for(const [i,u] of before.placements.entries()){const v=after.placements[i];assert.equal(v.id,u.id);assert.equal(v.type,u.type);assert.equal(v.logicalKind,u.logicalKind);assert.equal(v.group,u.group);assert.equal(v.moved,u.moved);assert.equal(v.xy[1],u.xy[1]);assert.deepEqual(v.fx,u.fx);if(!mutable(before,u))assert.deepEqual(v.xy,u.xy);}
}
export function search(f,c,{depth=2,budget=1800}={}){
 const baseline=precheck(f,c);if(baseline.ok){const verification=verifyVariant(f,c);return {verdict:f.logicalUnsupported.length?'RETAIN_HOLD_LOGICAL':'ALREADY_PASS',attempts:1,baseline,changes:{},verification};}
 const start=f.placements.map(u=>u.xy.slice()),seen=new Set([serial(start)]);let layer=[start],attempts=1;
 for(let d=1;d<=depth;d++){
  const candidates=[];for(const p of layer)for(const q of neighbours(f,p)){const k=serial(q);if(!seen.has(k)){seen.add(k);candidates.push(q);}}
  candidates.sort((a,b)=>{const x=metrics(f,a),y=metrics(f,b);return x.distance-y.distance||x.changed-y.changed||serial(a).localeCompare(serial(b));});
  for(const p of candidates){if(attempts>=budget)return {verdict:'HOLD_BUDGET',attempts,baseline,depthReached:d-1};
   attempts++;const v=formationCopy(f,p),pre=precheck(v,c);if(!pre.ok)continue;
   let verification;try{validateInvariant(f,v);verification=verifyVariant(v,c);}catch{continue;}
   return {verdict:f.logicalUnsupported.length?'REVIEWABLE_ENVELOPE_HOLD_LOGICAL':'REVIEWABLE_CLASSICAL_VARIANT',attempts,baseline,changes:changes(f,p),cost:metrics(f,p),depth:d,verification};
  }layer=candidates;
 }
 return {verdict:'HOLD_NO_BOUNDED_VARIANT',attempts,baseline,depthReached:depth};
}
const targetFrames=['xaku','wukong','kullervo','siriusorion','jade','zephyr','oraxia'];
const standardMaps=['cross','fortified','ring','obstacles','archipelago','archipelago_links'];
const maps=process.argv.slice(3).length?process.argv.slice(3):[...standardMaps,'expedition','island_deployment'];
const output=process.argv[2];
if(output&&process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const rows=[],reuse=new Map();
 for(const topology of maps){
  const c=transposedFormation('mag',topology),idx=registry.topologies.indexOf(topology);
  let frames=Object.keys(registry.frames).filter(id=>registry.frames[id].maps[idx][1]!=='PASS_CLASSICAL_FORMATION'&&(!standardMaps.includes(topology)||targetFrames.includes(id)));
  for(const frame of frames){const f=transposedFormation(frame,topology);
   let result;
   // Same-rank cross variants can be validated on the other standard terrains
   // directly; search separately only if changed geometry invalidates them.
   if(standardMaps.includes(topology)&&reuse.has(frame)&&topology!=='fortified'){
    const p=reuse.get(frame);if(p.changes){const v=variantFromChanges(f,p.changes);try{validateInvariant(f,v);if(precheck(v,c).ok)result={...p,attempts:0,baseline:precheck(f,c),verification:verifyVariant(v,c),reusedFrom:'cross'};}catch{}}
    // No safe bounded cross variant is not a negative proof on terrain with
    // extra obstructions, so still run the bounded search for this map.
   }
   if(!result)result=search(f,c,{depth:2,budget:1800});
   if(topology==='cross')reuse.set(frame,result);
   const row={frame,topology,...result};rows.push(row);
   console.log(JSON.stringify({frame,topology,verdict:row.verdict,attempts:row.attempts,changes:row.changes,cost:row.cost,verification:row.verification,baseline:row.baseline?.reason}));
  }
 }
 await writeFile(output,JSON.stringify({rows},null,2));
}
