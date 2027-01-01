import {isPrivateArtPath,privateArtCatalogPath} from '../public/echiquier/art-catalog.mjs';
// Local-only protocol prototype. Do not bind a public interface until the release gates pass.
import {createServer} from 'node:http';
import {isIP} from 'node:net';
import {performance} from 'node:perf_hooks';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {FRAMES,classifyFrame,isCheck} from '../public/echiquier/engine.mjs';
import {encodeCanonical,projectPublic,privateIntents,applyIntent} from '../public/echiquier/match-codec.mjs';
import {newPrivateGame,decodePrivateNetwork} from './private-rng.mjs';
import {journalSummary,historicalBoard,historicalMoves} from './private-history.mjs';
import {createUnrankedLabHandler} from './unranked-lab-http.mjs';
const VERSION=1,MAX_BODY=4096,MAX_ROOMS=64,MAX_TOTAL_ROOMS=256,MAX_RATE_KEYS=1024,MAX_QUEUE=40,MAX_COMMANDS=1500,MAX_SEQ=800,TTL_EMPTY_LOBBY=30_000,TTL_OPEN_LOBBY=10*60_000,TTL_LOBBY=30*60_000,TTL_GAME=24*60*60_000,TTL_FINISHED=15*60_000,CREATE_WINDOW=10*60_000;
function canonicalClientKey(ip){const kind=isIP(ip);if(kind===4)return ip;if(kind!==6)return 'unknown';let s=ip.toLowerCase();if(s.includes('.')){const i=s.lastIndexOf(':'),o=s.slice(i+1).split('.').map(Number);s=s.slice(0,i+1)+((o[0]<<8)|o[1]).toString(16)+':'+((o[2]<<8)|o[3]).toString(16);}const halves=s.split('::'),head=halves[0]?halves[0].split(':'):[],tail=halves.length===2&&halves[1]?halves[1].split(':'):[];const g=[...head,...Array(Math.max(0,8-head.length-tail.length)).fill('0'),...tail].map(x=>parseInt(x,16));if(g[0]===0&&g[1]===0&&g[2]===0&&g[3]===0&&g[4]===0&&g[5]===0xffff)return `${g[6]>>8}.${g[6]&255}.${g[7]>>8}.${g[7]&255}`;return g.slice(0,4).map(n=>n.toString(16).padStart(4,'0')).join(':')+'/64';}
const PRESETS=Object.freeze({intro:2,standard:4,'all-safe':5});
// Fischer controls in milliseconds, selected only by the lobby host.
const CLOCK_PRESETS=Object.freeze({unlimited:null,'15+10':Object.freeze([900_000,10_000]),'5+3':Object.freeze([300_000,3_000])});
const clockPreset=room=>room.clockPreset??'unlimited';
function startClock(room,t,turn='w'){
 const preset=CLOCK_PRESETS[clockPreset(room)];
 room.clock=preset?{remaining:{w:preset[0],b:preset[0]},active:turn,since:t}:null;
}
function clockView(room,t){
 if(!room.clock)return null;
 const {remaining,active,since}=room.clock,ms={...remaining};
 if(active)ms[active]=Math.max(0,ms[active]-Math.max(0,t-since));
 return {remaining:ms,active};
}
function transitionClock(room,t,nextTurn,nextSince,finished=false){
 if(!room.clock)return;
 const {remaining,active}=clockView(room,t);
 if(!finished&&active!==nextTurn)remaining[active]+=CLOCK_PRESETS[clockPreset(room)][1];
 room.clock={remaining,active:finished?null:nextTurn,since:finished?null:Math.max(t,nextSince)};
}
function stopClock(room,t){
 if(room.clock?.active)room.clock={remaining:clockView(room,t).remaining,active:null,since:null};
}

