import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import * as E from '../public/echiquier/engine.mjs';
import {loadAcademyRegistry,ACADEMY_STORAGE_KEY} from '../public/echiquier/academy-core.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const registry=await loadAcademyRegistry();assert.equal(registry.list.length,67);
const squareId=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);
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
  throw new Error('Chrome/Chromium non trouvÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©. DÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã¢â‚¬Â ÃƒÂ¢Ã¢â€šÂ¬Ã¢â€žÂ¢ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â‚¬Å¾Ã‚Â¢ÃƒÆ’Ã†â€™Ãƒâ€ Ã¢â‚¬â„¢ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬Ãƒâ€¦Ã‚Â¡ÃƒÆ’Ã†â€™ÃƒÂ¢Ã¢â€šÂ¬Ã…Â¡ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â©finir CHROME_PATH.');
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
    console.error('Academy timeout state',await ev(`({journey:document.getElementById('academyJourney')?.hidden,progress:document.getElementById('academyProgress')?.textContent,heading:document.getElementById('tutorialHeading')?.textContent,feedback:document.getElementById('tutorialFeedback')?.textContent,hint:document.getElementById('boardHint')?.textContent,selected:[...document.querySelectorAll('.square.selected,.square.target')].map(e=>[e.dataset.square,e.className]),history:document.getElementById('history')?.textContent})`),errors);throw new Error('Timeout: ' + expr);
  }
  const click = elId => ev(`document.getElementById(${JSON.stringify(elId)}).click()`);
  const select = (elId, v) => ev(`(()=>{const e=document.getElementById(${JSON.stringify(elId)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  let mobileInput=false;
  async function press(selector){
    let point;
    for(let attempt=0;attempt<15;attempt++){
      await ev(`document.querySelector(${JSON.stringify(selector)})?.scrollIntoView({block:'center',inline:'center',behavior:'instant'})`);
      await wait(75);
      point=await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e||e.disabled||e.hidden)return null;const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,at=document.elementFromPoint(x,y);return e.contains(at)?{x,y}:null;})()`);
      if(point&&!mobileInput){
        await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',...point});await wait(100);
        if(!await ev(`document.querySelector(${JSON.stringify(selector)}).contains(document.elementFromPoint(${point.x},${point.y}))`))point=null;
      }
      if(point)break;
    }
    assert.ok(point,'visible enabled and unobstructed control '+selector);
    if(mobileInput){await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    else{await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});}
    await wait(40);
  }
  const square=s=>press('[data-square="'+s+'"]');
  const power=s=>press('[data-spell="'+s+'"]');
  const uncommitted=()=>ev("!document.querySelector('#tutorialFeedback').textContent&&!document.querySelector('#promotion').open");
  const finalSquare=async s=>{await square(s);if(mobileInput&&await uncommitted())await square(s);};

  await cdp('Page.enable');await cdp('Runtime.enable');
  async function enterAcademy(){await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('journeyAcademy') && document.querySelector('#previewW .frame-identity')");await click('journeyAcademy');await until("document.getElementById('academyFrame').options.length>0");await select('academyTier','all');await ev("(()=>{const e=document.getElementById('academySearch');e.value='';e.dispatchEvent(new Event('input',{bubbles:true}))})()");await until("document.getElementById('academyFrame').options.length===67&&!document.getElementById('openAcademyLesson').disabled");}
  async function choose(lesson){const tier=E.FRAME_TIERS.findIndex(t=>t.keys.includes(lesson.id))+1;await select('academyTier',String(tier));await ev("(()=>{const e=document.getElementById('academySearch');e.value="+JSON.stringify(E.FRAMES[lesson.id].name)+";e.dispatchEvent(new Event('input',{bubbles:true}))})()");await until("[...document.getElementById('academyFrame').options].some(o=>o.value==="+JSON.stringify(lesson.id)+")");await select('academyFrame',lesson.id);await click('openAcademyLesson');await until("!document.getElementById('tutorialBar').hidden && document.querySelectorAll('.square').length===64");}
  const trayButton=idx=>press('#graveChoices button:nth-of-type('+(idx+1)+')');
  async function play(intent,step){
    if(intent.kind==='move'){await square(intent.from);await finalSquare(intent.to);if(intent.promotion){await until('document.querySelector("#promotion").open');await press('#promoChoices button[value='+intent.promotion+']');if(mobileInput&&await ev('document.querySelector("#promotion").open'))await press('#promoChoices button[value='+intent.promotion+']');}return;}
    await power(intent.spellId);const f=intent.from,t=intent.to;if(f==='global'){if(mobileInput&&await uncommitted())await power(intent.spellId);return;}
    if(f.startsWith('mode:')){const mode=f.slice(5),name=mode[0].toUpperCase()+mode.slice(1);const idx=await ev(`Array.from(document.querySelectorAll('#graveChoices button')).findIndex(b=>!b.disabled&&(b.dataset.mode===${JSON.stringify(mode)}||(!b.dataset.mode&&b.textContent.startsWith(${JSON.stringify(name)}))))`);assert.ok(idx>=0,'available mode '+mode);await trayButton(idx);if(t!==f)await finalSquare(t);return;}
    if(f.startsWith('grave:')){const g=step.createGame(),idx=g.grave[g.chess.turn()].findIndex(x=>'grave:'+x.id===f);assert.ok(idx>=0);await trayButton(idx);await finalSquare(t);return;}
    if(f.includes(':')){for(const s of f.split(':').slice(1)){assert.ok(squareId(s),'unknown composite '+f);await square(s);}await finalSquare(t);return;}
    if(f===t)await finalSquare(t);else{await square(f);await finalSquare(t);}
  }
  const progress=()=>ev("JSON.parse(localStorage.getItem("+JSON.stringify(ACADEMY_STORAGE_KEY)+")||'{\"modules\":{}}').modules");
  const isolated=()=>ev("({profile:localStorage.getItem('echiquier-du-neant.profile.v1'),replay:localStorage.getItem('echiquier-du-neant.ai-replay.v1')})");
  await enterAcademy();const isolatedBefore=await isolated();
  await ev(`localStorage.setItem(${JSON.stringify(ACADEMY_STORAGE_KEY)},JSON.stringify({version:1,modules:{}}))`);
  const fixtures=registry.list.flatMap(l=>l.steps.map((s,i)=>({l,s,i})));
  async function targeted(target,label){assert.ok(target,label+' fixture absent');const {l,s,i}=target;
    // Test-only local profile: resume at the chosen exercise without pretending
    // to re-run all earlier exercises through the browser. The target itself is
    // completed exclusively through the ordinary visible board controls.
    await ev("(()=>{const key="+JSON.stringify(ACADEMY_STORAGE_KEY)+",data=JSON.parse(localStorage.getItem(key));data.modules["+JSON.stringify(l.id)+"]="+JSON.stringify(l.steps.slice(0,i).map(z=>z.id))+";localStorage.setItem(key,JSON.stringify(data));})()");
    await enterAcademy();await choose(l);const side=s.learnerSide??'w';assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),side,label+' learner arsenal');
    assert.ok((await ev("document.getElementById('tutorialHeading').textContent")).includes((i+1)+'/'+l.steps.length),label+' independent exercise');
    assert.ok(await ev('document.documentElement.scrollWidth<=innerWidth+1'),label+' no horizontal overflow');await play(s.solution,s);await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");assert.ok((await progress())[l.id].includes(s.id),label+' result validated');assert.equal(await ev("[...document.querySelectorAll('.square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true,label+' no extra action after even a free bonus');await click('tutorialExit');console.log('PASS browser target '+label+' '+l.id+'/'+s.id);
  }
  const atypical=fixtures.filter(x=>E.FRAME_TIERS[3].keys.includes(x.l.id)&&(!squareId(x.s.solution.from)||!squareId(x.s.solution.to)||x.s.solution.promotion));
  assert.equal(atypical.length,12);
  const reactive=fixtures.filter(x=>E.FRAME_TIERS[3].keys.includes(x.l.id)&&x.s.learnerSide==='b');
  assert.deepEqual(reactive.map(x=>x.s.id),['dagath-passive','xaku-passive','wukong-passive','caliban-passive']);
  for(const target of [...atypical,...reactive]){
    const mobile=true;mobileInput=mobile;
    await cdp('Emulation.setDeviceMetricsOverride',{width:mobile?390:1280,height:mobile?844:920,deviceScaleFactor:1,mobile});
    await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:1});
    await targeted(target,target.s.id+(mobile?' mobile':' desktop'));
  }
  // Complete every P4 lesson from scratch, without prescribing earlier completions.
  mobileInput=false;
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:920,deviceScaleFactor:1,mobile:false});
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:false,maxTouchPoints:1});
  await ev(`localStorage.setItem(${JSON.stringify(ACADEMY_STORAGE_KEY)},JSON.stringify({version:1,modules:{}}))`);
  let total=0;
  for(const frame of E.FRAME_TIERS[3].keys){
    const lesson=registry.get(frame);await enterAcademy();await choose(lesson);
    for(const [index,step] of lesson.steps.entries()){
      const label=frame+'/'+step.id;
      try{
        await until(`document.querySelector('#tutorialHeading').textContent.includes('${index+1}/${lesson.steps.length}')`);
        assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),step.learnerSide??'w',label+' learner');
        await play(step.solution,step);await until("document.querySelector('#tutorialFeedback').dataset.tone==='ok'");
        assert.ok((await progress())[frame].includes(step.id),label+' persisted');
        assert.equal(await ev("[...document.querySelectorAll('.square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true,label+' locked after success');
        total++;
        if(index+1<lesson.steps.length)await click('tutorialNext');
      }catch(error){throw new Error(label+' '+error.message,{cause:error});}
    }
    assert.deepEqual((await progress())[frame],lesson.steps.map(step=>step.id));
    await click('tutorialExit');console.log('PASS full P4 lesson desktop '+frame+' ('+lesson.steps.length+'/'+lesson.steps.length+')');
  }
  assert.equal(total,105);assert.equal(Object.keys(await progress()).length,21);
  await cdp('Emulation.clearDeviceMetricsOverride');
  assert.deepEqual(await isolated(),isolatedBefore);assert.deepEqual(errors,[],'no JavaScript exceptions');assert.ok(requests.every(r=>r.method==='GET'&&(r.path.startsWith('/echiquier/')||r.path==='/favicon.svg')),'only local static GET requests');
  console.log('PASS 105/105 P4 desktop curriculum + 16/16 mobile atypical and reactive controls (121 plays)');
} finally {try{socket?.close();}catch{}try{chrome.kill();}catch{}await new Promise(r=>server.close(r));await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
