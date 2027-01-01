import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createServer} from 'node:http';
import {createHash,generateKeyPairSync,randomBytes,sign} from 'node:crypto';
const origin='https://auth.example.invalid',rpID='auth.example.invalid',prefix='/echiquier/api/auth';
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
async function fixture(fn,opts={}){
 const {createAuthService}=await import('../server/accounts/auth.mjs'),db=new DatabaseSync(':memory:');let time=1_000_000;
 let auth=createAuthService({db,origin,now:()=>time,admissions:true,...opts});
 const server=createServer(async(req,res)=>{if(await auth.handle(req,res,new URL(req.url,origin)))return;
  try{const user=auth.requireSession(req,{mutation:req.method==='POST'});const value=req.url==='/protected/export'?auth.exportIdentity(req):{accountId:user.accountId};res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(value));}
  catch(e){res.writeHead(e.status||500,{'content-type':'application/json'});res.end(JSON.stringify({error:e.code||'INTERNAL'}));}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const client=()=>{const cookies=new Map();let known=null;return {cookies,async call(route,body,overrides={}){
  const headers={...(body===undefined?{}:{origin,'content-type':'application/json','x-echiquier-csrf':'1'}),...(known?{'x-echiquier-account':known}:{}),...overrides};
  if(cookies.size&&!headers.cookie)headers.cookie=[...cookies].map(([k,v])=>k+'='+v).join('; ');
  const p=route.startsWith('/')&&route.startsWith('/protected')?route:prefix+route;
  const r=await fetch(url+p,{method:body===undefined?'GET':'POST',headers,...(body===undefined?{}:{body:JSON.stringify(body)})});
  const set=r.headers.getSetCookie();for(const line of set){const pair=line.split(';')[0],i=pair.indexOf('=');if(/Max-Age=0(?:;|$)/i.test(line))cookies.delete(pair.slice(0,i));else cookies.set(pair.slice(0,i),pair.slice(i+1));}
  const data=await r.json();if(r.ok&&Object.hasOwn(data,'account'))known=data.account?.accountId??null;else if(r.ok&&['/logout','/logout-all','/delete-account'].includes(route))known=null;
  return {status:r.status,body:data,cookies:set};
 }}};
 const ok=r=>{assert.equal(r.status,200,JSON.stringify(r.body));return r.body;};
 const register=async(c,a,pseudo='Tenno')=>{const x=ok(await c.call('/register/options',{pseudo}));const r=await c.call('/register/verify',{challengeId:x.challengeId,response:a.register(x.options)});return {r,...ok(r)};};
 const login=async(c,a)=>{const x=ok(await c.call('/login/options',{}));return c.call('/login/verify',{challengeId:x.challengeId,response:a.login(x.options)});};
 try{await fn({db,client,ok,register,login,advance:ms=>{time+=ms;},restart:overrides=>{auth=createAuthService({db,origin,now:()=>time,admissions:true,...opts,...overrides});}});}finally{await new Promise(r=>{server.close(r);server.closeAllConnections();});db.close();}
}
test('real WebAuthn registration, discoverable login, opaque independent session, CSRF/origin protection',()=>fixture(async({db,client,ok,register,login})=>{
 const a=authenticator(),c=client(),d=client();
 assert.equal(ok(await c.call('/session')).account,null);
 assert.equal((await c.call('/register/options',{pseudo:'Tenno'},{origin:'https://evil.invalid'})).status,403);
 assert.equal((await c.call('/register/options',{pseudo:'Tenno'},{'x-echiquier-csrf':''})).status,403);
 assert.equal((await c.call('/register/options',{pseudo:'<script>'})).status,400);
 const options=ok(await c.call('/register/options',{pseudo:'Tenno'}));assert.equal(options.options.authenticatorSelection.residentKey,'required');assert.equal(options.options.authenticatorSelection.userVerification,'required');
 assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,0);
 const response=a.register(options.options),body={challengeId:options.challengeId,response};assert.notEqual((await d.call('/register/verify',body)).status,200);
 const registered=await c.call('/register/verify',body),user=ok(registered);
 assert.match(user.account.accountId,/^[0-9a-f-]{36}$/);assert.equal(user.account.pseudo,'Tenno');assert.match(user.recoveryCode,/^[A-Za-z0-9_-]{43}$/);
 assert.ok(registered.cookies.some(s=>s.includes('Secure')&&s.includes('HttpOnly')&&s.includes('SameSite=Strict')&&s.includes('Path=/')));
 assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,1);
 assert.notEqual((await c.call('/register/verify',body)).status,200);
 assert.equal(ok(await c.call('/session')).account.accountId,user.account.accountId);
 assert.equal(ok(await c.call('/protected')).accountId,user.account.accountId);
 assert.equal((await c.call('/protected',{}, {origin:'https://evil.invalid'})).status,403);
 assert.equal((await c.call('/protected',{}, {'x-echiquier-csrf':''})).status,403);
 const bad=ok(await d.call('/login/options',{}));assert.notEqual((await d.call('/login/verify',{challengeId:bad.challengeId,response:a.login(bad.options,{wrongSig:true})})).status,200);
 assert.equal(ok(await login(d,a)).account.accountId,user.account.accountId);
 const sessionCookie=x=>[...x.cookies.values()].find(v=>v.length===43);
 assert.notEqual(sessionCookie(d),sessionCookie(c));
 ok(await c.call('/logout',{}));assert.equal(ok(await c.call('/session')).account,null);assert.equal(ok(await d.call('/session')).account.accountId,user.account.accountId);
 ok(await d.call('/logout-all',{}));assert.equal(ok(await d.call('/session')).account,null);
}));
test('one shot challenge, origin/RP/UV/user-handle verification, expiry, no forged credential',()=>fixture(async({db,client,ok,register,advance})=>{
 const a=authenticator(),c=client(),d=client(),reg=await register(c,a);
 for(const wrong of [{o:'https://evil.invalid'},{rp:'evil.invalid'},{flags:1},{wrongUser:true}]){
  const x=ok(await d.call('/login/options',{}));const body={challengeId:x.challengeId,response:a.login(x.options,wrong)};
  assert.notEqual((await d.call('/login/verify',body)).status,200);
  assert.notEqual((await d.call('/login/verify',{...body,response:a.login(x.options)})).status,200);
  assert.equal(ok(await d.call('/session')).account,null);
 }
 const expired=ok(await d.call('/login/options',{}));advance(5*60*1000+1);assert.notEqual((await d.call('/login/verify',{challengeId:expired.challengeId,response:a.login(expired.options)})).status,200);
 assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,1);
}));
test('secondary passkey, reauth, credential-scoped revocation and one-use recovery replace identity safely',()=>fixture(async({client,ok,register,login,advance})=>{
 const a=authenticator(),b=authenticator(),newKey=authenticator(),c=client(),d=client(),recovery=client();const first=await register(c,a);
 let x=ok(await c.call('/passkey/options',{}));ok(await c.call('/passkey/verify',{challengeId:x.challengeId,response:b.register(x.options)}));
 assert.equal(ok(await c.call('/passkeys')).passkeys.length,2);
 ok(await login(d,b));ok(await c.call('/passkeys/revoke',{credentialId:b.id}));assert.equal(ok(await d.call('/session')).account,null);
 assert.notEqual((await c.call('/passkeys/revoke',{credentialId:a.id})).status,200);
 advance(5*60*1000+1);assert.equal((await c.call('/passkey/options',{})).body.error,'REAUTH_REQUIRED');
 ok(await login(c,a));assert.ok(await c.call('/passkey/options',{}));
 assert.notEqual((await recovery.call('/recover',{code:b64(randomBytes(32))})).status,200);
 const proof=ok(await recovery.call('/recover',{code:first.recoveryCode}));assert.equal(proof.recoveryRequired,true);
 assert.equal(ok(await c.call('/session')).account,null);assert.equal((await recovery.call('/protected')).status,403);
 x=ok(await recovery.call('/passkey/options',{}));
 const completed=ok(await recovery.call('/passkey/verify',{challengeId:x.challengeId,response:newKey.register(x.options)}));
 assert.equal(completed.account.accountId,first.account.accountId);assert.notEqual(completed.recoveryCode,first.recoveryCode);
 assert.equal(ok(await recovery.call('/passkeys')).passkeys.length,1);assert.equal(ok(await recovery.call('/protected')).accountId,first.account.accountId);
 assert.notEqual((await client().call('/recover',{code:first.recoveryCode})).status,200);
 assert.notEqual((await login(client(),a)).status,200);
 assert.equal(ok(await login(client(),newKey)).account.accountId,first.account.accountId);
}));
test('concurrent same-challenge replay consumes exactly once; expired session denied and persisted token opaque',()=>fixture(async({db,client,ok,advance})=>{
 const a=authenticator(),c=client();const x=ok(await c.call('/register/options',{pseudo:'Concurrent'}));
 const body={challengeId:x.challengeId,response:a.register(x.options)};
 const responses=await Promise.all([c.call('/register/verify',body),c.call('/register/verify',body)]);
 assert.deepEqual(responses.map(r=>r.status).sort(),[200,401]);const first=ok(responses.find(r=>r.status===200));
 assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,1);
 const token=c.cookies.get('__Host-echiquier-session'),row=db.prepare('SELECT tokenHash,expires FROM auth_sessions').get();
 assert.match(token,/^[A-Za-z0-9_-]{43}$/);assert.equal(row.tokenHash,hash(token).toString('hex'));
 assert.equal(db.prepare('SELECT codeHash FROM auth_recovery').get().codeHash,hash(first.recoveryCode).toString('hex'));
 advance(7*86400000+1);assert.equal(ok(await c.call('/session')).account,null);assert.equal((await c.call('/protected')).status,401);
 const login=ok(await c.call('/login/options',{}));assert.equal(ok(await c.call('/login/verify',{challengeId:login.challengeId,response:a.login(login.options)})).account.accountId,first.account.accountId);
}));
test('rate limits options and recovery, does not create orphan accounts or consume rate on session reads',()=>fixture(async({db,client,ok,advance})=>{
 const c=client();for(let i=0;i<3;i++)ok(await c.call('/login/options',{}));
 assert.equal((await c.call('/login/options',{})).status,429);
 assert.equal(ok(await c.call('/session')).account,null);assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,0);
 advance(60_000);assert.equal((await c.call('/recover',{code:b64(randomBytes(32))})).status,401);
 assert.equal((await c.call('/recover',{code:b64(randomBytes(32))})).status,429);
},{maxRequestsPerMinute:3,maxGlobalRequestsPerMinute:9,maxRecoveryPerMinute:1}));
test('recovery enrollment interruption is recoverable; old recovery code only consumed on successful enrollment',()=>fixture(async({client,ok,register,login,advance})=>{
 const a=authenticator(),c=client(),d=client(),e=client();const first=await register(c,a);
 ok(await d.call('/recover',{code:first.recoveryCode}));assert.equal((await d.call('/protected')).status,403);
 advance(10*60*1000+1);assert.equal(ok(await d.call('/session')).account,null);
 // Expired enrollment must not irreversibly lock a disconnected player.
 ok(await e.call('/recover',{code:first.recoveryCode}));
 const x=ok(await e.call('/passkey/options',{})),fresh=authenticator();const done=ok(await e.call('/passkey/verify',{challengeId:x.challengeId,response:fresh.register(x.options)}));
 assert.equal(done.account.accountId,first.account.accountId);assert.notEqual(done.recoveryCode,first.recoveryCode);
 assert.notEqual((await d.call('/recover',{code:first.recoveryCode})).status,200);
 assert.equal(ok(await login(client(),fresh)).account.accountId,first.account.accountId);
}));
test('account deletion requires explicit fresh reauthentication+confirmation and cascades other account rows',()=>fixture(async({db,client,ok,register,login,advance})=>{
 const a=authenticator(),c=client(),d=client(),first=await register(c,a);
 db.exec('CREATE TABLE prog_delete_probe(accountId TEXT PRIMARY KEY REFERENCES auth_accounts(accountId) ON DELETE CASCADE)');
 db.prepare('INSERT INTO prog_delete_probe VALUES(?)').run(first.account.accountId);
 ok(await login(d,a));
 const exported=ok(await c.call('/protected/export'));assert.deepEqual(exported,{accountId:first.account.accountId,pseudo:'Tenno',createdAt:1000000});
 assert.equal((await client().call('/protected/export')).status,401);
 const wrong=await c.call('/delete-account',{confirmation:'WRONG'});
 assert.equal(wrong.status,400);
 const justSession=await c.call('/delete-account',{confirmation:'SUPPRIMER'});
 assert.equal(justSession.status,403);assert.equal(justSession.body.error,'REAUTH_REQUIRED');
 assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,1);
 ok(await login(c,a));advance(5*60*1000+1);
 assert.equal((await c.call('/delete-account',{confirmation:'SUPPRIMER'})).body.error,'REAUTH_REQUIRED');
 ok(await login(c,a));ok(await c.call('/delete-account',{confirmation:'SUPPRIMER'}));
 assert.equal(ok(await c.call('/session')).account,null);assert.equal(ok(await d.call('/session')).account,null);
 for(const table of ['auth_accounts','auth_sessions','auth_credentials','auth_recovery','prog_delete_probe'])assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,0,table);
 assert.notEqual((await login(client(),a)).status,200);
}));
test('login cannot commit an assertion against a replacement credential row',()=>fixture(async({db,client,ok,register})=>{
 const registrationClient=client(),loginClient=client(),a=authenticator();await register(registrationClient,a);
 const options=ok(await loginClient.call('/login/options',{}));const original=db.prepare.bind(db);let lookups=0;
 // Simulate the row replacement in the asynchronous signature verification gap.
 // This is a database-side race seam, not a bypass of signature validation.
 db.prepare=function(sql){if(sql==='SELECT * FROM auth_credentials WHERE credentialId=?'&&++lookups===2)original("UPDATE auth_credentials SET generation='other-instance' WHERE credentialId=?").run(a.id);return original(sql);};
 try{const response=await loginClient.call('/login/verify',{challengeId:options.challengeId,response:a.login(options.options)});assert.equal(lookups,2);assert.equal(response.status,401);assert.equal(ok(await loginClient.call('/session')).account,null);}finally{db.prepare=original;}
}));
test('anonymous login and step-up cannot silently switch contexts between options and verification',()=>fixture(async({db,client,ok,register})=>{
 const alice=authenticator(),bob=authenticator(),a=client(),b=client(),anon=client();
 const first=await register(a,alice,'Alice'),second=await register(b,bob,'Bob');
 const cookie=c=>[...c.cookies].map(([k,v])=>k+'='+v).join('; ');
 const browserName='__Host-echiquier-ceremony';
 const sessionName='__Host-echiquier-session';
 // A stale anonymous tab cannot accept a new session cookie on login verification.
 const offer=ok(await anon.call('/login/options',{}));
 const proof={challengeId:offer.challengeId,response:alice.login(offer.options)};
 const switched=sessionName+'='+b.cookies.get(sessionName)+'; '+browserName+'='+anon.cookies.get(browserName);
 const refused=await anon.call('/login/verify',proof,{cookie:switched});assert.deepEqual({status:refused.status,body:refused.body},{status:409,body:{error:'ACCOUNT_CHANGED'}});
 assert.equal(ok(await b.call('/session')).account.accountId,second.account.accountId);
 assert.equal(ok(await anon.call('/login/verify',proof)).account.accountId,first.account.accountId);
 // An already-authenticated A tab must carry A throughout explicit step-up,
 // and a B cookie cannot satisfy that expected account even with valid B auth.
 const step=ok(await a.call('/login/options',{}));
 const stepProof={challengeId:step.challengeId,response:alice.login(step.options)};
 const other=sessionName+'='+b.cookies.get(sessionName)+'; '+browserName+'='+a.cookies.get(browserName);
 const mismatch=await a.call('/login/verify',stepProof,{cookie:other});
 assert.equal(mismatch.status,409);assert.equal(mismatch.body.error,'ACCOUNT_CHANGED');
 assert.equal(ok(await a.call('/login/verify',stepProof)).account.accountId,first.account.accountId);
 // Real step-up is fresh on A only, not borrowed from B by a stale tab.
 const deleting=await a.call('/delete-account',{confirmation:'SUPPRIMER'},{cookie:cookie(b)});
 assert.equal(deleting.status,409);assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,2);
}));

