import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';import {startFourServer} from '../server/four-server.mjs';
const wait=ms=>new Promise(r=>setTimeout(r,ms)),q=JSON.stringify;
const enableStarters=true;
const server=await startFourServer({serveGame:true,port:0,enableStarters,maxRequestsPerMinute:1200,maxGlobalRequestsPerMinute:2400}),origin=server.url,profileRoot=process.env.FOUR_TEST_TEMP_DIR||os.tmpdir(),profile=await (async()=>{await fs.mkdir(profileRoot,{recursive:true});return fs.mkdtemp(path.join(profileRoot,'lobby-leave-'));})();
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--disable-background-networking','--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const sockets=[];
try{
 let port;for(let i=0;i<100;i++){try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}}assert.ok(port);
 async function makeTab(url){
  const info=await(await fetch('http://127.0.0.1:'+port+'/json/new?'+encodeURIComponent(url),{method:'PUT'})).json();
  const socket=new WebSocket(info.webSocketDebuggerUrl);sockets.push(socket);await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});
  let id=0;const pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(q(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)};
  const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(q({id:n,method,params}))});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(q(r.exceptionDetails));return r.result.value};
  const until=async expr=>{for(let i=0;i<160;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr+' / '+await ev("JSON.stringify({ready:document.readyState,status:document.getElementById('four-network-status')?.textContent,body:document.body?.textContent?.slice(0,200)})")+' / errors='+q(errors))};
  const click=async selector=>{await until('!!document.querySelector('+q(selector)+')&&!document.querySelector('+q(selector)+').disabled');await ev('document.querySelector('+q(selector)+').click()')};
  await cdp('Page.enable');await cdp('Runtime.enable');await until("!!document.getElementById('four-start')&&!document.getElementById('four-start').disabled");
  return {cdp,ev,until,click,errors};
 }
 const entry=origin+'/echiquier/four/';
 const host=await makeTab(entry);await host.ev("document.querySelector('[name=four-ruleset][value=classic]').click()");
 await host.click('#four-private-open');await host.click('#four-private-create');await host.until("!document.getElementById('four-room').hidden");
 const storage="JSON.parse(sessionStorage.getItem('echiquier-du-neant.four.private.v1'))",code=await host.ev(storage+'.roomCode');
 const guest=await makeTab(entry+'?room='+code);await guest.click('#four-private-join');await guest.until("!document.getElementById('four-room').hidden");
 assert.ok(await guest.ev("!!document.getElementById('four-leave-room')"),'missing guest seat release control');
 assert.equal(await host.ev("document.getElementById('four-leave-room').hidden"),true);
 assert.equal(await guest.ev("document.getElementById('four-leave-room').hidden"),false);
 await guest.click('#four-leave-room');await guest.click('#four-confirm-no');assert.equal(await guest.ev(storage+'.seat'),'e');
 await guest.click('#four-leave-room');await guest.click('#four-confirm-yes');await guest.until("sessionStorage.getItem('echiquier-du-neant.four.private.v1')===null");
 await host.click('#four-network-refresh');await host.until("Array.from(document.querySelectorAll('#four-room-seats li')).some(e=>e.textContent.startsWith('Est')&&e.textContent.includes('Libre'))");
 const replacement=await makeTab(entry+'?room='+code);await replacement.click('#four-private-join');await replacement.until("!document.getElementById('four-room').hidden");assert.equal(await replacement.ev(storage+'.seat'),'e');assert.equal(await replacement.ev(storage+'.roomCode'),code);
 // Deliberately drop only the successful response to an actual local leave request.
 await replacement.ev(`(()=>{const original=window.fetch;window.fetch=async(...args)=>{const response=await original(...args);if(args[1]?.method==='POST'&&JSON.parse(args[1].body||'{}').type==='LEAVE_LOBBY'){window.fetch=original;throw Error('synthetic lost response')}return response}})()`);
 await replacement.click('#four-leave-room');await replacement.click('#four-confirm-yes');await replacement.until("!document.getElementById('four-network-retry').hidden&&!document.getElementById('four-network-retry').disabled");
 assert.equal(await replacement.ev(storage+'.command.type'),'LEAVE_LOBBY');
 await replacement.click('#four-network-retry');await replacement.until("sessionStorage.getItem('echiquier-du-neant.four.private.v1')===null");
 await host.click('#four-network-refresh');await host.until("Array.from(document.querySelectorAll('#four-room-seats li')).some(e=>e.textContent.startsWith('Est')&&e.textContent.includes('Libre'))");
 for(const c of [host,guest,replacement])assert.deepEqual(c.errors,[]);
 console.log('PASS guest confirmation, release, storage cleared, host retains lobby, replacement uses same seat and room, lost response retry clears revoked credential');
}finally{for(const socket of sockets)socket.close();chrome.kill();await server.close();await wait(700);const resolved=path.resolve(profile),allowed=path.resolve(profileRoot);assert.equal(path.dirname(resolved),allowed);assert.ok(path.basename(resolved).startsWith('lobby-leave-'));try{await fs.rm(resolved,{recursive:true,force:true})}catch{}}
