// Historical read model. Only explicit public projection fields may cross this boundary.
// Journal rows already contain projectPublic() deltas; no replay, legal-intent recomputation or RNG.
const pick=(obj,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(obj,k)).map(k=>[k,obj[k]]));
const status=f=>pick(f,['kind','icon','label','turns','count','rule']);
const piece=p=>({...pick(p,['square','id','type','color','logicalKind','geometry','riftGroup','demonName']),statuses:(p.statuses||[]).map(status)});
const terrain=t=>pick(t,['square','terrainKind','mode','group','kind','icon','label','rule','owner','turns','exit']);
const offboard=e=>pick(e,['id','type','color','logicalKind','demonName','owner','container','origin','turnsLeft']);
const grave=p=>pick(p,['id','type','color','special','demonName']);

function moveCaptures(entry){
 if(entry.intent.kind!=='move')return [];
 const result=[],pieces=entry.changes?.pieces||[],{from,to}=entry.intent;
 // En passant removes the pawn in the destination file on the origin rank,
 // not on the arrival square. The recorded source must actually have moved;
 // an adjacent sacrifice or blocked capture must never become an EP capture.
 const mover=pieces.find(d=>d.before?.square===from&&d.before.color===entry.seat&&d.before.type==='p'&&d.after?.id===d.before.id&&d.after.square!==from);
 const fileDelta=Math.abs(to.charCodeAt(0)-from.charCodeAt(0)),rankDelta=Number(to[1])-Number(from[1]);
 const ep=mover&&(fileDelta===1||fileDelta===7)&&rankDelta===(entry.seat==='w'?1:-1)&&!pieces.some(d=>d.before?.square===to)?to[0]+from[1]:null;
 for(const d of entry.changes?.players||[]){
  if(d.after?.seat===entry.seat)continue;
  const before=new Set((d.before?.grave||[]).map(p=>p.id));
  for(const p of d.after?.grave||[])if(!before.has(p.id)&&pieces.some(x=>x.before?.id===p.id&&!x.after&&(x.before.square===to||x.before.type==='p'&&x.before.square===ep)))result.push(pick(p,['type','special','color']));
 }
 return result;
}
export function journalSummary(entry){
 const intent=pick(entry.intent,['kind','spellId','from','to','promotion']);
 const visible=pick(entry.visible||{},['bonus','dice','decree']);
 const changes={};
 if(intent.from.startsWith('grave:')){
  const before=entry.changes?.players?.find(d=>d.before?.seat===entry.seat)?.before;
  if(before)changes.players=[{before:{seat:entry.seat,grave:(before.grave||[]).map(grave)}}];
 }else if(intent.from.startsWith('belly:')){
  changes.offboard=(entry.changes?.offboard||[]).filter(d=>d.before?.container==='belly'&&intent.from.startsWith('belly:'+encodeURIComponent(d.before.id)+':')).map(d=>({before:offboard(d.before)}));
 }
 return {seq:entry.seq,seat:entry.seat,intent,visible,changes,captures:moveCaptures(entry)};
}
// Only movements of the same public piece identity from one board square to another.
// A capture, summon, storage or status change alone is not a movement.
export function historicalMoves(entry){
 return (entry.changes?.pieces||[]).flatMap(({before,after})=>before&&after&&before.id===after.id&&before.square!==after.square?
  [{from:before.square,to:after.square,...pick(before,['type','color','logicalKind'])}]:[]);
}
const key={board:p=>p.id,terrain:t=>t.square+':'+t.kind+':'+t.label,offboard:e=>e.id};
const publicRow={board:piece,terrain,offboard};
export function historicalBoard(game,entries){
 // entries MUST be reverse chronological and strictly later than requested sequence.
 const maps=Object.fromEntries(Object.keys(key).map(k=>[k,new Map(game[k].map(p=>[key[k](p),publicRow[k](p)]))]));
 for(const entry of entries){
  for(const [field,delta] of [['board','pieces'],['terrain','terrain'],['offboard','offboard']]){
   const map=maps[field],getKey=key[field];
   for(const change of entry.changes[delta]){
    if(change.after)map.delete(getKey(change.after));
    if(change.before)map.set(getKey(change.before),publicRow[field](change.before));
   }
  }
 }
 const board=[...maps.board.values()].sort((a,b)=>Number(b.square[1])-Number(a.square[1])||a.square[0].localeCompare(b.square[0]));
 const tiles=[...maps.terrain.values()].sort((a,b)=>a.square.localeCompare(b.square)||Number(a.terrainKind==='corrosion')-Number(b.terrainKind==='corrosion'));
 // Stable identity order for the historical read-only off-board set.
 return {board,terrain:tiles,offboard:[...maps.offboard.values()].sort((a,b)=>a.id.localeCompare(b.id))};
}
