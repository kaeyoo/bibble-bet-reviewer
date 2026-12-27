/**
 * Part H: Global Search Bar & Typo-Tolerant Fuzzy Search Engine.
 * - Always visible in desktop top bar (up to 720px wide, 48px tall) & full width under mobile top bar.
 * - Ctrl+K / Cmd+K and '/' focus from anywhere.
 * - Type filter chips + Term & Subject dropdown filters synced to #termSelect.
 * - Searches subjects, notes/handouts, uploaded notes & flashcards, formulas, calculators,
 *   elements (name/symbol/Z), resources, lab experiments, and app screens.
 */

import { CURRICULUM, FORMULAS, ALL_RESOURCES, ALL_TERM_KEYS, SPRITES } from '../data/curriculum.js';
import { SUBJECT_PACKS } from '../data/subjectHandouts.js';
import { CALCULATOR_CATALOG } from './calculators.js';
import { PERIODIC_ELEMENTS, ELEMENT_CATEGORIES } from '../data/periodicTable.js';
import { CHEME_DICTIONARY } from '../data/chemeDictionary.js';
import { iconSvg } from './icons.js';
import { saveProgress } from './progressStore.js';
import {
  getTermFeatureAccess,
  isCalcVisibleForTerm,
  isDictCategoryVisibleForTerm,
} from './termFeatures.js';

export const LAB_EXPERIMENT_INDEX = [
  { id: 'safety', title: 'Lab safety & equipment tour', subj: 'ACHE1A-T', term: 'second', desc: 'PPE check, identify 15 lab items, spot bench hazards' },
  { id: 'standard', title: 'Preparing a standard solution', subj: 'ACHE1A-T', term: 'second', desc: 'Weigh KHP by difference on analytical balance, dissolve & dilute to mark' },
  { id: 'titration', title: 'Acid–base titration', subj: 'ACHE1A-T', term: 'second', desc: 'Rinse & fill burette, pipette analyte, phenolphthalein endpoint, 3 trials + %RSD' },
  { id: 'beer', title: 'Serial dilution & Beer–Lambert', subj: 'ACHE1A-T', term: 'second', desc: 'Pipette standards, blank UV-Vis spectrophotometer, calibration curve' },
  { id: 'buffer', title: 'Buffer preparation & pH meter', subj: 'ACHE1A-T', term: 'second', desc: 'Calibrate pH 4/7/10 electrode, make acetate buffer, test acid/base resistance' },
  { id: 'projectile', title: 'Projectile launcher (Physics)', subj: 'PHYSTECH-T', term: 'second', desc: 'Set launch angle & speed, measure range, compare with Projectile calculator' },
];

const TYPE_META = [
  { key: 'all', label: 'All', icon: 'search' },
  { key: 'subject', label: 'Subjects', icon: 'bookOpen' },
  { key: 'dict', label: 'Dictionary', icon: 'book' },
  { key: 'note', label: 'Notes', icon: 'fileText' },
  { key: 'card', label: 'Cards', icon: 'zap' },
  { key: 'formula', label: 'Formulas', icon: 'sigma' },
  { key: 'calculator', label: 'Calculators', icon: 'calculator' },
  { key: 'element', label: 'Elements', icon: 'atom' },
  { key: 'experiment', label: 'Experiments', icon: 'flask' },
];

const TERM_NAMES = Object.fromEntries([
  ['all', 'All years & terms'],
  ...ALL_TERM_KEYS.map((k) => [k, CURRICULUM[k]?.name || k]),
]);

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function norm(s) {
  return String(s || '').toLowerCase().trim();
}

