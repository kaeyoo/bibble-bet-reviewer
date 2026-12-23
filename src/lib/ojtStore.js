/**
 * StudyBibble OJT Hub Store (SIT-OJT-T · 720 Hours)
 * Manages local persistence (localStorage), smart cloud merge,
 * Philippine ChemE HTE company directory, and official TUP OJT document checklist.
 */

import { localDateKey } from './progressStore.js';

const OJT_STORAGE_KEY = 'studybibble_ojt_v1';
let ojtSyncHook = null;

export function registerOjtSyncHook(fn) {
  ojtSyncHook = typeof fn === 'function' ? fn : null;
}

export const OJT_DOC_ITEMS = [
  { id: 'resume', phase: 'Pre-Deployment', label: 'Updated ChemE/BET Resume & CV', tip: 'Highlight analytical lab skills, instrumentation, CAD, Python/DWSIM, and safety training.' },
  { id: 'endorsement', phase: 'Pre-Deployment', label: 'TUP Official Endorsement Letter', tip: 'Request from your College/BET OJT Coordinator addressed to the company HR.' },
  { id: 'moa', phase: 'Pre-Deployment', label: 'Signed Memorandum of Agreement (MOA)', tip: 'Required under CHED CMO 104 s. 2017 before starting on-site plant/lab duty.' },
  { id: 'waiver', phase: 'Pre-Deployment', label: 'Notarized Parent/Guardian Consent & Waiver', tip: 'Include emergency contact details and student insurance/PhilHealth copy.' },
  { id: 'medical', phase: 'Pre-Deployment', label: 'Medical Certificate & Drug/Chest X-Ray Clearance', tip: 'Fit-to-work medical clearance required by food, pharma, and industrial plants.' },
  { id: 'orientation', phase: 'Pre-Deployment', label: 'Plant Safety Orientation & PPE Readiness', tip: 'Safety shoes, lab coat/goggles, hardhat, and site emergency evacuation briefing.' },
  { id: 'weeklyDtr', phase: 'During OJT', label: 'Supervisor-Signed Weekly DTR Sheets', tip: 'Have your plant supervisor countersign your DTR every Friday so zero hours are lost.' },
  { id: 'weeklyJournal', phase: 'During OJT', label: 'Weekly Accomplishment & Engineering Journals', tip: 'Log unit ops observed, QA/QC tests run, safety habits, and reflections weekly.' },
  { id: 'supervisorEval', phase: 'Post-Deployment', label: 'Supervisor Performance Evaluation Form', tip: 'Sealed/signed official TUP OJT rating form completed by your immediate supervisor.' },
  { id: 'certCompletion', phase: 'Post-Deployment', label: 'Certificate of OJT Completion (720 Hours)', tip: 'Must explicitly state your name, inclusive dates, department, and total 720 hours.' },
  { id: 'narrativeReport', phase: 'Post-Deployment', label: 'Final OJT Narrative Report & Documentation', tip: 'Export your complete draft directly from StudyBibble to Word (.docx) or PDF!' },
];

