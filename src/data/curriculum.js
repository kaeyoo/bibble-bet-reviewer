import {
  FIRST_TERM,
  FIRST_TERM_QUIZ,
  FIRST_TERM_FORMULAS,
} from './first-term-data.js';
import { ALL_RESOURCES as YEAR1_RESOURCES } from './all-resources-data.js';
import {
  YEARS_2_TO_4_CURRICULUM,
  YEARS_2_TO_4_FORMULAS,
  YEARS_2_TO_4_QUIZ,
  YEARS_2_TO_4_DAILY_QUESTS,
} from './years2to4-data.js';
import { YEARS_2_TO_4_RESOURCES } from './years2to4-resources.js';

export function cleanValue(val) {
  if (val == null) return '—';
  const s = String(val).trim();
  if (!s || s === 'CONFIRM') return '—';
  if (s.startsWith('CONFIRM')) return 'Foundation Mathematics';
  return s.replace(/\s*\(CONFIRM\)/g, '').replace(/\bCONFIRM\b/g, '—');
}

export const SPRITES = {
  // Original 6 core sprites
  welcome: '/sprites/bibble_welcome_flask.png',
  side_eye: '/sprites/bibble_side_eye.png',
  panic: '/sprites/bibble_opera_panic.png',
  celebrate: '/sprites/bibble_celebrate_berries.png',
  thinking: '/sprites/bibble_thinking_goggles.png',
  sleepy: '/sprites/bibble_sleepy_break.png',
  // Group 1: Periodic table category hosts (A1–A10)
  balloon: '/sprites/bibble_balloon_float.webp',
  spark: '/sprites/bibble_spark_startled.webp',
  magnifier: '/sprites/bibble_magnifier_detective.webp',
  metal: '/sprites/bibble_metal_ingot.webp',
  crystal: '/sprites/bibble_crystal_gaze.webp',
  leaf: '/sprites/bibble_leaf_breath.webp',
  chalk: '/sprites/bibble_chalk_bones.webp',
  stardust: '/sprites/bibble_stardust_sparkle.webp',
  glow_vial: '/sprites/bibble_glow_vial.webp',
  atom: '/sprites/bibble_atom_hug.webp',
  // Group 2: Virtual Lab assistant (A11–A15)
  lab_coat: '/sprites/bibble_lab_coat.webp',
  burette: '/sprites/bibble_burette_titration.webp',
  pouring: '/sprites/bibble_burette_titration.webp',
  safety_stop: '/sprites/bibble_safety_stop.webp',
  lab_success: '/sprites/bibble_lab_success.webp',
  // Group 3: v5.0 Years 2–4, Dictionary & OJT Companion sprites
  ojt_hardhat: '/sprites/bibble_ojt_hardhat.webp',
  process_control: '/sprites/bibble_process_control.webp',
  capstone_grad: '/sprites/bibble_capstone_grad.webp',
  scholar_dict: '/sprites/bibble_scholar_dict.webp',
  tour_guide: '/sprites/bibble_tour_guide.webp',
  // Group 4: Dashboard, study & app states
  trophy: '/sprites/bibble_celebrate_berries.png',
  lantern: '/sprites/bibble_spark_startled.webp',
  books: '/sprites/bibble_scholar_dict.webp',
  flashcards: '/sprites/bibble_welcome_flask.png',
  exam_clock: '/sprites/bibble_thinking_goggles.png',
  telescope: '/sprites/bibble_magnifier_detective.webp',
  nap_book: '/sprites/bibble_sleepy_break.png',
  unplugged: '/sprites/bibble_side_eye.png',
};

export const ACADEMIC_YEARS = [
  {
    id: 'y1',
    label: '1st Year',
    shortLabel: 'Year 1',
    badge: 'Foundation Lab Fairy',
    terms: [
      { key: 'first', label: '1st Term' },
      { key: 'second', label: '2nd Term' },
      { key: 'third', label: '3rd Term' },
    ],
  },
  {
    id: 'y2',
    label: '2nd Year',
    shortLabel: 'Year 2',
    badge: 'Process Apprentice',
    terms: [
      { key: 'y2t1', label: '1st Term' },
      { key: 'y2t2', label: '2nd Term' },
      { key: 'y2t3', label: '3rd Term' },
    ],
  },
  {
    id: 'y3',
    label: '3rd Year',
    shortLabel: 'Year 3',
    badge: 'Control & Plant Tech',
    terms: [
      { key: 'y3t1', label: '1st Term' },
      { key: 'y3t2', label: '2nd Term' },
      { key: 'y3t3', label: '3rd Term' },
    ],
  },
  {
    id: 'y4',
    label: '4th Year',
    shortLabel: 'Year 4',
    badge: 'Capstone & OJT Senior',
    terms: [
      { key: 'y4t1', label: '1st Term' },
      { key: 'y4t2', label: '2nd Term · OJT (720h)' },
    ],
  },
];

export const ALL_TERM_KEYS = ACADEMIC_YEARS.flatMap((y) => y.terms.map((t) => t.key));

export function getYearForTerm(termKey) {
  return ACADEMIC_YEARS.find((y) => y.terms.some((t) => t.key === termKey)) || ACADEMIC_YEARS[0];
}

export function getElementSpritePath(z, symbol) {
  const num = String(z).padStart(3, '0');
  const sym = String(symbol || '').toLowerCase();
  return `/sprites/elements/bibble-el-${num}-${sym}.webp`;
}

export const MOODS = {
  welcome: { pill: 'Ready to study', sound: 'poke' },
  thinking: { pill: 'Lab goggles on', sound: 'tap' },
  celebrate: { pill: 'Yip-a-loo!', sound: 'happy' },
  side_eye: { pill: 'Side-eye check', sound: 'wrong' },
  panic: { pill: 'Math panic', sound: 'panic' },
  sleepy: { pill: 'Hydration break', sound: 'poke' },
};

