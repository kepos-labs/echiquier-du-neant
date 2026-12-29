import {mountMobileHud} from './mobile-hud.mjs?v=22.0';
import {PROFILE_AUTHORITY_ENABLED} from './profile-gates.mjs?v=22.0';
import {cpuAcceptsDraw} from './match-end.mjs?v=22.0';
import {renderPieceArt,artImage,bindPieceTheme} from './art.mjs?v=22.0';
import {snapshotImpactState,deriveImpactEvent,impactArt} from './impact-events.mjs?v=22.0';
import {pieceKind,defyCaptureBlocked} from './terrain.mjs?v=22.0';
import {pieceLabel,pieceKindLabel,refusalHint,actionPreview} from './presentation.mjs?v=22.0';
import {beginMatch,settleMatch,kitLevel,mastery,PROFILE_KEY,noteProfileStorageChange,invalidateProfileMatch,PROFILE_MATCH_CHANGED} from './progression.mjs?v=22.0';
import {bindShop,loadProfile,currentProfile,storageError,profileTransaction,currentProfileRevision} from './shop.mjs?v=22.0';
import {decorateSquare,drawPreview,inspect,addPlayerWidgets,updateRail,resetInspector,inspectAbility,drawOpponentArsenal,powerInfoCard} from './hud.mjs?v=22.0';
import {createAiReplaySession} from './ai-replay.mjs?v=22.0';
import {aiReplayStore,bindAiReplayUi,syncAiReplayUi} from './ai-replay-ui.mjs?v=22.0';
import {bindCpuDifficulty} from './cpu-difficulty-ui.mjs?v=22.0';
import {createDraftOverlays,renderFormationSquares,FORMATION_NOTES} from './draft-overlays.mjs?v=22.0';
import {bindSoloCodex} from './solo-codex.mjs?v=22.0';
import {createTutorialController,tutorialLockPresentation} from './tutorial.mjs?v=22.0';
import {resolveAcademyPower} from './academy-core.mjs?v=22.0';
import {FRAMES,FORMATIONS,FRAME_TIERS,anomalyFlags,SQ,newGame,info,normalMoves,spellActions,playMove,playSpell,outcome,cpuChoice,isCheck,stunnedAt,burnedAt,RES_COST,isSingleSpell,availableSpells,GLOBAL,MODES} from './engine.mjs?v=22.0';
const $=id=>document.getElementById(id);
bindPieceTheme($('pieceTheme'),document);
const pieces={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};
const titles={p:'pion',n:'cavalier',b:'fou',r:'tour',q:'dame',k:'roi'};
const colors={w:'Blancs',b:'Noirs'};
let game=null,mode='cpu',spell=null,source=null,flipped=false,focusSquare='e2',boardButtons=new Map(),pendingPromo=null,timer=null,lastResult=null,available=new Map(),normalAvailable=[],touchCandidate=null,touchConfirmed=null,progressMatch=null,progressRevision=null,settlementKind=null,aiReplay=null,startPending=false,startGeneration=0;
let journey='home',journeyEpoch=0,academyReturnFocus=null,discoveryRematch=null;
function cancelPendingStart(){if(!startPending)return false;startPending=false;startGeneration++;return true;}
let pendingImpact=null,keyboardGlobal=null;
const cpuDifficulty=bindCpuDifficulty({field:$('cpuDifficulty'),track:$('playTrack'),mode:$('mode'),status:$('cpuStatus')});
let cpuEpoch=0;
function stopCpu(){clearTimeout(timer);cpuDifficulty.cancel();cpuEpoch++;}
// Presentation must fail closed without affecting a playable or recorded action.
function impactBefore(){try{return snapshotImpactState(game);}catch{return null;}}
function impactAfter(before,intent){pendingImpact=null;if(!before)return;try{pendingImpact=deriveImpactEvent(before,snapshotImpactState(game),{committed:true,intent});}catch{}}
const SCRIPTED_REPLY=Symbol('tutorial reply');
function commitMove(from,to,promotion,bypass){if(tutorial.isActive()&&bypass!==SCRIPTED_REPLY&&!normalOptions().some(a=>a.from===from&&a.to===to&&a.promotion===promotion))return false;const seat=game.chess.turn(),hadPromo=promotion!==undefined&&normalMoves(game,from).some(m=>m.to===to&&m.promotion===promotion),intent={kind:'move',from,to,...(hadPromo?{promotion}:{})},before=impactBefore();if(!playMove(game,from,to,promotion))return false;impactAfter(before,intent);aiReplay?.recordCommittedAction(game,{seat,intent});return true;}
function commitSpell(id,from,to){if(tutorial.isActive()&&!spellOptions(id).some(a=>a.from===from&&a.to===to))return false;const seat=game.chess.turn(),intent={kind:'spell',spellId:id,from,to},before=impactBefore();if(!playSpell(game,id,from,to))return false;impactAfter(before,intent);aiReplay?.recordCommittedAction(game,{seat,intent});return true;}
function make(tag,cls='',txt=''){let e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e;}
function formation(container,id){renderFormationSquares(container,id,FORMATIONS);}
function powerMeta(sp){return sp.uses+' charge'+(sp.uses>1?'s':'')+(sp.unlock?' · T'+sp.unlock:'')+(sp.cd?' · CD '+sp.cd:sp.uses===1?' · Ultime':' · Sans CD');}
function archiveStream(id,frame,tier){
 const stream=make('div','archive-stream');stream.setAttribute('aria-hidden','true');
 const status=make('div');status.append(make('b','','◆ ARCHIVE AUTHENTIFIÉE '),make('span','archive-cursor'));
 const row=make('div','archive-stream-row');
 for(const line of ['> INDEX // '+id.toUpperCase()+' · '+tier,'> SIGNATURE // '+frame.role.toUpperCase(),'> CANAUX // '+frame.spells.length+' · DOSSIER SYNCHRONISÉ'])row.append(make('span','archive-stream-line',line));
 stream.append(status,row);return stream;
}
const draftOverlays=createDraftOverlays({setupEl:$('setup'),rosterOverview:$('rosterTiers').closest('.roster-overview'),rosterTiers:$('rosterTiers'),tierRoster:$('tierRoster'),tierTitle:$('tierRosterTitle'),tierCount:$('tierRosterCount'),tierFrames:$('tierFrames'),frames:FRAMES,tiers:FRAME_TIERS,formations:FORMATIONS,anomalyFlags,powerMeta});

