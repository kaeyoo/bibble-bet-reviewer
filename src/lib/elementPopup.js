import { ELEMENT_CATEGORIES, PERIODIC_ELEMENTS } from '../data/periodicTable.js';
import { SPRITES, getElementSpritePath } from '../data/curriculum.js';
import { iconSvg } from './icons.js';

let extraDataPromise = null;
let extraDataCache = null;
let elementManifestSet = null;
let manifestPromise = null;

async function loadExtraData() {
  if (extraDataCache) return extraDataCache;
  if (!extraDataPromise) {
    extraDataPromise = import('../data/elements-extra.json')
      .then((m) => {
        extraDataCache = m.default || m;
        return extraDataCache;
      })
      .catch(() => {
        extraDataPromise = null;
        return {};
      });
  }
  return extraDataPromise;
}

async function loadElementManifest() {
  if (elementManifestSet) return elementManifestSet;
  if (!manifestPromise) {
    manifestPromise = fetch('/sprites/elements/manifest.json')
      .then((r) => (r.ok ? r.json() : { generated: [] }))
      .then((d) => {
        elementManifestSet = new Set(Array.isArray(d?.generated) ? d.generated : []);
        return elementManifestSet;
      })
      .catch(() => {
        manifestPromise = null;
        return new Set();
      });
  }
  return manifestPromise;
}

const SUPERSCRIPTS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };

const NOBLE_CORE_SHELLS = {
  He: [2],
  Ne: [2, 8],
  Ar: [2, 8, 8],
  Kr: [2, 8, 18, 8],
  Xe: [2, 8, 18, 18, 8],
  Rn: [2, 8, 18, 32, 18, 8],
};

const NOBLE_CORE_FULL = {
  He: '1s²',
  Ne: '1s² 2s² 2p⁶',
  Ar: '1s² 2s² 2p⁶ 3s² 3p⁶',
  Kr: '1s² 2s² 2p⁶ 3s² 3p⁶ 3d¹⁰ 4s² 4p⁶',
  Xe: '1s² 2s² 2p⁶ 3s² 3p⁶ 3d¹⁰ 4s² 4p⁶ 4d¹⁰ 5s² 5p⁶',
  Rn: '1s² 2s² 2p⁶ 3s² 3p⁶ 3d¹⁰ 4s² 4p⁶ 4d¹⁰ 4f¹⁴ 5s² 5p⁶ 5d¹⁰ 6s² 6p⁶',
};

function supToInt(str) {
  const digits = str.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => SUPERSCRIPTS[c] ?? c);
  return parseInt(digits, 10) || 0;
}

export function computeBlock(el) {
  if (el.category === 'lanthanide' || el.category === 'actinide') return 'f';
  if (el.z === 2 || el.group === 1 || el.group === 2) return 's';
  if (el.group >= 3 && el.group <= 12) return 'd';
  return 'p';
}

export function expandElectronConfig(configStr) {
  if (!configStr) return '—';
  return configStr.replace(/^\[(He|Ne|Ar|Kr|Xe|Rn)\]\s*/, (_, core) => `${NOBLE_CORE_FULL[core]} `);
}

export function computeShells(el) {
  const cfg = el.config || '';
  let shells = [];
  const coreMatch = cfg.match(/^\[(He|Ne|Ar|Kr|Xe|Rn)\]\s*(.*)$/);
  let rest = cfg;
  if (coreMatch) {
    shells = [...NOBLE_CORE_SHELLS[coreMatch[1]]];
    rest = coreMatch[2];
  }
  const tokens = rest.match(/([1-7])([spdf])([⁰¹²³⁴⁵⁶⁷⁸⁹0-9]+)/g) || [];
  for (const tok of tokens) {
    const m = tok.match(/^([1-7])([spdf])(.+)$/);
    if (!m) continue;
    const n = parseInt(m[1], 10);
    const count = supToInt(m[3]);
    while (shells.length < n) shells.push(0);
    shells[n - 1] += count;
  }
  return shells.filter((c) => c > 0);
}