const CLEAN_FIRST_TERM = {
  ...FIRST_TERM,
  name: '1st Year · 1st Term',
  shortName: '1st Term',
  year: 'y1',
  yearLabel: '1st Year',
  unitsBadge: cleanValue(FIRST_TERM.unitsBadge),
  companion: {
    sprite: 'welcome',
    persona: 'Freshman Lab Fairy',
    headline: 'Welcome to 1st Year — Let’s Build Your ChemE Foundations!',
    tagline: 'Stoichiometry, foundation math, and your very first lab coat — Bibble’s right beside you!',
    milestone: 'Freshman Start: Master Stoichiometry & Lab Safety',
  },
  subjects: FIRST_TERM.subjects.map((s) => ({
    ...s,
    title: cleanValue(s.title),
    units: cleanValue(s.units),
    prereq: cleanValue(s.prereq),
  })),
};

export const CURRICULUM = {
  first: CLEAN_FIRST_TERM,
  second: {
    name: '1st Year · 2nd Term',
    shortName: '2nd Term',
    year: 'y1',
    yearLabel: '1st Year',
    heading: '1st Year · 2nd Term Subjects',
    unitsBadge: '1st Year · 16 Units (+3 NSTP)',
    companion: {
      sprite: 'lab_coat',
      persona: 'Analytical Bench Mate',
      headline: 'Welcome Back! Titration, Calculus & Physics Time!',
      tagline: 'Buffers, derivatives, and projectile motion — grab your burette and let’s ace 2nd Term!',
      milestone: '1st Year Core: Analytical Chem 1 & Calculus 1',
    },
    announcement:
      '1st Year, 2nd Term! 6 subjects: Analytical Chem 1 (Lec & Lab), Calculus 1, Physics (Lec & Lab), PATHFIT 2, Purposive Comm, NSTP 2.',
    quickChips: [
      { label: 'Upload notes → Quiz!', text: 'open upload' },
      { label: 'Quiz me!', text: 'quiz me' },
      { label: 'pH of 0.1 M acetic acid', text: 'pH of 0.1 M acetic acid' },
      { label: 'Explain the chain rule', text: 'Explain the chain rule' },
      { label: 'Projectile range at 20 m/s and 30°', text: 'Projectile range at 20 m/s and 30 deg' },
      { label: 'What is a buffer?', text: 'What is a buffer?' },
    ],
    subjects: [
      {
        code: 'ACHE1A-T',
        labCode: 'ACHE1AL-T',
        short: 'Analytical Chem 1',
        title: 'Analytical Chemistry with Instrumentation 1 (Lec & Lab)',
        units: '2u Lec + 1u Lab',
        prereq: 'CHET-T, CHETL-T',
        notes: [
          'Solution prep: Molarity (M), Normality (N), ppm (mg/L), and dilution C₁V₁ = C₂V₂.',
          'Error & Lab Stats: Accuracy (%Error) vs Precision (SD, %RSD); Q-test for outliers.',
          'Acid-Base Equilibria: Weak acid pH via Ka, Henderson-Hasselbalch buffers, and titration curves.',
          'Gravimetric Analysis: Gravimetric factor (GF), digestion, washing, and constant weight.',
        ],
        cards: [
          {
            q: 'What is the difference between equivalence point and endpoint in titration?',
            a: 'Equivalence point is the theoretical stoichiometric point where mol H⁺ = mol OH⁻. Endpoint is when the indicator physically changes color.',
          },
          {
            q: 'Write the Henderson–Hasselbalch equation for an acidic buffer.',
            a: 'pH = pKₐ + log₁₀([A⁻] / [HA]). Maximum buffer capacity occurs when pH = pKₐ ([A⁻] = [HA]).',
          },
          {
            q: 'How do you express 1 ppm in dilute aqueous solutions?',
            a: '1 ppm ≈ 1 mg solute per 1 L solution (or 1 µg/mL).',
          },
        ],
      },
      {
        code: 'MATH1-T',
        short: 'Calculus 1',
        title: 'Calculus 1',
        units: '3 Units',
        prereq: 'FEM-T',
        notes: [
          'Limits & Continuity: Indeterminate forms (0/0), L’Hôpital’s Rule, vertical/horizontal asymptotes.',
          'Differentiation Rules: Power, Product, Quotient, Chain Rule, trig, exp (eˣ), and ln(x).',
          'Implicit Differentiation & Related Rates: Differentiate with respect to time t for tank levels or motion.',
          'Applications: Critical numbers (f’(x)=0), concavity (f’’(x)), optimization max/min problems.',
        ],
        cards: [
          {
            q: 'State the Chain Rule for d/dx [f(g(x))].',
            a: 'f’(g(x)) · g’(x) — derivative of the outer function (keeping inner untouched) times derivative of the inner function!',
          },
          {
            q: 'What is d/dx [ln(u)]?',
            a: '(1 / u) · (du/dx). Always multiply by the derivative of the inside!',
          },
          {
            q: 'How does the Second Derivative Test identify a local minimum?',
            a: 'If f’(c) = 0 and f’’(c) > 0 (concave up like a cup), x = c is a local minimum.',
          },
        ],
      },
      {
        code: 'PHYSTECH-T',
        labCode: 'PHYSTECHL-T',
        short: 'Physics',
        title: 'Physics for Engineering Technologist (Lec & Lab)',
        units: '3u Lec + 1u Lab',
        prereq: 'FEM-T',
        notes: [
          'Vectors & Kinematics: Component resolution (vₓ = v cos θ, vᵧ = v sin θ) and 2D projectile motion.',
          'Newton’s Laws & Friction: Free-body diagrams, static (fₛ ≤ µₛN) vs kinetic friction (fₖ = µₖN).',
          'Work, Energy & Power: W = F·d·cos θ, KE = ½mv², PE = mgh, conservation of mechanical energy.',
          'Fluids & Heat: Hydrostatic pressure P = P₀ + ρgh, Q = mcΔT, and Ohm’s Law V = IR.',
        ],
        cards: [
          {
            q: 'At what launch angle θ (on level ground, no air drag) is projectile horizontal range maximized?',
            a: 'θ = 45°, because sin(2θ) = sin(90°) = 1 in R = v₀²·sin(2θ)/g.',
          },
          {
            q: 'What is the horizontal acceleration aₓ of an ideal projectile in flight?',
            a: 'aₓ = 0 m/s² (constant horizontal velocity). Gravity only accelerates downward (aᵧ = −9.81 m/s²).',
          },
          {
            q: 'State the formula for hydrostatic gauge pressure at depth h.',
            a: 'P_gauge = ρ·g·h (in Pascals when ρ is kg/m³, g = 9.81 m/s², h in meters).',
          },
        ],
      },
      {
        code: 'PATHFIT2-T',
        short: 'PATHFIT 2',
        title: 'Physical Activities Towards Health and Fitness 2: Exercise-based Fitness Activities',
        units: '2 Units',
        prereq: 'PATHFIT1-T',
        notes: [
          'FITT Principle: Frequency, Intensity, Time, and Type for progressive exercise programming.',
          'Target Heart Rate (Karvonen): THR = [(MHR − RHR) × %Intensity] + RHR, where MHR = 220 − Age.',
          'Energy Systems: ATP-PCr (explosive <10s), Glycolytic (anaerobic), Oxidative (aerobic endurance).',
          'Safety: Dynamic warm-up before workouts, static stretching during cool-down, hydration.',
        ],
        cards: [
          {
            q: 'What does the FITT acronym stand for?',
            a: 'Frequency (how often), Intensity (how hard), Time (how long), and Type (kind of activity).',
          },
          {
            q: 'What is the Karvonen formula for Target Heart Rate?',
            a: 'THR = [(220 − Age − Resting HR) × Intensity] + Resting HR.',
          },
          {
            q: 'Which stretching type is recommended BEFORE an intense workout?',
            a: 'Dynamic stretching (active controlled movement) to warm joints and increase blood flow.',
          },
        ],
      },
      {
        code: 'GEC5-T',
        short: 'Purposive Comm',
        title: 'Purposive Communication',
        units: '3 Units',
        prereq: 'None',
        notes: [
          'Communication Models: Linear (Shannon-Weaver, Lasswell), Interactive (Schramm), Transactional (Barnlund).',
          'Registers & Varieties: Frozen, Formal, Consultative, Casual, Intimate; World Englishes.',
          'Multimodal Texts: Combining linguistic, visual, audio, gestural, and spatial modes ethically.',
          'Technical Workplace Writing: Engineering memos, lab/incident reports, executive summaries, citations.',
        ],
        cards: [
          {
            q: 'What element did the Shannon–Weaver model famously introduce?',
            a: 'Noise — any physical, psychological, or semantic interference that distorts a signal between sender and receiver.',
          },
          {
            q: 'Name the 5 language registers (Joos).',
            a: 'Frozen, Formal, Consultative, Casual, and Intimate.',
          },
          {
            q: 'What makes a technical lab report effective?',
            a: 'Objectivity, precise quantitative data with units, clear IMRaD structure, and concise clarity.',
          },
        ],
      },
      {
        code: 'NSTP2-T',
        short: 'NSTP 2 (CWTS2)',
        title: 'National Service Training Program 2 (NS2/CWTS2)',
        units: '(3) Units',
        prereq: 'NSTP1-T',
        notes: [
          'RA 9163 (NSTP Act of 2001): Civic Welfare Training Service (CWTS) focuses on community health, environment, education, and safety.',
          'Community Immersion: Needs assessment, participatory planning, project proposal & budgeting.',
          'DRRM (RA 10121): Prevention/Mitigation, Preparedness, Response, and Rehabilitation/Recovery.',
          'Documentation: Attendance logs, reflection journals, post-activity evaluation reports.',
        ],
        cards: [
          {
            q: 'What Philippine law established the NSTP program?',
            a: 'Republic Act No. 9163 — the National Service Training Program (NSTP) Act of 2001.',
          },
          {
            q: 'What are the 3 components of NSTP under RA 9163?',
            a: 'ROTC (Reserve Officers’ Training Corps), LTS (Literacy Training Service), and CWTS (Civic Welfare Training Service).',
          },
          {
            q: 'Name the 4 thematic pillars of Philippine DRRM.',
            a: 'Disaster Prevention & Mitigation, Preparedness, Response, and Rehabilitation & Recovery.',
          },
        ],
      },
    ],
  },
  third: {
    name: '1st Year · 3rd Term',
    shortName: '3rd Term',
    year: 'y1',
    yearLabel: '1st Year',
    heading: '1st Year · 3rd Term Subjects',
    unitsBadge: '1st Year · 17 Units',
    companion: {
      sprite: 'crystal',
      persona: 'Spectroscopy & CAD Explorer',
      headline: '1st Year Finale: UV-Vis, Organic 1, Materials & CAD!',
      tagline: 'Beer–Lambert curves, crystal lattices, and AutoCAD blueprints — ready to level up to 2nd Year!',
      milestone: '1st Year Finale: Instrumentation & Organic Foundations',
    },
    announcement:
      '1st Year, 3rd Term unlocked! 7 subjects: Analytical Chem 2 (Lec & Lab), Calculus 2, Organic Chem 1 (Lec & Lab), Materials Science (FMSE), CAD Lab, Art Appreciation, PATHFIT 3!',
    quickChips: [
      { label: 'Upload notes → Quiz!', text: 'open upload' },
      { label: 'Quiz me!', text: 'quiz me' },
      { label: 'Beer-Lambert law?', text: 'Explain Beer-Lambert law' },
      { label: 'IHD of C6H6', text: 'IHD of C6H6' },
      { label: 'BCC vs FCC packing?', text: 'Compare BCC and FCC crystal structures' },
      { label: 'AutoCAD shortcuts', text: 'AutoCAD essential shortcuts' },
    ],
    subjects: [
      {
        code: 'ACHE2A-T',
        labCode: 'ACHE2AL-T',
        short: 'Analytical Chem 2',
        title: 'Analytical Chemistry with Instrumentation 2 (Lec & Lab)',
        units: '2u Lec + 1u Lab',
        prereq: 'ACHE1A-T, ACHE1AL-T',
        notes: [
          'UV-Vis Spectrophotometry: Beer-Lambert Law A = ε·b·c, %T = 10^(-A) × 100%, calibration curves.',
          'Complexometric & Redox Titrations: EDTA (1:1 metal chelation), Nernst Equation E = E° − (0.05916/n)log Q.',
          'Electrochemistry & Potentiometry: Glass pH electrodes, reference electrodes (SCE, Ag/AgCl).',
          'Chromatography (GC & HPLC): Retention factor k’ = (tᵣ−tₘ)/tₘ, Resolution Rₛ, Theoretical Plates N.',
        ],
        cards: [
          {
            q: 'State the Beer–Lambert Law and its variables.',
            a: 'A = ε · b · c, where A = absorbance (unitless), ε = molar absorptivity (L/mol·cm), b = path length (cm), c = concentration (mol/L).',
          },
          {
            q: 'What is the stoichiometry of EDTA reacting with almost all metal ions (M²⁺/M³⁺)?',
            a: 'Always 1:1 (one hexadentate EDTA ligand binds one metal ion regardless of metal charge!).',
          },
          {
            q: 'If a sample has 10% transmittance (%T = 10%), what is its absorbance A?',
            a: 'A = −log₁₀(0.10) = 1.00.',
          },
        ],
      },
      {
        code: 'MATH2-T',
        short: 'Calculus 2',
        title: 'Calculus 2',
        units: '3 Units',
        prereq: 'MATH1-T',
        notes: [
          'Integration Techniques: u-substitution, Integration by Parts (∫u dv = uv − ∫v du, LIATE rule), trig sub, partial fractions.',
          'Applications of Definite Integrals: Area between curves, volumes by Disk/Washer & Cylindrical Shells.',
          'Improper Integrals: Infinite limits or discontinuities evaluated as limits.',
          'Sequences & Infinite Series: Geometric, p-series, Ratio Test, Taylor & Maclaurin series.',
        ],
        cards: [
          {
            q: 'What is the LIATE priority order for picking "u" in Integration by Parts?',
            a: 'Logarithmic, Inverse trig, Algebraic, Trigonometric, Exponential.',
          },
          {
            q: 'When does a p-series Σ (1 / nᵖ) converge?',
            a: 'It converges if and only if p > 1 (diverges for p ≤ 1, including harmonic series p = 1).',
          },
          {
            q: 'State the Disk Method formula for volume rotated around the x-axis.',
            a: 'V = π ∫ₐᵇ [R(x)]² dx.',
          },
        ],
      },
      {
        code: 'OCHE131-LEC-T',
        labCode: 'OCHE131-LAB-T',
        short: 'Organic Chem 1',
        title: 'Organic Chemistry 1 (Lec & Lab)',
        units: '2u Lec + 1u Lab',
        prereq: 'None listed',
        notes: [
          'Bonding & Hybridization: sp³ (tetrahedral 109.5°), sp² (trigonal planar 120°), sp (linear 180°).',
          'Functional Groups & IUPAC Naming: Alkanes, alkenes, alkynes, alcohols, ethers, aldehydes, ketones, carboxylic acids, esters, amines.',
          'Stereochemistry & IHD: Degree of Unsaturation IHD = (2C+2+N−H−X)/2, R/S Cahn-Ingold-Prelog, E/Z.',
          'Lab Techniques: Melting point purity, recrystallization, simple/fractional distillation, liquid-liquid extraction.',
        ],
        cards: [
          {
            q: 'What hybridization and bond angle does a carbon in a C=C double bond have?',
            a: 'sp² hybridized, trigonal planar geometry, ~120° bond angle (1 σ bond + 1 π bond).',
          },
          {
            q: 'What does an IHD (Degree of Unsaturation) of 4 typically suggest?',
            a: 'A benzene ring (1 ring + 3 double bonds = 4 degrees of unsaturation)!',
          },
          {
            q: 'How do impurities affect the melting point of an organic solid in lab?',
            a: 'Impurities LOWER the melting point and BROADEN the melting point range.',
          },
        ],
      },
      {
        code: 'FMSE-T',
        short: 'Materials Science',
        title: 'Fundamental Materials Science and Engineering',
        units: '3 Units',
        prereq: 'None listed',
        notes: [
          'Crystal Structures: SC (APF 0.52), BCC (2 atoms/cell, APF 0.68), FCC (4 atoms/cell, APF 0.74), HCP (APF 0.74).',
          'Theoretical Density: ρ = (n · A) / (V_c · N_A), where N_A = 6.022×10²³ atoms/mol.',
          'Mechanical Behavior: Stress σ = F/A₀, Strain ε = ΔL/L₀, Hooke’s Law σ = E·ε, Yield Strength, UTS, Ductility (%EL).',
          'Diffusion & Phase Diagrams: Fick’s Laws, Lever Rule W_L = (C_α − C₀)/(C_α − C_L), Iron-Carbon basics.',
        ],
        cards: [
          {
            q: 'Compare atoms per unit cell and APF for BCC vs FCC.',
            a: 'BCC: 2 atoms/cell, APF = 0.68 (68%). FCC: 4 atoms/cell, APF = 0.74 (74% close-packed).',
          },
          {
            q: 'What does Young’s Modulus (E) measure on a stress–strain curve?',
            a: 'Material stiffness — the slope of the linear elastic region (E = σ / ε).',
          },
          {
            q: 'What is the Lever Rule used for on a binary phase diagram?',
            a: 'Calculating the mass fraction of each coexisting phase in a two-phase region.',
          },
        ],
      },
      {
        code: 'CAD1L-T',
        short: 'CAD Lab',
        title: 'Computer Aided Drafting (Lab)',
        units: '1 Unit',
        prereq: 'None',
        notes: [
          'Core Draw Commands: LINE (L), PLINE (PL), CIRCLE (C), ARC (A), RECTANG (REC), POLYGON (POL), HATCH (H).',
          'Core Modify Commands: OFFSET (O), TRIM (TR), EXTEND (EX), FILLET (F), CHAMFER (CHA), MIRROR (MI), ARRAY (AR), SCALE (SC).',
          'Precision Aids: OSNAP (F3), ORTHO (F8), Polar Tracking (F10), Relative Polar coords (@distance<angle).',
          'Projections & Layouts: 1st-angle vs 3rd-angle orthographic views, Layers, Dimension styles (DIMSTYLE), Viewport scales.',
        ],
        cards: [
          {
            q: 'What AutoCAD function keys toggle OSNAP and ORTHO mode?',
            a: 'F3 toggles Object Snap (OSNAP); F8 toggles Ortho mode (strictly 90° horizontal/vertical lines).',
          },
          {
            q: 'How do you type a relative polar coordinate 50 units long at 45° in AutoCAD?',
            a: '@50<45 (the @ symbol means relative to the last point!).',
          },
          {
            q: 'What is the difference between LINE (L) and PLINE (PL)?',
            a: 'LINE creates separate individual segments; PLINE creates a single continuous polyline object.',
          },
        ],
      },
      {
        code: 'GEC6-T',
        short: 'Art Appreciation',
        title: 'Art Appreciation',
        units: '3 Units',
        prereq: 'None',
        notes: [
          'Assumptions of Art: Art is universal, cultural, not nature, and involves human experience.',
          'Elements & Principles: Line, shape, color, texture, space, value; Balance, contrast, rhythm, emphasis, unity.',
          'Philippine Heritage: National Artists (Amorsolo, Luna, Hidalgo, Tolentino) & GAMABA (Manlilikha ng Bayan).',
          'Soul-Making & Critique: Feldman’s 4-step art critique (Describe, Analyze, Interpret, Judge).',
        ],
        cards: [
          {
            q: 'What are the 4 steps of Feldman’s Art Criticism method?',
            a: '1) Description, 2) Analysis, 3) Interpretation, 4) Judgment.',
          },
          {
            q: 'What does GAMABA stand for in Philippine Art Appreciation?',
            a: 'Gawad sa Manlilikha ng Bayan (National Living Treasures Award for traditional folk artists).',
          },
          {
            q: 'Who painted the iconic "Spoliarium"?',
            a: 'Juan Luna (1884), awarded the gold medal at the Exposición Nacional de Bellas Artes in Madrid.',
          },
        ],
      },
      {
        code: 'PATHFIT3-T',
        short: 'PATHFIT 3',
        title: 'Physical Activities Towards Health and Fitness 3: Menu of Dances',
        units: '2 Units',
        prereq: 'None listed',
        notes: [
          'Fundamental Positions: The 5 basic arm and feet positions in Philippine folk dance.',
          'Time Signatures: 2/4 (Tinikling/Polka/Touch Step), 3/4 (Waltz/Mazurka/Cariñosa), 4/4 (Modern/Ballroom).',
          'Dance Terms: Kumintang (wrist turn), Sarok (cross-foot bow), Hayon-hayon (forearm front/back), Salok.',
          'Rhythm & Conditioning: Musicality, posture alignment, spatial awareness, and aerobic dance choreography.',
        ],
        cards: [
          {
            q: 'In Philippine folk dance, what is "Kumintang"?',
            a: 'Moving the hand from the wrist either clockwise or counterclockwise—an iconic graceful Filipino gesture.',
          },
          {
            q: 'What time signature is used for Cariñosa and Waltz steps?',
            a: '3/4 time signature (counted 1, 2, 3 per measure).',
          },
          {
            q: 'Describe "Hayon-hayon" in Philippine folk dance.',
            a: 'Placing one forearm in front and the other at the back of the waist.',
          },
        ],
      },
    ],
  },
  ...YEARS_2_TO_4_CURRICULUM,
};

