import {deriveCommittedVisuals} from '../ultimate-vfx-registry.mjs?v=27.0';
import {createUltimateBatchCursor} from '../ultimate-vfx-batch-cursor.mjs?v=27.0';
import {createUltimateBatchMotion} from '../ultimate-vfx-batch-motion.mjs?v=27.0';
import {FOUR_VISUAL_REGISTRY} from '../ultimate-vfx-d-registry.mjs?v=27.0';
import {PILOT_VISUAL_SIGNATURES} from '../ultimate-vfx-schema.mjs?v=27.0';
import {createUltimateMotion} from '../ultimate-vfx-motion.mjs?v=27.0';
import {createTornadoMotion} from '../tornado-motion.mjs?v=26.0';
// Conclave IV local + loopback arbiter. The authoritative engine supplies playable intents.
// No 1v1 state, progression, replay store or remote service is touched here.
import {FOUR_SEATS,FOUR_FILES,FOUR_SIZE,FOUR_MAPS,FOUR_TOPOLOGIES,fourCell,newFourGame,fourLegalActions,fourIsCheck,fourOutcome,applyFourAction,FOUR_STARTER_KITS,fourPowerStatus} from '../four-engine.mjs?v=25.0';

import {createFourNetwork,isLoopback} from './four-network.mjs?v=25.0';

const camps=Object.freeze({
 s:{name:'Sud',letter:'S',mark:'═',team:'A'},
 e:{name:'Est',letter:'E',mark:'◇',team:'B'},
 n:{name:'Nord',letter:'N',mark:'○',team:'A'},
 w:{name:'Ouest',letter:'O',mark:'▧',team:'B'}
});
const types={p:'Pion',n:'Cavalier',b:'Fou',r:'Tour',q:'Dame',k:'Roi'};
const glyph={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};
const cornerNames={sw:'Sud-Ouest',se:'Sud-Est',ne:'Nord-Est',nw:'Nord-Ouest'};
const maps={
 cross:{name:'Croix de référence',icon:'cross',desc:'14 × 14 · 160 cases jouables. Les quatre coins sont absents.'},
 obstacles:{name:'Remparts Orokin',icon:'ramparts',desc:'160 → 196 cases. Deux frappes légales ouvrent chacun des quatre remparts.'},
 ring:{name:'Anneau du Néant',icon:'ring',desc:'Carte expérimentale · vide central et contrôle des passages.'},
 fortified:{name:'Remparts renforcés',icon:'ramparts',desc:'152 à 196 cases. Les épaules diagonales des remparts ferment les contournements directs.'},
 expedition:{name:'Avant-postes',icon:'expedition',formation:'10 + 6',rule:'Roque désactivé · double pas réservé aux pions du bastion',desc:'14 × 14 · 160 cases. Corps principal de dix pièces et détachement avancé de six sur le flanc, sans barricade.'},
 island_deployment:{name:'Insertion des relais',icon:'island-deployment',formation:'14 + 2',rule:'Roque désactivé · double pas réservé aux pions du bastion',desc:'176 cases · quatorze pièces au bastion, Cavalier et pion sur les deux sorties d’un îlot 2 × 2. Deux portails sans capture, utilisables dès le premier tour.'},
 archipelago:{name:'Archipel des îlots',icon:'archipelago',desc:'176 cases · quatre îlots à deux sorties proches. Portails sans capture.'},
 archipelago_links:{name:'Archipel des relais',icon:'archipelago',preview:true,desc:'176 cases · 4 refuges (R) et 4 liaisons longues (L) entre fronts. Une action sans capture ; sortie libre. Rois exclus, pions exclus des liaisons longues.'}
};
const campName=seat=>camps[seat]?.name||'Neutre';
const typeName=p=>types[p?.type]||'Pièce';
const coord=(x,y)=>FOUR_FILES[x]+y;
const kitName=id=>FOUR_STARTER_KITS[id]?.name||'Classique';
const spellName=id=>Object.values(FOUR_STARTER_KITS).flatMap(k=>k.spells).find(p=>p.id===id)?.name||id;
const reasonName=r=>({checkmate:'Mat',forfeit:'Abandon',repetition:'Triple répétition',stalemate:'Cycle de passes', 'no-progress':'Limite sans progression','last-survivor':'Dernier camp actif'})[r]||'Fin de partie';
const selectedValue=(doc,name)=>doc.querySelector('input[name="'+name+'"]:checked')?.value;
const topologyName=t=>maps[t]?.name||t;
const formationNote=t=>maps[t]?.formation?'Formation '+maps[t].formation+' · '+maps[t].rule:'';