export const PH_CHEME_COMPANIES = [
  { id: 'dost-itdi', name: 'DOST-ITDI (Industrial Technology Development Institute)', industry: 'Testing & Gov R&D', location: 'Bicutan, Taguig (NCR)', roles: 'Analytical Lab, Materials, Food, Environmental & Chemicals R&D', tip: 'Top government research institute for BET ChemE; great exposure to FTIR, GC-MS, pilot plants & standards.' },
  { id: 'dost-pnri', name: 'DOST-PNRI (Philippine Nuclear Research Institute)', industry: 'Testing & Gov R&D', location: 'Diliman, Quezon City (NCR)', roles: 'Nuclear Chemistry, Radiation Safety, Analytical & Isotope Labs', tip: 'Perfect match for CHTS2-T Nuclear Chemistry specialization!' },
  { id: 'maynilad', name: 'Maynilad Water Services / Manila Water', industry: 'Water & Environmental', location: 'Metro Manila / Cavite / Rizal', roles: 'Water Treatment Plant Operations, Jar Testing, BOD/COD & QA/QC Lab', tip: 'Directly applies Unit Ops, Environmental Chemistry (CHM332), and DENR DAO 2016-08.' },
  { id: 'unilab', name: 'Unilab / Amherst Laboratories', industry: 'Pharma & Personal Care', location: 'Mandaluyong / Biñan, Laguna', roles: 'QA/QC Analytical Chemistry (HPLC/UV-Vis), cGMP Manufacturing & Validation', tip: 'Gold standard for Analytical Chem 1 & 2, GMP documentation, and cleanroom discipline.' },
  { id: 'sanmiguel', name: 'San Miguel Brewery / Ginebra / Purefoods', industry: 'Food & Beverage', location: 'Metro Manila / Laguna / Bulacan', roles: 'Fermentation Process Tech, QA/QC Lab, Boiler & Wastewater Treatment', tip: 'Covers Biochemistry, Food Chemistry, Steam Boilers, and Effluent Treatment Plants!' },
  { id: 'nestle', name: 'Nestlé Philippines / Universal Robina (URC)', industry: 'Food & Beverage', location: 'Cabuyao / Lipa / Pasig / Cavite', roles: 'Process Engineering Intern, Food QA/QC, HACCP & TPM/Terotechnology', tip: 'Strong training in OEE, TPM, food safety, and high-speed automated packaging.' },
  { id: 'petron', name: 'Petron Corporation / Pilipinas Shell', industry: 'Oil, Energy & Petrochem', location: 'Limay, Bataan / Batangas / Pandacan', roles: 'Refinery Process Monitoring, Fuel Testing Lab, Process Safety & PSM', tip: 'Apply early (2–3 months ahead) — high competition; ideal for Thermo, Unit Ops & HAZOP.' },
  { id: 'jgsummit', name: 'JG Summit Olefins / Petrochemicals', industry: 'Oil, Energy & Petrochem', location: 'Batangas City (CALABARZON)', roles: 'Polymer QC Lab (PE/PP), Process Control & Reliability', tip: 'Directly aligns with Polymer Chemistry (PCH231) and Process Dynamics & Control!' },
  { id: 'boysen', name: 'Pacific Paint (Boysen) / Davies Paints', industry: 'Polymers & Coatings', location: 'Caloocan / Pasig / Cavite', roles: 'Coatings Formulation Lab, Resin Chemistry, Viscosity & Dispersion QC', tip: 'Hands-on polymer, pigment, rheology, and solvent safety experience right in Metro Manila.' },
  { id: 'sgs', name: 'SGS Philippines / Intertek / CRL Environmental', industry: 'Testing & Gov R&D', location: 'Makati / Laguna / Clark', roles: 'ISO 17025 Analytical Testing (Water, Soil, Air, Oil, Metals)', tip: 'Fastest way to build real ICP-OES, AAS, GC-MS, and QA/QC calibration mastery.' },
  { id: 'cemex', name: 'Holcim / Republic Cement / Cemex PH', industry: 'Cement & Industrial', location: 'Bulacan / Rizal / Batangas', roles: 'Kiln Process Control, XRF Quality Lab, Fuel/Thermal Efficiency & Terotechnology', tip: 'Great for high-temperature thermo, particulate air control (baghouse/ESP), and MTBF reliability.' },
  { id: 'oleo', name: 'Chemrez Technologies / Pilipinas Kao', industry: 'Polymers & Coatings', location: 'Quezon City / Misamis Oriental', roles: 'Oleochemicals, Biodiesel (CME) Production, Resins & Process QC', tip: 'Philippine pioneer in coconut oleochemicals, green biodiesel, and industrial resins.' },
];

export const APP_STATUSES = [
  'Shortlisted',
  'Applied',
  'Interview',
  'MOA/Endorsement',
  'Accepted',
  'Declined',
];

function defaultDocsMap() {
  const map = {};
  OJT_DOC_ITEMS.forEach((it) => {
    map[it.id] = { status: 'todo', note: '' };
  });
  return map;
}

