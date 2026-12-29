// Build a mechanically reversible scope *only* for the explicitly reviewed
// integrated git revision. Do not run this to make unexplained test failures pass.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const base='170b2d93b8dd59c17e448d2534fafd4e3791afed';
assert.ok(process.argv[2]&&process.argv[3],'Usage: node qa/generate-audit-020-r3-scope.mjs REVIEWED_COMMIT OUTPUT_JSON');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024});
const head=git('rev-parse',process.argv[2]).trim();git('merge-base','--is-ancestor',base,head);
const norm=t=>t.replace(/\r\n/g,'\n').replace(/(\.mjs\?v=)(?:19|20)\.0(?=['"])/g,(_,p)=>p+'17.0');
const sha=t=>createHash('sha256').update(t).digest('hex');
const prefix='public/echiquier/';
const names=git('ls-tree','--name-only',base+':public/echiquier').trim().split(/\r?\n/).filter(f=>/^(?:engine|terrain|wave\d+-(?:actions|frames))\.mjs$/.test(f)).sort();
const files={};
for(const file of names){const path=prefix+file,previous=norm(git('show',base+':'+path)),current=norm(git('show',head+':'+path));
 let hunks=[];if(previous!==current){const patch=git('diff','--no-ext-diff','--no-color','--unified=3',base,head,'--',path);let h;
  for(const line of patch.replace(/\r\n/g,'\n').split('\n')){
   if(line.startsWith('@@ ')){h={current:'',previous:''};hunks.push(h);continue;}
   if(!h||![' ','+','-'].includes(line[0]))continue;
   if(line[0]!=='+')h.previous+=line.slice(1)+'\n';if(line[0]!=='-')h.current+=line.slice(1)+'\n';
  }
  hunks=hunks.map(h=>[norm(h.current),norm(h.previous)]).filter(([a,b])=>a!==b);
  assert.ok(hunks.length,'Missing exact hunks '+file);let restored=current;for(const [a,b] of hunks){assert.ok(a.length&&b.length,file);assert.equal(restored.split(a).length,2,'Ambiguous exact delta '+file);restored=restored.replace(a,b);}assert.equal(restored,previous,'R3 reversal must exactly restore 0.14.5 source '+file);
 }
 files[file]={baselineSHA256:sha(previous),hunks};
}
const result={baseline:base,reviewedCommit:head,note:'Exact independently reviewed third-round source fixes, reversed before second/first audit and historical digests.',files};
writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n','utf8');
console.log(`R3 scope: ${Object.values(files).filter(x=>x.hunks.length).length} changed files, ${Object.values(files).reduce((n,x)=>n+x.hunks.length,0)} exact reversible hunks; ${names.length} frozen baseline hashes`);
