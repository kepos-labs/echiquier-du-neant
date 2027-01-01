import {isPrivateArtPath,privateArtCatalogPath} from '../public/echiquier/art-catalog.mjs';
import {createServer, request as upstreamRequest} from 'node:http';
import {isIP} from 'node:net';
import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const COOKIE='__Host-void_duel_test', TOKEN=/^[A-Za-z0-9_-]{43}$/, ROOM=/^[A-F0-9]{16}$/;
const sha=s=>createHash('sha256').update(s).digest();
const common={'cache-control':'no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff','x-frame-options':'DENY','cross-origin-resource-policy':'same-origin','strict-transport-security':'max-age=86400'};
const csp="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
function send(res,status,text,headers={}){res.writeHead(status,{...common,'content-type':'text/plain; charset=utf-8',...headers});res.end(text);}
const gateCSS=':root{color-scheme:dark;font:16px/1.5 system-ui,sans-serif;background:#161813;color:#eeeee3}*{box-sizing:border-box}main{max-width:38rem;margin:10vh auto;padding:1.5rem;background:#22251c;border:1px solid #525649;border-radius:.6rem}h1{font-size:clamp(1.7rem,5vw,2.4rem);line-height:1.1;margin:.3rem 0 1rem}p{color:#b5b7a8}small,label{display:block;color:#e3c181}input,button{display:block;width:100%;margin:.6rem 0;padding:.8rem;font:inherit;border:1px solid #666d59;border-radius:.4rem}input{background:#181b15;color:#eeeee3}button{background:#e3c181;color:#242217;font-weight:700;cursor:pointer}input:focus-visible,button:focus-visible{outline:3px solid #fbe0a4;outline-offset:3px}';
const gateJS="const p=new URLSearchParams(location.hash.slice(1));const s=p.get('access'),form=document.querySelector('form'),button=document.getElementById('enter'),message=document.getElementById('gateMessage');if(s&&/^[A-Za-z0-9_-]{43}$/.test(s)){document.getElementById('access-code').value=s;history.replaceState(null,'',location.pathname+location.search);button.focus();}form.addEventListener('submit',async e=>{e.preventDefault();button.disabled=true;message.textContent='Connexion en cours…';try{const data=new URLSearchParams(new FormData(form));const r=await fetch('/__access',{method:'POST',body:data,credentials:'same-origin',redirect:'manual',cache:'no-store'});if(r.type==='opaqueredirect'||r.status===303){const room=data.get('room');location.replace(room&&/^[A-F0-9]{16}$/.test(room)?'/?room='+room:'/');return;}message.textContent=r.status===429?'Trop de tentatives. Réessaie dans un instant.':'Invitation invalide, déjà utilisée ou expirée.';}catch{message.textContent='Connexion indisponible. Réessaie.';}finally{button.disabled=false;}});";
const html=(room='',failed=false)=>'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invitation privée · Échiquier du Néant</title><link rel="stylesheet" href="/__access.css"><script defer src="/__access.js"></script></head><body><main><small>TAU // LE RELAIS · RECETTE TEMPORAIRE</small><h1>Invitation privée</h1><p>Accès réservé à deux joueurs pour cette session de test. Aucun compte n’est nécessaire.</p>'+(failed?'<p role="alert">Invitation invalide, déjà utilisée ou expirée.</p>':'')+'<form method="post" action="/__access"><label for="access-code">Code d’invitation</label><input id="access-code" name="code" type="password" maxlength="43" required autocomplete="off" spellcheck="false">'+(room?'<input type="hidden" name="room" value="'+room+'">':'')+'<button type="submit" id="enter">Entrer dans le laboratoire</button></form><p id="gateMessage" role="status" aria-live="polite"></p><p>Le code ouvre une seule session de navigateur. Ne le partage pas à d’autres joueurs.</p></main></body></html>';
const cookieValue=header=>{if(typeof header!=='string')return null;const matches=header.split(';').map(s=>s.trim()).filter(s=>s.startsWith(COOKIE+'='));return matches.length===1&&TOKEN.test(matches[0].slice(COOKIE.length+1))?matches[0].slice(COOKIE.length+1):null;};

