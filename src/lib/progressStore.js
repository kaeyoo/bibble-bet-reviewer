/**
 * LocalStorage-backed study progress store (syncs smoothly with Firestore attempts when signed in).
 * Tracks: selected term, 28-day activity calendar, streak, mastered flashcards,
 * saved/done resources, reported broken links, local quiz history, daily quest status,
 * dismissed feed cards, and badges earned.
 */

const STORAGE_KEY = 'bibble_bet_progress_v2';

function todayKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DEFAULT_STATE = {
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
  localAttempts: [], // [{ subjectCode, sourceTitle, score, total, createdAt }]
  chatSessions: [], // [{ id, title, term, messages: [{role,text,mood}], createdAt, updatedAt }]
  aiFlashcards: [], // [{ id, q, a, subj, createdAt }]
  exams: [], // [{ id, title, subj, date, type }]
  chatQuestionsCount: 0,
  calcRuns: 0,
};

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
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
      completedQuests: parsed.completedQuests && typeof parsed.completedQuests === 'object' ? parsed.completedQuests : {},
      questProgress: parsed.questProgress && typeof parsed.questProgress === 'object' ? parsed.questProgress : {},
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveProgress(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted webviews
  }
}

export function recordActivityToday(state) {
  const key = todayKey(0);
  if (!state.activityDays.includes(key)) {
    state.activityDays = [...state.activityDays.slice(-60), key];
    saveProgress(state);
  }
}

export function computeDayStreak(state) {
  const set = new Set(state.activityDays || []);
  let count = 0;
  // Count consecutive days ending today (or yesterday if today hasn't started yet)
  let startOffset = set.has(todayKey(0)) ? 0 : -1;
  for (let i = startOffset; i > startOffset - 60; i--) {
    if (set.has(todayKey(i))) count++;
    else break;
  }
  return count;
}

export function getLast28Days(state) {
  const set = new Set(state.activityDays || []);
  const days = [];
  for (let i = -27; i <= 0; i++) {
    const k = todayKey(i);
    const d = new Date();
    d.setDate(d.getDate() + i);
    days.push({
      key: k,
      dayNum: d.getDate(),
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 1),
      active: set.has(k),
      isToday: i === 0,
    });
  }
  return days;
}

export function computeBadges(state, totalAttemptsCount) {
  const streak = computeDayStreak(state);
  const questsDone = Object.keys(state.completedQuests || {}).length;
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
      earned: streak >= 7,
    },
  ];
}

export function getTodayKey() {
  return todayKey(0);
}
