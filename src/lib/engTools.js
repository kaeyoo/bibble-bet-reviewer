/**
 * StudyBibble v5.1 — Year 2–4 & OJT Adaptive Plant & Engineering Tools
 * Strictly rendered ONLY when unlocked for the selected Year & Term via termFeatures.js:
 *  1. Saturated Steam, Carbon Steel Pipe Schedule 40 & Antoine Vapor Pressure Tables (Y2T1+)
 *  2. Process Safety: Interactive NFPA 704 Diamond, GHS Pictograms & HAZOP Matrix (Y2T2+)
 *  3. P&ID & ISA-5.1 Instrumentation Tag Decoder + Plant Equipment Symbols (Y3T1+)
 *  4. 4th-Year Capstone Research Checklist, Proposal Builder & Plant Economics ROI/Payback (Y3T3–Y4T1)
 */

import { iconSvg } from './icons.js';
import { getTermFeatureAccess } from './termFeatures.js';

const CAPSTONE_STORAGE_KEY = 'studybibble_capstone_v1';

// 1. Saturated Steam Table (Engineering Toolbox / ASME Steam Properties)
export const STEAM_TABLE = [
  { t: 20, pBar: 0.0234, hf: 83.9, hfg: 2453.5, hg: 2537.4, vg: 57.76 },
  { t: 40, pBar: 0.0738, hf: 167.5, hfg: 2406.0, hg: 2573.5, vg: 19.52 },
  { t: 60, pBar: 0.1995, hf: 251.2, hfg: 2357.7, hg: 2608.8, vg: 7.667 },
  { t: 80, pBar: 0.4741, hf: 335.0, hfg: 2308.0, hg: 2643.0, vg: 3.405 },
  { t: 100, pBar: 1.0132, hf: 419.1, hfg: 2256.4, hg: 2675.6, vg: 1.672 },
  { t: 110, pBar: 1.4338, hf: 461.4, hfg: 2229.6, hg: 2691.1, vg: 1.210 },
  { t: 120, pBar: 1.9867, hf: 503.8, hfg: 2202.1, hg: 2705.9, vg: 0.891 },
  { t: 130, pBar: 2.7028, hf: 546.4, hfg: 2173.7, hg: 2720.1, vg: 0.668 },
  { t: 140, pBar: 3.6154, hf: 589.2, hfg: 2144.3, hg: 2733.4, vg: 0.508 },
  { t: 150, pBar: 4.7616, hf: 632.2, hfg: 2113.8, hg: 2745.9, vg: 0.392 },
  { t: 160, pBar: 6.1823, hf: 675.5, hfg: 2082.0, hg: 2757.4, vg: 0.307 },
  { t: 180, pBar: 10.028, hf: 763.1, hfg: 2014.2, hg: 2777.2, vg: 0.194 },
  { t: 200, pBar: 15.549, hf: 852.3, hfg: 1939.8, hg: 2792.0, vg: 0.127 },
  { t: 220, pBar: 23.196, hf: 943.6, hfg: 1857.4, hg: 2801.0, vg: 0.086 },
  { t: 250, pBar: 39.762, hf: 1085.8, hfg: 1715.3, hg: 2801.0, vg: 0.050 },
];

// 2. Carbon Steel Pipe Schedule 40 Dimensions (ASME B36.10M)
export const PIPE_SCH40_TABLE = [
  { nps: '1/2"', dn: 15, odMm: 21.3, wallMm: 2.77, idMm: 15.80, areaCm2: 1.96 },
  { nps: '3/4"', dn: 20, odMm: 26.7, wallMm: 2.87, idMm: 20.93, areaCm2: 3.44 },
  { nps: '1"', dn: 25, odMm: 33.4, wallMm: 3.38, idMm: 26.64, areaCm2: 5.57 },
  { nps: '1-1/2"', dn: 40, odMm: 48.3, wallMm: 3.68, idMm: 40.89, areaCm2: 13.13 },
  { nps: '2"', dn: 50, odMm: 60.3, wallMm: 3.91, idMm: 52.50, areaCm2: 21.65 },
  { nps: '3"', dn: 80, odMm: 88.9, wallMm: 5.49, idMm: 77.93, areaCm2: 47.69 },
  { nps: '4"', dn: 100, odMm: 114.3, wallMm: 6.02, idMm: 102.26, areaCm2: 82.13 },
  { nps: '6"', dn: 150, odMm: 168.3, wallMm: 7.11, idMm: 154.05, areaCm2: 186.39 },
  { nps: '8"', dn: 200, odMm: 219.1, wallMm: 8.18, idMm: 202.72, areaCm2: 322.76 },
  { nps: '10"', dn: 250, odMm: 273.1, wallMm: 9.27, idMm: 254.51, areaCm2: 508.74 },
  { nps: '12"', dn: 300, odMm: 323.9, wallMm: 10.31, idMm: 303.23, areaCm2: 722.17 },
];

