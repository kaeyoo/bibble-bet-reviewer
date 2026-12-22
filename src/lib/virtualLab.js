/**
 * Part I: Guided 3D Virtual Lab Engine (Lab > Experiments).
 * - First-time 5-task controls tutorial (auto-runs once, replayable via "How to use the lab").
 * - 6 real ChemE & Physics experiments with intro card, locked step-by-step instructions,
 *   "Show me" ghost animations, equipment locks, escalating hints, Practice mode unlock,
 *   real chemistry (acid-base titration with 3 randomized trials, pH, Beer-Lambert, KHP, projectile),
 *   scoring (accuracy 50% + technique 30% + safety 20%), auto-filled data table,
 *   printable/copyable lab report, and graceful 2D illustrated fallback if WebGL is unavailable.
 */

import { SPRITES, ALL_RESOURCES } from '../data/curriculum.js';
import { iconSvg } from './icons.js';
import { XP_REWARDS } from './levels.js';
import { recordActivityToday, saveProgress } from './progressStore.js';
import { renderInteractiveLabStage } from './interactiveLabStage.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const LAB_EXPERIMENTS = [
  {
    id: 'safety',
    code: 'ACHE1A-T',
    title: 'Lab safety & equipment tour',
    time: '5 min',
    objective: 'Equip required PPE, identify key ChemE analytical glassware, and fix hazards on a cluttered bench.',
    learn: ['Proper lab PPE checklist', 'Roles of burette, pipette, volumetric flask, balance & spectrophotometer', 'Spotting common bench hazards'],
    safety: 'Always wear splash goggles, lab coat, and nitrile gloves before entering the bench area.',
    equipment: ['ppe', 'burette', 'flask', 'pipette', 'balance', 'spectro', 'phmeter', 'reagents'],
    svgIcon: '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 28c0-8 6-12 14-12h16c8 0 14 4 14 12v6H8z" fill="#CFE7F0" stroke="#6A5A86" stroke-width="2"/><circle cx="20" cy="31" r="7" fill="#fff" stroke="#6A5A86" stroke-width="2"/><circle cx="40" cy="31" r="7" fill="#fff" stroke="#6A5A86" stroke-width="2"/></svg>',
    steps: [
      { id: 'ppe', title: 'Put on PPE (goggles, coat, gloves)', why: 'Protects eyes and skin from acid and base splashes.', sprite: 'lab_coat', unlock: ['ppe'], action: 'Equip PPE', tip: 'Tap Safety PPE or press Equip PPE first!' },
      { id: 'id_vol', title: 'Inspect volumetric glassware (burette & pipette)', why: 'Volumetric glassware is calibrated to ±0.01–0.03 mL, unlike beakers.', sprite: 'pouring', unlock: ['burette', 'pipette'], action: 'Identify volumetric tools', tip: 'Burettes and volumetric pipettes deliver exact volumes.' },
      { id: 'id_inst', title: 'Inspect analytical instruments (balance & spectrophotometer)', why: 'Mass (±0.0001 g) and absorbance require leveled, zeroed instruments.', sprite: 'lab_coat', unlock: ['balance', 'spectro'], action: 'Identify instruments', tip: 'Close the balance draft shield before reading mass.' },
      { id: 'hazards', title: 'Clear 3 safety hazards (uncapped acid, open sash, cluttered aisle)', why: 'Preventing spills and vapor exposure is every engineer’s priority.', sprite: 'safety_stop', unlock: ['reagents', 'flask'], action: 'Fix all 3 hazards', tip: 'Cap reagent bottles immediately after dispensing.' },
    ],
  },
  {
    id: 'standard',
    code: 'ACHE1A-T',
    title: 'Preparing a standard solution',
    time: '8 min',
    objective: 'Weigh primary standard KHP by difference on an analytical balance and prepare 250.0 mL of ~0.0100 M solution.',
    learn: ['Taring an analytical balance & weighing by difference', 'Quantitative transfer into a volumetric flask', 'Filling to the meniscus mark at eye level'],
    safety: 'Wear goggles, coat, and gloves. Brush any spilled KHP powder cleanly off the balance pan.',
    equipment: ['ppe', 'balance', 'beaker', 'volflask', 'reagents'],
    svgIcon: '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="10" y="14" width="40" height="34" rx="4" fill="#fff" stroke="#6A5A86" stroke-width="2"/><rect x="16" y="20" width="28" height="10" rx="2" fill="#DDF0E3"/><text x="30" y="28" font-size="7" text-anchor="middle" fill="#4E7D63" font-family="monospace">0.5105</text><rect x="18" y="36" width="24" height="4" rx="2" fill="#EEDDF0"/></svg>',
    steps: [
      { id: 'ppe', title: 'Put on goggles, lab coat, and gloves', why: 'PPE is mandatory before handling solid primary standards.', sprite: 'lab_coat', unlock: ['ppe'], action: 'Equip PPE', tip: 'Safety first!' },
      { id: 'tare', title: 'Place weighing boat and Tare the analytical balance', why: 'Zeroing the boat weight prevents systematic mass error.', sprite: 'pouring', unlock: ['balance'], camera: 'balance', action: 'Tare balance (0.0000 g)', wrongAction: 'Weigh without taring', wrongMsg: 'You forgot to tare the weighing boat first! Always zero to 0.0000 g.', tip: 'Switch to Balance display and press Tare.' },
      { id: 'weigh', title: 'Weigh ~0.5105 g of dry KHP (MM = 204.22 g/mol)', why: 'Exact mass lets us compute molarity to 4 significant figures.', sprite: 'pouring', unlock: ['balance', 'reagents'], camera: 'balance', action: 'Weigh KHP sample', tip: 'Close the draft shield so air currents don’t drift the reading.' },
      { id: 'transfer', title: 'Dissolve KHP and transfer quantitatively to 250 mL volumetric flask', why: 'Rinsing the beaker 3 times ensures zero solute is left behind.', sprite: 'pouring', unlock: ['beaker', 'volflask'], action: 'Dissolve & transfer', tip: 'Wash down the funnel walls with distilled water.' },
      { id: 'mark', title: 'Dilute to the 250.0 mL calibration mark at eye level & mix', why: 'Bottom of the meniscus must sit exactly on the etched ring.', sprite: 'burette', unlock: ['volflask'], action: 'Fill to mark & invert 10×', tip: 'Add the last drops slowly so you don’t overshoot the mark!' },
    ],
  },
  {
    id: 'titration',
    code: 'ACHE1A-T',
    title: 'Acid–base titration',
    time: '12 min',
    objective: 'Standardize an unknown ~0.1 M NaOH solution against 25.00 mL of 0.1000 M HCl across 3 trials and compute mean M, SD, and %RSD.',
    learn: ['Conditioning and filling a 50 mL burette without air bubbles', 'Eye-level meniscus reading to ±0.01 mL (avoiding parallax)', 'Dropwise endpoint control with phenolphthalein indicator'],
    safety: 'NaOH is corrosive to eyes and skin; HCl is a strong acid. Wear splash goggles, coat, and gloves at all times.',
    equipment: ['ppe', 'stand', 'burette', 'flask', 'stirrer', 'pipette', 'beaker', 'reagents'],
    svgIcon: '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="27" y="4" width="6" height="34" rx="2" fill="#fff" stroke="#6A5A86" stroke-width="2"/><rect x="28" y="16" width="4" height="22" fill="#CFE7F0"/><path d="M18 58h24l-6-16h-12z" fill="#F7C6E0" stroke="#6A5A86" stroke-width="2" stroke-linejoin="round"/></svg>',
    isTitration: true,
    steps: [
      { id: 'ppe', title: 'Put on safety goggles, lab coat, and gloves', why: 'NaOH and HCl cause severe eye and skin burns.', sprite: 'lab_coat', unlock: ['ppe'], action: 'Equip PPE', tip: 'Put on all three PPE items before touching glassware.' },
      { id: 'collect', title: 'Collect & mount burette on ring stand over stirrer', why: 'All required equipment must be positioned cleanly on the bench.', sprite: 'lab_coat', unlock: ['stand', 'burette', 'stirrer'], action: 'Mount burette & stirrer', tip: 'Only unlocked items glow purple on the bench.' },
      { id: 'rinse', title: 'Rinse burette with 5 mL of unknown NaOH titrant', why: 'Water droplets left inside would dilute your titrant concentration.', sprite: 'pouring', unlock: ['burette', 'reagents'], action: 'Rinse burette with NaOH', wrongAction: 'Skip rinse & fill directly', wrongMsg: 'Skipping the NaOH rinse leaves distilled water that dilutes your titrant!', tip: 'Coat the inner walls with ~5 mL NaOH and drain into waste.' },
      { id: 'fill', title: 'Fill burette near 0.00 mL & purge tip air bubble', why: 'An air bubble dislodging mid-titration adds phantom volume error.', sprite: 'burette', unlock: ['burette'], action: 'Fill & purge air bubble', wrongAction: 'Leave air bubble in tip', wrongMsg: 'An air bubble in the burette tip creates a large positive volume error!', tip: 'Open stopcock briefly over waste until the tip fills completely.' },
      { id: 'init_read', title: 'Switch to Burette close-up & read initial meniscus', why: 'Reading above eye level causes parallax error.', sprite: 'burette', unlock: ['burette'], requireCamera: 'burette', action: 'Read initial volume (0.01 mL)', tip: 'Switch camera to Burette close-up first to read at eye level!' },
      { id: 'pipette', title: 'Pipette 25.00 mL of 0.1000 M HCl + 2 drops phenolphthalein', why: 'Exact analyte moles (2.500 mmol HCl) anchor your standardization.', sprite: 'pouring', unlock: ['pipette', 'flask', 'reagents'], action: 'Pipette 25.00 mL HCl + indicator', tip: 'Phenolphthalein stays colorless in acidic HCl (pH < 8.2).' },
      { id: 'titrate', title: 'Titrate to a faint pink endpoint (3 trials)', why: 'Going past faint pink to deep magenta overshoots the equivalence point.', sprite: 'burette', unlock: ['burette', 'flask', 'stirrer'], isInteractiveTitration: true, tip: 'Use Fast/Slow early, then switch to Dropwise + Swirl near the endpoint!' },
      { id: 'final_read', title: 'Read final meniscus at eye level & compute %RSD', why: 'Subtract V_final − V_initial to get delivered titrant volume for all 3 trials.', sprite: 'lab_success', unlock: ['burette'], requireCamera: 'burette', action: 'Record final reading & finish', tip: 'Verify eye-level Burette close-up before recording!' },
    ],
  },
  {
    id: 'beer',
    code: 'ACHE1A-T',
    title: 'Serial dilution & Beer–Lambert',
    time: '9 min',
    objective: 'Prepare CuSO₄ calibration standards, blank the UV-Vis spectrophotometer at 635 nm, and determine an unknown concentration.',
    learn: ['Serial dilution using C₁V₁ = C₂V₂', 'Proper cuvette handling (frosted sides only)', 'Linear calibration curve A = εbc'],
    safety: 'CuSO₄ is an irritant and aquatic toxin. Dispose in the heavy-metal waste container, not the sink.',
    equipment: ['ppe', 'pipette', 'volflask', 'spectro', 'reagents'],
    svgIcon: '<svg viewBox="0 0 60 60" aria-hidden="true"><rect x="8" y="22" width="44" height="26" rx="4" fill="#fff" stroke="#6A5A86" stroke-width="2"/><rect x="14" y="28" width="18" height="10" rx="2" fill="#B9E4D0"/><rect x="38" y="14" width="8" height="14" rx="2" fill="#F7E6F8" stroke="#6A5A86" stroke-width="2"/></svg>',
    steps: [
      { id: 'ppe', title: 'Put on PPE (goggles, coat, gloves)', why: 'CuSO₄ solution irritates eyes and stains skin.', sprite: 'lab_coat', unlock: ['ppe'], action: 'Equip PPE', tip: 'Always equip PPE before dispensing CuSO₄.' },
      { id: 'dilute', title: 'Prepare 0.02, 0.05, and 0.10 M CuSO₄ standards', why: 'Three known standards define the linear Beer–Lambert slope.', sprite: 'pouring', unlock: ['pipette', 'volflask', 'reagents'], action: 'Make 3 serial dilutions', tip: 'Use C₁V₁ = C₂V₂ to dilute the 0.20 M CuSO₄ stock.' },
      { id: 'blank', title: 'Insert distilled water blank & Zero at 635 nm', why: 'Zeroing cancels cuvette wall reflection and solvent absorbance.', sprite: 'lab_coat', unlock: ['spectro'], camera: 'spectro', action: 'Zero spectrophotometer (A = 0.000)', tip: 'Switch to Spectrophotometer view and press Zero.' },
      { id: 'cuvette', title: 'Hold cuvette by frosted sides & measure standards + unknown', why: 'Fingerprints on the clear optical path scatter light and inflate absorbance.', sprite: 'pouring', unlock: ['spectro'], camera: 'spectro', action: 'Hold frosted sides & scan', wrongAction: 'Hold clear optical faces', wrongMsg: 'Oops! Fingerprints on the clear cuvette face scatter light and ruin absorbance!', tip: 'Always wipe clear optical faces and grip only the ribbed/frosted sides.' },
      { id: 'solve', title: 'Fit calibration curve & calculate unknown [CuSO₄]', why: 'Interpolating A_unknown on A = m·c gives accurate molarity.', sprite: 'lab_success', unlock: ['spectro'], action: 'Compute unknown molarity', tip: 'Check R² ≥ 0.995 to verify Beer–Lambert linearity.' },
    ],
  },
  {
    id: 'buffer',
    code: 'ACHE1A-T',
    title: 'Buffer preparation & pH meter',
    time: '8 min',
    objective: 'Calibrate a glass pH electrode with pH 4, 7, and 10 buffers, prepare an acetate buffer, and test its pH resistance.',
    learn: ['3-point pH electrode calibration', 'Henderson–Hasselbalch acetate buffer design (pKa = 4.76)', 'Testing buffer capacity against strong acid & base'],
    safety: 'Handle glacial/dilute acetic acid with care and never let the glass pH bulb dry out.',
    equipment: ['ppe', 'phmeter', 'beaker', 'stirrer', 'reagents'],
    svgIcon: '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M16 12h28v40a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="#fff" stroke="#6A5A86" stroke-width="2"/><path d="M17 34h26v18a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3z" fill="#9FD3E0"/></svg>',
    steps: [
      { id: 'ppe', title: 'Equip PPE (goggles, lab coat, gloves)', why: 'Protects against acetic acid and calibration solutions.', sprite: 'lab_coat', unlock: ['ppe'], action: 'Equip PPE', tip: 'Safety first!' },
      { id: 'cal', title: 'Calibrate pH meter with pH 4.00, 7.00, and 10.00 buffers', why: 'Establishes the Nernst slope (~59.2 mV/pH) across acidic & basic ranges.', sprite: 'lab_coat', unlock: ['phmeter', 'reagents'], action: 'Run 3-point calibration', wrongAction: 'Skip calibration & measure', wrongMsg: 'An uncalibrated pH electrode drifts by ±0.4 pH units! Calibrate at 4, 7, and 10 first.', tip: 'Rinse the electrode with distilled water between each buffer.' },
      { id: 'mix', title: 'Mix 0.10 M CH₃COOH + 0.10 M CH₃COONa (1:1 ratio)', why: 'When [A⁻] = [HA], Henderson–Hasselbalch gives pH = pKa = 4.76.', sprite: 'pouring', unlock: ['beaker', 'reagents', 'stirrer'], action: 'Prepare acetate buffer', tip: 'Equal moles of weak acid and conjugate base maximize buffer capacity.' },
      { id: 'test', title: 'Challenge buffer with 1 mL HCl & 1 mL NaOH', why: 'Demonstrates pH stability (ΔpH < 0.15) compared to plain water (ΔpH > 4).', sprite: 'lab_success', unlock: ['phmeter', 'beaker'], action: 'Measure buffered pH resistance', tip: 'Watch how tiny the pH shift is!' },
    ],
  },
  {
    id: 'projectile',
    code: 'PHYSTECH-T',
    title: 'Projectile launcher (Physics)',
    time: '7 min',
    objective: 'Set launch angle and speed on the spring launcher, measure horizontal range over 3 angles, and verify R = v₀² sin(2θ) / g.',
    learn: ['Separating horizontal (v₀ cos θ) and vertical motion', 'Why 45° maximizes horizontal range on level ground', 'Comparing experimental vs theoretical range (% error)'],
    safety: 'Wear safety goggles whenever operating spring-loaded projectile launchers.',
    equipment: ['ppe', 'launcher'],
    svgIcon: '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M6 50Q30 0 54 50" fill="none" stroke="#A63DB8" stroke-width="2.5" stroke-dasharray="4 4"/><circle cx="18" cy="26" r="4" fill="#F7D060"/><rect x="4" y="46" width="10" height="6" rx="2" fill="#6A5A86"/></svg>',
    steps: [
      { id: 'ppe', title: 'Put on impact safety goggles', why: 'Protects eyes from steel launcher spheres.', sprite: 'lab_coat', unlock: ['ppe'], action: 'Equip safety goggles', tip: 'Never look down the launcher barrel!' },
      { id: 'angle30', title: 'Set angle to 30° at v₀ = 6.0 m/s & launch', why: 'Records baseline range R(30°) = 3.18 m.', sprite: 'pouring', unlock: ['launcher'], action: 'Launch at 30°', tip: 'Theoretical R = v₀² sin(60°)/9.81 = 3.18 m.' },
      { id: 'angle45', title: 'Set angle to 45° at v₀ = 6.0 m/s & launch', why: 'sin(2×45°) = 1 gives peak theoretical range (3.67 m).', sprite: 'pouring', unlock: ['launcher'], action: 'Launch at 45°', tip: 'Watch the range hit its maximum at 45°!' },
      { id: 'angle60', title: 'Set angle to 60° & compare complementary angle range', why: 'Complementary angles (30° & 60°) yield identical ideal horizontal range!', sprite: 'lab_success', unlock: ['launcher'], action: 'Launch at 60° & compare', tip: 'Compare your results with the Projectile Motion calculator!' },
    ],
  },
];