function preview(id,idOut){
 const frame=FRAMES[id],out=$(idOut),level=$('playTrack').value==='progression'?(kitLevel(currentProfile(),$('whiteFrame').value)||1):3;
 const archiveKey=id+'|'+level;if(out.dataset.archiveKey===archiveKey)return;out.dataset.archiveKey=archiveKey;
 draftOverlays.clearArchive(out);
 out.replaceChildren();out.className='frame-preview archive-terminal';out.style.setProperty('--frame',frame.color);
 const tier=FRAME_TIERS.findIndex(t=>t.keys.includes(id))+1;
 const index=make('div','archive-index');index.append(make('span','','◆ ARCHIVE OROKIN // P'+tier),make('span','',idOut==='previewW'?'CANAL 01 · BLANC':'CANAL 02 · NOIR'));out.append(index);
 const ident=make('div','frame-identity'),symbol=make('span','sigil',frame.sigil);symbol.setAttribute('aria-hidden','true');
 const title=make('div');title.append(make('h3','',frame.name),make('small','',frame.role));ident.append(symbol,title);
 const formationEl=make('div','formation');formationEl.setAttribute('aria-label','Formation de départ');formation(formationEl,id);
 const spells=draftOverlays.buildArchiveSpells(out,frame,level,powerMeta);
 out.append(ident,archiveStream(id,frame,tier),make('h4','archive-section','01 // PASSIF'),make('p','archive-passive',frame.desc),make('h4','archive-section','02 // FORMATION'),formationEl);if(id==='rhino')out.append(make('p','','+ pion f3/f6 · 3 tours · 0 fou'));if(id==='nekros')out.append(make('p','','+ pions avancés c3/f3 (c6/f6)'));if(id==='vauban')out.append(make('p','','Tours b/g · cavaliers a/h · sans roque'));if(id==='nidus')out.append(make('p','','14 pions · 2 tours · 3 cavaliers · aucune Dame · Pions avancés a3/b3/d3/e3/g3/h3 (rangée 6 pour les Noirs)'));if(id==='equinox')out.append(make('p','','Aile Jour a–d / Nuit e–h · sans roque'));if(id==='mirage')out.append(make('p','','2 clones en c3/f3 (c6/f6)'));if(id==='khora')out.append(make('p','','Venari en d3/d6 · trou en g1/g8'));if(id==='atlas')out.append(make('p','','2 Golems c3/f3 (c6/f6) · pas de cavalier'));if(id==='mesa')out.append(make('p','','4 Fous, aucun Cavalier'));if(id==='gauss')out.append(make('p','','Pions d/e avancés en rangée 3 (6 pour les noirs)'));if(id==='wukong')out.append(make('p','','Jumeaux d1/d3 (d8/d6 pour les noirs), aucune Dame'));if(id==='titania')out.append(make('p','','Fous a/h, Tours c/f, sans roque'));if(id==='kullervo')out.append(make('p','','4 Fous, 3 Cavaliers, aucune Dame'));if(id==='siriusorion')out.append(make('p','','Sirius d1/d8, Orion d3/d6 · aucune Dame · frère actif + étoiles'));if(anomalyFlags(id).length)out.append(make('small','anomaly-tag','ANOMALIE · '+anomalyFlags(id).map(f=>({topology:'topologie',offboard:'hors-jeu',autonomy:'autonomie','double-kit':'double-kit',wheel:'roue',kit:'kit'})[f]||f).join(' / ')));if(id==='zephyr')out.append(make('p','','Pions a/h avancés ; couture a/h active'));if(id==='yareli')out.append(make('p','',FORMATION_NOTES.yareli));if(id==='xaku')out.append(make('p','','Aucune tour · unités avancées en a3/d3/e3/h3 (rang 6 pour les noirs)'));out.append(make('h4','archive-section','03 // CAPACITÉS'),spells);let i=0;for(const el of out.children){if(el===index||el===spells||el.classList.contains('archive-stream'))continue;el.classList.add('archive-reveal');el.style.setProperty('--line',Math.min(i++,5));}
}
const seedMessage='Saisis un entier compris entre 0 et 4294967295, ou laisse la graine vide pour un tirage aléatoire.';
const seedEnabled=(w,b,progress)=>!progress&&(w==='koumei'||b==='koumei');
function clearSeedValidity(){
 const input=$('gameSeed');input.setCustomValidity('');input.removeAttribute('aria-invalid');$('gameSeedError').hidden=true;$('gameSeedError').textContent='';
}
function readMatchSeed(w,b,progress){
 const input=$('gameSeed');clearSeedValidity();
 // Never feed an invisible draft to the engine. A visible empty input is
 // random only if the browser did not reject a partially typed number.
 if(!seedEnabled(w,b,progress))return {ok:true,seed:undefined};
 const number=input.value===''?undefined:input.valueAsNumber;
 if(input.validity.badInput||(number!==undefined&&(!Number.isInteger(number)||number<0||number>0xffffffff))){
  input.setCustomValidity(seedMessage);input.setAttribute('aria-invalid','true');
  $('gameSeedError').textContent=seedMessage;$('gameSeedError').hidden=false;input.reportValidity();
  return {ok:false};
 }
 return {ok:true,seed:number};
}
$('gameSeed').addEventListener('input',clearSeedValidity);
function refreshDraft(){preview($('whiteFrame').value,'previewW');preview($('blackFrame').value,'previewB');$('seedField').hidden=!seedEnabled($('whiteFrame').value,$('blackFrame').value,$('playTrack').value==='progression');if($('seedField').hidden)clearSeedValidity();}
for(const id of ['whiteFrame','blackFrame'])$(id).addEventListener('change',refreshDraft);
function populateRoster(){const allow=$('allowAnomalies').checked,progress=$('playTrack').value==='progression';
 for(const id of ['whiteFrame','blackFrame']){const element=$(id),selected=element.value,groups=[];
  for(const tier of FRAME_TIERS){const group=make('optgroup');group.label=tier.label;for(const key of tier.keys){if(!allow&&anomalyFlags(key).length||progress&&((id==='whiteFrame'&&!kitLevel(currentProfile(),key))||(anomalyFlags(key).length&&mastery(currentProfile())<3)))continue;const f=FRAMES[key],o=make('option','',f.name+' · '+f.role);o.value=key;o.style.setProperty('--option-color',f.color);if(progress&&id==='whiteFrame')o.textContent+=' · Kit '+kitLevel(currentProfile(),key)+'/3';group.append(o);}if(group.children.length)groups.push(group);}
  element.replaceChildren(...groups);element.value=FRAMES[selected]&&(allow||!anomalyFlags(selected).length)&&(!progress||((id!=='whiteFrame'||kitLevel(currentProfile(),selected))&&(!anomalyFlags(selected).length||mastery(currentProfile())>=3)))?selected:(id==='whiteFrame'?'mag':'volt');
 }refreshDraft();
}
const duelJourneys=new Set(['discovery','progression','local']);
const routeFromControls=()=>$('playTrack').value==='progression'?'progression':$('mode').value==='local'?'local':'discovery';
const journeyParents={solo:'home',multi:'home',academy:'home',discovery:'solo',progression:'solo',local:'multi'};
const journeyHeadings={home:'journeyLandingTitle',solo:'soloJourneyTitle',multi:'multiplayerJourneyTitle',academy:'academyJourneyTitle',discovery:'duelSetupTitle',progression:'duelSetupTitle',local:'duelSetupTitle'};
const journeyLabels={solo:'Accueil / Solo',multi:'Accueil / Multijoueur',academy:'Accueil / Académie',discovery:'Solo / Découverte',progression:'Solo / Progression',local:'Multijoueur / Duel local'};
const journeyButtons={solo:'journeySolo',multi:'journeyMulti',academy:'journeyAcademy',discovery:'chooseDiscovery',progression:'chooseProgression',local:'chooseLocal'};
const soloCodex=bindSoloCodex(document,{isDiscovery:()=>journey==='discovery'&&!game&&$('playTrack').value==='discovery'&&$('mode').value==='cpu'});
function syncDuelPresentation(){
 soloCodex.sync();
 const progress=$('playTrack').value==='progression',solo=$('mode').value==='cpu'||progress;
 $('profileStrip').hidden=!progress;$('aiReplayPanel').hidden=!solo;
 $('whiteFrameLabel').textContent=solo?'Ta Warframe · Blancs':'Joueur blanc';$('blackFrameLabel').textContent=solo?'Adversaire · Céphalon noir':'Joueur noir';
 $('duelSetupTitle').textContent=progress?'Configurer la Progression':solo?'Configurer la Découverte':'Configurer le duel local';
 $('start').textContent=progress?'Lancer la partie de progression →':solo?'Affronter le Céphalon →':'Lancer le duel local →';
}
function showJourney(next,{focus=true,focusId=null}={}){
 if(game||!Object.hasOwn(journeyHeadings,next))return;
 const changed=next!==journey;journey=next;draftOverlays.closeAll();if(changed){journeyEpoch++;cancelPendingStart();}
 $('journeyLanding').hidden=next!=='home';$('journeyToolbar').hidden=next==='home';$('soloJourney').hidden=next!=='solo';$('multiplayerJourney').hidden=next!=='multi';$('academyJourney').hidden=next!=='academy';$('duelSetup').hidden=!duelJourneys.has(next);
 $('journeyBreadcrumb').textContent=journeyLabels[next]||'';
 if(duelJourneys.has(next)||next==='academy'){
  const track=next==='progression'?'progression':'discovery',kind=next==='local'?'local':'cpu';
  $('mode').value=kind;const changedTrack=$('playTrack').value!==track;$('playTrack').value=track;
  if(changedTrack)$('playTrack').dispatchEvent(new Event('change',{bubbles:true}));else syncTrack();
 }else syncTrack();
 if(focus){const target=$(focusId||journeyHeadings[next]);target?.focus({preventScroll:true});if(focusId==='start')target?.scrollIntoView?.({block:'nearest'});else (next==='home'?$('journeyLanding'):$('journeyToolbar')).scrollIntoView?.({block:'start'});}
}
function syncTrack(){const progress=$('playTrack').value==='progression';if(progress){$('mode').value='cpu';$('labUnlock').checked=false;}$('mode').disabled=progress;$('labUnlock').disabled=progress;$('start').disabled=progress&&(startPending||!!storageError());$('trackHint').hidden=!progress;$('trackHint').textContent=progress?'Difficulté Normal · kits de même niveau.':'';cpuDifficulty.sync();populateRoster();syncDuelPresentation();tutorial.syncEntry();}
const tutorial=createTutorialController({
 isDiscoveryTrack:()=>journey==='academy'||$('playTrack').value==='discovery',
 isAcademyTrack:()=>journey==='academy',
 loadGame:(nextGame,focusSq)=>{draftOverlays.closeAll();clearMoveEffects();previousPieces.clear();turnKey=null;stopCpu();cpuDifficulty.clear();progressMatch=null;progressRevision=null;settlementKind=null;aiReplay=null;$('matchReward').hidden=true;$('retryReward').hidden=true;document.body.classList.add('playing');resetInspector();if(journey!=='academy'){journey='academy';$('journeyLanding').hidden=true;$('journeyToolbar').hidden=false;$('journeyBreadcrumb').textContent=journeyLabels.academy;$('soloJourney').hidden=$('multiplayerJourney').hidden=$('duelSetup').hidden=true;$('academyJourney').hidden=false;}game=nextGame;mode='tutorial';const learner=tutorial.getLearnerSide?.()||'w';flipped=learner==='b';source=null;spell=null;lastResult=null;focusSquare=focusSq||(flipped?'e7':'e2');document.querySelector('.board-zone').classList.toggle('flipped',flipped);$('setup').hidden=true;$('game').hidden=false;drawBoard();render(true);syncAiReplayUi(null);focusOn(focusSquare);},
 applyReply:reply=>{if(!game||!reply)return false;if(!commitMove(reply.from,reply.to,reply.promotion,SCRIPTED_REPLY))return false;afterAction();return true;},
 onLockChange:()=>{if(game)render(false);},
 onExit:()=>back(),
 getGame:()=>game,
 focusOn,
});
$('playTrack').addEventListener('change',()=>{draftOverlays.closeAll();if($('playTrack').value!=='progression')cancelPendingStart();if(PROFILE_AUTHORITY_ENABLED){syncTrack();if($('playTrack').value==='progression')void loadProfile().then(()=>{if(!$('setup').hidden)syncTrack();});}else{void loadProfile();syncTrack();}});$('allowAnomalies').addEventListener('change',()=>{draftOverlays.closeAll();populateRoster();});$('openShop').addEventListener('click',()=>{draftOverlays.closeAll();if(cancelPendingStart())syncTrack();});bindShop({onClose:syncTrack});bindAiReplayUi();tutorial.bindUi();
// Deep links never discard a running duel. A delayed registry load cannot
// replace a game opened in the meantime, or undo a subsequent menu navigation.
async function openAcademyPowerEvent(event){
 const {frameId,spellId}=event.detail??{};
 if(typeof frameId!=='string'||typeof spellId!=='string'||game||startPending)return;
 const from=journey,epoch=journeyEpoch,generation=startGeneration,registry=await tutorial.prepareAcademy();
 if(game||startPending||journey!==from||journeyEpoch!==epoch||startGeneration!==generation||!resolveAcademyPower(registry,frameId,spellId))return;
 showJourney('academy',{focus:false});academyReturnFocus='openAcademyLesson';
 await tutorial.openAcademyPower(frameId,spellId);
}
document.addEventListener('echiquier:academy-power',openAcademyPowerEvent);
window.addEventListener('echiquier:open-academy-power',openAcademyPowerEvent);
for(const button of document.querySelectorAll('[data-journey]')){button.addEventListener('click',()=>showJourney(button.dataset.journey));button.disabled=false;}
$('journeyBack').addEventListener('click',()=>{const from=journey,parent=journeyParents[from];if(parent)showJourney(parent,{focusId:journeyButtons[from]});});
$('academyJourney').addEventListener('click',e=>{const btn=e.target.closest('button');if(btn?.matches('#openTutorial,#openAcademyLesson,[data-tutorial-frame],[data-academy-frame],[data-autonomy-puzzle]'))academyReturnFocus=btn.id|| (btn.matches('[data-tutorial-frame]')?'openTutorial':'openAcademyLesson');},true);
$('mode').addEventListener('change',()=>syncDuelPresentation());syncTrack();
$('rosterHeading').textContent=Object.keys(FRAMES).length+' Warframes · '+Object.values(FRAMES).reduce((n,f)=>n+f.spells.length,0)+' pouvoirs';
let previousPieces=new Map(),turnKey=null,moveEffects=[];
// A23c: tutorial input is unavailable during the scripted black reply and when
// waiting for a retry/next lesson. This is presentation/input state, not outcome.
const tutorialLocked=()=>tutorial.isActive()&&(tutorial.isInputLocked()||game?.chess.turn()!==(tutorial.getLearnerSide?.()||'w'));
const displayCamp=()=>tutorial.isActive()?(tutorial.getLearnerSide?.()||'w'):game.chess.turn();
function dismissTurn(){$('turnTransmission').classList.add('dismissed');}
function showTurn(){const c=game.chess.turn(),key=c+':'+game.turns[c];if(lastResult||tutorialLocked()){dismissTurn();return;}if(key===turnKey)return;turnKey=key;$('turnTransmission').style.setProperty('--frame',FRAMES[game.frames[c]].color);$('turnTransmission').classList.remove('dismissed');}
function clearMoveEffects(){for(const a of moveEffects)a.cancel();moveEffects=[];pendingImpact=null;for(const b of boardButtons.values()){b.parentElement.classList.remove('piece-moving','piece-impact');b.parentElement.querySelector(':scope > .verified-impact-art')?.remove();}}
function showVerifiedImpact(event){const key=impactArt(event?.kind),cell=boardButtons.get(event?.square)?.parentElement;if(!key||!cell)return;
 cell.classList.add('piece-impact');const image=artImage(key,'verified-impact-art');image.dataset.impactKind=event.kind;image.addEventListener('animationend',()=>{image.remove();cell.classList.remove('piece-impact');},{once:true});image.addEventListener('error',()=>image.remove(),{once:true});cell.append(image);
}
function animateCommitted(){
 const next=new Map(Object.entries(game.ids).filter(([sq])=>game.chess.get(sq)).map(([sq,id])=>[id,sq]));
 const impact=pendingImpact;clearMoveEffects();const before=previousPieces;previousPieces=next;
 if(!before.size||$('reducedFx').checked||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const moves=[];for(const [id,to] of next){const from=before.get(id);if(!from||from===to)continue;const a=boardButtons.get(from),b=boardButtons.get(to);if(!a||!b)continue;const ar=a.getBoundingClientRect(),br=b.getBoundingClientRect();moves.push({b,dx:ar.left-br.left,dy:ar.top-br.top});}
 for(const {b,dx,dy} of moves){const cell=b.parentElement,piece=b.querySelector('.piece');cell.classList.add('piece-moving');const effect=piece.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}],{duration:Math.min(300,170+Math.hypot(dx,dy)*.18),easing:'cubic-bezier(.2,.72,.26,1)'});moveEffects.push(effect);effect.onfinish=()=>{cell.classList.remove('piece-moving');};}
 showVerifiedImpact(impact);
}
$('reducedFx').addEventListener('change',()=>{if($('reducedFx').checked)clearMoveEffects();});
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches)clearMoveEffects();});
const isCpu=()=>game&&mode==='cpu'&&game.chess.turn()==='b';
function focusOn(s){const prev=boardButtons.get(focusSquare);if(prev)prev.tabIndex=-1;focusSquare=s;const button=boardButtons.get(s);if(button){button.tabIndex=0;button.focus({preventScroll:true});button.scrollIntoView({block:'nearest',inline:'nearest'});}}
function drawBoard(){
 const board=$('board'),order=flipped?[...SQ].reverse():SQ;board.replaceChildren();boardButtons=new Map();
 for(let rank=0;rank<8;rank++){const row=make('div','board-row');row.setAttribute('role','row');
 for(let file=0;file<8;file++){const s=order[rank*8+file],cell=make('div','cell');cell.setAttribute('role','gridcell');cell.setAttribute('aria-selected','false');
 const b=make('button','square');b.type='button';b.dataset.square=s;b.tabIndex=s===focusSquare?0:-1;
 b.dataset.dark=((s.charCodeAt(0)-97+Number(s[1]))%2===1)?'1':'0';
 if(b.dataset.dark==='1')b.classList.add('dark');
 b.append(make('span','piece'));b.firstChild.setAttribute('aria-hidden','true');
 if(file===0){const coord=make('span','coordinate rank',s[1]);coord.setAttribute('aria-hidden','true');b.append(coord);}
 if(rank===7){const coord=make('span','coordinate file',s[0]);coord.setAttribute('aria-hidden','true');b.append(coord);}
 b.addEventListener('pointerdown',e=>{if(!isCpu())dismissTurn();touchCandidate=e.pointerType==='touch'?s:null;});b.addEventListener('click',()=>{if(!isCpu())dismissTurn();focusOn(s);const candidate=touchCandidate;touchCandidate=null;if(candidate===s&&previewOption(s)&&touchConfirmed!==s){touchConfirmed=s;hoverSquare(s);return;}touchConfirmed=null;squareClick(s);});b.addEventListener('focus',()=>{if(focusSquare!==s){boardButtons.get(focusSquare)?.setAttribute('tabindex','-1');focusSquare=s;b.tabIndex=0;}});
 b.addEventListener('pointerenter',()=>hoverSquare(s));b.addEventListener('pointerleave',()=>{if(game&&!pendingPromo&&touchConfirmed!==s)drawPreview(game,null,flipped);});b.addEventListener('focus',()=>hoverSquare(s));boardButtons.set(s,b);cell.append(b);row.append(cell);
 }board.append(row);}
 board.setAttribute('aria-label','Échiquier, '+(flipped?'noirs':'blancs')+' en bas'+(Object.values(game.frames).includes('zephyr')?' · couture a/h pour Zephyr':''));
}
$('board').addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!e.target.matches('button.square'))return;
 const order=flipped?[...SQ].reverse():SQ,i=order.indexOf(e.target.dataset.square),x=i%8,y=Math.floor(i/8),d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;if(!isCpu())dismissTurn();
 const nx=x+d[0],ny=y+d[1];if(nx<0||nx>7||ny<0||ny>7)return;e.preventDefault();focusOn(order[ny*8+nx]);});
