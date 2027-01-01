import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import {
  FRAMES,
  newGame,
  info,
  normalMoves,
  spellActions,
  playMove,
  playSpell,
  isCheck,
  stunnedAt,
} from '../public/echiquier/engine.mjs';
import {
  TUTORIAL_LESSONS,
  buildLessonBriefing,
  getTutorialLesson,
  createTutorialGame,
  applyScriptedReply,
  replayTutorialToStep,
  evaluateTutorialStep,
  createTutorialController,
} from '../public/echiquier/tutorial.mjs';

const unitOnly = process.argv.includes('--unit-only');
const wait = ms => new Promise(r => setTimeout(r, ms));

// 1. Unit tests: catalog integrity + real engine rules verification for Mag, Volt, Excalibur.
{
  assert.deepEqual(TUTORIAL_LESSONS.map(l => l.id), ['mag', 'volt', 'excalibur']);
  for (const lesson of TUTORIAL_LESSONS) {
    const briefing = buildLessonBriefing(lesson.id);
    const frame = FRAMES[lesson.id];
    assert.equal(briefing.name, frame.name);
    assert.equal(briefing.passive, frame.desc);
    assert.equal(briefing.spells.length, frame.spells.length);
    for (let i = 0; i < frame.spells.length; i++) {
      assert.equal(briefing.spells[i].id, frame.spells[i].id);
      assert.equal(briefing.spells[i].cd, frame.spells[i].cd);
      assert.equal(briefing.spells[i].uses, frame.spells[i].uses);
      assert.equal(briefing.spells[i].desc, frame.spells[i].desc);
    }
  }
  console.log('PASS A18 briefing metadata matches engine FRAMES for Mag, Volt, Excalibur');
}

// 1a. Mag exercise verified against real engine.mjs
{
  const lesson = getTutorialLesson('mag');
  const g = createTutorialGame('mag');
  const pullDef = FRAMES.mag.spells.find(s => s.id === 'pull');

  // Turn 1: Attraction must be locked until T2
  assert.equal(g.turns.w, 0);
  assert.equal(info(g, pullDef).unlockWait, 1);
  assert.equal(spellActions(g, 'pull').length, 0);

  // Wrong move breaking Polarité pawns -> retry
  const wrong = createTutorialGame('mag');
  assert.ok(playMove(wrong, 'c5', 'c6'));
  const wrongVerdict = evaluateTutorialStep(lesson, 0, wrong);
  assert.equal(wrongVerdict.outcome, 'retry');

  // d2-d4 is legal chess but would make the demonstration ambiguous: the
  // destination d4 of the black pawn would already be occupied.
  const occupied = createTutorialGame('mag');
  assert.ok(playMove(occupied, 'd2', 'd4'));
  assert.equal(evaluateTutorialStep(lesson, 0, occupied).outcome, 'retry');
  assert.ok(applyScriptedReply(occupied, lesson.steps[0].reply));
  assert.ok(playSpell(occupied, 'pull', 'd7', 'd5'));
  assert.equal(evaluateTutorialStep(lesson, 1, occupied).outcome, 'retry');

  // Step 1 valid classical move -> advance + scripted reply -> Turn 2 unlocks Attraction
  assert.ok(playMove(g, 'd2', 'd3'));
  const v1 = evaluateTutorialStep(lesson, 0, g);
  assert.equal(v1.outcome, 'advance');
  assert.deepEqual(v1.reply, { from: 'a7', to: 'a6' });
  assert.ok(applyScriptedReply(g, v1.reply));
  assert.equal(g.turns.w, 1);
  assert.equal(info(g, pullDef).wait, 0);
  assert.ok(spellActions(g, 'pull', 'd7').some(a => a.to === 'd5'));

  // Step 2 wrong action (classical move instead of Attraction) -> retry, then clean step restore
  const wrongStep2 = replayTutorialToStep('mag', [
    { type: 'move', from: 'd2', to: 'd3' },
    { type: 'move', from: 'a7', to: 'a6' },
  ]);
  assert.ok(playMove(wrongStep2, 'd3', 'd4'));
  assert.equal(evaluateTutorialStep(lesson, 1, wrongStep2).outcome, 'retry');

  // Step 2 valid Attraction d7->d5 -> CD 3, 2/3 charges, Polarité pins d5 from advancing to d4
  assert.ok(playSpell(g, 'pull', 'd7', 'd5'));
  const v2 = evaluateTutorialStep(lesson, 1, g);
  assert.equal(v2.outcome, 'complete');
  assert.equal(g.chess.get('d5')?.type, 'p');
  assert.equal(g.chess.get('d5')?.color, 'b');
  assert.equal(g.slots.w.pull.remaining, 2);
  assert.equal(g.slots.w.pull.readyAt - g.turns.w, 3);
  assert.ok(!g.chess.get('d4'), 'd4 must actually be free');
  const counterfactual = newGame('volt', 'volt', g.chess.fen());
  assert.ok(normalMoves(counterfactual, 'd5').some(m => m.to === 'd4'), 'same board without Mag permits advance');
  assert.equal(normalMoves(g, 'd5').some(m => m.to === 'd4'), false, 'Mag Polarité must block d5->d4');
  console.log('PASS A18 Mag exercise (T2 unlock -> Attraction d7->d5 -> CD 3 + Polarité)');
}

