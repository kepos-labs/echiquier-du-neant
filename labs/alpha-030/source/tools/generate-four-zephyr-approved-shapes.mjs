// Build the exact Alex-approved local shapes from separately audited evidence.
// This is an offline generator; game runtime does not import QA or 1v1 source.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {FOUR_FORMATION_REGISTRY as registry} from '../public/echiquier/four-formation-registry.mjs';
const read=async n=>JSON.parse(await readFile(new URL('../qa/oracles/'+n,import.meta.url),'utf8'));
const [source,native]=await Promise.all([read('four-zephyr-candidate-shapes.json'),read('four-zephyr-native-shape-proof.json')]);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),frame=registry.frames.zephyr;
assert.equal(source.sourceSha,frame.sourceSha);assert.equal(source.registrySha,registry.manifestSha);assert.equal(native.sourceSha,source.sourceSha);assert.equal(native.registrySha,source.registrySha);assert.equal(native.native,true);
const shapes={},mapProof={};
for(const map of [...registry.topologies,'island_deployment_v2']){
 const s=source.shapes[map],n=native.shapes[map],canonical=map==='island_deployment_v2'?'island_deployment':map;
 assert.equal(s.sourceTopology,canonical);assert.equal(s.proofSha,frame.maps[registry.topologies.indexOf(canonical)][4]);assert.equal(s.variantSha,hash(s.units));assert.equal(n.variantSha,s.variantSha);assert.equal(n.proofSha,s.proofSha);assert.match(n.nativeEvidenceSha,/^[0-9a-f]{64}$/);
 const plan=['fortified','expedition'].includes(canonical)?{}:{a3:'d3',h3:canonical==='island_deployment'?'j4':'k4'};assert.deepEqual(s.plan,plan);assert.deepEqual(n.plan,plan);assert.equal(s.units.length,16);assert.equal(new Set(s.units.map(u=>u[0])).size,16);
 if(map===canonical)shapes[map]={proof:s.proofSha,units:s.units,variantSha:s.variantSha};else assert.deepEqual(s.units,shapes[canonical].units);
 mapProof[map]={variantSha:s.variantSha,nativeEvidenceSha:n.nativeEvidenceSha};
}
const data={schema:1,sourceSha:source.sourceSha,registrySha:source.registrySha,shapes,mapProof};
const output=`// Alex-approved Zephyr local formation variants, exact source and native proof.\nconst data=${JSON.stringify(data)};\nfunction lock(v){if(v&&typeof v==='object'){for(const x of Object.values(v))lock(x);Object.freeze(v);}return v;}\nexport const ZEPHYR_APPROVED_SHAPES=lock(data);\n`;
const target=new URL('../public/echiquier/four-zephyr-approved-shapes.mjs',import.meta.url);
if(process.argv.includes('--check'))assert.equal((await readFile(target,'utf8')).replace(/\r\n/g,'\n'),output);else await writeFile(target,output);
