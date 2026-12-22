/**
 * LocalStorage-backed study progress store (v3 with automatic migration from v2).
 * Uses strictly local calendar dates (never toISOString()) for streaks, heatmaps,
 * spaced-repetition due dates, study minutes, and exam study plans.
 */

export const STORAGE_KEY_V2 = 'bibble_bet_progress_v2';
export const STORAGE_KEY = 'bibble_bet_progress_v3';

export function localDateKey(offsetDays = 0, baseDate = null) {
  const d = baseDate ? new Date(baseDate.getTime()) : new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getTodayKey() {
  return localDateKey(0);
}

export function parseLocalDate(ymd) {
  if (!ymd || typeof ymd !== 'string') return null;
  const parts = ymd.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function daysUntilLocal(ymd) {
  const target = parseLocalDate(ymd);
  if (!target) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}

const DEFAULT_STATE = {
  version: 3,
  term: 'second',
  soundOn: true,
  theme: 'light', // 'light' | 'dark'
  installDismissed: false,
  activityDays: [], // ['2026-12-20', ...]
  masteredCards: [], // ['ACHE1A-T#0', ...]
  savedResources: [], // [url, ...]
  doneResources: [], // [url, ...]
  reportedLinks: [], // [{ url, title, at }]
  completedQuests: {}, // { '2026-12-20': 'q-second-ache1' }
  questProgress: {}, // { '2026-12-20': 1..4 }
  dismissedFeed: [], // ['feed-id', ...]
  localAttempts: [], // [{ subjectCode, sourceTitle, score, total, createdAt, missed? }]
  chatSessions: [], // [{ id, title, term, messages: [{role,text,mood}], createdAt, updatedAt }]
  aiFlashcards: [], // [{ id, q, a, subj, createdAt }]
  exams: [], // [{ id, title, subj, date, type, reminderEnabled? }]
  chatQuestionsCount: 0,
  calcRuns: 0,
  // v3 fields (Parts D–J)
  srs: {}, // { [cardId]: { ease: 2.5, interval: 0, due: 'YYYY-MM-DD', reps: 0, lapses: 0 } }
  studyMinutes: {}, // { 'YYYY-MM-DD': number }
  weeklyGoalMin: 300,
  xp: 0,
  unlockedAccessories: [], // ['flower_clip', 'goggles_band', 'flower_crown', 'golden_aura']
  mockExams: [], // [{ id, subjectCode, subjectTitle, score, total, pct, durationSec, topicBreakdown, createdAt }]
  studyPlans: {}, // { [examId]: [{ date, label, type, done }] }
  labRuns: [], // [{ id, expId, title, score, accuracy, technique, safety, mistakes, data, report, mode, createdAt }]
  viewedElements: [], // [1..118]
  labTutorialDone: false,
  recentSearches: [], // [string, ...] (max 5)
  lastVisited: { screen: 'home', label: '', sub: '', searchTerm: '', searchSubject: '' },
  missedQuizItems: [], // [{ q, opts, ans, exp, subj, term }]
  deletedExamIds: [], // [examId, ...] so deletions sync across devices
  lastSyncedAt: null,
  _cloudUpdatedAt: 0,
  streakXpDays: [], // local date keys where daily streak XP was awarded
  updatedAt: 0,
};

function sanitizeState(parsed = {}) {
  return {
    ...DEFAULT_STATE,
    ...parsed,
    version: 3,
    theme: parsed.theme === 'dark' ? 'dark' : 'light',
    soundOn: parsed.soundOn !== false,
    activityDays: Array.isArray(parsed.activityDays) ? parsed.activityDays : [],
    masteredCards: Array.isArray(parsed.masteredCards) ? parsed.masteredCards : [],
    savedResources: Array.isArray(parsed.savedResources) ? parsed.savedResources : [],
    doneResources: Array.isArray(parsed.doneResources) ? parsed.doneResources : [],
    reportedLinks: Array.isArray(parsed.reportedLinks) ? parsed.reportedLinks : [],
    dismissedFeed: Array.isArray(parsed.dismissedFeed) ? parsed.dismissedFeed : [],
    localAttempts: Array.isArray(parsed.localAttempts) ? parsed.localAttempts : [],
    chatSessions: Array.isArray(parsed.chatSessions) ? parsed.chatSessions : [],
    aiFlashcards: Array.isArray(parsed.aiFlashcards) ? parsed.aiFlashcards : [],
    exams: Array.isArray(parsed.exams) ? parsed.exams : [],
    completedQuests:
      parsed.completedQuests && typeof parsed.completedQuests === 'object' ? parsed.completedQuests : {},
    questProgress:
      parsed.questProgress && typeof parsed.questProgress === 'object' ? parsed.questProgress : {},
    srs: parsed.srs && typeof parsed.srs === 'object' ? parsed.srs : {},
    studyMinutes:
      parsed.studyMinutes && typeof parsed.studyMinutes === 'object' ? parsed.studyMinutes : {},
    weeklyGoalMin:
      typeof parsed.weeklyGoalMin === 'number' && parsed.weeklyGoalMin >= 30
        ? parsed.weeklyGoalMin
        : 300,
    xp: typeof parsed.xp === 'number' && parsed.xp >= 0 ? Math.floor(parsed.xp) : 0,
    unlockedAccessories: Array.isArray(parsed.unlockedAccessories) ? parsed.unlockedAccessories : [],
    mockExams: Array.isArray(parsed.mockExams) ? parsed.mockExams : [],
    studyPlans: parsed.studyPlans && typeof parsed.studyPlans === 'object' ? parsed.studyPlans : {},
    labRuns: Array.isArray(parsed.labRuns) ? parsed.labRuns : [],
    viewedElements: Array.isArray(parsed.viewedElements) ? parsed.viewedElements : [],
    labTutorialDone: Boolean(parsed.labTutorialDone),
    recentSearches: Array.isArray(parsed.recentSearches) ? parsed.recentSearches.slice(0, 5) : [],
    lastVisited:
      parsed.lastVisited && typeof parsed.lastVisited === 'object'
        ? { ...DEFAULT_STATE.lastVisited, ...parsed.lastVisited }
        : { ...DEFAULT_STATE.lastVisited },
    missedQuizItems: Array.isArray(parsed.missedQuizItems) ? parsed.missedQuizItems.slice(0, 60) : [],
    deletedExamIds: Array.isArray(parsed.deletedExamIds) ? parsed.deletedExamIds.slice(-80) : [],
    streakXpDays: Array.isArray(parsed.streakXpDays) ? parsed.streakXpDays : [],
    lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : null,
    _cloudUpdatedAt: typeof parsed._cloudUpdatedAt === 'number' ? parsed._cloudUpdatedAt : 0,
    updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
  };
}

let cloudSyncHook = null;
export function registerProgressSyncHook(fn) {
  cloudSyncHook = typeof fn === 'function' ? fn : null;
}

export function loadProgress() {
  try {
    const rawV3 = localStorage.getItem(STORAGE_KEY);
    if (rawV3) {
      return sanitizeState(JSON.parse(rawV3));
    }
    // Migrate from v2 while keeping v2 key until v3 write succeeds
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsedV2 = JSON.parse(rawV2);
      const migrated = sanitizeState(parsedV2);
      // Seed XP cleanly from prior v2 achievements so returning users don't lose effort
      if (!migrated.xp) {
        const seedXp =
          (migrated.masteredCards.length * 6) +
          (migrated.localAttempts.length * 15) +
          (Object.keys(migrated.completedQuests).length * 30) +
          (migrated.calcRuns * 3) +
          (migrated.activityDays.length * 10);
        migrated.xp = seedXp;
      }
      migrated.updatedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
    return sanitizeState({});
  } catch {
    return sanitizeState({});
  }
}

export function saveProgress(state, { skipCloud = false } = {}) {
  try {
    state.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem('studybibble_theme', state.theme === 'dark' ? 'dark' : 'light');
    if (!skipCloud && cloudSyncHook) {
      cloudSyncHook(state);
    }
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

export function mergeCloudProgress(localState, cloudData) {
  if (!cloudData || typeof cloudData !== 'object') return localState;

  // Smart SRS merge: prefer the entry with more reps or a later due date per card
  const mergedSrs = { ...(cloudData.srs || {}) };
  for (const [cardId, localCard] of Object.entries(localState.srs || {})) {
    const cloudCard = mergedSrs[cardId];
    if (!cloudCard) {
      mergedSrs[cardId] = localCard;
      continue;
    }
    const localDue = String(localCard.due || '');
    const cloudDue = String(cloudCard.due || '');
    const localReps = (Number(localCard.reps) || 0) + (Number(localCard.lapses) || 0);
    const cloudReps = (Number(cloudCard.reps) || 0) + (Number(cloudCard.lapses) || 0);
    if (localReps > cloudReps || (localReps === cloudReps && localDue > cloudDue)) {
      mergedSrs[cardId] = localCard;
    }
  }

  // Smart studyPlans merge: union done flags across matching steps
  const mergedPlans = { ...(cloudData.studyPlans || {}) };
  for (const [examId, localSteps] of Object.entries(localState.studyPlans || {})) {
    const cloudSteps = mergedPlans[examId];
    if (!Array.isArray(cloudSteps) || !Array.isArray(localSteps)) {
      mergedPlans[examId] = localSteps;
      continue;
    }
    const cloudDone = new Set(cloudSteps.filter((s) => s?.done).map((s) => `${s.date}|${s.label}`));
    mergedPlans[examId] = localSteps.map((s) => ({
      ...s,
      done: Boolean(s.done || cloudDone.has(`${s.date}|${s.label}`)),
    }));
  }

  const deletedExamSet = new Set([
    ...(localState.deletedExamIds || []),
    ...(cloudData.deletedExamIds || []),
  ]);

  const merged = sanitizeState({
    ...localState,
    // Prefer higher numeric counters & union sets so no progress is lost across devices
    xp: Math.max(localState.xp || 0, cloudData.xp || 0),
    calcRuns: Math.max(localState.calcRuns || 0, cloudData.calcRuns || 0),
    chatQuestionsCount: Math.max(localState.chatQuestionsCount || 0, cloudData.chatQuestionsCount || 0),
    weeklyGoalMin: cloudData.weeklyGoalMin || localState.weeklyGoalMin || 300,
    labTutorialDone: Boolean(localState.labTutorialDone || cloudData.labTutorialDone),
    activityDays: Array.from(new Set([...(localState.activityDays || []), ...(cloudData.activityDays || [])])).sort().slice(-120),
    masteredCards: Array.from(new Set([...(localState.masteredCards || []), ...(cloudData.masteredCards || [])])),
    savedResources: Array.from(new Set([...(localState.savedResources || []), ...(cloudData.savedResources || [])])),
    doneResources: Array.from(new Set([...(localState.doneResources || []), ...(cloudData.doneResources || [])])),
    viewedElements: Array.from(new Set([...(localState.viewedElements || []), ...(cloudData.viewedElements || [])])),
    unlockedAccessories: Array.from(new Set([...(localState.unlockedAccessories || []), ...(cloudData.unlockedAccessories || [])])),
    completedQuests: { ...(cloudData.completedQuests || {}), ...(localState.completedQuests || {}) },
    questProgress: { ...(cloudData.questProgress || {}), ...(localState.questProgress || {}) },
    srs: mergedSrs,
    studyPlans: mergedPlans,
    deletedExamIds: Array.from(deletedExamSet).slice(-80),
  });

  // Merge studyMinutes taking max per day
  const mins = { ...(cloudData.studyMinutes || {}) };
  for (const [k, v] of Object.entries(localState.studyMinutes || {})) {
    mins[k] = Math.max(Number(mins[k] || 0), Number(v || 0));
  }
  merged.studyMinutes = mins;

  // Merge lists by id (exams, mockExams, labRuns, aiFlashcards)
  const mergeById = (a = [], b = [], maxLen = 80) => {
    const map = new Map();
    [...b, ...a].forEach((item) => {
      if (item && item.id) map.set(item.id, item);
    });
    return Array.from(map.values())
      .sort((x, y) => (y.createdAt || 0) - (x.createdAt || 0))
      .slice(0, maxLen);
  };
  merged.exams = mergeById(localState.exams, cloudData.exams, 40).filter((ex) => !deletedExamSet.has(ex.id));
  merged.mockExams = mergeById(localState.mockExams, cloudData.mockExams, 40);
  merged.labRuns = mergeById(localState.labRuns, cloudData.labRuns, 40);
  merged.aiFlashcards = mergeById(localState.aiFlashcards, cloudData.aiFlashcards, 120);

  // Merge missedQuizItems by question text
  const missedMap = new Map();
  [...(cloudData.missedQuizItems || []), ...(localState.missedQuizItems || [])].forEach((m) => {
    if (m && m.q) missedMap.set(m.q, m);
  });
  merged.missedQuizItems = Array.from(missedMap.values()).slice(0, 60);

  merged.recentSearches = (localState.recentSearches?.length ? localState.recentSearches : cloudData.recentSearches || []).slice(0, 5);
  merged._cloudUpdatedAt = Math.max(localState._cloudUpdatedAt || 0, Number(cloudData.updatedAt) || 0);
  merged.lastSyncedAt = Date.now();
  return merged;
}

export function recordActivityToday(state) {
  const key = localDateKey(0);
  let changed = false;
  if (!state.activityDays.includes(key)) {
    state.activityDays = [...state.activityDays.slice(-119), key];
    changed = true;
  }
  if (changed) saveProgress(state);
  return changed;
}

export function logStudyMinutes(state, minutes) {
  const mins = Math.max(0, Math.round(minutes));
  if (!mins) return;
  const key = localDateKey(0);
  if (!state.studyMinutes || typeof state.studyMinutes !== 'object') state.studyMinutes = {};
  state.studyMinutes[key] = (Number(state.studyMinutes[key]) || 0) + mins;
  if (!state.activityDays.includes(key)) {
    state.activityDays = [...state.activityDays.slice(-119), key];
  }
  saveProgress(state);
}

export function getWeeklyStudyMinutes(state) {
  let total = 0;
  for (let i = -6; i <= 0; i++) {
    const k = localDateKey(i);
    total += Number(state.studyMinutes?.[k] || 0);
  }
  return total;
}

export function getTotalStudyMinutes(state) {
  return Object.values(state.studyMinutes || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
}

export function computeDayStreak(state) {
  const set = new Set(state.activityDays || []);
  for (const [k, v] of Object.entries(state.studyMinutes || {})) {
    if (Number(v) > 0) set.add(k);
  }
  let count = 0;
  const startOffset = set.has(localDateKey(0)) ? 0 : -1;
  for (let i = startOffset; i > startOffset - 120; i--) {
    if (set.has(localDateKey(i))) count++;
    else break;
  }
  return count;
}

export function computeBestStreak(state) {
  const set = new Set(state.activityDays || []);
  for (const [k, v] of Object.entries(state.studyMinutes || {})) {
    if (Number(v) > 0) set.add(k);
  }
  const sorted = Array.from(set).sort();
  let best = 0;
  let run = 0;
  let prev = null;
  for (const k of sorted) {
    const dt = parseLocalDate(k);
    if (!dt) continue;
    if (prev && Math.round((dt - prev) / 86400000) === 1) {
      run++;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prev = dt;
  }
  return Math.max(best, computeDayStreak(state));
}

export function getLast28Days(state) {
  const set = new Set(state.activityDays || []);
  const days = [];
  for (let i = -27; i <= 0; i++) {
    const k = localDateKey(i);
    const d = new Date();
    d.setDate(d.getDate() + i);
    const mins = Number(state.studyMinutes?.[k] || 0);
    days.push({
      key: k,
      dayNum: d.getDate(),
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1),
      active: set.has(k) || mins > 0,
      minutes: mins,
      isToday: i === 0,
    });
  }
  return days;
}

export function getLast84Days(state) {
  const set = new Set(state.activityDays || []);
  const days = [];
  for (let i = -83; i <= 0; i++) {
    const k = localDateKey(i);
    const mins = Number(state.studyMinutes?.[k] || 0);
    const active = set.has(k) || mins > 0;
    let level = 0;
    if (mins >= 45) level = 3;
    else if (mins >= 20) level = 2;
    else if (active) level = 1;
    days.push({
      key: k,
      minutes: mins,
      active,
      level,
      isToday: i === 0,
    });
  }
  return days;
}

export function computeLevelFromXp(xp = 0) {
  let n = 1;
  while (50 * (n + 1) * n <= xp) n++;
  return n;
}

export function computeBadges(state, totalAttemptsCount) {
  const streak = computeDayStreak(state);
  const bestStreak = computeBestStreak(state);
  const questsDone = Object.keys(state.completedQuests || {}).length;
  const totalMins = getTotalStudyMinutes(state);
  const level = computeLevelFromXp(state.xp || 0);
  const labRuns = state.labRuns || [];
  const mockExams = state.mockExams || [];
  const viewedEls = (state.viewedElements || []).length;

  return [
    {
      id: 'first-titration',
      name: 'First Titration',
      desc: 'Run any ChemE calculator',
      icon: 'flask',
      tint: 'tint-mint',
      earned: (state.calcRuns || 0) >= 1,
    },
    {
      id: 'flashcard-star',
      name: 'Flashcard Star',
      desc: 'Master 5+ flashcards',
      icon: 'star',
      tint: 'tint-blush',
      earned: (state.masteredCards || []).length >= 5,
    },
    {
      id: 'quiz-starter',
      name: 'Quiz Spark',
      desc: 'Complete a practice quiz',
      icon: 'zap',
      tint: 'tint-lilac',
      earned: totalAttemptsCount >= 1,
    },
    {
      id: 'quest-champ',
      name: 'Quest Champ',
      desc: 'Finish a 5-min daily quest',
      icon: 'award',
      tint: 'tint-doodle',
      earned: questsDone >= 1,
    },
    {
      id: 'bibble-bestie',
      name: 'Bibble Bestie',
      desc: 'Ask Bibble 5+ questions',
      icon: 'messageCircle',
      tint: 'tint-blush',
      earned: (state.chatQuestionsCount || 0) >= 5 || (state.chatSessions || []).length >= 2,
    },
    {
      id: 'streak-7',
      name: '7-Day Streak',
      desc: 'Study 7 days in a row',
      icon: 'flame',
      tint: 'tint-mint',
      earned: bestStreak >= 7 || streak >= 7,
    },
    // Part D new badges (7)
    {
      id: 'lab-rookie',
      name: 'Lab Rookie',
      desc: 'Finish your first 3D lab experiment',
      icon: 'flask',
      tint: 'tint-mint',
      earned: labRuns.length >= 1,
    },
    {
      id: 'titration-pro',
      name: 'Titration Pro',
      desc: 'Score 85+ on Acid–Base Titration',
      icon: 'award',
      tint: 'tint-lilac',
      earned: labRuns.some((r) => r.expId === 'titration' && (r.score || 0) >= 85),
    },
    {
      id: 'mock-exam-ace',
      name: 'Mock Exam Ace',
      desc: 'Score 85%+ on a timed mock exam',
      icon: 'graduationCap',
      tint: 'tint-blush',
      earned: mockExams.some((m) => (m.pct || 0) >= 85),
    },
    {
      id: 'scholar-10h',
      name: '10-Hour Scholar',
      desc: 'Log 600+ study minutes',
      icon: 'clock',
      tint: 'tint-mint',
      earned: totalMins >= 600,
    },
    {
      id: 'level-10',
      name: 'Level 10',
      desc: 'Reach Bibble Level 10',
      icon: 'sparkles',
      tint: 'tint-lilac',
      earned: level >= 10,
    },
    {
      id: 'streak-30',
      name: '30-Day Streak',
      desc: 'Study 30 days in a row',
      icon: 'flame',
      tint: 'tint-doodle',
      earned: bestStreak >= 30 || streak >= 30,
    },
    {
      id: 'element-collector',
      name: 'Element Collector',
      desc: `Open all 118 elements (${viewedEls}/118)`,
      icon: 'atom',
      tint: 'tint-mint',
      earned: viewedEls >= 118,
    },
  ];
}
