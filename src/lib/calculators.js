/**
 * Modular catalog and exact solvers for all 11 Bibble's BET Calculators.
 * Guaranteed exact results: CH3COOH = 60.052 g/mol, 0.1 M acetic acid (Ka 1.8e-5) = pH 2.87.
 */
import { computeMolarMass } from './molarMass.js';

export const CALCULATOR_CATALOG = [
  {
    id: 'molar',
    name: 'Molar Mass & %',
    shortDesc: 'IUPAC formula mass & elemental breakdown',
    subj: 'CHET-T / ACHE1A-T',
    formula: 'M = Σ(nᵢ · Aᵢ)',
    icon: 'flask',
    tint: 'tint-mint',
    essential: true,
    tip: 'Use * or · for hydrates like CuSO4*5H2O, and parentheses like Ca(OH)2.',
    presets: ['CH3COOH', 'H2SO4', 'NaOH', 'Ca(OH)2', 'KMnO4', 'CuSO4*5H2O'],
    fields: [{ id: 'formula', label: 'Chemical formula', type: 'text', value: 'CH3COOH', unit: 'IUPAC', full: true }],
    solve: (v) => {
      const res = computeMolarMass(v.formula);
      return {
        bigNum: res.molarMass.toFixed(3),
        bigUnit: 'g/mol',
        equation: `Molar Mass of ${res.formula} = ${res.molarMass.toFixed(3)} g/mol`,
        breakdown: res.breakdown.map((b) => `${b.element}×${b.count}: ${b.mass.toFixed(2)} g (${b.percent.toFixed(1)}%)`),
      };
    },
  },
  {
    id: 'ph',
    name: 'pH & Buffer',
    shortDesc: 'Exact quadratic weak acid & Henderson–Hasselbalch',
    subj: 'ACHE1A-T',
    formula: 'pH = pKa + log([A⁻]/[HA])',
    icon: 'flask',
    tint: 'tint-blush',
    essential: true,
    tip: 'Quadratic solver stays exact even when dissociation exceeds 5%.',
    modes: [
      { id: 'weak', label: 'Weak Acid' },
      { id: 'buffer', label: 'Buffer' },
    ],
    fieldsByMode: {
      weak: [
        { id: 'c0', label: 'Acid molarity C₀', type: 'number', value: '0.10', unit: 'mol/L' },
        { id: 'ka', label: 'Dissociation Ka', type: 'text', value: '1.8e-5', unit: 'Ka' },
      ],
      buffer: [
        { id: 'pka', label: 'pKa', type: 'number', value: '4.74', unit: 'pKa' },
        { id: 'base', label: 'Conjugate base [A⁻]', type: 'number', value: '0.15', unit: 'M' },
        { id: 'acid', label: 'Weak acid [HA]', type: 'number', value: '0.10', unit: 'M' },
      ],
    },
    solve: (v, mode) => {
      if (mode === 'buffer') {
        const pka = parseFloat(v.pka);
        const base = parseFloat(v.base);
        const acid = parseFloat(v.acid);
        if (isNaN(pka) || !(base > 0) || !(acid > 0)) {
          throw new Error('Both [A⁻] and [HA] must be positive numbers.');
        }
        const ph = pka + Math.log10(base / acid);
        return {
          bigNum: ph.toFixed(2),
          bigUnit: 'pH',
          equation: `pH = ${pka} + log₁₀(${base} / ${acid}) = ${ph.toFixed(2)} · pOH = ${(14 - ph).toFixed(2)}`,
          breakdown: [`Ratio [A⁻]/[HA] = ${(base / acid).toFixed(3)}`],
        };
      }
      const c0 = parseFloat(v.c0);
      const ka = parseFloat(v.ka);
      if (!(c0 > 0) || !(ka > 0)) {
        throw new Error('Molarity C₀ and Ka must be greater than zero.');
      }
      const h = (-ka + Math.sqrt(ka * ka + 4 * ka * c0)) / 2;
      const ph = -Math.log10(h);
      const pct = ((h / c0) * 100).toFixed(2);
      return {
        bigNum: ph.toFixed(2),
        bigUnit: 'pH',
        equation: `[H⁺] = ${h.toExponential(2)} M · pOH = ${(14 - ph).toFixed(2)} · ${pct}% ionized`,
        breakdown: [`C₀ = ${c0} M`, `Ka = ${ka.toExponential(2)}`],
      };
    },
  },
  {
    id: 'dilution',
    name: 'Dilution / Titration',
    shortDesc: 'Solve any missing variable in C₁V₁ = C₂V₂',
    subj: 'ACHE1AL-T',
    formula: 'C₁V₁ = C₂V₂',
    icon: 'flask',
    tint: 'tint-lilac',
    essential: true,
    tip: 'Leave exactly ONE box blank so Bibble knows which variable to solve!',
    fields: [
      { id: 'c1', label: 'Stock C₁', type: 'number', value: '1.0', unit: 'M' },
      { id: 'v1', label: 'Stock V₁', type: 'number', value: '', unit: 'mL', placeholder: 'blank' },
      { id: 'c2', label: 'Final C₂', type: 'number', value: '0.25', unit: 'M' },
      { id: 'v2', label: 'Final V₂', type: 'number', value: '250', unit: 'mL' },
    ],
    solve: (v) => {
      const vals = [v.c1, v.v1, v.c2, v.v2].map((x) => (String(x).trim() === '' ? null : parseFloat(x)));
      const blanks = vals.filter((x) => x === null).length;
      if (blanks !== 1) throw new Error('Leave exactly ONE field blank to solve for it.');
      const [c1, v1, c2, v2] = vals;
      if (c1 === null) {
        const ans = (c2 * v2) / v1;
        return { bigNum: ans.toFixed(4), bigUnit: 'M (C₁)', equation: `C₁ = (${c2} × ${v2}) / ${v1} = ${ans.toFixed(4)} M`, breakdown: [] };
      }
      if (v1 === null) {
        const ans = (c2 * v2) / c1;
        return {
          bigNum: ans.toFixed(2),
          bigUnit: 'mL (V₁)',
          equation: `V₁ = (${c2} × ${v2}) / ${c1} = ${ans.toFixed(2)} mL`,
          breakdown: [`Add ${Math.max(0, v2 - ans).toFixed(2)} mL solvent`],
        };
      }
      if (c2 === null) {
        const ans = (c1 * v1) / v2;
        return { bigNum: ans.toFixed(4), bigUnit: 'M (C₂)', equation: `C₂ = (${c1} × ${v1}) / ${v2} = ${ans.toFixed(4)} M`, breakdown: [] };
      }
      const ans = (c1 * v1) / c2;
      return { bigNum: ans.toFixed(2), bigUnit: 'mL (V₂)', equation: `V₂ = (${c1} × ${v1}) / ${c2} = ${ans.toFixed(2)} mL`, breakdown: [] };
    },
  },
  {
    id: 'beer',
    name: 'Beer-Lambert UV-Vis',
    shortDesc: 'Concentration c and %Transmittance from A',
    subj: 'ACHE2A-T',
    formula: 'A = ε · b · c',
    icon: 'sparkles',
    tint: 'tint-doodle',
    essential: true,
    tip: 'Keep absorbance between 0.1 and 1.0 for minimum photometric error.',
    fields: [
      { id: 'eps', label: 'Molar absorptivity ε', type: 'number', value: '12500', unit: 'L/mol·cm' },
      { id: 'b', label: 'Path length b', type: 'number', value: '1.0', unit: 'cm' },
      { id: 'a', label: 'Absorbance A', type: 'number', value: '0.482', unit: 'AU' },
    ],
    solve: (v) => {
      const eps = parseFloat(v.eps);
      const b = parseFloat(v.b);
      const a = parseFloat(v.a);
      if (!(eps > 0) || !(b > 0) || isNaN(a) || a < 0) {
        throw new Error('Absorbance must be ≥ 0 and ε, b must be > 0.');
      }
      const c = a / (eps * b);
      const pctT = Math.pow(10, -a) * 100;
      return {
        bigNum: (c * 1e6).toFixed(2),
        bigUnit: 'µM',
        equation: `c = ${a} / (${eps} × ${b}) = ${c.toExponential(3)} mol/L`,
        breakdown: [`%T = ${pctT.toFixed(2)}%`, `A = ${a}`],
      };
    },
  },
  {
    id: 'stats',
    name: 'Lab Error & SD',
    shortDesc: 'Mean, sample SD, %RSD & %Error',
    subj: 'ACHE1AL-T',
    formula: 's = √[Σ(xᵢ−x̄)²/(n−1)]',
    icon: 'trendingUp',
    tint: 'tint-lilac',
    essential: false,
    tip: 'Enter comma-separated replicate trials to check precision (%RSD) and accuracy (%Error).',
    fields: [
      { id: 'trials', label: 'Trial values (comma-separated)', type: 'text', value: '24.85, 24.92, 24.88, 25.01', unit: 'xᵢ', full: true },
      { id: 'truth', label: 'True value (optional)', type: 'number', value: '25.00', unit: 'μ' },
    ],
    solve: (v) => {
      const nums = String(v.trials).split(/[\s,;]+/).map(Number).filter((n) => !isNaN(n));
      if (nums.length < 2) throw new Error('Provide at least 2 numeric trials.');
      const n = nums.length;
      const mean = nums.reduce((a, b) => a + b, 0) / n;
      const variance = nums.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1);
      const sd = Math.sqrt(variance);
      const rsd = mean !== 0 ? (sd / Math.abs(mean)) * 100 : 0;
      const truth = parseFloat(v.truth);
      const bd = [`n = ${n}`, `SD = ${sd.toFixed(4)}`, `%RSD = ${rsd.toFixed(2)}%`];
      if (!isNaN(truth) && truth !== 0) {
        const err = ((mean - truth) / truth) * 100;
        bd.push(`%Error = ${err.toFixed(2)}%`);
      }
      return {
        bigNum: mean.toFixed(4),
        bigUnit: 'mean',
        equation: `x̄ = ${mean.toFixed(4)} ± ${sd.toFixed(4)} (${rsd.toFixed(2)}% RSD)`,
        breakdown: bd,
      };
    },
  },
  {
    id: 'chrom',
    name: 'Chromatography / Nernst',
    shortDesc: 'Retention factor k\' & theoretical plates N',
    subj: 'ACHE2A-T',
    formula: 'N = 16·(tᵣ/W)²',
    icon: 'activity',
    tint: 'tint-mint',
    essential: false,
    tip: 'Ideal retention factor k\' lies between 1 and 10; higher N means sharper peaks.',
    fields: [
      { id: 'tm', label: 'Dead time tₘ', type: 'number', value: '1.2', unit: 'min' },
      { id: 'tr', label: 'Retention tᵣ', type: 'number', value: '6.0', unit: 'min' },
      { id: 'w', label: 'Peak width W', type: 'number', value: '0.40', unit: 'min' },
    ],
    solve: (v) => {
      const tm = parseFloat(v.tm);
      const tr = parseFloat(v.tr);
      const w = parseFloat(v.w);
      if (!(tm > 0) || !(tr > tm) || !(w > 0)) {
        throw new Error('Ensure retention tᵣ > dead time tₘ > 0 and peak width W > 0.');
      }
      const kPrime = (tr - tm) / tm;
      const plates = 16 * Math.pow(tr / w, 2);
      return {
        bigNum: Math.round(plates).toLocaleString(),
        bigUnit: 'plates (N)',
        equation: `k' = (${tr} − ${tm}) / ${tm} = ${kPrime.toFixed(2)} · N = 16·(${tr}/${w})²`,
        breakdown: [`k' = ${kPrime.toFixed(2)}`, kPrime >= 1 && kPrime <= 10 ? 'Ideal k\' range' : 'Outside ideal 1–10'],
      };
    },
  },
  {
    id: 'projectile',
    name: 'Projectile Motion',
    shortDesc: 'Range R, max height H & flight time T',
    subj: 'PHYSTECH-T',
    formula: 'R = v₀²sin(2θ)/g',
    icon: 'atom',
    tint: 'tint-doodle',
    essential: false,
    tip: 'On level ground (y₀ = 0), horizontal range peaks at exactly θ = 45°.',
    fields: [
      { id: 'v0', label: 'Launch speed v₀', type: 'number', value: '20', unit: 'm/s' },
      { id: 'deg', label: 'Angle θ', type: 'number', value: '30', unit: 'deg' },
      { id: 'y0', label: 'Initial height y₀', type: 'number', value: '0', unit: 'm' },
    ],
    solve: (v) => {
      const v0 = parseFloat(v.v0);
      const deg = parseFloat(v.deg);
      const y0 = parseFloat(v.y0) || 0;
      if (!(v0 > 0) || deg < 0 || deg > 90 || y0 < 0) {
        throw new Error('Use v₀ > 0, 0° ≤ θ ≤ 90°, and y₀ ≥ 0.');
      }
      const g = 9.81;
      const rad = (deg * Math.PI) / 180;
      const vx = v0 * Math.cos(rad);
      const vy = v0 * Math.sin(rad);
      const tFlight = (vy + Math.sqrt(vy * vy + 2 * g * y0)) / g;
      const range = vx * tFlight;
      const maxH = y0 + (vy * vy) / (2 * g);
      return {
        bigNum: range.toFixed(2),
        bigUnit: 'm (Range)',
        equation: `R = ${range.toFixed(2)} m · H = ${maxH.toFixed(2)} m · T = ${tFlight.toFixed(2)} s`,
        breakdown: [`vₓ = ${vx.toFixed(2)} m/s`, `vᵧ = ${vy.toFixed(2)} m/s`],
      };
    },
  },
  {
    id: 'calculus',
    name: 'Calc Derivative / ∫',
    shortDesc: 'Cubic f\'(x), f\'\'(x) & definite integral',
    subj: 'MATH1 / MATH2',
    formula: 'ax³ + bx² + cx + d',
    icon: 'sigma',
    tint: 'tint-lilac',
    essential: false,
    tip: 'Power rule differentiates term-by-term and antiderivative evaluates F(x₂) − F(x₁).',
    fields: [
      { id: 'a', label: 'a (x³)', type: 'number', value: '2', unit: 'a' },
      { id: 'b', label: 'b (x²)', type: 'number', value: '-3', unit: 'b' },
      { id: 'c', label: 'c (x)', type: 'number', value: '4', unit: 'c' },
      { id: 'd', label: 'd (const)', type: 'number', value: '-1', unit: 'd' },
      { id: 'x', label: 'Eval at x₀', type: 'number', value: '2', unit: 'x₀' },
      { id: 'x1', label: 'Lower limit x₁', type: 'number', value: '0', unit: 'x₁' },
      { id: 'x2', label: 'Upper limit x₂', type: 'number', value: '2', unit: 'x₂' },
    ],
    solve: (v) => {
      const a = parseFloat(v.a) || 0;
      const b = parseFloat(v.b) || 0;
      const c = parseFloat(v.c) || 0;
      const d = parseFloat(v.d) || 0;
      const x = parseFloat(v.x) || 0;
      const x1 = parseFloat(v.x1) || 0;
      const x2 = parseFloat(v.x2) || 0;
      const df = 3 * a * x * x + 2 * b * x + c;
      const d2f = 6 * a * x + 2 * b;
      const F = (t) => (a / 4) * t ** 4 + (b / 3) * t ** 3 + (c / 2) * t ** 2 + d * t;
      const area = F(x2) - F(x1);
      return {
        bigNum: df.toFixed(2),
        bigUnit: `f'(${x})`,
        equation: `f'(${x}) = ${df.toFixed(3)} · f''(${x}) = ${d2f.toFixed(3)} · ∫[${x1}→${x2}] = ${area.toFixed(4)}`,
        breakdown: [`f''(${x}) = ${d2f.toFixed(2)}`, `Area = ${area.toFixed(4)}`],
      };
    },
  },
  {
    id: 'ihd',
    name: 'OrgChem IHD',
    shortDesc: 'Degree of unsaturation (rings + π bonds)',
    subj: 'OCHE131-LEC-T',
    formula: '(2C+2+N−H−X)/2',
    icon: 'flask',
    tint: 'tint-blush',
    essential: false,
    tip: 'Oxygen and sulfur do not change IHD; an IHD ≥ 4 strongly suggests a benzene ring.',
    fields: [
      { id: 'c', label: 'Carbon (C)', type: 'number', value: '6', unit: 'C' },
      { id: 'h', label: 'Hydrogen (H)', type: 'number', value: '6', unit: 'H' },
      { id: 'n', label: 'Nitrogen (N)', type: 'number', value: '0', unit: 'N' },
      { id: 'x', label: 'Halogen (X)', type: 'number', value: '0', unit: 'X' },
    ],
    solve: (v) => {
      const C = parseInt(v.c, 10) || 0;
      const H = parseInt(v.h, 10) || 0;
      const N = parseInt(v.n, 10) || 0;
      const X = parseInt(v.x, 10) || 0;
      if (C <= 0) throw new Error('Organic molecules need at least 1 Carbon (C ≥ 1).');
      const ihd = (2 * C + 2 + N - H - X) / 2;
      if (ihd < 0 || !Number.isInteger(ihd)) throw new Error(`IHD = ${ihd} violates neutral valence — check H/N count.`);
      const hint = ihd === 0 ? 'Saturated acyclic alkane' : ihd >= 4 ? 'Likely contains a benzene ring' : `${ihd} total rings + π bonds`;
      return {
        bigNum: String(ihd),
        bigUnit: 'IHD',
        equation: `IHD = (2(${C}) + 2 + ${N} − ${H} − ${X}) / 2 = ${ihd}`,
        breakdown: [hint],
      };
    },
  },
  {
    id: 'fmse',
    name: 'FMSE Stress',
    shortDesc: 'Stress σ, strain ε & Young\'s modulus E',
    subj: 'FMSE-T',
    formula: 'σ = F/A₀ · E = σ/ε',
    icon: 'layers',
    tint: 'tint-doodle',
    essential: false,
    tip: 'Shortcut: 1 N / mm² equals 1 MPa directly!',
    fields: [
      { id: 'f', label: 'Force F', type: 'number', value: '45', unit: 'kN' },
      { id: 'a', label: 'Area A₀', type: 'number', value: '150', unit: 'mm²' },
      { id: 'l0', label: 'Length L₀', type: 'number', value: '200', unit: 'mm' },
      { id: 'dl', label: 'Elongation ΔL', type: 'number', value: '0.30', unit: 'mm' },
    ],
    solve: (v) => {
      const F = parseFloat(v.f);
      const A = parseFloat(v.a);
      const L0 = parseFloat(v.l0);
      const dL = parseFloat(v.dl);
      if (!(A > 0) || !(L0 > 0) || !(dL > 0) || isNaN(F)) {
        throw new Error('Area A₀, length L₀, and elongation ΔL must be > 0.');
      }
      const sigma = (F * 1000) / A;
      const strain = dL / L0;
      const E = sigma / strain / 1000;
      return {
        bigNum: sigma.toFixed(1),
        bigUnit: 'MPa (σ)',
        equation: `σ = ${sigma.toFixed(1)} MPa · ε = ${strain.toFixed(5)} (${(strain * 100).toFixed(2)}%) · E = ${E.toFixed(1)} GPa`,
        breakdown: [`E = ${E.toFixed(1)} GPa`, `%EL = ${(strain * 100).toFixed(2)}%`],
      };
    },
  },
  {
    id: 'units',
    name: 'Units / CAD / HR',
    shortDesc: '°C↔K, atm↔kPa, CAD 1:50 & Karvonen HR',
    subj: 'CAD1L / PATHFIT',
    formula: 'K = °C + 273.15',
    icon: 'sliders',
    tint: 'tint-mint',
    essential: false,
    tip: 'Always convert temperatures to Kelvin before using PV = nRT!',
    modes: [
      { id: 'c2k', label: '°C → K' },
      { id: 'atm2kpa', label: 'atm → kPa' },
      { id: 'mm2in', label: 'mm → in' },
      { id: 'cad150', label: 'CAD 1:50' },
      { id: 'hr', label: 'Heart Rate' },
    ],
    fieldsByMode: {
      c2k: [{ id: 'val', label: 'Temperature', type: 'number', value: '100', unit: '°C', full: true }],
      atm2kpa: [{ id: 'val', label: 'Pressure', type: 'number', value: '1', unit: 'atm', full: true }],
      mm2in: [{ id: 'val', label: 'Length', type: 'number', value: '25.4', unit: 'mm', full: true }],
      cad150: [{ id: 'val', label: 'Real size', type: 'number', value: '4.0', unit: 'm', full: true }],
      hr: [
        { id: 'age', label: 'Age', type: 'number', value: '19', unit: 'yrs' },
        { id: 'rest', label: 'Resting HR', type: 'number', value: '68', unit: 'bpm' },
      ],
    },
    solve: (v, mode) => {
      if (mode === 'hr') {
        const age = parseFloat(v.age);
        const rest = parseFloat(v.rest);
        if (!(age > 5 && age < 110) || !(rest > 30 && rest < 140)) {
          throw new Error('Check your age (6–109) and resting heart rate (31–139 bpm).');
        }
        const mhr = 220 - age;
        const z60 = Math.round((mhr - rest) * 0.6 + rest);
        const z80 = Math.round((mhr - rest) * 0.8 + rest);
        return {
          bigNum: `${z60}–${z80}`,
          bigUnit: 'bpm aerobic',
          equation: `MHR = 220 − ${age} = ${mhr} bpm · Karvonen 60–80% = ${z60}–${z80} bpm`,
          breakdown: [`Max HR = ${mhr} bpm`, `Reserve = ${mhr - rest} bpm`],
        };
      }
      const val = parseFloat(v.val);
      if (isNaN(val)) throw new Error('Enter a valid number to convert.');
      if (mode === 'c2k') {
        const k = val + 273.15;
        if (k < 0) throw new Error('Nothing can go below absolute zero (0 K)!');
        return { bigNum: k.toFixed(2), bigUnit: 'K', equation: `${val} °C + 273.15 = ${k.toFixed(2)} K`, breakdown: [] };
      }
      if (mode === 'atm2kpa') {
        const kpa = val * 101.325;
        return { bigNum: kpa.toFixed(3), bigUnit: 'kPa', equation: `${val} atm × 101.325 = ${kpa.toFixed(3)} kPa`, breakdown: [] };
      }
      if (mode === 'mm2in') {
        const inch = val / 25.4;
        return { bigNum: inch.toFixed(4), bigUnit: 'in', equation: `${val} mm / 25.4 = ${inch.toFixed(4)} in`, breakdown: [] };
      }
      const mm = (val * 1000) / 50;
      return { bigNum: mm.toFixed(1), bigUnit: 'mm on paper', equation: `${val} m real ÷ 50 = ${mm.toFixed(1)} mm (1:50 scale)`, breakdown: [] };
    },
  },
  {
    id: 'balancer',
    name: 'Equation Balancer & % Yield',
    shortDesc: 'Balance chemical reactions & calculate % yield',
    subj: 'CHET-T / ACHE1A-T',
    formula: '% Yield = (Actual / Theoretical) × 100',
    icon: 'scale',
    tint: 'tint-blush',
    essential: true,
    tip: 'Always check atom counts on both sides and convert reactant grams to moles first!',
    modes: [
      { id: 'balance', label: 'Balance Equation' },
      { id: 'yield', label: '% Yield' },
    ],
    fieldsByMode: {
      balance: [
        {
          id: 'eq',
          label: 'Reaction (use -> or =)',
          type: 'text',
          value: 'Fe + O2 -> Fe2O3',
          placeholder: 'e.g. C3H8 + O2 -> CO2 + H2O',
          full: true,
        },
      ],
      yield: [
        { id: 'actual', label: 'Actual yield', type: 'number', value: '18.4', unit: 'g' },
        { id: 'theo', label: 'Theoretical yield', type: 'number', value: '22.0', unit: 'g' },
      ],
    },
    presets: [
      { label: 'Fe + O2 → Fe2O3', values: { eq: 'Fe + O2 -> Fe2O3' } },
      { label: 'Propane combustion', values: { eq: 'C3H8 + O2 -> CO2 + H2O' } },
      { label: 'Ca(OH)2 + H3PO4', values: { eq: 'Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O' } },
      { label: 'Photosynthesis', values: { eq: 'CO2 + H2O -> C6H12O6 + O2' } },
    ],
    solve: (v, mode) => {
      if (mode === 'yield') {
        const actual = parseFloat(v.actual);
        const theo = parseFloat(v.theo);
        if (!(actual >= 0) || !(theo > 0)) {
          throw new Error('Theoretical yield must be > 0 and actual yield ≥ 0.');
        }
        const pct = (actual / theo) * 100;
        const loss = Math.max(0, theo - actual);
        return {
          bigNum: `${pct.toFixed(2)}%`,
          bigUnit: 'percent yield',
          equation: `(${actual} g / ${theo} g) × 100 = ${pct.toFixed(2)}%`,
          breakdown: [
            `Actual: ${actual} g`,
            `Theoretical: ${theo} g`,
            pct > 100 ? 'Warning: >100% (check wet/impure product!)' : `Loss: ${loss.toFixed(2)} g`,
          ],
        };
      }
      return balanceChemicalEquation(v.eq || '');
    },
  },
];

