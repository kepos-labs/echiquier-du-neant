import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import {startPrivateServer} from '../server/private-server.mjs';
function preview(extra={}){
 const child=spawn(process.execPath,['preview.mjs'],{env:{...process.env,PORT:'0',PRIVATE_PREVIEW_URL:'',...extra},stdio:['ignore','pipe','pipe'],windowsHide:true});
 const started=new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{child.kill();reject(Error('Preview startup timeout'));},8000);let output='';
  child.stdout.on('data',d=>{output+=d;const m=output.match(/http:\/\/localhost:(\d+)\/echiquier\//);if(m&&Number(m[1])){clearTimeout(timer);resolve('http://127.0.0.1:'+m[1]);}});
  child.on('exit',code=>{clearTimeout(timer);reject(Error('Preview stopped '+code));});
 });
 return {child,started,close:()=>{if(child.exitCode!==null)return Promise.resolve();return new Promise(r=>{child.once('exit',r);child.kill();});}};
}
const extract=(s,id)=>{const a=s.match(new RegExp('<a\\b[^>]*id="'+id+'"[^>]*href="([^"]+)"'));assert.ok(a,'Expected native navigation link '+id);return a[1];};
const root=await fs.readFile(new URL('../public/echiquier/index.html',import.meta.url),'utf8');
assert.equal(extract(root,'openPrivateDuel'),'https://echiquier-du-neant-duels.pages.dev/','Published entry is a fixed, validated separate origin');
assert.match(root,/sans compte/);
assert.doesNotMatch(root,/seatToken|127\.0\.0\.1/);
const fallback=await fs.readFile(new URL('../public/echiquier/duels-prives/index.html',import.meta.url),'utf8');
assert.match(fallback,/invitations à distance ne sont pas encore ouvertes/i);
assert.match(fallback,/href="\.\.\//);
assert.doesNotMatch(fallback,/127\.0\.0\.1|localhost|private-client\.mjs|\/rooms/,'Public fallback must not contact the private service');
let app,site,closed,invalid;
try{
 app=await startPrivateServer();
 site=preview({PRIVATE_PREVIEW_URL:app.url+'/'});
 const origin=await site.started;
 assert.notEqual(origin,app.url,'Use separate browser origins to isolate seat credentials');
 const index=await (await fetch(origin+'/echiquier/')).text();
 assert.equal(extract(index,'openPrivateDuel'),app.url+'/');
 assert.match(index,/accessible depuis cet ordinateur/i);
 assert.ok(!index.includes('seatToken'));
 const lobby=await (await fetch(app.url+'/')).text();
 assert.equal(extract(lobby,'returnToGame'),'https://archimedean.pages.dev/echiquier/');
 assert.match(lobby,/Recette privée/i);
 const cross=await fetch(app.url+'/rooms',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({version:1,preset:'intro'})});
 assert.equal(cross.status,403,'Public game origin must not mutate private service');
 const publicRoster=await fetch(origin+'/roster');assert.equal(publicRoster.status,404);
 closed=preview();const closedOrigin=await closed.started;const publicIndex=await (await fetch(closedOrigin+'/echiquier/')).text();
 assert.equal(extract(publicIndex,'openPrivateDuel'),'./duels-prives/');
 assert.equal((await fetch(closedOrigin+'/echiquier/duels-prives/')).status,200);
 invalid=preview({PRIVATE_PREVIEW_URL:'https://example.invalid/'});
 await assert.rejects(invalid.started,/Preview stopped/);
 console.log('PASS fixed live entry, local preview fails closed, separate origin, private back link, forbidden cross-origin mutation, no public API');
}finally{await invalid?.close();await closed?.close();await site?.close();await app?.close();}
