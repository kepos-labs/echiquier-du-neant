import {deriveDuelTornado} from './tornado-motion.mjs?v=26.0';
const roster={crush:'mag',discharge:'volt',blade:'excalibur',inferno:'ember',tornado:'zephyr'};
const square=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);
const identity=(s,id)=>s.pieces.find(p=>p.id===id);
const at=(s,square)=>s.pieces.find(p=>p.square===square);
const buried=(s,id)=>s.grave.find(p=>p.id===id);
const same=(a,b)=>a&&b&&a.id===b.id&&a.color===b.color&&a.type===b.type;
const gone=(s,id)=>!identity(s,id)&&!s.offboard.includes(id);
export function snapshotDuelUltimate(g){
 const pieces=Object.entries(g.ids).flatMap(([square,id])=>{const p=g.chess.get(square);return p?[{square,id,color:p.color,type:p.type}]:[];});
 const grave=['w','b'].flatMap(c=>g.grave[c].map(p=>({id:p.id,color:p.color,type:p.type})));
 const entry=g.log.at(-1),last=g.last;
 return {seq:g.log.length,ply:g.ply,seat:g.chess.turn(),ep:g.chess.fen({forceEnpassantSquare:true}).split(' ')[3],frames:{w:g.frames.w,b:g.frames.b},pieces,grave,offboard:Object.keys(g.offboard||{}),flames:{w:g.flames.w,b:g.flames.b},last:last?{from:last.from,to:last.to,spell:last.spell}:null,entry:entry?{type:entry.type,color:entry.color,id:entry.id,...(entry.bonus===true?{bonus:true}:{})}:null};
}
const real=p=>p&&typeof p.id==='string'&&p.id.length>0&&['w','b'].includes(p.color)&&['p','n','b','r','q','k'].includes(p.type);
function valid(s){return s&&Array.isArray(s.pieces)&&s.pieces.every(p=>real(p)&&square(p.square))&&Array.isArray(s.grave)&&s.grave.every(real)&&Array.isArray(s.offboard)&&s.offboard.every(x=>typeof x==='string')&&new Set(s.pieces.map(p=>p.id)).size===s.pieces.length&&new Set(s.pieces.map(p=>p.square)).size===s.pieces.length;}
export function deriveDuelUltimate(before,after,{committed,intent}={}){
 const sp=intent?.spellId,seat=before?.seat;
 if(committed!==true||intent?.kind!=='spell'||Object.keys(intent).some(k=>!['kind','spellId','from','to'].includes(k))||!Object.hasOwn(roster,sp)||!valid(before)||!valid(after)||!['w','b'].includes(seat)||before.frames?.[seat]!==roster[sp]||after.frames?.[seat]!==roster[sp]||after.seq!==before.seq+1||after.ply!==before.ply+1||after.entry?.type!=='spell'||after.entry.color!==seat||after.entry.id!==sp||after.last?.spell!==sp||after.last.from!==intent.from||!square(intent.to))return null;
 const effects=[],from=intent.from,to=intent.to,a=at(before,from),b=at(before,to),push=(p,q)=>{if(same(p,q)&&p.square!==q.square)effects.push({kind:'transfer',id:p.id,from:p.square,to:q.square});};
 if(sp==='tornado'){const e=deriveDuelTornado(before,after,{committed,intent});if(e)effects.push({kind:'tornado',direction:e.direction,transfers:e.transfers});}
 else if(sp==='crush'){
  if(!a||!b||a.color===seat||b.color===seat||a.id===b.id||after.last.to!==to)return null;
  const aFinal=identity(after,a.id),bFinal=identity(after,b.id);
  if(aFinal?.square===to)push(a,aFinal);if(bFinal?.square===from)push(b,bFinal);
 }else if(sp==='discharge'){
  if(!a||a.color!==seat||!square(from)||!square(after.last.to))return null;const dx=Math.abs(from.charCodeAt(0)-to.charCodeAt(0)),dy=Math.abs(Number(from[1])-Number(to[1]));if(dx+dy!==2||dx&&dy)return null;
  const q=identity(after,a.id);if(q?.square===after.last.to)push(a,q);
 }else if(sp==='blade'){
  if(!a||a.color!==seat||!b||b.color===seat||after.last.to!==to||!same(a,at(after,from))||buried(before,b.id)||!gone(after,b.id)||!same(b,buried(after,b.id)))return null;
  effects.push({kind:'remote-capture',id:b.id,from,to});
 }else if(sp==='inferno'){
  if(typeof from!=='string'||!from.startsWith('grave:')||after.last.to!==to||b)return null;
  const id=from.slice(6),old=buried(before,id),returned=at(after,to);
  if(!old||old.color!==seat||!gone(before,id)||buried(after,id))return null;
  if(same(old,returned)&&!after.offboard.includes(id))effects.push({kind:'revive',id,graveId:id,to});
  const oldFlames=before.flames?.[seat],newFlames=after.flames?.[seat];if(Number.isInteger(oldFlames)&&Number.isInteger(newFlames)&&oldFlames-newFlames===({p:1,n:2,b:3,r:4,q:5})[old.type]&&newFlames>=0)effects.push({kind:'resource',name:'flames',before:oldFlames,after:newFlames});
 }
 return effects.length?{seat,spellId:sp,effects}:null;
}
// The authenticated private room already carries a public commit delta. Do not
// infer a spell from log history or trust arbitrary effect data from the wire.
const dtoRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const dtoId=x=>typeof x==='string'&&x.length>0&&x.length<=200;
const dtoNatural=x=>Number.isSafeInteger(x)&&x>=0;
const dtoPiece=p=>dtoRecord(p)&&dtoId(p.id)&&['w','b'].includes(p.color)&&['p','n','b','r','q','k'].includes(p.type);
const dtoBoardPiece=p=>dtoPiece(p)&&square(p.square);
const dtoUnique=(a,key)=>new Set(a.map(x=>x[key])).size===a.length;
function dtoFlames(player){const rows=Array.isArray(player?.resources)?player.resources.filter(x=>dtoRecord(x)&&x.kind==='pill'&&x.label==='Flammes'):null;return rows?.length===1&&dtoNatural(rows[0].value)?rows[0].value:null;}
function privateDuelSnapshot(v){const g=v?.game;if(!dtoRecord(g)||g.seq!==v.seq||g.toMove!==v.turn||!dtoNatural(g.seq)||g.seq>800||!dtoNatural(g.ply)||!['w','b'].includes(g.toMove)||!Array.isArray(g.board)||g.board.length>64||!g.board.every(dtoBoardPiece)||!dtoUnique(g.board,'id')||!dtoUnique(g.board,'square')||!Array.isArray(g.offboard)||g.offboard.length>64||!g.offboard.every(x=>dtoRecord(x)&&dtoId(x.id))||!dtoUnique(g.offboard,'id')||!Array.isArray(g.log)||g.log.length!==g.seq||!dtoRecord(g.players))return null;
 const grave=[];for(const c of ['w','b']){const p=g.players[c];if(!dtoRecord(p)||typeof p.frame!=='string'||!Array.isArray(p.resources)||p.resources.length>64||!p.resources.every(dtoRecord)||!Array.isArray(p.grave)||p.grave.length>128||!p.grave.every(x=>dtoPiece(x)&&x.color===c))return null;grave.push(...p.grave);}
 if(!dtoUnique([...g.board,...g.offboard,...grave],'id'))return null;
 const last=g.log.at(-1),m=g.last;if(last&&(!dtoRecord(last)||last.seq!==g.seq||!['w','b'].includes(last.seat)||!['move','spell'].includes(last.kind)))return null;
 return {seq:g.seq,ply:g.ply,seat:g.toMove,ep:typeof g.fen==='string'?g.fen.split(' ')[3]:null,frames:{w:g.players.w.frame,b:g.players.b.frame},pieces:g.board.map(({id,square,color,type})=>({id,square,color,type})),grave:grave.map(({id,color,type})=>({id,color,type})),offboard:g.offboard.map(x=>x.id),flames:{w:dtoFlames(g.players.w),b:dtoFlames(g.players.b)},last:m&&{from:m.from,to:m.to,spell:m.spellId},entry:last&&{type:last.kind,color:last.seat,id:last.spellId}};
}
export function derivePrivateDuelUltimate(before,next){
 // Session identity is guarded separately by the private client cursor. Refuse
 // wrong room/round, stale or noncontiguous snapshots even when called directly.
 if(!before||!next||before.status!=='playing'||!['playing','finished'].includes(next.status)||typeof before.roomCode!=='string'||before.roomCode!==next.roomCode||before.round!==next.round||before.localSeat!==next.localSeat||!dtoNatural(before.round)||!dtoNatural(before.roomVersion)||!dtoNatural(next.roomVersion)||next.roomVersion<=before.roomVersion||!dtoNatural(before.seq)||next.seq!==before.seq+1)return null;
 const a=privateDuelSnapshot(before),b=privateDuelSnapshot(next),e=next.lastEvent;if(!a||!b||!dtoRecord(e)||e.seq!==next.seq||e.seat!==a.seat||!dtoRecord(e.intent)||Object.keys(e.intent).some(k=>!['kind','spellId','from','to'].includes(k))||e.intent.kind!=='spell'||typeof e.intent.from!=='string'||e.intent.from.length>256||!square(e.intent.to)||!dtoRecord(e.visible)||e.visible.seq!==e.seq||e.visible.seat!==e.seat||e.visible.kind!=='spell'||e.visible.spellId!==e.intent.spellId||e.visible.bonus!==false||!Array.isArray(e.captures)||e.captures.length!==0||!dtoRecord(e.changes))return null;
 const log=next.game.log.at(-1);if(log.seat!==e.seat||log.kind!==e.intent.kind||log.spellId!==e.intent.spellId||log.bonus!==false||log.ply!==e.visible.ply)return null;
 const changes=e.changes.pieces,players=e.changes.players;if(!Array.isArray(changes)||changes.length>128||!changes.every(x=>dtoRecord(x)&&(x.before===null||dtoBoardPiece(x.before))&&(x.after===null||dtoBoardPiece(x.after))&&(x.before||x.after)&&(!x.before||!x.after||x.before.id===x.after.id))||!Array.isArray(players)||players.length>2||!players.every(x=>dtoRecord(x)&&dtoRecord(x.before)&&dtoRecord(x.after)&&['w','b'].includes(x.before.seat)&&x.before.seat===x.after.seat)||new Set(changes.map(x=>(x.before??x.after).id)).size!==changes.length||new Set(players.map(x=>x.before.seat)).size!==players.length)return null;
 const event=deriveDuelUltimate(a,b,{committed:true,intent:e.intent});if(!event)return null;
 const change=(id,from,to)=>{const d=changes.find(x=>(x.before??x.after).id===id),old=identity(a,id),now=identity(b,id);return !!d&&(from===null?d.before===null:old?.square===from&&same(old,d.before)&&d.before.square===from)&&(to===null?d.after===null:now?.square===to&&same(now,d.after)&&d.after.square===to);};
 const player=c=>players.find(x=>x.before.seat===c),graveHas=(p,id,expected)=>Array.isArray(p?.grave)&&p.grave.length<=128&&p.grave.some(x=>same(x,expected)&&x.id===id);
 for(const row of event.effects){if(row.kind==='transfer'&&!change(row.id,row.from,row.to))return null;
  if(row.kind==='remote-capture'){const victim=identity(a,row.id),p=player(victim?.color);if(!victim||!change(row.id,row.to,null)||!p||graveHas(p.before,row.id,victim)||!graveHas(p.after,row.id,victim))return null;}
  if(row.kind==='revive'){const old=buried(a,row.graveId),p=player(event.seat);if(!old||!change(row.id,null,row.to)||!p||!graveHas(p.before,row.graveId,old)||graveHas(p.after,row.graveId,old))return null;}
  if(row.kind==='resource'){const p=player(event.seat);if(!p||dtoFlames(p.before)!==row.before||dtoFlames(p.after)!==row.after)return null;}
  if(row.kind==='tornado'&&!row.transfers.every(t=>change(t.id,t.from,t.to)))return null;
 }
 return event;
}