const SECOND_THIRD_FORMULAS = [
  { term: 'second', subj: 'ACHE1A-T', name: 'Weak Acid pH (Quadratic)', expr: 'Ka = [H⁺]² / (C₀ − [H⁺])  |  pH = −log₁₀[H⁺]', tip: 'Use exact quadratic when [H⁺]/C₀ > 5%!' },
  { term: 'second', subj: 'ACHE1A-T', name: 'Henderson–Hasselbalch Buffer', expr: 'pH = pKa + log₁₀([A⁻] / [HA])', tip: 'Optimal buffer range: pKa ± 1' },
  { term: 'second', subj: 'ACHE1AL-T', name: 'Dilution & Titration', expr: 'C₁V₁ = C₂V₂  |  N₁V₁ = N₂V₂', tip: 'Keep V₁ and V₂ in matching volume units (mL or L).' },
  { term: 'second', subj: 'ACHE1AL-T', name: 'Sample SD & %RSD', expr: 's = √[ Σ(xᵢ − x̄)² / (n − 1) ]  |  %RSD = (s / x̄) × 100%', tip: 'Measures lab precision (repeatability).' },
  { term: 'third', subj: 'ACHE2A-T', name: 'Beer–Lambert Law (UV-Vis)', expr: 'A = ε · b · c  |  A = −log₁₀(T) = 2 − log₁₀(%T)', tip: 'Valid for dilute, monochromatic, non-scattering solutions.' },
  { term: 'third', subj: 'ACHE2A-T', name: 'Nernst Equation (25°C)', expr: 'E = E° − (0.05916 / n) · log₁₀(Q)', tip: 'Essential for potentiometry and redox titrations.' },
  { term: 'third', subj: 'ACHE2A-T', name: 'Chromatography k’ & Plates N', expr: 'k’ = (tᵣ − tₘ) / tₘ  |  N = 16 · (tᵣ / W)²', tip: 'Higher N = sharper peaks & better separation.' },
  { term: 'second', subj: 'MATH1-T', name: 'Chain & Quotient Rules', expr: '(f∘g)’ = f’(g(x))·g’(x)  |  (u/v)’ = (v·u’ − u·v’) / v²', tip: 'Never forget the inner derivative g’(x)!' },
  { term: 'third', subj: 'MATH2-T', name: 'Integration by Parts (LIATE)', expr: '∫ u dv = u·v − ∫ v du', tip: 'LIATE: Log, Inverse trig, Algebraic, Trig, Exp.' },
  { term: 'second', subj: 'PHYSTECH-T', name: 'Projectile Motion (Level)', expr: 'R = (v₀²·sin 2θ)/g  |  H = (v₀²·sin²θ)/(2g)  |  T = (2v₀·sin θ)/g', tip: 'Convert θ from degrees to radians in calculators/code.' },
  { term: 'second', subj: 'PHYSTECH-T', name: 'Energy, Pressure & Ohm’s Law', expr: 'KE = ½mv²  |  P = ρgh  |  V = I·R', tip: '1 Joule = 1 N·m = 1 kg·m²/s².' },
  { term: 'third', subj: 'OCHE131-LEC-T', name: 'Degree of Unsaturation (IHD)', expr: 'IHD = (2C + 2 + N − H − X) / 2', tip: 'Each ring or π bond adds +1 (benzene = 4).' },
  { term: 'third', subj: 'FMSE-T', name: 'Stress, Strain & Crystal Density', expr: 'σ = F/A₀  |  ε = ΔL/L₀  |  ρ = (n·A) / (V_c·N_A)', tip: '1 MPa = 1 N/mm² (huge shortcut!).' },
  { term: 'third', subj: 'FMSE-T', name: 'Binary Phase Lever Rule', expr: 'W_α = (C_β − C₀) / (C_β − C_α)', tip: 'Opposite lever arm divided by total tie-line length.' },
  { term: 'third', subj: 'CAD1L-T', name: 'AutoCAD Top Shortcuts', expr: 'L (Line) · PL (Pline) · O (Offset) · TR (Trim) · F (Fillet) · MI (Mirror) · F3 (OSNAP) · F8 (ORTHO)', tip: 'Use @dist<angle for relative polar lines!' },
  { term: 'second', subj: 'PATHFIT2-T', name: 'Karvonen Target Heart Rate', expr: 'THR = [(220 − Age − RHR) × Intensity] + RHR', tip: 'Aerobic zone is typically 60%–80%.' },
];

