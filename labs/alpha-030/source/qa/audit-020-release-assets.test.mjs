import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {startPrivateServer} from '../server/private-server.mjs';
import worker from '../worker/private-vpc.mjs';
import relay from '../pages-neutral/relay.mjs';

// Expected identities are frozen independently of the catalog: omitting an entry
// must fail this test rather than silently shrink the tested path list.
const names=['pawn','knight','bishop','rook','queen','king'];
const paths=names.flatMap(kind=>[96,192].map(size=>`/art/unit/${kind}-${size}.webp`));
const old='https://duels.synthetic-account.workers.dev';
const neutral='https://duels-test.pages.dev';
const proxy='A'.repeat(43),bridge='B'.repeat(43);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

test('all twelve classical sprites traverse both real relay modules with exact committed bytes',async()=>{
 const app=await startPrivateServer({port:0,publicOrigin:old,proxyToken:proxy});
 let upstreamCalls=0;
 const workerEnv={PRIVATE_PUBLIC_ORIGIN:old,PRIVATE_PROXY_TOKEN:proxy,PRIVATE_PAGES_ORIGIN:neutral,PRIVATE_PAGES_TOKEN:bridge,PRIVATE_ARBITER:{async fetch(req){
  upstreamCalls++;const u=new URL(req.url),target=new URL(u.pathname+u.search,app.url);
  assert.equal(target.hostname,'127.0.0.1');const headers=new Headers(req.headers);headers.set('host',target.host);
  return fetch(target,{method:req.method,headers,redirect:'manual'});
 }}};
 const pagesEnv={PRIVATE_PAGES_ORIGIN:neutral,PRIVATE_PAGES_TOKEN:bridge,PRIVATE_RELAY:{fetch:req=>worker.fetch(req,workerEnv)}};
 const via=(path,method='GET')=>relay.fetch(new Request(neutral+path,{method,headers:{'cf-connecting-ip':'192.0.2.1'}}),pagesEnv);
 try{
  const expectedHashes=new Set();
  for(const path of paths){
   const expected=await readFile(new URL('../public/echiquier'+path,import.meta.url));
   assert.equal(expected.toString('ascii',8,12),'WEBP');expectedHashes.add(hash(expected));
   const response=await via(path);assert.equal(response.status,200,path);
   assert.equal(response.headers.get('content-type'),'image/webp');
   assert.equal(response.headers.get('cache-control'),'no-store');
   assert.equal(response.headers.get('referrer-policy'),'no-referrer');
   assert.equal(response.headers.get('location'),null);assert.equal(response.headers.get('x-private-proxy-token'),null);
   assert.equal(hash(Buffer.from(await response.arrayBuffer())),hash(expected),path);
  }
  assert.equal(expectedHashes.size,12,'twelve distinct sprites');assert.equal(upstreamCalls,12);
  for(const path of ['/art/unit/pawn-128.webp','/art/unit/pawn-96.webp?token=leak','/art/unit/%70awn-96.webp','/art/unit/pawn-96.webp/','/art/unit/rook-192.png','/art/unit/unknown-96.webp']){
   const response=await via(path);assert.equal(response.status,404,path);assert.equal(response.headers.get('cache-control'),'no-store');
  }
  assert.equal(upstreamCalls,12,'invalid art routes never access the arbiter');
 }finally{await app.close();}
});
