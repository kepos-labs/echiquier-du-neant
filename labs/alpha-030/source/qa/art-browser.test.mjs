import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=process.env.QA_ORIGIN||'http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});let socket;
try{
 let port;for(let i=0;i<80;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}
 if(!port)throw Error('CDP not ready');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});let id=0,pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr)}
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
 const select=(id,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(id)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');
 const square=s=>ev('document.querySelector('+JSON.stringify('[data-square="'+s+'"]')+').click()');
 const power=s=>ev('document.querySelector('+JSON.stringify('[data-spell="'+s+'"]')+').click()');
 const screen=async fname=>{const ss=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile('qa/'+fname,Buffer.from(ss.data,'base64'))};
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");
 await select('mode','local');await select('whiteFrame','atlas');await select('blackFrame','mirage');await ev("document.getElementById('labUnlock').checked=true");await click('start');
 await until("document.querySelectorAll('.piece.art-ready').length===34");
 assert.ok(await ev("[...document.querySelectorAll('.piece.art-ready')].every(e=>e.querySelector('img')?.naturalWidth>0&&e.querySelector('img').alt===''&&e.closest('button').getAttribute('aria-label'))"));
 assert.equal(await ev("document.querySelectorAll('.piece.w[data-kind=golem]').length"),2);assert.equal(await ev("document.querySelectorAll('.piece.b[data-kind=clone]').length"),2);
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await ev("document.activeElement?.blur();window.scrollTo(0,0)");await wait(250);await screen('vfx-board-mobile.png');assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'),true);
 await cdp('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});await ev("window.scrollTo(0,0)");await wait(250);await screen('vfx-board-desktop.png');
 // All 22 art identities in both camps at the same actual display size, via the real renderer and real image routes.
 const fixture=`(async()=>{const {renderPieceArt}=await import('./art.mjs?v=22.0');const ids=${JSON.stringify(['golem','venari','laika','sentient','merulina','seraph','weaver','demon','twin','sirius','orion','shadow','decoy','clone','molt','turret','effigy','oversphere','prism','mallet','mushroom_amanite','mushroom_dawn','p','n','b','r','q','k'])};const stage=document.createElement('div');stage.id='artQa';stage.style.cssText='position:fixed;inset:0;background:#171b15;color:#eee;z-index:9999;overflow:auto;display:grid;grid-template-columns:repeat(14, minmax(0,1fr));gap:5px;padding:12px;align-content:start';document.body.append(stage);for(const camp of ['w','b'])for(const k of ids){const card=document.createElement('div');card.style.cssText='display:grid;justify-items:center;gap:4px';const b=document.createElement('button');b.className='square'+(ids.indexOf(k)%2?' dark':'');b.style.cssText='width:64px;height:64px;';b.setAttribute('aria-label',k+' '+camp);const e=document.createElement('span');b.append(e);renderPieceArt(e,k,camp,'◇');const title=document.createElement('span');title.textContent=k;title.style.cssText='font-size:11px';card.append(b,title);stage.append(card);}await Promise.all([...stage.querySelectorAll('img')].map(i=>i.decode()));await new Promise(r=>requestAnimationFrame(r));return [...stage.querySelectorAll('.piece')].every(e=>e.classList.contains('art-ready')&&e.textContent==='◇'&&e.querySelector('img').naturalWidth>0);})()`;
 assert.equal(await ev(fixture),true);assert.equal(await ev("document.querySelectorAll('#artQa .piece.art-ready').length"),56);assert.ok(await ev("[...document.querySelectorAll('#artQa .piece')].every(e=>getComputedStyle(e,'::after').content==='none'||getComputedStyle(e,'::after').display==='none')"),'Orokin sprites have no duplicate artificial pedestal');assert.ok(await ev("getComputedStyle(document.querySelector('#artQa .piece.b .unit-art')).filter.includes('orokin-obsidian') && !getComputedStyle(document.querySelector('#artQa .piece.w .unit-art')).filter.includes('orokin-obsidian')"));await screen('vfx-atlas-grid.png');
 await ev("(()=>{const e=document.getElementById('pieceTheme');e.value='classic';e.dispatchEvent(new Event('change',{bubbles:true}))})()");assert.equal(await ev("document.documentElement.dataset.pieceTheme"),'classic');assert.equal(await ev("getComputedStyle(document.querySelector('#artQa .orthodox .unit-art')).display"),'none');assert.ok(await ev("getComputedStyle(document.querySelector('#artQa .piece.b:not(.orthodox) .unit-art')).display!=='none' && !getComputedStyle(document.querySelector('#artQa .piece.b:not(.orthodox) .unit-art')).filter.includes('orokin-obsidian')"));assert.equal(await ev("localStorage.getItem('void-chess-piece-theme-v1')"),'classic');assert.ok(await ev("getComputedStyle(document.querySelector('#artQa .piece:not(.orthodox)'),'::after').content!=='none'&&getComputedStyle(document.querySelector('#artQa .orthodox'),'::after').display==='none'"),'Classic mode retains original camp marker only on custom units');
 await ev("(()=>{const e=document.getElementById('pieceTheme');e.value='orokin';e.dispatchEvent(new Event('change',{bubbles:true}))})()");assert.equal(await ev("document.documentElement.dataset.pieceTheme"),'orokin');await ev("document.getElementById('artQa').remove()");
 // Fallback: exercise failed image and change back to a normal pawn; the original glyph must remain visible.
 assert.ok(await ev(`(async()=>{const {renderPieceArt}=await import('./art.mjs?v=22.0');const el=document.createElement('span');document.body.append(el);renderPieceArt(el,'golem','w','◇');const img=el.querySelector('img');img.dispatchEvent(new Event('error'));const fallback=!el.classList.contains('art-ready')&&el.textContent==='◇'&&!el.querySelector('img');renderPieceArt(el,'p','w','♟');const clear=el.dataset.art==='unit/pawn'&&el.classList.contains('orthodox')&&el.textContent==='♟';el.remove();return fallback&&clear;})()`));
 // L18: synthetic but exact presentation tokens, with simultaneous piece statuses + terrain/corrosion.
 const hudFixture=await ev(`(async()=>{
  const {newGame,snapshot}=await import('./engine.mjs?v=22.0'),{decorateSquare,inspect}=await import('./hud.mjs?v=22.0'),{pieceStatuses,terrainTokens}=await import('./presentation.mjs?v=22.0');
  const g=newGame('atlas','mirage'),s='e2',id=g.ids[s];
  g.fx[id]={petrified:2,shield:true,shieldUntil:4,eclipse:4,spores:3};
  g.frozen[id]={color:'w',until:2};g.terrain[s]={kind:'lightwell',owner:'w',until:6,born:0};g.corrosion[s]={owner:'b',until:4};
  g.team.w.solarFile='e';g.team.w.ampliUntil=8;g.team.w.ampliCenter='e3';
  const b=document.querySelector('[data-square=e2]'),before=JSON.stringify(snapshot(g));
  window.__l18={g,s,b,decorateSquare,inspect,expected:pieceStatuses(g,s),terrain:terrainTokens(g,s)};
  decorateSquare(g,s,b);inspect(g,s);
  const descriptionId=b.getAttribute('aria-describedby'),desc=document.getElementById(descriptionId)?.textContent||'',uniqueDescription=document.querySelectorAll('#'+CSS.escape(descriptionId)).length===1,text=document.getElementById('inspectContent').textContent;
  return {uniqueDescription,count:window.__l18.expected.length,terrainCount:window.__l18.terrain.length,badges:[...b.querySelectorAll('.fx-badge')].map(e=>e.textContent),overlays:b.querySelectorAll('.fx-overlay').length,desc,text,labels:[...window.__l18.expected,...window.__l18.terrain].map(e=>e.label),beforeUnchanged:before===JSON.stringify(snapshot(g)),terrainBadge:b.querySelector('.terrain-badge')?.textContent};
 })()`);
 assert.ok(hudFixture.uniqueDescription,'one accessible description per square; fixture uses the same HUD module instance as the game');assert.ok(hudFixture.count>=4);assert.equal(hudFixture.terrainCount,2);assert.equal(hudFixture.badges.length,2);
 assert.ok(await ev("window.__l18.b.querySelector('.fx-badge').classList.contains('fx-stone')"));
 assert.match(hudFixture.badges[1],new RegExp('^\\+'+(hudFixture.count-1)+'$'));
 assert.ok(hudFixture.overlays<=2);assert.ok(hudFixture.beforeUnchanged);
 for(const label of hudFixture.labels){assert.ok(hudFixture.desc.includes(label),label);assert.ok(hudFixture.text.includes(label),label);}
 assert.match(hudFixture.terrainBadge,/\+1$/);
 await cdp('Page.bringToFront');
 await ev("window.__l18.b.focus()");await until("document.getElementById('duel-info-panel')&&!document.getElementById('duel-info-panel').hidden");
 assert.ok(await ev("window.__l18.expected.every(f=>document.getElementById('duel-info-panel').textContent.includes(f.label))"));
 await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
 assert.ok(await ev("document.getElementById('duel-info-panel').hidden"));
 const stamp=()=>ev("(()=>{const b=window.__l18.b,r=b.getBoundingClientRect();return [...b.querySelectorAll('.fx-badge,.terrain-badge')].every(e=>{const x=e.getBoundingClientRect();return x.left>=r.left-1&&x.right<=r.right+1&&x.top>=r.top-1&&x.bottom<=r.bottom+1})})()");
 assert.equal(await stamp(),true,'Desktop badges stay inside the square');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(200);
 assert.equal(await stamp(),true,'Mobile badges stay inside the square');
 assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth'),true);
 // The new compact status labels use opaque contrast, not colour alone.
 const contrast=await ev(`(()=>{const lum=c=>{const values=c.match(/[0-9]+(?:[.][0-9]+)?/g).slice(0,3).map(v=>{const x=Number(v)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4});return values[0]*.2126+values[1]*.7152+values[2]*.0722};return [...window.__l18.b.querySelectorAll('.fx-badge')].map(e=>{const st=getComputedStyle(e),a=lum(st.color),b=lum(st.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)})})()`);
 assert.ok(contrast.every(v=>v>=4.5),JSON.stringify(contrast));
 await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'},{name:'forced-colors',value:'active'}]});
 assert.ok(await ev("matchMedia('(prefers-reduced-motion: reduce)').matches&&matchMedia('(forced-colors: active)').matches&&[...window.__l18.b.querySelectorAll('.fx-badge,.fx-overlay,.terrain-badge')].every(e=>getComputedStyle(e).animationName==='none')"));
 assert.ok(await ev("[...window.__l18.b.querySelectorAll('.fx-badge,.terrain-badge')].every(e=>getComputedStyle(e).forcedColorAdjust==='none')"));
 await cdp('Emulation.setEmulatedMedia',{features:[]});
 // No inferred active zone from raw team markers.
 await ev("window.__l18.inspect(window.__l18.g,'e3')");
 assert.match(await ev("document.getElementById('inspectContent').textContent"),/Aucun effet actif/);
 console.log('PASS L18 bounded status/terrain badges, overflow, full inspector/keyboard detail, desktop/mobile, no speculative zone');
 assert.deepEqual(errors,[]);console.log('PASS 56 unit/camp sprites, actual duel, 390/1920 layouts, fallback, no JS error');
}finally{socket?.close();chrome.kill();server.close()}
