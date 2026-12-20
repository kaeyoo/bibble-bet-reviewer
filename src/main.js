import './styles.css';
import {
  SPRITES,
  CURRICULUM,
  FORMULAS,
  BUILTIN_QUIZZES,
  ALL_RESOURCES,
  DAILY_QUESTS,
  cleanValue,
} from './data/curriculum.js';
import { SUBJECT_PACKS } from './data/subjectHandouts.js';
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
  computeDayStreak,
  getLast28Days,
  computeBadges,
  getTodayKey,
} from './lib/progressStore.js';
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
} from './firebase.js';
import { extractTextFromFile } from './lib/extractText.js';

// =========================================================================
// 1. STATE & HELPERS
// =========================================================================
const progress = loadProgress();
let currentUser = null;
let currentTerm = ['first', 'second', 'third'].includes(progress.term) ? progress.term : 'second';
let soundOn = progress.soundOn !== false;
let themeMode = progress.theme === 'dark' ? 'dark' : 'light';

let currentScreen = 'home';
let previousScreen = 'home';
let activeSubject = null;
let fcIndex = 0;
let fcFlipped = false;

let activeCalcId = 'molar';
let activeCalcMode = null;
let lastCalcCopyText = '';

let activeGeneratedReviewer = null;
let revFcIndex = 0;
let revFcFlipped = false;
let uploadedFileName = '';

let savedReviewers = [];
let savedAttempts = [];
let cloudChatSessions = [];
let unsubResources = null;
let unsubReviewers = null;
let unsubAttempts = null;
let unsubChats = null;

// Practice quiz state
let activeDeckKey = 'all';
let quizPool = [];
let quizIdx = 0;
let quizSelected = null;
let quizChecked = false;
let quizSessionCorrect = 0;
let quizSessionTotal = 0;
let missedQuizItems = [];

// Daily Quest state
let activeQuest = null;
let questStep = 1;
let questQuizItems = [];
let questAnswers = {};

// Resources filter state
let resSubjFilter = 'all';
let resTypeFilter = 'all';
let resSearchQuery = '';
let simReturnScreen = 'resources';

// Formula & Periodic Table filter state
let formulaTermFilter = 'current';
let toolsSearchQuery = '';
let periodicCatFilter = 'all';
let selectedElementZ = 6;

const masteredSet = new Set(progress.masteredCards || []);

function persistMastered() {
  progress.masteredCards = [...masteredSet];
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
  for (const termKey of ['first', 'second', 'third']) {
    const found = CURRICULUM[termKey].subjects.find(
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
  document.getElementById('closeTalkBtn').innerHTML = iconSvg('x', 20);
  document.getElementById('closeTimerModal').innerHTML = iconSvg('x', 20);
  document.getElementById('closeInstallModal').innerHTML = iconSvg('x', 20);
  document.getElementById('closeCameraModal').innerHTML = iconSvg('x', 20);
  document.getElementById('closeExamModal').innerHTML = iconSvg('x', 20);
  document.getElementById('chatHistoryBtn').innerHTML = iconSvg('history', 18);
  document.getElementById('chatClearBtn').innerHTML = iconSvg('refresh', 18);
  document.getElementById('chatAttachBtn').innerHTML = iconSvg('paperclip', 18);
  document.getElementById('chatCameraBtn').innerHTML = iconSvg('camera', 18);
  document.getElementById('chatSendBtn').innerHTML = iconSvg('send', 19);
  syncSoundButtons();
  applyTheme(themeMode, false);
}

function applyTheme(mode, notify = true) {
  themeMode = mode === 'dark' ? 'dark' : 'light';
  document.body.classList.toggle('theme-dark', themeMode === 'dark');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', themeMode === 'dark' ? '#1B1233' : '#FFF6F9');
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    btn.innerHTML = iconSvg(themeMode === 'dark' ? 'sun' : 'moon', 20);
    btn.setAttribute('aria-pressed', String(themeMode === 'dark'));
    btn.title = themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Starlight Night Mode';
  }
  progress.theme = themeMode;
  saveProgress(progress);
  if (notify) {
    playFx(themeMode === 'dark' ? 'sparkle' : 'hmp');
    showToast(themeMode === 'dark' ? 'Starlight Night Mode on' : 'Light Mode on');
  }
}

document.getElementById('themeToggleBtn').addEventListener('click', () => {
  applyTheme(themeMode === 'dark' ? 'light' : 'dark', true);
});

function syncSoundButtons() {
  const ico = iconSvg(soundOn ? 'volume2' : 'volumeX', 20);
  const topBtn = document.getElementById('soundToggleBtn');
  const chatBtn = document.getElementById('chatSoundBtn');
  [topBtn, chatBtn].forEach((b) => {
    if (!b) return;
    b.innerHTML = ico;
    b.setAttribute('aria-pressed', String(soundOn));
  });
}

function toggleSound() {
  soundOn = !soundOn;
  progress.soundOn = soundOn;
  saveProgress(progress);
  syncSoundButtons();
  if (soundOn) playFx('hmp');
  showToast(soundOn ? 'Bibble sound effects on' : 'Sound effects muted');
}
document.getElementById('soundToggleBtn').addEventListener('click', toggleSound);
document.getElementById('chatSoundBtn').addEventListener('click', toggleSound);

// =========================================================================
// 3. NAVIGATION & HASH ROUTING
// =========================================================================
const ALL_SCREENS = [
  'home',
  'quest',
  'subjects',
  'subject-detail',
  'upload',
  'reviewer',
  'resources',
  'sim',
  'practice',
  'tools',
  'calc-detail',
  'progress',
];

const SUB_SCREENS_WITH_STICKY = new Set([
  'quest',
  'subject-detail',
  'upload',
  'reviewer',
  'calc-detail',
]);

function ownerTabFor(screen) {
  if (screen === 'home' || screen === 'quest') return 'home';
  if (['subjects', 'subject-detail', 'upload', 'reviewer', 'resources', 'sim'].includes(screen)) return 'subjects';
  if (screen === 'practice') return 'practice';
  if (['tools', 'calc-detail'].includes(screen)) return 'tools';
  if (screen === 'progress') return 'progress';
  return 'home';
}

function navigateTo(screen, { hash = null, pushHash = true } = {}) {
  if (screen === 'formulas') {
    screen = 'tools';
    setToolsSegment('formulas');
    hash = '#formulas';
  }
  if (!ALL_SCREENS.includes(screen)) screen = 'home';

  previousScreen = currentScreen;
  currentScreen = screen;

  ALL_SCREENS.forEach((s) => {
    document.getElementById(`screen-${s}`)?.classList.toggle('hidden', s !== screen);
  });

  const owner = ownerTabFor(screen);
  document.querySelectorAll('#primaryNav .tab-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.tab === owner);
  });

  document.body.classList.toggle('is-subscreen', SUB_SCREENS_WITH_STICKY.has(screen));
  document.body.classList.toggle('is-practice', screen === 'practice');

  if (pushHash) {
    const nextHash = hash || `#${screen}`;
    if (window.location.hash !== nextHash) {
      history.pushState(null, '', nextHash);
    }
  }

  window.scrollTo({ top: 0, behavior: 'auto' });

  if (screen === 'home') renderHome();
  else if (screen === 'subjects') renderSubjectsScreen();
  else if (screen === 'resources') renderResourcesScreen();
  else if (screen === 'practice') renderPracticeScreen();
  else if (screen === 'tools') renderToolsScreen();
  else if (screen === 'progress') renderProgressScreen();
}

