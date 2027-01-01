import {randomBytes} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createUnrankedQueue} from './unranked-queue.mjs';

const prefix='/lab/unranked/';
const assets=new Map([
 [prefix,['index.html','text/html; charset=utf-8']],
 [prefix+'ui.mjs',['ui.mjs','text/javascript; charset=utf-8']],
 [prefix+'ui.css',['ui.css','text/css; charset=utf-8']]
]);
const assetRoot=new URL('./ui/unranked/',import.meta.url);
const fault=(status,code)=>Object.assign(Error(code),{status,code});

function send(res,status,value){
 res.writeHead(status,{'content-type':'application/json; charset=utf-8'});
 res.end(JSON.stringify(value));
}

async function body(req){
 if(!/^application\/json(?:\s*;.*)?$/i.test(req.headers['content-type']||''))throw fault(415,'JSON_REQUIRED');
 const chunks=[];
 let size=0;
 for await(const chunk of req){
  size+=chunk.length;
  if(size>1024)throw fault(413,'BODY_TOO_LARGE');
  chunks.push(chunk);
 }
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
 catch{throw fault(400,'BAD_JSON');}
}

export function createUnrankedLabHandler({queueOptions={},openDuel,run}){
 // The handoff expires before the arbiter reclaims a lobby with no connections.
 const {maxSessions=256,readyTtl=25_000}=queueOptions;
 if(!Number.isSafeInteger(maxSessions)||maxSessions<1||maxSessions>256||readyTtl>25_000)throw Error('Invalid lab queue limits');
 const queue=createUnrankedQueue({...queueOptions,maxSessions,readyTtl,openDuel});
 const tokens=new Set();

 return async function handleUnranked(req,res){
  res.setHeader('cache-control','no-store');
  res.setHeader('x-content-type-options','nosniff');
  res.setHeader('content-security-policy',"default-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  try{
   const url=new URL(req.url,'http://127.0.0.1');
   if(req.url!==url.pathname)throw fault(400,'EXACT_PATH_REQUIRED');
   if(assets.has(url.pathname)){
    if(req.method!=='GET')throw fault(405,'METHOD_NOT_ALLOWED');
    const [file,mime]=assets.get(url.pathname),data=await readFile(new URL(file,assetRoot));
    res.writeHead(200,{'content-type':mime});
    res.end(data);
    return;
   }

   const op=url.pathname.slice(prefix.length);
   if(op==='session'){
    if(req.method!=='POST')throw fault(405,'METHOD_NOT_ALLOWED');
    const value=await body(req);
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length)throw fault(400,'BAD_REQUEST');
    if(tokens.size>=maxSessions)throw fault(429,'SESSION_CAPACITY');
    const token=randomBytes(32).toString('base64url');
    tokens.add(token);
    return send(res,201,{token});
   }

   if(!['queue','join','cancel','confirm'].includes(op))throw fault(404,'NOT_FOUND');
   if(req.method!==(op==='queue'?'GET':'POST'))throw fault(405,'METHOD_NOT_ALLOWED');
   const token=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization||'')?.[1];
   if(!tokens.has(token))throw fault(401,'BAD_SESSION');
   const payload=op==='queue'?null:await body(req);
   const state=await run(()=>op==='queue'?queue.get(token):queue[op](token,payload));
   return send(res,200,state);
  }catch(error){
   if(['ROOM_CAPACITY','ROOM_CREATE_LIMIT','ROOM_CODE_UNAVAILABLE','BUSY'].includes(error.code)){
    return send(res,503,{error:'DUEL_UNAVAILABLE'});
   }
   const code=typeof error.code==='string'&&/^[A-Z_]{1,64}$/.test(error.code)?error.code:'INTERNAL_ERROR';
   const status=error.status??(['BAD_REQUEST','BAD_JSON'].includes(code)?400:
    ['SESSION_CAPACITY','ACTION_QUOTA'].includes(code)?429:
    ['ACTIVE_TICKET','ACTION_ID_CONFLICT','NO_TICKET','STALE_TICKET','MATCH_READY','STALE_RESERVATION','NOT_RESERVED','ALREADY_CONFIRMED'].includes(code)?409:500);
   return send(res,status,{error:status===500?'INTERNAL_ERROR':code});
  }
 };
}
