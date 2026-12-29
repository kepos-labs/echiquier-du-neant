import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {createServer as createHttpsServer, request as httpsRequest} from 'node:https';
import {request as httpRequest} from 'node:http';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import path from 'node:path';import os from 'node:os';
import {startPrivateServer} from '../server/private-server.mjs';
const dir=await mkdtemp(path.join(os.tmpdir(),'void-chess-proxy-'));const token=randomBytes(32).toString('base64url');
let app,edge,limited;
try {
 const candidates=[process.env.OPENSSL_PATH,process.platform==='win32'?'C:\\Program Files\\Git\\usr\\bin\\openssl.exe':null,'openssl'].filter(Boolean);let generated=false;
 for(const tool of candidates){const r=spawnSync(tool,['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1','-keyout',path.join(dir,'key.pem'),'-out',path.join(dir,'cert.pem')],{stdio:'ignore',windowsHide:true});if(r.status===0){generated=true;break;}}
 assert.ok(generated,'OpenSSL required for the local TLS fixture; no certificate is installed');
 const cert=await readFile(path.join(dir,'cert.pem')),key=await readFile(path.join(dir,'key.pem'));
 edge=createHttpsServer({cert,key,minVersion:'TLSv1.2'},(req,res)=>{const u=new URL(app.url);const upstream=httpRequest({hostname:u.hostname,port:u.port,path:req.url,method:req.method,headers:{...req.headers,host:u.host,'x-private-proxy-token':token,'x-private-client-ip':req.socket.remoteAddress}},incoming=>{res.writeHead(incoming.statusCode,incoming.headers);incoming.pipe(res);});upstream.on('error',()=>{res.writeHead(502);res.end();});req.pipe(upstream);});
 await new Promise(resolve=>edge.listen(0,'127.0.0.1',resolve));const origin='https://127.0.0.1:'+edge.address().port;
 await assert.rejects(()=>startPrivateServer({publicOrigin:'http://example.test',proxyToken:token}),/HTTPS/);
 await assert.rejects(()=>startPrivateServer({publicOrigin:origin}),/proxy/i);
 app=await startPrivateServer({publicOrigin:origin,proxyToken:token,dbPath:path.join(dir,'rooms.sqlite')});
 const direct=async(path,headers={},body)=>fetch(app.url+path,{method:body?'POST':'GET',headers:{...(body?{'content-type':'application/json'}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})});
 const via=(path,body,{originHeader=origin,headers={}}={})=>new Promise((resolve,reject)=>{const req=httpsRequest(origin+path,{ca:cert,method:body?'POST':'GET',headers:{...(body?{'content-type':'application/json'}:{}),...(originHeader?{origin:originHeader}:{}),...headers}},res=>{let buf='';const tls=res.socket.authorized,protocol=res.socket.getProtocol();res.setEncoding('utf8');res.on('data',d=>buf+=d);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:JSON.parse(buf),tls,protocol}));});req.on('error',reject);req.end(body?JSON.stringify(body):undefined);});
 const create={version:1,preset:'intro'};
 assert.equal((await direct('/roster')).status,403,'Untrusted loopback caller cannot bypass edge policy');
 assert.equal((await direct('/rooms',{'x-private-proxy-token':'x'.repeat(43),'x-private-client-ip':'127.0.0.1',origin},create)).status,403);
 assert.equal((await direct('/rooms',{'x-private-proxy-token':token,'x-private-client-ip':'spoof',origin},create)).status,403);
 assert.equal((await via('/rooms',create,{originHeader:'https://attacker.invalid'})).status,403);
 assert.equal((await via('/rooms',create,{originHeader:null})).status,403);
 const w=await via('/rooms',create,{headers:{'x-private-client-ip':'spoof','x-private-proxy-token':'bad'}});assert.equal(w.status,201);assert.equal(w.tls,true);assert.match(w.protocol,/^TLSv1\.[23]$/);assert.equal(w.headers['cache-control'],'no-store');assert.equal(w.headers['referrer-policy'],'no-referrer');
 const room='/rooms/'+w.body.roomCode;const b=await via(room+'/join',{version:1});assert.equal(b.status,201);assert.notEqual(w.body.seatToken,b.body.seatToken);
 assert.equal((await via(room,undefined,{originHeader:null})).status,401);
 const v=await via(room,undefined,{originHeader:null,headers:{authorization:'Bearer '+w.body.seatToken}});assert.equal(v.status,200);assert.equal(v.body.localSeat,'w');assert.ok(!JSON.stringify(v.body).includes(token));
 const keys={w:w.body.seatToken,b:b.body.seatToken};let current=v.body;
 async function command(side,type,extra={}){const payload={version:1,actionId:randomUUID(),expectedVersion:current.roomVersion,type,...extra};const response=await via(room+'/commands',payload,{headers:{authorization:'Bearer '+keys[side]}});assert.equal(response.status,200);current=response.body;return payload;}
 await command('w','SELECT_FRAME',{frame:'mag'});await command('b','SELECT_FRAME',{frame:'volt'});await command('w','SET_READY',{ready:true});await command('b','SET_READY',{ready:true});assert.equal(current.status,'playing');
 const payload=await command('w','SUBMIT_ACTION',{expectedSeq:0,intent:{kind:'move',from:'e2',to:'e4'}});assert.equal(current.seq,1);const replay=await via(room+'/commands',payload,{headers:{authorization:'Bearer '+keys.w}});assert.equal(replay.body.duplicate,true);assert.equal(replay.body.seq,1);
 const denied=await via(room+'/commands',{version:1,actionId:randomUUID(),expectedVersion:current.roomVersion,type:'SUBMIT_ACTION',expectedSeq:1,intent:{kind:'move',from:'e4',to:'e5'}},{headers:{authorization:'Bearer '+keys.w}});assert.equal(denied.status,403);assert.equal(denied.body.error,'NOT_YOUR_TURN');
 const black=await via(room,undefined,{originHeader:null,headers:{authorization:'Bearer '+keys.b}});assert.equal(black.body.seq,1);assert.equal(black.body.turn,'b');assert.ok(black.body.game.board.some(p=>p.square==='e4'&&p.color==='w'));

 let time=1_000_000;limited=await startPrivateServer({publicOrigin:origin,proxyToken:token,maxRequestsPerMinute:2,maxGlobalRequestsPerMinute:4,now:()=>time});
 const call=ip=>fetch(limited.url+'/roster',{headers:{'x-private-proxy-token':token,'x-private-client-ip':ip}});
 assert.equal((await call('192.0.2.1')).status,200);assert.equal((await call('192.0.2.1')).status,200);assert.equal((await call('192.0.2.1')).status,429);assert.equal((await call('192.0.2.2')).status,200);assert.equal((await call('192.0.2.3')).status,200,'Rejected per-client requests do not consume global slots');assert.equal((await call('192.0.2.4')).status,429);time+=60_000;assert.equal((await call('192.0.2.1')).status,200);
 console.log('PASS verified TLS edge, exact Origin, proxy proof, overwritten headers, separate quotas and seat authentication');
} finally {await limited?.close();await app?.close();if(edge)await new Promise(r=>{edge.close(r);edge.closeAllConnections();});assert.equal(path.dirname(path.resolve(dir)),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('void-chess-proxy-'));await rm(dir,{recursive:true,force:true});}
