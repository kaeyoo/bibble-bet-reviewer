/**
 * IUPAC Atomic Weights (all 118 elements) & Chemical Formula Molar Mass Parser
 * Supports parentheses & brackets e.g. Ca(OH)2, Al2(SO4)3, K4[Fe(CN)6],
 * Unicode subscripts (CH₃COOH, CuSO₄·5H₂O), and integer or fractional hydrates
 * (CuSO4*5H2O, CuSO4.5H2O, CaSO4·0.5H2O).
 */
import { PERIODIC_ELEMENTS } from '../data/periodicTable.js';

export const ATOMIC_WEIGHTS = Object.fromEntries(
  PERIODIC_ELEMENTS.map((el) => [el.symbol, el.mass])
);

const SUB_TO_ASCII = {
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
  '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
};

const MATCHING_BRACKET = { ')': '(', ']': '[' };

export function normalizeChemicalFormula(raw) {
  return String(raw || '')
    .trim()
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (c) => SUB_TO_ASCII[c] || c)
    .replace(/\((?:s|l|g|aq)\)\s*$/i, '')
    .trim();
}

function splitHydrateSegments(cleaned) {
  // Split on * · • × or an ASCII period hydrate separator (keeping decimal hydrate coeffs like 0.5H2O intact)
  return cleaned
    .split(/[*·•×]|(?<=[A-Za-z)\]]\d*)\.(?=(?:\d+(?:\.\d+)?)?\s*[A-Z(\[])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseSegment(segment) {
  const stack = [{ open: null, counts: {} }];
  let i = 0;
  while (i < segment.length) {
    const ch = segment[i];
    if (ch === '(' || ch === '[') {
      stack.push({ open: ch, counts: {} });
      i++;
    } else if (ch === ')' || ch === ']') {
      if (stack.length < 2) throw new Error('Unmatched closing bracket.');
      const top = stack.pop();
      if (top.open !== MATCHING_BRACKET[ch]) {
        throw new Error(`Mismatched brackets "${top.open}...${ch}" in formula.`);
      }
      if (Object.keys(top.counts).length === 0) {
        throw new Error('Empty parentheses in formula.');
      }
      i++;
      let numStr = '';
      while (i < segment.length && /\d/.test(segment[i])) numStr += segment[i++];
      const mult = numStr ? parseInt(numStr, 10) : 1;
      if (mult <= 0) throw new Error('Subscript multiplier must be at least 1.');
      const target = stack[stack.length - 1].counts;
      for (const [el, cnt] of Object.entries(top.counts)) {
        target[el] = (target[el] || 0) + cnt * mult;
      }
    } else if (/[A-Z]/.test(ch)) {
      let sym = ch;
      i++;
      while (i < segment.length && /[a-z]/.test(segment[i])) sym += segment[i++];
      if (!(sym in ATOMIC_WEIGHTS)) {
        throw new Error(`Unknown element symbol "${sym}". Check capitalization (e.g., Na, Cl, Ca).`);
      }
      let numStr = '';
      while (i < segment.length && /\d/.test(segment[i])) numStr += segment[i++];
      const cnt = numStr ? parseInt(numStr, 10) : 1;
      if (cnt <= 0) throw new Error(`Element "${sym}" cannot have a zero subscript.`);
      const target = stack[stack.length - 1].counts;
      target[sym] = (target[sym] || 0) + cnt;
    } else if (/\s/.test(ch)) {
      i++;
    } else {
      throw new Error(`Unexpected character "${ch}" in formula.`);
    }
  }
  if (stack.length !== 1) throw new Error('Unclosed bracket in formula.');
  return stack[0].counts;
}

export function computeMolarMass(formulaRaw) {
  const cleaned = normalizeChemicalFormula(formulaRaw);
  if (!cleaned) throw new Error('Enter a chemical formula like CH3COOH or Ca(OH)2.');

  const parts = splitHydrateSegments(cleaned);
  if (!parts.length) throw new Error('No elements found in formula.');
  const totalCounts = {};

  for (const part of parts) {
    const leadMatch = part.match(/^(\d+(?:\.\d+)?)\s*([A-Z(\[].*)$/);
    const coeff = leadMatch ? parseFloat(leadMatch[1]) : 1;
    if (!(coeff > 0)) throw new Error('Leading hydrate/stoichiometric coefficient must be greater than 0.');
    const body = leadMatch ? leadMatch[2] : part;
    const counts = parseSegment(body);
    for (const [el, cnt] of Object.entries(counts)) {
      totalCounts[el] = (totalCounts[el] || 0) + cnt * coeff;
    }
  }

  const entries = Object.entries(totalCounts).filter(([, cnt]) => cnt > 0);
  if (entries.length === 0) throw new Error('No elements found in formula.');

  let molarMass = 0;
  const breakdown = entries.map(([el, count]) => {
    const mass = ATOMIC_WEIGHTS[el] * count;
    molarMass += mass;
    return { element: el, count, atomicWeight: ATOMIC_WEIGHTS[el], mass };
  });

  if (!Number.isFinite(molarMass) || !(molarMass > 0)) {
    throw new Error('Formula molar mass is out of valid finite range — check subscripts.');
  }

  breakdown.forEach((b) => {
    b.percent = (b.mass / molarMass) * 100;
  });

  return { formula: cleaned, molarMass, breakdown };
}
