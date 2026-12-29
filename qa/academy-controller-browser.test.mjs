import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import * as E from '../public/echiquier/engine.mjs';
import {loadAcademyRegistry,evaluateAcademyStep,ACADEMY_STORAGE_KEY} from '../public/echiquier/academy-core.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const registry=await loadAcademyRegistry();assert.equal(registry.list.length,67);
const squareId=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);
function solutionOf(s){const i=s.solution;return i&&squareId(i.from)&&squareId(i.to)&&!i.promotion&&['move','spell'].includes(i.kind)?i:null;}
function wrongMove(s){const g=s.createGame();for(const m of E.normalMoves(g)){const copy=s.createGame();if(!m.promotion&&E.playMove(copy,m.from,m.to)&&!evaluateAcademyStep(s,copy).ok)return m;}return null;}
const first=registry.list.find(l=>l.steps[0].learnerSide!=='b'&&solutionOf(l.steps[0])&&wrongMove(l.steps[0]));assert.ok(first,'Need one simple actual first module step with a plausible wrong move');
const bad=wrongMove(first.steps[0]),solution=solutionOf(first.steps[0]),tier=E.FRAME_TIERS.findIndex(t=>t.keys.includes(first.id))+1;
const root = path.resolve('public');
const requests = [];
const server = createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://127.0.0.1');
    requests.push({ method: req.method, path: u.pathname });
    let p = path.resolve(root, '.' + u.pathname);
    if (!p.startsWith(root + path.sep) && p !== root) { res.writeHead(403); res.end(); return; }
    if ((await fs.stat(p)).isDirectory()) p = path.join(p, 'index.html');
    const mime = {
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.mjs': 'text/javascript; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.webp': 'image/webp',
      '.json': 'application/json',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.txt': 'text/plain; charset=utf-8',
    };
    res.setHeader('content-type', mime[path.extname(p)] || 'application/octet-stream');
    res.end(await fs.readFile(p));
  } catch {
    res.writeHead(404);
    res.end();
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'relais-tutorial-qa-'));
const candidates = [
  process.env.CHROME_PATH,
  process.platform === 'win32' ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : '/usr/bin/google-chrome',
  process.platform === 'linux' ? '/usr/bin/chromium' : null,
].filter(Boolean);

let chromePath;
for (const p of candidates) {
  try { await fs.access(p); chromePath = p; break; } catch {}
}
if (!chromePath) {
  server.close();
  throw new Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
}

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--disable-background-networking',
  '--no-first-run',
  '--no-default-browser-check',
  '--remote-debugging-port=0',
  '--user-data-dir=' + profile,
  '--window-size=1280,920',
  'about:blank',
], { windowsHide: true, stdio: 'ignore' });