export function defaultOjtState() {
  return {
    version: 1,
    profile: {
      targetHours: 720,
      companyName: '',
      department: '',
      supervisorName: '',
      supervisorEmail: '',
      startDate: '',
      weeklyTargetHrs: 40,
    },
    applications: [],
    dtrLogs: [],
    activeClockIn: null,
    journals: [],
    docs: defaultDocsMap(),
    _cloudUpdatedAt: 0,
    updatedAt: Date.now(),
  };
}

export function sanitizeOjtState(raw = {}) {
  const def = defaultOjtState();
  const prof = raw.profile && typeof raw.profile === 'object' ? raw.profile : {};
  const docs = defaultDocsMap();
  if (raw.docs && typeof raw.docs === 'object') {
    OJT_DOC_ITEMS.forEach((it) => {
      const v = raw.docs[it.id];
      if (v && typeof v === 'object') {
        docs[it.id] = {
          status: ['todo', 'in_progress', 'done'].includes(v.status) ? v.status : 'todo',
          note: String(v.note || '').slice(0, 200),
        };
      }
    });
  }
  const activeClock =
    raw.activeClockIn && typeof raw.activeClockIn === 'object' && raw.activeClockIn.timeIn
      ? {
          date: String(raw.activeClockIn.date || localDateKey()).slice(0, 16),
          timeIn: String(raw.activeClockIn.timeIn || '08:00').slice(0, 8),
          startedAt: Number(raw.activeClockIn.startedAt) || Date.now(),
        }
      : null;

  return {
    version: 1,
    profile: {
      targetHours: Math.max(100, Math.min(2000, Math.round(Number(prof.targetHours) || 720))),
      companyName: String(prof.companyName || '').slice(0, 120),
      department: String(prof.department || '').slice(0, 100),
      supervisorName: String(prof.supervisorName || '').slice(0, 100),
      supervisorEmail: String(prof.supervisorEmail || '').slice(0, 120),
      startDate: String(prof.startDate || '').slice(0, 16),
      weeklyTargetHrs: Math.max(8, Math.min(60, Math.round(Number(prof.weeklyTargetHrs) || 40))),
    },
    applications: Array.isArray(raw.applications) ? raw.applications.slice(0, 60) : [],
    dtrLogs: Array.isArray(raw.dtrLogs) ? raw.dtrLogs.slice(0, 400) : [],
    activeClockIn: activeClock,
    journals: Array.isArray(raw.journals) ? raw.journals.slice(0, 400) : [],
    deletedIds: Array.isArray(raw.deletedIds) ? [...new Set(raw.deletedIds.map(String))].slice(-200) : [],
    docs,
    _cloudUpdatedAt: Number(raw._cloudUpdatedAt) || 0,
    updatedAt: Number(raw.updatedAt) || def.updatedAt,
  };
}

export function loadOjtState() {
  try {
    const str = localStorage.getItem(OJT_STORAGE_KEY);
    if (!str) return defaultOjtState();
    return sanitizeOjtState(JSON.parse(str));
  } catch {
    return defaultOjtState();
  }
}