function player(label,c){let e=$(label),f=FRAMES[game.frames[c]];e.style.setProperty('--frame',f.color);e.classList.toggle('active',game.chess.turn()===c&&!lastResult&&!tutorialLocked());e.replaceChildren();
 const icon=make('span','sigil',f.sigil);icon.setAttribute('aria-hidden','true');
 const ident=make('div');ident.append(make('strong','',f.name+' · '+colors[c]),make('small','',c==='b'&&mode==='cpu'?'Céphalon · IA simple':mode==='tutorial'?(c===displayCamp()?f.role:tutorial.getState().mode==='autonomy'?'Réponse noire déterministe':'Cible du tutoriel'):f.role));
 if(game.frames[c]==='jade')ident.append(make('small','protea-resource','Chant : '+(game.team[c].jadeSong==='fury'?'Fureur':'Grâce')));if(game.frames[c]==='uriel')ident.append(make('small','protea-resource','Soufre '+(game.team[c].sulfur||0)+'/3'));if(game.frames[c]==='narin')ident.append(make('small','protea-resource','Glace '+(game.team[c].ice||0)+'/4'));if(game.frames[c]==='caliban'&&game.team[c].adaptUntil>game.ply)ident.append(make('small','protea-resource','Adaptation : '+titles[game.team[c].adaptKind]));if(game.frames[c]==='ember')ident.append(make('small','ember-resource','Flammes '+game.flames[c]+' · Bonus feu '+game.bonus[c]));if(game.frames[c]==='protea')ident.append(make('small','protea-resource','Cadence '+(game.team[c].cadenceReady?'sans charge · tour consommé':(game.team[c].cadenceCount||0)+'/3')));if(game.frames[c]==='siriusorion')ident.append(make('small','protea-resource','Actif : '+(game.team[c].activeBrother==='orion'?'Orion':'Sirius')+' · Étoiles '+(game.team[c].stars||[]).map(x=>x==='sirius'?'☀':'☾').join(' ')+(game.team[c].stars?.length?'':'0')));if(game.frames[c]==='grendel'){const belly=Object.values(game.offboard||{}).filter(x=>x.type==='belly'&&x.owner===c);ident.append(make('small','protea-resource','Ventre '+belly.length+'/2 '+belly.map(x=>pieces[x.p.type]).join(' ')));}if(game.frames[c]==='koumei'){const t=game.team[c],last=[...game.log].reverse().find(x=>x.color===c&&x.dice);ident.append(make('small','protea-resource','Décrets '+(t.decrees||[]).map(x=>({fortune:'Fortune',silk:'Soie',aegis:'Égide'})[x]).join(' · ')+' · Graine '+game.rngSeed));if(last)ident.append(make('small','protea-resource','Dés '+last.dice.join(' / ')+' · '+last.dice.reduce((a,b)=>a+b,0)));if(t.challenge)ident.append(make('small','protea-resource','Défi : '+({pawn:'Finir un coup classique de pion dans la moitié adverse',minor:'Capture par Cavalier/Fou',center:'Non-pion au centre (D4/E4/D5/E5)',check:'Donner échec'})[t.challenge.id]+' ('+(t.challenge.until-game.turns[c])+' tours)'));}if(game.frames[c]==='follie')ident.append(make('small','protea-resource','Ballons '+Object.values(game.offboard||{}).filter(x=>x.owner===c).length));if(game.frames[c]==='baruuk')ident.append(make('small','protea-resource','Retenue '+(game.team[c].restraint??4)+'/4'));if(game.frames[c]==='sevagoth')ident.append(make('small','protea-resource','Âmes '+(game.team[c].souls||0)+'/4'));if(game.frames[c]==='dante')ident.append(make('small','protea-resource','Pages '+(game.team[c].pages||0)+'/2 · '+(game.team[c].lastVerse==='light'?'Triomphe':game.team[c].lastVerse==='dark'?'Tragédie':'Aucun verset')));if(game.frames[c]==='citrine')ident.append(make('small','protea-resource','Éclats '+(game.team[c].shards||0)+'/3'));if(game.frames[c]==='octavia')ident.append(make('small','protea-resource',(game.turns[c]+1)%2?'Temps fort':'Temps faible'));if(game.frames[c]==='temple')ident.append(make('small','protea-resource','Lizzie '+(game.team[c].lizzie||0)+'/3 · '+(game.team[c].lastActionWasMove?'Contre-Temps':'Hors Sync')));if(game.frames[c]==='nokko')ident.append(make('small','protea-resource','Décomposition '+(game.team[c].decompositionUsed?'utilisée':'disponible')));e.append(icon,ident,make('span','turns','Tour '+(game.turns[c]+1)));addPlayerWidgets(game,c,e);}
