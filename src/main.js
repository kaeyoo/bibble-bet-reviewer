import './styles.css';
import './styles-apple-hig.css';
import {
  SPRITES,
  CURRICULUM,
  ACADEMIC_YEARS,
  ALL_TERM_KEYS,
  getYearForTerm,
  FORMULAS,
  BUILTIN_QUIZZES,
  ALL_RESOURCES,
  DAILY_QUESTS,
  cleanValue,
} from './data/curriculum.js';
import { SUBJECT_PACKS } from './data/subjectHandouts.js';
import { CHEME_DICTIONARY, CHEME_DICT_CATEGORIES } from './data/chemeDictionary.js';
import { generateStudyPacket } from './lib/reviewerGenerator.js';
import { computeMolarMass } from './lib/molarMass.js';
import { playBibbleEffect } from './lib/bibbleVoice.js';
import { CALCULATOR_CATALOG } from './lib/calculators.js';
import { PERIODIC_ELEMENTS, ELEMENT_CATEGORIES } from './data/periodicTable.js';
import {
  iconSvg,
  subjectIcon,
  subjectTint,
  resourceTypeIcon,
} from './lib/icons.js';
import {
  loadProgress,
  saveProgress,
  recordActivityToday,
  logStudyMinutes,
  getWeeklyStudyMinutes,
  computeDayStreak,
  getLast28Days,
  computeBadges,
  getTodayKey,
  localDateKey,
  daysUntilLocal,
  mergeCloudProgress,
  registerProgressSyncHook,
} from './lib/progressStore.js';
import {
  loadOjtState,
  saveOjtState,
  mergeCloudOjt,
  registerOjtSyncHook,
} from './lib/ojtStore.js';
import {
  ensureSignedIn,
  signInWithGooglePopup,
  signOutUser,
  subscribeAuth,
  subscribeUserCollection,
  createUserDoc,
  setUserDoc,
  removeUserDoc,
  getStandaloneUrl,
  subscribeUserProgressDoc,
  saveUserProgressDoc,
  subscribeOjtDoc,
  saveOjtDoc,
} from './firebase.js';
import { extractTextFromFile } from './lib/extractText.js';
import { createElementPopupController } from './lib/elementPopup.js';
import {
  getTermFeatureAccess,
  isCalcVisibleForTerm,
  isTermWithinScope,
  isDictCategoryVisibleForTerm,
} from './lib/termFeatures.js';
import { createEngToolsController } from './lib/engTools.js';
import {
  XP_REWARDS,
  computeLevelInfo,
  renderAccessoryOverlaySvg,
  showLevelUpPopup,
} from './lib/levels.js';
import { collectUnifiedFlashcards, countDueCards } from './lib/srs.js';
import {
  syncAllStudyPlans,
  getTodayExamPlanItems,
  getExamReminderBanners,
} from './lib/studyPlans.js';
import { renderDashboardView } from './lib/dashboardView.js';
import { createPracticeModesController } from './lib/practiceModes.js';
import { createGlobalSearchController } from './lib/globalSearch.js';
import { createVirtualLabController } from './lib/virtualLab.js';
import { createOjtHubController } from './lib/ojtHub.js';

// =========================================================================
// 1. STATE & HELPERS
// =========================================================================
let progress = loadProgress();
let ojtState = loadOjtState();
let currentUser = null;
let currentTerm = ALL_TERM_KEYS.includes(progress.term) ? progress.term : 'second';
let soundOn = progress.soundOn !== false;
let themeMode = progress.theme === 'dark' ? 'dark' : 'light';

let currentScreen = 'home';
let activeSubject = null;

let activeCalcId = 'molar';
let activeCalcMode = null;
let lastCalcCopyText = '';

let activeGeneratedReviewer = null;
let uploadedFileName = '';

let savedReviewers = [];
let savedAttempts = [];
let cloudChatSessions = [];
let unsubResources = null;
let unsubReviewers = null;
let unsubAttempts = null;
let unsubChats = null;
let unsubOjt = null;
let dictCatFilter = 'all';

// Practice quiz state
let activeDeckKey = 'all';
let quizPool = [];
let quizIdx = 0;
let quizSelected = null;
let quizChecked = false;
let quizSessionCorrect = 0;
let quizSessionTotal = 0;
let missedQuizItems = Array.isArray(progress.missedQuizItems) ? [...progress.missedQuizItems] : [];

// Daily Quest state
let activeQuest = null;
let questStep = 1;
let questQuizItems = [];
let questAnswers = {};

// Resources filter state
let resSubjFilter = 'all';
let resTypeFilter = 'all';
let resSearchQuery = '';
let simReturnScreen = 'library';

// Formula & Periodic Table filter state
let formulaTermFilter = 'current';
let toolsSearchQuery = '';
let periodicCatFilter = 'all';
let selectedElementZ = 6;

let masteredSet = new Set(progress.masteredCards || []);

function syncMasteredSetFromProgress() {
  masteredSet.clear();
  (progress.masteredCards || []).forEach((id) => masteredSet.add(id));
}

function persistMissedItems() {
  progress.missedQuizItems = missedQuizItems.slice(0, 60);
  saveProgress(progress);
}

const CHEM_BURST_COLORS = ['#D6337D', '#7AC6D8', '#F7D060', '#CBB9F8', '#FFE1EF', '#16A37A'];

function hopElement(el) {
  if (!el) return;
  el.classList.remove('is-bibble-hop');
  void el.offsetWidth;
  el.classList.add('is-bibble-hop');
}

function triggerChemBurst(anchorEl = null, count = 12) {
  const layer = document.getElementById('chemFxLayer');
  if (!layer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let cx = window.innerWidth * 0.5;
  let cy = window.innerHeight * 0.45;
  if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
    const r = anchorEl.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      cx = r.left + r.width / 2;
      cy = r.top + r.height / 2;
    }
  }
  const shapes = ['', 'is-hex', 'is-diamond'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = `chem-particle ${shapes[i % shapes.length]}`;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const dist = 46 + Math.random() * 68;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 22;
    const rot = `${Math.round((Math.random() - 0.5) * 260)}deg`;
    p.style.left = `${cx - 6}px`;
    p.style.top = `${cy - 6}px`;
    p.style.background = CHEM_BURST_COLORS[i % CHEM_BURST_COLORS.length];
    p.style.setProperty('--dx', `${dx.toFixed(1)}px`);
    p.style.setProperty('--dy', `${dy.toFixed(1)}px`);
    p.style.setProperty('--rot', rot);
    layer.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
}

function playFx(type = 'hmp', burstEl = null) {
  playBibbleEffect(type, soundOn);
  if (burstEl) triggerChemBurst(burstEl, type === 'celebrate' ? 14 : 10);
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('appToast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function downloadTextFile(fileName, content) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function getDomainName(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'Resource';
  }
}

function isEmbeddableSim(res) {
  const u = (res.url || '').toLowerCase();
  return (
    res.type === 'Simulation' &&
    (u.includes('phet.colorado.edu') || u.includes('molview.org') || u.includes('desmos.com'))
  );
}

function getAllAttempts() {
  const map = new Map();
  [...(savedAttempts || []), ...(progress.localAttempts || [])].forEach((a) => {
    const key = `${a.createdAt}_${a.subjectCode}_${a.score}_${a.total}`;
    if (!map.has(key)) map.set(key, a);
  });
  return [...map.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function getSubjectPack(code) {
  return SUBJECT_PACKS[code] || { extraCards: [], workedProblems: [], handouts: [], links: [] };
}

function getSubjectCards(subj) {
  if (!subj) return [];
  const pack = getSubjectPack(subj.code);
  return [...(subj.cards || []), ...(pack.extraCards || [])];
}

function getSubjectByCode(code) {
  for (const termKey of ALL_TERM_KEYS) {
    const found = (CURRICULUM[termKey]?.subjects || []).find(
      (s) => s.code === code || s.labCode === code
    );
    if (found) return { termKey, subject: found };
  }
  return null;
}

// =========================================================================
// 2. STATIC LUCIDE ICON HYDRATION & SOUND TOGGLE
// =========================================================================
function hydrateStaticIcons() {
  document.querySelectorAll('[data-ico]').forEach((el) => {
    const name = el.dataset.ico;
    const size = el.classList.contains('icon-tile') ? 22 : el.classList.contains('hero-ico-badge') ? 30 : 19;
    el.innerHTML = iconSvg(name, size);
  });
  document.getElementById('topTimerIcon').innerHTML = iconSvg('clock', 19);
  document.getElementById('authBtnIcon').innerHTML = iconSvg('user', 16);
  document.getElementById('homeInstallDismiss').innerHTML = iconSvg('x', 18);
  const wfDismiss = document.getElementById('homeWorkflowDismiss');
  if (wfDismiss) wfDismiss.innerHTML = iconSvg('x', 18);
  document.getElementById('closeTalkBtn').innerHTML = iconSvg('x', 20);
  document.getElementById('closeTimerModal').innerHTML = iconSvg('x', 20);
  document.getElementById('closeInstallModal').innerHTML = iconSvg('x', 20);
  document.getElementById('closeCameraModal').innerHTML = iconSvg('x', 20);
  document.getElementById('closeExamModal').innerHTML = iconSvg('x', 20);
  const closeLegal = document.getElementById('closeLegalModal');
  if (closeLegal) closeLegal.innerHTML = iconSvg('x', 20);
  const closeSettings = document.getElementById('closeSettingsModal');
  if (closeSettings) closeSettings.innerHTML = iconSvg('x', 20);
  const closeOnb = document.getElementById('closeOnboardModal');
  if (closeOnb) closeOnb.innerHTML = iconSvg('x', 20);
  document.getElementById('chatHistoryBtn').innerHTML = iconSvg('history', 18);
  document.getElementById('chatClearBtn').innerHTML = iconSvg('refresh', 18);
  const toolsBtn = document.getElementById('chatToolsBtn');
  if (toolsBtn) toolsBtn.innerHTML = iconSvg('sliders', 18);
  document.getElementById('chatAttachBtn').innerHTML = iconSvg('paperclip', 18);
  document.getElementById('chatCameraBtn').innerHTML = iconSvg('camera', 18);
  document.getElementById('chatSendBtn').innerHTML = iconSvg('send', 19);
  document.getElementById('topProfileBtn')?.addEventListener('click', () => openSettingsModal());
  document.getElementById('sidebarSettingsBtn')?.addEventListener('click', () => openSettingsModal());
  document.querySelectorAll('.settings-trigger').forEach((b) => {
    b.addEventListener('click', () => openSettingsModal());
  });
  syncSoundButtons();
  applyTheme(themeMode, false);
}

function applyTheme(mode, notify = true) {
  themeMode = mode === 'dark' ? 'dark' : 'light';
  const isDark = themeMode === 'dark';
  document.body.classList.toggle('theme-dark', isDark);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#000000' : '#F2F2F7');
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.setAttribute('aria-pressed', String(isDark));
  }
  const lightOpt = document.getElementById('settingsThemeLight');
  const darkOpt = document.getElementById('settingsThemeDark');
  if (lightOpt) {
    lightOpt.classList.toggle('is-active', !isDark);
    lightOpt.setAttribute('aria-checked', String(!isDark));
  }
  if (darkOpt) {
    darkOpt.classList.toggle('is-active', isDark);
    darkOpt.setAttribute('aria-checked', String(isDark));
  }
  const themeCap = document.getElementById('settingsThemeCaption');
  if (themeCap) themeCap.textContent = isDark ? 'Starlight Night Mode' : 'Daylight Mode';
  const obThemeBtn = document.getElementById('onboardTryThemeBtn');
  if (obThemeBtn) obThemeBtn.textContent = isDark ? 'Switch to Light' : 'Try Dark Mode';

  progress.theme = themeMode;
  saveProgress(progress);
  if (notify) {
    playFx(isDark ? 'sparkle' : 'hmp');
    showToast(isDark ? 'Starlight Night Mode on' : 'Daylight Mode on');
  }
}

document.getElementById('themeToggleBtn')?.addEventListener('click', () => {
  applyTheme(themeMode === 'dark' ? 'light' : 'dark', true);
});
document.querySelectorAll('[data-theme-choice]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const choice = btn.dataset.themeChoice;
    if (choice && choice !== themeMode) applyTheme(choice, true);
  });
});

function syncSoundButtons() {
  const ico = iconSvg(soundOn ? 'volume2' : 'volumeX', 20);
  const switchBtn = document.getElementById('soundToggleBtn');
  if (switchBtn) {
    switchBtn.classList.toggle('is-on', soundOn);
    switchBtn.setAttribute('aria-pressed', String(soundOn));
    switchBtn.setAttribute('aria-checked', String(soundOn));
  }
  const soundCap = document.getElementById('settingsSoundCaption');
  if (soundCap) soundCap.textContent = soundOn ? 'Voice chimes & feedback on' : 'Sound effects muted';
  const chatBtn = document.getElementById('chatSoundBtn');
  if (chatBtn) {
    chatBtn.innerHTML = ico;
    chatBtn.setAttribute('aria-pressed', String(soundOn));
  }
}

function toggleSound() {
  soundOn = !soundOn;
  progress.soundOn = soundOn;
  saveProgress(progress);
  syncSoundButtons();
  if (soundOn) playFx('hmp');
  showToast(soundOn ? 'Bibble sound effects on' : 'Sound effects muted');
}
document.getElementById('soundToggleBtn')?.addEventListener('click', toggleSound);
document.getElementById('chatSoundBtn')?.addEventListener('click', toggleSound);

// =========================================================================
// 3. NAVIGATION, 5-TAB ROUTING, XP/LEVELS & LEGACY REDIRECTS (Parts C, E, F)
// =========================================================================
const ALL_SCREENS = [
  'home',
  'quest',
  'library',
  'subject-detail',
  'reviewer',
  'sim',
  'practice',
  'lab',
  'lab-bench',
  'calc-detail',
  'ojt',
  'profile',
];

const SUB_SCREENS_WITH_STICKY = new Set([
  'quest',
  'reviewer',
  'calc-detail',
]);

let currentLibrarySeg = 'subjects';
let currentPracticeSeg = 'quiz';
let currentLabSeg = 'experiments';
let practiceModesCtrl = null;
let globalSearchCtrl = null;
let virtualLabCtrl = null;
let ojtHubCtrl = null;
let engToolsCtrl = null;

function awardXp(amount, reason = '') {
  const pts = Math.max(0, Math.round(Number(amount) || 0));
  if (!pts) return;
  const before = computeLevelInfo(progress.xp || 0);
  progress.xp = (progress.xp || 0) + pts;

  // Daily streak XP (+10 once per local day) — applied before level-up check!
  const today = localDateKey(0);
  if (!Array.isArray(progress.streakXpDays)) progress.streakXpDays = [];
  if (!progress.streakXpDays.includes(today)) {
    progress.streakXpDays = [...progress.streakXpDays.slice(-60), today];
    progress.xp += XP_REWARDS.streakDay;
  }

  const after = computeLevelInfo(progress.xp);
  const newAcc = after.unlocked.find((a) => !before.unlocked.some((b) => b.id === a.id)) || null;
  progress.unlockedAccessories = after.unlocked.map((a) => a.id);

  saveProgress(progress);
  syncLevelAndBadgesUi();

  if (after.level > before.level) {
    showLevelUpPopup(after.level, newAcc, { playFx });
  } else if (reason && pts >= 20) {
    showToast(`+${pts} XP · ${reason}`);
  }
}

function syncLevelAndBadgesUi() {
  const info = computeLevelInfo(progress.xp || 0);
  const pillText = document.getElementById('sidebarLevelText');
  if (pillText) pillText.textContent = `Level ${info.level} · ${info.xp} XP`;
  const accLayer = document.getElementById('sidebarBibbleAcc');
  if (accLayer) accLayer.innerHTML = renderAccessoryOverlaySvg(info.level);
  const miniLvl = document.getElementById('homeLevelMini');
  if (miniLvl) miniLvl.textContent = `Lv ${info.level} · ${info.xp} XP`;
  const mobLvl = document.getElementById('mobileLevelText');
  if (mobLvl) {
    const firstName = getUserFirstName(currentUser);
    mobLvl.textContent = firstName ? `Lv ${info.level} · ${firstName}` : `Lv ${info.level}`;
  }
  syncSettingsProfileUi();

  // Update due flashcard counts across Practice tab, segmented tab, and Home
  const allCards = collectUnifiedFlashcards({
    curriculum: CURRICULUM,
    termKey: currentTerm,
    reviewers: savedReviewers,
    aiFlashcards: progress.aiFlashcards || [],
  });
  const dueCount = countDueCards(progress, allCards);

  const navDue = document.getElementById('navPracticeDueBadge');
  if (navDue) {
    navDue.textContent = String(dueCount);
    navDue.classList.toggle('hidden', dueCount <= 0);
  }
  const pracDue = document.getElementById('pracDuePill');
  if (pracDue) {
    pracDue.textContent = String(dueCount);
    pracDue.classList.toggle('hidden', dueCount <= 0);
  }
  const pracMissed = document.getElementById('pracMissedPill');
  if (pracMissed) {
    pracMissed.textContent = String(missedQuizItems.length);
    pracMissed.classList.toggle('hidden', missedQuizItems.length <= 0);
  }
}

