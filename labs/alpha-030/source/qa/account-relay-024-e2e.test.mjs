// Real account backend and relay implementations; only binding transport is redirected to an ephemeral loopback port.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,randomBytes,sign,randomUUID} from 'node:crypto';
import {request} from 'node:http';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,basename} from 'node:path';
import {startAccountServer} from '../server/accounts/account-server.mjs';
import {initializeDeletionJournal} from '../server/accounts/deletion-journal.mjs';
import {createAccountPagesRelay} from '../account-relay/pages/relay.mjs';
import {createAccountWorkerRelay} from '../account-relay/worker.mjs';
const origin='https://account-e2e-example.pages.dev',rpID=new URL(origin).hostname,prefix='/echiquier/api',secret=()=>randomBytes(32).toString('base64url'),bridge=secret(),proof=secret();
const sessionName='__Host-echiquier-session',ceremonyName='__Host-echiquier-ceremony';
const buf=x=>Buffer.from(x),b64=x=>buf(x).toString('base64url'),hash=x=>createHash('sha256').update(x).digest();
// Test-only authenticator fixture: a real ES256 credential and signed assertions,
// COSE-key CBOR and attestation "none". Product crypto is entirely library-owned.
function cbor(x){
 const major=(m,n)=>n<24?buf([m*32+n]):n<256?buf([m*32+24,n]):buf([m*32+25,n>>8,n&255]);
 if(typeof x==='number')return x>=0?major(0,x):major(1,-1-x);
 if(typeof x==='string'){const v=buf(x);return Buffer.concat([major(3,v.length),v]);}
 if(Buffer.isBuffer(x)){return Buffer.concat([major(2,x.length),x]);}
 const entries=x instanceof Map?[...x]:Object.entries(x);return Buffer.concat([major(5,entries.length),...entries.flatMap(([k,v])=>[cbor(k),cbor(v)])]);
}
function authenticator(){
 const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),jwk=publicKey.export({format:'jwk'}),id=randomBytes(32);
 const key=cbor(new Map([[1,2],[3,-7],[-1,1],[-2,Buffer.from(jwk.x,'base64url')],[-3,Buffer.from(jwk.y,'base64url')]]));
 let handle=null,counter=0;const identifier=b64(id);
 const data=(type,challenge,o=origin)=>buf(JSON.stringify({type,challenge,origin:o,crossOrigin:false}));
 const authData=(rpid,flags,count)=>{const n=Buffer.alloc(4);n.writeUInt32BE(count);return Buffer.concat([hash(rpid),buf([flags]),n]);};
 return {id:identifier,register(options,{o=origin,rp=rpID,flags=0x45}={}){
  handle=options.user.id;
  const auth=Buffer.concat([authData(rp,flags,0),Buffer.alloc(16),buf([0,id.length]),id,key]);
  return {id:identifier,rawId:identifier,type:'public-key',response:{clientDataJSON:b64(data('webauthn.create',options.challenge,o)),attestationObject:b64(cbor({fmt:'none',attStmt:{},authData:auth})),transports:['internal']},clientExtensionResults:{}};
 },login(options,{o=origin,rp=rpID,flags=5,wrongUser=false,wrongSig=false}={}){
  const ad=authData(rp,flags,++counter),cd=data('webauthn.get',options.challenge,o),sig=sign('sha256',Buffer.concat([ad,hash(cd)]),privateKey);
  if(wrongSig)sig[sig.length-1]^=1;
  return {id:identifier,rawId:identifier,type:'public-key',response:{clientDataJSON:b64(cd),authenticatorData:b64(ad),signature:b64(sig),userHandle:wrongUser?b64(randomBytes(36)):handle},clientExtensionResults:{}};
 }};
}