// 1b. Volt exercise verified against real engine.mjs
{
  const lesson = getTutorialLesson('volt');
  const g = createTutorialGame('volt');
  const speedDef = FRAMES.volt.spells.find(s => s.id === 'speed');
  const shieldDef = FRAMES.volt.spells.find(s => s.id === 'shield');
  const dischargeDef = FRAMES.volt.spells.find(s => s.id === 'discharge');

  assert.equal(isCheck(g, 'w'), true, 'White king starts in check by Qe5');
  assert.equal(info(g, speedDef).wait, 0, 'Speed ready at T1');
  assert.equal(info(g, shieldDef).unlockWait, 4, 'Electric Shield locked until T5');
  assert.equal(info(g, dischargeDef).unlockWait, 9, 'Discharge locked until T10');

  // Wrong move (King sidestep instead of Speed) -> retry
  const wrong = createTutorialGame('volt');
  assert.ok(playMove(wrong, 'e1', 'd1'));
  assert.equal(evaluateTutorialStep(lesson, 0, wrong).outcome, 'retry');

  // Both e3 and e4 must be legal Speed interpositions
  for (const target of ['e3', 'e4']) {
    const trial = createTutorialGame('volt');
    assert.ok(playSpell(trial, 'speed', 'd2', target));
    assert.equal(isCheck(trial, 'w'), false);
    assert.equal(evaluateTutorialStep(lesson, 0, trial).outcome, 'advance');
    assert.ok(applyScriptedReply(trial, lesson.steps[0].reply));
    assert.equal(isCheck(trial, 'w'), false, 'Qh5 attacks g4/f3/e2/d1, not e1');
    assert.deepEqual(normalMoves(trial,'a1').map(m=>m.to).filter(s=>/^a[3-6]$/.test(s)).sort(),['a3','a4','a5','a6']);
    for (const to of ['a3','a4','a5','a6']) {
      const branch=replayTutorialToStep('volt',[{type:'spell',id:'speed',from:'d2',to:target},{type:'move',from:'e5',to:'h5'}]);
      assert.ok(playMove(branch,'a1',to));assert.equal(evaluateTutorialStep(lesson,1,branch).outcome,'complete');
    }
  }

  // Full Volt sequence: Speed d2->e4 -> reply e5->h5 -> Surcharge Ra1->a5
  assert.ok(playSpell(g, 'speed', 'd2', 'e4'));
  const v1 = evaluateTutorialStep(lesson, 0, g);
  assert.equal(v1.outcome, 'advance');
  assert.ok(applyScriptedReply(g, v1.reply));
  assert.equal(info(g, speedDef).wait, 3, 'Speed enters CD 3');
  assert.equal(spellActions(g, 'speed').length, 0);

  // Wrong move at Step 2 (not crossing a2 with Rook) -> retry
  const wrongStep2 = replayTutorialToStep('volt', [
    { type: 'spell', id: 'speed', from: 'd2', to: 'e4' },
    { type: 'move', from: 'e5', to: 'h5' },
  ]);
  assert.ok(playMove(wrongStep2, 'e1', 'f1'));
  assert.equal(evaluateTutorialStep(lesson, 1, wrongStep2).outcome, 'retry');

  assert.ok(playMove(g, 'a1', 'a5'));
  const v2 = evaluateTutorialStep(lesson, 1, g);
  assert.equal(v2.outcome, 'complete');
  assert.equal(g.chess.get('a2')?.type, 'p', 'Surcharge keeps allied pawn on a2');
  assert.equal(g.slots.w.speed.readyAt - g.turns.w, 2, 'Speed CD decremented from 3 to 2');
  console.log('PASS A18 Volt exercise (T1 Speed blocks check -> CD 3 -> Surcharge a1->a5 -> CD 2)');
}

// 1c. Excalibur exercise verified against real engine.mjs
{
  const lesson = getTutorialLesson('excalibur');
  const g = createTutorialGame('excalibur');
  const blindDef = FRAMES.excalibur.spells.find(s => s.id === 'blind');
  const bladeDef = FRAMES.excalibur.spells.find(s => s.id === 'blade');

  assert.equal(g.rapid, true);
  assert.equal(info(g, blindDef).wait, 0);
  assert.equal(info(g, bladeDef).wait, 0);

  // Wrong move at Step 1 -> retry
  const wrong = createTutorialGame('excalibur');
  assert.ok(playMove(wrong, 'd4', 'b5'));
  assert.equal(evaluateTutorialStep(lesson, 0, wrong).outcome, 'retry');

  // Step 1: Radial Blind d4->d6 immobilizes Rd6
  assert.ok(playSpell(g, 'blind', 'd4', 'd6'));
  assert.equal(stunnedAt(g, 'd6'), true);
  assert.equal(normalMoves(g, 'd6').length, 0, 'Blinded rook cannot move');
  const v1 = evaluateTutorialStep(lesson, 0, g);
  assert.equal(v1.outcome, 'advance');
  assert.ok(applyScriptedReply(g, v1.reply));
  assert.equal(info(g, blindDef).wait, 4, 'Radial Blind enters CD 4');
  assert.equal(info(g, blindDef).remaining, 1);

  // Step 2: Exalted Blade d4->d6 eliminates Rd6 remotely, exhausts ultimate, ticks blind CD to 3
  assert.ok(playSpell(g, 'blade', 'd4', 'd6'));
  const v2 = evaluateTutorialStep(lesson, 1, g);
  assert.equal(v2.outcome, 'complete');
  assert.equal(Boolean(g.chess.get('d6')), false);
  assert.equal(g.chess.get('d4')?.type, 'n');
  assert.equal(g.slots.w.blade.remaining, 0);
  assert.equal(g.slots.w.blind.readyAt - g.turns.w, 3);
  console.log('PASS A18 Excalibur exercise (Radial Blind CD 4 + immobilisation -> Exalted Blade remote 0/1 -> CD 3)');
}