function setLibrarySegment(seg = 'subjects') {
  currentLibrarySeg = ['subjects', 'notes', 'resources'].includes(seg) ? seg : 'subjects';
  document.querySelectorAll('#screen-library .seg-btn[data-libseg]').forEach((b) => {
    const active = b.dataset.libseg === currentLibrarySeg;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.getElementById('lib-seg-subjects')?.classList.toggle('hidden', currentLibrarySeg !== 'subjects');
  document.getElementById('lib-seg-notes')?.classList.toggle('hidden', currentLibrarySeg !== 'notes');
  document.getElementById('lib-seg-resources')?.classList.toggle('hidden', currentLibrarySeg !== 'resources');
  if (currentLibrarySeg === 'subjects') renderSubjectsScreen();
  else if (currentLibrarySeg === 'notes') renderSavedLibrary();
  else if (currentLibrarySeg === 'resources') renderResourcesScreen();
}

document.querySelectorAll('#screen-library .seg-btn[data-libseg]').forEach((b) => {
  b.addEventListener('click', () => {
    playFx('tap');
    setLibrarySegment(b.dataset.libseg);
  });
});

function setPracticeSegment(seg = 'quiz', subjectFilter = null) {
  currentPracticeSeg = ['quiz', 'flashcards', 'missed', 'mock'].includes(seg) ? seg : 'quiz';
  document.querySelectorAll('#screen-practice .seg-btn[data-pracseg]').forEach((b) => {
    const active = b.dataset.pracseg === currentPracticeSeg;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.getElementById('prac-seg-quiz')?.classList.toggle('hidden', currentPracticeSeg !== 'quiz');
  document.getElementById('prac-seg-flashcards')?.classList.toggle('hidden', currentPracticeSeg !== 'flashcards');
  document.getElementById('prac-seg-missed')?.classList.toggle('hidden', currentPracticeSeg !== 'missed');
  document.getElementById('prac-seg-mock')?.classList.toggle('hidden', currentPracticeSeg !== 'mock');

  if (currentPracticeSeg === 'quiz') {
    renderPracticeScreen();
  } else if (currentPracticeSeg === 'flashcards') {
    if (subjectFilter) practiceModesCtrl?.setSubjectFilter(subjectFilter);
    else practiceModesCtrl?.buildSrsQueue();
    practiceModesCtrl?.renderSmartFlashcards();
  } else if (currentPracticeSeg === 'missed') {
    practiceModesCtrl?.renderMissedDrill();
  } else if (currentPracticeSeg === 'mock') {
    if (subjectFilter) practiceModesCtrl?.startMockForSubject(subjectFilter);
    else practiceModesCtrl?.renderMockExam();
  }
}

document.querySelectorAll('#screen-practice .seg-btn[data-pracseg]').forEach((b) => {
  b.addEventListener('click', () => {
    playFx('tap');
    setPracticeSegment(b.dataset.pracseg);
  });
});

function recordLastVisited(screen, label, sub, navTarget) {
  if (!progress.lastVisited) progress.lastVisited = {};
  progress.lastVisited.screen = screen;
  progress.lastVisited.label = label;
  progress.lastVisited.sub = sub;
  progress.lastVisited.navTarget = navTarget || screen;
  saveProgress(progress, { skipCloud: true });
}

let currentHomeSeg = 'today';

function setHomeSegment(seg = 'today') {
  currentHomeSeg = seg === 'progress' ? 'progress' : 'today';
  document.querySelectorAll('#screen-home .home-seg-control .seg-btn').forEach((b) => {
    const active = b.dataset.homeseg === currentHomeSeg;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.getElementById('home-seg-today')?.classList.toggle('hidden', currentHomeSeg !== 'today');
  document.getElementById('home-seg-progress')?.classList.toggle('hidden', currentHomeSeg !== 'progress');
  if (currentHomeSeg === 'progress') {
    renderProgressScreen();
  }
}

document.querySelectorAll('#screen-home .home-seg-control .seg-btn').forEach((b) => {
  b.addEventListener('click', () => {
    playFx('tap');
    setHomeSegment(b.dataset.homeseg || 'today');
  });
});

let lastStudyMode = 'library';

function ownerTabFor(screen) {
  if (['library', 'subject-detail', 'reviewer', 'practice'].includes(screen)) return 'study';
  if (['lab', 'lab-bench', 'calc-detail', 'sim'].includes(screen)) return 'lab';
  if (screen === 'profile') return 'profile';
  return 'home';
}

document.querySelectorAll('[data-studymode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.studymode === 'practice' ? 'practice' : 'library';
    lastStudyMode = mode;
    playFx('tap');
    navigateTo(mode);
  });
});

function navigateTo(screen, { hash = null, pushHash = true } = {}) {
  // Unified 5-module routing (Home · Study [Library+Practice] · Bibble AI · Lab · Profile)
  if (screen === 'study') {
    screen = lastStudyMode === 'practice' ? 'practice' : 'library';
    hash = `#${screen}`;
  } else if (screen === 'subjects') {
    screen = 'library';
    setLibrarySegment('subjects');
    hash = '#library';
  } else if (screen === 'upload' || screen === 'library-notes') {
    screen = 'library';
    setLibrarySegment('notes');
    hash = '#library';
  } else if (screen === 'resources' || screen === 'library-resources') {
    screen = 'library';
    setLibrarySegment('resources');
    hash = '#library';
  } else if (screen === 'tools' || screen === 'lab-calcs') {
    screen = 'lab';
    setToolsSegment('calcs');
    hash = '#lab';
  } else if (screen === 'formulas' || screen === 'lab-formulas') {
    screen = 'lab';
    setToolsSegment('formulas');
    hash = '#lab';
  } else if (screen === 'progress' || screen === 'dashboard') {
    screen = 'home';
    currentHomeSeg = 'progress';
    hash = '#progress';
  } else if (screen === 'settings') {
    screen = 'profile';
    hash = '#profile';
  } else if (screen === 'home' && currentScreen !== 'home') {
    currentHomeSeg = 'today';
  }

  if (screen === 'library' || screen === 'practice') {
    lastStudyMode = screen;
    document.querySelectorAll('[data-studymode]').forEach((b) => {
      const active = b.dataset.studymode === screen;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
  }

  if (!ALL_SCREENS.includes(screen)) screen = 'home';

  // Strictly block OJT Hub route when student is in Years 1–3
  if (screen === 'ojt' && !getTermFeatureAccess(currentTerm).showOjt) {
    screen = 'home';
    hash = '#home';
  }

  // Clean up Three.js scene, OJT live clock, or active mock exam timer when leaving their screens
  if (currentScreen === 'lab-bench' && screen !== 'lab-bench') {
    virtualLabCtrl?.cleanup3d();
  }
  if (currentScreen === 'ojt' && screen !== 'ojt') {
    ojtHubCtrl?.cleanup();
  }
  if (currentScreen === 'practice' && screen !== 'practice') {
    practiceModesCtrl?.stopActiveExam();
  }

  currentScreen = screen;

  ALL_SCREENS.forEach((s) => {
    document.getElementById(`screen-${s}`)?.classList.toggle('hidden', s !== screen);
  });

  const owner = ownerTabFor(screen);
  document.querySelectorAll('#primaryNav .tab-btn[data-tab]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.tab === owner);
  });

  document.body.classList.toggle('is-subscreen', SUB_SCREENS_WITH_STICKY.has(screen));
  document.body.classList.toggle('is-practice', screen === 'practice' && currentPracticeSeg === 'quiz');

  if (pushHash) {
    const nextHash = hash || `#${screen}`;
    if (window.location.hash !== nextHash) {
      history.pushState(null, '', nextHash);
    }
  }

  window.scrollTo({ top: 0, behavior: 'auto' });

  if (screen === 'home') {
    renderHome();
    setHomeSegment(currentHomeSeg);
  } else if (screen === 'library') setLibrarySegment(currentLibrarySeg);
  else if (screen === 'practice') setPracticeSegment(currentPracticeSeg);
  else if (screen === 'lab') {
    setToolsSegment(currentLabSeg);
    renderToolsScreen();
  } else if (screen === 'profile') {
    syncSettingsProfileUi();
    syncSoundButtons();
  } else if (screen === 'ojt') ojtHubCtrl?.render();

  syncLevelAndBadgesUi();
}

function applyHashRoute() {
  const raw = (window.location.hash || '#home').slice(1);
  if (!raw || raw === 'home') return navigateTo('home', { pushHash: false });
  const redirectLegacy = (target, canonicalHash) => {
    try { history.replaceState(null, '', canonicalHash); } catch {}
    return navigateTo(target, { pushHash: false });
  };
  if (raw === 'subjects') return redirectLegacy('library', '#library');
  if (raw === 'tools') return redirectLegacy('lab', '#lab');
  if (raw === 'progress') return redirectLegacy('dashboard', '#dashboard');
  if (raw === 'formulas') return redirectLegacy('formulas', '#lab');
  if (raw === 'upload') return redirectLegacy('upload', '#library');
  if (raw === 'resources') return redirectLegacy('resources', '#library');
  if (raw.startsWith('subject/')) {
    let code = '';
    try { code = decodeURIComponent(raw.slice(8)); } catch { return navigateTo('library', { pushHash: false }); }
    const found = getSubjectByCode(code);
    if (found) {
      if (found.termKey !== currentTerm) applyTerm(found.termKey, false);
      openSubjectDetail(found.subject, false);
      return;
    }
  }
  if (raw.startsWith('calc/')) {
    let id = '';
    try { id = decodeURIComponent(raw.slice(5)); } catch { return navigateTo('lab', { pushHash: false }); }
    if (CALCULATOR_CATALOG.some((c) => c.id === id)) {
      openCalculator(id, false);
      return;
    }
  }
  if (raw === 'quest') {
    openDailyQuest(false);
    return;
  }
  // Avoid blank sub-screens on direct page refresh when transient state is absent
  if (raw === 'reviewer' && !activeGeneratedReviewer) return navigateTo('library', { pushHash: false });
  if (raw === 'sim') return navigateTo('library', { pushHash: false });
  if (raw === 'lab-bench') return navigateTo('lab', { pushHash: false });
  if (ALL_SCREENS.includes(raw)) {
    navigateTo(raw, { pushHash: false });
  } else {
    navigateTo('home', { pushHash: false });
  }
}

window.addEventListener('hashchange', applyHashRoute);

document.querySelectorAll('#primaryNav .tab-btn[data-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    playFx('tap');
    const t = btn.dataset.tab;
    if (t) navigateTo(t);
  });
});

document.getElementById('dockBibbleBtn')?.addEventListener('click', (e) => {
  hopElement(e.currentTarget);
  if (talkSheet.classList.contains('is-open')) {
    playFx('tap');
    closeTalkSheet();
  } else {
    openTalkSheet();
  }
});

document.getElementById('brandBtn').addEventListener('click', () => {
  playFx('tap');
  navigateTo('home');
});

document.addEventListener('click', (e) => {
  const navTarget = e.target.closest('[data-nav]');
  if (navTarget) {
    playFx('tap');
    navigateTo(navTarget.dataset.nav);
    return;
  }
  const backTarget = e.target.closest('[data-back]');
  if (backTarget) {
    playFx('tap');
    navigateTo(backTarget.dataset.back);
    return;
  }
  const calcTarget = e.target.closest('[data-open-calc]');
  if (calcTarget) {
    playFx('tap');
    openCalculator(calcTarget.dataset.openCalc);
  }
});

// =========================================================================
// 4. AUTH & SCOPED FIRESTORE SYNC
// =========================================================================
const authBtn = document.getElementById('authBtn');
const userChip = document.getElementById('userChip');
const userPhoto = document.getElementById('userPhoto');
const userName = document.getElementById('userName');
const authAlert = document.getElementById('authAlert');
const authAlertInner = document.getElementById('authAlertInner');

function showAuthBanner(message, showOpenBrowser = false) {
  authAlert.classList.remove('hidden');
  authAlertInner.innerHTML = '';
  const span = document.createElement('span');
  span.textContent = message;
  authAlertInner.appendChild(span);

  if (showOpenBrowser) {
    const a = document.createElement('a');
    a.href = getStandaloneUrl().toString();
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = ' Open in browser to sign in';
    a.style.cssText = 'color:#D6337D;margin-left:6px;text-decoration:underline;';
    authAlertInner.appendChild(a);
  }
}

function clearAuthBanner() {
  authAlert.classList.add('hidden');
  authAlertInner.textContent = '';
}

authBtn.addEventListener('click', async () => {
  clearAuthBanner();
  try {
    await signInWithGooglePopup();
    playFx('celebrate');
    showToast('Signed in! Study progress synced.');
  } catch (err) {
    const code = err?.authCode || err?.code || '';
    if (code.includes('popup-closed')) showAuthBanner('Sign-in was closed before finishing. Try again anytime.');
    else if (code.includes('popup-blocked') || code.includes('unauthorized-domain')) {
      showAuthBanner('Browser blocked sign-in popup.', true);
    } else {
      showAuthBanner('Could not complete Google Sign-In. Please try again.', true);
    }
  }
});

document.getElementById('signOutBtn').addEventListener('click', async () => {
  await signOutUser();
  playFx('tap');
  showToast('Signed out. Local study tools remain ready.');
});

let unsubProgressDoc = null;
let cloudSyncTimer = null;

registerProgressSyncHook((state) => {
  if (!currentUser) return;
  clearTimeout(cloudSyncTimer);
  cloudSyncTimer = setTimeout(async () => {
    if (!currentUser) return;
    const ok = await saveUserProgressDoc(currentUser.uid, state);
    if (ok) {
      progress.lastSyncedAt = Date.now();
      saveProgress(progress, { skipCloud: true });
      if (currentScreen === 'dashboard') renderProgressScreen();
    }
  }, 1200);
});

let ojtSyncTimer = null;
registerOjtSyncHook((state) => {
  if (!currentUser) return;
  clearTimeout(ojtSyncTimer);
  ojtSyncTimer = setTimeout(async () => {
    if (!currentUser) return;
    await saveOjtDoc(currentUser.uid, state);
  }, 1200);
});

subscribeAuth((user) => {
  currentUser = user;
  if (unsubResources) { unsubResources(); unsubResources = null; }
  if (unsubReviewers) { unsubReviewers(); unsubReviewers = null; }
  if (unsubAttempts) { unsubAttempts(); unsubAttempts = null; }
  if (unsubChats) { unsubChats(); unsubChats = null; }
  if (unsubProgressDoc) { unsubProgressDoc(); unsubProgressDoc = null; }
  if (unsubOjt) { unsubOjt(); unsubOjt = null; }

  if (user) {
    clearAuthBanner();
    authBtn.classList.add('hidden');
    userChip.classList.remove('hidden');
    userName.textContent = user.displayName || user.email?.split('@')[0] || 'Student';
    userPhoto.src = user.photoURL || SPRITES.welcome;
    const topProfImg = document.getElementById('topProfileImg');
    const topProfIco = document.getElementById('topProfileIco');
    const dockProfImg = document.getElementById('dockProfileImg');
    const dockProfIco = document.getElementById('dockProfileIco');
    [
      [topProfImg, topProfIco],
      [dockProfImg, dockProfIco],
    ].forEach(([imgEl, icoEl]) => {
      if (!imgEl || !icoEl) return;
      if (user.photoURL) {
        imgEl.src = user.photoURL;
        imgEl.classList.remove('hidden');
        icoEl.classList.add('hidden');
      } else {
        imgEl.classList.add('hidden');
        icoEl.classList.remove('hidden');
      }
    });
    const hintEl = document.getElementById('uploadSaveHint');
    if (hintEl) hintEl.textContent = 'Signed in · Reviewers sync to your account.';
    const subEl = document.getElementById('progressSub');
    if (subEl) subEl.textContent = `Synced to ${user.email || 'your Google account'}`;
    syncLevelAndBadgesUi();
    renderHome();
    if (currentScreen === 'dashboard') renderProgressScreen();

    let initialCloudHydrated = false;
    unsubProgressDoc = subscribeUserProgressDoc(
      user.uid,
      (cloudData, exists) => {
        if (exists && cloudData) {
          const merged = mergeCloudProgress(progress, cloudData);
          Object.assign(progress, merged);
          syncMasteredSetFromProgress();
          missedQuizItems = Array.isArray(progress.missedQuizItems) ? [...progress.missedQuizItems] : [];
          syncAllStudyPlans(progress, CURRICULUM);
          saveProgress(progress, { skipCloud: true });
          syncLevelAndBadgesUi();
          if (currentScreen === 'home') renderHome();
          if (currentScreen === 'dashboard') renderProgressScreen();
        }
        if (!initialCloudHydrated) {
          initialCloudHydrated = true;
          saveUserProgressDoc(user.uid, progress).then((ok) => {
            if (ok) {
              progress.lastSyncedAt = Date.now();
              saveProgress(progress, { skipCloud: true });
              if (currentScreen === 'dashboard') renderProgressScreen();
            }
          });
        }
      },
      () => {}
    );

    let initialOjtHydrated = false;
    unsubOjt = subscribeOjtDoc(
      user.uid,
      (cloudOjt, exists) => {
        if (exists && cloudOjt) {
          const merged = mergeCloudOjt(ojtState, cloudOjt);
          Object.assign(ojtState, merged);
          saveOjtState(ojtState, { skipCloud: true });
          if (currentScreen === 'ojt') ojtHubCtrl?.render();
        }
        if (!initialOjtHydrated) {
          initialOjtHydrated = true;
          saveOjtDoc(user.uid, ojtState).catch(() => {});
        }
      },
      () => {}
    );

    unsubResources = subscribeUserCollection('resources', user.uid, () => {}, () => {});
    unsubReviewers = subscribeUserCollection(
      'reviewers',
      user.uid,
      (docs) => {
        savedReviewers = docs;
        renderSavedLibrary();
        globalSearchCtrl?.invalidateIndex();
        syncLevelAndBadgesUi();
        if (currentScreen === 'home') renderStudyFeed();
        if (currentScreen === 'practice') setPracticeSegment(currentPracticeSeg);
      },
      () => {}
    );
    unsubAttempts = subscribeUserCollection(
      'quizAttempts',
      user.uid,
      (docs) => {
        savedAttempts = docs;
        if (currentScreen === 'dashboard') renderProgressScreen();
      },
      () => {}
    );
    unsubChats = subscribeUserCollection(
      'chatSessions',
      user.uid,
      (docs) => {
        cloudChatSessions = docs;
        renderChatHistoryViews();
      },
      () => {}
    );
  } else {
    savedReviewers = [];
    savedAttempts = [];
    cloudChatSessions = [];
    authBtn.classList.remove('hidden');
    userChip.classList.add('hidden');
    const topProfImg = document.getElementById('topProfileImg');
    const topProfIco = document.getElementById('topProfileIco');
    if (topProfImg) topProfImg.classList.add('hidden');
    if (topProfIco) topProfIco.classList.remove('hidden');
    const dockProfImg = document.getElementById('dockProfileImg');
    const dockProfIco = document.getElementById('dockProfileIco');
    if (dockProfImg) dockProfImg.classList.add('hidden');
    if (dockProfIco) dockProfIco.classList.remove('hidden');
    const hintEl = document.getElementById('uploadSaveHint');
    if (hintEl) hintEl.textContent = 'Sign in with Google on save to sync reviewers across devices.';
    const subEl = document.getElementById('progressSub');
    if (subEl) subEl.textContent = 'Saved on this device · Sign in to sync across devices';
    syncLevelAndBadgesUi();
    renderHome();
    renderSavedLibrary();
    renderChatHistoryViews();
    if (currentScreen === 'dashboard') renderProgressScreen();
  }
});

// =========================================================================
// 5. SINGLE GROUPED YEAR & TERM SELECTOR + STRICT ADAPTIVE VISIBILITY
// =========================================================================
const termSelect = document.getElementById('termSelect');

function syncYearTermDropdowns(termKey) {
  const safeKey = CURRICULUM[termKey] ? termKey : 'second';
  if (termSelect) termSelect.value = safeKey;
  const obSel = document.getElementById('onboardTermSelect');
  if (obSel) obSel.value = safeKey;
  const setSel = document.getElementById('settingsTermSelect');
  if (setSel) setSel.value = safeKey;
  const setLbl = document.getElementById('settingsTermValueLabel');
  if (setLbl) setLbl.textContent = CURRICULUM[safeKey]?.name || safeKey;
}

function applyAdaptiveTermUi(termKey) {
  const acc = getTermFeatureAccess(termKey);
  const visibleCalcsCount = CALCULATOR_CATALOG.filter((c) => isCalcVisibleForTerm(c.id, termKey)).length;
  const engCount = engToolsCtrl ? engToolsCtrl.getAvailableTools(termKey).length : (acc.tools.steamPipeTables ? 1 : 0);

  // Strictly hide ALL OJT Hub entry points in Years 1–3; show in 4th Year (y4t1 prep + y4t2 active)
  document.getElementById('sidebarOjtBtn')?.classList.toggle('hidden', !acc.showOjt);
  document.getElementById('mobileOjtPill')?.classList.toggle('hidden', !acc.showOjt);
  document.getElementById('homeOjtCtaBtn')?.classList.toggle('hidden', !acc.showOjt);
  document.getElementById('homeMilestoneOjtBtn')?.classList.toggle('hidden', !acc.showOjt);
  document.getElementById('dashOjtCard')?.classList.toggle('hidden', !acc.showOjt);

  // Strictly hide non-applicable Lab tabs for selected Year & Term
  document.getElementById('labTabExperiments')?.classList.toggle('hidden', !acc.showVirtualLabs);
  document.getElementById('labTabEngTools')?.classList.toggle('hidden', engCount <= 0);
  document.getElementById('labTabPeriodic')?.classList.toggle('hidden', !acc.showPeriodic);
  const calcsTabBtn = document.getElementById('labTabCalcs');
  if (calcsTabBtn) calcsTabBtn.textContent = `Calcs (${visibleCalcsCount})`;

  // Reset dictionary/formula filters if the previously selected category is hidden in this term
  if (!isDictCategoryVisibleForTerm(dictCatFilter, termKey)) {
    dictCatFilter = 'all';
  }
  formulaTermFilter = 'current';
}

syncYearTermDropdowns(currentTerm);
applyAdaptiveTermUi(currentTerm);

function applyTerm(termKey, notify = true) {
  if (!CURRICULUM[termKey]) return;
  practiceModesCtrl?.stopActiveExam();
  currentTerm = termKey;
  progress.term = termKey;
  saveProgress(progress);
  syncYearTermDropdowns(termKey);
  applyAdaptiveTermUi(termKey);
  resSubjFilter = 'all';
  activeDeckKey = 'all';

  populateUploadSubjects();
  populateExamSubjects();
  renderQuickChips();
  globalSearchCtrl?.invalidateIndex();
  globalSearchCtrl?.syncTermFromPicker(termKey);
  syncLevelAndBadgesUi();

  const acc = getTermFeatureAccess(termKey);
  if (currentScreen === 'ojt' && !acc.showOjt) {
    navigateTo('home');
    return;
  }

  if (CURRICULUM[termKey].isOjtTerm && notify) {
    playFx('celebrate');
    showToast(`OJT Term ready! Opening your 720-Hour OJT Hub.`);
    navigateTo('ojt');
    return;
  }

  if (currentScreen === 'home') renderHome();
  else if (currentScreen === 'library') setLibrarySegment(currentLibrarySeg);
  else if (currentScreen === 'practice') setPracticeSegment(currentPracticeSeg);
  else if (currentScreen === 'lab') {
    setToolsSegment(currentLabSeg);
    renderToolsScreen();
  } else if (currentScreen === 'dashboard') renderProgressScreen();
  else if (currentScreen === 'ojt') ojtHubCtrl?.render();

  if (notify) {
    const comp = CURRICULUM[termKey].companion;
    playFx('hmp');
    showToast(`${CURRICULUM[termKey].name} · ${comp?.persona || 'Fresh companion ready!'}`);
  }
}

termSelect?.addEventListener('change', (e) => applyTerm(e.target.value, true));

// =========================================================================
// 6. HOME SCREEN, DAILY QUEST, EXAM COUNTDOWN & STUDY FEED
// =========================================================================
function getTodayQuest() {
  const list = DAILY_QUESTS[currentTerm] || DAILY_QUESTS.second;
  const now = new Date();
  const localDayIndex = Math.floor(new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 86400000);
  return list[((localDayIndex % list.length) + list.length) % list.length];
}

function renderQuestRing(pct) {
  const r = 18;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  const done = pct >= 100;
  return `
    <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="${r}" fill="none" stroke="var(--bibble-aqua-mist)" stroke-width="4.5" />
      <circle cx="22" cy="22" r="${r}" fill="none" stroke="${done ? 'var(--meadow-deep)' : 'var(--bibble-aqua)'}" stroke-width="4.5"
        stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
        stroke-linecap="round" transform="rotate(-90 22 22)" />
      <text x="22" y="26" text-anchor="middle" font-size="11" font-weight="800" fill="${done ? 'var(--meadow-deep)' : 'var(--ink)'}">${pct}%</text>
      ${done ? '<path d="M36 4L37.2 7.2L40.4 8.4L37.2 9.6L36 12.8L34.8 9.6L31.6 8.4L34.8 7.2Z" fill="var(--fairy-glow)" />' : ''}
    </svg>
  `;
}

// Exam & Lab Deadline Countdown (strictly scoped to current Year & Term)
function populateExamSubjects() {
  const sel = document.getElementById('examSubjSelect');
  if (!sel) return;
  const termData = CURRICULUM[currentTerm] || CURRICULUM.second;
  sel.innerHTML = '';
  (termData.subjects || []).forEach((s, idx) => {
    const opt = document.createElement('option');
    opt.value = s.code;
    opt.textContent = `${s.code} · ${s.short}`;
    if (idx === 0) opt.selected = true;
    sel.appendChild(opt);
  });
  const gen = document.createElement('option');
  gen.value = 'General';
  gen.textContent = 'General / Other';
  sel.appendChild(gen);
  syncApplePickerTriggerLabel('examSubjSelect', 'examSubjPickerLabel');
}

function formatCountdown(dateStr) {
  if (!dateStr) return { label: '—', cls: '' };
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target - todayMid) / 86400000);
  if (diffDays < 0) return { label: `${Math.abs(diffDays)}d ago`, cls: 'is-past', diffDays };
  if (diffDays === 0) return { label: 'Today!', cls: 'is-today', diffDays };
  if (diffDays === 1) return { label: 'Tomorrow!', cls: 'is-soon', diffDays };
  if (diffDays <= 4) return { label: `${diffDays} days left`, cls: 'is-soon', diffDays };
  return { label: `${diffDays} days left`, cls: '', diffDays };
}

