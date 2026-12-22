/**
 * Modular catalog and exact solvers for all 13 Bibble's BET Calculators.
 * Guaranteed exact results: CH3COOH = 60.052 g/mol, 0.1 M acetic acid (Ka 1.8e-5) = pH 2.87.
 */
import { ATOMIC_WEIGHTS, computeMolarMass, normalizeChemicalFormula } from './molarMass.js';

// Dixon's Q-Test critical values at 95% confidence (n = 3..10)
const DIXON_Q_95 = {
  3: 0.970,
  4: 0.829,
  5: 0.710,
  6: 0.625,
  7: 0.568,
  8: 0.526,
  9: 0.493,
  10: 0.466,
};

function solveExactWeakAcidH(c0, ka) {
  // Exact cubic [H+]^3 + Ka[H+]^2 - (Ka*C0 + Kw)[H+] - Ka*Kw = 0 via Newton-Raphson
  // Accurately handles dilute weak acids where water autoionization (Kw = 1e-14) matters.
  const kw = 1e-14;
  let h = Math.max(1e-7, (-ka + Math.sqrt(ka * ka + 4 * ka * c0)) / 2);
  for (let i = 0; i < 40; i++) {
    const f = h * h * h + ka * h * h - (ka * c0 + kw) * h - ka * kw;
    const df = 3 * h * h + 2 * ka * h - (ka * c0 + kw);
    if (df === 0) break;
    const next = h - f / df;
    if (!Number.isFinite(next) || next <= 0) break;
    if (Math.abs(next - h) <= h * 1e-12) {
      h = next;
      break;
    }
    h = next;
  }
  return h;
}

