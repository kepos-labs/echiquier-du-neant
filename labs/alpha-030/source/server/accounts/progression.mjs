import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {Worker} from 'node:worker_threads';
import {FRAMES,newGame,classifyFrame,outcome} from '../../public/echiquier/engine.mjs?v=22.0';
import {cpuAcceptsDraw} from '../../public/echiquier/match-end.mjs';
import {freshProfile,purchase,beginMatch,renewContracts,CONTRACTS} from '../../public/echiquier/progression.mjs';
import {encodeCanonical,decodeCanonical,privateIntents,projectPublic} from '../../public/echiquier/match-codec.mjs';

const INACTIVE_MS=7*86400000;
const error=(status,code)=>Object.assign(new Error(code),{status,code});
const fail=(status,code)=>{throw error(status,code);};
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys.slice().sort().join(',');
const uuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const canonicalJSON=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonicalJSON).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonicalJSON(x[k])).join(',')+'}';
const fingerprint=(type,body)=>createHash('sha256').update(type+':'+canonicalJSON(body)).digest('hex');
const isFrame=x=>typeof x==='string'&&Object.hasOwn(FRAMES,x);
const short=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const matchAction=x=>uuid(x.matchId)&&Number.isSafeInteger(x.expectedSeq)&&x.expectedSeq>=0;
const intentValid=i=>i?.kind==='move'?exact(i,['kind','from','to',...(Object.hasOwn(i,'promotion')?['promotion']:[])])&&typeof i.from==='string'&&typeof i.to==='string'&&/^[a-h][1-8]$/.test(i.from)&&/^[a-h][1-8]$/.test(i.to)&&(!Object.hasOwn(i,'promotion')||['q','r','b','n','p'].includes(i.promotion)):i?.kind==='spell'&&exact(i,['kind','spellId','from','to'])&&[i.spellId,i.from,i.to].every(short);
const schema={
 purchase:[['actionId','frame','stage'],x=>isFrame(x.frame)&&Number.isInteger(x.stage)&&x.stage>=1&&x.stage<=3],
 renew:[['actionId'],()=>true],
 start:[['actionId','frame','opponent'],x=>isFrame(x.frame)&&isFrame(x.opponent)],
 submit:[['actionId','matchId','expectedSeq','intent'],x=>matchAction(x)&&intentValid(x.intent)],
 abandon:[['actionId','matchId','expectedSeq'],matchAction],
 offerDraw:[['actionId','matchId','expectedSeq'],matchAction],
};
function validate(type,input){const [keys,valid]=schema[type];if(!exact(input,keys)||!uuid(input.actionId)||!valid(input))fail(400,'BAD_ACTION');}
function readBody(req){
 if(!/^application\/json(?:\s*;|$)/i.test(String(req.headers['content-type']||'')))fail(415,'JSON_REQUIRED');
 if(Number(req.headers['content-length']||0)>4096)fail(413,'BODY_TOO_LARGE');
 return new Promise((resolve,reject)=>{
  let bytes=0,parts=[];
  req.on('data',chunk=>{bytes+=chunk.length;if(bytes>4096){parts=[];reject(error(413,'BODY_TOO_LARGE'));}else parts.push(chunk);});
  req.on('aborted',()=>reject(error(400,'BAD_BODY')));
  req.on('error',()=>reject(error(400,'BAD_BODY')));
  req.on('end',()=>{if(bytes>4096)return;try{resolve(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts))));}catch{reject(error(400,'BAD_JSON'));}});
 });
}
function send(res,status,value){const data=JSON.stringify(value);res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','content-length':Buffer.byteLength(data)});res.end(data);}
function utcDay(t){return new Date(t).toISOString().slice(0,10);}
const core=p=>{const {ledger,purchases,...rest}=p;return rest;};
function reward(profile,row,g,issue,day){
 const abandoned=issue==='abandon';
 const breakdown={base:abandoned?0:{win:120,draw:85,loss:65}[issue],affinity:!abandoned&&row.kit<3?20:0,firstWin:0,contracts:0};
 if(issue==='win'&&profile.firstWinDay!==day){profile.firstWinDay=day;breakdown.firstWin=40;}
 if(!abandoned){
  const increments={finished:1,powers:g.log.filter(e=>e.color==='w'&&e.type==='spell'&&!e.bonus).length,directWin:issue==='win'&&classifyFrame(row.frame)===2?1:0};
  for(const c of CONTRACTS){const p=profile.contracts[c.id];if(p.claimed)continue;p.progress=Math.min(c.goal,p.progress+increments[c.id]);if(p.progress===c.goal){p.claimed=true;breakdown.contracts+=100;}}
 }
 const total=Object.values(breakdown).reduce((a,b)=>a+b,0);
 profile.balance+=total;
 return {id:row.matchId,frame:row.frame,result:issue,day,total,breakdown,rounds:Math.min(g.turns.w,g.turns.b)};
}
function compute(canonical,intent,expectedSeq,timeout){
 return new Promise((resolve,reject)=>{
  const w=new Worker(new URL('./progression-worker.mjs',import.meta.url),{workerData:{canonical,intent,expectedSeq},execArgv:[],resourceLimits:{maxOldGenerationSizeMb:96}});
  let ended=false;
  const finish=(err,value)=>{if(ended)return;ended=true;clearTimeout(timer);void w.terminate();err?reject(err):resolve(value);};
  const timer=setTimeout(()=>finish(error(503,'CPU_TIMEOUT')),timeout);
  w.once('message',v=>finish(v?.ok?null:error(v?.code==='ILLEGAL_ACTION'?422:503,v?.code==='ILLEGAL_ACTION'?'ILLEGAL_ACTION':'CPU_ERROR'),v));
  w.once('error',()=>finish(error(503,'CPU_ERROR')));
  w.once('exit',()=>finish(error(503,'CPU_ERROR')));
 });
}
// The DB is owned by the account server; all synchronous mutations are atomic.
export function createProgressionService(db,{now=Date.now,maxActive=32,maxConcurrent=2,maxStartsPerDay=40,maxReceipts=20000,cpuTimeoutMs=10000,maxRequestsPerMinute=90,maxGlobalRequestsPerMinute=600,prefix='/echiquier/api/progression'}={}){
 if(![maxActive,maxConcurrent,maxStartsPerDay,maxReceipts,cpuTimeoutMs,maxRequestsPerMinute,maxGlobalRequestsPerMinute].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Invalid progression limits');
 db.exec(`PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS prog_profiles(accountId TEXT PRIMARY KEY REFERENCES auth_accounts(accountId) ON DELETE CASCADE,revision INTEGER NOT NULL,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS prog_matches(accountId TEXT PRIMARY KEY REFERENCES auth_accounts(accountId) ON DELETE CASCADE,matchId TEXT NOT NULL UNIQUE,status TEXT NOT NULL,frame TEXT NOT NULL,opponent TEXT NOT NULL,kit INTEGER NOT NULL,seq INTEGER NOT NULL,canonical TEXT NOT NULL,result TEXT,reward TEXT,updated INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS prog_active_updated ON prog_matches(updated) WHERE status='playing';
 CREATE TABLE IF NOT EXISTS prog_receipts(accountId TEXT NOT NULL REFERENCES auth_accounts(accountId) ON DELETE CASCADE,actionId TEXT NOT NULL,fingerprint TEXT NOT NULL,PRIMARY KEY(accountId,actionId));
 CREATE TABLE IF NOT EXISTS prog_ledger(accountId TEXT NOT NULL REFERENCES auth_accounts(accountId) ON DELETE CASCADE,matchId TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(accountId,matchId));
 CREATE TABLE IF NOT EXISTS prog_purchases(accountId TEXT NOT NULL REFERENCES auth_accounts(accountId) ON DELETE CASCADE,frame TEXT NOT NULL,stage INTEGER NOT NULL,body TEXT NOT NULL,PRIMARY KEY(accountId,frame,stage));
 CREATE TABLE IF NOT EXISTS prog_starts(accountId TEXT NOT NULL REFERENCES auth_accounts(accountId) ON DELETE CASCADE,day TEXT NOT NULL,amount INTEGER NOT NULL,PRIMARY KEY(accountId,day));`);
 const st=sql=>db.prepare(sql);
 const account=st('SELECT 1 FROM auth_accounts WHERE accountId=?');
 const profileRead=st('SELECT revision,body FROM prog_profiles WHERE accountId=?');
 const profileInit=st('INSERT OR IGNORE INTO prog_profiles VALUES(?,0,?)');
 const profileWrite=st('UPDATE prog_profiles SET revision=revision+1,body=? WHERE accountId=?');
 const matchRead=st('SELECT * FROM prog_matches WHERE accountId=?');
 const expiredResult=JSON.stringify({type:'cancelled',reason:'Expiration aprÃ¨s 7 jours sans coup'});
 const expireDue=st("UPDATE prog_matches SET status='expired',result=?,reward=NULL WHERE status='playing' AND updated<=?");
 const activeCount=st("SELECT count(*) n FROM prog_matches WHERE status='playing'");
 const startRead=st('SELECT amount FROM prog_starts WHERE accountId=? AND day=?');
 const startWrite=st('INSERT INTO prog_starts VALUES(?,?,1) ON CONFLICT(accountId,day) DO UPDATE SET amount=amount+1');
 const startPrune=st('DELETE FROM prog_starts WHERE accountId=? AND day<?');
 const putMatch=st('INSERT OR REPLACE INTO prog_matches VALUES(?,?,?,?,?,?,?,?,?,?,?)');
 const updateMatch=st('UPDATE prog_matches SET status=?,seq=?,canonical=?,result=?,reward=?,updated=? WHERE accountId=? AND matchId=? AND seq=? AND status=\'playing\'');
 const ledgerRead=st('SELECT body FROM prog_ledger WHERE accountId=? ORDER BY rowid');
 const ledgerPut=st('INSERT INTO prog_ledger VALUES(?,?,?)');
 const purchasesRead=st('SELECT body FROM prog_purchases WHERE accountId=? ORDER BY rowid');
 const purchasesPut=st('INSERT INTO prog_purchases VALUES(?,?,?,?)');
 const receiptRead=st('SELECT fingerprint FROM prog_receipts WHERE accountId=? AND actionId=?');
 const receiptPut=st('INSERT INTO prog_receipts VALUES(?,?,?)');
 const receiptCount=st('SELECT count(*) n FROM prog_receipts WHERE accountId=?');
 function ensure(a){if(typeof a!=='string'||!account.get(a))fail(401,'UNAUTHENTICATED');profileInit.run(a,JSON.stringify(core(freshProfile())));}
 function load(a){const p=profileRead.get(a);return {...JSON.parse(p.body),revision:p.revision,ledger:ledgerRead.all(a).map(x=>JSON.parse(x.body)),purchases:purchasesRead.all(a).map(x=>JSON.parse(x.body))};}
 function save(a,p){const {revision,...clean}=p;profileWrite.run(JSON.stringify(core(clean)),a);}
 function view(row){if(!row)return null;const g=decodeCanonical(row.canonical);return {id:row.matchId,status:row.status,frame:row.frame,opponent:row.opponent,kit:row.kit,seq:row.seq,turn:g.chess.turn(),result:row.result?JSON.parse(row.result):null,game:projectPublic(g),legal:row.status==='playing'&&g.chess.turn()==='w'?privateIntents(g):[],reward:row.reward?JSON.parse(row.reward):null};}
 function snapshot(a,duplicate=false){return {profile:load(a),match:view(matchRead.get(a)),...(duplicate?{duplicate:true}:{})};}
 function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}}
 // Expiration commits independently of a later refused command, including after process restart.
 function expire(a){transaction(()=>{ensure(a);expireDue.run(expiredResult,now()-INACTIVE_MS);});}
 function prior(a,b,fp){const r=receiptRead.get(a,b.actionId);if(r&&r.fingerprint!==fp)fail(409,'ACTION_ID_CONFLICT');return !!r;}
 function budget(a){if(receiptCount.get(a).n>=maxReceipts)fail(429,'ACTION_QUOTA');}
 function checkMatch(a,b){const row=matchRead.get(a);if(!row||row.matchId!==b.matchId)fail(404,'MATCH_NOT_FOUND');if(row.status!=='playing'||row.seq!==b.expectedSeq)fail(409,'STALE_MATCH');return row;}
 function settle(a,row,g,status,result){
  let entry=null;
  if(status!=='playing'){
   const p=load(a),issue=status==='abandoned'?'abandon':result.type==='draw'?'draw':result.winner==='w'?'win':'loss';
   entry=reward(p,row,g,issue,utcDay(now()));ledgerPut.run(a,row.matchId,JSON.stringify(entry));save(a,p);
  }
  if(updateMatch.run(status,g.log.length,encodeCanonical(g),result?JSON.stringify(result):null,entry?JSON.stringify(entry):null,Math.max(now(),row.updated),a,row.matchId,row.seq).changes!==1)fail(409,'STALE_MATCH');
 }
 function mutate(a,type,b,fn){validate(type,b);const fp=fingerprint(type,b);expire(a);return transaction(()=>{ensure(a);if(prior(a,b,fp))return snapshot(a,true);if(type!=='abandon'&&type!=='offerDraw')budget(a);fn();receiptPut.run(a,b.actionId,fp);return snapshot(a);});}
 const inflight=new Map();
 let workers=0,rateMinute=-1,globalRequests=0;
 const rateCounts=new Map();
 function rate(a){const minute=Math.floor(now()/60000);if(minute!==rateMinute){rateMinute=minute;globalRequests=0;rateCounts.clear();}const count=rateCounts.get(a)||0;if(count>=maxRequestsPerMinute||globalRequests>=maxGlobalRequestsPerMinute)fail(429,'RATE_LIMIT');rateCounts.set(a,count+1);globalRequests++;}
 const service={
  async handle(req,res,url,auth){
   if(url.pathname!==prefix&&!url.pathname.startsWith(prefix+'/'))return false;
   try{
    if(url.search)fail(400,'UNEXPECTED_QUERY');
    const operation=url.pathname===prefix?'getProfile':url.pathname.slice(prefix.length+1),isRead=operation==='getProfile'&&url.pathname===prefix;
    if(!isRead&&!Object.hasOwn(schema,operation))fail(404,'NOT_FOUND');
    if(req.method!==(isRead?'GET':'POST'))fail(405,'METHOD_NOT_ALLOWED');
    const {accountId,sessionId}=auth.requireSession(req,{mutation:!isRead,expectedAccount:true});
    const authorize=()=>{const current=auth.requireSession(req,{mutation:!isRead,expectedAccount:true});if(current.accountId!==accountId||current.sessionId!==sessionId)fail(401,'AUTH_REQUIRED');};
    rate(accountId);
    const input=isRead?undefined:await readBody(req);
    authorize();
    const result=await service[operation](accountId,input,authorize);
    authorize();
    send(res,200,{...result,accountId});
   }catch(e){if(!res.headersSent)send(res,Number.isInteger(e?.status)&&e.status>=400&&e.status<=599?e.status:500,{error:typeof e?.code==='string'&&/^[A-Z_]{1,64}$/.test(e.code)?e.code:'INTERNAL_ERROR'});else res.end();}
   return true;
  },
  async getProfile(a){expire(a);return transaction(()=>{ensure(a);return snapshot(a);});},
  async getMatch(a){return service.getProfile(a);},
  async exportProfile(a){rate(a);return service.getProfile(a);},
  async purchase(a,b){return mutate(a,'purchase',b,()=>{const p=load(a);let next;try{next=purchase(p,b.frame,b.stage,utcDay(now()));}catch{fail(422,'PURCHASE_REFUSED');}purchasesPut.run(a,b.frame,b.stage,JSON.stringify(next.purchases.at(-1)));save(a,next);});},
  async renew(a,b){return mutate(a,'renew',b,()=>{const p=load(a),next=renewContracts(p,utcDay(now()));if(next!==p)save(a,next);});},
  async start(a,b){return mutate(a,'start',b,()=>{
   const p=load(a),existing=matchRead.get(a),t=now(),day=utcDay(t);
   if(existing?.status==='playing')fail(409,'MATCH_ACTIVE');
   if(activeCount.get().n>=maxActive)fail(429,'ACTIVE_MATCH_LIMIT');
   if((startRead.get(a,day)?.amount??0)>=maxStartsPerDay)fail(429,'DAILY_START_LIMIT');
   const matchId=randomUUID();let match;try{match=beginMatch(p,b.frame,{id:matchId,opponent:b.opponent});}catch{fail(422,'KIT_UNAVAILABLE');}
   const g=newGame(b.frame,b.opponent,undefined,{seed:randomBytes(4).readUInt32LE(0),kitLevels:{w:match.kit,b:match.kit}});
   putMatch.run(a,matchId,'playing',b.frame,b.opponent,match.kit,0,encodeCanonical(g),null,null,t);
   startPrune.run(a,day);startWrite.run(a,day);
  });},
  async abandon(a,b){return mutate(a,'abandon',b,()=>{const row=checkMatch(a,b);settle(a,row,decodeCanonical(row.canonical),'abandoned',{type:'win',winner:'b',reason:'Abandon'});});},
  async offerDraw(a,b){return mutate(a,'offerDraw',b,()=>{const row=checkMatch(a,b),g=decodeCanonical(row.canonical);if(g.chess.turn()!=='w'||outcome(g)||!cpuAcceptsDraw(g))fail(409,'DRAW_REFUSED');if(updateMatch.run('draw_agreed',row.seq,row.canonical,JSON.stringify({type:'draw',reason:'Accord mutuel'}),null,Math.max(now(),row.updated),a,row.matchId,row.seq).changes!==1)fail(409,'STALE_MATCH');});},
  async submit(a,b,authorize=()=>{}){
   authorize();
   validate('submit',b);const fp=fingerprint('submit',b);expire(a);
   const prep=transaction(()=>{ensure(a);if(prior(a,b,fp))return {duplicate:snapshot(a,true)};budget(a);return {row:checkMatch(a,b)};});
   if(prep.duplicate)return prep.duplicate;
   const pending=inflight.get(a);
   if(pending){if(pending.fp!==fp)fail(409,'ACTION_PENDING');const result=await pending.promise;authorize();return {...result,duplicate:true};}
   if(workers>=maxConcurrent)fail(429,'CPU_BUSY');
   const row=prep.row;
   workers++;
   const promise=(async()=>{
    try{
     const computed=await compute(row.canonical,b.intent,b.expectedSeq,cpuTimeoutMs);authorize();expire(a);
     return transaction(()=>{
      ensure(a);if(prior(a,b,fp))return snapshot(a,true);
      budget(a);const current=checkMatch(a,b);const g=decodeCanonical(computed.canonical),result=outcome(g);
      // Worker-only limit yields no reward: never turn a technical failure into a win.
      if(g.log.length>800)fail(409,'MATCH_LIMIT');
      settle(a,current,g,result?'finished':'playing',result);
      receiptPut.run(a,b.actionId,fp);return snapshot(a);
     });
    }finally{workers--;inflight.delete(a);}
   })();
   inflight.set(a,{fp,promise});return promise;
  },
 };
 return service;
}
