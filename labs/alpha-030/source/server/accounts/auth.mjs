// 0.24: WebAuthn authentication only. No economy, PvP seats, profile import or network calls.
// SimpleWebAuthn owns all WebAuthn ceremony/signature validation.
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse} from '@simplewebauthn/server';
export class AuthError extends Error{constructor(status,code){super(code);this.name='AuthError';this.status=status;this.code=code;}}
const fail=(status,code)=>{throw new AuthError(status,code);};
export const SESSION_COOKIE='__Host-echiquier-session';
const CEREMONY_COOKIE='__Host-echiquier-ceremony';
const TOKEN=/^[A-Za-z0-9_-]{43}$/, UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const KEY=/^[A-Za-z0-9_-]{1,2048}$/;
const DAY=86400000,CHALLENGE_MS=5*60000,RECOVERY_MS=10*60000,SESSION_MS=7*DAY,FRESH_MS=5*60000;
const MAX_BODY=64*1024,MAX_CREDENTIALS=8,MAX_SESSIONS=8,MAX_CHALLENGES=1024,ALGORITHMS=[-7,-257];
const digest=s=>createHash('sha256').update(s).digest('hex');
const secret=()=>randomBytes(32).toString('base64url');
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const exact=(x,keys)=>plain(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const assertBody=(body,keys)=>{if(!exact(body,keys))fail(400,'BAD_REQUEST');};
const accountView=x=>({accountId:x.accountId,pseudo:x.pseudo});
const header=(req,name)=>req.headers?.[name];
function cookieValue(req,name){
 const raw=header(req,'cookie');if(typeof raw!=='string'||raw.length>8192)return null;
 const matches=raw.split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='));
 if(matches.length!==1)return null;
 const token=matches[0].slice(name.length+1);return TOKEN.test(token)?token:null;
}
function setCookie(res,name,value,maxAge){
 const existing=res.getHeader('Set-Cookie'),line=name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+Math.max(0,Math.floor(maxAge/1000));
 res.setHeader('Set-Cookie',[...(Array.isArray(existing)?existing:existing?[existing]:[]),line]);
}
const clearCookie=(res,name)=>setCookie(res,name,'',0);
function write(res,status,body){
 res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'});
 res.end(JSON.stringify(body));
}
function readBody(req){
 const n=header(req,'content-length');if(n!==undefined&&(!/^\d+$/.test(n)||Number(n)>MAX_BODY))fail(413,'BODY_TOO_LARGE');
 return new Promise((resolve,reject)=>{
  let bytes=0,buf=[],done=false;
  req.on('data',chunk=>{if(done)return;bytes+=chunk.length;if(bytes>MAX_BODY){done=true;buf=[];reject(new AuthError(413,'BODY_TOO_LARGE'));return;}buf.push(chunk);});
  req.on('end',()=>{if(done)return;done=true;try{const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(buf)));if(!plain(value))throw Error();resolve(value);}catch{reject(new AuthError(400,'BAD_JSON'));}});
  req.on('error',()=>{if(!done){done=true;reject(new AuthError(400,'BAD_BODY'));}});
  req.on('aborted',()=>{if(!done){done=true;reject(new AuthError(400,'BAD_BODY'));}});
 });
}
const userID=id=>Buffer.from(id,'utf8');
const credentialID=v=>typeof v==='string'&&KEY.test(v)&&Buffer.from(v,'base64url').toString('base64url')===v;
function pseudoOf(s){
 if(typeof s!=='string')fail(400,'BAD_PSEUDO');
 const p=s.trim().normalize('NFC');
 if([...p].length<2||[...p].length>32||!/^[\p{L}\p{N}\p{M} _.-]+$/u.test(p)||!/[\p{L}\p{N}]/u.test(p))fail(400,'BAD_PSEUDO');
 return p;
}
function credentialResponse(r){
 if(!plain(r)||r.type!=='public-key'||!credentialID(r.id)||r.rawId!==r.id||!plain(r.response)||!plain(r.clientExtensionResults))fail(400,'BAD_CREDENTIAL');
 return r;
}