export function computeValenceElectrons(el, shells) {
  if (el.z === 2) return '2';
  if (el.group === 1 || el.group === 2) return String(el.group);
  if (el.group >= 13 && el.group <= 18) return String(el.group - 10);
  // Transition metals (groups 3-12): include (n-1)d + ns valence electrons (e.g. Pd = 10, Fe = 8)
  if (el.category === 'transition' && el.group >= 3 && el.group <= 12) {
    return `${el.group} (d+s)`;
  }
  // Lanthanides/Actinides: typically 2 or 3 outer valence electrons
  if (el.category === 'lanthanide' || el.category === 'actinide') {
    return `${shells[shells.length - 1] || 2} (s+f)`;
  }
  return String(shells[shells.length - 1] || 2);
}

const CATEGORY_HOST = {
  noble: {
    spriteKey: 'balloon',
    anim: 'host-anim-float',
    line: (name) => `So calm… ${name} barely reacts with anything. Zzz.`,
  },
  alkali: {
    spriteKey: 'spark',
    anim: 'host-anim-shake',
    line: (name) => `Whoa! ${name} reacts with water — keep it under oil!`,
  },
  alkaline: {
    spriteKey: 'chalk',
    anim: 'host-anim-bounce',
    line: (name) => `${name} loves to give away 2 electrons.`,
  },
  halogen: {
    spriteKey: 'magnifier',
    anim: 'host-anim-tilt',
    line: (name) => `Hmm… ${name} really wants one more electron.`,
  },
  transition: {
    spriteKey: 'metal',
    anim: 'host-anim-bob',
    line: (name) => `${name} is a tough, shiny metal. Strong stuff!`,
  },
  post: {
    spriteKey: 'metal',
    anim: 'host-anim-bob',
    line: (name) => `${name} is a softer metal — great in alloys.`,
  },
  metalloid: {
    spriteKey: 'crystal',
    anim: 'host-anim-sway',
    line: (name) => `${name} is half metal, half nonmetal!`,
  },
  nonmetal: {
    spriteKey: 'leaf',
    anim: 'host-anim-breathe',
    line: (name) => `${name} is everywhere in living things.`,
  },
  lanthanide: {
    spriteKey: 'stardust',
    anim: 'host-anim-twirl',
    line: (name) => `${name} is a rare-earth star — hello, magnets and phones!`,
  },
  actinide: {
    spriteKey: 'glow_vial',
    anim: 'host-anim-radioactive',
    line: (name) => `Careful! ${name} is radioactive.`,
  },
};

const SPECIAL_LINES = {
  1: 'Element #1! Hydrogen fuels the stars and makes water with oxygen.',
  2: 'Hee-hee! Helium makes balloons float and cools MRI magnets!',
  6: 'Diamonds, pencils, and you—Carbon is the VIP of organic chemistry!',
  8: 'Deep breath! Liquid oxygen is sky-blue and sticks to magnets!',
  79: 'Ooh, shiny! Gold never rusts and beats into ultra-thin leaf!',
  92: 'Whoa, handle with care! One uranium pellet packs a ton of coal’s energy!',
};

const TEMP_NOTES = {
  2: { melt: 'at 25 atm' },
  6: { melt: 'sublimes at 1 atm' },
  33: { melt: 'at 28 atm', boil: 'sublimes at 1 atm' },
};

function fmtTemp(k, note = '') {
  if (k == null || Number.isNaN(k)) return '—';
  const c = k - 273.15;
  const kStr = Number.isInteger(k) ? String(k) : k.toFixed(2).replace(/\.00$/, '');
  const cStr = Number.isInteger(c) ? String(c) : c.toFixed(1).replace(/\.0$/, '');
  const noteHtml = note ? ` <span class="el-qf-sub">· ${escapeHtml(note)}</span>` : '';
  return `${kStr} K <span class="el-qf-sub">(${cStr} °C)</span>${noteHtml}`;
}

function fmtIonization(ev) {
  if (ev == null || Number.isNaN(ev)) return '—';
  const kj = Math.round(ev * 96.485);
  return `${kj.toLocaleString()} kJ/mol <span class="el-qf-sub">(${ev} eV)</span>`;
}

function fmtDensity(d, unit) {
  if (d == null || Number.isNaN(d)) return '—';
  const s = d < 0.01 ? d.toExponential(2) : String(d);
  return `${s} ${unit || 'g/cm³'}`;
}

