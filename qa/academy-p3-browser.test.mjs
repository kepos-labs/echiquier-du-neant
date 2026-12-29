import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';

// Read-only browser recipe against a supplied candidate checkout. Engine data
// is used as an independent expected-state oracle; the page only receives
// ordinary pointer/touch/select actions. Do not copy or patch the candidate.
const checkout=path.resolve(process.argv[2]||'.');
const root=path.join(checkout,'public');
const importFrom=p=>import(pathToFileURL(path.join(root,'echiquier',p)).href);
const E=await importFrom('engine.mjs'),{lessons}=await importFrom('academy-p3.mjs'),{ACADEMY_STORAGE_KEY}=await importFrom('academy-core.mjs');
assert.deepEqual(lessons.map(l=>l.id),E.FRAME_TIERS[2].keys);
const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=JSON.stringify;
const requests=[],remote=[],errors=[];
const server=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');requests.push({method:req.method,path:u.pathname});let p=path.resolve(root,'.'+u.pathname);
 if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');
 const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};
 res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p));
 }catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,profile=await fs.mkdtemp(path.join(os.tmpdir(),'void-academy-p3-chrome-')),proof=await fs.mkdtemp(path.join(os.tmpdir(),'void-academy-p3-proof-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;for(const p of candidates){try{await fs.access(p);chromePath=p;break;}catch{}}
let chrome,socket;let current='startup',mobile=false,debug=async()=>{};
try{
 assert.ok(chromePath,'Chrome/Chromium required');
 chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});
 let port;for(let i=0;i<80;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await wait(100);}}
 assert.ok(port,'CDP available');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});
 let seq=0;const pending=new Map();socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result);}else if(m.method==='Runtime.exceptionThrown'){errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);}else if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url)&&!m.params.request.url.startsWith(origin+'/'))remote.push(m.params.request.url);};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const id=++seq;pending.set(id,[ok,fail]);socket.send(JSON.stringify({id,method,params}));});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 async function until(expression){for(let i=0;i<140;i++){if(await ev(expression))return;await wait(50);}throw Error('Timeout '+current+': '+expression);}
 const isVisible=sel=>'(()=>{const e=document.querySelector('+q(sel)+');return !!e&&!!e.getClientRects().length&&!e.disabled})()';
 async function press(sel,allowBlocked=false){
  await until(allowBlocked?'(()=>{const e=document.querySelector('+q(sel)+');return !!e&&!!e.getClientRects().length})()':isVisible(sel));
  const point=await ev('(()=>{const e=document.querySelector('+q(sel)+');e.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});const r=e.getBoundingClientRect();const x=r.x+r.width/2,y=r.y+r.height/2;const top=document.elementFromPoint(x,y);return {x,y,hit:top===e||e.contains(top),top:top?.outerHTML.slice(0,200)}})()');
  assert.ok(allowBlocked||point.hit,'Pointer target obstructed: '+sel+' by '+point.top);
  const {x,y}=point;
  if(mobile){await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else {await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});await cdp('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});}
  await wait(60);
 }
 const select=(id,v)=>ev('(()=>{const e=document.getElementById('+q(id)+');e.value='+q(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');
 const square=s=>'#board [data-square="'+s+'"]';
 const power=s=>(mobile?'#quickbar':'#powers')+' button[data-spell="'+s+'"]';
 const history=()=>ev("document.querySelectorAll('#history li:not(.empty)').length");
 const done=()=>ev('JSON.parse(localStorage.getItem('+q(ACADEMY_STORAGE_KEY)+')||\'{"modules":{}}\').modules');
 const isolated=()=>ev("({profile:localStorage.getItem('echiquier-du-neant.profile.v1'),replay:localStorage.getItem('echiquier-du-neant.ai-replay.v1')})");
 async function proofShot(name){await wait(250);const raw=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(proof,name+'.png'),Buffer.from(raw.data,'base64'));}
 debug=async()=>{await proofShot('failure');console.error('UI state:',await ev("({heading:document.getElementById('tutorialHeading')?.textContent,title:document.getElementById('tutorialStepTitle')?.textContent,feedback:document.getElementById('tutorialFeedback')?.textContent,tone:document.getElementById('tutorialFeedback')?.dataset.tone,hint:document.getElementById('boardHint')?.textContent,history:document.getElementById('history')?.innerText,selected:[...document.querySelectorAll('.square.selected')].map(e=>e.dataset.square),targets:[...document.querySelectorAll('.square.target')].map(e=>e.dataset.square),locked:!!document.querySelector('.square[aria-disabled=true]')})"));};
 // Assert the real next action cue before each input, and that no off-guide
 // square can be activated. The visible controls can be duplicated by the
 // responsive arsenal, but both must agree.
 async function assertGuide(sel){
  await until(isVisible(sel));
  assert.equal(await ev('(()=>{const e=document.querySelector('+q(sel)+');return e.classList.contains("tutorial-guide")&&!e.disabled&&e.getAttribute("aria-disabled")!=="true"})()'),true,'Next interaction must be guided: '+current+' '+sel);
  assert.equal(await ev("[...document.querySelectorAll('#board .square')].every(b=>b.classList.contains('tutorial-guide')?b.getAttribute('aria-disabled')!=='true'&&!b.classList.contains('tutorial-blocked'):b.classList.contains('selected')&&b.getAttribute('aria-disabled')!=='true'||b.getAttribute('aria-disabled')==='true'&&b.classList.contains('tutorial-blocked'))"),true,'Every square is either guided and enabled or blocked: '+current);
  assert.equal(await ev("[...document.querySelectorAll('#powers button[data-spell],#quickbar button[data-spell],#graveChoices button')].every(b=>b.disabled||b.classList.contains('tutorial-guide')||b.getAttribute('aria-pressed')==='true')"),true,'Unexpected spell/mode choices disabled: '+current);
 }
 async function guided(sel){await assertGuide(sel);await press(sel);}
 const guideSnapshot=()=>ev("({squares:[...document.querySelectorAll('#board .square.tutorial-guide')].map(b=>b.dataset.square),powers:[...document.querySelectorAll('#powers button.tutorial-guide,#quickbar button.tutorial-guide')].map(b=>b.dataset.spell),choices:[...document.querySelectorAll('#graveChoices button.tutorial-guide')].map(b=>b.dataset.mode||b.textContent),history:document.getElementById('history').textContent,title:document.getElementById('tutorialStepTitle').textContent,tone:document.getElementById('tutorialFeedback').dataset.tone,resetEmphasis:document.getElementById('tutorialResetStep').classList.contains('is-emphasized'),next:document.getElementById('tutorialNext').hidden})");
 async function blocked(sel,g){
  assert.ok(await ev('(()=>{const e=document.querySelector('+q(sel)+');return !!e&&(e.disabled||e.getAttribute("aria-disabled")==="true")&&!e.classList.contains("tutorial-guide")})()'),'Off-guide action disabled: '+current+' '+sel);
  const progress=await done(),before=await guideSnapshot();
  await press(sel,true);
  await board(g);
  assert.deepEqual(await done(),progress,'blocked gesture did not advance progress');
  const after=await guideSnapshot();
  assert.deepEqual({...after,tone:before.tone},{...before},'blocked gesture did not change guide, journal or stage');
  assert.equal(after.next,true,'blocked gesture never reveals next step');assert.equal(after.resetEmphasis,false,'blocked gesture never requests reset');
 }
 async function choose(label,mode=null){
  await until("!document.getElementById('graveTray').hidden");
  const labels=Array.isArray(label)?label:[label],index=await ev("(()=>{const buttons=[...document.querySelectorAll('#graveChoices button')],mode="+q(mode)+",labels="+q(labels)+";const direct=mode?buttons.findIndex(b=>!b.disabled&&(b.dataset.mode===mode||b.dataset.mode==='mode:'+mode)):-1;return direct>=0?direct:buttons.findIndex(b=>!b.disabled&&labels.some(x=>b.textContent.trim().includes(x)));})()");
  assert.ok(index>=0,'Option visible '+labels.join('/'));await guided('#graveChoices button:nth-of-type('+(index+1)+')');
 }
 // Touch previews must not silently play; final touch is deliberately
 // confirmed a second time only if the first did not commit.
 async function commit(sel){const before=await history();await guided(sel);if(mobile&&await history()===before&&await ev('(()=>{const e=document.querySelector('+q(sel)+');return !!e&&e.classList.contains("tutorial-guide")&&!e.disabled&&e.getAttribute("aria-disabled")!=="true"})()'))await guided(sel);}
 const label={haste:'Hâte',vitality:'Vitalité',slow:['Slow','Ralentir'],speed:['Speed','Accélérer'],file:'Colonne',rank:'Rangée',left:'Gauche',right:'Droite',effigy:'Autoportrait',spring:'Tremplin',anvil:'Enclume',sirius:'Sirius',orion:'Orion',light:'Sanctuaire',blackhole:'Ergosphère'};
 async function play(i,step){
  if(i.kind==='move'){await guided(square(i.from));await commit(square(i.to));return;}
  if(i.from==='global'){await commit(power(i.spellId));return;}
  await guided(power(i.spellId));
  if(current==='ember/ember-fireball'){const bad=await ev("[...document.querySelectorAll('#board .square.tutorial-blocked')].find(b=>!b.classList.contains('occupied'))?.dataset.square");assert.ok(bad);await blocked(square(bad),step.createGame());}
  if(i.from.startsWith('mode:')){const before=await history();await choose(label[i.from.slice(5)],i.from.slice(5));if(i.to!==i.from&&await history()===before)await commit(square(i.to));return;}
  if(i.from.startsWith('grave:')){const g=step.createGame(),idx=g.grave[g.chess.turn()].findIndex(x=>'grave:'+x.id===i.from);assert.ok(idx>=0);await guided('#graveChoices button:nth-of-type('+(idx+1)+')');await commit(square(i.to));return;}
  if(i.from.includes(':')&&!i.from.startsWith('belly:')){for(const sq of i.from.split(':').slice(1))await guided(square(sq));await commit(square(i.to));return;}
  if(i.from.startsWith('belly:')){const [,key,launcher]=i.from.split(':');await choose(decodeURIComponent(key).split(':').at(-1));await guided(square(launcher));await commit(square(i.to));return;}
  if(i.from!==i.to){await guided(square(i.from));await commit(square(i.to));return;}
  if(E.isSingleSpell(i.spellId)||i.spellId==='clash')await commit(square(i.to));else {await guided(square(i.from));await commit(square(i.to));}
 }
 async function size(isMobile){mobile=isMobile;await cdp('Emulation.setDeviceMetricsOverride',{width:mobile?390:1280,height:mobile?844:920,deviceScaleFactor:1,mobile});await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});await wait(150);}
 async function enter(lesson){
  await cdp('Page.navigate',{url:origin+'/echiquier/'});await until(isVisible('#journeyAcademy'));await press('#journeyAcademy');
  await until("document.getElementById('academyFrame').options.length>0");await select('academyTier','3');await until("document.getElementById('academyFrame').options.length===24");
  await ev("(()=>{const e=document.getElementById('academySearch');e.value="+q(E.FRAMES[lesson.id].name)+";e.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await until("[...document.getElementById('academyFrame').options].some(o=>o.value==="+q(lesson.id)+")");await select('academyFrame',lesson.id);await press('#openAcademyLesson');
  await until("!document.getElementById('tutorialBar').hidden&&document.querySelectorAll('#board .square').length===64");
 }
 function engineAction(g,i){return i.kind==='move'?E.playMove(g,i.from,i.to,i.promotion):E.playSpell(g,i.spellId,i.from,i.to);}
 function wrongMove(step){for(const m of E.normalMoves(step.createGame())){const g=step.createGame();if(!m.promotion&&E.playMove(g,m.from,m.to)&&!step.verify(g).ok)return {kind:'move',from:m.from,to:m.to};}return null;}
 async function board(g){
  const cells=await ev("[...document.querySelectorAll('#board .square')].map(b=>({sq:b.dataset.square,occupied:b.classList.contains('occupied'),kind:b.querySelector('.piece')?.dataset.kind??null,color:b.querySelector('.piece')?.classList.contains('w')?'w':b.querySelector('.piece')?.classList.contains('b')?'b':null,terrain:[...b.classList].filter(x=>x.startsWith('terrain-')).map(x=>x.slice(8)).sort(),balloon:b.classList.contains('balloon-reserved'),stunned:b.classList.contains('stunned')})).sort((a,b)=>a.sq.localeCompare(b.sq))");
  const expected=E.SQ.map(s=>({sq:s,occupied:!!g.chess.get(s),color:g.chess.get(s)?.color??null,kind:E.logicalPiece(g,s)?.kind??null,terrain:g.terrain[s]?[g.terrain[s].kind]:[],balloon:Object.values(g.offboard).some(x=>x.type==='balloon'&&x.square===s),stunned:Boolean(E.stunnedAt(g,s))})).sort((a,b)=>a.sq.localeCompare(b.sq));
  assert.deepEqual(cells,expected,'Visible board independently matches executed engine effect: '+current);
  assert.equal(await history(),g.log.length,'history action count');
 }
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('journeyAcademy')");const isolatedBefore=await isolated();
 let solved=0;
 const selected=process.env.ACADEMY_P3_FRAME?lessons.filter(l=>l.id===process.env.ACADEMY_P3_FRAME):process.env.ACADEMY_P3_START?lessons.slice(lessons.findIndex(l=>l.id===process.env.ACADEMY_P3_START)):lessons;assert.ok(selected.length,'At least one actual P3 module selected');
 for(const lesson of selected){
  // Tough modes/bonus paths on touch; remaining anomalies on real desktop mouse.
  await size(['ember','wisp','lavos','gara','narin','octavia'].includes(lesson.id));current=lesson.id+'/enter';await enter(lesson);assert.equal(await ev("document.getElementById('aiReplayBar').hidden"),true);
  for(const [index,step] of lesson.steps.entries()){
   current=lesson.id+'/'+step.id;
   await until("document.getElementById('tutorialStepTitle').textContent.includes("+q(step.title)+")");
   assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth+1'),true,'no horizontal overflow '+current);
   const expected=step.createGame();assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),step.learnerSide||'w','learner arsenal follows observed side');await board(expected);
   if(index===0){
    const wrong=wrongMove(step);assert.ok(wrong,'module has legal wrong action');
    assert.equal(step.expectedMode,'spell','first stage demonstrates a power');
    await blocked(square(wrong.from),expected);
    await blocked(square(wrong.to),expected);
    const incorrectPower=await ev("[...document.querySelectorAll("+q(mobile?'#quickbar button[data-spell]':'#powers button[data-spell]')+")].find(b=>b.dataset.spell!=="+q(step.expectedSpell)+")?.dataset.spell");
    if(incorrectPower)await blocked(power(incorrectPower),expected);
    assert.ok(!(await done())[lesson.id]?.includes(step.id));
   }
   if(step.id==='nova-molecular'){
    await guided(power('molecular'));await until("!document.getElementById('graveTray').hidden");
    const buttons=await ev("[...document.querySelectorAll('#graveChoices button')].map(b=>({mode:b.dataset.mode??null,label:b.textContent.trim(),disabled:b.disabled}))");
    assert.deepEqual(buttons,[{mode:'slow',label:'Ralentir',disabled:false},{mode:'speed',label:'Accélérer',disabled:true}]);
    // Speedva is a legal alternative, but the exercise explicitly asks Slowva.
    const wrong=step.createGame();assert.ok(E.playSpell(wrong,'molecular','mode:speed','mode:speed'));assert.equal(step.verify(wrong).ok,false);
    await blocked('#graveChoices button[data-mode="speed"]',expected);
    console.log('PASS Nova mode labels and actual Speedva blockade:',JSON.stringify(buttons));
   }
   const solve=step.solution;assert.ok(engineAction(expected,solve));assert.equal(step.verify(expected).ok,true);
   if(step.id==='nova-molecular')await choose('Ralentir','slow');else await play(solve,step);await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");await board(expected);
   assert.ok((await done())[lesson.id]?.includes(step.id),'real effect recorded as complete');assert.equal(await ev("[...document.querySelectorAll('#board .square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true);
   if(index===lesson.steps.length-1||step.learnerSide==='b'&&step.expectedMode==='spell')await proofShot((mobile?'touch-':'desktop-')+step.id);
   solved++;console.log('PASS',mobile?'touch':'mouse',current);
   if(index<lesson.steps.length-1)await press('#tutorialNext');
  }
  assert.equal((await done())[lesson.id].length,lesson.steps.length);await press('#tutorialExit');await until("document.getElementById('game').hidden&&document.getElementById('tutorialBar').hidden");assert.deepEqual(await isolated(),isolatedBefore);
 }
 assert.equal(solved,selected.reduce((n,l)=>n+l.steps.length,0));
 assert.deepEqual(errors,[],'no JavaScript exceptions');assert.deepEqual(remote,[],'no external traffic');
 assert.ok(requests.every(r=>r.method==='GET'&&(r.path.startsWith('/echiquier/')||r.path==='/favicon.svg')),'only local static GET requests');
 console.log('PASS all '+solved+' P3 exercises via actual mouse/touch, board+status+history, off-guide gestures refused without reset, completion and isolation. Proof: '+proof);
} catch(error){console.error('FAIL '+current+'; proof: '+proof);await debug().catch(()=>{});throw error;}
finally{try{socket?.close();}catch{}try{chrome?.kill();}catch{}await new Promise(r=>server.close(r));await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