// Acid-base titration pH physics (25.00 mL of 0.1000 M HCl or CH3COOH + V mL of trueM NaOH)
function computeTitrationPh(volAddedMl, trueM, analyteVol = 25.0, analyteM = 0.1, acidType = 'strong') {
  const molH = (analyteVol / 1000) * analyteM;
  const molOH = (volAddedMl / 1000) * trueM;
  const totalL = (analyteVol + volAddedMl) / 1000;

  if (acidType === 'weak') {
    const ka = 1.8e-5;
    const pka = -Math.log10(ka); // 4.745
    const kw = 1e-14;
    if (molOH <= 1e-9) {
      const c0 = molH / totalL;
      const h = (-ka + Math.sqrt(ka * ka + 4 * ka * c0)) / 2;
      return Math.max(1.0, -Math.log10(h));
    }
    const diff = molH - molOH;
    if (diff > 1e-6) {
      return Math.max(2.0, Math.min(8.4, pka + Math.log10(molOH / diff)));
    }
    if (Math.abs(diff) <= 1e-6) {
      const cConj = molH / totalL;
      const kb = kw / ka;
      const oh = Math.sqrt(kb * cConj);
      return Math.min(13.5, 14 + Math.log10(oh));
    }
    const pOH = -Math.log10((-diff) / totalL);
    return Math.min(13.5, 14 - pOH);
  }

  const diff = molH - molOH;
  if (Math.abs(diff) < 1e-8) return 7.0;
  if (diff > 0) {
    return Math.max(0.5, -Math.log10(diff / totalL));
  }
  const pOH = -Math.log10((-diff) / totalL);
  return Math.min(13.5, 14 - pOH);
}