// 3. Antoine Equation Constants: log10(P_mmHg) = A - B / (C + T_degC)
export const ANTOINE_SPECIES = [
  { id: 'water', name: 'Water (H₂O)', A: 8.07131, B: 1730.63, C: 233.426, tMin: 1, tMax: 100, bp: 100.0 },
  { id: 'water_hi', name: 'Water (High T: 99–374°C)', A: 8.14019, B: 1810.94, C: 244.485, tMin: 99, tMax: 374, bp: 100.0 },
  { id: 'ethanol', name: 'Ethanol (C₂H₅OH)', A: 8.20417, B: 1642.89, C: 230.300, tMin: -57, tMax: 80, bp: 78.37 },
  { id: 'methanol', name: 'Methanol (CH₃OH)', A: 8.08097, B: 1582.27, C: 239.726, tMin: -16, tMax: 91, bp: 64.7 },
  { id: 'acetone', name: 'Acetone (C₃H₆O)', A: 7.11714, B: 1210.595, C: 229.664, tMin: -13, tMax: 55, bp: 56.05 },
  { id: 'benzene', name: 'Benzene (C₆H₆)', A: 6.90565, B: 1211.033, C: 220.790, tMin: 8, tMax: 103, bp: 80.1 },
  { id: 'toluene', name: 'Toluene (C₇H₈)', A: 6.95464, B: 1344.800, C: 219.482, tMin: 6, tMax: 137, bp: 110.6 },
  { id: 'hexane', name: 'n-Hexane (C₆H₁₄)', A: 6.87776, B: 1171.530, C: 224.366, tMin: -25, tMax: 92, bp: 68.7 },
  { id: 'acetic', name: 'Acetic Acid (CH₃COOH)', A: 7.38782, B: 1533.313, C: 222.309, tMin: 17, tMax: 118, bp: 118.1 },
  { id: 'ipa', name: 'Isopropanol (C₃H₈O)', A: 7.74021, B: 1359.517, C: 197.527, tMin: 0, tMax: 101, bp: 82.6 },
  { id: 'chloroform', name: 'Chloroform (CHCl₃)', A: 6.95465, B: 1170.966, C: 226.232, tMin: -10, tMax: 60, bp: 61.2 },
  { id: 'etac', name: 'Ethyl Acetate (C₄H₈O₂)', A: 7.10179, B: 1244.951, C: 217.881, tMin: 15, tMax: 76, bp: 77.1 },
];

export function computeAntoine(speciesId, tempC) {
  const sp = ANTOINE_SPECIES.find((s) => s.id === speciesId) || ANTOINE_SPECIES[0];
  const T = Number(tempC);
  if (!Number.isFinite(T)) return { error: 'Enter a valid temperature in °C.' };
  if (T + sp.C <= 0) return { error: `Temperature must be above ${(-sp.C).toFixed(1)} °C.` };
  const log10P = sp.A - sp.B / (sp.C + T);
  const pMmHg = Math.pow(10, log10P);
  if (!Number.isFinite(pMmHg)) {
    return { error: 'Vapor pressure overflows valid range at this temperature.' };
  }
  const pKpa = pMmHg * 0.13332237;
  const pBar = pKpa / 100;
  const pAtm = pMmHg / 760;
  const outOfRange = T < sp.tMin || T > sp.tMax;
  return { sp, T, pMmHg, pKpa, pBar, pAtm, outOfRange };
}

// 4. NFPA 704 & GHS Reference Data
const NFPA_MEANINGS = {
  health: [
    '0 — Normal material (no hazard beyond ordinary combustible)',
    '1 — Slightly hazardous (minor irritation; wear goggles/gloves)',
    '2 — Hazardous (intense exposure may cause temporary incapacitation; use fume hood)',
    '3 — Extreme danger (short exposure causes serious injury; full PPE/SCBA)',
    '4 — Deadly (very short exposure could cause death; specialized containment)',
  ],
  flam: [
    '0 — Will not burn (e.g., Water, CO₂)',
    '1 — Must be preheated before ignition (Flash Point > 93.3°C)',
    '2 — Ignites when moderately heated (Flash Point 37.8–93.3°C, e.g., Diesel)',
    '3 — Ignites at ambient temperature (Flash Point < 37.8°C, e.g., Acetone, Ethanol)',
    '4 — Extremely flammable gas/liquid (Flash Point < 22.8°C, e.g., Propane, H₂)',
  ],
  instab: [
    '0 — Stable even under fire exposure conditions',
    '1 — Unstable if heated; use normal precautions',
    '2 — Violent chemical change possible at elevated T/P (water-reactive)',
    '3 — Shock and heat may detonate; monitor closely',
    '4 — May detonate readily at normal temperature and pressure',
  ],
  special: {
    '': 'None — No special water/oxidizer/asphyxiant hazard',
    W: '₩ (Water Reactive) — Reacts violently with water (e.g., Na metal, H₂SO₄ conc.)',
    OX: 'OX (Oxidizer) — Intensifies combustion even without air (e.g., HNO₃, H₂O₂, KMnO₄)',
    SA: 'SA (Simple Asphyxiant) — Displaces O₂ in confined spaces (e.g., N₂, CO₂, Ar)',
  },
};

const GHS_LIST = [
  { code: 'GHS01', name: 'Explosive', examples: 'Organic peroxides, picric acid, ammonium nitrate', ppe: 'Blast shield, anti-static grounding, no shock/friction' },
  { code: 'GHS02', name: 'Flammable', examples: 'Ethanol, acetone, hexane, methanol, LPG, H₂', ppe: 'No open flames, explosion-proof hood, bonding & grounding' },
  { code: 'GHS03', name: 'Oxidizer', examples: 'HNO₃, H₂O₂ (>30%), KMnO₄, NaClO', ppe: 'Segregate from organics/flammables; chemical goggles' },
  { code: 'GHS04', name: 'Compressed Gas', examples: 'N₂, O₂, CO₂, NH₃, Cl₂ cylinders', ppe: 'Chain/strap cylinders upright, use rated regulator' },
  { code: 'GHS05', name: 'Corrosive', examples: 'H₂SO₄, HCl, NaOH, KOH, HF', ppe: 'Acid/alkali gloves, splash goggles, face shield, eyewash nearby' },
  { code: 'GHS06', name: 'Acute Toxicity', examples: 'Methanol, cyanides, H₂S, phenol, CHCl₃', ppe: 'Fume hood mandatory, double nitrile gloves, never work alone' },
  { code: 'GHS07', name: 'Irritant / Harmful', examples: 'Dilute acids, ammonia cleaner, CaCl₂', ppe: 'Lab coat, safety glasses, nitrile gloves' },
  { code: 'GHS08', name: 'Health Hazard (CMR)', examples: 'Benzene, formaldehyde, Cr(VI), asbestos', ppe: 'Strict fume hood / respirator, carcinogen log, medical monitoring' },
  { code: 'GHS09', name: 'Environmental Hazard', examples: 'Heavy metals (Pb, Hg, Cu²⁺), organic solvents', ppe: 'Collect in labeled DENR hazardous waste carboys — NEVER pour down drain' },
];

