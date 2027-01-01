// B2: committed guard/form observations only. Deferred expirations and opaque
// private DTO causes remain static until separately proven. Never simulate.
const spellKits={blessing:'trinity',aegis:'hildryn',petrify:'atlas',razorwing:'titania',cataclysm:'limbo',finalverse:'dante'};
const config=[
 ['trinity','blessing',{'seat-guard':1},{guard:['minor']},'#e4a4b7','trinityGuard'],
 ['hildryn','aegis',{guard:1,status:196},{guard:['absolute'],status:['immobile','rangeCap']},'#9fd4ec','aegis'],
 ['atlas','petrify',{form:1,guard:1,status:1},{form:['stone'],guard:['absolute'],status:['immobile']},'#d8b49a','stone'],
 ['titania','razorwing',{form:1,guard:1},{form:['razorwing'],guard:['pawn']},'#b5e3b2','razorwing'],
 ['limbo','cataclysm',{form:9},{form:['rift']},'#9c9adf','rift'],
 ['dante','finalverse',{guard:2,status:196},{guard:['minor'],status:['immobile']},'#d9c19a','verse']
];
const signatures=config.map(([kitId,spellId,limits,values,color,motif])=>({kitId,spellId,stages:['cast'],limits,values,appearance:{color,motif,duration:spellId==='cataclysm'?520:420}}));
const seats=['s','e','n','w'],duelSeats=['w','b'];
const kindOk=t=>['p','n','b','r','q','k'].includes(t);
const idOk=s=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,199}$/.test(s);
const squareOk=(s,duel)=>typeof s==='string'&&(duel?/^[a-h][1-8]$/:/^[a-n](?:[1-9]|1[0-4])$/).test(s);
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const up=(old,now)=>integer(old)&&integer(now)&&now>old;
const distance=(a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(Number(a.slice(1))-Number(b.slice(1))));
const stateKeys=['petrified','stoneGuard','frozen','aegisGuard','aegisLock','aegisCap','razor','razorGuard','rift','triumph','darkVerse','idle'];
const observation={teams:[{seat:'seat',turn:'integer',blessing:'integer',verse:{enum:['light','dark']}}],units:[{id:'id',square:'square',seat:'seat',...Object.fromEntries(stateKeys.map(k=>[k,'integer'])),riftOwner:'seat',riftGroup:'id',blessingMark:'boolean'}]};
const form=(p,f)=>({kind:'form',id:p.id,square:p.square,form:f,change:'enter'});
const typed=(kind,p,value,source,change='grant')=>({kind,id:p.id,square:p.square,[kind]:value,source,change});
const hud=(seat,change='grant')=>({kind:'seat-guard',seat,guard:'minor',source:seat,change});
const envelope=(seat,spellId,effects)=>effects.length?[{seat,spellId,stage:'cast',effects}]:[];
const intentOK=intent=>intent?.kind==='spell'&&Object.keys(intent).length===4&&['kind','spellId','from','to'].every(k=>Object.hasOwn(intent,k))&&Object.hasOwn(spellKits,intent.spellId);
function duelMap(s){
 const obs=s?.observed?.b2;if(!Array.isArray(s?.pieces)||!Array.isArray(obs?.units)||!Array.isArray(obs?.teams)||obs.teams.length!==2||obs.units.length!==s.pieces.length||s.pieces.length>64)return null;
 const ids=new Map(),sq=new Set(),rows=new Map();
 for(const p of s.pieces){if(!idOk(p?.id)||!squareOk(p.square,true)||!kindOk(p.type)||!duelSeats.includes(p.color)||ids.has(p.id)||sq.has(p.square))return null;ids.set(p.id,p);sq.add(p.square);}
 for(const r of obs.units){const p=ids.get(r?.id);if(!p||rows.has(r.id)||p.square!==r.square||p.color!==r.seat||!stateKeys.every(k=>integer(r[k]))||typeof r.blessingMark!=='boolean'||r.riftOwner!==null&&!duelSeats.includes(r.riftOwner)||r.riftGroup!==null&&!idOk(r.riftGroup))return null;rows.set(r.id,{...r,type:p.type});}
 const teams=new Map();for(const t of obs.teams){if(!duelSeats.includes(t?.seat)||teams.has(t.seat)||!integer(t.turn)||!integer(t.blessing)||![null,'light','dark'].includes(t.verse))return null;teams.set(t.seat,t);}
 return {ids:rows,teams};
}
function deriveDuel({before,after,intent,actor:seat}){
 if(!intentOK(intent)||!duelSeats.includes(seat))return [];const {spellId,from,to}=intent;
 if(before.frames?.[seat]!==spellKits[spellId]||after.frames?.[seat]!==spellKits[spellId]||before.seat!==seat||!integer(before.ply)||after.ply!==before.ply+1||after.seq!==before.seq+1||after.entry?.type!=='spell'||after.entry.color!==seat||after.entry.id!==spellId||after.last?.spell!==spellId||after.last.from!==from||after.last.to!==to)return [];
 const a=duelMap(before),b=duelMap(after);if(!a||!b||!duelSeats.every(s=>b.teams.get(s).turn===a.teams.get(s).turn+Number(s===seat)))return [];
 const survivors=[...b.ids.values()].filter(p=>{const old=a.ids.get(p.id);return old?.square===p.square&&old.seat===p.seat&&old.type===p.type;});const at=s=>survivors.find(p=>p.square===s);
 const until=(p,key)=>{const t=a.teams.get(p.seat).turn;return ({aegisGuard:before.ply+4,aegisLock:before.ply+4,aegisCap:t+1,petrified:t+2,stoneGuard:t+2,razor:before.ply+4,razorGuard:before.ply+4,rift:before.ply+6,triumph:before.ply+2,frozen:t+(spellId==='petrify'?2:1)})[key];};
 const effects=[],add=(kind,p,v,key)=>{const prev=a.ids.get(p.id)[key];if(p[key]===until(p,key)&&up(prev,p[key]))effects.push(typed(kind,p,v,seat,prev?'renew':'grant'));};
 const shape=(p,v,key)=>{if(!a.ids.get(p.id)[key]&&p[key]===until(p,key))effects.push(form(p,v));};
 const own=p=>p&&p.seat===seat&&p.type!=='k',hostile=p=>p&&p.seat!==seat&&p.type!=='k';
 switch(spellId){
 case 'blessing':{const old=a.teams.get(seat).blessing,next=b.teams.get(seat).blessing;if(from==='global'&&to==='global'&&next===before.ply+2&&up(old,next)&&survivors.some(p=>own(p)&&p.blessingMark))effects.push(hud(seat,old?'renew':'grant'));break;}
 case 'aegis':{const p=at(from);if(from!==to||!own(p)||p.type==='q')return [];add('guard',p,'absolute','aegisGuard');add('status',p,'immobile','aegisLock');for(const q of survivors)if(hostile(q)&&distance(from,q.square)<=2)add('status',q,'rangeCap','aegisCap');break;}
 case 'petrify':{const p=at(to);if(from!==to||!hostile(p))return [];shape(p,'stone','petrified');add('guard',p,'absolute','stoneGuard');add('status',p,'immobile','frozen');break;}
 case 'razorwing':{const p=at(to);if(from!==to||!own(p)||p.type!=='q')return [];shape(p,'razorwing','razor');add('guard',p,'pawn','razorGuard');break;}
 case 'cataclysm':if(from!==to||!squareOk(to,true))return [];for(const p of survivors)if(p.type!=='k'&&distance(to,p.square)<=1&&p.riftOwner===seat&&p.riftGroup===seat+':'+before.ply)shape(p,'rift','rift');break;
 case 'finalverse':if(a.teams.get(seat).verse==='light'){if(!squareOk(from,true)||!squareOk(to,true))return [];for(const s of new Set([from,to])){const p=at(s);if(own(p)&&p.type!=='q')add('guard',p,'minor','triumph');}}else if(a.teams.get(seat).verse==='dark'&&from==='global'&&to==='global'){for(const p of survivors){const old=a.ids.get(p.id);if(hostile(p)&&(old.darkVerse>0||old.idle>=2))add('status',p,'immobile','frozen');}}break;
 }
 return envelope(seat,spellId,effects);
}
function fourMap(g){if(!g.board||Object.keys(g.board).length>196)return null;const out=new Map();for(const [square,p] of Object.entries(g.board)){if(!squareOk(square,false)||!idOk(p?.id)||!kindOk(p.type)||p.seat!==null&&!seats.includes(p.seat)||out.has(p.id))return null;out.set(p.id,{square,p});}return out;}
const actualFour=(a,b)=>a&&b&&a.square===b.square&&a.p.id===b.p.id&&a.p.seat===b.p.seat&&a.p.type===b.p.type&&a.p.token===b.p.token&&a.p.logical===b.p.logical;
function deriveFour({before,after,intent,actor:seat,events}){
 if(!intentOK(intent)||!seats.includes(seat)||before.turn!==seat||before.ready!==true||before.result||!Array.isArray(events)||events.some(e=>!e||typeof e!=='object'))return [];
 const {spellId,from,to}=intent;if(!squareOk(from,false)||!squareOk(to,false)||before.kits?.[seat]!==spellKits[spellId]||after.kits?.[seat]!==spellKits[spellId])return [];
 const casts=events.filter(e=>e.kind==='spell'),passes=events.filter(e=>e.kind==='pass');
 if(casts.length!==1||casts[0].seat!==seat||casts[0].spellId!==spellId||casts[0].from!==from||casts[0].to!==to||!integer(before.ply)||after.ply!==before.ply+1+passes.length||passes.some(e=>!seats.includes(e.seat))||!seats.every(s=>before.kits?.[s]===after.kits?.[s]&&integer(before.turns?.[s])&&after.turns?.[s]===before.turns[s]+Number(s===seat)+passes.filter(e=>e.seat===s).length))return [];
 const remaining=before.powerSlots?.[seat]?.[spellId]?.remaining;if(!integer(remaining)||remaining<1||after.powerSlots?.[seat]?.[spellId]?.remaining!==remaining-1)return [];
 const a=fourMap(before),b=fourMap(after);if(!a||!b)return [];
 // A repeated event of this caster and same identity is not a second proof.
 const causes=new Set();for(const e of events){if(e.kind==='effect'&&e.source===seat||['rift-enter','razorwing-active'].includes(e.kind)&&e.seat===seat){const cause=JSON.stringify([e.kind,e.effect??null,e.pieceId,e.seat,e.source??null]);if(causes.has(cause))return [];causes.add(cause);}}
 const survivors=[...b.values()].filter(p=>actualFour(a.get(p.p.id),p)&&seats.includes(p.p.seat)).map(({square,p})=>({...p,square})),at=s=>survivors.find(p=>p.square===s);
 const effects=[],own=p=>p?.seat===seat&&p.type!=='k',hostile=p=>p&&p.type!=='k'&&p.seat!==seat&&(before.mode!=='teams'||p.seat!==seats[(seats.indexOf(seat)+2)%4]);
 const row=(g,p,k,clock)=>{const rows=g.statusBook?.[p.id];if(rows==null)return null;if(!Array.isArray(rows))return undefined;const found=rows.filter(r=>r?.pieceId===p.id&&r.kind===k&&r.clock===clock&&r.source===seat);if(!found.length)return null;return found.length===1&&integer(found[0].until)?found[0]:undefined;};
 const proved=(p,k,clock,value)=>{
  if(!p)return null;const ev=events.filter(e=>e.kind==='effect'&&e.effect===k&&e.pieceId===p.id&&e.source===seat&&e.seat===p.seat&&(e.spellId===undefined||e.spellId===spellId));if(ev.length!==1)return null;
  const old=row(before,p,k,clock),now=row(after,p,k,clock),clockOwner=clock==='source-start'?seat:p.seat;
  const duration=({halfGuard:1,invulnerable:2,aegisLock:2,aegisCap:1,petrified:2,petrifyGuard:2,razorGuard:2,danteTriumph:1,immobile:spellId==='petrify'?2:1})[k];
  if(old===undefined||!now||now.until!==before.turns[clockOwner]+duration||now.until<after.turns[clockOwner]||JSON.stringify(now.value)!==JSON.stringify(value)||old&&(now.until<=old.until||JSON.stringify(old.value)!==JSON.stringify(value)))return null;return old?'renew':'grant';
 };
 const add=(kind,p,v,k,clock,value=true)=>{const change=proved(p,k,clock,value);if(change)effects.push(typed(kind,p,v,seat,change));};
 const special=(p,kind)=>events.filter(e=>e.kind===kind&&e.pieceId===p.id&&e.seat===seat&&(e.spellId===undefined||e.spellId===spellId)).length===1;
 switch(spellId){
 case 'blessing':if(from!==to||at(from)?.seat!==seat||at(from)?.type!=='k')return [];{const changes=survivors.filter(own).map(p=>proved(p,'halfGuard','source-start',['b','n','p'])).filter(Boolean);if(changes.length)effects.push(hud(seat,changes.every(c=>c==='renew')?'renew':'grant'));}break;
 case 'aegis':{const p=at(from);if(from!==to||!own(p)||p.type==='q')return [];add('guard',p,'absolute','invulnerable','source-start');add('status',p,'immobile','aegisLock','source-start');for(const q of survivors)if(hostile(q))add('status',q,'rangeCap','aegisCap','victim-end',1);break;}
 case 'petrify':{const p=at(to);if(from!==to||!hostile(p))return [];if(proved(p,'petrified','victim-end',true)==='grant')effects.push(form(p,'stone'));add('guard',p,'absolute','petrifyGuard','victim-end');add('status',p,'immobile','immobile','victim-end');break;}
 case 'razorwing':{const p=at(to);if(from!==to||!own(p)||p.type!=='q')return [];const mark=t=>Array.isArray(t.titaniaState?.razors)?t.titaniaState.razors.filter(r=>r?.owner===seat&&r.pieceId===p.id):[];const old=mark(before),next=mark(after);if(!old.length&&next.length===1&&integer(next[0].expiresAt)&&next[0].expiresAt===before.turns[seat]+2&&next[0].expiresAt>after.turns[seat]&&special(p,'razorwing-active'))effects.push(form(p,'razorwing'));add('guard',p,'pawn','razorGuard','source-start');break;}
 case 'cataclysm':if(from!==to)return [];for(const p of survivors){const r=after.rifts?.[p.id];if(p.type!=='k'&&distance(to,p.square)<=1&&!before.rifts?.[p.id]&&r?.clock===seat&&r.group===seat+':'+before.ply&&integer(r.until)&&r.until===before.turns[seat]+3&&r.until>after.turns[seat]&&special(p,'rift-enter'))effects.push(form(p,'rift'));}break;
 case 'finalverse':if(before.danteState?.[seat]?.lastVerse==='light'){for(const s of new Set([from,to])){const p=at(s);if(own(p)&&p.type!=='q')add('guard',p,'minor','danteTriumph','source-start',['b','n','p']);}}else if(before.danteState?.[seat]?.lastVerse==='dark'&&from===to&&at(from)?.type==='k'&&at(from)?.seat===seat){for(const p of survivors)if(hostile(p)&&(row(before,p,'darkVerse','victim-end')||(before.stillTurns?.[p.id]??0)>=2))add('status',p,'immobile','immobile','victim-end');}break;
 }
 return envelope(seat,spellId,effects);
}
export const SLICE={id:'b2',kitIds:Object.values(spellKits),signatures,observation,observeDuel:()=>null,deriveDuel,deriveFour};
