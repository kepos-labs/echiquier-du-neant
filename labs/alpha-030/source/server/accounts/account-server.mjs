// Separate loopback account service: never shares the private Conclave DB or server.
import {createServer} from 'node:http';
import {isIP} from 'node:net';
import {timingSafeEqual} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import {createProgressionService} from './progression.mjs';
import {createAuthService,AuthError} from './auth.mjs';
import {openDeletionJournal,writeAccountBackup} from './deletion-journal.mjs';
const root=fileURLToPath(new URL('../../public/echiquier/',import.meta.url));
const API='/echiquier/api/';
const TOKEN=/^[A-Za-z0-9_-]{43}$/;
const only=(req,name)=>{const v=req.headersDistinct[name];return v?.length===1?v[0]:null;};
function clientKey(ip){
 if(typeof ip!=='string')return null;
 const kind=isIP(ip);if(kind===4)return ip;if(kind!==6||ip.includes('%'))return null;
 let s=ip.toLowerCase();if(s.includes('.')){const i=s.lastIndexOf(':'),o=s.slice(i+1).split('.').map(Number);s=s.slice(0,i+1)+((o[0]<<8)|o[1]).toString(16)+':'+((o[2]<<8)|o[3]).toString(16);}
 const halves=s.split('::'),head=halves[0]?halves[0].split(':'):[],tail=halves.length===2&&halves[1]?halves[1].split(':'):[],g=[...head,...Array(Math.max(0,8-head.length-tail.length)).fill('0'),...tail].map(x=>parseInt(x,16));
 if(g.slice(0,5).every(x=>x===0)&&g[5]===0xffff)return [g[6]>>8,g[6]&255,g[7]>>8,g[7]&255].join('.');
 return g.slice(0,4).map(n=>n.toString(16).padStart(4,'0')).join(':')+'/64';
}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.txt':'text/plain; charset=utf-8','.woff2':'font/woff2'};
function json(res,status,data){if(res.headersSent){res.end();return;}const body=JSON.stringify(data);res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','content-length':Buffer.byteLength(body)});res.end(body);}
export async function startAccountServer({dbPath,origin,port=0,allowInsecureLoopback=false,serveGame=false,proxyToken,fourPreviewUrl,authOptions={},progressionOptions={},maxConnections=128,deletionJournalPath,restoreBackup=false}={}){
 if(typeof dbPath!=='string'||!dbPath||(!allowInsecureLoopback&&dbPath===':memory:'))throw Error('Persistent account database required');
 if(!Number.isInteger(port)||port<0||port>65535)throw Error('Invalid port');
 if(!Number.isInteger(maxConnections)||maxConnections<1||maxConnections>1024)throw Error('Invalid connection limit');
 if(serveGame&&!allowInsecureLoopback)throw Error('Static game serving is a development-only option');
 if(fourPreviewUrl!==undefined){let u;try{u=new URL(fourPreviewUrl);}catch{throw Error('Invalid four-player preview URL');}if(!serveGame||!allowInsecureLoopback||u.protocol!=='http:'||u.hostname!=='127.0.0.1'||!u.port||u.pathname!=='/echiquier/four/'||u.search||u.hash||u.username||u.password||u.href!==fourPreviewUrl)throw Error('Invalid four-player preview URL');}
 if(origin){const u=new URL(origin);if(u.origin!==origin||u.username||u.password||!(allowInsecureLoopback?u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname):u.protocol==='https:'))throw Error('Exact HTTPS origin required');}
 else if(!allowInsecureLoopback)throw Error('Exact HTTPS origin required');
 if(!allowInsecureLoopback&&(typeof proxyToken!=='string'||!TOKEN.test(proxyToken)))throw Error('Proxy token required');
 const journal=openDeletionJournal(deletionJournalPath??(dbPath===':memory:'&&allowInsecureLoopback?':memory:':undefined),{accountPath:dbPath,allowMemory:dbPath===':memory:'&&allowInsecureLoopback});
 let db;try{db=new DatabaseSync(dbPath);}catch(e){journal.close();throw e;}let auth,progression,closing=false,deletionPending=false,pruneTimer;
 const ensureAvailable=()=>{if(deletionPending||closing)throw new AuthError(503,'ACCOUNT_SERVICE_UNAVAILABLE');};
 try{db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');if(dbPath!==':memory:')db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');}catch(e){db.close();journal.close();throw e;}
 const server=createServer({requestTimeout:20_000,headersTimeout:10_000,keepAliveTimeout:5_000,connectionsCheckingInterval:1_000,maxHeaderSize:16_384},async(req,res)=>{
  try{
   if(closing||!auth||deletionPending)return json(res,503,{error:'NOT_READY'});
   if(req.rawHeaders.length>128){res.setHeader('connection','close');return json(res,431,{error:'HEADER_LIMIT'});}
   if(!req.url?.startsWith('/')||req.url.startsWith('//')||req.url.includes('\\'))return json(res,400,{error:'BAD_PATH'});
   const u=new URL(req.url,'http://127.0.0.1');
   if(u.pathname===API||u.pathname.startsWith(API)){
    if(!allowInsecureLoopback){const token=only(req,'x-account-proxy-token'),ip=clientKey(only(req,'x-account-client-ip'));
     if(req.socket.remoteAddress!=='127.0.0.1'||only(req,'host')!=='127.0.0.1:'+server.address().port||!token||!TOKEN.test(token)||!timingSafeEqual(Buffer.from(token),Buffer.from(proxyToken))||!ip)return json(res,403,{error:'PROXY_REQUIRED'});
     req.verifiedAccountClient=ip;
    }
    if(u.pathname===API+'export'){
     if(req.method!=='GET'||u.search)return json(res,405,{error:'METHOD_NOT_ALLOWED'});
     try{const session=auth.requireSession(req,{expectedAccount:true}),account=auth.exportIdentity(req);const {profile,match}=await progression.exportProfile(account.accountId);const current=auth.requireSession(req,{expectedAccount:true});if(current.sessionId!==session.sessionId)return json(res,401,{error:'AUTH_REQUIRED'});return json(res,200,{account,profile,match});}
     catch(e){return json(res,Number.isInteger(e?.status)&&e.status>=400&&e.status<=599?e.status:500,{error:typeof e?.code==='string'&&/^[A-Z_]{1,64}$/.test(e.code)?e.code:'INTERNAL_ERROR'});}
    }
    if(await auth.handle(req,res,u))return;
    if(await progression.handle(req,res,u,auth))return;
    return json(res,404,{error:'NOT_FOUND'});
   }
   if(u.pathname==='/health'&&req.method==='GET')return json(res,200,{ok:true});
   if(!serveGame||!['GET','HEAD'].includes(req.method)||!u.pathname.startsWith('/echiquier/'))return json(res,404,{error:'NOT_FOUND'});
   const rel=decodeURIComponent(u.pathname.slice('/echiquier/'.length));let file=path.resolve(root,rel);const relative=path.relative(root,file);
   if(relative.startsWith('..')||path.isAbsolute(relative)||relative.split(path.sep).some(p=>p.startsWith('.')))return json(res,404,{error:'NOT_FOUND'});
   if((await stat(file)).isDirectory())file=path.join(file,'index.html');const mime=types[path.extname(file)];if(!mime)return json(res,404,{error:'NOT_FOUND'});
   let data=await readFile(file);if(fourPreviewUrl&&path.relative(root,file)==='index.html')data=Buffer.from(data.toString('utf8').replace('id="openFourConclave" class="journey-option" href="./four/"','id="openFourConclave" class="journey-option" href="'+fourPreviewUrl+'"'));res.writeHead(200,{'content-type':mime,'cache-control':'no-store','x-content-type-options':'nosniff','content-length':data.length});res.end(req.method==='HEAD'?undefined:data);
  }catch(e){if(e?.code==='ENOENT'||e instanceof URIError)return json(res,404,{error:'NOT_FOUND'});return json(res,500,{error:'INTERNAL_ERROR'});}
 });
 server.maxConnections=maxConnections;server.maxHeadersCount=0;server.setTimeout(20_000,socket=>socket.destroy());
 try{
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.removeListener('error',reject);resolve();});});
  const localUrl='http://localhost:'+server.address().port;
  const readyAuth=createAuthService({admissions:allowInsecureLoopback,...authOptions,db,origin:origin||localUrl,allowInsecureLoopback,...(!allowInsecureLoopback?{clientKey:req=>req.verifiedAccountClient}:{}),ensureAvailable,recordDeletion(accountId){deletionPending=true;journal.record(accountId);},deletionCommitted(){deletionPending=false;}});progression=createProgressionService(db,progressionOptions);
  journal.reconcile(db,{restore:restoreBackup});auth=readyAuth;
  pruneTimer=setInterval(()=>{if(!deletionPending&&!closing)try{journal.prune();}catch{deletionPending=true;}},60*60*1000);pruneTimer.unref();
  return {url:localUrl,origin:origin||localUrl,async backup(target){ensureAvailable();await writeAccountBackup(db,target,journal,ensureAvailable);},async close(){if(closing)return;closing=true;clearInterval(pruneTimer);await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));db.close();journal.close();}};
 }catch(e){clearInterval(pruneTimer);if(server.listening)await new Promise(r=>server.close(r));db.close();journal.close();throw e;}
}
// Production CLI must match the dedicated Worker/VPC target; programmatic test servers can bind an ephemeral port.
export function accountServicePort(dev,configured){
 const port=configured===undefined||configured===''?8792:Number(configured);
 if(!Number.isInteger(port)||port<0||port>65535||!dev&&port!==8792)throw Error('Account service requires loopback port 8792 outside local development');
 return port;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 process.umask(0o077);const dev=process.env.ACCOUNT_LOCAL_DEV==='1';const app=await startAccountServer({dbPath:process.env.ACCOUNT_DB,deletionJournalPath:process.env.ACCOUNT_DELETION_JOURNAL,restoreBackup:process.env.ACCOUNT_RESTORE_BACKUP==='1',origin:process.env.ACCOUNT_ORIGIN,port:accountServicePort(dev,process.env.ACCOUNT_PORT),allowInsecureLoopback:dev,serveGame:dev,proxyToken:process.env.ACCOUNT_PROXY_TOKEN,fourPreviewUrl:process.env.FOUR_PREVIEW_URL,authOptions:{admissions:dev||process.env.ACCOUNT_ADMISSIONS==='1'}});console.log('Account service ready on loopback');
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close();process.exit(0);});
}