function renderBohrSvg(el, shells) {
  const nShells = shells.length;
  const cx = 75;
  const cy = 75;
  const maxR = 66;
  const minR = 19;
  const step = nShells > 1 ? (maxR - minR) / (nShells - 1) : 0;

  let rings = '';
  shells.forEach((count, idx) => {
    const r = nShells === 1 ? 36 : minR + idx * step;
    const dur = 10 + idx * 5;
    const dir = idx % 2 === 0 ? 'normal' : 'reverse';
    let dots = '';
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 - Math.PI / 2;
      const x = (cx + Math.cos(ang) * r).toFixed(2);
      const y = (cy + Math.sin(ang) * r).toFixed(2);
      dots += `<circle cx="${x}" cy="${y}" r="2.7" class="bohr-electron" />`;
    }
    rings += `
      <circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" class="bohr-ring" />
      <g class="bohr-orbit" style="--orbit-dur:${dur}s;--orbit-dir:${dir};transform-origin:${cx}px ${cy}px;">${dots}</g>
    `;
  });

  return `
    <svg class="bohr-svg" viewBox="0 0 150 150" role="img" aria-label="Bohr shell diagram for ${el.name}: shells ${shells.join(', ')}">
      ${rings}
      <circle cx="${cx}" cy="${cy}" r="11" class="bohr-nucleus" />
      <text x="${cx}" y="${cy + 3.8}" text-anchor="middle" class="bohr-sym">${el.symbol}</text>
    </svg>
  `;
}