function renderExamListInto(wrap, items, emptyText) {
  if (!wrap) return;
  wrap.innerHTML = '';
  if (!items.length) {
    wrap.innerHTML = `<div class="caption">${emptyText}</div>`;
    return;
  }
  items.forEach((ex) => {
    const cd = formatCountdown(ex.date);
    const row = document.createElement('div');
    row.className = 'exam-row';
    const niceDate = ex.date
      ? new Date(`${ex.date}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : '';
    row.innerHTML = `
      <div class="min-w-0 flex-1">
        <div class="history-title">${escapeHtmlStr(ex.title)}</div>
        <div class="caption">${escapeHtmlStr(ex.subj)} · ${escapeHtmlStr(ex.type || 'Exam')}${niceDate ? ` · ${niceDate}` : ''}</div>
      </div>
      <span class="countdown-pill ${cd.cls}">${cd.label}</span>
    `;
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'row-icon-del';
    delBtn.setAttribute('aria-label', 'Delete deadline');
    delBtn.innerHTML = iconSvg('trash', 15);
    delBtn.addEventListener('click', () => {
      progress.exams = (progress.exams || []).filter((x) => x.id !== ex.id);
      saveProgress(progress);
      playFx('tap');
      renderExamsViews();
      showToast('Deadline removed');
    });
    row.appendChild(delBtn);
    wrap.appendChild(row);
  });
}

function renderExamsViews() {
  syncAllStudyPlans(progress, CURRICULUM);
  if (currentScreen === 'dashboard') renderProgressScreen();
  if (currentScreen === 'home') renderHome();
}

const examModal = document.getElementById('examModal');
function setExamFormError(msg = '') {
  const el = document.getElementById('examFormError');
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('hidden', !msg);
}
function openExamModal() {
  populateExamSubjects();
  const today = localDateKey();
  const def = new Date();
  def.setDate(def.getDate() + 7);
  const iso = `${def.getFullYear()}-${String(def.getMonth() + 1).padStart(2, '0')}-${String(def.getDate()).padStart(2, '0')}`;
  document.getElementById('examTitleInput').value = '';
  const dateInp = document.getElementById('examDateInput');
  dateInp.min = today;
  dateInp.value = iso;
  setExamFormError('');
  examModal.classList.remove('hidden');
  playFx('tap');
  setTimeout(() => document.getElementById('examTitleInput')?.focus(), 80);
}
document.getElementById('closeExamModal')?.addEventListener('click', () => examModal.classList.add('hidden'));
examModal?.addEventListener('click', (e) => {
  if (e.target === examModal) examModal.classList.add('hidden');
});
document.getElementById('examForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('examTitleInput').value.trim();
  const subj = document.getElementById('examSubjSelect').value;
  const type = document.getElementById('examTypeSelect').value;
  const date = document.getElementById('examDateInput').value;
  const today = localDateKey();
  if (title.length < 3) {
    setExamFormError('Enter an exam or lab title (at least 3 characters).');
    document.getElementById('examTitleInput')?.focus();
    return;
  }
  if (!date || date < today) {
    setExamFormError('Please select today or an upcoming future date.');
    document.getElementById('examDateInput')?.focus();
    return;
  }
  if ((progress.exams || []).some((x) => String(x.title || '').trim().toLowerCase() === title.toLowerCase() && x.date === date)) {
    setExamFormError('That exact exam countdown is already saved.');
    return;
  }
  setExamFormError('');
  progress.exams = [
    { id: `ex_${Date.now()}`, title: title.slice(0, 80), subj, type, date },
    ...(progress.exams || []),
  ].slice(0, 30);
  syncAllStudyPlans(progress, CURRICULUM);
  saveProgress(progress);
  examModal.classList.add('hidden');
  playFx('berry');
  renderExamsViews();
  showToast('Exam saved & day-by-day study plan built!');
});

function getUserFirstName(user) {
  const custom = (progress.displayName || '').trim();
  if (custom) return custom.split(/\s+/)[0];
  if (!user) return '';
  const raw = (user.displayName || '').trim();
  if (raw) return raw.split(/\s+/)[0];
  const emailName = (user.email || '').split('@')[0] || '';
  if (!emailName) return '';
  const clean = emailName.replace(/[._-]+/g, ' ').trim().split(/\s+/)[0] || '';
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : '';
}

function saveDisplayName(rawName) {
  const clean = String(rawName || '').trim().slice(0, 32);
  progress.displayName = clean;
  saveProgress(progress);
  syncLevelAndBadgesUi();
  if (currentScreen === 'home') renderHome();
}

document.getElementById('homeTermLink')?.addEventListener('click', () => {
  openSettingsModal();
});

function getTimeSalutation(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 18) return 'Good afternoon';
  if (hour >= 18 && hour < 22) return 'Good evening';
  return 'Late-night study';
}

function renderHome() {
  const data = CURRICULUM[currentTerm] || CURRICULUM.second;
  syncAllStudyPlans(progress, CURRICULUM);

  const subEl = document.getElementById('homeSubtitle');
  if (subEl) subEl.textContent = `${data.name} · ${data.subjects.length} subjects`;

  // Next exam as one line linking to Progress
  const upcomingExams = [...(progress.exams || [])]
    .map((ex) => ({ ex, days: daysUntilLocal(ex.date) }))
    .filter((x) => x.days != null && x.days >= 0)
    .sort((a, b) => a.days - b.days);

  const nextExamLink = document.getElementById('homeNextExamLink');
  if (nextExamLink) {
    if (upcomingExams.length) {
      const next = upcomingExams[0];
      const when = next.days === 0 ? 'today' : next.days === 1 ? 'tomorrow' : `in ${next.days}d`;
      nextExamLink.textContent = `Next: ${next.ex.title} ${when}`;
      nextExamLink.classList.remove('hidden');
    } else {
      nextExamLink.classList.add('hidden');
    }
  }

  // In-app reminder banners 7, 3, 1, 0 days before an exam
  const remWrap = document.getElementById('homeExamReminders');
  if (remWrap) {
    const banners = getExamReminderBanners(progress);
    remWrap.classList.toggle('hidden', !banners.length);
    remWrap.innerHTML = banners
      .map(
        (b) => `
      <button type="button" class="exam-reminder-banner" data-nav="dashboard">
        <span class="icon-tile tint-rose">${iconSvg('bell', 16)}</span>
        <span class="min-w-0 flex-1"><strong>Exam reminder:</strong> ${escapeHtmlStr(b.message)}</span>
        <span class="chip-soft">View plan</span>
      </button>`
      )
      .join('');
  }

  // Daily quest row in Today's focus
  const quest = getTodayQuest();
  const today = getTodayKey();
  const doneToday = Boolean(progress.completedQuests?.[today]);
  const stepSaved = doneToday ? 4 : progress.questProgress?.[today] || 0;
  const pct = doneToday ? 100 : Math.round((stepSaved / 4) * 100);

  const qTitle = document.getElementById('homeQuestTitle');
  const qMeta = document.getElementById('homeQuestMeta');
  const qRing = document.getElementById('homeQuestRing');
  if (qTitle) qTitle.textContent = `Daily quest · ${quest.topic}`;
  if (qMeta) {
    qMeta.textContent = doneToday
      ? `${quest.subj} · Completed today`
      : stepSaved > 0
        ? `${quest.subj} · Step ${stepSaved} of 4`
        : `${quest.subj} · 5-min guided review`;
  }
  if (qRing) qRing.innerHTML = renderQuestRing(pct);

  // Flashcards due row
  const allCards = collectUnifiedFlashcards({
    curriculum: CURRICULUM,
    termKey: currentTerm,
    reviewers: savedReviewers,
    aiFlashcards: progress.aiFlashcards || [],
  });
  const dueCount = countDueCards(progress, allCards);
  const dueMeta = document.getElementById('homeDueCardsMeta');
  const duePill = document.getElementById('homeDueCardsPill');
  if (dueMeta) dueMeta.textContent = dueCount > 0 ? `${dueCount} card${dueCount === 1 ? '' : 's'} due today` : 'All caught up';
  if (duePill) duePill.textContent = dueCount > 0 ? `${dueCount} due` : 'Study';

  // Calm Apple Editorial Companion Card (zero AI-slop hype copy)
  const comp = data.companion || {
    sprite: 'welcome',
    persona: 'Bibble AI Tutor',
    headline: 'Ask Bibble',
    tagline: 'Step-by-step ChemE tutoring & PDF ↔ Word tools.',
    milestone: `${data.name}`,
  };
  const compSprite = SPRITES[comp.sprite] || SPRITES.welcome;
  const heroKickerEl = document.getElementById('homeHeroKicker');
  const heroTitleEl = document.getElementById('homeHeroTitle');
  const heroSubEl = document.getElementById('homeHeroSub');
  const homeBibbleImg = document.getElementById('homeBibbleImg');
  const sidebarBibbleImg = document.getElementById('sidebarBibbleImg');
  const homeYearBadge = document.getElementById('homeYearBadge');
  const homeMilestoneText = document.getElementById('homeMilestoneText');
  const homeOjtCtaBtn = document.getElementById('homeOjtCtaBtn');

  if (heroKickerEl) heroKickerEl.textContent = comp.persona || 'Bibble AI Tutor';
  if (heroTitleEl) heroTitleEl.textContent = data.isOjtTerm ? 'OJT & Study Assistant' : 'Ask Bibble';
  if (heroSubEl) {
    heroSubEl.textContent = data.isOjtTerm
      ? 'Log DTR hours, polish daily journals & ask plant questions.'
      : `Step-by-step help for ${data.name} & Document Studio.`;
  }
  if (homeBibbleImg) homeBibbleImg.src = compSprite;
  if (sidebarBibbleImg) sidebarBibbleImg.src = compSprite;
  const dockBibbleImg = document.getElementById('dockBibbleImg');
  if (dockBibbleImg) dockBibbleImg.src = compSprite;
  if (homeYearBadge) homeYearBadge.textContent = data.name;
  if (homeMilestoneText) homeMilestoneText.textContent = comp.milestone;
  if (homeOjtCtaBtn) homeOjtCtaBtn.classList.toggle('hidden', !(data.year === 'y4' || data.isOjtTerm));

  const firstName = getUserFirstName(currentUser);
  const salutation = getTimeSalutation();
  const titleEl = document.getElementById('homeGreetingTitle');
  if (titleEl) {
    titleEl.textContent = firstName ? `${salutation}, ${firstName}.` : `${salutation}.`;
  }
  if (currentHomeSeg === 'progress') {
    renderProgressScreen();
  }

  // Next exam study plan row in Today's focus
  const todayPlans = getTodayExamPlanItems(progress);
  const exPlanTitle = document.getElementById('homeExamPlanTitle');
  const exPlanMeta = document.getElementById('homeExamPlanMeta');
  if (exPlanTitle && exPlanMeta) {
    if (todayPlans.length) {
      const top = todayPlans[0];
      exPlanTitle.textContent = `${top.exam.title} · ${top.daysLeft === 0 ? 'Today' : `${top.daysLeft}d left`}`;
      exPlanMeta.textContent = top.step.label;
    } else {
      exPlanTitle.textContent = 'Exam study plan';
      exPlanMeta.textContent = 'Add an exam in Progress to build a plan';
    }
  }

  // Study time this week row
  const weekMin = getWeeklyStudyMinutes(progress);
  const goalMin = progress.weeklyGoalMin || 300;
  const weekPct = Math.min(100, Math.round((weekMin / Math.max(1, goalMin)) * 100));
  const minMeta = document.getElementById('homeStudyMinMeta');
  const minPct = document.getElementById('homeStudyMinPct');
  if (minMeta) minMeta.textContent = `${weekMin} / ${goalMin} min weekly goal`;
  if (minPct) minPct.textContent = `${weekPct}%`;

  const streak = computeDayStreak(progress);
  const streakEl = document.getElementById('homeStreakText');
  if (streakEl) streakEl.textContent = `${streak} day streak`;

  // Continue where you left off card
  const contWrap = document.getElementById('homeContinueList');
  if (contWrap) {
    const items = [];
    if (progress.lastVisited?.label) {
      items.push({
        icon: progress.lastVisited.screen === 'lab-bench' ? 'flask' : 'bookOpen',
        tint: 'tint-mint',
        title: progress.lastVisited.label,
        sub: progress.lastVisited.sub || 'Resume your last session',
        onClick: () => {
          if (progress.lastVisited.navTarget?.startsWith('exp:')) {
            virtualLabCtrl?.launchExperiment(progress.lastVisited.navTarget.slice(4));
          } else if (progress.lastVisited.navTarget?.startsWith('subject:')) {
            const f = getSubjectByCode(progress.lastVisited.navTarget.slice(8));
            if (f) openSubjectDetail(f.subject);
          } else {
            navigateTo(progress.lastVisited.navTarget || 'library');
          }
        },
      });
    }
    const firstSubj = data.subjects[0];
    items.push({
      icon: 'flask',
      tint: 'tint-mint',
      title: 'Acid–base titration (3D Lab)',
      sub: 'Guided step-by-step · 3 trials & lab report',
      onClick: () => virtualLabCtrl?.launchExperiment('titration'),
    });
    if (firstSubj) {
      items.push({
        icon: subjectIcon(firstSubj.code),
        tint: subjectTint(firstSubj.code),
        title: firstSubj.short,
        sub: `${firstSubj.code} · Notes, files & links`,
        onClick: () => openSubjectDetail(firstSubj),
      });
    }
    contWrap.innerHTML = '';
    items.slice(0, 3).forEach((it) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'today-row';
      btn.innerHTML = `
        <span class="icon-tile ${it.tint}">${iconSvg(it.icon, 18)}</span>
        <span class="min-w-0 flex-1">
          <span class="today-row-title">${escapeHtmlStr(it.title)}</span>
          <span class="caption">${escapeHtmlStr(it.sub)}</span>
        </span>
        <span class="chev-muted">${iconSvg('chevronRight', 18)}</span>
      `;
      btn.addEventListener('click', () => {
        playFx('tap');
        it.onClick();
      });
      contWrap.appendChild(btn);
    });
  }

  // Keep Home calm: show install banner only when browser offers native PWA install; App Tour & Install always live in Settings
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  document.getElementById('homeInstallCard')?.classList.toggle('hidden', isStandalone || !deferredInstallPrompt || Boolean(progress.installDismissed));
  document.getElementById('homeWorkflowCard')?.classList.add('hidden');

  syncLevelAndBadgesUi();
  renderStudyFeed();
}

// Today's plan quick row listeners
document.getElementById('homeDueCardsRow')?.addEventListener('click', () => {
  playFx('tap');
  currentPracticeSeg = 'flashcards';
  navigateTo('practice');
});
document.getElementById('homeExamPlanRow')?.addEventListener('click', () => {
  playFx('tap');
  const plans = getTodayExamPlanItems(progress);
  if (plans.length && plans[0].step.action === 'mock') {
    currentPracticeSeg = 'mock';
    navigateTo('practice');
    practiceModesCtrl?.startMockForSubject(plans[0].exam.subj);
  } else {
    navigateTo('dashboard');
  }
});
document.getElementById('homeStudyMinRow')?.addEventListener('click', () => {
  playFx('tap');
  document.getElementById('timerModal')?.classList.remove('hidden');
});

function renderStudyFeed() {
  const wrap = document.getElementById('studyFeedList');
  if (!wrap) return;
  wrap.innerHTML = '';
  const dismissed = new Set(progress.dismissedFeed || []);
  const today = getTodayKey();
  const items = [];

  if (missedQuizItems.length > 0) {
    items.push({
      id: 'feed-missed',
      tag: 'Missed drill',
      icon: 'refresh',
      tint: 'tint-rose',
      title: `Retry ${missedQuizItems.length} missed question${missedQuizItems.length === 1 ? '' : 's'}`,
      body: 'Turn recent mistakes into easy exam points in Practice.',
      cta: 'Drill now',
      onAction: () => {
        currentPracticeSeg = 'missed';
        navigateTo('practice');
      },
    });
  }

  const termFormulas = Array.isArray(FORMULAS) ? FORMULAS.filter((f) => f.term === currentTerm) : [];
  if (termFormulas.length > 0) {
    const f = termFormulas[Math.floor(Date.now() / 86400000) % termFormulas.length];
    items.push({
      id: `feed-formula-${today}-${currentTerm}`,
      tag: 'Formula flash',
      icon: 'sigma',
      tint: 'tint-lilac',
      title: `Formula flash: ${f.name}`,
      body: `${f.expr || f.eq || ''} — review all formulas in Lab > Formulas.`,
      cta: 'Open Lab > Formulas',
      onAction: () => {
        currentLabSeg = 'formulas';
        navigateTo('lab');
      },
    });
  }

  const termRes = ALL_RESOURCES.filter((r) => r.term === currentTerm);
  if (termRes.length > 0) {
    const dayIdx = Math.floor(Date.now() / 86400000) % termRes.length;
    const r = termRes[dayIdx];
    items.push({
      id: `feed-res-${today}-${currentTerm}`,
      tag: 'Resource of the day',
      icon: resourceTypeIcon(r.type),
      tint: 'tint-mint',
      title: r.title,
      body: `${r.subj || r.subject || currentTerm} · ${r.type}`,
      cta: isEmbeddableSim(r) ? 'Try simulation' : 'Open resource',
      onAction: () => {
        if (isEmbeddableSim(r)) openSimulation(r, 'home');
        else window.open(r.url, '_blank', 'noopener,noreferrer');
      },
    });
  }

  // Cap at most 2 study-feed cards (Part C)
  const visible = items.filter((it) => !dismissed.has(it.id)).slice(0, 2);
  if (visible.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'surface-card center-card';
    empty.innerHTML = `<img src="${SPRITES.celebrate}" alt="Bibble" class="mascot-md" /><div class="card-title">All caught up!</div><div class="caption">Jump into Library, Practice, or the 3D Lab anytime.</div>`;
    wrap.appendChild(empty);
    return;
  }

  visible.forEach((it) => {
    const card = document.createElement('div');
    card.className = 'surface-card feed-card';
    card.innerHTML = `
      <div class="feed-card-top">
        <div class="row-gap-12 min-w-0">
          <span class="icon-tile ${it.tint}">${iconSvg(it.icon, 20)}</span>
          <div class="min-w-0">
            <div class="overline">${it.tag}</div>
            <div class="card-title">${it.title}</div>
          </div>
        </div>
        <button class="icon-ghost-btn feed-dismiss" type="button" aria-label="Dismiss card">${iconSvg('x', 16)}</button>
      </div>
      <p class="caption">${it.body}</p>
    `;

    if (it.cta) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-secondary btn-sm';
      btn.style.alignSelf = 'flex-start';
      btn.textContent = it.cta;
      btn.addEventListener('click', () => {
        playFx('tap');
        it.onAction();
      });
      card.appendChild(btn);
    }

    card.querySelector('.feed-dismiss')?.addEventListener('click', () => {
      progress.dismissedFeed = [...(progress.dismissedFeed || []), it.id];
      saveProgress(progress);
      card.remove();
      playFx('tap');
    });

    wrap.appendChild(card);
  });
}

// Poke Bibble on Home hero (cycles Fairytopia moods + voices + Mermaidia voice-berry Easter egg!)
const homePokeMoods = [
  ['welcome', 'giggle', 'Hee-hee! Ask me anything — ChemE, math & more!'],
  ['thinking', 'chatter', 'Lab goggles on — check those units!'],
  ['celebrate', 'berry', 'Nom-nom-yip! Berry-bowl boost for your streak!'],
  ['side_eye', 'side_eye', 'Eh-eh-eh! Did you convert °C to Kelvin yet?'],
  ['panic', 'panic', 'BWAAAH-la-la! Don\'t panic, we\'ll solve it together!'],
  ['celebrate', 'deep_berry', 'Mhm-mm... (Mermaidia voice-berry activated!)'],
];
let homePokeIdx = 0;
document.getElementById('homeBibbleSpriteBtn').addEventListener('click', (e) => {
  homePokeIdx = (homePokeIdx + 1) % homePokeMoods.length;
  const [spriteKey, fxKey, txt] = homePokeMoods[homePokeIdx];
  document.getElementById('homeBibbleImg').src = SPRITES[spriteKey] || SPRITES.welcome;
  document.getElementById('homeHeroSub').textContent = txt;
  hopElement(e.currentTarget);
  playFx(fxKey, e.currentTarget);
});

document.getElementById('homeTalkBtn').addEventListener('click', () => openTalkSheet());
document.getElementById('homeQuestCard').addEventListener('click', () => openDailyQuest());
document.getElementById('homeInstallDismiss').addEventListener('click', () => {
  progress.installDismissed = true;
  saveProgress(progress);
  document.getElementById('homeInstallCard').classList.add('hidden');
  playFx('tap');
});
document.getElementById('homeWorkflowDismiss')?.addEventListener('click', () => {
  progress.workflowDismissed = true;
  try { localStorage.setItem('studybibble_wf_dismissed', '1'); } catch {}
  saveProgress(progress);
  document.getElementById('homeWorkflowCard')?.classList.add('hidden');
  playFx('tap');
});

// Daily Quest 4-Step Interactive Flow
function openDailyQuest(pushHash = true) {
  activeQuest = getTodayQuest();
  const today = getTodayKey();
  questStep = progress.completedQuests?.[today] ? 1 : Math.max(1, Math.min(4, progress.questProgress?.[today] || 1));
  questAnswers = {};
  const exactPool = BUILTIN_QUIZZES.filter((q) => q.subj === activeQuest.subj);
  const termPad = BUILTIN_QUIZZES.filter((q) => q.term === currentTerm && q.subj !== activeQuest.subj);
  questQuizItems = [...exactPool, ...termPad].slice(0, 3);
  renderQuestStep();
  navigateTo('quest', { hash: '#quest', pushHash });
}

function renderQuestStep() {
  if (!activeQuest) return;
  const today = getTodayKey();
  progress.questProgress[today] = Math.max(progress.questProgress[today] || 0, questStep);
  saveProgress(progress);

  document.getElementById('questStepBadge').textContent = `Step ${questStep} of 4`;
  document.getElementById('questSubjOverline').textContent = `DAILY QUEST · ${activeQuest.subj}`;
  document.getElementById('questTopicTitle').textContent = activeQuest.topic;

  const bar = document.getElementById('questProgressBar');
  bar.innerHTML = [1, 2, 3, 4]
    .map((n) => `<span class="seg-bar-item ${n < questStep ? 'is-done' : n === questStep ? 'is-current' : ''}"></span>`)
    .join('');

  [1, 2, 3, 4].forEach((n) => {
    document.getElementById(`questStep${n}`).classList.toggle('hidden', n !== questStep);
  });

  if (questStep === 1) {
    document.getElementById('questRuleTitle').textContent = activeQuest.ruleTitle;
    document.getElementById('questRuleEq').textContent = activeQuest.equation;
    document.getElementById('questRuleExplain').textContent = activeQuest.ruleExplain;
    document.getElementById('questNextBtn').textContent = 'Continue to worked example';
  } else if (questStep === 2) {
    document.getElementById('questExTitle').textContent = activeQuest.exampleTitle;
    document.getElementById('questExIntro').textContent = activeQuest.exampleIntro;
    document.getElementById('questFlowDiagram').innerHTML = activeQuest.flow
      .map((node, idx) =>
        `${idx > 0 ? `<span class="flow-arrow">${iconSvg('arrowRight', 18)}</span>` : ''}<span class="flow-node">${node}</span>`
      )
      .join('');
    document.getElementById('questExResult').textContent = activeQuest.exampleResult;
    document.getElementById('questNextBtn').textContent = "See Bibble's tip";
  } else if (questStep === 3) {
    document.getElementById('questTipText').textContent = activeQuest.tip;
    document.getElementById('questNextBtn').textContent = 'Start 3 practice questions';
  } else {
    renderQuestQuiz();
  }
}

function renderQuestQuiz() {
  const box = document.getElementById('questQuizBox');
  const doneBox = document.getElementById('questDoneBox');
  const allAnswered = Object.keys(questAnswers).length === questQuizItems.length;

  if (allAnswered && progress.completedQuests?.[getTodayKey()] === activeQuest.id) {
    box.classList.add('hidden');
    doneBox.classList.remove('hidden');
    const correct = questQuizItems.filter((q, idx) => questAnswers[idx] === q.ans).length;
    document.getElementById('questDoneSummary').textContent = `You scored ${correct} / ${questQuizItems.length} on ${activeQuest.topic}.`;
    document.getElementById('questNextBtn').textContent = 'Back to Home';
    return;
  }

  box.classList.remove('hidden');
  doneBox.classList.add('hidden');
  box.innerHTML = '';

  questQuizItems.forEach((item, qIdx) => {
    const card = document.createElement('div');
    card.className = 'surface-card stack-12';
    const picked = questAnswers[qIdx];
    const hasPicked = picked !== undefined;
    card.innerHTML = `<div class="overline">QUESTION ${qIdx + 1} OF ${questQuizItems.length}</div><div class="card-title">${item.q}</div>`;
    const optsWrap = document.createElement('div');
    optsWrap.className = 'stack-8';
    item.opts.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      let cls = 'answer-row';
      let statusIco = '';
      if (hasPicked) {
        if (i === item.ans) { cls += ' is-pass'; statusIco = iconSvg('checkCircle', 18); }
        else if (i === picked) { cls += ' is-error'; statusIco = iconSvg('xCircle', 18); }
      }
      btn.className = cls;
      btn.innerHTML = `<span class="answer-badge">${String.fromCharCode(65 + i)}</span><span class="flex-1">${opt}</span>${statusIco ? `<span class="answer-status-ico">${statusIco}</span>` : ''}`;
      btn.addEventListener('click', () => {
        if (questAnswers[qIdx] !== undefined) return;
        questAnswers[qIdx] = i;
        playFx(i === item.ans ? 'celebrate' : 'side_eye');
        renderQuestQuiz();
      });
      optsWrap.appendChild(btn);
    });
    card.appendChild(optsWrap);
    if (hasPicked) {
      const exp = document.createElement('div');
      exp.className = `tip-box ${picked === item.ans ? '' : 'is-error'}`;
      exp.innerHTML = `<span class="tip-ico">${iconSvg(picked === item.ans ? 'checkCircle' : 'sparkles', 18)}</span><div class="body-text">${item.exp}</div>`;
      card.appendChild(exp);
    }
    box.appendChild(card);
  });

  document.getElementById('questNextBtn').textContent = allAnswered ? 'Finish Daily Quest' : 'Answer all 3 questions above';
}

document.getElementById('questNextBtn').addEventListener('click', () => {
  if (questStep < 4) {
    questStep++;
    playFx('hmp');
    renderQuestStep();
    return;
  }
  const today = getTodayKey();
  if (progress.completedQuests?.[today] === activeQuest.id) {
    navigateTo('home');
    return;
  }
  if (Object.keys(questAnswers).length < questQuizItems.length) {
    playFx('side_eye');
    showToast('Answer all 3 quick questions first!');
    return;
  }
  progress.completedQuests[today] = activeQuest.id;
  recordActivityToday(progress);
  saveProgress(progress);
  awardXp(XP_REWARDS.dailyQuest, 'Daily quest complete');
  playFx('celebrate');
  renderQuestQuiz();
});

// =========================================================================
// 7. LIBRARY (SUBJECTS, MY NOTES & RESOURCES) + SUBJECT DETAIL
// =========================================================================
function renderSubjectsScreen() {
  const data = CURRICULUM[currentTerm];
  const titleEl = document.getElementById('subjectsTitle');
  if (titleEl) titleEl.textContent = 'Study';
  document.getElementById('subjectsMeta').textContent =
    data.unitsBadge === '—' ? `${data.name} · ${data.subjects.length} subjects` : `${data.name} · ${data.unitsBadge}`;
  const chipEl = document.getElementById('termUnitsChip');
  if (chipEl) chipEl.textContent = data.unitsBadge === '—' ? 'Units: —' : data.unitsBadge;

  let totalCards = 0;
  let totalDone = 0;
  const grid = document.getElementById('subjectGrid');
  grid.innerHTML = '';

  data.subjects.forEach((s) => {
    const cards = getSubjectCards(s);
    const done = cards.filter((_, idx) => masteredSet.has(`${s.code}#${idx}`)).length;
    totalCards += cards.length;
    totalDone += done;
    const pct = cards.length ? Math.round((done / cards.length) * 100) : 0;

    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'subject-tile';
    tile.innerHTML = `
      <span class="icon-tile ${subjectTint(s.code)}">${iconSvg(subjectIcon(s.code), 20)}</span>
      <span class="card-title">${s.short}</span>
      <span class="caption">${s.code} · ${cleanValue(s.units)}</span>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    `;
    tile.addEventListener('click', () => {
      playFx('tap');
      openSubjectDetail(s);
    });
    grid.appendChild(tile);
  });

  const termPct = totalCards ? Math.round((totalDone / totalCards) * 100) : 0;
  document.getElementById('masteryLabel').textContent = `${totalDone} / ${totalCards} mastered (${termPct}%)`;
  document.getElementById('masteryFill').style.width = `${termPct}%`;
}

function setSubjectSubTab(name) {
  const safe = ['notes', 'files', 'links'].includes(name) ? name : 'notes';
  document.querySelectorAll('#screen-subject-detail .seg-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.subtab === safe);
  });
  ['notes', 'files', 'links'].forEach((p) => {
    document.getElementById(`subpanel-${p}`)?.classList.toggle('hidden', p !== safe);
  });
}

document.querySelectorAll('#screen-subject-detail .seg-btn').forEach((b) => {
  b.addEventListener('click', () => {
    playFx('tap');
    setSubjectSubTab(b.dataset.subtab);
  });
});

function openSubjectDetail(subj, pushHash = true) {
  activeSubject = subj;
  recordLastVisited('subject-detail', subj.short || subj.title, `${subj.code} · Notes, files & links`, `subject:${subj.code}`);
  const pack = getSubjectPack(subj.code);

  document.getElementById('detailCodeChip').textContent = subj.labCode
    ? `${subj.code} / ${subj.labCode}`
    : subj.code;
  document.getElementById('detailMetaOverline').textContent = `${cleanValue(subj.units)} · Prereq: ${cleanValue(subj.prereq)}`;
  document.getElementById('detailTitle').textContent = cleanValue(subj.title);

  // Notes
  const ul = document.getElementById('detailNotesList');
  ul.innerHTML = '';
  (subj.notes || []).forEach((n) => {
    const li = document.createElement('li');
    li.textContent = n;
    ul.appendChild(li);
  });

  // Worked problems
  const workedWrap = document.getElementById('detailWorkedList');
  workedWrap.innerHTML = '';
  if (!pack.workedProblems?.length) {
    workedWrap.innerHTML = '<div class="caption">No worked problems yet for this subject.</div>';
  } else {
    pack.workedProblems.forEach((wp) => {
      const box = document.createElement('div');
      box.className = 'surface-card stack-8';
      box.innerHTML = `<div class="card-title">${wp.title}</div><div class="caption">${wp.problem}</div>`;
      const ol = document.createElement('ol');
      ol.className = 'clean-ol';
      (wp.steps || []).forEach((st) => {
        const li = document.createElement('li');
        li.textContent = st;
        ol.appendChild(li);
      });
      box.appendChild(ol);
      workedWrap.appendChild(box);
    });
  }

  // Review Files
  const filesWrap = document.getElementById('detailHandoutsList');
  filesWrap.innerHTML = '';
  document.getElementById('handoutPreviewWrap').classList.add('hidden');
  (pack.handouts || []).forEach((h) => {
    const card = document.createElement('div');
    card.className = 'surface-card stack-12';
    card.innerHTML = `
      <div class="row-gap-12">
        <span class="icon-tile tint-lilac">${iconSvg('fileText', 20)}</span>
        <div class="min-w-0 flex-1">
          <div class="card-title">${h.title}</div>
          <div class="caption">${h.fileName}</div>
        </div>
      </div>
    `;
    const actions = document.createElement('div');
    actions.className = 'row-gap-8';

    const readBtn = document.createElement('button');
    readBtn.type = 'button';
    readBtn.className = 'outline-chip-btn btn-sm';
    readBtn.innerHTML = `${iconSvg('bookOpen', 15)}<span>Read</span>`;
    readBtn.addEventListener('click', () => {
      document.getElementById('handoutPreviewTitle').textContent = h.title;
      document.getElementById('handoutPreviewText').textContent = h.content;
      document.getElementById('handoutPreviewWrap').classList.remove('hidden');
      playFx('hmp');
    });

    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = 'outline-chip-btn btn-sm';
    dlBtn.innerHTML = `${iconSvg('download', 15)}<span>Download .md</span>`;
    dlBtn.addEventListener('click', () => {
      const md = `# ${h.title}\nSubject: ${subj.code} — ${subj.title}\n\n${h.content.split('\n').map((l) => `- ${l}`).join('\n')}\n`;
      downloadTextFile(h.fileName, md);
      playFx('celebrate');
      showToast(`Downloaded ${h.fileName}`);
    });

    const quizBtn = document.createElement('button');
    quizBtn.type = 'button';
    quizBtn.className = 'btn-secondary btn-sm';
    quizBtn.innerHTML = `${iconSvg('zap', 15)}<span>Quiz me</span>`;
    quizBtn.addEventListener('click', () => {
      const pkt = generateStudyPacket({ title: h.title, subjectCode: subj.code, content: h.content });
      startCustomQuiz({
        id: `handout_${h.fileName}`,
        title: h.title,
        subjectCode: subj.code,
        quizQuestions: pkt.quizQuestions,
      });
    });

    actions.append(readBtn, dlBtn, quizBtn);
    card.appendChild(actions);
    filesWrap.appendChild(card);
  });

  // Links (Lecture + Lab group from 89 ALL_RESOURCES!)
  renderSubjectLinks(subj);

  renderFlashcard();
  setSubjectSubTab('notes');
  navigateTo('subject-detail', { hash: `#subject/${encodeURIComponent(subj.code)}`, pushHash });
}

function renderSubjectLinks(subj) {
  const wrap = document.getElementById('detailLinksList');
  wrap.innerHTML = '';

  const lecItems = ALL_RESOURCES.filter((r) => r.subj === subj.code);
  const labItems = subj.labCode ? ALL_RESOURCES.filter((r) => r.subj === subj.labCode) : [];

  const appendGroup = (heading, items) => {
    if (!items.length) return;
    const lbl = document.createElement('div');
    lbl.className = 'overline';
    lbl.textContent = heading;
    wrap.appendChild(lbl);
    items.forEach((r) => wrap.appendChild(buildResourceCard(r, 'subject-detail')));
  };

  appendGroup(`Lecture resources (${lecItems.length})`, lecItems);
  if (labItems.length) appendGroup(`Lab · ${subj.labCode} (${labItems.length})`, labItems);

  if (!lecItems.length && !labItems.length) {
    wrap.innerHTML = '<div class="caption">No resources listed for this subject yet.</div>';
  }
}

document.getElementById('closeHandoutPreview').addEventListener('click', () => {
  document.getElementById('handoutPreviewWrap').classList.add('hidden');
});

function renderFlashcard() {
  // Flashcards consolidated into Practice > Flashcards (Part C & Part E)
}

document.getElementById('subjectPracticeBtn')?.addEventListener('click', () => {
  playFx('tap');
  const code = activeSubject?.code || 'ALL';
  currentPracticeSeg = 'flashcards';
  practiceModesCtrl?.setSubjectFilter(code);
  navigateTo('practice');
});

document.getElementById('subjectUploadBtn')?.addEventListener('click', () => {
  if (activeSubject) {
    const sel = document.getElementById('uploadSubjectSelect');
    const val = JSON.stringify({ term: currentTerm, code: activeSubject.code, title: activeSubject.title });
    if (sel && [...sel.options].some((o) => o.value === val)) sel.value = val;
  }
  navigateTo('library-notes');
});

// Upload & Study Studio
const uploadSubjectSelect = document.getElementById('uploadSubjectSelect');
const customSubjectRow = document.getElementById('customSubjectRow');
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');

function populateUploadSubjects() {
  const termData = CURRICULUM[currentTerm] || CURRICULUM.second;
  uploadSubjectSelect.innerHTML = '';
  (termData.subjects || []).forEach((s, idx) => {
    const opt = document.createElement('option');
    opt.value = JSON.stringify({ term: currentTerm, code: s.code, title: s.title });
    opt.textContent = `${s.code} — ${s.short}`;
    if (idx === 0) opt.selected = true;
    uploadSubjectSelect.appendChild(opt);
  });
  const customOpt = document.createElement('option');
  customOpt.value = '__custom__';
  customOpt.textContent = '+ Add Custom Subject...';
  uploadSubjectSelect.appendChild(customOpt);
  customSubjectRow.classList.add('hidden');
  syncApplePickerTriggerLabel('uploadSubjectSelect', 'uploadSubjectPickerLabel');
}

uploadSubjectSelect.addEventListener('change', () => {
  customSubjectRow.classList.toggle('hidden', uploadSubjectSelect.value !== '__custom__');
  syncApplePickerTriggerLabel('uploadSubjectSelect', 'uploadSubjectPickerLabel');
});

async function handleUploadedFile(file) {
  if (!file) return;
  const statusEl = document.getElementById('uploadFileStatus');
  statusEl.textContent = `Extracting text from ${file.name}...`;
  try {
    const data = await extractTextFromFile(file);
    uploadedFileName = data.fileName;
    document.getElementById('uploadContentInput').value = data.text;
    if (!document.getElementById('uploadTitleInput').value.trim()) {
      document.getElementById('uploadTitleInput').value = file.name.replace(/\.[^.]+$/, '');
    }
    statusEl.textContent = `Extracted ${data.charCount.toLocaleString()} characters from ${data.fileName}`;
    playFx('celebrate');
  } catch (err) {
    statusEl.textContent = err.message;
    playFx('panic');
  }
}

dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
});
fileInput.addEventListener('change', (e) => handleUploadedFile(e.target.files?.[0]));
dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('is-dragover');
  handleUploadedFile(e.dataTransfer?.files?.[0]);
});

document.getElementById('loadSampleNotesBtn').addEventListener('click', () => {
  document.getElementById('uploadTitleInput').value = 'Analytical Chem — Acid-Base Titrations & Buffers';
  document.getElementById('uploadContentInput').value = [
    'Buffer Solution: A mixture of a weak acid and its conjugate base that resists changes in pH when small amounts of acid or base are added.',
    'Henderson-Hasselbalch Equation: pH = pKa + log10([A-]/[HA]), used to calculate the pH of acidic buffer solutions.',
    'Equivalence Point: The theoretical stoichiometric point in a titration where moles of titrant equal moles of analyte.',
    'Endpoint: The physical point where a chemical indicator changes color near the equivalence point.',
    'Primary Standard: A highly pure, stable, non-hygroscopic compound like KHP used to determine the exact molarity of a titrant.',
    'Dilution Formula: C1V1 = C2V2 relates initial stock molarity and volume to final diluted concentration.',
  ].join('\n');
  playFx('hmp');
});

document.getElementById('generateReviewerBtn').addEventListener('click', async () => {
  const titleEl = document.getElementById('uploadTitleInput');
  const contentEl = document.getElementById('uploadContentInput');
  const title = titleEl.value.trim();
  const content = contentEl.value.trim();
  titleEl.classList.remove('is-invalid');
  contentEl.classList.remove('is-invalid');

  if (content.length < 30) {
    contentEl.classList.add('is-invalid');
    contentEl.focus();
    playFx('side_eye');
    showToast('Upload a file or paste at least 30 characters of lecture notes first.');
    return;
  }

  let subjCode = 'BET-CUSTOM';
  let subjTitle = 'Custom Subject';
  let termVal = currentTerm;
  if (uploadSubjectSelect.value === '__custom__') {
    const codeEl = document.getElementById('customSubjCode');
    subjCode = (codeEl?.value || '').trim().toUpperCase();
    subjTitle = (document.getElementById('customSubjTitle')?.value || '').trim() || 'Custom BET Subject';
    if (subjCode.length < 2) {
      codeEl?.classList.add('is-invalid');
      codeEl?.focus();
      playFx('side_eye');
      showToast('Enter a short subject code (e.g. CHTH211) for your custom subject.');
      return;
    }
    codeEl?.classList.remove('is-invalid');
  } else {
    try {
      const parsed = JSON.parse(uploadSubjectSelect.value);
      subjCode = parsed.code;
      subjTitle = parsed.title;
      termVal = parsed.term;
    } catch {}
  }

  const finalTitle = title || `${subjCode} Study Reviewer`;
  const packet = generateStudyPacket({ title: finalTitle, subjectCode: subjCode, content });

  const revObj = {
    id: `local_${Date.now()}`,
    term: termVal,
    subjectCode: subjCode,
    subjectTitle: subjTitle,
    title: finalTitle,
    summary: packet.summary,
    keyConcepts: packet.keyConcepts,
    flashcards: packet.flashcards,
    quizQuestions: packet.quizQuestions,
    createdAt: Date.now(),
  };

  if (currentUser) {
    try {
      const now = Date.now();
      const safeFileName = String(uploadedFileName || 'pasted-notes.txt').slice(0, 160);
      const resId = await createUserDoc('resources', {
        ownerId: currentUser.uid,
        term: termVal,
        subjectCode: subjCode.slice(0, 40),
        subjectTitle: subjTitle.slice(0, 140),
        title: finalTitle.slice(0, 160),
        sourceType: uploadedFileName ? 'file' : 'notes',
        fileName: safeFileName,
        content: content.slice(0, 38000),
        createdAt: now,
        updatedAt: now,
      });
      await createUserDoc('reviewers', {
        ownerId: currentUser.uid,
        resourceId: resId,
        term: termVal,
        subjectCode: subjCode.slice(0, 40),
        subjectTitle: subjTitle.slice(0, 140),
        title: finalTitle.slice(0, 160),
        summary: String(packet.summary || '').slice(0, 3000) || 'Generated study summary.',
        keyConcepts: (packet.keyConcepts || []).slice(0, 30),
        flashcards: (packet.flashcards || []).slice(0, 30),
        quizQuestions: (packet.quizQuestions || []).slice(0, 25),
        createdAt: now,
      });
    } catch {
      savedReviewers = [revObj, ...savedReviewers];
      renderSavedLibrary();
      showToast('Generated locally (cloud sync unavailable).');
    }
  } else {
    savedReviewers = [revObj, ...savedReviewers];
    renderSavedLibrary();
  }

  recordActivityToday(progress);
  playFx('celebrate');
  openGeneratedReviewer(revObj);
});

function openGeneratedReviewer(rev) {
  activeGeneratedReviewer = rev;
  document.getElementById('revSubjTag').textContent = rev.subjectCode;
  document.getElementById('revTitle').textContent = rev.title;
  document.getElementById('revSummary').textContent = rev.summary;

  const list = document.getElementById('revConceptsList');
  list.innerHTML = '';
  (rev.keyConcepts || []).forEach((c) => {
    const d = document.createElement('div');
    d.className = 'surface-card stack-8';
    d.innerHTML = `<div class="card-title">${escapeHtmlStr(c.term)}</div><div class="caption">${escapeHtmlStr(c.definition)}</div>`;
    list.appendChild(d);
  });

  const hint = document.getElementById('revDeckHint');
  if (hint) {
    hint.textContent = `${(rev.flashcards || []).length} flashcards & ${(rev.quizQuestions || []).length} quiz questions are ready in Practice.`;
  }

  recordLastVisited('reviewer', rev.title, `${rev.subjectCode} · Generated reviewer`, 'library-notes');
  navigateTo('reviewer', { hash: '#reviewer' });
}

document.getElementById('revPracticeCardsBtn')?.addEventListener('click', () => {
  playFx('tap');
  currentPracticeSeg = 'flashcards';
  practiceModesCtrl?.setSubjectFilter(activeGeneratedReviewer?.subjectCode || 'ALL');
  navigateTo('practice');
});