async function body(req,limit){
 const n=req.headers['content-length'];
 if(n!==undefined&&(!/^\d+$/.test(n)||Number(n)>limit))throw Object.assign(Error('body limit'),{status:413});
 let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>limit)throw Object.assign(Error('body limit'),{status:413});chunks.push(chunk);}return Buffer.concat(chunks);
}
function exactOrigin(value){const u=new URL(value);if(u.protocol!=='https:'||u.origin!==value||u.username||u.password)throw Error('Exact HTTPS public origin required');return u;}
function loopback(value){const u=new URL(value);if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||!u.port||u.pathname!=='/'||u.search||u.hash||u.username||u.password)throw Error('Loopback upstream required');return u;}
const roomPath=/^\/rooms(?:\/[A-F0-9]{16}(?:\/(?:join|commands))?)?$/;
const roomHistoryPath=/^\/rooms\/[A-F0-9]{16}\/history\/[1-9][0-9]{0,8}\/(?:list|[1-9][0-9]?|[1-7][0-9]{2}|800)$/;
const vfxStatic=new Set(['/ultimate-vfx-cursor.mjs','/ultimate-vfx-duel.mjs','/ultimate-vfx-motion.mjs','/tornado-motion.mjs']);
function permitted(path,method){return method==='GET'&&(vfxStatic.has(path)||path==='/'||path==='/private.css'||path==='/private-client.mjs'||path==='/roster'||path===privateArtCatalogPath||isPrivateArtPath(path)||/^\/rooms\/[A-F0-9]{16}$/.test(path)||roomHistoryPath.test(path))||method==='POST'&&roomPath.test(path)&&path!=='/rooms/';}

