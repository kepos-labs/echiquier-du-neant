// A18: Interactive short starter tutorial for Mag, Volt, and Excalibur.
// Solo / Discovery only: reuses engine.mjs and existing duel UI without
// modifying engine rules, progression, Conclave, AI, tactical preview, or replay.
import {
  FRAMES,
  newGame,
  info,
  normalMoves,
  spellActions,
  playMove,
  playSpell,
  isCheck,
  stunnedAt,
} from './engine.mjs?v=22.0';
import {createAcademyProgress,loadAcademyRegistry,evaluateAcademyStep,resolveAcademyPower} from './academy-core.mjs?v=24.0.0';
import {filterGuidedActions} from './tutorial-guidance.mjs?v=24.0.0';
import {AUTONOMY_STORAGE_KEY,AUTONOMY_PUZZLES,AUTONOMY_LEVELS,getAutonomyPuzzle,createAutonomyProgress,evaluateAutonomyPosition,chooseAutonomyReply} from './academy-autonomy.mjs?v=22.0';

const STARTER_IDS = Object.freeze(['mag', 'volt', 'excalibur']);

function make(doc, tag, cls = '', txt = '') {
  const el = doc.createElement(tag);
  if (cls) el.className = cls;
  if (txt) el.textContent = txt;
  return el;
}

function formatSpellRule(sp) {
  const unlock = sp.unlock ? `T${sp.unlock}` : 'T1';
  const cd = sp.cd > 0 ? `CD ${sp.cd}` : sp.uses === 1 ? 'Ultime · sans CD' : 'Sans CD';
  const charges = `${sp.uses} charge${sp.uses > 1 ? 's' : ''}`;
  return `${unlock} · ${cd} · ${charges}`;
}

export function buildLessonBriefing(lessonId) {
  const frame = FRAMES[lessonId];
  if (!frame) throw new Error(`Starter tutoriel inconnu : ${lessonId}`);
  return {
    id: lessonId,
    name: frame.name,
    role: frame.role,
    color: frame.color,
    sigil: frame.sigil,
    passive: frame.desc,
    spells: frame.spells.map((sp, index) => ({
      index: index + 1,
      id: sp.id,
      name: sp.name,
      en: sp.en,
      unlock: sp.unlock || 1,
      cd: sp.cd,
      uses: sp.uses,
      ruleSummary: formatSpellRule(sp),
      desc: sp.desc,
    })),
  };
}

function spellWaitFor(game, side, spellId) {
  const slot = game.slots?.[side]?.[spellId];
  if (!slot) return null;
  return Math.max(0, slot.readyAt - game.turns[side]);
}

