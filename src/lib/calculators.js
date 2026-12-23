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

function parseStrictNumber(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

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
      const c0 = parseStrictNumber(v.c0);
      const ka = parseStrictNumber(v.ka);
      if (!(c0 > 0) || !(ka > 0)) {
        throw new Error('Molarity C₀ and Ka must be valid positive numbers (e.g. 1.8e-5).');
      }
      const h = solveExactWeakAcidH(c0, ka);
      const ph = -Math.log10(h);
      const alpha = ka / (ka + h);
      const pct = Math.min(100, alpha * 100).toFixed(2);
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
        const e0 = parseStrictNumber(v.e0);
        const n = parseStrictNumber(v.n);
        const q = parseStrictNumber(v.q);
        const tc = parseStrictNumber(v.tc);
        const tk = tc + 273.15;
        if (!Number.isFinite(e0) || !Number.isInteger(n) || !(n >= 1) || !(q > 0) || !(tk > 0)) {
          throw new Error('Ensure valid E°, whole integer n ≥ 1, Q > 0, and T > -273.15 °C.');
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
      const rawFields = [v.a, v.b, v.c, v.d, v.x, v.x1, v.x2];
      if (rawFields.every((val) => String(val ?? '').trim() === '')) {
        throw new Error('Enter polynomial coefficients (a, b, c, d) and evaluation point x₀.');
      }
      const parseOpt = (val) => (String(val ?? '').trim() === '' ? 0 : parseStrictNumber(val));
      const a = parseOpt(v.a);
      const b = parseOpt(v.b);
      const c = parseOpt(v.c);
      const d = parseOpt(v.d);
      const x = parseOpt(v.x);
      const x1 = parseOpt(v.x1);
      const x2 = parseOpt(v.x2);
      if ([a, b, c, d, x, x1, x2].some((n) => !Number.isFinite(n))) {
        throw new Error('All calculus coefficients and limits must be valid finite numbers.');
      }
      const df = 3 * a * x * x + 2 * b * x + c;
      const d2f = 6 * a * x + 2 * b;
      const F = (t) => (a / 4) * t ** 4 + (b / 3) * t ** 3 + (c / 2) * t ** 2 + d * t;
      const area = F(x2) - F(x1);
      if (!Number.isFinite(df) || !Number.isFinite(d2f) || !Number.isFinite(area)) {
        throw new Error('Result overflows finite numeric range — use smaller values.');
      }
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
  // ==================== 14. THERMO & ENERGY BALANCE ====================
  {
    id: 'energy',
    title: 'Thermo & Energy Balance',
    shortDesc: 'Sensible + latent heat duty & Carnot η',
    subject: 'THERMO1B-T · CHT130-LEC-T',
    icon: 'flame',
    tint: 'tint-blush',
    equation: 'Q = m·Cₚ·ΔT + m·λ  |  η_Carnot = 1 − (T_C / T_H)',
    tip: 'Always convert temperatures to Kelvin (K) for Carnot efficiency! Water: Cₚ = 4.184 kJ/kg·K, λ_vap = 2257 kJ/kg.',
    modes: [
      { id: 'heat', label: 'Heat Duty Q' },
      { id: 'carnot', label: 'Carnot Engine' },
    ],
    fieldsByMode: {
      heat: [
        { key: 'm', label: 'Mass or Flow m (kg or kg/s)', placeholder: '2.0', value: '2.0' },
        { key: 'cp', label: 'Specific Heat Cₚ (kJ/kg·K)', placeholder: '4.184', value: '4.184' },
        { key: 't1', label: 'Initial Temp T₁ (°C)', placeholder: '25', value: '25' },
        { key: 't2', label: 'Final Temp T₂ (°C)', placeholder: '100', value: '100' },
        { key: 'lam', label: 'Latent Heat λ (kJ/kg, 0 if none)', placeholder: '2257', value: '2257' },
      ],
      carnot: [
        { key: 'th', label: 'Hot Reservoir T_H (°C)', placeholder: '227', value: '227' },
        { key: 'tc', label: 'Cold Reservoir T_C (°C)', placeholder: '27', value: '27' },
        { key: 'qh', label: 'Heat Input Q_H (kJ or kW)', placeholder: '1000', value: '1000' },
      ],
    },
    presets: [
      { label: 'Boil 2 kg water 25→100°C', values: { m: '2', cp: '4.184', t1: '25', t2: '100', lam: '2257' } },
      { label: 'Geothermal 227°C / 27°C', mode: 'carnot', values: { th: '227', tc: '27', qh: '1000' } },
    ],
    solve: (v, mode) => {
      if (mode === 'carnot') {
        const tH = parseFloat(v.th) + 273.15;
        const tC = parseFloat(v.tc) + 273.15;
        const qH = parseFloat(v.qh);
        if (!(tH > 0) || !(tC > 0) || !(tH > tC) || !(qH > 0)) {
          throw new Error('Require T_H > T_C (in Kelvin > 0) and Q_H > 0.');
        }
        const eta = 1 - tC / tH;
        const wNet = eta * qH;
        const qC = qH - wNet;
        return {
          bigNum: `${(eta * 100).toFixed(2)}%`,
          bigUnit: 'Carnot η_max',
          equation: `η = 1 − (${tC.toFixed(2)} K / ${tH.toFixed(2)} K) = ${(eta * 100).toFixed(2)}%`,
          breakdown: [
            `Max Work Output W = ${wNet.toFixed(2)} kJ (or kW)`,
            `Heat Rejected Q_C = ${qC.toFixed(2)} kJ (or kW)`,
            `COP_fridge = ${(tC / (tH - tC)).toFixed(2)}`,
          ],
        };
      }
      const m = parseStrictNumber(v.m);
      const cp = parseStrictNumber(v.cp);
      const t1 = parseStrictNumber(v.t1);
      const t2 = parseStrictNumber(v.t2);
      const lamRaw = String(v.lam ?? '').trim();
      const lam = lamRaw === '' ? 0 : parseStrictNumber(lamRaw);
      if (!(m > 0) || !(cp > 0) || !Number.isFinite(t1) || !Number.isFinite(t2) || !Number.isFinite(lam)) {
        throw new Error('Enter positive mass m, specific heat Cₚ, and valid finite T₁, T₂, λ.');
      }
      if (t1 < -273.15 || t2 < -273.15) {
        throw new Error('Temperatures T₁ and T₂ must be at or above absolute zero (−273.15 °C).');
      }
      const dT = t2 - t1;
      const qSens = m * cp * dT;
      const qLat = m * lam;
      const qTot = qSens + qLat;
      const bd = [
        `ΔT = ${dT.toFixed(2)} K`,
        `Q_sensible = ${qSens.toFixed(2)} kJ`,
        `Q_latent = ${qLat.toFixed(2)} kJ`,
      ];
      if (dT < 0 && lam > 0) {
        bd.push('Note: Cooling (ΔT < 0) with positive λ — use negative λ for condensation/freezing');
      }
      return {
        bigNum: `${qTot.toFixed(2)} kJ`,
        bigUnit: '(or kW if kg/s)',
        equation: `Q = ${qSens.toFixed(2)} (sensible) + ${qLat.toFixed(2)} (latent) = ${qTot.toFixed(2)} kJ`,
        breakdown: bd,
      };
    },
  },
  // ==================== 15. FLUID FLOW, REYNOLDS & PUMP ====================
  {
    id: 'fluids',
    title: 'Fluids, Reynolds & Pump',
    shortDesc: 'Re, Darcy–Weisbach ΔP & pump power',
    subject: 'CHT131A-T · Unit Ops 1',
    icon: 'sliders',
    tint: 'tint-mint',
    equation: 'Re = ρvD/μ  |  h_f = f(L/D)(v²/2g)  |  P = ρgQH/η',
    tip: 'Pipe diameter in meters (e.g., 50 mm = 0.05 m). Haaland approximation automatically computes turbulent Darcy friction factor f!',
    modes: [
      { id: 'reynolds', label: 'Reynolds & Pipe ΔP' },
      { id: 'pump', label: 'Pump Power' },
    ],
    fieldsByMode: {
      reynolds: [
        { key: 'rho', label: 'Fluid Density ρ (kg/m³)', placeholder: '1000', value: '1000' },
        { key: 'vel', label: 'Velocity v (m/s)', placeholder: '2.0', value: '2.0' },
        { key: 'diam', label: 'Pipe ID D (m)', placeholder: '0.05', value: '0.05' },
        { key: 'mu', label: 'Viscosity μ (Pa·s)', placeholder: '0.001', value: '0.001' },
        { key: 'len', label: 'Pipe Length L (m)', placeholder: '80', value: '80' },
        { key: 'eps', label: 'Roughness ε (mm, steel=0.045)', placeholder: '0.045', value: '0.045' },
      ],
      pump: [
        { key: 'qLs', label: 'Flow Rate Q (L/s)', placeholder: '10', value: '10' },
        { key: 'head', label: 'Total Dynamic Head H (m)', placeholder: '25', value: '25' },
        { key: 'rho', label: 'Fluid Density ρ (kg/m³)', placeholder: '1000', value: '1000' },
        { key: 'eff', label: 'Pump Efficiency η (%)', placeholder: '72', value: '72' },
      ],
    },
    presets: [
      { label: 'Water 50 mm steel pipe', values: { rho: '1000', vel: '2.0', diam: '0.05', mu: '0.001', len: '80', eps: '0.045' } },
      { label: 'Laminar glycerol', values: { rho: '1260', vel: '0.4', diam: '0.05', mu: '0.95', len: '20', eps: '0.045' } },
      { label: '10 L/s Pump @ 25 m', mode: 'pump', values: { qLs: '10', head: '25', rho: '1000', eff: '72' } },
    ],
    solve: (v, mode) => {
      if (mode === 'pump') {
        const q = parseFloat(v.qLs) / 1000;
        const H = parseFloat(v.head);
        const rho = parseFloat(v.rho);
        const eff = parseFloat(v.eff) / 100;
        if (!(q > 0) || !(H > 0) || !(rho > 0) || !(eff > 0 && eff <= 1)) {
          throw new Error('Enter Q > 0, Head > 0, Density > 0, and Efficiency between 1 and 100%.');
        }
        const pHydW = rho * 9.81 * q * H;
        const pShaftW = pHydW / eff;
        return {
          bigNum: `${(pShaftW / 1000).toFixed(3)} kW`,
          bigUnit: `${(pShaftW / 745.7).toFixed(2)} hp shaft`,
          equation: `P_shaft = (ρgQH)/η = (${rho}×9.81×${q.toFixed(4)}×${H}) / ${eff.toFixed(2)} = ${(pShaftW / 1000).toFixed(3)} kW`,
          breakdown: [
            `Hydraulic Power: ${(pHydW / 1000).toFixed(3)} kW`,
            `Shaft Power: ${(pShaftW / 1000).toFixed(3)} kW (${(pShaftW / 745.7).toFixed(2)} hp)`,
            `Mass Flow ṁ = ${(rho * q).toFixed(2)} kg/s`,
          ],
        };
      }
      const rho = parseStrictNumber(v.rho);
      const vel = parseStrictNumber(v.vel);
      const D = parseStrictNumber(v.diam);
      const mu = parseStrictNumber(v.mu);
      const L = parseStrictNumber(v.len);
      const epsRaw = String(v.eps ?? '').trim();
      const epsMm = epsRaw === '' ? 0 : parseStrictNumber(epsRaw);
      const epsM = epsMm / 1000;
      if (!(rho > 0) || !(vel > 0) || !(D > 0) || !(mu > 0) || !(L >= 0) || !(epsMm >= 0)) {
        throw new Error('Enter positive ρ, v, D, μ and non-negative L ≥ 0, roughness ε ≥ 0.');
      }
      if (epsM / D >= 0.5) {
        throw new Error('Relative roughness ε/D must be < 0.5 (check pipe ID in meters vs ε in mm).');
      }
      const Re = (rho * vel * D) / mu;
      const regime = Re < 2100 ? 'Laminar' : Re <= 4000 ? 'Transitional' : 'Turbulent';
      let f;
      if (Re < 2100) {
        f = 64 / Re;
      } else {
        // Haaland explicit approximation of Colebrook–White
        const term = Math.pow((epsM / D) / 3.7, 1.11) + 6.9 / Re;
        f = 1 / Math.pow(-1.8 * Math.log10(term), 2);
      }
      const hf = f * (L / D) * ((vel * vel) / (2 * 9.81));
      const dP = rho * 9.81 * hf;
      const bd = [
        `Flow Regime: ${regime}`,
        `Darcy Friction Factor f = ${f.toFixed(4)}`,
        `Friction Head Loss h_f = ${hf.toFixed(2)} m`,
        `Pressure Drop ΔP = ${(dP / 1000).toFixed(2)} kPa`,
      ];
      if (Re >= 2100 && Re <= 4000) {
        bd.push('Note: Transitional zone (2100–4000) — Haaland f is an upper-bound turbulent estimate');
      }
      return {
        bigNum: Re >= 10000 ? Re.toExponential(3) : Re.toFixed(0),
        bigUnit: `Re (${regime})`,
        equation: `f_Darcy = ${f.toFixed(4)}  ·  h_f = ${hf.toFixed(2)} m  ·  ΔP = ${(dP / 1000).toFixed(2)} kPa`,
        breakdown: bd,
      };
    },
  },
  // ==================== 16. HEAT EXCHANGER LMTD & ARRHENIUS ====================
  {
    id: 'lmtd',
    title: 'Heat Exchanger LMTD & Kinetics',
    shortDesc: 'Counter-current Q = U·A·ΔT_lm & Arrhenius k',
    subject: 'CHT212A-T · PCHE231-LEC-T',
    icon: 'zap',
    tint: 'tint-lilac',
    equation: 'ΔT_lm = (ΔT₁ − ΔT₂)/ln(ΔT₁/ΔT₂)  |  ln(k₂/k₁) = −(Ea/R)(1/T₂ − 1/T₁)',
    tip: 'Counter-current end differences: ΔT₁ = T_h,in − T_c,out and ΔT₂ = T_h,out − T_c,in.',
    modes: [
      { id: 'hx', label: 'LMTD & Area' },
      { id: 'arrhenius', label: 'Arrhenius k(T)' },
    ],
    fieldsByMode: {
      hx: [
        { key: 'thin', label: 'Hot Inlet T_h,in (°C)', placeholder: '140', value: '140' },
        { key: 'thout', label: 'Hot Outlet T_h,out (°C)', placeholder: '80', value: '80' },
        { key: 'tcin', label: 'Cold Inlet T_c,in (°C)', placeholder: '30', value: '30' },
        { key: 'tcout', label: 'Cold Outlet T_c,out (°C)', placeholder: '70', value: '70' },
        { key: 'qKw', label: 'Heat Duty Q (kW)', placeholder: '120', value: '120' },
        { key: 'U', label: 'Overall U (W/m²·K)', placeholder: '450', value: '450' },
      ],
      arrhenius: [
        { key: 'k1', label: 'Rate Constant k₁', placeholder: '0.015', value: '0.015' },
        { key: 't1', label: 'Temp T₁ (°C)', placeholder: '25', value: '25' },
        { key: 't2', label: 'Target Temp T₂ (°C)', placeholder: '55', value: '55' },
        { key: 'ea', label: 'Activation Energy Eₐ (kJ/mol)', placeholder: '53.6', value: '53.6' },
      ],
    },
    presets: [
      { label: 'Oil Cooler (120 kW)', values: { thin: '140', thout: '80', tcin: '30', tcout: '70', qKw: '120', U: '450' } },
      { label: 'Arrhenius 25→55°C', mode: 'arrhenius', values: { k1: '0.015', t1: '25', t2: '55', ea: '53.6' } },
    ],
    solve: (v, mode) => {
      if (mode === 'arrhenius') {
        const k1 = parseFloat(v.k1);
        const T1 = parseFloat(v.t1) + 273.15;
        const T2 = parseFloat(v.t2) + 273.15;
        const Ea = parseFloat(v.ea) * 1000;
        if (!(k1 > 0) || !(T1 > 0) || !(T2 > 0) || !(Ea > 0)) {
          throw new Error('Enter k₁ > 0, Eₐ > 0, and valid temperatures above absolute zero.');
        }
        const ratio = Math.exp((-Ea / 8.31446) * (1 / T2 - 1 / T1));
        const k2 = k1 * ratio;
        return {
          bigNum: k2 < 0.001 || k2 > 1e4 ? k2.toExponential(3) : k2.toFixed(4),
          bigUnit: `k₂ (${ratio.toFixed(2)}× k₁)`,
          equation: `k₂ = ${k1} × exp[−(${(Ea / 1000).toFixed(1)}×10³ / 8.314)(1/${T2.toFixed(2)} − 1/${T1.toFixed(2)})]`,
          breakdown: [
            `T₁ = ${T1.toFixed(2)} K → T₂ = ${T2.toFixed(2)} K`,
            `Speedup Factor k₂/k₁ = ${ratio.toFixed(3)}×`,
            `1st-Order t₁/₂ at T₂ = ${(Math.LN2 / k2).toFixed(2)} time units`,
          ],
        };
      }
      const thin = parseStrictNumber(v.thin);
      const thout = parseStrictNumber(v.thout);
      const tcin = parseStrictNumber(v.tcin);
      const tcout = parseStrictNumber(v.tcout);
      const qKw = parseStrictNumber(v.qKw);
      const U = parseStrictNumber(v.U);
      if ([thin, thout, tcin, tcout].some((n) => !Number.isFinite(n))) {
        throw new Error('Enter valid finite inlet and outlet temperatures.');
      }
      if (thin < thout || tcout < tcin) {
        throw new Error('1st-Law violation: Hot stream must cool (T_h,in ≥ T_h,out) and cold stream must heat (T_c,out ≥ T_c,in).');
      }
      const dT1 = thin - tcout;
      const dT2 = thout - tcin;
      if (!(dT1 > 0) || !(dT2 > 0)) {
        throw new Error('Temperature cross detected! Require T_h,in > T_c,out and T_h,out > T_c,in.');
      }
      if (!(qKw > 0) || !(U > 0)) throw new Error('Heat duty Q and overall U must be > 0.');
      const lmtd = Math.abs(dT1 - dT2) < 1e-6 ? dT1 : (dT1 - dT2) / Math.log(dT1 / dT2);
      const area = (qKw * 1000) / (U * lmtd);
      return {
        bigNum: `${area.toFixed(2)} m²`,
        bigUnit: `LMTD = ${lmtd.toFixed(2)} K`,
        equation: `A = (${qKw}×10³ W) / (${U} × ${lmtd.toFixed(2)} K) = ${area.toFixed(2)} m²`,
        breakdown: [
          `ΔT₁ (Hot end) = ${dT1.toFixed(2)} K`,
          `ΔT₂ (Cold end) = ${dT2.toFixed(2)} K`,
          `Counter-current ΔT_lm = ${lmtd.toFixed(2)} K`,
        ],
      };
    },
  },
  // ==================== 17. PROCESS CONTROL & PID TUNING ====================
  {
    id: 'pid',
    title: 'Process Control & PID Tuning',
    shortDesc: 'Ziegler–Nichols PID & 1st/2nd-order response',
    subject: 'PDC221-T · PCDC322-T',
    icon: 'cpu',
    tint: 'tint-doodle',
    equation: 'PID: K_c = 0.6K_u · τ_I = P_u/2 · τ_D = P_u/8  |  OS = e^(−πζ/√(1−ζ²))',
    tip: 'Use PI tuning (τ_D = 0) on noisy flow/pressure loops; PID shines on smooth slow temperature loops.',
    modes: [
      { id: 'zn', label: 'Ziegler–Nichols PID' },
      { id: 'step', label: '1st/2nd-Order Step' },
    ],
    fieldsByMode: {
      zn: [
        { key: 'ku', label: 'Ultimate Gain K_u', placeholder: '8.0', value: '8.0' },
        { key: 'pu', label: 'Ultimate Period P_u (min)', placeholder: '4.0', value: '4.0' },
      ],
      step: [
        { key: 'K', label: 'Process Gain K', placeholder: '2.5', value: '2.5' },
        { key: 'tau', label: 'Time Constant τ (min)', placeholder: '4.0', value: '4.0' },
        { key: 'M', label: 'Step Input Magnitude M', placeholder: '2.0', value: '2.0' },
        { key: 't', label: 'Time t (min)', placeholder: '4.0', value: '4.0' },
        { key: 'zeta', label: 'Damping Ratio ζ (2nd-order, 0 for 1st)', placeholder: '0.4', value: '0.4' },
      ],
    },
    presets: [
      { label: 'Column Temp Loop (Ku=8, Pu=4)', values: { ku: '8.0', pu: '4.0' } },
      { label: 'Underdamped ζ=0.4', mode: 'step', values: { K: '2.5', tau: '4.0', M: '2.0', t: '4.0', zeta: '0.4' } },
    ],
    solve: (v, mode) => {
      if (mode === 'step') {
        const K = parseStrictNumber(v.K);
        const tau = parseStrictNumber(v.tau);
        const M = parseStrictNumber(v.M);
        const t = parseStrictNumber(v.t);
        const zetaRaw = String(v.zeta ?? '').trim();
        const zeta = zetaRaw === '' ? 0 : parseStrictNumber(zetaRaw);
        if (!(tau > 0) || !(t >= 0) || !Number.isFinite(K) || !Number.isFinite(M) || !Number.isFinite(zeta) || zeta < 0) {
          throw new Error('Enter τ > 0, t ≥ 0, ζ ≥ 0, and valid finite K and M.');
        }
        const yFinal = K * M;
        const y1 = yFinal * (1 - Math.exp(-t / tau));
        const pct1 = (1 - Math.exp(-t / tau)) * 100;
        const extra = [
          `1st-Order y(${t}) = ${y1.toFixed(3)} (${pct1.toFixed(1)}% of ${yFinal.toFixed(2)})`,
          `Settling (~95% at 3τ) = ${(3 * tau).toFixed(2)} min`,
        ];
        if (zeta > 0 && zeta < 1) {
          const sq = Math.sqrt(1 - zeta * zeta);
          const phi = Math.atan2(sq, zeta);
          const y2 = yFinal * (1 - (Math.exp((-zeta * t) / tau) / sq) * Math.sin((sq * t) / tau + phi));
          const pct2 = yFinal !== 0 ? (y2 / yFinal) * 100 : 0;
          const os = Math.exp((-Math.PI * zeta) / sq) * 100;
          const tp = (Math.PI * tau) / sq;
          extra.push(`2nd-Order (ζ=${zeta}): Underdamped · Overshoot = ${os.toFixed(1)}% · Peak t_p = ${tp.toFixed(2)} min`);
          return {
            bigNum: y2.toFixed(3),
            bigUnit: `2nd-order (${pct2.toFixed(1)}% of final)`,
            equation: `y_final = K·M = ${yFinal.toFixed(3)}  |  2nd-order y(${t}) = ${y2.toFixed(3)} (ζ=${zeta})`,
            breakdown: extra,
          };
        } else if (zeta >= 1) {
          extra.push(`2nd-Order (ζ=${zeta}): ${zeta === 1 ? 'Critically damped (fastest non-oscillatory)' : 'Overdamped (no overshoot)'}`);
        }
        return {
          bigNum: y1.toFixed(3),
          bigUnit: `${pct1.toFixed(1)}% of final`,
          equation: `y_final = K·M = ${yFinal.toFixed(3)}  |  1st-order y(t) = ${yFinal.toFixed(2)}(1 − e^(−${t}/${tau}))`,
          breakdown: extra,
        };
      }
      const ku = parseFloat(v.ku);
      const pu = parseFloat(v.pu);
      if (!(ku > 0) || !(pu > 0)) throw new Error('Ultimate gain K_u and period P_u must be > 0.');
      return {
        bigNum: `Kc ${(0.6 * ku).toFixed(2)}`,
        bigUnit: `τI ${(pu / 2).toFixed(2)} · τD ${(pu / 8).toFixed(2)}`,
        equation: `ZN PID: K_c = ${(0.6 * ku).toFixed(3)},  τ_I = ${(pu / 2).toFixed(3)} min,  τ_D = ${(pu / 8).toFixed(3)} min`,
        breakdown: [
          `P-only: K_c = ${(0.5 * ku).toFixed(3)}`,
          `PI (gentler): K_c = ${(0.45 * ku).toFixed(3)}, τ_I = ${(pu / 1.2).toFixed(3)} min`,
          `PID (classic): K_c = ${(0.6 * ku).toFixed(3)}, τ_I = ${(pu / 2).toFixed(3)}, τ_D = ${(pu / 8).toFixed(3)} min`,
        ],
      };
    },
  },
  // ==================== 18. NUCLEAR DECAY & HALF-LIFE ====================
  {
    id: 'nuclear',
    title: 'Nuclear Decay & Half-Life',
    shortDesc: 'N(t) = N₀e^(−λt), Activity Bq/Ci & t₁/₂',
    subject: 'CHTS2-T · Nuclear Chem',
    icon: 'atom',
    tint: 'tint-orchid',
    equation: 'N(t) = N₀·e^(−λt)  |  λ = ln(2)/t₁/₂  |  1 Ci = 3.7×10¹⁰ Bq',
    tip: 'Keep elapsed time t and half-life t₁/₂ in matching units (sec, hours, days, or years)!',
    modes: [
      { id: 'decay', label: 'Remaining N(t)' },
      { id: 'halflife', label: 'Find Half-Life' },
    ],
    fieldsByMode: {
      decay: [
        { key: 'n0', label: 'Initial Amount / Activity N₀', placeholder: '800', value: '800' },
        { key: 'thalf', label: 'Half-Life t₁/₂ (any time unit)', placeholder: '6.0', value: '6.0' },
        { key: 't', label: 'Elapsed Time t (same unit)', placeholder: '18.0', value: '18.0' },
      ],
      halflife: [
        { key: 'n0', label: 'Initial Amount / Activity N₀', placeholder: '100', value: '100' },
        { key: 'nt', label: 'Remaining Amount N(t)', placeholder: '12.5', value: '12.5' },
        { key: 't', label: 'Elapsed Time t', placeholder: '24', value: '24' },
      ],
    },
    presets: [
      { label: 'Tc-99m (6h half-life, 18h)', values: { n0: '800', thalf: '6.0', t: '18.0' } },
      { label: 'I-131 (8.02d, 24.06d)', values: { n0: '400', thalf: '8.02', t: '24.06' } },
      { label: 'C-14 (5730y, 11460y)', values: { n0: '100', thalf: '5730', t: '11460' } },
    ],
    solve: (v, mode) => {
      if (mode === 'halflife') {
        const n0 = parseFloat(v.n0);
        const nt = parseFloat(v.nt);
        const t = parseFloat(v.t);
        if (!(n0 > 0) || !(nt > 0) || !(nt < n0) || !(t > 0)) {
          throw new Error('Require N₀ > N(t) > 0 and elapsed time t > 0.');
        }
        const lam = Math.log(n0 / nt) / t;
        const thalf = Math.LN2 / lam;
        return {
          bigNum: thalf.toFixed(3),
          bigUnit: 'half-life t₁/₂',
          equation: `λ = ln(${n0}/${nt}) / ${t} = ${lam.toFixed(5)}  ⇒  t₁/₂ = ${thalf.toFixed(3)}`,
          breakdown: [
            `Decay Constant λ = ${lam.toFixed(5)} per time unit`,
            `Elapsed Half-Lives n = ${(t / thalf).toFixed(2)}`,
            `Mean Lifetime τ_mean = ${(1 / lam).toFixed(3)}`,
          ],
        };
      }
      const n0 = parseFloat(v.n0);
      const thalf = parseFloat(v.thalf);
      const t = parseFloat(v.t);
      if (!(n0 > 0) || !(thalf > 0) || !(t >= 0)) {
        throw new Error('Require N₀ > 0, t₁/₂ > 0, and t ≥ 0.');
      }
      const lam = Math.LN2 / thalf;
      const nt = n0 * Math.exp(-lam * t);
      const pct = (nt / n0) * 100;
      return {
        bigNum: nt < 0.01 ? nt.toExponential(3) : nt.toFixed(3),
        bigUnit: `${pct.toFixed(2)}% remaining`,
        equation: `N(${t}) = ${n0} × e^(−${lam.toFixed(5)}×${t}) = ${nt.toFixed(3)}`,
        breakdown: [
          `Decay Constant λ = ${lam.toFixed(5)} / unit time`,
          `Elapsed Half-Lives n = ${(t / thalf).toFixed(2)}`,
          `Decayed Fraction = ${(100 - pct).toFixed(2)}%`,
        ],
      };
    },
  },
  // ==================== 19. WASTEWATER BOD, BIOGAS, BOILER & TEROTECHNOLOGY ====================
  {
    id: 'envtero',
    title: 'Wastewater, Boiler & Reliability',
    shortDesc: 'BOD₅, Biogas CH₄, Boiler η & MTBF/OEE',
    subject: 'CHT-IWM321 · CHTS1 · TERO331',
    icon: 'shield',
    tint: 'tint-aqua',
    equation: 'BOD₅ = ΔDO/P  |  A = MTBF/(MTBF+MTTR)  |  η_boiler = ṁ_sΔh/(ṁ_f·HHV)',
    tip: 'Switch tabs between DENR BOD₅/Biogas, Terotechnology Availability/OEE, and Steam Boiler Thermal Efficiency!',
    modes: [
      { id: 'bod', label: 'BOD₅ & Biogas' },
      { id: 'tero', label: 'MTBF & OEE' },
      { id: 'boiler', label: 'Boiler η' },
    ],
    fieldsByMode: {
      bod: [
        { key: 'doi', label: 'Initial DOᵢ (mg/L)', placeholder: '8.2', value: '8.2' },
        { key: 'dof', label: '5-Day Final DO_f (mg/L)', placeholder: '3.2', value: '3.2' },
        { key: 'vsamp', label: 'Sample Vol in 300 mL Bottle (mL)', placeholder: '10', value: '10' },
        { key: 'flow', label: 'Plant Flow Q (m³/day, for biogas)', placeholder: '100', value: '100' },
      ],
      tero: [
        { key: 'opHrs', label: 'Total Operating Hours', placeholder: '1920', value: '1920' },
        { key: 'fails', label: 'Number of Failures', placeholder: '4', value: '4' },
        { key: 'downHrs', label: 'Total Repair Downtime (hrs)', placeholder: '40', value: '40' },
        { key: 'perf', label: 'Performance × Quality % (for OEE)', placeholder: '90', value: '90' },
      ],
      boiler: [
        { key: 'ms', label: 'Steam Output ṁ_s (kg/h)', placeholder: '2000', value: '2000' },
        { key: 'hs', label: 'Steam Enthalpy h_s (kJ/kg)', placeholder: '2778', value: '2778' },
        { key: 'hf', label: 'Feedwater Enthalpy h_f (kJ/kg)', placeholder: '251', value: '251' },
        { key: 'mf', label: 'Fuel Rate ṁ_fuel (kg/h)', placeholder: '145', value: '145' },
        { key: 'hhv', label: 'Fuel HHV (kJ/kg, diesel≈44800)', placeholder: '42000', value: '42000' },
      ],
    },
    presets: [
      { label: 'Food Plant Effluent BOD₅', values: { doi: '8.2', dof: '3.2', vsamp: '10', flow: '100' } },
      { label: 'Feed Pump Reliability', mode: 'tero', values: { opHrs: '1920', fails: '4', downHrs: '40', perf: '90' } },
      { label: '2 TPH Steam Boiler', mode: 'boiler', values: { ms: '2000', hs: '2778', hf: '251', mf: '145', hhv: '42000' } },
    ],
    solve: (v, mode) => {
      if (mode === 'tero') {
        const op = parseStrictNumber(v.opHrs);
        const n = parseStrictNumber(v.fails);
        const down = parseStrictNumber(v.downHrs);
        const perfRaw = String(v.perf ?? '').trim();
        const perfPct = perfRaw === '' ? 100 : parseStrictNumber(perfRaw);
        if (!(op > 0) || !(n > 0) || !(down >= 0) || !Number.isFinite(perfPct) || perfPct < 0 || perfPct > 100) {
          throw new Error('Enter operating hours > 0, failures > 0, downtime ≥ 0, and Performance × Quality between 0 and 100%.');
        }
        const pq = perfPct / 100;
        const mtbf = op / n;
        const mttr = down / n;
        const avail = mtbf / (mtbf + mttr);
        const oee = avail * pq;
        return {
          bigNum: `${(avail * 100).toFixed(2)}%`,
          bigUnit: 'Inherent Availability',
          equation: `MTBF = ${mtbf.toFixed(1)} h · MTTR = ${mttr.toFixed(1)} h · A = ${(avail * 100).toFixed(2)}%`,
          breakdown: [
            `MTBF = ${mtbf.toFixed(1)} hrs/failure`,
            `MTTR = ${mttr.toFixed(1)} hrs/repair`,
            `Est. OEE = ${(oee * 100).toFixed(1)}% (${oee >= 0.85 ? 'World-class ≥85%' : 'Room for PdM'})`,
          ],
        };
      }
      if (mode === 'boiler') {
        const ms = parseStrictNumber(v.ms);
        const hs = parseStrictNumber(v.hs);
        const hf = parseStrictNumber(v.hf);
        const mf = parseStrictNumber(v.mf);
        const hhv = parseStrictNumber(v.hhv);
        if (!(ms > 0) || !(mf > 0) || !(hhv > 0) || !Number.isFinite(hs) || !Number.isFinite(hf) || !(hs > hf) || hf < 0) {
          throw new Error('Check positive steam/fuel rates, HHV > 0, and h_s > h_f ≥ 0.');
        }
        const qOut = ms * (hs - hf);
        const qIn = mf * hhv;
        const eff = (qOut / qIn) * 100;
        const bd = [
          `Steam Duty = ${(qOut / 3600).toFixed(1)} kW`,
          `Fuel Heat Input = ${(qIn / 3600).toFixed(1)} kW`,
          `Evaporation Ratio = ${(ms / mf).toFixed(2)} kg steam / kg fuel`,
        ];
        if (eff > 100) {
          bd.push('Warning: η > 100% violates 1st Law — verify steam/fuel rates and HHV');
        }
        return {
          bigNum: `${eff.toFixed(2)}%`,
          bigUnit: 'Boiler Efficiency η',
          equation: `η = [${ms}×(${hs}−${hf})] / (${mf}×${hhv}) = ${eff.toFixed(2)}%`,
          breakdown: bd,
        };
      }
      const doi = parseFloat(v.doi);
      const dof = parseFloat(v.dof);
      const vs = parseFloat(v.vsamp);
      const flow = parseFloat(v.flow) || 0;
      if (!(vs > 0 && vs <= 300) || !(doi > dof) || dof < 0) {
        throw new Error('Require DOᵢ > DO_f ≥ 0 and sample volume 0 < V ≤ 300 mL.');
      }
      const P = vs / 300;
      const bod = (doi - dof) / P;
      const kgBodDay = (bod * flow) / 1000;
      const ch4Day = kgBodDay * 0.35; // ~0.35 Nm3 CH4 per kg BOD/COD anaerobically converted
      return {
        bigNum: `${bod.toFixed(1)} mg/L`,
        bigUnit: 'BOD₅',
        equation: `BOD₅ = (${doi} − ${dof}) / (${vs}/300) = ${bod.toFixed(1)} mg/L`,
        breakdown: [
          `Dilution Fraction P = ${P.toFixed(4)} (ΔDO = ${(doi - dof).toFixed(2)} mg/L)`,
          `DENR Class C (50 mg/L): ${bod <= 50 ? 'PASS (Compliant)' : 'EXCEEDS — needs biological treatment'}`,
          flow > 0 ? `Load: ${kgBodDay.toFixed(1)} kg BOD/d · Potential CH₄ ≈ ${ch4Day.toFixed(1)} Nm³/d` : 'Enter plant flow Q to estimate biogas CH₄ yield',
        ],
      };
    },
  },
  // ==================== 20. CHEME UNIT CONVERTER (SI <-> IMPERIAL) ====================
  {
    id: 'unitconv',
    title: 'ChemE Unit Converter',
    shortDesc: 'Pressure, Energy, Flow, Viscosity & Temp',
    subject: 'All Years · ChemE Essentials',
    icon: 'sliders',
    tint: 'tint-aqua',
    equation: 'bar ↔ psi ↔ atm ↔ kPa  |  kJ ↔ BTU  |  L/min ↔ GPM  |  °C ↔ °F ↔ K',
    tip: 'Pick a domain mode above and enter any value — StudyBibble converts across every common SI and Imperial engineering unit at once!',
    modes: [
      { id: 'pressure', label: 'Pressure' },
      { id: 'energy', label: 'Energy' },
      { id: 'flow', label: 'Flow Rate' },
      { id: 'viscosity', label: 'Viscosity' },
      { id: 'temp', label: 'Temperature' },
    ],
    fieldsByMode: {
      pressure: [
        { key: 'val', label: 'Pressure Value', placeholder: '1.01325', value: '1.01325' },
        { key: 'unit', label: 'Input Unit (bar, atm, kPa, psi, mmHg)', type: 'text', placeholder: 'bar', value: 'bar' },
      ],
      energy: [
        { key: 'val', label: 'Energy Value', placeholder: '100', value: '100' },
        { key: 'unit', label: 'Input Unit (kJ, kcal, BTU, kWh)', type: 'text', placeholder: 'kJ', value: 'kJ' },
      ],
      flow: [
        { key: 'val', label: 'Volumetric Flow Value', placeholder: '60', value: '60' },
        { key: 'unit', label: 'Input Unit (L/min, L/s, m3/h, GPM)', type: 'text', placeholder: 'L/min', value: 'L/min' },
      ],
      viscosity: [
        { key: 'val', label: 'Dynamic Viscosity Value', placeholder: '1.0', value: '1.0' },
        { key: 'unit', label: 'Input Unit (cP, Pa.s, mPa.s)', type: 'text', placeholder: 'cP', value: 'cP' },
      ],
      temp: [
        { key: 'val', label: 'Temperature Value', placeholder: '25', value: '25' },
        { key: 'unit', label: 'Input Unit (C, F, K, R)', type: 'text', placeholder: 'C', value: 'C' },
      ],
    },
    presets: [
      { label: '1 atm → bar/psi/kPa', mode: 'pressure', values: { val: '1', unit: 'atm' } },
      { label: '100 BTU → kJ/kcal', mode: 'energy', values: { val: '100', unit: 'BTU' } },
      { label: '50 GPM → L/min & m³/h', mode: 'flow', values: { val: '50', unit: 'GPM' } },
      { label: '100 °C → °F & K', mode: 'temp', values: { val: '100', unit: 'C' } },
    ],
    solve: (v, mode = 'pressure') => {
      const x = parseStrictNumber(v.val);
      const u = String(v.unit || '').trim().toLowerCase().replace(/\s+/g, '');
      if (!Number.isFinite(x)) throw new Error('Enter a valid finite numeric value to convert.');

      if (mode === 'temp') {
        let c;
        if (u === 'c' || u === '°c' || u === 'celsius') c = x;
        else if (u === 'f' || u === '°f' || u === 'fahrenheit') c = (x - 32) * (5 / 9);
        else if (u === 'k' || u === 'kelvin') c = x - 273.15;
        else if (u === 'r' || u === '°r' || u === 'rankine') c = (x - 491.67) * (5 / 9);
        else throw new Error('Use temperature unit: C, F, K, or R.');
        if (c < -273.15) throw new Error('Temperature cannot be below absolute zero (−273.15 °C / 0 K).');
        const k = c + 273.15;
        const f = c * (9 / 5) + 32;
        const r = k * 1.8;
        return {
          bigNum: `${k.toFixed(2)} K`,
          bigUnit: `${c.toFixed(2)} °C`,
          equation: `${c.toFixed(2)} °C = ${f.toFixed(2)} °F = ${k.toFixed(2)} K = ${r.toFixed(2)} °R`,
          breakdown: [`${c.toFixed(2)} °C`, `${f.toFixed(2)} °F`, `${k.toFixed(2)} K`, `${r.toFixed(2)} °R`],
        };
      }

      if (mode === 'pressure') {
        const isGauge = u === 'psig' || u === 'barg';
        const toKpa = { kpa: 1, pa: 0.001, bar: 100, barg: 100, atm: 101.325, psi: 6.894757, psia: 6.894757, psig: 6.894757, mmhg: 0.13332237, torr: 0.13332237 };
        if (!(u in toKpa)) throw new Error('Use pressure unit: bar, barg, atm, kPa, Pa, psi, psia, psig, or mmHg.');
        const kpa = isGauge ? x * toKpa[u] + 101.325 : x * toKpa[u];
        if (kpa < 0) throw new Error('Absolute pressure cannot be negative (< 0 kPa abs / full vacuum).');
        const psia = kpa / 6.894757;
        const psig = psia - 14.69595;
        return {
          bigNum: `${(kpa / 100).toFixed(4)} bar`,
          bigUnit: `${kpa.toFixed(2)} kPa abs`,
          equation: `${x} ${v.unit} = ${kpa.toFixed(3)} kPa abs (${psig.toFixed(3)} psig)`,
          breakdown: [
            `${(kpa / 101.325).toFixed(4)} atm`,
            `${psia.toFixed(3)} psia`,
            `${psig.toFixed(3)} psig`,
            `${(kpa / 0.13332237).toFixed(2)} mmHg (Torr)`,
            `${(kpa * 1000).toFixed(1)} Pa`,
          ],
        };
      }

      if (x < 0) throw new Error('Enter a non-negative physical magnitude.');

      if (mode === 'energy') {
        const toKj = { kj: 1, j: 0.001, kcal: 4.184, cal: 0.004184, btu: 1.055056, kwh: 3600, wh: 3.6 };
        if (!(u in toKj)) throw new Error('Use energy unit: kJ, J, kcal, BTU, or kWh.');
        const kj = x * toKj[u];
        return {
          bigNum: `${kj.toFixed(3)} kJ`,
          bigUnit: `${(kj / 1.055056).toFixed(3)} BTU`,
          equation: `${x} ${v.unit} = ${kj.toFixed(3)} kJ`,
          breakdown: [
            `${(kj / 4.184).toFixed(3)} kcal`,
            `${(kj / 1.055056).toFixed(3)} BTU`,
            `${(kj / 3600).toFixed(5)} kWh`,
            `${(kj * 1000).toFixed(1)} J`,
          ],
        };
      }

      if (mode === 'flow') {
        const toLmin = { 'l/min': 1, lpm: 1, 'l/s': 60, lps: 60, 'm3/h': 16.666667, 'm³/h': 16.666667, gpm: 3.785412 };
        if (!(u in toLmin)) throw new Error('Use flow unit: L/min, L/s, m3/h, or GPM.');
        const lmin = x * toLmin[u];
        return {
          bigNum: `${lmin.toFixed(2)} L/min`,
          bigUnit: `${(lmin / 16.666667).toFixed(3)} m³/h`,
          equation: `${x} ${v.unit} = ${lmin.toFixed(2)} L/min`,
          breakdown: [
            `${(lmin / 60).toFixed(4)} L/s`,
            `${(lmin / 16.666667).toFixed(3)} m³/h`,
            `${(lmin / 3.785412).toFixed(3)} US GPM`,
          ],
        };
      }

      // viscosity
      const toCp = { cp: 1, 'mpa.s': 1, 'mpa·s': 1, 'pa.s': 1000, 'pa·s': 1000, p: 100, poise: 100 };
      if (!(u in toCp)) throw new Error('Use viscosity unit: cP, mPa.s, Pa.s, or Poise.');
      const cp = x * toCp[u];
      return {
        bigNum: `${cp.toFixed(4)} cP`,
        bigUnit: `${(cp / 1000).toExponential(3)} Pa·s`,
        equation: `${x} ${v.unit} = ${cp.toFixed(4)} cP (mPa·s)`,
        breakdown: [
          `${(cp / 1000).toFixed(6)} Pa·s (kg/m·s)`,
          `${(cp / 100).toFixed(5)} Poise`,
          `Water @ 20°C ≈ 1.002 cP`,
        ],
      };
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
  const parts = clean
    .split(/[*·•×]|(?<=[A-Za-z)\]]\d*)\.(?=(?:\d+(?:\.\d+)?)?\s*[A-Z(\[])/)
    .map((p) => p.trim())
    .filter(Boolean);
  const totals = {};
  for (const part of parts) {
    const mMult = part.match(/^(\d+(?:\.\d+)?)\s*([A-Z(\[].*)$/);
    const partMult = mMult ? parseFloat(mMult[1]) : 1;
    if (!(partMult > 0)) throw new Error(`Zero or invalid multiplier in "${formula}".`);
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
        if (Object.keys(top.counts).length === 0) {
          throw new Error(`Empty brackets in "${formula}".`);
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
      const scaled = BigInt(Math.round(cnt * 1000));
      return rat(c < reactants.length ? scaled : -scaled, 1000n);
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
