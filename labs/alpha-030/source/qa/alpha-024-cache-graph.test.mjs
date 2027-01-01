import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const root=new URL('../public/echiquier/',import.meta.url);
const version='?v=24.0.0',unchanged='?v=22.0';
const releaseModules=['game','account-ui','account-client','account-progression-ui','academy-core','tutorial','tutorial-guidance','academy-p12','academy-p3','academy-p4','academy-p5'].map(x=>x+'.mjs');
const retainedModules=['engine.mjs','academy-autonomy.mjs','match-codec.mjs'];
const dependencies=/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\bnew\s+URL\(\s*)['"](\.[^'"]+?\.mjs(?:\?[^'"]*)?)['"]/g;

test('0.24 public game module closure: changed entry/Academy/account cache stamp, one URL per module, engine remains identical stamp',async()=>{
 const html=await readFile(new URL('index.html',root),'utf8');
 const entry=html.match(/<script\s+type="module"\s+src="([^"]+)"/)?.[1];
 assert.equal(entry,'./game.mjs'+version);
 const graph=new Map(),visited=new Set();
 async function explore(url){
  if(visited.has(url.href))return;visited.add(url.href);
  const local=url.pathname.slice(root.pathname.length);assert.equal(url.pathname.startsWith(root.pathname),true);
  const urls=graph.get(local)||new Set();urls.add(url.search);graph.set(local,urls);
  const source=await readFile(url,'utf8');
  for(const spec of source.matchAll(dependencies))await explore(new URL(spec[1],url));
 }
 await explore(new URL(entry,root));
 for(const [name,queries] of graph)assert.equal(queries.size,1,name+' loaded with multiple URL identities');
 for(const name of releaseModules)assert.deepEqual([...graph.get(name)||[]],[version],name+' must opt out of 0.22/0.24-dev cache');
 for(const name of retainedModules)assert.deepEqual([...graph.get(name)||[]],[unchanged],name+' has not changed; preserve its canonical URL');
 assert.ok(graph.size>=60,'all production dependencies reached');
});

test('same stamped Academy leaf functions are reused by the public registry and all 341 exercises remain available',async()=>{
 const {loadAcademyRegistry}=await import(new URL('academy-core.mjs'+version,root));
 const registry=await loadAcademyRegistry();
 assert.equal(registry.list.length,67);
 assert.equal(registry.list.reduce((count,l)=>count+l.steps.length,0),341);
 for(const pack of ['academy-p12','academy-p3','academy-p4','academy-p5']){
  const {lessons}=await import(new URL(pack+'.mjs'+version,root));
  for(const lesson of lessons)for(const step of lesson.steps){
   const loaded=registry.get(lesson.id).steps.find(s=>s.id===step.id);
   assert.equal(loaded.createGame,step.createGame,step.id+' duplicated lesson module');
   assert.equal(loaded.verify,step.verify,step.id+' duplicated verifier');
  }
 }
});