const guidePlaying=()=>tutorial.isGuided()&&!tutorialLocked()&&!lastResult;
function guidedOptions(kind,id,actions){return tutorial.isActive()?(tutorialLocked()?[]:tutorial.allowedActions(kind,id,actions)):actions;}
function normalOptions(){return guidedOptions('move',null,normalAvailable);}
function rawSpellOptions(id){return available.get(id)||[];}
function spellOptions(id){return guidedOptions('spell',id,rawSpellOptions(id));}
function guideSquares(){
 if(!guidePlaying()||pendingPromo)return new Set();
 const actions=spell?spellOptions(spell):normalOptions(),prefix=spell?multiPrefix(spell,actions):null;
 if(!source){if(prefix==='belly')return new Set();if(prefix)return new Set(actions.map(a=>a.from.split(':')[1]).filter(s=>SQ.includes(s)));return new Set(actions.map(a=>a.from).filter(s=>SQ.includes(s)));}
 if(prefix&&source.split(':').length===2)return new Set(actions.filter(a=>a.from.startsWith(source+':')).map(a=>a.from.split(':')[2]).filter(s=>SQ.includes(s)));
 return new Set(actions.filter(a=>a.from===source).map(a=>a.to).filter(s=>SQ.includes(s)));
}
function guidePower(button,opts){button.classList.toggle('tutorial-guide',guidePlaying()&&opts.length>0);}
function guideChoice(button,selected){button.classList.toggle('tutorial-guide',guidePlaying()&&!button.disabled&&!selected);}
function squareAllowed(s){return !tutorial.isGuided()||guidePlaying()&&(guideSquares().has(s)||source===s);}
function guidedHelp(){return 'Étape guidée · Choisis la surbrillance.';}
function multiPrefix(id,actions=spellOptions(id)){if(id==='crucible')return 'creuset';if(id==='razorwhirl')return 'whirl';if(id==='mercy')return 'mercy';if(id==='hakchum')return 'frost';if(id==='takedown'&&actions.some(a=>a.from.startsWith('summon:')))return 'summon';return id==='regurgitate'?'belly': id==='grasp'?'copy':id==='chakram'?'chakra':id==='bloodletting'?'blood':['raksh','ulfrun'].includes(id)?'hunt':id==='shatter'&&actions.some(a=>a.from.startsWith('cut:'))?'cut':null;}
function setMode(id){if(lastResult||isCpu()||tutorialLocked()||pendingPromo||id&&!spellOptions(id).length)return;keyboardGlobal=null;dismissTurn();if(GLOBAL.has(id)||spellOptions(id).some(a=>a.from==='global'&&a.to==='global')){if(commitSpell(id,'global','global'))afterAction();return;}spell=id;source=null;render(false);if(id){const first=spellOptions(id)[0]?.from;if(first&&SQ.includes(first))focusOn(first);else if(id==='regurgitate')$('graveChoices').querySelector('button:not(:disabled)')?.focus();else if(multiPrefix(id)&&first)focusOn(first.split(':')[1]);else if(id==='inferno'||id==='shadows'||MODES[id])$('graveChoices').querySelector('button:not(:disabled)')?.focus();}}
function powerState(s,opts,compact=false){return s.lockedShop?'🔒 Boutique':s.disabled?'Pouvoirs bloqués':s.restraintBlocked?'Retenue requise : 0':s.bonus?'Action bonus : ne consomme pas le tour':s.unlockWait?(compact?'T':'Disponible T')+(game.turns[displayCamp()]+s.unlockWait+1):s.wait?'CD '+s.wait:!s.remaining&&!s.free?'Épuisé':s.free?'Sans charge · tour consommé · CD appliqué':opts.length?(compact?'Prêt · '+s.remaining:'Prêt'):tutorialLocked()?'Étape verrouillée':'Sans cible';}
function guidedPowerState(s,raw,opts,compact=false){const state=powerState(s,raw,compact);return guidePlaying()&&raw.length&&!opts.length?state+(compact?' · Hors étape':' · Verrou pédagogique'):state;}
function powerDisabled(s,opts){return Boolean(lastResult||isCpu()||tutorialLocked()||s.lockedShop||s.disabled||s.restraintBlocked||(!s.bonus&&(s.wait||(!s.remaining&&!s.free)))||!opts.length);}
function bindPowerPreview(button,id){
 if(button.disabled)return;
 const action=spellOptions(id).find(a=>a.from==='global'&&a.to==='global');
 if(!action)return;
 const boundGame=game;
 const live=()=>game===boundGame&&button.isConnected&&!lastResult&&!isCpu();
 const show=()=>{if(!live())return;dismissTurn();drawPreview(game,{action,spellId:id},flipped);};
 let armed=false,touchAt=-Infinity;
 const markTouch=()=>{touchAt=performance.now();};
 const forgetTouch=()=>{touchAt=-Infinity;};
 const clear=()=>{armed=false;forgetTouch();if(keyboardGlobal?.button===button)keyboardGlobal=null;if(!game||(game===boundGame&&button.isConnected))drawPreview(game,null,flipped);};
 // The click of some touch browsers is a MouseEvent without pointerType.
 // Observe the actual preceding touch gesture, not a coarse-pointer media query:
 // a hardware mouse and keyboard on the same device still commit in one step.
 button.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')markTouch();else forgetTouch();});
 button.addEventListener('pointerup',e=>{if(e.pointerType==='touch')markTouch();});
 button.addEventListener('pointercancel',clear);
 button.addEventListener('touchstart',markTouch,{passive:true});
 button.addEventListener('touchend',markTouch,{passive:true});
 button.addEventListener('touchcancel',clear,{passive:true});
 button.addEventListener('click',e=>{
  const touch=e.pointerType==='touch'||(!e.pointerType&&e.detail>0&&(e.sourceCapabilities?.firesTouchEvents||performance.now()-touchAt<1000));
  forgetTouch();
  if(!touch||armed||!live())return;
  e.stopImmediatePropagation();
  button.focus({preventScroll:true});show();armed=true;
  $('boardHint').textContent+=' · Retouche pour confirmer.';
 });
 button.addEventListener('focus',show);
 button.addEventListener('pointerenter',show);
 button.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')clear();});
 button.addEventListener('blur',clear);
}
function createPower(sp,view=game){
 const s=info(view,sp),opts=spellOptions(sp.id),raw=tutorialLocked()?[]:rawSpellOptions(sp.id),btn=make('button','power');btn.type='button';btn.dataset.spell=sp.id;
 btn.style.setProperty('--frame',FRAMES[game.frames[displayCamp()]].color);
 btn.setAttribute('aria-pressed',String(spell===sp.id));btn.disabled=powerDisabled(s,opts);guidePower(btn,opts);btn.dataset.state=s.lockedShop?'shop-locked':s.disabled?'silenced':!s.remaining&&!s.free&&!s.bonus?'empty':s.unlockWait?'locked':s.wait?'cooldown':s.restraintBlocked?'resource':raw.length?'ready':'no-target';
 const num=make('span','number',s.bonus?'↺':String(FRAMES[game.frames[displayCamp()]].spells.indexOf(sp)+1).padStart(2,'0'));num.setAttribute('aria-hidden','true');
 const text=make('span');text.append(make('strong','',sp.name),make('small','',sp.en),make('span','details',sp.desc));
 const charge=make('span','charges');charge.append(make('span','charge-line',s.remaining+'/'+sp.uses+' charge'+(sp.uses>1?'s':'')),make('span','',guidedPowerState(s,raw,opts)),...(sp.cd>0&&!guidedPowerState(s,raw,opts).startsWith('CD ')?[make('span','','CD '+sp.cd+' t (base)')]:[]));
 btn.append(num,text,charge);bindPowerPreview(btn,sp.id);const inspectPower=()=>inspectAbility(sp,guidedPowerState(s,raw,opts));btn.addEventListener('focus',inspectPower);btn.addEventListener('pointerenter',inspectPower);btn.addEventListener('click',()=>setMode(spell===sp.id?null:sp.id));return powerInfoCard(btn,sp,guidedPowerState(s,raw,opts),FRAMES[game.frames[displayCamp()]].name);
}
function drawPowers(){
 const c=displayCamp(),frame=FRAMES[game.frames[c]],view=c===game.chess.turn()?game:{...game,chess:{turn:()=>c}},shownSpells=c===game.chess.turn()?availableSpells(game):frame.spells;const dock=$('powers').closest('.player-dock'),other=$('opponentCards').closest('.opponent-arsenal');const current=$('arsenal'+c.toUpperCase()),opposing=$('arsenal'+(c==='w'?'B':'W'));if(dock.parentElement!==current){current.append(dock);opposing.append(other);}dock.classList.toggle('camp-active',!lastResult&&!tutorialLocked());other.classList.remove('camp-active');
 const arsenalHint=dock.querySelector('.arsenal-hint');if(arsenalHint)arsenalHint.textContent=tutorialLocked()?'Pouvoirs en lecture seule pendant cette étape.':'Sélectionne un pouvoir pour l’armer ; ouvre ses détails avec i.';
 $('frameLabel').textContent=frame.name+' // '+frame.role;$('passiveInfo').textContent=frame.desc;
 const focused=document.activeElement,active=focused?.dataset?.spell,activeGroup=focused?.closest('#quickbar,#powers');
 const quick=$('quickbar');quick.replaceChildren(...shownSpells.map(sp=>{const s=info(view,sp),opts=spellOptions(sp.id),raw=tutorialLocked()?[]:rawSpellOptions(sp.id),b=make('button','quick-power');b.type='button';b.dataset.spell=sp.id;b.style.setProperty('--frame',frame.color);b.setAttribute('aria-pressed',String(spell===sp.id));b.disabled=powerDisabled(s,opts);guidePower(b,opts);bindPowerPreview(b,sp.id);b.append(make('strong','',sp.name),make('small','',guidedPowerState(s,raw,opts,true)));b.addEventListener('click',()=>setMode(spell===sp.id?null:sp.id));return b;}));

 $('powers').replaceChildren(...shownSpells.map(sp=>createPower(sp,view)));
 if(active&&activeGroup?.getClientRects().length&&!activeGroup.closest('details:not([open])')){const b=[...activeGroup.querySelectorAll('button[data-spell]')].find(x=>x.dataset.spell===active&&!x.disabled);if(b?.getClientRects().length)b.focus({preventScroll:true});}
 $('normal').disabled=Boolean(lastResult||isCpu()||tutorialLocked()||guidePlaying()&&!spell&&!normalOptions().length);$('normal').setAttribute('aria-pressed',String(!spell));$('normal').textContent=spell?'Annuler le pouvoir':'Coup classique';
}
function drawHistory(){
 const list=$('history');list.replaceChildren();$('moveCount').textContent=game.log.length+' action'+(game.log.length===1?'':'s');
 if(!game.log.length){list.append(make('li','empty','Aucun coup joué.'));return;}
 game.log.forEach((m,i)=>{const li=make('li');li.append(make('span','',Math.floor((m.bonus?m.ply:m.ply-1)/2+1)+'. '+(m.color==='w'?'B':'N')+(m.bonus?' +':'')),make('span',m.type==='spell'?'spell-log':'',m.text));list.append(li)});list.scrollTop=list.scrollHeight;
}
function drawSquares(){
 const g=game,c=g.chess.turn(),check=isCheck(g);
 let actions=spell?spellOptions(spell):normalOptions();const guided=guideSquares();
 const wraps=new Set();if(source)for(const m of actions.filter(m=>m.from===source)){const paths=(m.action||m).moves?.map(x=>[x.from,...(x.path||[x.to])])||[[m.from,...(m.path||[m.to])]];if(paths.some(path=>path.some((s,i)=>i&&SQ.includes(s)&&SQ.includes(path[i-1])&&Math.abs(s.charCodeAt(0)-path[i-1].charCodeAt(0))>5)))wraps.add(m.to);}
 const targets=new Set(source?actions.filter(m=>m.from===source).map(m=>m.to):[]);
 const prefix=spell?multiPrefix(spell,actions):null;
 const sources=new Set(prefix?(!source?actions.map(m=>m.from.split(':')[1]):source.split(':').length===2?actions.filter(m=>m.from.startsWith(source+':')).map(m=>m.from.split(':')[2]):[]):spell?actions.map(m=>m.from):[]);
 for(const [s,b] of boardButtons){const p=g.chess.get(s);const guide=guidePlaying()&&guided.has(s),blocked=guidePlaying()&&!guide&&source!==s;b.classList.toggle('tutorial-guide',guide);b.classList.toggle('tutorial-blocked',blocked);if(tutorialLocked()||blocked)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled');
  const cylinder=Object.values(g.frames).includes('zephyr');b.classList.toggle('seam-edge',cylinder&&['a','h'].includes(s[0]));b.classList.toggle('wrap-target',wraps.has(s));let arrow=b.querySelector('.wrap-marker');if(wraps.has(s)){if(!arrow){arrow=make('span','wrap-marker','↔');arrow.setAttribute('aria-hidden','true');b.append(arrow);}}else arrow?.remove();
  b.classList.toggle('last',g.last?.from===s||g.last?.to===s);b.classList.toggle('selected',s===source||!!(prefix&&source?.split(':').slice(1).includes(s)));
  b.classList.toggle('target',targets.has(s));b.classList.toggle('spell-target',Boolean(spell&&targets.has(s)));b.classList.toggle('occupied',Boolean(p));b.classList.toggle('source',Boolean(spell&&(!source||prefix&&source.split(':').length===2)&&sources.has(s)));
  b.classList.toggle('check',Boolean(check&&p?.type==='k'&&p.color===c));b.classList.toggle('stunned',Boolean(stunnedAt(g,s)));b.classList.toggle('burned',burnedAt(g,s));const terrain=g.terrain[s];for(const k of ['fire','ice','wall','portal','mine','photon','orb','bastille','infested','cage','noStop','zipline','reservoir','reap','blessed','glass','alchemical','spring','anvil','lightwell','blackhole','thread','web','jadeWell','flood','pillar'])b.classList.toggle('terrain-'+k,terrain?.kind===k);let field=b.querySelector('.terrain-badge');if(terrain){if(!field){field=make('span','terrain-badge');field.setAttribute('aria-hidden','true');b.append(field);}field.textContent=({fire:'♨',ice:'❄',wall:'▰',portal:'◎',mine:'✴',photon:'✦',orb:'◉',bastille:'▧',infested:'✿',cage:'▦',noStop:'⊘',zipline:'↔',reap:'✦',blessed:'✿',glass:'◇',alchemical:'⚗',spring:'↟',anvil:'▣',lightwell:'☀',blackhole:'◉',web:'⌘',jadeWell:'✧',flood:'≈',pillar:'▣',thread:terrain.mode==='barrage'?'║':terrain.mode==='stasis'?'≋':'∿',reservoir:terrain.mode==='haste'?'⚡':'♥'})[terrain.kind]+(terrain.until===null?'':Math.ceil((terrain.until-g.ply)/2));}else field?.remove();
  b.parentElement.setAttribute('aria-selected',String(s===source));
  let label=s+' : '+(p?pieceLabel(g,s)+(p.color==='w'?' blanc':' noir'):'vide');
  if(guide)label+=' · étape guidée';if(blocked)label+=' · hors étape';if(s===source)label+=' · choisie';if(targets.has(s))label+=' · cible légale';if(stunnedAt(g,s))label+=' · immobilisée';if(burnedAt(g,s))label+=' · embrasée';if(terrain)label+=' · '+({fire:'feu',ice:'glace',wall:'mur',portal:'portail',mine:'mine',photon:'frappe programmée',orb:'orbe',bastille:'Bastille',infested:'Infestation',cage:'Cage',noStop:'champ arrêt interdit',zipline:'tyrolienne',reap:'Moisson',blessed:'Sol béni',glass:'Mur de verre',alchemical:'Case alchimique',spring:'Tremplin d’encre',anvil:'Enclume de papier',lightwell:'Sanctuaire de lumière',blackhole:'Ergosphère',web:'Toile',jadeWell:'Puits de Jade',flood:'Case Inondée',pillar:'Pilier Chyrinka',thread:({'barrage':'Fil de Barrage','stasis':'Fil de Stase','slow':'Fil d’Entrave'})[terrain.mode],reservoir:'réservoir '+terrain.mode})[terrain.kind]+(terrain.until===null?'':(' · '+(terrain.until-g.ply)+' demi-tours restants'));const fx=g.fx?.[g.ids?.[s]]||{};for(const [cl,val] of [['rift',fx.rift>g.ply],['shield',fx.shield||fx.razorGuardUntil>g.ply||fx.dynarGuard>g.ply||fx.chromaEffigy>g.ply||fx.frontGuard>g.ply||fx.pillageHeavy>g.ply||fx.omamori>g.ply||fx.riposte>g.ply||fx.smoke>g.ply||fx.splinter>g.ply||fx.elude>g.ply||fx.wellGuard>g.ply||fx.furyUntil>g.ply||fx.guard>g.ply||fx.triumph>g.ply||fx.wellUntil>g.ply||fx.eclipse>g.ply||fx.kinetic>g.ply||fx.defy>g.ply||p&&fx.petrified>g.turns[p.color]],['trapped',fx.trap>g.ply],['shadow',fx.shadow>g.ply||fx.sevaShadow],['marked',fx.radiationUntil>g.ply||fx.crystalUntil>g.ply||fx.givre>g.ply||fx.sulfurMark>g.ply||fx.laikaLinkUntil>g.ply||fx.cyteMark>g.ply||fx.ammoUntil>g.ply||fx.cathodeUntil>g.ply||fx.mark>g.ply||fx.thrall>g.ply||fx.talons>g.ply||fx.vampire>g.ply||fx.sonar>g.ply||fx.curseUntil>g.ply],['spore',fx.spores],['no-capture',p&&!burnedAt(g,s)&&(fx.silence>g.turns[p.color]||defyCaptureBlocked(g,s))],['parade',p&&fx.parade>g.turns[p.color==='w'?'b':'w']],['corroded',g.corrosion?.[s]]]){b.classList.toggle(cl,Boolean(val));if(val)label+=' · '+({rift:'dans la Faille',shield:'protégée',shadow:'ombre',marked:'marquée',trapped:'piégée',spore:'infectée', 'no-capture':'capture interdite',parade:'Parade',corroded:'corrodée'})[cl];}const balloon=Object.values(g.offboard||{}).find(x=>x.type!=='belly'&&x.square===s);b.classList.toggle('balloon-reserved',!!balloon);const light=Object.entries(g.terrain).some(([t,v])=>v.kind==='lightwell'&&(t===s||g.ply>=v.born+2&&Math.abs(t.charCodeAt(0)-s.charCodeAt(0))+Math.abs(Number(t[1])-Number(s[1]))===1));b.classList.toggle('light-aura',light);if(balloon)label+=' · Ballon, case réservée';if(light)label+=' · Puits de lumière';if(fx.ink>g.ply)label+=' · Encrée';if(fx.brother)label+=g.team[p.color].activeBrother===fx.brother?' actif':' inactif';if(fx.thrall>g.ply)label+=' · Servitude';if(fx.talons>g.ply)label+=' · Serres chercheuses';if(fx.frontGuard>g.ply)label+=' · Miroir frontal';if(fx.pillageHeavy>g.ply)label+=' · Pillage amélioré';if(fx.aegisUntil>g.ply)label+=' · Égide';if(!burnedAt(g,s)&&fx.nyxRange>g.turns[p?.color])label+=' · Portée réduite';if(fx.sonar>g.ply)label+=' · Sonar';if(fx.halo&&fx.shield)label+=' · Halo';if(fx.elude>g.ply)label+=' · Esquive';if(fx.sevaShadow)label+=' · Ombre de Sevagoth';if(fx.gloom>g.ply)label+=' · Linceul';if(fx.lantern>g.ply)label+=' · Lanterne';if(fx.razorGuardUntil>g.ply)label+=' · Garde anti-pions (Ailes rasoirs)';if(fx.razor>g.ply)label+=' · Ailes rasoirs';if(!burnedAt(g,s)&&fx.darkVerse>g.turns[p?.color])label+=' · Verset sombre';if(p&&fx.ashThreatTurn!==undefined&&fx.ashThreatTurn===g.turns[p.color])label+=' · Hémorragie';if(fx.noAdvanceUntil>g.turns[p?.color])label+=' · Avance interdite';if(fx.furyUntil>g.ply)label+=' · Furie';if(wraps.has(s))label+=' · traverse la couture';if(fx.golem)label+=' · Golem';if(fx.venari)label+=' · Venari';
  const markers=Object.values(g.fx).flatMap(f=>[f.anchor===s?'◴':null,f.willoDest===s?'✧':null]).filter(Boolean);let marker=b.querySelector('.marker-badge');if(markers.length){if(!marker){marker=make('span','marker-badge');marker.setAttribute('aria-hidden','true');b.append(marker);}marker.textContent=markers.join('');label+=' · '+(markers.includes('◴')?'Ancre ':'')+(markers.includes('✧')?'Feu follet':'');}else marker?.remove();const solar=['w','b'].some(k=>g.team[k].solarFile===s[0]);b.classList.toggle('solar-column',solar);if(solar)label+=' · Porte solaire';if(fx.demonName)label+=' · '+fx.demonName;if(fx.givre>g.ply)label+=' · Givrée';if(fx.sulfurMark>g.ply)label+=' · Marque de Soufre';if(fx.laikaLinkUntil>g.ply)label+=' · Liée par Laika';if(fx.aqualames>g.ply)label+=' · Aqualames';if(fx.cyteMark>g.ply)label+=' · Repérage';if(fx.ammoUntil>g.ply)label+=' · Ravitaillement';if(fx.cathodeUntil>g.ply)label+=' · Grâce cathodique';if(fx.chromaEffigy>g.ply)label+=' · Effigie';if(fx.dynarGuard>g.ply)label+=' · Voile de Dynar';if(fx.radiationUntil>g.ply)label+=' · Radiation';if(fx.crystalUntil>g.ply)label+=' · Cristal';if(fx.floodSlow>g.turns[p?.color])label+=' · Portée réduite par l’eau';if(p&&fx.specialistAt===g.turns[p.color])label+=' · Immunité aux malus de portée et de capture';const amp=Object.values(g.team).some(t=>t.ampliUntil>g.ply&&t.ampliCenter&&Math.max(Math.abs(s.charCodeAt(0)-t.ampliCenter.charCodeAt(0)),Math.abs(Number(s[1])-Number(t.ampliCenter[1])))<=1);b.classList.toggle('amp-zone',amp);if(amp)label+=' · Ampli';if(fx.ballistic)label+=' · Batterie balistique';b.setAttribute('aria-label',label);
  decorateSquare(g,s,b);const piece=b.firstChild;const glyph=fx.special?({sentient:'◇',merulina:'≈',seraph:'✧',weaver:'⌘',demon:'☿',laika:'♞'})[fx.special]:fx.token==='oversphere'?'⊙':balloon?'◌':p?(fx.brother==='sirius'?'☀':fx.brother==='orion'?'☾':fx.token==='effigy'?'◈':fx.sevaShadow?'◐':fx.razor>g.ply?'❋':fx.twin?'◈':fx.token==='turret'?'▣':fx.golem?'⬢':fx.venari?'♞':fx.token==='decoy'?'◈':fx.token==='mue'?'♧':fx.token==='clone'?'♙':({prism:'◇',mallet:'♪',mushroom_amanite:'♣',mushroom_dawn:'♧'})[fx.token]||pieces[p.type]):'';renderPieceArt(piece,p?pieceKind(g,s,p):null,p?.color,glyph);
 }
}
function drawStatus(){
 const c=game.chess.turn(),check=isCheck(game),out=lastResult;let status,help;
 if(tutorialLocked()){[status,help]=tutorialLockPresentation(tutorial.getState().status,tutorial.getState().mode);}
 else if(out){status=out.type==='win'?colors[out.winner]+' victorieux · '+out.reason:'Partie nulle · '+out.reason;help='Relance un duel pour essayer une autre combinaison.';}
 else{status=colors[c]+' · '+FRAMES[game.frames[c]].name+(check?' · Échec !':'');const sp=availableSpells(game).find(x=>x.id===spell);
 help=isCpu()?'Le Céphalon calcule son coup…':sp?(sp.id==='grasp'?(!source?'Choisis un pion allié.':source.split(':').length===2?'Choisis la pièce adverse à imiter.':'Choisis la case cible du mouvement copié.'):isSingleSpell(sp.id)?(sp.id==='fireball'&&info(game,sp).bonus?'Choisis une case encadrée : action bonus, ne consomme pas le tour.':'Choisis une case ou pièce encadrée en violet.'):source?('Choisis une cible violette. '+(info(game,sp)?.bonus?'Action bonus : ne consomme pas le tour.':'Le pouvoir consomme ton tour.')):(sp.id==='inferno'||sp.id==='shadows')?'Choisis une pièce capturée dans le panneau de résurrection.':MODES[sp.id]?'Choisis le mode à activer.':'Sélectionne la pièce source encadrée en violet.'):(source?'Choisis une case légale éclairée.':'Choisis une pièce ou active un pouvoir.');
 if(!isCpu()){
  if(spell==='orbmove')help=source?'Choisis une case voisine de l’orbe. Action bonus : ne consomme pas le tour.':'Choisis la case de l’orbe, puis une de ses cases voisines.';
  if(spell==='anchorRecall')help=source?'Choisis la case mémorisée libre. Action bonus : ne consomme pas le tour.':'Rappel temporel : choisis la pièce ancrée puis sa case mémorisée libre.';
  if(spell==='willoRecall')help=source?'Choisis le repère libre. Action bonus : ne consomme pas le tour.':'Rappel du feu follet : choisis la pièce puis son repère libre.';
  if(spell==='thornstep')help=source?'Choisis une case voisine libre. Action bonus : ne consomme pas le tour.':'Pas d’épines : choisis la pièce attaquée puis une case voisine libre.';
  if(spell==='shadows')help=source?'Choisis la case de retour autorisée.':'Ombres des morts : choisis le bouton de la pièce imposée dans le cimetière, puis sa case de retour.';
 }
 if(spell==='coil')help=source?'Choisis un ennemi orthogonalement voisin.':'Choisis la case vide à portée de ton allié.';if(spell==='nourish'||spell==='pleinair'||spell==='pact'||spell==='bolts'||spell==='talons'||spell==='finalverse'&&game.team[c].lastVerse==='light')help=source?'Sélectionne la seconde cible, ou reclique la première pour une seule.':'Sélectionne la première cible.';if(spell&&multiPrefix(spell)){const prefix=multiPrefix(spell);help=!source?(prefix==='belly'?'Choisis la proie dans le Ventre.':prefix==='blood'?'Choisis le pion à sacrifier.':'Sélectionne la pièce alliée.'):source.split(':').length===2?prefix==='belly'?'Choisis la pièce alliée source.':prefix==='cut'?'Choisis la direction de la coupe.':prefix==='blood'?'Choisis la pièce alliée à déplacer.':'Choisis la pièce adverse.':prefix==='cut'?'Choisis le pion à éliminer (ou la case violette si aucun).':prefix==='belly'?'Choisis la direction du tir.':'Choisis la case libre de destination.';}if(spell==='razorwhirl'||spell==='hakchum')help=!source?'Choisis la pièce alliée.':source.split(':').length===2?'Choisis la case libre de destination.':'Choisis la cible, ou reclique la destination si aucune.';if(spell==='crucible')help=!source?'Choisis un allié source.':source.split(':').length===2?'Choisis la direction du faisceau.':'Choisis le pion irradié à éliminer, ou la case violette si aucun.';if(spell==='takedown')help=multiPrefix(spell)?(!source?'Choisis une case de réinvocation.':source.split(':').length===2?'Choisis le premier ennemi, ou reclique la case.':'Choisis le second ennemi, ou reclique la case de réinvocation.'):source?'Choisis le second ennemi.':'Choisis le premier ennemi près de Laika.';if(game.team[c].abilitiesDisabled>game.turns[c])help='Silence de Banshee : seuls les coups classiques sont autorisés.';if(Object.values(game.frames).includes('zephyr'))help+=' Les bords a/h sont reliés pour Zephyr.';if(game.stun?.color===c)help+=' '+game.stun.square+' est immobilisée ce tour.';}
 if(guidePlaying())help=guidedHelp()+' '+(!spell&&!normalOptions().length?'Arme le pouvoir indiqué.':help);if($('status').textContent!==status)$('status').textContent=status;$('instruction').textContent=help;$('boardHint').textContent=help;
 $('boardBanner').hidden=!out;$('boardBanner').textContent=out?status:'';
}
function drawGrave(){
 const tray=$('graveTray'),list=$('graveChoices');
 const show=(spell==='inferno'||spell==='shadows'||spell==='regurgitate'||MODES[spell])&&!lastResult&&!isCpu()&&!tutorialLocked();tray.hidden=!show;list.replaceChildren();
 if(!show)return;const c=game.chess.turn(),items=game.grave[c];
 if(spell==='regurgitate'){$('trayTitle').textContent='Choisir une proie du Ventre';for(const x of Object.values(game.offboard||{}).filter(x=>x.owner===c&&x.type==='belly')){const key='belly:'+encodeURIComponent(x.id),b=make('button','grave-choice',pieces[x.p.type]+' '+titles[x.p.type]+' · '+x.square);b.type='button';b.dataset.choice=key;b.disabled=!spellOptions(spell).some(a=>a.from.startsWith(key+':'));b.setAttribute('aria-pressed',String(source?.startsWith(key)));guideChoice(b,source?.startsWith(key));b.addEventListener('click',()=>{if(b.disabled||!spellOptions(spell).some(a=>a.from.startsWith(key+':')))return;source=key;render(false);const first=spellOptions(spell).find(a=>a.from.startsWith(key+':'));if(first)focusOn(first.from.split(':')[2]);});list.append(b);}return;}
 if(MODES[spell]){$('trayTitle').textContent='Choisir le mode';for(const mode of MODES[spell]){const key='mode:'+mode,b=make('button','grave-choice',({slow:'Ralentir',speed:'Accélérer',retreat:'Retraite (Retreat)',left:'Gauche ↶',right:'Droite ↷',haste:'Hâte',vitality:'Vitalité',file:'Colonne',rank:'Rangée',effigy:'Autoportrait',spring:'Tremplin',anvil:'Enclume',sirius:'Sirius',orion:'Orion',light:'Sanctuaire',blackhole:'Ergosphère'})[mode]||mode[0].toUpperCase()+mode.slice(1));b.type='button';b.dataset.mode=mode;b.dataset.choice=key;b.disabled=!spellOptions(spell).some(a=>a.from===key);b.setAttribute('aria-pressed',String(source===key));guideChoice(b,source===key);b.addEventListener('click',()=>{if(b.disabled||!spellOptions(spell).some(a=>a.from===key))return;if(spellOptions(spell).some(a=>a.from===key&&a.to===key)){if(commitSpell(spell,key,key))afterAction();}else{source=key;render(false);const first=spellOptions(spell).find(a=>a.from===key)?.to;if(first)focusOn(first);}});list.append(b);}return;}
 $('trayTitle').textContent=spell==='shadows'?'Ombres des morts · ressusciter':'Inferno · choisir une pièce capturée';
 for(const p of items){const key='grave:'+p.id,b=make('button','grave-choice',pieces[p.type]+' '+titles[p.type]+(spell==='inferno'?' · '+RES_COST[p.type]+'🔥':''));b.type='button';b.dataset.choice=key;b.disabled=!spellOptions(spell).some(a=>a.from===key);b.setAttribute('aria-pressed',String(source===key));guideChoice(b,source===key);b.addEventListener('click',()=>{if(b.disabled||!spellOptions(spell).some(a=>a.from===key))return;source=key;render(false);const first=spellOptions(spell).find(a=>a.from===key)?.to;if(first)focusOn(first);});list.append(b);}
 if(!items.length)list.append(make('span','','Aucune pièce capturée.'));

}
function previewOptions(s){if(lastResult||isCpu()||tutorialLocked())return [];const actions=spell?spellOptions(spell):normalOptions();return source?actions.filter(x=>x.from===source&&x.to===s):spell&&(isSingleSpell(spell)||spell==='clash'||spell==='shatter')?actions.filter(x=>x.from===s&&x.to===s):[];}
function previewOption(s){const options=previewOptions(s);return options.length===1?(spell?{action:options[0],spellId:spell,to:options[0].to}:options[0]):null;}
// All promotion destinations share a legal choice of piece, but not necessarily its consequences.
// Draw common geometry only if every engine preview agrees. Never present one promotion as decided.
function drawPromotionChoice(options){
 const previews=options.map(a=>actionPreview(game,a)),first=previews[0],a=options[0];
 const common=p=>JSON.stringify([p.segments,p.zones,p.markers.filter(m=>m.kind!=='arrival')]);
 const equal=first&&previews.every(p=>p&&common(p)===common(first));
 drawPreview(game,equal?a:null,flipped);
 if(equal)document.querySelectorAll('#actionOverlay .preview-mark.arrival,#actionOverlay .preview-unit').forEach(n=>n.remove());
 document.getElementById('tacticalDetail')?.remove();
 const removals=equal?first.markers.filter(m=>m.kind==='removed').map(m=>m.square):[];
 const text=`Promotion : ${a.from} → ${a.to}${removals.length?' · Retrait en '+removals.join(', '):''} · Choisis la pièce.`;
 $('boardHint').textContent='Aperçu · '+text;$('boardHint').setAttribute('data-tactical','');
 if(pendingPromo)$('promoPreview').textContent=text;
}
function hoverSquare(s){if(!game||pendingPromo)return;inspect(game,s);const options=previewOptions(s);if(!spell&&options.some(a=>a.promotion))drawPromotionChoice(options);else drawPreview(game,previewOption(s),flipped);}
function previewPromotionButton(button){
 if(!pendingPromo||button.hidden)return false;if(pendingPromo.choice!==button.value)pendingPromo.armed=null;pendingPromo.choice=button.value;const option=pendingPromo.options.find(a=>a.promotion===button.value);if(!option)return false;
 const preview=actionPreview(game,option);if(!preview)return false;drawPreview(game,option,flipped);
 const name=pieceKindLabel(option.promotion);$('promoPreview').textContent=`Promotion : ${name} · ${preview.summary||option.from+' → '+option.to}`;return true;
}
let settlementPending=null;const settledMatches=new WeakSet();
window.addEventListener('storage',e=>{if(!PROFILE_AUTHORITY_ENABLED&&progressMatch&&e.storageArea===window.localStorage&&(e.key===PROFILE_KEY||e.key===null))noteProfileStorageChange(progressMatch,e.newValue,e.oldValue,e.key===null);});
async function settleProgress(kind){if(!progressMatch||!game||settlementPending===progressMatch||settledMatches.has(progressMatch))return;const match=progressMatch,finishedGame=game;settlementPending=match;settlementKind=kind;$('restart').disabled=true;$('matchReward').hidden=false;$('retryReward').hidden=true;$('rewardText').textContent='Vérification de la progression…';let result=await profileTransaction(p=>settleMatch(p,match,finishedGame,kind),progressRevision);
 if(PROFILE_AUTHORITY_ENABLED&&!result.ok&&result.profile){
  const end=kind==='abandon'?null:outcome(finishedGame),issue=kind==='abandon'?'abandon':end?.type==='draw'?'draw':end?.winner==='w'?'win':'loss',rounds=Math.min(finishedGame.turns.w,finishedGame.turns.b);
  if(result.profile.ledger.some(e=>e.id===match.id&&e.frame===match.frame&&e.result===issue&&e.rounds===rounds))result={ok:true,profile:result.profile};
 }if(settlementPending===match){settlementPending=null;$('restart').disabled=false;}if(progressMatch!==match||game!==finishedGame)return;const retry=$('retryReward');retry.hidden=result.ok||result.code==='PROFILE_CHANGED';if(!result.ok){if(result.code==='PROFILE_CHANGED'){invalidateProfileMatch(match);settledMatches.add(match);$('rewardText').textContent=PROFILE_MATCH_CHANGED;}else $('rewardText').textContent='Récompense non confirmée : '+result.error;return;}const entry=result.profile.ledger.find(e=>e.id===match.id);if(!entry){$('rewardText').textContent='Aucun gain confirmé pour cette partie.';return;}settledMatches.add(match);const b=entry.breakdown;$('rewardText').textContent=`+${entry.total} Vestiges · Base ${b.base}${b.affinity?' · Affinité +'+b.affinity:''}${b.firstWin?' · Première victoire +'+b.firstWin:''}${b.contracts?' · Contrats +'+b.contracts:''} · Solde ${result.profile.balance}`;}
