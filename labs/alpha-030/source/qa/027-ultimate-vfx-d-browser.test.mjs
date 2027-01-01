import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';

const root=path.resolve('public');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const requests=[];
const {createFourPosition,applyFourAction}=await import('../public/echiquier/four-engine.mjs');
const u=(seat,type,logical)=>({seat,type,moved:true,...(logical?{logical}:{})}),K={h1:u('s','k'),n8:u('e','k'),g14:u('n','k'),a7:u('w','k')};
const move=(from,to)=>({kind:'move',from,to}),cast=(spellId,from,to=from,extra={})=>({kind:'spell',spellId,from,to,...extra});
const run=(state,intent)=>{const r=applyFourAction(state,intent);assert.ok(r.ok,JSON.stringify({turn:state.turn,intent,code:r.code}));return r.state;};
const cycle=state=>[['n8','m8'],['g14','g13'],['a7','b7']].reduce((g,[a,b])=>run(g,g.board[a]?.type==='k'?move(a,b):move(b,a)),state);
const folliePieces={g5:u('s','n'),g7:u('e','n'),h6:u('w','p')},follieSetup=state=>cycle(run(state,cast('sketch','g6','g6',{mode:'spring'}))),follieStored=state=>cycle(run(follieSetup(state),cast('pleinair','g7','h6')));
const fourDefinitions={
 harrow:{kit:'harrow',pieces:{e5:u('s','n')},intent:{kind:'spell',spellId:'pact',from:'e5',to:'e5'}},
 harrowExpiry:{kit:'harrow',pieces:{e5:u('s','n')},intent:{kind:'move',from:'a7',to:'b7'},setup:state=>{for(const a of [{kind:'spell',spellId:'pact',from:'e5',to:'e5'},{kind:'move',from:'n8',to:'m8'},{kind:'move',from:'g14',to:'g13'}]){const r=applyFourAction(state,a);assert.ok(r.ok);state=r.state;}return state;}},
 follieStore:{kit:'follie',mode:'ffa',pieces:folliePieces,intent:cast('pleinair','g7','h6'),setup:follieSetup},
 folliePop:{kit:'follie',mode:'ffa',pieces:folliePieces,intent:{kind:'bonus',bonusId:'balloonPop',from:'h1',to:'h1'},setup:follieStored},
 follieAuto:{kit:'follie',mode:'ffa',pieces:folliePieces,intent:move('a7','b7'),setup:state=>{state=follieStored(state);for(const a of [move('h1','h2'),move('n8','m8'),move('g14','g13')])state=run(state,a);return state;}},
 grendel:{kit:'grendel',mode:'ffa',pieces:{f5:u('s','r'),f6:u('e','n'),f8:u('e','r')},intent:state=>cast('regurgitate','f5','f6',{stockId:state.grendel.entries[0].piece.id}),setup:state=>cycle(run(state,cast('feast','f5','f6')))},
 nekros:{kit:'nekros',mode:'ffa',turn:'e',pieces:{f5:u('s','p'),g5:u('e','r')},intent:state=>cast('shadows','d2','d2',{graveId:state.graves.s.at(-1).id}),setup:state=>[move('g5','f5'),move('g14','g13'),move('a7','b7')].reduce(run,state)},
 sevagoth:{kit:'sevagoth',mode:'ffa',pieces:{e5:u('s','n')},intent:cast('summonshadow','g2')},
 sirius:{kit:'siriusorion',mode:'ffa',pieces:{e5:u('s','q','sirius'),i5:u('s','q','orion'),g5:u('e','p'),f5:u('e','r')},intent:cast('clash','g5','g5',{mode:'destroy'}),setup:state=>{state.brotherState.teams.s.stars=['sirius','orion'];return state;}},
 lavos:{kit:'lavos',mode:'ffa',pieces:{e5:u('s','n'),h5:u('w','p')},intent:{kind:'spell',spellId:'probe',from:'e5',to:'e5',mode:'rank'},setup:state=>{state.powerSlots.s.ophidian.remaining=0;state.powerSlots.s.ophidian.readyAt=8;state.powerSlots.s.vial.readyAt=7;return state;}},
 koumei:{kit:'koumei',mode:'ffa',opts:{koumeiSeed:1},pieces:{f5:u('s','r'),g6:u('e','p')},intent:{kind:'spell',spellId:'bunraku',from:'f6',to:'f6'}},
 koumeiEmpty:{kit:'koumei',mode:'ffa',opts:{koumeiSeed:11},pieces:{f5:u('s','r')},intent:{kind:'spell',spellId:'bunraku',from:'f6',to:'f6'}},
 protea:{kit:'protea',pieces:{e5:u('s','n')},intent:{kind:'bonus',bonusId:'anchorRecall',from:'e5',to:'d5'},setup:state=>{state.proteaState.s.anchor={pieceId:state.board.e5.id,square:'d5',expiresAt:state.turns.s+4};return state;}},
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
      const spec=u.searchParams.get('fixture'),def=fourDefinitions[spec];if(!def)throw Error('unknown fixture');let state=createFourPosition({board:{...K,...def.pieces},mode:def.mode??'teams',topology:'cross',turn:def.turn??'s',kits:{s:def.kit},rapid:true,experimentalKits:true,heldKits:true,...def.opts});if(def.setup)state=def.setup(state);
      const action=typeof def.intent==='function'?def.intent(state):def.intent;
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
  const resize=async(width,height,mobile=width<600)=>{await cdp('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});await wait(100)};
  const reduced=async v=>cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:v?'reduce':'no-preference'}]});
  const read=()=>ev("({marks:Array.from(document.querySelectorAll('.ultimate-vfx-batch-mark')).map(e=>({spell:e.dataset.ultimateSpell,target:e.parentElement.dataset.vfxSeat?'seat:'+e.parentElement.dataset.vfxSeat:'cell:'+e.parentElement.querySelector('[data-square]')?.dataset.square,anim:e.getAnimations().length,motif:e.dataset.motif,text:e.textContent,roles:e.dataset.ultimateBatchRoles,spells:e.dataset.ultimateBatchSpells,stages:e.dataset.ultimateBatchStages,sources:e.dataset.ultimateBatchSources})),moves:Array.from(document.querySelectorAll('[data-ultimate-batch-id]')).map(e=>({id:e.dataset.ultimateBatchId,to:e.closest('[data-square]')?.dataset.square,anim:e.getAnimations().length}))})");
  const clean=()=>ev("!document.querySelector('[data-ultimate-batch-active],.ultimate-vfx-batch-mark,[data-ultimate-batch-id],.ultimate-vfx-lift,[data-ultimate-vfx-active],[data-tornado-active]')");
  const spells={harrow:'pact',nezha:'halo',protea:'anchor',follie:'pleinair',nekros:'shadows',koumei:'bunraku',lavos:'probe',narin:'hakchum',xaku:'vast'};
  const E=await import('../public/echiquier/engine.mjs'),D=await import('../public/echiquier/ultimate-vfx-duel.mjs'),R=await import('../public/echiquier/ultimate-vfx-registry.mjs'),{DUEL_VISUAL_REGISTRY:DR}=await import('../public/echiquier/ultimate-vfx-d-duel-registry.mjs'),{FOUR_VISUAL_REGISTRY:FR}=await import('../public/echiquier/ultimate-vfx-d-registry.mjs');
  const A12=await import('../public/echiquier/academy-p12.mjs'),A3=await import('../public/echiquier/academy-p3.mjs'),A4=await import('../public/echiquier/academy-p4.mjs'),A5=await import('../public/echiquier/academy-p5.mjs');
  const projected=(g,intent)=>{const s=D.snapshotDuelUltimate(g);return {...s,observed:R.observeDuelVisuals(g,s,DR,intent)};};
  async function duel(kit){const sp=spells[kit],lesson=[...A12.lessons,...A3.lessons,...A4.lessons,...A5.lessons].find(l=>l.id===kit),step=lesson.steps.find(step=>step.solution?.spellId===sp),intent=step.solution,g=step.createGame(),before=projected(g,intent);assert.ok(E.playSpell(g,sp,intent.from,intent.to));const after=projected(g,intent),expected=R.deriveCommittedVisuals({board:'duel',view:'live',committed:true,actor:before.seat,previousSeq:before.seq,nextSeq:after.seq,before,after,intent},DR);
    await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await ev("document.dispatchEvent(new CustomEvent('echiquier:academy-power',{detail:{frameId:"+JSON.stringify(kit)+",spellId:"+JSON.stringify(sp)+"}}))");await until("!document.getElementById('tutorialBar').hidden&&document.querySelectorAll('#board .square').length===64");await ev("document.querySelector('#board').scrollIntoView({block:'center',behavior:'instant'})");assert.ok(await clean());
    await ev("([...document.querySelectorAll('[data-spell="+sp+"]')].find(e=>!e.disabled&&e.getClientRects().length)).click()");
    if(intent.from&&intent.from!=='global'){
      if(/^[a-h][1-8]$/.test(intent.from))await square(intent.from);else if(/^(hunt|creuset|cut|frost):/.test(intent.from)){for(const sq of intent.from.split(':').slice(1))await square(sq);}else await ev("document.querySelector("+JSON.stringify('[data-choice="'+intent.from+'"]')+").click()");
      if(!await ev("!!document.querySelector('[data-ultimate-batch-active]')")&&intent.to!==intent.from)await square(intent.to);
      else if(!await ev("!!document.querySelector('[data-ultimate-batch-active]')")&&intent.to===intent.from&&expected.length&&/^[a-h][1-8]$/.test(intent.to))await square(intent.to);
    }
    return {expected,after};
  }
  function compare(actual,{expected,after}){const targets=new Set(),moved=[];const squareOf=id=>Array.isArray(after.pieces)?after.pieces.find(p=>p.id===id)?.square:Object.entries(after.board).find(([,p])=>p.id===id)?.[0];
    for(const row of expected)for(const e of row.effects){if(e.kind==='transfer'){targets.add('cell:'+e.from);targets.add('cell:'+e.to);moved.push({id:e.id,to:e.to});}else if(e.kind==='store')targets.add('cell:'+e.from);else if(['return','summon','revive'].includes(e.kind)){targets.add('cell:'+e.to);moved.push({id:e.id,to:e.to});}else if(e.kind==='link'){for(const id of e.ids)targets.add('cell:'+squareOf(id));}else if(e.kind.startsWith('seat-'))targets.add('seat:'+e.seat);else if(['resource','cooldown','roll'].includes(e.kind))targets.add('seat:'+row.seat);else targets.add('cell:'+(e.square??e.to));}
    assert.deepEqual(actual.marks.map(e=>e.target).sort(),[...targets].sort());assert.ok(actual.marks.every(e=>e.anim===1&&e.text&&e.motif&&e.roles&&e.spells));assert.deepEqual(actual.moves.map(({id,to})=>({id,to})).sort((a,b)=>a.id.localeCompare(b.id)),moved.sort((a,b)=>a.id.localeCompare(b.id)));assert.ok(actual.moves.every(e=>e.anim===1),'no duplicate D motion transforms');
    for(const row of expected){assert.ok(actual.marks.some(m=>m.spells.split(' ').includes(row.spellId)&&m.stages.split(' ').includes(row.stage)&&m.sources.split(' ').includes(row.seat)));for(const e of row.effects){if(e.kind==='roll')assert.ok(actual.marks.find(m=>m.target==='seat:'+row.seat).text.includes(e.dice.join('·')));if(e.kind==='resource'||e.kind==='cooldown')assert.ok(actual.marks.find(m=>m.target==='seat:'+row.seat).text.includes(e.before+'→'+e.after));}}
  }
  await resize(1280,920);if(!process.argv.includes('--hud-only'))for(const kit of Object.keys(spells)){const result=await duel(kit);compare(await read(),result);await wait(100);await shot('duel-d-'+kit);await wait(850);assert.ok(await clean());if(['follie','koumei','lavos','narin'].includes(kit))await shot('duel-d-'+kit+'-final');console.log(result.expected.length?'PASS actual D Academy duel':'HOLD/static D Academy duel',kit);}
  async function four(kit){await cdp('Page.navigate',{url:origin+'/echiquier/four/?fixture='+kit});await until('!!window.fixtureCommit&&!!window.fixtureResult?.ok');await click('four-start');await until("!document.getElementById('four-game').hidden");await ev("document.querySelector('#four-board').scrollIntoView({block:'center',behavior:'instant'})");assert.ok(await clean());const data=await ev('({before:fixtureState,result:fixtureResult,intent:fixtureAction})');const expected=R.deriveCommittedVisuals({board:'four',view:'live',committed:true,actor:data.before.turn,previousSeq:0,nextSeq:1,before:data.before,after:data.result.state,intent:data.intent,events:data.result.events},FR);assert.ok(expected.length,kit);await ev('fixtureCommit({kind:"spell",spellId:fixtureAction.spellId??"unknown",from:"a1",to:"a1"})');assert.ok(await clean());await ev('fixtureCommit(fixtureAction)');return {expected,after:data.result.state};}
  // The actual committed dice must stay visible with the centered board on desktop.
  const hudFailures=[];
  for(const [width,height] of [[1920,1080],[1280,920],[1366,768],[851,768],[900,768],[1024,768],[1280,1101],[1280,1160],[1280,1161]]){
    await resize(width,height);const result=await four('koumeiEmpty');compare(await read(),result);
    const geometry=await ev(`(()=>{const box=e=>{if(!e)throw new Error('Missing HUD element');const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};};const camp=s=>document.querySelector('#camp-'+s),south=camp('s');return {viewport:{width:innerWidth,height:innerHeight},overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,board:box(document.querySelector('#four-board')),camps:Object.fromEntries(['n','w','e','s'].map(s=>[s,box(camp(s))])),stats:[...south.querySelectorAll('h3,p')].map(box),mark:box(south.querySelector('.ultimate-vfx-batch-mark')),areas:getComputedStyle(document.querySelector('.arena')).gridTemplateAreas};})()`);
    const {board,camps:{n,w,e,s},mark,stats,viewport}=geometry;
    const visible=r=>r.width>0&&r.height>0&&r.left>=0&&r.right<=viewport.width&&r.top>=0&&r.bottom<=viewport.height;
    const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
    const contains=(a,b)=>a.left<=b.left&&a.right>=b.right&&a.top<=b.top&&a.bottom>=b.bottom;
    const cards=[n,w,e,s];
    const failures=[
      ['viewport geometry',viewport.width===width&&viewport.height===height],
      ['expected grid at height boundary',geometry.areas===(height<=1160?'"north board ." "west board east" ". board south"':'"north north north" "west board east" "south south south"')],
      ['no horizontal overflow',geometry.overflow<=1],
      ['board fully visible and playable',visible(board)&&board.width/14>=30],
      ['all four cards visible and disjoint from board',cards.every(c=>visible(c)&&!overlap(c,board))],
      ['four cards mutually disjoint',cards.every((a,i)=>cards.slice(i+1).every(b=>!overlap(a,b)))],
      ['cardinal order',n.bottom<=Math.min(w.top,e.top)&&Math.max(w.bottom,e.bottom)<=s.top],
      ['real dice visible in seat',visible(mark)&&contains(s,mark)],
      ['dice not obscuring any seat statistics',stats.length>=3&&stats.every(p=>!overlap(p,mark))],
    ].filter(([,ok])=>!ok).map(([name])=>name);
    console.log(failures.length?'FAIL centered South HUD':'PASS centered South HUD',width,height,JSON.stringify({failures,...geometry}));
    hudFailures.push(...failures.map(f=>`${width}x${height}: ${f}`));
    await shot('four-south-hud-'+width+'x'+height);await wait(850);assert.ok(await clean(),'HUD cleanup after each case');
  }
  // Landscape phones must keep existing scroll/overview layout, never the compact desktop arrangement.
  for(const [width,height] of [[896,414],[932,430]]){
    await resize(width,height,true);const result=await four('koumeiEmpty');compare(await read(),result);
    const geometry=await ev(`(()=>{const arena=document.querySelector('.arena'),board=document.querySelector('#four-board'),scroll=document.querySelector('#four-scroll');return {viewport:{width:innerWidth,height:innerHeight},areas:getComputedStyle(arena).gridTemplateAreas,board:board.getBoundingClientRect().width,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,scroll:scroll.scrollWidth-scroll.clientWidth};})()`);
    const failures=[];
    if(geometry.viewport.width!==width||geometry.viewport.height!==height)failures.push('viewport geometry');
    if(geometry.areas!==`"north north north" "west board east" "south south south"`)failures.push('landscape original grid');
    if(geometry.overflow>1||geometry.board/14<30)failures.push('landscape normal viewport/cell size');
    await wait(850);assert.ok(await clean(),'landscape cleanup');await click('four-overview');
    const overview=await ev(`(()=>{const b=document.querySelector('#four-board'),s=document.querySelector('#four-scroll');return {height:b.getBoundingClientRect().height,overflow:s.scrollWidth-s.clientWidth,overview:b.classList.contains('overview')};})()`);
    if(!overview.overview||overview.height>height-30||overview.overflow>1)failures.push('landscape overview');
    console.log(failures.length?'FAIL wide landscape':'PASS wide landscape',width,height,JSON.stringify({failures,...geometry,overview}));
    hudFailures.push(...failures.map(f=>`${width}x${height}: ${f}`));
  }
  assert.deepEqual(hudFailures,[]);
  await resize(1280,920);assert.deepEqual(await ev('({width:innerWidth,height:innerHeight})'),{width:1280,height:920});
  if(!process.argv.includes('--hud-only')){
  for(const kit of Object.keys(fourDefinitions)){const result=await four(kit);compare(await read(),result);await wait(100);await shot('four-d-'+kit);await wait(850);assert.ok(await clean());if(['follieStore','folliePop','follieAuto','harrowExpiry','koumeiEmpty','lavos'].includes(kit))await shot('four-d-'+kit+'-final');console.log('PASS actual D four-seat',kit);}
  await resize(390,844);let result=await four('protea');compare(await read(),result);const scroll=await ev("(()=>{const e=document.getElementById('four-scroll'),old=e.scrollLeft;e.scrollLeft=old===0?e.scrollWidth-e.clientWidth:0;return {old,now:e.scrollLeft}})()");assert.notEqual(scroll.old,scroll.now);await until("!document.querySelector('[data-ultimate-batch-active]')");assert.ok(await clean());await reduced(true);await four('harrow');assert.ok(await clean());}
  assert.deepEqual(errors,[]);
}finally{socket?.close();chrome.kill();server.close();if(path.dirname(profile)===os.tmpdir()&&path.basename(profile).startsWith('relais-impact-qa-'))await fs.rm(profile,{recursive:true,force:true}).catch(()=>{});}
