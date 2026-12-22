/**
 * Complete 2nd Year – 4th Year (Trisemester + 720-hr SIT-OJT) TUP BET Chemical Engineering Technology Curriculum
 * Includes:
 *  - YEARS_2_TO_4_CURRICULUM (y2t1, y2t2, y2t3, y3t1, y3t2, y3t3, y4t1, y4t2)
 *  - YEARS_2_TO_4_FORMULAS
 *  - YEARS_2_TO_4_QUIZ
 *  - YEARS_2_TO_4_DAILY_QUESTS
 *  - YEARS_2_TO_4_PACKS (worked examples, extra flashcards, downloadable review sheets)
 */

export const YEARS_2_TO_4_CURRICULUM = {
  // ======================= 2ND YEAR · 1ST TERM =======================
  y2t1: {
    name: '2nd Year · 1st Term',
    shortName: '1st Term',
    year: 'y2',
    yearLabel: '2nd Year',
    heading: '2nd Year · 1st Term Subjects',
    unitsBadge: '2nd Year · 20 Units (7 Subjects)',
    companion: {
      sprite: 'scholar_dict',
      persona: 'Process Apprentice Guide',
      headline: 'Welcome to 2nd Year — Process Engineering Begins!',
      tagline: 'Material balances, differential equations, and Organic Chem 2 — let’s balance every stream!',
      milestone: 'Sophomore Milestone: Master Mass Balances & ODEs',
    },
    announcement:
      'Welcome to 2nd Year, 1st Term! 7 subjects ready: ChemE Calculations (Lec/Lab), Differential Equations, Organic Chem 2 (Lec/Lab), Environmental Science, PATHFIT 4, STS, and Contemporary World.',
    quickChips: [
      { label: 'Material balance basis', text: 'Explain how to choose a basis and solve a steady-state material balance with recycle' },
      { label: '1st-order linear ODE', text: 'Solve dy/dx + 2y = 4e^(-x) step by step using an integrating factor' },
      { label: 'SN1 vs SN2 & Aldol', text: 'Compare SN1, SN2, E1, E2 and carbonyl nucleophilic addition in Organic Chemistry 2' },
      { label: 'Degree of freedom check', text: 'How do you perform a Degree of Freedom (DOF) analysis in ChemE Calculations?' },
      { label: 'Quiz me!', text: 'quiz me' },
    ],
    subjects: [
      {
        code: 'CHT130-LEC-T',
        labCode: 'CHT130-LAB-T',
        short: 'ChemE Calculations',
        title: 'Chemical Engineering Calculations (Lec & Lab)',
        units: '2u Lec + 1u Lab',
        prereq: 'CHET-T, MATH2-T',
        notes: [
          'General Conservation Equation: Accumulation = Input − Output + Generation − Consumption (at steady state, Accumulation = 0).',
          'Degree of Freedom (DOF) Analysis: DOF = Unknowns − Independent Balances − Auxiliary Relations; DOF = 0 means uniquely solvable.',
          'Recycle, Bypass & Purge streams: draw overall system boundary first, then mixing/splitting point boundaries.',
          'Reactive Material Balances: extent of reaction ξ (nᵢ = nᵢ₀ + νᵢξ), % excess reactant, fractional conversion, selectivity, and yield.',
          'Combustion & Flue Gas (Orsat dry basis): theoretical O₂, % excess air (Air = 21% O₂, 79% N₂; N₂/O₂ = 3.76).',
        ],
        cards: [
          { q: 'Write the general material balance equation and its steady-state non-reactive form.', a: 'Accumulation = In − Out + Generation − Consumption. At steady state with no reaction: Total In = Total Out.' },
          { q: 'Why is a purge stream required in a chemical recycle loop?', a: 'To prevent the continuous buildup of inert species (like N₂ or Ar) inside the recycle loop.' },
          { q: 'How is % Excess Reactant defined?', a: '% Excess = [(n_fed − n_stoich) / n_stoich] × 100%, where n_stoich is the amount required to completely react with the limiting reactant.' },
        ],
      },
      {
        code: 'MATH4ENG-T',
        short: 'Differential Equations',
        title: 'Differential Equations',
        units: '3u',
        prereq: 'MATH2-T',
        notes: [
          '1st-Order ODEs: Separable, Exact (∂M/∂y = ∂N/∂x), Homogeneous, Linear y’ + P(x)y = Q(x) with integrating factor μ = e^(∫P dx), and Bernoulli.',
          '2nd-Order Linear Constant-Coefficient ODEs: characteristic equation ar² + br + c = 0 (real distinct, repeated, or complex conjugate roots).',
          'Non-homogeneous ODEs: Method of Undetermined Coefficients & Variation of Parameters.',
          'Laplace Transforms L{f(t)}: converts linear ODEs with initial conditions into algebraic equations in s-domain (crucial for Process Control!).',
          'ChemE ODE Applications: tank mixing/draining, Newton’s Law of Cooling, 1st-order batch reactor decay dC/dt = −kC.',
        ],
        cards: [
          { q: 'What is the integrating factor for the first-order linear ODE y’ + P(x)y = Q(x)?', a: 'μ(x) = exp(∫ P(x) dx). Multiplying the ODE by μ turns the left side into d/dx[μ(x)·y].' },
          { q: 'What is the Laplace transform of a derivative f’(t)?', a: 'L{f’(t)} = s·F(s) − f(0), which automatically incorporates the initial condition.' },
          { q: 'What is the general solution of y’’ + ω²y = 0?', a: 'y(t) = C₁·cos(ωt) + C₂·sin(ωt), representing undamped harmonic oscillation.' },
        ],
      },
      {
        code: 'OCHE212-LEC-T',
        labCode: 'OCHE212-LAB-T',
        short: 'Organic Chem 2',
        title: 'Organic Chemistry 2 (Lec & Lab)',
        units: '2u Lec + 1u Lab',
        prereq: 'OCHE131-LEC-T',
        notes: [
          'Aromaticity (Hückel’s 4n + 2 π-electron rule) & Electrophilic Aromatic Substitution (EAS): directing effects (o/p activators vs meta deactivators).',
          'Carbonyl Chemistry: nucleophilic addition to aldehydes & ketones (Grignard, Wittig, hemiacetals/acetals, imines, NaBH₄/LiAlH₄ reduction).',
          'Carboxylic Acids & Derivatives: Fischer esterification, saponification, reactivity order (acid chloride > anhydride > ester ≈ acid > amide).',
          'Enolate Chemistry: Aldol condensation, Claisen condensation, and Michael addition for C–C bond synthesis.',
          'Organic Lab Spectroscopy: IR functional-group bands (O–H ~3300, C=O ~1715 cm⁻¹), ¹H NMR chemical shifts & n+1 splitting, MS M⁺ peak.',
        ],
        cards: [
          { q: 'State Hückel’s rule for aromaticity.', a: 'A compound must be cyclic, planar, fully conjugated, and contain (4n + 2) π electrons (2, 6, 10, 14…).' },
          { q: 'Rank carboxylic acid derivatives from MOST to LEAST reactive toward nucleophilic acyl substitution.', a: 'Acid halide (RCOCl) > Acid anhydride > Ester ≈ Carboxylic acid > Amide (RCONH₂).' },
          { q: 'What sharp strong IR absorption around 1700–1750 cm⁻¹ diagnoses a carbonyl group?', a: 'The C=O stretching vibration (aldehydes ~1725, ketones ~1715, esters ~1740, amides ~1650 cm⁻¹).' },
        ],
      },
      {
        code: 'GEE11A-T',
        short: 'Environmental Science',
        title: 'Environmental Science (Free Elective)',
        units: '3u',
        prereq: 'None',
        notes: [
          'Ecosystems & Biogeochemical Cycles: carbon, nitrogen, phosphorus, and hydrologic cycles; trophic energy transfer (10% rule).',
          'Biodiversity, carrying capacity, ecological footprints, and climate forcing (GHG radiative forcing, CO₂e).',
          'Philippine Environmental Frameworks: RA 8749 (Clean Air Act), RA 9275 (Clean Water Act), RA 9003 (Ecological Solid Waste Management).',
          'Sustainability & Circular Economy: Life Cycle Assessment (LCA), renewable energy mix, and green chemistry principles.',
        ],
        cards: [
          { q: 'What are the 3 pillars of Philippine core environmental laws for air, water, and solid waste?', a: 'RA 8749 (Clean Air Act), RA 9275 (Clean Water Act), and RA 9003 (Ecological Solid Waste Management Act).' },
          { q: 'Roughly what percentage of energy transfers from one trophic level to the next?', a: 'About 10% (the 10% ecological efficiency rule); the remaining ~90% is lost mostly as metabolic heat.' },
        ],
      },
      {
        code: 'PATHFIT4-T',
        short: 'PATHFIT 4: Sports',
        title: 'Physical Activities Towards Health and Fitness 4: Sports',
        units: '2u',
        prereq: 'PATHFIT2-T',
        notes: [
          'Individual, dual, and team sports mechanics: badminton, table tennis, volleyball, basketball, and arnis fundamentals.',
          'Sports Biomechanics & Conditioning: agility, reaction time, dynamic warm-up, RICE/PEACE & LOVE injury recovery.',
          'Officiating, tournament brackets (single/double elimination, round robin), sportsmanship, and fair play.',
        ],
        cards: [
          { q: 'How many total games are played in a single-elimination tournament with N teams?', a: 'N − 1 games (every game eliminates exactly one team until 1 champion remains).' },
          { q: 'What is the purpose of a dynamic warm-up before sports?', a: 'Raises muscle temperature, joint range of motion, and neuromuscular readiness to reduce strain injuries.' },
        ],
      },
      {
        code: 'GEC7-T',
        short: 'STS',
        title: 'Science, Technology and Society',
        units: '3u',
        prereq: 'None',
        notes: [
          'Historical Antecedents & Intellectual Revolutions: Copernican, Darwinian, Freudian, and Philippine pre-colonial to modern S&T (DOST).',
          'Human Flourishing & Technology: Heidegger’s “Question Concerning Technology”, Eudaimonia, and responsible engineering.',
          'Modern Bio/Nano/Info Issues: GMOs, gene therapy, nanotechnology, AI ethics, climate crisis, and data privacy.',
        ],
        cards: [
          { q: 'What Philippine agency leads national S&T policy, R&D grants, and agencies like ITDI & PNRI?', a: 'DOST — the Department of Science and Technology.' },
          { q: 'What does Aristotle’s concept of Eudaimonia mean in STS?', a: 'Human flourishing — living virtuously and purposefully, guiding technology to serve human dignity.' },
        ],
      },
      {
        code: 'GEC3-T',
        short: 'Contemporary World',
        title: 'The Contemporary World',
        units: '3u',
        prereq: 'None',
        notes: [
          'Dimensions of Globalization: economic (WTO, IMF, supply chains), political (UN, ASEAN), and cultural flows.',
          'Global Interstate System, Regionalism (ASEAN Economic Community), Global North vs. Global South divide.',
          'Sustainable Development Goals (UN SDGs 2030), global migration, food security, and global citizenship.',
        ],
        cards: [
          { q: 'How many UN Sustainable Development Goals (SDGs) make up the 2030 Agenda?', a: '17 SDGs — including SDG 6 (Clean Water), SDG 7 (Clean Energy), SDG 9 (Industry & Innovation), and SDG 13 (Climate Action).' },
          { q: 'What regional bloc connects the Philippines with 9 neighboring Southeast Asian economies?', a: 'ASEAN (Association of Southeast Asian Nations), founded in 1967 via the Bangkok Declaration.' },
        ],
      },
    ],
  },

  // ======================= 2ND YEAR · 2ND TERM =======================
  y2t2: {
    name: '2nd Year · 2nd Term',
    shortName: '2nd Term',
    year: 'y2',
    yearLabel: '2nd Year',
    heading: '2nd Year · 2nd Term Subjects',
    unitsBadge: '2nd Year · 18 Units (6 Subjects)',
    companion: {
      sprite: 'burette',
      persona: 'Thermo & Fluid Ops Partner',
      headline: 'Power Up: Thermodynamics & Unit Operations 1!',
      tagline: 'Enthalpy, Carnot cycles, Bernoulli pipes, and Biochem — Bibble’s got the steam tables ready!',
      milestone: 'Core ChemE Milestone: 1st/2nd Laws & Fluid Flow',
    },
    announcement:
      '2nd Year, 2nd Term loaded! 6 subjects: ChemE Thermodynamics, Unit Operations 1 (Lec/Lab), Biochemistry, Engineering Mechanics, Math in the Modern World, and Reading Visual Art.',
    quickChips: [
      { label: '1st & 2nd Law Thermo', text: 'Summarize the 1st and 2nd Laws of Thermodynamics for open steady-flow ChemE systems' },
      { label: 'Reynolds & Bernoulli', text: 'Explain laminar vs turbulent flow (Reynolds number) and the Extended Bernoulli equation with pump head' },
      { label: 'Enzyme kinetics (Km)', text: 'Explain the Michaelis-Menten equation and Lineweaver-Burk plot in Biochemistry' },
      { label: 'Truss equilibrium', text: 'How do you solve a 2D static truss using Method of Joints in Engineering Mechanics?' },
      { label: 'Quiz me!', text: 'quiz me' },
    ],
    subjects: [
      {
        code: 'THERMO1B-T',
        short: 'ChemE Thermodynamics',
        title: 'Chemical Engineering Thermodynamics',
        units: '3u',
        prereq: 'CHT130-LEC-T, MATH4ENG-T',
        notes: [
          '1st Law of Thermodynamics: Closed system ΔU = Q + W (or Q − W); Open steady-flow ΔH + ΔKE + ΔPE = Q + W_s.',
          'PVT Behavior & Equations of State: Ideal Gas, Compressibility Factor Z = PV/RT, Virial, van der Waals, Peng–Robinson EOS.',
          '2nd Law & Entropy: ΔS_total ≥ 0, Carnot efficiency η = 1 − T_C/T_H, Rankine steam power cycles, and vapor-compression refrigeration (COP).',
          'Phase & Solution Equilibria: Gibbs free energy ΔG = ΔH − TΔS, chemical potential μᵢ, fugacity, Raoult’s Law (yᵢP = xᵢPᵢ^sat), and activity coefficients.',
        ],
        cards: [
          { q: 'Write the Carnot thermal efficiency for a reversible heat engine between T_H and T_C.', a: 'η_Carnot = 1 − (T_C / T_H), where both temperatures MUST be in absolute units (Kelvin or Rankine).' },
          { q: 'State Raoult’s Law for ideal Vapor–Liquid Equilibrium (VLE).', a: 'yᵢ · P = xᵢ · Pᵢ^sat(T), relating vapor mole fraction yᵢ and liquid mole fraction xᵢ via pure-component vapor pressure.' },
          { q: 'What is the steady-flow 1st Law equation for an adiabatic throttling valve?', a: 'ΔH = 0 (isenthalpic process: h₁ = h₂), with Q = 0 and W_s = 0.' },
        ],
      },
      {
        code: 'CHT131A-T',
        labCode: 'CHT131AL-T',
        short: 'Unit Operations 1',
        title: 'Unit Operations 1 (Lec & Lab) — Fluid Mechanics & Mechanical Ops',
        units: '3u Lec + 1u Lab',
        prereq: 'CHT130-LEC-T, PHYSTECH-T',
        notes: [
          'Fluid Statics & Manometry: P = P₀ + ρgh, U-tube differential manometers, hydrostatic forces.',
          'Flow Regimes & Continuity: ṁ = ρAv; Reynolds number Re = ρvD/μ (Laminar < 2100, Transitional 2100–4000, Turbulent > 4000).',
          'Mechanical Energy Balance (Extended Bernoulli): ΔP/ρ + Δ(v²/2α) + gΔz + h_f = W_pump; Darcy–Weisbach h_f = f(L/D)(v²/2).',
          'Pumps, Flow Meters & Valves: Centrifugal pump curves, NPSH (avoiding cavitation), Venturi & Orifice meters, Rotameters.',
          'Mechanical Separations: Particle settling (Stokes’ Law), Filtration (Darcy cake filtration), Screening, Crushing/Grinding (Bond/Rittinger/Kick laws), Fluidization.',
        ],
        cards: [
          { q: 'What is the Reynolds number threshold for laminar vs turbulent pipe flow?', a: 'Re < 2100 is laminar (f = 64/Re Darcy, or 16/Re Fanning); Re > 4000 is turbulent.' },
          { q: 'What causes cavitation in a centrifugal pump and how do you prevent it?', a: 'Cavitation occurs when local liquid pressure drops below vapor pressure (NPSH_available < NPSH_required). Prevent by lowering fluid temp, increasing suction head, or reducing suction friction.' },
          { q: 'Write the Darcy–Weisbach friction head-loss equation.', a: 'h_f = f · (L / D) · (v² / 2g) in meters of fluid, where f is the Darcy friction factor.' },
        ],
      },
      {
        code: 'CHB411-T',
        short: 'Biochemistry',
        title: 'Biochemistry',
        units: '2u',
        prereq: 'OCHE212-LEC-T',
        notes: [
          'Biomolecules: Amino acids (zwitterions, pI) & protein folding (1°–4° structures), Carbohydrates (glycosidic bonds), Lipids (membranes), Nucleic acids (DNA/RNA).',
          'Enzyme Kinetics: Michaelis–Menten v = V_max[S]/(K_m + [S]), Lineweaver–Burk plot, competitive vs uncompetitive vs noncompetitive inhibition.',
          'Core Metabolism & Bioenergetics: ATP hydrolysis, Glycolysis (2 ATP + 2 NADH), Citric Acid (Krebs) Cycle, Oxidative Phosphorylation (~30–32 ATP/glucose).',
          'Industrial Bioprocess Link: Fermentation pathways (ethanol, lactic acid, citric acid) used in food & chemical plants.',
        ],
        cards: [
          { q: 'Write the Michaelis–Menten enzyme velocity equation and define K_m.', a: 'v = (V_max · [S]) / (K_m + [S]). K_m is the substrate concentration at which reaction velocity equals half of V_max.' },
          { q: 'How does a competitive inhibitor affect K_m and V_max?', a: 'Apparent K_m INCREASES (lower apparent affinity), while V_max stays UNCHANGED (can be overcome at high [S]).' },
        ],
      },
      {
        code: 'ES1-T',
        short: 'Engineering Mechanics',
        title: 'Engineering Mechanics (Statics & Dynamics)',
        units: '3u',
        prereq: 'PHYSTECH-T, MATH2-T',
        notes: [
          'Statics of Particles & Rigid Bodies: 2D/3D force resultants, Moments M = r × F, Couples, Free-Body Diagrams (FBDs), ΣF = 0, ΣM = 0.',
          'Structural Analysis: Trusses (Method of Joints & Method of Sections), Frames, Centroids (x̄, ȳ), and Area Moment of Inertia I (Parallel-Axis Theorem I = I_c + Ad²).',
          'Friction: Dry Coulomb friction F_max = μ_s·N, wedges, belt friction T₂/T₁ = e^(μβ).',
          'Dynamics Essentials: Kinematics (rectilinear/curvilinear), Newton’s 2nd Law ΣF = ma, Work–Energy, and Impulse–Momentum.',
        ],
        cards: [
          { q: 'State the three equations of 2D static equilibrium for a rigid body.', a: 'ΣFₓ = 0, ΣFᵧ = 0, and ΣM_O = 0.' },
          { q: 'Write the Parallel-Axis Theorem for area moment of inertia.', a: 'I = I_centroid + A · d², where d is the perpendicular distance between the centroidal axis and the parallel axis.' },
        ],
      },
      {
        code: 'GEC4-T',
        short: 'Math in Modern World',
        title: 'Mathematics in the Modern World',
        units: '3u',
        prereq: 'None',
        notes: [
          'Mathematics in Nature: Fibonacci sequence, Golden Ratio φ ≈ 1.618, symmetry groups, fractals, and tessellations.',
          'Mathematical Logic & Problem Solving: Polya’s 4-step method, truth tables, sets, inductive vs deductive reasoning.',
          'Data Management, Modular Arithmetic, Check Digits (ISBN/UPC), Linear Programming, and Financial Math (compound interest, annuities).',
        ],
        cards: [
          { q: 'What are Polya’s 4 steps of mathematical problem solving?', a: '1) Understand the problem, 2) Devise a plan, 3) Carry out the plan, 4) Look back & verify.' },
          { q: 'Write the compound interest formula.', a: 'A = P(1 + r/n)^(n·t), where P is principal, r is annual rate, n is compounds/year, and t is years.' },
        ],
      },
      {
        code: 'GEE13D-T',
        short: 'Reading Visual Art',
        title: 'Reading Visual Art (Free Elective)',
        units: '3u',
        prereq: 'None',
        notes: [
          'Visual Literacy & Semiotics: signifier/signified, denotation vs connotation, composition, focal point, color psychology.',
          'Reading Philippine & Global Visual Culture: murals, photography, digital media, editorial cartoons, architectural & industrial aesthetics.',
          'Critical Visual Frameworks: Formalism, Iconography, Contextual/Cultural Analysis, and Visual Rhetoric.',
        ],
        cards: [
          { q: 'In visual semiotics, what is the difference between denotation and connotation?', a: 'Denotation is the literal image shown; connotation is the cultural, emotional, or symbolic meaning it evokes.' },
        ],
      },
    ],
  },

  // ======================= 2ND YEAR · 3RD TERM =======================
  y2t3: {
    name: '2nd Year · 3rd Term',
    shortName: '3rd Term',
    year: 'y2',
    yearLabel: '2nd Year',
    heading: '2nd Year · 3rd Term Subjects',
    unitsBadge: '2nd Year · 17 Units (5 Subjects)',
    companion: {
      sprite: 'atom',
      persona: 'P-Chem & Unit Ops Coach',
      headline: 'Level Up: Heat/Mass Transfer & Physical Chemistry!',
      tagline: 'Heat exchangers, distillation columns, kinetics, and engineering stats — let’s master Unit Ops 2!',
      milestone: 'Sophomore Finale: Heat/Mass Transfer & P-Chem',
    },
    announcement:
      '2nd Year, 3rd Term ready! 5 subjects: Unit Operations 2 (Lec/Lab), Physical Chemistry (Lec/Lab), Engineering Data Analysis, Ethics, and Readings in Philippine History.',
    quickChips: [
      { label: 'LMTD heat exchanger', text: 'Walk me through designing a counter-current shell-and-tube heat exchanger using Q = U·A·ΔT_lm' },
      { label: 'McCabe-Thiele stages', text: 'Explain the McCabe-Thiele graphical method for binary distillation columns' },
      { label: 'Arrhenius kinetics', text: 'How do you find activation energy Ea from rate constants at two temperatures using Arrhenius equation?' },
      { label: 'Hypothesis & p-value', text: 'Explain Type I/II error, confidence intervals, and p-values in Engineering Data Analysis' },
      { label: 'Quiz me!', text: 'quiz me' },
    ],
    subjects: [
      {
        code: 'CHT212A-T',
        labCode: 'CHT212AL-T',
        short: 'Unit Operations 2',
        title: 'Unit Operations 2 (Lec & Lab) — Heat & Mass Transfer',
        units: '3u Lec + 1u Lab',
        prereq: 'CHT131A-T, THERMO1B-T',
        notes: [
          'Heat Transfer Modes: Conduction (Fourier’s Law q = −kA dT/dx), Convection (Newton’s Law q = hAΔT, Nu/Pr/Re), Radiation (Stefan–Boltzmann q = εσAT⁴).',
          'Heat Exchangers: Overall heat transfer coefficient U, fouling resistance R_f, and Log Mean Temperature Difference Q = U·A·F·ΔT_lm (counter-current > co-current).',
          'Mass Transfer Fundamentals: Fick’s Law of Diffusion J_A = −D_AB dC_A/dz, two-film theory, Sherwood/Schmidt numbers.',
          'Separation Processes: Binary Distillation (McCabe–Thiele, reflux ratio R, q-line), Gas Absorption (packed towers, HTU/NTU), Liquid–Liquid Extraction, Drying & Evaporation.',
        ],
        cards: [
          { q: 'Write the Log Mean Temperature Difference (LMTD) formula.', a: 'ΔT_lm = (ΔT₁ − ΔT₂) / ln(ΔT₁ / ΔT₂). Always compare counter-current end temperature differences.' },
          { q: 'Why is counter-current flow preferred over co-current flow in heat exchangers?', a: 'Counter-current gives a higher LMTD (less required area A) and allows the cold outlet temp to exceed the hot outlet temp.' },
          { q: 'In McCabe–Thiele distillation, what does the q-line represent?', a: 'The thermal condition of the feed (q = 1 saturated liquid vertical line; q = 0 saturated vapor horizontal line).' },
        ],
      },
      {
        code: 'PCHE231-LEC-T',
        labCode: 'PCHE231-LAB-T',
        short: 'Physical Chemistry',
        title: 'Physical Chemistry (Lec & Lab)',
        units: '3u Lec + 1u Lab',
        prereq: 'THERMO1B-T, MATH4ENG-T',
        notes: [
          'Chemical Thermodynamics & Equilibria: Gibbs–Helmholtz, Clausius–Clapeyron ln(P₂/P₁) = −(ΔH_vap/R)(1/T₂ − 1/T₁), van ’t Hoff equation.',
          'Phase Rule & Phase Diagrams: Gibbs Phase Rule F = C − P + 2, eutectic diagrams, azeotropes, and colligative properties (ΔT_b, ΔT_f, osmotic pressure Π = iMRT).',
          'Chemical Kinetics: 0th/1st/2nd-order integrated rate laws, half-lives, Arrhenius equation k = A·e^(−Ea/RT), steady-state approximation, catalysis.',
          'Surface & Electrochemistry: Langmuir & BET adsorption isotherms, colloidal stability, Debye–Hückel ionic strength, conductance.',
        ],
        cards: [
          { q: 'State Gibbs’ Phase Rule and define F, C, and P.', a: 'F = C − P + 2, where F = degrees of freedom, C = independent components, and P = number of phases in equilibrium.' },
          { q: 'Write the integrated rate law and half-life for a 1st-order reaction.', a: 'ln([A]/[A]₀) = −k·t, and t₁/₂ = ln(2)/k ≈ 0.693/k (independent of initial concentration!).' },
          { q: 'Write the Clausius–Clapeyron equation for vapor pressure vs temperature.', a: 'ln(P₂/P₁) = −(ΔH_vap / R) · (1/T₂ − 1/T₁), with T in Kelvin and R = 8.314 J/(mol·K).' },
        ],
      },
      {
        code: 'MATH3ENG-T',
        short: 'Engg Data Analysis',
        title: 'Engineering Data Analysis',
        units: '3u',
        prereq: 'MATH2-T',
        notes: [
          'Probability & Distributions: Bayes’ Theorem, Binomial, Poisson, Exponential (reliability!), and Normal (Z-score) distributions.',
          'Sampling & Estimation: Central Limit Theorem, Confidence Intervals (Z & Student’s t), sample size determination.',
          'Hypothesis Testing: Null H₀ vs Alternative H₁, p-value, Type I (α) & Type II (β) errors, t-test, Chi-square, and One-Way ANOVA.',
          'Regression & Quality Control: Least-squares linear regression (R²), residual diagnostics, and SPC control charts (X̄–R charts).',
        ],
        cards: [
          { q: 'What is the difference between a Type I error (α) and a Type II error (β)?', a: 'Type I (α): falsely rejecting a true null hypothesis (false positive). Type II (β): failing to reject a false null hypothesis (false negative).' },
          { q: 'When should you use a t-distribution instead of a Z-distribution for a confidence interval?', a: 'When the population standard deviation σ is unknown and estimated from sample s (especially for n < 30).' },
        ],
      },
      {
        code: 'GEC8-T',
        short: 'Ethics',
        title: 'Ethics',
        units: '3u',
        prereq: 'None',
        notes: [
          'Moral Frameworks: Virtue Ethics (Aristotle), Deontology (Kant’s Categorical Imperative), Utilitarianism (Mill), Natural Law (Aquinas), and Justice (Rawls).',
          'Moral Development (Kohlberg), cultural relativism vs universal human rights, and ethical decision-making models.',
          'Applied Engineering & Workplace Ethics: honesty in lab/plant reporting, whistleblowing, environmental stewardship, and public safety paramountcy.',
        ],
        cards: [
          { q: 'Contrast Utilitarianism and Kantian Deontology.', a: 'Utilitarianism judges actions by greatest net good for the greatest number (consequences); Deontology judges actions by universal moral duty and respecting persons as ends, never merely means.' },
        ],
      },
      {
        code: 'GEC2-T',
        short: 'Philippine History',
        title: 'Readings in Philippine History',
        units: '3u',
        prereq: 'None',
        notes: [
          'Historical Method: Primary vs Secondary sources, External criticism (authenticity) vs Internal criticism (credibility/bias).',
          'Key Primary Sources: Pigafetta’s Chronicle, Plasencia, Kartilya ng Katipunan, 1898 Declaration of Independence, Malolos/1935/1973/1987 Constitutions.',
          'Agrarian Reform, Taxation, Local/Oral History, and Philippine Heritage & Cultural Institutions.',
        ],
        cards: [
          { q: 'What is the difference between External and Internal historical criticism?', a: 'External criticism verifies physical authenticity of the document; Internal criticism evaluates the truthfulness, context, and bias of its contents.' },
        ],
      },
    ],
  },

  // ======================= 3RD YEAR · 1ST TERM =======================
  y3t1: {
    name: '3rd Year · 1st Term',
    shortName: '1st Term',
    year: 'y3',
    yearLabel: '3rd Year',
    heading: '3rd Year · 1st Term Subjects',
    unitsBadge: '3rd Year · 14 Units (6 Subjects)',
    companion: {
      sprite: 'process_control',
      persona: 'Control Room & AI Copilot',
      headline: 'Welcome to 3rd Year — Control Systems, Polymers & AI!',
      tagline: 'Laplace transfer functions, industrial wastewater, polymer synthesis, and engineering AI — let’s automate!',
      milestone: 'Junior Milestone: Process Dynamics & AI Engineering',
    },
    announcement:
      'Welcome to 3rd Year, 1st Term! 6 subjects: Process Dynamics & Control 1 (Lec/Lab), Industrial Waste Management, Polymer Chemistry, AI for Engineering Technologists, Technical Research, and Rizal.',
    quickChips: [
      { label: '1st-order transfer function', text: 'Derive the first-order transfer function G(s) = K / (τs + 1) and explain time constant τ' },
      { label: 'BOD / COD wastewater', text: 'Explain primary, secondary (activated sludge), and tertiary wastewater treatment plus BOD5 vs COD' },
      { label: 'Addition vs step polymers', text: 'Compare chain-growth (addition) and step-growth (condensation) polymerization with examples' },
      { label: 'ML for ChemE plants', text: 'How are supervised learning and soft sensors used in chemical engineering plants?' },
      { label: 'Quiz me!', text: 'quiz me' },
    ],
    subjects: [
      {
        code: 'PDC221-T',
        labCode: 'PDC221L-T',
        short: 'Process Control 1',
        title: 'Process Dynamics and Control 1 (Lec & Lab)',
        units: '1u Lec + 1u Lab',
        prereq: 'MATH4ENG-T, CHT212A-T',
        notes: [
          'Dynamic Modeling: Unsteady-state mass & energy balances, deviation variables y’(t) = y(t) − y_ss, and Taylor linearization.',
          'Transfer Functions: First-Order G(s) = K/(τs + 1) (63.2% response at t = τ) and Second-Order G(s) = K/(τ²s² + 2ζτs + 1).',
          'Damping Regimes: ζ < 1 underdamped (oscillatory, overshoot), ζ = 1 critically damped, ζ > 1 overdamped.',
          'Instrumentation & P&IDs: Sensors (RTD, thermocouple, DP level/flow), control valves (fail-open vs fail-closed), ISA-5.1 tag symbols (TIC, FIC, PIC, LIC).',
        ],
        cards: [
          { q: 'At time t = τ (one time constant), what percentage of its final step change has a 1st-order system reached?', a: '63.2% (since 1 − e⁻¹ ≈ 0.6321). It reaches ~95% at 3τ and ~99.3% at 5τ.' },
          { q: 'What does an ISA-5.1 P&ID tag like “TIC-101” stand for?', a: 'Temperature Indicating Controller on loop 101.' },
          { q: 'What damping ratio ζ produces oscillatory overshoot in a 2nd-order system?', a: '0 < ζ < 1 (underdamped). Overshoot OS = exp(−πζ / √(1 − ζ²)).' },
        ],
      },
      {
        code: 'CHT-IWM321-T',
        short: 'Industrial Waste Mgmt',
        title: 'Industrial Waste Management and Control',
        units: '3u',
        prereq: 'GEE11A-T, CHT212A-T',
        notes: [
          'Waste Characterization: BOD₅, COD, TSS, TDS, Oil & Grease, heavy metals, and DAO 2016-08 / DAO 2021-19 DENR effluent standards.',
          'Wastewater Treatment Train: Preliminary (screens, grit), Primary (clarifiers, DAF), Secondary Biological (Activated Sludge, UASB, Trickling Filter), Tertiary (adsorption, RO, disinfection).',
          'Air Pollution Control Equipment: Cyclones, Baghouse filters, Electrostatic Precipitators (ESP), Wet Scrubbers, Thermal Oxidizers.',
          'Hazardous Waste & RA 6969: Waste hierarchy (Reduce > Reuse > Recycle > Treat > Dispose), TSD facilities, manifest system, and cleaner production.',
        ],
        cards: [
          { q: 'Why is COD always greater than or equal to BOD₅ for the same industrial wastewater sample?', a: 'COD chemically oxidizes almost ALL organic matter (biodegradable + non-biodegradable), while BOD₅ only measures biodegradable organics over 5 days.' },
          { q: 'Which Philippine law regulates toxic substances and hazardous & nuclear wastes?', a: 'RA 6969 (Toxic Substances and Hazardous and Nuclear Wastes Control Act of 1990), enforced by DENR-EMB.' },
        ],
      },
      {
        code: 'PCH231-T',
        short: 'Polymer Chemistry',
        title: 'Polymer Chemistry',
        units: '2u',
        prereq: 'OCHE212-LEC-T, PCHE231-LEC-T',
        notes: [
          'Polymerization Mechanisms: Chain-growth (free-radical, cationic, anionic, Ziegler–Natta) vs Step-growth (polyesters, nylons, Carothers equation X_n = 1/(1 − p)).',
          'Molecular Weight Averages: Number-average M_n, Weight-average M_w, and Polydispersity Index PDI = M_w / M_n (≥ 1.0).',
          'Thermal & Mechanical Transitions: Glass transition temperature T_g (amorphous), Melting point T_m (crystalline), thermoplastics vs thermosets vs elastomers.',
          'Polymer Processing: Extrusion, injection molding, blow molding, vulcanization, and recycling resin codes (#1 PET – #7 Other).',
        ],
        cards: [
          { q: 'Define Polydispersity Index (PDI) and its minimum possible value.', a: 'PDI = M_w / M_n. Minimum value is 1.0 for a perfectly monodisperse polymer; broader distributions have larger PDI.' },
          { q: 'What is the difference between a thermoplastic and a thermoset?', a: 'Thermoplastics (PE, PP, PVC, PET) soften & remelt when heated; Thermosets (epoxy, Bakelite, vulcanized rubber) have covalent crosslinks and char instead of melting.' },
        ],
      },
      {
        code: 'AIET-T',
        short: 'AI for Engg Tech',
        title: 'Artificial Intelligence for Engineering Technologist',
        units: '2u',
        prereq: 'MATH3ENG-T',
        notes: [
          'AI & ML Foundations: Supervised (regression, classification), Unsupervised (clustering, PCA), and Reinforcement Learning.',
          'Model Workflow: Data cleaning, train/validation/test split, feature scaling, overfitting vs underfitting (bias–variance tradeoff), metrics (RMSE, R², F1, ROC-AUC).',
          'Neural Networks & Computer Vision: Perceptrons, activation functions (ReLU, sigmoid), backpropagation, CNNs for defect inspection.',
          'Industrial AI in ChemE: Predictive maintenance (vibration/temp anomalies), soft sensors, quality prediction, and responsible AI ethics.',
        ],
        cards: [
          { q: 'Why do we split a dataset into Training, Validation, and Test sets?', a: 'Train fits weights, Validation tunes hyperparameters/prevents overfitting, and Test measures unbiased generalization on unseen data.' },
          { q: 'What is a “soft sensor” in a chemical process plant?', a: 'An ML/statistical model that predicts hard-to-measure quality variables (like reactor composition or octane number) in real time from cheap sensor inputs (T, P, flow).' },
        ],
      },
      {
        code: 'TR-T',
        short: 'Technical Research',
        title: 'Technical Research',
        units: '2u',
        prereq: 'MATH3ENG-T',
        notes: [
          'Research Proposal Structure: Background, Statement of the Problem, Objectives, Significance, Scope & Delimitation, Conceptual Framework.',
          'Literature Review & Citation Ethics: IEEE/APA referencing, Scopus/ScienceDirect/Google Scholar search strategies, avoiding plagiarism.',
          'Experimental Design (DOE): Factorial designs (2^k), Response Surface Methodology (RSM), controls, replicates, and statistical validation (ANOVA).',
        ],
        cards: [
          { q: 'Why is a factorial experimental design better than One-Factor-At-a-Time (OFAT)?', a: 'Factorial DOE captures interaction effects between variables (e.g., Temp × Catalyst) with fewer total lab runs.' },
        ],
      },
      {
        code: 'GEM14-T',
        short: 'Life & Works of Rizal',
        title: 'The Life and Works of Jose Rizal',
        units: '3u',
        prereq: 'GEC2-T',
        notes: [
          'RA 1425 (Rizal Law): Historical mandate, nationalism, civic duty, and 19th-century Philippines under Spanish colonial rule.',
          'Rizal’s Major Works: Noli Me Tángere, El Filibusterismo, La Solidaridad essays (“Indolence of the Filipinos”, “The Philippines a Century Hence”).',
          'Rizal as Scientist & Technologist: Dapitan waterworks engineering, ophthalmology, natural history specimens, and community education.',
        ],
        cards: [
          { q: 'Which Philippine Republic Act mandates the study of Jose Rizal’s life, works, and writings?', a: 'RA 1425 (The Rizal Law of 1956), authored by Sen. Claro M. Recto.' },
        ],
      },
    ],
  },

  // ======================= 3RD YEAR · 2ND TERM =======================
  y3t2: {
    name: '3rd Year · 2nd Term',
    shortName: '2nd Term',
    year: 'y3',
    yearLabel: '3rd Year',
    heading: '3rd Year · 2nd Term Subjects',
    unitsBadge: '3rd Year · 10 Units (4 Subjects)',
    companion: {
      sprite: 'process_control',
      persona: 'Plant Design & PID Mentor',
      headline: 'Plant Scale-Up: PID Loops, CPI & Capstone 1!',
      tagline: 'Tune PID loops, trace real Philippine chemical plants, master food science, and kick off Project 1!',
      milestone: 'Junior Milestone: PID Control & Capstone Project 1',
    },
    announcement:
      '3rd Year, 2nd Term loaded! 4 core subjects: ChemE Tech Project 1, Chemical Process Industry (Lec/Lab), Food Chemistry, and Process Dynamics & Control 2 (Lec/Lab).',
    quickChips: [
      { label: 'Ziegler-Nichols PID', text: 'Explain P, PI, and PID controller tuning using Ziegler-Nichols ultimate gain Ku and period Pu' },
      { label: 'Haber-Bosch & Contact', text: 'Compare the Haber-Bosch ammonia process and Contact sulfuric acid process in Chemical Process Industry' },
      { label: 'Maillard & water activity', text: 'Explain water activity (aw), Maillard browning, and lipid rancidity in Food Chemistry' },
      { label: 'Capstone Project 1 outline', text: 'Help me plan Chapter 1-3 of my ChemE Technology Project 1 proposal' },
      { label: 'Quiz me!', text: 'quiz me' },
    ],
    subjects: [
      {
        code: 'PCDC322-T',
        labCode: 'PCDC322L-T',
        short: 'Process Control 2',
        title: 'Process Dynamics and Control 2 (Lec & Lab)',
        units: '1u Lec + 1u Lab',
        prereq: 'PDC221-T',
        notes: [
          'Feedback Control Modes: P (proportional offset), PI (integral eliminates offset), PID (derivative anticipates error rate).',
          'Stability Analysis: Routh–Hurwitz criterion, Root Locus, Bode plots (Gain Margin & Phase Margin).',
          'Controller Tuning: Ziegler–Nichols continuous cycling (K_u, P_u) and Cohen–Coon reaction curve methods.',
          'Advanced Plant Control: Cascade control, Feedforward control, Ratio control, Override/Split-range, and PLC/DCS/SCADA architectures.',
        ],
        cards: [
          { q: 'What is the main limitation of Proportional-only (P) control, and which mode fixes it?', a: 'P-only control leaves a permanent steady-state error called OFFSET. Adding Integral action (PI/PID) drives offset to zero.' },
          { q: 'When is Cascade Control preferred over single-loop feedback control?', a: 'When a fast secondary disturbance (like steam jacket pressure) affects a slow primary variable (like reactor temp) — the inner loop rejects it quickly.' },
        ],
      },
      {
        code: 'CHPI311-T',
        labCode: 'CHPI311L-T',
        short: 'Chem Process Industry',
        title: 'Chemical Process Industry (Lec & Lab)',
        units: '2u Lec + 1u Lab',
        prereq: 'CHT212A-T, OCHE212-LEC-T',
        notes: [
          'Inorganic Heavy Chemicals: Chlor-alkali (membrane cell NaOH/Cl₂), Contact Process (H₂SO₄ with V₂O₅), Haber–Bosch (NH₃), Portland Cement kilns.',
          'Organic & Petrochemical Processes: Crude oil fractional distillation, catalytic cracking (FCC), ethylene steam cracking, soap/detergent saponification & sulfonation.',
          'Philippine Key Industries: Coconut oil / oleochemicals (methyl esters / CME biodiesel), sugar milling & ethanol fermentation, glass/ceramics, pulp & paper.',
          'Block Flow Diagrams (BFD) & Process Flow Diagrams (PFD): unit symbols, stream tables, utilities, and mass/energy integration.',
        ],
        cards: [
          { q: 'What catalyst is used in the Contact Process to oxidize SO₂ to SO₃?', a: 'Vanadium(V) oxide (V₂O₅) at ~420–450°C.' },
          { q: 'Why is the membrane cell preferred over mercury and diaphragm cells in modern Chlor-Alkali plants?', a: 'Eliminates toxic mercury and asbestos while producing higher-purity NaOH at lower electrical energy consumption.' },
        ],
      },
      {
        code: 'CHM331A-T',
        short: 'Food Chemistry',
        title: 'Food Chemistry (Lec)',
        units: '2u',
        prereq: 'CHB411-T',
        notes: [
          'Water Activity (a_w = p/p₀): moisture sorption isotherms; microbial growth sharply slows below a_w ≈ 0.60.',
          'Carbohydrates & Browning: Starch gelatinization/retrogradation, pectin gels, enzymatic browning (polyphenol oxidase) vs non-enzymatic Maillard & caramelization.',
          'Lipids & Proteins: Triglyceride polymorphism, lipid autoxidation & antioxidants (BHT/tocopherols), protein denaturation, foaming, and emulsions.',
          'Food Additives, Shelf-Life & Safety: Preservatives, HACCP 7 principles, FDA Philippines food labeling & fortification standards.',
        ],
        cards: [
          { q: 'What reactants cause non-enzymatic Maillard browning in cooked foods?', a: 'A reducing sugar + an amino group (amino acid/protein) under heat, creating brown melanoidins and roasted aroma compounds.' },
          { q: 'Below roughly what water activity (a_w) does almost all microbial spoilage stop?', a: 'a_w < 0.60 (most bacteria stop below 0.85–0.91; yeasts/molds stop below 0.60–0.70).' },
        ],
      },
      {
        code: 'CHTP1-T',
        short: 'ChemE Project 1',
        title: 'Chemical Engineering Technology Project 1',
        units: '3u',
        prereq: 'TR-T',
        notes: [
          'Capstone Proposal & Design Conception: Identifying an industrial/community ChemE problem (value-added materials, waste-to-energy, water treatment, food/bioproducts).',
          'Technical Feasibility: Preliminary process flowsheet, raw material characterization, lab protocol, safety/hazard review (SDS), and bill of materials.',
          'Proposal Defense: Writing Chapters 1–3, Gantt chart schedule, experimental matrix (DOE), and defense presentation.',
        ],
        cards: [
          { q: 'What deliverables complete Chemical Engineering Technology Project 1?', a: 'Approved Chapters 1–3 proposal, preliminary process flowsheet, experimental/DOE methodology, safety & cost plan, and panel proposal defense.' },
        ],
      },
    ],
  },

  // ======================= 3RD YEAR · 3RD TERM =======================
  y3t3: {
    name: '3rd Year · 3rd Term',
    shortName: '3rd Term',
    year: 'y3',
    yearLabel: '3rd Year',
    heading: '3rd Year · 3rd Term Subjects',
    unitsBadge: '3rd Year · 15 Units (6 Subjects)',
    companion: {
      sprite: 'process_control',
      persona: 'Reliability & Tech Innovator',
      headline: 'Digital ChemE: Simulation, Coding & Terotechnology!',
      tagline: 'Python/process simulation, environmental chemistry, plant reliability (MTBF), and startup technopreneurship!',
      milestone: 'Junior Finale: Plant Simulation & Maintenance Readiness',
    },
    announcement:
      '3rd Year, 3rd Term ready! 6 subjects: Computer App & AI for ChemE, Computer Programming, Environmental Chemistry (Lec/Lab), Terotechnology (Lec/Lab), Technopreneurship, and Living in the IT Era.',
    quickChips: [
      { label: 'MTBF & Availability', text: 'Explain MTBF, MTTR, Preventive vs Predictive Maintenance, and OEE in Terotechnology' },
      { label: 'Python for ChemE', text: 'Show a clean Python script to compute Antoine vapor pressure and bubble point' },
      { label: 'Water & Air Chem', text: 'Explain carbonate alkalinity, eutrophication, and photochemical smog in Environmental Chemistry' },
      { label: 'Business Model Canvas', text: 'How do you build a Business Model Canvas and unit economics for a ChemE startup?' },
      { label: 'Quiz me!', text: 'quiz me' },
    ],
    subjects: [
      {
        code: 'TERO331-T',
        labCode: 'TERO331L-T',
        short: 'Terotechnology',
        title: 'Terotechnology (Lec & Lab) — Plant Maintenance & Asset Lifecycle',
        units: '2u Lec + 1u Lab',
        prereq: 'CHT212A-T, PCDC322-T',
        notes: [
          'Terotechnology Definition: Multidisciplinary management of physical assets across their entire life cycle (design → install → operate → maintain → replace) for minimum Life-Cycle Cost (LCC).',
          'Maintenance Strategies: Corrective (run-to-failure), Preventive (PM time-based), Predictive (PdM — vibration, thermography, ultrasound, oil analysis), and RCM (Reliability-Centered Maintenance).',
          'Reliability Metrics: MTBF = Operating Time / Failures, MTTR = Downtime / Repairs, Availability A = MTBF / (MTBF + MTTR), Bathtub failure curve, and OEE = Availability × Performance × Quality.',
          'Failure Analysis & TPM: FMEA (RPN = Severity × Occurrence × Detection), Root Cause Analysis (5 Whys, Fishbone), and Total Productive Maintenance.',
        ],
        cards: [
          { q: 'Write the formula for Inherent Equipment Availability (A) from MTBF and MTTR.', a: 'A = MTBF / (MTBF + MTTR). Higher MTBF and shorter MTTR push availability toward 100%.' },
          { q: 'How is Risk Priority Number (RPN) calculated in FMEA?', a: 'RPN = Severity (S) × Occurrence (O) × Detection (D), each scored 1–10 (max 1000).' },
          { q: 'What are the 3 phases of the reliability Bathtub Curve?', a: '1) Infant mortality (decreasing hazard), 2) Useful life (constant random failure rate), 3) Wear-out phase (increasing hazard).' },
        ],
      },
      {
        code: 'CHM332-T',
        labCode: 'CHM332L-T',
        short: 'Environmental Chem',
        title: 'Environmental Chemistry (Lec & Lab)',
        units: '1u Lec + 1u Lab',
        prereq: 'ACHE2A-T, GEE11A-T',
        notes: [
          'Aquatic Chemistry: Carbonate system (CO₂/H₂CO₃/HCO₃⁻/CO₃²⁻), Alkalinity, Dissolved Oxygen (DO, Winkler titration), water hardness, and eutrophication.',
          'Atmospheric Chemistry: Stratospheric ozone depletion (CFC Cl• radicals), tropospheric photochemical smog (NOₓ + VOCs + UV → O₃), acid rain (SO₂/NOₓ).',
          'Soil & Pollutant Fate: Adsorption partitioning (K_ow), bioaccumulation/biomagnification, heavy metal speciation (Pb, Hg, Cr⁶⁺, As).',
          'Environmental Lab Analysis: pH, conductivity, turbidity, DO/BOD, jar test coagulation-flocculation, and spectrophotometric nitrate/phosphate.',
        ],
        cards: [
          { q: 'What chemical species drive photochemical smog formation in cities?', a: 'Nitrogen oxides (NOₓ) + Volatile Organic Compounds (VOCs) + sunlight (UV), forming ground-level ozone (O₃) and PAN.' },
          { q: 'What is the purpose of a Jar Test in water treatment labs?', a: 'To determine the optimum coagulant dosage (e.g., alum or PAC) and pH for maximum turbidity removal by flocculation.' },
        ],
      },
      {
        code: 'CADCHT-T',
        short: 'Computer App & AI',
        title: 'Computer Application and Artificial Intelligence for ChemE Technologist',
        units: '1u',
        prereq: 'CAD1L-T, AIET-T',
        notes: [
          'Process Simulation Basics: Flowsheeting with DWSIM / Aspen / COCO — choosing thermodynamic property packages (Peng–Robinson, NRTL, Steam Tables), recycle tear streams, sensitivity studies.',
          'Spreadsheet Engineering: Excel/Sheets Goal Seek, Solver nonlinear optimization, curve fitting, and automated mass-balance tables.',
          'AI-Assisted Engineering Workflows: Prompting & validating engineering scripts, anomaly detection on plant CSV logs, and digital P&ID documentation.',
        ],
        cards: [
          { q: 'When simulating a polar liquid mixture like ethanol–water in DWSIM/Aspen, which property model class should you pick?', a: 'An activity-coefficient model like NRTL, UNIQUAC, or Wilson (rather than Ideal or basic Peng–Robinson) to capture non-ideal azeotrope behavior.' },
        ],
      },
      {
        code: 'COMP1A-T',
        short: 'Computer Programming',
        title: 'Computer Programming (Lec/Lab)',
        units: '3u',
        prereq: 'None',
        notes: [
          'Programming Fundamentals (Python/C): Variables, data types, conditionals (if/elif/else), loops (for/while), functions, lists/arrays, and file I/O.',
          'Numerical Methods in Code: Bisection & Newton–Raphson root finding, Simpson/Trapezoidal numerical integration, Euler/RK4 ODE solvers.',
          'Data & Plotting: NumPy arrays, CSV parsing, Pandas dataframes, and Matplotlib plots for lab calibration curves and process trends.',
        ],
        cards: [
          { q: 'What is the difference between a for-loop and a while-loop?', a: 'A for-loop iterates over a known sequence/range; a while-loop repeats until a convergence or stop condition becomes False (ideal for Newton–Raphson!).' },
        ],
      },
      {
        code: 'TECHNO-T',
        short: 'Technopreneurship',
        title: 'Technopreneurship',
        units: '3u',
        prereq: 'None',
        notes: [
          'Innovation & Customer Discovery: Design Thinking (Empathize → Define → Ideate → Prototype → Test), Value Proposition, and Lean Startup MVP.',
          'Business Model Canvas: 9 building blocks, TAM/SAM/SOM market sizing, unit economics (COGS, Gross Margin, Break-Even Point).',
          'Intellectual Property & PH Startup Ecosystem: IPOPHL patents/utility models/trademarks, DTI/SEC registration, and investor pitch deck.',
        ],
        cards: [
          { q: 'Write the Break-Even Volume formula in Technopreneurship.', a: 'Break-Even Units = Fixed Costs / (Selling Price per Unit − Variable Cost per Unit).' },
        ],
      },
      {
        code: 'GEE15-T',
        short: 'Living in the IT Era',
        title: 'Living in the IT Era (Free Elective)',
        units: '3u',
        prereq: 'None',
        notes: [
          'Computing Evolution, Internet architecture, Cloud Computing (IaaS/PaaS/SaaS), IoT & Industry 4.0 smart factories.',
          'Cybersecurity & Digital Citizenship: Phishing defense, MFA, encryption basics, RA 10173 (Philippine Data Privacy Act of 2012), and RA 10175 (Cybercrime Prevention Act).',
        ],
        cards: [
          { q: 'Which Philippine law governs personal data protection and created the National Privacy Commission (NPC)?', a: 'RA 10173 — the Data Privacy Act of 2012.' },
        ],
      },
    ],
  },

  // ======================= 4TH YEAR · 1ST TERM =======================
  y4t1: {
    name: '4th Year · 1st Term',
    shortName: '1st Term',
    year: 'y4',
    yearLabel: '4th Year',
    heading: '4th Year · 1st Term Subjects',
    unitsBadge: '4th Year · 11 Units (5 Subjects)',
    companion: {
      sprite: 'capstone_grad',
      persona: 'Senior Capstone & Safety Specialist',
      headline: 'Senior Year! Capstone 2, Nuclear, Biogas & Process Safety!',
      tagline: 'Finish your thesis strong, master HAZOP & RA 9297, nuclear decay, and prep for OJT next term!',
      milestone: 'Senior Milestone: Capstone Defense & Pre-OJT Readiness',
    },
    announcement:
      'Welcome to 4th Year, 1st Term! 5 senior subjects: ChemE Tech Project 2, Specialization 1 (Biogas & Boiler/Broiler Tech), Specialization 2 (Nuclear Chemistry), Laws/Ethics/Process Safety, and Seminars & Plant Visit.',
    quickChips: [
      { label: 'HAZOP & LOPA safety', text: 'Explain HAZOP guide words (NO, MORE, LESS, REVERSE) and Layer of Protection Analysis (LOPA)' },
      { label: 'RA 9297 ChemE Law', text: 'Summarize RA 9297 (Philippine Chemical Engineering Law) and RA 10657 (Chemistry Profession Act)' },
      { label: 'Biogas & Boiler eff.', text: 'Explain the 4 stages of anaerobic digestion for biogas and boiler thermal efficiency calculation' },
      { label: 'Nuclear decay & ALARA', text: 'Compare alpha, beta, gamma radiation, half-life decay law, and ALARA shielding principles' },
      { label: 'Open OJT Hub!', text: 'Take me to the OJT Hub to start shortlisting companies' },
    ],
    subjects: [
      {
        code: 'CHTP2-T',
        short: 'ChemE Project 2',
        title: 'Chemical Engineering Technology Project 2',
        units: '3u',
        prereq: 'CHTP1-T',
        notes: [
          'Experimental Execution & Prototype Fabrication: Lab trials, analytical characterization (FTIR, UV-Vis, proximate/ultimate tests, yield & purity).',
          'Data Analysis & Validation: Statistical testing (ANOVA/t-test), mass & energy balance verification, economic/cost feasibility.',
          'Final Manuscript & Oral Defense: Chapters 4–5 (Results, Discussion, Conclusions, Recommendations), journal-style abstract, and poster/prototype demo.',
        ],
        cards: [
          { q: 'What makes a strong Chapter 4 (Results & Discussion) in an engineering capstone?', a: 'Clear tables/graphs with units & error bars, statistical significance checks, mechanistic explanations of trends, and comparison against published benchmarks/standards.' },
        ],
      },
      {
        code: 'CHTS1-T',
        short: 'Spec 1: Biogas & Boiler',
        title: 'Chemical Engineering Technology Specialization 1 (Biogas & Boiler/Broiler Tech)',
        units: '3u',
        prereq: 'THERMO1B-T, CHT-IWM321-T',
        notes: [
          'Anaerobic Digestion (4 Stages): Hydrolysis → Acidogenesis → Acetogenesis → Methanogenesis; produces Biogas (~55–65% CH₄, 35–45% CO₂, trace H₂S).',
          'Digester Design & Parameters: C/N ratio (20–30:1), mesophilic (35–40°C) vs thermophilic (50–55°C), pH 6.8–7.2, Hydraulic Retention Time (HRT), OLR, and H₂S scrubbing.',
          'Industrial Steam Boilers: Fire-tube vs water-tube boilers, boiler efficiency η = [ṁ_s(h_s − h_f)] / (ṁ_fuel · HHV), blowdown, boiler feedwater treatment (softening, deaeration to prevent scale & corrosion).',
          'Agro-Industrial & Broiler Waste-to-Energy Integration: Converting poultry/livestock litter & farm wastes into clean biogas heat/power for plant & farm operations.',
        ],
        cards: [
          { q: 'List the 4 sequential biochemical stages of anaerobic digestion for biogas production.', a: '1) Hydrolysis, 2) Acidogenesis, 3) Acetogenesis, 4) Methanogenesis.' },
          { q: 'Why must Boiler Feedwater (BFW) be softened and deaerated before entering a steam boiler?', a: 'Softening removes Ca²⁺/Mg²⁺ hardness that causes insulating scale & tube overheating; deaeration removes dissolved O₂/CO₂ that cause pitting corrosion.' },
        ],
      },
      {
        code: 'CHTS2-T',
        short: 'Spec 2: Nuclear Chem',
        title: 'Chemical Engineering Technology Specialization 2 (Nuclear Chemistry)',
        units: '3u',
        prereq: 'PCHE231-LEC-T',
        notes: [
          'Radioactive Decay Modes: Alpha (⁴₂He, paper stops), Beta (⁰₋₁e, Al stops), Gamma (high-energy photon, thick Pb/concrete stops), Positron & Electron Capture.',
          'Decay Kinetics: N(t) = N₀·e^(−λt), Activity A = λN (1 Bq = 1 decay/s, 1 Ci = 3.7×10¹⁰ Bq), half-life t₁/₂ = ln(2)/λ.',
          'Nuclear Energetics: Mass defect Δm and Binding Energy E = Δm·c² (1 amu ≈ 931.5 MeV); Fission (²³⁵U) vs Fusion (D–T).',
          'Radiation Protection & Applications: ALARA (Time, Distance, Shielding), Dose (Gy vs Sv), PNRI Philippines regulations, medical radioisotopes, and industrial gauging/sterilization.',
        ],
        cards: [
          { q: 'What are the 3 core operational principles of ALARA radiation safety?', a: 'Minimize TIME of exposure, maximize DISTANCE from the source (inverse-square law), and use proper SHIELDING (paper/Al/lead).' },
          { q: 'How many decays per second equal 1 Becquerel (Bq) vs 1 Curie (Ci)?', a: '1 Bq = 1 disintegration/second; 1 Ci = 3.7 × 10¹⁰ Bq.' },
        ],
      },
      {
        code: 'LEPSCHT-T',
        short: 'Laws & Process Safety',
        title: 'Laws, Ethics and Process Safety for Chemical Engineering Technologist',
        units: '1u',
        prereq: 'GEC8-T, PCDC322-T',
        notes: [
          'Philippine Engineering & Safety Laws: RA 9297 (Chemical Engineering Law), RA 10657 (Chemistry Profession Act / Chemical Technician licensure), RA 11058 (OSH Law), and Fire Code (RA 9514).',
          'Process Safety Management (PSM): 14 OSHA PSM elements, Inherently Safer Design (Minimize, Substitute, Moderate, Simplify).',
          'Hazard Identification: HAZOP (Guide words: NO, MORE, LESS, AS WELL AS, REVERSE, OTHER THAN), What-If, Fault Tree, LOPA, and Swiss Cheese model.',
          'Chemical Hazards: GHS/SDS 16 sections, TLV/PEL exposure limits, LFL/UFL flammability limits, Relief Valves (PSV) & Rupture Discs.',
        ],
        cards: [
          { q: 'What are the 4 principles of Inherently Safer Design (ISD) in Process Safety?', a: '1) Minimize (smaller hazardous inventory), 2) Substitute (safer chemical), 3) Moderate (milder T/P), 4) Simplify (fewer error-prone parts).' },
          { q: 'Which Philippine Republic Act governs the Chemical Technician & Chemist profession?', a: 'RA 10657 (Chemistry Profession Act of 2015), while RA 9297 is the Chemical Engineering Law of 2004.' },
        ],
      },
      {
        code: 'SPV-T',
        short: 'Seminars & Plant Visit',
        title: 'Seminars and Plant Visit',
        units: '1u',
        prereq: 'CHPI311-T',
        notes: [
          'Industrial Plant Tour Etiquette & Safety: Mandatory PPE (hardhat, safety shoes, goggles), photo/NDA restrictions, and process observation checklists.',
          'Technical Plant Report Writing: Company profile, process flow diagram (PFD), utility & waste-treatment observations, QA/QC lab highlights, and safety insights.',
          'Career & Pre-OJT Preparation: Networking with plant engineers, tailoring a ChemE/BET resume, technical interview prep, and PIChE/ICP professional organizations.',
        ],
        cards: [
          { q: 'What key sections belong in an Industrial Plant Visit report?', a: 'Company profile, raw materials & product specs, Process Flow Diagram (PFD), major unit operations observed, QA/QC & safety/waste systems, and key engineering takeaways.' },
        ],
      },
    ],
  },

  // ======================= 4TH YEAR · 2ND TERM (OJT) =======================
  y4t2: {
    name: '4th Year · OJT (720 hrs)',
    shortName: '2nd Term · OJT',
    year: 'y4',
    yearLabel: '4th Year',
    heading: 'Supervised Industrial Training (720 hrs)',
    unitsBadge: '4th Year · 6 Units (720 Hours OJT)',
    isOjtTerm: true,
    companion: {
      sprite: 'ojt_hardhat',
      persona: 'OJT Hardhat Plant Buddy',
      headline: 'Hardhat On — Let’s Crush Your 720-Hour OJT!',
      tagline: 'Find your ideal ChemE plant, track applications, log live DTR hours, write daily journals, and export reports!',
      milestone: 'Final Milestone: Complete 720 Hours & Graduate!',
    },
    announcement:
      'OJT Term Activated! Track your entire 720-hour Supervised Industrial Training (SIT-OJT-T) from company search & applications to live DTR, daily journals, and Word/PDF documentation.',
    quickChips: [
      { label: 'Draft OJT cover letter', text: 'Help me write a strong OJT application cover letter for a TUP BET Chemical Engineering Technology student' },
      { label: 'OJT interview Q&As', text: 'Give me the top 10 technical and HR interview questions for a ChemE plant / QA-QC OJT intern in the Philippines' },
      { label: 'Summarize weekly log', text: 'Help me polish my weekly OJT accomplishment report in professional engineering tone' },
      { label: 'Lab & plant safety tips', text: 'Give me a Day-1 plant safety and PPE checklist for my ChemE OJT deployment' },
    ],
    subjects: [
      {
        code: 'SIT-OJT-T',
        short: 'OJT / SIT (720 hrs)',
        title: 'Supervised Industrial Training (720 hrs)',
        units: '6u · 720 Hours',
        prereq: '4th Year Standing / Pre-OJT Clearance',
        notes: [
          'Target Requirement: Complete 720 supervised industrial training hours (~90 eight-hour workdays / ~18 five-day weeks) in an approved chemical, manufacturing, QA/QC, water, energy, food, pharma, or testing facility.',
          'Pre-Deployment Documents: Updated Resume/CV, TUP Endorsement Letter, Memorandum of Agreement (MOA), Parent/Guardian Consent & Waiver, Medical Certificate, and Safety Orientation.',
          'During OJT Monitoring: Maintain signed Daily Time Records (DTR), structured Daily Journals, Weekly Accomplishment Reports, and photo documentation (with company NDA approval).',
          'Post-Deployment Deliverables: Certificate of Completion (720 hrs), Supervisor Performance Evaluation, and bound/digital OJT Narrative Report.',
        ],
        cards: [
          { q: 'At 8 hours/day, 5 days/week, how many weeks does a 720-hour OJT take?', a: '90 workdays = 18 full workweeks (about 4.2 months, excluding holidays).' },
          { q: 'What are the 4 core pre-deployment documents usually needed before starting OJT in the Philippines?', a: 'Resume/CV, University Endorsement Letter, signed MOA (Memorandum of Agreement), and Medical Certificate + Parent Waiver.' },
          { q: 'Under CHED CMO 104 s. 2017, what protects student interns during OJT?', a: 'Student Internship Program in the Philippines (SIPP) guidelines covering safe workplaces, training plans, MOA obligations, and maximum working hours.' },
        ],
      },
    ],
  },
};

