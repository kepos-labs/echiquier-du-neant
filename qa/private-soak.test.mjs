import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {startPrivateServer} from '../server/private-server.mjs';
import {createDeterministicClientEnv} from './private-sync-vm.mjs';

// Real-time paced, local-only scenario: eight independent browser-protocol VMs.
// Fake DOM/clock reproduce client logic; real HTTP + SQLite arbitrate every action.
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const dir=await mkdtemp(path.join(tmpdir(),'void-chess-a10-'));
const dbPath=path.join(dir,'soak.sqlite'),proxyToken=randomBytes(32).toString('base64url');
const publicOrigin='https://a10-local.invalid'; // synthetic origin header, NEVER fetched.
const profiles=[],rooms=[],samples=[],checkpoints=[];
let app=null,elapsed=0,startTime=performance.now(),peakRss=process.memoryUsage().rss,committedLost=null,duplicateReceipts=0;
const sessionKey='void-chess.private.session.v1';
const start=()=>startPrivateServer({dbPath,port:0,maxRooms:4,publicOrigin,proxyToken});
const session=p=>JSON.parse(p.env.sessionStorage.getItem(sessionKey));
const seq=p=>Number(/^Action (\d+)/.exec(p.env.getEl('counter').textContent)?.[1]??-1);
const msg=p=>p.env.getEl('message').textContent;
const isOnline=p=>!p.env.getEl('connection').classList.contains('offline');
function mark(label){checkpoints.push({second:elapsed,label});console.log(JSON.stringify({checkpoint:label,second:elapsed}));}
async function createProfile(name,options={}){
 const p={name,index:profiles.length+1,active:true,attempt:0,inject:[],dropMove:false};
 const hook=async(route,req)=>{
  assert.ok(route.startsWith('/')&&!route.startsWith('//'),'Only relative local API paths allowed');
  const begin=performance.now(),ordinal=++p.attempt;
  const jitter=50+((p.index*29+ordinal*17)%121); // deterministic total extra RTT 50..170ms
  let response,synthetic=null,networkMs=0;
  try{
   await wait(Math.floor(jitter/2));
   if(!app){synthetic='restart-502';response=new Response('Service unavailable',{status:502,headers:{'content-type':'text/plain'}});}
   else if(req.method==='GET'&&/^\/rooms\/[A-F0-9]{16}$/.test(route)&&p.inject.length){
    const status=p.inject.shift();synthetic='injected-'+status;
    response=new Response('Simulated edge fault',{status,headers:{'content-type':'text/plain',...(status===429?{'retry-after':'3'}:{})}});
   }else{
    const url=new URL(route,app.url);assert.equal(url.hostname,'127.0.0.1');
    const headers=new Headers(req.headers||{});headers.set('x-private-proxy-token',proxyToken);
    headers.set('x-private-client-ip','192.0.2.'+p.index);headers.set('origin',publicOrigin);
    const networkStart=performance.now();
    response=await fetch(url,{method:req.method,body:req.body,headers,signal:req.signal,redirect:'manual'});
    networkMs=performance.now()-networkStart;
   }
   await wait(Math.ceil(jitter/2));
   if(p.dropMove&&route.endsWith('/commands')&&response.ok&&JSON.parse(req.body).type==='SUBMIT_ACTION'){
    p.dropMove=false;committedLost={room:session(p).code,action:JSON.parse(req.body).actionId,seq:(await response.json()).acceptedSeq};
    synthetic='committed-response-lost';throw new TypeError('Simulated lost committed response');
   }
   if(committedLost&&route.endsWith('/commands')&&response.ok&&JSON.parse(req.body).actionId===committedLost.action&&synthetic===null){
    const result=await response.clone().json();assert.equal(result.duplicate,true);assert.equal(result.acceptedSeq,committedLost.seq);duplicateReceipts++;
   }
   return response;
  }finally{
   samples.push({profile:p.name,method:req.method,route:route.replace(/\/rooms\/[A-F0-9]{16}/,'/rooms/:code'),status:response?.status??0,synthetic,ms:performance.now()-begin,networkMs});
   peakRss=Math.max(peakRss,process.memoryUsage().rss);
  }
 };
 p.reopen=async opts=>{
  p.env=createDeterministicClientEnv({origin:publicOrigin,...opts,fetchHook:hook});
  p.env.setNow(1_700_000_000_000+elapsed*1000);
  await p.env.runClient();
 };
 profiles.push(p);await p.reopen(options);return p;
}
async function settle(p){await p.env.waitForIdle(3000);await wait(15);await p.env.flushMicrotasks(15);}
async function create(p){p.env.getEl('createForm').onsubmit({preventDefault(){}});await settle(p);}
async function join(p,code){p.env.getEl('code').value=code;p.env.getEl('joinForm').onsubmit({preventDefault(){}});await settle(p);}
async function pulse(seconds){
 for(let i=0;i<seconds;i++){
  const target=performance.now()+1000;
  await Promise.all(profiles.filter(p=>p.active).map(p=>p.env.advanceBy(1000)));
  await wait(Math.max(0,target-performance.now()));elapsed++;
 }
}
async function frame(p,id){p.env.getEl('frame').value=id;await p.env.getEl('frame').onchange();}
const ready=p=>p.env.getEl('ready').onclick();
function square(p,name){const node=p.env.getEl('board').querySelectorAll('.square').find(b=>b.dataset.square===name);assert.ok(node,name);node.onclick();}
async function move(p,from,to){square(p,from);square(p,to);await settle(p);}
async function speed(p){
 const button=p.env.getEl('powers').children.map(w=>w.children[0]).find(b=>b.dataset.spell==='speed');assert.ok(button&&!button.disabled,'Volt Speed ready');
 button.onclick();square(p,'g7');square(p,'h5');assert.equal(p.env.getEl('submitIntent').disabled,false);
 p.env.getEl('submitIntent').onclick();await settle(p);
}
async function requireSeq(duels,n){
 for(const r of duels)for(const p of [r.w,r.b])assert.equal(seq(p),n,p.name+' expected action '+n+' ('+msg(p)+')');
}
async function setupDuels(duels){
 await Promise.all(duels.map(r=>frame(r.w,'mag')));await pulse(3);
 await Promise.all(duels.map(r=>frame(r.b,'volt')));await pulse(3);
 await Promise.all(duels.map(r=>ready(r.w)));await pulse(3);
 await Promise.all(duels.map(r=>ready(r.b)));await pulse(3);
 await requireSeq(duels,0);
}
function quantile(values,n){if(!values.length)return null;const arr=[...values].sort((a,b)=>a-b);return Math.round(arr[Math.ceil(arr.length*n)-1]);}
function stats(data){return {count:data.length,p50Ms:quantile(data.map(x=>x.ms),.5),p95Ms:quantile(data.map(x=>x.ms),.95),maxMs:quantile(data.map(x=>x.ms),1),localHttpP95Ms:quantile(data.filter(x=>x.networkMs>0).map(x=>x.networkMs),.95)};}
try{
 app=await start();
 const hosts=await Promise.all(Array.from({length:4},(_,i)=>createProfile('room'+(i+1)+'-white')));
 await Promise.all(hosts.map(create));
 for(const p of hosts)assert.ok(session(p),p.name+' creation');
 const guests=await Promise.all(hosts.map((w,i)=>createProfile('room'+(i+1)+'-black',{initialPath:'/?room='+session(w).code})));
 await Promise.all(guests.map((b,i)=>join(b,session(hosts[i]).code)));
 for(let i=0;i<4;i++){const w=hosts[i],b=guests[i];assert.equal(session(b).code,session(w).code);assert.equal(session(b).seat,'b');rooms.push({w,b,code:session(w).code});}
 assert.equal(new Set(rooms.map(r=>r.code)).size,4);
 await pulse(4);mark('4 invited rooms, 8 seats admitted');
 const fifth=await createProfile('fifth');await create(fifth);assert.equal(session(fifth),null);assert.match(msg(fifth),/Capacité|capacit/i);
 assert.equal(fifth.env.getEl('create').disabled,false);mark('fifth refused and entry unlocked');
 const duels=rooms.slice(0,3),vacant=rooms[3];
 await setupDuels(duels);
 vacant.w.active=vacant.b.active=false;const vacantAt=elapsed;mark('3 parallel matches; fourth lobby abandoned');
 duels[0].w.dropMove=true;
 await Promise.all(duels.map(r=>move(r.w,'e2','e4')));await pulse(4);
 await requireSeq(duels,1);assert.equal(duplicateReceipts,1);assert.equal(committedLost.seq,1);mark('three normal moves; one lost response safely replayed');
 await Promise.all(duels.map(r=>speed(r.b)));await pulse(4);await requireSeq(duels,2);mark('three concurrent Volt powers');
 // Simulate transient proxy faults on two profiles without losing their sessions.
 const originalTokens=duels.map(r=>[session(r.w).token,session(r.b).token]);
 duels[0].w.inject.push(429,429);duels[1].b.inject.push(502,502);
 // Hide one active match tab (8/10s actual nominal client cadence).
 await duels[1].w.env.setVisibility(true);
 // Disconnect both seats of a started match for longer than the lobby TTL.
 duels[2].w.active=duels[2].b.active=false;const disconnectAt=elapsed;
 await pulse(12);
 assert.ok(isOnline(duels[0].w)&&isOnline(duels[1].b),'Fault recovery should have completed');
 assert.equal(session(duels[0].w).token,originalTokens[0][0]);assert.equal(session(duels[1].b).token,originalTokens[1][1]);
 await duels[1].w.env.setVisibility(false);await settle(duels[1].w);mark('429/502 recovered, hidden tab returned, tokens intact');
 await Promise.all(duels.slice(0,2).map(r=>move(r.w,'e4','e5')));await pulse(4);
 await requireSeq(duels.slice(0,2),3);
 await pulse(Math.max(0,vacantAt+33-elapsed));
 await create(fifth);assert.ok(session(fifth),'empty fourth lobby must free capacity');assert.notEqual(session(fifth).code,vacant.code);mark('abandoned lobby freed after 30s; fifth admitted');
 // Old invite no longer valid, via actual client entry.
 const oldInvite=await createProfile('expired-invite',{initialPath:'/?room='+vacant.code});
 await join(oldInvite,vacant.code);assert.equal(session(oldInvite),null);assert.match(msg(oldInvite),/expir|existe/i);oldInvite.active=false;
 const replacement=await createProfile('replacement-black',{initialPath:'/?room='+session(fifth).code});
 await join(replacement,session(fifth).code);const newDuel={w:fifth,b:replacement,code:session(fifth).code};await pulse(4);
 await setupDuels([newDuel]);await move(fifth,'e2','e4');await pulse(3);await requireSeq([newDuel],1);
 // Restore disconnected match clients from their saved session (new VM/browser reload).
 assert.ok(elapsed-disconnectAt>=30);
 const offline=duels[2];
 for(const p of [offline.w,offline.b]){const saved=session(p);await p.reopen({initialPath:'/?room='+saved.code,initialSession:saved});p.active=true;assert.equal(session(p).token,saved.token);}
 await requireSeq([offline],2);mark('started match survives both seats absent >30s and reload');
 await move(offline.w,'e4','e5');await pulse(4);await requireSeq([offline],3);
 // Stop actual arbiter, leave live clients polling, then reopen same DB on a fresh dynamic port.
 await app.close();app=null;await pulse(4);assert.ok(profiles.filter(p=>p.active&&session(p)).some(p=>!isOnline(p)));
 app=await start();await pulse(10);
 await requireSeq(duels,3);await requireSeq([newDuel],1);
 for(let i=0;i<3;i++){assert.equal(session(duels[i].w).token,originalTokens[i][0]);assert.equal(session(duels[i].b).token,originalTokens[i][1]);}
 mark('actual SQLite restart on dynamic port; all four matches recovered');
 await Promise.all(duels.map(r=>move(r.b,'d7','d5')));await pulse(4);await requireSeq(duels,4);
 await Promise.all(duels.map(r=>move(r.w,'e5','d6')));await pulse(4);await requireSeq(duels,5);
 await speed(newDuel.b);await pulse(4);await requireSeq([newDuel],2);
 await pulse(Math.max(0,125-elapsed));
 for(const p of profiles.filter(p=>p.active))assert.ok(p.env.getMaxConcurrentSyncs()<=1,p.name+' duplicate poll');
 const unexpected=samples.filter(s=>!s.synthetic&&(s.status<200||s.status>=300)&&![429,404].includes(s.status));
 assert.deepEqual(unexpected,[],'Unexpected backend failures');
 const synthetic=samples.filter(s=>s.synthetic),backend=samples.filter(s=>!s.synthetic),successful=backend.filter(s=>s.status>=200&&s.status<300);
 const expectedErrors=backend.filter(s=>s.status===429||s.status===404);
 assert.equal(expectedErrors.filter(s=>s.status===429).length,1);assert.equal(expectedErrors.filter(s=>s.status===404).length,1);
 const byStatus=Object.fromEntries([...new Set(samples.map(s=>s.status))].map(status=>[status,samples.filter(s=>s.status===status).length]));
 const byFault=Object.fromEntries([...new Set(synthetic.map(s=>s.synthetic))].map(f=>[f,synthetic.filter(s=>s.synthetic===f).length]));
 console.log(JSON.stringify({result:'PASS',base:'1f6da29',logicalSeconds:elapsed,wallSeconds:Math.round((performance.now()-startTime)/1000),peakRssMiB:Math.round(peakRss/1048576),requests:samples.length,actualHttpRequests:samples.filter(s=>s.networkMs>0).length,backendSuccessful:successful.length,expectedBackendErrors:expectedErrors.length,unexpectedBackendErrors:unexpected.length,byStatus,byFault,polls:stats(successful.filter(s=>s.method==='GET'&&s.route==='/rooms/:code')),commands:stats(successful.filter(s=>s.method==='POST'&&s.route.endsWith('/commands'))),allSuccessful:stats(successful),maxConcurrentPollsPerProfile:Math.max(...profiles.map(p=>p.env.getMaxConcurrentSyncs())),checkpoints},null,2));
}finally{
 await app?.close();
 assert.equal(path.dirname(path.resolve(dir)),path.resolve(tmpdir()));assert.ok(path.basename(dir).startsWith('void-chess-a10-'));
 await rm(dir,{recursive:true,force:true});
}