const HAZOP_MATRIX = [
  { gw: 'NO / NONE', param: 'Flow', cause: 'Pump trip, closed block valve, plugged strainer, empty feed tank', consequence: 'Dry-running pump seal failure; reactor overheating (no cooling)', safeguard: 'Low-flow alarm (FAL), pump interlock, redundant standby pump' },
  { gw: 'MORE', param: 'Pressure', cause: 'Blocked outlet valve, runaway exothermic reaction, cooling water failure', consequence: 'Vessel overpressure / rupture / toxic release', safeguard: 'Pressure Relief Valve (PRV/PSV), high-pressure trip (PAHH), rupture disc' },
  { gw: 'MORE', param: 'Temperature', cause: 'Loss of cooling water, fouled heat exchanger, excess catalyst/reactant', consequence: 'Thermal runaway, off-spec product, catalyst sintering', safeguard: 'Temperature controller (TIC), high-temp interlock (TAHH), emergency quench' },
  { gw: 'LESS', param: 'Level', cause: 'Feed failure, drain valve stuck open, level transmitter drift', consequence: 'Pump cavitation, boiler dry-fire tube rupture, gas blow-by', safeguard: 'Low-level switch (LALL) shutting off pump/burner, sight glass verification' },
  { gw: 'REVERSE', param: 'Flow', cause: 'Downstream high pressure exceeding pump discharge head', consequence: 'Contamination of upstream feed tank, uncontrolled back-mixing', safeguard: 'Check valve (NRV), double block & bleed, differential pressure alarm' },
  { gw: 'OTHER THAN', param: 'Composition', cause: 'Wrong raw material drum, leaking HX tube, contamination', consequence: 'Side reaction, off-spec batch, unexpected corrosion/gas evolution', safeguard: 'QC incoming assay (COA check), online pH/conductivity analyzer (AIC)' },
];

// 5. ISA-5.1 P&ID Tag Decoder Tables
const ISA_FIRST_LETTER = {
  A: 'Analysis (pH, O₂, Conductivity, GC)',
  B: 'Burner / Combustion',
  C: 'Conductivity / User-defined',
  D: 'Density / Specific Gravity',
  E: 'Voltage (Electrical)',
  F: 'Flow Rate',
  G: 'Gauging / Position',
  H: 'Hand (Manual Initiated)',
  I: 'Current (Electrical)',
  J: 'Power',
  K: 'Time / Schedule',
  L: 'Level',
  M: 'Moisture / Humidity',
  P: 'Pressure / Vacuum',
  Q: 'Quantity / Totalizer',
  R: 'Radiation (Nuclear)',
  S: 'Speed / Frequency',
  T: 'Temperature',
  U: 'Multivariable',
  V: 'Vibration / Mechanical Analysis',
  W: 'Weight / Force',
  X: 'Unclassified / Special',
  Y: 'Event / State / Presence',
  Z: 'Position / Dimension / Safety Interlock',
};

const ISA_MODIFIER = {
  D: 'Differential (Δ)',
  F: 'Ratio',
  Q: 'Integrate / Totalize',
  S: 'Safety',
};

const ISA_SUCCEEDING = {
  A: 'Alarm',
  C: 'Controller',
  E: 'Primary Sensor / Element',
  G: 'Glass / Sight Gauge',
  H: 'High (Alarm / Switch)',
  I: 'Indicator (Readout)',
  K: 'Control Station',
  L: 'Low (Alarm / Switch)',
  O: 'Orifice / Restriction',
  R: 'Recorder / Historian',
  S: 'Switch',
  T: 'Transmitter (4–20 mA / HART)',
  V: 'Valve / Damper / Louver',
  W: 'Well (Thermowell)',
  Y: 'Relay / Compute / Converter (I/P)',
  Z: 'Driver / Actuator / Safety Element',
};

export function decodeIsaTag(rawTag) {
  const cleaned = String(rawTag || '').trim().toUpperCase();
  if (!cleaned) return { error: 'Enter an ISA tag such as FIC-101, TT-204, PRV-301, or LAHH-105.' };
  const m = cleaned.match(/^([A-Z]{2,5})(?:[-\s]?(\d{1,5}[A-Z]?))?$/);
  if (!m) {
    return { error: 'Use 2–5 ISA letters + optional loop number (e.g., FIC-101, LIC-202, PSV-301).' };
  }
  const letters = m[1];
  const loop = m[2] || '—';
  const first = letters[0];
  const measured = ISA_FIRST_LETTER[first];
  if (!measured) return { error: `Unknown ISA first letter "${first}". Try F, T, P, L, A, or S.` };

  let rest = letters.slice(1);
  let modifier = null;
  if (rest.length >= 2 && ISA_MODIFIER[rest[0]] && !(rest[0] === 'S' && rest.length === 2 && rest[1] === 'V')) {
    // Handle DP/DT (Differential), FF (Flow Ratio), FQ (Flow Totalize), FS/TS/PS (Safety)
    if ((first === 'P' || first === 'T' || first === 'L' || first === 'F') && rest[0] === 'D') {
      modifier = ISA_MODIFIER.D;
      rest = rest.slice(1);
    } else if (first === 'F' && rest[0] === 'F') {
      modifier = ISA_MODIFIER.F;
      rest = rest.slice(1);
    } else if (rest[0] === 'Q') {
      modifier = ISA_MODIFIER.Q;
      rest = rest.slice(1);
    } else if (rest[0] === 'S') {
      modifier = ISA_MODIFIER.S;
      rest = rest.slice(1);
    }
  }
  // Special common safety tags: PSV / PRV / PCV
  if (letters === 'PSV' || letters === 'PRV') {
    return {
      tag: loop !== '—' ? `${letters}-${loop}` : letters,
      measured: 'Pressure',
      modifier: 'Safety / Relief',
      functions: [letters === 'PSV' ? 'Safety Valve (compressible gas/steam pop-action)' : 'Relief Valve (liquid proportional opening)'],
      loop,
      summary: `${letters === 'PSV' ? 'Pressure Safety Valve' : 'Pressure Relief Valve'} on Loop ${loop}`,
    };
  }

  const functions = [];
  let i = 0;
  while (i < rest.length) {
    if (rest.slice(i, i + 2) === 'HH') {
      functions.push('High-High (Critical Trip / Alarm)');
      i += 2;
      continue;
    }
    if (rest.slice(i, i + 2) === 'LL') {
      functions.push('Low-Low (Critical Trip / Alarm)');
      i += 2;
      continue;
    }
    const ch = rest[i];
    functions.push(ISA_SUCCEEDING[ch] || `Modifier "${ch}"`);
    i++;
  }
  return {
    tag: loop !== '—' ? `${letters}-${loop}` : letters,
    measured,
    modifier,
    functions,
    loop,
    summary: `${modifier ? `${modifier} ` : ''}${measured.split(' (')[0]} ${functions.join(' + ')}${loop !== '—' ? ` (Loop ${loop})` : ''}`,
  };
}