export const YEARS_2_TO_4_FORMULAS = [
  // y2t1
  { term: 'y2t1', subj: 'CHT130-LEC-T', name: 'General Material Balance', expr: 'Accum = In − Out + Gen − Cons  |  Steady Non-Reactive: Σṁ_in = Σṁ_out', tip: 'Always pick a clear basis (e.g., 100 kg/h or 100 mol) and check DOF = 0.' },
  { term: 'y2t1', subj: 'CHT130-LEC-T', name: 'Extent of Reaction & % Excess', expr: 'nᵢ = nᵢ₀ + νᵢξ  |  %Excess = [(n_fed − n_stoich)/n_stoich] × 100%', tip: 'Stoichiometric coeff νᵢ is negative for reactants, positive for products.' },
  { term: 'y2t1', subj: 'MATH4ENG-T', name: '1st-Order Linear ODE', expr: 'y’ + P(x)y = Q(x)  ⇒  μ(x) = e^(∫P dx)  ⇒  y = (1/μ)∫μQ dx', tip: 'Normalize the leading coefficient of y’ to 1 before finding P(x)!' },
  { term: 'y2t1', subj: 'MATH4ENG-T', name: 'Laplace Derivative Rule', expr: 'L{f’(t)} = sF(s) − f(0)  |  L{e^(at)} = 1/(s − a)', tip: 'Bridge directly from ODEs to Process Control transfer functions!' },
  { term: 'y2t1', subj: 'OCHE212-LEC-T', name: 'Hückel Aromaticity & IR Bands', expr: '4n + 2 π e⁻ (n=0,1,2…)  |  IR: O–H ~3300, C=O ~1715, C≡N ~2250 cm⁻¹', tip: 'Check cyclic, planar, fully conjugated + 4n+2 π electrons.' },
  // y2t2
  { term: 'y2t2', subj: 'THERMO1B-T', name: '1st Law & Carnot Efficiency', expr: 'Closed: ΔU = Q + W  |  Open: ΔH + ΔKE + ΔPE = Q + W_s  |  η = 1 − T_C/T_H', tip: 'Always use Kelvin (K) in Carnot efficiency & ideal/real gas EOS!' },
  { term: 'y2t2', subj: 'THERMO1B-T', name: 'Raoult’s Law & Sensible/Latent Heat', expr: 'yᵢP = xᵢPᵢ^sat  |  Q = m·C_p·ΔT + m·λ_vap', tip: 'Use Antoine equation log₁₀(P^sat) = A − B/(T + C) for Pᵢ^sat.' },
  { term: 'y2t2', subj: 'CHT131A-T', name: 'Reynolds Number & Darcy–Weisbach', expr: 'Re = ρvD / μ  |  h_f = f·(L/D)·(v²/2g)  |  ΔP = f·(L/D)·(ρv²/2)', tip: 'Laminar Re < 2100 (f = 64/Re); Turbulent Re > 4000 (Colebrook/Haaland).' },
  { term: 'y2t2', subj: 'CHT131A-T', name: 'Extended Bernoulli & Pump Power', expr: 'ΔP/ρg + Δv²/2g + Δz + h_f = H_pump  |  P_shaft = (ρgQH_pump)/η', tip: '1 W = 1 J/s; divide watts by 745.7 to get horsepower (hp).' },
  { term: 'y2t2', subj: 'CHB411-T', name: 'Michaelis–Menten Enzyme Kinetics', expr: 'v = (V_max·[S]) / (K_m + [S])  |  1/v = (K_m/V_max)(1/[S]) + 1/V_max', tip: 'At [S] = K_m, reaction velocity v equals exactly ½ V_max.' },
  { term: 'y2t2', subj: 'ES1-T', name: 'Static Equilibrium & Parallel Axis', expr: 'ΣFₓ = 0, ΣFᵧ = 0, ΣM = 0  |  I = I_c + A·d²  |  F_f ≤ μ_s·N', tip: 'Draw a clean Free-Body Diagram (FBD) before writing any equilibrium equation.' },
  // y2t3
  { term: 'y2t3', subj: 'CHT212A-T', name: 'Heat Exchanger LMTD Design', expr: 'Q = U·A·F·ΔT_lm  |  ΔT_lm = (ΔT₁ − ΔT₂) / ln(ΔT₁ / ΔT₂)', tip: 'Counter-current flow maximizes ΔT_lm and minimizes required area A.' },
  { term: 'y2t3', subj: 'CHT212A-T', name: 'Fourier, Newton & Fick Transport', expr: 'q = −kA(dT/dx)  |  q = hAΔT  |  J_A = −D_AB(dC_A/dz)', tip: 'All three transport laws share the same flux = (diffusivity) × (driving gradient) structure!' },
  { term: 'y2t3', subj: 'PCHE231-LEC-T', name: 'Arrhenius & Clausius–Clapeyron', expr: 'ln(k₂/k₁) = −(Ea/R)(1/T₂ − 1/T₁)  |  ln(P₂/P₁) = −(ΔH_vap/R)(1/T₂ − 1/T₁)', tip: 'R = 8.314 J/(mol·K) — watch kJ vs J unit mismatches!' },
  { term: 'y2t3', subj: 'PCHE231-LEC-T', name: 'Gibbs Phase Rule & 1st-Order Rate', expr: 'F = C − P + 2  |  ln([A]/[A]₀) = −kt  |  t₁/₂ = 0.693 / k', tip: 'At a triple point (C=1, P=3), F = 0 (invariant T and P).' },
  { term: 'y2t3', subj: 'MATH3ENG-T', name: 'Confidence Interval & Z/t Statistic', expr: 'CI = x̄ ± t_(α/2, n−1)·(s / √n)  |  Z = (x̄ − μ₀) / (σ / √n)', tip: 'Use Student-t whenever population σ is unknown.' },
  // y3t1
  { term: 'y3t1', subj: 'PDC221-T', name: '1st & 2nd-Order Transfer Functions', expr: 'G₁(s) = K / (τs + 1)  |  G₂(s) = K / (τ²s² + 2ζτs + 1)', tip: 'Overshoot (0<ζ<1): OS = exp(−πζ / √(1 − ζ²)); 1st-order reaches 63.2% at t = τ.' },
  { term: 'y3t1', subj: 'CHT-IWM321-T', name: 'BOD₅ & Organic Loading Rate', expr: 'BOD₅ = [(DO_i − DO_f) − B] / P  |  OLR = (Q · COD) / V_reactor', tip: 'P = volumetric dilution fraction (mL sample / 300 mL BOD bottle).' },
  { term: 'y3t1', subj: 'PCH231-T', name: 'Polymer M_n, M_w, PDI & Carothers', expr: 'PDI = M_w / M_n  |  X_n = 1 / (1 − p)  (step-growth)', tip: 'For high MW step-growth polymers, conversion p must exceed 99% (X_n = 100).' },
  // y3t2
  { term: 'y3t2', subj: 'PCDC322-T', name: 'PID Law & Ziegler–Nichols Tuning', expr: 'u(t) = K_c[e + (1/τ_I)∫e dt + τ_D(de/dt)]  |  PID: K_c=0.6K_u, τ_I=P_u/2, τ_D=P_u/8', tip: 'PI tuning uses K_c = 0.45·K_u and τ_I = P_u / 1.2 for gentler response.' },
  { term: 'y3t2', subj: 'CHM331A-T', name: 'Water Activity & D-Value Thermal Kill', expr: 'a_w = p / p₀ = ERH / 100  |  log₁₀(N₀ / N) = t / D', tip: 'A 12D commercial sterilization of C. botulinum requires t = 12 × D₁₂₁°C.' },
  // y3t3
  { term: 'y3t3', subj: 'TERO331-T', name: 'MTBF, Availability, OEE & FMEA RPN', expr: 'A = MTBF / (MTBF + MTTR)  |  OEE = A × P × Q  |  RPN = S × O × D', tip: 'World-class OEE benchmark is ≥ 85%; prioritize highest RPN failure modes.' },
  { term: 'y3t3', subj: 'TECHNO-T', name: 'Break-Even & Gross Margin', expr: 'BEP = Fixed Costs / (Price − Variable Cost)  |  GM% = (Rev − COGS)/Rev', tip: 'Validate unit economics before scaling any pilot chemical product.' },
  // y4t1
  { term: 'y4t1', subj: 'CHTS1-T', name: 'Boiler Efficiency & Biogas Yield', expr: 'η_boiler = [ṁ_s(h_s − h_f)] / (ṁ_fuel·HHV)  |  CH₄ ≈ 0.35 m³ / kg COD_removed', tip: 'Typical biogas has LHV ≈ 21–23 MJ/Nm³ (~60% CH₄).' },
  { term: 'y4t1', subj: 'CHTS2-T', name: 'Radioactive Decay & Binding Energy', expr: 'N(t) = N₀·e^(−λt)  |  λ = ln(2)/t₁/₂  |  A = λN  |  E = Δm·c²', tip: 'After n half-lives, remaining fraction is (1/2)^n; 1 amu = 931.5 MeV.' },
  { term: 'y4t1', subj: 'LEPSCHT-T', name: 'Flammability & Relief Sizing', expr: 'LFL < C_vapor < UFL  |  ISD: Minimize · Substitute · Moderate · Simplify', tip: 'Keep flammable vapor mixtures below 25% of LFL or inert with N₂.' },
  // y4t2
  { term: 'y4t2', subj: 'SIT-OJT-T', name: '720-Hour OJT Pace Estimator', expr: 'Remaining Weeks = (720 − Hours_Logged) / Hours_Per_Week', tip: 'At 40 hrs/week, 720 hours takes 18 weeks; log DTR daily so nothing is missed!' },
];

