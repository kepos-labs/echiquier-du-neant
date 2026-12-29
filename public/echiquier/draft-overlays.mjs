function make(tag, cls = '', txt = '') {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (txt) el.textContent = txt;
  return el;
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const PIECES = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };

export const FORMATION_NOTES = {
  rhino: '+ pion f3/f6 · 3 tours · 0 fou',
  nekros: '+ pions avancés c3/f3 (c6/f6)',
  vauban: 'Tours b/g · cavaliers a/h · sans roque',
  nidus: '14 pions · 2 tours · 3 cavaliers · aucune Dame · Pions avancés a3/b3/d3/e3/g3/h3 (rangée 6 pour les Noirs)',
  equinox: 'Aile Jour a–d / Nuit e–h · sans roque',
  mirage: '2 clones en c3/f3 (c6/f6)',
  khora: 'Venari en d3/d6 · trou en g1/g8',
  atlas: '2 Golems c3/f3 (c6/f6) · pas de cavalier',
  mesa: '4 Fous, aucun Cavalier',
  gauss: 'Pions d/e avancés en rangée 3 (6 pour les noirs)',
  wukong: 'Jumeaux d1/d3 (d8/d6 pour les noirs), aucune Dame',
  titania: 'Fous a/h, Tours c/f, sans roque',
  kullervo: '4 Fous, 3 Cavaliers, aucune Dame',
  siriusorion: 'Sirius d1/d8, Orion d3/d6 · aucune Dame · frère actif + étoiles',
  zephyr: 'Pions a/h avancés ; couture a/h active',
  yareli: 'Méruline a1/a8 · pion a2/a7 · grand roque interdit',
  xaku: 'Aucune tour · unités avancées en a3/d3/e3/h3 (rang 6 pour les noirs)',
};

const ANOMALY_LABELS = {
  topology: 'topologie',
  offboard: 'hors-jeu',
  autonomy: 'autonomie',
  'double-kit': 'double-kit',
  wheel: 'roue',
  kit: 'kit',
};

export function formatPowerMeta(sp) {
  return sp.uses + ' charge' + (sp.uses > 1 ? 's' : '')
    + (sp.unlock ? ' · T' + sp.unlock : '')
    + (sp.cd ? ' · CD ' + sp.cd : sp.uses === 1 ? ' · Ultime' : ' · Sans CD');
}

export function renderFormationSquares(container, id, formations) {
  const layout = formations?.[id];
  if (!layout) {
    container.replaceChildren();
    return;
  }
  const squares = [];
  for (const p of layout.toLowerCase()) {
    if (/[1-8]/.test(p)) {
      for (let i = 0; i < Number(p); i++) squares.push(make('span', 'empty-slot', '·'));
    } else {
      squares.push(make('span', '', id === 'yareli' && squares.length === 0 ? '≈' : id === 'wukong' && p === 'q' ? '◈' : id === 'siriusorion' && p === 'q' ? '☀' : PIECES[p]));
    }
  }
  container.replaceChildren(...squares);
}

export function formatAnomalyTag(id, anomalyFlagsFn) {
  if (typeof anomalyFlagsFn !== 'function') return '';
  const flags = anomalyFlagsFn(id);
  if (!flags?.length) return '';
  return 'ANOMALIE · ' + flags.map(f => ANOMALY_LABELS[f] || f).join(' / ');
}

export function computeOverlayPlacement({
  anchorRect,
  panelSize,
  viewport,
  preferredSide = 'below',
  gap = 6,
  margin = 10,
  matchAnchorWidth = true,
  minWidth = 240,
}) {
  const vw = Math.max(240, viewport.width || 0);
  const vh = Math.max(240, viewport.height || 0);
  const maxAllowedWidth = Math.max(180, vw - margin * 2);
  const desiredWidth = matchAnchorWidth ? anchorRect.width : panelSize.width;
  const width = Math.min(maxAllowedWidth, Math.max(Math.min(minWidth, maxAllowedWidth), desiredWidth));
  const left = clamp(anchorRect.left, margin, Math.max(margin, vw - margin - width));

  const spaceBelow = Math.max(0, vh - anchorRect.bottom - gap - margin);
  const spaceAbove = Math.max(0, anchorRect.top - gap - margin);
  const needed = Math.max(48, panelSize.height || 0);

  let placement;
  if (preferredSide === 'above') {
    placement = spaceAbove >= needed || spaceAbove >= spaceBelow ? 'above' : 'below';
  } else {
    placement = spaceBelow >= needed || spaceBelow >= spaceAbove ? 'below' : 'above';
  }

  const available = placement === 'above' ? spaceAbove : spaceBelow;
  const maxHeight = Math.max(120, Math.min(vh - margin * 2, available));
  const effectiveHeight = Math.min(needed, maxHeight);
  const rawTop = placement === 'above'
    ? anchorRect.top - gap - effectiveHeight
    : anchorRect.bottom + gap;
  const top = clamp(rawTop, margin, Math.max(margin, vh - margin - effectiveHeight));

  return {
    top: Math.round(top),
    left: Math.round(left),
    width: Math.round(width),
    maxHeight: Math.round(maxHeight),
    placement,
  };
}