function renderEffectOverlay(effect, category) {
  const parts = [];
  if (effect === 'glow' || category === 'actinide') {
    parts.push('<span class="el-fx-glow" aria-hidden="true"></span>');
  }
  if (effect === 'sparkle' || category === 'lanthanide') {
    parts.push(
      '<svg class="el-fx-svg el-fx-sparkles" viewBox="0 0 80 80" aria-hidden="true"><path class="sp1" d="M16 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path class="sp2" d="M64 20l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/><path class="sp3" d="M58 60l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></svg>'
    );
  }
  if (effect === 'spark' || category === 'alkali') {
    parts.push(
      '<svg class="el-fx-svg el-fx-sparks" viewBox="0 0 80 80" aria-hidden="true"><circle class="pk1" cx="20" cy="22" r="2.5"/><circle class="pk2" cx="62" cy="18" r="2"/><circle class="pk3" cx="66" cy="48" r="2.2"/></svg>'
    );
  }
  if (category === 'noble') {
    parts.push(
      '<span class="el-fx-zzz" aria-hidden="true"><span>z</span><span>Z</span></span>'
    );
  }
  if (effect === 'frost') {
    parts.push(
      '<span class="el-fx-frost" aria-hidden="true"><i></i><i></i><i></i></span>'
    );
  }
  if (effect === 'shine' || effect === 'melt') {
    parts.push('<span class="el-fx-shine" aria-hidden="true"></span>');
  }
  if ((category === 'nonmetal' && effect !== 'frost') || effect === 'float' || effect === 'slosh') {
    parts.push(
      '<span class="el-fx-bubbles" aria-hidden="true"><i></i><i></i><i></i></span>'
    );
  }
  return parts.join('');
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatFormula(f) {
  const s = String(f ?? '');
  // Prose descriptions (e.g. "No stable neutral compounds at STP") should not have digits turned into subscripts
  if (s.includes(' ') && s.length > 18) return escapeHtml(s);
  return escapeHtml(s).replace(/(\d+)/g, '<sub>$1</sub>');
}

export function createElementPopupController({ playFx, onUseMolar, onAskBibble, onViewed, showToast }) {
  let dialog = null;
  let currentList = PERIODIC_ELEMENTS;
  let currentIdx = 0;
  let triggerEl = null;
  let showingFunFact = false;
  let touchStartX = 0;
  let touchStartY = 0;

  function ensureDialog() {
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'elementDialog';
    dialog.className = 'element-dialog';
    dialog.setAttribute('aria-labelledby', 'elDialogTitle');
    dialog.innerHTML = `
      <div class="el-dialog-drag" aria-hidden="true"><span></span></div>
      <div class="el-dialog-nav-bar">
        <button id="elPrevBtn" class="el-nav-circle" type="button" aria-label="Previous element">${iconSvg('arrowLeft', 18)}</button>
        <span id="elDialogPos" class="el-dialog-pos font-mono">1 / 118</span>
        <button id="elNextBtn" class="el-nav-circle" type="button" aria-label="Next element">${iconSvg('arrowRight', 18)}</button>
        <button id="elCloseBtn" class="el-escape-btn" type="button" aria-label="Close element details (Esc)" title="Close (Esc)"><kbd class="el-esc-kbd">Esc</kbd>${iconSvg('x', 16)}</button>
      </div>
      <div id="elDialogBody" class="el-dialog-body" tabindex="-1" autofocus></div>
    `;
    document.body.appendChild(dialog);

    dialog.querySelector('#elCloseBtn').addEventListener('click', () => close());
    dialog.querySelector('#elPrevBtn').addEventListener('click', () => step(-1));
    dialog.querySelector('#elNextBtn').addEventListener('click', () => step(1));

    // Backdrop click closes dialog
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) close();
    });

    // Keyboard navigation while open
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        step(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        step(1);
      }
    });

    dialog.addEventListener('close', () => {
      document.body.classList.remove('el-modal-open');
      if (triggerEl && typeof triggerEl.focus === 'function') {
        try {
          triggerEl.focus({ preventScroll: true });
        } catch {
          triggerEl.focus();
        }
      }
    });

    // Mobile swipe gestures (down to close on drag bar/top, left/right for prev/next)
    let touchStartAtTop = false;
    dialog.addEventListener(
      'touchstart',
      (e) => {
        if (!e.touches.length) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        const body = dialog.querySelector('#elDialogBody');
        touchStartAtTop = !body || body.scrollTop <= 2;
      },
      { passive: true }
    );
    dialog.addEventListener(
      'touchend',
      (e) => {
        if (!e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        const body = dialog.querySelector('#elDialogBody');
        if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          step(dx < 0 ? 1 : -1);
        } else if (touchStartAtTop && dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5 && body && body.scrollTop <= 2) {
          close();
        }
      },
      { passive: true }
    );

    return dialog;
  }

  function syncGridSelection(z) {
    const grid = document.getElementById('periodicGrid');
    if (!grid) return;
    grid.querySelectorAll('.el-tile.is-selected').forEach((n) => n.classList.remove('is-selected'));
    const nextTile = grid.querySelector(`.el-tile[data-z="${z}"]`);
    if (nextTile) {
      nextTile.classList.add('is-selected');
      triggerEl = nextTile;
    }
  }

  function preloadAdjacent(idx, manifest) {
    if (!manifest || !manifest.size) return;
    [idx - 1, idx + 1].forEach((i) => {
      if (i < 0 || i >= currentList.length) return;
      const adj = currentList[i];
      const fname = `bibble-el-${String(adj.z).padStart(3, '0')}-${adj.symbol.toLowerCase()}.webp`;
      if (manifest.has(fname)) {
        const img = new Image();
        img.src = getElementSpritePath(adj.z, adj.symbol);
      }
    });
  }

  async function renderCurrent(animateSwap = false) {
    const dlg = ensureDialog();
    const body = dlg.querySelector('#elDialogBody');
    const el = currentList[currentIdx];
    if (!el || !body) return;

    showingFunFact = false;
    syncGridSelection(el.z);
    if (onViewed) onViewed(el.z);

    const posEl = dlg.querySelector('#elDialogPos');
    if (posEl) posEl.textContent = `${currentIdx + 1} / ${currentList.length} · Z = ${el.z}`;
    const prevBtn = dlg.querySelector('#elPrevBtn');
    const nextBtn = dlg.querySelector('#elNextBtn');
    if (prevBtn) prevBtn.disabled = currentIdx <= 0;
    if (nextBtn) nextBtn.disabled = currentIdx >= currentList.length - 1;

    // Show skeleton while extra JSON loads on very first open
    if (!extraDataCache) {
      body.innerHTML = `
        <div class="el-skeleton">
          <div class="el-skel-head"></div>
          <div class="el-skel-grid">${'<div></div>'.repeat(8)}</div>
          <div class="el-skel-bar"></div>
        </div>
      `;
    }

    const [extraMap, manifest] = await Promise.all([loadExtraData(), loadElementManifest()]);
    // Bail if user stepped to another element while loading
    if (currentList[currentIdx]?.z !== el.z) return;

    const ex = extraMap[String(el.z)] || {};
    const catInfo = ELEMENT_CATEGORIES[el.category] || { label: el.category, cls: '' };
    const isRadio = Boolean(ex.radioactive || el.category === 'actinide');
    const hostKey = isRadio ? 'actinide' : el.category;
    const host = CATEGORY_HOST[hostKey] || {
      spriteKey: 'atom',
      anim: 'host-anim-bob',
      line: (n) => `${n} is a fascinating element!`,
    };

    const fallbackSrc = SPRITES[host.spriteKey] || SPRITES.atom || SPRITES.welcome;
    const elFile = `bibble-el-${String(el.z).padStart(3, '0')}-${el.symbol.toLowerCase()}.webp`;
    const hasCustomElSprite = manifest.has(elFile);
    const elementSpriteSrc = hasCustomElSprite ? getElementSpritePath(el.z, el.symbol) : null;

    const block = computeBlock(el);
    const shells = computeShells(el);
    const valence = computeValenceElectrons(el, shells);
    const fullConfig = expandElectronConfig(el.config);
    const defaultLine = SPECIAL_LINES[el.z] || host.line(el.name);
    const effect = ex.effect || 'shine';

    const hasExtraData = Object.keys(ex).length > 0;
    const tempNotes = TEMP_NOTES[el.z] || {};
    const displayGroup = el.category === 'lanthanide' || el.category === 'actinide' ? null : el.group;

    const usesHtml = (ex.uses && ex.uses.length)
      ? `<ul class="el-uses-list">${ex.uses.map((u) => `<li>${escapeHtml(u)}</li>`).join('')}</ul>`
      : hasExtraData
        ? '<p class="caption">Synthetic element made only a few atoms at a time; research use only.</p>'
        : '<p class="caption">Extended element facts are unavailable offline — reconnect to load full ChemE details.</p>';

    const compoundsHtml = (ex.compounds && ex.compounds.length)
      ? `<div class="el-compounds-row">${ex.compounds.map((c) => `<span class="chip-soft font-mono">${formatFormula(c)}</span>`).join('')}</div>`
      : '';

    const hazardText = ex.hazard || 'Low hazard';
    const hazardIsWarn = /toxic|radioactive|flammable|corrosive|explosive|pyrophoric|oxidizer|reacts/i.test(hazardText);

    const swapCls = animateSwap ? 'is-swapping' : 'is-entering';

    body.innerHTML = `
      <header class="el-modal-hero ${catInfo.cls}">
        <div class="el-hero-left">
          <div class="el-big-tile ${catInfo.cls}">
            <span class="el-big-z font-mono">${el.z}</span>
            <span class="el-big-sym">${el.symbol}</span>
            <span class="el-big-name">${escapeHtml(el.name)}</span>
            <span class="el-big-mass font-mono">${el.mass}</span>
          </div>
          <div class="el-hero-meta">
            <h2 id="elDialogTitle" class="el-modal-name">${escapeHtml(el.name)}</h2>
            <div class="el-hero-chips">
              <span class="el-cat-pill ${catInfo.cls}">${escapeHtml(catInfo.label)}</span>
              ${isRadio ? `<span class="el-radio-pill">${iconSvg('zap', 12)}<span>Radioactive</span></span>` : ''}
            </div>
            <div class="el-hero-sub">Period ${el.period}${displayGroup ? ` · Group ${displayGroup}` : ''} · ${block}-block</div>
          </div>
        </div>
        <div class="el-hero-bibble">
          <div id="elBibbleBubble" class="el-bibble-bubble" aria-live="polite">${escapeHtml(defaultLine)}</div>
          <button id="elBibbleTapBtn" class="el-bibble-stage ${host.anim} ${swapCls}" type="button" aria-label="Bibble holding ${escapeHtml(el.name)} (${el.symbol}) — tap for a fun fact">
            ${renderEffectOverlay(effect, hostKey)}
            <img id="elBibbleImg" class="el-bibble-img" src="${fallbackSrc}" alt="Bibble holding ${escapeHtml(el.name)}" />
            <span class="el-prop-badge el-held-tile ${catInfo.cls}" aria-hidden="true">
              <span class="el-held-z font-mono">${el.z}</span>
              <span class="el-held-sym">${el.symbol}</span>
              <span class="el-held-name">${escapeHtml(el.name)}</span>
            </span>
          </button>
        </div>
      </header>

      <div class="el-modal-sections">
        <section class="el-section">
          <h3 class="el-sec-title">Quick facts</h3>
          <div class="el-qf-grid">
            <div class="el-qf-card"><span class="el-qf-lab">Atomic mass</span><strong class="el-qf-val font-mono">${el.mass} g/mol</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Phase at 25 °C</span><strong class="el-qf-val">${escapeHtml(el.phase || '—')}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Density</span><strong class="el-qf-val font-mono">${fmtDensity(ex.density, ex.densityUnit)}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Melting point</span><strong class="el-qf-val font-mono">${fmtTemp(ex.meltK, tempNotes.melt)}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Boiling point</span><strong class="el-qf-val font-mono">${fmtTemp(ex.boilK, tempNotes.boil)}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Electronegativity</span><strong class="el-qf-val font-mono">${ex.electronegativity != null ? `${ex.electronegativity} Pauling` : '—'}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">1st ionization</span><strong class="el-qf-val font-mono">${fmtIonization(ex.ionizationEV)}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Electron affinity</span><strong class="el-qf-val font-mono">${ex.electronAffinityEV != null ? `${ex.electronAffinityEV} eV` : '—'}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Atomic radius</span><strong class="el-qf-val font-mono">${ex.atomicRadiusPm != null ? `${ex.atomicRadiusPm} pm` : '—'}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Oxidation states</span><strong class="el-qf-val font-mono">${escapeHtml(ex.oxidationStates || '—')}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Valence e⁻</span><strong class="el-qf-val font-mono">${escapeHtml(valence)}</strong></div>
            <div class="el-qf-card"><span class="el-qf-lab">Radioactive</span><strong class="el-qf-val">${isRadio ? 'Yes' : 'No'}</strong></div>
          </div>
        </section>

        <section class="el-section">
          <h3 class="el-sec-title">Electron structure</h3>
          <div class="el-electron-box">
            ${renderBohrSvg(el, shells)}
            <div class="el-electron-info">
              <div class="el-config-row">
                <span class="el-qf-lab">Short configuration</span>
                <code class="el-config-val font-mono">${escapeHtml(el.config)}</code>
              </div>
              <div class="el-config-row">
                <span class="el-qf-lab">Full configuration</span>
                <code class="el-config-val font-mono">${escapeHtml(fullConfig)}</code>
              </div>
              <div class="el-config-row">
                <span class="el-qf-lab">Electrons per shell</span>
                <div class="el-shell-pills">${shells.map((c, i) => `<span class="chip-soft font-mono">n=${i + 1}: ${c}</span>`).join('')}</div>
              </div>
            </div>
          </div>
        </section>

        <section class="el-section">
          <h3 class="el-sec-title">Discovery &amp; story</h3>
          <div class="el-story-card">
            <div class="el-story-meta">
              <span><strong>Discovered:</strong> ${escapeHtml(ex.yearDiscovered ?? '—')}</span>
              <span><strong>By:</strong> ${escapeHtml(ex.discoveredBy || '—')}</span>
            </div>
            <p class="el-story-origin"><strong>Name origin:</strong> ${escapeHtml(ex.nameOrigin || '—')}</p>
          </div>
        </section>

        <section class="el-section">
          <h3 class="el-sec-title">In ChemE &amp; industry</h3>
          ${usesHtml}
          ${compoundsHtml}
        </section>

        <section class="el-section el-safety-row ${hazardIsWarn ? 'is-warn' : 'is-safe'}">
          <span class="el-safety-ico">${iconSvg('shield', 18)}</span>
          <div>
            <div class="el-qf-lab">Safety &amp; handling</div>
            <div class="el-safety-text">${escapeHtml(hazardText)}</div>
          </div>
        </section>

        <section class="el-section el-funfact-card">
          <span class="el-funfact-ico">${iconSvg('sparkles', 18)}</span>
          <div>
            <div class="el-qf-lab">Bibble's fun fact</div>
            <div class="el-funfact-text">${escapeHtml(ex.funFact || defaultLine)}</div>
          </div>
        </section>

        <div class="el-modal-actions">
          <button id="elModalMolarBtn" class="btn-primary btn-sm" type="button">${iconSvg('calculator', 16)}<span>Use in Molar Mass</span></button>
          <button id="elModalAskBtn" class="btn-secondary btn-sm" type="button">${iconSvg('sparkles', 16)}<span>Ask Bibble</span></button>
          <button id="elModalCopyBtn" class="outline-chip-btn btn-sm" type="button">${iconSvg('copy', 16)}<span>Copy facts</span></button>
        </div>
      </div>
    `;

    // Crossfade to custom element sprite if present in manifest
    if (elementSpriteSrc) {
      const imgEl = body.querySelector('#elBibbleImg');
      const pre = new Image();
      pre.onload = () => {
        if (!imgEl || !imgEl.isConnected) return;
        imgEl.classList.add('is-fading');
        setTimeout(() => {
          if (!imgEl.isConnected) return;
          imgEl.src = elementSpriteSrc;
          imgEl.classList.remove('is-fading');
        }, 150);
      };
      pre.src = elementSpriteSrc;
    }

    // Tap Bibble to hop and toggle fun fact
    const tapBtn = body.querySelector('#elBibbleTapBtn');
    const bubbleEl = body.querySelector('#elBibbleBubble');
    if (tapBtn && bubbleEl) {
      tapBtn.addEventListener('click', () => {
        if (playFx) playFx('tap');
        tapBtn.classList.remove('is-hopping');
        void tapBtn.offsetWidth;
        tapBtn.classList.add('is-hopping');
        showingFunFact = !showingFunFact;
        bubbleEl.textContent = showingFunFact && ex.funFact ? ex.funFact : defaultLine;
      });
    }

    body.querySelector('#elModalMolarBtn')?.addEventListener('click', () => {
      close();
      if (onUseMolar) onUseMolar(el);
    });

    body.querySelector('#elModalAskBtn')?.addEventListener('click', () => {
      close();
      if (onAskBibble) onAskBibble(el);
    });

    body.querySelector('#elModalCopyBtn')?.addEventListener('click', async () => {
      const lines = [
        `${el.name} (${el.symbol}, Z = ${el.z}) — ${catInfo.label}`,
        `Atomic mass: ${el.mass} g/mol | Phase: ${el.phase} | Block: ${block}-block | Period ${el.period}${displayGroup ? `, Group ${displayGroup}` : ''}`,
        `Electron config: ${el.config} (shells: ${shells.join(', ')})`,
        `Density: ${ex.density != null ? `${ex.density} ${ex.densityUnit || 'g/cm³'}` : '—'} | Melt: ${ex.meltK != null ? `${ex.meltK} K` : '—'} | Boil: ${ex.boilK != null ? `${ex.boilK} K` : '—'}`,
        `Electronegativity: ${ex.electronegativity ?? '—'} | 1st IE: ${ex.ionizationEV != null ? `${Math.round(ex.ionizationEV * 96.485)} kJ/mol` : '—'} | Oxidation: ${ex.oxidationStates ?? '—'}`,
        `Uses: ${(ex.uses || []).join('; ')}`,
        `Safety: ${hazardText}`,
        `Fun fact: ${ex.funFact || defaultLine}`,
      ].join('\n');
      try {
        await navigator.clipboard.writeText(lines);
        if (playFx) playFx('tap');
        if (showToast) showToast(`Copied ${el.name} facts!`);
      } catch {
        if (showToast) showToast('Could not access clipboard.');
      }
    });

    body.scrollTop = 0;
    preloadAdjacent(currentIdx, manifest);
  }

  function step(delta) {
    const next = currentIdx + delta;
    if (next < 0 || next >= currentList.length) return;
    currentIdx = next;
    if (playFx) playFx('tap');
    renderCurrent(true);
  }

  function open(z, filteredList = PERIODIC_ELEMENTS, sourceEl = null) {
    currentList = Array.isArray(filteredList) && filteredList.length ? filteredList : PERIODIC_ELEMENTS;
    const idx = currentList.findIndex((e) => e.z === z);
    currentIdx = idx >= 0 ? idx : 0;
    triggerEl = sourceEl || document.querySelector(`#periodicGrid .el-tile[data-z="${z}"]`);
    const dlg = ensureDialog();
    document.body.classList.add('el-modal-open');
    if (!dlg.open) dlg.showModal();
    renderCurrent(false);
  }

  function close() {
    if (dialog && dialog.open) {
      dialog.close();
    }
  }

  return { open, close };
}