export const CALCULATOR_CATALOG = [
  {
    id: 'molar',
    name: 'Molar Mass & Moles',
    shortDesc: 'All 118 elements, % composition & g ↔ mol ↔ particles',
    subj: 'CHET-T / ACHE1A-T',
    formula: 'n = m / M · N = n · Nₐ',
    icon: 'flask',
    tint: 'tint-mint',
    essential: true,
    tip: 'Supports all 118 IUPAC elements, Unicode subscripts (H₂SO₄), and fractional hydrates (CaSO4·0.5H2O).',
    modes: [
      { id: 'mass', label: 'Formula Mass' },
      { id: 'mole', label: 'g ↔ mol ↔ Particles' },
    ],
    fieldsByMode: {
      mass: [{ id: 'formula', label: 'Chemical formula', type: 'text', value: 'CH3COOH', unit: 'IUPAC', full: true }],
      mole: [
        { id: 'formula', label: 'Chemical formula', type: 'text', value: 'CH3COOH', unit: 'IUPAC', full: true },
        { id: 'grams', label: 'Sample mass (leave blank to solve from mol)', type: 'number', value: '12.01', unit: 'g' },
        { id: 'moles', label: 'Moles n (leave blank to solve from g)', type: 'number', value: '', unit: 'mol', placeholder: 'blank' },
      ],
    },
    presets: ['CH3COOH', 'H2SO4', 'NaOH', 'Ca(OH)2', 'KMnO4', 'CuSO4*5H2O', 'CaSO4·0.5H2O'],
    solve: (v, mode) => {
      const res = computeMolarMass(v.formula);
      if (mode === 'mole') {
        const gRaw = String(v.grams ?? '').trim();
        const nRaw = String(v.moles ?? '').trim();
        if ((gRaw === '' && nRaw === '') || (gRaw !== '' && nRaw !== '')) {
          throw new Error('Enter either Mass (g) OR Moles (mol) and leave the other blank.');
        }
        const NA = 6.02214076e23;
        if (gRaw !== '') {
          const g = parseFloat(gRaw);
          if (!Number.isFinite(g) || g <= 0) throw new Error('Sample mass must be greater than zero.');
          const n = g / res.molarMass;
          const particles = n * NA;
          return {
            bigNum: n >= 0.01 ? n.toFixed(4) : n.toExponential(3),
            bigUnit: 'mol',
            equation: `${g} g ${res.formula} ÷ ${res.molarMass.toFixed(3)} g/mol = ${n.toFixed(5)} mol`,
            breakdown: [`M = ${res.molarMass.toFixed(3)} g/mol`, `${particles.toExponential(3)} molecules/units`],
          };
        }
        const n = parseFloat(nRaw);
        if (!Number.isFinite(n) || n <= 0) throw new Error('Moles must be greater than zero.');
        const g = n * res.molarMass;
        const particles = n * NA;
        return {
          bigNum: g.toFixed(3),
          bigUnit: 'g',
          equation: `${n} mol ${res.formula} × ${res.molarMass.toFixed(3)} g/mol = ${g.toFixed(3)} g`,
          breakdown: [`M = ${res.molarMass.toFixed(3)} g/mol`, `${particles.toExponential(3)} molecules/units`],
        };
      }
      return {
        bigNum: res.molarMass.toFixed(3),
        bigUnit: 'g/mol',
        equation: `Molar Mass of ${res.formula} = ${res.molarMass.toFixed(3)} g/mol`,
        breakdown: res.breakdown.map(
          (b) => `${b.element}×${Number.isInteger(b.count) ? b.count : b.count.toFixed(2)}: ${b.mass.toFixed(2)} g (${b.percent.toFixed(1)}%)`
        ),
      };
    },
  },
  {
    id: 'ph',
    name: 'pH & Buffer',
    shortDesc: 'Exact weak acid (incl. Kw) & Henderson–Hasselbalch',
    subj: 'ACHE1A-T',
    formula: 'pH = pKa + log([A⁻]/[HA])',
    icon: 'flask',
    tint: 'tint-blush',
    essential: true,
    tip: 'Exact solver includes water autoionization (Kw = 10⁻¹⁴) so ultra-dilute acids stay accurate.',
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
        { id: 'pka', label: 'pKa', type: 'number', value: '4.76', unit: 'pKa' },
        { id: 'base', label: 'Conjugate base [A⁻]', type: 'number', value: '0.15', unit: 'M' },
        { id: 'acid', label: 'Weak acid [HA]', type: 'number', value: '0.10', unit: 'M' },
      ],
    },
    solve: (v, mode) => {
      if (mode === 'buffer') {
        const pka = parseFloat(v.pka);
        const base = parseFloat(v.base);
        const acid = parseFloat(v.acid);
        if (!Number.isFinite(pka) || !(base > 0) || !(acid > 0)) {
          throw new Error('Both [A⁻] and [HA] must be positive numbers.');
        }
        const ratio = base / acid;
        const ph = pka + Math.log10(ratio);
        const bd = [`Ratio [A⁻]/[HA] = ${ratio.toFixed(3)}`];
        if (ratio < 0.1 || ratio > 10) {
          bd.push('Note: outside 0.1–10 optimal buffer zone');
        }
        return {
          bigNum: ph.toFixed(2),
          bigUnit: 'pH',
          equation: `pH = ${pka} + log₁₀(${base} / ${acid}) = ${ph.toFixed(2)} · pOH = ${(14 - ph).toFixed(2)}`,
          breakdown: bd,
        };
      }
      const c0 = parseFloat(v.c0);
      const ka = parseFloat(v.ka);
      if (!(c0 > 0) || !(ka > 0)) {
        throw new Error('Molarity C₀ and Ka must be greater than zero.');
      }
      const h = solveExactWeakAcidH(c0, ka);
      const ph = -Math.log10(h);
      const pct = Math.min(100, (h / c0) * 100).toFixed(2);
      return {
        bigNum: ph.toFixed(2),
        bigUnit: 'pH',
        equation: `[H⁺] = ${h.toExponential(2)} M · pOH = ${(14 - ph).toFixed(2)} · ${pct}% ionized`,
        breakdown: [`C₀ = ${c0} M`, `Ka = ${ka.toExponential(2)}`, c0 < 1e-6 ? 'Includes Kw autoionization' : 'Exact solver'],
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
      const vals = [v.c1, v.v1, v.c2, v.v2].map((x) => (String(x ?? '').trim() === '' ? null : parseFloat(x)));
      const blanks = vals.filter((x) => x === null).length;
      if (blanks !== 1) throw new Error('Leave exactly ONE field blank to solve for it.');
      for (const x of vals) {
        if (x !== null && (!Number.isFinite(x) || x <= 0)) {
          throw new Error('All provided concentrations and volumes must be positive numbers (> 0).');
        }
      }
      const [c1, v1, c2, v2] = vals;
      if (c1 === null) {
        const ans = (c2 * v2) / v1;
        return { bigNum: ans.toFixed(4), bigUnit: 'M (C₁)', equation: `C₁ = (${c2} × ${v2}) / ${v1} = ${ans.toFixed(4)} M`, breakdown: [] };
      }
      if (v1 === null) {
        const ans = (c2 * v2) / c1;
        const solvent = v2 - ans;
        const bd =
          solvent < 0
            ? ['Warning: Stock C₁ < Final C₂ — cannot dilute to a higher concentration!']
            : [`Add ${solvent.toFixed(2)} mL solvent`];
        return {
          bigNum: ans.toFixed(2),
          bigUnit: 'mL (V₁)',
          equation: `V₁ = (${c2} × ${v2}) / ${c1} = ${ans.toFixed(2)} mL`,
          breakdown: bd,
        };
      }
      if (c2 === null) {
        const ans = (c1 * v1) / v2;
        return { bigNum: ans.toFixed(4), bigUnit: 'M (C₂)', equation: `C₂ = (${c1} × ${v1}) / ${v2} = ${ans.toFixed(4)} M`, breakdown: [] };
      }
      const ans = (c1 * v1) / c2;
      const solvent = ans - v1;
      const bd =
        solvent < 0
          ? ['Warning: Final V₂ < Stock V₁ (requires concentration/evaporation, not dilution).']
          : [`Add ${solvent.toFixed(2)} mL solvent`];
      return { bigNum: ans.toFixed(2), bigUnit: 'mL (V₂)', equation: `V₂ = (${c1} × ${v1}) / ${c2} = ${ans.toFixed(2)} mL`, breakdown: bd };
    },
  },
  {
    id: 'gas',
    name: 'Ideal & Combined Gas',
    shortDesc: 'PV = nRT (auto °C → K) & P₁V₁/T₁ = P₂V₂/T₂',
    subj: 'CHET-T / PHYSTECH-T',
    formula: 'PV = nRT · R = 0.08206 L·atm/(mol·K)',
    icon: 'flame',
    tint: 'tint-blush',
    essential: true,
    tip: 'Leave ONE box blank in Ideal Gas mode — temperatures in °C are converted to Kelvin automatically!',
    modes: [
      { id: 'ideal', label: 'Ideal Gas (PV=nRT)' },
      { id: 'combined', label: 'Combined Gas Law' },
    ],
    fieldsByMode: {
      ideal: [
        { id: 'p', label: 'Pressure P', type: 'number', value: '1.0', unit: 'atm' },
        { id: 'vol', label: 'Volume V', type: 'number', value: '', unit: 'L', placeholder: 'blank' },
        { id: 'n', label: 'Moles n', type: 'number', value: '1.0', unit: 'mol' },
        { id: 'tc', label: 'Temperature T', type: 'number', value: '25', unit: '°C' },
      ],
      combined: [
        { id: 'p1', label: 'Initial P₁', type: 'number', value: '1.0', unit: 'atm' },
        { id: 'v1', label: 'Initial V₁', type: 'number', value: '2.5', unit: 'L' },
        { id: 't1', label: 'Initial T₁', type: 'number', value: '25', unit: '°C' },
        { id: 'p2', label: 'Final P₂', type: 'number', value: '2.0', unit: 'atm' },
        { id: 'v2', label: 'Final V₂ (leave blank to solve)', type: 'number', value: '', unit: 'L', placeholder: 'blank' },
        { id: 't2', label: 'Final T₂', type: 'number', value: '100', unit: '°C' },
      ],
    },
    solve: (v, mode) => {
      const R = 0.082057366;
      if (mode === 'combined') {
        const p1 = parseFloat(v.p1);
        const v1 = parseFloat(v.v1);
        const t1K = parseFloat(v.t1) + 273.15;
        const p2Raw = String(v.p2 ?? '').trim();
        const v2Raw = String(v.v2 ?? '').trim();
        const t2Raw = String(v.t2 ?? '').trim();
        const blanks = [p2Raw, v2Raw, t2Raw].filter((x) => x === '').length;
        if (!(p1 > 0) || !(v1 > 0) || !(t1K > 0)) throw new Error('P₁, V₁ must be > 0 and T₁ > -273.15 °C.');
        if (blanks !== 1) throw new Error('Leave exactly ONE final variable (P₂, V₂, or T₂) blank.');
        if (v2Raw === '') {
          const p2 = parseFloat(p2Raw);
          const t2K = parseFloat(t2Raw) + 273.15;
          if (!(p2 > 0) || !(t2K > 0)) throw new Error('Check P₂ > 0 and T₂ > -273.15 °C.');
          const v2 = (p1 * v1 * t2K) / (t1K * p2);
          return {
            bigNum: v2.toFixed(3),
            bigUnit: 'L (V₂)',
            equation: `V₂ = (${p1} × ${v1} × ${t2K.toFixed(2)} K) / (${t1K.toFixed(2)} K × ${p2})`,
            breakdown: [`T₁ = ${t1K.toFixed(2)} K`, `T₂ = ${t2K.toFixed(2)} K`],
          };
        }
        if (p2Raw === '') {
          const v2 = parseFloat(v2Raw);
          const t2K = parseFloat(t2Raw) + 273.15;
          if (!(v2 > 0) || !(t2K > 0)) throw new Error('Check V₂ > 0 and T₂ > -273.15 °C.');
          const p2 = (p1 * v1 * t2K) / (t1K * v2);
          return {
            bigNum: p2.toFixed(3),
            bigUnit: 'atm (P₂)',
            equation: `P₂ = ${p2.toFixed(3)} atm (${(p2 * 101.325).toFixed(1)} kPa)`,
            breakdown: [`T₁ = ${t1K.toFixed(2)} K`, `T₂ = ${t2K.toFixed(2)} K`],
          };
        }
        const p2 = parseFloat(p2Raw);
        const v2 = parseFloat(v2Raw);
        if (!(p2 > 0) || !(v2 > 0)) throw new Error('Check P₂ > 0 and V₂ > 0.');
        const t2K = (p2 * v2 * t1K) / (p1 * v1);
        return {
          bigNum: (t2K - 273.15).toFixed(2),
          bigUnit: '°C (T₂)',
          equation: `T₂ = ${t2K.toFixed(2)} K (${(t2K - 273.15).toFixed(2)} °C)`,
          breakdown: [`T₁ = ${t1K.toFixed(2)} K`, `T₂ = ${t2K.toFixed(2)} K`],
        };
      }

      const raw = [v.p, v.vol, v.n, v.tc].map((x) => (String(x ?? '').trim() === '' ? null : parseFloat(x)));
      if (raw.filter((x) => x === null).length !== 1) {
        throw new Error('Leave exactly ONE field (P, V, n, or T) blank to solve.');
      }
      const [p, vol, n, tc] = raw;
      if (p !== null && !(p > 0)) throw new Error('Pressure P must be > 0 atm.');
      if (vol !== null && !(vol > 0)) throw new Error('Volume V must be > 0 L.');
      if (n !== null && !(n > 0)) throw new Error('Moles n must be > 0 mol.');
      const tk = tc !== null ? tc + 273.15 : null;
      if (tk !== null && !(tk > 0)) throw new Error('Temperature must be above absolute zero (-273.15 °C).');

      if (vol === null) {
        const ans = (n * R * tk) / p;
        return {
          bigNum: ans.toFixed(3),
          bigUnit: 'L (V)',
          equation: `V = (${n} × 0.08206 × ${tk.toFixed(2)}) / ${p} = ${ans.toFixed(3)} L`,
          breakdown: [`T = ${tk.toFixed(2)} K`, `P = ${(p * 101.325).toFixed(2)} kPa`],
        };
      }
      if (p === null) {
        const ans = (n * R * tk) / vol;
        return {
          bigNum: ans.toFixed(3),
          bigUnit: 'atm (P)',
          equation: `P = ${ans.toFixed(3)} atm = ${(ans * 101.325).toFixed(2)} kPa = ${(ans * 760).toFixed(1)} mmHg`,
          breakdown: [`T = ${tk.toFixed(2)} K`, `${(ans * 101.325).toFixed(2)} kPa`],
        };
      }
      if (n === null) {
        const ans = (p * vol) / (R * tk);
        return {
          bigNum: ans.toFixed(4),
          bigUnit: 'mol (n)',
          equation: `n = (${p} × ${vol}) / (0.08206 × ${tk.toFixed(2)}) = ${ans.toFixed(4)} mol`,
          breakdown: [`T = ${tk.toFixed(2)} K`],
        };
      }
      const ansK = (p * vol) / (n * R);
      return {
        bigNum: (ansK - 273.15).toFixed(2),
        bigUnit: '°C (T)',
        equation: `T = ${ansK.toFixed(2)} K (${(ansK - 273.15).toFixed(2)} °C)`,
        breakdown: [`${ansK.toFixed(2)} K`],
      };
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
      if (!(eps > 0) || !(b > 0) || !Number.isFinite(a) || a < 0) {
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
    name: 'Lab Error, SD & Q-Test',
    shortDesc: 'Mean, sample SD, %RSD, %Error & Dixon Q-Test (95%)',
    subj: 'ACHE1AL-T',
    formula: 's = √[Σ(xᵢ−x̄)²/(n−1)] · Q = |gap|/range',
    icon: 'trendingUp',
    tint: 'tint-lilac',
    essential: false,
    tip: 'Enter comma- or space-separated replicate trials — includes automatic Dixon Q-Test outlier screening for n = 3..10!',
    fields: [
      { id: 'trials', label: 'Trial values (comma-separated)', type: 'text', value: '24.85, 24.92, 24.88, 25.01', unit: 'xᵢ', full: true },
      { id: 'truth', label: 'True value (optional)', type: 'number', value: '25.00', unit: 'μ' },
    ],
    solve: (v) => {
      const tokens = String(v.trials || '').trim().split(/[\s,;]+/).filter(Boolean);
      const nums = [];
      for (const tok of tokens) {
        const val = Number(tok);
        if (!Number.isFinite(val)) {
          throw new Error(`Invalid trial value "${tok}". Enter numbers separated by commas or spaces.`);
        }
        nums.push(val);
      }
      if (nums.length < 2) throw new Error('Provide at least 2 numeric trials.');
      const n = nums.length;
      const mean = nums.reduce((a, b) => a + b, 0) / n;
      const variance = nums.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1);
      const sd = Math.sqrt(variance);
      const rsd = mean !== 0 ? (sd / Math.abs(mean)) * 100 : 0;
      const truthRaw = String(v.truth ?? '').trim();
      const truth = truthRaw === '' ? NaN : parseFloat(truthRaw);
      const bd = [`n = ${n}`, `SD = ${sd.toFixed(4)}`, `%RSD = ${rsd.toFixed(2)}%`];
      if (Number.isFinite(truth) && truth !== 0) {
        const err = ((mean - truth) / truth) * 100;
        bd.push(`%Error = ${err.toFixed(2)}%`);
      }
      // Dixon's Q-Test for 3 <= n <= 10
      if (n >= 3 && n <= 10) {
        const sorted = [...nums].sort((a, b) => a - b);
        const range = sorted[n - 1] - sorted[0];
        if (range > 0) {
          const qLow = (sorted[1] - sorted[0]) / range;
          const qHigh = (sorted[n - 1] - sorted[n - 2]) / range;
          const isHigh = qHigh >= qLow;
          const qExp = isHigh ? qHigh : qLow;
          const suspect = isHigh ? sorted[n - 1] : sorted[0];
          const qCrit = DIXON_Q_95[n];
          bd.push(
            qExp > qCrit
              ? `Q-Test (95%): ${suspect} is an OUTLIER (Q=${qExp.toFixed(3)} > ${qCrit})`
              : `Q-Test (95%): Retain all (Q=${qExp.toFixed(3)} ≤ ${qCrit})`
          );
        }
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
    name: 'Chromatography & Nernst',
    shortDesc: 'HPLC/GC k\' & plates N + Electrochem Nernst cell E',
    subj: 'ACHE2A-T',
    formula: 'N = 16·(tᵣ/W)² · E = E° − (RT/nF)ln Q',
    icon: 'activity',
    tint: 'tint-mint',
    essential: false,
    tip: 'Ideal k\' is 1–10 for chromatography; for Nernst, E° − (0.05916/n)·log₁₀(Q) applies at 25 °C.',
    modes: [
      { id: 'chrom', label: 'HPLC / GC' },
      { id: 'nernst', label: 'Nernst Equation' },
    ],
    fieldsByMode: {
      chrom: [
        { id: 'tm', label: 'Dead time tₘ', type: 'number', value: '1.2', unit: 'min' },
        { id: 'tr', label: 'Retention tᵣ', type: 'number', value: '6.0', unit: 'min' },
        { id: 'w', label: 'Peak width W', type: 'number', value: '0.40', unit: 'min' },
      ],
      nernst: [
        { id: 'e0', label: 'Standard cell E°', type: 'number', value: '1.10', unit: 'V' },
        { id: 'n', label: 'Electrons transferred n', type: 'number', value: '2', unit: 'mol e⁻' },
        { id: 'q', label: 'Reaction quotient Q', type: 'text', value: '0.01', unit: 'Q' },
        { id: 'tc', label: 'Temperature T', type: 'number', value: '25', unit: '°C' },
      ],
    },
    solve: (v, mode) => {
      if (mode === 'nernst') {
        const e0 = parseFloat(v.e0);
        const n = parseInt(v.n, 10);
        const q = parseFloat(v.q);
        const tc = parseFloat(v.tc);
        const tk = tc + 273.15;
        if (!Number.isFinite(e0) || !(n >= 1) || !(q > 0) || !(tk > 0)) {
          throw new Error('Ensure valid E°, integer n ≥ 1, Q > 0, and T > -273.15 °C.');
        }
        const R = 8.314462618;
        const F = 96485.33212;
        const eCell = e0 - ((R * tk) / (n * F)) * Math.log(q);
        const dG = (-n * F * eCell) / 1000;
        return {
          bigNum: eCell.toFixed(4),
          bigUnit: 'V (E_cell)',
          equation: `E = ${e0} − (${((2.302585 * R * tk) / (n * F)).toFixed(4)})·log₁₀(${q}) = ${eCell.toFixed(4)} V`,
          breakdown: [
            `ΔG = ${dG.toFixed(2)} kJ/mol`,
            eCell > 0 ? 'Spontaneous (Galvanic)' : eCell < 0 ? 'Non-spontaneous (Electrolytic)' : 'At equilibrium',
          ],
        };
      }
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
      const y0Raw = String(v.y0 ?? '').trim();
      const y0 = y0Raw === '' ? 0 : parseFloat(y0Raw);
      if (!(v0 > 0) || !Number.isFinite(deg) || deg < 0 || deg > 90 || !Number.isFinite(y0) || y0 < 0) {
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
      const parseNonNegInt = (val, label) => {
        const raw = String(val ?? '0').trim();
        const num = raw === '' ? 0 : Number(raw);
        if (!Number.isInteger(num) || num < 0) {
          throw new Error(`${label} count must be a non-negative whole number.`);
        }
        return num;
      };
      const C = parseNonNegInt(v.c, 'Carbon');
      const H = parseNonNegInt(v.h, 'Hydrogen');
      const N = parseNonNegInt(v.n, 'Nitrogen');
      const X = parseNonNegInt(v.x, 'Halogen');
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
      if (!(F > 0) || !(A > 0) || !(L0 > 0) || !(dL > 0)) {
        throw new Error('Force F, area A₀, length L₀, and elongation ΔL must all be > 0.');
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
        if (rest >= mhr) {
          throw new Error(`Resting HR (${rest} bpm) must be below Max HR (${mhr} bpm).`);
        }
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
      if (!Number.isFinite(val)) throw new Error('Enter a valid number to convert.');
      if (mode === 'c2k') {
        const k = val + 273.15;
        if (k < 0) throw new Error('Nothing can go below absolute zero (0 K)!');
        return { bigNum: k.toFixed(2), bigUnit: 'K', equation: `${val} °C + 273.15 = ${k.toFixed(2)} K`, breakdown: [] };
      }
      if (val < 0) throw new Error('Value cannot be negative for pressure or length conversions.');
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
    name: 'Equation Balancer & Stoich',
    shortDesc: 'Balance reactions, Limiting Reagent & % yield',
    subj: 'CHET-T / ACHE1A-T',
    formula: '% Yield = (Actual / Theoretical) × 100',
    icon: 'scale',
    tint: 'tint-blush',
    essential: true,
    tip: 'Supports hydrates (CuSO4.5H2O), state symbols (s)/(g)/(aq), and Limiting Reagent stoichiometry!',
    modes: [
      { id: 'balance', label: 'Balance Equation' },
      { id: 'limiting', label: 'Limiting Reagent' },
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
      limiting: [
        { id: 'fA', label: 'Reactant A formula', type: 'text', value: 'Fe', unit: 'A' },
        { id: 'cA', label: 'Coeff a', type: 'number', value: '4', unit: 'mol' },
        { id: 'mA', label: 'Mass of A', type: 'number', value: '15.0', unit: 'g' },
        { id: 'fB', label: 'Reactant B formula', type: 'text', value: 'O2', unit: 'B' },
        { id: 'cB', label: 'Coeff b', type: 'number', value: '3', unit: 'mol' },
        { id: 'mB', label: 'Mass of B', type: 'number', value: '10.0', unit: 'g' },
        { id: 'fP', label: 'Product P formula', type: 'text', value: 'Fe2O3', unit: 'P' },
        { id: 'cP', label: 'Coeff p', type: 'number', value: '2', unit: 'mol' },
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
      if (mode === 'limiting') {
        const resA = computeMolarMass(v.fA);
        const resB = computeMolarMass(v.fB);
        const resP = computeMolarMass(v.fP);
        const cA = parseFloat(v.cA);
        const cB = parseFloat(v.cB);
        const cP = parseFloat(v.cP);
        const mA = parseFloat(v.mA);
        const mB = parseFloat(v.mB);
        if (!(cA > 0) || !(cB > 0) || !(cP > 0) || !(mA > 0) || !(mB > 0)) {
          throw new Error('All stoichiometric coefficients and reactant masses must be > 0.');
        }
        const nA = mA / resA.molarMass;
        const nB = mB / resB.molarMass;
        const extA = nA / cA;
        const extB = nB / cB;
        const aLimits = extA <= extB;
        const extent = Math.min(extA, extB);
        const theoMol = extent * cP;
        const theoMass = theoMol * resP.molarMass;
        const excessName = aLimits ? resB.formula : resA.formula;
        const excessLeftG = aLimits
          ? (nB - extent * cB) * resB.molarMass
          : (nA - extent * cA) * resA.molarMass;
        return {
          bigNum: `${theoMass.toFixed(2)} g`,
          bigUnit: `${resP.formula} theoretical`,
          equation: `Limiting: ${aLimits ? resA.formula : resB.formula} · ${theoMol.toFixed(4)} mol ${resP.formula} (${theoMass.toFixed(2)} g)`,
          breakdown: [
            `n(${resA.formula}) = ${nA.toFixed(4)} mol`,
            `n(${resB.formula}) = ${nB.toFixed(4)} mol`,
            `Excess ${excessName} left: ${Math.max(0, excessLeftG).toFixed(2)} g`,
          ],
        };
      }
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

// Exact BigInt Rational Arithmetic Helpers for Chemical Equation Balancing
function gcdBig(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0n ? 1n : x;
}
function lcmBig(a, b) {
  const x = a < 0n ? -a : a;
  const y = b < 0n ? -b : b;
  if (x === 0n || y === 0n) return 0n;
  return (x / gcdBig(x, y)) * y;
}
function rat(n, d = 1n) {
  let nn = typeof n === 'bigint' ? n : BigInt(Math.round(n));
  let dd = typeof d === 'bigint' ? d : BigInt(Math.round(d));
  if (dd === 0n) throw new Error('Division by zero while balancing equation.');
  if (dd < 0n) { nn = -nn; dd = -dd; }
  const g = gcdBig(nn, dd);
  return { n: nn / g, d: dd / g };
}
const rAdd = (a, b) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const rSub = (a, b) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
const rMul = (a, b) => rat(a.n * b.n, a.d * b.d);
const rDiv = (a, b) => rat(a.n * b.d, a.d * b.n);

const BAL_MATCH_BRACKET = { ')': '(', ']': '[' };

function parseFormulaCounts(formula) {
  const clean = normalizeChemicalFormula(formula).replace(/^\d+\s*/, '');
  if (!clean) throw new Error('Empty species in reaction.');
  const parts = clean.split(/[·*•.]/).map((p) => p.trim()).filter(Boolean);
  const totals = {};
  for (const part of parts) {
    const mMult = part.match(/^(\d+)([A-Z(\[].*)$/);
    const partMult = mMult ? parseInt(mMult[1], 10) : 1;
    if (partMult <= 0) throw new Error(`Zero multiplier in "${formula}".`);
    const body = mMult ? mMult[2] : part;
    const stack = [{ open: null, counts: {} }];
    let i = 0;
    while (i < body.length) {
      const ch = body[i];
      if (ch === '(' || ch === '[') {
        stack.push({ open: ch, counts: {} });
        i++;
      } else if (ch === ')' || ch === ']') {
        if (stack.length < 2) throw new Error(`Unmatched closing bracket in "${formula}".`);
        const top = stack.pop();
        if (top.open !== BAL_MATCH_BRACKET[ch]) {
          throw new Error(`Mismatched brackets "${top.open}...${ch}" in "${formula}".`);
        }
        i++;
        let numStr = '';
        while (i < body.length && /\d/.test(body[i])) numStr += body[i++];
        const mult = numStr ? parseInt(numStr, 10) : 1;
        if (mult <= 0) throw new Error(`Zero subscript in "${formula}".`);
        const parent = stack[stack.length - 1].counts;
        for (const [el, cnt] of Object.entries(top.counts)) {
          parent[el] = (parent[el] || 0) + cnt * mult;
        }
      } else if (/[A-Z]/.test(ch)) {
        let el = ch;
        i++;
        while (i < body.length && /[a-z]/.test(body[i])) el += body[i++];
        if (!(el in ATOMIC_WEIGHTS)) {
          throw new Error(`Unknown element "${el}" in "${formula}".`);
        }
        let numStr = '';
        while (i < body.length && /\d/.test(body[i])) numStr += body[i++];
        const mult = numStr ? parseInt(numStr, 10) : 1;
        if (mult <= 0) throw new Error(`Zero subscript on "${el}" in "${formula}".`);
        const cur = stack[stack.length - 1].counts;
        cur[el] = (cur[el] || 0) + mult;
      } else {
        throw new Error(`Unexpected symbol "${ch}" in "${formula}".`);
      }
    }
    if (stack.length !== 1) throw new Error(`Unclosed bracket in "${formula}".`);
    for (const [el, cnt] of Object.entries(stack[0].counts)) {
      totals[el] = (totals[el] || 0) + cnt * partMult;
    }
  }
  return totals;
}

function solveNullspaceVector(M, pivotCols, freeCols, freeVals, cols) {
  const vec = Array.from({ length: cols }, () => rat(0n, 1n));
  freeCols.forEach((fc, idx) => { vec[fc] = rat(BigInt(freeVals[idx]), 1n); });
  for (let i = 0; i < pivotCols.length; i++) {
    const pc = pivotCols[i];
    let sum = rat(0n, 1n);
    for (const fc of freeCols) {
      sum = rAdd(sum, rMul(M[i][fc], vec[fc]));
    }
    vec[pc] = rat(-sum.n, sum.d);
  }
  let mult = 1n;
  for (const x of vec) mult = lcmBig(mult, x.d);
  let ints = vec.map((x) => (x.n * mult) / x.d);
  if (ints.every((n) => n < 0n)) ints = ints.map((n) => -n);
  if (ints.some((n) => n <= 0n)) return null;
  const gAll = ints.reduce((a, b) => gcdBig(a, b));
  return ints.map((n) => Number(n / gAll));
}

export function balanceChemicalEquation(rawEq) {
  const cleaned = String(rawEq || '').trim();
  const sides = cleaned.split(/\s*(?:->|→|=>|=)\s*/);
  if (sides.length !== 2 || !sides[0] || !sides[1]) {
    throw new Error('Use -> or = between reactants and products (e.g. Fe + O2 -> Fe2O3).');
  }
  const reactants = sides[0]
    .split(/\s*\+\s*/)
    .map((s) => normalizeChemicalFormula(s).replace(/^\d+\s*/, ''))
    .filter(Boolean);
  const products = sides[1]
    .split(/\s*\+\s*/)
    .map((s) => normalizeChemicalFormula(s).replace(/^\d+\s*/, ''))
    .filter(Boolean);
  if (!reactants.length || !products.length) {
    throw new Error('Enter at least one reactant and one product.');
  }

  const species = [...reactants, ...products];
  const parsed = species.map(parseFormulaCounts);
  const elements = [...new Set(parsed.flatMap((p) => Object.keys(p)))];
  const rows = elements.length;
  const cols = species.length;

  const M = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const cnt = parsed[c][elements[r]] || 0;
      return rat(BigInt(c < reactants.length ? cnt : -cnt), 1n);
    })
  );

  // RREF via exact BigInt rational Gaussian elimination
  const pivotCols = [];
  let pivotRow = 0;
  for (let c = 0; c < cols && pivotRow < rows; c++) {
    let sel = -1;
    for (let r = pivotRow; r < rows; r++) {
      if (M[r][c].n !== 0n) { sel = r; break; }
    }
    if (sel === -1) continue;
    [M[pivotRow], M[sel]] = [M[sel], M[pivotRow]];
    const pv = M[pivotRow][c];
    for (let j = c; j < cols; j++) M[pivotRow][j] = rDiv(M[pivotRow][j], pv);
    for (let r = 0; r < rows; r++) {
      if (r !== pivotRow && M[r][c].n !== 0n) {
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

  let ints = solveNullspaceVector(M, pivotCols, freeCols, freeCols.map(() => 1), cols);
  // If 2D nullspace (e.g. KMnO4 + H2O2 + H2SO4 -> ...), search small positive integer free-variable combos
  if (!ints && freeCols.length === 2) {
    outer: for (let a = 1; a <= 10; a++) {
      for (let b = 1; b <= 10; b++) {
        const cand = solveNullspaceVector(M, pivotCols, freeCols, [a, b], cols);
        if (cand) {
          ints = cand;
          break outer;
        }
      }
    }
  }
  if (!ints) {
    throw new Error('Reaction cannot be balanced with positive coefficients — check formulas.');
  }

  const fmtTerm = (coef, sp) => (coef === 1 ? sp : `${coef}${sp}`);
  const leftStr = reactants.map((sp, i) => fmtTerm(ints[i], sp)).join(' + ');
  const rightStr = products.map((sp, i) => fmtTerm(ints[reactants.length + i], sp)).join(' + ');
  const balanced = `${leftStr} → ${rightStr}`;

  // Independent LHS vs RHS atom verification pills
  const breakdown = elements.map((el) => {
    const lhs = reactants.reduce((acc, _, i) => acc + ints[i] * (parsed[i][el] || 0), 0);
    const rhs = products.reduce((acc, _, i) => acc + ints[reactants.length + i] * (parsed[reactants.length + i][el] || 0), 0);
    return `${el}: ${lhs} = ${rhs}`;
  });
  if (freeCols.length > 1) {
    breakdown.push('Note: Multiple valid ratios exist (showing minimal integer balance)');
  }

  return {
    bigNum: ints.join(' : '),
    bigUnit: 'mole ratio',
    equation: balanced,
    breakdown,
  };
}