export const FORMULAS = [
  ...FIRST_TERM_FORMULAS.map((f) => ({ term: 'first', ...f })),
  ...SECOND_THIRD_FORMULAS,
  ...YEARS_2_TO_4_FORMULAS,
];

export const BUILTIN_QUIZZES = [
  ...FIRST_TERM_QUIZ,
  { term: 'second', subj: 'ACHE1A-T', q: 'Which combination creates an effective acid–base buffer solution?', opts: ['Strong acid (HCl) + NaCl', 'Weak acid (CH₃COOH) + its conjugate base (CH₃COONa)', 'Strong acid (HCl) + strong base (NaOH)', 'Pure distilled water + KCl'], ans: 1, exp: 'A buffer requires a weak acid/base paired with its conjugate salt to neutralize added H⁺ or OH⁻.' },
  { term: 'second', subj: 'ACHE1A-T', q: 'What volume of 2.0 M HCl stock is needed to prepare 500 mL of 0.20 M HCl?', opts: ['25 mL', '50 mL', '100 mL', '200 mL'], ans: 1, exp: 'Using C₁V₁ = C₂V₂: V₁ = (0.20 × 500) / 2.0 = 50 mL.' },
  { term: 'second', subj: 'ACHE1A-T', q: 'In analytical chemistry lab statistics, %RSD (Relative Standard Deviation) primarily measures:', opts: ['Accuracy', 'Precision (repeatability)', 'Sensitivity', 'Detection limit'], ans: 1, exp: 'SD and %RSD measure how tightly grouped replicate measurements are (precision).' },
  { term: 'second', subj: 'MATH1-T', q: 'Using the Chain Rule, what is the derivative of y = sin(3x²)?', opts: ['cos(3x²)', '6x · cos(3x²)', '3x² · cos(3x²)', '−6x · cos(3x²)'], ans: 1, exp: 'Outer derivative is cos(3x²), multiplied by inner derivative d/dx(3x²) = 6x → 6x·cos(3x²).' },
  { term: 'second', subj: 'MATH1-T', q: 'If f’(c) = 0 and f’’(c) < 0 at a critical point c, then x = c is a:', opts: ['Local minimum', 'Local maximum', 'Inflection point', 'Vertical asymptote'], ans: 1, exp: 'f’’(c) < 0 means concave down, so the flat tangent at c sits at a local maximum!' },
  { term: 'second', subj: 'PHYSTECH-T', q: 'A projectile is launched at 20 m/s at 30° on level ground (g = 9.81 m/s²). What is its horizontal range R?', opts: ['17.66 m', '20.39 m', '35.31 m', '40.77 m'], ans: 2, exp: 'R = v₀²·sin(2θ)/g = (400 × sin 60°)/9.81 ≈ 35.31 m.' },
  { term: 'second', subj: 'PHYSTECH-T', q: 'At maximum height of a projectile’s trajectory, what is its vertical velocity vᵧ?', opts: ['9.81 m/s', '0 m/s', 'Equal to v₀', '−9.81 m/s'], ans: 1, exp: 'At peak height, vertical velocity momentarily stops (vᵧ = 0), while vₓ stays constant.' },
  { term: 'second', subj: 'PATHFIT2-T', q: 'In the FITT Principle, increasing your running speed adjusts which variable?', opts: ['Frequency', 'Intensity', 'Time', 'Type'], ans: 1, exp: 'Intensity measures how hard your body works (heart rate zone, pace, or load).' },
  { term: 'second', subj: 'GEC5-T', q: 'Which language register is used in legal documents, the Philippine Constitution, and static vows?', opts: ['Casual', 'Consultative', 'Frozen', 'Intimate'], ans: 2, exp: 'Frozen register uses fixed, unchanging wording across time.' },
  { term: 'second', subj: 'NSTP2-T', q: 'Under RA 9163, which NSTP component focuses on community health, environment, education, and safety?', opts: ['ROTC', 'LTS', 'CWTS', 'CMT'], ans: 2, exp: 'CWTS = Civic Welfare Training Service.' },
  { term: 'third', subj: 'ACHE2A-T', q: 'According to Beer–Lambert Law (A = εbc), if a sample transmits 10% of incident light (%T = 10%), what is A?', opts: ['0.10', '1.00', '2.00', '0.50'], ans: 1, exp: 'A = −log₁₀(0.10) = 1.00.' },
  { term: 'third', subj: 'ACHE2A-T', q: 'In complexometric titration, EDTA chelates Ca²⁺ and Mg²⁺ in what molar ratio?', opts: ['1:2', '2:1', '1:1', '1:6'], ans: 2, exp: 'EDTA is a hexadentate ligand that always forms a 1:1 complex with metal ions!' },
  { term: 'third', subj: 'MATH2-T', q: 'Using LIATE for Integration by Parts on ∫ x · ln(x) dx, what should you pick as "u"?', opts: ['u = x', 'u = ln(x)', 'u = dx', 'u = x²'], ans: 1, exp: 'Logarithmic (L) comes before Algebraic (A) in LIATE, so set u = ln(x).' },
  { term: 'third', subj: 'MATH2-T', q: 'Which p-series Σ (1 / nᵖ) CONVERGES?', opts: ['p = 1/2', 'p = 1 (harmonic)', 'p = 2', 'p = −1'], ans: 2, exp: 'A p-series converges strictly when p > 1.' },
  { term: 'third', subj: 'OCHE131-LEC-T', q: 'What is the Index of Hydrogen Deficiency (IHD) for benzene (C₆H₆)?', opts: ['2', '3', '4', '6'], ans: 2, exp: 'IHD = (2(6) + 2 − 6) / 2 = 4 (1 ring + 3 π bonds).' },
  { term: 'third', subj: 'OCHE131-LEC-T', q: 'How does a soluble impurity affect the melting point of an organic solid in lab?', opts: ['Raises and sharpens it', 'Lowers and broadens the range', 'Has zero effect', 'Always melts at 100°C'], ans: 1, exp: 'Impurities disrupt the crystal lattice, lowering the melting point and widening the range.' },
  { term: 'third', subj: 'FMSE-T', q: 'What is the Atomic Packing Factor (APF) and atom count per unit cell for an FCC metal?', opts: ['0.52 and 1 atom', '0.68 and 2 atoms', '0.74 and 4 atoms', '0.74 and 2 atoms'], ans: 2, exp: 'Face-Centered Cubic (FCC) has 4 atoms/cell and close-packed APF = 0.74 (74%).' },
  { term: 'third', subj: 'FMSE-T', q: 'A steel bar with area 150 mm² carries a tensile load of 45 kN. What is engineering stress σ?', opts: ['30 MPa', '300 MPa', '3.33 MPa', '6750 MPa'], ans: 1, exp: 'σ = F / A = 45,000 N / 150 mm² = 300 N/mm² = 300 MPa!' },
  { term: 'third', subj: 'CAD1L-T', q: 'In AutoCAD, which command creates a rounded corner of a specified radius between two lines?', opts: ['CHAMFER (CHA)', 'FILLET (F)', 'OFFSET (O)', 'TRIM (TR)'], ans: 1, exp: 'FILLET (F) rounds corners with an arc radius.' },
  { term: 'third', subj: 'CAD1L-T', q: 'Which function key toggles Object Snap (OSNAP) in AutoCAD?', opts: ['F1', 'F3', 'F8', 'F12'], ans: 1, exp: 'F3 toggles OSNAP; F8 toggles ORTHO mode.' },
  { term: 'third', subj: 'GEC6-T', q: 'In Feldman’s 4-step Art Critique method, which step comes FIRST?', opts: ['Judgment', 'Interpretation', 'Description', 'Analysis'], ans: 2, exp: 'Start with objective Description before Analysis, Interpretation, and Judgment.' },
  { term: 'third', subj: 'PATHFIT3-T', q: 'Which Philippine folk dance arm movement turns the hand gracefully from the wrist?', opts: ['Hayon-hayon', 'Kumintang', 'Bilao', 'Salok'], ans: 1, exp: 'Kumintang is the graceful wrist-turning gesture in Filipino folk dances.' },
  ...YEARS_2_TO_4_QUIZ,
];