export function saveOjtState(state, { skipCloud = false } = {}) {
  try {
    state.updatedAt = Math.max(Date.now(), Number(state._cloudUpdatedAt) || 0);
    localStorage.setItem(OJT_STORAGE_KEY, JSON.stringify(state));
    if (!skipCloud && ojtSyncHook) {
      ojtSyncHook(state);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function mergeCloudOjt(localState, cloudData) {
  if (!cloudData || typeof cloudData !== 'object') return localState;
  const loc = sanitizeOjtState(localState);
  const cld = sanitizeOjtState(cloudData);
  const deletedSet = new Set([...(loc.deletedIds || []), ...(cld.deletedIds || [])]);

  const mergeById = (a, b, maxLen) => {
    const map = new Map();
    [...(b || []), ...(a || [])].forEach((item) => {
      if (!item || !item.id || deletedSet.has(String(item.id))) return;
      const prev = map.get(item.id);
      if (!prev || (Number(item.updatedAt) || 0) >= (Number(prev.updatedAt) || 0)) {
        map.set(item.id, item);
      }
    });
    return [...map.values()].slice(0, maxLen);
  };

  // Merge docs preferring furthest progress (done > in_progress > todo)
  const rank = { todo: 0, in_progress: 1, done: 2 };
  const mergedDocs = defaultDocsMap();
  OJT_DOC_ITEMS.forEach((it) => {
    const l = loc.docs[it.id] || { status: 'todo', note: '' };
    const c = cld.docs[it.id] || { status: 'todo', note: '' };
    const win = (rank[l.status] || 0) >= (rank[c.status] || 0) ? l : c;
    mergedDocs[it.id] = {
      status: win.status,
      note: win.note || l.note || c.note || '',
    };
  });

  const preferCloudProf = (Number(cld.updatedAt) || 0) > (Number(loc.updatedAt) || 0);
  const pPrimary = preferCloudProf ? cld.profile : loc.profile;
  const pFallback = preferCloudProf ? loc.profile : cld.profile;

  return sanitizeOjtState({
    version: 1,
    profile: {
      targetHours: pPrimary.targetHours || pFallback.targetHours || 720,
      companyName: pPrimary.companyName || pFallback.companyName || '',
      department: pPrimary.department || pFallback.department || '',
      supervisorName: pPrimary.supervisorName || pFallback.supervisorName || '',
      supervisorEmail: pPrimary.supervisorEmail || pFallback.supervisorEmail || '',
      startDate: pPrimary.startDate || pFallback.startDate || '',
      weeklyTargetHrs: pPrimary.weeklyTargetHrs || pFallback.weeklyTargetHrs || 40,
    },
    applications: mergeById(loc.applications, cld.applications, 60),
    dtrLogs: mergeById(loc.dtrLogs, cld.dtrLogs, 400).sort((x, y) => String(y.date).localeCompare(String(x.date))),
    activeClockIn: loc.activeClockIn || cld.activeClockIn || null,
    journals: mergeById(loc.journals, cld.journals, 400).sort((x, y) => String(y.date).localeCompare(String(x.date))),
    deletedIds: [...deletedSet].slice(-200),
    docs: mergedDocs,
    _cloudUpdatedAt: Math.max(loc._cloudUpdatedAt || 0, Number(cloudData.updatedAt) || 0),
    updatedAt: Math.max(loc.updatedAt || 0, Number(cloudData.updatedAt) || 0),
  });
}

export function computeDtrHours(timeIn, timeOut, breakMin = 60) {
  const parseHm = (s) => {
    const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  };
  const a = parseHm(timeIn);
  const b = parseHm(timeOut);
  if (a == null || b == null) return 0;
  let diff = b - a;
  if (diff < 0) diff += 24 * 60; // overnight shift support
  const netMin = Math.max(0, diff - Math.max(0, Number(breakMin) || 0));
  return Number((netMin / 60).toFixed(2));
}

export function computeOjtStats(state) {
  const target = state.profile?.targetHours || 720;
  const totalHours = Number(
    (state.dtrLogs || []).reduce((acc, row) => acc + (Number(row.hours) || 0), 0).toFixed(2)
  );
  const remainingHours = Number(Math.max(0, target - totalHours).toFixed(2));
  const pct = Math.min(100, Math.round((totalHours / Math.max(1, target)) * 100));
  const weeklyPace = state.profile?.weeklyTargetHrs || 40;
  const weeksLeft = Number((remainingHours / Math.max(1, weeklyPace)).toFixed(1));
  const docsDone = OJT_DOC_ITEMS.filter((it) => state.docs?.[it.id]?.status === 'done').length;
  const appsActive = (state.applications || []).filter((a) => a.status !== 'Declined').length;
  const acceptedApp = (state.applications || []).find((a) => a.status === 'Accepted');
  return {
    target,
    totalHours,
    remainingHours,
    pct,
    weeklyPace,
    weeksLeft,
    daysLogged: (state.dtrLogs || []).length,
    journalsCount: (state.journals || []).length,
    docsDone,
    docsTotal: OJT_DOC_ITEMS.length,
    appsActive,
    acceptedCompany: state.profile?.companyName || acceptedApp?.company || '',
  };
}
