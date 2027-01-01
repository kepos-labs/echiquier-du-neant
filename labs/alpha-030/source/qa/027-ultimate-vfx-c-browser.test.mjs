import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';

const root=path.resolve('public');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const requests=[];
const {createFourPosition}=await import('../public/echiquier/four-engine.mjs');
const u=(seat,type,logical)=>({seat,type,moved:true,...(logical?{logical}:{})}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const fourDefinitions={
 chroma:{pieces:{e4:u('s','r'),e5:u('e','n'),f4:u('w','n'),g4:u('s','p')},intent:{spellId:'effigy',from:'e4',to:'e4'}},
 oraxia:{pieces:{f5:u('s','r','weaver'),g4:u('s','r','weaver')},intent:{spellId:'silky',from:'f5',to:'a6'}},
 baruuk:{pieces:{f5:u('s','n'),f6:u('e','p'),f7:u('n','n'),f8:u('w','n'),g6:u('s','p')},intent:{spellId:'serenestorm',from:'f5',to:'f6'}},
 styanax:{pieces:{f4:u('s','r'),f2:u('s','p'),f6:u('e','p'),f7:u('w','n'),f9:u('n','n')},intent:{spellId:'laststand',from:'f1',to:'f1'}},
 vauban:{pieces:{e5:u('s','n')},intent:{spellId:'bastille',from:'g7',to:'g7',mode:'bastille'}},
 voruna:{pieces:{e3:u('s','n'),f5:u('e','n')},intent:{spellId:'ulfrun',from:'e3',to:'f4',target:'f5'}},
 ivara:{pieces:{e5:u('s','n'),g7:u('e','n')},intent:{spellId:'artemis',from:'e5',to:'g7'}},
 gyre:{pieces:{e5:u('s','n'),f5:u('e','p'),g5:u('e','p'),h5:u('w','p')},intent:{spellId:'rotor',from:'f5',to:'f5'}},
};


const server=createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://127.0.0.1');
    requests.push({method:req.method,path:u.pathname});
    let p=path.resolve(root,'.'+u.pathname);
    if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}
    if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');
    const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};
    res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');
    let body=await fs.readFile(p);
    if(u.searchParams.get('fixture')&&p.endsWith(path.join('four','index.html'))){
      const spec=u.searchParams.get('fixture'),def=fourDefinitions[spec];if(!def)throw Error('unknown fixture');const state=createFourPosition({board:{...K,...def.pieces},mode:'teams',topology:'cross',turn:'s',kits:{s:spec},rapid:true,experimentalKits:true,heldKits:true});if(spec==='baruuk')state.restraints.s=0;
      const action={kind:'spell',...def.intent};
      body=body.toString('utf8').replace(/<script type="module" src="\.\/four-page\.mjs[^"]*"><\/script>/,`<script type="module">import {mountFourUI} from './four-ui.mjs?v=25.0';import {applyFourAction} from '../four-engine.mjs?v=25.0';const state=${JSON.stringify(state)},action=${JSON.stringify(action)};window.fixtureState=state;window.fixtureAction=action;window.fixtureResult=applyFourAction(state,action);window.fixtureCommit=mountFourUI(document,{createGame:()=>state}).commitLocalFixture;</script>`);
    }
    res.end(body);
  }catch{
    res.writeHead(404);res.end();
  }
});

await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-impact-qa-'));
const candidates=[
  process.env.CHROME_PATH,
  process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',
  process.platform==='linux'?'/usr/bin/chromium':null
].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break;}catch{}}
if(!chromePath){
  server.close();
  throw new Error('Chrome/Chromium non trouvÃƒÂ©. DÃƒÂ©finir CHROME_PATH.');
}

const chrome=spawn(chromePath,[
  '--headless=new','--disable-gpu','--disable-background-networking',
  '--no-first-run','--no-default-browser-check','--remote-debugging-port=0',
  '--user-data-dir='+profile,'--window-size=1280,920','about:blank'
],{windowsHide:true,stdio:'ignore'});