export function computeCodexCardPlacement({
  tierRect,
  triggerRect,
  panelSize,
  viewport,
  tierPlacement = 'above',
  gap = 8,
  margin = 10,
  minWidth = 280,
  preferredWidth = 420,
}) {
  const vw = Math.max(240, viewport.width || 0);
  const vh = Math.max(240, viewport.height || 0);
  const maxAllowedWidth = Math.max(180, vw - margin * 2);
  const maxAllowedHeight = Math.max(140, vh - margin * 2);
  const narrow = vw <= 580;
  const targetWidth = narrow
    ? maxAllowedWidth
    : Math.min(maxAllowedWidth, Math.max(Math.min(minWidth, maxAllowedWidth), preferredWidth));
  const neededHeight = Math.max(140, panelSize?.height || 360);

  const safeTierRight = tierRect.right ?? (tierRect.left + (tierRect.width || 0));
  const safeTierBottom = tierRect.bottom ?? (tierRect.top + (tierRect.height || 0));
  const safeTriggerLeft = triggerRect?.left ?? tierRect.left;
  const safeTriggerRight = triggerRect?.right ?? (safeTriggerLeft + (triggerRect?.width || 0));
  const safeTriggerTop = clamp(triggerRect?.top ?? tierRect.top, tierRect.top, safeTierBottom);

  const spaceRight = Math.max(0, vw - margin - (safeTierRight + gap));
  const spaceLeft = Math.max(0, (tierRect.left - gap) - margin);
  const spaceAbove = Math.max(0, (tierRect.top - gap) - margin);
  const spaceBelow = Math.max(0, vh - margin - (safeTierBottom + gap));

  const minSideWidth = Math.min(310, maxAllowedWidth);
  const minBlockHeight = Math.min(200, Math.floor(maxAllowedHeight * 0.42));

  let placement;
  let width;
  let left;
  let top;
  let maxHeight;

  if (!narrow && (spaceRight >= minSideWidth || spaceLeft >= minSideWidth)) {
    const tierCenterX = tierRect.left + (safeTierRight - tierRect.left) / 2;
    const triggerCenterX = safeTriggerLeft + (safeTriggerRight - safeTriggerLeft) / 2;
    if (spaceRight >= targetWidth && spaceLeft >= targetWidth) {
      placement = triggerCenterX >= tierCenterX ? 'right' : 'left';
    } else {
      placement = spaceRight >= spaceLeft ? 'right' : 'left';
    }
    const availableW = placement === 'right' ? spaceRight : spaceLeft;
    width = Math.min(targetWidth, availableW);
    left = placement === 'right' ? safeTierRight + gap : tierRect.left - gap - width;
    maxHeight = maxAllowedHeight;
    const effectiveHeight = Math.min(neededHeight, maxHeight);
    top = clamp(safeTriggerTop - 24, margin, Math.max(margin, vh - margin - effectiveHeight));
  } else if (spaceAbove >= minBlockHeight || spaceBelow >= minBlockHeight) {
    if (tierPlacement === 'below') {
      placement = spaceBelow >= neededHeight || spaceBelow >= spaceAbove ? 'below' : 'above';
    } else {
      placement = spaceAbove >= neededHeight || spaceAbove >= spaceBelow ? 'above' : 'below';
    }
    width = targetWidth;
    left = narrow
      ? margin
      : clamp(safeTriggerLeft, margin, Math.max(margin, vw - margin - width));
    const availableH = placement === 'above' ? spaceAbove : spaceBelow;
    maxHeight = Math.max(140, Math.min(maxAllowedHeight, availableH));
    const effectiveHeight = Math.min(neededHeight, maxHeight);
    const rawTop = placement === 'above'
      ? tierRect.top - gap - effectiveHeight
      : safeTierBottom + gap;
    top = clamp(rawTop, margin, Math.max(margin, vh - margin - effectiveHeight));
  } else {
    placement = 'overlay';
    width = narrow
      ? maxAllowedWidth
      : Math.min(Math.max(targetWidth, 440), maxAllowedWidth);
    left = clamp(Math.round((vw - width) / 2), margin, Math.max(margin, vw - margin - width));
    maxHeight = maxAllowedHeight;
    const effectiveHeight = Math.min(neededHeight, maxHeight);
    top = clamp(Math.round((vh - effectiveHeight) / 2), margin, Math.max(margin, vh - margin - effectiveHeight));
  }

  return {
    top: Math.round(top),
    left: Math.round(left),
    width: Math.round(width),
    maxHeight: Math.round(maxHeight),
    placement,
  };
}

function viewportSize() {
  return {
    width: document.documentElement.clientWidth || window.innerWidth,
    height: window.innerHeight,
  };
}

function positionElement(panel, anchorEl, preferredSide, minWidth = 240) {
  if (!panel || !anchorEl || panel.hidden) return;
  const anchorRect = anchorEl.getBoundingClientRect();
  const vp = viewportSize();
  const margin = vp.width <= 580 ? 8 : 12;
  const maxAllowedWidth = Math.max(180, vp.width - margin * 2);
  const targetWidth = Math.min(maxAllowedWidth, Math.max(Math.min(minWidth, maxAllowedWidth), anchorRect.width));

  panel.style.width = `${Math.round(targetWidth)}px`;
  panel.style.maxHeight = '';
  const measuredHeight = Math.max(panel.scrollHeight, panel.offsetHeight, 64);

  const box = computeOverlayPlacement({
    anchorRect,
    panelSize: { width: targetWidth, height: measuredHeight },
    viewport: vp,
    preferredSide,
    gap: 6,
    margin,
    matchAnchorWidth: true,
    minWidth,
  });

  panel.style.left = `${box.left}px`;
  panel.style.top = `${box.top}px`;
  panel.style.width = `${box.width}px`;
  panel.style.maxHeight = `${box.maxHeight}px`;
  panel.dataset.placement = box.placement;
}

