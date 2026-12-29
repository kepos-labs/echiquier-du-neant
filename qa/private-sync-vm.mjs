import {runPrivateClientModule} from './private-client-module-vm.mjs';
import vm from 'node:vm';
import {createMutationObserverHarness} from './private-dom-vm.mjs';


export function createDeterministicClientEnv({
 origin,
 initialPath = '/',
 initialSession = null,
 initialPending = null,
 initialHidden = false,
 fetchHook = null,
 clientSource
}) {
 const storage = new Map();
 if (initialSession) storage.set('void-chess.private.session.v1', JSON.stringify(initialSession));
 if (initialPending) storage.set('void-chess.private.session.v1.pending', JSON.stringify(initialPending));

 let nowMs = 1_700_000_000_000;
 let nextTimerId = 1;
 const intervals = new Map();
 const timeouts = new Map();

 const {MutationObserver,notify}=createMutationObserverHarness();
 const makeClassList = () => {
  const set = new Set();
  return {
   add: c => set.add(c),
   remove: c => set.delete(c),
   contains: c => set.has(c),
   toggle: (c, force) => {
    if (force === undefined) {
     if (set.has(c)) { set.delete(c); return false; }
     set.add(c);
     return true;
    }
    if (force) { set.add(c); return true; }
    set.delete(c);
    return false;
   }
  };
 };

 const makeEl = (tag = 'div', id = '') => ({
  tagName: tag.toUpperCase(),
  id,
  textContent: '',
  value: '',
  className: '',
  hidden: false,
  disabled: false,
  checked: false,
  dataset: {},
  children: [],
  parentElement: null,
  validity: {valid: true},
  classList: makeClassList(),
  style: {setProperty() {},removeProperty() {}},
  attributes: new Map(),
  listeners: new Map(),
  setAttribute(k, v) { this.attributes.set(k, String(v)); },
  getAttribute(k) { return this.attributes.get(k) ?? null; },
  removeAttribute(k) { this.attributes.delete(k); },
  contains(node) { for(let p=node;p;p=p.parentElement)if(p===this)return true;return false; },
  get isConnected() {return body.contains(this);},
  append(...items) {
   for(const item of items){
    if(item.parentElement)item.remove();
    item.parentElement=this;this.children.push(item);
   }
   if(items.length)notify(this,items);
  },
  prepend(...items) {
   for(const item of items){if(item.parentElement)item.remove();item.parentElement=this;}
   this.children.unshift(...items);if(items.length)notify(this,items);
  },
  before(...items) {
   const parent=this.parentElement;if(!parent)return;
   for(const item of items){if(item.parentElement)item.remove();item.parentElement=parent;}
   parent.children.splice(parent.children.indexOf(this),0,...items);if(items.length)notify(parent,items);
  },
  remove() {
   const parent=this.parentElement;if(!parent)return;
   parent.children=parent.children.filter(item=>item!==this);this.parentElement=null;
   notify(parent,[],[this]);
  },
  replaceChildren(...items) {
   const removed=this.children;for(const item of removed)item.parentElement=null;
   this.children=[];if(removed.length)notify(this,[],removed);this.append(...items);
  },
  addEventListener(ev, fn) { this.listeners.set(ev, fn); },
  closest(selector) { for(let p=this;p;p=p.parentElement)if(p.matches?.(selector))return p;return null; },
  querySelector(selector) { return this.querySelectorAll(selector)[0]??null; },
  querySelectorAll(selector) {
   const direct=selector.startsWith(':scope > '),match=direct?selector.slice(9):selector,result=[];
   const visit=e=>{for(const child of e.children||[]){if(child.matches?.(match))result.push(child);if(!direct)visit(child);}};
   visit(this);return result;
  },
  getAnimations() { return []; },
  matches(selector) {
   if(selector.startsWith('.'))return this.className.split(/\s+/).includes(selector.slice(1))||this.classList.contains(selector.slice(1));
   if(selector.startsWith('#'))return this.id===selector.slice(1);
   return this.tagName===selector.toUpperCase();
  },
  select() {}
 });

 const elements = new Map();
 const getEl = id => {
  if (!elements.has(id)) {
   const e = makeEl(id==='actions'||id==='opponentArsenal'?'section':'div', id);
   if (id === 'preset') e.value = 'intro';
   if (id === 'entry') e.hidden = false;
   if (id === 'lobby' || id === 'match' || id === 'resignConfirm' || id === 'turnTransmission') e.hidden = true;
   elements.set(id, e);
   const parentId=id==='powers'?'actions':id==='opponentPowers'?'opponentArsenal':null;
   (parentId?getEl(parentId):body).append(e);
  }
  return elements.get(id);
 };

 const body = makeEl('body');
 const location = {origin, href: origin + initialPath};
 const history = {
  replaceState(_s, _t, nextUrl) {
   location.href = new URL(nextUrl, origin).href;
  }
 };
 const sessionStorage = {
  getItem: k => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: k => storage.delete(k)
 };

 const docListeners = new Map();
 const winListeners = new Map();
 const addListener = (map, ev, fn) => {
  if (!map.has(ev)) map.set(ev, []);
  map.get(ev).push(fn);
 };

 const document = {
  body,
  hidden: initialHidden,
  visibilityState: initialHidden ? 'hidden' : 'visible',
  getElementById: getEl,
  createElement: tag => makeEl(tag),
  createTextNode: text => ({textContent:String(text),parentElement:null,remove(){const parent=this.parentElement;if(parent){parent.children=parent.children.filter(item=>item!==this);this.parentElement=null;notify(parent,[],[this]);}}}),
  addEventListener: (ev, fn) => addListener(docListeners, ev, fn)
 };

 const fetchCalls = [];
 let inFlightCount = 0;
 let maxConcurrentFetches = 0;
 let maxConcurrentSyncs = 0;
 let inFlightSyncs = 0;

 const browserFetch = async (pathOrUrl, options = {}) => {
  const method = options.method || 'GET';
  const isRoomSync = method === 'GET' && /^\/rooms\/[A-F0-9]{16}$/.test(pathOrUrl);
  fetchCalls.push({
   at: nowMs,
   path: pathOrUrl,
   method,
   body: options.body ? JSON.parse(options.body) : null
  });
  inFlightCount++;
  if (inFlightCount > maxConcurrentFetches) maxConcurrentFetches = inFlightCount;
  if (isRoomSync) {
   inFlightSyncs++;
   if (inFlightSyncs > maxConcurrentSyncs) maxConcurrentSyncs = inFlightSyncs;
  }
  const fullUrl = new URL(pathOrUrl, origin).href;
  const headers = new Headers(options.headers || {});
  if (method === 'POST') headers.set('origin', origin);
  const run = () => fetch(fullUrl, {
   method,
   headers,
   body: options.body,
   redirect: 'manual',
   signal: options.signal
  });
  try {
   return fetchHook ? await fetchHook(pathOrUrl, options, run, nowMs) : await run();
  } finally {
   inFlightCount--;
   if (isRoomSync) inFlightSyncs--;
  }
 };

 const windowObj = {
  fetch: browserFetch,
  location,
  history,
  sessionStorage,
  document,
  confirm: () => true,
  addEventListener: (ev, fn) => addListener(winListeners, ev, fn)
 };

 const FakeDate = class extends Date {
  constructor(...args) {
   if (args.length === 0) super(nowMs);
   else super(...args);
  }
  static now() { return nowMs; }
 };

 const fakeSetInterval = (fn, delay = 0) => {
  const id = nextTimerId++;
  const d = Math.max(1, Number(delay) || 1);
  intervals.set(id, {id, fn, delay: d, nextRun: nowMs + d});
  return id;
 };
 const fakeClearInterval = id => { intervals.delete(id); };
 const fakeSetTimeout = (fn, delay = 0) => {
  const id = nextTimerId++;
  const d = Math.max(0, Number(delay) || 0);
  timeouts.set(id, {id, fn, delay: d, nextRun: nowMs + d});
  return id;
 };
 const fakeClearTimeout = id => { timeouts.delete(id); };

 const context = vm.createContext({
  window: windowObj,
  document,
  MutationObserver,
  location,
  history,
  sessionStorage,
  navigator: {onLine: true},
  fetch: browserFetch,
  Date: FakeDate,
  URL,
  Headers,
  TextDecoder,
  AbortSignal,
  AbortController,
  crypto: globalThis.crypto,
  btoa: globalThis.btoa,
  Option: class Option { constructor(text, value) { this.text = text; this.value = value; this.style = {setProperty() {}}; } },
  matchMedia: () => ({matches: true}),
  confirm: () => true,
  setTimeout: fakeSetTimeout,
  clearTimeout: fakeClearTimeout,
  setInterval: fakeSetInterval,
  clearInterval: fakeClearInterval,
  queueMicrotask,
  Promise,
  console
 });

 const flushMicrotasks = async (rounds = 8) => {
  for (let i = 0; i < rounds; i++) await Promise.resolve();
 };

 const runClient = async () => {
  await runPrivateClientModule(context,clientSource);
  await flushMicrotasks();
 };

 const activeIntervalDelays = () => [...intervals.values()].map(t => t.delay);
 const activePollDelay = () => {
  const delays = activeIntervalDelays();
  return delays.length ? delays[delays.length - 1] : null;
 };

 const advanceBy = async ms => {
  const target = nowMs + ms;
  let guard = 0;
  while (guard++ < 5000) {
   let earliest = null;
   for (const t of intervals.values()) {
    if (t.nextRun <= target && (!earliest || t.nextRun < earliest.nextRun)) {
     earliest = {kind: 'interval', entry: t, nextRun: t.nextRun};
    }
   }
   for (const t of timeouts.values()) {
    if (t.nextRun <= target && (!earliest || t.nextRun < earliest.nextRun)) {
     earliest = {kind: 'timeout', entry: t, nextRun: t.nextRun};
    }
   }
   if (!earliest) break;
   nowMs = earliest.nextRun;
   if (earliest.kind === 'interval') {
    earliest.entry.nextRun = nowMs + earliest.entry.delay;
    await earliest.entry.fn();
   } else {
    timeouts.delete(earliest.entry.id);
    await earliest.entry.fn();
   }
   await flushMicrotasks();
  }
  nowMs = target;
  await flushMicrotasks();
 };

 const setVisibility = async hidden => {
  document.hidden = hidden;
  document.visibilityState = hidden ? 'hidden' : 'visible';
  for (const fn of docListeners.get('visibilitychange') || []) {
   await fn({type: 'visibilitychange'});
  }
  await flushMicrotasks();
 };

 const emitWindow = async eventName => {
  if (eventName === 'offline') context.navigator.onLine = false;
  if (eventName === 'online') context.navigator.onLine = true;
  for (const fn of winListeners.get(eventName) || []) {
   await fn({type: eventName});
  }
  await flushMicrotasks();
 };

 const waitForIdle = async (timeoutMs = 2000) => {
  const deadline = Date.now() + timeoutMs;
  while (inFlightCount > 0 && Date.now() < deadline) {
   await new Promise(r => setTimeout(r, 5));
  }
  await flushMicrotasks(12);
 };

 return {
  getEl,
  sessionStorage,
  location,
  fetchCalls,
  runClient,
  advanceBy,
  setVisibility,
  emitWindow,
  activeIntervalDelays,
  activePollDelay,
  getNow: () => nowMs,
  setNow: t => { nowMs = t; },
  getMaxConcurrentSyncs: () => maxConcurrentSyncs,
  getMaxConcurrentFetches: () => maxConcurrentFetches,
  flushMicrotasks,
  waitForIdle
 };
}