document.getElementById('revDownloadBtn')?.addEventListener('click', () => {
  if (!activeGeneratedReviewer) return;
  const r = activeGeneratedReviewer;
  const md = [
    `# ${r.title} (${r.subjectCode})`,
    '',
    '## Summary',
    r.summary,
    '',
    '## Key Concepts',
    ...(r.keyConcepts || []).map((c) => `- **${c.term}:** ${c.definition}`),
    '',
    '## Flashcards',
    ...(r.flashcards || []).map((f, i) => `${i + 1}. **Q:** ${f.q}\n   **A:** ${f.a}`),
  ].join('\n');
  downloadTextFile(`${r.subjectCode}_${r.title.replace(/[^a-z0-9]+/gi, '_')}.md`, md);
  playFx('celebrate');
  showToast('Downloaded Markdown reviewer!');
});
document.getElementById('launchCustomQuizBtn').addEventListener('click', () => {
  if (activeGeneratedReviewer) startCustomQuiz(activeGeneratedReviewer);
});

function renderSavedLibrary() {
  const wrap = document.getElementById('savedLibraryList');
  const cnt = document.getElementById('libraryCount');
  if (!savedReviewers.length) {
    cnt.textContent = currentUser ? '0 saved' : 'Sign in to sync';
    wrap.innerHTML = `
      <div class="surface-card center-card">
        <img src="${SPRITES.welcome}" alt="Bibble waiting for notes" class="mascot-md" />
        <div class="card-title">No saved reviewers yet</div>
        <div class="caption">Drop a PDF, DOCX or paste lecture notes above to generate your first deck.</div>
      </div>
    `;
    return;
  }
  cnt.textContent = `${savedReviewers.length} saved`;
  wrap.innerHTML = '';
  savedReviewers.forEach((rev) => {
    const card = document.createElement('div');
    card.className = 'surface-card row-between';
    card.innerHTML = `
      <div class="min-w-0 flex-1">
        <div class="overline">${escapeHtmlStr(rev.subjectCode)}</div>
        <div class="card-title">${escapeHtmlStr(rev.title)}</div>
        <div class="caption">${rev.flashcards?.length || 0} flashcards · ${rev.quizQuestions?.length || 0} quiz Qs</div>
      </div>
    `;
    const acts = document.createElement('div');
    acts.className = 'row-gap-6';

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'btn-secondary btn-sm';
    openBtn.textContent = 'Open';
    openBtn.addEventListener('click', () => openGeneratedReviewer(rev));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'icon-sq-btn';
    delBtn.setAttribute('aria-label', 'Delete reviewer');
    delBtn.innerHTML = iconSvg('trash', 18);
    delBtn.addEventListener('click', async () => {
      if (currentUser && !String(rev.id).startsWith('local_')) {
        await removeUserDoc('reviewers', rev.id).catch(() => {});
        if (rev.resourceId) await removeUserDoc('resources', rev.resourceId).catch(() => {});
      } else {
        savedReviewers = savedReviewers.filter((x) => x.id !== rev.id);
        renderSavedLibrary();
      }
      playFx('tap');
      showToast('Removed reviewer');
    });

    acts.append(openBtn, delBtn);
    card.appendChild(acts);
    wrap.appendChild(card);
  });
}

// =========================================================================
// 8. INTERACTIVE RESOURCES (ALL 89 LINKS + IN-APP SIMULATION VIEWER)
// =========================================================================
function buildResourceCard(r, returnTo = 'resources') {
  const isSaved = progress.savedResources.includes(r.url);
  const isDone = progress.doneResources.includes(r.url);
  const isSim = isEmbeddableSim(r);
  const card = document.createElement('div');
  card.className = `surface-card resource-card ${isDone ? 'is-done' : ''}`;
  card.innerHTML = `
    <div class="row-gap-12">
      <span class="icon-tile ${isSim ? 'tint-mint' : 'tint-lilac'}">${iconSvg(resourceTypeIcon(r.type), 20)}</span>
      <div class="min-w-0 flex-1">
        <div class="overline">${r.subj} · ${r.type}${r.mins ? ` · ~${r.mins} min` : ''}</div>
        <div class="card-title">${r.title}</div>
        <div class="caption">${getDomainName(r.url)}</div>
      </div>
    </div>
    <p class="caption">${r.desc}</p>
  `;

  const acts = document.createElement('div');
  acts.className = 'resource-actions';

  if (isSim) {
    const tryBtn = document.createElement('button');
    tryBtn.type = 'button';
    tryBtn.className = 'btn-secondary btn-sm';
    tryBtn.innerHTML = `${iconSvg('play', 15)}<span>Try it</span>`;
    tryBtn.addEventListener('click', () => openSimulation(r, returnTo));
    acts.appendChild(tryBtn);
  } else {
    const openLink = document.createElement('a');
    openLink.className = 'btn-secondary btn-sm';
    openLink.href = r.url;
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.innerHTML = `${iconSvg('externalLink', 15)}<span>Open</span>`;
    acts.appendChild(openLink);
  }

  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'outline-chip-btn btn-sm';
  saveBtn.innerHTML = `${iconSvg('bookmark', 15)}<span>${isSaved ? 'Saved' : 'Save'}</span>`;
  saveBtn.addEventListener('click', () => {
    const idx = progress.savedResources.indexOf(r.url);
    if (idx >= 0) progress.savedResources.splice(idx, 1);
    else {
      progress.savedResources.push(r.url);
      recordActivityToday(progress);
    }
    saveProgress(progress);
    playFx('tap');
    if (currentScreen === 'library' && currentLibrarySeg === 'resources') renderResourcesScreen();
    else if (activeSubject) renderSubjectLinks(activeSubject);
  });

  const doneBtn = document.createElement('button');
  doneBtn.type = 'button';
  doneBtn.className = 'outline-chip-btn btn-sm';
  doneBtn.innerHTML = `${iconSvg('check', 15)}<span>${isDone ? 'Done' : 'Mark done'}</span>`;
  doneBtn.addEventListener('click', () => {
    const idx = progress.doneResources.indexOf(r.url);
    if (idx >= 0) progress.doneResources.splice(idx, 1);
    else {
      progress.doneResources.push(r.url);
      recordActivityToday(progress);
      playFx('celebrate');
    }
    saveProgress(progress);
    if (currentScreen === 'library' && currentLibrarySeg === 'resources') renderResourcesScreen();
    else if (activeSubject) renderSubjectLinks(activeSubject);
  });

  const reportBtn = document.createElement('button');
  reportBtn.type = 'button';
  reportBtn.className = 'icon-ghost-btn res-report';
  reportBtn.title = 'Report broken link';
  reportBtn.setAttribute('aria-label', 'Report broken link');
  reportBtn.innerHTML = iconSvg('flag', 16);
  reportBtn.addEventListener('click', () => {
    if (!progress.reportedLinks.some((x) => x.url === r.url)) {
      progress.reportedLinks.push({ url: r.url, title: r.title, at: Date.now() });
      saveProgress(progress);
    }
    playFx('side_eye');
    showToast('Saved broken link report for review.');
  });

  acts.append(saveBtn, doneBtn);
  card.append(acts, reportBtn);
  return card;
}

function openSimulation(res, returnScreen = 'resources') {
  simReturnScreen = returnScreen;
  document.getElementById('simTitle').textContent = res.title;
  document.getElementById('simOpenExternal').href = res.url;
  document.getElementById('simIframe').src = res.url;
  playFx('hmp');
  navigateTo('sim', { hash: '#sim' });
}
document.getElementById('simBackBtn').addEventListener('click', () => {
  document.getElementById('simIframe').src = 'about:blank';
  navigateTo(simReturnScreen || 'resources');
});

function renderResourcesScreen() {
  const termSubjs = CURRICULUM[currentTerm].subjects;
  const subjWrap = document.getElementById('resSubjChips');
  subjWrap.innerHTML = '';

  const inScopeCount = ALL_RESOURCES.filter((r) => isTermWithinScope(r.term, currentTerm)).length;
  const subjChips = [
    { key: 'all', label: `All ${CURRICULUM[currentTerm].name}` },
    { key: 'saved', label: `Saved (${progress.savedResources.length})` },
    ...termSubjs.map((s) => ({ key: s.code, label: s.short, labCode: s.labCode })),
    { key: 'all-terms', label: `All Unlocked (${inScopeCount})` },
  ];

  subjChips.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `filter-chip ${resSubjFilter === c.key ? 'is-active' : ''}`;
    b.textContent = c.label;
    b.addEventListener('click', () => {
      resSubjFilter = c.key;
      playFx('tap');
      renderResourcesScreen();
    });
    subjWrap.appendChild(b);
  });

  const types = ['all', 'Textbook', 'Video', 'Simulation', 'Practice set', 'Cheat sheet', 'Lab guide', 'Official guide', 'Notes'];
  const typeWrap = document.getElementById('resTypeChips');
  typeWrap.innerHTML = '';
  types.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `filter-chip ${resTypeFilter === t ? 'is-active' : ''}`;
    b.textContent = t === 'all' ? 'All types' : t;
    b.addEventListener('click', () => {
      resTypeFilter = t;
      playFx('tap');
      renderResourcesScreen();
    });
    typeWrap.appendChild(b);
  });

  renderResourcesList();
}

function renderResourcesList() {
  const q = resSearchQuery.trim().toLowerCase();
  const termSubjs = CURRICULUM[currentTerm].subjects;
  const selectedSubjObj = termSubjs.find((s) => s.code === resSubjFilter);

  const filtered = ALL_RESOURCES.filter((r) => {
    if (resSubjFilter === 'saved' && !progress.savedResources.includes(r.url)) return false;
    else if (resSubjFilter === 'all' && r.term !== currentTerm) return false;
    else if (selectedSubjObj) {
      if (r.subj !== selectedSubjObj.code && r.subj !== selectedSubjObj.labCode) return false;
    }
    if (resTypeFilter !== 'all' && r.type !== resTypeFilter) return false;
    if (q && !`${r.title} ${r.desc} ${r.subj} ${r.type}`.toLowerCase().includes(q)) return false;
    return true;
  });

  document.getElementById('resCountChip').textContent = String(filtered.length);
  const wrap = document.getElementById('resourceList');
  wrap.innerHTML = '';

  if (!filtered.length) {
    wrap.innerHTML = `<div class="surface-card center-card"><img src="${SPRITES.thinking}" alt="Bibble" class="mascot-md" /><div class="card-title">No matching resources</div><div class="caption">Try clearing your search or switching filters.</div></div>`;
    return;
  }

  // Group Lab resources cleanly when viewing a specific subject with a lab code
  if (selectedSubjObj?.labCode) {
    const lec = filtered.filter((r) => r.subj === selectedSubjObj.code);
    const lab = filtered.filter((r) => r.subj === selectedSubjObj.labCode);
    if (lec.length) {
      const h = document.createElement('div');
      h.className = 'overline';
      h.textContent = `Lecture · ${selectedSubjObj.code}`;
      wrap.appendChild(h);
      lec.forEach((r) => wrap.appendChild(buildResourceCard(r, 'resources')));
    }
    if (lab.length) {
      const h = document.createElement('div');
      h.className = 'overline';
      h.textContent = `Lab · ${selectedSubjObj.labCode}`;
      wrap.appendChild(h);
      lab.forEach((r) => wrap.appendChild(buildResourceCard(r, 'resources')));
    }
    return;
  }

  filtered.forEach((r) => wrap.appendChild(buildResourceCard(r, 'resources')));
}

document.getElementById('resourceSearch').addEventListener('input', (e) => {
  resSearchQuery = e.target.value;
  renderResourcesList();
});

// =========================================================================
// 9. PRACTICE (QUIZZES — DECK CHIPS, CHECK -> NEXT, AUTO-SAVE)
// =========================================================================
function startCustomQuiz(rev) {
  if (!rev?.quizQuestions?.length) return;
  quizPool = rev.quizQuestions.map((q) => ({ ...q, subj: rev.subjectCode }));
  activeDeckKey = `custom:${rev.title}`;
  quizIdx = 0;
  quizSelected = null;
  quizChecked = false;
  quizSessionCorrect = 0;
  quizSessionTotal = 0;
  navigateTo('practice');
}

function buildQuizDeckPool() {
  if (activeDeckKey.startsWith('custom:')) return;
  if (activeDeckKey === 'missed') {
    quizPool = [...missedQuizItems];
  } else if (activeDeckKey.startsWith('rev:')) {
    const rev = savedReviewers.find((r) => r.id === activeDeckKey.slice(4));
    quizPool = rev?.quizQuestions?.map((q) => ({ ...q, subj: rev.subjectCode })) || [];
  } else if (activeDeckKey === 'all') {
    quizPool = BUILTIN_QUIZZES.filter((q) => q.term === currentTerm);
  } else {
    quizPool = BUILTIN_QUIZZES.filter((q) => q.subj === activeDeckKey);
  }
  quizIdx = 0;
  quizSelected = null;
  quizChecked = false;
  quizSessionCorrect = 0;
  quizSessionTotal = 0;
}

function renderPracticeDeckChips() {
  const wrap = document.getElementById('quizDeckChips');
  wrap.innerHTML = '';
  const termSubjs = [...new Set(BUILTIN_QUIZZES.filter((q) => q.term === currentTerm).map((q) => q.subj))];
  const chips = [
    { key: 'all', label: `All ${CURRICULUM[currentTerm].name}` },
    ...termSubjs.map((s) => ({ key: s, label: s })),
    ...savedReviewers
      .filter((r) => r.quizQuestions?.length)
      .map((r) => ({ key: `rev:${r.id}`, label: `Upload: ${r.title.slice(0, 22)}` })),
  ];
  if (missedQuizItems.length > 0) {
    chips.push({ key: 'missed', label: `Missed (${missedQuizItems.length})` });
  }

  chips.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `filter-chip ${activeDeckKey === c.key ? 'is-active' : ''}`;
    b.textContent = c.label;
    b.addEventListener('click', () => {
      activeDeckKey = c.key;
      buildQuizDeckPool();
      playFx('tap');
      renderPracticeScreen();
    });
    wrap.appendChild(b);
  });
}

function renderPracticeScreen() {
  renderPracticeDeckChips();
  if (!quizPool.length) buildQuizDeckPool();
  renderCurrentQuestion();
}

function renderCurrentQuestion() {
  const item = quizPool[quizIdx % Math.max(1, quizPool.length)];
  const primaryBtn = document.getElementById('quizPrimaryBtn');
  if (!item) {
    document.getElementById('quizQuestion').textContent = 'No questions in this deck yet!';
    document.getElementById('quizOptions').innerHTML = '';
    primaryBtn.textContent = 'Back to all questions';
    return;
  }

  const total = quizPool.length;
  const cur = (quizIdx % total) + 1;
  document.getElementById('quizCounter').textContent = `QUESTION ${cur} OF ${total}`;
  document.getElementById('quizSubjLabel').textContent = item.subj;

  const bar = document.getElementById('quizProgressBar');
  const bars = Math.min(total, 12);
  const doneBars = Math.round(((cur - (quizChecked ? 0 : 1)) / total) * bars);
  bar.innerHTML = Array.from({ length: bars }, (_, idx) =>
    `<span class="seg-bar-item ${idx < doneBars ? 'is-done' : idx === doneBars ? 'is-current' : ''}"></span>`
  ).join('');

  document.getElementById('quizQuestion').textContent = item.q;
  const optsWrap = document.getElementById('quizOptions');
  optsWrap.innerHTML = '';

  item.opts.forEach((optText, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    let cls = 'answer-row';
    let statusIco = '';
    if (quizChecked) {
      if (i === item.ans) { cls += ' is-pass'; statusIco = iconSvg('checkCircle', 20); }
      else if (i === quizSelected) { cls += ' is-error'; statusIco = iconSvg('xCircle', 20); }
    } else if (i === quizSelected) {
      cls += ' is-selected';
    }
    btn.className = cls;
    btn.innerHTML = `
      <span class="answer-badge">${String.fromCharCode(65 + i)}</span>
      <span class="flex-1">${escapeHtmlStr(optText)}</span>
      ${statusIco ? `<span class="answer-status-ico">${statusIco}</span>` : ''}
    `;
    btn.addEventListener('click', () => {
      if (quizChecked) return;
      quizSelected = i;
      playFx('tap');
      renderCurrentQuestion();
    });
    optsWrap.appendChild(btn);
  });

  const summaryCard = document.getElementById('quizRoundSummary');
  const mainCard = document.getElementById('quizMainCard');
  const actionWrap = document.getElementById('quizActionWrap');
  summaryCard?.classList.add('hidden');
  mainCard?.classList.remove('hidden');
  actionWrap?.classList.remove('hidden');

  const fbCard = document.getElementById('quizFeedbackCard');
  if (quizChecked) {
    const isRight = quizSelected === item.ans;
    fbCard.classList.remove('hidden');
    fbCard.classList.toggle('is-error', !isRight);
    document.getElementById('quizFbIcon').innerHTML = iconSvg(isRight ? 'checkCircle' : 'xCircle', 20);
    document.getElementById('quizFbTitle').textContent = isRight ? 'Bibble says: You got it!' : 'Bibble says: Almost!';
    document.getElementById('quizFbText').textContent = item.exp;
    primaryBtn.textContent = cur >= total ? 'Finish & view summary' : 'Next question';
    primaryBtn.disabled = false;
  } else {
    fbCard.classList.add('hidden');
    primaryBtn.textContent = 'Check answer';
    primaryBtn.disabled = quizSelected === null;
  }
}

async function autoSaveQuizScore(subjCode) {
  if (quizSessionTotal <= 0) return;
  const rawTitle = activeDeckKey === 'all' ? CURRICULUM[currentTerm].name : activeDeckKey.replace(/^(custom:|rev:)/, '');
  const attempt = {
    subjectCode: String(subjCode || currentTerm.toUpperCase()).slice(0, 40),
    sourceTitle: String(rawTitle || 'Practice Quiz').slice(0, 160),
    score: quizSessionCorrect,
    total: quizSessionTotal,
    createdAt: Date.now(),
  };
  progress.localAttempts = [attempt, ...(progress.localAttempts || [])].slice(0, 40);
  saveProgress(progress);

  if (currentUser) {
    createUserDoc('quizAttempts', { ownerId: currentUser.uid, ...attempt }).catch(() => {});
  }
}

function showQuizRoundSummary() {
  const total = Math.max(1, quizSessionTotal || quizPool.length);
  const pct = Math.round((quizSessionCorrect / total) * 100);
  document.getElementById('quizMainCard')?.classList.add('hidden');
  document.getElementById('quizActionWrap')?.classList.add('hidden');
  const sumCard = document.getElementById('quizRoundSummary');
  if (sumCard) {
    sumCard.classList.remove('hidden');
    const sp = document.getElementById('quizSummarySprite');
    if (sp) sp.src = pct >= 75 ? SPRITES.celebrate : SPRITES.thinking;
    const sc = document.getElementById('quizSummaryScore');
    if (sc) sc.textContent = `${quizSessionCorrect} / ${total} (${pct}%)`;
    const msg = document.getElementById('quizSummaryMsg');
    if (msg) {
      msg.textContent =
        pct >= 80
          ? 'Awesome mastery! Ready for a timed Mock Exam or another round.'
          : 'Great practice! Every missed question is queued in your Missed drill.';
    }
    const drillBtn = document.getElementById('quizSummaryDrillBtn');
    if (drillBtn) drillBtn.classList.toggle('hidden', missedQuizItems.length === 0);
  }
}

document.getElementById('quizSummaryRestartBtn')?.addEventListener('click', () => {
  quizIdx = 0;
  quizSessionCorrect = 0;
  quizSessionTotal = 0;
  quizSelected = null;
  quizChecked = false;
  playFx('berry');
  renderCurrentQuestion();
});
document.getElementById('quizSummaryDrillBtn')?.addEventListener('click', () => {
  playFx('tap');
  setPracticeSegment('missed');
});

document.getElementById('quizPrimaryBtn').addEventListener('click', () => {
  if (!quizPool.length) {
    activeDeckKey = 'all';
    buildQuizDeckPool();
    renderPracticeScreen();
    return;
  }
  const item = quizPool[quizIdx % quizPool.length];
  if (!quizChecked) {
    if (quizSelected === null) return;
    quizChecked = true;
    quizSessionTotal++;
    const isRight = quizSelected === item.ans;
    if (isRight) {
      quizSessionCorrect++;
      missedQuizItems = missedQuizItems.filter((m) => m.q !== item.q);
      persistMissedItems();
      awardXp(XP_REWARDS.quizCorrect);
      playFx('celebrate', document.getElementById('quizPrimaryBtn'));
    } else {
      if (!missedQuizItems.some((m) => m.q === item.q)) {
        missedQuizItems.push(item);
        persistMissedItems();
      }
      playFx('side_eye');
    }
    recordActivityToday(progress);
    syncLevelAndBadgesUi();
    if (quizIdx + 1 >= quizPool.length) {
      autoSaveQuizScore(item.subj);
    }
    renderPracticeDeckChips();
    renderCurrentQuestion();
  } else {
    const wrapping = quizIdx + 1 >= quizPool.length;
    if (wrapping) {
      playFx('celebrate');
      showQuizRoundSummary();
      return;
    }
    quizIdx = (quizIdx + 1) % quizPool.length;
    quizSelected = null;
    quizChecked = false;
    playFx('hmp');
    renderCurrentQuestion();
  }
});

// =========================================================================
// 10. ADAPTIVE LAB (3D LAB · CALCS · PLANT TOOLS · ELEMENTS · FORMULAS · DICTIONARY)
// =========================================================================
function setToolsSegment(seg = 'experiments') {
  const acc = getTermFeatureAccess(currentTerm);
  const engAvailable = (engToolsCtrl ? engToolsCtrl.getAvailableTools(currentTerm).length : 0) > 0;
  const allowed = [];
  if (acc.showVirtualLabs) allowed.push('experiments');
  allowed.push('calcs');
  if (engAvailable) allowed.push('engtools');
  if (acc.showPeriodic) allowed.push('periodic');
  allowed.push('formulas', 'dict');

  currentLabSeg = allowed.includes(seg) ? seg : allowed[0];
  document.querySelectorAll('#screen-lab .seg-btn').forEach((b) => {
    const active = b.dataset.toolseg === currentLabSeg;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
  document.getElementById('lab-seg-experiments')?.classList.toggle('hidden', currentLabSeg !== 'experiments');
  document.getElementById('tools-seg-calcs')?.classList.toggle('hidden', currentLabSeg !== 'calcs');
  document.getElementById('tools-seg-engtools')?.classList.toggle('hidden', currentLabSeg !== 'engtools');
  document.getElementById('tools-seg-periodic')?.classList.toggle('hidden', currentLabSeg !== 'periodic');
  document.getElementById('tools-seg-formulas')?.classList.toggle('hidden', currentLabSeg !== 'formulas');
  document.getElementById('tools-seg-dict')?.classList.toggle('hidden', currentLabSeg !== 'dict');
  document.getElementById('labToolSearchWrap')?.classList.toggle(
    'hidden',
    currentLabSeg === 'experiments' || currentLabSeg === 'engtools'
  );

  if (currentLabSeg === 'experiments') virtualLabCtrl?.renderLabExperimentsHub();
  if (currentLabSeg === 'engtools') engToolsCtrl?.render();
  if (currentLabSeg === 'periodic') renderPeriodicTable();
  if (currentLabSeg === 'formulas') renderFormulaBank();
  if (currentLabSeg === 'dict') renderDictionaryTab();
}

document.querySelectorAll('#screen-lab .seg-btn').forEach((b) => {
  b.addEventListener('click', () => {
    playFx('tap');
    setToolsSegment(b.dataset.toolseg);
  });
});

document.getElementById('toolsSearch')?.addEventListener('input', (e) => {
  toolsSearchQuery = e.target.value;
  renderToolsScreen();
  renderPeriodicTable();
  renderFormulaBank();
  renderDictionaryTab();
});

function renderToolsScreen() {
  applyAdaptiveTermUi(currentTerm);
  const q = toolsSearchQuery.trim().toLowerCase();
  const matching = CALCULATOR_CATALOG.filter((c) => {
    if (!isCalcVisibleForTerm(c.id, currentTerm)) return false;
    const nm = c.name || c.title || '';
    const sb = c.subj || c.subject || '';
    const eq = c.formula || c.equation || '';
    return !q || `${nm} ${c.shortDesc} ${sb} ${eq}`.toLowerCase().includes(q);
  });

  const essWrap = document.getElementById('essentialsCalcList');
  const moreWrap = document.getElementById('moreCalcGrid');
  essWrap.innerHTML = '';
  moreWrap.innerHTML = '';

  const essentials = matching.filter((c) => c.essential || c.id === 'unitconv');
  const more = matching.filter((c) => !(c.essential || c.id === 'unitconv'));

  essentials.forEach((c) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'list-row-card';
    row.innerHTML = `
      <div class="row-gap-12 min-w-0 flex-1">
        <span class="icon-tile ${c.tint}">${iconSvg(c.icon, 20)}</span>
        <div class="min-w-0">
          <div class="card-title">${c.name || c.title}</div>
          <div class="caption">${c.shortDesc}</div>
        </div>
      </div>
      <span class="chev-muted">${iconSvg('chevronRight', 20)}</span>
    `;
    row.addEventListener('click', () => {
      playFx('tap');
      openCalculator(c.id);
    });
    essWrap.appendChild(row);
  });

  more.forEach((c) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'module-tile';
    tile.innerHTML = `
      <span class="icon-tile ${c.tint}">${iconSvg(c.icon, 20)}</span>
      <span class="card-title">${c.name || c.title}</span>
      <span class="caption">${c.subj || c.subject || 'ChemE'}</span>
    `;
    tile.addEventListener('click', () => {
      playFx('tap');
      openCalculator(c.id);
    });
    moreWrap.appendChild(tile);
  });

  if (currentLabSeg === 'engtools') engToolsCtrl?.render();
  renderPeriodicTable();
  renderFormulaBank();
  renderDictionaryTab();
}

let elementPopupCtrl = null;
function getElementPopup() {
  if (!elementPopupCtrl) {
    elementPopupCtrl = createElementPopupController({
      playFx,
      showToast,
      onUseMolar: (el) => {
        playFx('berry');
        openCalculator('molar', true, { formula: el.symbol });
      },
      onAskBibble: (el) => {
        openTalkSheet();
        solveBibblePrompt(
          `Give me a concise ChemE study summary for ${el.name} (${el.symbol}, Z=${el.z}, atomic mass ${el.mass} g/mol): key properties, common lab compounds, and industrial uses.`
        );
      },
      onViewed: (z) => {
        if (!Array.isArray(progress.viewedElements)) progress.viewedElements = [];
        if (!progress.viewedElements.includes(z)) {
          progress.viewedElements.push(z);
          saveProgress(progress);
        }
      },
    });
  }
  return elementPopupCtrl;
}

function openElementPopupByZ(z, list = PERIODIC_ELEMENTS, sourceEl = null) {
  selectedElementZ = z;
  getElementPopup().open(z, list, sourceEl);
}

let periodicViewMode = 'cards'; // 'cards' | 'classic'
let periodicTrendMode = 'category'; // 'category' | 'electronegativity' | 'atomicRadiusPm' | 'ionizationEV'
let periodicExtraCache = null;

async function ensurePeriodicExtra() {
  if (periodicExtraCache) return periodicExtraCache;
  try {
    const mod = await import('./data/elements-extra.json');
    periodicExtraCache = mod.default || mod;
  } catch {
    periodicExtraCache = {};
  }
  return periodicExtraCache;
}

document.getElementById('ptViewCardsBtn')?.addEventListener('click', () => {
  periodicViewMode = 'cards';
  playFx('tap');
  renderPeriodicTable();
});
document.getElementById('ptViewClassicBtn')?.addEventListener('click', () => {
  periodicViewMode = 'classic';
  playFx('tap');
  renderPeriodicTable();
});
document.getElementById('ptTrendSelect')?.addEventListener('change', async (e) => {
  periodicTrendMode = e.target.value || 'category';
  if (periodicTrendMode !== 'category' && !periodicExtraCache) {
    await ensurePeriodicExtra();
  }
  playFx('tap');
  renderPeriodicTable();
});

const TREND_META = {
  electronegativity: { label: 'Pauling EN', min: 0.7, max: 4.0, unit: '' },
  atomicRadiusPm: { label: 'Radius', min: 30, max: 300, unit: ' pm' },
  ionizationEV: { label: '1st IE', min: 3.8, max: 24.6, unit: ' eV' },
};

function getTrendColorStyle(val, trendKey) {
  const meta = TREND_META[trendKey];
  if (!meta || val == null || Number.isNaN(Number(val))) return '';
  const t = Math.max(0, Math.min(1, (Number(val) - meta.min) / Math.max(0.01, meta.max - meta.min)));
  // Smooth cool-aqua -> orchid -> warm-berry ramp
  const hue = Math.round(195 + t * 145);
  const dark = document.body.classList.contains('theme-dark');
  const bg = dark ? `hsla(${hue}, 68%, 42%, 0.38)` : `hsla(${hue}, 78%, 62%, 0.24)`;
  const border = `hsl(${hue}, 72%, ${dark ? 62 : 48}%)`;
  return `background:${bg};border-color:${border};`;
}

