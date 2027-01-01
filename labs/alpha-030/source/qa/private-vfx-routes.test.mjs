import {test} from 'node:test';
import assert from 'node:assert/strict';
import {request as httpRequest} from 'node:http';
import {startPrivateServer} from '../server/private-server.mjs';
import worker from '../worker/private-vpc.mjs';
import {privateArtPaths} from '../public/echiquier/art-catalog.mjs';
const origin='https://duel.example-account.workers.dev',token='A'.repeat(43);
const valid=['/private-art-catalog.mjs','/ultimate-vfx-cursor.mjs','/ultimate-vfx-duel.mjs','/ultimate-vfx-motion.mjs','/tornado-motion.mjs','/tornado-motion.mjs?v=26.0',...privateArtPaths];
const invalid=['/art/unit/p-96.webp','/art/unit/nekros_shadow_halo-96.webp','/art/ground/fake-96.webp',
 '/art/status/disarm-96.webp','/art/structure/neutral_aura-96.webp',
 '/art/status/absolute-256.webp','/art/structure/jadewell-96.webp','/art/impact/foo-96.webp',
 '/art/ground/fire-96.webp?token=leak','/art/ground/%66ire-96.webp','/art/ground/fire-96.webp/',
 '/private-art-catalog.mjs?anything=1','/ultimate-vfx-duel.mjs?v=26.0','/tornado-motion.mjs?v=26.1','/tornado-motion.mjs?v=26.0&token=x','/ultimate-vfx-missing.mjs','/ultimate-vfx-motion.mjs/','/ultimate-vfx-%6dotion.mjs','/art/structure/unknown.txt','/art/ground/../../private-server.mjs'];

test('new static catalog and selected VFX files available from real loopback arbiter',async()=>{
 const app=await startPrivateServer({port:0});
 try{
  for(const path of valid){
   const res=await fetch(app.url+path);assert.equal(res.status,200,path);
   if(path.includes('.mjs'))assert.match(res.headers.get('content-type'),/javascript/);
   else{assert.equal(res.headers.get('content-type'),'image/webp');const data=Buffer.from(await res.arrayBuffer());assert.equal(data.toString('ascii',8,12),'WEBP');}
  }
  for(const path of invalid){
   // Raw request preserves encoded/traversal path before the HTTP server's URL parser.
   const result=await new Promise((ok,fail)=>{const req=httpRequest(app.url,{path},res=>{res.resume();res.on('end',()=>ok(res.statusCode))});req.on('error',fail);req.end()});
   assert.ok(result>=400&&result<500,path+' got '+result);
  }
  const normalized=await new Promise((ok,fail)=>{const req=httpRequest(app.url,{path:'/art/status/../ground/fire-96.webp'},res=>{res.resume();res.on('end',()=>ok(res.statusCode))});req.on('error',fail);req.end()});
  assert.ok(normalized>=400&&normalized<500,'raw non-canonical path denied');
 }finally{await app.close();}
});

test('VPC Worker forwards known art only, with unchanged proxy safety headers and no cache',async()=>{
 const calls=[],env={PRIVATE_PUBLIC_ORIGIN:origin,PRIVATE_PROXY_TOKEN:token,PRIVATE_ARBITER:{
  async fetch(req){calls.push(req);return new Response('asset',{headers:{'cache-control':'public,max-age=3600'}});}
 }};
 const run=path=>worker.fetch(new Request(origin+path,{headers:{'cf-connecting-ip':'192.0.2.1'}}),env);
 for(const path of valid){const r=await run(path);assert.equal(r.status,200,path);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(calls.at(-1).url,'http://127.0.0.1:18794'+path);}
 const count=calls.length;
 for(const path of invalid){const r=await run(path);assert.ok(r.status>=400&&r.status<500,path+' got '+r.status);assert.equal(r.headers.get('cache-control'),'no-store');}
 assert.equal(calls.length,count);
});