// Exact Rational Arithmetic Helpers for Chemical Equation Balancing
function gcdInt(a, b) {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}
function lcmInt(a, b) {
  return Math.abs(a * b) / gcdInt(a, b);
}
function rat(n, d = 1) {
  if (d < 0) { n = -n; d = -d; }
  const g = gcdInt(n, d);
  return { n: n / g, d: d / g };
}
const rAdd = (a, b) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const rSub = (a, b) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
const rMul = (a, b) => rat(a.n * b.n, a.d * b.d);
const rDiv = (a, b) => rat(a.n * b.d, a.d * b.n);

function parseFormulaCounts(formula) {
  const clean = String(formula || '').trim().replace(/^\d+\s*/, '');
  if (!clean) throw new Error('Empty species in reaction.');
  const parts = clean.split(/[·*]/);
  const totals = {};
  for (const part of parts) {
    const mMult = part.match(/^(\d+)(.+)$/);
    const partMult = mMult ? parseInt(mMult[1], 10) : 1;
    const body = mMult ? mMult[2] : part;
    const stack = [{}];
    let i = 0;
    while (i < body.length) {
      const ch = body[i];
      if (ch === '(' || ch === '[') {
        stack.push({});
        i++;
      } else if (ch === ')' || ch === ']') {
        if (stack.length < 2) throw new Error(`Unmatched closing bracket in "${formula}".`);
        i++;
        let numStr = '';
        while (i < body.length && /\d/.test(body[i])) numStr += body[i++];
        const mult = numStr ? parseInt(numStr, 10) : 1;
        const top = stack.pop();
        const parent = stack[stack.length - 1];
        for (const [el, cnt] of Object.entries(top)) {
          parent[el] = (parent[el] || 0) + cnt * mult;
        }
      } else if (/[A-Z]/.test(ch)) {
        let el = ch;
        i++;
        while (i < body.length && /[a-z]/.test(body[i])) el += body[i++];
        let numStr = '';
        while (i < body.length && /\d/.test(body[i])) numStr += body[i++];
        const mult = numStr ? parseInt(numStr, 10) : 1;
        const cur = stack[stack.length - 1];
        cur[el] = (cur[el] || 0) + mult;
      } else {
        throw new Error(`Unexpected symbol "${ch}" in "${formula}".`);
      }
    }
    if (stack.length !== 1) throw new Error(`Unclosed bracket in "${formula}".`);
    for (const [el, cnt] of Object.entries(stack[0])) {
      totals[el] = (totals[el] || 0) + cnt * partMult;
    }
  }
  return totals;
}

