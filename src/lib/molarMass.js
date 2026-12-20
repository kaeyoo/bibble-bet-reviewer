/**
 * IUPAC Atomic Weights & Chemical Formula Molar Mass Parser
 * Supports parentheses e.g. Ca(OH)2, Al2(SO4)3, hydrates CuSO4*5H2O / CuSO4.5H2O
 */

export const ATOMIC_WEIGHTS = {
  H: 1.008, He: 4.0026, Li: 6.94, Be: 9.0122, B: 10.81, C: 12.011, N: 14.007,
  O: 15.999, F: 18.998, Ne: 20.18, Na: 22.99, Mg: 24.305, Al: 26.982, Si: 28.085,
  P: 30.974, S: 32.06, Cl: 35.45, Ar: 39.948, K: 39.098, Ca: 40.078, Sc: 44.956,
  Ti: 47.867, V: 50.942, Cr: 51.996, Mn: 54.938, Fe: 55.845, Co: 58.933, Ni: 58.693,
  Cu: 63.546, Zn: 65.38, Ga: 69.723, Ge: 72.63, As: 74.922, Se: 78.971, Br: 79.904,
  Kr: 83.798, Rb: 85.468, Sr: 87.62, Y: 88.906, Zr: 91.224, Nb: 92.906, Mo: 95.95,
  Ag: 107.868, Cd: 112.414, In: 114.818, Sn: 118.71, Sb: 121.76, Te: 127.6, I: 126.904,
  Xe: 131.293, Cs: 132.905, Ba: 137.327, Pt: 195.084, Au: 196.967, Hg: 200.592,
  Pb: 207.2, Bi: 208.98, U: 238.029,
};

function parseSegment(segment) {
  const stack = [{}];
  let i = 0;
  while (i < segment.length) {
    const ch = segment[i];
    if (ch === '(' || ch === '[') {
      stack.push({});
      i++;
    } else if (ch === ')' || ch === ']') {
      if (stack.length < 2) throw new Error('Unmatched closing parenthesis.');
      i++;
      let numStr = '';
      while (i < segment.length && /\d/.test(segment[i])) numStr += segment[i++];
      const mult = numStr ? parseInt(numStr, 10) : 1;
      const top = stack.pop();
      const target = stack[stack.length - 1];
      for (const [el, cnt] of Object.entries(top)) {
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
      const target = stack[stack.length - 1];
      target[sym] = (target[sym] || 0) + cnt;
    } else if (/\s/.test(ch)) {
      i++;
    } else {
      throw new Error(`Unexpected character "${ch}" in formula.`);
    }
  }
  if (stack.length !== 1) throw new Error('Unclosed parenthesis in formula.');
  return stack[0];
}

export function computeMolarMass(formulaRaw) {
  const cleaned = String(formulaRaw || '').trim();
  if (!cleaned) throw new Error('Enter a chemical formula like CH3COOH or Ca(OH)2.');

  // Support hydrates separated by * or · or .
  const parts = cleaned.split(/[*·.]/);
  const totalCounts = {};

  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;
    const leadMatch = part.match(/^(\d+)(.+)$/);
    const coeff = leadMatch ? parseInt(leadMatch[1], 10) : 1;
    const body = leadMatch ? leadMatch[2] : part;
    const counts = parseSegment(body);
    for (const [el, cnt] of Object.entries(counts)) {
      totalCounts[el] = (totalCounts[el] || 0) + cnt * coeff;
    }
  }

  const entries = Object.entries(totalCounts);
  if (entries.length === 0) throw new Error('No elements found in formula.');

  let molarMass = 0;
  const breakdown = entries.map(([el, count]) => {
    const mass = ATOMIC_WEIGHTS[el] * count;
    molarMass += mass;
    return { element: el, count, atomicWeight: ATOMIC_WEIGHTS[el], mass };
  });

  breakdown.forEach((b) => {
    b.percent = (b.mass / molarMass) * 100;
  });

  return { formula: cleaned, molarMass, breakdown };
}