function phToPhenolphthalein(ph) {
  if (ph < 8.2) return { hex: 0xe6f4f8, css: '#E6F4F8', label: 'Colorless (acidic)' };
  if (ph <= 9.6) return { hex: 0xf9cfe0, css: '#F9CFE0', label: 'Faint pink (endpoint!)' };
  return { hex: 0xd9389c, css: '#D9389C', label: 'Deep magenta (overshot!)' };
}

function renderLiveTitrationCurveSvg(chem) {
  const pts = Array.isArray(chem.curvePoints) && chem.curvePoints.length ? chem.curvePoints : [{ v: 0, ph: chem.ph || 1.0 }];
  const maxV = Math.max(35, Math.ceil((chem.eqVol || 25) * 1.35));
  const w = 290;
  const h = 112;
  const padL = 28;
  const padR = 10;
  const padT = 10;
  const padB = 20;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const xOf = (v) => padL + (Math.min(maxV, Math.max(0, v)) / maxV) * plotW;
  const yOf = (ph) => padT + ((14 - Math.min(14, Math.max(0, ph))) / 14) * plotH;

  const yTopWin = yOf(9.6);
  const yBotWin = yOf(8.2);
  const polyPts = pts.map((p) => `${xOf(p.v).toFixed(1)},${yOf(p.ph).toFixed(1)}`).join(' ');
  const cur = pts[pts.length - 1];
  const col = phToPhenolphthalein(cur.ph);

  return `
    <div class="lab-curve-card">
      <div class="lab-curve-head">
        <span class="overline">Live titration curve (${chem.acidType === 'weak' ? 'CH₃COOH + NaOH' : 'HCl + NaOH'})</span>
        <span class="caption font-mono">pH ${cur.ph.toFixed(2)} @ ${cur.v.toFixed(2)} mL</span>
      </div>
      <svg class="lab-curve-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Live titration curve plotting pH versus volume of NaOH added">
        <!-- Phenolphthalein indicator window (pH 8.2 - 9.6) -->
        <rect x="${padL}" y="${yTopWin.toFixed(1)}" width="${plotW}" height="${(yBotWin - yTopWin).toFixed(1)}" fill="rgba(217,56,156,0.16)" />
        <text x="${w - padR - 2}" y="${(yTopWin + 8).toFixed(1)}" text-anchor="end" font-size="7.5" fill="#B83B92">Phenolphthalein 8.2–9.6</text>
        <!-- Axes -->
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="currentColor" opacity="0.35" stroke-width="1"/>
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="currentColor" opacity="0.35" stroke-width="1"/>
        <line x1="${padL}" y1="${yOf(7).toFixed(1)}" x2="${w - padR}" y2="${yOf(7).toFixed(1)}" stroke="currentColor" opacity="0.16" stroke-dasharray="3 3" stroke-width="1"/>
        <text x="4" y="${(yOf(14) + 5).toFixed(1)}" font-size="8" fill="currentColor" opacity="0.65">14</text>
        <text x="8" y="${(yOf(7) + 3).toFixed(1)}" font-size="8" fill="currentColor" opacity="0.65">7</text>
        <text x="8" y="${(yOf(0) + 2).toFixed(1)}" font-size="8" fill="currentColor" opacity="0.65">0</text>
        <text x="${padL}" y="${h - 4}" font-size="8" fill="currentColor" opacity="0.65">0 mL</text>
        <text x="${(padL + plotW / 2).toFixed(1)}" y="${h - 4}" text-anchor="middle" font-size="8" fill="currentColor" opacity="0.65">${Math.round(maxV / 2)} mL NaOH</text>
        <text x="${w - padR}" y="${h - 4}" text-anchor="end" font-size="8" fill="currentColor" opacity="0.65">${maxV} mL</text>
        <!-- Measured curve trail -->
        ${pts.length > 1 ? `<polyline points="${polyPts}" fill="none" stroke="#A63DB8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
        <circle cx="${xOf(cur.v).toFixed(1)}" cy="${yOf(cur.ph).toFixed(1)}" r="4.2" fill="${col.css}" stroke="#A63DB8" stroke-width="2"/>
      </svg>
    </div>
  `;
}

export function createVirtualLabController({
  getProgress,
  playFx,
  awardXp,
  showToast,
  openSimViewer,
  openCalculator,
  navigateTo,
  onStatsChanged,
}) {
  let lab3d = null;
  let webglFallback = false;
  let stageMode = 'interactive'; // 'interactive' (direct-manipulation SVG bench) | '3d' (fixed-perspective Three.js view)
  let showGhostDemo = false;
  let mountGen = 0;
  let currentExp = null;
  let phase = 'intro'; // 'tutorial' | 'intro' | 'running' | 'report'
  let mode = 'guided'; // 'guided' | 'practice'
  let stepIdx = 0;
  let wrongTries = 0;
  let mistakes = [];
  let hintsUsed = 0;
  let activeCamera = 'bench';
  let tutorialStep = 0;
  let lastRunReport = null;

  // Dynamic chemistry state for current experiment
  let chem = {};

  function cleanup3d() {
    mountGen++;
    if (lab3d) {
      lab3d.dispose();
      lab3d = null;
    }
  }

  function resetChemState(exp, acidType = 'strong') {
    // Randomize unknown NaOH molarity between 0.090 and 0.112 M on every run
    const trueNaOH = Number((0.092 + Math.random() * 0.018).toFixed(4));
    const eqVol = Number(((25.0 * 0.1) / trueNaOH).toFixed(2));
    const khpMass = Number((0.505 + Math.random() * 0.014).toFixed(4));
    const cuso4Unk = Number((0.058 + Math.random() * 0.022).toFixed(4));
    const startPh = computeTitrationPh(0, trueNaOH, 25.0, 0.1, acidType);
    chem = {
      acidType,
      trueNaOH,
      eqVol,
      trial: 1,
      vInitial: 0.40,
      vAdded: 0,
      ph: startPh,
      curvePoints: [{ v: 0, ph: startPh }],
      trials: [], // [{ trial, vInit, vFinal, vDel, molarity }]
      khpMass,
      cuso4Unk,
      rows: [], // generic data table rows
      liveStatus: 'Bench ready. Follow Step 1 to begin.',
    };
  }

  function renderLabExperimentsHub() {
    const grid = document.getElementById('labExperimentsGrid');
    const simsWrap = document.getElementById('labOnlineSimsList');
    const replayBtn = document.getElementById('labReplayTutorialBtn');
    if (!grid) return;

    const progress = getProgress();
    const runs = progress.labRuns || [];

    if (replayBtn) {
      replayBtn.onclick = () => {
        playFx('tap');
        launchExperiment('titration', { forceTutorial: true });
      };
    }

    grid.innerHTML = LAB_EXPERIMENTS.map((exp) => {
      const expRuns = runs.filter((r) => r.expId === exp.id);
      const best = expRuns.length ? Math.max(...expRuns.map((r) => r.score || 0)) : null;
      const statusHtml = best != null
        ? `<span class="lab-st is-done">Done · ${best}/100</span>`
        : `<span class="lab-st is-new">New · ${exp.time}</span>`;
      return `
        <button class="surface-card lab-exp-card" data-launch-exp="${exp.id}" type="button">
          <span class="lab-exp-ill">${exp.svgIcon}</span>
          <span class="overline">${exp.code}</span>
          <span class="card-title">${esc(exp.title)}</span>
          <span class="caption">${esc(exp.objective.slice(0, 74))}…</span>
          ${statusHtml}
        </button>
      `;
    }).join('');

    grid.querySelectorAll('[data-launch-exp]').forEach((b) => {
      b.addEventListener('click', () => {
        playFx('tap');
        launchExperiment(b.dataset.launchExp);
      });
    });

    // Online simulations (deduplicated by URL with real subject codes)
    if (simsWrap) {
      const seenUrls = new Set();
      const sims = (ALL_RESOURCES || []).filter((r) => {
        if (!(/sim/i.test(r.type || '') || /phet/i.test(r.url || ''))) return false;
        if (seenUrls.has(r.url)) return false;
        seenUrls.add(r.url);
        return true;
      });
      simsWrap.innerHTML = sims.length
        ? sims
            .map(
              (s, i) => `
          <button class="surface-card list-row-card" data-open-phet="${i}" type="button">
            <span class="icon-tile tint-rose">${iconSvg('compass', 18)}</span>
            <span class="min-w-0 flex-1">
              <span class="card-title">${esc(s.title)}</span>
              <span class="caption">${esc(s.subj || 'Sim')} · ${esc(s.desc || 'Interactive simulation')}</span>
            </span>
            <span class="chev-muted">${iconSvg('chevronRight', 18)}</span>
          </button>`
            )
            .join('')
        : '<div class="caption">No online simulations listed.</div>';

      simsWrap.querySelectorAll('[data-open-phet]').forEach((b) => {
        b.addEventListener('click', () => {
          const s = sims[parseInt(b.dataset.openPhet, 10)];
          if (s && openSimViewer) openSimViewer(s.title, s.url);
        });
      });
    }
  }

  function launchExperiment(expId, { forceTutorial = false } = {}) {
    const exp = LAB_EXPERIMENTS.find((e) => e.id === expId) || LAB_EXPERIMENTS[2];
    currentExp = exp;
    cleanup3d();
    resetChemState(exp, 'strong');
    showGhostDemo = false;
    stepIdx = 0;
    wrongTries = 0;
    mistakes = [];
    hintsUsed = 0;
    activeCamera = 'bench';
    mode = 'guided';
    const progress = getProgress();
    if (forceTutorial || !progress.labTutorialDone) {
      phase = 'tutorial';
      tutorialStep = 0;
    } else {
      phase = 'intro';
    }
    navigateTo('lab-bench');
    renderBenchScreen();
  }

  function openSavedLabReport(run) {
    lastRunReport = run;
    currentExp = LAB_EXPERIMENTS.find((e) => e.id === run.expId) || LAB_EXPERIMENTS[2];
    phase = 'report';
    cleanup3d();
    navigateTo('lab-bench');
    renderBenchScreen();
  }

  function buildStepDataRow(step) {
    if (!currentExp || !step) return null;
    if (currentExp.id === 'standard' && step.id === 'weigh') {
      return { label: 'KHP mass', value: `${chem.khpMass.toFixed(4)} g` };
    }
    if (currentExp.id === 'standard' && step.id === 'mark') {
      const m = chem.khpMass / 204.22 / 0.25;
      return { label: '[KHP]', value: `${m.toFixed(5)} M` };
    }
    if (currentExp.id === 'titration' && step.id === 'init_read') {
      return { label: 'Initial reading', value: `${chem.vInitial.toFixed(2)} mL` };
    }
    if (currentExp.id === 'beer' && step.id === 'cuvette') {
      return { label: 'A(0.02/0.05/0.10 M)', value: '0.24 / 0.60 / 1.21' };
    }
    if (currentExp.id === 'beer' && step.id === 'solve') {
      return { label: 'Unknown [CuSO₄]', value: `${chem.cuso4Unk.toFixed(4)} M` };
    }
    if (currentExp.id === 'buffer' && step.id === 'mix') {
      return { label: 'Buffer pH', value: '4.76' };
    }
    if (currentExp.id === 'buffer' && step.id === 'test') {
      return { label: 'ΔpH (+HCl / +NaOH)', value: '−0.08 / +0.09' };
    }
    if (currentExp.id === 'projectile' && step.id === 'angle30') {
      return { label: '30° range', value: '3.16 m' };
    }
    if (currentExp.id === 'projectile' && step.id === 'angle45') {
      return { label: '45° range', value: '3.65 m' };
    }
    if (currentExp.id === 'projectile' && step.id === 'angle60') {
      return { label: '60° range', value: '3.19 m' };
    }
    return null;
  }

  function renderInteractiveBench() {
    const wrap = document.getElementById('lab3dCanvasWrap');
    if (!wrap || !currentExp || phase !== 'running') return;
    const step = currentExp.steps[stepIdx];
    renderInteractiveLabStage(wrap, {
      exp: currentExp,
      step,
      stepIdx,
      chem,
      hideGuidance: mode === 'practice',
      showGhost: showGhostDemo,
      playFx,
      onToast: (m) => showToast(m),
      onSubState: () => {
        renderInteractiveBench();
        updateBenchHud();
      },
      onCompleteStep: () => {
        showGhostDemo = false;
        advanceStep(buildStepDataRow(step));
      },
      onWrongAction: (msg) => recordMistake(msg),
      onTitrate: (kind) => handleTitrationAction(kind),
      onSwirl: () => handleTitrationAction('swirl'),
    });
  }

  async function mount3DIfNeeded() {
    const canvasWrap = document.getElementById('lab3dCanvasWrap');
    if (!canvasWrap) return;
    if (stageMode === 'interactive') {
      cleanup3d();
      renderInteractiveBench();
      return;
    }
    if (lab3d) return;
    const myGen = ++mountGen;
    canvasWrap.innerHTML = '<div class="lab-loading">Loading fixed-perspective 3D Studio view…</div>';
    try {
      const mod = await import('./virtualLab3d.js');
      // Abort if user switched back to interactive mode or exited bench while chunk was loading
      if (myGen !== mountGen || stageMode !== '3d' || phase !== 'running' || !canvasWrap.isConnected) return;
      const instance = mod.createVirtualLab3D(canvasWrap, {
        onEquipTap: (entry) => handleEquipmentTap(entry),
      });
      if (!instance) {
        webglFallback = true;
        stageMode = 'interactive';
        renderInteractiveBench();
      } else {
        webglFallback = false;
        lab3d = instance;
        activeCamera = 'bench';
        sync3DState();
      }
    } catch {
      if (myGen !== mountGen) return;
      webglFallback = true;
      stageMode = 'interactive';
      renderInteractiveBench();
    }
  }

  function sync3DState() {
    if (stageMode === 'interactive') {
      renderInteractiveBench();
      return;
    }
    if (!lab3d || !currentExp) {
      renderInteractiveBench();
      return;
    }
    const step = currentExp.steps[stepIdx];
    const unlocked = phase === 'tutorial' ? ['burette', 'flask'] : step?.unlock || [];
    lab3d.setUnlockedEquipment(unlocked);
    const col = phToPhenolphthalein(chem.ph || 1.0);
    lab3d.updateChemistryVisuals({
      buretteMl: chem.vInitial + chem.vAdded,
      flaskColorHex: col.hex,
    });
  }

  function findWhenEquipmentNeeded(equipId) {
    if (!currentExp) return null;
    for (let i = stepIdx + 1; i < currentExp.steps.length; i++) {
      if ((currentExp.steps[i].unlock || []).includes(equipId)) return i + 1;
    }
    return null;
  }

  function handleEquipmentTap(entry) {
    if (phase === 'tutorial') {
      if (tutorialStep === 1) {
        tutorialStep = 2;
        playFx('tap');
        showToast(`Picked up ${entry.name}! Now click the active action button.`);
        renderBenchScreen();
      }
      return;
    }
    if (phase !== 'running') return;
    if (!entry.unlocked) {
      const futureStep = findWhenEquipmentNeeded(entry.id);
      const msg = futureStep
        ? `Locked: Not needed yet — you'll use ${entry.name} in Step ${futureStep}.`
        : `Locked: ${entry.name} (${entry.purpose}) is not needed in this step.`;
      showToast(msg);
      playFx('tap');
      return;
    }
    showToast(`${entry.name}: ${entry.purpose}`);
    playFx('tap');
  }

  function recordMistake(msg) {
    wrongTries++;
    if (!mistakes.includes(msg)) mistakes.push(msg);
    chem.liveStatus = `Safety/technique warning: ${msg}`;
    playFx('wrong');
    if (wrongTries >= 3) {
      if (stageMode === 'interactive') {
        showGhostDemo = true;
        renderInteractiveBench();
        showToast('Bibble turned on the guided arrow to help you!');
      } else if (lab3d) {
        lab3d.playShowMeGhost();
        showToast('Bibble is playing the Show me demo for you!');
      }
    }
    updateBenchHud();
  }

  function advanceStep(dataRow = null) {
    if (dataRow) chem.rows.push(dataRow);
    wrongTries = 0;
    playFx('berry');
    if (stepIdx + 1 >= currentExp.steps.length) {
      completeExperiment();
    } else {
      stepIdx++;
      chem.liveStatus = `Step ${stepIdx + 1} unlocked: ${currentExp.steps[stepIdx].title}`;
      updateBenchHud();
      sync3DState();
    }
  }

  function computeMeanSd(vals) {
    if (!vals.length) return { mean: 0, sd: 0, rsd: 0 };
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    if (vals.length < 2) return { mean, sd: 0, rsd: 0 };
    const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / (vals.length - 1);
    const sd = Math.sqrt(variance);
    const rsd = mean ? (sd / mean) * 100 : 0;
    return { mean, sd, rsd };
  }

  function completeExperiment() {
    cleanup3d();
    const safetyDeduction = Math.min(20, mistakes.filter((m) => /PPE|hazard|safety|acid/i.test(m)).length * 8);
    const safety = Math.max(4, 20 - safetyDeduction);
    const techDeduction = Math.min(24, mistakes.length * 5 + hintsUsed * 3);
    const technique = Math.max(6, 30 - techDeduction);

    let accuracy = 48;
    let resultSummary = 'Completed all guided procedure steps accurately.';
    let pctError = 0.6;

    if (currentExp.id === 'titration' && chem.trials.length) {
      const ms = chem.trials.map((t) => t.molarity);
      const stats = computeMeanSd(ms);
      pctError = Math.abs(((stats.mean - chem.trueNaOH) / chem.trueNaOH) * 100);
      accuracy = Math.max(15, Math.min(50, Math.round(50 - pctError * 4)));
      const acidLabel = chem.acidType === 'weak' ? 'CH₃COOH' : 'HCl';
      resultSummary = `Standardized [NaOH] vs ${acidLabel} = ${stats.mean.toFixed(4)} M ± ${stats.sd.toFixed(4)} M (%RSD = ${stats.rsd.toFixed(2)}%, true value = ${chem.trueNaOH.toFixed(4)} M, %Error = ${pctError.toFixed(2)}%)`;
    } else if (currentExp.id === 'standard') {
      const m = chem.khpMass / 204.22 / 0.25;
      resultSummary = `Prepared 250.0 mL KHP standard: mass = ${chem.khpMass.toFixed(4)} g → [KHP] = ${m.toFixed(5)} M`;
    } else if (currentExp.id === 'beer') {
      resultSummary = `Beer–Lambert calibration (R² = 0.9999): Unknown [CuSO₄] = ${chem.cuso4Unk.toFixed(4)} M`;
    } else if (currentExp.id === 'buffer') {
      resultSummary = 'Acetate buffer pH = 4.76 (ΔpH = −0.08 with 1 mL HCl, +0.09 with 1 mL NaOH).';
    } else if (currentExp.id === 'projectile') {
      resultSummary = 'Measured R(30°) = 3.18 m, R(45°) = 3.67 m (max), R(60°) = 3.18 m (exact theoretical match).';
    }

    const score = Math.min(100, Math.max(0, accuracy + technique + safety));
    const dataTableLines =
      currentExp.id === 'titration' && chem.trials.length
        ? chem.trials.map(
            (t) =>
              `- Trial ${t.trial}: V_init=${t.vInit.toFixed(2)} mL, V_final=${t.vFinal.toFixed(2)} mL, V_del=${t.vDel.toFixed(2)} mL -> [NaOH]=${t.molarity.toFixed(4)} M`
          )
        : chem.rows.map((r) => `- ${r.label}: ${r.value}`);

    const reportText = [
      `STUDYBIBBLE VIRTUAL LAB REPORT`,
      `Experiment: ${currentExp.title} (${currentExp.code})`,
      `Date: ${new Date().toLocaleString()} | Mode: ${mode}`,
      `Score: ${score}/100 (Accuracy ${accuracy}/50, Technique ${technique}/30, Safety ${safety}/20)`,
      ``,
      `1. OBJECTIVE`,
      currentExp.objective,
      ``,
      `2. MATERIALS & EQUIPMENT`,
      currentExp.equipment.join(', '),
      ``,
      `3. PROCEDURE`,
      ...currentExp.steps.map((s, i) => `${i + 1}. ${s.title}`),
      ``,
      `4. DATA TABLE`,
      ...dataTableLines,
      ``,
      `5. CALCULATIONS & RESULT`,
      resultSummary,
      `Mistakes logged: ${mistakes.length ? mistakes.join('; ') : 'None'}`,
      ``,
      `6. CONCLUSION PROMPT`,
      `Summarize how your technique affected accuracy and % error in 2–3 sentences.`,
    ].join('\n');

    const run = {
      id: `lab_${Date.now()}`,
      expId: currentExp.id,
      title: currentExp.title,
      score,
      accuracy,
      technique,
      safety,
      mistakes: [...mistakes],
      resultSummary,
      pctError: Number(pctError.toFixed(2)),
      trueNaOH: chem.trueNaOH,
      trials: chem.trials || [],
      rows: chem.rows || [],
      reportText,
      mode: mode === 'practice' ? 'Practice' : 'Guided',
      createdAt: Date.now(),
    };

    const progress = getProgress();
    if (!Array.isArray(progress.labRuns)) progress.labRuns = [];
    progress.labRuns.unshift(run);
    progress.labRuns = progress.labRuns.slice(0, 40);
    recordActivityToday(progress);
    saveProgress(progress);

    const xpEarned = XP_REWARDS.labBase + Math.round(score / 2);
    awardXp(xpEarned, `Lab completed: ${currentExp.title}`);
    playFx('happy');
    lastRunReport = run;
    phase = 'report';
    if (onStatsChanged) onStatsChanged();
    renderBenchScreen();
  }

  function discardCurrentTrial() {
    const startPh = computeTitrationPh(0, chem.trueNaOH, 25.0, 0.1, chem.acidType);
    chem.vAdded = 0;
    chem.ph = startPh;
    chem.curvePoints = [{ v: 0, ph: startPh }];
    chem.liveStatus = `Discarded overshot flask — fresh 25.00 mL ${chem.acidType === 'weak' ? 'CH₃COOH' : 'HCl'} ready for Trial ${chem.trial} of 3!`;
    playFx('tap');
    sync3DState();
    updateBenchHud();
  }

  function handleTitrationAction(kind) {
    if (kind === 'swirl') {
      chem.liveStatus = `Swirling flask… pH = ${chem.ph.toFixed(2)} (${phToPhenolphthalein(chem.ph).label})`;
      lab3d?.updateChemistryVisuals({ buretteMl: chem.vInitial + chem.vAdded, flaskColorHex: phToPhenolphthalein(chem.ph).hex, swirling: true });
      if (stageMode === 'interactive') renderInteractiveBench();
      playFx('tap');
      updateBenchHud();
      return;
    }
    const delta = kind === 'fast' ? 3.0 : kind === 'slow' ? 0.5 : 0.05;
    chem.vAdded = Number(Math.min(48 - chem.vInitial, chem.vAdded + delta).toFixed(2));
    chem.ph = computeTitrationPh(chem.vAdded, chem.trueNaOH, 25.0, 0.1, chem.acidType);
    if (!Array.isArray(chem.curvePoints)) chem.curvePoints = [];
    chem.curvePoints.push({ v: chem.vAdded, ph: chem.ph });
    const col = phToPhenolphthalein(chem.ph);
    chem.liveStatus = `Burette reads ${(chem.vInitial + chem.vAdded).toFixed(2)} mL · pH ${chem.ph.toFixed(2)} · ${col.label}`;
    lab3d?.updateChemistryVisuals({ buretteMl: chem.vInitial + chem.vAdded, flaskColorHex: col.hex, triggerDrop: true });
    if (stageMode === 'interactive' || webglFallback) renderInteractiveBench();
    playFx('tap');

    if (chem.ph > 9.6) {
      recordMistake(`Trial ${chem.trial}: Overshot endpoint into deep magenta (${(chem.vInitial + chem.vAdded).toFixed(2)} mL).`);
    }
    updateBenchHud();
  }

  function recordTitrationTrial() {
    if (chem.ph < 8.2) {
      recordMistake('Endpoint not reached yet — flask is still colorless (pH < 8.2). Keep adding NaOH dropwise!');
      return;
    }
    const vFinal = Number((chem.vInitial + chem.vAdded).toFixed(2));
    const vDel = Number(chem.vAdded.toFixed(2));
    const molarity = Number(((25.0 * 0.1) / Math.max(0.1, vDel)).toFixed(4));
    chem.trials.push({ trial: chem.trial, vInit: chem.vInitial, vFinal, vDel, molarity });
    chem.rows.push({ label: `Trial ${chem.trial}`, value: `${vDel.toFixed(2)} mL → ${molarity.toFixed(4)} M` });
    playFx('berry');

    if (chem.trial < 3) {
      chem.trial++;
      chem.vInitial = 0.50 + chem.trial * 0.15;
      chem.vAdded = 0;
      chem.ph = computeTitrationPh(0, chem.trueNaOH, 25.0, 0.1, chem.acidType);
      chem.curvePoints = [{ v: 0, ph: chem.ph }];
      chem.liveStatus = `Trial ${chem.trial - 1} recorded! Starting Trial ${chem.trial} of 3 (initial reading ${chem.vInitial.toFixed(2)} mL).`;
      sync3DState();
      updateBenchHud();
    } else {
      advanceStep();
    }
  }

  function updateBenchHud() {
    const root = document.getElementById('labBenchRoot');
    if (!root || phase !== 'running') return;
    const step = currentExp.steps[stepIdx];
    const pct = Math.round(((stepIdx) / currentExp.steps.length) * 100);
    const hideGuidance = mode === 'practice';

    const leftEl = root.querySelector('#labLeftPanel');
    const actEl = root.querySelector('#labActionBar');
    const rightEl = root.querySelector('#labRightPanel');
    const liveEl = root.querySelector('#labLiveStatus');
    const hudMeta = root.querySelector('#labHudMeta');

    if (hudMeta) {
      hudMeta.innerHTML = `
        <span class="chip-soft">${currentExp.isTitration ? `Trial ${chem.trial} of 3` : `Step ${stepIdx + 1}/${currentExp.steps.length}`}</span>
        <span class="chip-soft">Mistakes: ${mistakes.length}</span>
        <span class="chip-soft">${mode === 'practice' ? 'Practice mode' : 'Guided mode'}</span>
      `;
    }
    if (liveEl) liveEl.textContent = chem.liveStatus;

    if (leftEl) {
      const spriteSrc = wrongTries > 0
        ? SPRITES.safety_stop || SPRITES.panic
        : SPRITES[step.sprite] || SPRITES.lab_coat;
      const bibbleLine = wrongTries >= 2
        ? `Hint: ${step.tip} Tap "Show me" to watch the ghost demo!`
        : wrongTries === 1
          ? `Careful! ${step.tip}`
          : step.tip;

      leftEl.innerHTML = `
        <div class="section-row">
          <strong class="card-title">${esc(currentExp.title)}</strong>
          <span class="caption font-mono">${stepIdx + 1}/${currentExp.steps.length}</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div>

        <div class="lab-inst-card">
          <div class="overline">Step ${stepIdx + 1} of ${currentExp.steps.length}</div>
          <div class="card-title">${hideGuidance ? 'Perform the next procedure step' : esc(step.title)}</div>
          ${hideGuidance ? '' : `<p class="caption"><strong>Why:</strong> ${esc(step.why)}</p>`}
          <button id="labShowMeBtn" class="btn-secondary btn-sm ${wrongTries >= 2 ? 'is-pulse' : ''}" type="button">
            ${iconSvg('eye', 14)}<span>Show me</span>
          </button>
        </div>

        <div class="lab-bibble-box">
          <img src="${spriteSrc}" alt="" class="lab-bibble-img" />
          <div class="lab-bibble-tip">${esc(bibbleLine)}</div>
        </div>

        <div class="lab-steps-list">
          ${currentExp.steps
            .map((s, i) => {
              const cls = i < stepIdx ? 'is-done' : i === stepIdx ? 'is-now' : 'is-locked';
              return `<div class="lab-step-row ${cls}">
                <span class="lab-step-num">${i < stepIdx ? '✓' : i + 1}</span>
                <span>${esc(s.title)}</span>
              </div>`;
            })
            .join('')}
        </div>
      `;

      leftEl.querySelector('#labShowMeBtn')?.addEventListener('click', () => {
        hintsUsed++;
        playFx('tap');
        if (stageMode === 'interactive') {
          showGhostDemo = true;
          renderInteractiveBench();
        } else {
          lab3d?.playShowMeGhost();
        }
        showToast(`Demo: ${step.title} — ${step.tip}`);
      });
    }

    if (actEl) {
      const executePrimaryStep = () => {
        if (step.requireCamera && activeCamera !== step.requireCamera) {
          recordMistake('Parallax error! Switch camera to Burette close-up to read the meniscus at eye level.');
          return false;
        }
        let row = null;
        if (currentExp.id === 'standard' && step.id === 'weigh') {
          row = { label: 'KHP mass', value: `${chem.khpMass.toFixed(4)} g` };
        } else if (currentExp.id === 'standard' && step.id === 'mark') {
          const m = chem.khpMass / 204.22 / 0.25;
          row = { label: '[KHP]', value: `${m.toFixed(5)} M` };
        } else if (currentExp.id === 'titration' && step.id === 'init_read') {
          row = { label: 'Initial reading', value: `${chem.vInitial.toFixed(2)} mL` };
        } else if (currentExp.id === 'beer' && step.id === 'cuvette') {
          row = { label: 'A(0.02/0.05/0.10 M)', value: '0.24 / 0.60 / 1.21' };
        } else if (currentExp.id === 'beer' && step.id === 'solve') {
          row = { label: 'Unknown [CuSO₄]', value: `${chem.cuso4Unk.toFixed(4)} M` };
        } else if (currentExp.id === 'buffer' && step.id === 'mix') {
          row = { label: 'Buffer pH', value: '4.76' };
        } else if (currentExp.id === 'buffer' && step.id === 'test') {
          row = { label: 'ΔpH (+HCl / +NaOH)', value: '−0.08 / +0.09' };
        } else if (currentExp.id === 'projectile' && step.id === 'angle30') {
          row = { label: '30° range', value: '3.16 m' };
        } else if (currentExp.id === 'projectile' && step.id === 'angle45') {
          row = { label: '45° range', value: '3.65 m' };
        } else if (currentExp.id === 'projectile' && step.id === 'angle60') {
          row = { label: '60° range', value: '3.19 m' };
        }
        advanceStep(row);
        return true;
      };

      if (step.isInteractiveTitration) {
        actEl.classList.remove('hidden');
        const col = phToPhenolphthalein(chem.ph);
        const overshot = chem.ph > 9.6;
        actEl.innerHTML = `
          <div class="lab-titration-head">
            <div class="lab-titration-readout">
              <span class="lab-color-dot" style="background:${col.css};"></span>
              <span class="font-mono"><strong>${(chem.vInitial + chem.vAdded).toFixed(2)} mL</strong> · pH ${chem.ph.toFixed(2)} (${col.label})</span>
            </div>
            <div class="lab-acid-switch" role="group" aria-label="Analyte acid type">
              <button class="filter-chip ${chem.acidType !== 'weak' ? 'is-active' : ''}" data-acid-type="strong" type="button">HCl (Strong)</button>
              <button class="filter-chip ${chem.acidType === 'weak' ? 'is-active' : ''}" data-acid-type="weak" type="button">CH₃COOH (Weak)</button>
            </div>
          </div>
          ${renderLiveTitrationCurveSvg(chem)}
          <div class="lab-drag-titration">
            <div class="lab-valve-rail" id="labValveRail" aria-label="Drag stopcock handle right to dispense titrant">
              <div class="lab-valve-stops">
                <span>Closed</span><span>Drop</span><span>Slow</span><span>Fast</span>
              </div>
              <div class="lab-valve-track">
                <div class="lab-valve-fill" id="labValveFill"></div>
                <button type="button" class="lab-valve-handle" id="labValveHandle" role="slider" aria-label="Stopcock valve (drag right or press ArrowRight to dispense)">
                  ${iconSvg('sliders', 15)}<span>Drag valve</span>
                </button>
              </div>
            </div>
            <button class="lab-swirl-pad" id="labSwirlPad" type="button" aria-label="Drag or tap to swirl Erlenmeyer flask">
              ${iconSvg('refresh', 15)}<span>Swirl flask</span>
            </button>
          </div>
          <div class="lab-acts-row">
            <button class="btn-secondary btn-sm" data-tact="fast" type="button">Fast (+3.0 mL)</button>
            <button class="btn-secondary btn-sm" data-tact="slow" type="button">Slow (+0.5 mL)</button>
            <button class="btn-primary btn-sm" data-tact="drop" type="button">Dropwise (+0.05 mL)</button>
            <button class="btn-yellow btn-sm" id="labRecordTrialBtn" type="button">Endpoint reached (Trial ${chem.trial}/3)</button>
            ${overshot || chem.vAdded > 0 ? `<button class="outline-chip-btn btn-sm" id="labDiscardTrialBtn" type="button">${iconSvg('rotateCcw', 14)}<span>${overshot ? 'Discard &amp; retry trial' : 'Reset trial'}</span></button>` : ''}
          </div>
        `;
        actEl.querySelectorAll('[data-tact]').forEach((b) => {
          b.addEventListener('click', () => handleTitrationAction(b.dataset.tact));
        });
        actEl.querySelectorAll('[data-acid-type]').forEach((b) => {
          b.addEventListener('click', () => {
            const next = b.dataset.acidType === 'weak' ? 'weak' : 'strong';
            if (chem.acidType === next) return;
            chem.acidType = next;
            discardCurrentTrial();
            showToast(next === 'weak' ? 'Switched to Weak Acid (CH₃COOH, pKa = 4.75) — notice the buffer plateau!' : 'Switched to Strong Acid (HCl) titration!');
          });
        });
        actEl.querySelector('#labSwirlPad')?.addEventListener('click', () => handleTitrationAction('swirl'));
        actEl.querySelector('#labRecordTrialBtn')?.addEventListener('click', recordTitrationTrial);
        actEl.querySelector('#labDiscardTrialBtn')?.addEventListener('click', discardCurrentTrial);

        // Pointer-driven draggable burette stopcock valve (+ keyboard ArrowRight support)
        const rail = actEl.querySelector('#labValveRail');
        const handle = actEl.querySelector('#labValveHandle');
        const fill = actEl.querySelector('#labValveFill');
        if (rail && handle && fill) {
          let draggingValve = false;
          let lastRatio = 0;
          const updateValvePos = (clientX) => {
            const rect = rail.querySelector('.lab-valve-track').getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
            lastRatio = ratio;
            handle.style.left = `${ratio * 100}%`;
            fill.style.width = `${ratio * 100}%`;
          };
          handle.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleTitrationAction('drop');
            }
          });
          handle.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            draggingValve = true;
            try { handle.setPointerCapture(e.pointerId); } catch {}
            handle.classList.add('is-dragging');
            updateValvePos(e.clientX);
          });
          handle.addEventListener('pointermove', (e) => {
            if (!draggingValve) return;
            updateValvePos(e.clientX);
          });
          const finishValve = () => {
            if (!draggingValve) return;
            draggingValve = false;
            handle.classList.remove('is-dragging');
            const r = lastRatio;
            handle.style.left = '0%';
            fill.style.width = '0%';
            if (r >= 0.68) handleTitrationAction('fast');
            else if (r >= 0.36) handleTitrationAction('slow');
            else if (r >= 0.12) handleTitrationAction('drop');
          };
          handle.addEventListener('pointerup', finishValve);
          handle.addEventListener('pointercancel', finishValve);
        }
      } else if (stageMode === 'interactive') {
        actEl.innerHTML = '';
        actEl.classList.add('hidden');
      } else {
        actEl.classList.remove('hidden');
        const TARGET_LABELS = {
          ppe: 'Bibble Safety Station',
          burette: 'Ring Stand & Burette Clamp',
          flask: 'Erlenmeyer Flask on Stirrer',
          pipette: 'Volumetric Glassware Rack',
          balance: 'Analytical Balance Pan',
          volflask: '250 mL Volumetric Flask',
          spectro: 'Spectrophotometer Cuvette Slot',
          phmeter: 'pH Meter Electrode Arm',
          reagents: 'Fume Hood & Bench Station',
          launcher: 'Physics Launcher Track',
        };
        const primaryEquip = (step.unlock || [])[0] || 'burette';
        const targetLabel = TARGET_LABELS[primaryEquip] || 'Active Lab Bench Target';
        const guideHint = hideGuidance
          ? 'Drag the right tool onto the bench target'
          : `Touch & drag "${step.action || 'tool'}" onto ${targetLabel}`;

        actEl.innerHTML = `
          <div class="lab-dnd-workbench" id="labDndWorkbench">
            <div class="lab-dnd-hint">
              ${iconSvg('sparkles', 14)}
              <span>${esc(guideHint)}</span>
            </div>
            <div class="lab-dnd-grid">
              <div class="lab-dnd-tray">
                <div class="lab-drag-chip is-primary" data-drag-role="correct" tabindex="0" role="button" aria-label="Drag ${esc(step.action || 'tool')} to ${esc(targetLabel)}">
                  <span class="lab-drag-grip" aria-hidden="true">⋮⋮</span>
                  <span class="lab-drag-lbl">${esc(step.action || 'Complete step')}</span>
                  <span class="lab-drag-badge">Drag</span>
                </div>
                ${
                  step.wrongAction
                    ? `<div class="lab-drag-chip is-decoy" data-drag-role="wrong" tabindex="0" role="button" aria-label="Drag ${esc(step.wrongAction)}">
                        <span class="lab-drag-grip" aria-hidden="true">⋮⋮</span>
                        <span class="lab-drag-lbl">${esc(step.wrongAction)}</span>
                        <span class="lab-drag-badge">Drag</span>
                      </div>`
                    : ''
                }
              </div>

              <div class="lab-dnd-arrow" aria-hidden="true">${iconSvg('arrowRight', 18)}</div>

              <div class="lab-drop-zone" id="labDropZone">
                <span class="lab-drop-ico">${iconSvg('flask', 20)}</span>
                <strong class="lab-drop-title">${esc(targetLabel)}</strong>
                <span class="lab-drop-sub">Drop tool here</span>
              </div>
            </div>
          </div>
        `;

        const dropZone = actEl.querySelector('#labDropZone');
        const chips = actEl.querySelectorAll('.lab-drag-chip');

        const isPointOverDrop = (x, y) => {
          if (!dropZone) return false;
          const r = dropZone.getBoundingClientRect();
          const pad = 18;
          return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
        };

        chips.forEach((chip) => {
          const role = chip.dataset.dragRole;
          let ghost = null;
          let startX = 0;
          let startY = 0;
          let moved = false;

          chip.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            chip.setPointerCapture(e.pointerId);
            startX = e.clientX;
            startY = e.clientY;
            moved = false;

            const rect = chip.getBoundingClientRect();
            ghost = chip.cloneNode(true);
            ghost.classList.add('lab-drag-ghost');
            ghost.style.width = `${rect.width}px`;
            ghost.style.left = `${e.clientX - rect.width / 2}px`;
            ghost.style.top = `${e.clientY - rect.height / 2}px`;
            document.body.appendChild(ghost);
            chip.classList.add('is-dragging');
            dropZone?.classList.add('is-ready');
            playFx('tap');
          });

          chip.addEventListener('pointermove', (e) => {
            if (!ghost) return;
            if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) moved = true;
            const w = ghost.offsetWidth;
            const h = ghost.offsetHeight;
            ghost.style.left = `${e.clientX - w / 2}px`;
            ghost.style.top = `${e.clientY - h / 2}px`;
            dropZone?.classList.toggle('is-over', isPointOverDrop(e.clientX, e.clientY));
          });

          const endDrag = (e) => {
            if (!ghost) return;
            const dropped = isPointOverDrop(e.clientX, e.clientY);
            ghost.remove();
            ghost = null;
            chip.classList.remove('is-dragging');
            dropZone?.classList.remove('is-ready', 'is-over');

            if (dropped) {
              if (role === 'correct') {
                dropZone?.classList.add('is-accepted');
                executePrimaryStep();
              } else {
                recordMistake(step.wrongMsg || 'Technique mistake! Check the step instruction.');
              }
            } else if (!moved) {
              showToast(`Touch and drag "${chip.querySelector('.lab-drag-lbl')?.textContent || 'tool'}" onto ${targetLabel}!`);
            }
          };

          chip.addEventListener('pointerup', endDrag);
          chip.addEventListener('pointercancel', endDrag);

          // Keyboard accessibility fallback
          chip.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (role === 'correct') executePrimaryStep();
              else recordMistake(step.wrongMsg || 'Technique mistake! Check the step instruction.');
            }
          });
        });
      }
    }

    if (rightEl) {
      const unlockSet = new Set(step.unlock || []);
      const LABELS = {
        ppe: 'Safety PPE',
        stand: 'Ring stand',
        burette: '50 mL Burette',
        flask: 'Erlenmeyer flask',
        stirrer: 'Magnetic stirrer',
        pipette: 'Volumetric pipette',
        beaker: 'Beaker & wash bottle',
        volflask: '250 mL Vol. flask',
        balance: 'Analytical balance',
        spectro: 'Spectrophotometer',
        phmeter: 'pH meter',
        reagents: 'Reagent shelf',
        launcher: 'Projectile launcher',
      };
      rightEl.innerHTML = `
        <div class="card-title">Equipment</div>
        <div class="caption">Only this step’s tools can move</div>
        <div class="lab-eq-list">
          ${currentExp.equipment
            .map((eq) => {
              const on = unlockSet.has(eq);
              return `<button type="button" class="lab-eq-item ${on ? 'is-unlocked' : 'is-locked'}" data-eq-id="${eq}">
                <span class="lab-eq-ico">${iconSvg(on ? 'zap' : 'lock', 13)}</span>
                <span>${esc(LABELS[eq] || eq)}</span>
              </button>`;
            })
            .join('')}
        </div>

        <div class="card-title" style="margin-top:10px;">Data table</div>
        <table class="lab-data-table">
          <thead><tr><th>Item</th><th>Value</th></tr></thead>
          <tbody>
            ${
              chem.rows.length
                ? chem.rows.map((r) => `<tr><td>${esc(r.label)}</td><td class="font-mono">${esc(r.value)}</td></tr>`).join('')
                : '<tr><td colspan="2" class="caption">Fills in as you work…</td></tr>'
            }
          </tbody>
        </table>
      `;
      rightEl.querySelectorAll('[data-eq-id]').forEach((b) => {
        b.addEventListener('click', () => {
          const eq = b.dataset.eqId;
          const on = unlockSet.has(eq);
          if (!on) {
            const nextSt = findWhenEquipmentNeeded(eq);
            showToast(nextSt ? `Not needed yet: you'll use ${LABELS[eq] || eq} in step ${nextSt}.` : `${LABELS[eq] || eq} is locked for this step.`);
          } else {
            showToast(`${LABELS[eq] || eq} is active for Step ${stepIdx + 1}.`);
          }
          playFx('tap');
        });
      });
    }
  }

  function renderBenchScreen() {
    const root = document.getElementById('labBenchRoot');
    if (!root || !currentExp) return;

    // 1. FIRST-TIME 5-TASK TUTORIAL
    if (phase === 'tutorial') {
      const tasks = [
        { title: '1. Fixed-perspective bench views', desc: 'The 3D bench stays rock-steady when you touch it. Use the Camera preset pills (Bench, Burette, Balance, Spectro) to switch angles cleanly.', btn: 'Confirm view presets' },
        { title: '2. Pick up an unlocked tool', desc: 'Glowing equipment is unlocked; faded items with locks stay safely out of the way.', btn: 'Inspect Burette' },
        { title: '3. Touch, drag & drop on the target', desc: 'Grab the glowing step tool and drag it directly onto the dashed target zone (or drag the burette stopcock handle during titration!).', btn: 'Try Drag & Drop' },
        { title: '4. Switch to a close-up view', desc: 'Use Burette close-up to view the meniscus at eye level and prevent parallax error.', btn: 'Switch to Burette close-up' },
        { title: '5. Read a value accurately', desc: 'Record readings to ±0.01 mL — your data table and lab report fill in automatically!', btn: 'Finish tutorial & start lab' },
      ];
      const cur = tasks[tutorialStep] || tasks[0];
      root.innerHTML = `
        <div class="sub-header">
          <button id="labExitBtn" class="back-btn" type="button">${iconSvg('arrowLeft', 18)}<span>Lab</span></button>
          <span class="chip-soft">1-min Controls Tutorial (${tutorialStep + 1}/5)</span>
        </div>
        <div class="surface-card stack-12">
          <div class="row-gap-12">
            <img src="${SPRITES.lab_coat || SPRITES.thinking}" alt="" class="mascot-md" />
            <div>
              <div class="overline">How to use the 3D Virtual Lab</div>
              <h2 class="section-title">${esc(cur.title)}</h2>
              <p class="body-text">${esc(cur.desc)}</p>
            </div>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${((tutorialStep + 1) / 5) * 100}%;"></div></div>
          <div class="row-between">
            <button id="tutSkipBtn" class="outline-chip-btn btn-sm" type="button">Skip tutorial</button>
            <button id="tutNextBtn" class="btn-primary btn-sm" type="button">${esc(cur.btn)}</button>
          </div>
        </div>
      `;
      root.querySelector('#labExitBtn')?.addEventListener('click', () => {
        cleanup3d();
        navigateTo('lab');
      });
      const finishTut = () => {
        const p = getProgress();
        p.labTutorialDone = true;
        saveProgress(p);
        phase = 'intro';
        playFx('berry');
        renderBenchScreen();
      };
      root.querySelector('#tutSkipBtn')?.addEventListener('click', finishTut);
      root.querySelector('#tutNextBtn')?.addEventListener('click', () => {
        if (tutorialStep + 1 >= tasks.length) finishTut();
        else {
          tutorialStep++;
          playFx('tap');
          renderBenchScreen();
        }
      });
      return;
    }

    // 2. EXPERIMENT INTRO CARD
    if (phase === 'intro') {
      const progress = getProgress();
      const hasFinishedOnce = (progress.labRuns || []).some((r) => r.expId === currentExp.id);
      root.innerHTML = `
        <div class="sub-header">
          <button id="labExitBtn" class="back-btn" type="button">${iconSvg('arrowLeft', 18)}<span>Lab · Experiments</span></button>
          <span class="chip-soft">${esc(currentExp.code)} · ${esc(currentExp.time)}</span>
        </div>
        <div class="surface-card stack-16">
          <div class="row-gap-12">
            <img src="${SPRITES.lab_coat || SPRITES.welcome}" alt="" class="mascot-md" />
            <div>
              <div class="overline">Experiment briefing</div>
              <h1 class="page-title">${esc(currentExp.title)}</h1>
              <p class="page-sub">${esc(currentExp.objective)}</p>
            </div>
          </div>

          <div class="dash-grid-2">
            <div class="surface-card stack-8">
              <div class="card-title">What you'll learn</div>
              <ul class="clean-list">${currentExp.learn.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
            </div>
            <div class="surface-card stack-8">
              <div class="card-title">Safety notes &amp; equipment</div>
              <p class="caption">${esc(currentExp.safety)}</p>
              <div class="caption"><strong>${currentExp.steps.length} guided steps</strong> · Equipment locks enabled · Score out of 100</div>
            </div>
          </div>

          <div class="row-between" style="flex-wrap:wrap;gap:10px;">
            <div class="row-gap-8">
              <button id="labModeGuidedBtn" class="filter-chip ${mode === 'guided' ? 'is-active' : ''}" type="button">Guided mode</button>
              <button id="labModePracticeBtn" class="filter-chip ${mode === 'practice' ? 'is-active' : ''}" type="button" ${hasFinishedOnce ? '' : 'disabled title="Complete once in Guided mode to unlock Practice mode"'}>
                ${hasFinishedOnce ? 'Practice mode' : 'Practice mode (locked)'}
              </button>
            </div>
            <button id="labStartStep1Btn" class="btn-primary" type="button">
              ${iconSvg('play', 16)}<span>Start step 1</span>
            </button>
          </div>
        </div>
      `;
      root.querySelector('#labExitBtn')?.addEventListener('click', () => {
        cleanup3d();
        navigateTo('lab');
      });
      root.querySelector('#labModeGuidedBtn')?.addEventListener('click', () => {
        mode = 'guided';
        renderBenchScreen();
      });
      root.querySelector('#labModePracticeBtn')?.addEventListener('click', () => {
        if (!hasFinishedOnce) return;
        mode = 'practice';
        renderBenchScreen();
      });
      root.querySelector('#labStartStep1Btn')?.addEventListener('click', () => {
        phase = 'running';
        playFx('berry');
        renderBenchScreen();
      });
      return;
    }

    // 3. LAB REPORT SCREEN
    if (phase === 'report' && lastRunReport) {
      const r = lastRunReport;
      root.innerHTML = `
        <div class="sub-header">
          <button id="labExitBtn" class="back-btn" type="button">${iconSvg('arrowLeft', 18)}<span>Lab · Experiments</span></button>
          <span class="chip-soft">Score: ${r.score}/100</span>
        </div>

        <div class="surface-card stack-16 lab-report-card">
          <div class="row-gap-12">
            <img src="${SPRITES.lab_success || SPRITES.celebrate}" alt="" class="mascot-md" />
            <div>
              <div class="overline">Experiment complete · ${esc(r.mode)} mode</div>
              <h1 class="page-title">${esc(r.title)}</h1>
              <p class="page-sub">${esc(r.resultSummary)}</p>
            </div>
          </div>

          <div class="stats-3">
            <div class="surface-card stat-box"><div class="stat-num">${r.accuracy}/50</div><div class="caption">Result accuracy</div></div>
            <div class="surface-card stat-box"><div class="stat-num">${r.technique}/30</div><div class="caption">Technique</div></div>
            <div class="surface-card stat-box"><div class="stat-num">${r.safety}/20</div><div class="caption">Safety</div></div>
          </div>

          <pre class="lab-report-pre">${esc(r.reportText)}</pre>

          <div class="row-gap-8" style="flex-wrap:wrap;">
            <button id="labCopyReportBtn" class="btn-primary btn-sm" type="button">${iconSvg('copy', 15)}<span>Copy lab report</span></button>
            <button id="labPrintReportBtn" class="btn-secondary btn-sm" type="button">${iconSvg('printer', 15)}<span>Print report</span></button>
            ${
              r.expId === 'titration'
                ? `<button id="labOpenSdCalcBtn" class="outline-chip-btn btn-sm" type="button">${iconSvg('calculator', 15)}<span>Open Lab Error &amp; SD Calculator</span></button>`
                : ''
            }
            ${
              r.expId === 'projectile'
                ? `<button id="labOpenProjCalcBtn" class="outline-chip-btn btn-sm" type="button">${iconSvg('calculator', 15)}<span>Open Projectile Calculator</span></button>`
                : ''
            }
            <button id="labRetryBtn" class="outline-chip-btn btn-sm" type="button">Run again</button>
          </div>
        </div>
      `;

      root.querySelector('#labExitBtn')?.addEventListener('click', () => navigateTo('lab'));
      root.querySelector('#labCopyReportBtn')?.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(r.reportText);
          playFx('tap');
          showToast('Lab report copied to clipboard!');
        } catch {
          showToast('Could not copy automatically.');
        }
      });
      root.querySelector('#labPrintReportBtn')?.addEventListener('click', () => window.print());
      root.querySelector('#labOpenSdCalcBtn')?.addEventListener('click', () => {
        const trialStr = (r.trials || []).map((t) => t.molarity.toFixed(4)).join(', ');
        openCalculator('stats', {
          trials: trialStr || undefined,
          truth: r.trueNaOH ? r.trueNaOH.toFixed(4) : undefined,
        });
      });
      root.querySelector('#labOpenProjCalcBtn')?.addEventListener('click', () =>
        openCalculator('projectile', { v0: '6.0', deg: '45', y0: '0' })
      );
      root.querySelector('#labRetryBtn')?.addEventListener('click', () => launchExperiment(r.expId));
      return;
    }

    // 4. RUNNING INTERACTIVE LAB BENCH (with optional Fixed-Perspective 3D Studio View)
    root.innerHTML = `
      <div class="sub-header">
        <button id="labExitBtn" class="back-btn" type="button">${iconSvg('arrowLeft', 18)}<span>Exit bench</span></button>
        <div id="labHudMeta" class="row-gap-6"></div>
      </div>

      <div class="lab-bench-layout">
        <aside id="labLeftPanel" class="surface-card lab-side-panel"></aside>

        <div class="surface-card lab-stage-panel">
          <div class="lab-cam-bar" role="group" aria-label="Simulation stage view">
            <button class="filter-chip ${stageMode === 'interactive' ? 'is-active' : ''}" data-stage-mode="interactive" type="button">Interactive Bench</button>
            <button class="filter-chip ${stageMode === '3d' ? 'is-active' : ''}" data-stage-mode="3d" type="button">3D Studio View</button>
            <span class="lab-3d-cam-group ${stageMode === '3d' ? '' : 'hidden'}">
              <button class="filter-chip ${activeCamera === 'bench' ? 'is-active' : ''}" data-cam="bench" type="button">Bench</button>
              <button class="filter-chip ${activeCamera === 'burette' ? 'is-active' : ''}" data-cam="burette" type="button">Burette</button>
              <button class="filter-chip ${activeCamera === 'balance' ? 'is-active' : ''}" data-cam="balance" type="button">Balance</button>
              <button class="filter-chip ${activeCamera === 'spectro' ? 'is-active' : ''}" data-cam="spectro" type="button">Spectro</button>
            </span>
          </div>
          <div id="lab3dCanvasWrap" class="lab-3d-wrap ${stageMode === 'interactive' ? 'is-interactive' : ''}"></div>
          <div id="labLiveStatus" class="lab-live-status" aria-live="polite"></div>
          <div id="labActionBar" class="lab-action-bar"></div>
        </div>

        <aside id="labRightPanel" class="surface-card lab-side-panel"></aside>
      </div>
    `;

    root.querySelector('#labExitBtn')?.addEventListener('click', () => {
      cleanup3d();
      navigateTo('lab');
    });

    root.querySelectorAll('[data-stage-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        const nextMode = b.dataset.stageMode;
        if (nextMode === stageMode) return;
        stageMode = nextMode;
        playFx('tap');
        root.querySelectorAll('[data-stage-mode]').forEach((x) => x.classList.toggle('is-active', x === b));
        root.querySelector('.lab-3d-cam-group')?.classList.toggle('hidden', stageMode !== '3d');
        root.querySelector('#lab3dCanvasWrap')?.classList.toggle('is-interactive', stageMode === 'interactive');
        updateBenchHud();
        mount3DIfNeeded();
      });
    });

    root.querySelectorAll('[data-cam]').forEach((b) => {
      b.addEventListener('click', () => {
        activeCamera = b.dataset.cam;
        root.querySelectorAll('[data-cam]').forEach((x) => x.classList.toggle('is-active', x === b));
        lab3d?.setCameraPreset(activeCamera);
        playFx('tap');
        chem.liveStatus = `Camera view: ${b.textContent}`;
        const live = root.querySelector('#labLiveStatus');
        if (live) live.textContent = chem.liveStatus;
      });
    });

    updateBenchHud();
    mount3DIfNeeded();
  }

  return {
    renderLabExperimentsHub,
    launchExperiment,
    openSavedLabReport,
    cleanup3d,
  };
}