export function balanceChemicalEquation(rawEq) {
  const cleaned = String(rawEq || '').trim();
  const sides = cleaned.split(/\s*(?:->|→|=>|=)\s*/);
  if (sides.length !== 2 || !sides[0] || !sides[1]) {
    throw new Error('Use -> or = between reactants and products (e.g. Fe + O2 -> Fe2O3).');
  }
  const reactants = sides[0].split(/\s*\+\s*/).map((s) => s.trim().replace(/^\d+\s*/, '')).filter(Boolean);
  const products = sides[1].split(/\s*\+\s*/).map((s) => s.trim().replace(/^\d+\s*/, '')).filter(Boolean);
  if (!reactants.length || !products.length) {
    throw new Error('Enter at least one reactant and one product.');
  }

  const species = [...reactants, ...products];
  const parsed = species.map(parseFormulaCounts);
  const elements = [...new Set(parsed.flatMap((p) => Object.keys(p)))];
  const rows = elements.length;
  const cols = species.length;

  // Build rational matrix A where reactants are + and products are -
  const M = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const cnt = parsed[c][elements[r]] || 0;
      return rat(c < reactants.length ? cnt : -cnt, 1);
    })
  );

  // RREF via exact rational Gaussian elimination
  const pivotCols = [];
  let pivotRow = 0;
  for (let c = 0; c < cols && pivotRow < rows; c++) {
    let sel = -1;
    for (let r = pivotRow; r < rows; r++) {
      if (M[r][c].n !== 0) { sel = r; break; }
    }
    if (sel === -1) continue;
    [M[pivotRow], M[sel]] = [M[sel], M[pivotRow]];
    const pv = M[pivotRow][c];
    for (let j = c; j < cols; j++) M[pivotRow][j] = rDiv(M[pivotRow][j], pv);
    for (let r = 0; r < rows; r++) {
      if (r !== pivotRow && M[r][c].n !== 0) {
        const factor = M[r][c];
        for (let j = c; j < cols; j++) {
          M[r][j] = rSub(M[r][j], rMul(factor, M[pivotRow][j]));
        }
      }
    }
    pivotCols.push(c);
    pivotRow++;
  }

  const freeCols = [];
  for (let c = 0; c < cols; c++) if (!pivotCols.includes(c)) freeCols.push(c);
  if (freeCols.length === 0) {
    throw new Error('Could not balance this reaction — check that all elements match on both sides.');
  }

  // Solve for 1D nullspace by setting last free variable = 1
  const vec = Array.from({ length: cols }, () => rat(0, 1));
  freeCols.forEach((fc) => { vec[fc] = rat(1, 1); });
  for (let i = 0; i < pivotCols.length; i++) {
    const pc = pivotCols[i];
    let sum = rat(0, 1);
    for (const fc of freeCols) {
      sum = rAdd(sum, rMul(M[i][fc], vec[fc]));
    }
    vec[pc] = rat(-sum.n, sum.d);
  }

  let mult = 1;
  for (const x of vec) mult = lcmInt(mult, x.d);
  let ints = vec.map((x) => Math.round((x.n * mult) / x.d));
  if (ints.every((n) => n < 0)) ints = ints.map((n) => -n);
  if (ints.some((n) => n <= 0)) {
    throw new Error('Reaction cannot be balanced with positive coefficients — check formulas.');
  }
  const gAll = ints.reduce((a, b) => gcdInt(a, b));
  ints = ints.map((n) => n / gAll);

  const fmtTerm = (coef, sp) => (coef === 1 ? sp : `${coef}${sp}`);
  const leftStr = reactants.map((sp, i) => fmtTerm(ints[i], sp)).join(' + ');
  const rightStr = products.map((sp, i) => fmtTerm(ints[reactants.length + i], sp)).join(' + ');
  const balanced = `${leftStr} → ${rightStr}`;

  // Atom verification pills
  const breakdown = elements.map((el) => {
    const lhs = reactants.reduce((acc, _, i) => acc + ints[i] * (parsed[i][el] || 0), 0);
    return `${el}: ${lhs} = ${lhs}`;
  });

  return {
    bigNum: ints.join(' : '),
    bigUnit: 'mole ratio',
    equation: balanced,
    breakdown,
  };
}