function applyHashRoute() {
  const raw = (window.location.hash || '#home').slice(1);
  if (!raw || raw === 'home') return navigateTo('home', { pushHash: false });
  if (raw === 'formulas') return navigateTo('formulas', { pushHash: false });
  if (raw.startsWith('subject/')) {
    const code = decodeURIComponent(raw.slice(8));
    const found = getSubjectByCode(code);
    if (found) {
      if (found.termKey !== currentTerm) applyTerm(found.termKey, false);
      openSubjectDetail(found.subject, false);
      return;
    }
  }
  if (raw.startsWith('calc/')) {
    const id = decodeURIComponent(raw.slice(5));
    if (CALCULATOR_CATALOG.some((c) => c.id === id)) {
      openCalculator(id, false);
      return;
    }
  }
  if (raw === 'quest') {
    openDailyQuest(false);
    return;
  }
  if (ALL_SCREENS.includes(raw)) {
    navigateTo(raw, { pushHash: false });
  } else {
    navigateTo('home', { pushHash: false });
  }
}

window.addEventListener('hashchange', applyHashRoute);

document.querySelectorAll('#primaryNav .tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    playFx('tap');
    const t = btn.dataset.tab;
    if (t === 'tools') setToolsSegment('calcs');
    navigateTo(t);
  });
});

document.getElementById('brandBtn').addEventListener('click', () => {
  playFx('tap');
  navigateTo('home');
});