export const YEARS_2_TO_4_QUIZ = [
  // y2t1
  { term: 'y2t1', subj: 'CHT130-LEC-T', q: 'In a steady-state recycle reactor system, why is a purge stream installed?', opts: ['To increase pressure drop', 'To prevent continuous buildup of inerts in the recycle loop', 'To cool the catalyst bed', 'To eliminate the need for a separator'], ans: 1, exp: 'Without a purge stream, non-reacting inert species accumulate indefinitely inside a recycle loop.' },
  { term: 'y2t1', subj: 'CHT130-LEC-T', q: 'Dry air is approximated as 21 mol% O₂ and 79 mol% N₂. What is the molar ratio of N₂ to O₂ in air?', opts: ['1.00', '2.50', '3.76', '4.76'], ans: 2, exp: '79 / 21 ≈ 3.76 mol N₂ per mol O₂ (and 4.76 mol air per mol O₂).' },
  { term: 'y2t1', subj: 'MATH4ENG-T', q: 'What is the integrating factor μ(x) for the linear ODE dy/dx + 3y = 6?', opts: ['3x', 'e^(3x)', 'e^(−3x)', 'ln(3x)'], ans: 1, exp: 'For y’ + P(x)y = Q(x) with P(x) = 3, μ(x) = e^(∫3 dx) = e^(3x).' },
  { term: 'y2t1', subj: 'OCHE212-LEC-T', q: 'Which carboxylic acid derivative reacts FASTEST in nucleophilic acyl substitution?', opts: ['Amide', 'Ester', 'Acid chloride', 'Carboxylic acid'], ans: 2, exp: 'Acid chlorides (RCOCl) are most reactive because Cl⁻ is an excellent leaving group and withdraws electron density.' },
  { term: 'y2t1', subj: 'GEE11A-T', q: 'Which Philippine Republic Act is the Clean Water Act of 2004?', opts: ['RA 8749', 'RA 9003', 'RA 9275', 'RA 6969'], ans: 2, exp: 'RA 9275 is the Philippine Clean Water Act of 2004 (RA 8749 = Clean Air; RA 9003 = Solid Waste).' },
  // y2t2
  { term: 'y2t2', subj: 'THERMO1B-T', q: 'A Carnot engine operates between 600 K and 300 K. What is its maximum possible thermal efficiency?', opts: ['25%', '50%', '67%', '75%'], ans: 1, exp: 'η = 1 − T_C/T_H = 1 − 300/600 = 0.50 = 50%.' },
  { term: 'y2t2', subj: 'THERMO1B-T', q: 'In a steady-flow adiabatic throttling valve (Joule–Thomson expansion), which property stays constant?', opts: ['Entropy S', 'Enthalpy H', 'Pressure P', 'Density ρ'], ans: 1, exp: 'With Q = 0, W_s = 0, and negligible ΔKE/ΔPE, the open-system 1st Law gives h₁ = h₂ (isenthalpic).' },
  { term: 'y2t2', subj: 'CHT131A-T', q: 'Water flows in a smooth pipe at Reynolds number Re = 1200. What is the flow regime and Darcy friction factor f?', opts: ['Laminar, f = 64/1200 ≈ 0.0533', 'Turbulent, f = 0.020', 'Laminar, f = 16/1200', 'Transitional, f = 0.064'], ans: 0, exp: 'Re < 2100 is laminar flow, where Darcy friction factor f = 64 / Re = 64 / 1200 ≈ 0.0533.' },
  { term: 'y2t2', subj: 'CHB411-T', q: 'In Michaelis–Menten enzyme kinetics, when [S] = K_m, what is the reaction velocity v?', opts: ['0', '0.25 V_max', '0.50 V_max', 'V_max'], ans: 2, exp: 'v = V_max·K_m / (K_m + K_m) = 0.50 V_max.' },
  { term: 'y2t2', subj: 'ES1-T', q: 'What are the 3 scalar equilibrium equations for a 2D rigid body?', opts: ['ΣFₓ=0, ΣFᵧ=0, ΣF_z=0', 'ΣFₓ=0, ΣFᵧ=0, ΣM=0', 'ΣMₓ=0, ΣMᵧ=0, ΣM_z=0', 'F = ma only'], ans: 1, exp: 'In 2D statics, force balance in x and y plus moment balance about any point ensure equilibrium.' },
  // y2t3
  { term: 'y2t3', subj: 'CHT212A-T', q: 'In a counter-current heat exchanger, ΔT₁ = 60°C and ΔT₂ = 20°C. What is ΔT_lm?', opts: ['40.0°C', '36.4°C', '30.0°C', '45.2°C'], ans: 1, exp: 'ΔT_lm = (60 − 20) / ln(60 / 20) = 40 / 1.0986 ≈ 36.4°C.' },
  { term: 'y2t3', subj: 'PCHE231-LEC-T', q: 'For a single-component substance (C = 1) at its triple point (P = 3), how many degrees of freedom F exist?', opts: ['0 (invariant)', '1', '2', '3'], ans: 0, exp: 'Gibbs Phase Rule: F = C − P + 2 = 1 − 3 + 2 = 0.' },
  { term: 'y2t3', subj: 'PCHE231-LEC-T', q: 'A 1st-order reaction has rate constant k = 0.0693 min⁻¹. What is its half-life t₁/₂?', opts: ['5 min', '10 min', '14.4 min', '69.3 min'], ans: 1, exp: 't₁/₂ = ln(2)/k = 0.693 / 0.0693 = 10 min.' },
  { term: 'y2t3', subj: 'MATH3ENG-T', q: 'Rejecting a null hypothesis H₀ when H₀ is actually TRUE is called a:', opts: ['Type I error (α)', 'Type II error (β)', 'Power of the test', 'Standard error'], ans: 0, exp: 'A Type I error is a false positive, occurring with probability α (significance level).' },
  // y3t1
  { term: 'y3t1', subj: 'PDC221-T', q: 'A 1st-order temperature sensor has time constant τ = 15 s. After a step change, how much of the final response is reached at t = 15 s?', opts: ['50.0%', '63.2%', '86.5%', '95.0%'], ans: 1, exp: '1 − e⁻¹ ≈ 0.6321 → 63.2% of the total step change at t = τ.' },
  { term: 'y3t1', subj: 'CHT-IWM321-T', q: 'Which biological wastewater process uses aerated suspended flocs of microorganisms with sludge recycle?', opts: ['Activated sludge process', 'Baghouse filtration', 'Electrostatic precipitation', 'Reverse osmosis'], ans: 0, exp: 'Activated sludge uses aeration tanks + secondary clarifiers with return activated sludge (RAS).' },
  { term: 'y3t1', subj: 'PCH231-T', q: 'In step-growth polymerization (Carothers equation), what monomer conversion p is needed to reach X_n = 100?', opts: ['50%', '90%', '99%', '99.9%'], ans: 2, exp: 'X_n = 1/(1 − p) → 100 = 1/(1 − p) → p = 0.99 = 99%.' },
  { term: 'y3t1', subj: 'AIET-T', q: 'A machine learning model achieves 99% accuracy on training data but 62% on unseen test data. What is happening?', opts: ['Underfitting', 'Overfitting', 'Optimal generalization', 'Zero variance'], ans: 1, exp: 'Overfitting occurs when a model memorizes training noise instead of learning generalizable patterns.' },
  // y3t2
  { term: 'y3t2', subj: 'PCDC322-T', q: 'Which PID controller term specifically eliminates steady-state offset after a sustained load disturbance?', opts: ['Proportional (P)', 'Integral (I)', 'Derivative (D)', 'Feedforward gain only'], ans: 1, exp: 'Integral action accumulates persistent error over time until steady-state offset reaches zero.' },
  { term: 'y3t2', subj: 'CHPI311-T', q: 'In the Contact Process for sulfuric acid manufacture, SO₃ is absorbed into 98% H₂SO₄ (forming oleum) instead of pure water because:', a: null, opts: ['SO₃ is insoluble in water', 'Direct absorption into water forms a hazardous, hard-to-condense acid mist', 'Oleum is colder than ice', 'Water destroys the V₂O₅ catalyst'], ans: 1, exp: 'SO₃ + H₂O is intensely exothermic and creates a corrosive H₂SO₄ mist that is very difficult to scrub.' },
  { term: 'y3t2', subj: 'CHM331A-T', q: 'Which food browning reaction occurs between reducing sugars and amino acids during baking or roasting?', opts: ['Enzymatic browning', 'Maillard reaction', 'Saponification', 'Hydrogenation'], ans: 1, exp: 'The Maillard reaction is non-enzymatic browning between reducing sugars and amino groups.' },
  // y3t3
  { term: 'y3t3', subj: 'TERO331-T', q: 'A centrifugal pump has MTBF = 950 hours and MTTR = 50 hours. What is its inherent Availability?', opts: ['90%', '95%', '98%', '50%'], ans: 1, exp: 'A = MTBF / (MTBF + MTTR) = 950 / (950 + 50) = 0.95 = 95%.' },
  { term: 'y3t3', subj: 'TERO331-T', q: 'Using vibration sensors and infrared thermography to schedule repairs right before failure is:', opts: ['Run-to-failure maintenance', 'Predictive Maintenance (PdM)', 'Corrective breakdown', 'Emergency shutdown'], ans: 1, exp: 'Predictive Maintenance (PdM) monitors real-time asset condition to intervene just in time.' },
  { term: 'y3t3', subj: 'CHM332-T', q: 'Which free radical from CFC photolysis catalytically destroys stratospheric ozone (O₃)?', opts: ['OH•', 'Cl•', 'Na⁺', 'SO₄²⁻'], ans: 1, exp: 'UV splits CFCs releasing Cl• radicals that catalytically convert O₃ to O₂.' },
  { term: 'y3t3', subj: 'TECHNO-T', q: 'A green soap startup has ₱30,000/mo fixed costs, ₱100 selling price, and ₱40 variable cost/bar. What is monthly break-even volume?', opts: ['300 bars', '500 bars', '750 bars', '1,000 bars'], ans: 1, exp: 'BEP = 30,000 / (100 − 40) = 30,000 / 60 = 500 bars/month.' },
  // y4t1
  { term: 'y4t1', subj: 'CHTS1-T', q: 'Which gas is the primary combustible fuel component (typically 55–65%) of raw anaerobic biogas?', opts: ['Carbon dioxide (CO₂)', 'Methane (CH₄)', 'Hydrogen sulfide (H₂S)', 'Nitrogen (N₂)'], ans: 1, exp: 'Methanogens produce CH₄ (~55–65%), which gives biogas its heating value.' },
  { term: 'y4t1', subj: 'CHTS2-T', q: 'A radioisotope has a half-life of 6 hours. What fraction of the original sample remains after 18 hours?', opts: ['1/2 (50%)', '1/4 (25%)', '1/8 (12.5%)', '1/16 (6.25%)'], ans: 2, exp: '18 h / 6 h = 3 half-lives → (1/2)³ = 1/8 = 12.5%.' },
  { term: 'y4t1', subj: 'LEPSCHT-T', q: 'Replacing a toxic, volatile solvent with water in a reactor exemplifies which Inherently Safer Design principle?', opts: ['Minimize', 'Substitute', 'Moderate', 'Simplify'], ans: 1, exp: 'Substitution replaces a hazardous substance with a safer material.' },
  { term: 'y4t1', subj: 'LEPSCHT-T', q: 'In a HAZOP study, what do guide words like “NO”, “MORE”, “LESS”, and “REVERSE” combine with?', opts: ['Process parameters (Flow, Temp, Pressure, Level)', 'Employee salaries', 'Marketing slogans', 'Building floorplans'], ans: 0, exp: 'HAZOP pairs Guide Words + Process Parameters (e.g., “NO FLOW”, “HIGH PRESSURE”) to identify deviations.' },
  // y4t2
  { term: 'y4t2', subj: 'SIT-OJT-T', q: 'An OJT student works 8 hours/day, 5 days/week. How many weeks are required to finish 720 hours?', opts: ['12 weeks', '15 weeks', '18 weeks', '24 weeks'], ans: 2, exp: '720 hrs ÷ 40 hrs/week = 18 weeks (90 workdays).' },
  { term: 'y4t2', subj: 'SIT-OJT-T', q: 'Before taking photos of plant equipment for your OJT narrative report, what should you ALWAYS do first?', opts: ['Post them on social media', 'Request permission from your plant supervisor / check NDA & safety zones', 'Use flash photography near flammable solvents', 'Skip asking to save time'], ans: 1, exp: 'Always respect company confidentiality (NDA) and hazardous-area electronics restrictions.' },
];