export const TUTORIAL_LESSONS = Object.freeze([
  Object.freeze({
    id: 'mag',
    opponent: 'volt',
    rapid: false,
    fen: '4k3/p2p4/8/2P1P3/8/8/3P4/4K3 w - - 0 1',
    tagline: 'Contrôle · délai T2, recharge CD 3 et passif Polarité',
    cooldownNote: 'Un pouvoir remplace le coup du tour. T indique le tour personnel de déblocage ; CD compte tes tours personnels d’attente avant la recharge.',
    steps: Object.freeze([
      Object.freeze({
        id: 'mag-unlock',
        title: 'Passer au Tour 2 pour débloquer Attraction',
        objective: 'Attraction affiche « Disponible T2 » : elle est verrouillée au Tour 1. Avance ton pion d2 d’une seule case vers d3 pour atteindre le Tour 2 et laisser d4 libre.',
        hint: 'Garde c5 et e5 en place. Avance d2→d3 pour que d4, d5 et d6 restent libres.',
        focusSquare: 'd2',
        expectedMode: 'move',
        reply: Object.freeze({ from: 'a7', to: 'a6' }),
        verify(game) {
          const last = game.log.at(-1);
          if (!last || last.color !== 'w' || last.type !== 'move' || game.last?.from !== 'd2' || game.last?.to !== 'd3') {
            return { ok: false, reason: 'Avance d2→d3, en laissant d4 libre, pour atteindre le Tour 2.' };
          }
          const c5 = game.chess.get('c5');
          const e5 = game.chess.get('e5');
          const d7 = game.chess.get('d7');
          if (c5?.color !== 'w' || e5?.color !== 'w') {
            return { ok: false, reason: 'Conserve tes deux pions c5 et e5 pour activer Polarité à l’étape suivante. Réinitialise l’étape et avance d2.' };
          }
          if (game.chess.get('d4') || game.chess.get('d6') || game.chess.get('d5') || d7?.type !== 'p' || d7?.color !== 'b') {
            return { ok: false, reason: 'Les cases d4, d5 et d6 doivent rester libres pour attirer d7. Réinitialise l’étape et joue d2→d3.' };
          }
          if (!normalMoves(game, 'a7').some(m => m.to === 'a6')) {
            return { ok: false, reason: 'Réinitialise l’étape et joue d2→d3 pour poursuivre l’exercice.' };
          }
          return { ok: true };
        },
        successText() {
          return 'Tour 2 atteint : Attraction passe de « Disponible T2 » à Prêt (3/3 charges).';
        },
      }),
      Object.freeze({
        id: 'mag-pull',
        title: 'Lancer Attraction et observer CD 3 + Polarité',
        objective: 'Active Attraction (clic ou touche 1), clique le pion noir d7, puis la case d5 pour l’attirer entre tes pions c5 et e5. Il restera 2 charges sur 3 (CD 3). Observe que Polarité bloque le pion d5 malgré d4 libre.',
        hint: 'Clique la carte Attraction (ou touche 1), puis clique d7, puis d5.',
        focusSquare: 'd7',
        expectedMode: 'spell',
        expectedSpell: 'pull',
        reply: null,
        verify(game) {
          const last = game.log.at(-1);
          if (!last || last.color !== 'w' || last.type !== 'spell' || last.id !== 'pull') {
            return { ok: false, reason: 'Cet exercice attend le pouvoir Attraction (touche 1) sur d7→d5, pas un coup classique.' };
          }
          const d5 = game.chess.get('d5');
          if (game.last?.from !== 'd7' || game.last?.to !== 'd5' || d5?.type !== 'p' || d5?.color !== 'b') {
            return { ok: false, reason: 'Attire le pion noir d7 jusqu’en d5 pour le coincer entre c5 et e5.' };
          }
          const pullRemaining = game.slots.w.pull.remaining;
          const pullCd = spellWaitFor(game, 'w', 'pull');
          const d5Blocked = !game.chess.get('d4')
            && ['c5','e5'].every(s => game.chess.get(s)?.color === 'w')
            && normalMoves(game, 'd5').every(m => m.to !== 'd4');
          if (pullRemaining !== 2 || pullCd !== 3 || !d5Blocked) {
            return { ok: false, reason: 'L’état attendu (CD 3, 2/3 charges et Polarité sur d5) n’est pas vérifié.' };
          }
          return { ok: true };
        },
        successText(game) {
          const cd = spellWaitFor(game, 'w', 'pull');
          const rem = game.slots.w.pull.remaining;
          return `Validé ! Attraction passe à ${rem}/3 charges en recharge CD ${cd}. Entre c5 et e5, le pion noir d5 ne peut plus avancer malgré d4 libre (passif Polarité).`;
        },
      }),
    ]),
  }),

  Object.freeze({
    id: 'volt',
    opponent: 'excalibur',
    rapid: false,
    fen: '4k3/p7/8/4q3/8/8/P2P4/R3K3 w Q - 0 1',
    tagline: 'Mobilité · pouvoir T1 pour parer un échec, CD 3 et passif Surcharge',
    cooldownNote: 'Vitesse est disponible dès T1 (CD 3), tandis que Bouclier électrique attend T5 (CD 4) et Décharge attend T10 (Ultime).',
    steps: Object.freeze([
      Object.freeze({
        id: 'volt-speed',
        title: 'Parer l’échec dès le Tour 1 avec Vitesse',
        objective: 'Ton Roi e1 est en échec par la Dame e5. Active Vitesse (touche 1, prête dès T1), clique le pion d2 puis bloque l’échec en e3 ou e4. Vitesse permet d’atteindre une case libre voisine de la première case d’avance (ici d3), sans capture.',
        hint: 'Un pouvoir légal peut parer un échec : active Vitesse (touche 1), clique d2 puis e3 ou e4.',
        focusSquare: 'd2',
        expectedMode: 'spell',
        expectedSpell: 'speed',
        reply: Object.freeze({ from: 'e5', to: 'h5' }),
        verify(game) {
          const last = game.log.at(-1);
          if (!last || last.color !== 'w' || last.type !== 'spell' || last.id !== 'speed') {
            return { ok: false, reason: 'Pare l’échec avec le pouvoir Vitesse (touche 1) sur le pion d2 vers e3 ou e4.' };
          }
          if (isCheck(game, 'w') || game.last?.from !== 'd2' || !['e3', 'e4'].includes(game.last?.to)) {
            return { ok: false, reason: 'Place le pion d2 sur e3 ou e4 grâce à Vitesse pour intercepter l’échec.' };
          }
          const rem = game.slots.w.speed.remaining;
          const cd = spellWaitFor(game, 'w', 'speed');
          if (rem !== 2 || cd !== 3) {
            return { ok: false, reason: 'Vitesse devait passer à 2/3 charges et CD 3.' };
          }
          return { ok: true };
        },
        successText() {
          return 'Échec paré par Vitesse ! Le pouvoir passe en recharge CD 3 (2/3 charges).';
        },
      }),
      Object.freeze({
        id: 'volt-surcharge',
        title: 'Jouer pendant le CD 3 avec le passif Surcharge',
        objective: 'Vitesse est en CD 3 (Bouclier T5, Décharge T10). Utilise le passif Surcharge : déplace ta Tour a1 à travers le pion allié a2 vers une case libre (a3 à a6).',
        hint: 'Clique la Tour a1 puis une case libre de la colonne a au-delà du pion a2 (a3, a4, a5 ou a6).',
        focusSquare: 'a1',
        expectedMode: 'move',
        reply: null,
        verify(game) {
          const last = game.log.at(-1);
          if (!last || last.color !== 'w' || last.type !== 'move') {
            return { ok: false, reason: 'Joue un déplacement classique de la Tour a1 à travers ton pion a2 (passif Surcharge).' };
          }
          const a2 = game.chess.get('a2');
          if (game.last?.from !== 'a1' || !['a3', 'a4', 'a5', 'a6'].includes(game.last?.to) || a2?.type !== 'p' || a2?.color !== 'w') {
            return { ok: false, reason: 'Déplace la Tour a1 par-dessus le pion allié a2 vers a3, a4, a5 ou a6 (sans capture).' };
          }
          const cd = spellWaitFor(game, 'w', 'speed');
          if (cd !== 2) {
            return { ok: false, reason: 'Le temps de recharge de Vitesse devait diminuer à CD 2.' };
          }
          return { ok: true };
        },
        successText(game) {
          const cd = spellWaitFor(game, 'w', 'speed');
          return `Validé ! Surcharge a laissé la Tour traverser a2 sans capture, et Vitesse est descendue à CD ${cd} (2/3 charges).`;
        },
      }),
    ]),
  }),

  Object.freeze({
    id: 'excalibur',
    opponent: 'mag',
    rapid: true,
    fen: '4k3/p7/3r4/8/3N4/8/3P4/4K3 w - - 0 1',
    tagline: 'Offensive · immobilisation (CD 4), Ultime à distance (1 charge) et Parade',
    cooldownNote: 'En duel standard : Élan tranchant T2 (CD 4), Aveuglement T5 (CD 4), Lame exaltée T12 (Ultime 1 charge). Dans cet exercice, le délai initial est levé, mais les charges et les CD restent actifs.',
    steps: Object.freeze([
      Object.freeze({
        id: 'excalibur-blind',
        title: 'Immobiliser la Tour noire avec Aveuglement radial (CD 4)',
        objective: 'La Tour noire d6 menace ton Cavalier d4. Active Aveuglement radial (touche 2), clique d4 puis la Tour d6 (portée 2) pour l’immobiliser. Il restera 1 charge sur 2, en CD 4.',
        hint: 'Active Aveuglement radial (touche 2), clique ton Cavalier d4, puis la Tour noire d6.',
        focusSquare: 'd4',
        expectedMode: 'spell',
        expectedSpell: 'blind',
        reply: Object.freeze({ from: 'a7', to: 'a6' }),
        verify(game) {
          const last = game.log.at(-1);
          if (!last || last.color !== 'w' || last.type !== 'spell' || last.id !== 'blind') {
            return { ok: false, reason: 'Utilise Aveuglement radial (touche 2) depuis d4 sur la Tour noire d6.' };
          }
          if (game.last?.from !== 'd4' || game.last?.to !== 'd6' || !stunnedAt(game, 'd6')) {
            return { ok: false, reason: 'Cible la Tour noire en d6 depuis d4 pour l’immobiliser.' };
          }
          if (normalMoves(game, 'd6').length !== 0) {
            return { ok: false, reason: 'La Tour d6 devrait être immobilisée pour le tour noir.' };
          }
          const rem = game.slots.w.blind.remaining;
          const cd = spellWaitFor(game, 'w', 'blind');
          if (rem !== 1 || cd !== 4) {
            return { ok: false, reason: 'Aveuglement radial devait passer à 1/2 charges et CD 4.' };
          }
          return { ok: true };
        },
        successText() {
          return 'Tour d6 immobilisée ! Les Noirs ne peuvent pas la bouger, et Aveuglement radial passe en CD 4 (1/2).';
        },
      }),
      Object.freeze({
        id: 'excalibur-blade',
        title: 'Éliminer à distance avec l’Ultime Lame exaltée',
        objective: 'Aveuglement radial est en CD 4. Active l’Ultime Lame exaltée (touche 3, 1 charge), clique d4 puis élimine la Tour d6 à distance en ligne droite.',
        hint: 'Active Lame exaltée (touche 3), clique ton Cavalier d4, puis la Tour noire d6 (sans obstacle sur d5).',
        focusSquare: 'd4',
        expectedMode: 'spell',
        expectedSpell: 'blade',
        reply: null,
        verify(game) {
          const last = game.log.at(-1);
          if (!last || last.color !== 'w' || last.type !== 'spell' || last.id !== 'blade') {
            return { ok: false, reason: 'Utilise l’Ultime Lame exaltée (touche 3) depuis d4 sur la Tour noire d6.' };
          }
          const d4 = game.chess.get('d4');
          if (game.last?.from !== 'd4' || game.last?.to !== 'd6' || game.chess.get('d6') || d4?.type !== 'n' || d4?.color !== 'w') {
            return { ok: false, reason: 'Lame exaltée doit éliminer la Tour d6 à distance tout en laissant ton Cavalier en d4.' };
          }
          const bladeRem = game.slots.w.blade.remaining;
          const blindCd = spellWaitFor(game, 'w', 'blind');
          if (bladeRem !== 0 || blindCd !== 3) {
            return { ok: false, reason: 'Lame exaltée devait être épuisée (0/1) et Aveuglement passer à CD 3.' };
          }
          return { ok: true };
        },
        successText(game) {
          const blindCd = spellWaitFor(game, 'w', 'blind');
          return `Validé ! Lame exaltée a éliminé d6 à distance (0/1 · Épuisé) et Aveuglement radial est passé à CD ${blindCd}.`;
        },
      }),
    ]),
  }),
]);