export function createAuthService({db,origin,rpID,allowInsecureLoopback=false,prefix='/echiquier/api/auth',now=Date.now,clientKey=req=>req.socket?.remoteAddress||'unknown',maxRequestsPerMinute=30,maxGlobalRequestsPerMinute=240,maxRecoveryPerMinute=5,maxReadsPerMinute=60,maxGlobalReadsPerMinute=600,admissions=allowInsecureLoopback,maxAccounts=2000,maxDailyAdmissions=100,recordDeletion=()=>{},deletionCommitted=()=>{},ensureAvailable=()=>{}}={}){
 let parsed;try{parsed=new URL(origin);}catch{throw Error('Exact auth origin required');}
 const loopback=allowInsecureLoopback===true&&parsed.protocol==='http:'&&['localhost','127.0.0.1'].includes(parsed.hostname);
 if(parsed.origin!==origin||(allowInsecureLoopback&&!loopback)||(!loopback&&parsed.protocol!=='https:')||parsed.username||parsed.password)throw Error('Exact HTTPS auth origin required');
 rpID??=parsed.hostname;
 if(rpID!==parsed.hostname||!/^\/[A-Za-z0-9/-]+[A-Za-z0-9]$/.test(prefix))throw Error('Auth RP must match origin host; invalid route prefix');
 if(!db?.prepare||!db?.exec||typeof now!=='function'||typeof clientKey!=='function'||![maxRequestsPerMinute,maxGlobalRequestsPerMinute,maxRecoveryPerMinute,maxReadsPerMinute,maxGlobalReadsPerMinute,maxAccounts,maxDailyAdmissions].every(x=>Number.isSafeInteger(x)&&x>0&&x<=10000))throw Error('Invalid auth service configuration');
 if(typeof admissions!=='boolean')throw Error('Invalid admission configuration');
 db.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS auth_accounts(accountId TEXT PRIMARY KEY,pseudo TEXT NOT NULL,createdAt INTEGER NOT NULL,recoveryUntil INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS auth_credentials(credentialId TEXT PRIMARY KEY,accountId TEXT NOT NULL REFERENCES auth_accounts(accountId) ON DELETE CASCADE,publicKey BLOB NOT NULL,counter INTEGER NOT NULL CHECK(counter>=0),deviceType TEXT NOT NULL,backedUp INTEGER NOT NULL CHECK(backedUp IN(0,1)),createdAt INTEGER NOT NULL,lastUsed INTEGER,generation TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS auth_credentials_account ON auth_credentials(accountId);
 CREATE TABLE IF NOT EXISTS auth_sessions(tokenHash TEXT PRIMARY KEY,sessionId TEXT UNIQUE NOT NULL,accountId TEXT NOT NULL REFERENCES auth_accounts(accountId) ON DELETE CASCADE,credentialId TEXT REFERENCES auth_credentials(credentialId) ON DELETE CASCADE,scope TEXT NOT NULL CHECK(scope IN('normal','recovery')),createdAt INTEGER NOT NULL,expires INTEGER NOT NULL,reauthenticatedAt INTEGER);
 CREATE INDEX IF NOT EXISTS auth_sessions_account ON auth_sessions(accountId);
 CREATE INDEX IF NOT EXISTS auth_sessions_expiry ON auth_sessions(expires);
 CREATE TABLE IF NOT EXISTS auth_challenges(challengeId TEXT PRIMARY KEY,browserHash TEXT NOT NULL,sessionHash TEXT,purpose TEXT NOT NULL CHECK(purpose IN('register','login','add')),accountId TEXT,pseudo TEXT,challenge TEXT NOT NULL,expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS auth_challenges_browser ON auth_challenges(browserHash);
 CREATE INDEX IF NOT EXISTS auth_challenges_expiry ON auth_challenges(expires);
 CREATE TABLE IF NOT EXISTS auth_admissions_daily(day INTEGER PRIMARY KEY,n INTEGER NOT NULL CHECK(n>=0));
 CREATE TABLE IF NOT EXISTS auth_recovery(codeHash TEXT PRIMARY KEY,accountId TEXT UNIQUE NOT NULL REFERENCES auth_accounts(accountId) ON DELETE CASCADE);`);
 // Additive migration for any local auth prototype database, no profile rewrite.
 if(!db.prepare('PRAGMA table_info(auth_sessions)').all().some(col=>col.name==='reauthenticatedAt'))db.exec('ALTER TABLE auth_sessions ADD COLUMN reauthenticatedAt INTEGER');
 if(!db.prepare('PRAGMA table_info(auth_credentials)').all().some(col=>col.name==='generation')){db.exec('BEGIN IMMEDIATE');try{db.exec('ALTER TABLE auth_credentials ADD COLUMN generation TEXT; UPDATE auth_credentials SET generation=lower(hex(randomblob(16))) WHERE generation IS NULL; COMMIT;');}catch(e){db.exec('ROLLBACK');throw e;}}
 if(db.prepare('PRAGMA foreign_keys').get().foreign_keys!==1)throw Error('Auth requires SQLite foreign key enforcement');
 const run=(sql,...p)=>db.prepare(sql).run(...p),one=(sql,...p)=>db.prepare(sql).get(...p),all=(sql,...p)=>db.prepare(sql).all(...p);
 const tx=fn=>{ensureAvailable();db.exec('BEGIN IMMEDIATE');try{const value=fn();db.exec('COMMIT');return value;}catch(e){db.exec('ROLLBACK');throw e;}};
 // Daily admission counts retain only aggregate UTC-day totals, not deleted identities.
 // Seed from existing accounts once per day; never decrease counts after deletion.
 const utcDay=t=>Math.floor(t/DAY);
 const seedDay=utcDay(now());
 tx(()=>run(`INSERT INTO auth_admissions_daily(day,n) SELECT ?,count(*) FROM auth_accounts WHERE createdAt>=? AND createdAt<? ON CONFLICT(day) DO UPDATE SET n=max(n,excluded.n)`,seedDay,seedDay*DAY,(seedDay+1)*DAY));
 function checkAdmission(t){
  if(!admissions)fail(503,'ADMISSIONS_PAUSED');
  if(one('SELECT count(*) n FROM auth_accounts').n>=maxAccounts)fail(429,'ACCOUNT_CAPACITY');
  const day=utcDay(t);if((one('SELECT n FROM auth_admissions_daily WHERE day=?',day)?.n??0)>=maxDailyAdmissions)fail(429,'ADMISSIONS_DAILY_LIMIT');
  return day;
 }
 const tokenHash=req=>{const t=cookieValue(req,SESSION_COOKIE);return t?digest(t):null;};
 const sessionFromHash=(h,t=now())=>{ensureAvailable();return h?one('SELECT s.*,a.pseudo,a.recoveryUntil FROM auth_sessions s JOIN auth_accounts a USING(accountId) WHERE tokenHash=? AND expires>?',h,t):undefined;};
 const session=req=>sessionFromHash(tokenHash(req));
 function guard(req,mutation){
  const reported=header(req,'origin'),site=header(req,'sec-fetch-site');
  if(reported!==undefined&&reported!==origin||site!==undefined&&site!=='same-origin'&&site!=='none')fail(403,'ORIGIN_REQUIRED');
  if(mutation&&(reported!==origin||header(req,'x-echiquier-csrf')!=='1'))fail(403,'CSRF_REQUIRED');
  if(mutation&&!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(header(req,'content-type')||''))fail(415,'JSON_REQUIRED');
 }
 function assertNormal(s){
  if(!s)fail(401,'AUTH_REQUIRED');
  if(s.scope!=='normal'||s.recoveryUntil>now())fail(403,'RECOVERY_REQUIRED');
  return s;
 }
 function assertExpectedAccount(req,s,{anonymous=false}={}){
  const expected=header(req,'x-echiquier-account');
  if(!s){if(anonymous&&expected===undefined)return;fail(401,'AUTH_REQUIRED');}
  if(typeof expected!=='string'||!UUID.test(expected)||expected!==s.accountId)fail(409,'ACCOUNT_CHANGED');
 }
 function requireSession(req,{mutation=false,expectedAccount=false}={}){
  guard(req,mutation);const s=assertNormal(session(req));
  if(expectedAccount)assertExpectedAccount(req,s);
  return {accountId:s.accountId,pseudo:s.pseudo,sessionId:s.sessionId};
 }
 function assertFresh(s){if(s.createdAt<now()-FRESH_MS)fail(403,'REAUTH_REQUIRED');}
 function exportIdentity(req){
  const s=requireSession(req,{expectedAccount:true}),a=getAccount(s.accountId);
  if(!a)fail(401,'AUTH_REQUIRED');
  return {...accountView(a),createdAt:a.createdAt};
 }
 function clean(t){run('DELETE FROM auth_challenges WHERE expires<=?',t);run('DELETE FROM auth_sessions WHERE expires<=?',t);}
 const limits=new Map(),recoveryLimits=new Map(),readLimits=new Map();let total=0,readTotal=0,bucket=-1;
 function rate(req,isRecovery,isRead=false){
  const minute=Math.floor(now()/60000);if(bucket!==minute){bucket=minute;limits.clear();recoveryLimits.clear();readLimits.clear();total=0;readTotal=0;}
  const key=clientKey(req);if(typeof key!=='string'||!key.length||key.length>128)fail(403,'INVALID_CLIENT');
  if(isRead){const used=readLimits.get(key)||0;
   if(readTotal>=maxGlobalReadsPerMinute||used>=maxReadsPerMinute||!readLimits.has(key)&&readLimits.size>=1024)fail(429,'AUTH_READ_RATE_LIMIT');
   readLimits.set(key,used+1);readTotal++;return;
  }
  const used=limits.get(key)||0,r=recoveryLimits.get(key)||0;
  if(total>=maxGlobalRequestsPerMinute||used>=maxRequestsPerMinute||isRecovery&&r>=maxRecoveryPerMinute||!limits.has(key)&&limits.size>=1024)fail(429,'AUTH_RATE_LIMIT');
  limits.set(key,used+1);total++;if(isRecovery)recoveryLimits.set(key,r+1);
 }
 function browser(req,res){
  let token=cookieValue(req,CEREMONY_COOKIE);if(!token)token=secret();
  setCookie(res,CEREMONY_COOKIE,token,CHALLENGE_MS);
  return digest(token);
 }
 function createChallenge(req,res,purpose,accountId,pseudo,options,s){
  const h=browser(req,res),challengeId=randomUUID(),t=now();
  tx(()=>{clean(t);if(one('SELECT count(*) n FROM auth_challenges').n>=MAX_CHALLENGES||one('SELECT count(*) n FROM auth_challenges WHERE browserHash=?',h).n>=4)fail(429,'CHALLENGE_LIMIT');
   run('INSERT INTO auth_challenges(challengeId,browserHash,sessionHash,purpose,accountId,pseudo,challenge,expires) VALUES(?,?,?,?,?,?,?,?)',challengeId,h,s?.tokenHash??null,purpose,accountId??null,pseudo??null,options.challenge,t+CHALLENGE_MS);
  });
  return {challengeId,options};
 }
 function takeChallenge(req,body,purpose,s){
  assertBody(body,['challengeId','response']);const response=credentialResponse(body.response),browserToken=cookieValue(req,CEREMONY_COOKIE);
  if(typeof body.challengeId!=='string'||!UUID.test(body.challengeId)||!browserToken)fail(401,'CHALLENGE_INVALID');
  const record=tx(()=>{const row=one('SELECT * FROM auth_challenges WHERE challengeId=? AND browserHash=? AND purpose=? AND expires>?',body.challengeId,digest(browserToken),purpose,now());
   if(!row||row.sessionHash!==(s?.tokenHash??null))return null;
   run('DELETE FROM auth_challenges WHERE challengeId=?',row.challengeId);return row;
  });
  if(!record)fail(401,'CHALLENGE_INVALID');
  return {record,response};
 }
 function newSession(accountId,credentialId,scope='normal',reauthenticated=false){
  const token=secret(),t=now(),ttl=scope==='normal'?SESSION_MS:RECOVERY_MS;
  clean(t);
  const old=all('SELECT tokenHash FROM auth_sessions WHERE accountId=? ORDER BY createdAt DESC,sessionId DESC',accountId);
  for(const entry of old.slice(MAX_SESSIONS-1))run('DELETE FROM auth_sessions WHERE tokenHash=?',entry.tokenHash);
  run('INSERT INTO auth_sessions(tokenHash,sessionId,accountId,credentialId,scope,createdAt,expires,reauthenticatedAt) VALUES(?,?,?,?,?,?,?,?)',digest(token),randomUUID(),accountId,credentialId,scope,t,t+ttl,reauthenticated?t:null);
  return {token,ttl};
 }
 function installSession(res,s){setCookie(res,SESSION_COOKIE,s.token,s.ttl);clearCookie(res,CEREMONY_COOKIE);}
 function newRecovery(accountId){const code=secret();run('DELETE FROM auth_recovery WHERE accountId=?',accountId);run('INSERT INTO auth_recovery(codeHash,accountId) VALUES(?,?)',digest(code),accountId);return code;}
 function getAccount(id){return one('SELECT * FROM auth_accounts WHERE accountId=?',id);}
 function getCredential(id){return one('SELECT * FROM auth_credentials WHERE credentialId=?',id);}
 function credentialList(id){return all('SELECT credentialId,createdAt,lastUsed FROM auth_credentials WHERE accountId=? ORDER BY createdAt,credentialId',id);}
 async function registrationOptions(account){
  return generateRegistrationOptions({rpName:'Échiquier du Néant',rpID,userName:account.pseudo,userDisplayName:account.pseudo,userID:userID(account.accountId),
   attestationType:'none',timeout:CHALLENGE_MS,authenticatorSelection:{residentKey:'required',requireResidentKey:true,userVerification:'required'},supportedAlgorithmIDs:ALGORITHMS,
   excludeCredentials:credentialList(account.accountId).map(x=>({id:x.credentialId}))});
 }
 async function verifyRegistration(record,response){
  try{
   const v=await verifyRegistrationResponse({response,expectedChallenge:record.challenge,expectedOrigin:origin,expectedRPID:rpID,
    requireUserPresence:true,requireUserVerification:true,supportedAlgorithmIDs:ALGORITHMS});
   if(!v.verified||v.registrationInfo.fmt!=='none'||!v.registrationInfo.userVerified||v.registrationInfo.credential.id!==response.id)fail(401,'AUTH_FAILED');
   return v.registrationInfo;
  }catch{fail(401,'AUTH_FAILED');}
 }
 function insertCredential(accountId,v){
  const c=v.credential;if(getCredential(c.id))fail(409,'CREDENTIAL_EXISTS');
  run('INSERT INTO auth_credentials(credentialId,accountId,publicKey,counter,deviceType,backedUp,createdAt,lastUsed,generation) VALUES(?,?,?,?,?,?,?,?,?)',
   c.id,accountId,Buffer.from(c.publicKey),c.counter,v.credentialDeviceType,Number(v.credentialBackedUp),now(),now(),randomUUID());
 }
 async function verifyLogin(record,response){
  const c=getCredential(response.id);
  if(!c||record.accountId&&c.accountId!==record.accountId||response.response.userHandle!==userID(c.accountId).toString('base64url'))fail(401,'AUTH_FAILED');
  let v;
  try{v=await verifyAuthenticationResponse({response,expectedChallenge:record.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,
   credential:{id:c.credentialId,publicKey:new Uint8Array(c.publicKey),counter:c.counter}});
   if(!v.verified||!v.authenticationInfo.userVerified||v.authenticationInfo.credentialID!==c.credentialId)fail(401,'AUTH_FAILED');
  }catch{fail(401,'AUTH_FAILED');}
  return {c,info:v.authenticationInfo};
 }
 function sessionResult(req){
  const s=session(req);
  if(!s)return {account:null,recoveryRequired:false};
  if(s.scope==='recovery')return {account:accountView(s),recoveryRequired:true};
  if(s.recoveryUntil>now())return {account:null,recoveryRequired:false};
  return {account:accountView(s),recoveryRequired:false};
 }
 const routes=new Set(['/session','/register/options','/register/verify','/login/options','/login/verify','/recover','/passkey/options','/passkey/verify','/passkeys','/passkeys/revoke','/logout','/logout-all','/recovery/rotate','/delete-account']);
 const getRoutes=new Set(['/session','/passkeys']);
 const boundRoutes=new Set(['/passkeys','/passkey/options','/passkey/verify','/passkeys/revoke','/logout','/logout-all','/recovery/rotate','/delete-account']);
 const optionallyBound=new Set(['/login/options','/login/verify','/recover']);
 async function dispatch(req,res,route,body){
  const s=session(req);
  if(boundRoutes.has(route))assertExpectedAccount(req,s);
  else if(optionallyBound.has(route))assertExpectedAccount(req,s,{anonymous:true});
  if(route==='/session')return sessionResult(req);
  if(route==='/passkeys'){const home=assertNormal(s);return {passkeys:credentialList(home.accountId),currentCredentialId:home.credentialId};}
  if(route==='/register/options'){
   assertBody(body,['pseudo']);if(s)fail(409,'ALREADY_AUTHENTICATED');checkAdmission(now());
   const a={accountId:randomUUID(),pseudo:pseudoOf(body.pseudo)};
   return createChallenge(req,res,'register',a.accountId,a.pseudo,await registrationOptions(a),null);
  }
  if(route==='/register/verify'){
   if(s)fail(409,'ALREADY_AUTHENTICATED');checkAdmission(now());
   const {record,response}=takeChallenge(req,body,'register',null),v=await verifyRegistration(record,response);
   const result=tx(()=>{const t=now(),day=checkAdmission(t),a={accountId:record.accountId,pseudo:record.pseudo};run('INSERT INTO auth_accounts(accountId,pseudo,createdAt) VALUES(?,?,?)',a.accountId,a.pseudo,t);insertCredential(a.accountId,v);
    run('INSERT INTO auth_admissions_daily(day,n) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET n=n+1',day);
    return {account:a,recoveryCode:newRecovery(a.accountId),newSession:newSession(a.accountId,v.credential.id)};
   });installSession(res,result.newSession);return {account:result.account,recoveryCode:result.recoveryCode,recoveryRequired:false};
  }
  if(route==='/login/options'){
   assertBody(body,[]);if(s?.scope==='recovery')fail(403,'RECOVERY_REQUIRED');
   return createChallenge(req,res,'login',s?.accountId,null,await generateAuthenticationOptions({rpID,userVerification:'required',timeout:CHALLENGE_MS}),s);
  }
  if(route==='/login/verify'){
   if(s?.scope==='recovery')fail(403,'RECOVERY_REQUIRED');
   const {record,response}=takeChallenge(req,body,'login',s),{c,info}=await verifyLogin(record,response);
   const result=tx(()=>{const current=getCredential(c.credentialId),a=getAccount(c.accountId);
    if(!current||!current.generation||current.generation!==c.generation||current.accountId!==c.accountId||current.createdAt!==c.createdAt||!Buffer.from(current.publicKey).equals(Buffer.from(c.publicKey))||current.counter!==c.counter||!a||a.recoveryUntil>now()||s&&!sessionFromHash(s.tokenHash))fail(401,'AUTH_FAILED');
    run('UPDATE auth_credentials SET counter=?,deviceType=?,backedUp=?,lastUsed=? WHERE credentialId=?',info.newCounter,info.credentialDeviceType,Number(info.credentialBackedUp),now(),c.credentialId);
    if(s)run('DELETE FROM auth_sessions WHERE tokenHash=?',s.tokenHash);
    return {account:accountView(a),newSession:newSession(a.accountId,c.credentialId,'normal',!!s)};
   });installSession(res,result.newSession);return {account:result.account,recoveryRequired:false};
  }
  if(route==='/recover'){
   assertBody(body,['code']);if(s?.scope==='normal')fail(409,'ALREADY_AUTHENTICATED');
   if(typeof body.code!=='string'||!TOKEN.test(body.code))fail(401,'AUTH_FAILED');
   const result=tx(()=>{const row=one('SELECT a.* FROM auth_recovery r JOIN auth_accounts a USING(accountId) WHERE codeHash=?',digest(body.code));
    if(!row)fail(401,'AUTH_FAILED');if(s&&s.accountId!==row.accountId)fail(409,'ACCOUNT_CHANGED');run('DELETE FROM auth_sessions WHERE accountId=?',row.accountId);
    run('UPDATE auth_accounts SET recoveryUntil=? WHERE accountId=?',now()+RECOVERY_MS,row.accountId);
    // Reserve the one-use code until a new passkey has been verified: failed
    // transmission or abandoned enrollment must not irreversibly lock account.
    return {account:accountView(row),newSession:newSession(row.accountId,null,'recovery')};
   });installSession(res,result.newSession);return {account:result.account,recoveryRequired:true};
  }
  if(route==='/passkey/options'){
   assertBody(body,[]);if(!s)fail(401,'AUTH_REQUIRED');
   if(s.scope==='normal'){assertNormal(s);assertFresh(s);if(credentialList(s.accountId).length>=MAX_CREDENTIALS)fail(409,'PASSKEY_LIMIT');}
   const a=getAccount(s.accountId);return createChallenge(req,res,'add',a.accountId,null,await registrationOptions(a),s);
  }
  if(route==='/passkey/verify'){
   if(!s)fail(401,'AUTH_REQUIRED');
   if(s.scope==='normal'){assertNormal(s);assertFresh(s);}
   const {record,response}=takeChallenge(req,body,'add',s);if(record.accountId!==s.accountId)fail(401,'CHALLENGE_INVALID');
   const v=await verifyRegistration(record,response);
   const result=tx(()=>{const active=sessionFromHash(s.tokenHash),a=getAccount(s.accountId);
    if(!active||!a)fail(401,'AUTH_REQUIRED');
    if(s.scope==='normal'){assertNormal(active);assertFresh(active);if(credentialList(a.accountId).length>=MAX_CREDENTIALS)fail(409,'PASSKEY_LIMIT');insertCredential(a.accountId,v);return {account:accountView(a)};}
    if(a.recoveryUntil<=now()||getCredential(v.credential.id))fail(401,'AUTH_FAILED');
    run('DELETE FROM auth_sessions WHERE accountId=?',a.accountId);run('DELETE FROM auth_credentials WHERE accountId=?',a.accountId);insertCredential(a.accountId,v);
    run('UPDATE auth_accounts SET recoveryUntil=0 WHERE accountId=?',a.accountId);
    return {account:accountView(a),recoveryCode:newRecovery(a.accountId),newSession:newSession(a.accountId,v.credential.id)};
   });if(result.newSession)installSession(res,result.newSession);
   return {account:result.account,recoveryRequired:false,...(result.recoveryCode?{recoveryCode:result.recoveryCode}:{})};
  }
  if(route==='/logout'){
   assertBody(body,[]);if(s)run('DELETE FROM auth_sessions WHERE tokenHash=?',s.tokenHash);
   deletionCommitted();
   clearCookie(res,SESSION_COOKIE);clearCookie(res,CEREMONY_COOKIE);return {ok:true};
  }
  if(route==='/logout-all'){
   assertBody(body,[]);const a=assertNormal(s);run('DELETE FROM auth_sessions WHERE accountId=?',a.accountId);
   clearCookie(res,SESSION_COOKIE);clearCookie(res,CEREMONY_COOKIE);return {ok:true};
  }
  if(route==='/passkeys/revoke'){
   assertBody(body,['credentialId']);const a=assertNormal(s);assertFresh(a);
   if(!credentialID(body.credentialId))fail(400,'BAD_CREDENTIAL');
   tx(()=>{const c=getCredential(body.credentialId);if(!c||c.accountId!==a.accountId)fail(404,'PASSKEY_NOT_FOUND');
    if(credentialList(a.accountId).length<=1)fail(409,'LAST_PASSKEY');run('DELETE FROM auth_credentials WHERE credentialId=?',c.credentialId);
   });if(a.credentialId===body.credentialId)clearCookie(res,SESSION_COOKIE);
   return {ok:true};
  }
  if(route==='/delete-account'){
   assertBody(body,['confirmation']);if(body.confirmation!=='SUPPRIMER')fail(400,'CONFIRMATION_REQUIRED');
   const a=assertNormal(s);assertFresh(a);
   // Initial login/registration is not a step-up. A verified login ceremony
   // initiated by the same already-authenticated account must precede deletion.
   if(a.reauthenticatedAt===null||a.reauthenticatedAt<now()-FRESH_MS)fail(403,'REAUTH_REQUIRED');
   tx(()=>{const active=assertNormal(sessionFromHash(a.tokenHash));if(active.reauthenticatedAt===null||active.reauthenticatedAt<now()-FRESH_MS)fail(403,'REAUTH_REQUIRED');
    recordDeletion(active.accountId); // durable independent commit precedes local cascade
    run('DELETE FROM auth_challenges WHERE accountId=?',active.accountId);
    if(run('DELETE FROM auth_accounts WHERE accountId=?',active.accountId).changes!==1)fail(401,'AUTH_REQUIRED');
   });
   clearCookie(res,SESSION_COOKIE);clearCookie(res,CEREMONY_COOKIE);return {ok:true};
  }
  if(route==='/recovery/rotate'){
   assertBody(body,[]);const a=assertNormal(s);assertFresh(a);
   return {recoveryCode:tx(()=>newRecovery(a.accountId))};
  }
  fail(404,'NOT_FOUND');
 }
 async function handle(req,res,url=new URL(req.url,origin)){
  if(url.pathname!==prefix&&!url.pathname.startsWith(prefix+'/'))return false;
  try{
   const route=url.pathname.slice(prefix.length),method=getRoutes.has(route)?'GET':'POST';
   if(url.search||!routes.has(route))fail(404,'NOT_FOUND');
   if(req.method!==method)fail(405,'METHOD_NOT_ALLOWED');
   guard(req,method==='POST');
   rate(req,route==='/recover',method==='GET');
   const body=method==='POST'?await readBody(req):undefined;
   write(res,200,await dispatch(req,res,route,body));
  }catch(e){
   if(res.headersSent){res.end();return true;}
   if(e instanceof AuthError)write(res,e.status,{error:e.code});
   else write(res,500,{error:'AUTH_INTERNAL'});
  }
  return true;
 }
 return {handle,requireSession,exportIdentity};
}
