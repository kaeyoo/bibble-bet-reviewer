/**
 * Rich Study Packs for ALL 19 TUP BET Subjects (First, Second & Third Term):
 * - Downloadable & In-App Review Handout Files (.md/.txt)
 * - Worked Step-by-Step Sample Problems
 * - Extra Flashcards per subject
 * - Direct Verified External Study Links per Subject
 */
import { FIRST_TERM, FIRST_TERM_EXTRAS } from './first-term-data.js';
import { YEARS_2_TO_4_PACKS } from './years2to4-data.js';

const FIRST_TERM_PACKS = {};
FIRST_TERM.subjects.forEach((s) => {
  const ex = FIRST_TERM_EXTRAS[s.code] || {};
  FIRST_TERM_PACKS[s.code] = {
    extraCards: ex.extraCards || [],
    workedProblems: ex.workedProblems || [],
    handouts: [
      {
        fileName: `${s.code.replace(/[^A-Za-z0-9]/g, '_')}_Quick_Review_Sheet.md`,
        title: `${s.short} — Quick Review & Core Notes`,
        content: [
          ...(s.notes || []),
          ...(ex.workedProblems || []).map((wp) => `${wp.title}: ${wp.problem} -> ${wp.steps.join(' ')}`),
        ].join('\n'),
      },
    ],
    links: [],
  };
});