// 6. Capstone 5-Chapter Checklist & Economics
const CAPSTONE_CHAPTERS = [
  { id: 'ch1', label: 'Chapter 1 — Problem & Its Background', hint: 'Title approval, Objectives, Scope & Delimitation, Significance' },
  { id: 'ch2', label: 'Chapter 2 — Review of Related Literature (RRL)', hint: 'Recent journals (≤5 yrs), synthesis matrix, conceptual framework' },
  { id: 'ch3', label: 'Chapter 3 — Process Design & Methodology', hint: 'PFD/P&ID, Material & Energy Balances, lab assay methods, safety/SDS' },
  { id: 'ch4', label: 'Chapter 4 — Results, Discussion & Plant Economics', hint: 'Experimental data, ANOVA/stats, CAPEX/OPEX, ROI & Payback Period' },
  { id: 'ch5', label: 'Chapter 5 — Summary, Conclusions & Recommendations', hint: 'Final defense slides, hardbound manuscript, ethics/plagiarism check' },
];

export function computePlantEconomics({ capex, revenue, opex, capacityPct = 100 }) {
  const fci = Number(capex);
  const rev = Number(revenue);
  const op = Number(opex);
  if (!Number.isFinite(fci) || !Number.isFinite(rev) || !Number.isFinite(op) || !(fci > 0) || !(rev > 0) || !(op >= 0)) {
    return { error: 'Enter positive finite Capital Cost (CAPEX), positive Annual Revenue, and non-negative Annual Operating Cost (OPEX).' };
  }
  const grossProfit = rev - op;
  const tax = grossProfit > 0 ? grossProfit * 0.25 : 0; // PH CREATE Law 25% corporate income tax reference
  const netProfit = grossProfit - tax;
  const roiPct = (netProfit / fci) * 100;
  const paybackYrs = netProfit > 0 ? fci / netProfit : Infinity;
  // Simple break-even assuming 35% fixed OPEX, 65% variable OPEX
  const fixedOpex = op * 0.35;
  const varOpex = op * 0.65;
  const contribMargin = rev - varOpex;
  const breakEvenPct = contribMargin > 0 ? (fixedOpex / contribMargin) * 100 : Infinity;
  return { fci, rev, op, grossProfit, tax, netProfit, roiPct, paybackYrs, breakEvenPct, capacityPct };
}

