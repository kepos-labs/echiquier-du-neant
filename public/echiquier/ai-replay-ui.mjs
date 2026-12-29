// Minimal local UI controller for the AI replay journal: list, verify,
// manual JSON export (Blob download, zero network) and local deletion.
import {FRAMES} from './engine.mjs?v=22.0';
import {AI_REPLAY_STORAGE_KEY,createAiReplayStore,isReplayCompatible} from './ai-replay.mjs?v=22.0';
import {verifyAiReplay} from './ai-replay-verifier.mjs?v=22.0';
import {buildAiDiagnostic} from './ai-diagnostic.mjs?v=22.0';

const $=id=>document.getElementById(id);
const make=(tag,cls='',txt='')=>{const el=document.createElement(tag);if(cls)el.className=cls;if(txt)el.textContent=txt;return el;};

let storage=null;
try{storage=window.localStorage;}catch{}
export const aiReplayStore=createAiReplayStore(storage);

function downloadJson(filename,text){
  const blob=new Blob([text],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=filename;
  a.rel='noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),0);
}

function diagnosticJson(matchOrId){
  const replay=JSON.parse(aiReplayStore.exportDiagnosticMatchJson(matchOrId));
  return JSON.stringify(buildAiDiagnostic(replay),null,2);
}

function statusLabel(match){
  if(match.status==='finished'){
    if(match.result?.kind==='draw_agreed')return 'Nulle négociée';
    if(match.result?.type==='win')return (match.result.winner==='w'?'Victoire Blancs':'Victoire Céphalon')+' · '+match.result.reason;
    return 'Nulle · '+(match.result?.reason||'Fin');
  }
  if(match.status==='abandoned')return 'Abandon';
  if(match.status==='interrupted')return 'Interrompue';
  return 'En cours';
}

function formatDate(iso){
  return typeof iso==='string'?iso.slice(0,16).replace('T',' ')+' UTC':'';
}

function frameName(id){
  return FRAMES[id]?.name||id;
}

function formatVerdict(v){
  if(v.anomaly?.code==='UNSUPPORTED_VERSION')return 'Version incompatible : aucun rejeu effectué. Export JSON possible pour vérification avec la révision exacte.';
  if(v.ok){
    return `Vérifié (même moteur ${v.engineVersion}) : ${v.checkedActions} action${v.checkedActions===1?'':'s'} sans divergence.`;
  }
  const idx=v.anomaly?.actionIndex;
  const where=idx===null||idx===undefined?'état initial / terminal':`coup index ${idx} (seq ${v.anomaly.seq})`;
  return `Anomalie [${v.anomaly?.code}] (${where}) : ${v.anomaly?.message}`;
}

let analysisGeneration=0;
const analysisOpenerReady=opener=>opener.isConnected&&!opener.matches(':disabled')
  &&!opener.closest('[hidden],[inert]')&&opener.getClientRects().length>0
  &&getComputedStyle(opener).visibility==='visible';
async function analyseReplay(match,opener,notice){
  if(!analysisOpenerReady(opener))return;
  const generation=++analysisGeneration,session=activeSession;
  opener.focus();
  // Navigation can hide then show the same connected button before the lazy
  // import completes. Any visibility/context mutation invalidates this gesture.
  let invalidated=false;
  const observer=new MutationObserver(()=>{invalidated=true;});
  for(let parent=opener;parent;parent=parent.parentElement)observer.observe(parent,{
    attributes:true,attributeFilter:['hidden','open','inert','disabled','class','style']
  });
  const stillCurrent=()=>{
    if(observer.takeRecords().length)invalidated=true;
    return !invalidated&&generation===analysisGeneration&&session===activeSession
      &&analysisOpenerReady(opener)&&document.activeElement===opener;
  };
  try{
    const {openReplayLab}=await import('./replay-lab-ui.mjs?v=22.0');
    if(stillCurrent())openReplayLab(match);
  }catch(e){if(stillCurrent()&&notice?.isConnected)notice.textContent=e?.message||'Analyse impossible.';}
  finally{observer.disconnect();}
}

export function renderAiReplayPanel(){
  analysisGeneration++; // New rows/session invalidate any pending analysis gesture.
  const summary=$('aiReplaySummary'),list=$('aiReplayList'),notice=$('aiReplayNotice');
  const exportAllBtn=$('aiReplayExportAll'),clearBtn=$('aiReplayClear');
  if(!summary||!list)return;

  try{
    const state=aiReplayStore.safeList();
    const count=state.matches.length;
    const kb=Math.ceil(state.totalBytes/1024);
    summary.textContent=`Journal local des matchs IA (${count} / ${aiReplayStore.maxMatches} · ${kb} Kio)`;

    if(exportAllBtn)exportAllBtn.disabled=!state.ok||count===0;
    if(clearBtn)clearBtn.disabled=state.ok&&count===0;

    list.replaceChildren();
    if(!state.ok){
      if(notice)notice.textContent=state.error+' Utilise « Tout supprimer » pour réinitialiser le journal IA uniquement.';
      list.append(make('li','empty','Journal local indisponible ou illisible.'));
      return;
    }
    if(!count){
      list.append(make('li','empty','Aucun match contre le Céphalon enregistré pour l’instant.'));
      return;
    }

    for(const match of state.matches){
      if(!match||typeof match!=='object')continue;
      const li=make('li','ai-replay-item');
      const meta=make('div','ai-replay-meta');
      const compatible=isReplayCompatible(match);
      const title=compatible?`${frameName(match.initial?.frames?.w)} vs ${frameName(match.initial?.frames?.b)}`:`${match.initial.frames.w} vs ${match.initial.frames.b}`;
      const track=match.track==='progression'?'Progression':'Découverte';
      const actionCount=Array.isArray(match.actions)?match.actions.length:0;
      meta.append(
        make('strong','',title),
        make('small','',`${track} · ${compatible?statusLabel(match):'statut déclaré : '+statusLabel(match)} · ${actionCount} action${actionCount===1?'':'s'} · ${formatDate(match.updatedAt)}`)
      );
      if(!compatible)meta.append(make('small','',`Version incompatible · moteur ${match.engineVersion} · codec ${match.codecVersion} · schéma ${match.schemaVersion} · exportable, non rejouée`));
      const actions=make('div','ai-replay-actions');
      const verifyBtn=make('button','','Vérifier');
      verifyBtn.type='button';
      verifyBtn.dataset.replayVerify=match.matchId;
      verifyBtn.disabled=!compatible;
      if(!compatible)verifyBtn.title='Utiliser le moteur, le codec et le schéma exacts de ce match exporté.';
      verifyBtn.addEventListener('click',()=>{
        if(!compatible)return;
        try{
          const v=verifyAiReplay(match);
          if(notice)notice.textContent=formatVerdict(v);
        }catch(e){
          if(notice)notice.textContent='Vérification impossible : '+(e?.message||'erreur inconnue');
        }
      });

      const expBtn=make('button','','Exporter JSON');
      expBtn.type='button';
      expBtn.dataset.replayExport=match.matchId;
      expBtn.addEventListener('click',()=>{
        try{
          const json=aiReplayStore.exportMatchJson(match.matchId);
          downloadJson(`echiquier-ai-replay-${String(match.matchId).slice(0,8)}.json`,json);
          if(notice)notice.textContent=`Export JSON local préparé (${actionCount} actions, aucun envoi réseau).`;
        }catch(e){
          if(notice)notice.textContent=e.message;
        }
      });

      const reportBtn=make('button','','Signalement sans identité (JSON)');
      reportBtn.type='button';
      reportBtn.dataset.replayDiagnostic=match.matchId;
      reportBtn.disabled=!compatible;
      reportBtn.setAttribute('aria-label',`Signalement sans identité (JSON) : ${title}`);
      reportBtn.setAttribute('aria-describedby','aiReplayDiagnosticHint');
      reportBtn.addEventListener('click',()=>{
        if(!compatible)return;
        try{
          downloadJson('echiquier-signalement.json',diagnosticJson(match.matchId));
          if(notice)notice.textContent='Signalement JSON préparé en local : identifiant et dates remplacés, état avant/après lorsque vérifiable ; aucun envoi.';
        }catch(e){if(notice)notice.textContent=e.message;}
      });

      const delBtn=make('button','','Supprimer');
      delBtn.type='button';
      delBtn.dataset.replayDelete=match.matchId;
      delBtn.addEventListener('click',()=>{
        const res=aiReplayStore.deleteMatch(match.matchId);
        if(notice)notice.textContent=res.ok?'Match supprimé du journal local.':res.error;
        renderAiReplayPanel();
      });

      const labBtn=make('button','','Analyser');
      labBtn.type='button';
      labBtn.dataset.replayLab=match.matchId;
      labBtn.disabled=!compatible||match.status==='in_progress';
      labBtn.setAttribute('aria-label','Analyser : '+title);
      if(labBtn.disabled)labBtn.title='Analyse réservée aux rejeux compatibles et non actifs.';
      labBtn.addEventListener('click',()=>{if(!labBtn.disabled)analyseReplay(match,labBtn,notice);});
      actions.append(labBtn,verifyBtn,expBtn,reportBtn,delBtn);
      li.append(meta,actions);
      list.append(li);
    }
  }catch{
    if(exportAllBtn)exportAllBtn.disabled=true;
    if(clearBtn)clearBtn.disabled=false;
    summary.textContent=`Journal local des matchs IA (0 / ${aiReplayStore.maxMatches} · 0 Kio)`;
    list.replaceChildren(make('li','empty','Journal local indisponible ou illisible.'));
    if(notice)notice.textContent='Journal de rejeu IA illisible : données locales laissées intactes. Utilise « Tout supprimer » pour réinitialiser le journal IA uniquement.';
  }
}

let activeSession=null;

export function syncAiReplayUi(session){
  activeSession=session;
  renderAiReplayPanel();
  const bar=$('aiReplayBar'),statusEl=$('aiReplayBarStatus'),expBtn=$('aiReplayExportCurrent'),verBtn=$('aiReplayVerifyCurrent'),reportBtn=$('aiReplayDiagnosticCurrent');
  if(!bar||!statusEl)return;
  if(!session){
    bar.hidden=true;
    return;
  }
  try{
    bar.hidden=false;
    const match=session.getMatch();
    const count=match.actions.length;
    const err=session.lastStorageError();
    statusEl.textContent=err
      ? `Journal IA local : ${err}`
      : count
        ? `Journal IA local · ${count} action${count===1?'':'s'} commise${count===1?'':'s'} · ${statusLabel(match)}`
        : 'Journal IA local prêt · enregistre uniquement les actions commises contre le Céphalon.';
    const canExport=count>0||match.status==='abandoned';
    const labBtn=$('aiReplayLabCurrent');
    if(labBtn)labBtn.disabled=match.status==='in_progress';

    if(expBtn)expBtn.disabled=!canExport;
    if(verBtn)verBtn.disabled=!canExport;
    if(reportBtn)reportBtn.disabled=false; // Initial-position issues can be reported before a committed action.
  }catch{
    bar.hidden=false;
    statusEl.textContent='Journal IA local indisponible (la partie reste jouable).';
    if(expBtn)expBtn.disabled=true;
    if(verBtn)verBtn.disabled=true;
    if(reportBtn)reportBtn.disabled=true;
    if($('aiReplayLabCurrent'))$('aiReplayLabCurrent').disabled=true;
  }
}

export function bindAiReplayUi(){
  try{
    const exportAllBtn=$('aiReplayExportAll'),clearBtn=$('aiReplayClear'),notice=$('aiReplayNotice');
    const expCurr=$('aiReplayExportCurrent'),verCurr=$('aiReplayVerifyCurrent'),reportCurr=$('aiReplayDiagnosticCurrent'),barStatus=$('aiReplayBarStatus');

    if(verCurr&&!$('aiReplayLabCurrent')){
      const labBtn=make('button','','Analyser cette partie');
      labBtn.id='aiReplayLabCurrent';labBtn.type='button';labBtn.disabled=true;
      verCurr.before(labBtn);
      labBtn.addEventListener('click',()=>{
        if(!activeSession||labBtn.disabled)return;
        analyseReplay(activeSession.getMatch(),labBtn,barStatus);
      });
    }

    exportAllBtn?.addEventListener('click',()=>{
      try{
        const json=aiReplayStore.exportAllJson();
        downloadJson('echiquier-ai-replays-bundle.json',json);
        if(notice)notice.textContent='Export JSON complet préparé en local (aucun serveur contacté).';
      }catch(e){
        if(notice)notice.textContent=e.message;
      }
    });

    clearBtn?.addEventListener('click',()=>{
      const res=aiReplayStore.clear();
      if(notice)notice.textContent=res.ok?'Journal local des matchs IA vidé.':res.error;
      renderAiReplayPanel();
    });

    expCurr?.addEventListener('click',()=>{
      if(!activeSession)return;
      try{
        const match=activeSession.getMatch();
        const json=aiReplayStore.exportMatchJson(match);
        downloadJson(`echiquier-ai-replay-${match.matchId.slice(0,8)}.json`,json);
        if(barStatus)barStatus.textContent=`Export JSON local préparé (${match.actions.length} actions, aucun envoi réseau).`;
      }catch(e){
        if(barStatus)barStatus.textContent=e.message;
      }
    });

    reportCurr?.addEventListener('click',()=>{
      if(!activeSession||reportCurr.disabled)return;
      try{
        downloadJson('echiquier-signalement.json',diagnosticJson(activeSession.getMatch()));
        if(barStatus)barStatus.textContent='Signalement JSON préparé en local : identifiant et dates remplacés, état avant/après lorsque vérifiable ; aucun envoi.';
      }catch(e){if(barStatus)barStatus.textContent=e.message;}
    });

    verCurr?.addEventListener('click',()=>{
      if(!activeSession)return;
      try{
        const v=verifyAiReplay(activeSession.getMatch());
        if(barStatus)barStatus.textContent=formatVerdict(v);
      }catch(e){
        if(barStatus)barStatus.textContent='Vérification impossible : '+(e?.message||'erreur inconnue');
      }
    });

    window.addEventListener('storage',e=>{
      if(e.key===AI_REPLAY_STORAGE_KEY)renderAiReplayPanel();
    });

    renderAiReplayPanel();
  }catch{
    // Non-intrusive degradation: replay UI failure must never block the game.
  }
}
