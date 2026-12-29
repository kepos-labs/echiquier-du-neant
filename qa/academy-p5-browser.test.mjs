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
const E=await importFrom('engine.mjs'),{lessons}=await importFrom('academy-p5.mjs'),{ACADEMY_STORAGE_KEY}=await importFrom('academy-core.mjs');
assert.deepEqual(lessons.map(l=>l.id),E.FRAME_TIERS.at(-1).keys);
const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=JSON.stringify;
const requests=[],remote=[],errors=[];
const server=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1');requests.push({method:req.method,path:u.pathname});let p=path.resolve(root,'.'+u.pathname);
 if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');
 const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};
 res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p));
 }catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,profile=await fs.mkdtemp(path.join(os.tmpdir(),'void-academy-p5-chrome-')),proof=await fs.mkdtemp(path.join(os.tmpdir(),'void-academy-p5-proof-'));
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
 async function press(sel,{blocked=false}={}){
  let point;
  for(let attempt=0;attempt<15;attempt++){
   await ev(`document.querySelector(${q(sel)})?.scrollIntoView({block:'center',inline:'center',behavior:'instant'})`);await wait(75);
   point=await ev(`(()=>{const e=document.querySelector(${q(sel)});if(!e||(!${blocked}&&e.disabled)||e.hidden)return null;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return e.contains(document.elementFromPoint(x,y))?{x,y}:null;})()`);
   if(point&&!mobile){await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...point});await wait(100);if(!await ev(`document.querySelector(${q(sel)}).contains(document.elementFromPoint(${point.x},${point.y}))`))point=null;}
   if(point)break;
  }
  assert.ok(point,'visible unobstructed control '+sel);
  if(mobile){await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  else{await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});}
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
 let activeIntent=null,activeStep=null;
 // Independent P5 equivalence oracle: these selectors describe the same
 // row rotation or unordered endpoint pair, not arbitrary legal targets.
 const rowEquiv=new Set(['zephyr-tornado','zephyr-challenge-aegis']);
 const reverseEquiv=new Set(['follie-pleinair','grendel-nourish','koumei-kumihimo','koumei-stasis','koumei-challenge-barrage']);
 function alternatives(step){const i=step.solution;if(rowEquiv.has(step.id))return [...'bcdefgh'].map(f=>({...i,to:f+'4'}));if(reverseEquiv.has(step.id))return [{...i,from:i.to,to:i.from}];return [];}

 const state=()=>ev(`({history:document.querySelector('#history').textContent,progress:localStorage.getItem(${q(ACADEMY_STORAGE_KEY)}),board:[...document.querySelectorAll('#board .square')].map(b=>[b.dataset.square,b.className,b.getAttribute('aria-disabled'),b.querySelector('.piece')?.dataset.kind,b.querySelector('.piece')?.className]),guide:[...document.querySelectorAll('.tutorial-guide')].map(e=>[e.id,e.dataset.square,e.dataset.spell,e.dataset.mode,e.value,e.textContent])})`);
 async function guide(sel,{probe=true}={}){
  assert.equal(await ev(`(()=>{const e=document.querySelector(${q(sel)});return !!e&&e.classList.contains('tutorial-guide')&&!e.disabled&&e.getAttribute('aria-disabled')!=='true';})()`),true,'next control guided and enabled '+sel);
  const target=await ev(`document.querySelector(${q(sel)})?.dataset.square??null`),allowed=target?[target]:[];
  if(target&&rowEquiv.has(activeStep?.id)&&target===activeIntent.to)allowed.push(...alternatives(activeStep).map(i=>i.to));
  if(target&&reverseEquiv.has(activeStep?.id)&&target===activeIntent.from&&!(await ev("document.querySelectorAll('#board .square.selected').length")))allowed.push(activeIntent.to);
  assert.deepEqual((await ev("[...document.querySelectorAll('#board .square.tutorial-guide')].map(b=>b.dataset.square)")).sort(),[...new Set(allowed)].sort(),'exact approved guided board sources/targets');
  const cells=await ev(`([...document.querySelectorAll('#board .square')].filter(b=>!${q(allowed)}.includes(b.dataset.square)&&!b.classList.contains('selected')&&(!b.classList.contains('tutorial-blocked')||b.getAttribute('aria-disabled')!=='true'||b.classList.contains('tutorial-guide'))).map(b=>b.dataset.square))`);
  assert.deepEqual(cells,[],'other non-selected squares blocked');
  assert.deepEqual(await ev(`([...document.querySelectorAll('#board .square.tutorial-guide')].filter(b=>b.getAttribute('aria-disabled')==='true'||b.classList.contains('tutorial-blocked')).map(b=>b.dataset.square))`),[],'each approved alternate enabled');
  const powers=await ev(`([...document.querySelectorAll('#powers button[data-spell],#quickbar button[data-spell]')].map(b=>({id:b.dataset.spell,guide:b.classList.contains('tutorial-guide'),disabled:b.disabled})))`);
  assert.ok(powers.length>=6);
  for(const p of powers)if(activeIntent?.kind==='spell'&&p.id===activeIntent.spellId){assert.equal(p.guide,true,'expected power guide card and quickbar');assert.equal(p.disabled,false);}else{assert.equal(p.guide,false);assert.equal(p.disabled,true,'unrequested power '+p.id);}
  const choices=await ev(`(()=>{const expected=document.querySelector(${q(sel)});return [...document.querySelectorAll('#graveChoices button,#promoChoices button')].filter(b=>b.getClientRects().length&&b!==expected&&(b.classList.contains('tutorial-guide')||(!b.disabled&&b.getAttribute('aria-pressed')!=='true'))).map(b=>b.textContent)})()`);
  assert.deepEqual(choices,[],'unrequested visible options disabled');
  if(!probe)return;
  const before=await state();const blocked=await ev(`(()=>{const b=document.querySelector('#board .square.tutorial-blocked[aria-disabled=true]');if(!b)return null;b.click();document.querySelector('#powers button[data-spell]:disabled')?.click();document.querySelector('#graveChoices button:disabled,#promoChoices button:disabled')?.click();return b.dataset.square;})()`);
  assert.ok(blocked,'blocked alternative exists');assert.deepEqual(await state(),before,'blocked action is a no-op, guide/selection intact');
 }
 async function guidedPress(sel,opts){await guide(sel,opts);await press(sel);}
 async function choose(key,label){
  await until("!document.getElementById('graveTray').hidden");
  const index=await ev(`Array.from(document.querySelectorAll('#graveChoices button')).findIndex(b=>!b.disabled&&(b.dataset.mode===${q(key)}||b.dataset.choice===${q(key)}||(!b.dataset.mode&&!b.dataset.choice&&b.textContent.trim().includes(${q(label)}))))`);
  assert.ok(index>=0,'Option visible '+key);await guidedPress('#graveChoices button:nth-of-type('+(index+1)+')');
 }
 // A touch preview is not a commit; if still guided, retap the same target.
 async function commit(sel){const before=await history();await guidedPress(sel);if(mobile&&await history()===before&&await ev(`document.querySelector(${q(sel)})?.classList.contains('tutorial-guide')&&!document.querySelector('#promotion').open`))await guidedPress(sel,{probe:false});}
 const label={left:'Gauche',right:'Droite',effigy:'Autoportrait',spring:'Tremplin',anvil:'Enclume',sirius:'Sirius',orion:'Orion',light:'Sanctuaire',blackhole:'Ergosph\u00e8re'};
 async function play(i,step){
  activeIntent=i;activeStep=step;
  if(i.kind==='move'){await guidedPress(square(i.from));await commit(square(i.to));return;}
  if(i.from==='global'){await commit(power(i.spellId));return;}
  await guidedPress(power(i.spellId));
  if(i.from.startsWith('mode:')){const mode=i.from.slice(5);await choose(mode,label[mode]);await commit(square(i.to));return;}
  if(i.from.startsWith('belly:')){const [,key,launcher]=i.from.split(':');await choose('belly:'+key,decodeURIComponent(key).split(':').at(-1));await guidedPress(square(launcher));await commit(square(i.to));return;}
  if(i.from!==i.to){await guidedPress(square(i.from));await commit(square(i.to));return;}
  if(E.isSingleSpell(i.spellId)||i.spellId==='clash')await commit(square(i.to));else {await guidedPress(square(i.from));await commit(square(i.to));}
 }
 async function size(isMobile){mobile=isMobile;await cdp('Emulation.setDeviceMetricsOverride',{width:mobile?390:1280,height:mobile?844:920,deviceScaleFactor:1,mobile});await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});await wait(150);}
 async function enter(lesson){
  await cdp('Page.navigate',{url:origin+'/echiquier/'});await until(isVisible('#journeyAcademy'));await press('#journeyAcademy');
  await until("document.getElementById('academyFrame').options.length>0");await select('academyTier','5');await until("document.getElementById('academyFrame').options.length===5");
  await ev("(()=>{const e=document.getElementById('academySearch');e.value="+q(E.FRAMES[lesson.id].name)+";e.dispatchEvent(new Event('input',{bubbles:true}))})()");
  await until("[...document.getElementById('academyFrame').options].some(o=>o.value==="+q(lesson.id)+")");await select('academyFrame',lesson.id);await press('#openAcademyLesson');
  await until("!document.getElementById('tutorialBar').hidden&&document.querySelectorAll('#board .square').length===64");
 }
 function engineAction(g,i){return i.kind==='move'?E.playMove(g,i.from,i.to,i.promotion):E.playSpell(g,i.spellId,i.from,i.to);}
 function wrongMove(step){for(const m of E.normalMoves(step.createGame())){const g=step.createGame();if((step.solution.kind==='spell'||m.from!==step.solution.from)&&!m.promotion&&E.playMove(g,m.from,m.to)&&!step.verify(g).ok)return m;}return null;}
 async function board(g){
  const cells=await ev("[...document.querySelectorAll('#board .square')].map(b=>({sq:b.dataset.square,occupied:b.classList.contains('occupied'),kind:b.querySelector('.piece')?.dataset.kind??null,color:b.querySelector('.piece')?.classList.contains('w')?'w':b.querySelector('.piece')?.classList.contains('b')?'b':null,terrain:[...b.classList].filter(x=>x.startsWith('terrain-')).map(x=>x.slice(8)).sort(),balloon:b.classList.contains('balloon-reserved'),stunned:b.classList.contains('stunned')})).sort((a,b)=>a.sq.localeCompare(b.sq))");
  const expected=E.SQ.map(s=>({sq:s,occupied:!!g.chess.get(s),color:g.chess.get(s)?.color??null,kind:E.logicalPiece(g,s)?.kind??null,terrain:g.terrain[s]?[g.terrain[s].kind]:[],balloon:Object.values(g.offboard).some(x=>x.type==='balloon'&&x.square===s),stunned:Boolean(E.stunnedAt(g,s))})).sort((a,b)=>a.sq.localeCompare(b.sq));
  assert.deepEqual(cells,expected,'Visible board independently matches executed engine effect: '+current);
  assert.equal(await history(),g.log.length,'history action count');
  if(g.frames.w==='grendel'){const count=Object.values(g.offboard).filter(x=>x.type==='belly'&&x.owner==='w').length;assert.ok((await ev("document.querySelector('#playerW').textContent")).includes('Ventre '+count+'/2'),'Grendel visible belly count');}
  if(g.frames.w==='koumei'){const last=[...g.log].reverse().find(x=>x.color==='w'&&x.dice);if(last)assert.ok((await ev("document.querySelector('#history').textContent")).includes('D\u00e9s '+last.dice.join('-')+' ('+last.dice.reduce((a,b)=>a+b,0)+')'),'Koumei exact dice reveal');}

 }
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('journeyAcademy')");const isolatedBefore=await isolated();
 let solved=0;
 for(const lesson of lessons){
  // Tough modes/bonus paths on touch; remaining anomalies on real desktop mouse.
  await size(['follie','grendel'].includes(lesson.id));current=lesson.id+'/enter';await enter(lesson);assert.equal(await ev("document.getElementById('aiReplayBar').hidden"),true);
  for(const [index,step] of lesson.steps.entries()){
   current=lesson.id+'/'+step.id;
   await until("document.getElementById('tutorialStepTitle').textContent.includes("+q(step.title)+")");
   assert.equal(await ev('document.documentElement.scrollWidth<=innerWidth+1'),true,'no horizontal overflow '+current);
   const expected=step.createGame();await board(expected);
   if(index===0){const wrong=wrongMove(step);assert.ok(wrong,'module has legal wrong action');
    const sel=square(wrong.from);assert.equal(await ev(`document.querySelector(${q(sel)}).getAttribute('aria-disabled')`),'true','wrong legal source blocked');
    const before=await state();await press(sel,{blocked:true});assert.deepEqual(await state(),before,'wrong physical action blocked without board/history/progress changes');await board(expected);
    assert.ok(!(await done())[lesson.id]?.includes(step.id));assert.ok(await ev("document.querySelector('#board .square[aria-disabled=false].tutorial-guide')||document.querySelector('#board .square:not([aria-disabled=true]).tutorial-guide')||document.querySelector('#powers .tutorial-guide:not(:disabled)')"),'still actionable without reset');
   }
   const solve=step.solution;assert.ok(engineAction(expected,solve));assert.equal(step.verify(expected).ok,true);for(const alt of alternatives(step)){const alternate=step.createGame();assert.ok(engineAction(alternate,alt),'equivalent legal ' + JSON.stringify(alt));assert.equal(step.verify(alternate).ok,true,'equivalent effect verified');}
   await play(solve,step);await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");await board(expected);assert.equal(await ev("document.querySelectorAll('.tutorial-guide').length"),0,'no guidance after validation');activeIntent=null;activeStep=null;
   assert.ok((await done())[lesson.id]?.includes(step.id),'real effect recorded as complete');assert.equal(await ev("[...document.querySelectorAll('#board .square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true);
   if(step.id.includes('challenge')||step.id.includes('sketch-')||step.id.includes('regurgitate'))await proofShot((mobile?'touch-':'desktop-')+step.id);
   solved++;console.log('PASS',mobile?'touch':'mouse',current);
   if(index<lesson.steps.length-1)await press('#tutorialNext');
  }
  assert.equal((await done())[lesson.id].length,lesson.steps.length);await press('#tutorialExit');await until("document.getElementById('game').hidden&&document.getElementById('tutorialBar').hidden");assert.deepEqual(await isolated(),isolatedBefore);
 }
 assert.equal(solved,lessons.reduce((n,l)=>n+l.steps.length,0));
 assert.deepEqual(errors,[],'no JavaScript exceptions');assert.deepEqual(remote,[],'no external traffic');
 assert.ok(requests.every(r=>r.method==='GET'&&(r.path.startsWith('/echiquier/')||r.path==='/favicon.svg')),'only local static GET requests');
 console.log('PASS all '+solved+' P5 exercises via actual mouse/touch, board+status+history, guided controls, blocked wrong actions without reset, completion and isolation. Proof: '+proof);
} catch(error){console.error('FAIL '+current+'; proof: '+proof);await debug().catch(()=>{});throw error;}
finally{try{socket?.close();}catch{}try{chrome?.kill();}catch{}await new Promise(r=>server.close(r));await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
