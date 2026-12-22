/**
 * StudyBibble A–Z Chemical Engineering & BET Technical Dictionary
 * Covers Years 1–4 + OJT across 10 engineering domains.
 * Searchable in Lab > Dictionary AND indexed in Global Search.
 */

export const CHEME_DICT_CATEGORIES = [
  { id: 'all', label: 'All terms' },
  { id: 'balances', label: 'Balances & Thermo' },
  { id: 'unitops', label: 'Unit Ops' },
  { id: 'control', label: 'Process Control' },
  { id: 'chem', label: 'Analytical, Org & P-Chem' },
  { id: 'materials', label: 'Polymers & Materials' },
  { id: 'env', label: 'Waste, Bio & Nuclear' },
  { id: 'safety', label: 'Safety, Laws & Tero' },
  { id: 'ojt', label: 'AI, Code & OJT' },
];

export const CHEME_DICTIONARY = [
  // --- Balances & Thermo ---
  { term: 'Accumulation', cat: 'balances', subj: 'CHT130-LEC-T', def: 'Rate of change of mass or energy inside a system boundary (dm/dt). Equals zero at steady state.', formula: 'Accum = In − Out + Gen − Cons' },
  { term: 'Adiabatic Process', cat: 'balances', subj: 'THERMO1B-T', def: 'A thermodynamic process with zero heat transfer across the system boundary (Q = 0).' },
  { term: 'Antoine Equation', cat: 'balances', subj: 'THERMO1B-T', def: 'Semi-empirical vapor pressure correlation relating pure-component saturation pressure to temperature.', formula: 'log₁₀(P^sat) = A − B / (T + C)' },
  { term: 'Basis of Calculation', cat: 'balances', subj: 'CHT130-LEC-T', def: 'A chosen reference mass, molar amount, or flow rate (e.g., 100 kg/h) used to anchor material balance calculations.' },
  { term: 'Carnot Efficiency', cat: 'balances', subj: 'THERMO1B-T', def: 'Maximum theoretical efficiency of any reversible heat engine operating between absolute temperatures T_H and T_C.', formula: 'η = 1 − T_C / T_H (K)' },
  { term: 'Compressibility Factor (Z)', cat: 'balances', subj: 'THERMO1B-T', def: 'Dimensionless ratio measuring real gas deviation from ideal gas behavior (Z = 1 for an ideal gas).', formula: 'Z = PV / (nRT)' },
  { term: 'Degree of Freedom (DOF)', cat: 'balances', subj: 'CHT130-LEC-T', def: 'Number of unknown stream variables minus independent balances and auxiliary equations. DOF = 0 means uniquely solvable.' },
  { term: 'Enthalpy (H)', cat: 'balances', subj: 'THERMO1B-T', def: 'Thermodynamic state function combining internal energy and flow work (H = U + PV), key to open-system energy balances.' },
  { term: 'Entropy (S)', cat: 'balances', subj: 'THERMO1B-T', def: 'Measure of molecular disorder and irreversibility; Second Law states ΔS_universe ≥ 0 for every real process.' },
  { term: 'Extent of Reaction (ξ)', cat: 'balances', subj: 'CHT130-LEC-T', def: 'Molar progress variable tracking species changes in a reacting system.', formula: 'nᵢ = nᵢ₀ + νᵢ·ξ' },
  { term: 'Fugacity (f)', cat: 'balances', subj: 'THERMO1B-T', def: 'Effective “corrected pressure” of a real gas or liquid used in non-ideal phase equilibrium (fᵢ^V = fᵢ^L).' },
  { term: 'Isenthalpic Throttling', cat: 'balances', subj: 'THERMO1B-T', def: 'Constant-enthalpy pressure drop across a valve or porous plug (Joule–Thomson expansion, h₁ = h₂).' },
  { term: 'Latent Heat (λ)', cat: 'balances', subj: 'THERMO1B-T', def: 'Energy absorbed or released during a constant-temperature phase change (fusion or vaporization).', formula: 'Q = m · λ' },
  { term: 'Purge Stream', cat: 'balances', subj: 'CHT130-LEC-T', def: 'A small bleed stream tapped off a recycle loop to prevent indefinite accumulation of inert gases or impurities.' },
  { term: 'Raoult’s Law', cat: 'balances', subj: 'THERMO1B-T', def: 'Ideal Vapor–Liquid Equilibrium relation stating partial pressure equals liquid mole fraction times pure vapor pressure.', formula: 'yᵢ·P = xᵢ·Pᵢ^sat' },
  { term: 'Sensible Heat', cat: 'balances', subj: 'THERMO1B-T', def: 'Thermal energy that changes a substance’s temperature without changing its phase.', formula: 'Q = m · C_p · ΔT' },

  // --- Unit Operations ---
  { term: 'Azeotrope', cat: 'unitops', subj: 'CHT212A-T', def: 'Constant-boiling liquid mixture whose vapor has the exact same composition as the liquid (y = x), blocking ordinary distillation.' },
  { term: 'Cavitation', cat: 'unitops', subj: 'CHT131A-T', def: 'Vapor bubble formation and violent collapse inside a pump impeller when suction pressure falls below vapor pressure (NPSH_a < NPSH_r).' },
  { term: 'Darcy–Weisbach Equation', cat: 'unitops', subj: 'CHT131A-T', def: 'Fundamental pipe friction head-loss relation for laminar or turbulent incompressible flow.', formula: 'h_f = f·(L/D)·(v²/2g)' },
  { term: 'Fick’s Law of Diffusion', cat: 'unitops', subj: 'CHT212A-T', def: 'Molar diffusive flux is proportional to the negative concentration gradient.', formula: 'J_A = −D_AB · (dC_A / dz)' },
  { term: 'Fourier’s Law', cat: 'unitops', subj: 'CHT212A-T', def: 'Conductive heat transfer rate is proportional to thermal conductivity k, area A, and negative temperature gradient.', formula: 'q = −k·A·(dT/dx)' },
  { term: 'LMTD (Log Mean Temp Diff)', cat: 'unitops', subj: 'CHT212A-T', def: 'Logarithmic average driving temperature difference across a heat exchanger.', formula: 'ΔT_lm = (ΔT₁ − ΔT₂) / ln(ΔT₁/ΔT₂)' },
  { term: 'McCabe–Thiele Method', cat: 'unitops', subj: 'CHT212A-T', def: 'Graphical x–y stage-stepping technique for finding theoretical trays in a binary distillation column.' },
  { term: 'NPSH (Net Positive Suction Head)', cat: 'unitops', subj: 'CHT131A-T', def: 'Absolute suction head above liquid vapor pressure at a pump inlet; keep NPSH_available > NPSH_required.' },
  { term: 'Overall Heat Transfer Coeff (U)', cat: 'unitops', subj: 'CHT212A-T', def: 'Combined conductance across inside film, tube wall, fouling layers, and outside film in a heat exchanger (W/m²·K).' },
  { term: 'Reflux Ratio (R)', cat: 'unitops', subj: 'CHT212A-T', def: 'Ratio of condensed liquid returned to the top of a distillation column to distillate product withdrawn (R = L / D).' },
  { term: 'Reynolds Number (Re)', cat: 'unitops', subj: 'CHT131A-T', def: 'Dimensionless ratio of inertial to viscous forces in fluid flow (< 2100 laminar, > 4000 turbulent).', formula: 'Re = ρ·v·D / μ' },
  { term: 'Stokes’ Law', cat: 'unitops', subj: 'CHT131A-T', def: 'Terminal settling velocity of small spherical particles in creeping laminar flow (Re_p < 1).', formula: 'v_t = g·d_p²·(ρ_p − ρ_f) / (18μ)' },

  // --- Process Dynamics & Control ---
  { term: 'Cascade Control', cat: 'control', subj: 'PCDC322-T', def: 'Two nested feedback loops where a slow primary (master) controller sets the setpoint for a fast secondary (slave) loop.' },
  { term: 'Damping Ratio (ζ)', cat: 'control', subj: 'PDC221-T', def: 'Dimensionless 2nd-order parameter determining oscillation: ζ < 1 underdamped, ζ = 1 critically damped, ζ > 1 overdamped.' },
  { term: 'Dead Time (θ)', cat: 'control', subj: 'PDC221-T', def: 'Pure transportation lag between an input change and the first observable sensor response (e^(−θs)); degrades loop stability.' },
  { term: 'Deviation Variable', cat: 'control', subj: 'PDC221-T', def: 'Perturbation from initial steady state, y’(t) = y(t) − y_ss, so initial conditions vanish cleanly in Laplace transforms.' },
  { term: 'Feedforward Control', cat: 'control', subj: 'PCDC322-T', def: 'Proactive control strategy that measures an incoming disturbance and adjusts the manipulated variable BEFORE process output drifts.' },
  { term: 'Offset (Steady-State Error)', cat: 'control', subj: 'PCDC322-T', def: 'Permanent difference between setpoint and final process variable left by Proportional-only (P) control; removed by Integral (I) mode.' },
  { term: 'P&ID (Piping & Instrumentation Diagram)', cat: 'control', subj: 'PDC221-T', def: 'Detailed engineering drawing showing all pipes, vessels, valves, sensors, and ISA-5.1 control loop tags (TIC, FIC, LIC, PIC).' },
  { term: 'PID Controller', cat: 'control', subj: 'PCDC322-T', def: 'Workhorse industrial feedback controller combining Proportional (present error), Integral (accumulated error), and Derivative (rate of change).' },
  { term: 'Time Constant (τ)', cat: 'control', subj: 'PDC221-T', def: 'Characteristic speed of a 1st-order system; output reaches 63.2% of its final step change after one τ.' },
  { term: 'Transfer Function G(s)', cat: 'control', subj: 'PDC221-T', def: 'Ratio of Laplace-transformed output deviation to input deviation: G(s) = Y(s) / U(s).' },
  { term: 'Ziegler–Nichols Tuning', cat: 'control', subj: 'PCDC322-T', def: 'Classic heuristic PID tuning method based on ultimate gain K_u and ultimate oscillation period P_u.' },

  // --- Analytical, Organic, Biochem, Food & P-Chem ---
  { term: 'Arrhenius Equation', cat: 'chem', subj: 'PCHE231-LEC-T', def: 'Relates chemical reaction rate constant k exponentially to activation energy Ea and absolute temperature T.', formula: 'k = A · exp(−Ea / RT)' },
  { term: 'Beer–Lambert Law', cat: 'chem', subj: 'ACHE2A-T', def: 'Linear relation between UV-Vis absorbance, molar absorptivity ε, path length b, and concentration c.', formula: 'A = ε · b · c' },
  { term: 'Buffer Solution', cat: 'chem', subj: 'ACHE1A-T', def: 'Weak acid + conjugate base pair that resists pH changes upon adding small amounts of acid or base.', formula: 'pH = pKa + log₁₀([A⁻]/[HA])' },
  { term: 'Clausius–Clapeyron Equation', cat: 'chem', subj: 'PCHE231-LEC-T', def: 'Connects vapor pressure at two temperatures to molar enthalpy of vaporization ΔH_vap.' },
  { term: 'Dixon’s Q-Test', cat: 'chem', subj: 'ACHE1A-T', def: 'Statistical outlier test for small replicate lab datasets (n = 3–10).', formula: 'Q = |suspect − nearest| / range' },
  { term: 'Gibbs Phase Rule', cat: 'chem', subj: 'PCHE231-LEC-T', def: 'Gives independent intensive variables (degrees of freedom F) for C components and P phases at equilibrium.', formula: 'F = C − P + 2' },
  { term: 'Hückel’s Rule', cat: 'chem', subj: 'OCHE212-LEC-T', def: 'Planar, cyclic, fully conjugated molecules with (4n + 2) π electrons possess exceptional aromatic stability.' },
  { term: 'Maillard Reaction', cat: 'chem', subj: 'CHM331A-T', def: 'Non-enzymatic browning between reducing sugars and amino groups during food heating, creating flavor and brown pigments.' },
  { term: 'Michaelis–Menten Constant (K_m)', cat: 'chem', subj: 'CHB411-T', def: 'Substrate concentration at which an enzyme achieves exactly half of its maximum reaction velocity (V_max / 2).' },
  { term: 'Nernst Equation', cat: 'chem', subj: 'ACHE2A-T', def: 'Calculates non-standard electrochemical cell potential E from E°, electron count n, and reaction quotient Q.', formula: 'E = E° − (0.05916/n)·log₁₀(Q)' },
  { term: 'Water Activity (a_w)', cat: 'chem', subj: 'CHM331A-T', def: 'Ratio of water vapor pressure in food to pure water (p/p₀); key predictor of microbial shelf life (safe < 0.60).' },

  // --- Polymers & Materials ---
  { term: 'Carothers Equation', cat: 'materials', subj: 'PCH231-T', def: 'Predicts average degree of polymerization X_n from fractional conversion p in step-growth polymerization.', formula: 'X_n = 1 / (1 − p)' },
  { term: 'Glass Transition Temp (T_g)', cat: 'materials', subj: 'PCH231-T', def: 'Temperature where an amorphous polymer transitions from a rigid glassy state to a flexible rubbery state.' },
  { term: 'Lever Rule', cat: 'materials', subj: 'FMSE-T', def: 'Determines weight fractions of two coexisting phases along a horizontal tie-line in a binary phase diagram.' },
  { term: 'Polydispersity Index (PDI)', cat: 'materials', subj: 'PCH231-T', def: 'Ratio of weight-average to number-average molar mass (M_w / M_n) measuring polymer chain-length spread.' },
  { term: 'Thermoplastic vs Thermoset', cat: 'materials', subj: 'PCH231-T', def: 'Thermoplastics soften and can be remolded upon heating; thermosets form permanent covalent crosslinks and cannot remelt.' },

  // --- Environmental, Waste, Biogas & Nuclear ---
  { term: 'Activated Sludge', cat: 'env', subj: 'CHT-IWM321-T', def: 'Aerobic suspended-growth biological wastewater treatment using aerated microbial flocs and secondary clarifier sludge recycle.' },
  { term: 'ALARA Principle', cat: 'env', subj: 'CHTS2-T', def: '“As Low As Reasonably Achievable” radiation protection via minimizing Time, maximizing Distance, and adding Shielding.' },
  { term: 'Anaerobic Digestion', cat: 'env', subj: 'CHTS1-T', def: 'Oxygen-free 4-stage microbial breakdown (Hydrolysis → Acidogenesis → Acetogenesis → Methanogenesis) producing CH₄-rich biogas.' },
  { term: 'Becquerel (Bq) & Curie (Ci)', cat: 'env', subj: 'CHTS2-T', def: 'Units of radioactive activity: 1 Bq = 1 nuclear decay/sec; 1 Ci = 3.7 × 10¹⁰ Bq.' },
  { term: 'BOD₅ & COD', cat: 'env', subj: 'CHT-IWM321-T', def: 'Biochemical Oxygen Demand (5-day biodegradable organics) vs Chemical Oxygen Demand (total oxidizable organics); COD ≥ BOD₅.' },
  { term: 'Boiler Feedwater (BFW) Treatment', cat: 'env', subj: 'CHTS1-T', def: 'Softening, demineralization, and deaeration of water entering steam boilers to prevent scale fouling and O₂ pitting corrosion.' },
  { term: 'Half-Life (t₁/₂)', cat: 'env', subj: 'CHTS2-T', def: 'Time required for half of the radioactive nuclei in a sample to decay.', formula: 't₁/₂ = ln(2) / λ ≈ 0.693 / λ' },
  { term: 'Jar Test', cat: 'env', subj: 'CHM332-T', def: 'Bench-scale coagulation–flocculation test used to find optimum coagulant dose (alum/PAC) and pH for turbidity removal.' },
  { term: 'Photochemical Smog', cat: 'env', subj: 'CHM332-T', def: 'Secondary urban air pollution (ground-level O₃, PAN) formed when NOₓ and VOCs react under UV sunlight.' },

  // --- Terotechnology, Safety & PH Laws ---
  { term: 'Availability (Inherent, A)', cat: 'safety', subj: 'TERO331-T', def: 'Fraction of time plant equipment is operable based on MTBF and MTTR.', formula: 'A = MTBF / (MTBF + MTTR)' },
  { term: 'FMEA & RPN', cat: 'safety', subj: 'TERO331-T', def: 'Failure Mode & Effects Analysis prioritizing risks by Risk Priority Number (Severity × Occurrence × Detection).' },
  { term: 'GHS & SDS (16 Sections)', cat: 'safety', subj: 'LEPSCHT-T', def: 'Globally Harmonized System chemical hazard pictograms and standardized 16-section Safety Data Sheets.' },
  { term: 'HAZOP Study', cat: 'safety', subj: 'LEPSCHT-T', def: 'Hazard & Operability structured team review pairing Guide Words (NO, MORE, LESS, REVERSE) with Process Parameters.' },
  { term: 'Inherently Safer Design (ISD)', cat: 'safety', subj: 'LEPSCHT-T', def: 'Four-pillar safety hierarchy: Minimize, Substitute, Moderate, and Simplify hazards at the design source.' },
  { term: 'MTBF & MTTR', cat: 'safety', subj: 'TERO331-T', def: 'Mean Time Between Failures (reliability) and Mean Time To Repair (maintainability).' },
  { term: 'OEE (Overall Equipment Effectiveness)', cat: 'safety', subj: 'TERO331-T', def: 'Manufacturing productivity KPI multiplying Availability × Performance × Quality (world-class ≥ 85%).' },
  { term: 'Predictive Maintenance (PdM)', cat: 'safety', subj: 'TERO331-T', def: 'Condition-based maintenance using vibration, IR thermography, ultrasound, and oil analysis to service assets right before failure.' },
  { term: 'RA 9297 & RA 10657', cat: 'safety', subj: 'LEPSCHT-T', def: 'Philippine Chemical Engineering Law of 2004 (RA 9297) and Chemistry Profession Act of 2015 governing Chemists & Chemical Technicians (RA 10657).' },
  { term: 'RA 10173 (Data Privacy Act)', cat: 'safety', subj: 'GEE15-T', def: 'Philippine law protecting individual personal information and establishing the National Privacy Commission (NPC).' },
  { term: 'Terotechnology', cat: 'safety', subj: 'TERO331-T', def: 'Lifecycle engineering and management of physical plant assets (from design to disposal) to minimize total Life-Cycle Cost.' },

  // --- AI, Programming, Technopreneurship & OJT ---
  { term: 'Break-Even Point (BEP)', cat: 'ojt', subj: 'TECHNO-T', def: 'Sales volume where total revenue equals total fixed + variable costs (zero net profit/loss).', formula: 'BEP = FC / (P − VC)' },
  { term: 'CHED CMO 104 s. 2017 (SIPP)', cat: 'ojt', subj: 'SIT-OJT-T', def: 'Philippine CHED Student Internship Program guidelines defining HTE safety, MOA obligations, training plans, and intern welfare.' },
  { term: 'DTR (Daily Time Record)', cat: 'ojt', subj: 'SIT-OJT-T', def: 'Official daily log of intern Time-In, Time-Out, break deductions, and supervisor verification counting toward the 720-hour OJT target.' },
  { term: 'DWSIM / Process Simulator', cat: 'ojt', subj: 'CADCHT-T', def: 'Steady-state and dynamic flowsheeting software solving coupled mass, energy, and VLE equations across plant unit operations.' },
  { term: 'HTE (Host Training Establishment)', cat: 'ojt', subj: 'SIT-OJT-T', def: 'Approved industrial plant, QA/QC lab, agency, or company hosting a TUP BET student for Supervised Industrial Training.' },
  { term: 'MOA (Memorandum of Agreement)', cat: 'ojt', subj: 'SIT-OJT-T', def: 'Formal legal agreement signed between the university (TUP) and the Host Training Establishment prior to OJT deployment.' },
  { term: 'Overfitting', cat: 'ojt', subj: 'AIET-T', def: 'When an AI/ML model memorizes training data noise and fails to generalize accurately to new unseen test data.' },
  { term: 'Soft Sensor', cat: 'ojt', subj: 'AIET-T', def: 'Machine learning or statistical estimator predicting lab-grade product quality online from continuous plant T/P/flow sensors.' },
];