export function getTutorialLesson(id) {
  return TUTORIAL_LESSONS.find(l => l.id === id) || null;
}

export function createTutorialGame(lessonId) {
  const lesson = getTutorialLesson(lessonId);
  if (!lesson) throw new Error(`Leçon tutoriel inconnue : ${lessonId}`);
  return newGame(lesson.id, lesson.opponent, lesson.fen, { rapid: lesson.rapid });
}

export function applyScriptedReply(game, reply) {
  if (!reply) return false;
  const legal = normalMoves(game, reply.from).some(
    m => m.to === reply.to && (!reply.promotion || m.promotion === reply.promotion)
  );
  if (!legal) return false;
  return playMove(game, reply.from, reply.to, reply.promotion);
}

export function replayTutorialToStep(lessonId, history = []) {
  const g = createTutorialGame(lessonId);
  for (const item of history) {
    const ok = item.type === 'spell'
      ? playSpell(g, item.id, item.from, item.to)
      : playMove(g, item.from, item.to, item.promotion);
    if (!ok) throw new Error(`Échec de restauration de l’étape tutoriel (${lessonId})`);
  }
  return g;
}

export function evaluateTutorialStep(lesson, stepIndex, game) {
  const step = lesson?.steps?.[stepIndex];
  if (!step) return { outcome: 'retry', message: 'Étape introuvable.' };
  const verdict = step.verify(game);
  if (!verdict.ok) {
    return {
      outcome: 'retry',
      message: verdict.reason || step.hint,
      reply: null,
    };
  }
  const hasNext = stepIndex + 1 < lesson.steps.length;
  return {
    outcome: hasNext ? 'advance' : 'complete',
    message: step.successText(game),
    reply: step.reply || null,
  };
}

