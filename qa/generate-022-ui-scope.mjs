import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const base='dba04b4f5d51b30117225a4dd88b9df9442df370';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:24*1024*1024});
const head=git('rev-parse','HEAD').trim();
assert.equal(git('status','--porcelain').trim(),'','Review exact committed checkout');
assert.ok(process.argv[2],'Give output path');
const norm=t=>t.replace(/\r\n/g,'\n').replace(/(\.mjs\?v=)(?:19\.0|20\.0|21\.[012]|22\.0)(?=['"])/g,(_,p)=>p+'17.0');
const sha=t=>createHash('sha256').update(t).digest('hex');
const files={};
for(const file of ['public/echiquier/game.mjs','public/echiquier/hud.mjs']){
 const previous=norm(git('show',base+':'+file)),current=norm(git('show',head+':'+file));
 const patch=git('diff','--no-ext-diff','--no-color','--unified=3',base,head,'--',file);
 let h,hunks=[];for(const line of patch.replace(/\r\n/g,'\n').split('\n')){
  if(line.startsWith('@@ ')){h={current:'',previous:''};hunks.push(h);continue;}
  if(!h||![' ','+','-'].includes(line[0]))continue;
  if(line[0]!=='+')h.previous+=line.slice(1)+'\n';if(line[0]!=='-')h.current+=line.slice(1)+'\n';
 }
 hunks=hunks.map(h=>[norm(h.current),norm(h.previous)]).filter(([a,b])=>a!==b);
 let restored=current;for(const [a,b] of hunks){assert.ok(a&&b);assert.equal(restored.split(a).length,2,'Ambiguous exact UI delta '+file);restored=restored.replace(a,b);}
 assert.equal(restored,previous);
 files[file]={currentSHA256:sha(current),baselineSHA256:sha(previous),hunks};
 console.log(file+': '+hunks.length+' exact reversible hunks; baseline '+sha(previous));
}
writeFileSync(process.argv[2],JSON.stringify({baseline:base,reviewedCommit:head,files},null,2)+'\n','utf8');