// 2. Controller state machine + synthetic DOM + index.html contract verification
{
  const html = await fs.readFile(new URL('../public/echiquier/index.html', import.meta.url), 'utf8');
  for (const id of [
    'tutorialEntry',
    'openTutorial',
    'tutorialEntryHint',
    'tutorialBar',
    'tutorialHeading',
    'tutorialSubtitle',
    'tutorialResetStep',
    'tutorialReplay',
    'tutorialResetAll',
    'tutorialExit',
    'tutorialStepTitle',
    'tutorialObjective',
    'tutorialFeedback',
    'tutorialNext',
    'tutorialMemo',
    'tutorialPassiveText',
    'tutorialCooldownNote',
    'tutorialSpellList',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `index.html must expose #${id}`);
  }
  for (const frameId of ['mag', 'volt', 'excalibur']) {
    assert.ok(html.includes(`data-tutorial-frame="${frameId}"`), `index.html must expose setup quick-launch for ${frameId}`);
    assert.ok(html.includes(`data-tutorial-switch="${frameId}"`), `index.html must expose tutorial tab for ${frameId}`);
  }

  class MockClassList {
    constructor() { this.set = new Set(); }
    add(...c) { for (const x of c) if (x) this.set.add(x); }
    remove(...c) { for (const x of c) this.set.delete(x); }
    toggle(c, f) { const on = f === undefined ? !this.set.has(c) : Boolean(f); on ? this.set.add(c) : this.set.delete(c); return on; }
    contains(c) { return this.set.has(c); }
  }
  class MockEl {
    constructor(tag, id = '') {
      this.tagName = tag.toUpperCase();
      this.id = id;
      this.children = [];
      this.dataset = {};
      this.attrs = new Map();
      this.style = { props: {}, setProperty(k, v) { this.props[k] = v; } };
      this.classList = new MockClassList();
      this.listeners = new Map();
      this.hidden = false;
      this.disabled = false;
      this.textContent = '';
      this.focused = false;
    }
    set className(v) { this.classList = new MockClassList(); for (const c of String(v).split(/\s+/)) this.classList.add(c); }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    getAttribute(k) { return this.attrs.get(k) ?? null; }
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = [...nodes]; }
    addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, []); this.listeners.get(type).push(fn); }
    click() { if (this.disabled) return; for (const fn of this.listeners.get('click') || []) fn({ currentTarget: this, target: this }); }
    focus() { this.focused = true; }
    collectText() { return [this.textContent, ...this.children.map(c => c.collectText())].filter(Boolean).join(' '); }
  }

  const byId = new Map();
  const makeNode = (tag, id = '') => { const e = new MockEl(tag, id); if (id) byId.set(id, e); return e; };
  for (const id of [
    'openTutorial', 'tutorialEntryHint', 'tutorialBar', 'tutorialHeading', 'tutorialSubtitle',
    'tutorialResetStep', 'tutorialReplay', 'tutorialResetAll', 'tutorialExit', 'tutorialStepTitle',
    'tutorialObjective', 'tutorialFeedback', 'tutorialNext', 'tutorialPassiveText',
    'tutorialCooldownNote', 'tutorialSpellList',
  ]) makeNode('div', id);
  byId.get('tutorialBar').hidden = true;
  const frameBtns = ['mag', 'volt', 'excalibur'].map(f => { const b = new MockEl('button'); b.dataset.tutorialFrame = f; return b; });
  const switchBtns = ['mag', 'volt', 'excalibur'].map(f => { const b = new MockEl('button'); b.dataset.tutorialSwitch = f; return b; });
  const mockBody = new MockEl('body');
  const mockDoc = {
    body: mockBody,
    getElementById: id => byId.get(id) || null,
    querySelectorAll: sel => sel === '[data-tutorial-frame]' ? frameBtns : sel === '[data-tutorial-switch]' ? switchBtns : [],
    createElement: tag => new MockEl(tag),
  };

  let track = 'progression';
  let currentGame = null;
  let exitCount = 0;
  let lockChangeCount = 0;

  const ctrl = createTutorialController({
    isDiscoveryTrack: () => track === 'discovery',
    loadGame: g => { currentGame = g; },
    applyReply: reply => applyScriptedReply(currentGame, reply),
    onExit: () => { exitCount++; currentGame = null; },
    onLockChange: () => { lockChangeCount++; },
    getGame: () => currentGame,
    replyDelayMs: 0,
    doc: mockDoc,
    reducedMotion: () => true,
  });
  ctrl.bindUi();

  // Blocked in Progression mode
  assert.equal(byId.get('openTutorial').disabled, true);
  assert.equal(frameBtns.every(b => b.disabled), true);
  assert.equal(byId.get('tutorialEntryHint').hidden, false);
  assert.equal(ctrl.startLesson('mag'), false);
  assert.equal(ctrl.isActive(), false);
  assert.equal(currentGame, null);

  // Allowed in Discovery mode
  track = 'discovery';
  ctrl.syncEntry();
  assert.equal(byId.get('openTutorial').disabled, false);
  assert.equal(frameBtns.every(b => !b.disabled), true);
  assert.equal(byId.get('tutorialEntryHint').hidden, true);

  byId.get('openTutorial').click();
  assert.equal(ctrl.isActive(), true);
  assert.equal(byId.get('tutorialBar').hidden, false);
  assert.equal(mockBody.classList.contains('tutorial-active'), true);
  assert.equal(ctrl.isInputLocked(), false);
  assert.equal(ctrl.getState().lessonId, 'mag');
  assert.ok(byId.get('tutorialSpellList').collectText().includes('Disponible T2'));
  assert.ok(byId.get('tutorialPassiveText').textContent.includes('Polarité'));

  // Wrong move locks input and emphasizes reset button until resetCurrentStep
  assert.ok(playMove(currentGame, 'c5', 'c6'));
  ctrl.onActionCommitted(currentGame);
  assert.equal(ctrl.getState().status, 'retry');
  assert.equal(ctrl.isInputLocked(), true);
  assert.equal(byId.get('tutorialFeedback').dataset.tone, 'warn');
  assert.equal(byId.get('tutorialResetStep').classList.contains('is-emphasized'), true);
  assert.ok(lockChangeCount >= 1);

  byId.get('tutorialResetStep').click();
  assert.equal(ctrl.getState().status, 'playing');
  assert.equal(ctrl.isInputLocked(), false);
  assert.equal(currentGame.chess.get('c5')?.type, 'p');

  // Complete Mag
  assert.ok(playMove(currentGame, 'd2', 'd3'));
  ctrl.onActionCommitted(currentGame);
  assert.equal(ctrl.getState().stepIndex, 1);
  assert.ok(playSpell(currentGame, 'pull', 'd7', 'd5'));
  ctrl.onActionCommitted(currentGame);
  assert.equal(ctrl.getState().status, 'lesson_done');
  assert.deepEqual(ctrl.getState().completed, ['mag']);
  assert.equal(byId.get('tutorialNext').hidden, false);
  assert.ok(byId.get('tutorialSpellList').collectText().includes('CD 3'));

  // Advance to Volt via button and complete
  byId.get('tutorialNext').click();
  assert.equal(ctrl.getState().lessonId, 'volt');
  assert.ok(playSpell(currentGame, 'speed', 'd2', 'e3'));
  ctrl.onActionCommitted(currentGame);
  assert.equal(ctrl.getState().stepIndex, 1);
  assert.ok(playMove(currentGame, 'a1', 'a4'));
  ctrl.onActionCommitted(currentGame);
  assert.equal(ctrl.getState().status, 'lesson_done');
  assert.deepEqual(ctrl.getState().completed, ['mag', 'volt']);

  // Advance to Excalibur and complete all 3
  byId.get('tutorialNext').click();
  assert.equal(ctrl.getState().lessonId, 'excalibur');
  assert.ok(playSpell(currentGame, 'blind', 'd4', 'd6'));
  ctrl.onActionCommitted(currentGame);
  assert.equal(ctrl.getState().stepIndex, 1);
  assert.ok(playSpell(currentGame, 'blade', 'd4', 'd6'));
  ctrl.onActionCommitted(currentGame);
  assert.equal(ctrl.getState().status, 'all_done');
  assert.deepEqual(ctrl.getState().completed, ['mag', 'volt', 'excalibur']);
  assert.equal(switchBtns.every(b => b.classList.contains('is-done')), true);

  // Replay single lesson clears only that lesson
  byId.get('tutorialReplay').click();
  assert.equal(ctrl.getState().lessonId, 'excalibur');
  assert.equal(ctrl.getState().stepIndex, 0);
  assert.deepEqual(ctrl.getState().completed, ['mag', 'volt']);

  // Reset all clears all progress and returns to Mag
  byId.get('tutorialResetAll').click();
  assert.equal(ctrl.getState().lessonId, 'mag');
  assert.deepEqual(ctrl.getState().completed, []);

  // Exit cleans up and restores focus to #openTutorial
  byId.get('tutorialExit').click();
  assert.equal(ctrl.isActive(), false);
  assert.equal(byId.get('tutorialBar').hidden, true);
  assert.equal(mockBody.classList.contains('tutorial-active'), false);
  assert.equal(byId.get('openTutorial').focused, true);
  assert.equal(exitCount, 1);
  console.log('PASS A18 synthetic-DOM + index.html contract + state machine (discovery-only, retry/reset, replay, resetAll, exit)');
}

