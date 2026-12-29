import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {createServer} from 'node:http';import assert from 'node:assert/strict';
const root=path.resolve('public'),wait=ms=>new Promise(r=>setTimeout(r,ms));
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');let p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);res.end();return;}if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.txt':'text/plain; charset=utf-8'};res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(p))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'autonomy-two-tab-audit-'));
const candidates=[process.env.CHROME_PATH,process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome',process.platform==='linux'?'/usr/bin/chromium':null].filter(Boolean);
let chromePath;for(const p of candidates){try{await fs.access(p);chromePath=p;break;}catch{}}
if(!chromePath){server.close();throw Error('Chrome/Chromium introuvable. Définir CHROME_PATH.');}
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1280,920','about:blank'],{windowsHide:true,stdio:'ignore'});const sockets=[];
try{
 let port;for(let i=0;i<80;i++)try{port=(await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break}catch{await wait(100)}
 if(!port)throw Error('CDP not ready');
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const second=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
 async function connect(tab){
  const ws=new WebSocket(tab.webSocketDebuggerUrl);sockets.push(ws);await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail});
  let id=0,pending=new Map();const errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [ok,fail]=pending.get(m.id);pending.delete(m.id);m.error?fail(Error(JSON.stringify(m.error))):ok(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
  const cdp=(method,params={})=>new Promise((ok,fail)=>{const n=++id;pending.set(n,[ok,fail]);ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
  const until=async expr=>{for(let i=0;i<120;i++){if(await ev(expr))return;await wait(50);}throw Error('Timeout '+expr);};
  const click=id=>ev('document.getElementById('+JSON.stringify(id)+').click()');
  const square=s=>ev("document.querySelector('[data-square="+s+"]').click()");
  const power=id=>ev("document.querySelector('#powers [data-spell="+id+"]').click()");
  await cdp('Runtime.enable');await cdp('Page.enable');await cdp('Page.navigate',{url:origin+'/echiquier/'});await until("document.getElementById('previewW')?.textContent.includes('Attraction')");await click('journeyAcademy');await until("document.querySelectorAll('[data-autonomy-puzzle]').length===12");
  return {ev,until,click,square,power,errors};
 }
 const a=await connect(tabs.find(t=>t.type==='page')),b=await connect(second);
 const stored=t=>t.ev("JSON.parse(localStorage.getItem('echiquier-du-neant.autonomy.v1')||'null')?.complete??[]");
 assert.deepEqual(await stored(a),[]);assert.deepEqual(await stored(b),[]);
 await a.click('autonomy-mag-front');await b.click('autonomy-volt-front');
 await a.power('pull');await a.square('c6');await a.square('c4');await a.until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
 assert.deepEqual(await stored(a),['mag-front']);
 await b.power('speed');await b.square('d2');await b.square('c4');await b.until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
 const final=await stored(a);
 assert.deepEqual(final,['mag-front','volt-front'],'Two independent completed exercises must accumulate');
 await a.until("document.getElementById('autonomyProgress').textContent.includes('2/12')");
 await b.until("document.getElementById('autonomyProgress').textContent.includes('2/12')");
 // Removing the key from B invalidates A's memory without any write.
 // B receives no event for its own deletion; the later creation event must
 // not allow B to resurrect old records.
 const key='echiquier-du-neant.autonomy.v1';
 await b.ev("localStorage.setItem('test-unrelated','keep');localStorage.removeItem('"+key+"')");
 await a.until("document.getElementById('autonomyProgress').textContent.includes('0/12')");
 assert.deepEqual(await stored(a),[]);
 assert.equal(await a.ev("localStorage.getItem('test-unrelated')"),'keep');
 await a.click('tutorialNext');await a.click('autonomy-mag-front');
 await a.power('pull');await a.square('c6');await a.square('c4');await a.until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
 await b.until("document.getElementById('autonomyProgress').textContent.includes('1/12')");
 assert.deepEqual(await stored(b),['mag-front']);
 // clear() fires with key=null and must not trigger an autonomy writeback.
 await a.ev('localStorage.clear()');
 await b.until("document.getElementById('autonomyProgress').textContent.includes('0/12')");
 assert.deepEqual(await stored(b),[]);
 await b.click('tutorialNext');await b.click('autonomy-volt-front');
 await b.power('speed');await b.square('d2');await b.square('c4');await b.until("document.getElementById('tutorialFeedback').dataset.tone==='ok'");
 await a.until("document.getElementById('autonomyProgress').textContent.includes('1/12')");
 assert.deepEqual(await stored(a),['volt-front']);
 assert.deepEqual([...a.errors,...b.errors],[]);
 console.log('PASS two real tabs preserve both completions, explicit removal/clear and new completions without resurrection');
}finally{
 for(const socket of sockets)socket.close();chrome.kill();server.close();
 assert.equal(path.dirname(path.resolve(profile)),path.resolve(os.tmpdir()));assert.ok(path.basename(profile).startsWith('autonomy-two-tab-audit-'));
 await wait(300);await fs.rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}
