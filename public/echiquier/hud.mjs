import {artImage,artURL,decorateArt,detachedKind,pieceArt,isOrthodoxPiece,resourceArt,statusArt,terrainArt} from './art.mjs?v=22.0';
import {pieceCategoryText,readableTacticalText} from './art-catalog.mjs?v=22.0';
import {pieceKind} from './terrain.mjs?v=22.0';
import {FRAMES} from './engine.mjs?v=22.0';
import {prioritizeStatuses,selectStatusChips,selectStatusOverlays,formatDurationLong,formatCompactTerrain} from './hud-visuals.mjs?v=22.0';
import {actionPreview,zoneEdges,xy,terrainTokens,geometryInfo,pieceLabel,pieceKindLabel,pieceStatuses,abilitySummary,resourceWidgets,classifyFrame,checkPaths} from './presentation.mjs?v=22.0';
const ns='http://www.w3.org/2000/svg';
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!=null)a.textContent=text;return a;};
const svg=(tag,attrs)=>{const a=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))a.setAttribute(k,v);return a;};
const names={p:'Pion',n:'Cavalier',b:'Fou',r:'Tour',q:'Dame',k:'Roi'};
const glyph={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};

// Duel information is visual/read-only, independent of activation and inspector.
const duelInfoData=new WeakMap();
let duelInfoPanel,duelInfoActive=null,duelInfoTimer,duelInfoSerial=0;
function duelInfoClose(){
 clearTimeout(duelInfoTimer);
 if(duelInfoActive?.button)duelInfoActive.button.setAttribute('aria-expanded','false');
 duelInfoActive=null;if(duelInfoPanel)duelInfoPanel.hidden=true;
}
function duelInfoPosition(checkVisibility=false){
 if(!duelInfoActive?.anchor.isConnected||duelInfoActive.anchor.closest('details:not([open])')){duelInfoClose();return;}
 const r=duelInfoActive.anchor.getBoundingClientRect(),p=duelInfoPanel.getBoundingClientRect(),gap=8;
 if(checkVisibility&&(r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)){duelInfoClose();return;}
 const left=Math.max(gap,Math.min(innerWidth-p.width-gap,r.left+(r.width-p.width)/2));
 const preferred=r.bottom+p.height+gap<=innerHeight?r.bottom+gap:r.top-p.height-gap;
 const top=Math.max(gap,Math.min(innerHeight-p.height-gap,preferred));
 duelInfoPanel.style.left=left+'px';duelInfoPanel.style.top=top+'px';
}
function duelInfoShow(anchor){
 const data=duelInfoData.get(anchor);if(!data?.lines.length)return;
 clearTimeout(duelInfoTimer);
 if(duelInfoActive?.anchor!==anchor)duelInfoClose();
 if(!duelInfoPanel){
  duelInfoPanel=document.createElement('aside');duelInfoPanel.id='duel-info-panel';duelInfoPanel.className='duel-info-panel';
  duelInfoPanel.hidden=true;duelInfoPanel.setAttribute('role','tooltip');document.body.append(duelInfoPanel);
 }
 const title=document.createElement('strong');title.textContent=data.title;
 duelInfoPanel.replaceChildren(title,...data.lines.map(line=>{const p=document.createElement('p');p.textContent=line;return p;}));
 duelInfoActive={anchor,button:data.button};data.button?.setAttribute('aria-expanded','true');
 duelInfoPanel.hidden=false;duelInfoPosition();
}
function duelInfoLeave(anchor){
 clearTimeout(duelInfoTimer);duelInfoTimer=setTimeout(()=>{
  if(duelInfoActive?.anchor===anchor&&!anchor.contains(document.activeElement))duelInfoClose();
 },180);
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&duelInfoActive)duelInfoClose();});
document.addEventListener('pointerdown',e=>{if(duelInfoActive&&!duelInfoActive.anchor.contains(e.target))duelInfoClose();},true);
document.addEventListener('focusin',e=>{if(duelInfoActive&&!duelInfoActive.anchor.contains(e.target))duelInfoClose();});
document.addEventListener('pointermove',e=>{
 if(!duelInfoActive||duelInfoPanel.hidden)return;
 const r=duelInfoPanel.getBoundingClientRect();
 // Keep the text readable on hover, but never intercept a click on the board or a power.
 if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)clearTimeout(duelInfoTimer);
 else if(!duelInfoActive.anchor.contains(e.target)&&!duelInfoActive.anchor.contains(document.activeElement))duelInfoLeave(duelInfoActive.anchor);
});
window.addEventListener('scroll',()=>{if(duelInfoActive)duelInfoPosition(true);},true);
window.addEventListener('resize',()=>{if(duelInfoActive)duelInfoPosition();});
new MutationObserver(()=>{if(duelInfoActive&&!duelInfoActive.anchor.isConnected)duelInfoClose();}).observe(document.body,{childList:true,subtree:true});
function duelInfoBind(anchor,title,lines,button=null){
 const valid=lines.filter(Boolean),old=duelInfoData.get(anchor);
 if(!valid.length){if(duelInfoActive?.anchor===anchor)duelInfoClose();if(old){old.lines=[];old.description?.remove();old.description=null;anchor.removeAttribute('aria-describedby');}return;}
 if(!old){
  anchor.addEventListener('pointerenter',()=>duelInfoShow(anchor));
  anchor.addEventListener('pointerleave',()=>duelInfoLeave(anchor));
  anchor.addEventListener('focusin',()=>duelInfoShow(anchor));
  anchor.addEventListener('focusout',()=>duelInfoLeave(anchor));
  if(!button){anchor.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')duelInfoShow(anchor);});if(anchor.matches('.duel-capture-trigger,.stored-piece,.duel-offboard-trigger'))anchor.addEventListener('click',()=>duelInfoShow(anchor));}
 }
 const description=old?.description||document.createElement('span');
 description.hidden=true;description.id=description.id||'duel-info-desc-'+(++duelInfoSerial);
 description.textContent=title+' — '+valid.join(' · ');
 if(!description.isConnected)anchor.append(description);
 (button||anchor).setAttribute('aria-describedby',description.id);
 duelInfoData.set(anchor,{title,lines:valid,button,description});
 if(duelInfoActive?.anchor===anchor&&old&&(old.title!==title||old.lines.join('\n')!==valid.join('\n')))duelInfoClose();
}
function duelInfoCard(card,title,lines){
 const wrap=document.createElement('div');wrap.className='duel-info-wrap';
 const info=document.createElement('button');info.type='button';info.className='duel-info-trigger';
 info.textContent='i';info.setAttribute('aria-label','Détails : '+title);info.setAttribute('aria-expanded','false');
 wrap.append(card,info);duelInfoBind(wrap,title,lines,info);
 card.addEventListener('pointerenter',()=>duelInfoShow(wrap));
 info.addEventListener('click',()=>duelInfoShow(wrap));
 card.addEventListener('click',()=>duelInfoClose());
 return wrap;
}
function duelEffectLine(f){
 const detail=[f.count!=null?'×'+f.count:'',f.turns!=null?formatDurationLong(f.turns):f.permanent?'sans compte à rebours':'',
 f.owner==='w'?'Camp blanc':f.owner==='b'?'Camp noir':'',f.exit?'Sortie '+f.exit.toUpperCase():''].filter(Boolean).join(' · ');
 return f.label+(detail?' — '+detail:'')+(f.rule?' : '+readableTacticalText(f.rule):'');
}
function duelCaptureLines(graves,nameFor){
 if(!graves.length)return ['Aucune pièce capturée.'];
 const counts=new Map();for(const p of graves){const n=nameFor(p);counts.set(n,(counts.get(n)||0)+1);}
 return [...counts].map(([n,count])=>n+' ×'+count);
}

let pinned=false,pinnedAbility=null;
export const resetInspector=()=>{duelInfoClose();pinned=false;pinnedAbility=null;const b=document.getElementById('pinInspector');b.setAttribute('aria-pressed','false');b.textContent='Épingler';};
export function inspect(g,s){
 if(pinned)return;const box=document.getElementById('inspectContent');box.replaceChildren();if(!s){box.append(el('strong','','Fiches du duel'),...['w','b'].map(c=>el('p','',`${FRAMES[g.frames[c]].name} · P${classifyFrame(g.frames[c])} — ${FRAMES[g.frames[c]].desc}`)));return;}
 const p=g.chess.get(s),status=prioritizeStatuses(pieceStatuses(g,s)),terrain=terrainTokens(g,s);box.append(el('strong','inspect-title',s.toUpperCase()+' · '+pieceLabel(g,s)+(p?' '+(p.color==='w'?'blanc':'noir'):'')));const art=p&&pieceArt(pieceKind(g,s,p));if(art)box.append(artImage(art,'inspect-art piece-art-'+p.color+(isOrthodoxPiece(pieceKind(g,s,p))?' orthodox-art':'')));if(p){box.append(el('p','',pieceCategoryText(p.type,pieceKind(g,s,p))));const frame=FRAMES[g.frames[p.color]];box.append(el('p','',frame.name+' · '+frame.desc));}const geometry=geometryInfo(g,s);if(geometry)box.append(el('p','',readableTacticalText(geometry)));
 if(status.length>1)box.append(el('p','inspect-section',`États actifs (${status.length})`));
 for(const fx of status){const item=el('div','inspect-status');item.append(el('strong','',`${fx.icon} ${fx.label}${fx.count!=null?' ×'+fx.count:''}${fx.turns!=null?' · '+formatDurationLong(fx.turns):''}`),el('p','',readableTacticalText(fx.rule)));box.append(item);}
 if(terrain.length>1)box.append(el('p','inspect-section',`Terrains superposés (${terrain.length})`));
 for(const t of terrain){const item=el('div','inspect-status'),owner=t.owner==='w'?'Blancs':t.owner==='b'?'Noirs':'',meta=[owner,t.turns==null?'sans compte à rebours':formatDurationLong(t.turns)].filter(Boolean).join(' · ');item.append(el('strong','',`${t.icon} ${t.label} · ${meta}`),el('p','',readableTacticalText(t.rule)+(t.exit?' Sortie : '+t.exit.toUpperCase()+'.':'')));box.append(item);}
 if(!terrain.length&&!status.length)box.append(el('p','','Aucun effet actif.'));
}
document.getElementById('pinInspector').addEventListener('click',e=>{pinned=!pinned;if(!pinned)pinnedAbility=null;e.currentTarget.setAttribute('aria-pressed',String(pinned));e.currentTarget.textContent=pinned?'Désépingler':'Épingler';});
function renderAbilityInfo(sp,state,frameName=''){const box=document.getElementById('inspectContent');box.replaceChildren(el('strong','inspect-title',sp.name+(frameName?' · '+frameName:'')),el('p','',sp.desc),el('p','inspect-status',state));}
export function inspectAbility(sp,state){if(!pinned)renderAbilityInfo(sp,state);}
function opponentState(g,c,sp,s){if(s.lockedShop)return 'Kit adverse verrouillé';if(s.disabled)return 'Pouvoirs bloqués';if(s.restraintBlocked)return 'Ressource requise';if(s.bonus)return 'Action bonus : ne consomme pas le tour';if(!s.remaining&&!s.free)return 'Charges épuisées';if(s.unlockWait)return 'Disponible T'+(g.turns[c]+1+s.unlockWait);if(s.wait)return 'CD '+s.wait+' t';if(s.free)return 'Sans charge · tour consommé · CD appliqué';return 'Prêt · selon cibles et prérequis';}
function pinOpponent(g,c,sp,state){pinned=true;pinnedAbility={side:c,id:sp.id};const button=document.getElementById('pinInspector');button.setAttribute('aria-pressed','true');button.textContent='Désépingler';renderAbilityInfo(sp,state,FRAMES[g.frames[c]].name);}
export function powerInfoCard(card,sp,state,frameName=''){return duelInfoCard(card,sp.name+(frameName?' — '+frameName:''),[sp.en,sp.desc,[...card.querySelector('.charges').children].map(n=>n.textContent).join(' · ')]);}
export function drawOpponentArsenal(g,c){const frame=FRAMES[g.frames[c]],list=document.getElementById('opponentCards');document.getElementById('opponentName').textContent=frame.name+' · '+(c==='w'?'Blancs':'Noirs');list.replaceChildren();for(const [i,{sp,status:s}] of abilitySummary(g,c).entries()){const b=el('button','power opponent-card');b.type='button';b.dataset.inspectSpell=sp.id;b.style.setProperty('--frame',frame.color);const state=opponentState(g,c,sp,s),num=el('span','number',String(i+1).padStart(2,'0')),text=el('span','opponent-text'),charges=el('span','charges');num.setAttribute('aria-hidden','true');text.append(el('strong','',sp.name),el('small','',sp.en),el('span','details',sp.desc));charges.append(el('span','charge-line',s.remaining+'/'+sp.uses+' charge'+(sp.uses>1?'s':'')),el('span','',state),...(sp.cd>0&&!state.startsWith('CD ')?[el('span','','CD '+sp.cd+' t (base)')]:[]));b.append(num,text,charges);const read=()=>{if(!pinned)renderAbilityInfo(sp,state,frame.name);};b.addEventListener('pointerenter',read);b.addEventListener('focus',read);b.addEventListener('click',()=>pinOpponent(g,c,sp,state));list.append(powerInfoCard(b,sp,state,frame.name));}
 if(pinnedAbility){const {side,id}=pinnedAbility,entry=abilitySummary(g,side).find(x=>x.sp.id===id);if(entry)renderAbilityInfo(entry.sp,opponentState(g,side,entry.sp,entry.status),FRAMES[g.frames[side]].name);}}

export function decorateSquare(g,s,b){
 b.querySelector('.status-layer')?.remove();
 const status=prioritizeStatuses(pieceStatuses(g,s)),terrain=terrainTokens(g,s),primary=terrain[0];
 const layer=el('span','status-layer');layer.setAttribute('aria-hidden','true');
 const accent=status.find(f=>statusArt(f.kind));if(accent)layer.append(artImage(statusArt(accent.kind),'status-art status-art-'+accent.kind));
 for(const kind of selectStatusOverlays(status))layer.append(el('i','fx-overlay fx-'+kind));
 const badges=el('span','status-badges');
 for(const chip of selectStatusChips(status))badges.append(el('span','fx-badge fx-'+chip.kind,chip.text));
 layer.append(badges);b.append(layer);
 // Existing renderer predicates only: no inferred area effects or new gameplay state.
 decorateArt(b,terrainArt(g.terrain[s]||((g.corrosion?.[s]?.until>g.ply)?{kind:'corrosion'}:null)),'terrain-art');
 const balloonToken=Object.values(g.offboard||{}).find(x=>x.type==='balloon'&&x.square===s);decorateArt(b,balloonToken?'unit/follie_balloon':null,'balloon-art');const balloonImage=b.querySelector('.balloon-art');if(balloonImage)balloonImage.classList.toggle('piece-art-b',balloonToken?.owner==='b');
 b.dataset.terrainVisual=primary?.kind||'';
 let badge=b.querySelector('.terrain-badge');
 if(primary){
  if(!badge){badge=el('span','terrain-badge');badge.setAttribute('aria-hidden','true');b.append(badge);}
  badge.textContent=formatCompactTerrain(terrain);
 }else badge?.remove();
 const effects=[...status,...terrain.map(t=>({...t,permanent:t.turns==null}))];
 duelInfoBind(b,s.toUpperCase()+' — '+pieceLabel(g,s),effects.map(duelEffectLine));
}
export function drawPreview(g,option,flipped){const overlay=document.getElementById('actionOverlay');overlay.replaceChildren();
 const hint=document.getElementById('boardHint');
 document.getElementById('tacticalDetail')?.remove();
 // A focused power can blur as back() hides the game, after game=null.
 if(!g){hint.textContent='';hint.removeAttribute('data-tactical');return;}
 const p=actionPreview(g,option)||{segments:[],markers:[],zones:[]};
 if(p.focus&&p.summary&&!pinned){
  const detail=el('p','inspect-status',p.summary);
  detail.id='tacticalDetail';
  document.getElementById('inspectContent').prepend(detail);
 }
 const brief=p.focus&&p.summary?.endsWith('Échec')?'Échec · '+p.focus:p.focus;
 const text=brief||p.summary?'Aperçu · '+(brief||p.summary):document.getElementById('instruction').textContent;
 if(hint.textContent!==text)hint.textContent=text;
 hint.toggleAttribute('data-tactical',!!(p.summary||p.focus));
p.segments.unshift(...checkPaths(g));const point=(s)=>{const [x,y]=xy(s);return flipped?[7.5-x,7.5-y]:[x+.5,y+.5];};const vertex=([x,y])=>flipped?[8-x,8-y]:[x,y];const line=(a,b,cls)=>overlay.append(svg('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:cls}));for(const z of p.zones){for(const [a,b] of zoneEdges(z.squares))line(vertex(a),vertex(b),'preview-zone');}
 for(const a of p.segments){const from=point(a.from),to=point(a.to),cls='preview-vector '+a.kind+' '+a.tone;if(a.kind==='wrap'){const left=(a.wrapDirection==='left')!==flipped;const edge=left?0:8,opp=8-edge,unwrapped=to[0]+(left?-8:8),fraction=(edge-from[0])/(unwrapped-from[0]),y=from[1]+fraction*(to[1]-from[1]);line(from,[edge,y],cls);line([opp,y],to,cls);}else if(a.kind==='portal'){overlay.append(svg('path',{d:`M${from.join(' ')} Q${(from[0]+to[0])/2+.4} ${(from[1]+to[1])/2-.7} ${to.join(' ')}`,class:cls}));}else line(from,to,cls);}
 if(p.trigger){const [x,y]=point(p.trigger);overlay.append(svg('circle',{cx:x,cy:y,r:.18,class:'preview-trigger'}));}for(const m of p.markers){const [x,y]=point(m.square);const node=svg('text',{x,y:y+.22,class:'preview-mark '+m.kind+(m.piece?.color==='b'?' black-ghost':''),'text-anchor':'middle'});const origin=Object.keys(g.ids).find(s=>g.ids[s]===m.id),old=origin&&g.chess.get(origin),symbol=origin&&old?.type===m.piece?.type?document.querySelector('[data-square="'+origin+'"] .piece')?.textContent:null;node.textContent=m.kind==='transform'?'↻'+glyph[m.piece?.type]:m.kind==='arrival'?symbol||glyph[m.piece?.type]||'◇':({removed:'×',stored:'↑',root:'⊓',stop:'STOP',rift:'◇',disarm:'⊘',shield:'⬡'})[m.kind]||'●';overlay.append(node);const art=m.kind==='arrival'&&pieceArt(m.logicalKind);if(art){const ghost=svg('image',{x:x-.45,y:y-.45,width:.9,height:.9,href:artURL(art),class:'preview-unit '+(m.piece?.color==='b'?'black-ghost piece-art-b':'piece-art-w')+(isOrthodoxPiece(m.logicalKind)?' orthodox-art':''),'aria-hidden':'true'});ghost.addEventListener('load',()=>{node.classList.add('preview-art-ready');if(isOrthodoxPiece(m.logicalKind))node.classList.add('orthodox');},{once:true});overlay.append(ghost);}}}
export function addPlayerWidgets(g,c,elNode){const widgets=el('div','hud-resources');for(const w of resourceWidgets(g,c)){const item=el('div','hud-resource');const art=resourceArt(w.label);if(art)item.append(artImage(art,'resource-art'));if(w.kind==='segments'){item.append(el('small','',`${w.label} ${w.current}/${w.max}`));const bar=el('span','segments');for(let i=0;i<w.max;i++)bar.append(el('i',i<w.current?'on':''));item.append(bar);}else if(w.kind==='queue'){item.append(el('small','',w.label));const bar=el('span','segments');for(let i=0;i<w.max;i++)bar.append(el('i',w.tokens[i]?'on '+w.tokens[i]:''));item.append(bar);}else item.append(el('small','',w.label+' : '+w.value));widgets.append(item);}elNode.append(widgets);}
export function updateRail(g){for(const c of ['w','b']){const rail=document.getElementById(c==='w'?'railContentW':'railContentB');rail.replaceChildren();const side=el('section','rail-block');const stored=Object.values(g.offboard||{}).filter(x=>x.owner===c);if(stored.length||['grendel','follie'].includes(g.frames[c])){side.append(el('h4','',g.frames[c]==='grendel'?'Ventre '+stored.length+'/2':'Ballons '+stored.length));for(const x of stored){const item=el('button','stored-piece',`${glyph[x.p.type]} ${x.square} · ${Math.max(1,Math.ceil((x.until-g.ply)/2))} t`);item.type='button';const art=pieceArt(detachedKind(x));if(art){item.textContent=`${pieceKindLabel(detachedKind(x))} · ${x.p.color==='w'?'Blancs':'Noirs'} · ${x.square} · ${Math.max(1,Math.ceil((x.until-g.ply)/2))} t`;item.prepend(artImage(art,'stored-art piece-art-'+x.p.color+(isOrthodoxPiece(detachedKind(x))?' orthodox-art':'')));}const focus=()=>{document.querySelector('[data-square="'+x.square+'"]')?.classList.add('origin-highlight');inspect(g,x.square);};const blur=()=>document.querySelector('[data-square="'+x.square+'"]')?.classList.remove('origin-highlight');item.addEventListener('pointerenter',focus);item.addEventListener('pointerleave',blur);item.addEventListener('focus',focus);item.addEventListener('blur',blur);duelInfoBind(item,pieceKindLabel(detachedKind(x)),['Origine : '+x.square.toUpperCase(),'Retour : '+Math.max(1,Math.ceil((x.until-g.ply)/2))+' t','Camp '+(x.p.color==='w'?'blanc':'noir')]);side.append(item);}}
 const graves=g.grave[c==='w'?'b':'w']||[],captures=el('button','captures duel-capture-trigger');captures.type='button';if(!graves.length)captures.textContent='—';else graves.forEach((p,i)=>{if(i)captures.append(document.createTextNode(' '));const cap=el('span','captured-piece',glyph[p.type]||'◇'),key=pieceArt(p.special||p.type);if(key)cap.append(artImage(key,'piece-art-'+(p.color|| (c==='w'?'b':'w'))));captures.append(cap);});captures.setAttribute('aria-label','Pièces capturées : '+graves.length);duelInfoBind(captures,'Pièces capturées',duelCaptureLines(graves,p=>pieceKindLabel(p.special||p.type)));side.append(el('small','','Pièces capturées'),captures);if(g.frames[c]==='koumei'){const t=g.team[c],last=[...g.log].reverse().find(x=>x.color===c&&x.dice);side.append(el('h4','','Dés du destin'));if(last)side.append(el('p','dice',last.dice.join(' · ')));if(t.challenge)side.append(el('p','',`Défi : ${{pawn:'Finir un coup classique de pion dans la moitié adverse',minor:'Capture par Cavalier/Fou',center:'Non-pion au centre (D4/E4/D5/E5)',check:'Donner échec'}[t.challenge.id]} · ${t.challenge.until-g.turns[c]} t`));side.append(el('p','',`Décrets : ${(t.decrees||[]).join(' · ')||'—'}`));}rail.append(side);}}
for(const [id,cls] of [['streamMode','hud-stream-mode'],['contrastMode','hud-high-contrast'],['reducedFx','hud-reduced-motion']])document.getElementById(id).addEventListener('change',e=>document.body.classList.toggle(cls,e.currentTarget.checked));