$('retryReward').addEventListener('click',()=>settleProgress(settlementKind));
function render(changed=true){
 touchConfirmed=null;drawPreview(game,null,flipped);
 if(changed){
  normalAvailable=normalMoves(game);available=new Map();for(const sp of availableSpells(game))available.set(sp.id,spellActions(game,sp.id));
  lastResult=outcome(game);if(lastResult&&progressMatch)settleProgress('finished');$('drawNotice').textContent='';player('playerB','b');player('playerW','w');drawHistory();updateRail(game);drawOpponentArsenal(game,displayCamp()==='w'?'b':'w');inspect(game,null);
 }
 drawSquares();drawPowers();drawStatus();drawGrave();if(changed){animateCommitted();showTurn();}else if(tutorial.isActive())showTurn();else if(lastResult)dismissTurn();if(tutorial.isActive()){for(const c of ['w','b'])document.getElementById(c==='w'?'playerW':'playerB').classList.toggle('active',game.chess.turn()===c&&!lastResult&&!tutorialLocked());}$('soloRematch').hidden=!(lastResult&&mode==='cpu'&&!progressMatch&&!tutorial.isActive()&&discoveryRematch);$('abandon').disabled=!!lastResult||tutorial.isActive();$('drawOffer').disabled=!!lastResult||isCpu()||tutorial.isActive();
 if(changed&&!lastResult&&isCpu())queueCpu();
}
function queueCpu(){
 stopCpu();const current=game,epoch=cpuEpoch;
 const live=()=>game===current&&cpuEpoch===epoch&&isCpu()&&!lastResult;
 timer=setTimeout(async()=>{
  if(!live())return;
  if(!cpuDifficulty.alternate()){
   const move=cpuChoice(game);if(!move)return;
   if(move.type==='spell')commitSpell(move.id,move.from,move.to);else commitMove(move.from,move.to,move.promotion);
   afterAction();return;
  }
  const result=await cpuDifficulty.choose(game);
  if(!live()||result.cancelled)return;
  const commit=move=>move?.type==='move'&&normalAvailable.some(m=>m.from===move.from&&m.to===move.to&&m.promotion===move.promotion)?commitMove(move.from,move.to,move.promotion):move?.type==='spell'&&available.get(move.id)?.some(a=>a.from===move.from&&a.to===move.to)?commitSpell(move.id,move.from,move.to):false;
  let committed=!result.failed&&commit(result.move);
  cpuDifficulty.finished(!committed);
  if(!committed){
   // Precomputed legal choices, never run the expensive search on the UI
   // thread when a worker is unavailable. The degraded move is disclosed.
   const first=normalAvailable[0],entry=[...available].find(([,options])=>options.length);
   committed=first?commitMove(first.from,first.to,first.promotion):entry?commitSpell(entry[0],entry[1][0].from,entry[1][0].to):false;
  }
  if(committed)afterAction();
 },380);
}
function afterAction(){source=null;spell=null;render(true);syncAiReplayUi(aiReplay);if(tutorial.isActive())tutorial.onActionCommitted(game);}
function refuseSquare(s,step=false){
 drawPreview(game,null,flipped);
 $('boardHint').textContent=refusalHint(game,s,source,spell,step);
 $('boardHint').setAttribute('data-tactical','');
}
function squareClick(s){
 if(!game||lastResult||isCpu()||tutorialLocked()||pendingPromo)return;
 if(!squareAllowed(s)){drawPreview(game,null,flipped);$('boardHint').textContent=guidedHelp();return;}
 const p=game.chess.get(s),c=game.chess.turn(),moves=spell?spellOptions(spell):normalOptions();const prefix=spell?multiPrefix(spell,moves):null;if(prefix){if(!source){if(moves.some(a=>a.from.split(':')[1]===s)){source=prefix+':'+s;render(false);}else refuseSquare(s,true);return;}if(source.split(':').length===2){if(moves.some(a=>a.from===source+':'+s)){source+=':'+s;render(false);}else refuseSquare(s,true);return;}}if(spell&&(isSingleSpell(spell)||spell==='clash'||spell==='shatter'&&!prefix)){if(moves.some(a=>a.from===s&&a.to===s)&&commitSpell(spell,s,s))afterAction();else refuseSquare(s);return;}
 if(source===s){if(spell&&moves.some(a=>a.from===s&&a.to===s)){if(commitSpell(spell,s,s))afterAction();return;}source=null;render(false);return;}
 if(source){const options=moves.filter(m=>m.from===source&&m.to===s);if(options.length){
   if(spell){if(commitSpell(spell,source,s))afterAction();}
   else if(options.some(m=>m.promotion)){pendingPromo={from:source,to:s,options,armed:null,touchAt:-Infinity};for(const b of $('promoChoices').querySelectorAll('button')){b.hidden=!options.some(m=>m.promotion===b.value);b.disabled=b.hidden;b.classList.toggle('tutorial-guide',guidePlaying()&&!b.hidden);}if(guidePlaying())drawSquares();drawPromotionChoice(options);$('promotion').showModal();}
   else if(commitMove(source,s))afterAction();return;
 }}
 if(spell==='inferno'||spell==='shadows'||MODES[spell]){refuseSquare(s,!source);return;}if(moves.some(m=>m.from===s)){source=s;render(false);return;}
 if(!spell&&p?.color===c){source=null;render(false);}
 refuseSquare(s);
}
$('normal').addEventListener('click',()=>setMode(null));
$('flip').addEventListener('click',()=>{clearMoveEffects();flipped=!flipped;document.querySelector('.board-zone').classList.toggle('flipped',flipped);drawBoard();drawSquares();drawPreview(game,null,flipped);});
$('game').addEventListener('keydown',e=>{
 if(['1','2','3'].includes(e.key)&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!$('promotion').open&&!$('resetDialog').open&&!$('drawDialog').open&&!$('abandonDialog').open){
  const sp=FRAMES[game.frames[game.chess.turn()]].spells[Number(e.key)-1];if(sp&&!lastResult&&!isCpu()&&!tutorialLocked()){
   e.preventDefault();if(e.repeat)return;const slot=info(game,sp),opts=spellOptions(sp.id);
   if(powerDisabled(slot,opts)){dismissTurn();$('boardHint').textContent=guidePlaying()&&!opts.length?guidedHelp():sp.name+' · '+powerState(slot,opts);}
   else if(opts.some(a=>a.from==='global'&&a.to==='global')){
    const buttons=[...document.querySelectorAll('#powers button[data-spell],#quickbar button[data-spell]')].filter(b=>b.dataset.spell===sp.id&&!b.disabled);
    const button=buttons.find(b=>b===document.activeElement)||buttons.find(b=>b.matches('.quick-power')&&b.getClientRects().length)||buttons.find(b=>b.getClientRects().length);
    if(button&&document.activeElement===button&&keyboardGlobal?.game===game&&keyboardGlobal.button===button&&$('boardHint').hasAttribute('data-tactical')){keyboardGlobal=null;setMode(sp.id);return;}
    if(button){keyboardGlobal={game,button};button.focus();dismissTurn();drawPreview(game,{action:opts.find(a=>a.from==='global'&&a.to==='global'),spellId:sp.id},flipped);$('boardHint').textContent+=' · Entrée ou '+e.key+' pour confirmer.';}
   }else setMode(spell===sp.id?null:sp.id);
  }return;
 }
 if(e.key==='Escape'&&!$('promotion').open&&!$('resetDialog').open&&!$('drawDialog').open&&!$('abandonDialog').open&&!isCpu()&&!tutorialLocked()){keyboardGlobal=null;source=null;spell=null;render(false);focusOn(focusSquare);}
});
const promoButton=e=>e.target.closest('#promoChoices button');
$('promoChoices').addEventListener('pointerover',e=>{const b=promoButton(e);if(b&&e.pointerType!=='touch')previewPromotionButton(b);});
$('promoChoices').addEventListener('focusin',e=>{const b=promoButton(e);if(b)previewPromotionButton(b);});
for(const type of ['pointerdown','touchstart'])$('promoChoices').addEventListener(type,e=>{if(pendingPromo&&promoButton(e)&&(e.pointerType==='touch'||type==='touchstart'))pendingPromo.touchAt=performance.now();},{passive:true});
for(const type of ['pointercancel','touchcancel'])$('promoChoices').addEventListener(type,()=>{if(pendingPromo){pendingPromo.armed=null;pendingPromo.touchAt=-Infinity;drawPromotionChoice(pendingPromo.options);}});
$('promoChoices').addEventListener('click',e=>{
 const b=promoButton(e);if(!b||!pendingPromo||!previewPromotionButton(b))return;
 const touch=e.pointerType==='touch'||(!e.pointerType&&e.detail>0&&(e.sourceCapabilities?.firesTouchEvents||performance.now()-pendingPromo.touchAt<1000));pendingPromo.touchAt=-Infinity;
 if(touch&&pendingPromo.armed!==b.value){pendingPromo.armed=b.value;$('promoPreview').textContent+=' · Retouche pour confirmer.';return;}
 const p=pendingPromo;pendingPromo=null;clearPromoGuide();$('promotion').close();if(commitMove(p.from,p.to,b.value))afterAction();focusOn(p.to);
});
function clearPromoGuide(){for(const b of $('promoChoices').querySelectorAll('button'))b.classList.remove('tutorial-guide');}
function cancelPromotion(){if(!pendingPromo)return;pendingPromo=null;clearPromoGuide();if(guidePlaying())drawSquares();drawPreview(game,null,flipped);}
$('promoCancel').addEventListener('click',()=>{$('promotion').close();cancelPromotion();});
$('promotion').addEventListener('cancel',cancelPromotion);
$('promoCancel').addEventListener('focus',()=>{if(pendingPromo){pendingPromo.armed=null;drawPromotionChoice(pendingPromo.options);}});
function back(){const wasTutorial=mode==='tutorial'||tutorial.isActive();keyboardGlobal=null;pendingPromo=null;tutorial.cleanup();clearMoveEffects();previousPieces.clear();turnKey=null;stopCpu();cpuDifficulty.clear();aiReplay?.markInterrupted();aiReplay=null;game=null;progressMatch=null;progressRevision=null;settlementKind=null;$('matchReward').hidden=true;$('drawNotice').textContent='';source=null;spell=null;document.body.classList.remove('playing');$('game').hidden=true;$('setup').hidden=false;if(PROFILE_AUTHORITY_ENABLED){syncTrack();void loadProfile().then(syncTrack);}else{void loadProfile();syncTrack();}syncAiReplayUi(null);if(wasTutorial){showJourney('academy',{focusId:academyReturnFocus||'openTutorial'});}else{showJourney(duelJourneys.has(journey)?journey:routeFromControls(),{focusId:'start'});}}
$('soloRematch').addEventListener('click',()=>{if(!game||!lastResult||mode!=='cpu'||progressMatch||tutorial.isActive()||!discoveryRematch)return;const config=discoveryRematch;back();if(soloCodex.restore(config))$('start').click();});
$('restart').addEventListener('click',()=>{if(tutorial.isActive()||!game?.log.length||lastResult)back();else{$('resetDialog').querySelector('p').textContent=progressMatch?'Le duel sera annulé sans récompense, quels que soient les tours joués. Utilise Abandonner pour une défaite volontaire.':'La partie locale actuelle sera perdue.';$('resetDialog').showModal();}});
$('noReset').addEventListener('click',()=>$('resetDialog').close());
$('yesReset').addEventListener('click',()=>{$('resetDialog').close();back();});
function finishVoluntary(result,kind){
 if(!game||lastResult)return;stopCpu();cpuDifficulty.clear();source=null;spell=null;lastResult=result;
 aiReplay?.finishVoluntary(kind==='abandon'?'abandon':'draw_agreed');
 if(progressMatch&&kind==='abandon')settleProgress('abandon');
 else if(progressMatch){$('matchReward').hidden=false;$('retryReward').hidden=true;$('rewardText').textContent='Nulle négociée : aucun Vestige ni contrat.';}
 player('playerB','b');player('playerW','w');render(false);syncAiReplayUi(aiReplay);
}
function resigningSide(){return mode==='cpu'?'w':game.chess.turn();}
$('abandon').addEventListener('click',()=>{if(!game||lastResult||tutorial.isActive())return;const c=resigningSide();$('abandonText').textContent=colors[c]+' abandonnent leur partie.'+(progressMatch?" Avant huit tours complets, aucun Vestige ; ensuite, défaite et affinité éventuelle, sans contrat.":' Aucun Vestige en Découverte.');$('abandonDialog').showModal();});
$('noAbandon').addEventListener('click',()=>$('abandonDialog').close());
$('yesAbandon').addEventListener('click',()=>{$('abandonDialog').close();if(!game||lastResult||tutorial.isActive())return;finishVoluntary({type:'win',winner:resigningSide()==='w'?'b':'w',reason:'Abandon'},'abandon');});
$('drawOffer').addEventListener('click',()=>{if(!game||lastResult||isCpu()||tutorial.isActive())return;const c=game.chess.turn();$('drawNotice').textContent='';$('drawText').textContent=mode==='local'?colors[c]+' proposent la nulle. '+colors[c==='w'?'b':'w']+', acceptez-vous ?':'Envoyer la proposition au Céphalon ?'+(progressMatch?' Une nulle négociée ne rapporte aucun Vestige.':'');$('yesDraw').textContent=mode==='local'?'Accepter la nulle':'Envoyer la proposition';$('drawDialog').showModal();});
$('noDraw').addEventListener('click',()=>{$('drawDialog').close();$('drawNotice').textContent='Proposition annulée ou refusée.';});
$('yesDraw').addEventListener('click',()=>{$('drawDialog').close();if(!game||lastResult||isCpu()||tutorial.isActive())return;if(mode==='cpu'&&!cpuAcceptsDraw(game)){$('drawNotice').textContent='Le Céphalon refuse la nulle.';return;}$('drawNotice').textContent='Proposition acceptée.';finishVoluntary({type:'draw',reason:'Accord mutuel'},'draw');});
$('start').addEventListener('click',async()=>{if(game||startPending&&$('playTrack').value==='progression')return;if(journey!==routeFromControls())showJourney(routeFromControls(),{focus:false});const progress=$('playTrack').value==='progression',w=$('whiteFrame').value,b=$('blackFrame').value,matchSeed=readMatchSeed(w,b,progress);if(!matchSeed.ok)return;cancelPendingStart();const generation=++startGeneration;tutorial.cleanup();draftOverlays.closeAll();clearMoveEffects();previousPieces.clear();turnKey=null;stopCpu();cpuDifficulty.clear();
 if(PROFILE_AUTHORITY_ENABLED&&progress){startPending=true;$('start').disabled=true;await loadProfile();if(generation!==startGeneration)return;startPending=false;syncTrack();if($('playTrack').value!=='progression'||$('whiteFrame').value!==w||$('blackFrame').value!==b||$('setup').hidden)return;}
 else if(!PROFILE_AUTHORITY_ENABLED)void loadProfile();
 if(progress&&storageError()){syncTrack();return;}progressMatch=null;progressRevision=null;settlementKind=null;$('matchReward').hidden=true;$('retryReward').hidden=true;if(progress){try{progressMatch=beginMatch(currentProfile(),w,{id:crypto.randomUUID(),opponent:b});progressRevision=currentProfileRevision();}catch(e){$('profileWarning').textContent=e.message;$('profileWarning').hidden=false;return;}}discoveryRematch=soloCodex.capture(matchSeed.seed);document.body.classList.add('playing');resetInspector();game=newGame(w,b,undefined,{rapid:!progress&&$('labUnlock').checked,seed:matchSeed.seed,kitLevels:progressMatch?{w:progressMatch.kit,b:progressMatch.kit}:undefined});mode=progress?'cpu':$('mode').value;cpuDifficulty.begin({progress,solo:mode==='cpu'});aiReplay=createAiReplaySession({game,mode,track:progress?'progression':'discovery',store:aiReplayStore});flipped=false;source=null;spell=null;lastResult=null;focusSquare='e2';document.querySelector('.board-zone').classList.remove('flipped');$('setup').hidden=true;$('game').hidden=false;drawBoard();render(true);syncAiReplayUi(aiReplay);focusOn('e2');});
window.addEventListener('pagehide',()=>{stopCpu();aiReplay?.markInterrupted();});
window.addEventListener('pageshow',e=>{if(e.persisted&&game&&!lastResult){if(aiReplay?.resumeInterrupted().ok)syncAiReplayUi(aiReplay);if(isCpu())queueCpu();}});

mountMobileHud();