test('real account backend via Pages and Worker: WebAuthn, cookies, account-bound read, POST origin, IP quota and proxy guard',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'edn-024-relay-e2e-'));let app;t.after(async()=>{await app?.close();assert.equal(dirname(resolve(dir)),resolve(tmpdir()));assert.ok(basename(dir).startsWith('edn-024-relay-e2e-'));await rm(dir,{recursive:true,force:true});});
 const logs=[],original=Object.fromEntries(['log','warn','error','info','debug'].map(k=>[k,console[k]]));for(const k of Object.keys(original))console[k]=(...args)=>logs.push(args);t.after(()=>{for(const k of Object.keys(original))console[k]=original[k];});
 initializeDeletionJournal(join(dir,'deletions.sqlite'));app=await startAccountServer({deletionJournalPath:join(dir,'deletions.sqlite'),dbPath:join(dir,'account.sqlite'),origin,proxyToken:proof,authOptions:{admissions:true,maxReadsPerMinute:4}});const realUrl=app.url.replace('localhost','127.0.0.1');
 const worker=createAccountWorkerRelay(),page=createAccountPagesRelay();let hop1=0,hop2=0;
 const we={ACCOUNT_PUBLIC_ORIGIN:origin,ACCOUNT_PAGES_TOKEN:bridge,ACCOUNT_PROXY_TOKEN:proof,ACCOUNT_SERVICE:{fetch:async r=>{
  hop2++;const u=new URL(r.url);assert.equal(u.origin,'http://127.0.0.1:8792');assert.equal(r.headers.get('host'),'127.0.0.1:8792');assert.equal(r.headers.get('x-account-proxy-token'),proof);assert.equal(r.headers.get('x-account-pages-token'),null);assert.match(r.headers.get('x-account-client-ip'),/^(?:192\.0\.2\.|2001:db8:)/);assert.equal(r.headers.get('authorization'),null);assert.equal(r.headers.get('referer'),null);assert.ok(!r.headers.get('cookie')?.includes('unrelated'));
  const h=new Headers(r.headers);h.set('host',new URL(realUrl).host);return fetch(realUrl+u.pathname,{method:r.method,headers:h,redirect:'manual',signal:r.signal,...(r.method==='POST'?{body:await r.arrayBuffer()}:{})});
 }}};
 const pe={ACCOUNT_PUBLIC_ORIGIN:origin,ACCOUNT_PAGES_TOKEN:bridge,ACCOUNT_RELAY:{fetch:async r=>{hop1++;assert.equal(r.headers.get('x-account-pages-token'),bridge);assert.equal(r.headers.get('x-account-proxy-token'),null);assert.ok(!r.headers.get('cookie')?.includes('unrelated'));return worker.fetch(r,we);}}};
 const client=(ip='192.0.2.1')=>{const jar=new Map();let known=null;return {jar,async call(path,body,headers={},update=true){
  const cookie=['unrelated=secret',...[...jar].map(([k,v])=>k+'='+v)].join('; ');
  const req=new Request(origin+prefix+path,{method:body===undefined?'GET':'POST',headers:{'cf-connecting-ip':ip,cookie,authorization:'Bearer unrelated',referer:'https://redacted.invalid/private','x-account-client-ip':'9.9.9.9','x-account-proxy-token':'forged','x-account-pages-token':'forged','x-account-pages-ip':'9.9.9.9',...(known?{'x-echiquier-account':known}:{}),...(body===undefined?{}:{origin,'content-type':'application/json','x-echiquier-csrf':'1'}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const r=await page.fetch(req,pe);assert.match(r.headers.get('cache-control'),/no-store/);assert.equal(r.headers.get('access-control-allow-origin'),null);const sets=r.headers.getSetCookie();for(const line of sets){assert.match(line,/; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=\d+/);const [name,val]=line.split(';')[0].split('=');assert.ok([sessionName,ceremonyName].includes(name));if(update){if(/Max-Age=0(?:;|$)/.test(line))jar.delete(name);else jar.set(name,val);}}
  const data=await r.json();const serialized=JSON.stringify(data);assert.ok(!serialized.includes(bridge)&&!serialized.includes(proof));if(update&&r.ok&&Object.hasOwn(data,'account')&&data.account?.accountId)known=data.account.accountId;return {status:r.status,data,sets};
 }}};
 const ok=r=>{assert.equal(r.status,200,'unexpected response '+r.status+' '+r.data.error);return r.data;};
 const c=client(),anon=client('192.0.2.2'),a=authenticator();assert.equal(ok(await c.call('/auth/session')).account,null);const before=hop2;assert.equal((await c.call('/auth/register/options',{pseudo:'Testing'}, {origin:'https://wrong.invalid'})).status,403);assert.equal(hop2,before);
 const opts=await c.call('/auth/register/options',{pseudo:'Testing'}),offer=ok(opts);assert.equal(opts.sets.length,1);assert.ok(c.jar.has(ceremonyName));assert.equal(c.jar.has(sessionName),false);
 const verify=await c.call('/auth/register/verify',{challengeId:offer.challengeId,response:a.register(offer.options)}),registered=ok(verify);assert.equal(verify.sets.length,2);assert.ok(c.jar.has(sessionName));assert.equal(c.jar.has(ceremonyName),false);assert.match(registered.recoveryCode,/^[A-Za-z0-9_-]{43}$/);
 const session=ok(await c.call('/auth/session'));assert.equal(session.account.accountId,registered.account.accountId);assert.equal(ok(await c.call('/auth/passkeys')).passkeys.length,1);
 assert.equal(ok(await anon.call('/auth/session')).account,null);const protectedRead=ok(await c.call('/progression'));assert.equal(protectedRead.accountId,registered.account.accountId);assert.equal(protectedRead.profile.balance,0);
 assert.equal((await c.call('/progression',undefined,{'x-echiquier-account':randomUUID()},false)).status,409);assert.equal((await anon.call('/progression',undefined,{'x-echiquier-account':registered.account.accountId})).status,401);
 const cookie=sessionName+'='+c.jar.get(sessionName),base={'x-account-proxy-token':proof,'x-account-client-ip':'192.0.2.3',cookie};
 for(const headers of [{cookie},{...base,'x-account-proxy-token':bridge},{...base,'x-account-client-ip':'bad'},{...base,host:'wrong.invalid'}])assert.equal(await new Promise((resolve,reject)=>{const req=request(realUrl+prefix+'/auth/session',{headers},r=>{r.resume();r.on('end',()=>resolve(r.statusCode));});req.on('error',reject);req.end();}),403);
 const forged=await anon.call('/auth/session',undefined,{cookie:sessionName+'='+secret()});assert.equal(ok(forged).account,null);
 // Four reads from canonical same IPv6 /64; extra forwarded IP cannot manufacture extra budget.
 for(let i=1;i<=4;i++)ok(await client('2001:db8:1:2::'+i).call('/auth/session'));
 assert.equal((await client('2001:db8:1:2::99').call('/auth/session',undefined,{'x-forwarded-for':'192.0.2.99'})).status,429);ok(await client('2001:db8:1:3::1').call('/auth/session'));
 assert.ok(hop1>=hop2&&hop2>10);assert.equal(logs.length,0,'relay/service must not emit diagnostic output containing requests');
});