const clusterAt=(state,s)=>Object.entries(FOUR_MAPS[state.topology].clusters||{}).find(([,cells])=>cells.includes(s))?.[0];
function portalAt(state,s){
 const pair=(FOUR_MAPS[state.topology].portals||[]).find(p=>p.includes(s));
 return pair?pair[0]===s?pair[1]:pair[0]:null;
}
const isLongRelay=(state,s)=>Boolean(FOUR_MAPS[state.topology].longPortals?.some(pair=>pair.includes(s)));
const portalName=(state,s)=>state.topology==='archipelago_links'?(isLongRelay(state,s)?'Relais long (L)':'Refuge (R)'):'Portail';
function portalDescription(state,s){
 const exit=portalAt(state,s);if(!exit)return '';
 return portalName(state,s)+' vers '+exit+(state.topology==='archipelago_links'?' · Sortie '+(fourCell(state,exit)==='empty'?'libre':'occupée')+' · '+(isLongRelay(state,s)?'Roi et pion exclus':'Roi exclu'):'');
}
function resultLabel(result){
 if(result.type==='cancelled')return 'Salon annulé';
 if(result.type==='draw')return 'Partie nulle';
 if(result.team?.length)return 'Victoire : '+result.team.map(campName).join(' + ');
 return 'Victoire du camp '+campName(result.winner);
}
function eventText(e,state){
 switch(e.kind){
  case 'spell':return campName(e.seat)+' · '+spellName(e.spellId)+' : '+e.from+' → '+e.to;
  case 'swap':return 'Échange : '+e.from+' ↔ '+e.to;
  case 'effect':return e.effect==='blind'?'Aveuglement appliqué':null;
  case 'move':return campName(e.seat)+' · '+e.from+' → '+e.to+(e.promotion?' · Promotion : '+types[e.promotion]:'')+(e.enPassant?' · Prise en passant':'');
  case 'capture':return 'Prise en '+e.square+' · '+typeName(e.piece)+' '+(e.neutral?'neutre':campName(e.piece?.seat));
  case 'breach':return campName(e.seat)+' · frappe du rempart '+cornerNames[e.corner]+' ('+e.hp+'/2)'+(e.hp===0?' · Coin ouvert':'');
  case 'teleport':return campName(e.seat)+' · '+(state.topology==='archipelago_links'?portalName(state,e.from):'portail')+' '+e.from+' ⇄ '+e.to;
  case 'castle':return 'Roque : tour '+e.rookFrom+' → '+e.rookTo;
  case 'forfeit':return campName(e.seat)+' abandonne';
  case 'eliminated':return campName(e.seat)+' éliminé · '+(e.reason==='forfeit'?'Abandon':'Mat')+', pièces restantes neutralisées';
  case 'pass':return campName(e.seat)+' · passe forcée (pat)';
  case 'ep-expired':return 'Possibilité en passant du camp '+campName(e.seat)+' expirée';
  case 'result':return resultLabel(e)+' · '+reasonName(e.reason);
  default:return null;
 }
}

/** Explicit factory for real browser tests with legal engine positions.
 * Production always uses newFourGame; there is no URL or saved-state override.
 */
