// Experimental standalone four-seat arbiter. Loopback only; not the 1v1 Conclave.
import {createServer} from 'node:http';
import {isIP} from 'node:net';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomInt,createHash,timingSafeEqual} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import * as engine from '../public/echiquier/four-engine.mjs';
const {FOUR_ENGINE_VERSION,FOUR_SEATS,FOUR_MODES,FOUR_TOPOLOGIES,FOUR_PROMOTIONS,newFourGame,fourLegalActions,fourOutcome,applyFourAction,forfeitFourSeat,FOUR_STARTER_KITS,fourPowerStatus}=engine;
const STARTER_IDS=Object.freeze(['mag','volt','excalibur']);
const STARTER_SPELLS=Object.freeze(['pull','polarize','crush','speed','shield','discharge','dash','blind','blade']);
const validKit=kit=>typeof kit==='string'&&STARTER_IDS.includes(kit);
const starterEngineReady=typeof fourPowerStatus==='function'&&FOUR_STARTER_KITS&&
 Object.keys(FOUR_STARTER_KITS).length===STARTER_IDS.length&&STARTER_IDS.every(id=>Object.hasOwn(FOUR_STARTER_KITS,id)&&Array.isArray(FOUR_STARTER_KITS[id].spells)&&FOUR_STARTER_KITS[id].spells.length===3)&&STARTER_SPELLS.every(id=>STARTER_IDS.some(kit=>FOUR_STARTER_KITS[kit].spells.some(sp=>sp.id===id)));