// A23c: one vocabulary for the exercise and the locked board, independent
// of the engine's turn or terminal state.
export function tutorialLockPresentation(status,mode){
  if(mode==='autonomy'&&status==='retry')return ['Académie · Objectif non atteint','Réessaie la position.'];
  if(mode==='autonomy'&&status==='waiting_reply')return ['Académie · Réponse noire','Attends le coup noir de démonstration.'];
  switch(status){
    case 'autonomy_done':return ['Académie · Épreuve réussie','Observe le plateau final ou retourne aux épreuves.'];
    case 'power_done':return ['Académie · Exercice validé','Observe le résultat puis retourne à l’Académie.'];
    case 'module_done':return ['Académie · Module validé','Retourne à l’Académie pour choisir un autre module, ou rejoue celui-ci.'];
    case 'step_done':return ['Académie · Étape validée','Observe le résultat puis passe à l’étape suivante.'];
    case 'retry':return ['Tutoriel · Étape à réinitialiser','Réinitialise l’étape pour réessayer.'];
    case 'lesson_done':return ['Tutoriel · Leçon validée','Passe à la Warframe suivante ou rejoue la leçon.'];
    case 'all_done':return ['Tutoriel · Parcours terminé','Quitte le tutoriel ou rejoue le parcours.'];
    case 'waiting_reply':return ['Tutoriel · Réponse de démonstration','Attends le coup de démonstration du camp noir.'];
    default:return ['Tutoriel · Validation de l’étape','Attends la validation de ton coup.'];
  }
}

