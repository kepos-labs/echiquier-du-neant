import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1536,1200','about:blank'],{windowsHide:true,stdio:'ignore'});let socket;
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
 const shot=async label=>{if(!process.env.ACADEMY_GUIDE_SCREEN_DIR)return;await fs.mkdir(process.env.ACADEMY_GUIDE_SCREEN_DIR,{recursive:true});const ss=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(process.env.ACADEMY_GUIDE_SCREEN_DIR,label+'.png'),Buffer.from(ss.data,'base64'));};


 await cdp('Page.enable');await cdp('Runtime.enable');
 const q=JSON.stringify;
 let touch=false;
 async function tap(sel){
  await ev(`document.querySelector(${q(sel)}).scrollIntoView({block:'center',inline:'center',behavior:'instant'})`);await wait(80);
  const point=await ev(`(()=>{const e=document.querySelector(${q(sel)}),r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return e.contains(document.elementFromPoint(x,y))?{x,y}:null})()`);
  assert.ok(point,'unobstructed '+sel);
  if(touch){await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else {await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});}
  await wait(60);
 }
 async function size(width,height){touch=width<1051;await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:touch});await cdp('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:1});await wait(120)}
 async function landscape(w,h){
  await size(w,h);
  const dimensions=await ev("(()=>{const b=document.getElementById('board').getBoundingClientRect(),z=document.querySelector('.board-zone').getBoundingClientRect(),s=document.querySelector('#board .square').getBoundingClientRect();return {w:b.width,h:b.height,center:Math.abs((b.left+b.right-z.left-z.right)/2),cell:s.width,viewport:innerHeight,horizontal:document.documentElement.scrollWidth<=innerWidth+1}})()");
  assert.ok(dimensions.h<=dimensions.viewport-12,`full board fits landscape ${w}×${h}: ${JSON.stringify(dimensions)}`);
  assert.ok(dimensions.cell>=30&&dimensions.center<=1.5&&dimensions.horizontal,'centered square board with reasonable touch targets');
  assert.ok(await seen('#quickbar')&&await seen('#mobileArsenals')&&await seen('#board'),'landscape keeps all mobile controls');
  console.log(`Landscape ${w}×${h}: board ${dimensions.w}×${dimensions.h}, cell ${dimensions.cell}px`);
 }
 const seen=sel=>ev(`(()=>{const e=document.querySelector(${q(sel)});return !!e&&e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true,contentVisibilityAuto:true})})()`);
 const sq=s=>'#board [data-square='+s+']';
 const quick=s=>'#quickbar [data-spell='+s+']';
 const noOverflow=()=>ev("document.documentElement.scrollWidth<=innerWidth+1");
 const history=()=>ev("document.querySelectorAll('#history li:not(.empty)').length");
 const feedback=()=>ev("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
 const openDrawer=camp=>tap('#mobileArsenal'+camp+' summary');
 const ready=()=>until("document.getElementById('previewW')?.textContent.includes('Attraction')");
 const boardGuide=()=>ev("[...document.querySelectorAll('#board .tutorial-guide')].map(e=>e.dataset.square).sort()");
 const registry=await (await import('../public/echiquier/academy-core.mjs')).loadAcademyRegistry();
 async function lesson(frame,index=0){
  const done=registry.get(frame).steps.slice(0,index).map(s=>s.id);
  await cdp('Page.navigate',{url:origin+'/echiquier/'});await ready();
  await ev(`localStorage.setItem('echiquier-du-neant.academy.v1',${q(JSON.stringify({version:1,modules:{[frame]:done}}))})`);
  await cdp('Page.reload');await ready();await click('journeyAcademy');await until("!document.getElementById('openAcademyLesson').disabled");await select('academyFrame',frame);await click('openAcademyLesson');await until("!document.getElementById('tutorialBar').hidden");
 }
 async function playTouch(sel,valid){
  await tap(sel);if(!await valid())await tap(sel);assert.ok(await valid(),'action confirmed '+sel);
 }
 await size(1366,920);await lesson('mag');
 assert.equal(await seen('#mobileArsenals'),false);
 assert.equal(await ev("document.querySelector('#arsenalW').parentElement.matches('.white-side')&&document.querySelector('#arsenalB').parentElement.matches('.black-side')"),true,'desktop direct parents and HUD');
 assert.equal(await seen('#quickbar'),false);
 for(const width of [360,390,768]){
  await size(width,900);await until("!document.getElementById('mobileArsenals').hidden");
  assert.ok(await noOverflow(),'no page horizontal scroll '+width);
  assert.ok(await seen('#quickbar'),'quickbar visible even tablet '+width);
  assert.ok(await seen('#board')&&await seen('#normal')&&await seen('#restart'));
  assert.equal(await ev('document.getElementById("mobileArsenalW").open'),false,'white initially folded '+width);assert.equal(await seen('#arsenalW'),false,'white hidden '+width);assert.equal(await seen('#arsenalB'),false,'black initially folded '+width);
  const geometry=await ev("(()=>{const b=document.getElementById('board').getBoundingClientRect(),d=document.getElementById('mobileArsenals').getBoundingClientRect(),q=document.getElementById('quickbar').getBoundingClientRect();return {b:b.width,d:d.top>=b.bottom,q:q.bottom<=b.top}})()");
  assert.ok(geometry.b>=width*.8&&geometry.d&&geometry.q,'board priority, no overlays '+width);
  await openDrawer('W');assert.ok(await seen('#arsenalW')&&await seen('#railContentW'));assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),'w');assert.equal(await seen('#arsenalB'),false);
  assert.ok(await ev("document.getElementById('mobileArsenalW').open&&document.querySelector('#arsenalW #powers button[data-spell=pull]').classList.contains('tutorial-guide')"));
  const info='#arsenalW .duel-info-trigger';await tap(info);assert.ok(await seen('#duel-info-panel'));assert.ok(await ev("document.getElementById('duel-info-panel').textContent.includes('Pull')"));
  await openDrawer('W');assert.equal(await seen('#arsenalW'),false);
  // Hidden deck is absent from keyboard tab order; disclosure itself is keyboard-operable.
  await enter('mobileArsenalBTitle');assert.ok(await seen('#arsenalB')&&await seen('#railContentB'));
  assert.ok(await ev("document.getElementById('mobileArsenalB').open&&document.getElementById('opponentCards').textContent.includes('charge')"));
  await enter('mobileArsenalBTitle');assert.equal(await seen('#arsenalB'),false);
  assert.equal(await history(),0,'disclosure/inspection cannot commit');
  await size(1366,920);await until("document.getElementById('mobileArsenals').hidden");
  assert.equal(await ev("document.querySelector('#arsenalW').parentElement.matches('.white-side')&&document.querySelector('#arsenalB').parentElement.matches('.black-side')"),true);
 }
 // The responsive layout applies to an ordinary match, not only Academy.
 await size(390,844);await cdp('Page.navigate',{url:origin+'/echiquier/'});await ready();
 await click('journeyMulti');await click('chooseLocal');
 const archive='#previewW .preview-spell-trigger',archivePanel='#previewW .archive-spell-panel';
 await tap(archive);assert.ok(await seen(archivePanel),'touch opens Orokin power archive');
 assert.ok(await ev("document.querySelector('#previewW .archive-spell-panel').textContent.includes('Attraction')"));
 await tap('#previewW .archive-spell-panel .overlay-close');assert.equal(await seen(archivePanel),false);
 await ev('document.getElementById("whiteFrame").focus()');await key('Tab','Tab',9);assert.ok(await ev(`document.activeElement===document.querySelector(${q(archive)})`));await until("!document.querySelector('#previewW .archive-spell-panel').hidden");
 await key('Escape','Escape',27);assert.equal(await seen(archivePanel),false);
 await click('start');await until("!document.getElementById('game').hidden");
 assert.ok(await seen('#drawOffer')&&await seen('#abandon')&&await seen('#normal'));
 const boardWidth=()=>ev("document.getElementById('board').getBoundingClientRect().width");
 const portraitWidth=await boardWidth();
 await size(1366,920);const desktopWidth=await boardWidth();
 for(const [w,h] of [[640,320],[844,390],[980,420]])await landscape(w,h);
 await size(1366,920);assert.equal(await boardWidth(),desktopWidth,'desktop geometry unchanged after landscape');
 await size(390,844);assert.equal(await boardWidth(),portraitWidth,'portrait geometry unchanged after landscape');
 await openDrawer('W');assert.ok(await seen('#arsenalW #powers'));
 await openDrawer('B');assert.equal(await seen('#arsenalW'),false);assert.ok(await seen('#arsenalB #opponentCards'));
 await openDrawer('B');
 await tap(sq('d2'));
 assert.equal(await ev("getComputedStyle(document.querySelector('[data-square=d4]'),'::after').borderTopLeftRadius"),'50%','classic target is a dot');
 await playTouch(sq('d4'),async()=>await history()===1);
 await openDrawer('B');assert.ok(await seen('#arsenalB #powers'),'active arsenal follows side after a real move');assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),'b');
 assert.ok(await ev("document.querySelector('#arsenalW #opponentCards')"));
 await size(1366,920);assert.ok(await seen('#arsenalB #powers')&&await seen('#arsenalW #opponentCards'),'same nodes restored on rotation');assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),'b');
 // No injected CSS-hidden control is in the AX keyboard focus path.
 await size(390,844);await enter('mobileArsenalWTitle');await enter('mobileArsenalWTitle');
 await ev("document.getElementById('mobileArsenalWTitle').focus()");
 await key('Tab','Tab',9);assert.equal(await ev("document.activeElement.id"),'mobileArsenalBTitle');
 // Return to a fresh guided step.
 await lesson('mag');
 await size(360,780);await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await playTouch(quick('pull'),async()=>JSON.stringify(await boardGuide())===JSON.stringify(['e6']));
 assert.equal(await ev("getComputedStyle(document.querySelector('#board .tutorial-guide')).animationName"),'none');
 await playTouch(sq('e6'),async()=>JSON.stringify(await boardGuide())===JSON.stringify(['e4']));
 await tap(sq('e5'));assert.equal(await history(),0);
 await playTouch(sq('e4'),feedback);assert.equal(await history(),1);
 console.log('360/390/768: drawers, capture info, keyboard, touch, no overlap or page overflow, desktop restore; Mag guided touch verified.');
 // Exercise with three distinct inputs and promotion both remain operable under mobile layout.
 await size(768,1024);await lesson('garuda',1);
 await playTouch(quick('bloodletting'),async()=>JSON.stringify(await boardGuide())===JSON.stringify(['a2']));
 await playTouch(sq('a2'),async()=>JSON.stringify(await boardGuide())===JSON.stringify(['d4']));
 await landscape(640,320);assert.deepEqual(await boardGuide(),['d4'],'composite target survives rotation to landscape');
 await playTouch(sq('d4'),async()=>JSON.stringify(await boardGuide())===JSON.stringify(['f5']));
 await landscape(844,390);assert.deepEqual(await boardGuide(),['f5'],'third composite target survives landscape resize');
 await playTouch(sq('f5'),feedback);assert.ok(await noOverflow());
 await size(360,780);await lesson('grendel',3);
 await playTouch(quick('regurgitate'),()=>ev("!document.querySelector('#graveTray').hidden"));
 const traySel='#graveChoices .grave-choice.tutorial-guide';
 assert.ok(await seen(traySel),'Ventre selection available separately from camp drawer');
 await playTouch(traySel,async()=>JSON.stringify(await boardGuide())===JSON.stringify(['d4']));
 await playTouch(sq('d4'),async()=>JSON.stringify(await boardGuide())===JSON.stringify(['d5']));
 await playTouch(sq('d5'),feedback);assert.ok(await noOverflow());
 await size(390,844);const nidus=registry.get('nidus');await lesson('nidus',nidus.steps.findIndex(s=>s.id==='nidus-passive'));
 await playTouch(sq('d5'),async()=>JSON.stringify(await boardGuide())===JSON.stringify(['d6']));
 await playTouch(sq('d6'),()=>ev("document.getElementById('promotion').open"));
 for(const [w,h] of [[980,420],[640,320]]){await landscape(w,h);assert.ok(await ev("document.getElementById('promotion').open&&document.getElementById('promotion').contains(document.activeElement)"),'promotion survives landscape');}
 assert.ok(await seen('#promoChoices button[value=n]'));
 await playTouch('#promoChoices button[value=n]',feedback);assert.ok(await noOverflow());
 assert.deepEqual(errors,[]);
 console.log('PASS mobile composite action + Nidus promotion, no JS exceptions');
}finally{socket?.close();chrome.kill();server.close();}