let socket;
try{
  let port;
  for(let i=0;i<80;i++){
    try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}
    catch{await wait(100);}
  }
  if(!port)throw new Error('CDP not ready');
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail;});

  let id=0;
  const pending=new Map(),errors=[];
  socket.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.id&&pending.has(m.id)){
      const [ok,fail]=pending.get(m.id);pending.delete(m.id);
      m.error?fail(new Error(JSON.stringify(m.error))):ok(m.result);
    }else if(m.method==='Runtime.exceptionThrown'){
      errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
    }
  };
  const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  async function until(expr){for(let i=0;i<120;i++){if(await ev(expr))return;await wait(50);}throw new Error('Timeout: '+expr);}
  const click=elId=>ev('document.getElementById('+JSON.stringify(elId)+').click()');
  const select=(elId,v)=>ev('(()=>{let e=document.getElementById('+JSON.stringify(elId)+');e.value='+JSON.stringify(v)+';e.dispatchEvent(new Event("change",{bubbles:true}))})()');
  const square=s=>ev('document.querySelector('+JSON.stringify('[data-square="'+s+'"]')+').click()');



  await cdp('Page.enable');await cdp('Runtime.enable');
  const shot=async label=>{const dir=process.env.ULTIMATE_VFX_SCREEN_DIR;if(!dir)return;await fs.mkdir(dir,{recursive:true});const ss=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.join(dir,label+'.png'),Buffer.from(ss.data,'base64'));};
  const resize=async(width,height)=>{await cdp('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1});await wait(100)};
  const reduced=async v=>cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:v?'reduce':'no-preference'}]});
  const read=()=>ev("({marks:Array.from(document.querySelectorAll('.ultimate-vfx-batch-mark')).map(e=>({spell:e.dataset.ultimateSpell,target:e.parentElement.dataset.vfxSeat?'seat:'+e.parentElement.dataset.vfxSeat:'cell:'+e.parentElement.querySelector('[data-square]')?.dataset.square,anim:e.getAnimations().length,motif:e.dataset.motif,text:e.textContent,roles:e.dataset.ultimateBatchRoles})),moves:Array.from(document.querySelectorAll('[data-ultimate-batch-id]')).map(e=>({id:e.dataset.ultimateBatchId,to:e.closest('[data-square]')?.dataset.square,anim:e.getAnimations().length}))})");
  const clean=()=>ev("!document.querySelector('[data-ultimate-batch-active],.ultimate-vfx-batch-mark,[data-ultimate-batch-id],.ultimate-vfx-lift,[data-ultimate-vfx-active],[data-tornado-active]')");
  const spells={ash:'fatalteleport',mirage:'prism',chroma:'effigy',oraxia:'silky',vauban:'bastille',ivara:'artemis',voruna:'ulfrun',caliban:'fusionstrike',gyre:'rotor',citrine:'crystallize',nokko:'sporesource'};
  const E=await import('../public/echiquier/engine.mjs'),D=await import('../public/echiquier/ultimate-vfx-duel.mjs'),R=await import('../public/echiquier/ultimate-vfx-registry.mjs'),{DUEL_VISUAL_REGISTRY:DR}=await import('../public/echiquier/ultimate-vfx-c-duel-registry.mjs'),{FOUR_VISUAL_REGISTRY:FR}=await import('../public/echiquier/ultimate-vfx-c-registry.mjs');
  const A12=await import('../public/echiquier/academy-p12.mjs'),A3=await import('../public/echiquier/academy-p3.mjs'),A4=await import('../public/echiquier/academy-p4.mjs'),A5=await import('../public/echiquier/academy-p5.mjs');
  const projected=(g,intent)=>{const s=D.snapshotDuelUltimate(g);return {...s,observed:R.observeDuelVisuals(g,s,DR,intent)};};
  async function duel(kit){const sp=spells[kit],lesson=[...A12.lessons,...A3.lessons,...A4.lessons,...A5.lessons].find(l=>l.id===kit),step=lesson.steps.find(step=>step.solution?.spellId===sp),intent=step.solution,g=step.createGame(),before=projected(g,intent);assert.ok(E.playSpell(g,sp,intent.from,intent.to));const after=projected(g,intent),expected=R.deriveCommittedVisuals({board:'duel',view:'live',committed:true,actor:before.seat,previousSeq:before.seq,nextSeq:after.seq,before,after,intent},DR);
  await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await ev("document.dispatchEvent(new CustomEvent('echiquier:academy-power',{detail:{frameId:"+JSON.stringify(kit)+",spellId:"+JSON.stringify(sp)+"}}))");await until("!document.getElementById('tutorialBar').hidden&&document.querySelectorAll('#board .square').length===64");await ev("document.querySelector('#board').scrollIntoView({block:'center',behavior:'instant'})");assert.ok(await clean());
  await ev("([...document.querySelectorAll('[data-spell="+sp+"]')].find(e=>!e.disabled&&e.getClientRects().length)).click()");
  if(intent.from&&intent.from!=='global'){
    if(/^[a-h][1-8]$/.test(intent.from))await square(intent.from);else if(/^(hunt|creuset|cut):/.test(intent.from)){for(const sq of intent.from.split(':').slice(1))await square(sq);}else await ev("document.querySelector("+JSON.stringify('[data-choice="'+intent.from+'"]')+").click()");
    if(!await ev("!!document.querySelector('[data-ultimate-batch-active]')")&&intent.to!==intent.from)await square(intent.to);
    else if(!await ev("!!document.querySelector('[data-ultimate-batch-active]')")&&intent.to===intent.from&&expected.length)await square(intent.to);
  }
  if(!expected.length){const gone=before.pieces.filter(p=>!after.pieces.some(q=>q.id===p.id));assert.ok(gone.length);const rendered=await ev("Array.from(document.querySelectorAll('#board [data-vfx-piece-id]')).map(e=>e.dataset.vfxPieceId)");assert.ok(gone.every(p=>!rendered.includes(p.id)),'HOLD cast still commits engine outcome');}
  return {expected,after};
  }
  function compare(actual,{expected,after}){const effects=expected.flatMap(row=>row.effects),targets=new Set(),moved=[];const squareOf=id=>Array.isArray(after.pieces)?after.pieces.find(p=>p.id===id)?.square:Object.entries(after.board).find(([,p])=>p.id===id)?.[0];
    for(const e of effects){if(e.kind==='transfer'){targets.add('cell:'+e.from);targets.add('cell:'+e.to);moved.push({id:e.id,to:e.to});}else if(e.kind==='link'){for(const id of e.ids)targets.add('cell:'+squareOf(id));}else if(e.kind.startsWith('seat-'))targets.add('seat:'+e.seat);else targets.add('cell:'+(e.square??e.to));}
    assert.deepEqual(actual.marks.map(e=>e.target).sort(),[...targets].sort());assert.ok(actual.marks.every(e=>e.anim===1&&e.text&&e.spell===expected[0].spellId&&e.motif&&e.roles));assert.deepEqual(actual.moves.map(({id,to})=>({id,to})).sort((a,b)=>a.id.localeCompare(b.id)),moved.sort((a,b)=>a.id.localeCompare(b.id)));assert.ok(actual.moves.every(e=>e.anim===1),'no duplicate C motion transforms');
  }
  await resize(1280,920);for(const kit of Object.keys(spells)){const result=await duel(kit);compare(await read(),result);await wait(100);await shot('duel-c-'+kit);await wait(850);assert.ok(await clean());if(['ash','oraxia','gyre','caliban'].includes(kit))await shot('duel-c-'+kit+'-final');console.log(result.expected.length?'PASS actual C Academy duel':'HOLD/static C Academy duel',kit);}
  async function four(kit){await cdp('Page.navigate',{url:origin+'/echiquier/four/?fixture='+kit});await until('!!window.fixtureCommit&&!!window.fixtureResult?.ok');await click('four-start');await until("!document.getElementById('four-game').hidden");await ev("document.querySelector('#four-board').scrollIntoView({block:'center',behavior:'instant'})");assert.ok(await clean());const data=await ev('({before:fixtureState,result:fixtureResult,intent:fixtureAction})');const expected=R.deriveCommittedVisuals({board:'four',view:'live',committed:true,actor:data.before.turn,previousSeq:0,nextSeq:1,before:data.before,after:data.result.state,intent:data.intent,events:data.result.events},FR);assert.ok(expected.length,kit);await ev('fixtureCommit({kind:"spell",spellId:fixtureAction.spellId,from:"a1",to:"a1"})');assert.ok(await clean());await ev('fixtureCommit(fixtureAction)');return {expected,after:data.result.state};}
  for(const kit of Object.keys(fourDefinitions)){const result=await four(kit);compare(await read(),result);await wait(100);await shot('four-c-'+kit);await wait(850);assert.ok(await clean());if(['voruna','styanax'].includes(kit))await shot('four-c-'+kit+'-final');console.log('PASS actual C four-seat',kit);}
  await resize(390,844);let result=await four('oraxia');compare(await read(),result);await ev("(()=>{const e=document.getElementById('four-scroll');e.scrollLeft=e.scrollLeft===0?e.scrollWidth-e.clientWidth:0})()");await until("!document.querySelector('[data-ultimate-batch-active]')");assert.ok(await clean());await reduced(true);await four('styanax');assert.ok(await clean());assert.deepEqual(errors,[]);
}finally{socket?.close();chrome.kill();server.close();if(path.dirname(profile)===os.tmpdir()&&path.basename(profile).startsWith('relais-impact-qa-'))await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
