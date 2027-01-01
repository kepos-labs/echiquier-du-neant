// Presentation only. Proof is the successful commit, never a possible move.
const directionOf=intent=>intent?.kind==='spell'&&intent.spellId==='tornado'&&/^mode:(left|right)$/.test(intent.from)?intent.from.slice(5):null;
const same=(a,b)=>a&&b&&a.id===b.id&&a.type===b.type&&(a.color??a.seat)===(b.color??b.seat);
export function deriveDuelTornado(before,after,{committed,intent}={}){
 const direction=directionOf(intent);
 if(!direction||committed!==true||!before||!after||before.frames?.[before.seat]!=='zephyr'||after.seq!==before.seq+1||after.ply!==before.ply+1||after.entry?.type!=='spell'||after.entry.id!=='tornado'||after.entry.color!==before.seat||after.last?.spell!=='tornado'||after.last.from!==intent.from||!(/^[a-h][1-8]$/).test(intent.to))return null;
 // last.to is the actual first landing, not necessarily the clicked row selector.
 const rank=intent.to.slice(1),next=new Map(after.pieces.map(p=>[p.id,p])),transfers=[];
 for(const p of before.pieces){const q=next.get(p.id);if(same(p,q)&&p.square!==q.square&&p.square.slice(1)===rank&&q.square.slice(1)===rank)transfers.push({id:p.id,from:p.square,to:q.square});}
 return transfers.length?{kind:'zephyr-tornado',seat:before.seat,direction,transfers}:null;
}
export function deriveFourTornado(before,result,intent){
 const direction=directionOf(intent),after=result?.state,events=Array.isArray(result?.events)?result.events.filter(e=>e.kind==='zephyr-tornado'):[];
 if(!direction||result?.ok!==true||!before||!after||after.ply<=before.ply||events?.length!==1)return null;
 const event=events[0];if(event.seat!==before.turn||event.direction!==direction||!Array.isArray(event.transfers)||!event.transfers.length)return null;
 const ids=new Set(),origins=new Set(),destinations=new Set(),finalIds=new Set(Object.values(after.board).map(p=>p.id)),transfers=[];
 for(const {id,from,to} of event.transfers){const a=before.board[from],b=after.board[to];if(!id||ids.has(id)||origins.has(from)||destinations.has(to)||from===to||!a||a.id!==id)return null;ids.add(id);origins.add(from);destinations.add(to);
  // Boundary effects can destroy a transferred unit (Photon): no phantom arrival.
  if(!finalIds.has(id))continue;if(!same(a,b))return null;transfers.push({id,from,to});}
 return transfers.length?{kind:event.kind,seat:event.seat,direction,transfers}:null;
}
export const TORNADO_DURATION=760;
function flight(dx,dy,side,cell){const h=Math.min(34,Math.max(8,cell*.55)),r=Math.min(16,cell*.25)*side;const pose=(x,y,a,z)=>`translate3d(${x}px,${y}px,0) rotate(${a}deg) scale(${z})`;return [
 {offset:0,transform:pose(dx,dy,0,1)},
 {offset:.2,transform:pose(dx+r*.4,dy-h,side*12,1.08)},
 {offset:.49,transform:pose(dx*.56-r,dy*.56-h*1.35,-side*16,1.14)},
 {offset:.78,transform:pose(dx*.12+r*.4,dy*.12-h*.8,side*8,1.08)},
 {offset:.93,transform:pose(0,-h*.15,-side*3,1.02)},
 {offset:1,transform:pose(0,0,0,1)}];}
// Animate existing rendered destination units, not copies. The committed DOM
// always remains the final board; canceling removes the visual transform.
export function createTornadoMotion(board,{getSquare,getPiece,reduced=()=>false}){
 let active=null;const win=board.ownerDocument.defaultView,media=win.matchMedia?.('(prefers-reduced-motion: reduce)');
 function cancel(){const current=active;if(!current)return;active=null;current.observer?.disconnect();win.removeEventListener('resize',cancel);win.removeEventListener('pagehide',cancel);board.ownerDocument.removeEventListener('scroll',onScroll,true);media?.removeEventListener('change',onPreference);for(const {animation,cell,piece} of current.moves){animation?.cancel();cell.classList.remove('tornado-lift');delete piece.dataset.tornadoId;}delete board.dataset.tornadoActive;}
 function onPreference(e){if(e.matches)cancel();}
 function onScroll(){if(!active?.rect)return;const r=board.getBoundingClientRect();if(Math.abs(r.left-active.rect.left)>.5||Math.abs(r.top-active.rect.top)>.5)cancel();}
 function play(event){cancel();if(!event?.transfers?.length||reduced()||media?.matches||!board.isConnected)return false;
  const moves=[];for(const t of event.transfers){const a=getSquare(t.from),b=getSquare(t.to),piece=b&&getPiece(b),cell=b?.parentElement;if(!a||!b||!piece||!cell||typeof piece.animate!=='function')return false;const ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();if(!ar.width||!br.width)return false;moves.push({piece,cell,t,dx:ar.left-br.left,dy:ar.top-br.top,size:Math.min(br.width,br.height)});}
  const current={moves};active=current;board.dataset.tornadoActive=String(moves.length);const side=event.direction==='left'?-1:1;
  try{for(const m of moves){m.cell.classList.add('tornado-lift');m.piece.dataset.tornadoId=m.t.id;m.animation=m.piece.animate(flight(m.dx,m.dy,side,m.size),{duration:TORNADO_DURATION,easing:'cubic-bezier(.27,.12,.33,1)',fill:'none'});}const timeline=board.ownerDocument.timeline?.currentTime;if(timeline!=null)for(const m of moves)m.animation.startTime=timeline;}catch{cancel();return false;}
  const rect=board.getBoundingClientRect();current.rect=rect;if(win.ResizeObserver){current.observer=new win.ResizeObserver(()=>{const now=board.getBoundingClientRect();if(Math.abs(now.width-rect.width)>.5||Math.abs(now.height-rect.height)>.5)cancel();});current.observer.observe(board);}
  win.addEventListener('resize',cancel);win.addEventListener('pagehide',cancel);board.ownerDocument.addEventListener('scroll',onScroll,{capture:true,passive:true});media?.addEventListener('change',onPreference);
  Promise.allSettled(moves.map(m=>m.animation.finished)).then(()=>{if(active===current)cancel();});return true;
 }
 return {play,cancel};
}