function getClassicGridPos(el) {
  if (el.z >= 57 && el.z <= 71) return { row: 9, col: el.z - 57 + 4 };
  if (el.z >= 89 && el.z <= 103) return { row: 10, col: el.z - 89 + 4 };
  return { row: el.period, col: el.group || 1 };
}

function renderPeriodicTable() {
  const chipWrap = document.getElementById('periodicCatChips');
  const grid = document.getElementById('periodicGrid');
  if (!chipWrap || !grid) return;

  document.getElementById('ptViewCardsBtn')?.classList.toggle('is-active', periodicViewMode === 'cards');
  document.getElementById('ptViewClassicBtn')?.classList.toggle('is-active', periodicViewMode === 'classic');

  chipWrap.innerHTML = '';
  const cats = [
    { key: 'all', label: `All (${PERIODIC_ELEMENTS.length})` },
    ...Object.entries(ELEMENT_CATEGORIES).map(([k, v]) => ({ key: k, label: v.short })),
  ];
  cats.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `filter-chip ${periodicCatFilter === c.key ? 'is-active' : ''}`;
    b.textContent = c.label;
    b.addEventListener('click', () => {
      periodicCatFilter = c.key;
      playFx('tap');
      renderPeriodicTable();
    });
    chipWrap.appendChild(b);
  });

  const q = toolsSearchQuery.trim().toLowerCase();
  const filtered = PERIODIC_ELEMENTS.filter((el) => {
    if (periodicCatFilter !== 'all' && el.category !== periodicCatFilter) return false;
    if (q) {
      const catLabel = ELEMENT_CATEGORIES[el.category]?.label || '';
      const hay = `${el.z} ${el.symbol} ${el.name} ${catLabel} ${el.phase}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const useClassic = periodicViewMode === 'classic';
  grid.classList.toggle('is-classic-18', useClassic);
  grid.innerHTML = '';
  if (!filtered.length) {
    grid.innerHTML = '<div class="caption" style="grid-column:1/-1;">No elements match your search.</div>';
    return;
  }

  const viewedSet = new Set(progress.viewedElements || []);
  const matchSet = new Set(filtered.map((e) => e.z));
  const listToRender = useClassic ? PERIODIC_ELEMENTS : filtered;
  const trendMeta = TREND_META[periodicTrendMode];

  listToRender.forEach((el) => {
    const info = ELEMENT_CATEGORIES[el.category] || { cls: '' };
    const ex = periodicExtraCache?.[String(el.z)] || {};
    const trendVal = trendMeta ? ex[periodicTrendMode] : null;
    const isDimmed = useClassic && !matchSet.has(el.z);
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.dataset.z = String(el.z);
    tile.className = `el-tile ${trendMeta ? 'is-heatmap' : info.cls} ${el.z === selectedElementZ ? 'is-selected' : ''} ${viewedSet.has(el.z) ? 'is-viewed' : ''} ${isDimmed ? 'is-dimmed' : ''}`;
    if (trendMeta && trendVal != null) {
      tile.setAttribute('style', getTrendColorStyle(trendVal, periodicTrendMode));
    }
    if (useClassic) {
      const pos = getClassicGridPos(el);
      tile.style.gridRow = String(pos.row);
      tile.style.gridColumn = String(pos.col);
    }
    tile.setAttribute('aria-label', `${el.name}, symbol ${el.symbol}, atomic number ${el.z}`);
    const subVal = trendMeta ? (trendVal != null ? `${trendVal}${trendMeta.unit}` : '—') : el.mass;
    tile.innerHTML = `
      <span class="el-z">${el.z}</span>
      <span class="el-sym">${el.symbol}</span>
      <span class="el-name">${el.name}</span>
      <span class="el-mass font-mono">${subVal}</span>
    `;
    tile.addEventListener('click', () => {
      selectedElementZ = el.z;
      playFx('tap');
      openElementPopupByZ(el.z, filtered, tile);
    });
    grid.appendChild(tile);
  });
}

function renderFormulaBank() {
  const chipWrap = document.getElementById('formulaTermChips');
  if (!chipWrap) return;
  chipWrap.innerHTML = '';
  const acc = getTermFeatureAccess(currentTerm);
  const termFilters = [
    { key: 'current', label: `This Term (${CURRICULUM[currentTerm]?.shortName || 'Current'})` },
    { key: 'all', label: `All Unlocked (Up to Y${acc.yearNumber})` },
  ];
  for (let y = 1; y <= acc.yearNumber; y++) {
    termFilters.push({ key: `y${y}`, label: `${y === 1 ? '1st' : y === 2 ? '2nd' : y === 3 ? '3rd' : '4th'} Year` });
  }
  const activeTarget = formulaTermFilter === 'current' ? currentTerm : formulaTermFilter;

  termFilters.forEach((tf) => {
    const b = document.createElement('button');
    b.type = 'button';
    const isAct = formulaTermFilter === tf.key || (tf.key === 'current' && formulaTermFilter === currentTerm);
    b.className = `filter-chip ${isAct ? 'is-active' : ''}`;
    b.textContent = tf.label;
    b.addEventListener('click', () => {
      formulaTermFilter = tf.key;
      playFx('tap');
      renderFormulaBank();
    });
    chipWrap.appendChild(b);
  });

  const q = toolsSearchQuery.trim().toLowerCase();
  const list = document.getElementById('formulaList');
  list.innerHTML = '';

  const yearTermSet = (yrId) => {
    const yr = ACADEMIC_YEARS.find((y) => y.id === yrId);
    return yr ? new Set(yr.terms.map((t) => t.key)) : null;
  };

  const items = FORMULAS.filter((f) => {
    if (!isTermWithinScope(f.term, currentTerm)) return false;
    if (activeTarget !== 'all') {
      if (['y1', 'y2', 'y3', 'y4'].includes(activeTarget)) {
        const set = yearTermSet(activeTarget);
        if (set && !set.has(f.term)) return false;
      } else if (f.term !== activeTarget) {
        return false;
      }
    }
    if (q && !`${f.subj} ${f.name} ${f.expr} ${f.tip}`.toLowerCase().includes(q)) return false;
    return true;
  });

  if (!items.length) {
    list.innerHTML = '<div class="caption">No matching formulas for this term yet. Try "All Unlocked" above!</div>';
    return;
  }

  items.forEach((f) => {
    const card = document.createElement('div');
    card.className = 'surface-card formula-card';
    card.innerHTML = `
      <div class="row-between">
        <div class="min-w-0 flex-1">
          <span class="chip-soft">${escapeHtmlStr(f.subj)}</span>
          <div class="card-title" style="margin-top:6px;">${escapeHtmlStr(f.name)}</div>
        </div>
        <button class="icon-sq-btn copy-formula-btn" type="button" aria-label="Copy formula">${iconSvg('copy', 18)}</button>
      </div>
      <div class="formula-expr font-mono">${escapeHtmlStr(f.expr)}</div>
      <div class="caption">${escapeHtmlStr(f.tip)}</div>
    `;
    card.querySelector('.copy-formula-btn').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(`${f.name}: ${f.expr}`).catch(() => {});
      playFx('tap');
      showToast('Formula copied!');
    });
    list.appendChild(card);
  });
}

function renderDictionaryTab() {
  const chipWrap = document.getElementById('dictCatChips');
  const listWrap = document.getElementById('dictList');
  if (!chipWrap || !listWrap) return;

  const visibleCats = CHEME_DICT_CATEGORIES.filter((cat) => isDictCategoryVisibleForTerm(cat.id, currentTerm));
  if (!visibleCats.some((c) => c.id === dictCatFilter)) dictCatFilter = 'all';

  chipWrap.innerHTML = '';
  visibleCats.forEach((cat) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `filter-chip ${dictCatFilter === cat.id ? 'is-active' : ''}`;
    b.textContent = cat.label;
    b.addEventListener('click', () => {
      dictCatFilter = cat.id;
      playFx('tap');
      renderDictionaryTab();
    });
    chipWrap.appendChild(b);
  });

  const q = toolsSearchQuery.trim().toLowerCase();
  const filtered = CHEME_DICTIONARY.filter((d) => {
    if (!isDictCategoryVisibleForTerm(d.cat, currentTerm)) return false;
    if (dictCatFilter !== 'all' && d.cat !== dictCatFilter) return false;
    if (q && !`${d.term} ${d.def} ${d.formula || ''} ${d.subj}`.toLowerCase().includes(q)) return false;
    return true;
  }).sort((a, b) => a.term.localeCompare(b.term));

  listWrap.innerHTML = '';
  if (!filtered.length) {
    listWrap.innerHTML = '<div class="surface-card caption">No matching ChemE dictionary terms found for this term.</div>';
    return;
  }

  filtered.forEach((d) => {
    const card = document.createElement('div');
    card.className = 'surface-card dict-term-card';
    card.innerHTML = `
      <div class="row-between" style="gap:8px; flex-wrap:wrap;">
        <div class="card-title">${escapeHtmlStr(d.term)}</div>
        <span class="chip-soft">${escapeHtmlStr(d.subj)}</span>
      </div>
      <p class="body-text" style="margin:4px 0 0;">${escapeHtmlStr(d.def)}</p>
      ${d.formula ? `<div class="formula-expr font-mono" style="margin-top:6px;">${escapeHtmlStr(d.formula)}</div>` : ''}
      <div class="row-gap-8" style="margin-top:8px;">
        <button type="button" class="outline-chip-btn btn-xs dict-ask-btn">${iconSvg('sparkles', 12)}<span>Ask Bibble for example</span></button>
      </div>
    `;
    card.querySelector('.dict-ask-btn')?.addEventListener('click', () => {
      openTalkSheet();
      solveBibblePrompt(`Explain "${d.term}" (${d.subj}) in simple terms with a short worked Chemical Engineering example.`);
    });
    listWrap.appendChild(card);
  });
}

function openCalculator(calcId, pushHash = true, prefillValues = null) {
  const calc = CALCULATOR_CATALOG.find((c) => c.id === calcId) || CALCULATOR_CATALOG[0];
  activeCalcId = calc.id;
  activeCalcMode = calc.modes ? calc.modes[0].id : null;

  document.getElementById('calcFormulaChip').textContent = calc.formula || calc.equation || '';
  document.getElementById('calcSubjOverline').textContent = calc.subj || calc.subject || 'ChemE';
  document.getElementById('calcScreenTitle').textContent = calc.name || calc.title || calc.id;
  document.getElementById('calcTipText').textContent = calc.tip || '';

  renderCalculatorForm(calc, prefillValues);
  runActiveCalculator(calc, true);
  navigateTo('calc-detail', { hash: `#calc/${calc.id}`, pushHash });
}

function renderCalculatorForm(calc, prefillValues = null) {
  const wrap = document.getElementById('calcFormContainer');
  wrap.innerHTML = '';

  if (calc.modes) {
    const seg = document.createElement('div');
    seg.className = 'seg-control';
    calc.modes.forEach((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `seg-btn ${activeCalcMode === m.id ? 'is-active' : ''}`;
      b.textContent = m.label;
      b.addEventListener('click', () => {
        activeCalcMode = m.id;
        playFx('tap');
        renderCalculatorForm(calc);
        runActiveCalculator(calc, true);
      });
      seg.appendChild(b);
    });
    wrap.appendChild(seg);
    requestAnimationFrame(() => {
      seg.querySelector('.seg-btn.is-active')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    });
  }

  const fields = calc.modes ? calc.fieldsByMode[activeCalcMode] : calc.fields;
  const grid = document.createElement('div');
  grid.className = 'grid-2-inputs';

  (fields || []).forEach((f) => {
    const fId = f.id || f.key;
    const fType = f.type || 'number';
    const group = document.createElement('div');
    group.className = 'field-group';
    if (f.full) group.style.gridColumn = '1 / -1';
    const inpId = `calc-in-${fId}`;
    const initVal = prefillValues && prefillValues[fId] !== undefined ? prefillValues[fId] : f.value;
    const unitTag = f.unit ? `<span class="input-unit-tag">${f.unit}</span>` : '';
    group.innerHTML = `
      <label for="${inpId}" class="field-label">${f.label}</label>
      <div class="input-with-unit">
        <input id="${inpId}" data-field="${fId}" type="${fType}" step="any" value="${escapeHtmlStr(initVal)}" placeholder="${escapeHtmlStr(f.placeholder || '')}" class="bet-input ${fType === 'number' || calc.id === 'molar' || calc.id === 'balancer' ? 'font-mono' : ''}" ${!f.unit ? 'style="padding-right:14px;"' : ''} />
        ${unitTag}
      </div>
    `;
    group.querySelector('input').addEventListener('input', () => runActiveCalculator(calc, true));
    grid.appendChild(group);
  });
  wrap.appendChild(grid);

  if (calc.presets && calc.presets.length) {
    const row = document.createElement('div');
    row.className = 'chip-scroller';
    calc.presets.forEach((p) => {
      const isObj = typeof p === 'object' && p !== null;
      const targetMode = isObj && p.mode ? p.mode : calc.modes ? calc.modes[0].id : null;
      if (calc.modes && !p.mode && activeCalcMode !== calc.modes[0].id && !calc.presets.some((x) => x?.mode)) {
        return;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'filter-chip';
      b.textContent = isObj ? p.label : p;
      b.addEventListener('click', () => {
        if (calc.modes && targetMode && targetMode !== activeCalcMode) {
          activeCalcMode = targetMode;
          renderCalculatorForm(calc, isObj ? p.values : null);
          runActiveCalculator(calc, false);
          return;
        }
        if (isObj && p.values) {
          Object.entries(p.values).forEach(([k, v]) => {
            const inp = wrap.querySelector(`[data-field="${k}"]`);
            if (inp) inp.value = v;
          });
        } else {
          const inp = wrap.querySelector('[data-field="formula"]') || wrap.querySelector('[data-field="eq"]');
          if (inp) inp.value = p;
        }
        runActiveCalculator(calc, false);
      });
      row.appendChild(b);
    });
    if (row.children.length) wrap.appendChild(row);
  }

  const runBtn = document.createElement('button');
  runBtn.type = 'button';
  runBtn.className = 'btn-secondary';
  runBtn.textContent = 'Calculate';
  runBtn.addEventListener('click', () => runActiveCalculator(calc, false));
  wrap.appendChild(runBtn);
}

function runActiveCalculator(calc, silent = false) {
  const wrap = document.getElementById('calcFormContainer');
  const values = {};
  const inputs = [...wrap.querySelectorAll('[data-field]')];
  inputs.forEach((el) => {
    el.classList.remove('is-invalid');
    values[el.dataset.field] = el.value;
  });

  try {
    const res = calc.solve(values, activeCalcMode);
    const bigNumEl = document.getElementById('calcBigNum');
    bigNumEl.textContent = res.bigNum;
    bigNumEl.style.fontSize = String(res.bigNum || '').length > 14 ? '22px' : '';
    bigNumEl.style.lineHeight = String(res.bigNum || '').length > 14 ? '28px' : '';
    document.getElementById('calcBigUnit').textContent = res.bigUnit;
    document.getElementById('calcSubstEq').textContent = res.equation;
    const bd = document.getElementById('calcBreakdownRow');
    bd.innerHTML = (res.breakdown || []).map((t) => `<span class="breakdown-pill font-mono">${escapeHtmlStr(t)}</span>`).join('');
    lastCalcCopyText = `${calc.name || calc.title}: ${res.bigNum} ${res.bigUnit} (${res.equation})`;
    if (!silent) {
      progress.calcRuns = (progress.calcRuns || 0) + 1;
      recordActivityToday(progress);
      saveProgress(progress);
      awardXp(XP_REWARDS.calcRun);
      const rc = document.getElementById('calcResultCard');
      if (rc) {
        rc.classList.remove('is-flashing');
        void rc.offsetWidth;
        rc.classList.add('is-flashing');
      }
      playFx('chatter', rc);
    }
  } catch (err) {
    lastCalcCopyText = '';
    const isBlankTargetCalc =
      calc.id === 'dilution' || calc.id === 'gas' || (calc.id === 'molar' && activeCalcMode === 'mole');
    const blankCount = inputs.filter((el) => el.value.trim() === '').length;
    const expectsSingleBlank = isBlankTargetCalc && blankCount === 1;
    let markedAny = false;
    inputs.forEach((el) => {
      const raw = el.value.trim();
      if (raw === '') {
        if (!expectsSingleBlank) {
          el.classList.add('is-invalid');
          markedAny = true;
        }
      } else if (el.type === 'number') {
        const num = Number(raw);
        if (!Number.isFinite(num) || (num <= 0 && /positive|> 0|greater than zero|≥ 0|>= 0/i.test(err.message))) {
          el.classList.add('is-invalid');
          markedAny = true;
        }
      }
    });
    if (!markedAny && inputs.length === 1) {
      inputs[0].classList.add('is-invalid');
    }
    const bigNumEl = document.getElementById('calcBigNum');
    bigNumEl.textContent = 'Check input';
    bigNumEl.style.fontSize = '';
    bigNumEl.style.lineHeight = '';
    document.getElementById('calcBigUnit').textContent = '';
    document.getElementById('calcSubstEq').textContent = err.message;
    document.getElementById('calcBreakdownRow').innerHTML = '';
    if (!silent) playFx('panic');
  }
}

document.getElementById('calcCopyResultBtn').addEventListener('click', () => {
  if (!lastCalcCopyText) return;
  if (navigator.clipboard) navigator.clipboard.writeText(lastCalcCopyText).catch(() => {});
  playFx('tap');
  showToast('Result copied to clipboard!');
});

// =========================================================================
// 11. PROGRESS TAB (CALENDAR, BARS, SVG CHART, CHAT HISTORY, AI CARDS, EXAMS, BADGES)
// =========================================================================
function renderSavedAiCards() {
  // Saved Bibble AI flashcards are managed directly in Practice > Smart Flashcards.
  syncLevelAndBadgesUi();
}

function renderProgressScreen() {
  const root = document.getElementById('dashboardRoot');
  if (!root) return;
  syncAllStudyPlans(progress, CURRICULUM);
  renderDashboardView({
    root,
    progress,
    currentTerm,
    currentUser,
    userReviewers: savedReviewers,
    allAttempts: getAllAttempts(),
    missedQuestions: missedQuizItems,
    callbacks: {
      showToast,
      onRefresh: () => renderProgressScreen(),
      onOpenPractice: (seg = 'flashcards', subj = null) => {
        playFx('tap');
        currentPracticeSeg = seg;
        if (subj) practiceModesCtrl?.setSubjectFilter(subj);
        navigateTo('practice');
      },
      onAddExam: () => openExamModal(),
      onDeleteExam: (examId) => {
        progress.exams = (progress.exams || []).filter((x) => x.id !== examId);
        if (!Array.isArray(progress.deletedExamIds)) progress.deletedExamIds = [];
        if (examId && !progress.deletedExamIds.includes(examId)) {
          progress.deletedExamIds = [...progress.deletedExamIds.slice(-79), examId];
        }
        syncAllStudyPlans(progress, CURRICULUM);
        saveProgress(progress);
        playFx('tap');
        renderProgressScreen();
        showToast('Exam removed');
      },
      onOpenLab: (seg = 'experiments') => {
        playFx('tap');
        currentLabSeg = seg;
        navigateTo('lab');
      },
      onOpenLabReport: (run) => {
        playFx('tap');
        virtualLabCtrl?.openSavedLabReport(run);
      },
      onOpenElement: (z) => {
        playFx('tap');
        currentLabSeg = 'periodic';
        navigateTo('lab');
        openElementPopupByZ(z);
      },
      onOpenChatHistory: () => {
        openTalkSheet();
        const drawer = document.getElementById('chatHistoryDrawer');
        if (drawer) {
          drawer.classList.remove('hidden');
          renderChatHistoryViews();
        }
      },
      onSignIn: () => {
        authBtn?.click();
      },
      onSignOut: () => {
        document.getElementById('signOutBtn')?.click();
      },
    },
  });
}

// =========================================================================
// 12. TALK TO BIBBLE (GEMINI AI INSIDE BIBBLE'S WINDOW + FAIRYTOPIA VOICES)
// =========================================================================
const talkSheet = document.getElementById('talkSheet');
const talkBackdrop = document.getElementById('talkBackdrop');
const chatLog = document.getElementById('chatLog');

let serverGeminiReady = false;
let chatHistory = [];
let chatBusy = false;
let activeCameraStream = null;
let activeChatId = `chat_${Date.now()}`;
let activeChatCreatedAt = Date.now();
let activeChatUpdatedAt = 0;
let lastUserPromptText = '';

function formatChatTime(ts) {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

function getMergedChatSessions() {
  const map = new Map();
  [...(cloudChatSessions || []), ...(progress.chatSessions || [])].forEach((s) => {
    if (!s || !s.id || !Array.isArray(s.messages) || !s.messages.length) return;
    const prev = map.get(s.id);
    if (!prev || (s.updatedAt || 0) >= (prev.updatedAt || 0)) {
      map.set(s.id, s);
    }
  });
  return [...map.values()].sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
}

function persistActiveChatSession(incrementCount = false) {
  const compactMsgs = chatHistory
    .filter((m) => m && (m.role === 'user' || m.role === 'model') && String(m.text || '').trim())
    .slice(-40)
    .map((m) => ({
      role: m.role,
      text: String(m.text || '').slice(0, 2500),
      mood: m.mood || 'welcome',
    }));
  if (!compactMsgs.some((m) => m.role === 'user') || !compactMsgs.some((m) => m.role === 'model')) return;

  const firstUser = compactMsgs.find((m) => m.role === 'user')?.text || 'Bibble study chat';
  const cleanTitle = firstUser.replace(/^\[Attached [^\]]+\]\s*/i, '').trim().slice(0, 64) || 'Bibble study chat';
  const now = Math.max(Date.now(), activeChatCreatedAt, activeChatUpdatedAt);
  activeChatUpdatedAt = now;
  const termVal = ALL_TERM_KEYS.includes(currentTerm) ? currentTerm : 'custom';

  const session = {
    id: activeChatId,
    title: cleanTitle,
    term: termVal,
    messages: compactMsgs,
    createdAt: activeChatCreatedAt,
    updatedAt: now,
  };

  progress.chatSessions = [
    session,
    ...(progress.chatSessions || []).filter((s) => s.id !== activeChatId),
  ].slice(0, 25);
  if (incrementCount) {
    progress.chatQuestionsCount = (progress.chatQuestionsCount || 0) + 1;
  }
  saveProgress(progress);

  if (currentUser) {
    setUserDoc('chatSessions', activeChatId, {
      ownerId: currentUser.uid,
      title: session.title,
      term: session.term,
      messages: session.messages,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    }).catch(() => {});
  }

  renderChatHistoryViews();
}

function deleteChatSession(sessionId) {
  progress.chatSessions = (progress.chatSessions || []).filter((s) => s.id !== sessionId);
  cloudChatSessions = (cloudChatSessions || []).filter((s) => s.id !== sessionId);
  saveProgress(progress);
  if (currentUser) {
    removeUserDoc('chatSessions', sessionId).catch(() => {});
  }
  if (activeChatId === sessionId) {
    startFreshChat(true);
  } else {
    renderChatHistoryViews();
  }
  playFx('tap');
  showToast('Chat deleted');
}

function loadChatSession(session) {
  if (!session || !Array.isArray(session.messages)) return;
  activeChatId = session.id;
  activeChatCreatedAt = Number(session.createdAt) || Date.now();
  activeChatUpdatedAt = Number(session.updatedAt || session.createdAt) || 0;
  chatHistory = session.messages.map((m) => ({
    role: m.role === 'model' ? 'model' : 'user',
    text: String(m.text || ''),
    mood: m.mood || 'welcome',
  }));
  chatLog.innerHTML = '';
  let prevUserQ = '';
  chatHistory.forEach((m) => {
    if (m.role === 'user') {
      prevUserQ = m.text;
      appendChat('user', m.text, 'welcome', { silent: true });
    } else {
      appendChat('bibble', m.text, m.mood || 'welcome', { silent: true, questionText: prevUserQ });
    }
  });
  lastUserPromptText = prevUserQ;
  document.getElementById('chatHistoryDrawer')?.classList.add('hidden');
  renderChatHistoryViews();
  openTalkSheet();
  showToast('Resumed study chat');
}

function renderChatHistoryListInto(wrap, sessions, emptyMsg) {
  if (!wrap) return;
  wrap.innerHTML = '';
  if (!sessions.length) {
    wrap.innerHTML = `<div class="caption">${emptyMsg}</div>`;
    return;
  }
  sessions.forEach((s) => {
    const row = document.createElement('div');
    row.className = `history-row ${s.id === activeChatId ? 'is-active' : ''}`;

    const mainBtn = document.createElement('button');
    mainBtn.type = 'button';
    mainBtn.className = 'history-row-main';
    const msgPairs = Math.max(1, Math.ceil((s.messages?.length || 2) / 2));
    mainBtn.innerHTML = `
      <div class="history-title">${escapeHtmlStr(s.title || 'Bibble study chat')}</div>
      <div class="caption">${msgPairs} Q&amp;A · ${formatChatTime(s.updatedAt || s.createdAt)}</div>
    `;
    mainBtn.addEventListener('click', () => loadChatSession(s));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'row-icon-del';
    delBtn.setAttribute('aria-label', 'Delete chat session');
    delBtn.innerHTML = iconSvg('trash', 15);
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteChatSession(s.id);
    });

    row.append(mainBtn, delBtn);
    wrap.appendChild(row);
  });
}

function renderChatHistoryViews() {
  const sessions = getMergedChatSessions();
  renderChatHistoryListInto(
    document.getElementById('chatHistoryList'),
    sessions.slice(0, 15),
    'Your conversations with Bibble auto-save here.'
  );
}

function startFreshChat(withSound = false) {
  activeChatId = `chat_${Date.now()}`;
  activeChatCreatedAt = Date.now();
  activeChatUpdatedAt = 0;
  chatHistory = [];
  lastUserPromptText = '';
  chatLog.innerHTML = '';
  document.getElementById('chatHistoryDrawer')?.classList.add('hidden');
  if (withSound) playFx('giggle');
  appendChat(
    'bibble',
    'Hmp-hmp! Fresh lab notebook ready! Ask me **anything** — ChemE problems, calculus, physics, AutoCAD, attach a file, or snap a photo!',
    'welcome',
    { silent: true, isGreeting: true }
  );
  renderChatHistoryViews();
}

function stopCameraStream() {
  if (activeCameraStream) {
    activeCameraStream.getTracks().forEach((t) => t.stop());
    activeCameraStream = null;
  }
  const vid = document.getElementById('cameraVideo');
  if (vid) vid.srcObject = null;
  document.getElementById('cameraModal')?.classList.add('hidden');
}

function updateAiStatusBadge() {
  const badge = document.getElementById('chatAiBadge');
  const status = document.getElementById('chatStatusText');
  badge.textContent = 'AI';
  badge.classList.toggle('is-live', serverGeminiReady);
  status.textContent = serverGeminiReady ? 'Your ChemE study buddy · Ask anything' : 'Your ChemE study buddy';
}

async function checkGeminiServerStatus() {
  try {
    const r = await fetch('/api/chat/status');
    if (r.ok) {
      const d = await r.json();
      serverGeminiReady = Boolean(d?.configured);
    }
  } catch {
    serverGeminiReady = false;
  }
  updateAiStatusBadge();
}

function openTalkSheet() {
  playFx('hmp');
  talkSheet.classList.add('is-open');
  talkBackdrop.classList.remove('hidden');
  setTimeout(() => document.getElementById('chatInput')?.focus(), 180);
}
function closeTalkSheet() {
  talkSheet.classList.remove('is-open');
  talkBackdrop.classList.add('hidden');
}

document.getElementById('fabBibbleBtn').addEventListener('click', (e) => {
  hopElement(e.currentTarget);
  if (talkSheet.classList.contains('is-open')) {
    playFx('tap');
    closeTalkSheet();
  } else {
    openTalkSheet();
  }
});
document.getElementById('topTalkBtn').addEventListener('click', openTalkSheet);
document.getElementById('sidebarTalkCard')?.addEventListener('click', openTalkSheet);
document.getElementById('closeTalkBtn').addEventListener('click', () => {
  playFx('tap');
  closeTalkSheet();
});
talkBackdrop.addEventListener('click', closeTalkSheet);

// Responsive slot placement: Global Search lives in Desktop top bar (>=1024px) or Mobile Spotlight overlay (<1024px)
const desktopLayoutMq = window.matchMedia('(min-width: 1024px)');
const spotlightModalEl = document.getElementById('spotlightModal');

function openSpotlightModal() {
  if (!spotlightModalEl) return;
  syncResponsiveSlots(false);
  spotlightModalEl.classList.remove('hidden');
  globalSearchCtrl?.open();
  setTimeout(() => document.getElementById('globalSearchInput')?.focus(), 40);
  playFx('tap');
}

function closeSpotlightModal() {
  if (!spotlightModalEl) return;
  spotlightModalEl.classList.add('hidden');
  globalSearchCtrl?.close();
}

document.querySelectorAll('.spotlight-trigger').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    openSpotlightModal();
  });
});
document.getElementById('closeSpotlightModal')?.addEventListener('click', () => {
  playFx('tap');
  closeSpotlightModal();
});
spotlightModalEl?.addEventListener('click', (e) => {
  if (e.target === spotlightModalEl) closeSpotlightModal();
});

