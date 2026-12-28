// Local-only protocol prototype. Do not bind a public interface until the release gates pass.
import {createServer} from 'node:http';
import {isIP} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {FRAMES,classifyFrame,newGame,isCheck} from '../public/echiquier/engine.mjs';
import {encodeCanonical,decodeCanonical,projectPublic,privateIntents,applyIntent} from '../public/echiquier/match-codec.mjs';
const VERSION=1,MAX_BODY=4096,MAX_ROOMS=64,MAX_QUEUE=40,MAX_COMMANDS=1500,MAX_SEQ=800,TTL_LOBBY=30*60_000,TTL_GAME=24*60*60_000;
const PRESETS=Object.freeze({intro:2,standard:4,'all-safe':5});
const allowed=(preset,frame)=>Object.hasOwn(FRAMES,frame)&&frame!=='koumei'&&classifyFrame(frame)<=PRESETS[preset];
const roster=preset=>Object.keys(FRAMES).filter(k=>allowed(preset,k));
const sha=s=>createHash('sha256').update(s).digest('hex');
const token=()=>randomBytes(32).toString('base64url');
const equalHash=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const code=()=>randomBytes(8).toString('hex').toUpperCase(); // 64 random bits; not an authentication credential
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.slice().sort().join(',');
const canonicalJson=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonicalJson).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonicalJson(x[k])).join(',')+'}';
const reply=(res,status,body)=>{const data=JSON.stringify(body);res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','content-length':Buffer.byteLength(data)});res.end(data);};
class Fault extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const fail=(status,name)=>{throw new Fault(status,name)};
function assertVersion(body){if(body?.version!==VERSION)fail(400,'BAD_VERSION');}
function seatFor(room,auth){const m=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(auth||'');if(!m)fail(401,'UNAUTHENTICATED');const h=sha(m[1]);for(const c of ['w','b'])if(equalHash(h,room.seats[c]?.tokenHash))return c;fail(401,'UNAUTHENTICATED');}
const seatInfo=s=>s?{frame:s.frame,ready:s.ready}:null;
const seq=game=>game?.log.length||0;
function view(room,seat){const game=room.canonical?decodeCanonical(room.canonical):null;return {version:VERSION,roomCode:room.code,roomVersion:room.version,status:room.status,preset:room.preset,roster:roster(room.preset),seats:{w:seatInfo(room.seats.w),b:seatInfo(room.seats.b)},localSeat:seat,seq:seq(game),turn:game?game.chess.turn():null,check:!!(game&&isCheck(game)),drawOffer:room.drawOffer,result:room.result,lastEvent:room.lastEvent||null,game:game?projectPublic(game):null,legal:room.status==='playing'&&game.chess.turn()===seat?privateIntents(game):[]};}
function readBody(req){if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))fail(415,'JSON_REQUIRED');const n=Number(req.headers['content-length']||0);if(!Number.isFinite(n)||n>MAX_BODY)fail(413,'BODY_TOO_LARGE');return new Promise((resolve,reject)=>{let bytes=0,buf=[];req.on('data',chunk=>{bytes+=chunk.length;if(bytes>MAX_BODY){buf=[];reject(new Fault(413,'BODY_TOO_LARGE'));return;}buf.push(chunk);});req.on('end',()=>{if(bytes>MAX_BODY)return;try{const x=JSON.parse(Buffer.concat(buf).toString('utf8'));if(!x||typeof x!=='object'||Array.isArray(x))throw Error();resolve(x);}catch{reject(new Fault(400,'BAD_JSON'));}});req.on('error',()=>reject(new Fault(400,'BAD_BODY')));});}
const commands={SET_CONFIG:['preset'],SELECT_FRAME:['frame'],SET_READY:['ready'],SUBMIT_ACTION:['expectedSeq','intent'],RESIGN:[],OFFER_DRAW:[],RESPOND_DRAW:['accept']};
function validateCommand(body){assertVersion(body);if(typeof body.type!=='string'||!Object.hasOwn(commands,body.type)||!exact(body,['version','actionId','expectedVersion','type',...commands[body.type]]))fail(400,'BAD_COMMAND');if(typeof body.actionId!=='string'||!/^[A-Za-z0-9_-]{8,80}$/.test(body.actionId)||!Number.isSafeInteger(body.expectedVersion)||body.expectedVersion<0)fail(400,'BAD_COMMAND');
 const scalar=(x,max=256)=>typeof x==='string'&&x.length>0&&x.length<=max;
 if(body.type==='SET_CONFIG'&&!scalar(body.preset,32)||body.type==='SELECT_FRAME'&&!scalar(body.frame,32)||body.type==='SET_READY'&&typeof body.ready!=='boolean'||body.type==='RESPOND_DRAW'&&typeof body.accept!=='boolean')fail(400,'BAD_COMMAND');
 if(body.type==='SUBMIT_ACTION'){const i=body.intent,keys=i?.kind==='move'?['kind','from','to',...(Object.hasOwn(i,'promotion')?['promotion']:[])]:i?.kind==='spell'?['kind','spellId','from','to']:[];if(!Number.isSafeInteger(body.expectedSeq)||body.expectedSeq<0||!keys.length||!exact(i,keys)||!scalar(i.from)||!scalar(i.to)||i.kind==='spell'&&!scalar(i.spellId,64)||Object.hasOwn(i,'promotion')&&!scalar(i.promotion,1))fail(400,'BAD_INTENT');}}

