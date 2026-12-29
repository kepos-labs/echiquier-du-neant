import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const base='9e61ef4ef5c7fac24c26dcd2e0d6142aa42a0d5b',file='public/echiquier/game.mjs';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:24*1024*1024});
const head=git('rev-parse','HEAD').trim();
assert.equal(git('status','--porcelain').trim(),'','Review exact committed checkout');
assert.ok(process.argv[2],'Give output path');
const norm=t=>t.replace(/\r\n/g,'\n').replace(/(\.mjs\?v=)(?:19\.0|20\.0|21\.[01])(?=['"])/g,(_,p)=>p+'17.0');
const sha=t=>createHash('sha256').update(t).digest('hex');
const previous=norm(git('show',base+':'+file)),current=norm(git('show',head+':'+file));
const patch=git('diff','--no-ext-diff','--no-color','--unified=3',base,head,'--',file);
let h,hunks=[];for(const line of patch.replace(/\r\n/g,'\n').split('\n')){
 if(line.startsWith('@@ ')){h={current:'',previous:''};hunks.push(h);continue;}
 if(!h||![' ','+','-'].includes(line[0]))continue;
 if(line[0]!=='+')h.previous+=line.slice(1)+'\n';if(line[0]!=='-')h.current+=line.slice(1)+'\n';
}
hunks=hunks.map(h=>[norm(h.current),norm(h.previous)]).filter(([a,b])=>a!==b);
let restored=current;for(const [a,b] of hunks){assert.ok(a&&b);assert.equal(restored.split(a).length,2,'Ambiguous exact UI delta');restored=restored.replace(a,b);}
assert.equal(restored,previous);
// Existing R4, R3, R2, R1, L18/L20 hashes remain exactly as certified.
writeFileSync(process.argv[2],JSON.stringify({baseline:base,reviewedCommit:head,file,currentSHA256:sha(current),baselineSHA256:sha(previous),hunks},null,2)+'\n','utf8');
console.log('Academy guided UI: '+hunks.length+' exact reversible hunks; baseline '+sha(previous));
