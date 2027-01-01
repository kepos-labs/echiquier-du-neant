import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});let socket;
try{
 let port;for(let i=0;i<80;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}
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
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");
 const replay=()=>ev("JSON.parse(localStorage.getItem('echiquier-du-neant.ai-replay.v1')||'{\"matches\":[]}').matches");
 const profileState=()=>ev("(async()=>({legacy:localStorage.getItem('echiquier-du-neant.profile.v1'),authorityPresent:(await indexedDB.databases()).some(x=>x.name==='echiquier-du-neant-profile-authority-v1')}))()");
 const seed=v=>ev("(()=>{const e=document.getElementById('gameSeed');e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event('input',{bubbles:true}));})()");
 const setRandom=v=>ev("Math.random=()=>"+v);
 await ev("localStorage.setItem('echiquier-du-neant.profile.v1','legacy-opaque')");const baseline=await profileState();assert.deepEqual(baseline,{legacy:'legacy-opaque',authorityPresent:false});const start=async()=>{await click('start');await until("!document.getElementById('game').hidden&&document.querySelectorAll('#board .square').length===64")},abandon=async()=>{await click('abandon');await click('yesAbandon');await until("document.getElementById('abandon').disabled")},restart=async()=>{await until("!document.getElementById('restart').disabled");await click('restart');await until("!document.getElementById('setup').hidden")};
 await click('journeySolo');await click('chooseDiscovery');await select('blackFrame','koumei');
 const before=await replay();
 for(const bad of ['-1','1.5','4294967296']){
  await seed(bad);await click('start');await wait(100);
  assert.ok(await ev("document.getElementById('game').hidden&&!document.getElementById('setup').hidden"),'invalid seed must refuse launching: '+bad);
  assert.ok(await ev("!document.getElementById('gameSeed').checkValidity()&&document.getElementById('gameSeed').validationMessage.includes('4294967295')"),'native French validation explains bounds');
  assert.ok(await ev("document.getElementById('gameSeed').getAttribute('aria-invalid')==='true'&&document.activeElement.id==='gameSeed'"));
  assert.deepEqual(await profileState(),baseline);assert.deepEqual(await replay(),before,'seed rejection does not persist replay');
 }
 // A visible partially typed minus sign is an invalid input, not a random draft.
 await seed('');await ev("document.getElementById('gameSeed').focus()");await cdp('Input.insertText',{text:'-'});assert.ok(await ev("document.getElementById('gameSeed').validity.badInput&&document.getElementById('gameSeed').value===''"));
 await click('start');await wait(100);assert.ok(await ev("document.getElementById('game').hidden&&document.getElementById('gameSeed').getAttribute('aria-invalid')==='true'&&!document.getElementById('gameSeedError').hidden"));assert.deepEqual(await profileState(),baseline);assert.deepEqual(await replay(),before);
 // Non-Koumei draft remains available but has no effect on a newly started match.
 await seed('123456');await select('blackFrame','volt');
 assert.ok(await ev("document.getElementById('seedField').hidden"));assert.equal(await ev("document.getElementById('gameSeed').value"),'123456');
 await setRandom(0.5);await start();await abandon();let records=await replay();
 assert.equal(records[0].initial.rngSeed,2147483648,'hidden seed must not affect engine');
 await setRandom(0.25);await click('soloRematch');await until("!document.getElementById('game').hidden&&!document.getElementById('abandon').disabled");await abandon();records=await replay();
 assert.equal(records[0].initial.rngSeed,1073741824,'non-Koumei rematch re-randomizes');assert.equal(await ev("document.getElementById('gameSeed').value"),'');await restart();
 // Unsigned endpoints including zero survive a quick rematch exactly.
 await select('blackFrame','koumei');
 for(const n of [0,4294967295]){
  await seed(String(n));await start();await abandon();records=await replay();assert.equal(records[0].initial.rngSeed,n);
  await click('soloRematch');await until("!document.getElementById('game').hidden&&!document.getElementById('abandon').disabled");
  await abandon();records=await replay();assert.equal(records[0].initial.rngSeed,n);assert.equal(await ev("document.getElementById('gameSeed').value"),String(n));await restart();
 }
 // Integer exponent input is canonicalized at rematch.
 await seed('1e3');await start();await abandon();records=await replay();assert.equal(records[0].initial.rngSeed,1000);
 await click('soloRematch');await until("!document.getElementById('game').hidden&&!document.getElementById('abandon').disabled");assert.equal(await ev("document.getElementById('gameSeed').value"),'1000');await restart();
 // Empty, genuinely valid seed re-randomizes even when Koumei is selected.
 await seed('');await setRandom(0.75);await start();await abandon();records=await replay();assert.equal(records[0].initial.rngSeed,3221225472);
 await setRandom(0.125);await click('soloRematch');await until("!document.getElementById('game').hidden&&!document.getElementById('abandon').disabled");await abandon();records=await replay();assert.equal(records[0].initial.rngSeed,536870912);
 assert.deepEqual(await profileState(),baseline);await restart();
 // An invalid draft should stop a local Koumei game too, but never block progression.
 await seed('-1');await click('journeyBack');await click('journeyBack');await click('journeyMulti');await click('chooseLocal');await select('blackFrame','koumei');await click('start');await wait(100);
 assert.ok(await ev("document.getElementById('game').hidden&&!document.getElementById('gameSeed').checkValidity()"));const localBefore=await replay();
 await seed('0');await start();await abandon();assert.deepEqual(await replay(),localBefore);await restart();
 await seed('-1');await click('journeyBack');await click('journeyBack');await click('journeySolo');await click('chooseProgression');await until("!document.getElementById('accountJourney').hidden");
 assert.ok(await ev("document.getElementById('duelSetup').hidden&&document.getElementById('game').hidden&&document.getElementById('gameSeed').getClientRects().length===0"));assert.deepEqual(await replay(),localBefore);assert.deepEqual(await profileState(),baseline);
 assert.deepEqual(errors,[]);console.log('PASS seed range/step refusal, no profile/replay mutation, hidden draft ignored, 0/max/exponent/empty rematches, local and progression gates');
}finally{socket?.close();chrome.kill();server.close();}
