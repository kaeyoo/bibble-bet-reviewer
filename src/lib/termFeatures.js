/**
 * StudyBibble v5.1 — Strict Year & Term Adaptive Feature Visibility Matrix
 * Ensures each student ONLY sees the tools, calculators, modules, and references
 * relevant to their selected Year & Term (zero overwhelm, clean progression).
 */

export const TERM_ORDER = [
  'first',  // 0: 1st Year · 1st Term
  'second', // 1: 1st Year · 2nd Term
  'third',  // 2: 1st Year · 3rd Term
  'y2t1',   // 3: 2nd Year · 1st Term (Thermo, OrgChem, Calc 2, MatBal)
  'y2t2',   // 4: 2nd Year · 2nd Term (PhysChem, Safety ISAF221, CAD, DE)
  'y2t3',   // 5: 2nd Year · 3rd Term (Unit Ops 1 Fluids/Heat, Biochem, EngEcon)
  'y3t1',   // 6: 3rd Year · 1st Term (Process Control PIC311, Instrumentation, Polymers, AI)
  'y3t2',   // 7: 3rd Year · 2nd Term (Unit Ops 2 Mass Transfer, Kinetics, Nuclear)
  'y3t3',   // 8: 3rd Year · 3rd Term (Waste/Wastewater, Energy/Boilers, Terotech, Research Methods)
  'y4t1',   // 9: 4th Year · 1st Term (Capstone Project PROJ411, Plant Design, OJT Prep)
  'y4t2',   // 10: 4th Year · 2nd Term (SIT-OJT-T · 720 Hours)
];

export function getTermIndex(termKey) {
  const idx = TERM_ORDER.indexOf(termKey);
  return idx >= 0 ? idx : 1;
}

/**
 * Returns the exact set of modules and engineering tools unlocked for a given Year & Term.
 * Strictly hides non-applicable tools per user preference.
 */
export function getTermFeatureAccess(termKey) {
  const idx = getTermIndex(termKey);
  const isOjtTerm = termKey === 'y4t2';
  const isFourthYear = idx >= 9; // y4t1 (prep) & y4t2 (active 720h)

  return {
    termIndex: idx,
    yearNumber: idx <= 2 ? 1 : idx <= 5 ? 2 : idx <= 8 ? 3 : 4,
    isOjtTerm,
    isFourthYear,

    // OJT Command Center: strictly visible ONLY in 4th Year (1st Term prep + 2nd Term 720h)
    showOjt: isFourthYear,

    // 3D Virtual Wet/Physics Lab: relevant in academic terms Y1–Y3 (hidden in Y4 Capstone/OJT to declutter)
    showVirtualLabs: idx <= 8,

    // Periodic Table: core across Y1–Y4 Term 1 (hidden in Y4 OJT plant-only term to keep Lab sleek)
    showPeriodic: !isOjtTerm,

    // 5 New Subject-Specific Engineering Tools (strictly gated by subject term)
    tools: {
      unitConverter: true,        // All Years 1–4 + OJT (SI <-> Imperial universal ChemE tool)
      steamPipeTables: idx >= 3,  // Y2 Term 1 (CHTH211 Thermo, Fluids, Unit Ops, Boilers, OJT)
      safetyHazop: idx >= 4,      // Y2 Term 2 (ISAF221 Industrial Safety, Waste, Nuclear, OJT)
      pidDecoder: idx >= 6,       // Y3 Term 1 (PIC311 Process Control, IPI311 Instrumentation, Plant Design, OJT)
      capstonePlanner: idx >= 8 && idx <= 9, // Y3 Term 3 (RES331 Research) & Y4 Term 1 (PROJ411 Capstone)
    },
  };
}

/**
 * Calculator visibility map by minimum term index (0 = Y1T1 .. 10 = Y4T2 OJT).
 * Strictly hides upper-year calculators from earlier-year students.
 */
export const CALC_MIN_TERM_INDEX = {
  // Core Year 1 Calculators (Y1T1–Y1T3)
  unitconv: 0,    // ChemE Unit Converter (SI <-> Imperial)
  molar: 0,       // Molar Mass & % Composition
  stoich: 0,      // Stoichiometry & Limiting Reagent
  gaslaw: 0,      // Ideal & Combined Gas Law
  balancer: 0,    // Chemical Equation Balancer
  dilution: 0,    // Molarity & Dilution (C1V1 = C2V2)
  ph: 1,          // pH, pOH & Weak Acid Solver (Y1T2 ACHE1A)
  buffer: 1,      // Henderson-Hasselbalch Buffer (Y1T2 ACHE1A)
  titration: 1,   // Titration Equivalence (Y1T2 ACHE1A)
  stats: 1,       // Lab Statistics & Dixon Q-Test (Y1T2 ACHE1A)
  beer: 2,        // Beer-Lambert UV-Vis (Y1T3 ICHE)
  electro: 2,     // Electrochemistry & Nernst (Y1T3 ICHE)
  kinematics: 1,  // Physics Kinematics (Y1T2 PHYS)
  circuits: 2,    // Ohm's Law & Power (Y1T3 PHYS)

  // Year 2 Calculators
  energy: 3,      // Thermo & Energy Balance (Y2T1 CHTH211)
  lmtd: 4,        // Heat Exchanger LMTD & Arrhenius (Y2T2 PCHE221 / Y2T3 Unit Ops)
  fluids: 5,      // Fluids, Reynolds & Pump Power (Y2T3 CHT131A Unit Ops 1)

  // Year 3–4 Calculators
  pid: 6,         // Process Control & PID Tuning (Y3T1 PIC311)
  nuclear: 7,     // Nuclear Decay & Half-Life (Y3T2 NUC321)
  envtero: 8,     // Wastewater BOD5 / Boiler / Terotech MTBF (Y3T3 CHWP/ETM/TERO)
};

export function isCalcVisibleForTerm(calcId, termKey) {
  const idx = getTermIndex(termKey);
  const minIdx = CALC_MIN_TERM_INDEX[calcId] ?? 0;
  // In Y4T2 OJT, focus on practical plant/QC calculators (hide introductory physics kinematics)
  if (termKey === 'y4t2' && (calcId === 'kinematics' || calcId === 'circuits')) {
    return false;
  }
  return idx >= minIdx;
}

export function isTermWithinScope(itemTerm, currentTerm) {
  if (!itemTerm || itemTerm === 'all' || itemTerm === 'custom') return true;
  const curIdx = getTermIndex(currentTerm);
  const itIdx = TERM_ORDER.indexOf(itemTerm);
  if (itIdx < 0) return true;
  return itIdx <= curIdx;
}

/**
 * Dictionary category minimum term index so Y1 students don't see Nuclear/OJT/PID jargon yet.
 */
export const DICT_CAT_MIN_TERM_INDEX = {
  all: 0,
  chem: 0,       // Analytical, Org & P-Chem (Y1+)
  balances: 3,   // Balances & Thermo (Y2T1+)
  safety: 4,     // Safety, Laws & Tero (Y2T2 ISAF221+)
  unitops: 5,    // Unit Ops (Y2T3+)
  control: 6,    // Process Control (Y3T1 PIC311+)
  materials: 6,  // Polymers & Materials (Y3T1+)
  env: 7,        // Waste, Bio & Nuclear (Y3T2+)
  ojt: 9,        // AI, Code & OJT (Y4+)
};

export function isDictCategoryVisibleForTerm(cat, termKey) {
  const idx = getTermIndex(termKey);
  const minIdx = DICT_CAT_MIN_TERM_INDEX[cat] ?? 0;
  return idx >= minIdx;
}