let socket;
try {
  let port;
  for (let i = 0; i < 80; i++) {
    try {
      port = (await fs.readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0];
      break;
    } catch {
      await wait(100);
    }
  }
  if (!port) throw new Error('CDP not ready');
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, fail) => { socket.onopen = ok; socket.onerror = fail; });

  let id = 0;
  const pending = new Map();
  const errors = [];
  socket.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const [ok, fail] = pending.get(m.id);
      pending.delete(m.id);
      m.error ? fail(new Error(JSON.stringify(m.error))) : ok(m.result);
    } else if (m.method === 'Runtime.exceptionThrown') {
      errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    }
  };
  const cdp = (method, params = {}) => new Promise((ok, fail) => {
    const n = ++id;
    pending.set(n, [ok, fail]);
    socket.send(JSON.stringify({ id: n, method, params }));
  });
  const ev = async expression => {
    const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  async function until(expr) {
    for (let i = 0; i < 120; i++) {
      if (await ev(expr)) return;
      await wait(50);
    }
    console.error('Academy timeout state',await ev(`({journey:document.getElementById('academyJourney')?.hidden,progress:document.getElementById('academyProgress')?.textContent,heading:document.getElementById('tutorialHeading')?.textContent,feedback:document.getElementById('tutorialFeedback')?.textContent})`),errors);throw new Error('Timeout: ' + expr);
  }
  const click = elId => ev(`document.getElementById(${JSON.stringify(elId)}).click()`);
  const select = (elId, v) => ev(`(()=>{const e=document.getElementById(${JSON.stringify(elId)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  const square = s => ev(`document.querySelector(${JSON.stringify('[data-square="' + s + '"]')}).click()`);
  const power = s => ev(`document.querySelector(${JSON.stringify('[data-spell="' + s + '"]')}).click()`);

  await cdp('Page.enable');await cdp('Runtime.enable');
  async function enterAcademy(){await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('journeyAcademy') && document.querySelector('#previewW .frame-identity')");await click('journeyAcademy');await until("document.getElementById('academyFrame').options.length>0");await select('academyTier','all');await ev("(()=>{const e=document.getElementById('academySearch');e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))})()");await until("document.getElementById('academyFrame').options.length===67&&!document.getElementById('openAcademyLesson').disabled");}
  async function choose(lesson){const tier=E.FRAME_TIERS.findIndex(t=>t.keys.includes(lesson.id))+1;await select('academyTier',String(tier));await ev("(()=>{const e=document.getElementById('academySearch');e.value="+JSON.stringify(E.FRAMES[lesson.id].name)+";e.dispatchEvent(new Event('input',{bubbles:true}))})()");await until("[...document.getElementById('academyFrame').options].some(o=>o.value==="+JSON.stringify(lesson.id)+")");await select('academyFrame',lesson.id);await click('openAcademyLesson');await until("!document.getElementById('tutorialBar').hidden && document.querySelectorAll('.square').length===64");}
  const modeNames={left:'Gauche',right:'Droite',haste:'Hâte',vitality:'Vitalité',file:'Colonne',rank:'Rangée',effigy:'Autoportrait',spring:'Tremplin',anvil:'Enclume',sirius:'Sirius',orion:'Orion',light:'Sanctuaire',blackhole:'Ergosphère'};
  const trayButton=idx=>ev("document.querySelectorAll('#graveChoices button')["+idx+"]?.click()");
  async function play(intent,step){
    if(intent.kind==='move'){await square(intent.from);await square(intent.to);assert.ok(!intent.promotion,'browser examples intentionally exclude promotion');return;}
    await power(intent.spellId);const f=intent.from,t=intent.to;if(f==='global')return;
    if(f.startsWith('mode:')){const mode=f.slice(5),name=modeNames[mode]||mode[0].toUpperCase()+mode.slice(1);const found=await ev("(()=>{const b=[...document.querySelectorAll('#graveChoices button:not(:disabled)')].find(x=>x.textContent.startsWith("+JSON.stringify(name)+"));if(!b)return false;b.click();return true;})()");assert.equal(found,true,'available mode '+mode);if(t!==f)await square(t);return;}
    if(f.startsWith('grave:')){const g=step.createGame(),idx=g.grave[g.chess.turn()].findIndex(x=>'grave:'+x.id===f);assert.ok(idx>=0);await trayButton(idx);await square(t);return;}
    if(f.startsWith('belly:')){const [,encoded,source]=f.split(':'),g=step.createGame(),entries=Object.values(g.offboard).filter(x=>x.owner===g.chess.turn()&&x.type==='belly'),idx=entries.findIndex(x=>encodeURIComponent(x.id)===encoded);assert.ok(idx>=0);await trayButton(idx);await square(source);await square(t);return;}
    if(f.includes(':')){for(const s of f.split(':').slice(1)){assert.ok(squareId(s),'unknown composite '+f);await square(s);}await square(t);return;}
    await square(f);await square(t); // Single-square effects commit on first click; lock ignores the second.
  }
  const progress=()=>ev("JSON.parse(localStorage.getItem("+JSON.stringify(ACADEMY_STORAGE_KEY)+")||'{\"modules\":{}}').modules");
  const isolated=()=>ev("(async()=>{const {openProfileAuthority,PROFILE_DATABASE}=await import('/echiquier/profile-authority.mjs?v=21.1');let authority=null;if((await indexedDB.databases()).some(x=>x.name===PROFILE_DATABASE)){const a=await openProfileAuthority({migration:'probe'});try{authority=await a.read()}finally{a.close()}}return {profile:localStorage.getItem('echiquier-du-neant.profile.v1'),replay:localStorage.getItem('echiquier-du-neant.ai-replay.v1'),authority}})()");
  await enterAcademy();await until("document.getElementById('profileBalance').textContent==='0'");const isolatedBefore=await isolated();assert.equal(isolatedBefore.authority.counter,0);await select('academyTier','5');assert.equal(await ev("document.getElementById('academyFrame').options.length"),5,'Anomalies available without progression');await select('academyTier','all');
  await choose(first);const heading=await ev("document.getElementById('tutorialHeading').textContent");assert.ok(heading.includes(E.FRAMES[first.id].name)&&heading.includes('1/'+first.steps.length));assert.equal(await ev("document.getElementById('aiReplayBar').hidden"),true);
  const initialHistory=await ev("document.getElementById('history').textContent");await play({kind:'move',from:bad.from,to:bad.to});await until("document.getElementById('tutorialFeedback').dataset.tone==='warn'");assert.equal(await ev("[...document.querySelectorAll('.square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true);assert.deepEqual(await progress(),{});
  await click('tutorialResetStep');await until("!document.querySelector('.square[aria-disabled=true]')");assert.equal(await ev("document.getElementById('history').textContent"),initialHistory);
  await play(solution,first.steps[0]);await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");assert.equal(await ev("document.getElementById('tutorialHeading').textContent"),heading,'keep successful position visible');assert.equal(await ev("document.getElementById('tutorialNext').hidden"),false);assert.equal(await ev("[...document.querySelectorAll('.square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true);assert.deepEqual((await progress())[first.id],[first.steps[0].id]);
  await click('tutorialResetAll');assert.match(await ev("document.getElementById('tutorialResetAll').textContent"),/Confirmer/);assert.deepEqual((await progress())[first.id],[first.steps[0].id],'first reset click must not erase validations');
  await click('tutorialNext');await until("document.getElementById('tutorialHeading').textContent.includes('2/"+first.steps.length+"')");assert.equal(await ev("document.querySelectorAll('.square[aria-disabled=true]').length"),0);
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(100);assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'),true,'mobile module layout');await cdp('Emulation.clearDeviceMetricsOverride');
  assert.equal(await ev("document.getElementById('abandon').disabled&&document.getElementById('drawOffer').disabled"),true,'no match settlement controls inside Academy');await click('abandon');await click('drawOffer');assert.equal(await ev("document.getElementById('abandonDialog').open||document.getElementById('drawDialog').open"),false);
  await click('restart');await until("document.getElementById('game').hidden&&!document.getElementById('setup').hidden&&!document.getElementById('academyJourney').hidden");assert.equal(await ev("document.getElementById('tutorialBar').hidden"),true);assert.deepEqual(await isolated(),isolatedBefore,'no profile/replay writes');
  await enterAcademy();await choose(first);await until("document.getElementById('tutorialHeading').textContent.includes('2/"+first.steps.length+"')");assert.deepEqual((await progress())[first.id],[first.steps[0].id]);await click('tutorialExit');
  const fixtures=registry.list.flatMap(l=>l.steps.map((s,i)=>({l,s,i}))),observers=fixtures.filter(x=>x.s.learnerSide==='b');
  async function targeted(target,label){assert.ok(target,label+' fixture absent');const {l,s,i}=target;
    // Test-only local profile: resume at the chosen exercise without pretending
    // to re-run all earlier exercises through the browser. The target itself is
    // completed exclusively through the ordinary visible board controls.
    await ev("(()=>{const key="+JSON.stringify(ACADEMY_STORAGE_KEY)+",data=JSON.parse(localStorage.getItem(key));data.modules["+JSON.stringify(l.id)+"]="+JSON.stringify(l.steps.slice(0,i).map(z=>z.id))+";localStorage.setItem(key,JSON.stringify(data));})()");
    await enterAcademy();await choose(l);const side=s.learnerSide??'w';assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),side,label+' learner arsenal');
    assert.ok((await ev("document.getElementById('tutorialHeading').textContent")).includes((i+1)+'/'+l.steps.length),label+' independent exercise');
    await play(s.solution,s);await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");assert.ok((await progress())[l.id].includes(s.id),label+' result validated');assert.equal(await ev("[...document.querySelectorAll('.square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true,label+' no extra action after even a free bonus');await click('tutorialExit');console.log('PASS browser target '+label+' '+l.id+'/'+s.id);
  }
  const pick=(frame,spell,extra=()=>true)=>fixtures.find(x=>x.l.id===frame&&x.s.solution?.spellId===spell&&extra(x.s.solution));
  for(const [frame,spell,extra] of [
    ['ember','inferno'],['wisp','reservoir',a=>a.from==='mode:haste'],['xaku','grasp'],['garuda','bloodletting'],['grendel','regurgitate'],['follie','sketch',a=>a.from==='mode:spring'],['siriusorion','sanctuary',a=>a.from==='mode:blackhole'],['nova','orbmove'],['protea','anchorRecall'],['follie','balloonPop'],
  ])await targeted(pick(frame,spell,extra),spell);
  assert.ok(observers.length,'observer exercises present');await targeted(observers.find(x=>x.s.solution.kind==='move'&&solutionOf(x.s)),'black observer move');
  await targeted(observers.find(x=>x.s.solution.spellId==='willoRecall'),'black observer bonus');
  for(const id of ['dagath','xaku','wukong','caliban'])await targeted(observers.find(x=>x.s.id===id+'-passive'),'P4 reactive passive '+id);
  assert.deepEqual(await isolated(),isolatedBefore);assert.deepEqual(errors,[],'no JavaScript exceptions');assert.ok(requests.every(r=>r.method==='GET'&&(r.path.startsWith('/echiquier/')||r.path==='/favicon.svg')),'only local static GET requests');
  console.log('PASS Académie Chrome : real module '+first.id+', tier/search, wrong/reset, explicit next, preserved state, mobile, reload persistence, '+observers.length+' observer steps in roster, no profile/replay writes');
} finally {try{socket?.close();}catch{}try{chrome.kill();}catch{}await new Promise(r=>server.close(r));await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