export function mountFourUI(doc=document,{createGame=newFourGame}={}){
 const $=id=>doc.getElementById(id);
 const el=(tag,cls='',text='')=>{const x=doc.createElement(tag);if(cls)x.className=cls;if(text)x.textContent=text;return x;};
 let state=null,config=null,legal=[],source=null,last=[],focusSquare=null,pending=null,confirmAction=null,initialPly=0;
 let allLegal=[],selectedSpell=null,arsenalSignature='',castSignature='';
 let networkCapabilities=null,capabilityGeneration=0,kitChoiceRoom=null;
 let online=false,remote=null,networkView={busy:false,pending:false,saved:false};
 const result=()=>online?remote?.result:fourOutcome(state);
 const buttons=new Map();
 const board=$('four-board'),actionDialog=$('four-action-dialog'),confirmDialog=$('four-confirm');
 const tornadoMotion=createTornadoMotion(board,{getSquare:s=>buttons.get(s),getPiece:b=>b.querySelector('.four-unit')});
 const ultimateMotion=createUltimateMotion(board,{getSquare:s=>buttons.get(s),getPiece:b=>b.querySelector('.four-unit')});
 const batchMotion=createUltimateBatchMotion(board,{getSquare:s=>buttons.get(s),getPiece:b=>b.querySelector('.four-unit'),getPieceSquare:id=>{const hits=[...buttons].filter(([,b])=>b.querySelector('.four-unit')?.dataset.vfxPieceId===id);return hits.length>1?null:hits[0]?.[0];},getSeatBadge:seat=>$('camp-'+seat),signatures:FOUR_VISUAL_REGISTRY.signatures});
 const ultimateCursor=createUltimateBatchCursor({signatures:FOUR_VISUAL_REGISTRY.signatures});let visualSession=0,visualSeq=0;
 function resetVisual(round=0,seq=0){ultimateCursor.reset({session:++visualSession,round,seq});visualSeq=seq;}
 function playUltimate(before,after,events,intent,round=0,seq=++visualSeq){const actor=before?.turn;let proved=[];try{proved=deriveCommittedVisuals({board:'four',view:'live',committed:true,actor,before,after,events,intent,previousSeq:seq-1,nextSeq:seq},FOUR_VISUAL_REGISTRY);}catch{}const batch=ultimateCursor.acceptBatch({session:visualSession,round,seq,committed:true,actor},proved);batchMotion.playBatch(batch.filter(e=>!Object.hasOwn(PILOT_VISUAL_SIGNATURES,e.spellId)));const e=batch.find(e=>Object.hasOwn(PILOT_VISUAL_SIGNATURES,e.spellId));if(!e)return;const tornado=e.effects.find(x=>x.kind==='tornado');if(tornado)tornadoMotion.play(tornado);else ultimateMotion.play(e);}
 const hint=text=>$('four-hint').textContent=text;

 // Extra experimental maps become selectable only if the tested engine
 // explicitly exports their descriptor. Otherwise they stay concepts.
 for(const topology of ['ring','archipelago','archipelago_links','fortified','expedition','island_deployment']){
  if(!FOUR_TOPOLOGIES.includes(topology)||!FOUR_MAPS[topology])continue;
  const meta=maps[topology],label=el('label','choice map-choice'),input=el('input');input.type='radio';input.name='four-map';input.value=topology;
  const body=el('span','choice-body'),icon=el('span','map-icon '+meta.icon);icon.setAttribute('aria-hidden','true');
  if(meta.formation||meta.preview){
   const initial=newFourGame({topology,mode:'ffa',firstSeat:'s'});
   icon.classList.add('spawn-preview');
   for(let y=FOUR_SIZE;y>=1;y--)for(let x=0;x<FOUR_SIZE;x++){
    const square=coord(x,y),tile=el('span','mini-cell');tile.dataset.cell=fourCell(initial,square);
    if(initial.board[square])tile.dataset.seat=initial.board[square].seat;
    if(portalAt(initial,square))tile.classList.add('relay');
    if(isLongRelay(initial,square))tile.classList.add('relay-long');
    icon.append(tile);
   }
  }
  body.append(icon,el('span','eyebrow',meta.formation?'FORMATION '+meta.formation+' // EXPÉRIMENTALE':'TOPOLOGIE EXPÉRIMENTALE'),el('strong','',meta.name),el('span','',meta.desc+(meta.formation?' '+meta.rule+'.':'')));label.append(input,body);$('four-map-choices').append(label);
  doc.querySelector('[data-concept="'+topology+'"]')?.remove();
 }
 for(const seat of FOUR_SEATS){
  const label=el('label','',campName(seat)),select=el('select');select.id='four-kit-'+seat;
  for(const [id,meta] of Object.entries(FOUR_STARTER_KITS)){const o=el('option','',meta.name);o.value=id;select.append(o);}
  select.value=({s:'mag',e:'volt',n:'excalibur',w:'mag'})[seat];label.append(select);$('four-kit-choices').append(label);
 }
 for(const [id,meta] of Object.entries(FOUR_STARTER_KITS)){const o=el('option','',meta.name);o.value=id;$('four-room-kit-select').append(o);}
 function setupRules(){const starters=selectedValue(doc,'four-ruleset')==='starters';$('four-kit-choices').hidden=!starters;}
 for(const input of doc.querySelectorAll('input[name=four-ruleset]'))input.addEventListener('change',setupRules);
 function focusAt(s,{scroll=true}={}){
  const button=buttons.get(s);if(!button)return false;
  buttons.get(focusSquare)?.setAttribute('tabindex','-1');focusSquare=s;button.tabIndex=0;
  button.focus({preventScroll:true});if(scroll)button.scrollIntoView({block:'nearest',inline:'nearest'});
  inspect(s);return true;
 }
 function firstActionSquare(){return legal[0]?.from||buttons.keys().next().value||null;}
 function buildBoard(){
  tornadoMotion.cancel();ultimateMotion.cancel();batchMotion.cancel();board.replaceChildren();buttons.clear();
  for(let y=FOUR_SIZE;y>=1;y--){
   const row=el('div','four-row');row.setAttribute('role','row');row.setAttribute('aria-rowindex',String(FOUR_SIZE-y+1));
   for(let x=0;x<FOUR_SIZE;x++){
    const s=coord(x,y),cell=el('div','four-cell'+((x+y)%2?' dark':'')),kind=fourCell(state,s);
    if(kind==='void'){
     cell.classList.add('void');cell.setAttribute('aria-hidden','true');cell.setAttribute('role','presentation');row.append(cell);continue;
    }
    cell.setAttribute('role','gridcell');cell.setAttribute('aria-colindex',String(x+1));cell.setAttribute('aria-selected','false');
    const button=el('button','four-square');button.type='button';button.dataset.square=s;button.tabIndex=-1;
    button.addEventListener('focus',()=>{buttons.get(focusSquare)?.setAttribute('tabindex','-1');focusSquare=s;button.tabIndex=0;inspect(s);});
    button.addEventListener('click',e=>chooseSquare(s,e.detail===0));cell.append(button);row.append(cell);buttons.set(s,button);
   }board.append(row);
  }
  focusSquare=firstActionSquare();if(focusSquare)buttons.get(focusSquare).tabIndex=0;
 }
 function inspect(s){
  if(!state||!buttons.has(s))return;
  const p=state.board[s],kind=fourCell(state,s),portal=portalAt(state,s),cluster=clusterAt(state,s);
  const label=p?typeName(p)+' · '+(p.seat===null?'Statue neutre':campName(p.seat)):
   kind==='obstacle'?'Rempart '+cornerNames[cluster]+' · '+state.obstacles[cluster]+'/2 résistance':'Case libre';
  $('four-inspection').textContent=s+' · '+label+(portal?' · '+portalDescription(state,s):'');
 }
 function describeAction(a){
  const items=[];
  if(a.kind==='spell')items.push(spellName(a.spellId));
  else if(a.kind==='breach')items.push('Frapper le rempart');
  else if(a.kind==='teleport')items.push(state.topology==='archipelago_links'?'Traverser : '+portalName(state,a.from):'Traverser le portail');
  else if(a.enPassant){
   const prey=Object.entries(state.ep||{}).find(([,record])=>record.pawnId===a.enPassant);
   items.push('Prendre en passant'+(prey?' · '+campName(prey[0])+' '+prey[1].square:''));
  }else if(a.promotion)items.push('Promouvoir');
  else items.push(state.board[a.to]?'Capturer':'Déplacer');
  if(a.promotion)items.push(types[a.promotion]);
  return items.join(' · ');
 }
 function targetsFor(s){return source?legal.filter(a=>a.from===source&&a.to===s):[];}
 function drawBoard(checks,outcome){
  const sources=new Set(legal.map(a=>a.from));
  const targets=new Map();if(source)for(const a of legal.filter(a=>a.from===source)){
   if(!targets.has(a.to))targets.set(a.to,[]);targets.get(a.to).push(a);
  }
  for(const [s,b] of buttons){
   const p=state.board[s],kind=fourCell(state,s),cluster=clusterAt(state,s),portal=portalAt(state,s),offers=targets.get(s)||[];
   b.className='four-square';b.dataset.cell=kind;b.dataset.seat=p?.seat??(p?'neutral':'');b.dataset.piece=p?.type??'';
   b.dataset.hp=kind==='obstacle'?String(state.obstacles[cluster]):'';
   b.classList.toggle('obstacle',kind==='obstacle');b.classList.toggle('breached',Boolean(cluster&&state.obstacles[cluster]===0));b.classList.toggle('portal',Boolean(portal));
   b.classList.toggle('portal-long',Boolean(portal&&isLongRelay(state,s)));
   b.classList.toggle('portal-refuge',Boolean(portal&&state.topology==='archipelago_links'&&!isLongRelay(state,s)));
   b.classList.toggle('can-source',!source&&sources.has(s));b.classList.toggle('spell-source',Boolean(selectedSpell)&&sources.has(s));b.classList.toggle('selected',source===s);
   b.classList.toggle('target',offers.length>0);b.classList.toggle('spell-target',offers.some(a=>a.kind==='spell'));b.classList.toggle('breach',offers.some(a=>a.kind==='breach'));b.classList.toggle('teleport',offers.some(a=>a.kind==='teleport'));b.classList.toggle('capture',offers.some(a=>a.enPassant||a.kind==='move'&&p));
   b.classList.toggle('last',last.includes(s));b.classList.toggle('check',Boolean(p?.type==='k'&&checks.has(p.seat)));
   b.parentElement.setAttribute('aria-selected',String(source===s));
   b.dataset.legal=offers.map(a=>a.kind).join(',');b.dataset.portal=portal||'';b.dataset.portalType=portal?(state.topology==='archipelago_links'?(isLongRelay(state,s)?'long':'refuge'):'portal'):'';
   if(outcome)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled');
   const desc=[s,kind==='obstacle'?'Rempart '+cornerNames[cluster]+' '+state.obstacles[cluster]+'/2 résistance':p?typeName(p)+' '+(p.seat===null?'statue neutre':campName(p.seat)):'case libre'];
   if(portal)desc.push(portalDescription(state,s));
   if(p?.type==='k'&&checks.has(p.seat))desc.push('en échec');
   const fx=p&&state.effects?.[p.id];if(fx?.blind&&Object.keys(fx.blind).length)desc.push('aveuglée');if(fx?.parade&&Object.keys(fx.parade).length)desc.push('parade contre les pions');
   if(source===s)desc.push('source choisie');else if(!source&&sources.has(s))desc.push('source jouable');
   if(offers.length)desc.push('cible autorisée : '+offers.map(describeAction).join(' ou '));
   b.setAttribute('aria-label',desc.join(' · '));b.title=desc.join(' · ');
   const visuals=[];
   const x=FOUR_FILES.indexOf(s[0]),y=Number(s.slice(1));
   // Coordinates on each edge of the playable area, plus the active choices.
   if(source===s||offers.length||x===0||x===FOUR_SIZE-1||y===1||y===FOUR_SIZE||fourCell(state,coord(x-1,y))==='void'||fourCell(state,coord(x+1,y))==='void'||fourCell(state,coord(x,y-1))==='void'||fourCell(state,coord(x,y+1))==='void'){
    const c=el('small','coord',s);c.setAttribute('aria-hidden','true');visuals.push(c);
   }
   if(kind==='obstacle'){const hp=el('span','wall-hp',state.obstacles[cluster]+'/2');hp.setAttribute('aria-hidden','true');visuals.push(hp);}
   if(portal){const icon=el('span','portal-mark',state.topology==='archipelago_links'?(isLongRelay(state,s)?'L':'R'):'⇄');icon.setAttribute('aria-hidden','true');visuals.push(icon);}
   if(p){
    const unit=el('span','four-unit',glyph[p.type]||'?');unit.dataset.seat=p.seat??'neutral';unit.dataset.vfxPieceId=p.id;unit.setAttribute('aria-hidden','true');
    const tag=el('span','unit-camp',camps[p.seat]?.letter||'Ø');unit.append(tag);visuals.push(unit);if(fx?.blind&&Object.keys(fx.blind).length)visuals.push(el('span','effect-mark blind-mark','A'));if(fx?.parade&&Object.keys(fx.parade).length)visuals.push(el('span','effect-mark parade-mark','P'));
   }
   b.replaceChildren(...visuals);
  }
  board.dataset.ply=String(state.ply);board.dataset.turn=state.turn??'';
 }
 function powerStatus(seat){return online?(remote?.powers?.[seat]||[]):fourPowerStatus(state,seat);}
 function statusText(power){return power.remaining+'/'+power.uses+' ch · T'+power.unlock+' · CD '+power.cd+' · '+(!power.remaining?'Épuisé':power.unlockWait?'Déblocage dans '+power.unlockWait+' tour(s)':power.wait?'Recharge '+power.wait+' tour(s)':'Disponible');}
 function selectSpell(id){
  selectedSpell=id;source=null;filterLegal();render();
 }
 function filterLegal(){legal=allLegal.filter(a=>selectedSpell?a.kind==='spell'&&a.spellId===selectedSpell:a.kind!=='spell');}
 function renderArsenals(outcome){
  const kits=state.kits;
  $('four-cast').hidden=!kits;$('four-arsenals').hidden=!kits;
  if(!kits){castSignature='';arsenalSignature='';return;}
  const signature=JSON.stringify(kits);
  if(signature!==arsenalSignature){
   arsenalSignature=signature;
   $('four-arsenals').replaceChildren(...FOUR_SEATS.map(seat=>{
    const d=el('details','arsenal'),meta=FOUR_STARTER_KITS[kits[seat]];d.dataset.seat=seat;
    d.append(el('summary','',campName(seat)+' · '+kitName(kits[seat])));
    if(meta){d.append(el('p','',meta.passive));for(const p of meta.spells){const block=el('div','power-info');block.append(el('strong','',p.name),el('p','',p.desc));const status=el('small');status.id='four-power-'+seat+'-'+p.id;block.append(status);d.append(block);}}
    return d;
   }));
  }
  for(const seat of FOUR_SEATS)for(const p of FOUR_STARTER_KITS[kits[seat]]?.spells||[]){const node=$('four-power-'+seat+'-'+p.id),status=powerStatus(seat).find(s=>s.id===p.id);node.textContent=status?statusText(status):'Camp éliminé';}
  const turn=state.turn,meta=FOUR_STARTER_KITS[kits[turn]],castKey=turn+':'+kits[turn];
  $('cast-title').textContent='Actions · '+campName(turn)+' · '+kitName(kits[turn]);
  if(castSignature!==castKey){
   castSignature=castKey;
   const move=el('button','','Déplacement / terrain');move.type='button';move.id='four-cast-move';move.addEventListener('click',()=>selectSpell(null));
   $('four-cast-buttons').replaceChildren(move,...(meta?.spells||[]).map(p=>{const b=el('button');b.type='button';b.dataset.spellId=p.id;b.addEventListener('click',()=>selectSpell(p.id));return b;}));
   doc.querySelector('#four-arsenals [data-seat="'+turn+'"]')?.setAttribute('open','');
  }
  const locked=Boolean(outcome)||online&&(remote.localSeat!==turn||networkView.busy||networkView.pending);
  $('four-cast-move').disabled=locked;$('four-cast-move').setAttribute('aria-pressed',String(!selectedSpell));
  for(const b of $('four-cast-buttons').querySelectorAll('[data-spell-id]')){
   const power=powerStatus(turn).find(s=>s.id===b.dataset.spellId);
   if(!power)continue;
   const hasLegal=allLegal.some(a=>a.kind==='spell'&&a.spellId===power.id);
   b.textContent=power.name+' · '+statusText(power)+(power.remaining&&!power.wait&&!locked&&!hasLegal?' · Aucune cible légale':'');
   b.disabled=locked||!hasLegal;
   b.setAttribute('aria-pressed',String(selectedSpell===power.id));
  }
  $('four-cast-desc').textContent=selectedSpell?meta?.spells.find(p=>p.id===selectedSpell)?.desc||'':'Sélectionne un pouvoir disponible, ou effectue une action classique. Un pouvoir consomme un tour.';
 }
 function updateHint(){
  const outcome=result();
  hint(outcome?'Bataille terminée. Observe le plateau ou rejoue.':online&&(remote.localSeat!==state.turn||networkView.busy||networkView.pending)?'Attends ton tour ou la confirmation de l’arbitre.':source?'Source : '+source+' · Choisis une cible indiquée.':selectedSpell?'Choisis une origine indiquée pour '+spellName(selectedSpell)+'.':'Choisis une pièce jouable du camp '+campName(state.turn)+'.');
 }
 function render(){
  tornadoMotion.cancel();ultimateMotion.cancel();batchMotion.cancel();
  $('four-links-legend').hidden=state.topology!=='archipelago_links';
  const outcome=result(),checks=new Set(state.active.filter(c=>fourIsCheck(state,c)));
  for(const seat of FOUR_SEATS){
   const card=$('camp-'+seat),meta=camps[seat],active=state.active.includes(seat),isTurn=!outcome&&state.turn===seat;card.dataset.vfxSeat=seat;
   card.classList.toggle('active',isTurn);card.classList.toggle('inactive',!active);
   const name=el('h3'),mark=el('span','camp-symbol',meta.mark);mark.setAttribute('aria-hidden','true');name.append(mark,doc.createTextNode(meta.name));
   const pieces=Object.values(state.board).filter(p=>p.seat===seat).length;
   const status=!active?'Éliminé · statues neutres':checks.has(seat)?(isTurn?'Au trait · Échec !':'En échec'):isTurn?'Au trait':'En attente';
   card.replaceChildren(name,el('p','camp-status',status),el('p','',pieces+' pièce'+(pieces===1?'':'s')+' · '+state.turns[seat]+' tour'+(state.turns[seat]===1?'':'s')+(state.mode==='teams'?' · Équipe '+meta.team:'')));
  }
  drawBoard(checks,outcome);renderArsenals(outcome);
  $('four-turn').dataset.seat=state.turn??'';
  $('four-turn').textContent=outcome?resultLabel(outcome):(online?'Ton camp : '+campName(remote.localSeat)+' · ':'')+'Au trait : '+campName(state.turn)+(state.mode==='teams'?' · Équipe '+camps[state.turn].team:'')+(checks.has(state.turn)?' · Échec !':'');
  $('four-result').hidden=!outcome;
  if(outcome){$('four-result-title').textContent=resultLabel(outcome);$('four-result-detail').textContent=reasonName(outcome.reason)+' · '+state.ply+' action'+(state.ply===1?'':'s');}
  $('four-count').textContent=state.ply+' action'+(state.ply===1?'':'s');
  $('four-reset-selection').disabled=!source||Boolean(outcome);
  updateHint();
  if(focusSquare)inspect(focusSquare);
 }
 function refreshLegal(){selectedSpell=null;allLegal=fourOutcome(state)?[]:fourLegalActions(state);filterLegal();}
 function appendLog(events){
  const rows=events.map(e=>eventText(e,state)).filter(Boolean);if(!rows.length)return;
  const li=el('li');li.append(el('strong','',String(state.ply)+'. '),doc.createTextNode(rows.join(' · ')));$('four-log').append(li);
 }
 function commit(action,keyboard){
  if(!state||result())return;
  if(online){if(networkView.busy||networkView.pending)return;network.command('SUBMIT_ACTION',{intent:action,expectedSeq:remote.seq});return;}
  const before=state,outcome=applyFourAction(state,action);
  if(!outcome.ok){hint('Action refusée par le moteur. Choisis une cible autorisée.');return;}
  state=outcome.state;source=null;last=[action.from,action.to];refreshLegal();appendLog(outcome.events||[]);render();playUltimate(before,state,outcome.events||[],action);
  if(keyboard&&!fourOutcome(state))focusAt(firstActionSquare());else focusAt(buttons.has(action.to)?action.to:firstActionSquare(),{scroll:false});
 }
 function pickAlternative(offers){
  pending=offers;
  const choices=$('four-action-choices');choices.replaceChildren();
  for(const action of offers){
   const b=el('button','',describeAction(action));b.type='button';b.dataset.kind=action.kind;if(action.promotion)b.dataset.promotion=action.promotion;if(action.enPassant)b.dataset.enPassant=action.enPassant;
   b.addEventListener('click',e=>{pending=null;actionDialog.close();commit(action,e.detail===0);});choices.append(b);
  }
  $('four-action-title').textContent=offers.every(a=>a.promotion)?'Choisir la promotion':'Choisir l’action';
  actionDialog.showModal();
 }
 function cancelSelection(){if(!source)return;source=null;render();}
 function chooseSquare(s,keyboard){
  if(!state||!buttons.has(s)||actionDialog.open||confirmDialog.open)return;
  inspect(s);
  if(result()||online&&(networkView.busy||networkView.pending||remote.localSeat!==state.turn))return;
  if(source===s){cancelSelection();return;}
  const offers=targetsFor(s);
  if(offers.length===1){commit(offers[0],keyboard);return;}
  if(offers.length>1){pickAlternative(offers);return;}
  if(legal.some(a=>a.from===s)){source=s;render();return;}
  if(source){hint('Cible indisponible. Choisis une des cases indiquées ou annule le choix.');return;}
  const p=state.board[s];
  if(selectedSpell){hint('Origine indisponible pour '+spellName(selectedSpell)+'.');return;}
  hint(p?.seat===state.turn?'Aucune action légale pour cette pièce.':selectedSpell?'Choisis une origine indiquée pour '+spellName(selectedSpell)+'.':'Choisis une pièce jouable du camp '+campName(state.turn)+'.');
 }
 function showFormation(id,topology){
  const node=$(id),note=formationNote(topology);node.textContent=note;node.hidden=!note;
 }
 function start(configuration){
  online=false;remote=null;$('four-local-footer').hidden=false;$('four-rematch').hidden=false;
  let next;try{next=createGame(configuration);}catch{const message='Le moteur n’a pas pu créer cette bataille.';if($('four-game').hidden)$('four-load').textContent=message;else hint(message);return;}
  state=next;resetVisual();config=Object.freeze({...configuration});initialPly=state.ply;source=null;pending=null;last=[];confirmAction=null;refreshLegal();
  $('four-log').replaceChildren();$('four-setup').hidden=true;$('four-game').hidden=false;
  $('four-config').textContent=(state.mode==='teams'?'2V2 · Sud/Nord contre Est/Ouest':'1V1V1V1 · Chacun pour soi')+' / '+topologyName(state.topology)+' / Premier : '+campName(configuration.firstSeat);
  showFormation('four-formation',state.topology);buildBoard();render();$('game-title').focus();
 }
 function readSetup(){
  const first=$('four-first').value;
  return {mode:selectedValue(doc,'four-mode'),topology:selectedValue(doc,'four-map'),firstSeat:first==='random'?FOUR_SEATS[Math.floor(Math.random()*FOUR_SEATS.length)]:first,...(selectedValue(doc,'four-ruleset')==='starters'?{kits:Object.fromEntries(FOUR_SEATS.map(s=>[s,$('four-kit-'+s).value]))}:{})};
 }
 function goSetup(){
  tornadoMotion.cancel();ultimateMotion.cancel();batchMotion.cancel();online=false;remote=null;network.pause();capabilityGeneration++;$('four-private').hidden=true;$('four-local-footer').hidden=false;$('four-rematch').hidden=false;
  state=null;source=null;legal=[];pending=null;last=[];buttons.clear();board.replaceChildren();$('four-game').hidden=true;$('four-setup').hidden=false;
  $('setup-title').focus();$('four-load').textContent='Moteur classique disponible. Choisis un mode et une carte.';
 }
 function requestChange(callback){
  if(state&&state.ply>initialPly&&!fourOutcome(state)){$('four-confirm-title').textContent='Terminer cette bataille ?';$('four-confirm-detail').textContent='La partie locale actuelle sera perdue.';confirmAction=callback;confirmDialog.showModal();}
  else callback();
 }
 function askRemote(title,detail,callback){
  $('four-confirm-title').textContent=title;$('four-confirm-detail').textContent=detail;confirmAction=callback;confirmDialog.showModal();
 }
 function roomStatus(){
  const v=networkView,r=remote,my=r?.seats.find(s=>s.seat===r.localSeat),locked=v.busy||v.pending;
  $('four-admission').hidden=v.saved;
  const starters=selectedValue(doc,'four-ruleset')==='starters',supports=networkCapabilities?.rulesets?.includes('starters');
  $('four-private-create').disabled=locked||starters&&!supports;
  $('four-private-join').disabled=locked;
  $('four-private-ruleset').textContent=starters?(supports?'Création expérimentale : starters à choisir au salon.':'Création starters indisponible sur cet arbitre. Reviens en mode classique ou rejoins un salon par son code.'):'Création classique, sans pouvoirs.';

  $('four-room').hidden=!r;
  $('four-network-retry').hidden=!v.pending;$('four-network-retry').disabled=v.busy;
  $('four-network-refresh').hidden=!v.roomCode;$('four-network-refresh').disabled=v.busy;
  $('four-network-forget').hidden=!v.saved;$('four-network-forget').disabled=v.busy;
  $('four-private-back').disabled=v.busy;
  if(!r){$('four-room-kit').hidden=true;kitChoiceRoom=null;return;}
  showFormation('four-room-formation',r.topology);
  $('four-room-title').textContent='Salon '+r.roomCode+' · Manche '+r.round;
  $('four-room-info').textContent='Ton camp : '+campName(r.localSeat)+' · '+topologyName(r.topology)+' · '+(r.ruleset==='starters'?'Starters expérimentaux':'Classique')+' · '+({lobby:'Préparation',playing:'Partie en cours',finished:'Partie terminée',cancelled:'Salon annulé'}[r.status]);
  $('four-room-seats').replaceChildren(...r.seats.map(s=>el('li','',campName(s.seat)+(s.seat===r.localSeat?' (toi)':'')+(r.ruleset==='starters'&&s.occupied?' · '+(s.kit?kitName(s.kit):'Warframe à choisir'):'')+' · '+(!s.occupied?'Libre':r.status==='finished'?(s.rematch?'Revanche acceptée':'Revanche en attente'):s.ready?'Prêt':'Connecté'))));
  for(const [id,visible] of [['four-ready',r.status==='lobby'],['four-rematch-online',r.status==='finished'&&r.game&&r.result?.type!=='cancelled'],['four-abandon',r.status==='playing'&&r.game?.active.includes(r.localSeat)],['four-cancel-room',r.status==='lobby'&&r.localSeat==='s'],['four-leave-room',r.status==='lobby'&&r.localSeat!=='s']]){
   const b=$(id);b.hidden=!visible;b.disabled=locked;
  }
  const choosing=r.ruleset==='starters'&&r.status==='lobby';
  $('four-room-kit').hidden=!choosing;
  if(choosing){
   const select=$('four-room-kit-select'),key=r.roomCode+':'+r.round+':'+(my?.kit||'');
   if(kitChoiceRoom!==key){kitChoiceRoom=key;select.value=my?.kit||'';}
   select.disabled=locked;
   const candidate=select.value;
   $('four-room-kit-save').disabled=locked||!candidate||candidate===my?.kit;
   $('four-room-kit-info').textContent=candidate?FOUR_STARTER_KITS[candidate].passive:'Choisis puis valide ton starter avant de te déclarer prêt.';
   $('four-ready').disabled=locked||!my?.kit||candidate!==my.kit;
  }else kitChoiceRoom=null;
  $('four-ready').textContent=my?.ready?'Annuler prêt':'Prêt';
  $('four-rematch-online').textContent=my?.rematch?'Retirer la demande':'Demander une revanche';
 }
 function receiveRemote(next){
  const before=remote,priorState=state;remote=next;online=true;
  const rebuilt=!state||before?.roomCode!==next.roomCode||before?.round!==next.round||state.topology!==next.topology;
  if(next.status!=='playing'&&next.status!=='finished'||!next.game){
   tornadoMotion.cancel();ultimateMotion.cancel();batchMotion.cancel();if(actionDialog.open)actionDialog.close();state=null;source=null;legal=[];pending=null;$('four-game').hidden=true;roomStatus();return;
  }
  if(rebuilt||before?.seq!==next.seq){selectedSpell=null;
   if(actionDialog.open)actionDialog.close();source=null;pending=null;last=next.lastEvent?[next.lastEvent.intent?.from,next.lastEvent.intent?.to].filter(Boolean):[];
  }
  state=next.game;allLegal=next.legal||[];filterLegal();config={mode:next.mode,topology:next.topology,firstSeat:next.firstSeat};
  $('four-game').hidden=false;$('four-local-footer').hidden=true;$('four-rematch').hidden=true;
  $('four-config').textContent='SALON PRIVÉ / '+topologyName(state.topology)+' / Manche '+next.round;
  showFormation('four-formation',state.topology);
  if(rebuilt){$('four-log').replaceChildren();buildBoard();}
  if(next.lastEvent&&(rebuilt||before?.seq!==next.seq)){
   if(next.seq>(rebuilt?0:before?.seq??0)+1)$('four-log').append(el('li','','Des événements précédents ne sont pas détaillés dans le journal local.'));
   appendLog(next.lastEvent.events||[]);
  }
  render();if(!rebuilt&&before?.seq+1===next.seq&&next.lastEvent?.seq===next.seq&&next.lastEvent.seat===priorState?.turn&&next.roomVersion>before.roomVersion){playUltimate(priorState,state,next.lastEvent.events,next.lastEvent.intent,next.round,next.seq);}else if(rebuilt||before?.seq!==next.seq)resetVisual(next.round,next.seq);roomStatus();
 }
 const network=createFourNetwork({
  onSnapshot:receiveRemote,onStatus:text=>$('four-network-status').textContent=text,
  onState:v=>{const wasLocked=networkView.busy||networkView.pending;networkView=v;if(!v.saved&&remote){tornadoMotion.cancel();ultimateMotion.cancel();batchMotion.cancel();if(actionDialog.open)actionDialog.close();remote=null;state=null;legal=[];source=null;$('four-game').hidden=true;}roomStatus();if(state&&online&&(wasLocked!==(v.busy||v.pending))){updateHint();renderArsenals(result());}}
 });
 function openPrivate(){
  online=true;$('four-setup').hidden=true;$('four-private').hidden=false;$('four-private-availability').textContent='Arbitre expérimental sur cet appareil.';
  network.resume();$('private-title').focus();
  networkCapabilities=null;roomStatus();const generation=++capabilityGeneration;
  network.capabilities().then(c=>{if(online&&generation===capabilityGeneration){networkCapabilities=c;roomStatus();}}).catch(()=>{});

 }
 $('four-private-open').addEventListener('click',openPrivate);
 $('four-private-create').addEventListener('click',()=>{const {mode,topology,kits}=readSetup();if(kits&&!networkCapabilities?.rulesets?.includes('starters'))return;network.create(mode,topology,kits?'starters':'classic');});
 $('four-private-join').addEventListener('click',()=>network.join($('four-private-code').value.trim().toUpperCase()));
 $('four-network-retry').addEventListener('click',()=>network.retry());
 $('four-network-refresh').addEventListener('click',()=>network.refresh());
 $('four-private-back').addEventListener('click',goSetup);
 $('four-network-forget').addEventListener('click',()=>askRemote('Oublier le siège ?','Sans ce jeton, cet onglet ne pourra plus reprendre ce siège. Cela ne vaut pas abandon.',()=>{network.forget();}));
 $('four-room-kit-select').addEventListener('change',roomStatus);
 $('four-room-kit-save').addEventListener('click',()=>network.command('SET_KIT',{kit:$('four-room-kit-select').value}));
 $('four-ready').addEventListener('click',()=>network.command('SET_READY',{ready:!remote.seats.find(s=>s.seat===remote.localSeat).ready}));
 $('four-rematch-online').addEventListener('click',()=>network.command('SET_REMATCH',{accept:!remote.seats.find(s=>s.seat===remote.localSeat).rematch}));
 $('four-abandon').addEventListener('click',()=>askRemote('Abandonner ?','Le forfait sera transmis à tous les joueurs.',()=>network.command('ABANDON',{expectedSeq:remote.seq})));
 $('four-leave-room').addEventListener('click',()=>askRemote('Libérer ton siège ?','Ta place et ton accès à ce salon seront libérés. Les autres joueurs pourront rester et un nouveau joueur pourra te remplacer.',()=>network.command('LEAVE_LOBBY')));
 $('four-cancel-room').addEventListener('click',()=>askRemote('Annuler le salon ?','Tous les sièges seront libérés.',()=>network.command('CANCEL_LOBBY')));
 $('four-copy').addEventListener('click',async()=>{const url=new URL(location.href);url.search='?room='+remote.roomCode;url.hash='';try{await navigator.clipboard.writeText(url.href);$('four-network-status').textContent='Lien local copié.';}catch{$('four-network-status').textContent='Code à partager : '+remote.roomCode;}});
 if(isLoopback(location)){
  $('four-private-open').disabled=false;$('four-private-availability').textContent='Prototype réseau local, non déployé.';
  const invitation=new URLSearchParams(location.search).get('room');
  if(invitation&&/^[A-F0-9]{16}$/.test(invitation)){$('four-private-code').value=invitation;openPrivate();}
  else{try{if(sessionStorage.getItem('echiquier-du-neant.four.private.v1'))openPrivate();}catch{}}
 }
 $('four-start').addEventListener('click',()=>start(readSetup()));
 $('four-restart').addEventListener('click',()=>requestChange(()=>start(config)));
 $('four-change').addEventListener('click',()=>requestChange(goSetup));
 $('four-rematch').addEventListener('click',()=>start({...config,firstSeat:FOUR_SEATS[(FOUR_SEATS.indexOf(config.firstSeat)+1)%FOUR_SEATS.length]}));
 $('four-reset-selection').addEventListener('click',cancelSelection);
 $('four-overview').addEventListener('click',e=>{
  const overview=board.classList.toggle('overview');e.currentTarget.setAttribute('aria-pressed',String(overview));e.currentTarget.textContent=overview?'Confort tactile':'Vue d’ensemble';
  $('four-view-hint').textContent=overview?'Vue d’ensemble : cases plus petites. Repasse en Confort tactile pour élargir les cibles.':'Sur petit écran, fais défiler le plateau pour conserver des cibles confortables. Utilise Vue d’ensemble pour voir la carte entière.';
 });
 $('four-action-cancel').addEventListener('click',()=>actionDialog.close());
 actionDialog.addEventListener('close',()=>{if(pending){pending=null;if(focusSquare)focusAt(focusSquare,{scroll:false});}});
 $('four-confirm-no').addEventListener('click',()=>confirmDialog.close());
 $('four-confirm-yes').addEventListener('click',()=>{const fn=confirmAction;confirmAction=null;confirmDialog.close();fn?.();});
 confirmDialog.addEventListener('close',()=>{confirmAction=null;});
 board.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||!e.target.matches('button[data-square]'))return;
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!d)return;
  const s=e.target.dataset.square,x=FOUR_FILES.indexOf(s[0])+d[0],y=Number(s.slice(1))+d[1],next=buttons.get(coord(x,y));
  if(!next)return;e.preventDefault();focusAt(next.dataset.square);
 });
 doc.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&state&&!actionDialog.open&&!confirmDialog.open&&selectedSpell&&!source){e.preventDefault();selectSpell(null);$('four-cast-move').focus();return;}
  if(e.key==='Escape'&&state&&!actionDialog.open&&!confirmDialog.open&&source){
   e.preventDefault();cancelSelection();if(focusSquare)focusAt(focusSquare);
  }
 });
 $('four-start').disabled=false;$('four-load').textContent='Moteur classique disponible. Choisis un mode et une carte.';
 // Only the explicit injected fixture factory exposes a commit helper; no URL or saved-state override.
 if(createGame!==newFourGame)return Object.freeze({commitLocalFixture:action=>{if(!online)commit(action,false);}});
}