test('GET quota is independent of writes, resets and rejects excess global clients',()=>fixture(async({client,ok,advance})=>{
 const c=client();ok(await c.call('/session',undefined,{'x-test-ip':'one'}));
 assert.equal((await c.call('/session',undefined,{'x-test-ip':'one'})).status,429);
 ok(await c.call('/session',undefined,{'x-test-ip':'two'}));
 assert.equal((await c.call('/session',undefined,{'x-test-ip':'three'})).status,429);
 ok(await c.call('/login/options',{}, {'x-test-ip':'one'}));advance(60000);
 ok(await c.call('/session',undefined,{'x-test-ip':'one'}));
},{maxReadsPerMinute:1,maxGlobalReadsPerMinute:2,clientKey:req=>req.headers['x-test-ip']}));
test('admissions check final transaction and preserve daily usage after deletion',()=>fixture(async({db,client,ok,login,advance,restart})=>{
 const a=client(),b=client(),ka=authenticator(),kb=authenticator();
 const x=ok(await a.call('/register/options',{pseudo:'First'})),y=ok(await b.call('/register/options',{pseudo:'Second'}));
 const r=await Promise.all([a.call('/register/verify',{challengeId:x.challengeId,response:ka.register(x.options)}),b.call('/register/verify',{challengeId:y.challengeId,response:kb.register(y.options)})]);
 assert.deepEqual(r.map(v=>v.status).sort(),[200,429]);
 const [c,key]=r[0].status===200?[a,ka]:[b,kb];
 assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,1);
 assert.equal((await client().call('/register/options',{pseudo:'Third'})).status,429);
 ok(await login(c,key));ok(await c.call('/delete-account',{confirmation:'SUPPRIMER'}));
 assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,0);
 restart({});assert.equal((await client().call('/register/options',{pseudo:'Fourth'})).status,429);
 advance(86400000);ok(await client().call('/register/options',{pseudo:'Next day'}));
},{maxDailyAdmissions:1,maxAccounts:2}));
test('total account capacity blocks registration only',()=>fixture(async({client,ok,register,login,db})=>{
 const c=client(),key=authenticator();const first=await register(c,key);db.prepare("INSERT INTO auth_accounts(accountId,pseudo,createdAt) VALUES('fixture-account','Existing',0)").run();
 const d=client();assert.equal((await d.call('/register/options',{pseudo:'Extra'})).status,429);ok(await login(d,key));ok(await login(d,key));
 const e=client();ok(await e.call('/recover',{code:first.recoveryCode}));ok(await e.call('/passkey/options',{}));
},{maxAccounts:2}));