export async function startPrivateGate({publicOrigin,upstream,proxyToken,invites,deadline,admitUntil,port=0,clock=Date.now}){
 const publicURL=exactOrigin(publicOrigin),target=loopback(upstream);
 if(typeof proxyToken!=='string'||!TOKEN.test(proxyToken)||!Array.isArray(invites)||invites.length!==2||new Set(invites).size!==2||!invites.every(x=>typeof x==='string'&&TOKEN.test(x)))throw Error('Two unique 256-bit invitations and a proxy token required');
 if(!Number.isSafeInteger(deadline)||!Number.isSafeInteger(admitUntil)||deadline<=clock()||admitUntil<=clock()||admitUntil>deadline||deadline-clock()>3*60*60_000+1000)throw Error('Invalid bounded test window');
 const allowed=invites.map(x=>({digest:sha(x),used:false})),sessions=new Set();let minute=-1;const rates=new Map();
 function rate(ip){const m=Math.floor(clock()/60_000);if(m!==minute){minute=m;rates.clear();}const count=rates.get(ip)||0;if(count>=10||!rates.has(ip)&&rates.size>=512)return false;rates.set(ip,count+1);return true;}
 function admitted(req){const value=cookieValue(req.headers.cookie);return value&&sessions.has(sha(value).toString('hex'));}
 const server=createServer(async(req,res)=>{
  try{
   if(clock()>=deadline)return send(res,410,'Recette terminée.');
   const ip=req.headers['cf-connecting-ip'];
   if(req.socket.remoteAddress!=='127.0.0.1'||req.headers.host!==publicURL.host||req.headers['x-forwarded-proto']!=='https'||typeof ip!=='string'||!isIP(ip))return send(res,403,'Passerelle indisponible.');
   if((req.headers.origin&&req.headers.origin!==publicOrigin)||(req.method!=='GET'&&req.method!=='HEAD'&&req.headers.origin!==publicOrigin))return send(res,403,'Origine refusée.');
   let url;try{url=new URL(req.url,publicOrigin);}catch{return send(res,400,'Requête invalide.');}
   if(url.origin!==publicOrigin)return send(res,400,'Requête invalide.');
   const path=url.pathname,room=url.searchParams.get('room');
   if(req.method==='GET'&&path==='/__access.css')return send(res,200,gateCSS,{'content-type':'text/css; charset=utf-8'});
   if(req.method==='GET'&&path==='/__access.js')return send(res,200,gateJS,{'content-type':'application/javascript; charset=utf-8'});
   if(req.method==='POST'&&path==='/__access'){
    if(clock()>=admitUntil)return send(res,403,'Admissions fermées.');
    if(admitted(req))return send(res,303,'',{'location':'/'});
    if(!rate(ip))return send(res,429,'Trop de tentatives.');
    if((req.headers['content-type']||'').split(';',1)[0].trim().toLowerCase()!=='application/x-www-form-urlencoded')return send(res,415,'Format invalide.');
    const form=new URLSearchParams((await body(req,1024)).toString('utf8')),code=form.get('code'),requestedRoom=form.get('room');
    if(clock()>=admitUntil||clock()>=deadline)return send(res,403,'Admissions fermées.');
    if(form.getAll('code').length!==1||!code||!TOKEN.test(code))return send(res,403,html('',true),{'content-type':'text/html; charset=utf-8','content-security-policy':csp});
    const digest=sha(code),match=allowed.find(x=>!x.used&&timingSafeEqual(x.digest,digest));
    if(!match||sessions.size>=2)return send(res,403,html('',true),{'content-type':'text/html; charset=utf-8','content-security-policy':csp});
    const session=randomBytes(32).toString('base64url');match.used=true;sessions.add(sha(session).toString('hex'));
    return send(res,303,'',{'location':requestedRoom&&ROOM.test(requestedRoom)?'/?room='+requestedRoom:'/','set-cookie':COOKIE+'='+session+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+Math.max(1,Math.floor((deadline-clock())/1000))});
   }
   if(!admitted(req)){
    if(req.method==='GET'&&path==='/')return send(res,200,html(room&&ROOM.test(room)?room:''),{'content-type':'text/html; charset=utf-8','content-security-policy':csp});
    return send(res,401,'Invitation privée requise.');
   }
   if((isPrivateArtPath(path)||path===privateArtCatalogPath)&&req.url!==path)return send(res,400,'Requête invalide.');
   if(!permitted(path,req.method))return send(res,404,'Introuvable.');
   if(vfxStatic.has(path)&&req.url!==path&&req.url!=='/tornado-motion.mjs?v=26.0'||url.search&&path!=='/'&&!(path==='/tornado-motion.mjs'&&url.search==='?v=26.0'))return send(res,400,'Requête invalide.');
   const payload=req.method==='POST'?await body(req,4096):null;
   const headers={host:target.host,'x-private-proxy-token':proxyToken,'x-private-client-ip':ip};
   for(const name of ['origin','content-type','authorization'])if(typeof req.headers[name]==='string')headers[name]=req.headers[name];
   if(payload)headers['content-length']=payload.length;
   const proxy=upstreamRequest({hostname:target.hostname,port:target.port,path:path+url.search,method:req.method,headers,timeout:10_000},reply=>{
    const out={...common};
    for(const name of ['content-type','content-length','content-security-policy','permissions-policy','x-private-arbiter'])if(reply.headers[name]!==undefined)out[name]=reply.headers[name];
    res.writeHead(reply.statusCode,out);reply.pipe(res);
   });
   proxy.on('timeout',()=>proxy.destroy());proxy.on('error',()=>{if(!res.headersSent)send(res,502,'Arbitre temporairement indisponible.');else res.end();});
   res.on('close',()=>proxy.destroy());proxy.end(payload||undefined);
  }catch(e){if(!res.headersSent&&!res.destroyed)send(res,e.status===413?413:400,'Requête refusée.');else if(!res.destroyed)res.end();}
 });
 server.maxConnections=32;server.requestTimeout=10_000;server.headersTimeout=5_000;server.keepAliveTimeout=3000;server.maxHeadersCount=40;
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok)});
 let closed=false;
 return {url:'http://127.0.0.1:'+server.address().port,close:async()=>{if(closed)return;closed=true;await new Promise(r=>{server.close(r);server.closeAllConnections();});}};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const gate=await startPrivateGate({publicOrigin:process.env.PRIVATE_PUBLIC_ORIGIN,upstream:'http://127.0.0.1:'+Number(process.env.PRIVATE_PORT||18792),proxyToken:process.env.PRIVATE_PROXY_TOKEN,invites:[process.env.PRIVATE_INVITE_A,process.env.PRIVATE_INVITE_B],deadline:Number(process.env.PRIVATE_GATE_DEADLINE),admitUntil:Number(process.env.PRIVATE_GATE_ADMIT_UNTIL),port:Number(process.env.PRIVATE_GATE_PORT||18793)});
 console.log('Private invitation gate listening on loopback only.');
 const finish=()=>gate.close().then(()=>process.exit(0));for(const s of ['SIGINT','SIGTERM'])process.on(s,finish);
 setTimeout(finish,Math.max(1,Number(process.env.PRIVATE_GATE_DEADLINE)-Date.now())).unref();
}
