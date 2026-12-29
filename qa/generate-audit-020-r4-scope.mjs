import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import path from 'node:path';import {pathToFileURL} from 'node:url';
// Run only after reviewing and committing the final integrated changes; no
// new source bytes are accepted by silently updating an older frozen hash.
const base='374c484247fde269a14c9403d2ef3641c8b17d58';
assert.ok(process.argv[2]&&process.argv[3]&&process.argv[4],'Usage: node qa/generate-audit-020-r4-scope.mjs REVIEWED_COMMIT OUTPUT_JSON CLEAN_BASE_WORKTREE');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:24*1024*1024});
const head=git('rev-parse',process.argv[2]).trim();git('merge-base','--is-ancestor',base,head);
assert.equal(git('rev-parse','HEAD').trim(),head,'Review exact checked-out commit');
assert.equal(git('status','--porcelain','--untracked-files=all').trim(),'','Reviewed checkout must be clean');
const root=git('rev-parse','--show-toplevel').trim(),legacy=path.resolve(process.argv[4]);
assert.equal(git('-C',legacy,'rev-parse','HEAD').trim(),base);assert.equal(git('-C',legacy,'status','--porcelain','--untracked-files=all').trim(),'','Legacy checkout must be frozen and clean');
const norm=t=>t.replace(/\r\n/g,'\n').replace(/(\.mjs\?v=)(?:19|20)\.0(?=['"])/g,(_,p)=>p+'17.0');
const sha=t=>createHash('sha256').update(t).digest('hex');
const prefix='public/echiquier/';
const ruleFiles=git('ls-tree','--name-only',base+':public/echiquier').trim().split(/\r?\n/).filter(f=>/^(?:engine|terrain|wave\d+-(?:actions|frames))\.mjs$/.test(f)).map(f=>prefix+f);
assert.equal(ruleFiles.length,22);
const filesToLock=[...ruleFiles,...['match-schema','match-codec','presentation','tactical-notes','hud','impact-events','game'].map(f=>prefix+f+'.mjs'),'server/ui/private-client.mjs'].sort();
const changedProduct=git('diff','--name-only',base,head,'--','public/echiquier','server/ui').trim().split(/\r?\n/).filter(Boolean);
assert.deepEqual(changedProduct.filter(f=>!filesToLock.includes(f)),[],'Review unexpected UI/engine source changes before extending scope');
const files={};
for(const file of filesToLock){
 const previous=norm(git('show',base+':'+file)),current=norm(git('show',head+':'+file));let hunks=[];
 if(previous!==current){
  const patch=git('diff','--no-ext-diff','--no-color','--unified=3',base,head,'--',file);let h;
  for(const line of patch.replace(/\r\n/g,'\n').split('\n')){
   if(line.startsWith('@@ ')){h={current:'',previous:''};hunks.push(h);continue;}
   if(!h||![' ','+','-'].includes(line[0]))continue;
   if(line[0]!=='+')h.previous+=line.slice(1)+'\n';if(line[0]!=='-')h.current+=line.slice(1)+'\n';
  }
  hunks=hunks.map(h=>[norm(h.current),norm(h.previous)]).filter(([a,b])=>a!==b);
  assert.ok(hunks.length,'Missing exact hunks '+file);let restored=current;
  for(const [a,b] of hunks){assert.ok(a.length&&b.length,file);assert.equal(restored.split(a).length,2,'Ambiguous exact delta '+file);restored=restored.replace(a,b);}
  assert.equal(restored,previous,'R4 reversal must exactly restore 0.14.6 source '+file);
 }
 files[file]={baselineSHA256:sha(previous),hunks};
}
const load=async p=>(await import(pathToFileURL(path.join(p,'public/echiquier/engine.mjs')).href)).FRAMES;
const before=await load(legacy),after=await load(root),desc=frames=>Object.entries(frames).flatMap(([frame,f])=>[{frame,id:'passive',text:f.desc},...f.spells.map(s=>({frame,id:s.id,text:s.desc}))]);
const old=desc(before),cur=desc(after);assert.equal(old.length,268);assert.equal(cur.length,268);assert.deepEqual(cur.map(x=>[x.frame,x.id]),old.map(x=>[x.frame,x.id]));
const approved=new Set(['nekros:passive','titania:razorwing','hildryn:pillage','follie:pleinair','octavia:mallet']),descriptions=[];
for(let i=0;i<cur.length;i++)if(cur[i].text!==old[i].text){
 const {frame,id}=cur[i];assert.ok(approved.has(frame+':'+id),'Unapproved description delta '+frame+':'+id);
 descriptions.push({frame,id,previous:old[i].text,current:cur[i].text});
}
const result={baseline:base,reviewedCommit:head,note:'Exact independently reviewed R4 adjudication; revert R4 before R3/R2/R1 and historical L18/L20 hashes. Descriptions are tracked byte-for-byte, not removed from source hashes.',files,descriptions};
writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n','utf8');
console.log(`R4 scope: ${Object.values(files).filter(x=>x.hunks.length).length} changed files, ${Object.values(files).reduce((n,x)=>n+x.hunks.length,0)} exact reversible hunks; ${filesToLock.length} frozen hashes; ${descriptions.length} approved description deltas`);
