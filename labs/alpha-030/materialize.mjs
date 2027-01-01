import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repository=fileURLToPath(new URL('../..',import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd:repository,maxBuffer:64*1024*1024});

if(process.argv.length!==3)throw Error('Usage: node labs/alpha-030/materialize.mjs <new-directory>');
const destination=path.resolve(process.argv[2]);
const relative=path.relative(repository,destination);
if(!relative||(!path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep))){
 throw Error('Choose a new directory outside this checkout');
}

const revision=git('rev-parse','HEAD').toString().trim();
const {base}=JSON.parse(git('show',revision+':labs/alpha-030/provenance.json'));
if(!/^[0-9a-f]{40}$/.test(base))throw Error('Invalid pinned base');
git('merge-base','--is-ancestor',base,revision);

const archive=ref=>git('archive','--format=tar',ref);
const baseTree=archive(base);
const sourceTree=archive(revision+':labs/alpha-030/source');
mkdirSync(destination,{recursive:false});
for(const input of [baseTree,sourceTree]){
 execFileSync('tar',['-xf','-','-C',destination],{input,stdio:['pipe','inherit','inherit']});
}
console.log('Laboratoire local assemblé depuis '+revision);
console.log(destination);
