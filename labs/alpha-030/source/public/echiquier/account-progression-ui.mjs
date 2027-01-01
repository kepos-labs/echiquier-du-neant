import {FRAMES,FRAME_TIERS,SQ,classifyFrame,anomalyFlags} from './engine.mjs?v=22.0';
import {CONTRACTS,priceFor,kitLevel,mastery,validateProfile} from './progression.mjs?v=22.0';
import {pieceKindLabel} from './presentation.mjs?v=22.0';
import {renderPieceArt} from './art.mjs?v=22.0';
import {AccountError} from './account-client.mjs?v=24.0.0';
const natural=n=>Number.isSafeInteger(n)&&n>=0,record=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const square=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);
const validFrame=id=>typeof id==='string'&&Object.hasOwn(FRAMES,id);
const validIntent=i=>record(i)&&Object.keys(i).every(k=>['kind','from','to','promotion','spellId'].includes(k))&&typeof i.from==='string'&&typeof i.to==='string'&&i.from.length>0&&i.to.length>0&&i.from.length<=256&&i.to.length<=256&&(i.kind==='move'?square(i.from)&&square(i.to)&&i.spellId===undefined&&(i.promotion===undefined||['q','r','b','n','p'].includes(i.promotion)):i.kind==='spell'&&typeof i.spellId==='string'&&i.spellId.length>0&&i.spellId.length<=64&&i.promotion===undefined);
export function validateProgressionSnapshot(s){
 try{
  if(!record(s)||!record(s.profile))throw Error();
  validateProfile(s.profile);if(s.profile.revision!==undefined&&!natural(s.profile.revision))throw Error();
  const m=s.match;if(m===null)return s;
  if(!record(m)||typeof m.id!=='string'||!m.id||!validFrame(m.frame)||!validFrame(m.opponent)||![1,2,3].includes(m.kit)||!natural(m.seq)||!['w','b'].includes(m.turn)||!['playing','finished','abandoned','draw_agreed','expired'].includes(m.status)||!Array.isArray(m.legal)||!m.legal.every(validIntent))throw Error();
  if(m.status==='playing'?m.result!==null||m.reward!==null:!record(m.result)||m.legal.length!==0)throw Error();
  if(m.turn!=='w'&&m.legal.length)throw Error();
  const g=m.game;
  if(!record(g)||g.seq!==m.seq||g.toMove!==m.turn||!Array.isArray(g.board)||g.board.length>64||new Set(g.board.map(p=>p.square)).size!==g.board.length||!g.board.every(p=>square(p.square)&&['w','b'].includes(p.color)&&typeof p.type==='string'&&typeof p.logicalKind==='string'&&Array.isArray(p.statuses)&&p.statuses.every(x=>record(x)&&typeof x.label==='string'))||!Array.isArray(g.terrain)||!g.terrain.every(t=>record(t)&&square(t.square)&&typeof t.label==='string')||!Array.isArray(g.offboard)||!record(g.players)||!['w','b'].every(c=>record(g.players[c])&&g.players[c].frame===(c==='w'?m.frame:m.opponent)&&Array.isArray(g.players[c].spells)&&Array.isArray(g.players[c].grave)&&Array.isArray(g.players[c].resources)))throw Error();
  const entry=s.profile.ledger.find(e=>e.id===m.id),reward=m.reward;
  if(m.status==='finished'||m.status==='abandoned'){
   const issue=m.status==='abandoned'?'abandon':m.result.type==='draw'?'draw':m.result.winner==='w'?'win':m.result.winner==='b'?'loss':null;
   const fields=['id','frame','result','day','total','rounds'],parts=['base','affinity','firstWin','contracts'];
   if(!entry||!record(reward)||reward.id!==m.id||reward.frame!==m.frame||!issue||reward.result!==issue||typeof reward.day!=='string'||!natural(reward.total)||!natural(reward.rounds)||!fields.every(k=>reward[k]===entry[k])||!record(reward.breakdown)||!record(entry.breakdown)||Object.keys(reward.breakdown).length!==parts.length||Object.keys(entry.breakdown).length!==parts.length||!parts.every(k=>natural(reward.breakdown[k])&&reward.breakdown[k]===entry.breakdown[k])||parts.reduce((sum,k)=>sum+reward.breakdown[k],0)!==reward.total)throw Error();
  }else if(reward!==null||entry)throw Error();
  return s;
 }catch{throw new AccountError('BAD_RESPONSE');}
}
const modeOf=i=>i.kind==='move'?'move':'spell:'+i.spellId;
export const actionModes=legal=>[...new Set(legal.map(modeOf))];
export const choiceSources=(legal,mode)=>[...new Set(legal.filter(i=>modeOf(i)===mode).map(i=>i.from))];
export const choiceTargets=(legal,mode,source)=>legal.filter(i=>modeOf(i)===mode&&i.from===source);
const glyph={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};
const sides={w:'Blancs',b:'Noirs'};
const stages=['','Châssis','Intermédiaire','Majeure'];
const modes={autoportrait:'Autoportrait',spring:'Tremplin',effigy:'Autoportrait',anvil:'Enclume',file:'Colonne',rank:'Rangée',left:'Gauche',right:'Droite',sirius:'Sirius',orion:'Orion',light:'Sanctuaire',blackhole:'Ergosphère',fury:'Fureur',grace:'Grâce',haste:'Hâte',vitality:'Vitalité',slow:'Ralentir',speed:'Accélérer',retreat:'Retraite'};
const safeDecode=s=>{try{return decodeURIComponent(s);}catch{return s;}};
function prettyAnchor(anchor,g){
 if(square(anchor))return anchor.toUpperCase();
 if(anchor==='global')return 'Activation globale';
 if(anchor.startsWith('mode:'))return modes[anchor.slice(5)]||anchor.slice(5);
 const bits=anchor.split(':');
 if(bits[0]==='grave'){
  const id=safeDecode(bits.slice(1).join(':')),piece=g.players.w.grave.find(p=>p.id===id);
  if(piece)return pieceKindLabel(piece.type)+' · '+id.split(':').at(-1).toUpperCase();
 }
 if(bits[0]==='belly'){
  const p=g.offboard.find(p=>p.id===safeDecode(bits[1]));
  return 'Ventre · '+(p?pieceKindLabel(p.logicalKind)+' '+p.origin.toUpperCase():safeDecode(bits[1]))+(bits[2]?' · '+bits[2].toUpperCase():'');
 }
 return bits.map(b=>square(b)?b.toUpperCase():safeDecode(b)).join(' · ');
}
const frameName=id=>FRAMES[id]?.name||id;
function makeHelpers(doc){
 function make(tag,text='',cls=''){const e=doc.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
 function button(id,text,fn,disabled=false){const e=make('button',text);e.type='button';e.id=id;e.disabled=disabled;e.addEventListener('click',fn);return e;}
 function select(id,label,choices,value){const l=make('label',label,'account-field'),e=make('select');e.id=id;e.name=id;l.htmlFor=id;fill(e,choices,value);l.append(e);return {label:l,select:e};}
 function fill(e,choices,value){e.replaceChildren(...choices.map(([id,text])=>{const o=make('option',text);o.value=id;return o;}));if(choices.some(x=>x[0]===value))e.value=value;}
 return {make,button,select,fill};
}
function renderMatch(doc,m,mutate,{readOnly=false}={}){
 const {make,button,select,fill}=makeHelpers(doc),g=m.game;
 const panel=make('section','','account-card account-match');panel.id='accountMatch';
 panel.append(make('h3',frameName(m.frame)+' · '+frameName(m.opponent)),make('p','Partie synchronisée · Kit '+m.kit+'/3 · Action '+m.seq,'code'));
 const playing=m.status==='playing'&&m.turn==='w'&&!readOnly;
 const message=m.status==='playing'?(m.turn==='w'?'À toi de jouer.':'Le Céphalon joue : actualise la partie.'):(m.status==='expired'?'Partie expirée':m.result?.type==='draw'?'Partie nulle':m.result?.winner==='w'?'Victoire':'Défaite')+(m.result?.reason?' · '+m.result.reason:'');
 const progressNotice=make('p',message);progressNotice.setAttribute('role','status');panel.append(progressNotice);
 const board=make('div','','account-board');board.id='accountBoard';board.setAttribute('role','group');board.setAttribute('aria-label','Échiquier de progression, camp Blanc');
 const bySquare=new Map(g.board.map(p=>[p.square,p])),cells=new Map();
 let mode='',source='',target=null,focusSq='e2';
 const legal=playing?m.legal:[];
 const spellName=id=>FRAMES[m.frame]?.spells.find(s=>s.id===id)?.name||id;
 const modeOptions=[['','Choisir un coup ou pouvoir'],...actionModes(legal).map(v=>[v,v==='move'?'Coup classique':spellName(v.slice(6))])];
 const ms=select('accountActionMode','Coup ou pouvoir',modeOptions,''),ss=select('accountActionSource','Origine / mode',[]),ts=select('accountActionTarget','Destination / promotion',[]);
 const confirm=button('accountCommitAction','Confirmer ce coup',()=>{if(!target||!legal.includes(target)||!playing)return;mutate('submit',{matchId:m.id,expectedSeq:m.seq,intent:target});},true);
 function refreshChoices({sources=true,targets=true}={}){
  const origins=choiceSources(legal,mode);
  if(sources)fill(ss.select,[['','Choisir une origine'],...origins.map(s=>[s,prettyAnchor(s,g)])],source);
  const destinations=choiceTargets(legal,mode,source);
  if(targets)fill(ts.select,[['','Choisir une destination'],...destinations.map((a,i)=>[String(i),prettyAnchor(a.to,g)+(a.promotion?' · Promotion '+pieceKindLabel(a.promotion):'')])],target?String(destinations.indexOf(target)):'');
  ss.select.disabled=!mode;ts.select.disabled=!source;confirm.disabled=!target;
  for(const [s,b] of cells){b.classList.toggle('account-source',!source&&origins.includes(s));b.classList.toggle('account-selected',s===source);b.classList.toggle('account-target',destinations.some(i=>i.to===s));b.setAttribute('aria-pressed',String(s===source||target?.to===s));}
 }
 ms.select.disabled=!playing||!legal.length;
 ms.select.addEventListener('change',()=>{mode=ms.select.value;source='';target=null;refreshChoices();});
 ss.select.addEventListener('change',()=>{source=ss.select.value;target=null;refreshChoices({sources:false});});
 ts.select.addEventListener('change',()=>{target=ts.select.value===''?null:choiceTargets(legal,mode,source)[Number(ts.select.value)]??null;refreshChoices({sources:false,targets:false});});
 function pick(s){
  if(!playing)return;
  if(!mode&&actionModes(legal).includes('move')){mode='move';ms.select.value=mode;}
  if(!mode)return;
  const destinations=choiceTargets(legal,mode,source).filter(a=>a.to===s);
  if(source&&destinations.length){target=destinations.length===1?destinations[0]:null;refreshChoices();if(destinations.length>1)ts.select.focus();return;}
  if(choiceSources(legal,mode).includes(s)){source=s===source?'':s;target=null;refreshChoices();}
 }
 for(const sq of SQ){
  const p=bySquare.get(sq),terrain=g.terrain.filter(t=>t.square===sq),off=g.offboard.filter(t=>t.origin===sq&&t.container==='balloon');
  const cell=make('button','','account-square square '+((sq.charCodeAt(0)-97+Number(sq[1]))%2?'dark':''));cell.type='button';cell.dataset.square=sq;cell.tabIndex=sq===focusSq?0:-1;
  cell.classList.toggle('account-last',g.last?.from===sq||g.last?.to===sq);
  const desc=[sq.toUpperCase(),p?pieceKindLabel(p.logicalKind)+' '+sides[p.color]:'Vide',...terrain.map(t=>t.label),...(p?.statuses??[]).map(t=>t.label),...off.map(()=> 'Ballon')];cell.setAttribute('aria-label',desc.join(' · '));
  if(p){
   const el=make('span','','piece');el.setAttribute('aria-hidden','true');renderPieceArt(el,p.logicalKind,p.color,glyph[p.type]??'?');cell.append(el);
  }
  if(terrain.length||p?.statuses.length||off.length)cell.append(make('span',[...terrain,...(p?.statuses??[])].slice(0,2).map(t=>t.icon??'·').join(' ')+(off.length?' ◇':''),'account-effect'));
  if(sq[0]==='a')cell.append(make('span',sq[1],'account-rank'));if(sq[1]==='1')cell.append(make('span',sq[0],'account-file'));
  cell.addEventListener('focus',()=>{cells.get(focusSq)?.setAttribute('tabindex','-1');focusSq=sq;cell.tabIndex=0;});
  cell.addEventListener('keydown',e=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!delta)return;const i=SQ.indexOf(sq),x=i%8+delta[0],y=Math.floor(i/8)+delta[1];if(x<0||x>7||y<0||y>7)return;e.preventDefault();cells.get(SQ[y*8+x])?.focus();});
  cell.addEventListener('click',()=>pick(sq));cells.set(sq,cell);board.append(cell);
 }
 panel.append(board);
 if(playing){
  const choices=make('div','','account-grid account-action');choices.append(ms.label,ss.label,ts.label,confirm);panel.append(choices,make('p','Les possibilités viennent de l’arbitre. Clique sur le plateau ou choisis les origines, modes et destinations dans les menus, puis confirme.','account-note'));
  panel.append(button('accountAbandon','Abandonner la partie (aucun gain)',()=>{if(globalThis.confirm('Abandonner cette partie synchronisée ? Aucun Vestige pour un abandon.'))mutate('abandon',{matchId:m.id,expectedSeq:m.seq});}));
  panel.append(button('accountOfferDraw','Proposer la nulle (aucun gain)',()=>{if(globalThis.confirm('Proposer la nulle au Céphalon ? Aucun Vestige si elle est acceptée.'))mutate('offerDraw',{matchId:m.id,expectedSeq:m.seq});}));
 }else if(m.status==='playing')panel.append(make('p','Aucun coup joueur disponible dans cette position.'));
 if(m.reward){const r=m.reward;panel.append(make('p','+ '+r.total+' Vestiges confirmés par l’arbitre · Base '+r.breakdown.base+' · Affinité '+r.breakdown.affinity+' · Première victoire '+r.breakdown.firstWin+' · Contrats '+r.breakdown.contracts));}
 const decks=make('div','','account-grid');
 for(const c of ['w','b']){
  const p=g.players[c],f=FRAMES[p.frame],card=make('section','','account-card');card.append(make('h4',sides[c]+' · '+f.name),make('p',f.desc));
  for(const slot of p.spells){const spell=f.spells.find(sp=>sp.id===slot.id);if(!spell)continue;const line=make('p',spell.name+' · '+(slot.lockedShop?'Non acquis':slot.unlockWait?'Disponible T'+(p.turn+slot.unlockWait):slot.wait?'CD '+slot.wait:slot.remaining+'/'+slot.maxCharges+' charges'));
   line.title=spell.desc;card.append(line,make('p',spell.desc,'account-note'));}
  if(p.resources.length)card.append(make('p',p.resources.map(x=>typeof x==='object'?[x.label??x.kind??'',x.value??x.count??''].join(' '):String(x)).join(' · ')));
  if(p.grave.length)card.append(make('p','Pièces capturées : '+p.grave.map(x=>pieceKindLabel(x.type)).join(', ')));
  decks.append(card);
 }
 if(g.offboard.length)panel.append(make('p','Hors plateau : '+g.offboard.map(p=>pieceKindLabel(p.logicalKind)+' · '+p.container+' '+p.origin.toUpperCase()).join(' ; ')));
 panel.append(decks);refreshChoices();
 return panel;
}
export function renderAccountProgression(doc,snapshot,mutate){
 const {make,button,select,fill}=makeHelpers(doc),{profile:p,match:m}=validateProgressionSnapshot(snapshot),root=make('div','','account-progression');
 const top=make('div','','account-balance');top.append(make('p','Solde synchronisé','eyebrow'),make('strong',p.balance+' Vestiges'),make('p',mastery(p)+' kits complets · '+Object.keys(p.kits).length+' châssis'));root.append(top);
 if(m)root.append(renderMatch(doc,m,mutate));
 if(!m||m.status!=='playing'){
  const setup=make('section','','account-card');setup.append(make('h3','Affronter le Céphalon'));
  const all=FRAME_TIERS.flatMap(t=>t.keys),eligible=id=>!anomalyFlags(id).length||mastery(p)>=3;
  const owned=all.filter(id=>kitLevel(p,id)>0&&eligible(id)),opponents=all.filter(eligible);
  const w=select('accountWhiteFrame','Ta Warframe',owned.map(id=>[id,frameName(id)+' · Kit '+kitLevel(p,id)+'/3']),m?.frame||'mag');
  const b=select('accountBlackFrame','Adversaire',opponents.map(id=>[id,frameName(id)]),m?.opponent||'volt');
  setup.append(w.label,b.label,make('p','Normal · Même niveau de kit · Déblocages habituels · Aucun réglage client de graine ou récompense.','account-note'),button('accountStartMatch','Lancer le duel synchronisé',()=>mutate('start',{frame:w.select.value,opponent:b.select.value}),!owned.length));root.append(setup);
 }
 const contracts=make('section','','account-card');contracts.append(make('h3','Contrats'));
 for(const c of CONTRACTS){const v=p.contracts[c.id];contracts.append(make('p',c.name+' · '+v.progress+'/'+c.goal+(v.claimed?' · Validé':'')),make('p',c.desc,'account-note'));}
 contracts.append(button('accountRenewContracts','Renouveler les contrats terminés',()=>mutate('renew',{}),!CONTRACTS.some(c=>p.contracts[c.id].claimed)));root.append(contracts);
 const shop=make('section','','account-card');shop.id='accountShop';shop.append(make('h3','Boutique synchronisée'),make('p','Achats validés par le serveur. Aucun achat hors ligne. Les prix et gains restent ceux du jeu.','account-note'));
 const frames=FRAME_TIERS.flatMap(t=>t.keys),pick=select('accountShopFrame','Warframe',frames.map(id=>[id,frameName(id)+' · '+kitLevel(p,id)+'/3']),'mag'),item=make('div');
 const draw=()=>{
  const id=pick.select.value,level=kitLevel(p,id),next=level+1;
  item.replaceChildren(make('p',FRAMES[id].desc));
  if(next>3){item.append(make('p','Kit complet'));return;}
  const price=priceFor(id,next),locked=classifyFrame(id)===5&&next===1&&mastery(p)<3;
  item.append(make('p',stages[next]+' · '+price+' Vestiges'+(next===3?' · Bonus 50':'')+(locked?' · 3 kits complets requis':'')));
  item.append(button('accountPurchase','Acheter : '+stages[next],()=>{if(globalThis.confirm('Confirmer '+stages[next]+' de '+frameName(id)+' pour '+price+' Vestiges ?'))mutate('purchase',{frame:id,stage:next});},locked||p.balance<price));
 };
 shop.append(pick.label,item);pick.select.addEventListener('change',draw);draw();root.append(shop);
 const journal=make('details','','account-card');journal.append(make('summary','Historique synchronisé'));for(const e of p.ledger.slice(-20).reverse())journal.append(make('p',e.day+' · '+frameName(e.frame)+' · '+e.result+' · +'+e.total+' Vestiges'));root.append(journal);
 return root;
}