function loadCapstoneState() {
  try {
    const raw = localStorage.getItem(CAPSTONE_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    title: '',
    problem: '',
    feedstock: '',
    checks: {},
    econ: { capex: '15000000', revenue: '12000000', opex: '7200000' },
  };
}

function saveCapstoneState(st) {
  try {
    localStorage.setItem(CAPSTONE_STORAGE_KEY, JSON.stringify(st));
  } catch {}
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function createEngToolsController({
  getCurrentTerm,
  playFx,
  showToast,
  exportDocument,
  askBibble,
}) {
  let activeSubTool = null; // 'tables' | 'safety' | 'pid' | 'capstone'
  let tableSubTab = 'steam'; // 'steam' | 'pipe' | 'antoine'
  let antoineSpecies = 'water';
  let antoineTemp = '80';
  let nfpa = { health: 2, flam: 3, instab: 0, special: '' };
  let pidQuery = 'FIC-101';
  let capState = loadCapstoneState();

  function getAvailableTools(termKey) {
    const acc = getTermFeatureAccess(termKey);
    const list = [];
    if (acc.tools.steamPipeTables) list.push({ id: 'tables', label: 'Steam, Pipe & Antoine', badge: 'Y2+' });
    if (acc.tools.safetyHazop) list.push({ id: 'safety', label: 'Safety · GHS · HAZOP', badge: 'Y2T2+' });
    if (acc.tools.pidDecoder) list.push({ id: 'pid', label: 'P&ID & ISA Tags', badge: 'Y3+' });
    if (acc.tools.capstonePlanner) list.push({ id: 'capstone', label: 'Capstone & Economics', badge: 'Y3T3–Y4' });
    return list;
  }

  function render() {
    const root = document.getElementById('engToolsRoot');
    if (!root) return;
    const termKey = getCurrentTerm();
    const available = getAvailableTools(termKey);

    if (!available.length) {
      root.innerHTML = '';
      return;
    }
    if (!activeSubTool || !available.some((t) => t.id === activeSubTool)) {
      activeSubTool = available[0].id;
    }

    root.innerHTML = `
      <div class="chip-scroller" role="tablist" aria-label="Plant & Engineering Reference Tools">
        ${available
          .map(
            (t) => `<button class="filter-chip ${activeSubTool === t.id ? 'is-active' : ''}" data-eng-tab="${t.id}" type="button" role="tab" aria-selected="${activeSubTool === t.id}">${esc(t.label)}</button>`
          )
          .join('')}
      </div>
      <div id="engToolBody" class="stack-12"></div>
    `;

    root.querySelectorAll('[data-eng-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeSubTool = b.dataset.engTab;
        playFx('tap');
        render();
      });
    });

    const body = root.querySelector('#engToolBody');
    if (activeSubTool === 'tables') renderTablesTool(body);
    else if (activeSubTool === 'safety') renderSafetyTool(body);
    else if (activeSubTool === 'pid') renderPidTool(body);
    else if (activeSubTool === 'capstone') renderCapstoneTool(body);
  }

  function renderAntoineResultHtml(antRes) {
    if (antRes.error) return `<div class="form-error-msg" role="alert">${esc(antRes.error)}</div>`;
    return `<div class="berry-result-card">
      <div class="hero-kicker">Vapor Pressure P* · log₁₀(P_mmHg) = ${antRes.sp.A} − ${antRes.sp.B} / (${antRes.sp.C} + T)</div>
      <div class="result-big-row">
        <span class="result-big-num font-mono">${antRes.pKpa.toFixed(2)}</span>
        <span class="result-big-unit">kPa</span>
      </div>
      <div class="breakdown-row">
        <span class="chip-soft font-mono">${antRes.pMmHg.toFixed(1)} mmHg</span>
        <span class="chip-soft font-mono">${antRes.pBar.toFixed(4)} bar</span>
        <span class="chip-soft font-mono">${antRes.pAtm.toFixed(4)} atm</span>
      </div>
      ${antRes.outOfRange ? `<div class="caption" style="color:#FFF3C4;margin-top:6px;">Note: T is outside recommended Antoine range (${antRes.sp.tMin} to ${antRes.sp.tMax} °C) — extrapolated value.</div>` : ''}
    </div>`;
  }

  function renderTablesTool(body) {
    const antRes = computeAntoine(antoineSpecies, antoineTemp);
    body.innerHTML = `
      <div class="surface-card stack-12">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
          <div>
            <div class="overline">Thermo &amp; Unit Operations Data</div>
            <div class="card-title">Steam, Pipe Sch 40 &amp; Antoine Vapor Pressure</div>
          </div>
          <div class="row-gap-6">
            <button class="filter-chip ${tableSubTab === 'steam' ? 'is-active' : ''}" data-tbl-sub="steam" type="button">Steam Table</button>
            <button class="filter-chip ${tableSubTab === 'pipe' ? 'is-active' : ''}" data-tbl-sub="pipe" type="button">Pipe Sch 40</button>
            <button class="filter-chip ${tableSubTab === 'antoine' ? 'is-active' : ''}" data-tbl-sub="antoine" type="button">Antoine P*</button>
          </div>
        </div>

        ${
          tableSubTab === 'steam'
            ? `<div class="ojt-table-wrap">
                <table class="ojt-table font-mono">
                  <thead><tr><th>T (°C)</th><th>P (bar)</th><th>h_f (kJ/kg)</th><th>h_fg (kJ/kg)</th><th>h_g (kJ/kg)</th><th>v_g (m³/kg)</th></tr></thead>
                  <tbody>
                    ${STEAM_TABLE.map((r) => `<tr><td><strong>${r.t}</strong></td><td>${r.pBar}</td><td>${r.hf}</td><td>${r.hfg}</td><td>${r.hg}</td><td>${r.vg}</td></tr>`).join('')}
                  </tbody>
                </table>
              </div>
              <div class="caption">Saturated water/steam reference for CHTH211 (Thermo), CHT131A (Heat Transfer), and ETM331 (Boilers).</div>`
            : tableSubTab === 'pipe'
              ? `<div class="ojt-table-wrap">
                  <table class="ojt-table font-mono">
                    <thead><tr><th>NPS</th><th>DN</th><th>OD (mm)</th><th>Wall (mm)</th><th>ID (mm)</th><th>Area (cm²)</th></tr></thead>
                    <tbody>
                      ${PIPE_SCH40_TABLE.map((r) => `<tr><td><strong>${r.nps}</strong></td><td>${r.dn}</td><td>${r.odMm}</td><td>${r.wallMm}</td><td><strong>${r.idMm}</strong></td><td>${r.areaCm2}</td></tr>`).join('')}
                    </tbody>
                  </table>
                </div>
                <div class="caption">Use ID (m = mm / 1000) directly inside the Fluids, Reynolds &amp; Pump calculator!</div>`
              : `<div class="ojt-form-grid">
                  <label class="field-label">
                    <span>Chemical Species</span>
                    <select id="antoineSpeciesSel" class="bet-select">
                      ${ANTOINE_SPECIES.map((s) => `<option value="${s.id}" ${s.id === antoineSpecies ? 'selected' : ''}>${esc(s.name)} (bp ${s.bp}°C)</option>`).join('')}
                    </select>
                  </label>
                  <label class="field-label">
                    <span>Temperature T (°C)</span>
                    <input id="antoineTempInput" class="bet-input font-mono" type="number" step="any" value="${esc(antoineTemp)}" />
                  </label>
                </div>
                <div id="antoineResultSlot">${renderAntoineResultHtml(antRes)}</div>`
        }
      </div>
    `;

    body.querySelectorAll('[data-tbl-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        tableSubTab = b.dataset.tblSub;
        playFx('tap');
        render();
      });
    });
    const updateAntoineSlot = () => {
      const slot = body.querySelector('#antoineResultSlot');
      if (slot) slot.innerHTML = renderAntoineResultHtml(computeAntoine(antoineSpecies, antoineTemp));
    };
    body.querySelector('#antoineSpeciesSel')?.addEventListener('change', (e) => {
      antoineSpecies = e.target.value;
      updateAntoineSlot();
    });
    body.querySelector('#antoineTempInput')?.addEventListener('input', (e) => {
      antoineTemp = e.target.value;
      updateAntoineSlot();
    });
  }

  function renderSafetyTool(body) {
    body.innerHTML = `
      <div class="surface-card stack-12">
        <div>
          <div class="overline">ISAF221 · Industrial Safety &amp; OJT Readiness</div>
          <div class="card-title">Interactive NFPA 704 Hazard Diamond</div>
        </div>
        <div class="nfpa-layout">
          <div class="nfpa-diamond" aria-label="NFPA 704 Hazard Diamond">
            <div class="nfpa-quad q-flam" title="Flammability"><span>${nfpa.flam}</span><small>FLAM</small></div>
            <div class="nfpa-quad q-health" title="Health"><span>${nfpa.health}</span><small>HLTH</small></div>
            <div class="nfpa-quad q-instab" title="Instability"><span>${nfpa.instab}</span><small>INST</small></div>
            <div class="nfpa-quad q-spec" title="Special"><span>${esc(nfpa.special || '—')}</span><small>SPEC</small></div>
          </div>
          <div class="stack-8 flex-1 min-w-0">
            <div class="ojt-form-grid">
              <label class="field-label"><span>Health (Blue: 0–4)</span>
                <select id="nfpaHealth" class="bet-select">
                  ${[0, 1, 2, 3, 4].map((n) => `<option value="${n}" ${nfpa.health === n ? 'selected' : ''}>${n}</option>`).join('')}
                </select>
              </label>
              <label class="field-label"><span>Flammability (Red: 0–4)</span>
                <select id="nfpaFlam" class="bet-select">
                  ${[0, 1, 2, 3, 4].map((n) => `<option value="${n}" ${nfpa.flam === n ? 'selected' : ''}>${n}</option>`).join('')}
                </select>
              </label>
              <label class="field-label"><span>Instability (Yellow: 0–4)</span>
                <select id="nfpaInstab" class="bet-select">
                  ${[0, 1, 2, 3, 4].map((n) => `<option value="${n}" ${nfpa.instab === n ? 'selected' : ''}>${n}</option>`).join('')}
                </select>
              </label>
              <label class="field-label"><span>Special (White)</span>
                <select id="nfpaSpec" class="bet-select">
                  <option value="" ${nfpa.special === '' ? 'selected' : ''}>None</option>
                  <option value="W" ${nfpa.special === 'W' ? 'selected' : ''}>₩ (Water Reactive)</option>
                  <option value="OX" ${nfpa.special === 'OX' ? 'selected' : ''}>OX (Oxidizer)</option>
                  <option value="SA" ${nfpa.special === 'SA' ? 'selected' : ''}>SA (Asphyxiant)</option>
                </select>
              </label>
            </div>
            <div class="ojt-tip-box stack-4">
              <div><strong>Health:</strong> ${esc(NFPA_MEANINGS.health[nfpa.health])}</div>
              <div><strong>Flammability:</strong> ${esc(NFPA_MEANINGS.flam[nfpa.flam])}</div>
              <div><strong>Instability:</strong> ${esc(NFPA_MEANINGS.instab[nfpa.instab])}</div>
              <div><strong>Special:</strong> ${esc(NFPA_MEANINGS.special[nfpa.special])}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="surface-card stack-10">
        <div class="card-title">9 GHS Pictograms &amp; ChemE PPE Matrix</div>
        <div class="ojt-company-grid">
          ${GHS_LIST.map(
            (g) => `<div class="ojt-company-card">
              <div class="row-between"><strong>${esc(g.name)}</strong><span class="chip-soft font-mono">${g.code}</span></div>
              <div class="caption"><strong>Common lab/plant:</strong> ${esc(g.examples)}</div>
              <div class="ojt-tip-box">${esc(g.ppe)}</div>
            </div>`
          ).join('')}
        </div>
      </div>

      <div class="surface-card stack-10">
        <div class="card-title">HAZOP Guideword Quick Matrix</div>
        <div class="ojt-table-wrap">
          <table class="ojt-table">
            <thead><tr><th>Guideword</th><th>Parameter</th><th>Typical Cause</th><th>Consequence</th><th>Safeguard</th></tr></thead>
            <tbody>
              ${HAZOP_MATRIX.map(
                (h) => `<tr>
                  <td><strong class="font-mono">${esc(h.gw)}</strong></td>
                  <td>${esc(h.param)}</td>
                  <td>${esc(h.cause)}</td>
                  <td>${esc(h.consequence)}</td>
                  <td>${esc(h.safeguard)}</td>
                </tr>`
              ).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    ['nfpaHealth', 'nfpaFlam', 'nfpaInstab', 'nfpaSpec'].forEach((id) => {
      body.querySelector(`#${id}`)?.addEventListener('change', (e) => {
        if (id === 'nfpaHealth') nfpa.health = Number(e.target.value);
        if (id === 'nfpaFlam') nfpa.flam = Number(e.target.value);
        if (id === 'nfpaInstab') nfpa.instab = Number(e.target.value);
        if (id === 'nfpaSpec') nfpa.special = e.target.value;
        playFx('tap');
        render();
      });
    });
  }

  function renderPidResultHtml(res) {
    if (res.error) return `<div class="form-error-msg" role="alert">${esc(res.error)}</div>`;
    return `<div class="berry-result-card">
      <div class="hero-kicker">Decoded ISA-5.1 Loop Instrument</div>
      <div class="result-big-row">
        <span class="result-big-num font-mono">${esc(res.tag)}</span>
      </div>
      <div class="result-sub-eq">${esc(res.summary)}</div>
      <div class="breakdown-row">
        <span class="chip-soft">Measured: ${esc(res.measured)}</span>
        ${res.modifier ? `<span class="chip-soft">Modifier: ${esc(res.modifier)}</span>` : ''}
        <span class="chip-soft">Loop: ${esc(res.loop)}</span>
      </div>
    </div>`;
  }

  function renderPidTool(body) {
    const res = decodeIsaTag(pidQuery);
    const presets = ['FIC-101', 'TT-204', 'PRV-301', 'LIC-402', 'PAHH-105', 'AIC-210', 'PDIT-305'];
    body.innerHTML = `
      <div class="surface-card stack-12">
        <div>
          <div class="overline">PIC311 · IPI311 · CAD221 · Plant OJT</div>
          <div class="card-title">P&amp;ID &amp; ISA-5.1 Instrumentation Tag Decoder</div>
        </div>
        <div class="row-gap-8" style="flex-wrap:wrap;">
          <input id="pidTagInput" class="bet-input font-mono" style="flex:1;min-width:180px;" type="text" maxlength="16" value="${esc(pidQuery)}" placeholder="Type ISA tag e.g. FIC-101, TT-204, PRV-301" aria-label="Enter ISA-5.1 tag" />
        </div>
        <div class="chip-scroller">
          ${presets.map((p) => `<button class="filter-chip font-mono ${pidQuery.toUpperCase() === p ? 'is-active' : ''}" data-pid-pre="${p}" type="button">${p}</button>`).join('')}
        </div>
        <div id="pidResultSlot">${renderPidResultHtml(res)}</div>
      </div>

      <div class="surface-card stack-10">
        <div class="card-title">Core P&amp;ID Equipment &amp; Signal Lines Cheat Sheet</div>
        <div class="ojt-company-grid">
          <div class="ojt-company-card">
            <strong>Control Valve (FCV / LCV)</strong>
            <div class="caption">Bowtie symbol with actuator stem. Note fail position: <strong>FO</strong> (Fail Open, e.g., cooling water) vs <strong>FC</strong> (Fail Close, e.g., fuel gas).</div>
          </div>
          <div class="ojt-company-card">
            <strong>Bubble Mounting (ISA-5.1)</strong>
            <div class="caption">Plain circle = Field-mounted · Solid center line = Control Room (DCS) · Dashed line = Behind panel · Square around circle = Shared DCS/PLC display.</div>
          </div>
          <div class="ojt-company-card">
            <strong>Signal Line Types</strong>
            <div class="caption">Solid line = Process pipe · Dashed line = Electrical (4–20 mA) · Double cross-hatch = Pneumatic (3–15 psig) · Bubble-dash = Software/DCS data link.</div>
          </div>
          <div class="ojt-company-card">
            <strong>Pump &amp; Heat Exchanger</strong>
            <div class="caption">Circle + tangent discharge = Centrifugal Pump (P-101) · Circle with zigzag/S-line = Shell &amp; Tube HX (E-201) · Vertical tower w/ trays = Distillation (T-301).</div>
          </div>
        </div>
      </div>
    `;

    const updatePidUi = () => {
      const slot = body.querySelector('#pidResultSlot');
      if (slot) slot.innerHTML = renderPidResultHtml(decodeIsaTag(pidQuery));
      body.querySelectorAll('[data-pid-pre]').forEach((b) => {
        b.classList.toggle('is-active', pidQuery.trim().toUpperCase() === b.dataset.pidPre);
      });
    };
    body.querySelector('#pidTagInput')?.addEventListener('input', (e) => {
      pidQuery = e.target.value;
      updatePidUi();
    });
    body.querySelectorAll('[data-pid-pre]').forEach((b) => {
      b.addEventListener('click', () => {
        pidQuery = b.dataset.pidPre;
        const inp = body.querySelector('#pidTagInput');
        if (inp) inp.value = pidQuery;
        playFx('tap');
        updatePidUi();
      });
    });
  }

  function renderCapstoneEconHtml(econ) {
    if (econ.error) return `<div class="form-error-msg" role="alert">${esc(econ.error)}</div>`;
    return `<div class="berry-result-card">
      <div class="hero-kicker">After-Tax Plant Economics (25% Corporate Tax Reference)</div>
      <div class="result-big-row">
        <span class="result-big-num font-mono">${econ.roiPct.toFixed(1)}%</span>
        <span class="result-big-unit">Annual ROI</span>
      </div>
      <div class="result-sub-eq font-mono">Payback: ${Number.isFinite(econ.paybackYrs) ? `${econ.paybackYrs.toFixed(2)} yrs` : 'Not profitable'} · Break-Even: ${Number.isFinite(econ.breakEvenPct) ? `${econ.breakEvenPct.toFixed(1)}% capacity` : 'N/A'}</div>
      <div class="breakdown-row">
        <span class="chip-soft font-mono">Gross Profit: ${econ.grossProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
        <span class="chip-soft font-mono">Net Profit: ${econ.netProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
      </div>
    </div>`;
  }

  function renderCapstoneTool(body) {
    const doneCount = CAPSTONE_CHAPTERS.filter((c) => capState.checks?.[c.id]).length;
    const pct = Math.round((doneCount / CAPSTONE_CHAPTERS.length) * 100);
    const econ = computePlantEconomics(capState.econ || {});

    body.innerHTML = `
      <div class="surface-card stack-12">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
          <div>
            <div class="overline">RES331 · PROJ411 · 4th-Year Capstone</div>
            <div class="card-title">TUP 5-Chapter Research &amp; Plant Design Tracker</div>
          </div>
          <span class="chip-soft font-mono">${doneCount}/${CAPSTONE_CHAPTERS.length} (${pct}%)</span>
        </div>
        <div class="ojt-progress-track"><div class="ojt-progress-fill" style="width:${pct}%"></div></div>
        <div class="stack-8">
          ${CAPSTONE_CHAPTERS.map((ch) => {
            const checked = Boolean(capState.checks?.[ch.id]);
            return `<label class="ojt-doc-row ${checked ? 'is-done' : ''}" style="cursor:pointer;">
              <div class="row-gap-8">
                <input type="checkbox" data-cap-chk="${ch.id}" ${checked ? 'checked' : ''} />
                <div>
                  <strong>${esc(ch.label)}</strong>
                  <div class="caption">${esc(ch.hint)}</div>
                </div>
              </div>
            </label>`;
          }).join('')}
        </div>
      </div>

      <div class="surface-card stack-12">
        <div class="row-between" style="flex-wrap:wrap;gap:8px;">
          <div>
            <div class="overline">Proposal Builder</div>
            <div class="card-title">Capstone Title &amp; Problem Statement</div>
          </div>
          <div class="row-gap-6">
            <button id="capAskBibbleBtn" class="btn-secondary btn-xs" type="button">${iconSvg('sparkles', 13)}<span>Ask Bibble Critique</span></button>
            <button id="capExportDocxBtn" class="btn-primary btn-xs" type="button">${iconSvg('book', 13)}<span>Export → Word</span></button>
          </div>
        </div>
        <div class="stack-8">
          <label class="field-label"><span>Working Capstone Title</span>
            <input id="capTitleInput" class="bet-input" type="text" maxlength="180" value="${esc(capState.title)}" placeholder="e.g. Bioethanol Production from Rice Husk Hydrolysate via Batch Fermentation" />
          </label>
          <label class="field-label"><span>Feedstock / Process Scope</span>
            <input id="capFeedInput" class="bet-input" type="text" maxlength="160" value="${esc(capState.feedstock)}" placeholder="e.g. 500 kg/day agricultural waste, acid hydrolysis + distillation" />
          </label>
          <label class="field-label"><span>Statement of the Problem &amp; Objectives</span>
            <textarea id="capProbInput" class="bet-textarea" rows="3" maxlength="800" placeholder="State the industrial gap, target product spec, and measurable ChemE objectives…">${esc(capState.problem)}</textarea>
          </label>
        </div>
      </div>

      <div class="surface-card stack-12">
        <div>
          <div class="overline">Plant Design Feasibility (PHP / USD)</div>
          <div class="card-title">Plant Economics: ROI, Payback &amp; Break-Even</div>
        </div>
        <div class="ojt-form-grid">
          <label class="field-label"><span>Fixed Capital Cost (CAPEX)</span><input id="capCapex" class="bet-input font-mono" type="number" min="1" step="any" value="${esc(capState.econ?.capex || '15000000')}" /></label>
          <label class="field-label"><span>Annual Gross Revenue</span><input id="capRev" class="bet-input font-mono" type="number" min="1" step="any" value="${esc(capState.econ?.revenue || '12000000')}" /></label>
          <label class="field-label"><span>Annual Operating Cost (OPEX)</span><input id="capOpex" class="bet-input font-mono" type="number" min="0" step="any" value="${esc(capState.econ?.opex || '7200000')}" /></label>
        </div>
        <div id="capEconResultSlot">${renderCapstoneEconHtml(econ)}</div>
      </div>
    `;

    body.querySelectorAll('[data-cap-chk]').forEach((chk) => {
      chk.addEventListener('change', () => {
        if (!capState.checks) capState.checks = {};
        capState.checks[chk.dataset.capChk] = chk.checked;
        saveCapstoneState(capState);
        playFx('tap');
        render();
      });
    });

    const syncCapMeta = () => {
      capState.title = body.querySelector('#capTitleInput')?.value || '';
      capState.feedstock = body.querySelector('#capFeedInput')?.value || '';
      capState.problem = body.querySelector('#capProbInput')?.value || '';
      saveCapstoneState(capState);
    };
    ['capTitleInput', 'capFeedInput', 'capProbInput'].forEach((id) => {
      body.querySelector(`#${id}`)?.addEventListener('input', syncCapMeta);
    });

    ['capCapex', 'capRev', 'capOpex'].forEach((id) => {
      body.querySelector(`#${id}`)?.addEventListener('input', () => {
        capState.econ = {
          capex: body.querySelector('#capCapex')?.value || '',
          revenue: body.querySelector('#capRev')?.value || '',
          opex: body.querySelector('#capOpex')?.value || '',
        };
        saveCapstoneState(capState);
        const slot = body.querySelector('#capEconResultSlot');
        if (slot) slot.innerHTML = renderCapstoneEconHtml(computePlantEconomics(capState.econ));
      });
    });

    body.querySelector('#capAskBibbleBtn')?.addEventListener('click', () => {
      const t = (capState.title || '').trim();
      if (t.length < 6) {
        showToast('Enter a working Capstone Title (at least 6 characters) first!');
        return;
      }
      askBibble(
        `Critique my TUP BET Chemical Engineering Technology capstone proposal and suggest improvements to methodology, safety, and economics:\n\nTitle: ${t}\nScope/Feedstock: ${capState.feedstock || 'Not specified'}\nProblem/Objectives: ${capState.problem || 'Not specified'}`
      );
    });

    body.querySelector('#capExportDocxBtn')?.addEventListener('click', () => {
      const t = (capState.title || '').trim();
      if (t.length < 6) {
        showToast('Enter a working Capstone Title before exporting!');
        return;
      }
      const latestEcon = computePlantEconomics(capState.econ || {});
      const md = [
        `# Capstone Project Proposal Outline (PROJ411-T)`,
        '',
        `- **Working Title:** ${t}`,
        `- **Feedstock / Process Scope:** ${capState.feedstock || 'TBD'}`,
        `- **Chapter Progress:** ${doneCount}/${CAPSTONE_CHAPTERS.length} (${pct}%)`,
        '',
        `## Statement of the Problem & Objectives`,
        capState.problem || '_Add your objectives and industrial gap here._',
        '',
        `## Preliminary Plant Economics`,
        latestEcon.error
          ? '_Complete CAPEX/Revenue/OPEX inputs to populate economics._'
          : `- **CAPEX:** ${latestEcon.fci.toLocaleString()}\n- **Annual Revenue:** ${latestEcon.rev.toLocaleString()}\n- **Annual OPEX:** ${latestEcon.op.toLocaleString()}\n- **Net Profit (After 25% Tax):** ${latestEcon.netProfit.toLocaleString()}\n- **Simple ROI:** ${latestEcon.roiPct.toFixed(1)}%\n- **Payback Period:** ${Number.isFinite(latestEcon.paybackYrs) ? `${latestEcon.paybackYrs.toFixed(2)} years` : 'N/A'}\n- **Break-Even Capacity:** ${Number.isFinite(latestEcon.breakEvenPct) ? `${latestEcon.breakEvenPct.toFixed(1)}%` : 'N/A'}`,
      ].join('\n');
      exportDocument('docx', md, 'StudyBibble_Capstone_Proposal');
    });
  }

  return { render, getAvailableTools };
}
