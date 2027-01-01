// B0 family renderer: visual-only grouped marks for proven state/zone effects.
// A's transfer/tornado controllers remain unchanged. Mixed C movement
// uses proven endpoints; no synthetic intermediate trajectory.
const signs={absorption:'◉',specialist:'✶',givre:'❄',solarPending:'☀',immobilityImmune:'◈',crystallized:'◇',immobile:'⊓',noCapture:'⊘',silence:'◫',rangeCap:'⇥',rangeReduction:'⇤',retreatLock:'↥',moveBoost:'»',forceImmune:'⌖',minor:'◇',pawn:'◈',absolute:'⬡',absorb:'◉',typed:'◇',rift:'◌',stone:'▧',razorwing:'⋈'};
const signatureShapes={ice:['double','12%'],radialRange:['dashed','50%'],pressure:['double','50%'],antlers:['solid','46% 46% 8% 8%'],soundLock:['dotted','18%'],confusion:['dashed','35% 12%'],claws:['double','8% 35%'],speed:['dashed','12% 50%'],trinityGuard:['double','50% 50% 15% 15%'],aegis:['solid','8% 8% 50% 50%'],stone:['solid','3%'],razorwing:['dotted','50% 8%'],rift:['dashed','50%'],verse:['double','16% 50%'],infested:['dotted','8%'],chains:['double','8%'],cavalry:['double','12% 48%'],prismSwap:['double','45% 4%'],fatalTeleport:['dotted','2% 48%'],hysteria:['solid','46% 12%'],danse:['dashed','50%'],sandstorm:['dotted','42% 16%'],effigy:['solid','18% 55%'],riptide:['double','48% 12%'],silky:['dotted','28% 4%'],serene:['solid','16% 46%'],laststand:['double','4% 24%'],bastille:['dashed','5%'],miasma:['dotted','36% 12%'],equinox:['double','50% 12%'],artemis:['solid','8% 50%'],staff:['double','2% 25%'],neutralize:['dashed','12%'],hunt:['solid','12% 45%'],fusion:['double','3%'],ophanim:['dotted','45%'],glass:['solid','2% 24%'],flood:['dashed','24% 40%'],rotorArc:['double','50%'],crystalBloom:['solid','8% 45%'],cruciblePulse:['double','3% 35%'],sporePulse:['dotted','35%'],pact:['double','50% 12%'],halo:['double','50%'],peace:['dashed','12% 45%'],solar:['solid','6% 45%'],anchor:['double','12%'],curse:['dotted','45% 12%'],amp:['double','8% 50%'],oversphere:['solid','50%'],balloons:['dotted','50%'],belly:['double','50% 20%'],shadows:['dashed','12% 35%'],shadow:['dotted','12% 50%'],clash:['double','45% 4%'],dice:['dotted','10%'],probe:['solid','12% 45%'],hakchum:['double','8% 48%'],molecular:['double','50%'],solo:['solid','8% 40%'],sulfur:['double','12%'],vast:['dashed','50%']};
const supported=new Set(['status','seat-status','guard','seat-guard','form','terrain','transfer','destroy','remote-capture','absorbed','link','anchor','store','return','summon','revive','resource','cooldown','roll']);
const seatLabel={rangeCap:'PORTEE',silence:'SILENCE',moveBoost:'VITESSE',minor:'GARDE',solarPending:'COLONNE ARMEE'};
const glyph={amp:'∿',fire:'♨',web:'⌗',bastille:'▧',flood:'≈',glass:'◇',wall:'▤',stone:'▧',pillar:'▮',anvil:'⊥',infested:'✧',cage:'⛓'};
const cSigns={store:'○',return:'◇',summon:'✶',revive:'✶',transfer:'◇',destroy:'✕','remote-capture':'✷',absorbed:'◆',link:'∞',anchor:'◎'};
const baseSymbol=r=>cSigns[r.kind]??(r.kind==='seat-status'||r.kind==='seat-guard'?(seatLabel[r.status??r.guard]??signs[r.status??r.guard]??'✦'):r.kind==='terrain'?(r.change==='remove'?'×':glyph[r.terrain]??'◇'):signs[r.status??r.guard??r.form]??'✦');
const isHud=e=>e.kind.startsWith('seat-')||['resource','cooldown','roll'].includes(e.kind);
const labels={flames:'FLAMMES',charge:'CHARGE',stars:'ETOILES',ice:'GLACE',sulfur:'SOUFRE',restraint:'RETENUE',shards:'ECLATS',fervor:'FERVEUR',cadence:'CADENCE',lizzie:'LIZZIE',ophidianCharges:'CHARGES OPHIDIENNES',siriusStars:'ETOILES SIRIUS',orionStars:'ETOILES ORION'};
const hudSymbol=e=>e.kind==='resource'?(labels[e.name]??e.name.toUpperCase())+' '+(e.after>e.before?'+':'−')+Math.abs(e.after-e.before)+' ('+e.before+'→'+e.after+')':e.kind==='cooldown'?'DISPO '+e.slot.toUpperCase()+' T'+e.before+'→'+e.after:e.kind==='roll'?'DES '+e.dice.join('·')+(e.decree?' / '+e.decree.toUpperCase():''):null;
const symbol=r=>hudSymbol(r)??(r.role==='departure'?'◌':r.change==='purge'||r.change==='break'||r.change==='leave'?baseSymbol(r)+'×':r.change==='renew'?baseSymbol(r)+'↺':baseSymbol(r));
export function createUltimateBatchMotion(board,{getSquare,getPiece,getSeatBadge=()=>null,getPieceSquare,reduced=()=>false,signatures={}}){
 const doc=board.ownerDocument,win=doc.defaultView,media=win.matchMedia?.('(prefers-reduced-motion: reduce)');let active=null;
 function cancel(){const c=active;if(!c)return;active=null;c.observer?.disconnect();for(const k of ['resize','orientationchange','pagehide'])win.removeEventListener(k,cancel);media?.removeEventListener('change',onPreference);doc.removeEventListener?.('scroll',onScroll,true);doc.removeEventListener?.('visibilitychange',onVisibility);for(const a of c.animations)a.cancel();for(const n of c.nodes)n.remove();for(const m of c.moves){delete m.piece.dataset.ultimateBatchId;m.cell.classList.remove('ultimate-vfx-lift');}delete board.dataset.ultimateBatchActive;}
 const onPreference=e=>{if(e.matches)cancel();},onVisibility=()=>{if(doc.hidden)cancel();},onScroll=()=>{if(!active)return;const now=board.getBoundingClientRect();if(Math.abs(now.left-active.rect.left)>.5||Math.abs(now.top-active.rect.top)>.5)cancel();};
 function playBatch(batch){cancel();if(!Array.isArray(batch)||!batch.length||!board.isConnected||doc.hidden||reduced()||media?.matches)return false;
  const groups=new Map(),moves=[],moved=new Set();let total=0;
  // Validate every exact DOM target before animation. C endpoints are not paths.
  const mark=(target,e,sig,sourceSeat,stage)=>{if(!target?.isConnected)return false;const rows=groups.get(target)||[];rows.push({e,sig,sourceSeat,stage:stage??'cast'});groups.set(target,rows);return ++total<=512;};
  const cell=s=>getSquare(s)?.parentElement;
  const final=(id,s)=>{const b=getSquare(s),piece=b&&getPiece(b);return piece?.dataset.vfxPieceId===id?{b,piece,cell:b.parentElement}:null;};
  for(const envelope of batch){const sig=Object.hasOwn(signatures,envelope?.spellId)?signatures[envelope.spellId]:null;if(!sig||!Array.isArray(envelope.effects))return false;
   for(const e of envelope.effects){
    if(!supported.has(e?.kind)||!Object.hasOwn(sig.limits,e.kind))return false;let target;
    if(isHud(e)){const seat=e.kind.startsWith('seat-')?e.seat:envelope.seat;target=getSeatBadge(seat);if(target?.dataset.vfxSeat!==seat)return false;}
    else if(e.kind==='transfer'){
      const at=final(e.id,e.to),from=getSquare(e.from);
      if(!at||!from||e.from===e.to||moved.has(e.id)||typeof at.piece.animate!=='function'||getPieceSquare?.(e.id)!==e.to)return false;
      moved.add(e.id);moves.push({...at,from,e,sig});
      if(!mark(from.parentElement,{...e,role:'departure'},sig,envelope.seat,envelope.stage))return false;
      if(!mark(at.cell,{...e,role:'arrival'},sig,envelope.seat,envelope.stage))return false;
      continue;
    }else if(['return','summon','revive'].includes(e.kind)){
      const at=final(e.id,e.to);if(!at||moved.has(e.id)||typeof at.piece.animate!=='function'||getPieceSquare?.(e.id)!==e.to)return false;
      moved.add(e.id);moves.push({...at,from:null,e,sig});target=at.cell;
    }else if(e.kind==='store'){
      if(typeof getPieceSquare!=='function'||getPieceSquare(e.id)!==undefined)return false;
      target=cell(e.from);
    }else if(e.kind==='destroy'||e.kind==='remote-capture'){
      if(typeof getPieceSquare!=='function'||getPieceSquare(e.id)!==undefined)return false;
      if(e.kind==='remote-capture'&&(!getSquare(e.from)||e.from===e.to))return false;
      if(e.sourceSquare!==undefined&&!getSquare(e.sourceSquare))return false;
      target=cell(e.square??e.to);
    }else if(e.kind==='link'){
      if(typeof getPieceSquare!=='function'||!Array.isArray(e.ids)||!e.ids.length||new Set(e.ids).size!==e.ids.length)return false;
      for(const id of e.ids){const sq=getPieceSquare(id),at=final(id,sq);if(!at||!mark(at.cell,e,sig,envelope.seat,envelope.stage))return false;}
      continue;
    }else if(e.kind==='terrain'){target=cell(e.square);}
    else{const at=final(e.id,e.square);if(!at)return false;target=at.cell;}
    if(!mark(target,e,sig,envelope.seat,envelope.stage))return false;
   }
  }
  if(!total||groups.size>200)return false;const c={animations:[],nodes:[],moves,rect:board.getBoundingClientRect()};active=c;board.dataset.ultimateBatchActive=String(total);
  try{for(const m of moves){m.cell.classList.add('ultimate-vfx-lift');m.piece.dataset.ultimateBatchId=m.e.id;
    // Only an explicitly verified adjacent step is shown as a continuous step.
    // Swap, teleport, long forced movements and unknown paths use endpoint
    // departure/arrival marks, never a projectile crossing intermediate cells.
    const delta=m.from?Math.max(Math.abs(m.e.from.charCodeAt(0)-m.e.to.charCodeAt(0)),Math.abs(Number(m.e.from.slice(1))-Number(m.e.to.slice(1)))):0;
    const a=m.from?.getBoundingClientRect(),b=m.b.getBoundingClientRect(),direct=m.e.transport==='step'&&delta===1&&a?.width>0&&b.width>0;
    const frames=direct?[{transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px)'},{transform:'translate(0,0)'}]:[{opacity:.22,transform:'scale(.72)'},{offset:.55,opacity:1,transform:'scale(1.05)'},{opacity:1,transform:'scale(1)'}];
    c.animations.push(m.piece.animate(frames,{duration:m.sig.appearance.duration,fill:'none',easing:'ease-out'}));
   }
    for(const [target,rows] of groups){const node=doc.createElement('span'),ms=Math.max(...rows.map(x=>x.sig.appearance.duration));node.className='ultimate-vfx-batch-mark';node.setAttribute('aria-hidden','true');node.dataset.motif=rows[0].sig.appearance.motif;node.dataset.ultimateBatchRoles=rows.map(({e})=>e.role??e.kind).join(' ');node.textContent=rows.slice(0,6).map(({e})=>symbol(e)).join(' ')+(rows.length>6?' +'+(rows.length-6):'');Object.assign(node.style,{position:'absolute',inset:'9%',display:'grid',placeItems:'center',pointerEvents:'none',zIndex:'6',border:'2px solid currentColor',borderRadius:rows.some(x=>x.e.kind==='terrain')?'8%':'28%',fontSize:'clamp(0.65rem,1.8vmin,1.1rem)',fontWeight:'700',lineHeight:'1',color:rows[0].sig.appearance.color,textShadow:'0 0 3px #101510',boxShadow:'0 0 5px currentColor',opacity:'0'});if(rows.some(x=>isHud(x.e))){node.classList?.add('ultimate-vfx-seat-mark');Object.assign(node.style,{inset:'auto 4px 4px auto',padding:'3px 6px',background:'#101510',fontSize:'.72rem',borderRadius:'4px',maxWidth:'calc(100% - 8px)',whiteSpace:'normal',overflowWrap:'anywhere'});}const shape=signatureShapes[node.dataset.motif];if(shape){node.style.borderStyle=shape[0];if(!rows.some(x=>x.e.kind.startsWith('seat-')))node.style.borderRadius=shape[1];}if(rows.every(x=>x.e.role==='departure'))node.style.borderStyle='dashed';node.dataset.ultimateSpell=rows[0].sig.spellId;node.dataset.ultimateBatchSpells=[...new Set(rows.map(({sig})=>sig.spellId))].join(' ');node.dataset.ultimateBatchSources=[...new Set(rows.map(r=>r.sourceSeat))].join(' ');node.dataset.ultimateBatchStages=[...new Set(rows.map(r=>r.stage))].join(' ');if(new Set(rows.map(r=>r.sig.spellId+'|'+r.sourceSeat+'|'+r.stage)).size>1){node.textContent='';Object.assign(node.style,{display:'flex',flexWrap:'wrap',justifyContent:'center',alignItems:'center',gap:'2px'});for(const r of rows.slice(0,6)){const part=doc.createElement('span');part.textContent=symbol(r.e);part.style.color=r.sig.appearance.color;part.dataset.ultimateSpell=r.sig.spellId;part.dataset.vfxSourceSeat=r.sourceSeat;part.dataset.vfxStage=r.stage;node.append(part);}if(rows.length>6){const more=doc.createElement('span');more.textContent='+'+(rows.length-6);node.append(more);}}target.append(node);c.nodes.push(node);const a=node.animate([{opacity:0,transform:'scale(.72)'},{offset:.24,opacity:.9,transform:'scale(.95)'},{offset:.72,opacity:.8,transform:'scale(1)'},{opacity:0,transform:'scale(1.13)'}],{duration:ms,fill:'none',easing:'ease-out'});c.animations.push(a);}
   const time=doc.timeline?.currentTime;if(time!=null)for(const a of c.animations)a.startTime=time;
  }catch{cancel();return false;}
  if(win.ResizeObserver){c.observer=new win.ResizeObserver(()=>{const r=board.getBoundingClientRect();if(Math.abs(r.width-c.rect.width)>.5||Math.abs(r.height-c.rect.height)>.5)cancel();});c.observer.observe(board);}
  for(const k of ['resize','orientationchange','pagehide'])win.addEventListener(k,cancel);media?.addEventListener('change',onPreference);doc.addEventListener?.('scroll',onScroll,{capture:true,passive:true});doc.addEventListener?.('visibilitychange',onVisibility);
  Promise.allSettled(c.animations.map(a=>a.finished)).then(()=>{if(active===c)cancel();});return true;
 }
 return {playBatch,cancel,ownedIds:()=>new Set(active?.moves.map(m=>m.e.id)??[])};
}