function syncResponsiveSlots(isDesktop = desktopLayoutMq.matches) {
  const searchHostEl = document.getElementById('globalSearchHost');
  const searchTarget = document.getElementById(isDesktop ? 'desktopSearchSlot' : 'spotlightSearchSlot');
  if (searchHostEl && searchTarget && searchHostEl.parentElement !== searchTarget) {
    searchTarget.appendChild(searchHostEl);
  }
  if (isDesktop && spotlightModalEl && !spotlightModalEl.classList.contains('hidden')) {
    spotlightModalEl.classList.add('hidden');
  }
}
syncResponsiveSlots();
if (desktopLayoutMq.addEventListener) {
  desktopLayoutMq.addEventListener('change', (e) => syncResponsiveSlots(e.matches));
}

document.getElementById('chatHistoryBtn').addEventListener('click', () => {
  const drawer = document.getElementById('chatHistoryDrawer');
  const willOpen = drawer.classList.contains('hidden');
  drawer.classList.toggle('hidden');
  if (willOpen) renderChatHistoryViews();
  playFx('tap');
});
document.getElementById('chatHistoryNewBtn').addEventListener('click', () => startFreshChat(true));

document.addEventListener('keydown', (e) => {
  const obOpen = !document.getElementById('onboardingModal')?.classList.contains('hidden');
  if (obOpen && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    e.preventDefault();
    if (e.key === 'ArrowRight') document.getElementById('onboardNextBtn')?.click();
    else if (e.key === 'ArrowLeft' && onboardStepIdx > 0) document.getElementById('onboardBackBtn')?.click();
    return;
  }
  if (e.key !== 'Escape') return;
  if (!document.getElementById('spotlightModal')?.classList.contains('hidden')) {
    closeSpotlightModal();
  } else if (!document.getElementById('applePickerModal')?.classList.contains('hidden')) {
    closeApplePicker();
  } else if (!document.getElementById('cameraModal')?.classList.contains('hidden')) {
    stopCameraStream();
  } else if (!document.getElementById('examModal')?.classList.contains('hidden')) {
    document.getElementById('examModal').classList.add('hidden');
  } else if (talkSheet.classList.contains('is-open')) {
    playFx('tap');
    closeTalkSheet();
  } else if (!document.getElementById('timerModal')?.classList.contains('hidden')) {
    document.getElementById('timerModal').classList.add('hidden');
  } else if (!document.getElementById('installModal')?.classList.contains('hidden')) {
    document.getElementById('installModal').classList.add('hidden');
  } else if (!document.getElementById('legalModal')?.classList.contains('hidden')) {
    document.getElementById('legalModal').classList.add('hidden');
  } else if (obOpen) {
    closeOnboardingModal(true);
  }
});

// Clickable Bibble avatar in Talk header cycles her Fairytopia voices & bounces!
const chatPokeSprites = ['welcome', 'celebrate', 'thinking', 'side_eye', 'panic', 'celebrate'];
let chatPokeIdx = 0;
document.getElementById('chatAvatarPokeBtn').addEventListener('click', (e) => {
  chatPokeIdx = (chatPokeIdx + 1) % chatPokeSprites.length;
  const sp = chatPokeSprites[chatPokeIdx];
  document.getElementById('chatBibbleAvatar').src = SPRITES[sp] || SPRITES.welcome;
  hopElement(e.currentTarget);
  playFx('poke', e.currentTarget);
});

// Reset conversation ("New chat")
document.getElementById('chatClearBtn').addEventListener('click', () => startFreshChat(true));

// Safe Markdown + Chemistry/Math LaTeX formatter (escapes all HTML first)
function escapeHtmlStr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLatexExpr(rawEscaped) {
  let s = String(rawEscaped || '').trim();
  // Unwrap \text{...}, \mathrm{...}, \mathbf{...}, \textbf{...}, \ce{...}, \operatorname{...} (nested safe)
  for (let pass = 0; pass < 3; pass++) {
    s = s.replace(/\\(?:text|mathrm|mathbf|textbf|mathit|textit|ce|operatorname)\{([^{}]*)\}/g, '$1');
  }
  // Fractions \frac{a}{b} -> (a)/(b) or a/b
  for (let pass = 0; pass < 3; pass++) {
    s = s.replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, (_, num, den) => {
      const n = num.length > 6 && /[+\-\s]/.test(num) ? `(${num})` : num;
      const d = den.length > 6 && /[+\-\s]/.test(den) ? `(${den})` : den;
      return `${n} / ${d}`;
    });
  }
  // Square roots \sqrt{x} -> √(x)
  s = s.replace(/\\sqrt\{([^{}]+)\}/g, '√($1)');

  // Arrows, operators & Greek letters
  const symbols = [
    [/\\rightleftharpoons/g, '⇌'],
    [/\\longleftrightarrow|\\leftrightarrow|\\iff/g, '↔'],
    [/\\longrightarrow|\\rightarrow|\\to|\\implies/g, '→'],
    [/\\longleftarrow|\\leftarrow/g, '←'],
    [/\\times/g, '×'],
    [/\\cdot/g, '·'],
    [/\\div/g, '÷'],
    [/\\pm/g, '±'],
    [/\\mp/g, '∓'],
    [/\\approx/g, '≈'],
    [/\\neq|\\ne(?![a-zA-Z])/g, '≠'],
    [/\\leq|\\le(?![a-zA-Z])/g, '≤'],
    [/\\geq|\\ge(?![a-zA-Z])/g, '≥'],
    [/\\infty/g, '∞'],
    [/\\circ|\\degree/g, '°'],
    [/\\Delta/g, 'Δ'],
    [/\\Sigma/g, 'Σ'],
    [/\\Omega/g, 'Ω'],
    [/\\alpha/g, 'α'],
    [/\\beta/g, 'β'],
    [/\\gamma/g, 'γ'],
    [/\\delta/g, 'δ'],
    [/\\varepsilon|\\epsilon/g, 'ε'],
    [/\\theta/g, 'θ'],
    [/\\lambda/g, 'λ'],
    [/\\mu/g, 'μ'],
    [/\\pi/g, 'π'],
    [/\\rho/g, 'ρ'],
    [/\\sigma/g, 'σ'],
    [/\\phi|\\varphi/g, 'φ'],
    [/\\omega/g, 'ω'],
    [/\\int/g, '∫'],
    [/\\sum/g, '∑'],
    [/\\partial/g, '∂'],
    [/\\ln(?![a-zA-Z])/g, 'ln'],
    [/\\log(?![a-zA-Z])/g, 'log'],
    [/\\sin(?![a-zA-Z])/g, 'sin'],
    [/\\cos(?![a-zA-Z])/g, 'cos'],
    [/\\tan(?![a-zA-Z])/g, 'tan'],
    [/\\left|\\right/g, ''],
    [/\\[,;:! ]/g, ' '],
    [/\\([%#&_{}])/g, '$1'],
  ];
  for (const [re, rep] of symbols) s = s.replace(re, rep);

  // Subscripts & superscripts: _{12}, _2, ^{2+}, ^2
  s = s.replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>');
  s = s.replace(/_([A-Za-z0-9+\-])/g, '<sub>$1</sub>');
  s = s.replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>');
  s = s.replace(/\^([A-Za-z0-9+\-°])/g, '<sup>$1</sup>');

  // Remove any stray unescaped braces left from grouping
  s = s.replace(/[{}]/g, '');
  return s.replace(/\s{2,}/g, ' ').trim();
}

function formatInlineMd(rawLine) {
  let escaped = escapeHtmlStr(rawLine);

  // Protect inline code spans first, but clean any LaTeX `$...$` wrapped inside backticks!
  const codeSpans = [];
  escaped = escaped.replace(/`([^`]+)`/g, (_, inner) => {
    const idx = codeSpans.length;
    const trimmed = inner.trim();
    if (/^\$\$[\s\S]+\$\$$/.test(trimmed)) {
      codeSpans.push(`<code>${renderLatexExpr(trimmed.slice(2, -2))}</code>`);
    } else if (/^\$[^$]+\$$/.test(trimmed)) {
      codeSpans.push(`<code>${renderLatexExpr(trimmed.slice(1, -1))}</code>`);
    } else if (/\\(?:text|mathrm|ce|rightarrow|leftarrow|rightleftharpoons|times|cdot|Delta|frac|sqrt)/.test(trimmed)) {
      codeSpans.push(`<code>${renderLatexExpr(trimmed.replace(/\$/g, ''))}</code>`);
    } else {
      codeSpans.push(`<code>${inner}</code>`);
    }
    return `@@CODE${idx}@@`;
  });

  // Preserve real escaped currency like \$50
  escaped = escaped.replace(/\\\$(\d)/g, '@@CUR@@$1');
  // Strip other stray escaped dollar signs
  escaped = escaped.replace(/\\\$/g, '');

  // Render inline LaTeX ($$...$$, \(...\), and $...$ — even with surrounding spaces)
  escaped = escaped.replace(/\$\$([^$]+?)\$\$/g, (_, expr) => `<span class="chat-inline-math">${renderLatexExpr(expr)}</span>`);
  escaped = escaped.replace(/\\\((.+?)\\\)/g, (_, expr) => `<span class="chat-inline-math">${renderLatexExpr(expr)}</span>`);
  // Match paired $...$ whenever NOT two currency amounts like "$5 to $10"
  escaped = escaped.replace(/\$([^$\n]+?)\$/g, (full, expr) => {
    if (/^\d[\d,.]*\s+(?:to|and|or|-|–)\s*$/i.test(expr.trim())) return full;
    return `<span class="chat-inline-math">${renderLatexExpr(expr)}</span>`;
  });

  // Catch any stray raw LaTeX commands outside $ delimiters
  if (/\\(?:text|mathrm|ce|rightarrow|leftarrow|rightleftharpoons|times|cdot|Delta|frac|sqrt)/.test(escaped)) {
    escaped = renderLatexExpr(escaped);
  }

  // Strip any leftover orphaned LaTeX `$` delimiters (never strip currency like $10 or $4.50)
  escaped = escaped.replace(/\$(?!\d)/g, '');

  // Bold & italic
  escaped = escaped
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');

  // Restore currency & inline code spans
  escaped = escaped.replace(/@@CUR@@/g, '$');
  escaped = escaped.replace(/@@CODE(\d+)@@/g, (_, idx) => codeSpans[Number(idx)] || '');
  return escaped;
}

function formatChatMarkdown(rawText) {
  const normalized = String(rawText || '').replace(/\r\n/g, '\n');

  // Extract fenced code blocks and display math blocks ($$ ... $$ and \[ ... \])
  const displayBlocks = [];
  let text = normalized.replace(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g, (_, code) => {
    const idx = displayBlocks.length;
    displayBlocks.push(`<pre class="chat-code-block">${escapeHtmlStr(code.trim())}</pre>`);
    return `\n@@BLOCK${idx}@@\n`;
  });
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_, expr) => {
    const idx = displayBlocks.length;
    displayBlocks.push(`<div class="chat-eq-block font-mono">${renderLatexExpr(escapeHtmlStr(expr))}</div>`);
    return `\n@@BLOCK${idx}@@\n`;
  });
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_, expr) => {
    const idx = displayBlocks.length;
    displayBlocks.push(`<div class="chat-eq-block font-mono">${renderLatexExpr(escapeHtmlStr(expr))}</div>`);
    return `\n@@BLOCK${idx}@@\n`;
  });
  // Collapse any multiline inline $...$ (containing a newline) onto one clean line before splitting
  text = text.replace(/\$([^$]{1,220}?\n[^$]{1,220}?)\$/g, (_, expr) => `$${expr.replace(/\s*\n\s*/g, ' ')}$`);

  const lines = text.split('\n');
  let html = '';
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) { html += '</ul>'; inUl = false; }
    if (inOl) { html += '</ol>'; inOl = false; }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }
    const blockMatch = line.match(/^@@BLOCK(\d+)@@$/);
    if (blockMatch) {
      closeLists();
      html += displayBlocks[Number(blockMatch[1])] || '';
      continue;
    }
    if (/^[-*_]{3,}$/.test(line)) {
      closeLists();
      html += '<hr class="chat-md-hr" />';
      continue;
    }
    const headMatch = line.match(/^#{1,4}\s+(.+)/);
    if (headMatch) {
      closeLists();
      html += `<div class="chat-md-heading">${formatInlineMd(headMatch[1])}</div>`;
      continue;
    }
    const ulMatch = line.match(/^[-*•]\s+(.+)/);
    const olMatch = line.match(/^\d+\.\s+(.+)/);
    if (ulMatch) {
      if (inOl) { html += '</ol>'; inOl = false; }
      if (!inUl) { html += '<ul>'; inUl = true; }
      html += `<li>${formatInlineMd(ulMatch[1]).replace(/@@BLOCK(\d+)@@/g, (_, i) => displayBlocks[Number(i)] || '')}</li>`;
    } else if (olMatch) {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (!inOl) { html += '<ol>'; inOl = true; }
      html += `<li>${formatInlineMd(olMatch[1]).replace(/@@BLOCK(\d+)@@/g, (_, i) => displayBlocks[Number(i)] || '')}</li>`;
    } else {
      closeLists();
      html += `<p>${formatInlineMd(line).replace(/@@BLOCK(\d+)@@/g, (_, i) => displayBlocks[Number(i)] || '')}</p>`;
    }
  }
  closeLists();
  return html || `<p>${escapeHtmlStr(rawText)}</p>`;
}

let pendingChatAttachment = null;

function renderChatAttachmentPreview() {
  const wrap = document.getElementById('chatAttachPreview');
  const btn = document.getElementById('chatAttachBtn');
  if (!pendingChatAttachment) {
    wrap.innerHTML = '';
    wrap.classList.add('hidden');
    btn.classList.remove('has-file');
    return;
  }
  btn.classList.add('has-file');
  wrap.classList.remove('hidden');
  wrap.innerHTML = '';

  const chip = document.createElement('div');
  chip.className = 'chat-attach-chip';
  if (pendingChatAttachment.kind === 'image' && pendingChatAttachment.previewUrl) {
    const img = document.createElement('img');
    img.src = pendingChatAttachment.previewUrl;
    img.alt = pendingChatAttachment.name;
    img.className = 'chat-attach-thumb';
    chip.appendChild(img);
  } else {
    const ico = document.createElement('span');
    ico.innerHTML = iconSvg('fileText', 15);
    chip.appendChild(ico);
  }
  const nameEl = document.createElement('span');
  nameEl.className = 'chat-attach-name';
  nameEl.textContent =
    pendingChatAttachment.kind === 'text'
      ? `${pendingChatAttachment.name} · ${(pendingChatAttachment.text.length / 1000).toFixed(1)}k chars`
      : pendingChatAttachment.name;
  chip.appendChild(nameEl);

  const rmBtn = document.createElement('button');
  rmBtn.type = 'button';
  rmBtn.className = 'chat-attach-remove';
  rmBtn.setAttribute('aria-label', 'Remove attached file');
  rmBtn.innerHTML = iconSvg('x', 13);
  rmBtn.addEventListener('click', () => {
    pendingChatAttachment = null;
    document.getElementById('chatFileInput').value = '';
    renderChatAttachmentPreview();
    playFx('tap');
  });
  chip.appendChild(rmBtn);
  wrap.appendChild(chip);
}

async function compressImageToAttachment(fileOrBlob, fileName = 'camera-photo.jpg') {
  const rawUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image.'));
    reader.readAsDataURL(fileOrBlob);
  });

  // Resize large camera photos (e.g. 12MP phone shots) to max 1600px JPEG for fast upload
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = rawUrl;
    });
    const maxDim = 1600;
    let { width, height } = img;
    if (width > maxDim || height > maxDim || fileOrBlob.size > 1.5 * 1024 * 1024) {
      const scale = Math.min(1, maxDim / Math.max(width, height));
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      const jpegUrl = canvas.toDataURL('image/jpeg', 0.86);
      return {
        kind: 'image',
        name: fileName,
        mimeType: 'image/jpeg',
        base64: jpegUrl.split(',')[1] || '',
        previewUrl: jpegUrl,
      };
    }
  } catch {}

  return {
    kind: 'image',
    name: fileName,
    mimeType: fileOrBlob.type || 'image/jpeg',
    base64: rawUrl.includes(',') ? rawUrl.split(',')[1] : '',
    previewUrl: rawUrl,
  };
}

async function handleSelectedChatFile(file, sourceBtn) {
  if (!file) return;
  try {
    if (/^image\//i.test(file.type)) {
      if (file.size > 15 * 1024 * 1024) {
        showToast('Photo is too large (max 15 MB).');
        playFx('side_eye');
        return;
      }
      showToast('Preparing photo...');
      pendingChatAttachment = await compressImageToAttachment(file, file.name || 'photo.jpg');
      pendingChatAttachment.rawFile = file;
      renderChatAttachmentPreview();
      playFx('berry', sourceBtn);
      showToast(`Photo ready: ${pendingChatAttachment.name}`);
      document.getElementById('chatInput')?.focus();
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast('File is too large (max 10 MB).');
      playFx('side_eye');
      return;
    }
    showToast(`Reading ${file.name}...`);
    let extracted = { fileName: file.name, text: '' };
    try {
      extracted = await extractTextFromFile(file);
    } catch (extErr) {
      // Allow attaching .docx/.pdf even if text extraction fails so converter tools still work!
      if (!/\.(docx|pdf)$/i.test(file.name)) throw extErr;
    }
    pendingChatAttachment = {
      kind: 'text',
      name: extracted.fileName || file.name,
      text: extracted.text || '',
      rawFile: file,
    };
    renderChatAttachmentPreview();
    playFx('berry', sourceBtn);
    showToast(`Attached ${file.name} — ask Bibble anything or say "convert to PDF"!`);
    document.getElementById('chatInput')?.focus();
  } catch (err) {
    showToast(err?.message || 'Could not read that file.');
    playFx('side_eye');
  }
}

const activeBlobUrls = [];
function trackBlobUrl(blob) {
  const url = URL.createObjectURL(blob);
  activeBlobUrls.push(url);
  if (activeBlobUrls.length > 20) {
    const old = activeBlobUrls.shift();
    try { URL.revokeObjectURL(old); } catch {}
  }
  return url;
}
window.addEventListener('beforeunload', () => {
  activeBlobUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch {} });
});

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return url;
}

// Convert WebP/HEIC/other browser-decodable images into JPEG so Photo -> PDF always succeeds
async function normalizeImageFileToJpeg(file) {
  if (!file) return file;
  if (/^image\/(png|jpeg|jpg)$/i.test(file.type || '')) return file;
  try {
    const bmp = await createImageBitmap(file);
    const maxDim = 2200;
    const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bmp.width * scale));
    canvas.height = Math.max(1, Math.round(bmp.height * scale));
    canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close?.();
    const jpegBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!jpegBlob) return file;
    const base = (file.name || 'photo').replace(/\.[^.]+$/, '');
    return new File([jpegBlob], `${base}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

async function runBibbleConverterTool(toolKey, fileOrFiles) {
  const endpointMap = {
    'docx-to-pdf': {
      url: '/api/tools/docx-to-pdf',
      label: 'Word → Rich PDF',
      ext: '.pdf',
      expectMime: 'application/pdf',
    },
    'pdf-to-docx': {
      url: '/api/tools/pdf-to-docx',
      label: 'PDF → Word (Layout)',
      ext: '.docx',
      mode: 'layout',
      expectMime: 'wordprocessingml',
    },
    'pdf-to-docx-ai': {
      url: '/api/tools/pdf-to-docx',
      label: 'PDF → Word (AI Smart)',
      ext: '.docx',
      mode: 'ai',
      expectMime: 'wordprocessingml',
    },
    'image-to-pdf': {
      url: '/api/tools/image-to-pdf',
      label: 'Photos → PDF',
      ext: '.pdf',
      expectMime: 'application/pdf',
    },
  };
  const cfg = endpointMap[toolKey];
  const files = Array.isArray(fileOrFiles) ? fileOrFiles.filter(Boolean) : fileOrFiles ? [fileOrFiles] : [];
  if (!cfg || !files.length || chatBusy) return;

  chatBusy = true;
  const sendBtn = document.getElementById('chatSendBtn');
  if (sendBtn) sendBtn.disabled = true;
  const thinkingEl = appendThinkingRow();
  const ctrl = new AbortController();
  const tId = setTimeout(() => ctrl.abort(), toolKey === 'pdf-to-docx-ai' ? 45000 : 25000);

  try {
    const fd = new FormData();
    if (toolKey === 'image-to-pdf') {
      const normalized = await Promise.all(files.slice(0, 15).map(normalizeImageFileToJpeg));
      normalized.forEach((f) => fd.append('files', f));
    } else {
      fd.append('file', files[0]);
      if (cfg.mode) fd.append('mode', cfg.mode);
    }

    const res = await fetch(cfg.url, { method: 'POST', body: fd, signal: ctrl.signal });
    const cType = String(res.headers.get('Content-Type') || '').toLowerCase();
    if (!res.ok) {
      const errJson = cType.includes('json') ? await res.json().catch(() => ({})) : {};
      throw new Error(errJson?.error || `Could not run ${cfg.label} right now (HTTP ${res.status}).`);
    }
    // Guard against static hosting SPA rewrites returning 200 text/html!
    if (cType.includes('text/html') || !cType.includes(cfg.expectMime)) {
      throw new Error('Document conversion requires the StudyBibble Cloud Run server (not available on static-only hosting).');
    }

    const blob = await res.blob();
    const outName =
      res.headers.get('X-Converted-Filename') ||
      `${files[0].name.replace(/\.[^.]+$/, '')}${cfg.ext}`;
    const engineUsed = res.headers.get('X-Conversion-Engine') || '';
    const pagesHeader = res.headers.get('X-Converted-Pages') || '';
    const sizeKb = Math.max(1, Math.round(blob.size / 1024));
    thinkingEl.remove();

    const dlUrl = trackBlobUrl(blob);
    const engineNote =
      engineUsed === 'ai'
        ? 'AI Smart Reconstruct (tables, headings & equations)'
        : engineUsed === 'layout'
          ? 'Layout-Preserved Word (headings, tables & pages)'
          : pagesHeader
            ? `${pagesHeader} page${pagesHeader === '1' ? '' : 's'} · A4 PDF`
            : cfg.label;
    const srcLabel = files.length > 1 ? `${files.length} photos` : files[0].name;

    appendChat(
      'bibble',
      `Yip-a-loo! Converted **${srcLabel}** using **${cfg.label}** — your formatted file **${outName}** (${sizeKb} KB) is ready below!`,
      'celebrate',
      {
        fxKey: 'berry',
        noActions: true,
        downloadCard: { url: dlUrl, filename: outName, meta: `${engineNote} · ${sizeKb} KB` },
      }
    );
    const autoA = document.createElement('a');
    autoA.href = dlUrl;
    autoA.download = outName;
    document.body.appendChild(autoA);
    autoA.click();
    autoA.remove();
    showToast(`Downloaded ${outName}!`);
  } catch (err) {
    thinkingEl.remove();
    const msg = err?.name === 'AbortError' ? 'Conversion timed out. Try a smaller file or Layout mode.' : err?.message || 'Conversion failed.';
    appendChat('bibble', `Hmp-hmp! ${msg}`, 'panic', {
      fxKey: 'side_eye',
      noActions: true,
    });
  } finally {
    clearTimeout(tId);
    chatBusy = false;
    if (sendBtn) sendBtn.disabled = false;
  }
}

async function exportTextToDocument(format, text, title = 'StudyBibble Answer') {
  const isDocx = format === 'docx';
  const url = isDocx ? '/api/tools/text-to-docx' : '/api/tools/text-to-pdf';
  const expectMime = isDocx ? 'wordprocessingml' : 'application/pdf';
  const fallbackName = isDocx ? 'studybibble-notes.docx' : 'studybibble-notes.pdf';
  try {
    showToast(isDocx ? 'Building formatted Word (.docx)...' : 'Building clean PDF...');
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, text }),
    });
    const cType = String(res.headers.get('Content-Type') || '').toLowerCase();
    if (!res.ok) {
      const errJson = cType.includes('json') ? await res.json().catch(() => ({})) : {};
      throw new Error(errJson?.error || `Could not generate ${isDocx ? 'Word document' : 'PDF'}.`);
    }
    if (cType.includes('text/html') || !cType.includes(expectMime)) {
      throw new Error('Export requires the StudyBibble server (unavailable on static-only hosting).');
    }
    const blob = await res.blob();
    const outName = res.headers.get('X-Converted-Filename') || fallbackName;
    triggerBlobDownload(blob, outName);
    playFx('berry');
    showToast(`Downloaded ${outName}!`);
  } catch (err) {
    showToast(err?.message || 'Could not build document.');
    playFx('side_eye');
  }
}

async function exportTextToPdf(text, title = 'StudyBibble Answer') {
  return exportTextToDocument('pdf', text, title);
}

let pendingToolMode = null;
const chatToolsPopover = document.getElementById('chatToolsPopover');
const chatToolFileInput = document.getElementById('chatToolFileInput');

document.getElementById('chatToolsBtn')?.addEventListener('click', () => {
  playFx('tap');
  chatToolsPopover?.classList.toggle('hidden');
});
document.getElementById('chatToolsCloseBtn')?.addEventListener('click', () => {
  chatToolsPopover?.classList.add('hidden');
});
chatToolsPopover?.querySelectorAll('[data-chat-tool]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const tool = btn.dataset.chatTool;
    chatToolsPopover.classList.add('hidden');
    playFx('tap');
    if (tool === 'reply-to-pdf' || tool === 'reply-to-docx') {
      const lastModel = [...chatHistory].reverse().find((m) => m.role === 'model' && m.text);
      if (!lastModel) {
        showToast('Ask Bibble a question first to export the answer!');
        return;
      }
      await exportTextToDocument(tool === 'reply-to-docx' ? 'docx' : 'pdf', lastModel.text, lastUserPromptText || 'StudyBibble Notes');
      return;
    }
    pendingToolMode = tool;
    if (chatToolFileInput) {
      chatToolFileInput.multiple = tool === 'image-to-pdf';
      chatToolFileInput.accept =
        tool === 'docx-to-pdf'
          ? '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          : tool === 'pdf-to-docx' || tool === 'pdf-to-docx-ai'
            ? '.pdf,application/pdf'
            : 'image/png,image/jpeg,image/webp';
      chatToolFileInput.click();
    }
  });
});

chatToolFileInput?.addEventListener('change', async (e) => {
  const picked = Array.from(e.target.files || []);
  e.target.value = '';
  const tool = pendingToolMode;
  pendingToolMode = null;
  if (!picked.length || !tool) return;
  const desc = picked.length > 1 ? `${picked.length} photos` : picked[0].name;
  appendChat('user', `Convert ${desc} (${tool.replace(/-/g, ' ')})`, 'welcome');
  await runBibbleConverterTool(tool, tool === 'image-to-pdf' ? picked : picked[0]);
});

document.getElementById('chatAttachBtn').addEventListener('click', () => {
  chatToolsPopover?.classList.add('hidden');
  playFx('tap');
  document.getElementById('chatFileInput').click();
});

document.getElementById('chatFileInput').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  await handleSelectedChatFile(file, document.getElementById('chatAttachBtn'));
});

document.getElementById('chatCameraInput').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  await handleSelectedChatFile(file, document.getElementById('chatCameraBtn'));
});

// Camera button: native rear camera on phones/tablets, live webcam capture modal on desktop
document.getElementById('chatCameraBtn').addEventListener('click', async () => {
  playFx('tap');
  const isTouchPhone = window.matchMedia('(pointer: coarse)').matches;
  if (isTouchPhone || !navigator.mediaDevices?.getUserMedia) {
    document.getElementById('chatCameraInput').click();
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
      audio: false,
    });
    activeCameraStream = stream;
    const vid = document.getElementById('cameraVideo');
    vid.srcObject = stream;
    document.getElementById('cameraModal').classList.remove('hidden');
  } catch {
    // No webcam or permission declined -> gracefully open image picker
    document.getElementById('chatCameraInput').click();
  }
});

document.getElementById('closeCameraModal').addEventListener('click', stopCameraStream);
document.getElementById('cameraModal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) stopCameraStream();
});
document.getElementById('cameraFallbackBtn').addEventListener('click', () => {
  stopCameraStream();
  document.getElementById('chatCameraInput').click();
});
document.getElementById('cameraSnapBtn').addEventListener('click', async () => {
  const vid = document.getElementById('cameraVideo');
  if (!vid || !vid.videoWidth) return;
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(vid.videoWidth, vid.videoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vid.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(vid.videoHeight * scale));
  canvas.getContext('2d').drawImage(vid, 0, 0, canvas.width, canvas.height);
  const jpegUrl = canvas.toDataURL('image/jpeg', 0.88);
  const fname = `camera-${new Date().toTimeString().slice(0, 5).replace(':', '')}.jpg`;
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  const rawFile = blob ? new File([blob], fname, { type: 'image/jpeg' }) : null;
  stopCameraStream();
  pendingChatAttachment = {
    kind: 'image',
    name: fname,
    mimeType: 'image/jpeg',
    base64: jpegUrl.split(',')[1] || '',
    previewUrl: jpegUrl,
    rawFile,
  };
  renderChatAttachmentPreview();
  playFx('berry', document.getElementById('chatCameraBtn'));
  showToast('Photo snapped! Ask Bibble to solve it or say "convert to PDF".');
  document.getElementById('chatInput')?.focus();
});