// Typo-tolerant fuzzy score (exact > prefix > substring > subsequence / 1-edit typo)
function fuzzyScore(query, text, boostText = '') {
  const q = norm(query);
  if (!q) return 1;
  const hay = norm(text);
  const boost = norm(boostText);

  if (boost === q || hay === q) return 120;
  if (boost.startsWith(q)) return 98;
  if (hay.startsWith(q)) return 86;
  if (boost.includes(q)) return 76;
  if (hay.includes(q)) return 64;

  // Multi-word AND match
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 1 && words.every((w) => hay.includes(w) || boost.includes(w))) {
    return 58;
  }

  // Ordered subsequence or small edit-distance match on tokens
  const tokens = `${boost} ${hay}`.split(/[^a-z0-9]+/).filter(Boolean);
  for (const tok of tokens) {
    if (tok.startsWith(q.slice(0, 3)) && Math.abs(tok.length - q.length) <= 2) {
      let diff = 0;
      const len = Math.min(tok.length, q.length);
      for (let i = 0; i < len; i++) {
        if (tok[i] !== q[i]) diff++;
      }
      if (diff <= 1 && q.length >= 3) return 48;
    }
  }

  // Subsequence check
  let qi = 0;
  for (let i = 0; i < hay.length && qi < q.length; i++) {
    if (hay[i] === q[qi]) qi++;
  }
  if (qi === q.length && q.length >= 3) return 32;
  return 0;
}

