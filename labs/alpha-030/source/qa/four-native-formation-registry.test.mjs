import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {FOUR_FORMATION_REGISTRY as registry} from '../public/echiquier/four-formation-registry.mjs';
import {buildRosterFormation,prepareRosterFormation,verifyRosterFormation,rosterFormationStatus,RosterFormationError} from '../public/echiquier/four-formation.mjs';
import {FOUR_SEATS,FOUR_TOPOLOGIES,newFourGame,fourSquareAt} from '../public/echiquier/four-engine.mjs';
import {actualFormation,transposedFormation,assemble} from '../tools/four-formation-oracle.mjs';
const classic={s:'classic',e:'classic',n:'classic',w:'classic'},all=id=>Object.fromEntries(FOUR_SEATS.map(s=>[s,id]));
const stable=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const sha=v=>createHash('sha256').update(stable(v)).digest('hex');
const norm=b=>Object.entries(b).map(([s,p])=>[s,p.seat,p.type,p.moved]).sort((a,b)=>a[0].localeCompare(b[0]));
const gaussVariant={advancedOverride:{d3:[6,2],e3:[8,2]},rearOverride:{b1:[5,0],c1:[4,0],d1:[6,0],f1:[8,0],g1:[9,0]}};
const nidusVariant={advancedOverride:{a3:[3,2],b3:[4,2],d3:[6,2],e3:[7,2],g3:[8,2],h3:[9,2]}};
const bad=(code)=>e=>e instanceof RosterFormationError&&e.code===code;
test('static 67 x 8 registry checksums, deduplicated shape table, deterministic generator and bounded public dependency graph',async()=>{
 const {manifestSha,...payload}=registry;assert.equal(sha(payload),manifestSha);
 assert.equal(Object.keys(registry.frames).length,67);assert.deepEqual(registry.topologies,FOUR_TOPOLOGIES);
 assert.equal(registry.shapes.length,27);assert.equal(new Set(registry.shapes.map(s=>s.sha)).size,27);
 for(const s of registry.shapes)assert.equal(sha(s.units),s.sha);
 for(const [id,f] of Object.entries(registry.frames)){assert.equal(f.maps.length,8);assert.equal(sha(actualFormation(id)),f.sourceSha);assert.ok(Object.isFrozen(f.maps));}
 const records=Object.values(registry.frames).flatMap(f=>f.maps);assert.equal(records.length,536);assert.equal(records.filter(r=>r[2]!==null).length,420);assert.equal(records.filter(r=>r[2]===null).length,116);
 for(const r of records){assert.match(r[4],/^[a-f0-9]{64}$/);if(r[0]==='reviewed-variant')assert.match(r[5],/^[a-f0-9]{64}$/);}
 execFileSync(process.execPath,[fileURLToPath(new URL('../tools/generate-four-formation-registry.mjs',import.meta.url)),'--check'],{stdio:'pipe'});
 let bytes=0;for(const p of ['four-formation-registry.mjs','four-formation-board.mjs','four-formation.mjs']){
  const s=await readFile(new URL('../public/echiquier/'+p,import.meta.url),'utf8');bytes+=Buffer.byteLength(s);assert.doesNotMatch(s,/from ['"].*\/(engine\.mjs|wave\d|qa\/oracles)/);assert.doesNotMatch(s,/from ['"]\.\/engine\.mjs/);
 }
 assert.ok(bytes<105_000,'public bundle under 105 KiB');
});
test('all 536 admissions: eligible shapes exactly match source oracle, disallowed rows refuse without fallback',()=>{
 for(const frame of Object.keys(registry.frames))for(const topology of FOUR_TOPOLOGIES){
  const status=rosterFormationStatus(frame,topology);
  if(!['pass','reviewed-variant'].includes(status.status)){
   assert.throws(()=>prepareRosterFormation(all(frame),topology),bad(status.status==='logical-hold'?'FORMATION_LOGICAL_HOLD':'FORMATION_HOLD'));continue;
  }
  const override=status.variant==='gauss-rear-v1'?gaussVariant:status.variant==='nidus-rank3-v1'?nidusVariant:{},source=transposedFormation(frame,topology,override);
  const a=prepareRosterFormation(all(frame),topology),expected=assemble(Object.fromEntries(FOUR_SEATS.map(s=>[s,source])));
  assert.deepEqual(a.board,expected.board);assert.equal(Object.keys(a.manifest).length,source.source.units.length*4);
  for(const [id,p] of Object.entries(a.manifest)){assert.equal(p.square,Object.entries(a.board).find(([,x])=>x.id===id)[0]);assert.equal(p.sourceId,expected.manifest[id].id);}
 }
});
test('standard and four ordinary Rhinos: current native exact initial safety gate on all maps, no roster/kit fallback',()=>{
 for(const topology of FOUR_TOPOLOGIES){
  const base=prepareRosterFormation(classic,topology);assert.deepEqual(norm(base.board),norm(newFourGame({topology}).board));
  const result=buildRosterFormation(all('rhino'),topology);assert.equal(result.verified.starts,8);assert.ok(result.verified.firstActions>0);assert.equal(Object.keys(result.board).length,64);
  for(const [n,seat] of FOUR_SEATS.entries()){
   const p=Object.values(result.manifest).find(u=>u.seat===seat&&u.sourceId==='w:f3');assert.ok(p);assert.ok(result.board[p.square].moved);
   const k=Object.values(result.manifest).find(u=>u.seat===seat&&u.sourceId==='w:e1');assert.equal(result.board[k.square].type,'k');assert.equal(k.group,'m');
   if(['expedition','island_deployment'].includes(topology))assert.equal(result.board[k.square].moved,true);else{assert.equal(k.square,fourSquareAt(seat,4,0));assert.equal(result.board[k.square].moved,false);}
  }
 }
 const input={s:'mag',e:'volt',n:'excalibur',w:'classic'},before=JSON.stringify(input);const a=buildRosterFormation(input,'cross'),b=buildRosterFormation(input,'cross');assert.deepEqual(a,b);assert.equal(JSON.stringify(input),before);assert.equal(a.selection.w.requested,'classic');assert.equal(a.selection.w.frame,'mag');
});
test('Nidus and Gauss explicit reviewed variants retain all identities, pawns and castling; split variants refused',()=>{
 for(const topology of FOUR_TOPOLOGIES.filter(t=>!['expedition','island_deployment'].includes(t))){
  for(const id of ['nidus','gauss']){
   const a=buildRosterFormation(all(id),topology);assert.equal(a.verified.starts,8);assert.equal(Object.keys(a.board).length,id==='nidus'?88:64);
   for(const seat of FOUR_SEATS){const source=Object.values(a.manifest).filter(x=>x.seat===seat);assert.equal(source.length,id==='nidus'?22:16);assert.equal(source.filter(u=>a.board[u.square].type==='p').length,id==='nidus'?14:8);
    for(const p of source.filter(u=>u.sourceSquare.endsWith('3')&&a.board[u.square].type==='p'))assert.equal(a.board[p.square].moved,true);
    for(const sq of ['a1','e1','h1']){const p=source.find(x=>x.sourceSquare===sq);assert.equal(a.board[p.square].moved,false);}
   }
   if(id==='nidus'&&topology==='fortified')assert.equal(a.selection.s.status,'pass');else assert.equal(a.selection.s.status,'reviewed-variant');
  }
 }
 for(const topology of ['expedition','island_deployment'])for(const frame of ['nidus','gauss'])assert.throws(()=>buildRosterFormation({...classic,s:frame},topology),bad('FORMATION_HOLD'));
 const mixed=buildRosterFormation({s:'gauss',e:'rhino',n:'nidus',w:'classic'},'cross');assert.equal(mixed.verified.starts,8);assert.equal(Object.keys(mixed.board).length,70);
});
test('known Gauss combo holds, logical units, unknown maps/frames/seats, and true illegal initial board fail closed',()=>{
 for(const f of registry.proof.gaussVariantHold)assert.throws(()=>buildRosterFormation({...classic,s:'gauss',e:f},'cross'),bad('FORMATION_KNOWN_COMBO_HOLD'));
 assert.throws(()=>buildRosterFormation({...classic,s:'atlas'},'cross'),bad('FORMATION_LOGICAL_HOLD'));
 assert.throws(()=>buildRosterFormation({...classic,s:'xaku'},'cross'),bad('FORMATION_HOLD'));
 assert.throws(()=>buildRosterFormation({...classic,s:'unknown'},'cross'),bad('FORMATION_UNKNOWN_FRAME'));
 assert.throws(()=>buildRosterFormation({...classic,s:'__proto__'},'cross'),bad('FORMATION_UNKNOWN_FRAME'));
 assert.throws(()=>buildRosterFormation({s:'classic'},'cross'),bad('FORMATION_INVALID_SELECTION'));
 assert.throws(()=>buildRosterFormation({...classic,extra:'classic'},'cross'),bad('FORMATION_INVALID_SELECTION'));
 assert.throws(()=>buildRosterFormation(classic,'unknown-map'),bad('FORMATION_UNKNOWN_MAP'));
 // Use independent historical raw Gauss, not the approved swapped registry:
 // actual four-player model must refuse the initial four checked kings.
 const original=transposedFormation('gauss','cross'),badBoard=assemble(Object.fromEntries(FOUR_SEATS.map(c=>[c,original]))).board;
 assert.throws(()=>verifyRosterFormation(badBoard,'cross'),bad('FORMATION_INITIAL_CHECK'));
 const capture=transposedFormation('nidus','cross');assert.throws(()=>verifyRosterFormation(assemble(Object.fromEntries(FOUR_SEATS.map(c=>[c,capture]))).board,'cross'),bad('FORMATION_INITIAL_CAPTURE'));
});