const rulesetFor=r=>r.ruleset??'classic';
// Exact dev-only allowlist; never a general filesystem/static server.
const DEV_STATIC=Object.freeze({
 '/echiquier/four/':['/echiquier/four/index.html','text/html; charset=utf-8'],
 '/echiquier/four/index.html':['/echiquier/four/index.html','text/html; charset=utf-8'],
 '/echiquier/four/four.css':['/echiquier/four/four.css','text/css; charset=utf-8'],
 '/echiquier/four/four-page.mjs':['/echiquier/four/four-page.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four/four-ui.mjs':['/echiquier/four/four-ui.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four/four-network.mjs':['/echiquier/four/four-network.mjs','text/javascript; charset=utf-8'],
 '/echiquier/tornado-motion.mjs':['/echiquier/tornado-motion.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-four.mjs':['/echiquier/ultimate-vfx-four.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-cursor.mjs':['/echiquier/ultimate-vfx-cursor.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-motion.mjs':['/echiquier/ultimate-vfx-motion.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-schema.mjs':['/echiquier/ultimate-vfx-schema.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-registry.mjs':['/echiquier/ultimate-vfx-registry.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-observation.mjs':['/echiquier/ultimate-vfx-observation.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-batch-cursor.mjs':['/echiquier/ultimate-vfx-batch-cursor.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-batch-motion.mjs':['/echiquier/ultimate-vfx-batch-motion.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-b-registry.mjs':['/echiquier/ultimate-vfx-b-registry.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-c-registry.mjs':['/echiquier/ultimate-vfx-c-registry.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-d-registry.mjs':['/echiquier/ultimate-vfx-d-registry.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-d1.mjs':['/echiquier/ultimate-vfx-d1.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-d2.mjs':['/echiquier/ultimate-vfx-d2.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-d3.mjs':['/echiquier/ultimate-vfx-d3.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-c1a.mjs':['/echiquier/ultimate-vfx-c1a.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-c1b.mjs':['/echiquier/ultimate-vfx-c1b.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-c2a.mjs':['/echiquier/ultimate-vfx-c2a.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-c2b.mjs':['/echiquier/ultimate-vfx-c2b.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-c3.mjs':['/echiquier/ultimate-vfx-c3.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-b1.mjs':['/echiquier/ultimate-vfx-b1.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-b2.mjs':['/echiquier/ultimate-vfx-b2.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-b3.mjs':['/echiquier/ultimate-vfx-b3.mjs','text/javascript; charset=utf-8'],
 '/echiquier/ultimate-vfx-duel.mjs':['/echiquier/ultimate-vfx-duel.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-engine.mjs':['/echiquier/four-engine.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kits.mjs':['/echiquier/four-kits.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-formation.mjs':['/echiquier/four-formation.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-formation-board.mjs':['/echiquier/four-formation-board.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-formation-registry.mjs':['/echiquier/four-formation-registry.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-local-admission.mjs':['/echiquier/four-local-admission.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-zephyr-approved-shapes.mjs':['/echiquier/four-zephyr-approved-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-local-admission-b.mjs':['/echiquier/four-local-admission-b.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-local-admission-c.mjs':['/echiquier/four-local-admission-c.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-local-admission-d.mjs':['/echiquier/four-local-admission-d.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-jts-native-shapes.mjs':['/echiquier/four-jts-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-oraxia-native-shapes.mjs':['/echiquier/four-oraxia-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-rhino.mjs':['/echiquier/four-kit-rhino.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-banshee.mjs':['/echiquier/four-kit-banshee.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-harrow.mjs':['/echiquier/four-kit-harrow.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-valkyr.mjs':['/echiquier/four-kit-valkyr.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-chroma.mjs':['/echiquier/four-kit-chroma.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-gara.mjs':['/echiquier/four-kit-gara.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-nezha.mjs':['/echiquier/four-kit-nezha.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-baruuk.mjs':['/echiquier/four-kit-baruuk.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-styanax.mjs':['/echiquier/four-kit-styanax.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-cyte09.mjs':['/echiquier/four-kit-cyte09.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-nova.mjs':['/echiquier/four-kit-nova.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-dante.mjs':['/echiquier/four-kit-dante.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-sevagoth.mjs':['/echiquier/four-kit-sevagoth.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-voruna.mjs':['/echiquier/four-kit-voruna.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-inaros.mjs':['/echiquier/four-kit-inaros.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-limbo.mjs':['/echiquier/four-kit-limbo.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-narin.mjs':['/echiquier/four-kit-narin.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-atlas-native-shapes.mjs':['/echiquier/four-atlas-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-atlas.mjs':['/echiquier/four-kit-atlas.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-caliban-native-shapes.mjs':['/echiquier/four-caliban-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-caliban.mjs':['/echiquier/four-kit-caliban.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-kullervo.mjs':['/echiquier/four-kit-kullervo.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-approved-variants.mjs':['/echiquier/four-approved-variants.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-hydroid.mjs':['/echiquier/four-kit-hydroid.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-citrine.mjs':['/echiquier/four-kit-citrine.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-dagath.mjs':['/echiquier/four-kit-dagath.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-gauss.mjs':['/echiquier/four-kit-gauss.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-wukong.mjs':['/echiquier/four-kit-wukong.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-revenant.mjs':['/echiquier/four-kit-revenant.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-octavia.mjs':['/echiquier/four-kit-octavia.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-saryn.mjs':['/echiquier/four-kit-saryn.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-gyre.mjs':['/echiquier/four-kit-gyre.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-equinox.mjs':['/echiquier/four-kit-equinox.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-mesa.mjs':['/echiquier/four-kit-mesa.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-yareli.mjs':['/echiquier/four-kit-yareli.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-yareli-native-shapes.mjs':['/echiquier/four-yareli-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-titania.mjs':['/echiquier/four-kit-titania.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-siriusorion.mjs':['/echiquier/four-kit-siriusorion.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-siriusorion-native-shapes.mjs':['/echiquier/four-siriusorion-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-vauban.mjs':['/echiquier/four-kit-vauban.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-uriel.mjs':['/echiquier/four-kit-uriel.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-uriel-native-shapes.mjs':['/echiquier/four-uriel-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-brysko.mjs':['/echiquier/four-kit-brysko.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-brysko-native-shapes.mjs':['/echiquier/four-brysko-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-nidus.mjs':['/echiquier/four-kit-nidus.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-offboard.mjs':['/echiquier/four-offboard.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-zephyr.mjs':['/echiquier/four-kit-zephyr.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-follie.mjs':['/echiquier/four-kit-follie.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-qorvex.mjs':['/echiquier/four-kit-qorvex.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-hildryn.mjs':['/echiquier/four-kit-hildryn.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-lavos.mjs':['/echiquier/four-kit-lavos.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-frost.mjs':['/echiquier/four-kit-frost.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-temple.mjs':['/echiquier/four-kit-temple.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-protea.mjs':['/echiquier/four-kit-protea.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-nokko.mjs':['/echiquier/four-kit-nokko.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-ember.mjs':['/echiquier/four-kit-ember.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-oberon.mjs':['/echiquier/four-kit-oberon.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-khora-native-shapes.mjs':['/echiquier/four-khora-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-khora.mjs':['/echiquier/four-kit-khora.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-mirage.mjs':['/echiquier/four-kit-mirage.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-mirage-native-shapes.mjs':['/echiquier/four-mirage-native-shapes.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-xaku.mjs':['/echiquier/four-kit-xaku.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-jade.mjs':['/echiquier/four-kit-jade.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-oraxia.mjs':['/echiquier/four-kit-oraxia.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-koumei.mjs':['/echiquier/four-kit-koumei.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-nekros.mjs':['/echiquier/four-kit-nekros.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-grendel.mjs':['/echiquier/four-kit-grendel.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-wisp.mjs':['/echiquier/four-kit-wisp.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-ash.mjs':['/echiquier/four-kit-ash.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-garuda.mjs':['/echiquier/four-kit-garuda.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-nyx.mjs':['/echiquier/four-kit-nyx.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-ivara.mjs':['/echiquier/four-kit-ivara.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-trinity.mjs':['/echiquier/four-kit-trinity.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-kit-loki.mjs':['/echiquier/four-kit-loki.mjs','text/javascript; charset=utf-8'],
 '/echiquier/four-status.mjs':['/echiquier/four-status.mjs','text/javascript; charset=utf-8'],
 '/favicon.svg':['/favicon.svg','image/svg+xml'],
});
const DEV_CSP="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
async function serveDev(req,res,url){
 const isPage=url.pathname==='/echiquier/four/'||url.pathname==='/echiquier/four/index.html';
 if(req.url!==url.pathname+url.search)fail(400,'BAD_STATIC_PATH');
 if(url.search&&!(isPage&&/^\?room=[A-F0-9]{16}$/.test(url.search))&&!/^\?v=[0-9.]{1,16}$/.test(url.search))fail(400,'UNEXPECTED_QUERY');
 if(req.method!=='GET'&&req.method!=='HEAD')fail(405,'METHOD_NOT_ALLOWED');
 const [file,mime]=DEV_STATIC[url.pathname];
 let data;try{data=await readFile(new URL('../public'+file,import.meta.url));}catch{fail(404,'ASSET_NOT_FOUND');}
 res.writeHead(200,{'content-type':mime,'content-length':data.length,'cache-control':'no-store','content-security-policy':DEV_CSP,'x-content-type-options':'nosniff'});
 res.end(req.method==='HEAD'?undefined:data);
}
const PREFIX='/api/four',VERSION=1,MAX_BODY=4096,TTL_LOBBY=10*60000,TTL_PLAYING=24*60*60000,TTL_FINISHED=15*60000;
const roomCode=()=>randomBytes(8).toString('hex').toUpperCase();
const token=()=>randomBytes(32).toString('base64url');
const hash=x=>createHash('sha256').update(x).digest('hex');
const only=(req,name)=>{const v=req.headersDistinct[name];return v?.length===1?v[0]:null;};
function canonicalClientKey(ip){
 if(typeof ip!=='string')return null;const kind=isIP(ip);if(kind===4)return ip;if(kind!==6||ip.includes('%'))return null;
 let s=ip.toLowerCase();if(s.includes('.')){const i=s.lastIndexOf(':'),o=s.slice(i+1).split('.').map(Number);s=s.slice(0,i+1)+((o[0]<<8)|o[1]).toString(16)+':'+((o[2]<<8)|o[3]).toString(16);}
 const halves=s.split('::'),head=halves[0]?halves[0].split(':'):[],tail=halves.length===2&&halves[1]?halves[1].split(':'):[],g=[...head,...Array(Math.max(0,8-head.length-tail.length)).fill('0'),...tail].map(x=>parseInt(x,16));
 if(g.slice(0,5).every(n=>n===0)&&g[5]===0xffff)return [g[6]>>8,g[6]&255,g[7]>>8,g[7]&255].join('.');return g.slice(0,4).map(n=>n.toString(16).padStart(4,'0')).join(':')+'/64';
}
const validSecret=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{43}$/.test(x);
const compare=(a,b)=>typeof a==='string'&&typeof b==='string'&&/^[a-f0-9]{64}$/.test(a)&&/^[a-f0-9]{64}$/.test(b)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'));
const exact=(x,keys)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const canonical=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const fault=(status,code)=>Object.assign(Error(code),{status,code});
const fail=(status,code)=>{throw fault(status,code);};
function send(res,status,value){const data=JSON.stringify(value);res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','content-length':Buffer.byteLength(data)});res.end(data);}
function readBody(req){
 if(!/^application\/json(?:\s*;|$)/i.test(String(req.headers['content-type']||'')))fail(415,'JSON_REQUIRED');
 if(Number(req.headers['content-length']||0)>MAX_BODY)fail(413,'BODY_TOO_LARGE');
 return new Promise((resolve,reject)=>{
  let bytes=0,parts=[];req.on('data',chunk=>{bytes+=chunk.length;if(bytes>MAX_BODY){parts=[];reject(fault(413,'BODY_TOO_LARGE'));}else parts.push(chunk);});
  req.on('end',()=>{if(bytes>MAX_BODY)return;try{resolve(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts))));}catch{reject(fault(400,'BAD_JSON'));}});
  req.on('aborted',()=>reject(fault(400,'BAD_BODY')));req.on('error',()=>reject(fault(400,'BAD_BODY')));
 });
}
const square=x=>typeof x==='string'&&/^[a-n](?:[1-9]|1[0-4])$/.test(x);
function validIntent(x){
 if(!x||!square(x.from)||!square(x.to))return false;
 if(x.kind==='move')return exact(x,['kind','from','to',...(Object.hasOwn(x,'promotion')?['promotion']:[]),...(Object.hasOwn(x,'enPassant')?['enPassant']:[])])&&(!Object.hasOwn(x,'promotion')||FOUR_PROMOTIONS.includes(x.promotion))&&(!Object.hasOwn(x,'enPassant')||typeof x.enPassant==='string'&&x.enPassant.length>0&&x.enPassant.length<=128);
 if(x.kind==='spell')return exact(x,['kind','spellId','from','to'])&&typeof x.spellId==='string'&&STARTER_SPELLS.includes(x.spellId);
 // Teleport is inert until the engine's validated topology includes it.
 return ['breach','teleport'].includes(x.kind)&&exact(x,['kind','from','to']);
}
const commandFields={SET_KIT:['kit'],SET_READY:['ready'],SET_REMATCH:['accept'],SUBMIT_ACTION:['expectedSeq','intent'],CANCEL_LOBBY:[],LEAVE_LOBBY:[],ABANDON:['expectedSeq']};
function validateCommand(b){
 if(!b||typeof b.type!=='string'||!Object.hasOwn(commandFields,b.type)||!exact(b,['type','actionId','expectedVersion',...commandFields[b.type]])||typeof b.actionId!=='string'||!/^[A-Za-z0-9_-]{8,80}$/.test(b.actionId)||!Number.isSafeInteger(b.expectedVersion)||b.expectedVersion<0)fail(400,'BAD_COMMAND');
 if(b.type==='SET_KIT'&&(typeof b.kit!=='string'||b.kit.length===0||b.kit.length>32)||b.type==='SET_READY'&&typeof b.ready!=='boolean'||b.type==='SET_REMATCH'&&typeof b.accept!=='boolean'||['SUBMIT_ACTION','ABANDON'].includes(b.type)&&(!Number.isSafeInteger(b.expectedSeq)||b.expectedSeq<0)||b.type==='SUBMIT_ACTION'&&!validIntent(b.intent))fail(400,'BAD_COMMAND');
}
function readClaim(b,keys){
 if(exact(b,keys))return null;
 if(!exact(b,[...keys,'claim'])||!validSecret(b.claim))fail(400,'BAD_ADMISSION');
 return b.claim;
}
const seatToken=(claim,code,seat)=>claim?createHash('sha256').update('four-seat-v1:'+code+':'+seat+':'+claim).digest('base64url'):token();
const allSeated=r=>FOUR_SEATS.every(c=>!!r.seats[c]);
const seatFor=(r,auth)=>{
 const m=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(auth||'');if(!m)fail(401,'UNAUTHENTICATED');
 const h=hash(m[1]);for(const c of FOUR_SEATS)if(compare(h,r.seats[c]?.tokenHash))return c;
 fail(401,'UNAUTHENTICATED');
};
function publicGame(g){if(!g)return null;const {seen,...publicState}=g;return publicState;}
function view(room,localSeat){
 const ruleset=rulesetFor(room),starter=ruleset==='starters';
 return {version:VERSION,engineVersion:FOUR_ENGINE_VERSION,roomCode:room.code,roomVersion:room.version,round:room.round,status:room.status,mode:room.mode,topology:room.topology,ruleset,localSeat,firstSeat:room.firstSeat,seats:FOUR_SEATS.map(seat=>({seat,occupied:!!room.seats[seat],ready:!!room.seats[seat]?.ready,rematch:!!room.rematch[seat],...(starter?{kit:room.seats[seat]?.kit??null}:{})})),seq:room.seq,turn:room.game?.turn??null,result:room.result,game:publicGame(room.game),lastEvent:room.lastEvent,legal:room.status==='playing'&&room.game.turn===localSeat?fourLegalActions(room.game):[],...(starter?{powers:Object.fromEntries(FOUR_SEATS.map(c=>[c,room.game?fourPowerStatus(room.game,c):[]]))}:{})};
}
function admission(room,seat,claim){const secret=seatToken(claim,room.code,seat);if(!claim||!compare(hash(secret),room.seats[seat]?.tokenHash))fail(409,'CLAIM_CONFLICT');return {roomCode:room.code,seat,seatToken:secret,state:view(room,seat)};}
export async function startFourServer({dbPath=':memory:',port=0,now=Date.now,maxRooms=16,maxTotalRooms=Math.min(64,maxRooms*4),maxRequestsPerMinute=240,maxGlobalRequestsPerMinute=1200,maxCreatesPerWindow=12,maxActions=4096,serveGame=false,enableStarters=false,publicOrigin,proxyToken}={}){
 if(typeof serveGame!=='boolean'||typeof enableStarters!=='boolean'||![maxRooms,maxTotalRooms,maxRequestsPerMinute,maxGlobalRequestsPerMinute,maxCreatesPerWindow,maxActions].every(x=>Number.isSafeInteger(x)&&x>0)||maxRooms>64||maxTotalRooms<maxRooms||maxTotalRooms>256||maxActions>10000)throw Error('Invalid four-server limits');
 if(enableStarters&&!starterEngineReady)throw Error('Starter engine unavailable');
 const gateway=publicOrigin!==undefined||proxyToken!==undefined;
 if(gateway){if(serveGame)throw Error('Gateway cannot serve static dev assets');if(typeof publicOrigin!=='string'||!validSecret(proxyToken))throw Error('Gateway proxy token and origin required');let url;try{url=new URL(publicOrigin);}catch{throw Error('Gateway origin invalid');}if(url.origin!==publicOrigin||url.protocol!=='https:'||url.username||url.password)throw Error('Gateway exact HTTPS origin required');}
 const rulesets=enableStarters?['classic','starters']:['classic'];
 const db=new DatabaseSync(dbPath);
 db.exec(`PRAGMA foreign_keys=ON;PRAGMA journal_mode=WAL;PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS four_rooms(code TEXT PRIMARY KEY,version INTEGER NOT NULL,expires INTEGER NOT NULL,body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS four_receipts(code TEXT NOT NULL,seat TEXT NOT NULL,id TEXT NOT NULL,fingerprint TEXT NOT NULL,type TEXT NOT NULL,result TEXT NOT NULL,PRIMARY KEY(code,seat,id),FOREIGN KEY(code) REFERENCES four_rooms(code) ON DELETE CASCADE);
 CREATE INDEX IF NOT EXISTS four_rooms_expires ON four_rooms(expires);`);
 const q=x=>db.prepare(x);
 const clean=q('DELETE FROM four_rooms WHERE expires<=?');
 const load=q('SELECT body,expires FROM four_rooms WHERE code=? AND expires>?');
 const insert=q('INSERT INTO four_rooms VALUES(?,?,?,?)');
 const update=q('UPDATE four_rooms SET version=?,expires=?,body=? WHERE code=? AND version=?');
 const count=q('SELECT count(*) n FROM four_rooms');
 const countActive=q("SELECT count(*) n FROM four_rooms WHERE json_extract(body,'$.status') IN ('lobby','playing')");
 const evict=q("DELETE FROM four_rooms WHERE code IN (SELECT code FROM four_rooms WHERE json_extract(body,'$.status') IN ('finished','cancelled') ORDER BY expires,code LIMIT ?)");
 const byClaim=q("SELECT body FROM four_rooms WHERE expires>? AND json_extract(body,'$.creationHash')=?");
 const findReceipt=q('SELECT fingerprint,result FROM four_receipts WHERE code=? AND seat=? AND id=?');
 const putReceipt=q('INSERT INTO four_receipts VALUES(?,?,?,?,?,?)');
 const auxiliaryCount=q("SELECT count(*) n FROM four_receipts WHERE code=? AND seat=? AND type=? AND json_extract(result,'$.acceptedRound')=?");
 const eraseReceipts=q('DELETE FROM four_receipts WHERE code=?');
 const eraseSeatReceipts=q('DELETE FROM four_receipts WHERE code=? AND seat=?');
 const oldReceipts=q('SELECT seat,id,fingerprint,type,result FROM four_receipts WHERE code=? AND type=\'SET_REMATCH\'');
 const expires=r=>r.status==='lobby'?r.lobbyDeadline:r.status==='playing'?now()+TTL_PLAYING:now()+TTL_FINISHED;
 function transaction(fn){db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}
 function sweep(){transaction(()=>clean.run(now()));}
 sweep();
 function checkRoom(room){
  if(room.engineVersion!==FOUR_ENGINE_VERSION)fail(409,'ENGINE_VERSION_CHANGED');
  if(!rulesets.includes(rulesetFor(room)))fail(409,'RULESET_UNAVAILABLE');
  if(rulesetFor(room)==='starters'&&room.game&&(!room.game.kits||room.game.rapid!==false||!FOUR_SEATS.every(c=>validKit(room.seats[c]?.kit)&&room.game.kits[c]===room.seats[c].kit)))fail(409,'INVALID_STARTER_STATE');
 }
 const read=code=>{const row=load.get(code,now());if(!row)fail(404,'ROOM_NOT_FOUND');const room=JSON.parse(row.body);checkRoom(room);return {room,expiry:row.expires};};
 function persist(r,previous,expiry=expires(r)){if(update.run(r.version,expiry,JSON.stringify(r),r.code,previous).changes!==1)fail(409,'STALE_STATE');}
 let minute=-1,global=0,rateKeys=new Map(),createStamps=[];
 function rate(client){const current=Math.floor(now()/60000);if(current!==minute){minute=current;global=0;rateKeys.clear();}const count=rateKeys.get(client)??0;if(count>=maxRequestsPerMinute||global>=maxGlobalRequestsPerMinute)fail(429,'RATE_LIMIT');rateKeys.set(client,count+1);global++;}
 function capacity(){if(countActive.get().n>=maxRooms)fail(429,'ROOM_CAPACITY');}
 function create(body){
  const hasRuleset=body&&Object.hasOwn(body,'ruleset'),claim=readClaim(body,['mode','topology',...(hasRuleset?['ruleset']:[])]);
  const ruleset=hasRuleset?body.ruleset:'classic';
  if(!FOUR_MODES.includes(body.mode)||!FOUR_TOPOLOGIES.includes(body.topology)||!rulesets.includes(ruleset))fail(422,'RULESET_UNAVAILABLE');
  sweep();
  return transaction(()=>{
   const t=now();
   if(claim){const row=byClaim.get(t,hash(claim));if(row){const r=JSON.parse(row.body);checkRoom(r);if(r.mode!==body.mode||r.topology!==body.topology||rulesetFor(r)!==ruleset)fail(409,'CLAIM_CONFLICT');return admission(r,'s',claim);}}
   capacity();createStamps=createStamps.filter(stamp=>stamp>t-TTL_LOBBY);if(createStamps.length>=maxCreatesPerWindow)fail(429,'CREATE_LIMIT');
   const total=count.get().n;if(total>=maxTotalRooms){evict.run(total-maxTotalRooms+1);if(count.get().n>=maxTotalRooms)fail(429,'ROOM_CAPACITY');}
   const code=roomCode(),secret=seatToken(claim,code,'s'),r={code,engineVersion:FOUR_ENGINE_VERSION,version:0,round:1,status:'lobby',mode:body.mode,topology:body.topology,ruleset,firstSeat:FOUR_SEATS[randomInt(4)],lobbyDeadline:t+TTL_LOBBY,seats:Object.fromEntries(FOUR_SEATS.map(c=>[c,c==='s'?{tokenHash:hash(secret),ready:false,...(ruleset==='starters'?{kit:null}:{}),...(claim?{claimHash:hash(claim)}:{})}:null])),seq:0,game:null,result:null,rematch:{},lastEvent:null,...(claim?{creationHash:hash(claim)}:{})};
   insert.run(code,0,r.lobbyDeadline,JSON.stringify(r));createStamps.push(t);return {roomCode:code,seat:'s',seatToken:secret,state:view(r,'s')};
  });
 }
 function join(code,b){
  const claim=readClaim(b,[]);sweep();
  return transaction(()=>{
   const {room:r}=read(code);
   if(claim&&(r.releasedClaims??[]).some(h=>compare(hash(claim),h)))fail(409,'CLAIM_RELEASED');
   if(claim){for(const c of FOUR_SEATS)if(compare(hash(claim),r.seats[c]?.claimHash)){if(c==='s')fail(409,'CLAIM_CONFLICT');return admission(r,c,claim);}}
   if(r.status!=='lobby')fail(409,'NOT_LOBBY');const seat=FOUR_SEATS.find(c=>!r.seats[c]);if(!seat)fail(409,'ROOM_FULL');
   const secret=seatToken(claim,code,seat),previous=r.version;r.seats[seat]={tokenHash:hash(secret),ready:false,...(rulesetFor(r)==='starters'?{kit:null}:{}),...(claim?{claimHash:hash(claim)}:{})};r.version++;persist(r,previous);
   return {roomCode:code,seat,seatToken:secret,state:view(r,seat)};
  });
 }
 function command(code,auth,b){
  validateCommand(b);sweep();
  return transaction(()=>{
   const {room:r,expiry}=read(code),seat=seatFor(r,auth),fp=hash(canonical(b));
   const previousReceipt=findReceipt.get(code,seat,b.actionId);
   if(previousReceipt){if(previousReceipt.fingerprint!==fp)fail(409,'ACTION_ID_CONFLICT');return {...view(r,seat),...JSON.parse(previousReceipt.result),duplicate:true};}
   if(b.expectedVersion!==r.version)fail(409,'STALE_STATE');
   const previous=r.version,previousRound=r.round,previousSeq=r.seq;let rollover=false,preserve=false,released=false;
   if(b.type==='SET_KIT'){
    if(r.status!=='lobby')fail(409,'NOT_LOBBY');if(rulesetFor(r)!=='starters')fail(409,'RULESET_CLASSIC');if(!validKit(b.kit))fail(422,'KIT_UNAVAILABLE');
    if(r.seats[seat].kit===b.kit)fail(409,'KIT_UNCHANGED');
    if(auxiliaryCount.get(code,seat,b.type,r.round).n>=64)fail(429,'KIT_LIMIT');
    r.seats[seat].kit=b.kit;r.seats[seat].ready=false;
   }else if(b.type==='SET_READY'){
    if(r.status!=='lobby')fail(409,'NOT_LOBBY');
    if(b.ready&&rulesetFor(r)==='starters'&&!validKit(r.seats[seat].kit))fail(422,'KIT_REQUIRED');if(r.seats[seat].ready===b.ready)fail(409,'READY_UNCHANGED');
    if(auxiliaryCount.get(code,seat,b.type,r.round).n>=64)fail(429,'READY_LIMIT');
    r.seats[seat].ready=b.ready;
    if(allSeated(r)&&FOUR_SEATS.every(c=>r.seats[c].ready)){
     const starter=rulesetFor(r)==='starters';
     if(starter&&!FOUR_SEATS.every(c=>validKit(r.seats[c].kit)))fail(422,'KIT_REQUIRED');
     const kits=starter?Object.fromEntries(FOUR_SEATS.map(c=>[c,r.seats[c].kit])):undefined;
     r.game=newFourGame({mode:r.mode,topology:r.topology,firstSeat:r.firstSeat,...(starter?{kits,rapid:false}:{})});r.result=fourOutcome(r.game);r.status=r.result?'finished':'playing';
    }
   }else if(b.type==='SUBMIT_ACTION'){
    if(r.status!=='playing')fail(409,'NOT_PLAYING');if(b.expectedSeq!==r.seq)fail(409,'STALE_SEQUENCE');if(r.game.turn!==seat||!r.game.active.includes(seat))fail(403,'NOT_YOUR_TURN');
    if(b.intent.kind==='spell'&&rulesetFor(r)!=='starters')fail(422,'ILLEGAL_ACTION');
    const result=applyFourAction(r.game,b.intent);if(!result.ok)fail(422,result.code||'ILLEGAL_ACTION');
    r.game=result.state;r.seq++;r.lastEvent={seq:r.seq,seat,intent:b.intent,events:result.events};r.result=fourOutcome(r.game);
    if(r.result)r.status='finished';
    else if(r.seq>=maxActions){r.status='finished';r.result={type:'cancelled',reason:'technical-limit'};}
   }else if(b.type==='SET_REMATCH'){
    if(r.status!=='finished'||!allSeated(r))fail(409,'NOT_FINISHED');
    if(!!r.rematch[seat]===b.accept)fail(409,'REMATCH_UNCHANGED');
    if(auxiliaryCount.get(code,seat,b.type,r.round).n>=64)fail(429,'REMATCH_LIMIT');
    if(b.accept)r.rematch[seat]=b.actionId;else delete r.rematch[seat];
    if(FOUR_SEATS.every(c=>r.rematch[c])){
     capacity();const keep=oldReceipts.all(code).filter(x=>r.rematch[x.seat]===x.id);eraseReceipts.run(code);
     for(const x of keep)putReceipt.run(code,x.seat,x.id,x.fingerprint,x.type,x.result);
     r.round++;r.firstSeat=FOUR_SEATS[(FOUR_SEATS.indexOf(r.firstSeat)+1)%4];r.status='lobby';r.lobbyDeadline=now()+TTL_LOBBY;r.game=null;r.result=null;r.seq=0;r.lastEvent=null;r.rematch={};
     for(const c of FOUR_SEATS)r.seats[c].ready=false;rollover=true;
    }else preserve=true;
   }else if(b.type==='LEAVE_LOBBY'){
    if(r.status!=='lobby')fail(409,'NOT_LOBBY');if(seat==='s')fail(403,'GUEST_ONLY');
    if((r.departures??0)>=64)fail(429,'LEAVE_LIMIT');
    const claimHash=r.seats[seat].claimHash;if(claimHash)(r.releasedClaims??=[]).push(claimHash);
    r.departures=(r.departures??0)+1;r.seats[seat]=null;delete r.rematch[seat];eraseSeatReceipts.run(code,seat);released=true;
   }else if(b.type==='CANCEL_LOBBY'){
    if(r.status!=='lobby')fail(409,'NOT_LOBBY');if(seat!=='s')fail(403,'HOST_ONLY');r.status='cancelled';r.result={type:'cancelled',reason:'host-cancelled'};
   }else if(b.type==='ABANDON'){
    if(r.status!=='playing')fail(409,'NOT_PLAYING');if(b.expectedSeq!==r.seq)fail(409,'STALE_SEQUENCE');
    const result=forfeitFourSeat(r.game,seat);if(!result.ok)fail(result.code==='INACTIVE_SEAT'?403:409,result.code);
    r.game=result.state;r.seq++;r.lastEvent={seq:r.seq,seat,intent:{kind:'forfeit',seat},events:result.events};r.result=fourOutcome(r.game);
    if(r.result)r.status='finished';
    else if(r.seq>=maxActions){r.status='finished';r.result={type:'cancelled',reason:'technical-limit'};}
   }
   r.version++;const ack={acceptedVersion:r.version,acceptedRound:rollover?previousRound: r.round,acceptedSeq:rollover?previousSeq:r.seq};
   persist(r,previous,preserve?expiry:expires(r));
   if(!released)putReceipt.run(code,seat,b.actionId,fp,b.type,JSON.stringify(ack));return {...view(r,seat),...ack};
  });
 }
 const server=createServer(async(req,res)=>{
  res.setHeader('referrer-policy','no-referrer');res.setHeader('x-frame-options','DENY');res.setHeader('permissions-policy','camera=(), microphone=(), geolocation=()');
  try{
   const p=server.address().port,hosts=['127.0.0.1:'+p,'localhost:'+p];
   if(gateway){const supplied=only(req,'x-four-proxy-token'),ip=canonicalClientKey(only(req,'x-four-client-ip')),reported=only(req,'origin'),site=only(req,'sec-fetch-site');
    if(req.socket.remoteAddress!=='127.0.0.1'||only(req,'host')!=='127.0.0.1:'+p||!validSecret(supplied)||!compare(hash(supplied),hash(proxyToken))||!ip)fail(403,'PROXY_REQUIRED');
    if(req.headersDistinct.origin?.length!==undefined&&!reported||req.headersDistinct['sec-fetch-site']?.length!==undefined&&!site||req.method==='POST'&&reported!==publicOrigin||reported&&reported!==publicOrigin||site&&!['same-origin','none'].includes(site))fail(403,'INVALID_ORIGIN');
    rate(ip);
   }else{if(!hosts.includes(req.headers.host)||req.headers.origin&&!hosts.some(h=>req.headers.origin==='http://'+h))fail(403,'INVALID_ORIGIN');rate(req.socket.remoteAddress||'unknown');}
   let url;try{url=new URL(req.url,'http://localhost');}catch{fail(400,'BAD_REQUEST_TARGET');}
   // URL normalizes dot segments and absolute-form targets: route only the exact origin-form path.
   if(req.url!==url.pathname+url.search)fail(400,'BAD_REQUEST_TARGET');
   if(serveGame&&Object.hasOwn(DEV_STATIC,url.pathname)){await serveDev(req,res,url);return;}if(url.search)fail(400,'UNEXPECTED_QUERY');
   if(url.pathname===PREFIX+'/capabilities'){if(req.method!=='GET')fail(405,'METHOD_NOT_ALLOWED');return send(res,200,{version:VERSION,engineVersion:FOUR_ENGINE_VERSION,rulesets,topologies:FOUR_TOPOLOGIES});}
   if(url.pathname===PREFIX+'/rooms'){if(req.method!=='POST')fail(405,'METHOD_NOT_ALLOWED');return send(res,201,create(await readBody(req)));}
   const m=/^\/api\/four\/rooms\/([A-F0-9]{16})(?:\/(join|commands))?$/.exec(url.pathname);if(!m)fail(404,'NOT_FOUND');
   const [,code,op]=m;
   if(op==='join'&&req.method==='POST')return send(res,201,join(code,await readBody(req)));
   if(op==='commands'&&req.method==='POST')return send(res,200,command(code,req.headers.authorization,await readBody(req)));
   if(!op&&req.method==='GET'){sweep();const {room:r}=read(code);return send(res,200,view(r,seatFor(r,req.headers.authorization)));}
   fail(405,'METHOD_NOT_ALLOWED');
  }catch(e){if(!res.headersSent)send(res,Number.isInteger(e.status)&&e.status>=400&&e.status<=599?e.status:500,{error:e.status?e.code:'INTERNAL_ERROR'});else res.end();}
 });
 server.maxConnections=80;server.requestTimeout=10000;server.headersTimeout=5000;server.keepAliveTimeout=3000;server.maxHeadersCount=40;
 let closed=false;
 try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',resolve);});}catch(e){db.close();throw e;}
 const timer=setInterval(()=>{if(!closed)try{sweep();}catch{}},5000);timer.unref();
 return {url:'http://127.0.0.1:'+server.address().port,close:async()=>{if(closed)return;closed=true;clearInterval(timer);await new Promise(r=>{server.close(r);server.closeAllConnections();});db.close();}};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){const app=await startFourServer({dbPath:process.env.FOUR_DB||'four-rooms.sqlite',port:Number(process.env.FOUR_PORT||8791),serveGame:process.env.FOUR_LOCAL_DEV==='1',enableStarters:process.env.FOUR_STARTERS==='1',publicOrigin:process.env.FOUR_PUBLIC_ORIGIN,proxyToken:process.env.FOUR_PROXY_TOKEN});console.log('Four-seat experimental arbiter (loopback only): '+app.url);for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close().then(()=>process.exit(0)));}