export function createTutorialController({
  isDiscoveryTrack,
  isAcademyTrack = isDiscoveryTrack,
  academyRegistry = null,
  academyLoader = loadAcademyRegistry,
  academyStorage = (()=>{try{return globalThis.localStorage;}catch{return null;}})(),
  loadGame,
  applyReply,
  onExit,
  onLockChange,
  getGame,
  focusOn,
  replyDelayMs = 300,
  doc = typeof document !== 'undefined' ? document : null,
  reducedMotion = () => {
    try {
      return Boolean(doc?.getElementById('reducedFx')?.checked)
        || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      return false;
    }
  },
}) {
  const $ = id => doc?.getElementById(id) || null;
  let active = false;
  let mode = 'fundamentals';
  let confirmModuleReset=false,directPower=false;
  let puzzle=null,hintLevel=0;
  const autonomyProgress=createAutonomyProgress(academyStorage);
  let moduleId = null, registry = academyRegistry, progress = registry?createAcademyProgress(registry,academyStorage):null, loading = null, loadError = '';
  let lessonIndex = 0;
  let stepIndex = 0;
  let status = 'idle'; // 'idle' | 'playing' | 'waiting_reply' | 'retry' | 'step_done' | 'module_done' | 'lesson_done' | 'all_done'
  let feedback = '';
  let applyingReply = false;
  let replyTimer = null;
  let stepHistory = []; // committed actions leading into current stepIndex
  const completed = new Set();

  function clearReplyTimer() {
    if (replyTimer !== null) {
      clearTimeout(replyTimer);
      replyTimer = null;
    }
  }

  function currentLesson() {
    if(mode==='autonomy')return {id:puzzle.frameId,steps:[puzzle],tagline:AUTONOMY_LEVELS[puzzle.level],cooldownNote:'Pouvoirs débloqués dès le départ pour ces positions. Recharge et charges habituelles, réponses noires déterministes.'};
    return mode==='academy'?registry.get(moduleId):TUTORIAL_LESSONS[lessonIndex];
  }

  function currentStep() {
    return currentLesson().steps[stepIndex];
  }

  function isInputLocked() {
    if (!active) return false;
    return status === 'waiting_reply' || status === 'retry' || status === 'step_done' || status === 'module_done' || status === 'lesson_done' || status === 'all_done' || status==='autonomy_done' || status==='power_done';
  }

  // Keep the engine's own actions and identities; the guide gates only
  // learner choices, never the demo reply or the independent verifier.
  function allowedActions(kind,id,actions){
    if(!active)return actions;
    if(status!=='playing')return [];
    if(mode==='autonomy')return actions;
    return filterGuidedActions(currentStep(),mode,kind,id,actions);
  }

  function syncEntry() {
    const allowed = Boolean(isDiscoveryTrack());
    const openBtn = $('openTutorial');
    const hintEl = $('tutorialEntryHint');
    if (openBtn) openBtn.disabled = !allowed;
    for (const btn of doc?.querySelectorAll('[data-tutorial-frame]') || []) {
      btn.disabled = !allowed;
    }
    if (hintEl) {
      hintEl.hidden = allowed;
      hintEl.textContent = allowed
        ? ''
        : 'Tutoriel disponible en mode Découverte uniquement (solo, sans gain de Vestiges).';
    }
    renderAcademySelection();renderAutonomySelection();
  }

  function renderAcademySelection() {
    const select=$('academyFrame'),btn=$('openAcademyLesson'),summary=$('academyProgress');
    if(!select&&!btn&&!summary)return;
    if(!registry){if(btn)btn.disabled=true;if(select)select.disabled=true;if(summary)summary.textContent=loadError||'Chargement des modules de l’Académie…';return;}
    const tier=$('academyTier')?.value||'all',query=$('academySearch')?.value||'',matches=registry.filter(tier,query);
    if(select){const old=select.value||moduleId;select.replaceChildren(...matches.map(l=>{
      const n=progress.count(l.id),option=make(doc,'option','',FRAMES[l.id].name+' · '+n+'/'+l.steps.length);option.value=l.id;return option;
     }));if(matches.some(l=>l.id===old))select.value=old;else if(matches.length)select.value=matches[0].id;select.disabled=!matches.length;}
    if(btn)btn.disabled=!isAcademyTrack()||!matches.length;
    if(summary){const v=progress.summary();summary.textContent=v.complete+'/'+v.total+' modules · '+v.doneSteps+'/'+v.totalSteps+' exercices'+(matches.length?'':' · Aucun résultat')+(v.storageIssue?' · Stockage local indisponible':'');}
    const list=$('academyModuleList');if(list){list.replaceChildren(...matches.map(l=>{const b=make(doc,'button','academy-module',FRAMES[l.id].name+' · '+progress.count(l.id)+'/'+l.steps.length);b.type='button';b.dataset.academyFrame=l.id;b.disabled=!isAcademyTrack();b.classList.toggle('is-done',progress.complete(l.id));b.addEventListener('click',()=>{if(select)select.value=l.id;startModule(l.id);});return b;}));}
  }

  function prepareAcademy(){
    if(registry){renderAcademySelection();return Promise.resolve(registry);}
    if(!loading){loadError='';loading=Promise.resolve().then(()=>academyLoader()).then(result=>{const restored=createAcademyProgress(result,academyStorage);registry=result;progress=restored;renderAcademySelection();return registry;}).catch(()=>{loadError='Modules indisponibles. Recharge cette page pour réessayer.';renderAcademySelection();return null;});}
    return loading;
  }

  function createModuleStep(lesson,index){
    const step=lesson.steps[index],g=step.createGame();
    if(g?.frames?.w!==lesson.id||g.chess?.turn()!==(step.learnerSide??'w'))throw Error('État pédagogique invalide : '+lesson.id+':'+step.id);
    return g;
  }

  // Each module step owns its own fixture. Never replay a previous exercise or
  // let a successful action silently replace the observed result on the board.
  function startModule(id,{restart=false,stepAt=null,targeted=false}={}){
    const lesson=registry?.get(id);if(!isAcademyTrack()||!lesson)return false;
    const next=restart?0:progress.firstUnfinished(id),index=stepAt??(next<0?0:next);
    if(!Number.isInteger(index)||index<0||index>=lesson.steps.length)return false;
    let g;try{g=createModuleStep(lesson,index);}catch{const message=$('academyProgress');if(message)message.textContent='Exercice indisponible : '+FRAMES[id].name;return false;}
    clearReplyTimer();confirmModuleReset=false;directPower=targeted;active=true;mode='academy';moduleId=id;stepIndex=index;status='playing';feedback='';stepHistory=[];
    loadGame(g,currentStep().focusSquare);renderBar();return true;
  }

  async function openAcademyPower(frameId,spellId){
    if(active||!isAcademyTrack())return false;
    const r=registry??await prepareAcademy();
    if(active||!isAcademyTrack())return false;
    const target=resolveAcademyPower(r,frameId,spellId);
    return !!target&&startModule(frameId,{stepAt:target.index,targeted:true});
  }

  function renderAutonomySelection(){
    const list=$('autonomyList'),summary=$('autonomyProgress');
    if(summary)summary.textContent=autonomyProgress.snapshot().length+'/'+AUTONOMY_PUZZLES.length+' épreuves réussies'+(autonomyProgress.storageIssue()?' · Stockage local indisponible':'');
    if(!list)return;
    const focused=doc?.activeElement?.dataset?.autonomyPuzzle;
    const buttons=AUTONOMY_PUZZLES.map(p=>{
      const b=make(doc,'button','academy-module',FRAMES[p.frameId].name+' · '+p.title+' · '+AUTONOMY_LEVELS[p.level]+(autonomyProgress.has(p.id)?' · Réussie':''));
      b.type='button';b.id='autonomy-'+p.id;b.dataset.autonomyPuzzle=p.id;b.disabled=!isAcademyTrack();
      b.classList.toggle('is-done',autonomyProgress.has(p.id));b.addEventListener('click',()=>startAutonomy(p.id));
      return b;
    });
    list.replaceChildren(...buttons);
    if(focused)buttons.find(b=>b.dataset.autonomyPuzzle===focused)?.focus({preventScroll:true});
  }

  function startAutonomy(id){
    const candidate=getAutonomyPuzzle(id);if(!candidate||!isAcademyTrack())return false;
    let g;try{g=candidate.createGame();}catch{return false;}
    clearReplyTimer();active=true;mode='autonomy';puzzle=candidate;stepIndex=0;directPower=false;confirmModuleReset=false;moduleId=null;
    status='playing';feedback='';stepHistory=[];hintLevel=0;
    loadGame(g,null);renderBar();$('tutorialHeading')?.focus();return true;
  }
  function revealAutonomyHint(){
    if(!active||mode!=='autonomy'||status!=='playing'||hintLevel>=puzzle.hints.length)return false;
    const focusedHint=doc?.activeElement===$('autonomyHint');
    hintLevel++;renderBar();
    if(focusedHint&&hintLevel===puzzle.hints.length)$('autonomyHintText')?.focus({preventScroll:true});
    return true;
  }

  function renderMemo(lesson, game) {
    const list = $('tutorialSpellList');
    const note = $('tutorialCooldownNote');
    const passive = $('tutorialPassiveText');
    if (!list) return;
    const briefing = buildLessonBriefing(lesson.id);
    if (passive) passive.textContent = `Passif · ${briefing.passive}`;
    if (note) note.textContent = lesson.cooldownNote;
    list.replaceChildren();
    for (const sp of briefing.spells) {
      const li = make(doc, 'li', 'tutorial-spell-item');
      li.style.setProperty('--frame', briefing.color);
      const slot = game?.slots?.w?.[sp.id];
      const wait = game ? spellWaitFor(game, 'w', sp.id) : null;
      let liveState = '';
      if (game && slot) {
        const spellDef = FRAMES[lesson.id].spells.find(x => x.id === sp.id);
        const unlockWait = Math.max(0, slot.unlockAt - game.turns.w);
        if (slot.remaining === 0) liveState = 'Épuisé (0/' + sp.uses + ')';
        else if (unlockWait > 0) liveState = `Disponible T${game.turns.w + unlockWait + 1}`;
        else if (wait > 0) liveState = `CD ${wait} (${slot.remaining}/${sp.uses})`;
        else if (spellDef) liveState = `Prêt (${slot.remaining}/${sp.uses})`;
      }
      const head = make(doc, 'div', 'tutorial-spell-head');
      head.append(
        make(doc, 'strong', '', `${sp.index}. ${sp.name}`),
        make(doc, 'span', 'code', liveState ? `${sp.ruleSummary} · ${liveState}` : sp.ruleSummary)
      );
      li.append(head, make(doc, 'p', '', sp.desc));
      list.append(li);
    }
  }

  function renderBar() {
    const bar = $('tutorialBar');
    if (!bar) return;
    bar.hidden = !active;
    doc?.body?.classList.toggle('tutorial-active', active);
    if (!active) return;

    const lesson = currentLesson();
    const step = currentStep();
    const briefing = buildLessonBriefing(lesson.id);
    const game = getGame();

    bar.style.setProperty('--frame', briefing.color);

    const eyebrow=$('tutorialModeLabel');if(eyebrow)eyebrow.textContent=mode==='autonomy'?'ÉPREUVE D’AUTONOMIE · SANS VESTIGES':'TUTORIEL INTERACTIF · SOLO DÉCOUVERTE';
    const heading = $('tutorialHeading');
    if (heading) {
      heading.textContent = mode==='autonomy'?`Épreuve · ${briefing.name}`:`${mode==='academy'?'Académie':'Tutoriel'} · ${briefing.name} (${stepIndex + 1}/${lesson.steps.length})`;
    }
    const subtitle = $('tutorialSubtitle');
    if(subtitle){
      if(mode==='autonomy'){
        const remain=Math.max(0,puzzle.maxTurns-(game?.log.filter(x=>x.color==='w').length??0)),plural=remain===1?'':'s';
        subtitle.textContent=lesson.tagline+` · ${remain} coup${plural} blanc${plural} restant${plural}`;
      }else subtitle.textContent=lesson.tagline+(mode==='academy'&&step.learnerSide==='b'?' · Observation : tu joues les Noirs':'');
    }

    const stepTitle = $('tutorialStepTitle');
    if (stepTitle) stepTitle.textContent = step.title;

    const objective = $('tutorialObjective');
    if (objective) objective.textContent = mode==='autonomy'?step.objective:isInputLocked() ? tutorialLockPresentation(status)[1] : step.objective;
    const hintButton=$('autonomyHint'),hintText=$('autonomyHintText');
    if(hintButton){hintButton.hidden=mode!=='autonomy';hintButton.disabled=status!=='playing'||hintLevel>=2;hintButton.textContent=hintLevel===0?'Indice 1 (facultatif)':hintLevel===1?'Indice 2 (facultatif)':'Indices affichés';}
    if(hintText){hintText.hidden=mode!=='autonomy'||hintLevel===0;hintText.textContent=mode==='autonomy'?puzzle.hints.slice(0,hintLevel).join(' — '):'';}

    const fb = $('tutorialFeedback');
    if (fb) {
      fb.textContent=confirmModuleReset?'Effacer uniquement les validations de '+briefing.name+' ? Clique de nouveau pour confirmer, ou choisis une autre action.':feedback;
      fb.dataset.tone = confirmModuleReset?'warn':status === 'retry' ? 'warn' : (status === 'step_done' || status === 'module_done' || status === 'lesson_done' || status === 'all_done' || status==='autonomy_done'||status==='power_done') ? 'ok' : 'info';
      fb.hidden = !feedback&&!confirmModuleReset;
    }

    for (const btn of doc?.querySelectorAll('[data-tutorial-switch]') || []) {
      btn.hidden=mode!=='fundamentals';
      const id = btn.dataset.tutorialSwitch;
      const done = completed.has(id);
      const isCurrent = id === lesson.id;
      btn.setAttribute('aria-current', isCurrent ? 'step' : 'false');
      btn.classList.toggle('is-current', isCurrent);
      btn.classList.toggle('is-done', done);
      const label = FRAMES[id]?.name || id;
      btn.textContent = done ? `✓ ${label}` : label;
    }

    const nextBtn = $('tutorialNext');
    if (nextBtn) {
      const showNext = status === 'step_done' || status === 'module_done' || status === 'lesson_done' || status === 'all_done'||status==='autonomy_done'||status==='power_done';
      nextBtn.hidden = !showNext;
      if(mode==='autonomy'){nextBtn.textContent='Retour aux épreuves';}
      else if(directPower&&mode==='academy'){nextBtn.textContent='Retour à l’Académie';}
      else if(mode==='academy'){nextBtn.textContent=status==='step_done'?'Étape suivante →':'Retour à l’Académie';}
      else if (status === 'all_done') {
        nextBtn.textContent = 'Rejouer depuis Mag ↺';
      } else {
        const nextUnfinished = TUTORIAL_LESSONS.findIndex(l => !completed.has(l.id));
        const nextLesson = TUTORIAL_LESSONS[nextUnfinished >= 0 ? nextUnfinished : (lessonIndex + 1) % TUTORIAL_LESSONS.length];
        const nextName = FRAMES[nextLesson.id].name;
        nextBtn.textContent = `Warframe suivante : ${nextName} →`;
      }
    }

    const resetStepBtn = $('tutorialResetStep');
    if (resetStepBtn) {
      resetStepBtn.disabled = status === 'waiting_reply';
      resetStepBtn.textContent=mode==='autonomy'?'Réinitialiser la position':"Réinitialiser l'étape";
      resetStepBtn.classList.toggle('is-emphasized', status === 'retry');
    }

    const replayBtn=$('tutorialReplay');if(replayBtn)replayBtn.hidden=mode==='autonomy';
    const resetAllBtn = $('tutorialResetAll');
    if (resetAllBtn) {
      resetAllBtn.textContent=mode==='academy'?(confirmModuleReset?'Confirmer la remise à zéro de '+briefing.name:'Effacer les validations de '+briefing.name):'Tout réinitialiser';
      resetAllBtn.classList.toggle('is-emphasized',mode==='academy'&&confirmModuleReset);
      resetAllBtn.hidden=mode==='autonomy'||directPower?true:mode==='academy'?progress.count(moduleId)===0:completed.size===0&&lessonIndex===0&&stepIndex===0&&status==='playing';
    }

    renderMemo(lesson, game);
  }

  function startLesson(id = 'mag') {
    if (!isDiscoveryTrack()) {
      syncEntry();
      return false;
    }
    const idx = TUTORIAL_LESSONS.findIndex(l => l.id === id);
    if (idx < 0) return false;
    clearReplyTimer();
    active = true;
    mode='fundamentals';moduleId=null;confirmModuleReset=false;directPower=false;
    lessonIndex = idx;
    stepIndex = 0;
    status = 'playing';
    feedback = '';
    stepHistory = [];
    const lesson = currentLesson();
    const g = createTutorialGame(lesson.id);
    loadGame(g, lesson.steps[0].focusSquare);
    renderBar();
    return true;
  }

  function resetCurrentStep() {
    if (!active || status === 'waiting_reply') return false;
    if(mode==='autonomy')return startAutonomy(puzzle.id);
    clearReplyTimer();
    confirmModuleReset=false;
    status = 'playing';
    feedback = 'Étape réinitialisée. ' + currentStep().hint;
    const lesson = currentLesson();
    let g;try{g=mode==='academy'?createModuleStep(lesson,stepIndex):replayTutorialToStep(lesson.id,stepHistory);}catch{status='retry';feedback='Impossible de reconstruire cette étape. Retourne à l’Académie.';renderBar();onLockChange?.();return false;}
    loadGame(g, currentStep().focusSquare);
    renderBar();
    return true;
  }

  function replayCurrentLesson() {
    if (!active) return false;
    if(mode==='autonomy')return startAutonomy(puzzle.id);
    if(mode==='academy')return startModule(moduleId,directPower?{stepAt:stepIndex,targeted:true}:{restart:true});
    completed.delete(currentLesson().id);
    return startLesson(currentLesson().id);
  }

  function resetAll() {
    if (!active||mode==='autonomy'||directPower) return false;
    if(mode==='academy'){
      if(progress.count(moduleId)===0)return false;
      if(!confirmModuleReset){confirmModuleReset=true;renderBar();return false;}
      confirmModuleReset=false;progress.clearModule(moduleId);renderAcademySelection();return startModule(moduleId,{restart:true});
    }
    completed.clear();
    return startLesson(STARTER_IDS[0]);
  }

  function goNext() {
    if (!active) return false;
    if(mode==='autonomy'||directPower){if(status!=='autonomy_done'&&status!=='power_done')return false;exit();return true;}
    if(mode==='academy'){
      if(confirmModuleReset){confirmModuleReset=false;renderBar();}
      if(status==='module_done'){exit();return true;}
      if(status!=='step_done')return false;
      const next=stepIndex+1,lesson=currentLesson();let g;try{g=createModuleStep(lesson,next);}catch{status='retry';feedback='Étape suivante indisponible. Retourne à l’Académie.';renderBar();onLockChange?.();return false;}
      stepIndex=next;status='playing';feedback='';loadGame(g,currentStep().focusSquare);renderBar();return true;
    }
    if (status === 'all_done') {
      completed.clear();
      return startLesson(STARTER_IDS[0]);
    }
    const nextUnfinished = TUTORIAL_LESSONS.findIndex(l => !completed.has(l.id));
    const targetIdx = nextUnfinished >= 0
      ? nextUnfinished
      : (lessonIndex + 1) % TUTORIAL_LESSONS.length;
    return startLesson(TUTORIAL_LESSONS[targetIdx].id);
  }

  function exit() {
    if (!active) return;
    const wasModule=mode==='academy',wasAutonomy=mode==='autonomy',previousPuzzle=puzzle?.id;cleanup();
    onExit();
    (wasAutonomy?doc?.querySelector('[data-autonomy-puzzle="'+previousPuzzle+'"]'):wasModule?$('openAcademyLesson'):$('openTutorial'))?.focus();
  }

  function cleanup() {
    clearReplyTimer();
    active = false;
    confirmModuleReset=false;
    status = 'idle';
    feedback = '';
    stepHistory = [];
    applyingReply = false;directPower=false;hintLevel=0;
    const bar = $('tutorialBar');
    if (bar) bar.hidden = true;
    doc?.body?.classList.remove('tutorial-active');
  }

  function onActionCommitted(game) {
    if (!active || applyingReply || status!=='playing'||game!==getGame()) return;
    const lesson = currentLesson();
    const step = currentStep();
    if(mode==='autonomy'){
      const v=evaluateAutonomyPosition(puzzle,game);
      if(v.status==='success'){
        status='autonomy_done';feedback='Épreuve réussie : objectif atteint sur le plateau.';autonomyProgress.mark(puzzle.id);renderAutonomySelection();
      }else if(v.status==='retry'){status='retry';feedback='Objectif non atteint. Réessaie cette position quand tu veux.';}
      else if(game.chess.turn()==='b'){
        const reply=chooseAutonomyReply(puzzle,game);
        if(!reply){status='retry';feedback='Aucune réponse classique disponible pour cette position. Réessaie.';}
        else{
          status='waiting_reply';feedback='Réponse noire de démonstration.';renderBar();onLockChange?.();
          const finish=()=>{
            replyTimer=null;if(!active||mode!=='autonomy'||getGame()!==game||status!=='waiting_reply')return;
            applyingReply=true;const ok=applyReply(reply);applyingReply=false;
            const continuation=ok?evaluateAutonomyPosition(puzzle,game):{status:'retry'};
            status=ok&&continuation.status==='continue'&&game.chess.turn()==='w'?'playing':'retry';
            feedback=status==='playing'?'À toi de jouer.':'La position est terminée sans atteindre l’objectif. Réessaie.';
            renderBar();onLockChange?.();
          };
          const delay=reducedMotion()?0:replyDelayMs;
          if(delay<=0)finish();else replyTimer=setTimeout(finish,delay);
          return;
        }
      }
      renderBar();onLockChange?.();return;
    }
    if(mode==='academy'){
      confirmModuleReset=false;
      const verdict=evaluateAcademyStep(step,game);
      if(!verdict.ok){status='retry';feedback=verdict.reason;}
      else{progress.mark(moduleId,step.id);status=directPower?'power_done':stepIndex+1<lesson.steps.length?'step_done':'module_done';feedback=verdict.message+(status==='module_done'?' Module terminé !':'');renderAcademySelection();}
      renderBar();onLockChange?.();return;
    }
    const verdict = evaluateTutorialStep(lesson, stepIndex, game);

    if (verdict.outcome === 'retry') {
      status = 'retry';
      feedback = verdict.message;
      renderBar();
      onLockChange?.();
      return;
    }

    const committed = game.log.at(-1);
    const recordedAction = committed.type === 'spell'
      ? { type: 'spell', id: committed.id, from: game.last.from, to: game.last.to }
      : { type: 'move', from: game.last.from, to: game.last.to };

    if (verdict.outcome === 'advance') {
      const nextHistory = [...stepHistory, recordedAction];
      if (verdict.reply) {
        status = 'waiting_reply';
        feedback = verdict.message + ' Réponse noire en cours…';
        renderBar();
        onLockChange?.();
        const delay = reducedMotion() ? 0 : replyDelayMs;
        const finishReply = () => {
          replyTimer = null;
          if (!active) return;
          applyingReply = true;
          const ok = applyReply(verdict.reply);
          applyingReply = false;
          if (!ok) {
            status = 'retry';
            feedback = 'Réponse de démonstration indisponible. Réinitialise l’étape.';
            renderBar();
            onLockChange?.();
            return;
          }
          stepHistory = [...nextHistory, { type: 'move', from: verdict.reply.from, to: verdict.reply.to }];
          stepIndex += 1;
          status = 'playing';
          feedback = verdict.message;
          renderBar();
          onLockChange?.();
          if (focusOn && currentStep()?.focusSquare) focusOn(currentStep().focusSquare);
        };
        if (delay <= 0) finishReply();
        else replyTimer = setTimeout(finishReply, delay);
      } else {
        stepHistory = nextHistory;
        stepIndex += 1;
        status = 'playing';
        feedback = verdict.message;
        renderBar();
        onLockChange?.();
        if (focusOn && currentStep()?.focusSquare) focusOn(currentStep().focusSquare);
      }
      return;
    }

    // Lesson completed!
    completed.add(lesson.id);
    const allDone = STARTER_IDS.every(id => completed.has(id));
    status = allDone ? 'all_done' : 'lesson_done';
    feedback = allDone
      ? verdict.message + ' Parcours complet (Mag, Volt et Excalibur validés) !'
      : verdict.message;
    renderBar();
    onLockChange?.();
  }

  function bindUi() {
    $('openTutorial')?.addEventListener('click', () => startLesson(STARTER_IDS[0]));
    $('academyFundamentals')?.addEventListener('click',()=>startLesson(STARTER_IDS[0]));
    $('academyTier')?.addEventListener('change',renderAcademySelection);
    $('academySearch')?.addEventListener('input',renderAcademySelection);
    $('academyFrame')?.addEventListener('change',()=>{const btn=$('openAcademyLesson');if(btn)btn.disabled=!isAcademyTrack()||!registry?.get($('academyFrame').value);});
    $('openAcademyLesson')?.addEventListener('click',()=>startModule($('academyFrame')?.value));
    if($('academyFrame')||$('academyModuleList'))void prepareAcademy();
    for (const btn of doc?.querySelectorAll('[data-tutorial-frame]') || []) {
      btn.addEventListener('click', () => startLesson(btn.dataset.tutorialFrame));
    }
    for (const btn of doc?.querySelectorAll('[data-tutorial-switch]') || []) {
      btn.addEventListener('click', () => startLesson(btn.dataset.tutorialSwitch));
    }
    $('autonomyHint')?.addEventListener('click',revealAutonomyHint);
    doc?.defaultView?.addEventListener?.('storage',e=>{
      if((e.key===AUTONOMY_STORAGE_KEY||e.key===null)&&e.storageArea===academyStorage){
        autonomyProgress.syncStorage(e.key===null?null:e.newValue,e.oldValue);renderAutonomySelection();
      }
    });
    $('tutorialResetStep')?.addEventListener('click', resetCurrentStep);
    $('tutorialReplay')?.addEventListener('click', replayCurrentLesson);
    $('tutorialResetAll')?.addEventListener('click', resetAll);
    $('tutorialNext')?.addEventListener('click', goNext);
    $('tutorialExit')?.addEventListener('click', exit);
    syncEntry();
  }

  return {
    bindUi,
    syncEntry,
    startLesson,startModule,prepareAcademy,renderAcademySelection,openAcademyPower,startAutonomy,revealAutonomyHint,
    getLearnerSide:()=>active&&mode==='academy'?(currentStep()?.learnerSide??'w'):'w',
    getAcademyProgress:()=>progress?.snapshot()??{},
    getAutonomyProgress:()=>autonomyProgress.snapshot(),
    isGuided:()=>active&&mode!=='autonomy',
    resetCurrentStep,
    replayCurrentLesson,
    resetAll,
    goNext,
    exit,
    cleanup,
    onActionCommitted,
    isActive: () => active,
    isInputLocked,allowedActions,
    getState: () => ({
      active,
      lessonId: active ? currentLesson().id : null,
      stepIndex,
      status,
      mode,resetConfirmation:confirmModuleReset,completed: mode==='autonomy'?autonomyProgress.snapshot():mode==='academy'?(progress?.completed()??[]):[...completed],
      feedback,hintLevel:mode==='autonomy'?hintLevel:0,puzzleId:mode==='autonomy'?puzzle?.id:null,
    }),
  };
}