export const SUBJECT_PACKS = {
  ...FIRST_TERM_PACKS,
  ...YEARS_2_TO_4_PACKS,
  // ======================= SECOND TERM =======================
  'ACHE1A-T': {
    extraCards: [
      {
        q: 'What is Peptization in gravimetric analysis, and how do you prevent it?',
        a: 'Peptization is when a coagulated colloid re-disperses during washing with pure water. Prevent it by washing with a dilute volatile electrolyte (like dilute HNO₃ or NH₄NO₃).',
      },
      {
        q: 'When is the Q-test used in Analytical Chemistry lab data?',
        a: 'To statistically decide whether a suspected outlier trial can be rejected: Q_calc = |suspect − nearest| / range; reject if Q_calc > Q_table.',
      },
      {
        q: 'What is the difference between a primary standard and a secondary standard?',
        a: 'A primary standard (like KHP or Na₂CO₃) is ultra-pure, stable, non-hygroscopic, and has high molar mass so its concentration is known directly by weighing. A secondary standard (like NaOH) must be standardized first.',
      },
    ],
    workedProblems: [
      {
        title: 'Weak Acid pH (0.10 M Acetic Acid)',
        problem: 'Calculate the pH and % ionization of 0.10 M CH₃COOH (Kₐ = 1.8 × 10⁻⁵).',
        steps: [
          'Set ICE table: [CH₃COOH] = 0.10 − x, [H⁺] = x, [CH₃COO⁻] = x.',
          'Substitute into Kₐ: 1.8×10⁻⁵ = x² / (0.10 − x).',
          'Solving quadratic x² + 1.8×10⁻⁵x − 1.8×10⁻⁶ = 0 gives x = [H⁺] = 1.333 × 10⁻³ M.',
          'pH = −log₁₀(1.333 × 10⁻³) = 2.87; % ionization = (1.333×10⁻³ / 0.10)×100 = 1.33%.',
        ],
      },
      {
        title: 'Buffer Preparation via Henderson–Hasselbalch',
        problem: 'Find the pH of a buffer containing 0.15 M NaC₂H₃O₂ and 0.10 M HC₂H₃O₂ (pKₐ = 4.74).',
        steps: [
          'Identify conjugate base [A⁻] = 0.15 M and weak acid [HA] = 0.10 M.',
          'Apply Henderson–Hasselbalch: pH = pKₐ + log₁₀([A⁻] / [HA]).',
          'pH = 4.74 + log₁₀(0.15 / 0.10) = 4.74 + 0.176 = 4.92.',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'ACHE1A_AcidBase_Buffers_Titration_Reviewer.md',
        title: 'Acid-Base Equilibria, Buffers & Titration Curves Handout',
        content: [
          'Strong Acid / Base: Dissociates 100% in water; pH = -log10[H+] or pOH = -log10[OH-], with pH + pOH = 14 at 25°C.',
          'Weak Acid Equilibrium: Ka = [H+][A-] / [HA]. Use the exact quadratic formula whenever [H+]/C0 exceeds 5%.',
          'Buffer Solution: Weak acid plus conjugate base (or weak base plus conjugate acid) that resists pH swings upon adding small acid/base amounts.',
          'Henderson-Hasselbalch Equation: pH = pKa + log10([A-] / [HA]). Optimal buffering range is pKa ± 1.',
          'Equivalence Point: Stoichiometric point where equivalents of titrant equal equivalents of analyte.',
          'Endpoint: Visual indicator color change signaling the stop of titration; difference from equivalence point is titration error.',
          'Indicator Selection Rule: Choose an indicator whose pK_In transition range straddles the steep vertical break of the titration curve (e.g., phenolphthalein pH 8.2–10 for weak acid + strong base).',
          'Primary Standard Properties: High purity (>99.9%), atmospheric stability, non-hygroscopic, high molar mass to reduce weighing error (examples: KHP, Na2CO3, oxalic acid).',
        ].join('\n'),
      },
      {
        fileName: 'ACHE1AL_Lab_Stats_and_Gravimetry_Sheet.md',
        title: 'Lab Statistics, Error Analysis & Gravimetry Cheat Sheet',
        content: [
          'Accuracy: Closeness of measured mean to the true value, quantified by Absolute Error (E = x_bar - mu) and %Relative Error.',
          'Precision: Closeness of replicate measurements to each other, quantified by Sample Standard Deviation s and %RSD = (s / x_bar) * 100%.',
          'Grubbs / Q-Test: Outlier rejection test where Q_calc = |suspect - nearest neighbor| / (max - min); reject suspect point if Q_calc > Q_crit.',
          'Dilution Law: C1V1 = C2V2 for preparing working standards from concentrated stock solutions.',
          'Gravimetric Factor: GF = (FW_analyte / FW_precipitate) * (stoichiometric ratio a/b). %Analyte = (mass_ppt * GF / mass_sample) * 100%.',
          'Digestion (Ostwald Ripening): Heating a precipitate in its mother liquor to dissolve fine crystals and grow larger, filterable, purer crystals.',
          'Peptization: Re-dispersion of a coagulated colloid back into solution when washed with pure water; prevent using dilute volatile electrolyte.',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'David Harvey: Analytical Chemistry 2.1 (LibreTexts)', url: 'https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_by_David_Harvey' },
      { label: 'Harvey Analytical Chem Open Textbook PDF', url: 'https://open.umn.edu/opentextbooks/textbooks/486' },
    ],
  },

  'MATH1-T': {
    extraCards: [
      {
        q: 'State L’Hôpital’s Rule and when you are allowed to apply it.',
        a: 'Only for indeterminate limits 0/0 or ∞/∞: lim f(x)/g(x) = lim f’(x)/g’(x) (differentiate numerator and denominator separately, NOT quotient rule!).',
      },
      {
        q: 'What is the derivative of f(x) = e^(u) where u is a function of x?',
        a: 'd/dx [e^u] = e^u · (du/dx). Always multiply by the derivative of the exponent!',
      },
      {
        q: 'What are the 3 conditions for a function f(x) to be continuous at x = c?',
        a: '1) f(c) is defined, 2) lim(x→c) f(x) exists, and 3) lim(x→c) f(x) = f(c).',
      },
    ],
    workedProblems: [
      {
        title: 'Chain Rule + Product Rule Combo',
        problem: 'Differentiate y = x² · e^(3x).',
        steps: [
          'Apply Product Rule (u·v)’ = u’·v + u·v’ with u = x² and v = e^(3x).',
          'u’ = 2x; by Chain Rule v’ = e^(3x) · 3 = 3e^(3x).',
          'y’ = 2x·e^(3x) + x²·3e^(3x) = x·e^(3x)·(2 + 3x).',
        ],
      },
      {
        title: 'Related Rates (Conical/Cylindrical Tank)',
        problem: 'Water enters a cylindrical tank (radius r = 2 m) at 0.5 m³/min. How fast is height h rising?',
        steps: [
          'Volume formula: V = π r² h = 4π h (r is constant = 2 m).',
          'Differentiate both sides with respect to time t: dV/dt = 4π (dh/dt).',
          'Solve for dh/dt = (0.5) / (4π) ≈ 0.0398 m/min (3.98 cm/min).',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'MATH1_Derivatives_ChainRule_Optimization.md',
        title: 'Calculus 1 Master Derivative & Optimization Sheet',
        content: [
          'Continuity Conditions: f(c) exists, lim x->c f(x) exists, and the limit equals f(c).',
          'Power Rule: d/dx [x^n] = n * x^(n-1).',
          'Product Rule: d/dx [u * v] = u\' * v + u * v\'.',
          'Quotient Rule: d/dx [u / v] = (v * u\' - u * v\') / v^2 (low d-high minus high d-low over low squared).',
          'Chain Rule: d/dx [f(g(x))] = f\'(g(x)) * g\'(x) — multiply outer derivative by inner derivative.',
          'Trig Derivatives: d/dx(sin x) = cos x; d/dx(cos x) = -sin x; d/dx(tan x) = sec^2(x).',
          'Exponential & Log: d/dx(e^u) = e^u * u\'; d/dx(ln u) = u\' / u.',
          'L-Hopital Rule: For 0/0 or inf/inf limits only, take derivative of top and bottom separately.',
          'Optimization & Extrema: Set f\'(x) = 0 to find critical points; f\'\'(c) > 0 gives local minimum, f\'\'(c) < 0 gives local maximum.',
        ].join('\n'),
      },
      {
        fileName: 'MATH1_Related_Rates_and_Implicit_Guide.md',
        title: 'Implicit Differentiation & Related Rates Playbook',
        content: [
          'Implicit Differentiation: Differentiate both sides with respect to x, attaching dy/dx whenever differentiating a y-term via Chain Rule.',
          'Related Rates Step 1: Sketch geometry and label constants vs changing variables with their rates (dV/dt, dh/dt, dr/dt).',
          'Related Rates Step 2: Write a single equation connecting known and target variables before differentiating.',
          'Related Rates Step 3: Differentiate with respect to time t, then substitute the snapshot values LAST.',
          'Inflection Point: A point where concavity changes sign (f\'\'(x) switches from + to - or - to +).',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'Paul’s Online Notes — Calculus I Tutorials', url: 'https://tutorial.math.lamar.edu/classes/calci/calci.aspx' },
      { label: 'Paul’s Complete Calculus Notes PDF', url: 'https://tutorial.math.lamar.edu/pdf/Calculus.pdf' },
    ],
  },

  'PHYSTECH-T': {
    extraCards: [
      {
        q: 'State the Work–Energy Theorem.',
        a: 'Net work done on an object equals its change in kinetic energy: W_net = ΔKE = ½m(v_f² − v_i²).',
      },
      {
        q: 'How do resistors combine in series vs. in parallel?',
        a: 'Series: R_eq = R₁ + R₂ + ... (same current I). Parallel: 1/R_eq = 1/R₁ + 1/R₂ + ... (same voltage V).',
      },
      {
        q: 'State the Continuity Equation for incompressible fluid flow in a pipe.',
        a: 'A₁v₁ = A₂v₂ (volumetric flow rate Q is constant; narrower pipe = faster fluid velocity!).',
      },
    ],
    workedProblems: [
      {
        title: '2D Projectile Motion (Level Ground)',
        problem: 'A ball is launched at v₀ = 20 m/s at θ = 30°. Find Range R, Max Height H, and Flight Time T.',
        steps: [
          'Resolve velocity: vₓ = 20 cos 30° = 17.32 m/s; vᵧ = 20 sin 30° = 10.00 m/s.',
          'Flight time T = 2vᵧ / g = (2 × 10) / 9.81 = 2.04 s.',
          'Range R = vₓ · T = 17.32 × 2.04 = 35.31 m.',
          'Max Height H = vᵧ² / (2g) = 100 / 19.62 = 5.10 m.',
        ],
      },
      {
        title: 'Calorimetry Heat Transfer',
        problem: 'How much heat Q raises 2.0 kg of water (c = 4186 J/kg·°C) from 25°C to 85°C?',
        steps: [
          'ΔT = 85 − 25 = 60°C.',
          'Q = m c ΔT = 2.0 × 4186 × 60 = 502,320 J = 502.3 kJ.',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'PHYSTECH_Kinematics_Forces_Energy_Sheet.md',
        title: 'Engineering Physics Mechanics & Energy Handout',
        content: [
          'Constant Acceleration Equations: v = v0 + a*t; x = v0*t + 0.5*a*t^2; v^2 = v0^2 + 2*a*dx.',
          'Projectile Motion: Horizontal velocity vx = v0*cos(theta) stays constant (ax = 0); vertical ay = -9.81 m/s^2.',
          'Max Projectile Range: Achieved at 45 degrees on level ground via R = v0^2 * sin(2*theta) / g.',
          'Newton Second Law: Sum of Forces F_net = m * a. Always draw a Free-Body Diagram first.',
          'Friction Force: Static friction fs <= mu_s * N prevents motion; kinetic friction fk = mu_k * N opposes sliding.',
          'Work-Energy Theorem: W_net = delta KE = 0.5*m*vf^2 - 0.5*m*vi^2.',
          'Power: Rate of doing work P = W / t = F * v (measured in Watts = J/s).',
        ].join('\n'),
      },
      {
        fileName: 'PHYSTECH_Fluids_Heat_Circuits_Lab.md',
        title: 'Fluids, Thermal Physics & Basic DC Circuits Sheet',
        content: [
          'Hydrostatic Pressure: P = P_atm + rho * g * h (atmospheric pressure P_atm = 101.325 kPa).',
          'Archimedes Buoyancy: Buoyant force F_b = rho_fluid * V_displaced * g.',
          'Sensible Heat Equation: Q = m * c * delta_T; Latent heat during phase change Q = m * L.',
          'Ohm Law: V = I * R; Electrical Power P = I * V = I^2 * R = V^2 / R.',
          'Series vs Parallel Resistors: Series adds directly (R_eq = R1 + R2); Parallel adds reciprocals (1/R_eq = 1/R1 + 1/R2).',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'OpenStax University Physics Vol. 1 (Free)', url: 'https://openstax.org/details/books/university-physics-volume-1' },
      { label: 'Physics LibreTexts — University Physics', url: 'https://phys.libretexts.org/Bookshelves/University_Physics/University_Physics_(OpenStax)' },
    ],
  },

  'PATHFIT2-T': {
    extraCards: [
      {
        q: 'Explain the Principle of Progressive Overload in exercise training.',
        a: 'To improve strength or endurance, you must gradually increase training stress (weight, reps, duration, or intensity) over time.',
      },
      {
        q: 'What is the difference between Aerobic and Anaerobic exercise?',
        a: 'Aerobic uses oxygen for sustained moderate activity (jogging, cycling >2 min). Anaerobic works without oxygen for short high-intensity bursts (sprints, heavy lifting).',
      },
      {
        q: 'What does R.I.C.E. stand for in acute exercise injury first aid?',
        a: 'Rest, Ice, Compression, and Elevation to reduce swelling and protect injured tissue.',
      },
    ],
    workedProblems: [
      {
        title: 'Karvonen Target Heart Rate Zone (19-year-old student)',
        problem: 'Find the 60%–80% aerobic training heart rate zone for a 19-year-old with Resting HR = 68 bpm.',
        steps: [
          'Max Heart Rate MHR = 220 − 19 = 201 bpm.',
          'Heart Rate Reserve HRR = MHR − RHR = 201 − 68 = 133 bpm.',
          '60% THR = (133 × 0.60) + 68 = 148 bpm; 80% THR = (133 × 0.80) + 68 = 174 bpm.',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'PATHFIT2_FITT_Karvonen_Conditioning_Reviewer.md',
        title: 'Exercise-Based Fitness, FITT & Heart Rate Zones Reviewer',
        content: [
          'FITT Principle: Frequency (days/week), Intensity (effort/%HRR), Time (minutes/session), Type (modality).',
          'Karvonen Formula: Target HR = ((220 - Age - Resting HR) * %Intensity) + Resting HR.',
          'Progressive Overload: Gradually increasing volume or resistance so muscles and cardiovascular system adapt.',
          'Specificity Principle: Training adaptations are specific to the muscles and energy systems stressed.',
          'Reversibility Principle: Fitness gains decline ("use it or lose it") when regular training stops.',
          'Warm-Up vs Cool-Down: Dynamic stretches prepare muscles before workouts; static holds restore flexibility after workouts.',
          'RICE Protocol: Rest, Ice, Compression, Elevation for acute sprains and strains.',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'WHO Physical Activity Guidelines (Free Reference)', url: 'https://www.who.int/news-room/fact-sheets/detail/physical-activity' },
    ],
  },

  'GEC5-T': {
    extraCards: [
      {
        q: 'What distinguishes a Transactional communication model from a Linear model?',
        a: 'Linear models (Shannon–Weaver) are one-way without feedback. Transactional models (Barnlund) treat both parties as simultaneous senders and receivers exchanging continuous feedback.',
      },
      {
        q: 'What does "Kachru’s Three Concentric Circles" describe in World Englishes?',
        a: 'Inner Circle (native: US/UK), Outer Circle (ESL institutional: Philippines, India, Singapore), and Expanding Circle (EFL: Japan, China).',
      },
      {
        q: 'What are the 7 Cs of effective workplace & technical communication?',
        a: 'Clear, Concise, Concrete, Correct, Coherent, Complete, and Courteous.',
      },
    ],
    workedProblems: [
      {
        title: 'Converting Casual Note to Technical Engineering Memo',
        problem: 'Rewrite casually: "Hey sir the pH meter broke again in Lab 204 so we couldn’t finish."',
        steps: [
          'State exact issue, location, date, and impact objectively (7 Cs).',
          'Formal version: "TO: Lab Supervisor | SUBJECT: Calibration Fault on pH Meter #2 (Lab 204). During ACHE1AL titration on [Date], pH Meter #2 failed two-point calibration (pH 4/7), delaying Trial 3. Requesting electrode inspection."',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'GEC5_Purposive_Communication_Complete_Reviewer.md',
        title: 'Purposive Communication Models, Registers & Technical Writing',
        content: [
          'Shannon-Weaver Model: Linear model introducing Sender, Encoder, Channel, Noise, Decoder, and Receiver.',
          'Schramm Model: Interactive model emphasizing shared Field of Experience and Feedback loop.',
          'Barnlund Transactional Model: Simultaneous encoding and decoding shaped by public, private, and behavioral cues.',
          'Language Registers: Frozen (laws/oaths), Formal (academic/technical reports), Consultative (doctor-patient/teacher-student), Casual (peers), Intimate (family/close partners).',
          'World Englishes (Kachru): Inner Circle (norm-providing), Outer Circle (norm-developing, e.g., Philippine English), Expanding Circle (norm-dependent).',
          'Multimodal Literacy: Evaluating texts that blend linguistic, visual, audio, gestural, and spatial modes.',
          'Technical Writing 7 Cs: Clear, Concise, Concrete, Correct, Coherent, Complete, Courteous.',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'CHED Purposive Communication Official Syllabus PDF', url: 'https://legacy.ched.gov.ph/wp-content/uploads/2017/10/Purposive-Communication.pdf' },
    ],
  },

  'NSTP2-T': {
    extraCards: [
      {
        q: 'What reserve corps do CWTS and LTS graduates belong to under RA 9163?',
        a: 'The National Service Reserve Corps (NSRC), which may be tapped by the State for literacy and civic welfare/disaster relief.',
      },
      {
        q: 'What Philippine law governs Disaster Risk Reduction and Management (DRRM)?',
        a: 'Republic Act No. 10121 — the Philippine Disaster Risk Reduction and Management Act of 2010.',
      },
      {
        q: 'What are the essential parts of a CWTS2 Community Project Proposal?',
        a: 'Project Title, Rationale/Needs Assessment, SMART Objectives, Target Beneficiaries, Implementation Plan/Timeline, Budgetary Requirements, and Evaluation Metrics.',
      },
    ],
    workedProblems: [
      {
        title: 'Writing a SMART Community Immersion Objective',
        problem: 'Turn a vague CWTS goal ("Help barangay waste") into a SMART objective.',
        steps: [
          'Specific + Measurable + Achievable + Relevant + Time-bound.',
          'SMART Objective: "Conduct a 2-hour plastic segregation workshop and install 6 labeled MRF bins in Barangay Zone 4 with at least 40 resident participants by May 15."',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'NSTP2_CWTS2_RA9163_DRRM_Reviewer.md',
        title: 'NSTP2 / CWTS2 Law, Community Immersion & DRRM Guide',
        content: [
          'Republic Act No. 9163: National Service Training Program (NSTP) Act of 2001, requiring tertiary students to complete 1 component (2 semesters) for graduation.',
          'Three NSTP Components: ROTC (military training), LTS (literacy & numeracy teaching), and CWTS (Civic Welfare Training Service).',
          'NSRC (National Service Reserve Corps): Composed of CWTS and LTS graduates mobilized for civic welfare and disaster response.',
          'RA 10121 (Philippine DRRM Act): Four pillars — Prevention & Mitigation, Preparedness, Response, and Rehabilitation & Recovery.',
          'Community Immersion Phases: Pre-immersion, Entry, Community Integration, Needs Assessment, Project Implementation, and Termination/Evaluation.',
          'SMART Project Goals: Specific, Measurable, Achievable, Relevant, and Time-bound.',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'Republic Act No. 9163 Full Text (LawPhil)', url: 'https://www.lawphil.net/statutes/repacts/ra2002/ra_9163_2002.html' },
      { label: 'CHED Revised IRR of RA 9163 PDF', url: 'https://legacy.ched.gov.ph/wp-content/uploads/07122022-Revised-IRR-of-RA-9163-NSTP-Act-of-2001.pdf' },
    ],
  },

  // ======================= THIRD TERM =======================
  'ACHE2A-T': {
    extraCards: [
      {
        q: 'In chromatography, what Resolution value (Rₛ) indicates baseline separation of two adjacent peaks?',
        a: 'Rₛ ≥ 1.5 indicates complete baseline separation (less than 0.3% peak overlap)!',
      },
      {
        q: 'What is the role of an Indicator like Eriochrome Black T (EBT) in EDTA water hardness titration?',
        a: 'EBT is a metallochromic indicator: wine-red when bound to Mg²⁺/Ca²⁺ at pH 10, turning pure blue once EDTA strips all metal ions at the endpoint.',
      },
      {
        q: 'Why must a glass pH electrode be calibrated with at least 2 buffer standards (e.g., pH 4 & 7)?',
        a: 'To correct both the asymmetry potential (offset) and the Nernstian slope (~59.16 mV per pH unit at 25°C).',
      },
    ],
    workedProblems: [
      {
        title: 'UV-Vis Beer–Lambert Unknown Concentration',
        problem: 'A dye with ε = 12,500 L/(mol·cm) in a 1.00 cm cuvette gives A = 0.482. Find concentration c and %T.',
        steps: [
          'Rearrange A = ε b c → c = A / (ε b) = 0.482 / (12,500 × 1.00) = 3.856 × 10⁻⁵ M (38.56 µM).',
          'Transmittance %T = 10^(−A) × 100 = 10^(−0.482) × 100 = 32.96%.',
        ],
      },
      {
        title: 'HPLC Retention Factor & Column Plates',
        problem: 'An unretained solvent peak elutes at tₘ = 1.2 min; analyte peak elutes at tᵣ = 6.0 min with peak width W = 0.40 min. Find k’ and N.',
        steps: [
          'Retention factor k’ = (tᵣ − tₘ) / tₘ = (6.0 − 1.2) / 1.2 = 4.0 (ideal range 1–10!).',
          'Theoretical plates N = 16 · (tᵣ / W)² = 16 · (6.0 / 0.40)² = 16 × 225 = 3,600 plates.',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'ACHE2A_Spectrophotometry_Electrochem_Chromatography.md',
        title: 'Instrumental Analysis: UV-Vis, EDTA, Nernst & Chromatography',
        content: [
          'Beer-Lambert Law: A = epsilon * b * c; linear relationship holds for dilute monochromatic non-scattering solutions (optimal A between 0.1 and 1.0).',
          'Absorbance & Transmittance: A = -log10(T) = 2 - log10(%T). 10%T gives A = 1.00; 100%T gives A = 0.',
          'EDTA Complexometry: Hexadentate ligand binding metal ions in 1:1 stoichiometry; water hardness titrated at pH 10 buffer with Eriochrome Black T (wine-red to blue).',
          'Nernst Equation (25°C): E = E0 - (0.05916 / n) * log10(Q) for redox and ion-selective potentiometry.',
          'Chromatography Retention Factor: k\' = (tr - tm) / tm (ideal 1 to 10).',
          'Column Efficiency (Theoretical Plates): N = 16 * (tr / W)^2; smaller plate height H = L / N means better separation.',
          'Resolution: Rs = 2 * (tr2 - tr1) / (W1 + W2); baseline separation requires Rs >= 1.5.',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'David Harvey: Analytical Chemistry 2.1 — Spectroscopy & Chromatography', url: 'https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_by_David_Harvey' },
    ],
  },

  'MATH2-T': {
    extraCards: [
      {
        q: 'State the Ratio Test for infinite series Σ aₙ.',
        a: 'Compute L = lim |aₙ₊₁ / aₙ|. If L < 1 the series converges absolutely; if L > 1 it diverges; if L = 1 the test is inconclusive.',
      },
      {
        q: 'What is the Trigonometric Substitution for √(a² − x²)?',
        a: 'Let x = a·sin(θ), so dx = a·cos(θ)dθ and √(a² − x²) simplifies cleanly to a·cos(θ)!',
      },
      {
        q: 'State the Cylindrical Shell Method formula for volume rotated around the y-axis.',
        a: 'V = 2π ∫ₐᵇ x · f(x) dx (circumference 2πx × height f(x) × thickness dx).',
      },
    ],
    workedProblems: [
      {
        title: 'Integration by Parts (∫ x·eˣ dx)',
        problem: 'Evaluate ∫ x · eˣ dx.',
        steps: [
          'By LIATE, Algebraic (x) comes before Exponential (eˣ) → set u = x, dv = eˣ dx.',
          'Then du = dx and v = eˣ.',
          '∫ u dv = u·v − ∫ v du = x·eˣ − ∫ eˣ dx = x·eˣ − eˣ + C = eˣ(x − 1) + C.',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'MATH2_Integration_Techniques_and_Series.md',
        title: 'Calculus 2 Integration, Volumes & Convergence Tests Sheet',
        content: [
          'u-Substitution: Reverse Chain Rule — pick u as an inner function whose derivative du appears in the integrand.',
          'Integration by Parts: Integral(u dv) = u*v - Integral(v du); pick u via LIATE (Log, Inverse trig, Algebraic, Trig, Exp).',
          'Trig Substitutions: sqrt(a^2 - x^2) -> x = a*sin(t); sqrt(a^2 + x^2) -> x = a*tan(t); sqrt(x^2 - a^2) -> x = a*sec(t).',
          'Partial Fractions: Split proper rational functions P(x)/Q(x) by factoring denominator Q(x) into linear and irreducible quadratic factors.',
          'Disk / Washer Volume (x-axis): V = pi * Integral(R(x)^2 - r(x)^2) dx.',
          'Cylindrical Shells (y-axis): V = 2*pi * Integral(x * f(x)) dx.',
          'Geometric Series: Sum(a * r^n) converges to a / (1 - r) if |r| < 1.',
          'p-Series: Sum(1 / n^p) converges strictly if p > 1; diverges if p <= 1.',
          'Ratio Test: L = lim |a_(n+1) / a_n|; converges if L < 1, diverges if L > 1.',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'Paul’s Online Notes — Calculus II Tutorials', url: 'https://tutorial.math.lamar.edu/classes/calcii/calcii.aspx' },
    ],
  },

  'OCHE131-LEC-T': {
    extraCards: [
      {
        q: 'State Markovnikov’s Rule for HX addition to an unsymmetrical alkene.',
        a: 'The H atom attaches to the double-bond carbon that already has MORE hydrogens, forming the more stable (more substituted) carbocation intermediate!',
      },
      {
        q: 'What is the difference between enantiomers and diastereomers?',
        a: 'Enantiomers are non-superimposable mirror images (all chiral centers inverted). Diastereomers are stereoisomers that are NOT mirror images.',
      },
      {
        q: 'In liquid–liquid extraction lab, which layer sits on top: water (d = 1.00 g/mL) or dichloromethane (d = 1.33 g/mL)?',
        a: 'Water sits on TOP because dichloromethane (DCM) is denser (1.33 > 1.00 g/mL)!',
      },
    ],
    workedProblems: [
      {
        title: 'Degree of Unsaturation (IHD) Structure Clues',
        problem: 'Compute the IHD of aspirin (C₉H₈O₄) and interpret what features it implies.',
        steps: [
          'Oxygen atoms are ignored in IHD = (2C + 2 + N − H − X) / 2.',
          'IHD = (2(9) + 2 + 0 − 8 − 0) / 2 = 12 / 2 = 6.',
          'Interpretation: Benzene ring (4) + carboxylic acid C=O (1) + ester C=O (1) = 6!',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'OCHE131_Hybridization_FunctionalGroups_Lab.md',
        title: 'Organic Chemistry 1 Structure, Functional Groups & Lab Sheet',
        content: [
          'Carbon Hybridization: sp3 = 4 single bonds (tetrahedral 109.5°); sp2 = 1 double bond (trigonal planar 120°); sp = 1 triple bond (linear 180°).',
          'Index of Hydrogen Deficiency (IHD): (2C + 2 + N - H - X) / 2. Each ring or pi bond contributes +1 (benzene = 4).',
          'IUPAC Naming Priority: Carboxylic acid > Ester > Amide > Aldehyde > Ketone > Alcohol > Amine > Alkene/Alkyne > Alkane.',
          'Markovnikov Rule: In HBr/HCl addition to an alkene, H adds to the less substituted carbon so the carbocation forms on the more substituted carbon.',
          'Chirality & R/S: Assign Cahn-Ingold-Prelog priority by atomic number; with #4 pointing away, 1->2->3 clockwise = R, counterclockwise = S.',
          'Melting Point Purity (Lab): Impurities depress (lower) and broaden a solid\'s melting point range.',
          'Distillation (Lab): Simple distillation separates boiling point differences >25°C; fractional distillation separates closer boiling points.',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'OpenStax Organic Chemistry (McMurry 10e, LibreTexts)', url: 'https://chem.libretexts.org/Bookshelves/Organic_Chemistry/Organic_Chemistry_(OpenStax)' },
      { label: 'Organic Chemistry I (Morsch et al., LibreTexts)', url: 'https://chem.libretexts.org/Bookshelves/Organic_Chemistry/Organic_Chemistry_I_(Morsch_et_al.)' },
    ],
  },

  'FMSE-T': {
    extraCards: [
      {
        q: 'State Fick’s First Law of steady-state diffusion.',
        a: 'J = −D · (dC/dx), where diffusion flux J moves down the concentration gradient from high to low concentration.',
      },
      {
        q: 'What is the difference between elastic deformation and plastic deformation?',
        a: 'Elastic deformation is reversible (material snaps back when load is removed, obeying σ = Eε). Plastic deformation is permanent dislocation slip beyond the yield strength.',
      },
      {
        q: 'Why do FCC metals (Cu, Al, Au) tend to be more ductile than BCC or HCP metals?',
        a: 'FCC crystals have 12 close-packed slip systems ({111}<110>), allowing dislocations to glide smoothly under stress.',
      },
    ],
    workedProblems: [
      {
        title: 'Engineering Stress, Strain & Young’s Modulus',
        problem: 'A 200 mm steel bar (area A = 150 mm²) stretches ΔL = 0.30 mm under F = 45 kN. Find σ, ε, and E.',
        steps: [
          'Stress σ = F / A = 45,000 N / 150 mm² = 300.0 MPa (since 1 N/mm² = 1 MPa).',
          'Strain ε = ΔL / L₀ = 0.30 / 200 = 0.00150 (0.15%).',
          'Young’s Modulus E = σ / ε = 300 MPa / 0.00150 = 200,000 MPa = 200.0 GPa.',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'FMSE_Crystals_Mechanics_PhaseDiagrams.md',
        title: 'Materials Science: Crystal Lattices, Mechanics & Phase Diagrams',
        content: [
          'Crystal Packing: Simple Cubic (1 atom, APF 0.52); BCC (2 atoms, APF 0.68, a = 4R/sqrt(3)); FCC (4 atoms, APF 0.74, a = 2*sqrt(2)*R); HCP (APF 0.74).',
          'Theoretical Density: rho = (n * A) / (Vc * N_A), with Avogadro constant N_A = 6.022e23 atoms/mol.',
          'Engineering Stress & Strain: sigma = F / A0 (1 MPa = 1 N/mm^2); epsilon = delta_L / L0.',
          'Hooke Law: sigma = E * epsilon in the linear elastic region; Young modulus E measures stiffness.',
          'Toughness vs Ductility: Toughness is total area under stress-strain curve (energy absorbed before fracture); ductility is %EL at fracture.',
          'Fick First Law: J = -D * (dC/dx) for steady-state atomic diffusion; diffusivity increases exponentially with temperature via Arrhenius.',
          'Lever Rule: Mass fraction of phase alpha W_alpha = (C_beta - C0) / (C_beta - C_alpha) along a horizontal tie-line.',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'Engineering LibreTexts — Materials Science Bookshelf', url: 'https://eng.libretexts.org/Bookshelves/Materials_Science' },
    ],
  },

  'CAD1L-T': {
    extraCards: [
      {
        q: 'What is the difference between 1st-angle and 3rd-angle orthographic projection?',
        a: 'In 3rd-angle (US/Philippines standard), Top view sits ABOVE Front view and Right-side view sits to the RIGHT of Front view. In 1st-angle (ISO/Europe), positions are inverted.',
      },
      {
        q: 'What does the AutoCAD command OFFSET (O) do?',
        a: 'Creates a parallel copy of a line, circle, or polyline at a specified exact distance—essential for walls, pipe thicknesses, and borders.',
      },
      {
        q: 'Why should you organize geometry into Layers (LA) in AutoCAD?',
        a: 'Layers cleanly separate object lines, hidden lines, centerlines, dimensions, and hatches with controlled colors, lineweights, and visibility.',
      },
    ],
    workedProblems: [
      {
        title: 'Viewport Scale Conversion (1:50 Metric)',
        problem: 'A chemical storage tank is 4.0 meters wide in real life. How many millimeters wide is it plotted at 1:50 scale?',
        steps: [
          'Convert real size to mm: 4.0 m × 1000 = 4,000 mm.',
          'Divide by scale factor 50: 4,000 / 50 = 80.0 mm (8.0 cm) on plotted paper.',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'CAD1L_AutoCAD_Command_and_Drafting_CheatSheet.md',
        title: 'AutoCAD 2D Essential Commands & Drafting Standards Sheet',
        content: [
          'Draw Commands: L (Line), PL (Polyline), C (Circle), A (Arc), REC (Rectangle), POL (Polygon), H (Hatch).',
          'Modify Commands: M (Move), CO (Copy), RO (Rotate), O (Offset), TR (Trim), EX (Extend), F (Fillet), CHA (Chamfer), MI (Mirror), AR (Array), SC (Scale).',
          'Precision Function Keys: F3 toggles OSNAP (Endpoint/Midpoint/Center); F8 toggles ORTHO (90-degree lock); F10 toggles Polar Tracking.',
          'Coordinate Entry: Absolute (x,y); Relative Cartesian (@dx,dy); Relative Polar (@distance<angle).',
          'Standard Linetypes: Continuous (visible object edges), Dashed (hidden edges), Long-Short-Long (centerlines).',
          'Third-Angle Orthographic Layout: Top view above Front view; Right-side view to the right of Front view.',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'Autodesk Official: The Hitchhiker’s Guide to AutoCAD', url: 'https://help.autodesk.com/view/ACD/2025/ENU/?contextId=HITCHHIKERSGUIDETOAUTOCADBASICS' },
    ],
  },

  'GEC6-T': {
    extraCards: [
      {
        q: 'What are the 3 primary functions of art?',
        a: 'Personal (self-expression), Social (community commentary/celebration), and Physical/Utilitarian (architecture, industrial design, crafts).',
      },
      {
        q: 'Who is the "Grand Old Man of Philippine Art" famous for luminous rural sunlight paintings?',
        a: 'Fernando Amorsolo, the very first National Artist of the Philippines (1972).',
      },
      {
        q: 'What is the difference between Representational and Non-Representational (Abstract) art?',
        a: 'Representational art depicts recognizable subjects from reality; Non-Representational art uses pure line, shape, and color without depicting external objects.',
      },
    ],
    workedProblems: [
      {
        title: 'Applying Feldman’s 4-Step Art Critique',
        problem: 'Outline a quick critique of Juan Luna’s Spoliarium using Feldman’s method.',
        steps: [
          '1) Description: Large oil canvas showing fallen gladiators dragged across a dark Roman basement.',
          '2) Analysis: Dramatic chiaroscuro lighting, diagonal tension lines, crimson blood contrasts against shadowed figures.',
          '3) Interpretation: Allegory for Filipino suffering and colonial oppression under Spanish rule.',
          '4) Judgment: Masterpiece of academic realism and pivotal symbol of Philippine nationalism.',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'GEC6_Art_Appreciation_Complete_Reviewer.md',
        title: 'Art Appreciation Elements, Philippine Art & Critique Guide',
        content: [
          'Assumptions of Art: Art is universal across cultures, art is not nature (it is human-made), and art involves human experience.',
          'Elements of Visual Art: Line, Shape, Form, Space, Color (Hue/Value/Intensity), Texture, and Value.',
          'Principles of Design: Balance, Contrast, Emphasis, Movement, Pattern, Rhythm, and Unity/Harmony.',
          'Feldman Art Criticism: 1) Description (objective facts), 2) Analysis (elements/principles), 3) Interpretation (meaning), 4) Judgment (evaluation).',
          'Philippine National Artists: Fernando Amorsolo (Painting), Guillermo Tolentino (Sculpture - Oblation), Juan Nakpil (Architecture), Nick Joaquin (Literature).',
          'GAMABA (Manlilikha ng Bayan): Award honoring traditional indigenous Filipino folk artists (e.g., Lang Dulay for T\'nalak weaving, Whang-od heritage).',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'CHED Official Art Appreciation Course Guide PDF', url: 'https://legacy.ched.gov.ph/wp-content/uploads/2017/10/ARTAPPRECIATION.pdf' },
    ],
  },

  'PATHFIT3-T': {
    extraCards: [
      {
        q: 'Describe the First Position of the arms and feet in Philippine folk dance.',
        a: 'Arms: raised in a circle in front of the chest with fingertips about an inch apart. Feet: heels close together, toes turned out at roughly 45°.',
      },
      {
        q: 'What is the "Bilao" hand movement in Philippine folk dance?',
        a: 'Turning palms of the hands up and down alternately, hands at waist level in front with elbows close to the waist.',
      },
      {
        q: 'What are the 5 elements of dance (B.A.S.T.E.)?',
        a: 'Body, Action, Space, Time, and Energy.',
      },
    ],
    workedProblems: [
      {
        title: 'Matching Folk Dance Step Patterns to Time Signatures',
        problem: 'How do you count a Native Waltz step vs. a Bleking step?',
        steps: [
          'Native Waltz (3/4 time): Step R (ct 1), Close L to R (ct 2), Step R in place (ct 3).',
          'Bleking Step (2/4 time): Heel-place R in front (ct 1), Close R to L (ct 2).',
        ],
      },
    ],
    handouts: [
      {
        fileName: 'PATHFIT3_Menu_of_Dances_Folk_and_Rhythm_Reviewer.md',
        title: 'Menu of Dances: Philippine Folk Steps, Terms & BASTE Guide',
        content: [
          'Elements of Dance (BASTE): Body, Action, Space, Time, and Energy.',
          'Fundamental Positions (1st to 5th): Progress from heels-together circle in front (1st) to sideward open (2nd), heel-to-instep (3rd), forward stride (4th), and heel-to-toe overhead (5th).',
          'Kumintang: Moving the hand from the wrist clockwise or counterclockwise.',
          'Hayon-hayon: Placing one forearm in front and the other at the back of the waist.',
          'Bilao: Turning palms up and down alternately at waist level.',
          'Sarok: Crossing right foot in front of left, bending body slightly forward and crossing hands down in front.',
          'Time Signatures: 2/4 (Bleking, Polka, Touch Step, Tinikling); 3/4 (Native Waltz, Mazurka, Cariñosa); 4/4 (Modern, Hip-hop, Social Ballroom).',
        ].join('\n'),
      },
    ],
    links: [
      { label: 'NCCA Philippine Dance Heritage Overview', url: 'https://ncca.gov.ph/' },
    ],
  },
};