export const ALL_RESOURCES = [...YEAR1_RESOURCES, ...YEARS_2_TO_4_RESOURCES];
export const VERIFIED_RESOURCES = ALL_RESOURCES;

export const DAILY_QUESTS = {
  first: [
    {
      id: 'q-first-chet',
      subj: 'CHET-T',
      topic: 'Stoichiometry & Limiting Reagent',
      ruleTitle: 'Mole & Yield Balance',
      equation: 'n = m / M  ·  %Yield = (Actual / Theoretical) × 100%',
      ruleExplain: 'Always convert reactant masses to moles first; the reactant producing fewer moles of product limits the entire reaction.',
      exampleTitle: 'Hydrogen + Oxygen Reactor',
      exampleIntro: '4.00 g H₂ reacts with 16.0 g O₂ in a batch vessel (2H₂ + O₂ → 2H₂O).',
      flow: ['4.00 g H₂ (1.98 mol)', 'Reactor (2:1 ratio)', '18.0 g H₂O (1.00 mol)'],
      exampleResult: 'O₂ (0.500 mol) runs out first → 18.0 g H₂O formed.',
      tip: 'Draw a quick mole ratio box before calculating mass—never compare grams directly!',
    },
    {
      id: 'q-first-fem',
      subj: 'FEM-T',
      topic: 'Quadratics & Discriminant',
      ruleTitle: 'Quadratic Formula',
      equation: 'x = (−b ± √(b² − 4ac)) / (2a)',
      ruleExplain: 'The discriminant Δ = b² − 4ac tells you immediately whether roots are real, repeated, or complex.',
      exampleTitle: 'Solving 2x² − 3x − 2 = 0',
      exampleIntro: 'Identify coefficients a = 2, b = −3, c = −2 and plug into Δ.',
      flow: ['Δ = (−3)² − 4(2)(−2)', '√Δ = √25 = 5', 'x = 2 or x = −1/2'],
      exampleResult: 'Two distinct real roots: x = 2 and x = −0.5.',
      tip: 'Check the sign of −4ac carefully when c is negative—two negatives add!',
    },
  ],
  second: [
    {
      id: 'q-second-ache1',
      subj: 'ACHE1A-T',
      topic: 'Acid–Base Buffers & Dilutions',
      ruleTitle: 'Henderson–Hasselbalch Equation',
      equation: 'pH = pKₐ + log₁₀([A⁻] / [HA])',
      ruleExplain: 'A buffer pairs a weak acid with its conjugate base to resist pH shifts whenever small amounts of acid or base enter.',
      exampleTitle: 'The Acetate Buffer Tank',
      exampleIntro: 'Mix 0.15 M CH₃COONa ([A⁻]) with 0.10 M CH₃COOH ([HA]), pKₐ = 4.74.',
      flow: ['0.15 M Base [A⁻]', 'Buffer Mix (Ratio 1.5)', 'pH = 4.74 + 0.18 = 4.92'],
      exampleResult: 'pH = 4.92 (within the optimal pKₐ ± 1 window).',
      tip: 'When [A⁻] = [HA], log₁₀(1) = 0, so pH equals pKₐ exactly—maximum buffer capacity!',
    },
    {
      id: 'q-second-phys',
      subj: 'PHYSTECH-T',
      topic: '2D Projectile Motion',
      ruleTitle: 'Level-Ground Range',
      equation: 'R = (v₀² · sin 2θ) / g',
      ruleExplain: 'Horizontal velocity stays constant while gravity accelerates downward at g = 9.81 m/s².',
      exampleTitle: 'Launch at 20 m/s, 30°',
      exampleIntro: 'Resolve velocity into vₓ = 17.32 m/s and vᵧ = 10.0 m/s.',
      flow: ['v₀ = 20 m/s, θ = 30°', 'Flight T = 2.04 s', 'Range R = 35.31 m'],
      exampleResult: 'R = 35.31 m, Max Height H = 5.10 m.',
      tip: 'Check that your calculator is in DEG mode (not RAD) before taking sin(2θ)!',
    },
  ],
  third: [
    {
      id: 'q-third-ache2',
      subj: 'ACHE2A-T',
      topic: 'Beer–Lambert Spectrophotometry',
      ruleTitle: 'UV-Vis Absorbance Law',
      equation: 'A = ε · b · c  ·  A = 2 − log₁₀(%T)',
      ruleExplain: 'Absorbance grows linearly with concentration c and cuvette path length b for dilute solutions.',
      exampleTitle: 'UV-Vis Cuvette Readout',
      exampleIntro: 'A sample gives A = 0.482 in a 1.0 cm cell with ε = 12,500 L/(mol·cm).',
      flow: ['Incident Beam I₀', '1.0 cm Cuvette (A=0.482)', 'c = 38.56 µM (%T = 33%)'],
      exampleResult: 'c = 3.856 × 10⁻⁵ mol/L = 38.56 µM.',
      tip: 'Keep absorbance between 0.1 and 1.0 for the smallest relative concentration error!',
    },
    {
      id: 'q-third-fmse',
      subj: 'FMSE-T',
      topic: 'Stress, Strain & Crystal Packing',
      ruleTitle: 'Hooke’s Law (Elastic Region)',
      equation: 'σ = F / A₀  ·  ε = ΔL / L₀  ·  E = σ / ε',
      ruleExplain: 'Engineering stress over strain gives Young’s Modulus E, measuring material stiffness.',
      exampleTitle: 'Steel Tensile Coupon',
      exampleIntro: 'A 45 kN tensile load pulls a 150 mm² steel bar (L₀ = 200 mm) by ΔL = 0.30 mm.',
      flow: ['Load F = 45,000 N', 'Area A = 150 mm²', 'σ = 300 MPa · E = 200 GPa'],
      exampleResult: 'σ = 300 MPa, ε = 0.0015, E = 200 GPa (classic steel!).',
      tip: 'Shortcut: 1 N / mm² equals 1 MPa directly—no messy 10⁻⁶ conversions needed!',
    },
  ],
  ...YEARS_2_TO_4_DAILY_QUESTS,
};