document.addEventListener('click', (e) => {
  const navTarget = e.target.closest('[data-nav]');
  if (navTarget) {
    playFx('tap');
    const dest = navTarget.dataset.nav;
    if (dest === 'tools') setToolsSegment('calcs');
    navigateTo(dest);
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

subscribeAuth((user) => {
  currentUser = user;
  if (unsubResources) { unsubResources(); unsubResources = null; }
  if (unsubReviewers) { unsubReviewers(); unsubReviewers = null; }
  if (unsubAttempts) { unsubAttempts(); unsubAttempts = null; }
  if (unsubChats) { unsubChats(); unsubChats = null; }

  if (user) {
    clearAuthBanner();
    authBtn.classList.add('hidden');
    userChip.classList.remove('hidden');
    userName.textContent = user.displayName || user.email?.split('@')[0] || 'Student';
    userPhoto.src = user.photoURL || SPRITES.welcome;
    document.getElementById('uploadSaveHint').textContent = 'Signed in · Reviewers sync to your account.';
    document.getElementById('progressSub').textContent = `Synced to ${user.email || 'your Google account'}`;

    unsubResources = subscribeUserCollection('resources', user.uid, () => {}, () => {});
    unsubReviewers = subscribeUserCollection(
      'reviewers',
      user.uid,
      (docs) => {
        savedReviewers = docs;
        renderSavedLibrary();
        if (currentScreen === 'home') renderStudyFeed();
        if (currentScreen === 'practice') renderPracticeDeckChips();
      },
      () => {}
    );
    unsubAttempts = subscribeUserCollection(
      'quizAttempts',
      user.uid,
      (docs) => {
        savedAttempts = docs;
        if (currentScreen === 'progress') renderProgressScreen();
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
    document.getElementById('uploadSaveHint').textContent = 'Sign in with Google on save to sync reviewers across devices.';
    document.getElementById('progressSub').textContent = 'Saved locally · Sign in to sync scores across devices';
    renderSavedLibrary();
    renderChatHistoryViews();
  }
});

// =========================================================================
// 5. TERM SWITCHING (First, Second, Third — Persisted)
// =========================================================================
const termSelect = document.getElementById('termSelect');
termSelect.value = currentTerm;

function applyTerm(termKey, notify = true) {
  if (!CURRICULUM[termKey]) return;
  currentTerm = termKey;
  progress.term = termKey;
  saveProgress(progress);
  termSelect.value = termKey;
  resSubjFilter = 'all';
  activeDeckKey = 'all';

  populateUploadSubjects();
  renderQuickChips();
  if (currentScreen === 'home') renderHome();
  else if (currentScreen === 'subjects') renderSubjectsScreen();
  else if (currentScreen === 'resources') renderResourcesScreen();
  else if (currentScreen === 'practice') renderPracticeScreen();
  else if (currentScreen === 'tools') renderToolsScreen();
  else if (currentScreen === 'progress') renderProgressScreen();

  if (notify) {
    playFx('hmp');
    showToast(`Switched to ${CURRICULUM[termKey].name}`);
  }
}

termSelect.addEventListener('change', (e) => applyTerm(e.target.value, true));

// =========================================================================
// 6. HOME SCREEN, DAILY QUEST, EXAM COUNTDOWN & STUDY FEED
// =========================================================================
function getTodayQuest() {
  const list = DAILY_QUESTS[currentTerm] || DAILY_QUESTS.second;
  const dayOfYear = Math.floor(Date.now() / 86400000);
  return list[dayOfYear % list.length];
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

// Exam & Lab Deadline Countdown
function populateExamSubjects() {
  const sel = document.getElementById('examSubjSelect');
  if (!sel) return;
  sel.innerHTML = '';
  ['first', 'second', 'third'].forEach((tKey) => {
    const grp = document.createElement('optgroup');
    grp.label = CURRICULUM[tKey].name;
    CURRICULUM[tKey].subjects.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.code;
      opt.textContent = `${s.code} · ${s.short}`;
      if (tKey === currentTerm && grp.children.length === 0) opt.selected = true;
      grp.appendChild(opt);
    });
    sel.appendChild(grp);
  });
  const gen = document.createElement('option');
  gen.value = 'General';
  gen.textContent = 'General / Other';
  sel.appendChild(gen);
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
  const sorted = [...(progress.exams || [])].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  const upcoming = sorted.filter((ex) => formatCountdown(ex.date).diffDays >= 0);
  renderExamListInto(
    document.getElementById('homeExamList'),
    (upcoming.length ? upcoming : sorted).slice(0, 3),
    'No deadlines added yet — tap + Add to track your next quiz, midterm, or lab report.'
  );
  renderExamListInto(
    document.getElementById('progExamsList'),
    sorted,
    'No exams or lab deadlines scheduled yet.'
  );
}

const examModal = document.getElementById('examModal');
function openExamModal() {
  populateExamSubjects();
  const def = new Date();
  def.setDate(def.getDate() + 7);
  const iso = `${def.getFullYear()}-${String(def.getMonth() + 1).padStart(2, '0')}-${String(def.getDate()).padStart(2, '0')}`;
  document.getElementById('examTitleInput').value = '';
  document.getElementById('examDateInput').value = iso;
  examModal.classList.remove('hidden');
  playFx('tap');
  setTimeout(() => document.getElementById('examTitleInput')?.focus(), 80);
}
document.getElementById('homeAddExamBtn').addEventListener('click', openExamModal);
document.getElementById('progAddExamBtn').addEventListener('click', openExamModal);
document.getElementById('closeExamModal').addEventListener('click', () => examModal.classList.add('hidden'));
examModal.addEventListener('click', (e) => {
  if (e.target === examModal) examModal.classList.add('hidden');
});
document.getElementById('examForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('examTitleInput').value.trim();
  const subj = document.getElementById('examSubjSelect').value;
  const type = document.getElementById('examTypeSelect').value;
  const date = document.getElementById('examDateInput').value;
  if (!title || !date) return;
  progress.exams = [
    { id: `ex_${Date.now()}`, title: title.slice(0, 80), subj, type, date },
    ...(progress.exams || []),
  ].slice(0, 30);
  saveProgress(progress);
  examModal.classList.add('hidden');
  playFx('berry');
  renderExamsViews();
  showToast('Countdown saved!');
});

function renderHome() {
  const data = CURRICULUM[currentTerm];
  document.getElementById('homeSubtitle').textContent = `${data.name} · ${data.subjects.length} subjects ready`;

  // Daily quest preview
  const quest = getTodayQuest();
  const today = getTodayKey();
  const doneToday = Boolean(progress.completedQuests?.[today]);
  const stepSaved = doneToday ? 4 : progress.questProgress?.[today] || 0;
  const pct = doneToday ? 100 : Math.round((stepSaved / 4) * 100);

  document.getElementById('homeQuestTitle').textContent = quest.topic;
  document.getElementById('homeQuestMeta').textContent = doneToday
    ? `${quest.subj} · Completed today!`
    : stepSaved > 0
      ? `${quest.subj} · Step ${stepSaved} of 4 · Tap to continue`
      : `${quest.subj} · Guided 4-step lesson · Tap to start`;
  document.getElementById('homeQuestRing').innerHTML = renderQuestRing(pct);

  // Term summary strip
  document.getElementById('termSummaryHeading').textContent = `${data.name} · ${data.subjects.length} subjects`;
  document.getElementById('termSummaryNames').textContent = data.subjects.map((s) => s.short).join(' · ');
  const streak = computeDayStreak(progress);
  document.getElementById('homeStreakText').textContent = `${streak} day streak`;

  // Dismissible install card
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  document.getElementById('homeInstallCard').classList.toggle('hidden', isStandalone || Boolean(progress.installDismissed));

  renderExamsViews();
  renderStudyFeed();
}

function renderStudyFeed() {
  const wrap = document.getElementById('studyFeedList');
  wrap.innerHTML = '';
  const dismissed = new Set(progress.dismissedFeed || []);
  const today = getTodayKey();
  const quest = getTodayQuest();
  const items = [];

  if (!progress.completedQuests?.[today]) {
    items.push({
      id: `feed-quest-${today}`,
      tag: 'DAILY QUEST',
      icon: 'sparkles',
      tint: 'tint-blush',
      title: `Today's 5-min quest: ${quest.topic}`,
      body: `Master ${quest.ruleTitle} with a worked example and 3 quick questions.`,
      cta: 'Start quest',
      onAction: () => openDailyQuest(),
    });
  }

  if (missedQuizItems.length > 0) {
    items.push({
      id: 'feed-missed',
      tag: 'MISSED DRILL',
      icon: 'refresh',
      tint: 'tint-blush',
      title: `Retry ${missedQuizItems.length} missed question${missedQuizItems.length === 1 ? '' : 's'}`,
      body: 'Turn recent mistakes into easy exam points.',
      cta: 'Drill now',
      onAction: () => {
        activeDeckKey = 'missed';
        navigateTo('practice');
      },
    });
  }

  if (savedReviewers.length > 0) {
    const rev = savedReviewers[0];
    items.push({
      id: `feed-rev-${rev.id}`,
      tag: 'YOUR UPLOAD',
      icon: 'fileText',
      tint: 'tint-lilac',
      title: rev.title,
      body: `${rev.subjectCode} · ${rev.flashcards?.length || 0} flashcards & ${rev.quizQuestions?.length || 0} quiz Qs ready.`,
      cta: 'Open reviewer',
      onAction: () => openGeneratedReviewer(rev),
    });
  }

  const termRes = ALL_RESOURCES.filter((r) => r.term === currentTerm);
  if (termRes.length > 0) {
    const dayIdx = Math.floor(Date.now() / 86400000) % termRes.length;
    const r = termRes[dayIdx];
    items.push({
      id: `feed-res-${today}-${currentTerm}`,
      tag: 'RESOURCE OF THE DAY',
      icon: resourceTypeIcon(r.type),
      tint: 'tint-mint',
      title: r.title,
      body: `${r.subj} · ${r.type}${r.mins ? ` · ~${r.mins} min` : ''}`,
      cta: isEmbeddableSim(r) ? 'Try it' : 'Open resource',
      onAction: () => {
        if (isEmbeddableSim(r)) openSimulation(r, 'home');
        else window.open(r.url, '_blank', 'noopener,noreferrer');
      },
    });
  }

  const termFormulas = FORMULAS.filter((f) => f.term === currentTerm);
  if (termFormulas.length > 0) {
    const f = termFormulas[Math.floor(Date.now() / 86400000) % termFormulas.length];
    items.push({
      id: `feed-formula-${today}-${currentTerm}`,
      tag: 'FORMULA FLASH',
      icon: 'sigma',
      tint: 'tint-doodle',
      title: `Do you remember ${f.name}?`,
      body: 'Tap to reveal the exact equation.',
      revealExpr: f.expr,
      revealTip: f.tip,
    });
  }

  const streak = computeDayStreak(progress);
  items.push({
    id: `feed-streak-${today}`,
    tag: 'STUDY STREAK',
    icon: 'flame',
    tint: 'tint-blush',
    title: streak > 0 ? `Keep your ${streak}-day streak alive` : 'Start your study streak today',
    body: 'Flip a flashcard, answer a quiz question, or run a calculator to log today.',
    cta: 'View progress',
    onAction: () => navigateTo('progress'),
  });

  const visible = items.filter((it) => !dismissed.has(it.id));
  if (visible.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'surface-card center-card';
    empty.innerHTML = `<img src="${SPRITES.celebrate}" alt="Bibble" class="mascot-md" /><div class="card-title">All caught up!</div><div class="caption">Jump into Subjects, Practice, or Tools anytime.</div>`;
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

    if (it.revealExpr) {
      const revealBox = document.createElement('div');
      revealBox.className = 'formula-pill font-mono hidden';
      revealBox.textContent = it.revealExpr;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-secondary btn-sm';
      btn.textContent = 'Tap to reveal formula';
      btn.addEventListener('click', () => {
        playFx('celebrate');
        revealBox.classList.remove('hidden');
        btn.textContent = it.revealTip || 'Formula revealed';
        btn.disabled = true;
      });
      card.append(revealBox, btn);
    } else if (it.cta) {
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

    card.querySelector('.feed-dismiss').addEventListener('click', () => {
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

// Daily Quest 4-Step Interactive Flow
function openDailyQuest(pushHash = true) {
  activeQuest = getTodayQuest();
  const today = getTodayKey();
  questStep = progress.completedQuests?.[today] ? 1 : Math.max(1, Math.min(4, progress.questProgress?.[today] || 1));
  questAnswers = {};
  const subjPool = BUILTIN_QUIZZES.filter((q) => q.subj === activeQuest.subj || q.term === currentTerm);
  questQuizItems = subjPool.slice(0, 3);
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
  playFx('celebrate');
  renderQuestQuiz();
});

// =========================================================================
// 7. SUBJECTS, SUBJECT DETAIL, FLASHCARDS & UPLOAD STUDIO
// =========================================================================
function renderSubjectsScreen() {
  const data = CURRICULUM[currentTerm];
  document.getElementById('subjectsTitle').textContent = data.heading;
  document.getElementById('subjectsMeta').textContent =
    data.unitsBadge === '—' ? `${data.subjects.length} subjects` : data.unitsBadge;
  document.getElementById('termUnitsChip').textContent =
    data.unitsBadge === '—' ? 'Units: —' : data.unitsBadge;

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
  document.querySelectorAll('#screen-subject-detail .seg-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.subtab === name);
  });
  ['notes', 'files', 'cards', 'links'].forEach((p) => {
    document.getElementById(`subpanel-${p}`).classList.toggle('hidden', p !== name);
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
  fcIndex = 0;
  fcFlipped = false;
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
  if (!activeSubject) return;
  const cards = getSubjectCards(activeSubject);
  if (!cards.length) return;
  const card = cards[fcIndex % cards.length];
  const key = `${activeSubject.code}#${fcIndex % cards.length}`;
  const isMastered = masteredSet.has(key);

  document.getElementById('fcCounter').textContent = `${(fcIndex % cards.length) + 1} / ${cards.length}`;
  document.getElementById('fcSideBadge').textContent = fcFlipped ? 'ANSWER' : 'QUESTION';
  document.getElementById('fcText').textContent = fcFlipped ? card.a : card.q;
  document.getElementById('fcMasterLabel').textContent = isMastered ? 'Mastered' : 'Mark mastered';
}

const flashcardBtn = document.getElementById('flashcardBtn');
flashcardBtn.addEventListener('click', () => {
  if (!activeSubject) return;
  fcFlipped = !fcFlipped;
  renderFlashcard();
  playFx(fcFlipped ? 'celebrate' : 'tap');
  recordActivityToday(progress);
});

// Swipe gesture for flashcards
let swipeStartX = 0;
flashcardBtn.addEventListener('touchstart', (e) => {
  swipeStartX = e.changedTouches[0]?.clientX || 0;
}, { passive: true });
flashcardBtn.addEventListener('touchend', (e) => {
  const dx = (e.changedTouches[0]?.clientX || 0) - swipeStartX;
  if (Math.abs(dx) > 48 && activeSubject) {
    const len = getSubjectCards(activeSubject).length;
    fcIndex = dx < 0 ? (fcIndex + 1) % len : (fcIndex - 1 + len) % len;
    fcFlipped = false;
    renderFlashcard();
    playFx('tap');
  }
}, { passive: true });

document.getElementById('fcPrevBtn').addEventListener('click', () => {
  if (!activeSubject) return;
  const len = getSubjectCards(activeSubject).length;
  fcIndex = (fcIndex - 1 + len) % len;
  fcFlipped = false;
  renderFlashcard();
  playFx('tap');
});
document.getElementById('fcNextBtn').addEventListener('click', () => {
  if (!activeSubject) return;
  const len = getSubjectCards(activeSubject).length;
  fcIndex = (fcIndex + 1) % len;
  fcFlipped = false;
  renderFlashcard();
  playFx('tap');
});
document.getElementById('fcMasterBtn').addEventListener('click', () => {
  if (!activeSubject) return;
  const len = getSubjectCards(activeSubject).length;
  const key = `${activeSubject.code}#${fcIndex % len}`;
  if (masteredSet.has(key)) {
    masteredSet.delete(key);
    playFx('tap');
  } else {
    masteredSet.add(key);
    recordActivityToday(progress);
    playFx('celebrate');
    showToast('Card marked mastered!');
  }
  persistMastered();
  renderFlashcard();
});

document.getElementById('subjectUploadBtn').addEventListener('click', () => {
  if (activeSubject) {
    const sel = document.getElementById('uploadSubjectSelect');
    const val = JSON.stringify({ term: currentTerm, code: activeSubject.code, title: activeSubject.title });
    if ([...sel.options].some((o) => o.value === val)) sel.value = val;
  }
  navigateTo('upload');
});

// Upload & Study Studio
const uploadSubjectSelect = document.getElementById('uploadSubjectSelect');
const customSubjectRow = document.getElementById('customSubjectRow');
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');

function populateUploadSubjects() {
  uploadSubjectSelect.innerHTML = '';
  ['first', 'second', 'third'].forEach((tKey) => {
    const grp = document.createElement('optgroup');
    grp.label = CURRICULUM[tKey].name;
    CURRICULUM[tKey].subjects.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = JSON.stringify({ term: tKey, code: s.code, title: s.title });
      opt.textContent = `${s.code} — ${s.short}`;
      if (tKey === currentTerm && grp.children.length === 0) opt.selected = true;
      grp.appendChild(opt);
    });
    uploadSubjectSelect.appendChild(grp);
  });
  const customOpt = document.createElement('option');
  customOpt.value = '__custom__';
  customOpt.textContent = '+ Add Custom Subject...';
  uploadSubjectSelect.appendChild(customOpt);
  customSubjectRow.classList.add('hidden');
}

uploadSubjectSelect.addEventListener('change', () => {
  customSubjectRow.classList.toggle('hidden', uploadSubjectSelect.value !== '__custom__');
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
  const title = document.getElementById('uploadTitleInput').value.trim();
  const content = document.getElementById('uploadContentInput').value.trim();
  if (content.length < 25) {
    playFx('side_eye');
    showToast('Upload a file or paste at least 25 characters of notes first.');
    return;
  }

  let subjCode = 'BET-CUSTOM';
  let subjTitle = 'Custom Subject';
  let termVal = currentTerm;
  if (uploadSubjectSelect.value === '__custom__') {
    subjCode = document.getElementById('customSubjCode').value.trim().toUpperCase() || 'CUSTOM-T';
    subjTitle = document.getElementById('customSubjTitle').value.trim() || 'Custom BET Subject';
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
      const resId = await createUserDoc('resources', {
        ownerId: currentUser.uid,
        term: termVal,
        subjectCode: subjCode.slice(0, 40),
        subjectTitle: subjTitle.slice(0, 140),
        title: finalTitle.slice(0, 160),
        sourceType: uploadedFileName ? 'file' : 'notes',
        fileName: uploadedFileName || 'pasted-notes.txt',
        content: content.slice(0, 38000),
        createdAt: Date.now(),
      });
      await createUserDoc('reviewers', {
        ownerId: currentUser.uid,
        resourceId: resId,
        term: termVal,
        subjectCode: subjCode.slice(0, 40),
        subjectTitle: subjTitle.slice(0, 140),
        title: finalTitle.slice(0, 160),
        summary: packet.summary,
        keyConcepts: packet.keyConcepts,
        flashcards: packet.flashcards,
        quizQuestions: packet.quizQuestions,
        createdAt: Date.now(),
      });
    } catch {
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
  revFcIndex = 0;
  revFcFlipped = false;
  document.getElementById('revSubjTag').textContent = rev.subjectCode;
  document.getElementById('revTitle').textContent = rev.title;
  document.getElementById('revSummary').textContent = rev.summary;

  const list = document.getElementById('revConceptsList');
  list.innerHTML = '';
  (rev.keyConcepts || []).forEach((c) => {
    const d = document.createElement('div');
    d.className = 'surface-card stack-8';
    d.innerHTML = `<div class="card-title">${c.term}</div><div class="caption">${c.definition}</div>`;
    list.appendChild(d);
  });

  renderRevFlashcard();
  navigateTo('reviewer', { hash: '#reviewer' });
}

function renderRevFlashcard() {
  const cards = activeGeneratedReviewer?.flashcards || [];
  if (!cards.length) return;
  const c = cards[revFcIndex % cards.length];
  document.getElementById('revFcCounter').textContent = `${(revFcIndex % cards.length) + 1} / ${cards.length}`;
  document.getElementById('revFcSide').textContent = revFcFlipped ? 'ANSWER' : 'QUESTION';
  document.getElementById('revFcText').textContent = revFcFlipped ? c.a : c.q;
}

document.getElementById('revFlashcardBtn').addEventListener('click', () => {
  revFcFlipped = !revFcFlipped;
  renderRevFlashcard();
  playFx(revFcFlipped ? 'celebrate' : 'tap');
});
document.getElementById('revFcPrev').addEventListener('click', () => {
  const len = activeGeneratedReviewer?.flashcards?.length || 1;
  revFcIndex = (revFcIndex - 1 + len) % len;
  revFcFlipped = false;
  renderRevFlashcard();
  playFx('tap');
});
document.getElementById('revFcNext').addEventListener('click', () => {
  const len = activeGeneratedReviewer?.flashcards?.length || 1;
  revFcIndex = (revFcIndex + 1) % len;
  revFcFlipped = false;
  renderRevFlashcard();
  playFx('tap');
});
document.getElementById('revDownloadBtn').addEventListener('click', () => {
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
        <div class="overline">${rev.subjectCode}</div>
        <div class="card-title">${rev.title}</div>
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
    if (currentScreen === 'resources') renderResourcesList();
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
    if (currentScreen === 'resources') renderResourcesList();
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

  const subjChips = [
    { key: 'all', label: `All ${CURRICULUM[currentTerm].name}` },
    { key: 'saved', label: `Saved (${progress.savedResources.length})` },
    ...termSubjs.map((s) => ({ key: s.code, label: s.short, labCode: s.labCode })),
    { key: 'all-terms', label: 'All 3 Terms (89)' },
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

  document.getElementById('resCountChip').textContent = `${filtered.length} resources`;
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
      <span class="flex-1">${optText}</span>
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

  const fbCard = document.getElementById('quizFeedbackCard');
  if (quizChecked) {
    const isRight = quizSelected === item.ans;
    fbCard.classList.remove('hidden');
    fbCard.classList.toggle('is-error', !isRight);
    document.getElementById('quizFbIcon').innerHTML = iconSvg(isRight ? 'checkCircle' : 'xCircle', 20);
    document.getElementById('quizFbTitle').textContent = isRight ? 'Bibble says: You got it!' : 'Bibble says: Almost!';
    document.getElementById('quizFbText').textContent = item.exp;
    primaryBtn.textContent = cur >= total ? 'Start another round' : 'Next question';
    primaryBtn.disabled = false;
  } else {
    fbCard.classList.add('hidden');
    primaryBtn.textContent = 'Check';
    primaryBtn.disabled = quizSelected === null;
  }
}

async function autoSaveQuizScore(subjCode) {
  if (quizSessionTotal <= 0) return;
  const attempt = {
    subjectCode: String(subjCode || currentTerm.toUpperCase()).slice(0, 40),
    sourceTitle: activeDeckKey === 'all' ? CURRICULUM[currentTerm].name : activeDeckKey.replace(/^(custom:|rev:)/, ''),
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
      playFx('celebrate', document.getElementById('quizPrimaryBtn'));
    } else {
      if (!missedQuizItems.some((m) => m.q === item.q)) missedQuizItems.push(item);
      playFx('side_eye');
    }
    recordActivityToday(progress);
    // Auto-save every 3 questions or at deck end
    if (quizSessionTotal % 3 === 0 || (quizIdx + 1) >= quizPool.length) {
      autoSaveQuizScore(item.subj);
    }
    renderPracticeDeckChips();
    renderCurrentQuestion();
  } else {
    quizIdx = (quizIdx + 1) % quizPool.length;
    quizSelected = null;
    quizChecked = false;
    playFx('hmp');
    renderCurrentQuestion();
  }
});

// =========================================================================
// 10. TOOLS (12 CALCULATORS + 118-ELEMENT PERIODIC TABLE + FORMULA BANK)
// =========================================================================
function setToolsSegment(seg) {
  document.querySelectorAll('#screen-tools .seg-btn').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.toolseg === seg);
  });
  document.getElementById('tools-seg-calcs').classList.toggle('hidden', seg !== 'calcs');
  document.getElementById('tools-seg-periodic').classList.toggle('hidden', seg !== 'periodic');
  document.getElementById('tools-seg-formulas').classList.toggle('hidden', seg !== 'formulas');
  if (seg === 'periodic') renderPeriodicTable();
  if (seg === 'formulas') renderFormulaBank();
}

document.querySelectorAll('#screen-tools .seg-btn').forEach((b) => {
  b.addEventListener('click', () => {
    playFx('tap');
    setToolsSegment(b.dataset.toolseg);
  });
});

document.getElementById('toolsSearch').addEventListener('input', (e) => {
  toolsSearchQuery = e.target.value;
  renderToolsScreen();
  renderPeriodicTable();
  renderFormulaBank();
});

function renderToolsScreen() {
  const q = toolsSearchQuery.trim().toLowerCase();
  const matching = CALCULATOR_CATALOG.filter(
    (c) => !q || `${c.name} ${c.shortDesc} ${c.subj} ${c.formula}`.toLowerCase().includes(q)
  );

  const essWrap = document.getElementById('essentialsCalcList');
  const moreWrap = document.getElementById('moreCalcGrid');
  essWrap.innerHTML = '';
  moreWrap.innerHTML = '';

  const essentials = matching.filter((c) => c.essential);
  const more = matching.filter((c) => !c.essential);

  essentials.forEach((c) => {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'list-row-card';
    row.innerHTML = `
      <div class="row-gap-12 min-w-0 flex-1">
        <span class="icon-tile ${c.tint}">${iconSvg(c.icon, 20)}</span>
        <div class="min-w-0">
          <div class="card-title">${c.name}</div>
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
      <span class="card-title">${c.name}</span>
      <span class="caption">${c.subj}</span>
    `;
    tile.addEventListener('click', () => {
      playFx('tap');
      openCalculator(c.id);
    });
    moreWrap.appendChild(tile);
  });

  renderPeriodicTable();
  renderFormulaBank();
}

function renderPeriodicTable() {
  const chipWrap = document.getElementById('periodicCatChips');
  const detailWrap = document.getElementById('periodicDetailCard');
  const grid = document.getElementById('periodicGrid');
  if (!chipWrap || !detailWrap || !grid) return;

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

  let activeEl = filtered.find((e) => e.z === selectedElementZ) || filtered[0] || PERIODIC_ELEMENTS[5];
  if (activeEl) selectedElementZ = activeEl.z;

  const catInfo = ELEMENT_CATEGORIES[activeEl.category] || { label: activeEl.category, cls: '' };
  detailWrap.innerHTML = `
    <div class="row-gap-12">
      <div class="el-detail-tile ${catInfo.cls}">
        <span class="el-z" style="align-self:center;padding:0;">${activeEl.z}</span>
        <span class="el-detail-sym">${activeEl.symbol}</span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="overline">${catInfo.label} · PERIOD ${activeEl.period}${activeEl.group ? ` · GROUP ${activeEl.group}` : ''}</div>
        <div class="section-title">${activeEl.name} (${activeEl.symbol})</div>
        <div class="caption font-mono">${activeEl.mass} g/mol · ${activeEl.phase}</div>
      </div>
    </div>
    <div class="el-meta-pills">
      <span class="chip-soft font-mono">e⁻: ${activeEl.config}</span>
      <span class="chip-soft">Z = ${activeEl.z}</span>
      <span class="chip-soft">Phase: ${activeEl.phase}</span>
    </div>
    <div class="row-gap-8">
      <button id="elUseMolarBtn" class="btn-secondary btn-sm" type="button">${iconSvg('calculator', 15)}<span>Use in Molar Mass</span></button>
      <button id="elAskBibbleBtn" class="outline-chip-btn btn-sm" type="button">${iconSvg('sparkles', 15)}<span>Ask Bibble</span></button>
    </div>
  `;

  detailWrap.querySelector('#elUseMolarBtn').addEventListener('click', () => {
    playFx('berry');
    openCalculator('molar', true, { formula: activeEl.symbol });
  });
  detailWrap.querySelector('#elAskBibbleBtn').addEventListener('click', () => {
    openTalkSheet();
    solveBibblePrompt(
      `Give me a concise ChemE study summary for ${activeEl.name} (${activeEl.symbol}, Z=${activeEl.z}, atomic mass ${activeEl.mass} g/mol): key properties, common lab compounds, and industrial uses.`
    );
  });

  grid.innerHTML = '';
  if (!filtered.length) {
    grid.innerHTML = '<div class="caption" style="grid-column:1/-1;">No elements match your search.</div>';
    return;
  }

  filtered.forEach((el) => {
    const info = ELEMENT_CATEGORIES[el.category] || { cls: '' };
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = `el-tile ${info.cls} ${el.z === activeEl.z ? 'is-selected' : ''}`;
    tile.innerHTML = `
      <span class="el-z">${el.z}</span>
      <span class="el-sym">${el.symbol}</span>
      <span class="el-name">${el.name}</span>
      <span class="el-mass font-mono">${el.mass}</span>
    `;
    tile.addEventListener('click', () => {
      selectedElementZ = el.z;
      playFx('tap');
      renderPeriodicTable();
    });
    grid.appendChild(tile);
  });
}

function renderFormulaBank() {
  const chipWrap = document.getElementById('formulaTermChips');
  chipWrap.innerHTML = '';
  const activeTermTarget = formulaTermFilter === 'current' ? currentTerm : formulaTermFilter;
  const termFilters = [
    { key: 'all', label: 'All Terms' },
    { key: 'first', label: 'First Term' },
    { key: 'second', label: 'Second Term' },
    { key: 'third', label: 'Third Term' },
  ];
  termFilters.forEach((tf) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `filter-chip ${activeTermTarget === tf.key ? 'is-active' : ''}`;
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

  const items = FORMULAS.filter((f) => {
    if (activeTermTarget !== 'all' && f.term !== activeTermTarget) return false;
    if (q && !`${f.subj} ${f.name} ${f.expr} ${f.tip}`.toLowerCase().includes(q)) return false;
    return true;
  });

  if (!items.length) {
    list.innerHTML = '<div class="caption">No matching formulas found.</div>';
    return;
  }

  items.forEach((f) => {
    const card = document.createElement('div');
    card.className = 'surface-card formula-card';
    card.innerHTML = `
      <div class="row-between">
        <div class="min-w-0 flex-1">
          <span class="chip-soft">${f.subj}</span>
          <div class="card-title" style="margin-top:6px;">${f.name}</div>
        </div>
        <button class="icon-sq-btn copy-formula-btn" type="button" aria-label="Copy formula">${iconSvg('copy', 18)}</button>
      </div>
      <div class="formula-expr font-mono">${f.expr}</div>
      <div class="caption">${f.tip}</div>
    `;
    card.querySelector('.copy-formula-btn').addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(`${f.name}: ${f.expr}`).catch(() => {});
      playFx('tap');
      showToast('Formula copied!');
    });
    list.appendChild(card);
  });
}

function openCalculator(calcId, pushHash = true, prefillValues = null) {
  const calc = CALCULATOR_CATALOG.find((c) => c.id === calcId) || CALCULATOR_CATALOG[0];
  activeCalcId = calc.id;
  activeCalcMode = calc.modes ? calc.modes[0].id : null;

  document.getElementById('calcFormulaChip').textContent = calc.formula;
  document.getElementById('calcSubjOverline').textContent = calc.subj;
  document.getElementById('calcScreenTitle').textContent = calc.name;
  document.getElementById('calcTipText').textContent = calc.tip;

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
  }

  const fields = calc.modes ? calc.fieldsByMode[activeCalcMode] : calc.fields;
  const grid = document.createElement('div');
  grid.className = 'grid-2-inputs';

  fields.forEach((f) => {
    const group = document.createElement('div');
    group.className = 'field-group';
    if (f.full) group.style.gridColumn = '1 / -1';
    const inpId = `calc-in-${f.id}`;
    const initVal = prefillValues && prefillValues[f.id] !== undefined ? prefillValues[f.id] : f.value;
    const unitTag = f.unit ? `<span class="input-unit-tag">${f.unit}</span>` : '';
    group.innerHTML = `
      <label for="${inpId}" class="field-label">${f.label}</label>
      <div class="input-with-unit">
        <input id="${inpId}" data-field="${f.id}" type="${f.type}" step="any" value="${escapeHtmlStr(initVal)}" placeholder="${escapeHtmlStr(f.placeholder || '')}" class="bet-input ${f.type === 'number' || calc.id === 'molar' || calc.id === 'balancer' ? 'font-mono' : ''}" ${!f.unit ? 'style="padding-right:14px;"' : ''} />
        ${unitTag}
      </div>
    `;
    group.querySelector('input').addEventListener('input', () => runActiveCalculator(calc, true));
    grid.appendChild(group);
  });
  wrap.appendChild(grid);

  const showPresets = calc.presets && (!calc.modes || activeCalcMode === calc.modes[0].id);
  if (showPresets) {
    const row = document.createElement('div');
    row.className = 'chip-scroller';
    calc.presets.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'filter-chip';
      const isObj = typeof p === 'object' && p !== null;
      b.textContent = isObj ? p.label : p;
      b.addEventListener('click', () => {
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
    wrap.appendChild(row);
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
  wrap.querySelectorAll('[data-field]').forEach((el) => {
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
    bd.innerHTML = (res.breakdown || []).map((t) => `<span class="breakdown-pill font-mono">${t}</span>`).join('');
    lastCalcCopyText = `${calc.name}: ${res.bigNum} ${res.bigUnit} (${res.equation})`;
    if (!silent) {
      progress.calcRuns = (progress.calcRuns || 0) + 1;
      recordActivityToday(progress);
      saveProgress(progress);
      const rc = document.getElementById('calcResultCard');
      if (rc) {
        rc.classList.remove('is-flashing');
        void rc.offsetWidth;
        rc.classList.add('is-flashing');
      }
      playFx('chatter', rc);
    }
  } catch (err) {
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
  const list = document.getElementById('progAiCardsList');
  const cnt = document.getElementById('progAiCardCount');
  if (!list || !cnt) return;
  const cards = progress.aiFlashcards || [];
  cnt.textContent = `${cards.length} saved from chat`;
  list.innerHTML = '';
  if (!cards.length) {
    list.innerHTML = '<div class="caption">Tap "Save card" under any Bibble AI reply to turn explanations into quick flashcards.</div>';
    return;
  }
  cards.forEach((c) => {
    const row = document.createElement('div');
    row.className = 'ai-card-row';

    const mainBtn = document.createElement('button');
    mainBtn.type = 'button';
    mainBtn.className = 'ai-card-main';
    const meta = document.createElement('div');
    meta.className = 'overline';
    meta.textContent = `${c.subj || 'ChemE'} · Tap to flip`;
    const qDiv = document.createElement('div');
    qDiv.className = 'ai-card-q';
    qDiv.textContent = c.q;
    const aDiv = document.createElement('div');
    aDiv.className = 'ai-card-a hidden';
    aDiv.innerHTML = formatChatMarkdown(c.a);
    mainBtn.append(meta, qDiv, aDiv);
    mainBtn.addEventListener('click', () => {
      aDiv.classList.toggle('hidden');
      playFx(aDiv.classList.contains('hidden') ? 'tap' : 'hmp');
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'row-icon-del';
    delBtn.setAttribute('aria-label', 'Delete saved flashcard');
    delBtn.innerHTML = iconSvg('trash', 15);
    delBtn.addEventListener('click', () => {
      progress.aiFlashcards = (progress.aiFlashcards || []).filter((x) => x.id !== c.id);
      saveProgress(progress);
      playFx('tap');
      renderSavedAiCards();
      showToast('Flashcard removed');
    });

    row.append(mainBtn, delBtn);
    list.appendChild(row);
  });
}

function renderProgressScreen() {
  const attempts = getAllAttempts();
  document.getElementById('statMastered').textContent = String(masteredSet.size);
  document.getElementById('statQuizzes').textContent = String(attempts.length);

  if (attempts.length) {
    const avg = Math.round(
      attempts.reduce((sum, a) => sum + (a.score / Math.max(1, a.total)) * 100, 0) / attempts.length
    );
    document.getElementById('statAvgScore').textContent = `${avg}%`;
  } else {
    document.getElementById('statAvgScore').textContent = '—';
  }

  document.getElementById('progMissedDesc').textContent =
    missedQuizItems.length > 0
      ? `${missedQuizItems.length} missed question${missedQuizItems.length === 1 ? '' : 's'} ready to drill.`
      : 'No missed questions right now — keep practicing!';

  // 4-week calendar
  const streak = computeDayStreak(progress);
  document.getElementById('progStreakNum').textContent = `${streak} day${streak === 1 ? '' : 's'}`;
  const cal = document.getElementById('streakCalendarGrid');
  cal.innerHTML = getLast28Days(progress)
    .map(
      (d) => `<div class="cal-day ${d.active ? 'is-active' : ''} ${d.isToday ? 'is-today' : ''}" title="${d.key}"><span>${d.weekday}</span><span>${d.dayNum}</span></div>`
    )
    .join('');

  // Mastery per subject
  const termData = CURRICULUM[currentTerm];
  document.getElementById('progTermBadge').textContent = termData.name;
  const barsWrap = document.getElementById('subjectMasteryBars');
  barsWrap.innerHTML = '';
  termData.subjects.forEach((s) => {
    const cards = getSubjectCards(s);
    const done = cards.filter((_, idx) => masteredSet.has(`${s.code}#${idx}`)).length;
    const pct = cards.length ? Math.round((done / cards.length) * 100) : 0;
    const row = document.createElement('div');
    row.className = 'stack-8';
    row.innerHTML = `
      <div class="section-row">
        <span class="caption" style="color:var(--ink-plum);font-weight:700;">${s.short}</span>
        <span class="caption-berry">${done}/${cards.length} (${pct}%)</span>
      </div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    `;
    barsWrap.appendChild(row);
  });

  // Quiz score history SVG line chart
  renderScoreChart(attempts);

  // StudyBibble v3 Progress Modules: Chat History, Saved AI Flashcards, Exam Countdown
  renderChatHistoryViews();
  renderSavedAiCards();
  renderExamsViews();

  // Badges
  const badges = computeBadges(progress, attempts.length);
  const badgeWrap = document.getElementById('badgesGrid');
  badgeWrap.innerHTML = '';
  badges.forEach((b) => {
    const card = document.createElement('div');
    card.className = `surface-card badge-card ${b.earned ? 'is-earned' : ''}`;
    card.innerHTML = `
      <div class="row-between">
        <span class="icon-tile ${b.tint}">${iconSvg(b.icon, 20)}</span>
        ${b.earned ? `<span class="chip-soft">Earned</span>` : `<span class="caption">Locked</span>`}
      </div>
      <div class="card-title">${b.name}</div>
      <div class="caption">${b.desc}</div>
    `;
    badgeWrap.appendChild(card);
  });
}

function renderScoreChart(attempts) {
  const wrap = document.getElementById('scoreChartWrap');
  const recent = [...attempts].slice(0, 10).reverse();
  if (recent.length < 2) {
    wrap.innerHTML = `<div class="caption">Complete at least 2 practice quizzes to see your score trend chart.</div>`;
    return;
  }
  const W = 320;
  const H = 120;
  const pad = 18;
  const pts = recent.map((a, idx) => {
    const x = pad + (idx / (recent.length - 1)) * (W - pad * 2);
    const pct = Math.min(100, Math.max(0, (a.score / Math.max(1, a.total)) * 100));
    const y = H - pad - (pct / 100) * (H - pad * 2);
    return { x, y, pct: Math.round(pct) };
  });
  const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="120" role="img" aria-label="Quiz score percentage trend">
      <line x1="${pad}" y1="${H - pad}" x2="${W - pad}" y2="${H - pad}" stroke="var(--border-soft)" stroke-width="1" />
      <line x1="${pad}" y1="${H / 2}" x2="${W - pad}" y2="${H / 2}" stroke="var(--bg-lilac)" stroke-width="1" stroke-dasharray="4 4" />
      <polyline fill="none" stroke="var(--accent-berry)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />
      ${pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="var(--accent-berry)" stroke="var(--bg-surface)" stroke-width="1.5"><title>${p.pct}%</title></circle>`).join('')}
    </svg>
  `;
}

document.getElementById('progDrillBtn').addEventListener('click', () => {
  activeDeckKey = missedQuizItems.length > 0 ? 'missed' : 'all';
  buildQuizDeckPool();
  navigateTo('practice');
});
document.getElementById('progOpenChatBtn').addEventListener('click', () => openTalkSheet());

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
  const now = Math.max(Date.now(), activeChatCreatedAt);
  const termVal = ['first', 'second', 'third'].includes(currentTerm) ? currentTerm : 'custom';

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
  activeChatCreatedAt = session.createdAt || Date.now();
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
  const cnt = document.getElementById('progChatCount');
  if (cnt) {
    cnt.textContent = `${sessions.length} saved study chat${sessions.length === 1 ? '' : 's'}${currentUser ? ' · Cloud synced' : ''}`;
  }
  renderChatHistoryListInto(
    document.getElementById('chatHistoryList'),
    sessions.slice(0, 15),
    'Your conversations with Bibble auto-save here.'
  );
  renderChatHistoryListInto(
    document.getElementById('progChatHistoryList'),
    sessions.slice(0, 12),
    'Ask Bibble a question to save your first study chat here.'
  );
}

function startFreshChat(withSound = false) {
  activeChatId = `chat_${Date.now()}`;
  activeChatCreatedAt = Date.now();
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

// Responsive slot placement: move single DOM nodes between Desktop sidebar (>=1024px) & Mobile bars (<1024px)
const desktopLayoutMq = window.matchMedia('(min-width: 1024px)');
function syncResponsiveSlots(isDesktop = desktopLayoutMq.matches) {
  const brandBtnEl = document.getElementById('brandBtn');
  const termSelEl = document.getElementById('termSelect');
  const topAvatarEl = document.getElementById('topAvatarBtn');

  const brandTarget = document.getElementById(isDesktop ? 'sidebarBrandSlot' : 'mobileBrandSlot');
  const termTarget = document.getElementById(isDesktop ? 'sidebarTermSlot' : 'mobileTermSlot');
  const acctTarget = document.getElementById(isDesktop ? 'sidebarAccountSlot' : 'mobileAccountSlot');

  if (brandBtnEl && brandTarget && brandBtnEl.parentElement !== brandTarget) {
    brandTarget.appendChild(brandBtnEl);
  }
  if (termSelEl && termTarget && termSelEl.parentElement !== termTarget) {
    termTarget.appendChild(termSelEl);
  }
  if (acctTarget) {
    [authBtn, userChip, topAvatarEl].forEach((node) => {
      if (node && node.parentElement !== acctTarget) acctTarget.appendChild(node);
    });
  }
}
syncResponsiveSlots();
if (desktopLayoutMq.addEventListener) {
  desktopLayoutMq.addEventListener('change', (e) => syncResponsiveSlots(e.matches));
} else if (desktopLayoutMq.addListener) {
  desktopLayoutMq.addListener((e) => syncResponsiveSlots(e.matches));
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
  if (e.key !== 'Escape') return;
  if (!document.getElementById('cameraModal')?.classList.contains('hidden')) {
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
      renderChatAttachmentPreview();
      playFx('berry', sourceBtn);
      showToast(`Photo ready: ${pendingChatAttachment.name}`);
      document.getElementById('chatInput')?.focus();
      return;
    }

    if (file.size > 6 * 1024 * 1024) {
      showToast('File is too large (max 6 MB).');
      playFx('side_eye');
      return;
    }
    showToast(`Reading ${file.name}...`);
    const extracted = await extractTextFromFile(file);
    pendingChatAttachment = {
      kind: 'text',
      name: extracted.fileName || file.name,
      text: extracted.text,
    };
    renderChatAttachmentPreview();
    playFx('berry', sourceBtn);
    showToast(`Attached ${file.name} — ask Bibble anything about it!`);
    document.getElementById('chatInput')?.focus();
  } catch (err) {
    showToast(err?.message || 'Could not read that file.');
    playFx('side_eye');
  }
}

document.getElementById('chatAttachBtn').addEventListener('click', () => {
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
document.getElementById('cameraSnapBtn').addEventListener('click', () => {
  const vid = document.getElementById('cameraVideo');
  if (!vid || !vid.videoWidth) return;
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(vid.videoWidth, vid.videoHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(vid.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(vid.videoHeight * scale));
  canvas.getContext('2d').drawImage(vid, 0, 0, canvas.width, canvas.height);
  const jpegUrl = canvas.toDataURL('image/jpeg', 0.88);
  stopCameraStream();
  pendingChatAttachment = {
    kind: 'image',
    name: `camera-${new Date().toTimeString().slice(0, 5).replace(':', '')}.jpg`,
    mimeType: 'image/jpeg',
    base64: jpegUrl.split(',')[1] || '',
    previewUrl: jpegUrl,
  };
  renderChatAttachmentPreview();
  playFx('berry', document.getElementById('chatCameraBtn'));
  showToast('Photo snapped! Ask Bibble to solve or explain it.');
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
        showToast('Saved to Progress → Bibble flashcards!');
      });

      actions.append(copyBtn, saveBtn);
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

    try {
      const ctx = buildBibbleContext();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
      chatBusy = false;
      sendBtn.disabled = false;
      return;
    } catch (err) {
      thinkingEl.remove();
      chatBusy = false;
      sendBtn.disabled = false;
      const localFallback = !att ? tryLocalBibbleSolver(trimmed) : null;
      if (localFallback) {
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

function updatePomoUI() {
  const m = String(Math.floor(pomoSeconds / 60)).padStart(2, '0');
  const s = String(pomoSeconds % 60).padStart(2, '0');
  const txt = `${m}:${s}`;
  document.getElementById('pomoClock').textContent = txt;
  document.getElementById('topTimerText').textContent = txt;
  document.getElementById('topTimerPill').classList.toggle('is-running', Boolean(pomoTimer));
}

const timerModal = document.getElementById('timerModal');
document.getElementById('topTimerPill').addEventListener('click', () => {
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
    e.currentTarget.textContent = 'Resume';
    updatePomoUI();
    return;
  }
  e.currentTarget.textContent = 'Pause';
  playFx('hmp');
  pomoTimer = setInterval(() => {
    if (pomoSeconds > 0) {
      pomoSeconds--;
      updatePomoUI();
    } else {
      clearInterval(pomoTimer);
      pomoTimer = null;
      document.getElementById('pomoStartBtn').textContent = 'Start';
      updatePomoUI();
      playFx('sleepy');
      showToast('Time is up! Hydrate and take a 5-minute break.');
    }
  }, 1000);
  updatePomoUI();
});

document.getElementById('pomoBreakBtn').addEventListener('click', (e) => {
  clearInterval(pomoTimer);
  pomoTimer = null;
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

document.getElementById('homeInstallBtn').addEventListener('click', openInstallFlow);
document.getElementById('settingsInstallBtn').addEventListener('click', openInstallFlow);
document.getElementById('nativeInstallBtn').addEventListener('click', openInstallFlow);
document.getElementById('closeInstallModal').addEventListener('click', () => installModal.classList.add('hidden'));
installModal.addEventListener('click', (e) => {
  if (e.target === installModal) installModal.classList.add('hidden');
});
document.getElementById('copyAppLinkBtn').addEventListener('click', () => {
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
// 15. INIT
// =========================================================================
hydrateStaticIcons();
populateUploadSubjects();
renderQuickChips();
renderSavedLibrary();
renderChatHistoryViews();
renderSavedAiCards();
renderExamsViews();
appendChat(
  'bibble',
  'Hmp-hmp! Welcome to **StudyBibble**! Ask me **anything** — molar mass, balanced equations, weak acid `pH`, calculus, Taglish explanations, attach a file/photo, or tap my face for Fairytopia voices!',
  'welcome',
  { silent: true, isGreeting: true }
);
checkGeminiServerStatus();
updatePomoUI();
applyHashRoute();