// Optional, single-attempt secret persisted by the browser before admission.
function readClaim(body,keys,error){
 if(exact(body,keys))return null;
 if(!exact(body,[...keys,'claim'])||typeof body.claim!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(body.claim))fail(400,error);
 return body.claim;
}
function seatSecret(claim,roomCode,seat){
 return claim?createHash('sha256').update('private-seat-v1:'+roomCode+':'+seat+':'+claim).digest('base64url'):token();
}
function admission(room,seat,claim){
 const secret=seatSecret(claim,room.code,seat);
 if(!equalHash(sha(secret),room.seats[seat].tokenHash))fail(409,'ROOM_FULL');
 return {roomCode:room.code,seat,seatToken:secret,state:view(room,seat)};
}
export async function startPrivateServer({dbPath=':memory:',port=0,now=Date.now,maxRooms=MAX_ROOMS,maxCommands=MAX_COMMANDS,maxRequestsPerMinute=240,maxGlobalRequestsPerMinute=1200,publicOrigin='',proxyToken=''}={}){
 // A configured edge is an explicit additional trust boundary; the service remains bound to loopback.
 let proxyHash=null;
 if(publicOrigin||proxyToken){
  let parsed;try{parsed=new URL(publicOrigin);}catch{throw Error('An exact HTTPS origin is required for proxy mode');}
  if(parsed.protocol!=='https:'||parsed.origin!==publicOrigin)throw Error('An exact HTTPS origin is required for proxy mode');
  if(typeof proxyToken!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(proxyToken))throw Error('A 32-byte base64url proxy token is required');
  proxyHash=sha(proxyToken);
 }
 if(!Number.isSafeInteger(maxRequestsPerMinute)||maxRequestsPerMinute<1||maxRequestsPerMinute>10000||!Number.isSafeInteger(maxGlobalRequestsPerMinute)||maxGlobalRequestsPerMinute<1||maxGlobalRequestsPerMinute>10000)throw Error('Invalid request limit');
 if(!Number.isSafeInteger(maxRooms)||maxRooms<1||maxRooms>MAX_ROOMS)throw Error('Invalid room capacity');
 function clientBoundary(req,hosts){
  const origin=req.headers.origin;
  if(!hosts.includes(req.headers.host))fail(403,'INVALID_HOST');
  if(!proxyHash){if(origin&&!hosts.some(h=>origin==='http://'+h))fail(403,'INVALID_ORIGIN');return req.socket.remoteAddress||'unknown';}
  const proof=req.headers['x-private-proxy-token'],client=req.headers['x-private-client-ip'];
  if(req.socket.remoteAddress!=='127.0.0.1'||typeof proof!=='string'||!equalHash(sha(proof),proxyHash)||typeof client!=='string'||!isIP(client))fail(403,'INVALID_PROXY');
  if((origin&&origin!==publicOrigin)||(req.method==='POST'&&origin!==publicOrigin))fail(403,'INVALID_ORIGIN');
  return client;
 }

 const db=new DatabaseSync(dbPath);db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, version INTEGER NOT NULL, expires INTEGER NOT NULL, body TEXT NOT NULL); CREATE TABLE IF NOT EXISTS receipts(code TEXT NOT NULL, seat TEXT NOT NULL, id TEXT NOT NULL, fingerprint TEXT NOT NULL, result TEXT NOT NULL, PRIMARY KEY(code,seat,id), FOREIGN KEY(code) REFERENCES rooms(code) ON DELETE CASCADE); CREATE TABLE IF NOT EXISTS journal(code TEXT NOT NULL, seq INTEGER NOT NULL, entry TEXT NOT NULL, PRIMARY KEY(code,seq), FOREIGN KEY(code) REFERENCES rooms(code) ON DELETE CASCADE);');
 const clean=db.prepare('DELETE FROM rooms WHERE expires <= ?');const load=db.prepare('SELECT body FROM rooms WHERE code=? AND expires>?');const count=db.prepare('SELECT count(*) n FROM rooms');const insert=db.prepare('INSERT INTO rooms(code,version,expires,body) VALUES(?,?,?,?)');const update=db.prepare('UPDATE rooms SET version=?,expires=?,body=? WHERE code=? AND version=?');const getReceipt=db.prepare('SELECT fingerprint,result FROM receipts WHERE code=? AND seat=? AND id=?');const putReceipt=db.prepare('INSERT INTO receipts(code,seat,id,fingerprint,result) VALUES(?,?,?,?,?)');const putJournal=db.prepare('INSERT INTO journal(code,seq,entry) VALUES(?,?,?)');const commandCount=db.prepare('SELECT count(*) n FROM receipts WHERE code=?');
 const byClaim=db.prepare("SELECT body FROM rooms WHERE json_extract(body,'$.creationHash')=?");
 const expiry=room=>now()+(room.status==='lobby'?TTL_LOBBY:TTL_GAME);
 const fetchRoom=roomCode=>{const row=load.get(roomCode,now());if(!row)fail(404,'ROOM_NOT_FOUND');return JSON.parse(row.body);};
 function persist(room,previous,receipt=null,journal=null){db.exec('BEGIN IMMEDIATE');try{if(update.run(room.version,expiry(room),JSON.stringify(room),room.code,previous).changes!==1)fail(409,'STALE_STATE');if(receipt)putReceipt.run(room.code,receipt.seat,receipt.id,receipt.fingerprint,JSON.stringify(receipt.result));if(journal)putJournal.run(room.code,receipt.result.acceptedSeq,JSON.stringify(journal));db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}
 let tail=Promise.resolve(),pending=0,closed=false;
 function queue(fn){if(pending>=MAX_QUEUE)fail(429,'BUSY');pending++;const job=tail.then(fn);tail=job.catch(()=>{}).finally(()=>{pending--});return job;}
 // Local-only single-process prototype. Bound the number of requests over each peer/window; never trust forwarded IP headers.
 const limits=new Map();let rateMinute=-1,totalRequests=0;
 function rate(ip){const min=Math.floor(now()/60000);if(min!==rateMinute){rateMinute=min;totalRequests=0;limits.clear();}if(++totalRequests>maxGlobalRequestsPerMinute)fail(429,'RATE_LIMIT');if(!limits.has(ip)&&limits.size>=1024)fail(429,'RATE_LIMIT');const count=(limits.get(ip)||0)+1;limits.set(ip,count);if(count>maxRequestsPerMinute)fail(429,'RATE_LIMIT');}
 async function processCommand(room,seat,b){validateCommand(b);const fp=sha(canonicalJson(b));const receipt=getReceipt.get(room.code,seat,b.actionId);if(receipt){if(receipt.fingerprint!==fp)fail(409,'ACTION_ID_CONFLICT');return {...view(room,seat),...JSON.parse(receipt.result),duplicate:true};}if(b.expectedVersion!==room.version)fail(409,'STALE_STATE');const used=commandCount.get(room.code).n;
  if(used>=maxCommands&&b.type!=='RESIGN'&&!(b.type==='RESPOND_DRAW'&&b.accept===true))fail(429,'ROOM_COMMAND_LIMIT');const previous=room.version;let entry=null;
  if(b.type==='SET_CONFIG'){if(room.status!=='lobby')fail(409,'NOT_LOBBY');if(seat!=='w')fail(403,'HOST_ONLY');if(!Object.hasOwn(PRESETS,b.preset))fail(422,'PRESET_UNAVAILABLE');room.preset=b.preset;for(const c of ['w','b'])if(room.seats[c]){room.seats[c].ready=false;if(!allowed(room.preset,room.seats[c].frame))room.seats[c].frame=null;}}
  else if(b.type==='SELECT_FRAME'){if(room.status!=='lobby')fail(409,'NOT_LOBBY');if(typeof b.frame!=='string'||!allowed(room.preset,b.frame))fail(422,'FRAME_UNAVAILABLE');room.seats[seat].frame=b.frame;room.seats[seat].ready=false;}
  else if(b.type==='SET_READY'){if(room.status!=='lobby')fail(409,'NOT_LOBBY');if(typeof b.ready!=='boolean'||b.ready&&!room.seats[seat].frame)fail(422,'FRAME_REQUIRED');room.seats[seat].ready=b.ready;if(room.seats.w?.ready&&room.seats.b?.ready){const {w, b:op}=room.seats;const g=newGame(w.frame,op.frame,undefined,{seed:randomBytes(4).readUInt32LE(0),kitLevels:{w:3,b:3}});room.canonical=encodeCanonical(g);room.initialCanonical=room.canonical;room.status='playing';}}
  else {if(room.status!=='playing')fail(409,'NOT_PLAYING');const g=decodeCanonical(room.canonical);
   if(b.type==='SUBMIT_ACTION'){if(!Number.isSafeInteger(b.expectedSeq)||b.expectedSeq!==seq(g))fail(409,'STALE_SEQUENCE');if(g.chess.turn()!==seat)fail(403,'NOT_YOUR_TURN');if(seq(g)>=MAX_SEQ)fail(409,'MATCH_LIMIT');const result=await applyIntent(g,{seat,actionId:b.actionId,expectedSeq:b.expectedSeq,intent:b.intent});if(!result.ok)fail(422,result.code||'ILLEGAL_ACTION');room.canonical=encodeCanonical(result.state);entry=result.entry;room.lastEvent={seq:entry.seq,seat:entry.seat,intent:entry.intent,visible:entry.visible,changes:entry.changes};room.drawOffer=null;const finished=result.entry.outcome;if(finished||seq(result.state)>=MAX_SEQ){room.result=finished||{type:'draw',reason:'Limite technique du prototype'};room.status='finished';}}
   else if(b.type==='RESIGN'){room.result={type:'win',winner:seat==='w'?'b':'w',reason:'Abandon'};room.status='finished';room.drawOffer=null;}
   else if(b.type==='OFFER_DRAW'){if(room.drawOffer)fail(409,'DRAW_PENDING');room.drawOffer=seat;}
   else if(b.type==='RESPOND_DRAW'){if(!room.drawOffer||room.drawOffer===seat)fail(403,'NO_OPPONENT_OFFER');if(typeof b.accept!=='boolean')fail(400,'BAD_DRAW_RESPONSE');room.drawOffer=null;if(b.accept){room.status='finished';room.result={type:'draw',reason:'Accord'};}}
  }
  if(used+1>=maxCommands&&room.status==='playing'){
   room.status='finished';room.drawOffer=null;room.result={type:'draw',reason:'Limite technique des commandes'};
  }
  room.version++;const result=view(room,seat),ack={acceptedSeq:result.seq,acceptedVersion:room.version};persist(room,previous,{seat,id:b.actionId,fingerprint:fp,result:ack},entry);return {...result,...ack};
 }
 const viewCache=new Map();const cachedView=(room,seat)=>{const key=room.code+':'+seat,cached=viewCache.get(key);if(cached?.version===room.version)return cached.value;const value=view(room,seat);viewCache.set(key,{version:room.version,value});if(viewCache.size>MAX_ROOMS*2)viewCache.delete(viewCache.keys().next().value);return value;};
 const metadata=Object.fromEntries(Object.entries(FRAMES).map(([id,f])=>[id,{name:f.name,role:f.role,color:f.color,sigil:f.sigil,desc:f.desc,tier:classifyFrame(id),spells:f.spells.map(sp=>({id:sp.id,name:sp.name,en:sp.en,desc:sp.desc,uses:sp.uses,unlock:sp.unlock||0,cd:sp.cd||0}))}]));
 const staticRoutes={'/': ['ui/private.html','text/html; charset=utf-8'],'/private.css':['ui/private.css','text/css; charset=utf-8'],'/private-client.mjs':['ui/private-client.mjs','text/javascript; charset=utf-8']};
 const server=createServer(async(req,res)=>{res.setHeader('referrer-policy','no-referrer');res.setHeader('x-frame-options','DENY');res.setHeader('permissions-policy','camera=(), microphone=(), geolocation=()');try{const port=server.address().port,hosts=['127.0.0.1:'+port,'localhost:'+port];const client=clientBoundary(req,hosts);rate(client);const url=new URL(req.url,'http://localhost');if(req.method==='GET'&&Object.hasOwn(staticRoutes,url.pathname)){const [name,mime]=staticRoutes[url.pathname],data=await readFile(new URL(name,import.meta.url));res.writeHead(200,{'content-type':mime,'cache-control':'no-store','content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",'x-content-type-options':'nosniff'});res.end(data);return;}if(req.method==='GET'&&/^\/art\/unit\/[a-z_]+-(?:96|192)\.webp$/.test(url.pathname)){try{const data=await readFile(new URL('../public/echiquier'+url.pathname,import.meta.url));res.writeHead(200,{'content-type':'image/webp','cache-control':'public, max-age=3600','x-content-type-options':'nosniff'});res.end(data);return;}catch{fail(404,'ASSET_NOT_FOUND');}}if(req.method==='GET'&&url.pathname==='/roster'){reply(res,200,metadata);return;}
 if(url.search)fail(400,'UNEXPECTED_QUERY');if(req.method==='POST'&&url.pathname==='/rooms'){
  const body=await readBody(req);assertVersion(body);
  const claim=readClaim(body,['version','preset'],'BAD_CREATE');
  if(typeof body.preset!=='string'||!Object.hasOwn(PRESETS,body.preset))fail(422,'PRESET_UNAVAILABLE');
  const result=await queue(()=>{
   clean.run(now());
   if(claim){
    const row=byClaim.get(sha(claim));
    if(row){
     const existing=JSON.parse(row.body);
     if(existing.initialPreset!==body.preset)fail(409,'CLAIM_CONFLICT');
     return admission(existing,'w',claim);
    }
   }
   if(count.get().n>=maxRooms)fail(429,'ROOM_CAPACITY');
   for(let i=0;i<5;i++){
    const roomCode=code(),secret=seatSecret(claim,roomCode,'w');
    const room={code:roomCode,version:0,status:'lobby',preset:body.preset,seats:{w:{tokenHash:sha(secret),frame:null,ready:false},b:null},drawOffer:null,result:null,canonical:null,initialCanonical:null};
    if(claim){room.creationHash=sha(claim);room.initialPreset=body.preset;}
    try{insert.run(room.code,0,expiry(room),JSON.stringify(room));}
    catch(e){if(String(e.message).includes('UNIQUE'))continue;throw e;}
    return {roomCode,seat:'w',seatToken:secret,state:view(room,'w')};
   }
   fail(503,'ROOM_CODE_UNAVAILABLE');
  });
  reply(res,201,result);return;
 }
 const match=/^\/rooms\/([A-F0-9]{16})(?:\/(join|commands))?$/.exec(url.pathname);if(!match)fail(404,'NOT_FOUND');const [,roomCode,op]=match;
 if(req.method==='POST'&&op==='join'){
  const body=await readBody(req);assertVersion(body);
  const claim=readClaim(body,['version'],'BAD_JOIN');
  const result=await queue(()=>{
   const room=fetchRoom(roomCode);
   if(claim&&room.seats.b)return admission(room,'b',claim);
   if(room.status!=='lobby'||room.seats.b)fail(409,'ROOM_FULL');
   const secret=seatSecret(claim,roomCode,'b'),previous=room.version;
   room.version++;room.seats.b={tokenHash:sha(secret),frame:null,ready:false};
   persist(room,previous);
   return {roomCode,seat:'b',seatToken:secret,state:view(room,'b')};
  });
  reply(res,201,result);return;
 }
 if(req.method==='GET'&&!op){const result=await queue(()=>{const room=fetchRoom(roomCode);return cachedView(room,seatFor(room,req.headers.authorization));});reply(res,200,result);return;}
 if(req.method==='POST'&&op==='commands'){const body=await readBody(req);const result=await queue(()=>{const room=fetchRoom(roomCode);return processCommand(room,seatFor(room,req.headers.authorization),body);});reply(res,200,result);return;}fail(405,'METHOD_NOT_ALLOWED');
 }catch(e){if(res.headersSent){res.end();return;}if(e instanceof Fault)reply(res,e.status,{error:e.code});else{console.error('Private rooms internal error:',e.name,e.code||'');reply(res,500,{error:'INTERNAL_ERROR'});}}});
 server.maxConnections=80;server.requestTimeout=10_000;server.headersTimeout=5_000;server.keepAliveTimeout=3000;server.maxHeadersCount=40;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve)});const sweeper=setInterval(()=>{if(!closed)try{queue(()=>clean.run(now())).catch(()=>{});}catch{}},60_000);sweeper.unref();return {url:'http://127.0.0.1:'+server.address().port,close:async()=>{if(closed)return;closed=true;clearInterval(sweeper);await new Promise(r=>{server.close(r);server.closeAllConnections();});await tail;db.close();}};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const app=await startPrivateServer({dbPath:process.env.PRIVATE_DB||'private-rooms.sqlite',port:Number(process.env.PRIVATE_PORT||8789),publicOrigin:process.env.PRIVATE_PUBLIC_ORIGIN||'',proxyToken:process.env.PRIVATE_PROXY_TOKEN||'',maxRooms:Number(process.env.PRIVATE_MAX_ROOMS||(process.env.PRIVATE_PUBLIC_ORIGIN?8:MAX_ROOMS))});console.log('Private duel prototype (loopback only): '+app.url);for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close().then(()=>process.exit(0)));}