test('paused admissions reject both options and outstanding challenge, allow login/step-up and recovery',()=>fixture(async({client,ok,register,login,restart,db})=>{
 const credential=authenticator(),c=client(),first=await register(c,credential),guest=client(),newKey=authenticator();
 const x=ok(await guest.call('/register/options',{pseudo:'Pending'}));const proof={challengeId:x.challengeId,response:newKey.register(x.options)};
 restart({admissions:false});
 for(const r of [await guest.call('/register/options',{pseudo:'Paused'}),await guest.call('/register/verify',proof)])assert.deepEqual({status:r.status,body:r.body},{status:503,body:{error:'ADMISSIONS_PAUSED'}});
 const d=client();ok(await login(d,credential));ok(await login(d,credential));const e=client();ok(await e.call('/recover',{code:first.recoveryCode}));
 const offer=ok(await e.call('/passkey/options',{}));ok(await e.call('/passkey/verify',{challengeId:offer.challengeId,response:authenticator().register(offer.options)}));
 assert.equal(db.prepare('SELECT count(*) n FROM auth_accounts').get().n,1);
 restart({admissions:true});ok(await guest.call('/register/verify',proof));assert.equal(db.prepare('SELECT n FROM auth_admissions_daily').get().n,2);
}));

test('passkeys and session share the bounded GET budget but logout remains available',()=>fixture(async({client,ok,register})=>{
 const c=client();await register(c,authenticator());ok(await c.call('/passkeys'));assert.equal((await c.call('/session')).status,429);ok(await c.call('/logout',{}));
},{maxReadsPerMinute:1}));
