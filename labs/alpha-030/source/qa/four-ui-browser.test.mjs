import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));

const fixtures={
 mag:`createFourPosition({board:{...K,e6:unit('e','p',true)},mode:'ffa',topology:'cross',turn:'s',kits:{s:'mag',e:'volt',n:'excalibur',w:'mag'},rapid:true})`,
 blind:`createFourPosition({board:{...K,e4:unit('s','r'),g5:unit('e','n'),f4:unit('s','p')},mode:'ffa',topology:'cross',turn:'s',kits:{s:'excalibur',e:'volt',n:'mag',w:'mag'},rapid:true})`,
 promotion:`createFourPosition({board:{...K,e10:unit('s','p',true)},mode:'ffa',topology:'cross',turn:'s'})`,
 ep:`createFourPosition({board:{...K,e4:{...unit('s','p',true),id:'south-pawn'},e2:{...unit('n','p',true),id:'north-pawn'},f4:unit('e','p',true)},mode:'ffa',topology:'cross',turn:'e',ep:{s:{owner:'s',pawnId:'south-pawn',square:'e4',passed:'e3'},n:{owner:'n',pawnId:'north-pawn',square:'e2',passed:'e3'}}})`,
 portal:`createFourPosition({board:{...K,e3:unit('s','r')},mode:'teams',topology:'archipelago',turn:'s'})`,
 links:`createFourPosition({board:{...K,e4:unit('s','r'),j5:unit('s','p')},mode:'teams',topology:'archipelago_links',turn:'s'})`,
 blockedLink:`createFourPosition({board:{...K,e4:unit('s','r'),j10:unit('n','n')},mode:'teams',topology:'archipelago_links',turn:'s'})`,
 terminal:`settleFourTurn(createFourPosition({topology:'cross',turn:'n',active:['s','n'],board:{h1:unit('s','k'),d14:unit('n','k'),d12:unit('s','r'),e12:unit('s','r'),k13:unit('n','n')}})).state`
};
const fixturePrelude=`import {mountFourUI} from './four-ui.mjs?v=25.0';import {createFourPosition,settleFourTurn} from '../four-engine.mjs?v=25.0';const unit=(seat,type,moved=false)=>({seat,type,moved});const K={h1:unit('s','k'),n8:unit('e','k'),g14:unit('n','k'),a7:unit('w','k')};`;
const remote=[];
const server=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1'),p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}
 let file=p;if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
 const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};
 res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');
 let body=await fs.readFile(file);const fixture=fixtures[u.searchParams.get('fixture')];
 if(fixture&&file.endsWith(path.join('four','index.html'))){
  body=body.toString('utf8').replace('<script type="module" src="./four-page.mjs?v=25.0"></script>',`<script type="module">${fixturePrelude}mountFourUI(document,{createGame:()=>${fixture}});</script>`);
 }
 res.end(body);
}catch{res.writeHead(404);res.end()}});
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
 const E=await import('../public/echiquier/four-engine.mjs');
 const q=JSON.stringify,cell=s=>'#four-board [data-square='+s+']';
 let touch=false;
 async function resize(width,height){touch=width<850;await cdp('Emulation.setDeviceMetricsOverride',{width,height,mobile:touch,deviceScaleFactor:1});await cdp('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:1});await wait(100);}
 async function press(sel){
  await ev(`document.querySelector(${q(sel)}).scrollIntoView({block:'center',inline:'center',behavior:'instant'})`);await wait(60);
  const p=await ev(`(()=>{const e=document.querySelector(${q(sel)}),r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return e.contains(document.elementFromPoint(x,y))?{x,y}:null})()`);
  assert.ok(p,'accessible target '+sel);
  if(touch){await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else {await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1});}
  await wait(60);
 }
 const noOverflow=()=>ev("document.documentElement.scrollWidth<=innerWidth+1");
 const ply=()=>ev("Number(document.getElementById('four-board').dataset.ply)");
 const turn=()=>ev("document.getElementById('four-board').dataset.turn");
 const boardView=()=>ev("Object.fromEntries([...document.querySelectorAll('#four-board .four-square')].filter(e=>e.dataset.piece).map(e=>[e.dataset.square,[e.dataset.seat,e.dataset.piece]]))");
 const expectedBoard=g=>Object.fromEntries(Object.entries(g.board).map(([s,p])=>[s,[p.seat??'neutral',p.type]]));
 const stateEq=async g=>{assert.equal(await ply(),g.ply);assert.equal(await turn(),g.turn??'');assert.deepEqual(await boardView(),expectedBoard(g));};
 async function setup({mode='ffa',topology='cross',firstSeat='s',fixture,kits}={}){
  await cdp('Page.navigate',{url:origin+'/echiquier/four/'+(fixture?'?fixture='+fixture:'')});
  await until("!document.getElementById('four-start')?.disabled&&!!document.getElementById('four-start')");
  await press('input[name=four-mode][value='+mode+'] + .choice-body');await press('input[name=four-map][value='+topology+'] + .choice-body'); await select('four-first',firstSeat);if(kits){await press('input[name=four-ruleset][value=starters] + .choice-body');for(const [seat,kit] of Object.entries(kits))await select('four-kit-'+seat,kit);}await press('#four-start');
  await until("!document.getElementById('four-game').hidden&&document.querySelectorAll('#four-board .four-row').length===14");
 }
 async function move(g,a){
  await press(cell(a.from));assert.ok(await ev(`document.querySelector(${q(cell(a.to))}).classList.contains('target')`),'intent target highlighted');
  await press(cell(a.to));
  if(a.promotion||a.enPassant&&await ev("document.getElementById('four-action-dialog').open")){
   const sel=a.promotion?'[data-promotion='+a.promotion+']':'[data-en-passant='+q(a.enPassant)+']';
   await press('#four-action-choices '+sel);
  }
  const out=E.applyFourAction(g,a);assert.ok(out.ok,JSON.stringify(a));await stateEq(out.state);return out.state;
 }
 await resize(1366,920);await setup();let g=E.newFourGame({mode:'ffa',topology:'cross',firstSeat:'s'});
 assert.equal(await ev("document.querySelectorAll('#four-board .four-square').length"),160);assert.equal(await ev("document.querySelectorAll('#four-board .void').length"),36);await stateEq(g);
 assert.equal(await ev("[...document.querySelectorAll('#four-board button')].filter(b=>b.tabIndex===0).length"),1);
 const first=await ev("[...document.querySelectorAll('#four-board button')].find(b=>b.tabIndex===0).dataset.square");
 await ev(`document.querySelector(${q(cell(first))}).focus()`);await key('ArrowUp','ArrowUp',38);
 assert.notEqual(await ev("document.activeElement.dataset.square"),first,'keyboard roves within the real cross grid');
 await resize(320,640);assert.ok(await noOverflow());assert.ok(await ev("document.getElementById('four-scroll').scrollWidth>document.getElementById('four-scroll').clientWidth"));assert.ok(await ev("document.querySelector('#four-board .four-square').getBoundingClientRect().width>=30"));
 await press('#four-overview');assert.ok(await ev("document.getElementById('four-scroll').scrollWidth<=document.getElementById('four-scroll').clientWidth+1"));await press('#four-overview');
 // Try an illegal click, then legal actions in each camp, through actual taps.
 await press(cell('d2'));await press(cell('e14'));assert.equal(await ply(),0);assert.ok(await ev("document.querySelector('[data-square=d2]').classList.contains('selected')"));
 await key('Escape','Escape',27);assert.ok(await ev("!document.querySelector('#four-board .selected')"));
 for(const a of [{kind:'move',from:'d2',to:'d4'},{kind:'move',from:'m4',to:'k4'},{kind:'move',from:'k13',to:'k11'},{kind:'move',from:'b11',to:'d11'}])g=await move(g,a);
 assert.equal(await turn(),'s');await resize(640,320);assert.ok(await noOverflow());await press('#four-overview');
 assert.ok(await ev("document.getElementById('four-board').getBoundingClientRect().height<=innerHeight-30"));
 await press('#four-change');assert.ok(await ev("document.getElementById('four-confirm').open"));await press('#four-confirm-no');assert.equal(await ply(),4);
 await press('#four-change');await press('#four-confirm-yes');assert.ok(await visible('four-setup'));
 console.log('PASS cross FFA, four turns, illegal refusal, keyboard, touch and landscape overview');
 // Team A/B identities; two attacks on the same rampart open its nine cells.
 await resize(844,390);await setup({mode:'teams',topology:'obstacles'});g=E.newFourGame({mode:'teams',topology:'obstacles',firstSeat:'s'});
 assert.equal(await ev("document.querySelectorAll('#four-board .obstacle').length"),36);assert.ok(await ev("document.getElementById('camp-s').textContent.includes('Équipe A')&&document.getElementById('camp-n').textContent.includes('Équipe A')&&document.getElementById('camp-w').textContent.includes('Équipe B')"));
 g=await move(g,{kind:'breach',from:'d1',to:'c1'});assert.equal(await ev("document.querySelector('[data-square=a1]').dataset.hp"),'1');
 for(let i=0;i<3;i++){const a=E.fourLegalActions(g).find(a=>a.kind==='move');g=await move(g,a);}
 assert.equal(g.turn,'s');g=await move(g,{kind:'breach',from:'d1',to:'c1'});
 assert.equal(await ev("document.querySelector('[data-square=a1]').dataset.cell"),'empty');assert.equal(await ev("document.querySelectorAll('#four-board .obstacle').length"),27);
 await press('#four-restart');await press('#four-confirm-yes');assert.equal(await ply(),0);assert.equal(await ev("document.querySelector('[data-square=a1]').dataset.hp"),'2');
 console.log('PASS teams and shared rempart HP, two distinct legal attacks, restart');
 await resize(390,844);await setup({fixture:'promotion'});
 assert.equal(await ev("document.querySelector('[data-square=e10]').dataset.piece"),'p');await press(cell('e10'));await press(cell('e11'));
 assert.ok(await ev("document.getElementById('four-action-dialog').open"));assert.equal(await ev("document.querySelectorAll('#four-action-choices [data-promotion]').length"),4);
 await key('Escape','Escape',27);assert.equal(await ply(),0);assert.ok(await ev("!document.getElementById('four-action-dialog').open"));
 await press(cell('e11'));await resize(640,320);assert.ok(await ev("document.getElementById('four-action-dialog').open"));await press('#four-action-choices [data-promotion=n]');assert.equal(await ev("document.querySelector('[data-square=e11]').dataset.piece"),'n');assert.equal(await ply(),1);
 await setup({fixture:'ep',firstSeat:'e'});
 await press(cell('f4'));await press(cell('e3'));assert.ok(await ev("document.getElementById('four-action-dialog').open"));
 assert.deepEqual((await ev("[...document.querySelectorAll('#four-action-choices button')].map(b=>b.dataset.enPassant)")).sort(),['north-pawn','south-pawn']);
 await press('#four-action-choices [data-en-passant=north-pawn]');assert.equal(await ev("document.querySelector('[data-square=e2]').dataset.piece"),'');assert.equal(await ev("document.querySelector('[data-square=e4]').dataset.seat"),'s');assert.equal(await ev("document.querySelector('[data-square=e3]').dataset.seat"),'e');
 console.log('PASS four promotion choices, Esc cancellation, resize while modal open, exact en passant ambiguity');
 if(E.FOUR_TOPOLOGIES.includes('ring')&&E.FOUR_TOPOLOGIES.includes('archipelago')){
  await resize(1280,920);await setup({topology:'ring'});
  assert.equal(await ev("document.querySelectorAll('#four-board .four-square').length"),144);
  assert.equal(await ev("document.querySelectorAll('#four-board .portal').length"),0);
  await setup({topology:'archipelago'});assert.equal(await ev("document.querySelectorAll('#four-board .four-square').length"),176);
  assert.equal(await ev("document.querySelectorAll('#four-board .portal').length"),16);
  await setup({topology:'archipelago',mode:'teams',fixture:'portal'});
  await press(cell('e3'));assert.ok(await ev("document.querySelector('[data-square=b1]').classList.contains('teleport')"));await press(cell('b1'));assert.equal(await ev("document.querySelector('[data-square=b1]').dataset.seat"),'s');assert.equal(await ev("document.querySelector('[data-square=e3]').dataset.piece"),'');assert.ok(await ev("document.getElementById('four-log').textContent.includes('portail')"));
  console.log('PASS Ring/Archipelago geometry + relay passage using real legal action');
 }
 if(E.FOUR_TOPOLOGIES.includes('archipelago_links')){
  await resize(390,844);await setup({topology:'archipelago_links',mode:'teams',fixture:'links'});
  assert.ok(await visible('four-links-legend'));assert.ok(await noOverflow());
  assert.equal(await ev("document.querySelectorAll('#four-board .portal-long').length"),8);assert.equal(await ev("document.querySelectorAll('#four-board .portal-refuge').length"),8);
  assert.equal(await ev("document.querySelector('[data-square=e4] .portal-mark').textContent"),'L');assert.equal(await ev("document.querySelector('[data-square=e3] .portal-mark').textContent"),'R');
  assert.match(await ev("document.querySelector('[data-square=e4]').getAttribute('aria-label')"),/Relais long.*j10.*Roi et pion exclus/);
  assert.match(await ev("document.querySelector('[data-square=e3]').getAttribute('aria-label')"),/Refuge.*b1.*Roi exclu/);
  await press(cell('j5'));assert.equal(await ev("document.querySelector('[data-square=d10]').classList.contains('teleport')"),false);
  await press(cell('e4'));assert.ok(await ev("document.querySelector('[data-square=j10]').classList.contains('teleport')"));await press(cell('j10'));
  assert.equal(await ply(),1);assert.equal(await ev("document.querySelector('[data-square=j10]').dataset.piece"),'r');assert.match(await ev("document.getElementById('four-log').textContent"),/Relais long/);
  await setup({topology:'archipelago_links',mode:'teams',fixture:'blockedLink'});await press(cell('e4'));
  assert.match(await ev("document.querySelector('[data-square=e4]').getAttribute('aria-label')"),/Sortie occupée/);assert.equal(await ev("document.querySelector('[data-square=j10]').classList.contains('teleport')"),false);
  console.log('PASS Archipel des relais: distinct L/R marks, semantic labels, pawn refusal, occupied exit, exact long teleport, mobile');
 }
 if(E.FOUR_TOPOLOGIES.includes('expedition')&&E.FOUR_TOPOLOGIES.includes('island_deployment')){
  await resize(390,844);
  for(const [topology,formation,main,detached,open,blocked] of [['expedition','10 + 6',10,6,160,0],['island_deployment','14 + 2',14,2,176,0]]){
   await setup({topology});g=E.newFourGame({topology,firstSeat:'s'});
   assert.equal(await ev("document.querySelectorAll('input[name=four-map]').length"),E.FOUR_TOPOLOGIES.length);
   assert.equal(await ev("document.querySelectorAll('#four-board .four-square:not(.obstacle)').length"),open);
   assert.equal(await ev("document.querySelectorAll('#four-board .obstacle').length"),blocked);await stateEq(g);
   assert.ok(await visible('four-formation'));assert.ok((await ev("document.getElementById('four-formation').textContent")).includes(formation));
   assert.match(await ev("document.getElementById('four-formation').textContent"),/Roque/);
   assert.ok(await noOverflow());assert.equal(await ev("document.querySelectorAll('.spawn-preview .mini-cell').length"),196*(E.FOUR_TOPOLOGIES.includes('archipelago_links')?3:2));
   const coords=(x,y,n)=>{for(let i=0;i<n;i++)[x,y]=[13-y,x];return String.fromCharCode(97+x)+(y+1)};
   const actual=await boardView();
   for(const [i,seat] of E.FOUR_SEATS.entries()){
    const outpost=topology==='expedition'?Array.from({length:6},(_,j)=>coords(3+j%3,3+Math.floor(j/3),i)):[coords(1,0,i),coords(0,1,i)];
    assert.equal(outpost.filter(s=>actual[s]?.[0]===seat).length,detached);
    assert.equal(Object.values(actual).filter(p=>p[0]===seat).length-detached,main);
   }
   if(topology==='island_deployment'){
    assert.equal(await ev("document.querySelectorAll('#four-board .portal').length"),16);
    const relay=E.fourLegalActions(g).find(a=>a.kind==='teleport');assert.ok(relay);g=await move(g,relay);
   }
  }
  console.log('PASS split-spawn deployment maps: 8 selector choices, 4 rotations, 10+6/14+2, geometry, relay action and explicit no-castling');
 }
 if(typeof E.fourPowerStatus==='function'){
  await resize(320,640);const kits={s:'volt',e:'mag',n:'excalibur',w:'volt'};
  await setup({kits});g=E.newFourGame({mode:'ffa',topology:'cross',firstSeat:'s',kits});await stateEq(g);
  assert.ok(await visible('four-cast'));assert.ok(await noOverflow());assert.equal(await ev("document.querySelectorAll('#four-arsenals details').length"),4);
  assert.equal(await ev("document.querySelector('[data-spell-id=shield]').disabled"),true);
  assert.equal(await ev("document.querySelector('[data-spell-id=speed]').disabled"),false);
  await press('[data-spell-id=speed]');assert.equal(await ev("document.querySelector('[data-spell-id=speed]').getAttribute('aria-pressed')"),'true');
  const speed=E.fourLegalActions(g).find(a=>a.kind==='spell'&&a.spellId==='speed');g=await move(g,speed);
  assert.ok((await ev("document.getElementById('four-power-s-speed').textContent")).includes('2/3'));
  assert.ok((await ev("document.getElementById('four-power-s-speed').textContent")).includes('Recharge 3'));
  assert.ok((await ev("document.getElementById('cast-title').textContent")).includes('Mag'));
  await setup({fixture:'mag'});await press('[data-spell-id=pull]');await press(cell('e6'));assert.ok(await ev("document.querySelector('[data-square=e4]').classList.contains('spell-target')"));
  await press(cell('e4'));assert.equal(await ev("document.querySelector('[data-square=e4]').dataset.seat"),'e');assert.equal(await ply(),1);
  await setup({fixture:'blind'});await press('[data-spell-id=blind]');await press(cell('e4'));await press(cell('g5'));assert.equal(await ply(),1);assert.ok(await ev("!!document.querySelector('[data-square=g5] .blind-mark')"));
  await resize(844,390);await setup();assert.ok(!await visible('four-cast'));assert.ok(!await visible('four-arsenals'));
  console.log('PASS local starters: exact kit selection, classic isolation, T/CD/charges, Volt speed, Mag hostile-source, Excalibur blind, mobile');
 }
 await setup({fixture:'terminal',firstSeat:'n'});
 assert.ok(await visible('four-result'));assert.match(await ev("document.getElementById('four-result-title').textContent"),/Sud/);
 assert.equal(await ev("document.querySelector('[data-square=k13]').dataset.seat"),'neutral');
 await press(cell('h1'));assert.equal(await ply(),0);
 assert.equal(await ev("Object.keys(localStorage).length"),0,'prototype no storage, no rewards');
 assert.deepEqual(errors,[]);
 console.log('PASS terminal sovereign elimination + neutral statue, no storage or JS errors');
}finally{socket?.close();chrome.kill();server.close();}