function appendChat(sender, text, moodKey = 'welcome', opts = {}) {
  const row = document.createElement('div');
  row.className = `chat-row ${sender === 'user' ? 'is-user' : 'is-bibble'}`;
  if (sender !== 'user') {
    const av = document.createElement('img');
    av.className = 'chat-row-avatar';
    av.src = SPRITES[moodKey] || SPRITES.welcome;
    av.alt = 'Bibble';
    row.appendChild(av);
    const headerAv = document.getElementById('chatBibbleAvatar');
    headerAv.src = SPRITES[moodKey] || SPRITES.welcome;
    document.getElementById('fabBibbleImg').src = SPRITES[moodKey] || SPRITES.welcome;
    if (!opts.silent) hopElement(document.getElementById('chatAvatarPokeBtn'));
  }

  const wrap = document.createElement('div');
  wrap.className = 'chat-bubble-wrap';

  const bubble = document.createElement('div');
  bubble.className = 'chat-bubble';
  if (sender === 'user') {
    if (opts.attachment) {
      const attBadge = document.createElement('div');
      attBadge.className = 'chat-msg-attachment';
      if (opts.attachment.kind === 'image' && opts.attachment.previewUrl) {
        const im = document.createElement('img');
        im.src = opts.attachment.previewUrl;
        im.alt = opts.attachment.name;
        attBadge.appendChild(im);
      } else {
        const ic = document.createElement('span');
        ic.innerHTML = iconSvg('fileText', 14);
        attBadge.appendChild(ic);
      }
      const nm = document.createElement('span');
      nm.textContent = opts.attachment.name;
      attBadge.appendChild(nm);
      bubble.appendChild(attBadge);
    }
    const txtDiv = document.createElement('div');
    txtDiv.textContent = text;
    bubble.appendChild(txtDiv);
    wrap.appendChild(bubble);
  } else {
    bubble.innerHTML = formatChatMarkdown(text);
    if (opts.downloadCard) {
      const dl = document.createElement('a');
      dl.className = 'chat-download-card';
      dl.href = opts.downloadCard.url;
      dl.download = opts.downloadCard.filename;
      dl.innerHTML = `
        <span class="icon-tile tint-orchid">${iconSvg('fileText', 16)}</span>
        <span class="min-w-0 flex-1">
          <strong>${escapeHtmlStr(opts.downloadCard.filename)}</strong>
          <small>${escapeHtmlStr(opts.downloadCard.meta || 'Tap to download')}</small>
        </span>
        <span class="chip-soft">Download</span>
      `;
      bubble.appendChild(dl);
    }
    wrap.appendChild(bubble);

    if (!opts.isGreeting && !opts.noActions) {
      const actions = document.createElement('div');
      actions.className = 'chat-reply-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'chat-mini-btn';
      copyBtn.innerHTML = `${iconSvg('copy', 12)}<span>Copy</span>`;
      copyBtn.addEventListener('click', () => {
        const plain = bubble.innerText || text;
        if (navigator.clipboard) navigator.clipboard.writeText(plain).catch(() => {});
        playFx('tap');
        showToast("Copied Bibble's reply!");
      });

      const saveBtn = document.createElement('button');
      saveBtn.type = 'button';
      saveBtn.className = 'chat-mini-btn';
      const promptQ = opts.questionText || lastUserPromptText || 'Bibble study note';
      const alreadySaved = (progress.aiFlashcards || []).some((c) => c.a === text.slice(0, 1200));
      if (alreadySaved) {
        saveBtn.classList.add('is-saved');
        saveBtn.innerHTML = `${iconSvg('check', 12)}<span>Saved</span>`;
      } else {
        saveBtn.innerHTML = `${iconSvg('bookmarkPlus', 12)}<span>Save card</span>`;
      }
      saveBtn.addEventListener('click', () => {
        if (saveBtn.classList.contains('is-saved')) {
          showToast('Already in Saved Bibble flashcards!');
          return;
        }
        const cardObj = {
          id: `aic_${Date.now()}`,
          q: String(promptQ).replace(/^\[Attached [^\]]+\]\s*/i, '').trim().slice(0, 180) || 'Bibble study note',
          a: String(text || '').slice(0, 1200),
          subj: activeSubject?.code || CURRICULUM[currentTerm]?.name || 'ChemE',
          createdAt: Date.now(),
        };
        progress.aiFlashcards = [cardObj, ...(progress.aiFlashcards || [])].slice(0, 50);
        saveProgress(progress);
        saveBtn.classList.add('is-saved');
        saveBtn.innerHTML = `${iconSvg('check', 12)}<span>Saved</span>`;
        playFx('berry', saveBtn);
        renderSavedAiCards();
        showToast('Saved to Practice → Smart Flashcards!');
      });

      const docxBtn = document.createElement('button');
      docxBtn.type = 'button';
      docxBtn.className = 'chat-mini-btn';
      docxBtn.innerHTML = `${iconSvg('book', 12)}<span>Word</span>`;
      docxBtn.addEventListener('click', () => {
        exportTextToDocument('docx', text || bubble.innerText || '', String(promptQ).slice(0, 80) || 'StudyBibble Answer');
      });

      const pdfBtn = document.createElement('button');
      pdfBtn.type = 'button';
      pdfBtn.className = 'chat-mini-btn';
      pdfBtn.innerHTML = `${iconSvg('fileText', 12)}<span>PDF</span>`;
      pdfBtn.addEventListener('click', () => {
        exportTextToPdf(text || bubble.innerText || '', String(promptQ).slice(0, 80) || 'StudyBibble Answer');
      });

      actions.append(copyBtn, saveBtn, docxBtn, pdfBtn);
      wrap.appendChild(actions);
    }
  }

  row.appendChild(wrap);
  chatLog.appendChild(row);
  chatLog.scrollTop = chatLog.scrollHeight;
  if (sender !== 'user' && !opts.silent) {
    playFx(opts.fxKey || moodKey);
  }
}

function appendThinkingRow() {
  const row = document.createElement('div');
  row.className = 'chat-row is-bibble';
  row.id = 'chatThinkingRow';
  row.innerHTML = `
    <img class="chat-row-avatar is-bibble-hop" src="${SPRITES.thinking}" alt="Bibble thinking" />
    <div class="chat-thinking-bubble">
      <svg class="thinking-flask-svg" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M12 5h8M14 5v7L7.2 24.4A2.5 2.5 0 0 0 9.4 28h13.2a2.5 2.5 0 0 0 2.2-3.6L18 12V5" stroke="#A11E5A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M9.8 21h12.4l2.1 3.9a1.4 1.4 0 0 1-1.2 2.1H8.9a1.4 1.4 0 0 1-1.2-2.1L9.8 21z" fill="#D6337D" opacity="0.35" />
        <circle class="flask-b1" cx="14" cy="23" r="1.8" fill="#D6337D" />
        <circle class="flask-b2" cx="18.2" cy="21.5" r="1.5" fill="#7AC6D8" />
        <circle class="flask-b3" cx="16" cy="18.5" r="1.3" fill="#A11E5A" />
      </svg>
      <span>Bibble is mixing up an answer...</span>
    </div>
  `;
  chatLog.appendChild(row);
  chatLog.scrollTop = chatLog.scrollHeight;
  return row;
}

function buildBibbleContext() {
  const uploadedSummary = savedReviewers
    .slice(0, 4)
    .map((r) => `- ${r.title} (${r.subjectCode}): ${(r.keyConcepts || []).slice(0, 4).map((c) => c.term).join(', ')}`)
    .join('\n');
  return {
    studentName: getUserFirstName(currentUser) || '',
    term: CURRICULUM[currentTerm]?.name || currentTerm,
    activeSubject: activeSubject ? `${activeSubject.code} — ${activeSubject.title}` : '',
    uploadedSummary,
  };
}

function detectReplyMood(replyText) {
  const lower = String(replyText || '').toLowerCase();
  if (/yip-a-loo|great job|congrats|correct|solved|voilà|exact/.test(lower)) return { sprite: 'celebrate', fx: 'sparkle' };
  if (/careful|watch out|mistake|don't forget|warning/.test(lower)) return { sprite: 'side_eye', fx: 'chatter' };
  if (/break|rest|sleep|hydrate|tired/.test(lower)) return { sprite: 'sleepy', fx: 'sleepy' };
  if (/formula|step 1|calculate|equation|molar|integral|derivative/.test(lower)) return { sprite: 'thinking', fx: 'sparkle' };
  return { sprite: 'welcome', fx: 'sparkle' };
}

function tryLocalBibbleSolver(raw) {
  const q = raw.trim().toLowerCase();

  // Molar mass solver
  const mmMatch = raw.trim().match(/(?:molar\s*mass|molecular\s*weight|mw|mm)\s*(?:of\s*)?([A-Z][A-Za-z0-9()·*.\[\]]+)/i);
  if (mmMatch) {
    try {
      const res = computeMolarMass(mmMatch[1]);
      const top = res.breakdown.map((b) => `${b.element} ${b.percent.toFixed(1)}%`).join(', ');
      return { text: `Molar mass of **${res.formula}** = \`${res.molarMass.toFixed(3)} g/mol\` (${top}).`, mood: 'celebrate' };
    } catch {}
  }

  // Quadratic solver
  const quadMatch = q.replace(/\s+/g, '').match(/([+-]?\d*\.?\d*)x\^2([+-]\d*\.?\d*)x([+-]\d+\.?\d*)=0/);
  if (quadMatch) {
    const a = quadMatch[1] === '' || quadMatch[1] === '+' ? 1 : quadMatch[1] === '-' ? -1 : parseFloat(quadMatch[1]);
    const b = quadMatch[2] === '+' ? 1 : quadMatch[2] === '-' ? -1 : parseFloat(quadMatch[2]);
    const c = parseFloat(quadMatch[3]);
    const d = b * b - 4 * a * c;
    if (d >= 0) {
      const r1 = (-b + Math.sqrt(d)) / (2 * a);
      const r2 = (-b - Math.sqrt(d)) / (2 * a);
      return { text: `Discriminant \`Δ = ${d}\`. Roots: \`x = ${r1.toFixed(3)}\` and \`x = ${r2.toFixed(3)}\`!`, mood: 'celebrate' };
    }
    return { text: `Discriminant \`Δ = ${d} < 0\`, so there are 2 complex roots.`, mood: 'thinking' };
  }

  // BMI solver
  const bmiMatch = q.match(/bmi.*?([0-9]*\.?[0-9]+)\s*kg.*?([0-9]*\.?[0-9]+)\s*m/);
  if (bmiMatch) {
    const kg = parseFloat(bmiMatch[1]);
    const m = parseFloat(bmiMatch[2]);
    return { text: `BMI = \`${kg} / (${m})² = ${(kg / (m * m)).toFixed(1)} kg/m²\`!`, mood: 'celebrate' };
  }

  // Uploaded reviewers search
  for (const rev of savedReviewers) {
    for (const c of rev.keyConcepts || []) {
      if (c.term.length >= 4 && q.includes(c.term.toLowerCase())) {
        return { text: `From your uploaded **${rev.title}** (${rev.subjectCode}): **${c.term}** — ${c.definition}`, mood: 'celebrate' };
      }
    }
  }

  // Weak acid pH
  const phMatch = q.match(/ph.*?([0-9]*\.?[0-9]+)\s*m/);
  if (q.includes('ph') && (q.includes('acetic') || phMatch)) {
    const c0 = phMatch ? parseFloat(phMatch[1]) : 0.1;
    const ka = 1.8e-5;
    const h = (-ka + Math.sqrt(ka * ka + 4 * ka * c0)) / 2;
    const ph = -Math.log10(h);
    return { text: `For **${c0} M** acetic acid (\`Ka = 1.8×10⁻⁵\`): \`[H⁺] = ${h.toExponential(2)} M\` → **pH = ${ph.toFixed(2)}**!`, mood: 'celebrate' };
  }

  // Projectile
  const projMatch = q.match(/([0-9]*\.?[0-9]+)\s*m\/s.*?([0-9]*\.?[0-9]+)/);
  if (q.includes('projectile') || q.includes('range')) {
    const v0 = projMatch ? parseFloat(projMatch[1]) : 20;
    const deg = projMatch ? parseFloat(projMatch[2]) : 30;
    const rad = (deg * Math.PI) / 180;
    const R = (v0 * v0 * Math.sin(2 * rad)) / 9.81;
    const H = (v0 * v0 * Math.sin(rad) ** 2) / (2 * 9.81);
    const T = (2 * v0 * Math.sin(rad)) / 9.81;
    return { text: `At \`v₀ = ${v0} m/s, θ = ${deg}°\`: Range \`R = ${R.toFixed(2)} m\`, Max Height \`H = ${H.toFixed(2)} m\`, Flight \`T = ${T.toFixed(2)} s\`.`, mood: 'celebrate' };
  }

  if (q.includes('limiting')) return { text: 'The **limiting reagent** is the reactant consumed first—it sets the theoretical yield. Always convert masses to moles before comparing mole ratios!', mood: 'thinking' };
  if (q.includes('chain rule') || q.includes('derivative')) return { text: '**Chain Rule (MATH1-T):** `d/dx [f(g(x))] = f\'(g(x)) · g\'(x)`. Differentiate outside, keep inside, multiply by inner derivative!', mood: 'thinking' };
  if (q.includes('buffer')) return { text: 'A **buffer** pairs a weak acid with its conjugate base (`CH₃COOH / CH₃COONa`) to resist pH shifts: `pH = pKa + log₁₀([A⁻]/[HA])`.', mood: 'welcome' };
  if (q.includes('beer') || q.includes('lambert')) return { text: '**Beer–Lambert Law (ACHE2A-T):** `A = ε·b·c`, and `A = 2 − log₁₀(%T)`.', mood: 'thinking' };

  const chemMatch = q.match(/c(\d+)h(\d+)/i);
  if (q.includes('ihd') || q.includes('unsaturation') || chemMatch) {
    const C = chemMatch ? parseInt(chemMatch[1], 10) : 6;
    const H = chemMatch ? parseInt(chemMatch[2], 10) : 6;
    const ihd = (2 * C + 2 - H) / 2;
    return { text: `For **C${C}H${H}**: \`IHD = (2(${C}) + 2 − ${H})/2 = ${ihd}\` (each unit = 1 ring or 1 π bond).`, mood: 'celebrate' };
  }
  if (q.includes('bcc') || q.includes('fcc') || q.includes('crystal')) return { text: '**FMSE Crystal Check:** BCC = 2 atoms/cell (`APF 0.68`), FCC = 4 atoms/cell (`APF 0.74` close-packed).', mood: 'thinking' };
  if (q.includes('autocad') || q.includes('cad')) return { text: '**AutoCAD Lab essentials:** `L` (Line), `PL` (Pline), `O` (Offset), `TR` (Trim), `F` (Fillet), `MI` (Mirror), `F3` (OSNAP), `F8` (ORTHO).', mood: 'thinking' };

  // Search all 19 subject study packs
  const keywords = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !['what', 'explain', 'tell', 'about', 'define', 'calculate', 'find', 'give', 'with', 'from'].includes(w));
  if (keywords.length) {
    for (const [code, pack] of Object.entries(SUBJECT_PACKS)) {
      for (const wp of pack.workedProblems || []) {
        if (keywords.some((kw) => `${wp.title} ${wp.problem}`.toLowerCase().includes(kw))) {
          return { text: `From **${code}** (${wp.title}): ${wp.problem} → ${(wp.steps || []).slice(-1)[0] || ''}`, mood: 'thinking' };
        }
      }
      for (const card of pack.extraCards || []) {
        if (keywords.some((kw) => `${card.q} ${card.a}`.toLowerCase().includes(kw))) {
          return { text: `From **${code}**: ${card.q} — ${card.a}`, mood: 'thinking' };
        }
      }
    }
  }
  return null;
}

async function solveBibblePrompt(raw, attachedOverride = null) {
  const att = attachedOverride || pendingChatAttachment;
  const trimmed = raw.trim() || (att ? `Please analyze and explain this attached file (${att.name}).` : '');
  const q = trimmed.toLowerCase();
  if (!trimmed || chatBusy) return;

  // Clear pending attachment UI immediately once sent
  if (!attachedOverride && pendingChatAttachment) {
    pendingChatAttachment = null;
    document.getElementById('chatFileInput').value = '';
    renderChatAttachmentPreview();
  }

  lastUserPromptText = trimmed;
  appendChat('user', trimmed, 'welcome', { attachment: att });
  recordActivityToday(progress);

  // Natural-language built-in Bibble Document Studio triggers (avoid hijacking "how do I..." questions)
  const isHowQuestion = /^(how|why|what|can you explain|summarize|explain)\b/i.test(q);
  const wantsPdf = !isHowQuestion && /\b(to pdf|as pdf|into pdf|make pdf|convert.*pdf|export.*pdf)\b/i.test(q);
  const wantsWord = !isHowQuestion && /\b(to word|to docx|as docx|into word|convert.*word|convert.*docx|export.*word|export.*docx)\b/i.test(q);
  const wantsAiWord = /\b(ai|ocr|smart|scan|scanned|rich|table|equation)\b/i.test(q);
  if (att?.rawFile && wantsPdf && /\.docx$/i.test(att.name || '')) {
    await runBibbleConverterTool('docx-to-pdf', att.rawFile);
    return;
  }
  if (att?.rawFile && wantsWord && /\.pdf$/i.test(att.name || '')) {
    await runBibbleConverterTool(wantsAiWord ? 'pdf-to-docx-ai' : 'pdf-to-docx', att.rawFile);
    return;
  }
  if (att?.rawFile && wantsPdf && att.kind === 'image') {
    await runBibbleConverterTool('image-to-pdf', att.rawFile);
    return;
  }
  if (!att && /\b(export|save|convert).*(reply|answer).*(word|docx)\b/i.test(q)) {
    const lastModel = [...chatHistory].reverse().find((m) => m.role === 'model' && m.text);
    if (lastModel) {
      await exportTextToDocument('docx', lastModel.text, lastUserPromptText || 'StudyBibble Notes');
      return;
    }
  }
  if (!att && !isHowQuestion && /\b(word to pdf|docx to pdf|convert word|pdf to word|convert pdf)\b/i.test(q)) {
    chatToolsPopover?.classList.remove('hidden');
    appendChat(
      'bibble',
      'Yip-a-loo! I opened **Bibble Document Studio** right below! Choose **PDF → Word** (Layout or AI Smart OCR), **Word → PDF**, **Photos → PDF**, or **Reply → Word / PDF**.',
      'celebrate',
      { fxKey: 'berry', noActions: true }
    );
    return;
  }

  // Instant app-navigation commands (only when no file is attached)
  if (!att && (q === 'upload' || q.includes('open upload') || q.includes('upload notes'))) {
    appendChat('bibble', 'Opening **Upload & Study**! Drop a PDF, DOCX or notes to generate flashcards and a quiz.', 'celebrate', { fxKey: 'berry', noActions: true });
    closeTalkSheet();
    navigateTo('upload');
    return;
  }
  if (!att && (q === 'quiz me' || q === 'quiz me!' || q.includes('open quiz'))) {
    appendChat('bibble', 'Yip-a-loo! Opening **Practice** quizzes for your term right now!', 'celebrate', { noActions: true });
    closeTalkSheet();
    navigateTo('practice');
    return;
  }

  // Strip local previewUrl before putting into API history payload
  const apiAtt = att
    ? att.kind === 'image'
      ? { kind: 'image', name: att.name, mimeType: att.mimeType, base64: att.base64 }
      : { kind: 'text', name: att.name, text: att.text }
    : undefined;

  chatHistory.push({ role: 'user', text: trimmed, ...(apiAtt ? { attachment: apiAtt } : {}) });

  // Always call server AI when online (server holds GEMINI_API_KEY securely!)
  if (serverGeminiReady) {
    chatBusy = true;
    const sendBtn = document.getElementById('chatSendBtn');
    sendBtn.disabled = true;
    playFx('curious');
    const thinkingEl = appendThinkingRow();
    const ctrl = new AbortController();
    const tId = setTimeout(() => ctrl.abort(), 30000);

    try {
      const ctx = buildBibbleContext();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({ messages: chatHistory, context: ctx }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Could not reach Bibble AI right now.');

      const reply = data.reply;
      thinkingEl.remove();
      // Keep text history light after sending large base64 images
      if (apiAtt?.kind === 'image') {
        chatHistory[chatHistory.length - 1] = { role: 'user', text: `[Attached image: ${apiAtt.name}] ${trimmed}` };
      }
      const { sprite, fx } = detectReplyMood(reply);
      chatHistory.push({ role: 'model', text: reply, mood: sprite });
      appendChat('bibble', reply, sprite, { fxKey: fx, questionText: trimmed });
      persistActiveChatSession(true);
      return;
    } catch (err) {
      thinkingEl.remove();
      // Pop failed user turn so stale base64 attachments or unpaired turns don't pollute future requests
      chatHistory.pop();
      const localFallback = !att ? tryLocalBibbleSolver(trimmed) : null;
      if (localFallback) {
        chatHistory.push({ role: 'user', text: trimmed });
        chatHistory.push({ role: 'model', text: localFallback.text, mood: localFallback.mood });
        appendChat('bibble', localFallback.text, localFallback.mood, { questionText: trimmed });
        persistActiveChatSession(true);
        return;
      }
      appendChat('bibble', `Hmp-hmp! Bibble hit a snag: ${err.message}. Please try again in a moment!`, 'panic', {
        fxKey: 'side_eye',
        noActions: true,
      });
      return;
    } finally {
      clearTimeout(tId);
      chatBusy = false;
      sendBtn.disabled = false;
    }
  }

  // Offline fallback: if a text file was attached, summarize key concepts locally!
  if (att?.kind === 'text' && att.text) {
    const pkt = generateStudyPacket({ title: att.name, subjectCode: 'CHAT', content: att.text });
    const concepts = (pkt.keyConcepts || []).slice(0, 5).map((c) => `- **${c.term}:** ${c.definition}`).join('\n');
    const summaryText = `### ${att.name}\n${pkt.summary}${concepts ? `\n\n${concepts}` : ''}`;
    chatHistory.push({ role: 'model', text: summaryText, mood: 'celebrate' });
    appendChat('bibble', summaryText, 'celebrate', { fxKey: 'berry', questionText: trimmed });
    persistActiveChatSession(true);
    return;
  }

  const localHit = tryLocalBibbleSolver(trimmed);
  if (localHit) {
    chatHistory.push({ role: 'model', text: localHit.text, mood: localHit.mood });
    appendChat('bibble', localHit.text, localHit.mood, { questionText: trimmed });
    persistActiveChatSession(true);
    return;
  }

  appendChat(
    'bibble',
    'Hmp-hmp! You look offline right now—ask me for molar mass (`H2SO4`), weak acid `pH`, projectile range, `IHD`, quadratics, or any of your 19 BET subjects!',
    'thinking',
    { fxKey: 'chatter', noActions: true }
  );
}

function renderQuickChips() {
  const wrap = document.getElementById('quickChips');
  wrap.innerHTML = '';
  (CURRICULUM[currentTerm].quickChips || []).forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'filter-chip';
    b.textContent = c.label;
    b.addEventListener('click', () => solveBibblePrompt(c.text));
    wrap.appendChild(b);
  });
}

document.getElementById('chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = document.getElementById('chatInput');
  const val = inp.value;
  inp.value = '';
  solveBibblePrompt(val);
});

// =========================================================================
// 13. FOCUS TIMER SHEET (TOP BAR PILL + BOTTOM SHEET)
// =========================================================================
let pomoSeconds = 25 * 60;
let pomoTimer = null;
let pomoIsBreak = false;
let pomoFocusElapsedSec = 0;

function flushFocusMinutes() {
  const wholeMins = Math.floor(pomoFocusElapsedSec / 60);
  if (wholeMins > 0) {
    pomoFocusElapsedSec -= wholeMins * 60;
    logStudyMinutes(progress, wholeMins);
    awardXp(wholeMins * XP_REWARDS.focusMin);
    if (currentScreen === 'dashboard') renderProgressScreen();
    if (currentScreen === 'home') renderHome();
  }
}

function updatePomoUI() {
  const m = String(Math.floor(pomoSeconds / 60)).padStart(2, '0');
  const s = String(pomoSeconds % 60).padStart(2, '0');
  const txt = `${m}:${s}`;
  document.getElementById('pomoClock').textContent = txt;
  const topTxt = document.getElementById('topTimerText');
  if (topTxt) topTxt.textContent = txt;
  const topPill = document.getElementById('topTimerPill');
  if (topPill) topPill.classList.toggle('is-running', Boolean(pomoTimer));
  const profCap = document.getElementById('profileTimerCaption');
  if (profCap) profCap.textContent = pomoTimer ? `Running · ${txt} left` : `${txt} study sprint`;
}

const timerModal = document.getElementById('timerModal');
document.getElementById('topTimerPill')?.addEventListener('click', () => {
  playFx('tap');
  timerModal.classList.remove('hidden');
});
document.getElementById('profileTimerBtn')?.addEventListener('click', () => {
  playFx('tap');
  timerModal.classList.remove('hidden');
});
document.getElementById('closeTimerModal').addEventListener('click', () => timerModal.classList.add('hidden'));
timerModal.addEventListener('click', (e) => {
  if (e.target === timerModal) timerModal.classList.add('hidden');
});

document.getElementById('pomoStartBtn').addEventListener('click', (e) => {
  if (pomoTimer) {
    clearInterval(pomoTimer);
    pomoTimer = null;
    flushFocusMinutes();
    e.currentTarget.textContent = 'Resume';
    updatePomoUI();
    return;
  }
  e.currentTarget.textContent = 'Pause';
  playFx('hmp');
  pomoTimer = setInterval(() => {
    if (pomoSeconds > 0) {
      pomoSeconds--;
      if (!pomoIsBreak) {
        pomoFocusElapsedSec++;
        if (pomoFocusElapsedSec >= 60) flushFocusMinutes();
      }
      updatePomoUI();
    } else {
      clearInterval(pomoTimer);
      pomoTimer = null;
      if (!pomoIsBreak) flushFocusMinutes();
      document.getElementById('pomoStartBtn').textContent = 'Start';
      updatePomoUI();
      playFx('sleepy');
      showToast(pomoIsBreak ? 'Break over — ready for another focus sprint!' : '25-min focus logged! +XP earned. Hydrate and take a 5-min break.');
    }
  }, 1000);
  updatePomoUI();
});

document.getElementById('pomoBreakBtn').addEventListener('click', (e) => {
  clearInterval(pomoTimer);
  pomoTimer = null;
  flushFocusMinutes();
  pomoIsBreak = !pomoIsBreak;
  pomoSeconds = pomoIsBreak ? 5 * 60 : 25 * 60;
  document.getElementById('pomoLabel').textContent = pomoIsBreak ? 'HYDRATION BREAK' : 'FOCUS TIMER';
  e.currentTarget.textContent = pomoIsBreak ? '25m Focus' : '5m Break';
  document.getElementById('pomoStartBtn').textContent = 'Start';
  updatePomoUI();
  playFx(pomoIsBreak ? 'sleepy' : 'hmp');
});

document.getElementById('pomoResetBtn').addEventListener('click', () => {
  clearInterval(pomoTimer);
  pomoTimer = null;
  flushFocusMinutes();
  pomoSeconds = pomoIsBreak ? 5 * 60 : 25 * 60;
  document.getElementById('pomoStartBtn').textContent = 'Start';
  updatePomoUI();
});

// =========================================================================
// 14. INSTALLABLE PWA + OFFLINE SERVICE WORKER
// =========================================================================
let deferredInstallPrompt = null;
const installModal = document.getElementById('installModal');
const nativeInstallWrap = document.getElementById('nativeInstallWrap');
const inAppBrowserTip = document.getElementById('inAppBrowserTip');

function isInAppBrowser() {
  return /FBAN|FBAV|Messenger|Instagram|TikTok|BytedanceWebview|Line\//i.test(navigator.userAgent || '');
}

async function openInstallFlow() {
  playFx('hmp');
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (choice?.outcome === 'accepted') {
      document.getElementById('homeInstallCard').classList.add('hidden');
      playFx('celebrate');
      showToast('Installing StudyBibble!');
    }
    return;
  }
  nativeInstallWrap.classList.add('hidden');
  inAppBrowserTip.classList.toggle('hidden', !isInAppBrowser());
  installModal.classList.remove('hidden');
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  nativeInstallWrap.classList.remove('hidden');
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  installModal.classList.add('hidden');
  document.getElementById('homeInstallCard').classList.add('hidden');
  playFx('celebrate');
  showToast('StudyBibble installed!');
});