export function createGlobalSearchController({
  getProgress,
  getCurrentTerm,
  getUserReviewers,
  playFx,
  onSelectResult,
}) {
  let indexCache = null;
  let isOpen = false;
  let typeFilter = 'all';
  let termFilter = getCurrentTerm() || 'second';
  let subjFilter = 'all';
  let activeIdx = 0;
  let currentMatches = [];

  const host = document.getElementById('globalSearchHost');
  const bar = document.getElementById('globalSearchBar');
  const input = document.getElementById('globalSearchInput');
  const panel = document.getElementById('globalSearchPanel');
  const clearBtn = document.getElementById('globalSearchClearBtn');
  const closeMobBtn = document.getElementById('globalSearchCloseMob');
  const typeChipsWrap = document.getElementById('globalSearchTypeChips');
  const termSelect = document.getElementById('globalSearchTermFilter');
  const subjSelect = document.getElementById('globalSearchSubjFilter');
  const resetBtn = document.getElementById('globalSearchResetFilters');
  const activeChipsWrap = document.getElementById('globalSearchActiveChips');
  const resultsWrap = document.getElementById('globalSearchResults');

  // Restore last-used filters if stored
  const initProgress = getProgress();
  if (initProgress?.lastVisited?.searchTerm) {
    termFilter = initProgress.lastVisited.searchTerm;
  }
  if (initProgress?.lastVisited?.searchSubject) {
    subjFilter = initProgress.lastVisited.searchSubject;
  }

  function invalidateIndex() {
    indexCache = null;
  }

  function buildIndex() {
    if (indexCache) return indexCache;
    const items = [];
    const progress = getProgress();

    // 1. Subjects + built-in notes + handouts + cards
    for (const [tk, termData] of Object.entries(CURRICULUM)) {
      (termData.subjects || []).forEach((s) => {
        items.push({
          type: 'subject',
          id: `subj:${s.code}`,
          title: s.title,
          short: s.short,
          sub: `${s.code} · ${s.units}`,
          term: tk,
          subj: s.code,
          keywords: `${s.code} ${s.short} ${s.title} ${(s.notes || []).join(' ')}`,
          payload: { kind: 'subject', code: s.code, term: tk },
        });
        (s.notes || []).forEach((note, i) => {
          items.push({
            type: 'note',
            id: `note:${s.code}:${i}`,
            title: note.split(':')[0].trim(),
            sub: note,
            term: tk,
            subj: s.code,
            keywords: `${s.code} ${s.short} ${note}`,
            payload: { kind: 'subject', code: s.code, term: tk },
          });
        });
        const mergedCards = [...(s.cards || []), ...(SUBJECT_PACKS?.[s.code]?.extraCards || [])];
        mergedCards.forEach((c, i) => {
          items.push({
            type: 'card',
            id: `card:${s.code}#${i}`,
            title: c.q,
            sub: c.a,
            term: tk,
            subj: s.code,
            keywords: `${s.code} ${s.short} ${c.q} ${c.a}`,
            payload: { kind: 'flashcard', subj: s.code },
          });
        });
      });
    }

    // Subject pack handouts
    for (const [code, pack] of Object.entries(SUBJECT_PACKS || {})) {
      let tk = 'second';
      for (const [k, td] of Object.entries(CURRICULUM)) {
        if ((td.subjects || []).some((s) => s.code === code)) tk = k;
      }
      (pack.handouts || []).forEach((h, i) => {
        items.push({
          type: 'note',
          id: `handout:${code}:${i}`,
          title: h.title,
          sub: `Handout · ${code}`,
          term: tk,
          subj: code,
          keywords: `${code} ${h.title} ${(h.content || '').slice(0, 300)}`,
          payload: { kind: 'subject', code, term: tk, subtab: 'files' },
        });
      });
    }

    // Uploaded user reviewers & cards
    (getUserReviewers() || []).forEach((rev) => {
      const code = rev.subjectCode || 'CUSTOM';
      const tk = rev.term || 'all';
      items.push({
        type: 'note',
        id: `rev:${rev.id}`,
        title: rev.title || 'Uploaded notes',
        sub: rev.summary || 'My uploaded reviewer',
        term: tk,
        subj: code,
        keywords: `${code} ${rev.title} ${rev.summary || ''}`,
        payload: { kind: 'reviewer', reviewer: rev },
      });
      (rev.flashcards || []).forEach((c, i) => {
        items.push({
          type: 'card',
          id: `revcard:${rev.id}#${i}`,
          title: c.q || c.front,
          sub: c.a || c.back,
          term: tk,
          subj: code,
          keywords: `${code} ${rev.title} ${c.q || ''} ${c.a || ''}`,
          payload: { kind: 'flashcard', subj: code },
        });
      });
    });

    // AI chat saved flashcards
    (progress.aiFlashcards || []).forEach((c) => {
      items.push({
        type: 'card',
        id: `aicard:${c.id}`,
        title: c.q,
        sub: c.a,
        term: 'all',
        subj: c.subj || 'Bibble Chat',
        keywords: `${c.subj || ''} ${c.q} ${c.a}`,
        payload: { kind: 'flashcard', subj: c.subj || 'ALL' },
      });
    });

    // Formulas (flat array: { term, subj, name, expr, tip })
    (Array.isArray(FORMULAS) ? FORMULAS : []).forEach((f, i) => {
      items.push({
        type: 'formula',
        id: `form:${f.term || 'all'}:${i}`,
        title: `${f.name} — ${f.expr || f.eq || ''}`,
        sub: `${f.subj || ''} · ${f.tip || f.desc || ''}`,
        term: f.term || '',
        subj: f.subj || '',
        keywords: `${f.name} ${f.expr || f.eq || ''} ${f.subj || ''} ${f.tip || ''}`,
        payload: { kind: 'formula', term: f.term || 'second', query: f.name },
      });
    });

    const activeTerm = getCurrentTerm() || 'second';
    const access = getTermFeatureAccess(activeTerm);

    // Calculators (strictly filtered to selected Year/Term)
    CALCULATOR_CATALOG.filter((c) => isCalcVisibleForTerm(c.id, activeTerm)).forEach((c) => {
      const title = c.name || c.title || c.id;
      const desc = c.shortDesc || c.sub || '';
      items.push({
        type: 'calculator',
        id: `calc:${c.id}`,
        title,
        sub: `${c.formula || c.equation || ''} · ${desc}`,
        term: '',
        subj: '',
        keywords: `${title} ${c.formula || c.equation || ''} ${desc} ${c.subject || c.subj || ''}`,
        payload: { kind: 'calculator', id: c.id },
      });
    });

    // Unlocked Plant & Engineering Reference Tools
    if (access.tools.steamPipeTables) {
      items.push({
        type: 'calculator',
        id: 'eng:tables',
        title: 'Steam Table, Pipe Sch 40 & Antoine P*',
        sub: 'Engineering Tables · Saturated steam, pipe IDs & vapor pressure solver',
        term: '',
        subj: '',
        keywords: 'steam table enthalpy pipe schedule 40 nps antoine vapor pressure thermo',
        payload: { kind: 'engtool' },
      });
    }
    if (access.tools.safetyHazop) {
      items.push({
        type: 'calculator',
        id: 'eng:safety',
        title: 'NFPA 704 Diamond, GHS & HAZOP Guide',
        sub: 'Industrial Safety · Hazard ratings, PPE matrix & HAZOP guidewords',
        term: '',
        subj: '',
        keywords: 'nfpa 704 hazard diamond ghs pictogram hazop safety sds ppe isaf221',
        payload: { kind: 'engtool' },
      });
    }
    if (access.tools.pidDecoder) {
      items.push({
        type: 'calculator',
        id: 'eng:pid',
        title: 'P&ID & ISA-5.1 Tag Decoder',
        sub: 'Process Control & CAD · Decode FIC, TT, PRV, LIC, PAHH instrument tags',
        term: '',
        subj: '',
        keywords: 'pid p&id isa 5.1 tag decoder fic tt prv lic valve instrumentation control',
        payload: { kind: 'engtool' },
      });
    }
    if (access.tools.capstonePlanner) {
      items.push({
        type: 'calculator',
        id: 'eng:capstone',
        title: 'Capstone Proposal & Plant Economics (ROI)',
        sub: '4th-Year Capstone · 5-chapter checklist, CAPEX/OPEX, ROI & payback',
        term: '',
        subj: '',
        keywords: 'capstone thesis proposal economics capex opex roi payback break even proj411',
        payload: { kind: 'engtool' },
      });
    }

    // 118 Elements (hidden in OJT plant-only term)
    if (access.showPeriodic) {
      PERIODIC_ELEMENTS.forEach((el) => {
        const cat = ELEMENT_CATEGORIES[el.category]?.label || el.category;
        items.push({
          type: 'element',
          id: `el:${el.z}`,
          title: `${el.name} (${el.symbol}) · Z = ${el.z}`,
          sub: `${cat} · ${el.mass} g/mol · ${el.phase}`,
          term: '',
          subj: '',
          keywords: `${el.z} ${el.symbol} ${el.name} ${cat} ${el.phase}`,
          payload: { kind: 'element', z: el.z },
        });
      });
    }

    // Virtual Lab Experiments (strictly gated to Y1-Y3)
    if (access.showVirtualLabs) {
      LAB_EXPERIMENT_INDEX.forEach((exp) => {
        items.push({
          type: 'experiment',
          id: `exp:${exp.id}`,
          title: exp.title,
          sub: exp.desc,
          term: exp.term,
          subj: exp.subj,
          keywords: `${exp.title} ${exp.desc} ${exp.subj} 3d lab virtual`,
          payload: { kind: 'experiment', id: exp.id },
        });
      });
    }

    // Resources (curated)
    (ALL_RESOURCES || []).forEach((r, i) => {
      const rSubj = r.subj || r.subject || '';
      items.push({
        type: 'note',
        id: `res:${i}`,
        title: r.title,
        sub: `${r.type} · ${rSubj}`,
        term: r.term || '',
        subj: rSubj,
        keywords: `${r.title} ${r.type} ${rSubj} ${r.desc || ''}`,
        payload: { kind: 'resource', resource: r },
      });
    });

    // A-Z ChemE & BET Technical Dictionary (strictly filtered to selected Year/Term)
    (CHEME_DICTIONARY || [])
      .filter((d) => isDictCategoryVisibleForTerm(d.cat, activeTerm))
      .forEach((d, i) => {
        items.push({
          type: 'dict',
          id: `dict:${i}`,
          title: d.term,
          sub: `${d.subj} · ${d.def}`,
          term: '',
          subj: d.subj || '',
          keywords: `${d.term} ${d.def} ${d.formula || ''} ${d.subj || ''} ${d.cat || ''} dictionary glossary`,
          payload: { kind: 'dictionary', query: d.term },
        });
      });

    // App screens (OJT Hub strictly visible in 4th Year only)
    const screens = [
      { title: 'Home (Today)', sub: 'Year/Term companion, Daily quest, due cards, continue', screen: 'home' },
      { title: 'Library', sub: 'Subjects, my notes & curated resources for your term', screen: 'library' },
      { title: 'Practice', sub: 'Quiz, smart flashcards, missed drill, timed mock exam', screen: 'practice' },
      { title: 'Lab', sub: 'Calculators, engineering tools, formulas & ChemE dictionary', screen: 'lab' },
      { title: 'Dashboard', sub: 'Bibble level, 12-week heatmap, mastery, exams, badges', screen: 'dashboard' },
    ];
    if (access.showOjt) {
      screens.splice(4, 0, {
        title: 'OJT Hub (720 hrs)',
        sub: 'Company finder, application tracker, live DTR, daily journal & Word/PDF export',
        screen: 'ojt',
      });
    }
    screens.forEach((sc) => {
      items.push({
        type: 'subject',
        id: `screen:${sc.screen}`,
        title: sc.title,
        sub: sc.sub,
        term: '',
        subj: '',
        keywords: `${sc.title} ${sc.sub}`,
        payload: { kind: 'screen', screen: sc.screen },
      });
    });

    indexCache = items;
    return items;
  }

  function populateTermDropdown() {
    if (!termSelect) return;
    const activeTerm = getCurrentTerm();
    const activeIdx = Math.max(0, ALL_TERM_KEYS.indexOf(activeTerm));
    const allowedKeys = ALL_TERM_KEYS.slice(0, activeIdx + 1);
    const opts = [
      `<option value="${esc(activeTerm)}">${esc(CURRICULUM[activeTerm]?.name || activeTerm)} (Current)</option>`,
      ...allowedKeys
        .filter((k) => k !== activeTerm)
        .map((k) => `<option value="${esc(k)}">${esc(CURRICULUM[k]?.name || k)}</option>`),
    ];
    if (allowedKeys.length > 1) {
      opts.push('<option value="all">All unlocked terms</option>');
    }
    termSelect.innerHTML = opts.join('');
    if (termFilter !== 'all' && !allowedKeys.includes(termFilter)) {
      termFilter = activeTerm;
    }
    if (termFilter === 'all' && allowedKeys.length <= 1) {
      termFilter = activeTerm;
    }
    termSelect.value = termFilter;
  }
  populateTermDropdown();

  function populateSubjectDropdown() {
    if (!subjSelect) return;
    const prev = subjFilter;
    const activeTerm = getCurrentTerm();
    const activeIdx = Math.max(0, ALL_TERM_KEYS.indexOf(activeTerm));
    const allowedKeys = ALL_TERM_KEYS.slice(0, activeIdx + 1);
    const opts = [{ code: 'all', label: 'All subjects in term' }];
    const terms = termFilter === 'all' ? allowedKeys : [allowedKeys.includes(termFilter) ? termFilter : activeTerm];
    const seen = new Set();
    terms.forEach((tk) => {
      (CURRICULUM[tk]?.subjects || []).forEach((s) => {
        if (!seen.has(s.code)) {
          seen.add(s.code);
          opts.push({ code: s.code, label: `${s.code} ${s.short}` });
        }
      });
    });
    (getUserReviewers() || []).forEach((rev) => {
      const code = rev.subjectCode;
      if (code && !seen.has(code) && (!rev.term || rev.term === activeTerm || terms.includes(rev.term))) {
        seen.add(code);
        opts.push({ code, label: `${code} (My notes)` });
      }
    });
    subjSelect.innerHTML = opts
      .map((o) => `<option value="${esc(o.code)}">${esc(o.label)}</option>`)
      .join('');
    if (opts.some((o) => o.code === prev)) {
      subjSelect.value = prev;
    } else {
      subjFilter = 'all';
      subjSelect.value = 'all';
    }
  }

  function saveFilterPrefs() {
    const p = getProgress();
    if (!p.lastVisited) p.lastVisited = {};
    p.lastVisited.searchTerm = termFilter;
    p.lastVisited.searchSubject = subjFilter;
    saveProgress(p);
  }

  function renderActiveInlineChips() {
    if (!activeChipsWrap || !resetBtn) return;
    const chips = [];
    if (subjFilter !== 'all') {
      chips.push(
        `<button type="button" class="gsearch-active-chip" data-clear="subj">${esc(subjFilter)} ×</button>`
      );
    }
    activeChipsWrap.innerHTML = chips.join('');
    const hasCustomFilter = termFilter !== 'all' || subjFilter !== 'all' || typeFilter !== 'all';
    resetBtn.classList.toggle('hidden', !hasCustomFilter);

    activeChipsWrap.querySelectorAll('[data-clear]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (b.dataset.clear === 'subj') {
          subjFilter = 'all';
          if (subjSelect) subjSelect.value = 'all';
        }
        saveFilterPrefs();
        renderActiveInlineChips();
        renderResults();
      });
    });
  }

  function renderTypeChips() {
    if (!typeChipsWrap) return;
    typeChipsWrap.innerHTML = TYPE_META.map(
      (t) =>
        `<button type="button" class="filter-chip ${typeFilter === t.key ? 'is-active' : ''}" data-gtype="${t.key}">${t.label}</button>`
    ).join('');
    typeChipsWrap.querySelectorAll('[data-gtype]').forEach((b) => {
      b.addEventListener('click', () => {
        typeFilter = b.dataset.gtype;
        playFx('tap');
        renderTypeChips();
        renderActiveInlineChips();
        renderResults();
      });
    });
  }

  function recordRecentSearch(q) {
    const clean = q.trim();
    if (clean.length < 2) return;
    const p = getProgress();
    const list = [clean, ...(p.recentSearches || []).filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    p.recentSearches = list;
    saveProgress(p);
  }

  function renderResults() {
    if (!resultsWrap || !input) return;
    const q = input.value.trim();
    if (clearBtn) clearBtn.classList.toggle('hidden', !q);

    const all = buildIndex();
    const hasNarrowFilter = subjFilter !== 'all' || typeFilter !== 'all';

    // Empty query + default filters -> show Bibble telescope empty state + recent searches + example queries
    if (!q && !hasNarrowFilter) {
      currentMatches = [];
      const recent = getProgress()?.recentSearches || [];
      const examples = ['Dy', 'titration', 'molar mass', 'Beer', 'Calculus'];
      resultsWrap.innerHTML = `
        <div class="gsearch-empty">
          <img src="${SPRITES.telescope || SPRITES.magnifier}" alt="" class="gsearch-empty-img" />
          <div class="card-title">Search anything in StudyBibble</div>
          <p class="caption">Try an element symbol, formula, calculator, subject, flashcard, or 3D lab.</p>
          ${
            recent.length
              ? `<div class="gsearch-suggest-row"><span class="caption">Recent:</span>${recent
                  .map((r) => `<button type="button" class="outline-chip-btn btn-sm" data-gsug="${esc(r)}">${esc(r)}</button>`)
                  .join('')}</div>`
              : ''
          }
          <div class="gsearch-suggest-row">
            <span class="caption">Examples:</span>
            ${examples.map((ex) => `<button type="button" class="filter-chip" data-gsug="${ex}">${ex}</button>`).join('')}
          </div>
        </div>
      `;
      resultsWrap.querySelectorAll('[data-gsug]').forEach((b) => {
        b.addEventListener('click', () => {
          input.value = b.dataset.gsug;
          input.focus();
          renderResults();
        });
      });
      return;
    }

    // Filter + score
    const scored = [];
    for (const item of all) {
      if (typeFilter !== 'all' && item.type !== typeFilter) continue;
      // Term filter: items with no term (elements, general calculators, screens) stay visible under All subjects
      if (termFilter !== 'all' && item.term && item.term !== 'all' && item.term !== termFilter) continue;
      // Subject filter: hides non-matching items including general ones when a specific subject is picked
      if (subjFilter !== 'all') {
        if (!item.subj || item.subj.toUpperCase() !== subjFilter.toUpperCase()) continue;
      }

      const sc = q ? fuzzyScore(q, `${item.title} ${item.sub} ${item.keywords}`, item.title) : 50;
      if (sc > 0) scored.push({ item, score: sc });
    }

    scored.sort((a, b) => b.score - a.score);
    currentMatches = scored.slice(0, 32).map((s) => s.item);
    activeIdx = 0;

    if (!currentMatches.length) {
      resultsWrap.innerHTML = `
        <div class="gsearch-empty">
          <img src="${SPRITES.telescope || SPRITES.magnifier}" alt="" class="gsearch-empty-img" />
          <div class="card-title">No matches under current filters</div>
          <p class="caption">Try broadening Term or Subject filters to search everything.</p>
          <button id="gsearchBroadenBtn" class="btn-secondary btn-sm" type="button">Search all terms and subjects</button>
        </div>
      `;
      resultsWrap.querySelector('#gsearchBroadenBtn')?.addEventListener('click', () => {
        termFilter = 'all';
        subjFilter = 'all';
        typeFilter = 'all';
        if (termSelect) termSelect.value = 'all';
        populateSubjectDropdown();
        renderTypeChips();
        renderActiveInlineChips();
        renderResults();
      });
      return;
    }

    // Group matches by type and rebuild currentMatches in visual order
    const groups = new Map();
    currentMatches.forEach((m) => {
      if (!groups.has(m.type)) groups.set(m.type, []);
      groups.get(m.type).push(m);
    });

    const orderedMatches = [];
    const typeLabelMap = Object.fromEntries(TYPE_META.map((t) => [t.key, t]));
    let html = '';
    for (const [type, list] of groups.entries()) {
      const meta = typeLabelMap[type] || { label: type, icon: 'search' };
      html += `<div class="gsearch-group-hdr">${esc(meta.label)}</div>`;
      list.forEach((item) => {
        const flatIdx = orderedMatches.length;
        orderedMatches.push(item);
        const tag = [item.subj, item.term && TERM_NAMES[item.term] ? TERM_NAMES[item.term] : '']
          .filter(Boolean)
          .join(' · ');
        html += `
          <button type="button" class="gsearch-res ${flatIdx === activeIdx ? 'is-active' : ''}" role="option" aria-selected="${flatIdx === activeIdx}" data-gidx="${flatIdx}">
            <span class="gsearch-res-ico">${iconSvg(meta.icon, 16)}</span>
            <span class="min-w-0 flex-1">
              <span class="gsearch-res-title">${esc(item.title)}</span>
              <span class="gsearch-res-sub">${esc(item.sub)}</span>
            </span>
            ${tag ? `<span class="gsearch-res-tag">${esc(tag)}</span>` : ''}
          </button>
        `;
      });
    }
    currentMatches = orderedMatches;
    resultsWrap.innerHTML = html;

    resultsWrap.querySelectorAll('[data-gidx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.gidx, 10);
        pickResult(idx);
      });
    });
  }

  function pickResult(idx) {
    const item = currentMatches[idx];
    if (!item) return;
    if (input?.value) recordRecentSearch(input.value);
    playFx('tap');
    close();
    if (onSelectResult) onSelectResult(item);
  }

  function highlightActive() {
    if (!resultsWrap) return;
    resultsWrap.querySelectorAll('[data-gidx]').forEach((el) => {
      const isAct = parseInt(el.dataset.gidx, 10) === activeIdx;
      el.classList.toggle('is-active', isAct);
      el.setAttribute('aria-selected', String(isAct));
      if (isAct) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function open() {
    if (!panel || !bar) return;
    isOpen = true;
    bar.classList.add('is-focused');
    bar.setAttribute('aria-expanded', 'true');
    panel.classList.remove('hidden');
    host?.classList.add('is-open');
    populateSubjectDropdown();
    if (termSelect) termSelect.value = termFilter;
    renderTypeChips();
    renderActiveInlineChips();
    renderResults();
  }

  function close() {
    if (!panel || !bar) return;
    isOpen = false;
    bar.classList.remove('is-focused');
    bar.setAttribute('aria-expanded', 'false');
    panel.classList.add('hidden');
    host?.classList.remove('is-open');
  }

  function syncTermFromPicker(nextTerm) {
    termFilter = nextTerm || 'second';
    subjFilter = 'all';
    populateTermDropdown();
    if (termSelect) termSelect.value = termFilter;
    populateSubjectDropdown();
    renderActiveInlineChips();
    if (isOpen) renderResults();
  }

  // Event listeners
  if (input) {
    input.addEventListener('focus', () => open());
    input.addEventListener('input', () => {
      if (!isOpen) open();
      renderResults();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (currentMatches.length) {
          activeIdx = (activeIdx + 1) % currentMatches.length;
          highlightActive();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (currentMatches.length) {
          activeIdx = (activeIdx - 1 + currentMatches.length) % currentMatches.length;
          highlightActive();
        }
      } else if (e.key === 'Enter') {
        if (currentMatches.length) {
          e.preventDefault();
          pickResult(activeIdx);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
        input.blur();
      }
    });
  }

  clearBtn?.addEventListener('click', () => {
    if (input) {
      input.value = '';
      input.focus();
    }
    renderResults();
  });

  closeMobBtn?.addEventListener('click', () => {
    close();
    input?.blur();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) {
      e.preventDefault();
      close();
      input?.blur();
    }
  });

  termSelect?.addEventListener('change', () => {
    termFilter = termSelect.value;
    subjFilter = 'all';
    populateSubjectDropdown();
    saveFilterPrefs();
    renderActiveInlineChips();
    renderResults();
  });

  subjSelect?.addEventListener('change', () => {
    subjFilter = subjSelect.value;
    saveFilterPrefs();
    renderActiveInlineChips();
    renderResults();
  });

  resetBtn?.addEventListener('click', () => {
    termFilter = 'all';
    subjFilter = 'all';
    typeFilter = 'all';
    if (termSelect) termSelect.value = 'all';
    populateSubjectDropdown();
    saveFilterPrefs();
    renderTypeChips();
    renderActiveInlineChips();
    renderResults();
  });

  // Click outside closes desktop dropdown (never dismisses active Mobile Spotlight modal)
  document.addEventListener('click', (e) => {
    if (!isOpen) return;
    if (e.target.closest?.('.spotlight-trigger')) return;
    const spotModal = document.getElementById('spotlightModal');
    if (spotModal && !spotModal.classList.contains('hidden') && spotModal.contains(e.target)) return;
    if (host && !host.contains(e.target)) {
      close();
    }
  });

  // Global keyboard shortcuts: Ctrl+K, Cmd+K, and '/'
  document.addEventListener('keydown', (e) => {
    const tag = (e.target?.tagName || '').toLowerCase();
    const editing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      input?.focus();
      open();
    } else if (e.key === '/' && !editing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      input?.focus();
      open();
    }
  });

  // Initialize filter chips quietly
  populateSubjectDropdown();
  renderActiveInlineChips();

  return { open, close, invalidateIndex, syncTermFromPicker };
}