export const YEARS_2_TO_4_DAILY_QUESTS = {
  y2t1: [
    {
      id: 'q-y2t1-bal',
      subj: 'CHT130-LEC-T',
      topic: 'Steady-State Material Balance & DOF',
      ruleTitle: 'Species Conservation',
      equation: 'Σ(xᵢ·ṁ)_in = Σ(xᵢ·ṁ)_out  (No Reaction)',
      ruleExplain: 'Draw the process block diagram, label all knowns/unknowns, verify DOF = 0, and solve overall balances before internal streams.',
      exampleTitle: 'Ethanol–Water Distillation Split',
      exampleIntro: '100 kg/h of 40 wt% ethanol enters a column. Distillate is 90 wt% ethanol; bottoms is 5 wt% ethanol.',
      flow: ['Feed: 100 kg/h (40% EtOH)', 'Column (0.40×100 = 0.90D + 0.05B)', 'D = 41.2 kg/h · B = 58.8 kg/h'],
      exampleResult: 'D = 41.18 kg/h overhead, B = 58.82 kg/h bottoms.',
      tip: 'Always check that D + B equals your original Feed (41.18 + 58.82 = 100 kg/h)!',
    },
    {
      id: 'q-y2t1-ode',
      subj: 'MATH4ENG-T',
      topic: '1st-Order Linear ODEs & Mixing Tanks',
      ruleTitle: 'Integrating Factor Method',
      equation: 'y’ + P(x)y = Q(x)  ⇒  μ(x) = e^(∫P dx)',
      ruleExplain: 'Multiplying both sides by μ(x) collapses the left side into a single product-rule derivative d/dx[μy].',
      exampleTitle: 'CSTR Concentration Decay',
      exampleIntro: 'Solve dC/dt + 0.5C = 0 with C(0) = 2.0 M.',
      flow: ['P(t) = 0.5 → μ = e^(0.5t)', 'd/dt(C·e^(0.5t)) = 0', 'C(t) = 2.0·e^(−0.5t) M'],
      exampleResult: 'At t = 2 min, C(2) = 2.0·e⁻¹ = 0.736 M.',
      tip: 'Plug your final y(t) back into both the ODE and initial condition to be 100% sure!',
    },
  ],
  y2t2: [
    {
      id: 'q-y2t2-thermo',
      subj: 'THERMO1B-T',
      topic: 'Carnot Cycle & 2nd Law Limits',
      ruleTitle: 'Maximum Reversible Efficiency',
      equation: 'η_max = 1 − (T_C / T_H)  (Kelvin!)',
      ruleExplain: 'No real heat engine can surpass Carnot efficiency between the same hot and cold reservoirs.',
      exampleTitle: 'Geothermal Steam Turbine',
      exampleIntro: 'Steam enters at 227°C (500 K) and rejects heat at 27°C (300 K).',
      flow: ['T_H = 500 K, T_C = 300 K', 'η = 1 − 300/500', 'η_max = 40.0%'],
      exampleResult: 'Maximum theoretical work output is 40% of heat input Q_H.',
      tip: 'Never plug °C directly into Carnot — always add 273.15 first!',
    },
    {
      id: 'q-y2t2-fluid',
      subj: 'CHT131A-T',
      topic: 'Reynolds Number & Pipe Friction',
      ruleTitle: 'Flow Regime Classifier',
      equation: 'Re = (ρ · v · D) / μ',
      ruleExplain: 'Reynolds number compares inertial forces to viscous forces, determining whether flow is smooth laminar or chaotic turbulent.',
      exampleTitle: 'Water Transfer Line',
      exampleIntro: 'Water (ρ = 1000 kg/m³, μ = 0.001 Pa·s) flows at 1.5 m/s in a 0.05 m pipe.',
      flow: ['ρvD = 1000×1.5×0.05 = 75', 'Divide by μ = 0.001', 'Re = 75,000 (Turbulent)'],
      exampleResult: 'Re = 75,000 → Fully turbulent flow (use Moody/Haaland chart for f).',
      tip: 'Watch millimeter diameters: 50 mm = 0.050 m!',
    },
  ],
  y2t3: [
    {
      id: 'q-y2t3-hx',
      subj: 'CHT212A-T',
      topic: 'Heat Exchanger LMTD Sizing',
      ruleTitle: 'Counter-Current Design Equation',
      equation: 'Q = U · A · ΔT_lm  |  ΔT_lm = (ΔT₁ − ΔT₂) / ln(ΔT₁/ΔT₂)',
      ruleExplain: 'Compute hot-end and cold-end temperature differences first, then find the logarithmic mean to size heat transfer area A.',
      exampleTitle: 'Process Oil Cooler',
      exampleIntro: 'Q = 100 kW, U = 500 W/(m²·K), counter-current ΔT₁ = 60 K, ΔT₂ = 20 K.',
      flow: ['ΔT_lm = 40 / ln(3) = 36.41 K', 'A = 100,000 / (500 × 36.41)', 'Area A = 5.49 m²'],
      exampleResult: 'Requires 5.49 m² of clean heat-transfer surface area.',
      tip: 'Always convert kW to W when U is in W/(m²·K)!',
    },
    {
      id: 'q-y2t3-pchem',
      subj: 'PCHE231-LEC-T',
      topic: 'Arrhenius Activation Energy',
      ruleTitle: 'Temperature Sensitivity of k',
      equation: 'ln(k₂ / k₁) = −(Ea / R) · (1/T₂ − 1/T₁)',
      ruleExplain: 'Higher activation energy Ea makes a reaction rate much more sensitive to temperature changes.',
      exampleTitle: 'Reactor Heating Speed-Up',
      exampleIntro: 'A reaction doubles its rate constant (k₂/k₁ = 2) when heated from 300 K to 310 K.',
      flow: ['ln(2) = 0.6931', '1/300 − 1/310 = 1.075×10⁻⁴', 'Ea = 53.6 kJ/mol'],
      exampleResult: 'Ea ≈ 53.6 kJ/mol (classic rule-of-thumb doubling per 10°C!).',
      tip: 'R = 8.314 J/(mol·K) gives Ea in J/mol; divide by 1000 for kJ/mol.',
    },
  ],
  y3t1: [
    {
      id: 'q-y3t1-pdc',
      subj: 'PDC221-T',
      topic: '1st-Order Process Dynamics',
      ruleTitle: 'Step Response & Time Constant',
      equation: 'y(t) = K · M · (1 − e^(−t/τ))',
      ruleExplain: 'Process gain K sets the final steady change; time constant τ sets how fast the tank or heater responds.',
      exampleTitle: 'Stirred Heater Tank Step',
      exampleIntro: 'Gain K = 2°C/kW, τ = 5 min, step power M = 3 kW.',
      flow: ['Final ΔT = 2 × 3 = +6°C', 'At t = 5 min: 63.2% × 6°C', 'ΔT(5 min) = +3.79°C'],
      exampleResult: 'Reaches +3.79°C in 5 min and +5.70°C in 15 min (3τ).',
      tip: 'Large tank volume or heat capacity = larger τ = slower response!',
    },
    {
      id: 'q-y3t1-waste',
      subj: 'CHT-IWM321-T',
      topic: 'Industrial BOD₅ Calculation',
      ruleTitle: 'Dilution BOD Formula',
      equation: 'BOD₅ = (DO_initial − DO_final) / P',
      ruleExplain: 'Divide dissolved oxygen depletion over 5 days by the sample volume fraction P (V_sample / 300 mL).',
      exampleTitle: 'Food Plant Effluent Check',
      exampleIntro: '10 mL effluent in a 300 mL BOD bottle drops DO from 8.2 to 3.2 mg/L.',
      flow: ['P = 10 / 300 = 0.0333', 'ΔDO = 8.2 − 3.2 = 5.0 mg/L', 'BOD₅ = 5.0 / 0.0333 = 150 mg/L'],
      exampleResult: 'BOD₅ = 150 mg/L (exceeds DENR Class C 50 mg/L → needs biological treatment!).',
      tip: 'Valid BOD tests require ΔDO ≥ 2.0 mg/L and residual DO ≥ 1.0 mg/L.',
    },
  ],
  y3t2: [
    {
      id: 'q-y3t2-pid',
      subj: 'PCDC322-T',
      topic: 'Ziegler–Nichols PID Tuning',
      ruleTitle: 'Closed-Loop Ultimate Method',
      equation: 'PID: K_c = 0.6·K_u  |  τ_I = P_u / 2  |  τ_D = P_u / 8',
      ruleExplain: 'Find the proportional gain K_u where the loop oscillates steadily with period P_u, then compute tuned PID settings.',
      exampleTitle: 'Distillation Column Temp Loop',
      exampleIntro: 'Sustained oscillations occur at K_u = 8.0 with period P_u = 4.0 min.',
      flow: ['K_c = 0.6 × 8.0 = 4.8', 'τ_I = 4.0 / 2 = 2.0 min', 'τ_D = 4.0 / 8 = 0.5 min'],
      exampleResult: 'Start with K_c = 4.8, τ_I = 2.0 min, τ_D = 0.5 min, then fine-tune.',
      tip: 'If the loop is noisy, use PI tuning (τ_D = 0) so derivative kick doesn’t amplify noise!',
    },
  ],
  y3t3: [
    {
      id: 'q-y3t3-tero',
      subj: 'TERO331-T',
      topic: 'Plant Availability & OEE',
      ruleTitle: 'Reliability KPIs',
      equation: 'A = MTBF / (MTBF + MTTR)  |  OEE = A × P × Q',
      ruleExplain: 'Terotechnology optimizes both uptime (MTBF) and repair speed (MTTR) to minimize total lifecycle cost.',
      exampleTitle: 'Boiler Feed Pump Reliability',
      exampleIntro: 'Pump ran 1,920 h with 4 failures and 40 h total repair downtime.',
      flow: ['MTBF = 1920/4 = 480 h', 'MTTR = 40/4 = 10 h', 'A = 480 / 490 = 97.96%'],
      exampleResult: 'Inherent availability is 97.96% — predictive vibration checks can push it >99%!',
      tip: 'Always check whether downtime includes administrative waiting time (Operational vs Inherent Availability).',
    },
  ],
  y4t1: [
    {
      id: 'q-y4t1-nuc',
      subj: 'CHTS2-T',
      topic: 'Radioactive Decay & Half-Life',
      ruleTitle: 'Exponential Decay Law',
      equation: 'N(t) = N₀ · e^(−λt)  |  λ = 0.6931 / t₁/₂',
      ruleExplain: 'Every elapsed half-life cuts radioactive nuclei and activity exactly in half regardless of temperature or pressure.',
      exampleTitle: 'Technetium-99m Medical Tracer',
      exampleIntro: 'Tc-99m (t₁/₂ = 6.0 h) starts with activity A₀ = 800 MBq. Find activity after 18 h.',
      flow: ['n = 18 / 6 = 3 half-lives', 'A = 800 × (1/2)³', 'A = 100 MBq'],
      exampleResult: '100 MBq remains after 18 hours.',
      tip: 'Always pair decay calculations with ALARA: Time, Distance, Shielding!',
    },
    {
      id: 'q-y4t1-safety',
      subj: 'LEPSCHT-T',
      topic: 'HAZOP Deviation Analysis',
      ruleTitle: 'Guide Word + Parameter Matrix',
      equation: 'Deviation = Guide Word (NO / MORE / LESS / REVERSE) + Parameter',
      ruleExplain: 'Systematic team review catches runaway reactions, overpressure, and reverse-flow hazards before construction.',
      exampleTitle: 'Exothermic Reactor Cooling Loop',
      exampleIntro: 'Evaluate “NO + COOLING WATER FLOW” on a CSTR cooling jacket.',
      flow: ['Cause: Cooling pump trip', 'Consequence: Runaway temp & overpressure', 'Safeguard: High-T alarm + PSV + emergency quench'],
      exampleResult: 'Independent high-temp interlock + PSV prevent vessel rupture.',
      tip: 'Good HAZOPs always identify Cause → Consequence → Safeguards → Action Recommendation!',
    },
  ],
  y4t2: [
    {
      id: 'q-y4t2-ojt',
      subj: 'SIT-OJT-T',
      topic: '720-Hour OJT Daily Readiness',
      ruleTitle: 'Log · Reflect · Document',
      equation: '720 Hours = 90 Days × 8 hrs/day = 18 Weeks',
      ruleExplain: 'Consistency beats cramming: log your DTR clock-in/out every day and capture 3 crisp engineering observations while fresh.',
      exampleTitle: 'Weekly OJT Accomplishment Workflow',
      exampleIntro: 'Clock in daily on StudyBibble OJT Hub and export your signed DTR + Weekly Journal every Friday.',
      flow: ['Clock-In/Out DTR', 'Write 3-bullet Journal', 'Export Word/PDF for Supervisor'],
      exampleResult: 'Zero backlog at 720 hours — your Final OJT Narrative Report writes itself!',
      tip: 'Save supervisor-approved photos & process insights weekly while details are sharp!',
    },
  ],
};