const allowed=(preset,frame,koumeiAllowed=false)=>Object.hasOwn(FRAMES,frame)&&(frame!=='koumei'||koumeiAllowed===true)&&classifyFrame(frame)<=PRESETS[preset];
const roster=(preset,koumeiAllowed)=>Object.keys(FRAMES).filter(k=>allowed(preset,k,koumeiAllowed));
const sha=s=>createHash('sha256').update(s).digest('hex');
const token=()=>randomBytes(32).toString('base64url');
const equalHash=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const code=()=>randomBytes(8).toString('hex').toUpperCase(); // 64 random bits; not an authentication credential
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===keys.slice().sort().join(',');
const canonicalJson=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonicalJson).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonicalJson(x[k])).join(',')+'}';
const reply=(res,status,body)=>{const data=JSON.stringify(body);res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','x-private-arbiter':'1','content-length':Buffer.byteLength(data)});res.end(data);};
class Fault extends Error{constructor(status,code){super(code);this.status=status;this.code=code;}}
const fail=(status,name)=>{throw new Fault(status,name)};
function assertVersion(body){if(body?.version!==VERSION)fail(400,'BAD_VERSION');}
function seatFor(room,auth){const m=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(auth||'');if(!m)fail(401,'UNAUTHENTICATED');const h=sha(m[1]);for(const c of ['w','b'])if(equalHash(h,room.seats[c]?.tokenHash))return c;fail(401,'UNAUTHENTICATED');}
const otherSeat=c=>c==='w'?'b':'w';
const hostSeat=room=>room.hostSeat??'w';
const guestSeat=room=>otherSeat(hostSeat(room));
const seatIdentity=(room,c)=>room.seats[c]?.identity??c;
const bothSeats=room=>!!(room.seats.w&&room.seats.b);
const seatInfo=s=>s?{frame:s.frame,ready:s.ready}:null;
const seq=game=>game?.log.length||0;
// Each capability is domain-separated and derived from a fresh random nonce
// plus server-only seat hashes. Only the nonce and the two consent bits persist.
function spectatorToken(room){
 if(!room.hostSeat||!bothSeats(room)||!room.spectator?.nonce||!['w','b'].every(c=>room.spectator[seatIdentity(room,c)]===true))return null;
 return createHash('sha256').update('private-spectator-v1:'+room.code+':'+(room.round||1)+':'+room.spectator.nonce+':'+[room.seats.w.tokenHash,room.seats.b.tokenHash].sort().join(':')).digest('base64url');
}
function spectatorInfo(room){const consent=c=>!!room.seats[c]&&room.spectator?.[seatIdentity(room,c)]===true;return {w:consent('w'),b:consent('b'),token:spectatorToken(room)};}
function assertSpectator(room,auth){
 const m=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(auth||''),secret=spectatorToken(room);
 if(!m||!secret||!equalHash(sha(m[1]),sha(secret)))fail(401,'UNAUTHENTICATED');
}

function view(room,seat){const game=room.canonical?decodePrivateNetwork(room.canonical):null;return {version:VERSION,roomCode:room.code,roomVersion:room.version,status:room.status,round:room.round||1,rematch:room.status==='finished'?{w:!!room.rematch?.w,b:!!room.rematch?.b}:null,preset:room.preset,...(room.unranked?{unranked:true}:{}),roster:roster(room.preset,room.koumeiAllowed),seats:{w:seatInfo(room.seats.w),b:seatInfo(room.seats.b)},localSeat:seat,...(room.hostSeat?{hostSeat:room.hostSeat,spectator:spectatorInfo(room),clockPreset:clockPreset(room)}:{}),seq:seq(game),turn:game?game.chess.turn():null,check:!!(game&&isCheck(game)),drawOffer:room.drawOffer,result:room.result,lastEvent:room.lastEvent?{...room.lastEvent,captures:journalSummary(room.lastEvent).captures}:null,game:game?projectPublic(game):null,legal:room.status==='playing'&&game.chess.turn()===seat?privateIntents(game):[]};}
function readBody(req){if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))fail(415,'JSON_REQUIRED');const n=Number(req.headers['content-length']||0);if(!Number.isFinite(n)||n>MAX_BODY)fail(413,'BODY_TOO_LARGE');return new Promise((resolve,reject)=>{let bytes=0,buf=[];req.on('data',chunk=>{bytes+=chunk.length;if(bytes>MAX_BODY){buf=[];reject(new Fault(413,'BODY_TOO_LARGE'));return;}buf.push(chunk);});req.on('end',()=>{if(bytes>MAX_BODY)return;try{const x=JSON.parse(Buffer.concat(buf).toString('utf8'));if(!x||typeof x!=='object'||Array.isArray(x))throw Error();resolve(x);}catch{reject(new Fault(400,'BAD_JSON'));}});req.on('error',()=>reject(new Fault(400,'BAD_BODY')));});}
const commands={SET_CONFIG:['preset'],SET_SIDE:['color'],SELECT_FRAME:['frame'],SET_READY:['ready'],SUBMIT_ACTION:['expectedSeq','intent'],RESIGN:[],OFFER_DRAW:[],RESPOND_DRAW:['accept'],SET_REMATCH:['accept'],SET_SPECTATOR:['accept'],SET_CLOCK:['preset']};
function validateCommand(body){assertVersion(body);if(typeof body.type!=='string'||!Object.hasOwn(commands,body.type)||!exact(body,['version','actionId','expectedVersion','type',...commands[body.type],...(['SET_READY','SUBMIT_ACTION'].includes(body.type)&&Object.hasOwn(body,'clockPreset')?['clockPreset']:[])]))fail(400,'BAD_COMMAND');if(typeof body.actionId!=='string'||!/^[A-Za-z0-9_-]{8,80}$/.test(body.actionId)||!Number.isSafeInteger(body.expectedVersion)||body.expectedVersion<0)fail(400,'BAD_COMMAND');
 const scalar=(x,max=256)=>typeof x==='string'&&x.length>0&&x.length<=max;
 if(Object.hasOwn(body,'clockPreset')&&(typeof body.clockPreset!=='string'||!Object.hasOwn(CLOCK_PRESETS,body.clockPreset)))fail(400,'BAD_COMMAND');
 if(body.type==='SET_SIDE'&&!['w','b'].includes(body.color)||['SET_CONFIG','SET_CLOCK'].includes(body.type)&&!scalar(body.preset,32)||body.type==='SELECT_FRAME'&&!scalar(body.frame,32)||body.type==='SET_READY'&&typeof body.ready!=='boolean'||['RESPOND_DRAW','SET_REMATCH','SET_SPECTATOR'].includes(body.type)&&typeof body.accept!=='boolean')fail(400,'BAD_COMMAND');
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
 const secret=seatSecret(claim,room.code,seatIdentity(room,seat));
 if(!equalHash(sha(secret),room.seats[seat].tokenHash))fail(409,'ROOM_FULL');
 return {roomCode:room.code,seat,seatToken:secret,state:view(room,seat)};
}
export async function startPrivateServer({dbPath=':memory:',port=0,now=Date.now,monotonicNow=now===Date.now?()=>performance.now():now,maxRooms=MAX_ROOMS,maxTotalRooms=Math.min(MAX_TOTAL_ROOMS,maxRooms*4),maxRoomCreatesPerWindow=null,roomCreateWindowMs=CREATE_WINDOW,maxCommands=MAX_COMMANDS,maxRequestsPerMinute=240,maxGlobalRequestsPerMinute=1200,maxSpectatorRequestsPerMinute=Math.min(60,maxRequestsPerMinute),maxGlobalSpectatorRequestsPerMinute=Math.min(240,Math.max(1,Math.floor(maxGlobalRequestsPerMinute/5))),publicOrigin='',proxyToken='',enableKoumei=false,unrankedLab=null}={}){
 if(unrankedLab!==null&&(publicOrigin||proxyToken||enableKoumei))throw Error('Unranked laboratory requires an isolated loopback arbiter');
 const handleUnranked=unrankedLab===null?null:createUnrankedLabHandler({
  ...unrankedLab,openDuel:format=>createUnrankedDuel('127.0.0.1',format),run:operation=>queue(operation)
 });
 // Persist UTC-shaped deadlines so normal restart still charges real
 // downtime. In a live process use monotonic elapsed milliseconds instead
 // of wall adjustments; TTL, presence and HTTP quotas retain wall-time policy.
 // Existing fake clocks inject only now; an explicit monotonicNow separates
 // the sources in skew tests. Production uses performance.now().
 const clockAnchorUtc=now(),clockAnchorMono=monotonicNow();
 let lastGameTime=clockAnchorUtc;
 function gameNow(){
  return lastGameTime=Math.max(lastGameTime,clockAnchorUtc+Math.floor(Math.max(0,monotonicNow()-clockAnchorMono)));
 }
 if(typeof enableKoumei!=='boolean')throw Error('Invalid Koumei opt-in');
 // A configured edge is an explicit additional trust boundary; the service remains bound to loopback.
 let proxyHash=null;
 if(publicOrigin||proxyToken){
  let parsed;try{parsed=new URL(publicOrigin);}catch{throw Error('An exact HTTPS origin is required for proxy mode');}
  if(parsed.protocol!=='https:'||parsed.origin!==publicOrigin)throw Error('An exact HTTPS origin is required for proxy mode');
  if(typeof proxyToken!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(proxyToken))throw Error('A 32-byte base64url proxy token is required');
  proxyHash=sha(proxyToken);
 }
 if(!Number.isSafeInteger(maxRequestsPerMinute)||maxRequestsPerMinute<1||maxRequestsPerMinute>10000||!Number.isSafeInteger(maxGlobalRequestsPerMinute)||maxGlobalRequestsPerMinute<1||maxGlobalRequestsPerMinute>10000)throw Error('Invalid request limit');
 if(!Number.isSafeInteger(maxSpectatorRequestsPerMinute)||maxSpectatorRequestsPerMinute<1||maxSpectatorRequestsPerMinute>240||!Number.isSafeInteger(maxGlobalSpectatorRequestsPerMinute)||maxGlobalSpectatorRequestsPerMinute<1||maxGlobalSpectatorRequestsPerMinute>1200)throw Error('Invalid spectator request limit');
 if(!Number.isSafeInteger(maxRooms)||maxRooms<1||maxRooms>MAX_ROOMS)throw Error('Invalid room capacity');
 if(!Number.isSafeInteger(maxTotalRooms)||maxTotalRooms<maxRooms||maxTotalRooms>MAX_TOTAL_ROOMS)throw Error('Invalid total room capacity');
 const createQuota=maxRoomCreatesPerWindow??(proxyHash?6:Math.max(8,maxRooms));
 if(!Number.isSafeInteger(createQuota)||createQuota<1||createQuota>1000)throw Error('Invalid room creation quota');
 if(!Number.isSafeInteger(roomCreateWindowMs)||roomCreateWindowMs<1000||roomCreateWindowMs>86_400_000)throw Error('Invalid room creation window');
 function clientBoundary(req,hosts){
  const origin=req.headers.origin;
  if(!hosts.includes(req.headers.host))fail(403,'INVALID_HOST');
  if(!proxyHash){if(origin&&!hosts.some(h=>origin==='http://'+h))fail(403,'INVALID_ORIGIN');return canonicalClientKey(req.socket.remoteAddress||'unknown');}
  const proof=req.headers['x-private-proxy-token'],client=req.headers['x-private-client-ip'];
  if(req.socket.remoteAddress!=='127.0.0.1'||typeof proof!=='string'||!equalHash(sha(proof),proxyHash)||typeof client!=='string'||!isIP(client))fail(403,'INVALID_PROXY');
  if((origin&&origin!==publicOrigin)||(req.method!=='GET'&&req.method!=='HEAD'&&origin!==publicOrigin))fail(403,'INVALID_ORIGIN');
  return canonicalClientKey(client);
 }

 const db=new DatabaseSync(dbPath);db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, version INTEGER NOT NULL, expires INTEGER NOT NULL, body TEXT NOT NULL); CREATE TABLE IF NOT EXISTS receipts(code TEXT NOT NULL, seat TEXT NOT NULL, id TEXT NOT NULL, fingerprint TEXT NOT NULL, result TEXT NOT NULL, PRIMARY KEY(code,seat,id), FOREIGN KEY(code) REFERENCES rooms(code) ON DELETE CASCADE); CREATE TABLE IF NOT EXISTS journal(code TEXT NOT NULL, seq INTEGER NOT NULL, entry TEXT NOT NULL, PRIMARY KEY(code,seq), FOREIGN KEY(code) REFERENCES rooms(code) ON DELETE CASCADE);');
 const clean=db.prepare('DELETE FROM rooms WHERE expires <= ? RETURNING code');const load=db.prepare('SELECT body FROM rooms WHERE code=? AND expires>?');const countAll=db.prepare('SELECT count(*) n FROM rooms');const countActive=db.prepare("SELECT count(*) n FROM rooms WHERE expires > ? AND json_extract(body,'$.status') IN ('lobby','playing')");const evictFinished=db.prepare("DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE json_extract(body,'$.status')='finished' ORDER BY expires ASC, code ASC LIMIT ?)");const insert=db.prepare('INSERT INTO rooms(code,version,expires,body) VALUES(?,?,?,?)');const update=db.prepare('UPDATE rooms SET version=?,expires=?,body=? WHERE code=? AND version=?');const getReceipt=db.prepare('SELECT fingerprint,result FROM receipts WHERE code=? AND seat=? AND id=?');const putReceipt=db.prepare('INSERT INTO receipts(code,seat,id,fingerprint,result) VALUES(?,?,?,?,?)');const putJournal=db.prepare('INSERT INTO journal(code,seq,entry) VALUES(?,?,?)');const commandCount=db.prepare("SELECT count(*) n FROM receipts WHERE code=? AND json_extract(result,'$.acceptedVersion')>? AND json_extract(result,'$.auxiliary') IS NULL");const auxiliaryCount=db.prepare("SELECT count(*) n FROM receipts WHERE code=? AND json_extract(result,'$.acceptedVersion')>? AND json_extract(result,'$.auxiliary')=?");
 const expiredClocks=db.prepare("SELECT body FROM rooms WHERE expires>? AND json_extract(body,'$.status')='playing' AND json_extract(body,'$.clock.active') IN ('w','b') AND json_extract(body,'$.clock.since') + CASE json_extract(body,'$.clock.active') WHEN 'w' THEN json_extract(body,'$.clock.remaining.w') ELSE json_extract(body,'$.clock.remaining.b') END <= ?");
 const journalRows=db.prepare('SELECT seq,entry FROM journal WHERE code=? AND seq>? ORDER BY seq DESC LIMIT 801');
 const storedExpiry=db.prepare('SELECT expires FROM rooms WHERE code=?');
 const resetJournal=db.prepare('DELETE FROM journal WHERE code=?');
 const resetReceipts=db.prepare('DELETE FROM receipts WHERE code=? AND NOT (seat=? AND id=?)');
 const byClaim=db.prepare("SELECT body FROM rooms WHERE expires > ? AND json_extract(body,'$.creationHash')=?");
 const expiry=room=>room.status==='lobby'?(bothSeats(room)?now()+TTL_LOBBY:(room.createdAt??now())+TTL_OPEN_LOBBY):room.status==='finished'?now()+TTL_FINISHED:now()+TTL_GAME;
 // Presence is transient and room-scoped: any authenticated seat keeps its lobby alive.
 // Hard TTLs remain authoritative and are never extended by polling.
 const lastPresence=new Map(),seatPresence=new Map(),startupTime=now();
 const ONLINE_MS=20_000,ABSENT_MS=60_000;
 // Presence is advisory, never a new command, a clock pause or an automatic defeat.
 // Key by stable seat identity so exchanging colours does not exchange activity.
 function markSeat(room,seat){
  markPresence(room);
  if(!room.hostSeat)return;
  if(!seatPresence.has(room.code)){
   for(const code of seatPresence.keys())if(!storedExpiry.get(code))seatPresence.delete(code);
   seatPresence.set(room.code,new Map());
  }
  seatPresence.get(room.code).set(seatIdentity(room,seat),now());
 }
 function withPresence(room,value){
  if(!room.hostSeat)return value; // legacy v1 envelope remains unchanged
  const t=now(),seen=seatPresence.get(room.code);
  const status=c=>{if(!room.seats[c])return 'waiting';const stamp=seen?.get(seatIdentity(room,c));const age=Math.max(0,t-(stamp??startupTime));return stamp!==undefined&&age<ONLINE_MS?'connected':age<ABSENT_MS?'reconnecting':'away';};
  return {...value,presence:{w:status('w'),b:status('b')},clock:clockView(room,gameNow())};
 }
 const removeIdle=db.prepare("DELETE FROM rooms WHERE code=? AND json_extract(body,'$.status')='lobby'");
 clean.all(startupTime);
 for(const {code} of db.prepare("SELECT code FROM rooms WHERE json_extract(body,'$.status')='lobby'").all())lastPresence.set(code,startupTime);
 function expireIdle(roomCode,t){
  const last=lastPresence.get(roomCode);
  if(last===undefined||t-last<TTL_EMPTY_LOBBY)return;
  removeIdle.run(roomCode);lastPresence.delete(roomCode);seatPresence.delete(roomCode);
 }
 function expireIdleLobbies(t){for(const roomCode of lastPresence.keys())expireIdle(roomCode,t);}
 function cleanup(t){
  const clockTime=gameNow();
  for(const {body} of expiredClocks.all(t,clockTime))expireClock(JSON.parse(body),clockTime);
  for(const {code} of clean.all(t)){lastPresence.delete(code);seatPresence.delete(code);}
  expireIdleLobbies(t);
 }
 function markPresence(room){if(room.status==='lobby')lastPresence.set(room.code,now());else lastPresence.delete(room.code);}
 const fetchRoom=roomCode=>{const t=now();expireIdle(roomCode,t);const row=load.get(roomCode,t);if(!row)fail(404,'ROOM_NOT_FOUND');return JSON.parse(row.body);};
 function authenticate(room,auth){const seat=seatFor(room,auth);markSeat(room,seat);return seat;}
 function persist(room,previous,receipt=null,journal=null,restart=null,preserveExpiry=false){db.exec('BEGIN IMMEDIATE');try{if(update.run(room.version,preserveExpiry?storedExpiry.get(room.code).expires:expiry(room),JSON.stringify(room),room.code,previous).changes!==1)fail(409,'STALE_STATE');if(restart){resetJournal.run(room.code);resetReceipts.run(room.code,restart.seat,restart.id);}if(receipt)putReceipt.run(room.code,receipt.seat,receipt.id,receipt.fingerprint,JSON.stringify(receipt.result));if(journal)putJournal.run(room.code,receipt.result.acceptedSeq,JSON.stringify(journal));db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}markPresence(room);}
 // Called only inside admission/request queue, sweeper, or synchronous startup.
 // A timeout is a single authoritative room transition, not a chess intent.
 function expireClock(room,t){
  if(room.status!=='playing'||!room.clock?.active)return;
  const {active,remaining}=clockView(room,t);
  if(remaining[active]>0)return;
  const previous=room.version;
  room.clock={remaining,active:null,since:null};room.result={type:'win',winner:otherSeat(active),reason:'Temps écoulé'};
  room.status='finished';room.drawOffer=null;room.version++;room.actionVersion=room.version;
  persist(room,previous);
 }
 cleanup(startupTime);
 let tail=Promise.resolve(),pending=0,spectatorPending=0,closed=false;
 function queue(fn,spectator=false){if(pending>=MAX_QUEUE||spectator&&spectatorPending>=4)fail(429,'BUSY');pending++;if(spectator)spectatorPending++;const job=tail.then(fn);tail=job.catch(()=>{}).finally(()=>{pending--;if(spectator)spectatorPending--;});return job;}
 // Local-only single-process prototype. Count only admitted requests toward the global quota; group IPv4-mapped and IPv6 /64 keys.
 const limits=new Map(),spectatorLimits=new Map();let rateMinute=-1,totalRequests=0,totalSpectatorRequests=0;
 function rate(key,spectator=false){
  const min=Math.floor(now()/60000);if(min!==rateMinute){rateMinute=min;totalRequests=0;totalSpectatorRequests=0;limits.clear();spectatorLimits.clear();}
  const table=spectator?spectatorLimits:limits,current=table.get(key)||0;
  if(current>=(spectator?maxSpectatorRequestsPerMinute:maxRequestsPerMinute)||!table.has(key)&&table.size>=MAX_RATE_KEYS||(spectator?totalSpectatorRequests>=maxGlobalSpectatorRequestsPerMinute:totalRequests>=maxGlobalRequestsPerMinute))fail(429,spectator?'SPECTATOR_RATE_LIMIT':'RATE_LIMIT');
  table.set(key,current+1);if(spectator)totalSpectatorRequests++;else totalRequests++;
 }
 const createLimits=new Map();
 function pruneCreateLimits(t){const cutoff=t-roomCreateWindowMs;for(const [k,stamps] of createLimits){const kept=stamps.filter(ts=>ts>cutoff);if(kept.length)createLimits.set(k,kept);else createLimits.delete(k);}}
 function assertCreateQuota(key,t){const cutoff=t-roomCreateWindowMs,prev=createLimits.get(key),kept=prev?prev.filter(ts=>ts>cutoff):[];if(kept.length)createLimits.set(key,kept);else createLimits.delete(key);if(kept.length>=createQuota)fail(429,'ROOM_CREATE_LIMIT');if(!createLimits.has(key)&&createLimits.size>=MAX_RATE_KEYS){pruneCreateLimits(t);if(createLimits.size>=MAX_RATE_KEYS)fail(429,'ROOM_CREATE_LIMIT');}return kept;}
 function recordCreate(key,kept,t){kept.push(t);createLimits.set(key,kept);}
 function ensureRoomStorage(){
  const total=countAll.get().n;
  if(total>=maxTotalRooms){
   evictFinished.run(total-maxTotalRooms+1);
   if(countAll.get().n>=maxTotalRooms)fail(429,'ROOM_CAPACITY');
  }
 }
 function createUnrankedDuel(client,format){
  const t=now();
  cleanup(t);
  if(countActive.get(t).n>=maxRooms)fail(429,'ROOM_CAPACITY');
  const kept=assertCreateQuota(client,t);
  ensureRoomStorage();
  for(let i=0;i<5;i++){
   const roomCode=code(),admissions=['w','b'].map(seat=>({roomCode,seat,seatToken:token()}));
   const seats=Object.fromEntries(admissions.map(({seat,seatToken})=>[seat,{tokenHash:sha(seatToken),frame:null,ready:false,identity:seat}]));
   const room={code:roomCode,version:0,status:'lobby',preset:'intro',clockPreset:format,unranked:true,
    hostSeat:'w',initialHostColor:'w',createdAt:t,seats,drawOffer:null,result:null,canonical:null,initialCanonical:null};
   try{insert.run(room.code,0,expiry(room),JSON.stringify(room));}
   catch(e){if(e.code==='ERR_SQLITE_ERROR'&&e.errcode===1555)continue;throw e;}
   recordCreate(client,kept,t);
   markPresence(room);
   return admissions;
  }
  fail(503,'ROOM_CODE_UNAVAILABLE');
 }
 async function processCommand(room,seat,b){validateCommand(b);const actedAt=gameNow();expireClock(room,actedAt);const actor=seatIdentity(room,seat),fp=sha(canonicalJson(b));const receipt=getReceipt.get(room.code,actor,b.actionId);if(receipt){if(receipt.fingerprint!==fp)fail(409,'ACTION_ID_CONFLICT');return {...withPresence(room,view(room,seat)),...JSON.parse(receipt.result),duplicate:true};}
  // Read-only consent and a non-terminal draw negotiation do not change
  // legality, turn, round or the clock. An intent aligned with the latest
  // actual chess state may cross only those intervening control versions.
  const auxiliaryStale=b.type==='SUBMIT_ACTION'&&room.status==='playing'&&b.expectedVersion>=(room.actionVersion??room.version)&&b.expectedVersion<=room.version;
  if(b.expectedVersion!==room.version&&!auxiliaryStale)fail(409,'STALE_STATE');
  // An explicit cadence is an acknowledgement, including "unlimited". Legacy
  // clients may omit it only when no timed action/readiness is being asserted.
  const requiresClock=clockPreset(room)!=='unlimited'&&(b.type==='SUBMIT_ACTION'||b.type==='SET_READY'&&b.ready);
  if((requiresClock||Object.hasOwn(b,'clockPreset'))&&b.clockPreset!==clockPreset(room))fail(409,'CLOCK_CONFIRM_REQUIRED');
  const used=commandCount.get(room.code,room.roundStartVersion||0).n;
  if(b.type==='SET_SPECTATOR'){if(b.accept&&auxiliaryCount.get(room.code,room.roundStartVersion||0,'spectator').n>=16)fail(429,'SPECTATOR_LIMIT');}else if(b.type==='SET_REMATCH'?b.accept===true&&used>=maxCommands+16:used>=maxCommands&&b.type!=='RESIGN'&&!(b.type==='RESPOND_DRAW'&&b.accept===true))fail(429,'ROOM_COMMAND_LIMIT');const previous=room.version;let entry=null,restart=null;
  if(b.type==='SET_SPECTATOR'){
   if(!room.hostSeat)fail(409,'SPECTATOR_UNAVAILABLE');
   room.spectator??={w:false,b:false,nonce:null};
   if(room.spectator[actor]===b.accept)fail(409,'SPECTATOR_UNCHANGED');
   room.spectator[actor]=b.accept;
   room.spectator.nonce=bothSeats(room)&&room.spectator.w&&room.spectator.b?token():null;
  }
  else if(room.unranked&&['SET_CLOCK','SET_CONFIG','SET_SIDE'].includes(b.type))fail(403,'QUEUE_SETTINGS_LOCKED');
  else if(b.type==='SET_CLOCK'){if(room.status!=='lobby'||!room.hostSeat)fail(409,'NOT_LOBBY');if(seat!==hostSeat(room))fail(403,'HOST_ONLY');if(!Object.hasOwn(CLOCK_PRESETS,b.preset))fail(422,'CLOCK_PRESET_UNAVAILABLE');if(clockPreset(room)===b.preset)fail(409,'CLOCK_UNCHANGED');room.clockPreset=b.preset;for(const c of ['w','b'])if(room.seats[c])room.seats[c].ready=false;}
  else if(b.type==='SET_CONFIG'){if(room.status!=='lobby')fail(409,'NOT_LOBBY');if(seat!==hostSeat(room))fail(403,'HOST_ONLY');if(!Object.hasOwn(PRESETS,b.preset))fail(422,'PRESET_UNAVAILABLE');room.preset=b.preset;for(const c of ['w','b'])if(room.seats[c]){room.seats[c].ready=false;if(!allowed(room.preset,room.seats[c].frame,room.koumeiAllowed))room.seats[c].frame=null;}}
  else if(b.type==='SET_SIDE'){
   if(room.status!=='lobby'||!room.hostSeat)fail(409,'NOT_LOBBY');
   if(seat!==hostSeat(room))fail(403,'HOST_ONLY');
   if(b.color===seat)fail(409,'SIDE_UNCHANGED');
   [room.seats.w,room.seats.b]=[room.seats.b,room.seats.w];
   room.hostSeat=b.color;seat=b.color;
   for(const c of ['w','b'])if(room.seats[c])room.seats[c].ready=false;
  }
  else if(b.type==='SELECT_FRAME'){if(room.status!=='lobby')fail(409,'NOT_LOBBY');if(typeof b.frame!=='string'||!allowed(room.preset,b.frame,room.koumeiAllowed))fail(422,'FRAME_UNAVAILABLE');room.seats[seat].frame=b.frame;room.seats[seat].ready=false;}
  else if(b.type==='SET_READY'){if(room.status!=='lobby')fail(409,'NOT_LOBBY');if(typeof b.ready!=='boolean'||b.ready&&!room.seats[seat].frame)fail(422,'FRAME_REQUIRED');room.seats[seat].ready=b.ready;if(room.seats.w?.ready&&room.seats.b?.ready){const {w, b:op}=room.seats;const g=newPrivateGame(w.frame,op.frame);room.canonical=encodeCanonical(g);room.initialCanonical=room.canonical;room.status='playing';startClock(room,gameNow(),g.chess.turn());}}
  else if(b.type==='SET_REMATCH'){
   if(room.status!=='finished'||!room.seats.w||!room.seats.b)fail(409,'NOT_FINISHED');
   room.rematch??={w:null,b:null};
   if(!!room.rematch[seat]===b.accept)fail(409,'REMATCH_UNCHANGED');
   const op=seat==='w'?'b':'w';
   room.rematch[seat]=b.accept?b.actionId:null;
   // Same anonymous seats; keep roomVersion monotone. Only the two latest consent receipts survive rollover.
   if(room.rematch.w&&room.rematch.b){
    const t=now();expireIdleLobbies(t);
    if(countActive.get(t).n>=maxRooms)fail(429,'ROOM_CAPACITY');
    if(!['w','b'].every(c=>allowed(room.preset,room.seats[c].frame,room.koumeiAllowed)))fail(422,'FRAME_UNAVAILABLE');
    restart={seat:seatIdentity(room,op),id:room.rematch[op]};
    room.round=(room.round||1)+1;room.roundStartVersion=previous+1;
    if(room.hostSeat){
     room.canonical=null;room.initialCanonical=null;room.status='lobby';room.clock=null;
     for(const c of ['w','b'])room.seats[c].ready=false;
    }else{
     const g=newPrivateGame(room.seats.w.frame,room.seats.b.frame);
     room.canonical=encodeCanonical(g);room.initialCanonical=room.canonical;room.status='playing';startClock(room,gameNow(),g.chess.turn());
    }
    room.result=null;room.drawOffer=null;room.lastEvent=null;room.rematch=null;room.spectator=null;
   }
  }
  else {if(room.status!=='playing')fail(409,'NOT_PLAYING');const g=decodePrivateNetwork(room.canonical);
   if(b.type==='SUBMIT_ACTION'){if(!Number.isSafeInteger(b.expectedSeq)||b.expectedSeq!==seq(g))fail(409,'STALE_SEQUENCE');if(g.chess.turn()!==seat)fail(403,'NOT_YOUR_TURN');if(seq(g)>=MAX_SEQ)fail(409,'MATCH_LIMIT');const result=await applyIntent(g,{seat,actionId:b.actionId,expectedSeq:b.expectedSeq,intent:b.intent});if(!result.ok)fail(422,result.code||'ILLEGAL_ACTION');room.canonical=encodeCanonical(result.state);entry=result.entry;room.lastEvent={seq:entry.seq,seat:entry.seat,intent:entry.intent,visible:entry.visible,changes:entry.changes};room.drawOffer=null;const finished=result.entry.outcome;if(finished||seq(result.state)>=MAX_SEQ){room.result=finished||{type:'draw',reason:'Limite technique du prototype'};room.status='finished';}transitionClock(room,actedAt,result.state.chess.turn(),gameNow(),room.status==='finished');}
   else if(b.type==='RESIGN'){room.result={type:'win',winner:seat==='w'?'b':'w',reason:'Abandon'};room.status='finished';room.drawOffer=null;}
   else if(b.type==='OFFER_DRAW'){if(room.drawOffer)fail(409,'DRAW_PENDING');room.drawOffer=seat;}
   else if(b.type==='RESPOND_DRAW'){if(!room.drawOffer||room.drawOffer===seat)fail(403,'NO_OPPONENT_OFFER');if(typeof b.accept!=='boolean')fail(400,'BAD_DRAW_RESPONSE');room.drawOffer=null;if(b.accept){room.status='finished';room.result={type:'draw',reason:'Accord'};}}
  }
  if(!restart&&b.type!=='SET_SPECTATOR'&&used+1>=maxCommands&&room.status==='playing'){
   room.status='finished';room.drawOffer=null;room.result={type:'draw',reason:'Limite technique des commandes'};
  }
  if(room.status==='finished')stopClock(room,actedAt);
  room.version++;
  const controlOnly=room.status==='playing'&&(b.type==='SET_SPECTATOR'||b.type==='OFFER_DRAW'||b.type==='RESPOND_DRAW'&&!b.accept);
  room.actionVersion=controlOnly?(room.actionVersion??previous):room.version;
  const result=view(room,seat),ack={acceptedSeq:result.seq,acceptedVersion:room.version,acceptedRound:result.round,...(b.type==='SET_SPECTATOR'?{auxiliary:'spectator'}:{})};persist(room,previous,{seat:actor,id:b.actionId,fingerprint:fp,result:ack},entry,restart,b.type==='SET_SPECTATOR'||b.type==='SET_REMATCH'&&!restart);return {...withPresence(room,result),...ack};
 }
 const historyReadCache=new Map();
 function cacheHistory(key,value){historyReadCache.delete(key);historyReadCache.set(key,value);if(historyReadCache.size>24)historyReadCache.delete(historyReadCache.keys().next().value);return value;}
 const viewCache=new Map(),viewKey=(room,seat)=>room.code+':'+room.createdAt+':'+seat;const cachedView=(room,seat)=>{const key=viewKey(room,seat),cached=viewCache.get(key);if(cached?.version===room.version)return cached.value;const value=view(room,seat);viewCache.set(key,{version:room.version,value});if(viewCache.size>MAX_ROOMS*3)viewCache.delete(viewCache.keys().next().value);return value;};
 const metadata=Object.fromEntries(Object.entries(FRAMES).map(([id,f])=>[id,{name:f.name,role:f.role,color:f.color,sigil:f.sigil,desc:id==='koumei'?f.desc+" En duel privé, les dés sont engagés par l'arbitre ; leur résultat est affiché après validation du pouvoir.":f.desc,...(id==='koumei'?{newRoomAvailable:enableKoumei}:{}),tier:classifyFrame(id),spells:f.spells.map(sp=>({id:sp.id,name:sp.name,en:sp.en,desc:sp.desc,uses:sp.uses,unlock:sp.unlock||0,cd:sp.cd||0}))}]));
 const vfxStaticRoutes=Object.fromEntries(['ultimate-vfx-cursor.mjs','ultimate-vfx-duel.mjs','ultimate-vfx-motion.mjs','tornado-motion.mjs'].map(name=>['/'+name,['../public/echiquier/'+name,'text/javascript; charset=utf-8']]));
 const staticRoutes={...vfxStaticRoutes,[privateArtCatalogPath]: ['../public/echiquier/art-catalog.mjs','text/javascript; charset=utf-8'],'/': ['ui/private.html','text/html; charset=utf-8'],'/private.css':['ui/private.css','text/css; charset=utf-8'],'/private-client.mjs':['ui/private-client.mjs','text/javascript; charset=utf-8']};
 const server=createServer(async(req,res)=>{res.setHeader('referrer-policy','no-referrer');res.setHeader('x-frame-options','DENY');res.setHeader('permissions-policy','camera=(), microphone=(), geolocation=()');try{const port=server.address().port,hosts=['127.0.0.1:'+port,'localhost:'+port];const client=clientBoundary(req,hosts);const url=new URL(req.url,'http://localhost');rate(client,req.method==='GET'&&/^\/rooms\/[A-F0-9]{16}\/spectate$/.test(url.pathname));
 if(handleUnranked&&url.pathname.startsWith('/lab/unranked/')){await handleUnranked(req,res);return;}
 if(handleUnranked&&url.pathname==='/'&&req.url!=='/'&&!/^\/\?room=[A-F0-9]{16}$/.test(req.url))fail(400,'UNEXPECTED_QUERY');
 if(url.pathname===privateArtCatalogPath&&req.url!==url.pathname||Object.hasOwn(vfxStaticRoutes,url.pathname)&&req.url!==url.pathname&&req.url!=='/tornado-motion.mjs?v=26.0')fail(400,'UNEXPECTED_QUERY');if(req.method==='GET'&&Object.hasOwn(staticRoutes,url.pathname)){const [name,mime]=staticRoutes[url.pathname];let data=await readFile(new URL(name,import.meta.url));if(handleUnranked&&url.pathname==='/')data=data.toString('utf8').replace('<body>','<body data-unranked-lab>');res.writeHead(200,{'content-type':mime,'cache-control':'no-store','content-security-policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",'x-content-type-options':'nosniff'});res.end(data);return;}if(req.method==='GET'&&isPrivateArtPath(url.pathname)){if(req.url!==url.pathname)fail(400,'UNEXPECTED_QUERY');try{const data=await readFile(new URL('../public/echiquier'+url.pathname,import.meta.url));res.writeHead(200,{'content-type':'image/webp','cache-control':'public, max-age=3600','x-content-type-options':'nosniff'});res.end(data);return;}catch{fail(404,'ASSET_NOT_FOUND');}}if(req.method==='GET'&&url.pathname==='/roster'){reply(res,200,metadata);return;}
 if(url.search)fail(400,'UNEXPECTED_QUERY');if(req.method==='POST'&&url.pathname==='/rooms'){
  if(handleUnranked)fail(404,'NOT_FOUND');
  const body=await readBody(req);assertVersion(body);
  const modern=Object.hasOwn(body,'hostColor'),color=modern?body.hostColor:'w';
  if(!['w','b'].includes(color))fail(400,'BAD_CREATE');
  const claim=readClaim(body,['version','preset',...(modern?['hostColor']:[])],'BAD_CREATE');
  if(typeof body.preset!=='string'||!Object.hasOwn(PRESETS,body.preset))fail(422,'PRESET_UNAVAILABLE');
  const result=await queue(()=>{
   const t=now();
   cleanup(t);
   if(claim){
    const row=byClaim.get(t,sha(claim));
    if(row){
     const existing=JSON.parse(row.body);
     if(existing.initialPreset!==body.preset||(existing.initialHostColor??'w')!==color||!!existing.hostSeat!==modern)fail(409,'CLAIM_CONFLICT');
     const seat=hostSeat(existing),result=admission(existing,seat,claim);markSeat(existing,seat);expireClock(existing,gameNow());result.state=view(existing,seat);return {...result,state:withPresence(existing,result.state)};
    }
   }
   if(countActive.get(t).n>=maxRooms)fail(429,'ROOM_CAPACITY');
   const keptCreates=assertCreateQuota(client,t);
   ensureRoomStorage();
   for(let i=0;i<5;i++){
    const roomCode=code(),secret=seatSecret(claim,roomCode,color);
    const room={code:roomCode,version:0,status:'lobby',preset:body.preset,createdAt:t,seats:{w:null,b:null,[color]:{tokenHash:sha(secret),frame:null,ready:false,...(modern?{identity:color}:{})}},drawOffer:null,result:null,canonical:null,initialCanonical:null};
    if(modern){room.hostSeat=color;room.initialHostColor=color;}
    if(enableKoumei)room.koumeiAllowed=true;
    if(claim){room.creationHash=sha(claim);room.initialPreset=body.preset;}
    try{insert.run(room.code,0,expiry(room),JSON.stringify(room));}
    catch(e){if(String(e.message).includes('UNIQUE'))continue;throw e;}
    recordCreate(client,keptCreates,t);markSeat(room,color);
    return {roomCode,seat:color,seatToken:secret,state:withPresence(room,view(room,color))};
   }
   fail(503,'ROOM_CODE_UNAVAILABLE');
  });
  reply(res,201,result);return;
 }
 const historyMatch=/^\/rooms\/([A-F0-9]{16})\/history\/([1-9][0-9]{0,8})\/(list|[1-9][0-9]?|[1-7][0-9]{2}|800)$/.exec(url.pathname);
 if(historyMatch){
  if(req.method!=='GET')fail(405,'METHOD_NOT_ALLOWED');
  const [,roomCode,roundText,cursor]=historyMatch;
  const result=await queue(()=>{
   const room=fetchRoom(roomCode);const seat=seatFor(room,req.headers.authorization);
   const round=room.round||1;if(round!==Number(roundText))fail(409,'HISTORY_ROUND_CHANGED');
   if(room.status==='lobby'||!room.canonical)fail(409,'HISTORY_NOT_STARTED');
   const cacheKey=room.code+':'+room.createdAt+':'+round+':'+(cursor==='list'?'list:'+room.version:cursor),memo=historyReadCache.get(cacheKey);
   if(memo)return cacheHistory(cacheKey,memo);
   const cached=viewCache.get(viewKey(room,seat));
   const game=cached?.version===room.version?cached.value.game:projectPublic(decodePrivateNetwork(room.canonical)),total=game.seq;
   const from=cursor==='list'?0:Number(cursor);
   if(from>total)fail(404,'HISTORY_NOT_FOUND');
   const list=cursor==='list',after=list?0:from-1;
   const rows=journalRows.all(roomCode,after);
   if(total>MAX_SEQ||rows.length!==total-after||rows.some((r,i)=>r.seq!==total-i))fail(409,'HISTORY_UNAVAILABLE');
   const entries=rows.map(r=>JSON.parse(r.entry)),header={version:VERSION,roomCode,round};
   if(list)return cacheHistory(cacheKey,{...header,seq:total,entries:entries.map(journalSummary)});
   const event=entries.pop(); // selected action; reverse only subsequent actions
   return cacheHistory(cacheKey,{...header,seq:from,...historicalBoard(game,entries),moves:historicalMoves(event)});
  });
  reply(res,200,result);return;
 }
 const spectatorMatch=/^\/rooms\/([A-F0-9]{16})\/spectate$/.exec(url.pathname);
 if(spectatorMatch){
  if(req.method!=='GET')fail(405,'METHOD_NOT_ALLOWED');
  const result=await queue(()=>{
   const room=fetchRoom(spectatorMatch[1]);assertSpectator(room,req.headers.authorization);expireClock(room,gameNow());
   // Deliberate allowlist: no player credentials, private intents, audience
   // control, presence or canonical randomness. Never refresh the room's TTL.
   const v=cachedView(room,null);
   const game=v.game?{version:v.game.version,engineVersion:v.game.engineVersion,seq:v.game.seq,ply:v.game.ply,toMove:v.game.toMove,fen:v.game.fen,board:v.game.board,terrain:v.game.terrain,offboard:v.game.offboard,players:v.game.players,last:v.game.last,log:v.game.log}:null;
   return {version:VERSION,roomCode:v.roomCode,roomVersion:v.roomVersion,round:v.round,status:v.status,turn:v.turn,check:v.check,result:v.result,seats:v.seats,game,clockPreset:clockPreset(room),clock:clockView(room,gameNow())};
  },true);
  reply(res,200,result);return;
 }
 const match=/^\/rooms\/([A-F0-9]{16})(?:\/(join|commands))?$/.exec(url.pathname);if(!match)fail(404,'NOT_FOUND');const [,roomCode,op]=match;
 if(req.method==='POST'&&op==='join'){
  const body=await readBody(req);assertVersion(body);
  const claim=readClaim(body,['version'],'BAD_JOIN');
  const result=await queue(()=>{
   const room=fetchRoom(roomCode);
   if(room.unranked)fail(409,'ROOM_FULL');
   const guest=guestSeat(room),identity=otherSeat(room.initialHostColor??'w');
   if(claim&&room.seats[guest]){const result=admission(room,guest,claim);markSeat(room,guest);expireClock(room,gameNow());result.state=view(room,guest);return {...result,state:withPresence(room,result.state)};}
   if(room.status!=='lobby'||room.seats[guest])fail(409,'ROOM_FULL');
   const secret=seatSecret(claim,roomCode,identity),previous=room.version;
   room.version++;room.seats[guest]={tokenHash:sha(secret),frame:null,ready:false,...(room.hostSeat?{identity}:{})};
   persist(room,previous);
   markSeat(room,guest);return {roomCode,seat:guest,seatToken:secret,state:withPresence(room,view(room,guest))};
  });
  reply(res,201,result);return;
 }
 if(req.method==='GET'&&!op){const result=await queue(()=>{const room=fetchRoom(roomCode),seat=authenticate(room,req.headers.authorization);expireClock(room,gameNow());return withPresence(room,cachedView(room,seat));});reply(res,200,result);return;}
 if(req.method==='POST'&&op==='commands'){const body=await readBody(req);const result=await queue(()=>{const room=fetchRoom(roomCode);return processCommand(room,authenticate(room,req.headers.authorization),body);});reply(res,200,result);return;}fail(405,'METHOD_NOT_ALLOWED');
 }catch(e){if(res.headersSent){res.end();return;}if(e instanceof Fault){if(e.code==='SPECTATOR_RATE_LIMIT')res.setHeader('retry-after',String(Math.max(1,Math.ceil((60000-now()%60000)/1000))));reply(res,e.status,{error:e.code});}else{console.error('Private rooms internal error:',e.name,e.code||'');reply(res,500,{error:'INTERNAL_ERROR'});}}});
 server.maxConnections=80;server.requestTimeout=10_000;server.headersTimeout=5_000;server.keepAliveTimeout=3000;server.maxHeadersCount=40;
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve)});const sweeper=setInterval(()=>{if(!closed)try{queue(()=>cleanup(now())).catch(()=>{});}catch{}},5_000);sweeper.unref();return {url:'http://127.0.0.1:'+server.address().port,close:async()=>{if(closed)return;closed=true;clearInterval(sweeper);await new Promise(r=>{server.close(r);server.closeAllConnections();});await tail;db.close();}};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const app=await startPrivateServer({dbPath:process.env.PRIVATE_DB||'private-rooms.sqlite',port:Number(process.env.PRIVATE_PORT||8789),publicOrigin:process.env.PRIVATE_PUBLIC_ORIGIN||'',proxyToken:process.env.PRIVATE_PROXY_TOKEN||'',enableKoumei:process.env.PRIVATE_ENABLE_KOUMEI==='1',maxRooms:Number(process.env.PRIVATE_MAX_ROOMS||(process.env.PRIVATE_PUBLIC_ORIGIN?8:MAX_ROOMS))});console.log('Private duel prototype (loopback only): '+app.url);for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close().then(()=>process.exit(0)));}
