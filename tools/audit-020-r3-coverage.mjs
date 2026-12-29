import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {FRAMES,FRAME_TIERS} from '../public/echiquier/engine.mjs';
import {strict as assert} from 'node:assert';
// Derive the target universe from the *current engine*, not a remembered tier split.
const expected=FRAME_TIERS.flatMap(t=>t.keys.flatMap(frame=>FRAMES[frame].spells.map(sp=>({frame,id:sp.id,key:frame+':'+sp.id}))));
assert.equal(expected.length,201);
assert.equal(new Set(expected.map(x=>x.key)).size,201);
assert.equal(new Set(expected.map(x=>x.id)).size,201,'IDs currently globally unique');
assert.deepEqual(FRAME_TIERS.map(t=>t.keys.length),[3,14,24,21,5]);
const frameById=new Map(expected.map(x=>[x.id,x.frame]));
const groups={
 p1p2:FRAME_TIERS.slice(0,2).flatMap(t=>t.keys),
 p3a:FRAME_TIERS[2].keys.slice(0,12),
 p3b:FRAME_TIERS[2].keys.slice(12),
 p4a:FRAME_TIERS[3].keys.slice(0,11),
 p4b:FRAME_TIERS[3].keys.slice(11),
 p5:FRAME_TIERS[4].keys,
 'coverage-complement':FRAME_TIERS[2].keys.filter(f=>['lavos','gara','nezha','baruuk'].includes(f)),
};
const fromBranches=process.argv.includes('--branches');
const aggregate=new Map(),reports=[],unread=[];
for(const [group,frames] of Object.entries(groups)){
 const file='qa/audit-020-r3-'+group+'.test.mjs';
 let source,revision;
 try{
  if(fromBranches){const ref='audit/020-r3-'+(group==='coverage-complement'?'coverage':group);revision=execFileSync('git',['rev-parse',ref],{encoding:'utf8'}).trim();source=execFileSync('git',['show',revision+':'+file],{encoding:'utf8',stdio:['ignore','pipe','ignore']});}
  else {source=readFileSync(new URL('../'+file,import.meta.url),'utf8');revision='current checkout';}
 }catch{unread.push({group,file,revision});continue;}
 const wanted=frames.flatMap(f=>FRAMES[f].spells.map(x=>f+':'+x.id)),found=[],secondary=[];
 // These five files use named table entries and execute each row-specific oracle
 // after the successful cast. The P5 suite uses spelled-out individual cast cases.
 const regex=group==='p1p2'?/^\s*F\('([^']+)','([^']+)'/gm:group==='p3a'?/^\s*power\('([^']+)','([^']+)'/gm:group==='p3b'?/^\s*ability\('([^']+)','([^']+)'/gm:/^\s*\['([^']+)','([^']+)'/gm;
 if(group==='p5'){
  // All cast() calls to actual P5 primary IDs. Multiple modes/casts intentionally count once.
  const call=/\bcast\(g,'([A-Za-z0-9]+)'/g;
  for(const match of source.matchAll(call)){
   const id=match[1],frame=frameById.get(id);
   const item={key:frame+':'+id,line:source.slice(0,match.index).split('\n').length};
   if(frames.includes(frame))found.push(item);else secondary.push({id,line:item.line});
  }
 }else{
  const area=group==='p4a'||group==='p4b'||group==='coverage-complement'?source.match(/const cases=\[([\s\S]*?)\n\];/)?.[0]:source;
  assert.ok(area,'Missing expected table in '+file);
  const offset=source.indexOf(area);
  for(const match of area.matchAll(regex)){const key=match[1]+':'+match[2];found.push({key,line:source.slice(0,offset+match.index).split('\n').length});}
 }
 const distinct=[...new Set(found.map(x=>x.key))],outOfGroup=distinct.filter(x=>!wanted.includes(x)),missing=wanted.filter(x=>!distinct.includes(x));
 for(const item of found){if(!aggregate.has(item.key))aggregate.set(item.key,new Set());aggregate.get(item.key).add(group);}
 reports.push({group,revision,expected:wanted.length,primaryRows:found.length,distinct:distinct.length,inScope:distinct.length-outOfGroup.length,missing,outOfGroup,secondary,rows:found});
}
const missing=expected.map(x=>x.key).filter(x=>!aggregate.has(x));
const unexpected=[...aggregate.keys()].filter(x=>!expected.some(e=>e.key===x));
const duplicates=[...aggregate].filter(([,groups])=>groups.size>1).map(([key,groups])=>({key,groups:[...groups]}));
const primaryRows=reports.reduce((n,r)=>n+r.primaryRows,0);
const result={primaryRows,source:fromBranches?'committed audit branches':'working checkout',expected:expected.length,covered:expected.length-missing.length,missing,unexpected,duplicates,unread,groups:reports};
console.log(JSON.stringify(result,null,2));
if(missing.length||unexpected.length||unread.length)process.exitCode=1;
