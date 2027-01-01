import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
import {randomBytes} from 'node:crypto';
import {newGame,playMove,normalMoves} from '../public/echiquier/engine.mjs';
import {projectPublic,privateIntents} from '../public/echiquier/match-codec.mjs';
import {freshProfile,purchase,priceFor} from '../public/echiquier/progression.mjs';
let holdProfile=null,profileReadWaiting=false,admissionError=null,sessionLimited=false,account=null,restricted=false,g=null,status='playing',result=null,matchId='server-match-1',failProfile=false,ambiguous=true,oldCommand=null,recoveryCode=randomBytes(32).toString('base64url'),credential=null;
const serverProfile={...freshProfile(),revision:0},calls=[];
const json64=()=>randomBytes(32).toString('base64url');
function snap(){return {accountId:account?.accountId,profile:serverProfile,match:g?{id:matchId,status,frame:g.frames.w,opponent:g.frames.b,kit:1,seq:g.log.length,turn:g.chess.turn(),result,game:projectPublic(g),legal:status==='playing'?privateIntents(g):[],reward:null}:null};}
const reply=(res,body,status=200)=>{res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(body));};
const server=createServer(async(req,res)=>{try{
 let u=new URL(req.url,'http://127.0.0.1');
 if(u.pathname.startsWith('/echiquier/api/')){
  const chunks=[];for await(const chunk of req)chunks.push(chunk);const body=chunks.length?JSON.parse(Buffer.concat(chunks).toString()):null;
  const route=u.pathname.slice('/echiquier/api/'.length);calls.push({route,body});
  if(req.method==='POST')assert.equal(req.headers['x-echiquier-csrf'],'1');
  if(route.startsWith('progression')||route==='auth/logout'||route==='auth/passkeys'){if(req.headers['x-echiquier-account']!==account?.accountId)return reply(res,{error:'ACCOUNT_CHANGED'},409);}
  if(route==='auth/session')return sessionLimited?reply(res,{error:'AUTH_READ_RATE_LIMIT'},429):reply(res,{account, recoveryRequired:restricted});
  if(route==='auth/register/options'&&admissionError)return reply(res,{error:admissionError},admissionError==='ADMISSIONS_PAUSED'?503:429);
  if(route==='auth/register/options'||route==='auth/passkey/options'){
   const pseudo=body.pseudo||account.pseudo;return reply(res,{challengeId:'register-'+calls.length,options:{challenge:json64(),rp:{name:'Échiquier QA',id:'localhost'},user:{id:Buffer.from('qa-account').toString('base64url'),name:pseudo,displayName:pseudo},pubKeyCredParams:[{type:'public-key',alg:-7}],timeout:10000,attestation:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}}});
  }
  if(route==='auth/register/verify'||route==='auth/passkey/verify'){
   assert.ok(body.response?.rawId&&body.response.response.attestationObject&&body.challengeId);credential=body.response.id;
   const wasRestricted=restricted;account={accountId:'private-id',pseudo:'Tenno_1'};restricted=false;
   return reply(res,{account,recoveryRequired:false,...(route.includes('register')||wasRestricted?{recoveryCode}:{})});
  }
  if(route==='auth/login/options')return reply(res,{challengeId:'login',options:{challenge:json64(),rpId:'localhost',allowCredentials:[],userVerification:'required'}});
  if(route==='auth/login/verify'){assert.equal(body.response.id,credential);assert.ok(body.response.response.signature);account={accountId:'private-id',pseudo:'Tenno_1'};return reply(res,{account,recoveryRequired:false});}
  if(route==='auth/recover'){assert.equal(body.code,recoveryCode);account={accountId:'private-id',pseudo:'Tenno_1'};restricted=true;return reply(res,{account,recoveryRequired:true});}
  if(route==='auth/logout'||route==='auth/logout-all'){account=null;restricted=false;return reply(res,{ok:true});}
  if(!account||restricted)return reply(res,{error:'UNAUTHENTICATED'},401);
  if(route==='progression'){if(holdProfile){profileReadWaiting=true;await holdProfile;}if(failProfile)return reply(res,{error:'UNAVAILABLE'},503);return reply(res,snap());}
  if(route==='progression/purchase'){assert.equal(body.frame,'frost');assert.equal(body.stage,1);assert.match(body.actionId,/^[a-f0-9-]{36}$/);Object.assign(serverProfile,purchase(serverProfile,body.frame,body.stage,'2026-12-29'),{revision:serverProfile.revision+1});return reply(res,snap());}
  if(route==='progression/start'){assert.equal(g?.log.length??0,0);g=newGame(body.frame,body.opponent,undefined,{seed:123,kitLevels:{w:1,b:1}});status='playing';return reply(res,snap());}
  if(route==='progression/submit'){
   if(oldCommand&&body.actionId===oldCommand.actionId){assert.deepEqual(body,oldCommand);return reply(res,snap());}
   assert.equal(body.expectedSeq,g.log.length);assert.equal(body.matchId,matchId);assert.ok(privateIntents(g).some(i=>JSON.stringify(i)===JSON.stringify(body.intent)));
   assert.ok(playMove(g,body.intent.from,body.intent.to,body.intent.promotion));const black=normalMoves(g).find(a=>a.from==='e7'&&a.to==='e5')??normalMoves(g)[0];assert.ok(playMove(g,black.from,black.to,black.promotion));oldCommand=body;
   if(ambiguous){ambiguous=false;return reply(res,{error:'UNAVAILABLE'},503);}return reply(res,snap());
  }
  if(route==='auth/passkeys')return reply(res,{passkeys:[{credentialId:credential,createdAt:Date.now(),lastUsed:Date.now()}],currentCredentialId:credential});
  return reply(res,{error:'BAD_ROUTE'},404);
 }
 let p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))
}catch(e){console.error('mock error',e.message);res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://localhost:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});let socket,chromeErrors='';chrome.stderr.on('data',d=>chromeErrors+=d.toString());
try{
 let port;for(let i=0;i<180;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(chromeErrors);if(m){port=m[1];break;}await wait(100)}
 if(!port)throw Error('CDP not ready');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});let id=0,pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr)}
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
 const select=(id,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(id)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');
 const visible=id=>ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});return !!e&&e.getClientRects().length>0;})()`);
 const key=async(k,code,num)=>{await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:k,code,windowsVirtualKeyCode:num,nativeVirtualKeyCode:num,...(k==='Enter'?{text:'\r'}:{})});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:k,code,windowsVirtualKeyCode:num});};
 const enter=id=>ev(`document.getElementById(${JSON.stringify(id)}).focus()`).then(()=>key('Enter','Enter',13));
 const shot=async label=>{if(!process.env.LANDING_SCREEN_DIR)return;await fs.mkdir(process.env.LANDING_SCREEN_DIR,{recursive:true});const ss=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(process.env.LANDING_SCREEN_DIR,label+'.png'),Buffer.from(ss.data,'base64'));};


 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('WebAuthn.enable');await cdp('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('echiquier-du-neant.profile.v1','legacy-999999');}catch{}"});
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");assert.equal(calls.length,0);
 await click('journeySolo');await click('chooseDiscovery');await click('start');await until("!document.getElementById('game').hidden");assert.ok(await visible('gamePrivacyLink'));await click('restart');await click('journeyBack');await click('journeyBack');assert.equal(calls.length,0,'anonymous paths make no account calls');
 await click('journeyAcademy');await until("document.getElementById('academyFrame').options.length===67");await click('journeyBack');assert.equal(calls.length,0);
 sessionLimited=true;await click('journeyProgression');await until("document.getElementById('accountNotice').textContent.includes('Patiente une minute')");sessionLimited=false;await click('accountRefresh');await until("document.getElementById('accountRegister')");
 assert.ok(await visible('accountPrivacyLink'));
 assert.ok(await ev("(()=>{const a=document.getElementById('accountPrivacyLink'),f=document.getElementById('accountRegisterForm');return a.href.endsWith('/echiquier/privacy.html')&&a.target==='_blank'&&a.rel.includes('noopener')&&Boolean(a.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING)})()"));
 assert.equal(await ev("document.getElementById('accountPseudo').required"),false);
 for(const [code,fragment] of [['ADMISSIONS_PAUSED','temporairement fermée'],['ACCOUNT_CAPACITY','capacité de comptes'],['ADMISSIONS_DAILY_LIMIT','jour UTC']]){admissionError=code;await ev("document.getElementById('accountPseudo').value='Tenno_1'");await click('accountRegister');await until("document.getElementById('accountNotice').textContent.includes("+JSON.stringify(fragment)+")");assert.ok(await ev("!!document.getElementById('accountLogin')&&!document.getElementById('accountShop')"));}admissionError=null;
 await ev("document.getElementById('accountPseudo').value=''");await click('accountRegister');await until("document.getElementById('accountRecoveryCode')");
 assert.match(calls.filter(c=>c.route==='auth/register/options').at(-1).body.pseudo,/^Tenno-[a-f0-9]{8}$/);
 assert.ok(await visible('accountPrivacyLink'));

 assert.equal(await ev("document.getElementById('accountRecoveryCode').textContent"),recoveryCode);assert.equal(await ev("localStorage.getItem('echiquier-du-neant.profile.v1')"),'legacy-999999');
 assert.equal(await ev("Object.values(localStorage).some(x=>x.includes("+JSON.stringify(recoveryCode)+")||x.includes('private-id'))"),false);
 await click('accountRecoverySaved');await until("document.getElementById('accountStartMatch')");
 assert.ok(await ev("document.getElementById('accountContent').textContent.includes('0 Vestiges')&&!document.getElementById('accountContent').textContent.includes('999999')"));
 assert.ok(await ev("document.getElementById('accountPurchase').disabled&&document.getElementById('accountShop').textContent.includes('60 Vestiges')"));await select('accountShopFrame','koumei');assert.ok(await ev("document.getElementById('accountPurchase').disabled&&document.getElementById('accountShop').textContent.includes('3 kits complets requis')"));
 // This synthetic grant originates only in the mock server; purchase is an actual UI/API intent.
 serverProfile.balance=500;serverProfile.revision++;await click('accountRefresh');await until("document.getElementById('accountContent').textContent.includes('500 Vestiges')");await select('accountShopFrame','frost');assert.ok(await ev("!document.getElementById('accountPurchase').disabled"));await ev('window.confirm=()=>true');await click('accountPurchase');await until("document.getElementById('accountContent').textContent.includes("+JSON.stringify((500-priceFor('frost',1))+' Vestiges')+")");assert.equal(serverProfile.kits.frost,1);assert.equal(calls.filter(c=>c.route==='progression/purchase').length,1);
 await click('accountStartMatch');await until("document.querySelectorAll('#accountBoard button').length===64");
 await ev("document.querySelector('#accountBoard [data-square=e2]').click();document.querySelector('#accountBoard [data-square=e4]').click()");
 assert.ok(await ev("!document.getElementById('accountCommitAction').disabled"));await click('accountCommitAction');await until("document.getElementById('accountRetryMutation')");
 assert.equal(await ev("!!document.getElementById('accountBoard')"),false,'uncertain response must remove stale actionable view');
 await click('accountRetryMutation');await until("document.getElementById('accountMatch')?.textContent.includes('Action 2')");
 assert.equal(g.log.length,2);assert.equal(calls.filter(c=>c.route==='progression/submit').length,2);
 await click('journeyBack');await click('journeyProgression');await until("document.getElementById('accountMatch')?.textContent.includes('Action 2')");
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"));
 await click('accountLogout');await until("document.getElementById('accountLogin')");await click('accountLogin');await until("document.getElementById('accountMatch')?.textContent.includes('Action 2')");
 // Another tab swaps the cookie while this stale view still displays the original account.
 const beforeCrossTab=g.log.length;account={accountId:'other-id',pseudo:'Tenno_2'};
 await ev("document.querySelector('#accountBoard [data-square=d2]').click();document.querySelector('#accountBoard [data-square=d4]').click()");await click('accountCommitAction');
 await until("document.getElementById('accountStatus').textContent.includes('Tenno_2')&&document.getElementById('accountNotice').textContent.includes('autre onglet')");
 assert.equal(g.log.length,beforeCrossTab);assert.equal(await ev("!!document.getElementById('accountRetryMutation')"),false);
 // A truly pending server read must not block anonymous Discovery or overwrite its active game after navigation.
 let releaseRead;holdProfile=new Promise(r=>releaseRead=r);await click('accountRefresh');for(let i=0;i<100&&!profileReadWaiting;i++)await wait(30);assert.ok(profileReadWaiting);
 await click('journeyBack');await click('journeySolo');await click('chooseDiscovery');await click('start');await until("!document.getElementById('game').hidden");holdProfile=null;releaseRead();await wait(200);assert.ok(await ev("!document.getElementById('game').hidden&&document.getElementById('accountJourney').hidden&&!document.getElementById('accountBoard')"));await click('restart');await click('journeyBack');await click('journeyBack');await click('journeyProgression');await until("document.getElementById('accountMatch')?.textContent.includes('Action 2')");
 failProfile=true;await click('accountRefresh');await until("!document.getElementById('accountNotice').hidden");assert.equal(await ev("!!document.getElementById('accountBoard')||!!document.getElementById('accountPurchase')"),false);
 await click('journeyBack');await click('journeySolo');await click('chooseDiscovery');await click('start');await until("!document.getElementById('game').hidden");await click('restart');assert.equal(await ev("localStorage.getItem('echiquier-du-neant.profile.v1')"),'legacy-999999');
 const beforeNotice=calls.length;await cdp('Emulation.setDeviceMetricsOverride',{width:320,height:640,deviceScaleFactor:1,mobile:true});await cdp('Page.navigate',{url:origin+'/echiquier/privacy.html'});await until("document.getElementById('privacy-main')?.querySelector('h1')?.textContent.includes('confidentialité')");
 assert.ok(await ev("document.documentElement.lang==='fr'&&document.documentElement.scrollWidth<=innerWidth+1&&document.getElementById('privacy-control').textContent.includes('supprimer')"));
 assert.equal(calls.length,beforeNotice,'static notice makes no account request');
 assert.deepEqual(errors,[]);console.log('PASS 0.24 real virtual WebAuthn create/login; no auth calls in anonymous modes, no legacy profile, one-time code, server board+exact intent, retry same UUID, resume, logout, mobile and fail-closed offline');
}finally{socket?.close();chrome.kill();server.close();}
