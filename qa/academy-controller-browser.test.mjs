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
  const evidence=()=>ev("({heading:document.getElementById('tutorialHeading').textContent,history:document.getElementById('history').textContent,progress:localStorage.getItem("+JSON.stringify(ACADEMY_STORAGE_KEY)+"),pieces:[...document.querySelectorAll('#board .square')].map(b=>[b.dataset.square,b.querySelector('.piece')?.dataset.kind||null,b.querySelector('.piece')?.classList.contains('w'),b.querySelector('.piece')?.classList.contains('b'),[...b.classList].filter(x=>x.startsWith('terrain-')||['occupied','stunned','shield','balloon-reserved','burned','rift','no-capture'].includes(x)).sort()])})");
  async function unchanged(before,label){assert.deepEqual(await evidence(),before,label+' no mutation or progress');assert.equal(await ev("document.getElementById('tutorialResetStep').classList.contains('is-emphasized')"),false,label+' no forced reset');assert.equal(await ev("document.getElementById('tutorialNext').hidden"),true,label+' no advanced step');}
  async function guideAt(expected,label,{exact=false,cancel=[]}={}){
    const cells=await ev("[...document.querySelectorAll('#board .square')].map(b=>({sq:b.dataset.square,guide:b.classList.contains('tutorial-guide'),blocked:b.classList.contains('tutorial-blocked'),aria:b.getAttribute('aria-disabled')==='true',selected:b.classList.contains('selected')}))");
    assert.equal(cells.length,64);const guided=cells.filter(b=>b.guide).map(b=>b.sq).sort();for(const s of expected)assert.ok(guided.includes(s),label+' next square '+s+' guided');if(exact||!expected.length)assert.deepEqual(guided,[...expected].sort(),label+' exact next squares');
    for(const b of cells){assert.equal(b.aria,b.blocked,label+' blocked accessible '+b.sq);if(b.guide)assert.equal(b.blocked,false,label+' guided square enabled');else if(!(b.selected&&cancel.includes(b.sq)))assert.equal(b.blocked,true,label+' other square locked '+b.sq);}
  }
  async function guidePower(id,label){const ui=await ev("[...document.querySelectorAll('#powers button[data-spell],#quickbar button[data-spell]')].map(b=>({id:b.dataset.spell,enabled:!b.disabled,guide:!!b.closest('.tutorial-guide')}))");assert.deepEqual([...new Set(ui.filter(x=>x.enabled).map(x=>x.id))].sort(),id?[id]:[],label+' only expected power available');if(id)assert.ok(ui.some(x=>x.id===id&&x.guide),label+' expected power guided');}
  async function guideTray(idx,label){
    await guideAt([],label+' awaits tray');const tray=await ev("[...document.querySelectorAll('#graveChoices button')].map((b,i)=>({i,visible:!b.hidden,enabled:!b.disabled&&!b.hidden,guide:!!b.closest('.tutorial-guide')}))");
    assert.ok(tray[idx]?.enabled&&tray[idx]?.guide,label+' selected option guided and enabled');assert.deepEqual(tray.filter(x=>x.enabled).map(x=>x.i),[idx],label+' unrelated choices unavailable');
    const wrong=tray.find(x=>x.i!==idx);if(wrong){const before=await evidence();await trayButton(wrong.i);await unchanged(before,label+' wrong tray click');await guideAt([],label+' remains at tray');}
    await trayButton(idx);
  }
  async function play(intent,step){
    const title=step.id,from=intent.from,to=intent.to;
    if(intent.kind==='move'){
      await guidePower(null,title+' classical step');await guideAt([from],title+' source');await square(from);await guideAt([to],title+' arrival',{cancel:[from]});await square(to);
      if(intent.promotion){
        await until("document.getElementById('promotion').open");const choices=await ev("[...document.querySelectorAll('#promoChoices button')].map(b=>({value:b.value,enabled:!b.disabled&&!b.hidden,guide:!!b.closest('.tutorial-guide')}))");
        assert.deepEqual(choices.filter(x=>x.enabled).map(x=>x.value),[intent.promotion],title+' only correct promotion selectable');assert.ok(choices.some(x=>x.value===intent.promotion&&x.guide),title+' promotion guidance');
        const before=await evidence(),wrong=choices.find(x=>x.value==='p')||choices.find(x=>x.value!==intent.promotion);await ev("document.querySelector('#promoChoices button[value="+wrong.value+"]').click()");await unchanged(before,title+' wrong promotion');
        assert.equal(await ev("document.getElementById('promotion').open"),true);await click('promoCancel');assert.equal(await ev("document.getElementById('promotion').open"),false);await unchanged(before,title+' promotion cancellation');
        if(await ev("!!document.querySelector('#board [data-square="+from+"].selected')")){await guideAt([to],title+' promotion arrival restored',{cancel:[from]});await square(to);}else{await guideAt([from],title+' promotion source restored');await square(from);await square(to);}
        await until("document.getElementById('promotion').open");await ev("document.querySelector('#promoChoices button[value="+intent.promotion+"]').click()");
      }
      return;
    }
    await guidePower(intent.spellId,title+' spell step');await guideAt([],title+' awaits power');await power(intent.spellId);if(from==='global')return;
    if(from.startsWith('mode:')){const mode=from.slice(5),name=modeNames[mode]||mode[0].toUpperCase()+mode.slice(1);const idx=await ev("[...document.querySelectorAll('#graveChoices button')].findIndex(x=>x.textContent.startsWith("+JSON.stringify(name)+"))");assert.ok(idx>=0,'visible mode '+mode);await guideTray(idx,title+' mode '+mode);if(to!==from){await guideAt([to],title+' mode target');await square(to);}return;}
    if(from.startsWith('grave:')){const g=step.createGame(),idx=g.grave[g.chess.turn()].findIndex(x=>'grave:'+x.id===from);assert.ok(idx>=0);await guideTray(idx,title+' grave');await guideAt([to],title+' revival target');await square(to);return;}
    if(from.startsWith('belly:')){const [,encoded,source]=from.split(':'),g=step.createGame(),entries=Object.values(g.offboard).filter(x=>x.owner===g.chess.turn()&&x.type==='belly'),idx=entries.findIndex(x=>encodeURIComponent(x.id)===encoded);assert.ok(idx>=0);await guideTray(idx,title+' Ventre');await guideAt([source],title+' launcher');await square(source);await guideAt([to],title+' projectile direction',{cancel:[source]});await square(to);return;}
    if(from.includes(':')){const selected=[];for(const s of from.split(':').slice(1)){assert.ok(squareId(s),'unknown composite '+from);await guideAt([s],title+' composite '+s,{cancel:selected});await square(s);selected.push(s);}await guideAt([to],title+' composite target',{cancel:selected});await square(to);return;}
    await guideAt([from],title+' spell source');await square(from);if(from!==to||!E.isSingleSpell(intent.spellId)&&intent.spellId!=='clash'){await guideAt([to],title+' spell target',{cancel:[from]});await square(to);}
  }
  const progress=()=>ev("JSON.parse(localStorage.getItem("+JSON.stringify(ACADEMY_STORAGE_KEY)+")||'{\"modules\":{}}').modules");
  const isolated=()=>ev("(async()=>{const {openProfileAuthority,PROFILE_DATABASE}=await import('/echiquier/profile-authority.mjs?v=22.0');let authority=null;if((await indexedDB.databases()).some(x=>x.name===PROFILE_DATABASE)){const a=await openProfileAuthority({migration:'probe'});try{authority=await a.read()}finally{a.close()}}return {profile:localStorage.getItem('echiquier-du-neant.profile.v1'),replay:localStorage.getItem('echiquier-du-neant.ai-replay.v1'),authority}})()");
  await enterAcademy();await until("document.getElementById('profileBalance').textContent==='0'");await until("(async()=>{try{const {openProfileAuthority,PROFILE_DATABASE}=await import('/echiquier/profile-authority.mjs?v=22.0');if(!(await indexedDB.databases()).some(x=>x.name===PROFILE_DATABASE))return false;const a=await openProfileAuthority({migration:'probe'});try{return (await a.read()).counter===0}finally{a.close()}}catch{return false}})()");const isolatedBefore=await isolated();assert.equal(isolatedBefore.authority.counter,0);await select('academyTier','5');assert.equal(await ev("document.getElementById('academyFrame').options.length"),5,'Anomalies available without progression');await select('academyTier','all');
  await choose(first);const heading=await ev("document.getElementById('tutorialHeading').textContent");assert.ok(heading.includes(E.FRAMES[first.id].name)&&heading.includes('1/'+first.steps.length));assert.equal(await ev("document.getElementById('aiReplayBar').hidden"),true);
  const initialEvidence=await evidence();await guideAt([],first.id+' initial power stage',{exact:true});await guidePower(solution.spellId,first.id+' initial power');
  // This is a genuine engine-legal move, but not the exercise objective.
  // It must be ignored, not committed and subsequently classified as a retry.
  await square(bad.from);await square(bad.to);await unchanged(initialEvidence,'Academy wrong legal move');assert.deepEqual(await progress(),{});
  await ev("document.querySelector('[data-square="+bad.from+"]').focus()");await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter'});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter'});await unchanged(initialEvidence,'Academy blocked keyboard activation');
  // Reset still works as an optional control during an active guided step.
  await click('tutorialResetStep');await guideAt([],first.id+' reset power stage',{exact:true});await guidePower(solution.spellId,first.id+' reset card');assert.deepEqual(await evidence(),initialEvidence);
  // Under an armed power, a wrong source and wrong arrival must be rejected
  // before the engine mutates anything, without contaminating guide state.
  await power(solution.spellId);await guideAt([solution.from],'Academy Mag armed source',{exact:true});
  await square(bad.from);await unchanged(initialEvidence,'Academy armed wrong source');
  await square(solution.from);await guideAt([solution.to],'Academy Mag armed arrival',{exact:true,cancel:[solution.from]});
  await square('e5');await unchanged(initialEvidence,'Academy armed wrong arrival');
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape'});
  await guideAt([],'Academy cancelled power returns to card',{exact:true});await guidePower(solution.spellId,'Academy card restored after cancellation');
  await play(solution,first.steps[0]);await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");assert.equal(await ev("document.getElementById('tutorialHeading').textContent"),heading,'keep successful position visible');assert.equal(await ev("document.getElementById('tutorialNext').hidden"),false);assert.equal(await ev("[...document.querySelectorAll('.square')].every(b=>b.getAttribute('aria-disabled')==='true')"),true);assert.deepEqual((await progress())[first.id],[first.steps[0].id]);
  await click('tutorialResetAll');assert.match(await ev("document.getElementById('tutorialResetAll').textContent"),/Confirmer/);assert.deepEqual((await progress())[first.id],[first.steps[0].id],'first reset click must not erase validations');
  await click('tutorialNext');await until("document.getElementById('tutorialHeading').textContent.includes('2/"+first.steps.length+"')");assert.ok(await ev("document.querySelectorAll('.tutorial-guide').length>0 && document.querySelectorAll('.square[aria-disabled=true]').length>0"),'next exercise guided instead of unrestricted');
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
  await targeted(fixtures.find(x=>x.s.solution?.promotion==='n'),'Nidus guided promotion with cancellation');
  assert.ok(observers.length,'observer exercises present');await targeted(observers.find(x=>x.s.solution.kind==='move'&&solutionOf(x.s)),'black observer move');
  await targeted(observers.find(x=>x.s.solution.spellId==='willoRecall'),'black observer bonus');
  for(const id of ['dagath','xaku','wukong','caliban'])await targeted(observers.find(x=>x.s.id===id+'-passive'),'P4 reactive passive '+id);
  assert.deepEqual(await isolated(),isolatedBefore);assert.deepEqual(errors,[],'no JavaScript exceptions');assert.ok(requests.every(r=>r.method==='GET'&&(r.path.startsWith('/echiquier/')||r.path==='/favicon.svg')),'only local static GET requests');
  console.log('PASS Académie Chrome : real module '+first.id+', tier/search, wrong/reset, explicit next, preserved state, mobile, reload persistence, '+observers.length+' observer steps in roster, no profile/replay writes');
} finally {try{socket?.close();}catch{}try{chrome.kill();}catch{}await new Promise(r=>server.close(r));await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