// Auto-generate structured SUBJECT_PACKS entries (worked problems + downloadable quick-review sheets) for all Year 2-4 subjects
export const YEARS_2_TO_4_PACKS = {};

const WORKED_BY_CODE = {
  'CHT130-LEC-T': [
    {
      title: 'Steady-State Distillation Mass Balance',
      problem: '100 kg/h of a 40 wt% ethanol / 60 wt% water feed is separated into a 90 wt% ethanol distillate (D) and a 5 wt% ethanol bottoms (B). Find D and B.',
      steps: [
        'Overall balance: D + B = 100 → B = 100 − D.',
        'Ethanol balance: 0.40(100) = 0.90D + 0.05(100 − D) → 40 = 0.85D + 5.',
        'Solve: D = 35 / 0.85 = 41.18 kg/h; B = 100 − 41.18 = 58.82 kg/h.',
      ],
    },
  ],
  'MATH4ENG-T': [
    {
      title: '1st-Order Linear ODE via Integrating Factor',
      problem: 'Solve dy/dx + 2y = 4e^(−x) with initial condition y(0) = 5.',
      steps: [
        'Identify P(x) = 2 → integrating factor μ(x) = e^(∫2 dx) = e^(2x).',
        'Multiply ODE: d/dx[y·e^(2x)] = 4e^x → integrate: y·e^(2x) = 4e^x + C.',
        'Divide by e^(2x): y = 4e^(−x) + C·e^(−2x). Apply y(0)=5 → 5 = 4 + C → C = 1.',
      ],
    },
  ],
  'THERMO1B-T': [
    {
      title: 'Sensible + Latent Heat Duty of Water',
      problem: 'Find the heat Q needed to convert 2.0 kg of liquid water at 25°C into saturated steam at 100°C (Cp = 4.184 kJ/kg·K, λ_vap = 2257 kJ/kg).',
      steps: [
        'Sensible heat: Q₁ = m·Cp·ΔT = 2.0 × 4.184 × (100 − 25) = 627.6 kJ.',
        'Latent heat: Q₂ = m·λ_vap = 2.0 × 2257 = 4514.0 kJ.',
        'Total heat duty: Q = Q₁ + Q₂ = 5141.6 kJ.',
      ],
    },
  ],
  'CHT131A-T': [
    {
      title: 'Reynolds Number & Pipe Head Loss',
      problem: 'Water (ρ = 1000 kg/m³, μ = 0.001 Pa·s) flows at 2.0 m/s in a 50 mm ID pipe (L = 80 m, f = 0.020). Find Re and friction head loss h_f.',
      steps: [
        'Re = ρvD/μ = (1000 × 2.0 × 0.050) / 0.001 = 100,000 (Turbulent).',
        'Darcy–Weisbach: h_f = f(L/D)(v²/2g) = 0.020 × (80 / 0.050) × (4.0 / 19.62) = 6.52 m.',
      ],
    },
  ],
  'CHT212A-T': [
    {
      title: 'Counter-Current Heat Exchanger Area',
      problem: 'Hot oil cools from 140°C to 80°C while cold water heats from 30°C to 70°C. If Q = 120 kW and U = 450 W/(m²·K), find area A.',
      steps: [
        'Counter-current end differences: ΔT₁ = 140 − 70 = 70 K; ΔT₂ = 80 − 30 = 50 K.',
        'ΔT_lm = (70 − 50) / ln(70/50) = 20 / 0.3365 = 59.44 K.',
        'Area A = Q / (U·ΔT_lm) = 120,000 / (450 × 59.44) = 4.49 m².',
      ],
    },
  ],
  'PDC221-T': [
    {
      title: '1st-Order Tank Temperature Step Response',
      problem: 'A heater transfer function is G(s) = 2.5 / (4s + 1) [°C/kW]. Find ΔT after 4 min following a +2 kW step input.',
      steps: [
        'Identify K = 2.5 °C/kW, τ = 4 min, step M = 2 kW.',
        'Steady-state change ΔT_∞ = K·M = 2.5 × 2 = +5.0°C.',
        'At t = τ = 4 min: ΔT(4) = 5.0 × (1 − e⁻¹) = 3.16°C.',
      ],
    },
  ],
  'PCDC322-T': [
    {
      title: 'Ziegler–Nichols PID Controller Tuning',
      problem: 'A proportional-only test hits continuous cycling at K_u = 10 and period P_u = 6.0 min. Compute ZN PID parameters.',
      steps: [
        'Proportional gain: K_c = 0.6 × K_u = 6.0.',
        'Integral time: τ_I = P_u / 2 = 3.0 min.',
        'Derivative time: τ_D = P_u / 8 = 0.75 min.',
      ],
    },
  ],
  'TERO331-T': [
    {
      title: 'Pump MTBF, MTTR & Inherent Availability',
      problem: 'Over 2,400 operating hours, a chemical pump fails 3 times with total repair time of 24 hours. Find MTBF, MTTR, and Availability.',
      steps: [
        'MTBF = 2400 / 3 = 800 hours; MTTR = 24 / 3 = 8 hours.',
        'Availability A = 800 / (800 + 8) = 99.01%.',
      ],
    },
  ],
  'CHTS2-T': [
    {
      title: 'Radioactive Decay Activity Calculation',
      problem: 'Iodine-131 (t₁/₂ = 8.02 days) starts at 400 MBq. What activity remains after 24.06 days?',
      steps: [
        'Decay constant λ = ln(2)/8.02 = 0.08643 d⁻¹ (or n = 24.06 / 8.02 = 3 half-lives).',
        'A(t) = 400 × (1/2)³ = 50.0 MBq.',
      ],
    },
  ],
  'SIT-OJT-T': [
    {
      title: '720-Hour OJT Completion Schedule',
      problem: 'You have completed 280 hours so far and work 40 hours/week (Mon–Fri, 8 hrs/day). How many workdays and weeks remain?',
      steps: [
        'Remaining hours = 720 − 280 = 440 hours.',
        'Remaining workdays = 440 / 8 = 55 days → 440 / 40 = 11.0 weeks.',
      ],
    },
  ],
};

Object.values(YEARS_2_TO_4_CURRICULUM).forEach((termObj) => {
  (termObj.subjects || []).forEach((s) => {
    const worked = WORKED_BY_CODE[s.code] || [];
    YEARS_2_TO_4_PACKS[s.code] = {
      extraCards: [],
      workedProblems: worked,
      handouts: [
        {
          fileName: `${s.code.replace(/[^A-Za-z0-9]/g, '_')}_StudyBibble_Reviewer.md`,
          title: `${s.short} — StudyBibble Core Reviewer`,
          content: [
            `# ${s.code}: ${s.title} (${s.units})`,
            `Term: ${termObj.name} | Prerequisite: ${s.prereq || 'None'}`,
            '',
            '## Key Notes',
            ...(s.notes || []).map((n) => `- ${n}`),
            ...(worked.length
              ? [
                  '',
                  '## Worked Example',
                  ...worked.flatMap((w) => [`### ${w.title}`, w.problem, ...w.steps.map((st, idx) => `${idx + 1}. ${st}`)]),
                ]
              : []),
          ].join('\n'),
        },
      ],
      links: [],
    };
  });
});
