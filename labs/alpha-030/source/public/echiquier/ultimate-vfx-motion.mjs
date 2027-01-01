// Presentation only; consume already proven envelopes. No rule logic here.
const colors={crush:'#7bd5d8',discharge:'#efd28f',blade:'#ebd2a3',inferno:'#ffab68'};
const duration={crush:480,discharge:450,blade:420,inferno:620};
export function createUltimateMotion(board,{getSquare,getPiece,getResource=()=>null,reduced=()=>false}){
 const doc=board.ownerDocument,win=doc.defaultView,media=win.matchMedia?.('(prefers-reduced-motion: reduce)');let active=null;
 function cancel(){const c=active;if(!c)return;active=null;c.observer?.disconnect();for(const k of ['resize','pagehide','orientationchange'])win.removeEventListener(k,cancel);media?.removeEventListener('change',onPreference);doc.removeEventListener?.('visibilitychange',onVisibility);doc.removeEventListener?.('scroll',onScroll,true);for(const a of c.animations)a.cancel();for(const {piece,cell} of c.moves){delete piece.dataset.ultimateVfxId;cell.classList.remove('ultimate-vfx-lift');}for(const e of c.nodes)e.remove();delete board.dataset.ultimateVfxActive;delete board.dataset.ultimateVfxSpell;}
 const onPreference=e=>{if(e.matches)cancel();},onVisibility=()=>{if(doc.hidden)cancel();},onScroll=()=>{if(!active?.rect)return;const now=board.getBoundingClientRect();if(Math.abs(now.left-active.rect.left)>.5||Math.abs(now.top-active.rect.top)>.5)cancel();};
 function play(event){cancel();if(!event||!Object.hasOwn(colors,event.spellId)||reduced()||media?.matches||doc.hidden||!board.isConnected)return false;const ms=duration[event.spellId],color=colors[event.spellId],moves=[],marks=[],resources=[],ownedIds=new Set(),ownedPieces=new Set();
  for(const e of event.effects){const b=e.to&&getSquare(e.to),a=e.from&&getSquare(e.from);
   if(e.kind==='transfer'||e.kind==='revive'){const piece=b&&getPiece(b),cell=b?.parentElement;if(!piece||!cell||(e.kind==='transfer'&&!a)||ownedIds.has(e.id)||ownedPieces.has(piece)||typeof piece.animate!=='function')return false;
    const br=b.getBoundingClientRect(),ar=a?.getBoundingClientRect()??br;if(!br.width||!ar.width)return false;ownedIds.add(e.id);ownedPieces.add(piece);moves.push({piece,cell,id:e.id,kind:e.kind,dx:ar.left-br.left,dy:ar.top-br.top,size:br.width});marks.push({cell,kind:e.kind});
   }else if(e.kind==='remote-capture'){if(!a||!b||!b.parentElement)return false;marks.push({cell:b.parentElement,kind:'strike',a,b});}
   else if(e.kind==='resource'){const e2=getResource(event.seat,e.name);if(e2&&typeof e2.animate==='function')resources.push(e2);}
  }
  if(!moves.length&&!marks.length&&!resources.length)return false;const c={moves,nodes:[],animations:[]};active=c;board.dataset.ultimateVfxActive=String(moves.length||marks.length||resources.length);board.dataset.ultimateVfxSpell=event.spellId;
  const animate=(e,frames,opts={})=>{const a=e.animate(frames,{duration:ms,easing:'cubic-bezier(.25,.65,.3,1)',fill:'none',...opts});c.animations.push(a);};
  function overlay(parent,cls){const node=doc.createElement('span');node.classList.add('ultimate-vfx-decoration',cls);node.setAttribute('aria-hidden','true');node.style.color=color;parent.append(node);c.nodes.push(node);return node;}
  try{
   for(const m of moves){m.cell.classList.add('ultimate-vfx-lift');m.piece.dataset.ultimateVfxId=m.id;
    if(m.kind==='revive'){animate(m.piece,[{transform:'translateY(12px) scale(.7)',opacity:0},{offset:.55,transform:'translateY(-9px) scale(1.05)',opacity:.85},{transform:'translateY(0) scale(1)',opacity:1}]);continue;}
    const {dx,dy,size}=m,offset=event.spellId==='crush'?Math.min(14,size*.18):Math.min(7,size*.08),sign=dx<0?-1:1;
    animate(m.piece,[{transform:`translate(${dx}px,${dy}px)`,opacity:1},{offset:.48,transform:`translate(${dx*.48}px,${dy*.48-sign*offset}px) scale(1.07)`,opacity:.82},{transform:'translate(0,0) scale(1)',opacity:1}]);
   }
   for(const m of marks){const o=overlay(m.cell,m.kind==='strike'?'ultimate-vfx-impact':event.spellId==='inferno'?'ultimate-vfx-ember':event.spellId==='crush'?'ultimate-vfx-magnetic':'ultimate-vfx-electric');animate(o,[{opacity:0,transform:'scale(.55)'},{offset:.24,opacity:.9,transform:'scale(.82)'},{offset:.7,opacity:.6,transform:'scale(1.05)'},{opacity:0,transform:'scale(1.3)'}]);
    if(m.kind==='strike'){const ar=m.a.getBoundingClientRect(),br=m.b.getBoundingClientRect(),rr=board.getBoundingClientRect(),x=ar.left+ar.width/2-rr.left,y=ar.top+ar.height/2-rr.top,dx=br.left+br.width/2-(ar.left+ar.width/2),dy=br.top+br.height/2-(ar.top+ar.height/2),beam=overlay(board,'ultimate-vfx-beam');beam.style.left=x+'px';beam.style.top=y+'px';beam.style.width=Math.hypot(dx,dy)+'px';const angle=Math.atan2(dy,dx)+'rad';animate(beam,[{opacity:0,transform:`rotate(${angle}) scaleX(.05)`},{offset:.24,opacity:1,transform:`rotate(${angle}) scaleX(1)`},{opacity:0,transform:`rotate(${angle}) scaleX(1)`}]);}
   }
   for(const r of resources)animate(r,[{opacity:1},{offset:.35,opacity:.58},{opacity:1}],{duration:280});
   const time=doc.timeline?.currentTime;if(time!=null)for(const a of c.animations)a.startTime=time;
  }catch{cancel();return false;}
  if(!c.animations.length){cancel();return false;}
  const rect=board.getBoundingClientRect();c.rect=rect;if(win.ResizeObserver){c.observer=new win.ResizeObserver(()=>{const r=board.getBoundingClientRect();if(Math.abs(r.width-rect.width)>.5||Math.abs(r.height-rect.height)>.5)cancel();});c.observer.observe(board);}
  for(const k of ['resize','pagehide','orientationchange'])win.addEventListener(k,cancel);media?.addEventListener('change',onPreference);doc.addEventListener?.('visibilitychange',onVisibility);doc.addEventListener?.('scroll',onScroll,{capture:true,passive:true});
  Promise.allSettled(c.animations.map(a=>a.finished)).then(()=>{if(active===c)cancel();});return true;
 }
 return {play,cancel};
}