export function createDraftOverlays({
  setupEl,
  rosterOverview,
  rosterTiers,
  tierRoster,
  tierTitle,
  tierCount,
  tierFrames,
  frames,
  tiers,
  formations = null,
  anomalyFlags = null,
  powerMeta = formatPowerMeta,
}) {
  let activeSpell = null;
  let pinnedSpell = null;
  let hoverSpell = null;
  let focusSpell = null;
  let suppressedSpell = null;
  let leaveTimer = null;

  const tierButtons = [];
  let displayedTier = null;
  let pinnedTier = null;
  let focusTier = null;
  let suppressedTier = null;
  let tierLeaveTimer = null;

  const frameTriggers = new Map();
  let codexCard = null;
  let codexCardTitle = null;
  let codexCardPinBadge = null;
  let codexCardCloseBtn = null;
  let codexCardBody = null;
  let codexCardBarLabel = null;
  let codexCardSigil = null;
  let codexCardSubtitle = null;
  let activeFrame = null;
  let pinnedFrame = null;
  let hoverFrame = null;
  let focusFrame = null;
  let suppressedFrame = null;
  let hoverFrameCard = false;
  let frameLeaveTimer = null;

  let lastPointerDownType = null;

  function clearLeaveTimer() {
    if (leaveTimer !== null) {
      clearTimeout(leaveTimer);
      leaveTimer = null;
    }
  }

  function clearFrameLeaveTimer() {
    if (frameLeaveTimer !== null) {
      clearTimeout(frameLeaveTimer);
      frameLeaveTimer = null;
    }
  }

  function clearTierLeaveTimer() {
    if (tierLeaveTimer !== null) {
      clearTimeout(tierLeaveTimer);
      tierLeaveTimer = null;
    }
  }

  function hasOpenDialog() {
    return Boolean(document.querySelector('dialog[open]'));
  }

  function syncSpellStates() {
    if (!setupEl) return;
    for (const row of setupEl.querySelectorAll('.preview-spell')) {
      const trigger = row.querySelector('.preview-spell-trigger');
      const panel = row.querySelector('.archive-spell-panel');
      const pinBadge = row.querySelector('.overlay-pin-badge');
      const isOpen = Boolean(activeSpell && activeSpell.row === row && !panel?.hidden);
      const isPinned = Boolean(pinnedSpell && pinnedSpell.row === row && isOpen);
      row.dataset.open = isOpen ? 'true' : 'false';
      row.dataset.pinned = isPinned ? 'true' : 'false';
      if (trigger) trigger.setAttribute('aria-expanded', String(isOpen));
      if (panel) panel.dataset.pinned = isPinned ? 'true' : 'false';
      if (pinBadge) pinBadge.hidden = !isPinned;
    }
  }

  function hideSpellEntry(entry) {
    if (!entry) return;
    entry.panel.hidden = true;
    entry.panel.style.visibility = '';
    entry.panel.dataset.pinned = 'false';
    entry.row.dataset.open = 'false';
    entry.row.dataset.pinned = 'false';
    entry.trigger.setAttribute('aria-expanded', 'false');
    if (entry.pinBadge) entry.pinBadge.hidden = true;
  }

  function positionSpellPanel(entry) {
    if (!entry || entry.panel.hidden) return;
    positionElement(entry.panel, entry.spellsEl, 'below', 240);
  }

  function closeSpellOverlay() {
    clearLeaveTimer();
    if (activeSpell) {
      hideSpellEntry(activeSpell);
      activeSpell = null;
    }
    pinnedSpell = null;
    hoverSpell = null;
    focusSpell = null;
    syncSpellStates();
  }

  function showSpell(entry) {
    clearLeaveTimer();
    if (entry && suppressedSpell && suppressedSpell !== entry) {
      suppressedSpell = null;
    }
    if (entry && displayedTier !== null) {
      closeTierOverlay();
    }
    if (activeSpell && activeSpell !== entry) {
      hideSpellEntry(activeSpell);
      activeSpell = null;
    }
    if (!entry) {
      syncSpellStates();
      return;
    }
    const alreadyOpen = activeSpell === entry && !entry.panel.hidden;
    activeSpell = entry;
    if (!alreadyOpen) {
      entry.panel.style.visibility = 'hidden';
      entry.panel.hidden = false;
      positionSpellPanel(entry);
      entry.panel.style.visibility = '';
    } else {
      positionSpellPanel(entry);
    }
    syncSpellStates();
  }

  function scheduleSpellLeaveCheck() {
    clearLeaveTimer();
    leaveTimer = setTimeout(() => {
      leaveTimer = null;
      if (pinnedSpell) {
        if (activeSpell !== pinnedSpell) showSpell(pinnedSpell);
        return;
      }
      if (hoverSpell) {
        if (activeSpell !== hoverSpell) showSpell(hoverSpell);
        return;
      }
      if (focusSpell) {
        if (activeSpell !== focusSpell) showSpell(focusSpell);
        return;
      }
      showSpell(null);
    }, 130);
  }

  function clearArchive(previewEl) {
    if (activeSpell && activeSpell.previewEl === previewEl) {
      closeSpellOverlay();
    }
    if (suppressedSpell && suppressedSpell.previewEl === previewEl) {
      suppressedSpell = null;
    }
  }

  function buildArchiveSpells(previewEl, frame, level, powerMetaFn) {
    clearArchive(previewEl);
    const spellsEl = make('div', 'preview-spells');
    if (!frame.spells.length) {
      spellsEl.append(make('p', '', 'Pouvoirs non définis, formation jouable.'));
      return spellsEl;
    }

    for (const [i, sp] of frame.spells.entries()) {
      const locked = i >= level;
      const lockLabel = previewEl.id === 'previewB' ? '🔒 Hors kit du duel' : '🔒 Boutique';
      const metaText = locked ? lockLabel + ' · ' + powerMetaFn(sp) : powerMetaFn(sp);
      const panelId = `${previewEl.id}-spell-panel-${i}`;
      const triggerId = `${previewEl.id}-spell-trigger-${i}`;

      const row = make('div', 'preview-spell' + (locked ? ' preview-locked' : ''));
      row.dataset.open = 'false';
      row.dataset.pinned = 'false';

      const trigger = make('button', 'preview-spell-trigger');
      trigger.type = 'button';
      trigger.id = triggerId;
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', panelId);
      trigger.append(
        make('span', 'preview-spell-name', sp.name),
        make('span', 'preview-spell-meta', metaText),
      );

      const panel = make('div', 'archive-spell-panel');
      panel.id = panelId;
      panel.hidden = true;
      panel.dataset.pinned = 'false';
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-labelledby', triggerId);

      const head = make('div', 'archive-spell-panel-head');
      const titleWrap = make('div', 'archive-spell-panel-title');
      titleWrap.append(make('strong', '', sp.name));
      if (sp.en) titleWrap.append(make('small', '', sp.en));

      const actions = make('div', 'overlay-panel-actions');
      const pinBadge = make('span', 'overlay-pin-badge', 'Épinglée');
      pinBadge.hidden = true;
      const closeBtn = make('button', 'overlay-close', '✕');
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', `Fermer les détails de ${sp.name}`);
      actions.append(pinBadge, closeBtn);
      head.append(titleWrap, actions);

      const metaLine = make('p', 'archive-spell-panel-meta', metaText);
      const body = make('div', 'archive-spell-panel-body');
      body.append(make('p', 'archive-spell-description', sp.desc));

      panel.append(head, metaLine, body);
      row.append(trigger, panel);
      spellsEl.append(row);

      const entry = { previewEl, spellsEl, row, trigger, panel, closeBtn, pinBadge };

      trigger.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        clearLeaveTimer();
        if (suppressedSpell === entry) return;
        hoverSpell = entry;
        if (pinnedSpell && pinnedSpell !== entry) return;
        showSpell(entry);
      });

      trigger.addEventListener('pointerleave', e => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        if (suppressedSpell === entry) suppressedSpell = null;
        if (hoverSpell === entry) hoverSpell = null;
        scheduleSpellLeaveCheck();
      });

      panel.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        clearLeaveTimer();
        hoverSpell = entry;
      });

      panel.addEventListener('pointerleave', e => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        if (hoverSpell === entry) hoverSpell = null;
        scheduleSpellLeaveCheck();
      });

      trigger.addEventListener('focus', () => {
        if (lastPointerDownType === 'touch') return;
        if (suppressedSpell === entry) return;
        focusSpell = entry;
        if (pinnedSpell && pinnedSpell !== entry) {
          if (lastPointerDownType === null) {
            pinnedSpell = null;
            showSpell(entry);
          }
          return;
        }
        showSpell(entry);
      });

      row.addEventListener('focusout', e => {
        if (row.contains(e.relatedTarget)) return;
        if (focusSpell === entry) focusSpell = null;
        if (suppressedSpell === entry && hoverSpell !== entry) suppressedSpell = null;
        if (pinnedSpell === entry || hoverSpell === entry) return;
        if (activeSpell === entry) {
          showSpell(pinnedSpell ?? focusSpell ?? hoverSpell);
        }
      });

      trigger.addEventListener('click', () => {
        clearLeaveTimer();
        if (pinnedSpell === entry) {
          pinnedSpell = null;
          focusSpell = null;
          hoverSpell = null;
          suppressedSpell = (lastPointerDownType === 'mouse' || lastPointerDownType === 'pen') ? entry : null;
          showSpell(null);
        } else {
          suppressedSpell = null;
          pinnedSpell = entry;
          showSpell(entry);
        }
      });

      closeBtn.addEventListener('click', () => {
        clearLeaveTimer();
        const returnFocus = panel.contains(document.activeElement);
        pinnedSpell = null;
        focusSpell = null;
        hoverSpell = null;
        suppressedSpell = entry;
        showSpell(null);
        if (returnFocus) trigger.focus({ preventScroll: true });
      });
    }

    return spellsEl;
  }

  // --- Codex Tiers floating overlay & Warframe card ---
  let tierPinBadge = null;
  let tierCloseBtn = null;

  function ensureTierHeaderControls() {
    if (!tierRoster) return;
    const head = tierRoster.querySelector('.tier-roster-head');
    if (!head) return;
    tierPinBadge = head.querySelector('.overlay-pin-badge');
    tierCloseBtn = head.querySelector('.overlay-close');
    if (!tierCloseBtn) {
      let actions = head.querySelector('.tier-roster-actions');
      if (!actions) {
        actions = make('div', 'tier-roster-actions');
        if (tierCount && tierCount.parentElement === head) {
          actions.append(tierCount);
        }
        head.append(actions);
      }
      if (!tierPinBadge) {
        tierPinBadge = make('span', 'overlay-pin-badge', 'Épinglé');
        tierPinBadge.hidden = true;
        actions.append(tierPinBadge);
      }
      tierCloseBtn = make('button', 'overlay-close', '✕');
      tierCloseBtn.type = 'button';
      tierCloseBtn.setAttribute('aria-label', 'Fermer la liste du palier');
      actions.append(tierCloseBtn);
    }
  }

  function ensureCodexCard() {
    if (codexCard || !rosterOverview) return;
    codexCard = make('section', 'codex-frame-card');
    codexCard.id = 'codexFrameCard';
    codexCard.hidden = true;
    codexCard.dataset.pinned = 'false';
    codexCard.setAttribute('role', 'region');
    codexCard.setAttribute('aria-labelledby', 'codexCardTitle');

    const head = make('header', 'codex-card-head');
    const bar = make('div', 'codex-card-bar');
    codexCardBarLabel = make('span', 'codex-card-index', '◆ ARCHIVE CODEX');
    const actions = make('div', 'overlay-panel-actions');
    codexCardPinBadge = make('span', 'overlay-pin-badge', 'Épinglée');
    codexCardPinBadge.hidden = true;
    codexCardCloseBtn = make('button', 'overlay-close codex-card-close');
    codexCardCloseBtn.type = 'button';
    codexCardCloseBtn.setAttribute('aria-label', 'Fermer la fiche Warframe');
    const backSpan = make('span', 'codex-close-back', '← Liste');
    backSpan.setAttribute('aria-hidden', 'true');
    const crossSpan = make('span', 'codex-close-icon', '✕');
    crossSpan.setAttribute('aria-hidden', 'true');
    codexCardCloseBtn.append(backSpan, crossSpan);
    actions.append(codexCardPinBadge, codexCardCloseBtn);
    bar.append(codexCardBarLabel, actions);

    const identity = make('div', 'frame-identity codex-card-identity');
    codexCardSigil = make('span', 'sigil', '');
    codexCardSigil.setAttribute('aria-hidden', 'true');
    const titleWrap = make('div', 'codex-card-title-wrap');
    codexCardTitle = make('h5', 'codex-card-title', '');
    codexCardTitle.id = 'codexCardTitle';
    codexCardSubtitle = make('small', 'codex-card-subtitle', '');
    titleWrap.append(codexCardTitle, codexCardSubtitle);
    identity.append(codexCardSigil, titleWrap);
    head.append(bar, identity);

    codexCardBody = make('div', 'codex-card-body');
    codexCardBody.tabIndex = 0;
    codexCardBody.setAttribute('role', 'region');
    codexCard.append(head, codexCardBody);
    rosterOverview.append(codexCard);

    codexCard.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      clearFrameLeaveTimer();
      clearTierLeaveTimer();
      hoverFrameCard = true;
    });

    codexCard.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      hoverFrameCard = false;
      scheduleFrameLeaveCheck();
    });

    codexCardCloseBtn.addEventListener('click', e => {
      e.stopPropagation();
      clearFrameLeaveTimer();
      clearTierLeaveTimer();
      const returnFocus = codexCard.contains(document.activeElement);
      const prevKey = activeFrame;
      pinnedFrame = null;
      focusFrame = null;
      hoverFrame = null;
      hoverFrameCard = false;
      suppressedFrame = prevKey;
      showFrameCard(null);
      if (returnFocus && prevKey) {
        frameTriggers.get(prevKey)?.focus({ preventScroll: true });
      }
    });
  }

  function renderCodexCardContent(key, tierIndex) {
    ensureCodexCard();
    if (!codexCard) return;
    const frame = frames[key];
    const tier = tiers[tierIndex];
    if (!frame || !tier) return;
    const tierNumber = tierIndex + 1;

    codexCard.style.setProperty('--frame', frame.color);
    codexCard.dataset.frame = key;
    codexCardBarLabel.textContent = `◆ ARCHIVE CODEX // P${tierNumber}`;
    codexCardSigil.textContent = frame.sigil || '◇';
    codexCardTitle.textContent = frame.name;
    codexCardBody.setAttribute('aria-label', `Détails et pouvoirs de ${frame.name}`);
    codexCardSubtitle.textContent = `${frame.role} · ${tier.label}`;
    codexCardCloseBtn.setAttribute('aria-label', `Fermer la fiche de ${frame.name}`);

    const sections = [];
    const anomalyText = formatAnomalyTag(key, anomalyFlags);
    if (anomalyText) {
      sections.push(make('small', 'anomaly-tag codex-anomaly-tag', anomalyText));
    }

    sections.push(
      make('h6', 'archive-section codex-section', '01 // PASSIF'),
      make('p', 'archive-passive codex-card-passive', frame.desc),
    );

    if (formations?.[key]) {
      const formEl = make('div', 'formation codex-card-formation');
      formEl.setAttribute('aria-label', 'Formation de départ');
      renderFormationSquares(formEl, key, formations);
      sections.push(
        make('h6', 'archive-section codex-section', '02 // FORMATION'),
        formEl,
      );
      if (FORMATION_NOTES[key]) {
        sections.push(make('p', 'codex-formation-note', FORMATION_NOTES[key]));
      }
    }

    sections.push(make('h6', 'archive-section codex-section', '03 // CAPACITÉS'));
    const spellsList = make('ol', 'codex-card-spells');
    for (const [idx, sp] of frame.spells.entries()) {
      const item = make('li', 'codex-card-spell');
      const spHead = make('div', 'codex-card-spell-head');
      const spTitle = make('div', 'codex-card-spell-title');
      const spNum = make('span', 'codex-spell-index', String(idx + 1).padStart(2, '0'));
      spNum.setAttribute('aria-hidden', 'true');
      const spNames = make('div', 'codex-card-spell-names');
      spNames.append(make('strong', '', sp.name));
      if (sp.en) spNames.append(make('small', '', sp.en));
      spTitle.append(spNum, spNames);
      const spMeta = make('span', 'codex-card-spell-meta', powerMeta(sp));
      spHead.append(spTitle, spMeta);
      const spDesc = make('p', 'codex-card-spell-desc', sp.desc);
      item.append(spHead, spDesc);
      spellsList.append(item);
    }
    sections.push(spellsList);

    codexCardBody.replaceChildren(...sections);
    codexCardBody.scrollTop = 0;
  }

  function syncFrameCardStates() {
    const isOpen = Boolean(activeFrame && codexCard && !codexCard.hidden);
    const isPinned = Boolean(isOpen && pinnedFrame === activeFrame);
    if (codexCard) {
      codexCard.dataset.pinned = isPinned ? 'true' : 'false';
    }
    if (codexCardPinBadge) {
      codexCardPinBadge.hidden = !isPinned;
    }
    for (const [key, btn] of frameTriggers.entries()) {
      const active = isOpen && activeFrame === key;
      const pinned = isPinned && activeFrame === key;
      btn.setAttribute('aria-expanded', String(active));
      btn.dataset.open = active ? 'true' : 'false';
      btn.dataset.pinned = pinned ? 'true' : 'false';
      btn.parentElement?.classList.toggle('tier-frame-active', active);
      btn.parentElement?.classList.toggle('tier-frame-pinned', pinned);
    }
  }

  function positionCodexCard() {
    if (!codexCard || codexCard.hidden || !activeFrame || !tierRoster || tierRoster.hidden) return;
    const triggerEl = frameTriggers.get(activeFrame);
    if (!triggerEl) return;
    const tierRect = tierRoster.getBoundingClientRect();
    const triggerRect = triggerEl.getBoundingClientRect();
    const vp = viewportSize();
    const margin = vp.width <= 580 ? 8 : 12;
    const gap = vp.width <= 580 ? 6 : 8;
    const preferredWidth = vp.width <= 580 ? Math.max(180, vp.width - margin * 2) : 420;
    const tierPlacement = tierRoster.dataset.placement || 'above';

    const firstPass = computeCodexCardPlacement({
      tierRect,
      triggerRect,
      panelSize: { width: preferredWidth, height: 360 },
      viewport: vp,
      tierPlacement,
      gap,
      margin,
      minWidth: 280,
      preferredWidth,
    });

    codexCard.style.width = `${firstPass.width}px`;
    codexCard.style.maxHeight = '';
    const measuredHeight = Math.max(codexCard.scrollHeight, codexCard.offsetHeight, 160);

    const box = computeCodexCardPlacement({
      tierRect,
      triggerRect,
      panelSize: { width: firstPass.width, height: measuredHeight },
      viewport: vp,
      tierPlacement,
      gap,
      margin,
      minWidth: 280,
      preferredWidth: firstPass.width,
    });

    codexCard.style.left = `${box.left}px`;
    codexCard.style.top = `${box.top}px`;
    codexCard.style.width = `${box.width}px`;
    codexCard.style.maxHeight = `${box.maxHeight}px`;
    codexCard.dataset.placement = box.placement;
  }

  function closeFrameCard() {
    clearFrameLeaveTimer();
    if (codexCard) {
      codexCard.hidden = true;
      codexCard.style.visibility = '';
      codexCard.dataset.pinned = 'false';
      delete codexCard.dataset.frame;
    }
    activeFrame = null;
    pinnedFrame = null;
    hoverFrame = null;
    focusFrame = null;
    hoverFrameCard = false;
    syncFrameCardStates();
  }

  function showFrameCard(key) {
    clearFrameLeaveTimer();
    ensureCodexCard();
    if (!codexCard) return;
    if (key && suppressedFrame && suppressedFrame !== key) {
      suppressedFrame = null;
    }
    if (!key || displayedTier === null || tierRoster.hidden || !frames[key]) {
      codexCard.hidden = true;
      codexCard.style.visibility = '';
      activeFrame = null;
      syncFrameCardStates();
      return;
    }

    const wasHidden = codexCard.hidden;
    const changedFrame = activeFrame !== key;
    activeFrame = key;
    if (changedFrame || wasHidden) {
      renderCodexCardContent(key, displayedTier);
    }
    if (wasHidden) {
      codexCard.style.visibility = 'hidden';
      codexCard.hidden = false;
      positionCodexCard();
      codexCard.style.visibility = '';
    } else {
      positionCodexCard();
    }
    syncFrameCardStates();
  }

  function scheduleFrameLeaveCheck() {
    clearFrameLeaveTimer();
    frameLeaveTimer = setTimeout(() => {
      frameLeaveTimer = null;
      if (pinnedFrame) {
        if (activeFrame !== pinnedFrame) showFrameCard(pinnedFrame);
        return;
      }
      if (hoverFrameCard) return;
      if (hoverFrame) {
        if (activeFrame !== hoverFrame) showFrameCard(hoverFrame);
        return;
      }
      if (focusFrame) {
        if (activeFrame !== focusFrame) showFrameCard(focusFrame);
        return;
      }
      showFrameCard(null);
    }, 200);
  }

  function scheduleTierLeaveCheck() {
    clearTierLeaveTimer();
    tierLeaveTimer = setTimeout(() => {
      tierLeaveTimer = null;
      if (hoverFrameCard || hoverFrame) return;
      if (pinnedFrame) {
        if (activeFrame !== pinnedFrame) showFrameCard(pinnedFrame);
        return;
      }
      if (pinnedTier !== null) {
        if (!focusFrame) showFrameCard(null);
        return;
      }
      if (focusTier !== null || focusFrame !== null) {
        return;
      }
      suppressedTier = null;
      showTier(null);
    }, 200);
  }

  function positionTierPanel() {
    if (!tierRoster || !rosterTiers || tierRoster.hidden) return;
    positionElement(tierRoster, rosterTiers, 'above', 260);
  }

  function syncTierStates() {
    const isPinned = pinnedTier !== null && displayedTier === pinnedTier && !tierRoster.hidden;
    tierRoster.dataset.pinned = isPinned ? 'true' : 'false';
    if (tierPinBadge) tierPinBadge.hidden = !isPinned;
    tierButtons.forEach((b, i) => {
      b.setAttribute('aria-expanded', String(displayedTier === i && !tierRoster.hidden));
      b.classList.toggle('tier-pinned', pinnedTier === i);
    });
  }

  function closeTierOverlay() {
    clearTierLeaveTimer();
    closeFrameCard();
    suppressedFrame = null;
    if (displayedTier !== null || !tierRoster.hidden) {
      tierRoster.hidden = true;
      tierRoster.style.visibility = '';
      displayedTier = null;
    }
    pinnedTier = null;
    focusTier = null;
    syncTierStates();
  }

  function buildTierFrameItems(tier) {
    frameTriggers.clear();
    return tier.keys.map(key => {
      const frame = frames[key];
      const li = make('li', 'tier-frame');
      li.style.setProperty('--frame', frame.color);

      const trigger = make('button', 'tier-frame-trigger', frame.name);
      trigger.type = 'button';
      trigger.dataset.frame = key;
      trigger.dataset.open = 'false';
      trigger.dataset.pinned = 'false';
      trigger.setAttribute('aria-expanded', 'false');
      trigger.setAttribute('aria-controls', 'codexFrameCard');

      trigger.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        clearFrameLeaveTimer();
        clearTierLeaveTimer();
        if (suppressedFrame === key) return;
        hoverFrame = key;
        if (pinnedFrame && pinnedFrame !== key) return;
        showFrameCard(key);
      });

      trigger.addEventListener('pointerleave', e => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        if (suppressedFrame === key) suppressedFrame = null;
        if (hoverFrame === key) hoverFrame = null;
        scheduleFrameLeaveCheck();
      });

      trigger.addEventListener('focus', () => {
        if (lastPointerDownType === 'touch') return;
        if (suppressedFrame === key) return;
        focusFrame = key;
        if (pinnedFrame && pinnedFrame !== key) {
          if (lastPointerDownType === null) {
            pinnedFrame = null;
            showFrameCard(key);
          }
          return;
        }
        showFrameCard(key);
      });

      trigger.addEventListener('blur', () => {
        if (suppressedFrame === key && hoverFrame !== key) suppressedFrame = null;
      });

      trigger.addEventListener('click', e => {
        const keyboard = e.detail === 0 && lastPointerDownType === null && document.activeElement === trigger;
        clearFrameLeaveTimer();
        clearTierLeaveTimer();
        if (pinnedFrame === key) {
          pinnedFrame = null;
          focusFrame = null;
          hoverFrame = null;
          hoverFrameCard = false;
          suppressedFrame = (lastPointerDownType === 'mouse' || lastPointerDownType === 'pen') ? key : null;
          showFrameCard(null);
        } else {
          suppressedFrame = null;
          pinnedFrame = key;
          if (displayedTier !== null) {
            pinnedTier = displayedTier;
            syncTierStates();
          }
          showFrameCard(key);
          if (keyboard) codexCardBody?.focus({ preventScroll: true });
        }
      });

      li.append(trigger);
      frameTriggers.set(key, trigger);
      return li;
    });
  }

  function showTier(index) {
    clearTierLeaveTimer();
    if (index !== null && suppressedTier !== null && suppressedTier !== index) {
      suppressedTier = null;
    }
    if (index !== null && activeSpell) {
      closeSpellOverlay();
    }
    if (index === null) {
      closeFrameCard();
      suppressedFrame = null;
      tierRoster.hidden = true;
      tierRoster.style.visibility = '';
      displayedTier = null;
    } else if (displayedTier !== index || tierRoster.hidden) {
      closeFrameCard();
      suppressedFrame = null;
      const tier = tiers[index];
      tierTitle.textContent = tier.label;
      tierCount.textContent = `${tier.keys.length} WARFRAMES // CODEX COMPLET`;
      tierFrames.replaceChildren(...buildTierFrameItems(tier));
      const wasHidden = tierRoster.hidden;
      displayedTier = index;
      if (wasHidden) {
        tierRoster.style.visibility = 'hidden';
        tierRoster.hidden = false;
      }
      positionTierPanel();
      if (wasHidden) {
        tierRoster.style.visibility = '';
      }
    } else {
      positionTierPanel();
      if (activeFrame && codexCard && !codexCard.hidden) {
        positionCodexCard();
      }
    }
    syncTierStates();
  }

  function handleEscape(e) {
    if (e.key !== 'Escape' || setupEl?.hidden || hasOpenDialog()) return false;
    if (activeSpell) {
      const returnFocus = activeSpell.panel.contains(document.activeElement);
      const trigger = activeSpell.trigger;
      suppressedSpell = activeSpell;
      closeSpellOverlay();
      if (returnFocus) trigger.focus({ preventScroll: true });
      e.preventDefault();
      e.stopPropagation();
      return true;
    }
    if (activeFrame !== null && codexCard && !codexCard.hidden) {
      const returnFocus = codexCard.contains(document.activeElement);
      const prevKey = activeFrame;
      const trigger = frameTriggers.get(prevKey);
      suppressedFrame = prevKey;
      closeFrameCard();
      if (returnFocus && trigger) trigger.focus({ preventScroll: true });
      e.preventDefault();
      e.stopPropagation();
      return true;
    }
    if (displayedTier !== null && !tierRoster.hidden) {
      const returnFocus = tierRoster.contains(document.activeElement);
      const prevIndex = displayedTier;
      suppressedTier = prevIndex;
      closeTierOverlay();
      if (returnFocus && prevIndex !== null) {
        tierButtons[prevIndex]?.focus({ preventScroll: true });
      }
      e.preventDefault();
      e.stopPropagation();
      return true;
    }
    return false;
  }

  function initCodexTiers() {
    tierRoster.classList.add('a08-tier-overlay');
    ensureTierHeaderControls();
    ensureCodexCard();
    if (tierCloseBtn) {
      tierCloseBtn.addEventListener('click', () => {
        const returnFocus = tierRoster.contains(document.activeElement)
          || Boolean(codexCard && codexCard.contains(document.activeElement));
        const prevIndex = displayedTier;
        pinnedTier = null;
        focusTier = null;
        suppressedTier = prevIndex;
        showTier(null);
        if (returnFocus && prevIndex !== null) {
          tierButtons[prevIndex]?.focus({ preventScroll: true });
        }
      });
    }

    tierRoster.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      clearTierLeaveTimer();
    });

    tierFrames.addEventListener('scroll', () => {
      if (activeFrame && codexCard && !codexCard.hidden) {
        const trigger = frameTriggers.get(activeFrame);
        const visible = tierFrames.getBoundingClientRect();
        const anchor = trigger?.getBoundingClientRect();
        if (anchor && (anchor.bottom <= visible.top || anchor.top >= visible.bottom)) {
          const returnFocus = codexCard.contains(document.activeElement) || document.activeElement === trigger;
          suppressedFrame = activeFrame;
          closeFrameCard();
          if (returnFocus) tierCloseBtn?.focus({ preventScroll: true });
          return;
        }
        positionCodexCard();
      }
    }, { passive: true });

    tierFrames.addEventListener('focusout', e => {
      const next = e.relatedTarget;
      if (next && (tierFrames.contains(next) || (codexCard && codexCard.contains(next)))) return;
      focusFrame = null;
      if (pinnedFrame || hoverFrame || hoverFrameCard) return;
      if (activeFrame !== null) {
        showFrameCard(null);
      }
    });

    for (const [index, tier] of tiers.entries()) {
      const li = make('li', 'roster-tier');
      li.dataset.count = String(tier.keys.length);
      const button = make('button', 'tier-trigger');
      button.type = 'button';
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', 'tierRoster');
      const count = make('strong', '', String(tier.keys.length));
      const label = make('span', '', tier.label);
      const mark = make('span', 'tier-marker', '⌄');
      mark.setAttribute('aria-hidden', 'true');
      button.append(count, label, mark);
      li.append(button);
      rosterTiers.append(li);
      tierButtons.push(button);

      button.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        clearTierLeaveTimer();
        if (suppressedTier === index) return;
        if (pinnedTier !== null && pinnedTier !== index) return;
        showTier(index);
      });

      button.addEventListener('pointerleave', e => {
        if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
        if (suppressedTier === index) suppressedTier = null;
      });

      button.addEventListener('focus', () => {
        if (lastPointerDownType === 'touch') return;
        if (suppressedTier === index) return;
        focusTier = index;
        if (pinnedTier !== null && pinnedTier !== index) {
          if (lastPointerDownType === null) {
            pinnedTier = null;
            showTier(index);
          }
          return;
        }
        showTier(index);
      });

      button.addEventListener('blur', () => {
        if (suppressedTier === index) suppressedTier = null;
      });

      button.addEventListener('click', e => {
        const keyboard = e.detail === 0 && lastPointerDownType === null && document.activeElement === button;
        clearTierLeaveTimer();
        if (pinnedTier === index) {
          pinnedTier = null;
          focusTier = null;
          suppressedTier = (lastPointerDownType === 'mouse' || lastPointerDownType === 'pen') ? index : null;
          showTier(null);
        } else {
          suppressedTier = null;
          pinnedTier = index;
          showTier(index);
          if (keyboard) {
            tierFrames.scrollTop = 0;
            frameTriggers.values().next().value?.focus({ preventScroll: true });
          }
        }
      });
    }

    rosterOverview.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch') return;
      clearTierLeaveTimer();
    });

    rosterOverview.addEventListener('pointerleave', e => {
      if (e.pointerType === 'touch') return;
      if (activeFrame !== null && codexCard && !codexCard.hidden) {
        scheduleTierLeaveCheck();
        return;
      }
      suppressedTier = null;
      showTier(pinnedTier ?? focusTier);
    });

    rosterOverview.addEventListener('focusout', e => {
      if (!rosterOverview.contains(e.relatedTarget)) {
        focusTier = null;
        focusFrame = null;
        if (pinnedFrame) return;
        if (pinnedTier !== null) {
          if (!hoverFrame && !hoverFrameCard) showFrameCard(null);
          return;
        }
        if (!hoverFrame && !hoverFrameCard) {
          showTier(null);
        }
      }
    });

    rosterOverview.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        handleEscape(e);
      }
    });
  }

  function closeAll() {
    closeSpellOverlay();
    closeTierOverlay();
  }

  function repositionActive() {
    if (setupEl?.hidden) return;
    if (activeSpell && !activeSpell.panel.hidden) {
      positionSpellPanel(activeSpell);
    }
    if (displayedTier !== null && !tierRoster.hidden) {
      positionTierPanel();
    }
    if (activeFrame !== null && codexCard && !codexCard.hidden) {
      positionCodexCard();
    }
  }

  // Global coordination: modality detection, outside click, Escape, scroll/resize.
  document.addEventListener('pointerdown', e => {
    lastPointerDownType = e.pointerType || 'mouse';
    if (setupEl?.hidden) return;
    if (activeSpell && !activeSpell.row.contains(e.target)) {
      if (!e.target.closest?.('.preview-spell-trigger')) {
        closeSpellOverlay();
      }
    }
    if (displayedTier !== null && !rosterOverview.contains(e.target)) {
      closeTierOverlay();
    }
  }, true);

  document.addEventListener('keydown', () => {
    lastPointerDownType = null;
  }, true);

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      handleEscape(e);
    }
  });

  window.addEventListener('scroll', repositionActive, { passive: true });
  window.addEventListener('resize', repositionActive, { passive: true });

  initCodexTiers();

  return {
    buildArchiveSpells,
    clearArchive,
    closeAll,
    closeFrameCard,
    repositionActive,
  };
}