document.getElementById('homeInstallBtn')?.addEventListener('click', openInstallFlow);
document.getElementById('settingsInstallBtn')?.addEventListener('click', openInstallFlow);
document.getElementById('nativeInstallBtn')?.addEventListener('click', openInstallFlow);
document.getElementById('closeInstallModal')?.addEventListener('click', () => installModal.classList.add('hidden'));
installModal?.addEventListener('click', (e) => {
  if (e.target === installModal) installModal.classList.add('hidden');
});
document.getElementById('copyAppLinkBtn')?.addEventListener('click', () => {
  if (navigator.clipboard) navigator.clipboard.writeText('https://bibble-cheme-hub.cloud.run').catch(() => {});
  playFx('celebrate');
  showToast('Link copied! Paste in Safari or Chrome.');
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// =========================================================================
// 15. INIT V2 CONTROLLERS & STARTUP
// =========================================================================
practiceModesCtrl = createPracticeModesController({
  getProgress: () => progress,
  getCurrentTerm: () => currentTerm,
  getUserReviewers: () => savedReviewers,
  getMissedQuestions: () => missedQuizItems,
  addMissedQuestion: (q) => {
    if (q && !missedQuizItems.some((m) => m.q === q.q)) {
      missedQuizItems.push(q);
      persistMissedItems();
    }
  },
  removeMissedQuestion: (qText) => {
    missedQuizItems = missedQuizItems.filter((m) => m.q !== qText);
    persistMissedItems();
  },
  playFx,
  awardXp,
  showToast,
  onStatsChanged: () => {
    syncMasteredSetFromProgress();
    syncLevelAndBadgesUi();
  },
});

virtualLabCtrl = createVirtualLabController({
  getProgress: () => progress,
  playFx,
  awardXp,
  showToast,
  openSimViewer: (title, url) => openSimulation({ title, url }, 'lab'),
  openCalculator: (id, prefillValues = null) => openCalculator(id, true, prefillValues),
  navigateTo,
  onStatsChanged: () => syncLevelAndBadgesUi(),
});

ojtHubCtrl = createOjtHubController({
  getOjtState: () => ojtState,
  getCurrentUser: () => currentUser,
  playFx,
  awardXp,
  showToast,
  exportDocument: (format, mdText, title) =>
    format === 'docx'
      ? exportTextToDocument('docx', mdText, title)
      : exportTextToPdf(mdText, title),
  askBibble: (promptText) => {
    openTalkSheet();
    solveBibblePrompt(promptText);
  },
});

engToolsCtrl = createEngToolsController({
  getCurrentTerm: () => currentTerm,
  playFx,
  showToast,
  exportDocument: (format, mdText, title) =>
    format === 'docx'
      ? exportTextToDocument('docx', mdText, title)
      : exportTextToPdf(mdText, title),
  askBibble: (promptText) => {
    openTalkSheet();
    solveBibblePrompt(promptText);
  },
});

const legalModalEl = document.getElementById('legalModal');
function setLegalTab(tab) {
  const isTerms = tab === 'terms';
  document.getElementById('legalTabPrivacy')?.classList.toggle('is-active', !isTerms);
  document.getElementById('legalTabPrivacy')?.setAttribute('aria-selected', String(!isTerms));
  document.getElementById('legalTabTerms')?.classList.toggle('is-active', isTerms);
  document.getElementById('legalTabTerms')?.setAttribute('aria-selected', String(isTerms));
  document.getElementById('legalBodyPrivacy')?.classList.toggle('hidden', isTerms);
  document.getElementById('legalBodyTerms')?.classList.toggle('hidden', !isTerms);
}
function openLegalModal(tab = 'privacy') {
  closeSettingsModal();
  setLegalTab(tab);
  legalModalEl?.classList.remove('hidden');
  playFx('tap');
}
document.querySelectorAll('.legal-trigger').forEach((btn) => {
  btn.addEventListener('click', () => openLegalModal(btn.dataset.legalTab || 'privacy'));
});
document.getElementById('legalTabPrivacy')?.addEventListener('click', () => {
  setLegalTab('privacy');
  playFx('tap');
});
document.getElementById('legalTabTerms')?.addEventListener('click', () => {
  setLegalTab('terms');
  playFx('tap');
});
document.getElementById('closeLegalModal')?.addEventListener('click', () => legalModalEl?.classList.add('hidden'));
document.getElementById('legalAcceptBtn')?.addEventListener('click', () => legalModalEl?.classList.add('hidden'));
legalModalEl?.addEventListener('click', (e) => {
  if (e.target === legalModalEl) legalModalEl.classList.add('hidden');
});

// =========================================================================
// REUSABLE FROSTED APPLE BOTTOM PICKER SHEET (Replaces generic OS <select>)
// =========================================================================
const applePickerModalEl = document.getElementById('applePickerModal');
const applePickerTitleEl = document.getElementById('applePickerTitle');
const applePickerSubEl = document.getElementById('applePickerSub');
const applePickerBodyEl = document.getElementById('applePickerBody');

function syncApplePickerTriggerLabel(selectId, labelId) {
  const sel = document.getElementById(selectId);
  const lbl = document.getElementById(labelId);
  if (!sel || !lbl) return;
  const opt = sel.options?.[sel.selectedIndex] || sel.options?.[0];
  lbl.textContent = opt ? opt.textContent : 'Select';
}

function closeApplePicker() {
  applePickerModalEl?.classList.add('hidden');
}

function openApplePicker({ title = 'Select', subtitle = '', sections = [], selectedValue = '', onSelect = null }) {
  if (!applePickerModalEl || !applePickerBodyEl) return;
  if (applePickerTitleEl) applePickerTitleEl.textContent = title;
  if (applePickerSubEl) {
    applePickerSubEl.textContent = subtitle;
    applePickerSubEl.classList.toggle('hidden', !subtitle);
  }
  applePickerBodyEl.innerHTML = '';

  sections.forEach((sec) => {
    const secWrap = document.createElement('div');
    secWrap.className = 'apple-picker-section';
    if (sec.label) {
      const hdr = document.createElement('div');
      hdr.className = 'settings-section-label';
      hdr.textContent = sec.label;
      secWrap.appendChild(hdr);
    }
    const grp = document.createElement('div');
    grp.className = 'apple-picker-group';
    (sec.items || []).forEach((it) => {
      const isSelected = String(it.value) === String(selectedValue);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'option';
      btn.setAttribute('aria-selected', String(isSelected));
      btn.className = `apple-picker-item ${isSelected ? 'is-selected' : ''}`;
      btn.innerHTML = `
        <div class="min-w-0 flex-1">
          <div class="apple-picker-item-title">${escapeHtmlStr(it.label)}</div>
          ${it.sub ? `<div class="caption">${escapeHtmlStr(it.sub)}</div>` : ''}
        </div>
        <span class="apple-picker-check" aria-hidden="true">${isSelected ? iconSvg('check', 18) : ''}</span>
      `;
      btn.addEventListener('click', () => {
        playFx('tap');
        closeApplePicker();
        if (typeof onSelect === 'function') onSelect(it.value, it);
      });
      grp.appendChild(btn);
    });
    secWrap.appendChild(grp);
    applePickerBodyEl.appendChild(secWrap);
  });

  applePickerModalEl.classList.remove('hidden');
  playFx('tap');
}

document.getElementById('closeApplePickerModal')?.addEventListener('click', () => {
  playFx('tap');
  closeApplePicker();
});
applePickerModalEl?.addEventListener('click', (e) => {
  if (e.target === applePickerModalEl) closeApplePicker();
});

function buildTermPickerSections() {
  return ACADEMIC_YEARS.map((yr) => ({
    label: yr.label,
    items: yr.terms.map((t) => {
      const td = CURRICULUM[t.key];
      const count = (td?.subjects || []).length;
      return {
        value: t.key,
        label: td?.name || t.label,
        sub: td?.isOjtTerm ? '720-Hour OJT Hub unlocked' : `${count} subject${count === 1 ? '' : 's'}`,
      };
    }),
  }));
}

// Wire Apple Picker triggers for Upload Notes Subject, Exam Subject, and Exam Type
document.getElementById('uploadSubjectPickerBtn')?.addEventListener('click', () => {
  const termData = CURRICULUM[currentTerm] || CURRICULUM.second;
  const items = [
    ...(termData.subjects || []).map((s) => ({
      value: JSON.stringify({ term: currentTerm, code: s.code, title: s.title }),
      label: `${s.code} — ${s.short}`,
      sub: s.title,
    })),
    {
      value: '__custom__',
      label: '+ Add Custom Subject...',
      sub: 'Create a custom subject code for your notes',
    },
  ];
  openApplePicker({
    title: 'Select Subject',
    subtitle: `${termData.name} subjects only`,
    sections: [{ label: termData.name, items }],
    selectedValue: uploadSubjectSelect.value,
    onSelect: (val) => {
      uploadSubjectSelect.value = val;
      uploadSubjectSelect.dispatchEvent(new Event('change'));
    },
  });
});

document.getElementById('examSubjPickerBtn')?.addEventListener('click', () => {
  const termData = CURRICULUM[currentTerm] || CURRICULUM.second;
  const sel = document.getElementById('examSubjSelect');
  const items = [
    ...(termData.subjects || []).map((s) => ({
      value: s.code,
      label: `${s.code} · ${s.short}`,
      sub: s.title,
    })),
    { value: 'General', label: 'General / Other', sub: 'Non-subject deadline' },
  ];
  openApplePicker({
    title: 'Exam Subject',
    subtitle: `${termData.name} subjects only`,
    sections: [{ label: termData.name, items }],
    selectedValue: sel?.value || '',
    onSelect: (val) => {
      if (sel) sel.value = val;
      syncApplePickerTriggerLabel('examSubjSelect', 'examSubjPickerLabel');
    },
  });
});

document.getElementById('examTypePickerBtn')?.addEventListener('click', () => {
  const sel = document.getElementById('examTypeSelect');
  const items = [
    { value: 'Exam', label: 'Exam', sub: 'Midterm, final, or major exam' },
    { value: 'Quiz', label: 'Quiz', sub: 'Short quiz or seatwork' },
    { value: 'Lab Report', label: 'Lab Report', sub: 'Laboratory submission' },
    { value: 'Assignment', label: 'Assignment', sub: 'Problem set or project' },
  ];
  openApplePicker({
    title: 'Deadline Type',
    sections: [{ items }],
    selectedValue: sel?.value || 'Exam',
    onSelect: (val) => {
      if (sel) sel.value = val;
      syncApplePickerTriggerLabel('examTypeSelect', 'examTypePickerLabel');
    },
  });
});

// =========================================================================
// APPLE-STYLE SETTINGS SHEET (Profile, Display Name, Year/Term, Theme, Sound, Tour, Legal)
// =========================================================================
const settingsModalEl = document.getElementById('settingsModal');

function syncSettingsProfileUi() {
  const info = computeLevelInfo(progress.xp || 0);
  const avatarEl = document.getElementById('settingsAvatar');
  const nameEl = document.getElementById('settingsName');
  const emailEl = document.getElementById('settingsEmail');
  const lvlEl = document.getElementById('settingsLevelBadge');
  const signInBtn = document.getElementById('settingsAuthBtn');
  const signOutBtnEl = document.getElementById('settingsSignOutBtn');
  const nameInput = document.getElementById('settingsDisplayNameInput');

  if (lvlEl) lvlEl.textContent = `Lv ${info.level} · ${info.xp} XP`;
  const chosenName = (progress.displayName || '').trim();
  if (nameInput && document.activeElement !== nameInput) {
    nameInput.value = chosenName || (currentUser?.displayName || '');
  }

  if (currentUser) {
    if (avatarEl) avatarEl.src = currentUser.photoURL || SPRITES.welcome;
    if (nameEl) nameEl.textContent = chosenName || currentUser.displayName || currentUser.email?.split('@')[0] || 'Student';
    if (emailEl) emailEl.textContent = `${currentUser.email || 'Google Account'} · Cloud sync active`;
    signInBtn?.classList.add('hidden');
    signOutBtnEl?.classList.remove('hidden');
  } else {
    if (avatarEl) avatarEl.src = SPRITES.welcome;
    if (nameEl) nameEl.textContent = chosenName || 'Student';
    if (emailEl) emailEl.textContent = 'Saved on this device · Sign in to sync across devices';
    signInBtn?.classList.remove('hidden');
    signOutBtnEl?.classList.add('hidden');
  }
  const setSel = document.getElementById('settingsTermSelect');
  if (setSel && CURRICULUM[currentTerm]) setSel.value = currentTerm;
  const setLbl = document.getElementById('settingsTermValueLabel');
  if (setLbl && CURRICULUM[currentTerm]) setLbl.textContent = CURRICULUM[currentTerm].name;
}

function openSettingsModal() {
  navigateTo('profile');
}

function closeSettingsModal() {
  // Settings lives inline inside the Profile tab
}

document.getElementById('settingsSaveNameBtn')?.addEventListener('click', () => {
  const input = document.getElementById('settingsDisplayNameInput');
  const val = (input?.value || '').trim();
  saveDisplayName(val);
  playFx('tap');
  showToast(val ? `Hi, ${val}! Name saved.` : 'Display name cleared.');
});
document.getElementById('settingsDisplayNameInput')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    document.getElementById('settingsSaveNameBtn')?.click();
  }
});
document.getElementById('settingsAuthBtn')?.addEventListener('click', () => {
  authBtn?.click();
});
document.getElementById('settingsSignOutBtn')?.addEventListener('click', () => {
  signOutBtn?.click();
});
document.getElementById('settingsTermPickerBtn')?.addEventListener('click', () => {
  openApplePicker({
    title: 'Year & Term',
    subtitle: 'Updates all subjects, upload pickers, calculators & OJT',
    sections: buildTermPickerSections(),
    selectedValue: currentTerm,
    onSelect: (val) => {
      applyTerm(val, true);
      syncSettingsProfileUi();
    },
  });
});
document.getElementById('settingsTermSelect')?.addEventListener('change', (e) => {
  applyTerm(e.target.value, true);
  syncSettingsProfileUi();
});

// =========================================================================
// APPLE-STYLE 4-STEP ONBOARDING (Name First → Zero-Redundancy Year/Term → Dock → Profile)
// =========================================================================
const onboardModalEl = document.getElementById('onboardingModal');
let onboardActiveYear = (CURRICULUM[currentTerm]?.year) || 'y1';

const ONBOARD_STEPS = [
  {
    kicker: '1 of 4 · Welcome',
    title: () => 'Welcome to StudyBibble',
    body: () => 'First, what should Bibble call you?',
    sprite: SPRITES.welcome,
    mode: 'name',
    previewScreen: 'home',
    spotlightLabel: '',
    features: [],
  },
  {
    kicker: '2 of 4 · Year & Term',
    title: (name) => (name ? `Hi, ${name}. Pick your term.` : 'Pick your Year & Term'),
    body: () => 'Everything adapts to show only your current subjects and tools.',
    sprite: SPRITES.tour_guide || SPRITES.welcome,
    mode: 'term',
    previewScreen: 'home',
    spotlightLabel: '',
    features: [],
  },
  {
    kicker: '3 of 4 · Floating Dock',
    title: () => '5 Floating Modules',
    body: () => 'Everything you need sits in one clean Apple-style floating bar.',
    sprite: SPRITES.scholar_dict || SPRITES.welcome,
    mode: 'features',
    previewScreen: 'library',
    spotlightLabel: '',
    features: [
      { icon: 'home', tint: 'tint-orchid', title: 'Home', desc: 'Daily focus, study progress, streaks & exam plans.' },
      { icon: 'bookOpen', tint: 'tint-lilac', title: 'Study (Library + Practice)', desc: 'Subjects, My Notes, Flashcards, Missed drills & Mock Exams.' },
      { icon: 'sparkles', tint: 'tint-aqua', title: 'Bibble AI (Center) & Lab', desc: 'Tap Bibble in the middle anytime for AI tutoring, PDF ↔ Word & 3D Lab.' },
    ],
  },
  {
    kicker: '4 of 4 · Ready',
    title: (name) => (name ? `You're ready, ${name}.` : "You're Ready"),
    body: () => 'Open Profile anytime for Settings, Year & Term, theme, Focus Timer, and optional Google Sync.',
    sprite: SPRITES.celebrate || SPRITES.welcome,
    mode: 'features',
    previewScreen: 'home',
    spotlightLabel: 'Preview Light or Dark mode',
    showThemeTry: true,
    features: [
      { icon: 'user', tint: 'tint-lilac', title: 'Profile & Settings', desc: 'Switch terms, toggle Light/Dark, manage sounds & Focus Timer.' },
      { icon: 'shield', tint: 'tint-mint', title: 'Optional Google Sync', desc: 'Study offline first — sign in inside Profile whenever you want cloud backup.' },
      { icon: 'briefcase', tint: 'tint-orchid', title: '4th-Year 720h OJT Hub', desc: 'Unlocks automatically with live DTR & journals in 4th Year.' },
    ],
  },
];
let onboardStepIdx = 0;

function formatCleanTermRowLabel(termObj, td) {
  if (td?.isOjtTerm) return '2nd Term · OJT (720h)';
  if (termObj.key === 'y4t1') return '1st Term · Capstone';
  const raw = td?.shortName || termObj.label || '';
  return raw.replace(/^.*·\s*/, '') || td?.name || termObj.label;
}

function renderOnboardTermPicker() {
  const yearObj = ACADEMIC_YEARS.find((y) => y.id === onboardActiveYear) || ACADEMIC_YEARS[0];
  document.querySelectorAll('#onboardYearTabs [data-ob-year]').forEach((btn) => {
    const act = btn.dataset.obYear === yearObj.id;
    btn.classList.toggle('is-active', act);
    btn.setAttribute('aria-selected', String(act));
  });
  const rowsWrap = document.getElementById('onboardTermRows');
  if (rowsWrap) {
    rowsWrap.innerHTML = '';
    yearObj.terms.forEach((t) => {
      const td = CURRICULUM[t.key];
      const acc = getTermFeatureAccess(t.key);
      const subjCount = (td?.subjects || []).length;
      const calcCount = CALCULATOR_CATALOG.filter((c) => isCalcVisibleForTerm(c.id, t.key)).length;
      const engCount = engToolsCtrl ? engToolsCtrl.getAvailableTools(t.key).length : 0;
      const parts = [
        td?.isOjtTerm ? '720h OJT Hub' : `${subjCount} subjects`,
        `${calcCount} calcs`,
      ];
      if (engCount > 0) parts.push(`${engCount} plant tools`);
      else if (acc.showVirtualLabs) parts.push('3D Labs');

      const isSelected = currentTerm === t.key;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'option';
      btn.setAttribute('aria-selected', String(isSelected));
      btn.className = `apple-picker-item ${isSelected ? 'is-selected' : ''}`;
      btn.innerHTML = `
        <div class="min-w-0 flex-1">
          <div class="apple-picker-item-title">${escapeHtmlStr(formatCleanTermRowLabel(t, td))}</div>
          <div class="caption">${escapeHtmlStr(parts.join(' · '))}</div>
        </div>
        <span class="apple-picker-check" aria-hidden="true">${isSelected ? iconSvg('check', 18) : ''}</span>
      `;
      btn.addEventListener('click', () => {
        applyTerm(t.key, false);
        playFx('tap');
        renderOnboardTermPicker();
      });
      rowsWrap.appendChild(btn);
    });
  }
}

function renderOnboardStep() {
  const st = ONBOARD_STEPS[onboardStepIdx] || ONBOARD_STEPS[0];
  const firstName = getUserFirstName(currentUser);
  const kicker = document.getElementById('onboardStepKicker');
  const title = document.getElementById('onboardTitle');
  const body = document.getElementById('onboardBody');
  const img = document.getElementById('onboardSprite');
  const nameWrap = document.getElementById('onboardNameWrap');
  const nameInput = document.getElementById('onboardNameInput');
  const pickerWrap = document.getElementById('onboardTermPickerWrap');
  const featList = document.getElementById('onboardFeatureList');
  const spotWrap = document.getElementById('onboardSpotlightWrap');
  const spotLbl = document.getElementById('onboardSpotlightLabel');
  const tryThemeBtn = document.getElementById('onboardTryThemeBtn');
  const backBtn = document.getElementById('onboardBackBtn');
  const nextBtn = document.getElementById('onboardNextBtn');

  if (kicker) kicker.textContent = st.kicker;
  if (title) title.textContent = typeof st.title === 'function' ? st.title(firstName) : st.title;
  if (body) body.textContent = typeof st.body === 'function' ? st.body(firstName) : st.body;
  if (img) img.src = st.sprite;

  nameWrap?.classList.toggle('hidden', st.mode !== 'name');
  if (st.mode === 'name' && nameInput) {
    nameInput.value = (progress.displayName || '').trim() || firstName || '';
  }

  pickerWrap?.classList.toggle('hidden', st.mode !== 'term');
  if (st.mode === 'term') {
    onboardActiveYear = CURRICULUM[currentTerm]?.year || 'y1';
    renderOnboardTermPicker();
  }

  if (featList) {
    if (st.mode === 'features' && st.features?.length) {
      featList.classList.remove('hidden');
      featList.innerHTML = st.features
        .map(
          (f) => `
          <div class="apple-tour-feat-row">
            <span class="settings-icon-badge ${f.tint}">${iconSvg(f.icon, 18)}</span>
            <div class="min-w-0 flex-1">
              <div class="apple-tour-feat-title">${f.title}</div>
              <div class="caption">${f.desc}</div>
            </div>
          </div>`
        )
        .join('');
    } else {
      featList.classList.add('hidden');
      featList.innerHTML = '';
    }
  }

  if (spotWrap && spotLbl) {
    const showSpot = Boolean(st.spotlightLabel || st.showThemeTry);
    spotWrap.classList.toggle('hidden', !showSpot);
    spotLbl.textContent = st.spotlightLabel || '';
  }
  if (tryThemeBtn) {
    tryThemeBtn.classList.toggle('hidden', !st.showThemeTry);
    tryThemeBtn.textContent = themeMode === 'dark' ? 'Switch to Light' : 'Try Dark Mode';
  }

  if (backBtn) backBtn.textContent = onboardStepIdx === 0 ? 'Skip' : 'Back';
  if (nextBtn) nextBtn.textContent = onboardStepIdx >= ONBOARD_STEPS.length - 1 ? 'Get Started' : 'Continue';

  document.querySelectorAll('[data-ob-dot]').forEach((d) => {
    d.classList.toggle('is-active', Number(d.dataset.obDot) === onboardStepIdx);
  });
}

function commitOnboardNameStep() {
  const input = document.getElementById('onboardNameInput');
  if (!input) return;
  const val = input.value.trim();
  if (val) saveDisplayName(val);
}

function openOnboardingModal(step = 0) {
  onboardStepIdx = Math.max(0, Math.min(ONBOARD_STEPS.length - 1, step));
  renderOnboardStep();
  onboardModalEl?.classList.remove('hidden');
  playFx('tap');
}

function closeOnboardingModal(markDone = true, returnHome = true) {
  if (onboardStepIdx === 0) commitOnboardNameStep();
  onboardModalEl?.classList.add('hidden');
  if (markDone) {
    try {
      localStorage.setItem('studybibble_onboarded_v5', '1');
      localStorage.setItem('studybibble_onboarded_v6', '1');
      localStorage.setItem('studybibble_onboarded_v62', '1');
      localStorage.setItem('studybibble_onboarded_v7', '1');
    } catch {}
  }
  if (returnHome) {
    currentHomeSeg = 'today';
    if (CURRICULUM[currentTerm]?.isOjtTerm) navigateTo('ojt');
    else navigateTo('home');
  }
}

document.querySelectorAll('.guide-trigger').forEach((btn) => {
  btn.addEventListener('click', () => openOnboardingModal(0));
});
document.getElementById('closeOnboardModal')?.addEventListener('click', () => closeOnboardingModal(true));
onboardModalEl?.addEventListener('click', (e) => {
  if (e.target === onboardModalEl) closeOnboardingModal(true);
});
document.getElementById('onboardNameInput')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    document.getElementById('onboardNextBtn')?.click();
  }
});
document.querySelectorAll('#onboardYearTabs [data-ob-year]').forEach((btn) => {
  btn.addEventListener('click', () => {
    onboardActiveYear = btn.dataset.obYear || 'y1';
    playFx('tap');
    renderOnboardTermPicker();
  });
});
document.getElementById('onboardTermSelect')?.addEventListener('change', (e) => {
  applyTerm(e.target.value, false);
  renderOnboardTermPicker();
  playFx('tap');
});
document.getElementById('onboardTryThemeBtn')?.addEventListener('click', () => {
  applyTheme(themeMode === 'dark' ? 'light' : 'dark', true);
});
document.getElementById('onboardBackBtn')?.addEventListener('click', () => {
  if (onboardStepIdx <= 0) {
    closeOnboardingModal(true);
  } else {
    onboardStepIdx--;
    playFx('tap');
    renderOnboardStep();
  }
});
document.getElementById('onboardNextBtn')?.addEventListener('click', () => {
  if (onboardStepIdx === 0) commitOnboardNameStep();
  if (onboardStepIdx >= ONBOARD_STEPS.length - 1) {
    closeOnboardingModal(true);
    playFx('celebrate');
    const fn = getUserFirstName(currentUser);
    showToast(fn ? `Welcome, ${fn}!` : `Ready for ${CURRICULUM[currentTerm]?.name || 'your term'}.`);
  } else {
    onboardStepIdx++;
    playFx('tap');
    renderOnboardStep();
  }
});
document.querySelectorAll('[data-ob-dot]').forEach((d) => {
  d.addEventListener('click', () => {
    if (onboardStepIdx === 0) commitOnboardNameStep();
    onboardStepIdx = Number(d.dataset.obDot) || 0;
    playFx('tap');
    renderOnboardStep();
  });
});

globalSearchCtrl = createGlobalSearchController({
  getProgress: () => progress,
  getCurrentTerm: () => currentTerm,
  getUserReviewers: () => savedReviewers,
  playFx,
  onSelectResult: (item) => {
    closeSpotlightModal();
    const p = item?.payload;
    if (!p) return;
    if (p.kind === 'element') {
      currentLabSeg = 'periodic';
      navigateTo('lab');
      openElementPopupByZ(p.z);
    } else if (p.kind === 'calculator') {
      openCalculator(p.id);
    } else if (p.kind === 'engtool') {
      currentLabSeg = 'engtools';
      navigateTo('lab');
    } else if (p.kind === 'experiment') {
      recordLastVisited('lab-bench', item.title, '3D Virtual Lab', `exp:${p.id}`);
      virtualLabCtrl.launchExperiment(p.id);
    } else if (p.kind === 'subject') {
      const found = getSubjectByCode(p.code);
      if (found) {
        if (found.termKey !== currentTerm) applyTerm(found.termKey, false);
        openSubjectDetail(found.subject);
        if (p.subtab) setSubjectSubTab(p.subtab);
      }
    } else if (p.kind === 'reviewer' && p.reviewer) {
      openGeneratedReviewer(p.reviewer);
    } else if (p.kind === 'flashcard') {
      currentPracticeSeg = 'flashcards';
      practiceModesCtrl.setSubjectFilter(p.subj || 'ALL');
      navigateTo('practice');
    } else if (p.kind === 'formula') {
      formulaTermFilter = p.term || 'all';
      toolsSearchQuery = p.query || '';
      const tInput = document.getElementById('toolsSearch');
      if (tInput) tInput.value = toolsSearchQuery;
      currentLabSeg = 'formulas';
      navigateTo('lab');
    } else if (p.kind === 'dictionary') {
      dictCatFilter = 'all';
      toolsSearchQuery = p.query || '';
      const tInput = document.getElementById('toolsSearch');
      if (tInput) tInput.value = toolsSearchQuery;
      currentLabSeg = 'dict';
      navigateTo('lab');
    } else if (p.kind === 'resource' && p.resource) {
      if (isEmbeddableSim(p.resource)) openSimulation(p.resource, 'library');
      else window.open(p.resource.url, '_blank', 'noopener,noreferrer');
    } else if (p.kind === 'screen') {
      navigateTo(p.screen);
    }
  },
});

hydrateStaticIcons();
applyAdaptiveTermUi(currentTerm);
populateUploadSubjects();
populateExamSubjects();
syncApplePickerTriggerLabel('examTypeSelect', 'examTypePickerLabel');
renderQuickChips();
renderSavedLibrary();
renderChatHistoryViews();
syncAllStudyPlans(progress, CURRICULUM);
syncLevelAndBadgesUi();
appendChat(
  'bibble',
  'Hmp-hmp! Welcome to **StudyBibble**! Ask me complex **ChemE, math, or science** problems step by step, attach files/photos, or tap the **Tools** icon below to convert **Word ↔ PDF** and **Photo → PDF**!',
  'welcome',
  { silent: true, isGreeting: true }
);
checkGeminiServerStatus();
updatePomoUI();
applyHashRoute();

// Smoothly dismiss the branded launch splash screen once UI has hydrated
const appSplashEl = document.getElementById('appSplash');
if (appSplashEl) {
  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => {
    appSplashEl.classList.add('is-hidden');
    setTimeout(() => appSplashEl.remove(), 400);
  }, prefersReduced ? 60 : 480);
}

// Show the Apple-Style Name-First 4-Step Onboarding automatically on first v7.0 launch
try {
  if (!localStorage.getItem('studybibble_onboarded_v7')) {
    setTimeout(() => openOnboardingModal(0), 680);
  }
} catch {}
