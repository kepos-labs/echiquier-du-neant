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
 assert.ok(await visible('codexCompare'),'comparison accessible from landing');
 await click('codexCompareSummary');
 assert.equal(await ev("document.querySelectorAll('#compareFrameA option').length"),67);
 assert.equal(await ev("document.querySelectorAll('#compareFrameB option').length"),67);
 const compareCanonical=()=>ev("import('./engine.mjs?v=22.0').then(e=>{return ['A','B'].every(side=>{const key=document.getElementById('compareFrame'+side).value,f=e.FRAMES[key],card=document.getElementById('compareCard'+side),g=e.newGame(key,'mag',undefined,{seed:1});const squares=e.SQ.map(s=>[s,e.logicalPiece(g,s)]).filter(([s,p])=>p?.color==='w');return card.textContent.includes(f.desc)&&f.spells.every(sp=>{const row=card.querySelector('[data-compare-spell='+sp.id+']');return row&&row.textContent.includes(sp.name)&&row.textContent.includes(sp.desc)&&row.textContent.includes('T'+(sp.unlock||1))&&row.textContent.includes('CD '+(sp.cd||0))&&row.textContent.includes(sp.uses+' charge')})&&squares.length===card.querySelectorAll('[data-compare-kind]').length&&squares.every(([sq,p])=>card.querySelector('[data-compare-square='+sq+']')?.dataset.compareKind===p.kind)})})");
 await select('compareFrameA','nidus'); await select('compareFrameB','uriel');
 assert.ok(await compareCanonical(),'canonical formation, passive, power metadata and description');
 for(const frame of await ev("[...document.querySelectorAll('#compareFrameA option')].map(e=>e.value)")){
  await select('compareFrameA',frame);assert.ok(await compareCanonical(),'exact archive '+frame);
 }
 await select('compareFrameA','nidus');
 assert.equal(await ev("document.getElementById('whiteFrame').value"),'mag','comparison never configures the duel');
 await ev("document.addEventListener('echiquier:academy-power',e=>{window.testAcademyPower=e.detail;e.stopImmediatePropagation()},{once:true,capture:true});document.querySelector('#compareCardA [data-compare-spell] button').click()");
 assert.deepEqual(await ev("window.testAcademyPower"),{frameId:'nidus',spellId:await ev("document.querySelector('#compareCardA [data-compare-spell]').dataset.compareSpell")});
 // Consumer navigation is verified separately by the Academy suite. Here capture the exact event without navigating.
 await click('journeySolo');await click('chooseDiscovery');
 assert.ok(await visible('soloPresets'));
 assert.equal(await ev("document.querySelectorAll('#presetFrame option').length"),67);
 await select('presetFrame','frost');
 await click('presetLearn');
 assert.equal(await ev("document.getElementById('whiteFrame').value"),'frost');
 assert.equal(await ev("document.getElementById('blackFrame').value"),'volt');
 assert.equal(await ev("document.querySelector('[name=cpuDifficulty]:checked').value"),'easy');
 assert.equal(await ev("document.getElementById('labUnlock').checked"),false);
 await select('presetFrame','ember');
 await click('presetCounter');
 assert.equal(await ev("document.getElementById('blackFrame').value"),'ember');
 assert.equal(await ev("document.getElementById('whiteFrame').value"),'frost');
 assert.equal(await ev("document.querySelector('[name=cpuDifficulty]:checked').value"),'normal');
 await ev("document.getElementById('labUnlock').checked=true"); await click('presetRules');
 assert.equal(await ev("document.getElementById('labUnlock').checked"),false);
 assert.equal(await ev("document.querySelector('[name=cpuDifficulty]:checked').value"),'normal');
 await click('difficultyHard');await click('start');
 await until("!document.getElementById('game').hidden&&document.querySelectorAll('#board .square').length===64");
 assert.ok(await ev("document.getElementById('playerW').textContent.includes('Frost')&&document.getElementById('playerB').textContent.includes('Ember')"));
 assert.equal(await visible('soloRematch'),false,'no rematch button before terminal');
 assert.ok(await ev("document.getElementById('cpuStatus').textContent.includes('Difficile')"));
 await click('abandon');await click('yesAbandon'); assert.ok(await visible('soloRematch'));
 assert.ok(await ev("(()=>{const s=getComputedStyle(document.getElementById('soloRematch'));return s.color!==s.backgroundColor})()"),'rematch text and background must differ');
 await click('soloRematch');await until("!document.getElementById('game').hidden&&document.getElementById('abandon').disabled===false");
 assert.ok(await ev("document.getElementById('playerW').textContent.includes('Frost')&&document.getElementById('playerB').textContent.includes('Ember')"));
 assert.ok(await ev("document.getElementById('cpuStatus').textContent.includes('Difficile')"));
 assert.equal(await visible('soloRematch'),false);
 assert.equal(await visible('matchReward'),false);
 await click('restart');
 // Explicit Koumei seed stays fixed across rounds; empty input remains random.
 await select('blackFrame','koumei');await ev("document.getElementById('gameSeed').value='314159'");
 await click('start');await until("!document.getElementById('game').hidden&&document.getElementById('playerB').textContent.includes('314159')");
 await click('abandon');await click('yesAbandon');await click('soloRematch');
 await until("!document.getElementById('game').hidden&&document.getElementById('playerB').textContent.includes('314159')");
 assert.equal(await ev("document.getElementById('gameSeed').value"),'314159');
 await click('restart');await ev("document.getElementById('gameSeed').value=''");
 await click('start');await until("!document.getElementById('game').hidden");
 await click('abandon');await click('yesAbandon');await click('soloRematch');
 assert.equal(await ev("document.getElementById('gameSeed').value"),'');
 await click('restart');await click('journeyBack');await click('chooseProgression');assert.equal(await visible('soloPresets'),false);
 await click('journeyBack');await click('journeyBack');await click('journeyMulti');await click('chooseLocal');assert.equal(await visible('soloPresets'),false);
 await click('journeyBack');await click('journeyBack');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 if(!await ev("document.getElementById('codexCompare').open"))await click('codexCompareSummary');
 assert.ok(await visible('compareCardA'));
 assert.ok(await ev("document.documentElement.scrollWidth<=innerWidth+1"),'mobile comparison no horizontal overflow');
 assert.ok(await ev("[...document.querySelectorAll('#codexCompare select,#codexCompare button')].every(e=>e.getBoundingClientRect().height>=44)"),'mobile touch targets');
 // Integrated 0.22: real Codex button must reach exact guided Academy exercise.
 await select('compareFrameA','mag');
 await ev("document.querySelector('#compareCardA [data-compare-spell=\"pull\"] button').click()");
 await until("!document.getElementById('tutorialBar').hidden&&document.getElementById('tutorialStepTitle').textContent.includes('Attraction')");
 assert.ok(await ev("document.querySelector('#powers [data-spell=pull]').classList.contains('tutorial-guide')"));
 await click('tutorialExit');await until("!document.getElementById('academyJourney').hidden&&!document.getElementById('setup').hidden");
 assert.deepEqual(errors,[]);console.log('PASS solo/codex: independent 67-frame comparison, deep-link intent, targeted presets, rematch, scope gates and mobile');
}finally{socket?.close();chrome.kill();server.close();}
