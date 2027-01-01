import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
import {startAccountServer} from '../server/accounts/account-server.mjs';
const app=await startAccountServer({dbPath:':memory:',allowInsecureLoopback:true,serveGame:true,port:0});
const origin=app.url;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'relais-chess-qa-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;
for(const p of candidates){try{await fs.access(p);chromePath=p;break}catch{}}
if(!chromePath)throw Error('Chrome/Chromium non trouvé. Définir CHROME_PATH.');
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});let socket,chromeErrors='';chrome.stderr.on('data',d=>chromeErrors+=d.toString());
try{
 let port;for(let i=0;i<180;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{const m=/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)/.exec(chromeErrors);if(m){port=m[1];break;}await wait(100)}
 if(!port)throw Error('CDP not ready');const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{socket.onopen=ok;socket.onerror=fail});let id=0,pending=new Map(),errors=[];socket.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
 const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);socket.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 async function until(expr){for(let i=0;i<300;i++){if(await ev(expr))return;await wait(50)}throw Error('Timeout: '+expr+' STATUS '+await ev('document.getElementById("accountStatus")?.textContent+" / "+document.getElementById("accountNotice")?.textContent+" / "+document.getElementById("accountMatch")?.textContent?.slice(0,200)'))}
 const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');


 await cdp('Page.enable');await cdp('Runtime.enable');
 await cdp('WebAuthn.enable');const {authenticatorId}=await cdp('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
 const downloadDir=await fs.mkdtemp(path.join(os.tmpdir(),'echiquier-account-export-'));
 await cdp('Page.setDownloadBehavior',{behavior:'allow',downloadPath:downloadDir});
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"try{localStorage.setItem('echiquier-du-neant.profile.v1','legacy-999999');}catch{}"});
 await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");
 await click('journeySolo');await click('chooseDiscovery');await click('start');await until("!document.getElementById('game').hidden");await click('restart');await click('journeyBack');await click('journeyBack');
 await click('journeyAcademy');await until("document.getElementById('academyFrame').options.length===67");await click('journeyBack');
 await click('journeyProgression');await until("document.getElementById('accountRegister')");
 await ev("document.getElementById('accountPseudo').value=''");await click('accountRegister');await until("document.getElementById('accountRecoveryCode')");
 const generatedPseudo=(await ev("fetch('/echiquier/api/auth/session').then(r=>r.json()).then(j=>j.account.pseudo)"));assert.match(generatedPseudo,/^Tenno-[a-f0-9]{8}$/);
 const recovery=await ev("document.getElementById('accountRecoveryCode').textContent");assert.match(recovery,/^[A-Za-z0-9_-]{43}$/);
 assert.equal(await ev("localStorage.getItem('echiquier-du-neant.profile.v1')"),'legacy-999999');
 await click('accountRecoverySaved');await until("document.getElementById('accountStartMatch')");
 assert.ok(await ev("document.getElementById('accountContent').textContent.includes('0 Vestiges')"));
 await click('accountStartMatch');await until("document.querySelectorAll('#accountBoard button').length===64");
 await ev("document.querySelector('#accountBoard [data-square=e2]').click();document.querySelector('#accountBoard [data-square=e4]').click()");
 assert.ok(await ev("!document.getElementById('accountCommitAction').disabled"));await click('accountCommitAction');await until("document.getElementById('accountMatch')?.textContent.includes('Action 2')");
 await cdp('Page.reload');await wait(800);await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await click('journeyProgression');await until("document.getElementById('accountMatch')?.textContent.includes('Action 2')");
 await click('accountLogout');await until("document.getElementById('accountLogin')");await click('accountLogin');await until("document.getElementById('accountMatch')?.textContent.includes('Action 2')");
 // Actual WebAuthn recovery invalidates the old authenticator credential and restores the active match.
 await click('accountLogout');await until("document.getElementById('accountRecover')");
 await ev("document.getElementById('accountRecoveryInput').closest('details').open=true;document.getElementById('accountRecoveryInput').value="+JSON.stringify(recovery));await click('accountRecover');
 await until("document.getElementById('accountRecoveryPasskey')");
 assert.equal(await ev("!!document.getElementById('accountBoard')"),false);
 await cdp('WebAuthn.removeVirtualAuthenticator',{authenticatorId});await cdp('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true}});
 await click('accountRecoveryPasskey');await until("document.getElementById('accountRecoveryCode')");
 const replacement=await ev("document.getElementById('accountRecoveryCode').textContent");assert.match(replacement,/^[A-Za-z0-9_-]{43}$/);assert.notEqual(replacement,recovery);
 await click('accountRecoverySaved');await until("document.getElementById('accountMatch')?.textContent.includes('Action 2')");
 await click('accountExport');let exported;for(let i=0;i<300;i++){try{exported=JSON.parse(await fs.readFile(path.join(downloadDir,'echiquier-compte.json'),'utf8'));break}catch{await wait(100)}}assert.equal(exported?.account?.pseudo,generatedPseudo);assert.equal(exported.match.seq,2);assert.ok(!JSON.stringify(exported).includes(replacement));
 await click('accountManageKeys');await until("document.getElementById('accountReauth')");
 await click('accountReauth');await until("!document.getElementById('accountStatus').getAttribute('aria-busy').includes('true')&&document.getElementById('accountReauth')");
 await ev("document.getElementById('accountDeleteConfirmation').closest('details').open=true;document.getElementById('accountDeleteConfirmation').value='SUPPRIMER'");await click('accountDelete');await until("document.getElementById('accountRegister')");
 assert.equal(await ev("!!document.getElementById('accountBoard')"),false);assert.equal(await ev("localStorage.getItem('echiquier-du-neant.profile.v1')"),'legacy-999999');
 assert.deepEqual(errors,[]);console.log('PASS actual SQLite + WebAuthn browser registration, move, reload/login, recovery key rotation, export and account deletion');
}finally{socket?.close();chrome.kill();await app.close();}
