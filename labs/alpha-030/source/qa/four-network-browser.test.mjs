import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';import {startFourServer} from '../server/four-server.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=JSON.stringify;
const enableStarters=process.argv.includes('--starters'),links=process.argv.includes('--links');
// Several Chrome tabs fetch the full DEV_STATIC graph from one loopback address.
const server=await startFourServer({serveGame:true,port:0,enableStarters,maxRequestsPerMinute:3000,maxGlobalRequestsPerMinute:3000}),origin=server.url,profile=await fs.mkdtemp(path.join(os.tmpdir(),'four-net-ui-'));
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sockets=[];
try{
 let port;for(let i=0;i<100;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}}assert.ok(port);
 async function makeTab(url){
  const info=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
  const socket=new WebSocket(info.webSocketDebuggerUrl);sockets.push(socket);await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});
  let id=0;const pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(q(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
  const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(q({id:n,method,params}))});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(q(r.exceptionDetails));return r.result.value};
  const until=async expr=>{for(let i=0;i<160;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr+' / '+await ev("document.getElementById('four-network-status')?.textContent"))};
  const click=async selector=>{await until('!!document.querySelector('+q(selector)+')&&!document.querySelector('+q(selector)+').disabled');await ev('document.querySelector('+q(selector)+').click()')};
  await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Page.navigate',{url});await until("!!document.getElementById('four-start')&&!document.getElementById('four-start').disabled");
  return {cdp,ev,until,click,errors};
 }
 const entry=origin+'/echiquier/four/';
 const host=await makeTab(entry);
 if(!enableStarters){
  await host.ev("document.querySelector('[name=four-ruleset][value=starters]').click()");
  await host.click('#four-private-open');await host.until("document.getElementById('four-private-create').disabled");
  assert.match(await host.ev("document.getElementById('four-private-ruleset').textContent"),/indisponible/);
  await host.click('#four-private-back');await host.ev("document.querySelector('[name=four-ruleset][value=classic]').click()");
 }
 await host.ev("document.querySelector('[name=four-mode][value=teams]').click();document.querySelector('[name=four-map][value="+(links?'archipelago_links':'fortified')+"]').click()");
 await host.click('#four-private-open');await host.click('#four-private-create');await host.until("!document.getElementById('four-room').hidden");
 const code=await host.ev("JSON.parse(sessionStorage.getItem('echiquier-du-neant.four.private.v1')).roomCode");assert.match(code,/^[A-F0-9]{16}$/);
 const clients=[host];for(let i=0;i<3;i++){const tab=await makeTab(entry+'?room='+code);await tab.click('#four-private-join');await tab.until("!document.getElementById('four-room').hidden");clients.push(tab)}
 const room=t=>t.ev("JSON.parse(sessionStorage.getItem('echiquier-du-neant.four.private.v1'))");
 assert.deepEqual(await Promise.all(clients.map(async t=>(await room(t)).seat)),['s','e','n','w']);
 async function refresh(t){await t.click('#four-network-refresh');await t.until("!document.getElementById('four-network-refresh').disabled")}
 for(const t of clients){await refresh(t);await t.click('#four-ready');await t.until("!document.getElementById('four-network-refresh').disabled")}
 for(const t of clients){await refresh(t);await t.until("!document.getElementById('four-game').hidden");assert.equal(await t.ev("document.querySelectorAll('#four-board .obstacle').length"),links?0:44);if(links){assert.equal(await t.ev("document.querySelectorAll('#four-board .portal-long').length"),8);assert.equal(await t.ev("document.querySelectorAll('#four-board .portal-refuge').length"),8);assert.match(await t.ev("document.querySelector('[data-square=e4]').getAttribute('aria-label')"),/Relais long/);}assert.equal(await t.ev("localStorage.length"),0);assert.ok(await t.ev("!document.body.innerText.includes(JSON.parse(sessionStorage.getItem('echiquier-du-neant.four.private.v1')).seatToken)"))}
 const active=await host.ev("document.getElementById('four-board').dataset.turn"),player=clients[['s','e','n','w'].indexOf(active)];
 for(const t of clients.filter(t=>t!==player))assert.equal(await t.ev("document.querySelectorAll('.four-square.can-source').length"),0);
 await player.cdp('Emulation.setDeviceMetricsOverride',{width:320,height:640,mobile:true,deviceScaleFactor:1});
 assert.ok(await player.ev("document.documentElement.scrollWidth<=innerWidth+1"));
 const source=await player.ev("document.querySelector('.four-square.can-source').dataset.square");
 await player.ev("document.querySelector('.four-square.can-source').focus()");
 await player.cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'});await player.cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
 await player.until("!!document.querySelector('.four-square.selected')");assert.equal(await player.ev("document.querySelector('.four-square.selected').dataset.square"),source);
 // Simulate lost command receipt only after the actual HTTP mutation reached the arbiter.
 await player.ev("(()=>{const original=fetch;window.fetch=async(...args)=>{const response=await original(...args);if(String(args[0]).endsWith('/commands')&&args[1]?.method==='POST'){window.fetch=original;throw Error('receipt lost in QA')}return response}})()");
 await player.click('.four-square.target');await player.until("!document.getElementById('four-network-retry').hidden&&!document.getElementById('four-network-retry').disabled");
 const uncertain=(await room(player)).command;assert.equal(uncertain.expectedSeq,0);
 await player.click('#four-network-retry');await player.until("document.getElementById('four-network-retry').hidden");await player.until("document.getElementById('four-board').dataset.ply==='1'");
 for(const t of clients){await refresh(t);await t.until("document.getElementById('four-board').dataset.ply==='1'")}
 const before=await room(clients[1]);await clients[1].cdp('Page.reload');await clients[1].until("!document.getElementById('four-game').hidden");assert.equal((await room(clients[1])).seatToken,before.seatToken);
 await host.click('#four-abandon');await host.click('#four-confirm-yes');await host.until("!document.getElementById('four-result').hidden");
 for(const t of clients){await refresh(t);await t.until("!document.getElementById('four-result').hidden");await t.click('#four-rematch-online');await t.until("!document.getElementById('four-network-refresh').disabled")}
 for(const t of clients){await refresh(t);await t.until("document.getElementById('four-room-title').textContent.endsWith('Manche 2')&&document.getElementById('four-game').hidden");assert.equal((await room(t)).roomCode,code);assert.deepEqual(t.errors,[])}
 await host.click('#four-private-back');await host.until("!document.getElementById('four-setup').hidden");assert.equal((await room(host)).roomCode,code);await host.click('#four-private-open');await host.until("!document.getElementById('four-room').hidden");assert.equal((await room(host)).roomCode,code);
 for(const [topology,formation] of [['expedition','10 + 6'],['island_deployment','14 + 2']]){
  if(!await host.ev("!!document.querySelector('[name=four-map][value="+topology+"]')"))continue;
  const tab=await makeTab(entry);
  await tab.ev("document.querySelector('[name=four-map][value="+topology+"]').click()");
  await tab.click('#four-private-open');await tab.click('#four-private-create');await tab.until("!document.getElementById('four-room').hidden");
  assert.ok((await tab.ev("document.getElementById('four-room-formation').textContent")).includes(formation));assert.match(await tab.ev("document.getElementById('four-room-formation').textContent"),/Roque/);
  const credentials=await room(tab);
  const snapshot=await(await fetch(origin+'/api/four/rooms/'+credentials.roomCode,{headers:{Authorization:'Bearer '+credentials.seatToken}})).json();
  assert.equal(snapshot.topology,topology);
  await tab.click('#four-cancel-room');await tab.click('#four-confirm-yes');await tab.until("document.getElementById('four-room-info').textContent.includes('annul')");
 }
 console.log('PASS split deployment room creation with formation/rule badges');
 if(enableStarters){
  const first=await makeTab(entry);
  await first.ev("document.querySelector('[name=four-ruleset][value=starters]').click();document.querySelector('[name=four-mode][value=teams]').click();document.querySelector('[name=four-map][value="+(links?'archipelago_links':'island_deployment')+"]').click()");
  await first.click('#four-private-open');await first.click('#four-private-create');await first.until("!document.getElementById('four-room-kit').hidden");
  const starterCode=(await room(first)).roomCode,starterClients=[first];
  for(let i=0;i<3;i++){const tab=await makeTab(entry+'?room='+starterCode);await tab.click('#four-private-join');await tab.until("!document.getElementById('four-room-kit').hidden");starterClients.push(tab)}
  for(const t of starterClients){
   await refresh(t);assert.ok(await t.ev("document.getElementById('four-ready').disabled"));
   await t.ev("(()=>{const e=document.getElementById('four-room-kit-select');e.value='volt';e.dispatchEvent(new Event('change',{bubbles:true}))})()");
   await t.click('#four-room-kit-save');await t.until("!document.getElementById('four-ready').disabled");
  }
  for(const t of starterClients){await refresh(t);assert.match(await t.ev("document.getElementById('four-room-seats').textContent"),/Volt/);await t.click('#four-ready');await t.until("!document.getElementById('four-network-refresh').disabled")}
  for(const t of starterClients){await refresh(t);await t.until("!document.getElementById('four-cast').hidden");assert.equal(await t.ev("document.querySelectorAll('#four-arsenals details').length"),4);if(links)assert.equal(await t.ev("document.querySelectorAll('#four-board .portal-long').length"),8);}
  const turn=await first.ev("document.getElementById('four-board').dataset.turn"),caster=starterClients[['s','e','n','w'].indexOf(turn)];
  for(const t of starterClients.filter(t=>t!==caster))assert.ok(await t.ev("document.querySelector('[data-spell-id=speed]').disabled"));
  await caster.click('[data-spell-id=speed]');await caster.click('.spell-source.can-source');await caster.click('.spell-target');
  await caster.until("document.getElementById('four-board').dataset.ply==='1'");
  for(const t of starterClients){await refresh(t);await t.until("document.getElementById('four-board').dataset.ply==='1'");assert.match(await t.ev("document.getElementById('four-power-"+turn+"-speed').textContent"),/2\/3.*Recharge 3/);}
  await first.click('#four-abandon');await first.click('#four-confirm-yes');await first.until("!document.getElementById('four-result').hidden");
  for(const t of starterClients){await refresh(t);await t.click('#four-rematch-online');await t.until("!document.getElementById('four-network-refresh').disabled")}
  for(const t of starterClients){await refresh(t);await t.until("document.getElementById('four-room-title').textContent.endsWith('Manche 2')&&!document.getElementById('four-room-kit').hidden");assert.equal(await t.ev("document.getElementById('four-room-kit-select').value"),'volt');assert.equal((await room(t)).roomCode,starterCode);assert.deepEqual(t.errors,[])}
  await first.ev("(()=>{const e=document.getElementById('four-room-kit-select');e.value='mag';e.dispatchEvent(new Event('change',{bubbles:true}))})()");
  await first.click('#four-room-kit-save');await first.until("!document.getElementById('four-ready').disabled");
  assert.match(await first.ev("document.getElementById('four-room-seats').textContent"),/Sud.*Mag/);
  console.log('PASS gated network starters: four tabs, own kit confirm, readiness, server spell/status projection, rematch kit persistence and editable choices');
 }
 console.log('PASS 4 Chrome tabs: '+(links?'Archipel des relais':'fortified')+', ready, private legal markers, keyboard/mobile, authoritative move + retry lost receipt, reload seat, abandon, same-lobby rematch and return');
}finally{for(const socket of sockets)socket.close();chrome.kill();await server.close();await wait(700);try{await fs.rm(profile,{recursive:true,force:true})}catch{}}