if (unitOnly) {
  console.log('PASS A18 unit-only suite complete');
  process.exit(0);
}

// 3. Headless Chrome E2E recette (ephemeral local server, zero network, zero visible window)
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
    throw new Error('Timeout: ' + expr);
  }
  const click = elId => ev(`document.getElementById(${JSON.stringify(elId)}).click()`);
  const select = (elId, v) => ev(`(()=>{const e=document.getElementById(${JSON.stringify(elId)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
  const square = s => ev(`document.querySelector(${JSON.stringify('[data-square="' + s + '"]')}).click()`);
  const power = s => ev(`document.querySelector(${JSON.stringify('[data-spell="' + s + '"]')}).click()`);

  await cdp('Page.enable');
  await cdp('Runtime.enable');
  await cdp('Page.navigate', { url: origin + '/echiquier/' });
  await until("document.getElementById('openTutorial') && document.getElementById('previewW')?.textContent.includes('Attraction')");

  async function assertTutorialLock(frame, phase, label){
    const ui=await ev(`(() => ({
      whiteDock:document.querySelector('#powers').closest('[data-camp]')?.dataset.camp,
      frame:document.getElementById('frameLabel').textContent,
      status:document.getElementById('status').textContent,
      instruction:document.getElementById('instruction').textContent,
      hint:document.getElementById('boardHint').textContent,
      objective:document.getElementById('tutorialObjective').textContent,
      arsenalHint:document.querySelector('.player-dock .arsenal-hint').textContent,
      dismissed:document.getElementById('turnTransmission').classList.contains('dismissed'),
      controls:[...document.querySelectorAll('#powers button[data-spell],#quickbar button,#normal')].every(b=>b.disabled),
      board:[...document.querySelectorAll('.square')].every(b=>b.getAttribute('aria-disabled')==='true'),
      activePlayers:document.querySelectorAll('.player.active').length,
      activeDock:document.querySelector('.player-dock').classList.contains('camp-active')
    }))()`);
    assert.equal(ui.whiteDock,'w',label+' learner arsenal never swaps to dummy opponent');
    assert.ok(ui.frame.startsWith(frame),label+' learner frame remains visible');
    assert.match(ui.status,phase,label+' status states tutorial phase');
    assert.equal(ui.instruction,ui.hint,label+' one consistent instruction');
    assert.equal(ui.objective,ui.hint,label+' tutorial objective follows lock phase');
    assert.match(ui.arsenalHint,/lecture seule/,label+' arsenal instruction is read-only');
    assert.doesNotMatch(ui.hint,/choisis une pièce|active un pouvoir/i,label+' no misleading board command');
    assert.equal(ui.dismissed,true,label+' no turn transmission while locked');
    assert.equal(ui.controls,true,label+' actions disabled');
    assert.equal(ui.board,true,label+' board lock exposed to accessibility');
    assert.equal(ui.activePlayers,0,label+' no active player in locked exercise');
    assert.equal(ui.activeDock,false,label+' no active dock');
  }

  // Active guidance is a partial interaction lock. The old full-lock and
  // controller retry assertions above remain valid for post-commit phases.
  async function guideSquares(expected,label,cancel=[]){
    const ui=await ev("([...document.querySelectorAll('#board .square')].map(b=>({sq:b.dataset.square,guide:b.classList.contains('tutorial-guide'),blocked:b.classList.contains('tutorial-blocked'),aria:b.getAttribute('aria-disabled')==='true'})))");
    const allowed=[...expected].sort();assert.deepEqual(ui.filter(b=>b.guide).map(b=>b.sq).sort(),allowed,label+' only next squares guided');
    assert.equal(ui.length,64);for(const b of ui){assert.equal(b.blocked,!allowed.includes(b.sq)&&!cancel.includes(b.sq),label+' blocked '+b.sq);assert.equal(b.aria,b.blocked,label+' accessibility '+b.sq);}
  }
  async function guidePower(id,label){const ui=await ev("([...document.querySelectorAll('#powers button[data-spell],#quickbar button[data-spell]')].map(b=>({id:b.dataset.spell,enabled:!b.disabled,guide:!!b.closest('.tutorial-guide')})))");assert.deepEqual([...new Set(ui.filter(x=>x.enabled).map(x=>x.id))].sort(),id?[id]:[],label+' only expected power enabled');if(id)assert.ok(ui.some(x=>x.id===id&&x.guide),label+' spell card guidance');}
  const boardEvidence=()=>ev("({heading:document.getElementById('tutorialHeading').textContent,history:document.getElementById('history').textContent,progress:localStorage.getItem('echiquier-du-neant.academy.v1'),pieces:[...document.querySelectorAll('#board .square')].map(b=>[b.dataset.square,b.querySelector('.piece')?.dataset.kind||null,b.querySelector('.piece')?.classList.contains('w'),b.querySelector('.piece')?.classList.contains('b'),[...b.classList].filter(x=>x.startsWith('terrain-')||['occupied','stunned','shield','balloon-reserved','burned','rift','no-capture'].includes(x)).sort()])})");
  async function unchanged(before,label){assert.deepEqual(await boardEvidence(),before,label+' no mutation or commit');assert.equal(await ev("document.getElementById('tutorialResetStep').classList.contains('is-emphasized')"),false,label+' no forced reset');assert.equal(await ev("document.getElementById('tutorialNext').hidden"),true,label+' no progress');}
  async function key(key,code=key){await cdp('Input.dispatchKeyEvent',{type:'keyDown',key,code});await cdp('Input.dispatchKeyEvent',{type:'keyUp',key,code});}
  async function touch(sel){const p=await ev("(()=>{const e=document.querySelector("+JSON.stringify(sel)+");e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(60);}
  const touchSquare=s=>touch('#board [data-square="'+s+'"]');
  async function touchTarget(s){const before=await ev("document.getElementById('history').textContent");await touchSquare(s);if(await ev("document.getElementById('history').textContent")===before)await touchSquare(s);}
  // 3a. Progression must not expose the tutorial. The 0.21 Academy is a
  // separate journey; on earlier candidates retain their Discovery setup path.
  const journeys=await ev("!!document.getElementById('journeyAcademy')");
  if(journeys){
    await click('journeySolo');await click('chooseProgression');
    assert.equal(await ev("document.getElementById('academyJourney').hidden"),true);
    assert.equal(await ev("document.getElementById('openTutorial').disabled"),true);
    await click('journeyBack');await click('journeyBack');await click('journeyAcademy');
    assert.equal(await ev("document.getElementById('academyJourney').hidden"),false);
    assert.equal(await ev("document.getElementById('duelSetup').hidden"),true);
    assert.equal(await ev("document.getElementById('playTrack').value"),'discovery');
  }else{
    assert.equal(await ev("document.getElementById('openTutorial').disabled"), false);
    await select('playTrack', 'progression');
    assert.equal(await ev("document.getElementById('openTutorial').disabled"), true);
    assert.equal(await ev("[...document.querySelectorAll('[data-tutorial-frame]')].every(b => b.disabled)"), true);
    assert.equal(await ev("document.getElementById('tutorialEntryHint').hidden"), false);
    await select('playTrack', 'discovery');
  }
  assert.equal(await ev("document.getElementById('openTutorial').disabled"), false);

  // 3b. Mag: a guided opening cannot commit any plausible but unrelated move.
  await click('openTutorial');
  await until("!document.getElementById('tutorialBar').hidden && document.querySelectorAll('.square').length === 64");
  assert.equal(await ev("document.body.classList.contains('tutorial-active')"), true);
  assert.equal(await ev("document.getElementById('aiReplayBar').hidden"), true);
  assert.ok(await ev("document.querySelector('[data-spell=pull]').disabled && document.querySelector('[data-spell=pull]').textContent.includes('T2')"));

  await ev("document.querySelector('#tutorialMemo summary').click()");
  assert.ok(await ev("document.getElementById('tutorialMemo').open && document.getElementById('tutorialSpellList').textContent.includes('CD 3') && document.getElementById('tutorialPassiveText').textContent.includes('Polarité')"));
  await guideSquares(['d2'],'Mag T1 source');await guidePower(null,'Mag T1 movement');
  const magStart=await boardEvidence();
  await square('c5');await square('c6');await key('1','Digit1');
  await ev("document.querySelector('[data-square=e5]').focus()");await key('Enter');
  await unchanged(magStart,'Mag unrelated legal move and wrong hotkey');
  await guideSquares(['d2'],'Mag blocked source still awaiting d2');
  await square('d2');await guideSquares(['d3'],'Mag only advance leaving d4 free',['d2']);await square('d4');await unchanged(magStart,'Mag wrong destination');
  await square('d2');await guideSquares(['d2'],'Mag selected source cancellation');await square('d2');await key('Escape');await guideSquares(['d2'],'Mag Escape cancellation');
  // Valid Turn 1 move d2->d3 -> scripted black reply a7->a6 -> Attraction unlocks
  await square('d2');
  await square('d3');
  await assertTutorialLock('Mag',/réponse de démonstration/i,'scripted reply waiting');
  await until("document.querySelector('[data-square=a6] .piece.b')?.textContent === '♟' && !document.querySelector('[data-spell=pull]').disabled");
  assert.ok(await ev("document.getElementById('tutorialHeading').textContent.includes('2/2')"));
  await guideSquares([],'Mag T2 awaits power card');await guidePower('pull','Mag Attraction card');
  const magPull=await boardEvidence();await square('d3');await square('d4');await key('2','Digit2');await unchanged(magPull,'Mag T2 wrong legal classical move');
  // Use keyboard shortcut 1, check source/destination stages, cancel once.
  await key('1','Digit1');
  await until("document.querySelector('[data-spell=pull]')?.getAttribute('aria-pressed') === 'true'");
  await guideSquares(['d7'],'Mag pull source');await square('d7');await guideSquares(['d5'],'Mag pull destination',['d7']);
  await square('d6');await unchanged(magPull,'Mag wrong pull target');await key('Escape');
  await guideSquares([],'Mag pull cancellation restores card');await guidePower('pull','Mag pull card restored');
  await key('1','Digit1');await square('d7');await square('d5');
  await until("document.getElementById('tutorialFeedback').dataset.tone === 'ok'");
  assert.ok(await ev("document.querySelector('[data-square=d5] .piece.b')?.textContent === '♟'"));
  assert.ok(await ev("document.querySelector('#arsenalW [data-spell=pull]').textContent.includes('CD 3') && document.querySelector('#arsenalW [data-spell=pull]').textContent.includes('2/3')"));
  assert.equal(await ev("document.getElementById('tutorialNext').hidden"), false);
  await assertTutorialLock('Mag',/validée/i,'lesson complete');

  // 3c. Volt interactive tutorial flow (T1 Speed blocks check -> CD 3 -> Surcharge Ra1->a5 -> CD 2)
  await click('tutorialNext');
  await until("document.getElementById('tutorialHeading').textContent.includes('Volt (1/2)')");
  assert.ok(await ev("document.querySelector('[data-square=e1]').classList.contains('check')"));
  assert.ok(await ev("!document.querySelector('[data-spell=speed]').disabled && document.querySelector('[data-spell=shield]').textContent.includes('T5') && document.querySelector('[data-spell=discharge]').textContent.includes('T10')"));
  await guideSquares([],'Volt awaits Vitesse card');await guidePower('speed','Volt speed card');
  const voltStart=await boardEvidence();await square('e1');await square('f1');await unchanged(voltStart,'Volt unrelated legal king evasion');
  await power('speed');await guideSquares(['d2'],'Volt speed source');
  await square('d2');await guideSquares(['e3','e4'],'Volt both accepted interpositions',['d2']);
  await square('f3');await unchanged(voltStart,'Volt incorrect speed target');
  await square('e4');
  await until("document.querySelector('[data-square=h5] .piece.b')?.textContent === '♛' && document.getElementById('tutorialHeading').textContent.includes('2/2')");
  assert.ok(await ev("!document.querySelector('[data-square=e1]').classList.contains('check')"));
  assert.ok(await ev("document.querySelector('[data-spell=speed]').disabled && document.querySelector('[data-spell=speed]').textContent.includes('CD 3')"));
  await guideSquares(['a1'],'Volt Surcharge source');await guidePower(null,'Volt classical surcharge');
  await square('a1');await guideSquares(['a3','a4','a5','a6'],'Volt free Surcharge arrivals',['a1']);
  await square('a5');
  await until("document.getElementById('tutorialFeedback').dataset.tone === 'ok'");
  assert.ok(await ev("document.querySelector('[data-square=a5] .piece.w')?.textContent === '♜' && document.querySelector('[data-square=a2] .piece.w')?.textContent === '♟'"));
  assert.ok(await ev("document.querySelector('#arsenalW [data-spell=speed]').textContent.includes('CD 2')"));

  // 3d. Excalibur interactive tutorial flow (Radial Blind d4->d6 -> CD 4 -> Exalted Blade d4->d6 -> 0/1)
  await click('tutorialNext');
  await until("document.getElementById('tutorialHeading').textContent.includes('Excalibur (1/2)')");
  await guideSquares([],'Excalibur awaits Blind');await guidePower('blind','Excalibur blind card');
  const excStart=await boardEvidence();await power('blade');await key('1','Digit1');await unchanged(excStart,'Excalibur other powers disabled');
  await power('blind');await guideSquares(['d4'],'Excalibur blind source');
  await square('d4');await guideSquares(['d6'],'Excalibur blind destination',['d4']);await square('d6');
  await until("document.querySelector('[data-square=a6] .piece.b')?.textContent === '♟' && document.getElementById('tutorialHeading').textContent.includes('2/2')");
  assert.ok(await ev("document.querySelector('[data-spell=blind]').disabled && document.querySelector('[data-spell=blind]').textContent.includes('CD 4')"));
  await guideSquares([],'Excalibur awaits Blade');await guidePower('blade','Excalibur blade card');
  await power('blade');await guideSquares(['d4'],'Excalibur blade source');
  await square('d4');await guideSquares(['d6'],'Excalibur blade destination',['d4']);await square('d6');
  await until("document.getElementById('tutorialFeedback').dataset.tone === 'ok'");
  assert.ok(await ev("!document.querySelector('[data-square=d6] .piece.b') && document.querySelector('[data-square=d4] .piece.w')?.textContent === '♞'"));
  assert.ok(await ev("document.getElementById('tutorialFeedback').textContent.includes('Parcours complet')"));
  assert.equal(await ev("[...document.querySelectorAll('[data-tutorial-switch].is-done')].length"), 3);
  await assertTutorialLock('Excalibur',/parcours terminé/i,'all complete');

  // 3e. Responsive mobile 390x844 check during active tutorial (zero horizontal overflow)
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await wait(100);
  assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'), true, 'No horizontal overflow during tutorial on mobile');
  await assertTutorialLock('Excalibur',/parcours terminé/i,'mobile complete');
  await cdp('Emulation.clearDeviceMetricsOverride');

  // 3f. Replay, Reset All, and Exit controls
  await click('tutorialReplay');
  await until("document.getElementById('tutorialHeading').textContent.includes('Excalibur (1/2)')");
  assert.equal(await ev("[...document.querySelectorAll('[data-tutorial-switch].is-done')].length"), 2);

  await click('tutorialResetAll');
  await until("document.getElementById('tutorialHeading').textContent.includes('Mag (1/2)')");
  assert.equal(await ev("[...document.querySelectorAll('[data-tutorial-switch].is-done')].length"), 0);

  // Replay Mag with a blocked double-step and the other accepted Volt branch via touch.
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  await guideSquares(['d2'],'mobile Mag source');const mobileMag=await boardEvidence();
  await touchSquare('c5');await touchSquare('c6');await unchanged(mobileMag,'mobile blocked move');
  await touchSquare('d2');await guideSquares(['d3'],'mobile Mag only d3',['d2']);await touchSquare('d4');await unchanged(mobileMag,'mobile Mag double advance blocked');await touchTarget('d3');
  await until("document.getElementById('tutorialHeading').textContent.includes('Mag (2/2)')");assert.ok(await ev("document.querySelector('[data-square=d3] .piece.w')&&!document.querySelector('[data-square=d4]').classList.contains('occupied')"));
  await ev("document.querySelector('[data-tutorial-switch=volt]').click()");
  await until("document.getElementById('tutorialHeading').textContent.includes('Volt (1/2)')");await guideSquares([],'mobile Volt awaits Vitesse card');
  await touch('#quickbar button[data-spell=speed]');await guideSquares(['d2'],'mobile Volt source');
  await touchSquare('d2');await guideSquares(['e3','e4'],'mobile Volt destination choices',['d2']);await touchTarget('e3');
  await until("document.getElementById('tutorialHeading').textContent.includes('Volt (2/2)')");assert.ok(await ev("document.querySelector('[data-square=e3] .piece.w')"));
  assert.ok(await ev("!document.querySelector('[data-square=e1]').classList.contains('check')"));await touchSquare('a1');await guideSquares(['a3','a4','a5','a6'],'mobile Volt Surcharge arrivals',['a1']);await touchTarget('a6');await until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});await cdp('Emulation.clearDeviceMetricsOverride');
  await click('tutorialExit');
  await until("document.getElementById('game').hidden && !document.getElementById('setup').hidden");
  assert.equal(await ev("document.getElementById('tutorialBar').hidden"), true);
  assert.equal(await ev("document.body.classList.contains('tutorial-active')"), false);
  assert.equal(await ev("document.activeElement?.id"), 'openTutorial');

  // Mobile overflow check on #setup with #tutorialEntry
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await wait(100);
  assert.equal(await ev('document.documentElement.scrollWidth <= innerWidth'), true, 'No horizontal overflow on setup with tutorial strip on mobile');
  await cdp('Emulation.clearDeviceMetricsOverride');

  // 3g. Isolation checks: zero localStorage profile/replay mutations, zero runtime errors, normal duel unaffected
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.profile.v1')"), null, 'Tutorial must never write progression profile');
  assert.equal(await ev("localStorage.getItem('echiquier-du-neant.ai-replay.v1')"), null, 'Tutorial must never write AI replay journal');
  if(journeys){await click('journeyBack');await click('journeyMulti');await click('chooseLocal');await until("!document.getElementById('duelSetup').hidden");}
  else await select('mode', 'local');
  await click('start');
  await until("!document.getElementById('game').hidden && document.querySelectorAll('.square').length === 64");
  assert.equal(await ev("document.getElementById('tutorialBar').hidden"), true);
  assert.equal(await ev("document.body.classList.contains('tutorial-active')"), false);
  await square('e2');await square('e4');
  assert.equal(await ev("document.querySelector('#powers').closest('[data-camp]').dataset.camp"),'b');
  assert.equal(await ev("document.querySelectorAll('.square[aria-disabled=true]').length"),0);
  assert.equal(await ev("document.querySelectorAll('.tutorial-guide,.tutorial-blocked').length"),0,'no tutorial guidance leaks into normal duel');
  assert.match(await ev("document.getElementById('status').textContent"),/^Noirs/);
  await click('restart');
  await click('yesReset');
  await until("document.getElementById('game').hidden");

  assert.deepEqual(errors, [], 'Zero runtime exceptions');
  assert.ok(requests.every(r => r.method === 'GET' && (r.path.startsWith('/echiquier/') || r.path === '/favicon.svg')), 'Zero external or API requests');
  console.log('PASS A18 headless Chrome E2E tutorial recette (Mag, Volt, Excalibur, replay/reset/exit, mobile, isolation)');
} finally {
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  await new Promise(r => server.close(r));
  await fs.rm(profile, { recursive: true, force: true }).catch(() => {});
}
