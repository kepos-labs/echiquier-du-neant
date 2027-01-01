/** QA only: preserve 18 real source identities and test one coherent proposed
 * rear-screen variant. Never imported by the public engine or network. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {FOUR_SEATS,FOUR_MODES,FOUR_MAPS,FOUR_TOPOLOGIES,createFourPosition,fourLegalActions,fourIsCheck,applyFourAction} from '../public/echiquier/four-engine.mjs';
import {actualFormation,transposedFormation,assemble} from './four-formation-oracle.mjs';
import {FOUR_FORMATION_REGISTRY as registry} from '../public/echiquier/four-formation-registry.mjs';
const standard=Object.freeze({c3:'d2',f3:'k2',a2:'e3',h2:'j3'});
export const KULLERVO_VARIANTS=Object.freeze(Object.fromEntries(FOUR_TOPOLOGIES.map(t=>[t,Object.freeze(t==='expedition'?{c3:'e2',f3:'f2',d2:'d3',e2:'g3'}:t==='island_deployment'?{c3:'d2',f3:'e2',b2:'d3',c2:'f3'}:standard)])));
const stable=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const hash=v=>createHash('sha256').update(stable(v)).digest('hex');
const xy=s=>[s.charCodeAt(0)-97,Number(s.slice(1))-1],distance=(a,b)=>{const x=xy(a),y=xy(b);return Math.abs(x[0]-y[0])+Math.abs(x[1]-y[1]);};
const original=Object.fromEntries(FOUR_TOPOLOGIES.map(t=>[t,transposedFormation('kullervo',t)])),classic=Object.fromEntries(FOUR_TOPOLOGIES.map(t=>[t,transposedFormation('mag',t)]));
function make(t,plan){const f=original[t];return {...f,placements:f.placements.map(u=>plan[u.source]?{...u,localSquare:plan[u.source],xy:xy(plan[u.source]),moved:u.moved||u.type==='p'}:u)};}
export function proposedKullervoFormation(t){if(!KULLERVO_VARIANTS[t])throw Error('Unknown topology');return make(t,KULLERVO_VARIANTS[t]);}
const sourceHash=hash(actualFormation('kullervo'));
function shallow(t,plan){const f=make(t,plan),c=classic[t];for(const mix of [false,true])for(const mode of FOUR_MODES)for(const first of FOUR_SEATS){try{const {board}=assemble(Object.fromEntries(FOUR_SEATS.map(s=>[s,mix&&s!=='s'?c:f])));const g=createFourPosition({board,mode,topology:t,turn:first});const legal=fourLegalActions(g),checks=FOUR_SEATS.filter(s=>fourIsCheck(g,s)),captures=legal.filter(a=>a.kind==='move'&&g.board[a.to]);if(checks.length||captures.length||!legal.length)return false;}catch{return false;}}return true;}
// Search only this reviewed family: both advanced bishops take two main-rank
// pawn positions; those two pawns move to row3 within one file. No unit swap,
// type substitution, reset of rights or cross-group relocation.
function candidates(t){const f=original[t],rear=f.placements.filter(p=>p.group==='main'&&p.type==='p'&&p.localSquare.endsWith('2')),out=[];for(let i=0;i<rear.length;i++)for(let j=i+1;j<rear.length;j++){const a=rear[i],b=rear[j];for(let dx of [-1,0,1])for(let dy of [-1,0,1]){const dest1=String.fromCharCode(a.localSquare.charCodeAt(0)+dx)+'3',dest2=String.fromCharCode(b.localSquare.charCodeAt(0)+dy)+'3';if(dest1===dest2)continue;const plan={c3:a.localSquare,f3:b.localSquare,[a.source]:dest1,[b.source]:dest2};const cost=Object.entries(plan).reduce((s,[id,to])=>s+distance(f.placements.find(x=>x.source===id).localSquare,to),0);out.push({plan,cost});}}return out.sort((a,b)=>a.cost-b.cost||JSON.stringify(a.plan).localeCompare(JSON.stringify(b.plan)));}
export function searchKullervoVariants(){const regular=FOUR_TOPOLOGIES.filter(t=>!FOUR_MAPS[t].spawn),result=[];for(const maps of [regular,['expedition'],['island_deployment']]){const cs=candidates(maps[0]);let best=null,attempts=0;for(const c of cs){attempts++;if(maps.every(t=>shallow(t,c.plan))){best=c;break;}}result.push({maps,attempts,total:cs.length,best});}return result;}
export function proveKullervoVariant(t){const f=proposedKullervoFormation(t),c=classic[t],source=original[t],plan=KULLERVO_VARIANTS[t];assert.equal(sourceHash,registry.frames.kullervo.sourceSha);assert.equal(f.placements.length,18);assert.deepEqual(f.placements.map(u=>[u.id,u.type,u.group]),source.placements.map(u=>[u.id,u.type,u.group]));assert.equal(new Set(f.placements.map(u=>u.localSquare)).size,18);assert.equal(f.placements.filter(u=>u.type==='b').length,4);assert.equal(f.placements.filter(u=>u.type==='n').length,3);assert.equal(f.placements.filter(u=>u.type==='q').length,0);assert.ok(f.placements.filter(u=>u.type==='p'&&plan[u.source]).every(u=>u.moved&&u.localSquare.endsWith('3')));
 // Reproduce historical source-exact hold rather than quietly replacing it.
 let sourceCapture=null;for(const mode of FOUR_MODES)for(const firstSeat of FOUR_SEATS){const {board}=assemble(Object.fromEntries(FOUR_SEATS.map(s=>[s,source]))),g=createFourPosition({board,topology:t,mode,turn:firstSeat,kits:Object.fromEntries(FOUR_SEATS.map(s=>[s,'kullervo'])),experimentalKits:true,heldKits:true});const capture=fourLegalActions(g).find(a=>a.kind==='move'&&g.board[a.to]);if(capture&&!sourceCapture)sourceCapture={mode,firstSeat,intent:capture};}
 assert.ok(sourceCapture,'source exact remains HOLD');
 let starts=0,firstActions=0,actualSteps=0;for(const mixed of [false,true]){
  const kits=mixed?{s:'kullervo',e:'volt',n:'mag',w:'excalibur'}:Object.fromEntries(FOUR_SEATS.map(s=>[s,'kullervo']));
  const {board,manifest}=assemble(Object.fromEntries(FOUR_SEATS.map(s=>[s,mixed&&s!=='s'?c:f])));assert.equal(Object.keys(board).length,mixed?66:72);
  for(const mode of FOUR_MODES)for(const firstSeat of FOUR_SEATS){let g=createFourPosition({board,topology:t,mode,turn:firstSeat,kits,experimentalKits:true,heldKits:true,rapid:false});assert.ok(FOUR_SEATS.every(s=>!fourIsCheck(g,s)));const legal=fourLegalActions(g);assert.ok(legal.length);
   if(t==='island_deployment'){const reserve=Object.values(manifest).filter(p=>p.seat===firstSeat&&p.group==='reserve');assert.equal(reserve.length,2);assert.ok(reserve.every(p=>legal.some(a=>a.kind==='teleport'&&a.from===p.square)));}
   if(t==='expedition'){const det=Object.values(manifest).filter(p=>p.seat===firstSeat&&p.group==='detachment');assert.equal(det.length,6);assert.ok(det.some(p=>legal.some(a=>a.from===p.square)));}
   for(const a of legal){assert.ok(a.kind!=='move'||!g.board[a.to]&&!a.enPassant,JSON.stringify({t,mode,firstSeat,mixed,a}));const o=applyFourAction(g,a);assert.ok(o.ok);assert.equal(o.state.result,null);assert.equal(o.state.active.length,4);for(const victim of o.state.active)if(victim!==firstSeat&&fourIsCheck(o.state,victim))assert.ok(fourLegalActions({...o.state,turn:victim,ready:true}).length);firstActions++;}
   starts++;for(let j=0;j<4;j++){const a=fourLegalActions(g).find(a=>a.kind==='move');assert.ok(a);const o=applyFourAction(g,a);assert.ok(o.ok);g=o.state;actualSteps++;}
  }
 }
 return {topology:t,sourceCapture,plan,cost:Object.entries(plan).reduce((s,[id,to])=>s+distance(source.placements.find(x=>x.source===id).localSquare,to),0),sourceSha:sourceHash,sourceAuditSha:registry.frames.kullervo.maps[registry.topologies.indexOf(t)][4],units:f.placements.map(u=>[u.id,u.type,u.localSquare,Number(u.moved),u.group]).sort((a,b)=>a[0].localeCompare(b[0])),starts,firstActions,actualSteps,verdict:'PROPOSED_VARIANT_HOLD_PENDING_REVIEW'};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const result={schema:1,sourceSha:sourceHash,registrySha:registry.manifestSha,search:searchKullervoVariants(),rows:FOUR_TOPOLOGIES.map(proveKullervoVariant)};for(const x of result.search)assert.ok(x.best&&x.maps.every(t=>stable(KULLERVO_VARIANTS[t])===stable(x.best.plan)));const out=JSON.stringify(result,null,2)+'\n';if(process.argv.includes('--check'))assert.equal((await readFile(new URL('../qa/oracles/four-kullervo-proposed-variants.json',import.meta.url),'utf8')).replace(/\r\n/g,'\n'),out);else await writeFile(new URL('../qa/oracles/four-kullervo-proposed-variants.json',import.meta.url),out);console.log(result.rows.map(r=>[r.topology,r.starts,r.firstActions,r.actualSteps]));}
