import './styles.css';
import {
  SPRITES,
  MOODS,
  CURRICULUM,
  FORMULAS,
  BUILTIN_QUIZZES,
  VERIFIED_RESOURCES,
} from './data/curriculum.js';
import { SUBJECT_PACKS } from './data/subjectHandouts.js';
import { generateStudyPacket } from './lib/reviewerGenerator.js';
import { computeMolarMass } from './lib/molarMass.js';
import { playBibbleEffect } from './lib/bibbleVoice.js';
import {
  ensureSignedIn,
  signInWithGooglePopup,
  signOutUser,
  subscribeAuth,
  subscribeUserCollection,
  createUserDoc,
  removeUserDoc,
  getStandaloneUrl,
  isEmbeddedWebview,
} from './firebase.js';

// =========================================================================
// 1. APP STATE
// =========================================================================
let currentUser = null;
let currentTerm = 'second';
let voiceOn = true;
let streak = 0;

let savedResources = [];
let savedReviewers = [];
let savedAttempts = [];
let unsubResources = null;
let unsubReviewers = null;
let unsubAttempts = null;

let activeGeneratedReviewer = null;
let revFcIndex = 0;
let revFcFlipped = false;

let activeSubject = null;
let fcIndex = 0;
let fcFlipped = false;
const masteredCards = new Set();

let quizPool = [];
let quizIdx = 0;
let quizCorrect = 0;
let quizTotal = 0;
let quizAnswered = false;
let currentQuizItem = null;
let missedQuizItems = [];
let currentQuizLabel = 'Second Term';
let currentQuizSubjectCode = 'BET-MIX';

let uploadedFileName = '';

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

// =========================================================================
// 2. FAIRYTOPIA BIBBLE "HMP-HMP!" SOUND EFFECTS + SPARKLES + MOOD
// =========================================================================
const bibbleStageBtn = document.getElementById('bibbleStageBtn');
const bibbleImg = document.getElementById('bibbleImg');
const consoleMiniImg = document.getElementById('consoleMiniImg');
const bibbleSpeech = document.getElementById('bibbleSpeech');
const bibbleMoodPill = document.getElementById('bibbleMoodPill');
const streakBadge = document.getElementById('streakBadge');

let bounceTimer = null;

function playBibbleSound(type = 'hmp') {
  const durMs = playBibbleEffect(type, voiceOn);
  if (durMs > 0) {
    bibbleStageBtn.classList.add('is-talking');
    clearTimeout(bounceTimer);
    bounceTimer = setTimeout(() => {
      bibbleStageBtn.classList.remove('is-talking');
    }, Math.max(260, durMs));
  }
}

function spawnSparkles(x, y, glyphs = ['✦', '🫧', '✧', '♡']) {
  if (!x && !y) return;
  const colors = ['#D6337D', '#7AC6D8', '#9B5DE5', '#F59E0B'];
  for (let i = 0; i < 5; i++) {
    const el = document.createElement('span');
    el.className = 'pop-particle';
    el.textContent = glyphs[i % glyphs.length];
    el.style.color = colors[i % colors.length];
    el.style.left = `${x + (Math.random() - 0.5) * 32}px`;
    el.style.top = `${y - 10}px`;
    el.style.setProperty('--dx', `${(Math.random() - 0.5) * 86}px`);
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 900);
  }
}

function setMood(moodKey, speechText, evt = null) {
  const m = MOODS[moodKey] || MOODS.welcome;
  const src = SPRITES[moodKey] || SPRITES.welcome;
  bibbleImg.src = src;
  consoleMiniImg.src = src;
  bibbleMoodPill.textContent = `${m.pill} · tap Bibble`;
  if (speechText) bibbleSpeech.textContent = speechText;
  bibbleStageBtn.classList.remove('is-squished');
  void bibbleStageBtn.offsetWidth;
  bibbleStageBtn.classList.add('is-squished');
  playBibbleSound(moodKey || m.sound || 'hmp');
  if (evt && evt.clientX) spawnSparkles(evt.clientX, evt.clientY);
}

const pokeQuotes = [
  ['welcome', 'Hmp-hmp! Upload a handout or pick a BET tool—we got this!'],
  ['thinking', 'Hmm-hmp! Lab goggles on! Always check your units before calculating!'],
  ['celebrate', 'Hmp-hmp-whee!! Berry-bowl boost—your study streak is glowing!'],
  ['side_eye', 'Hmmmph! Bombastic side-eye... did you forget to convert °C to Kelvin again?'],
  ['panic', 'Hmp-hmp—waaah!! Don’t poke my belly right before Calculus finals!!'],
  ['sleepy', 'Hmm... nighty-nighty... hydrate and take a 5-minute break!'],
];
let pokeIdx = 0;
bibbleStageBtn.addEventListener('click', (e) => {
  pokeIdx = (pokeIdx + 1) % pokeQuotes.length;
  const [m, q] = pokeQuotes[pokeIdx];
  setMood(m, q, e);
});

function toggleSoundFx() {
  voiceOn = !voiceOn;
  const deskBtn = document.getElementById('voiceToggle');
  const mobBtn = document.getElementById('mobFxToggle');
  if (deskBtn) {
    deskBtn.textContent = voiceOn ? '🫧 Sound FX: on' : '🔇 Sound FX: off';
    deskBtn.setAttribute('aria-pressed', String(voiceOn));
  }
  if (mobBtn) {
    mobBtn.textContent = voiceOn ? '🫧' : '🔇';
    mobBtn.setAttribute('aria-pressed', String(voiceOn));
  }
  if (voiceOn) playBibbleSound('hmp');
}
document.getElementById('voiceToggle').addEventListener('click', toggleSoundFx);
document.getElementById('mobFxToggle')?.addEventListener('click', toggleSoundFx);

// =========================================================================
// 3. AUTH & SCOPED FIRESTORE SYNC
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
    a.textContent = ' Open in Browser to Sign In →';
    a.style.color = '#D6337D';
    a.style.textDecoration = 'underline';
    a.style.marginLeft = '6px';
    authAlertInner.appendChild(a);
  }
}

function hideAuthBanner() {
  authAlert.classList.add('hidden');
}

async function handleSignInAction() {
  hideAuthBanner();
  if (isEmbeddedWebview()) {
    showAuthBanner('Pop-up sign-in may be blocked inside an embedded preview.', true);
  }
  try {
    const user = await signInWithGooglePopup();
    if (user) {
      hideAuthBanner();
      setMood('celebrate', `Yip-a-loo, ${user.displayName?.split(' ')[0] || 'Engineer'}! Your uploaded reviewers & quizzes are now synced!`);
    }
    return user;
  } catch (err) {
    if (err?.authCode) {
      showAuthBanner(
        `Sign-in popup could not complete (${err.authCode}).`,
        true
      );
    } else {
      showAuthBanner('Could not complete Google Sign-In. Please try again.', true);
    }
    setMood('side_eye', 'Sign-in popup was blocked or closed—tap the link to sign in!');
    return null;
  }
}

authBtn.addEventListener('click', handleSignInAction);
document.getElementById('signOutBtn').addEventListener('click', async () => {
  await signOutUser();
  setMood('welcome', 'Signed out cleanly! You can still use all built-in tools and sign back in anytime.');
});

function detachFirestoreListeners() {
  if (unsubResources) { unsubResources(); unsubResources = null; }
  if (unsubReviewers) { unsubReviewers(); unsubReviewers = null; }
  if (unsubAttempts) { unsubAttempts(); unsubAttempts = null; }
}

subscribeAuth((user) => {
  detachFirestoreListeners();
  currentUser = user;

  if (user) {
    authBtn.classList.add('hidden');
    userChip.classList.remove('hidden');
    userName.textContent = user.displayName?.split(' ')[0] || 'Student';
    if (user.photoURL) {
      userPhoto.src = user.photoURL;
      userPhoto.classList.remove('hidden');
    } else {
      userPhoto.classList.add('hidden');
    }
    document.getElementById('uploadSaveHint').textContent = `Signed in as ${user.email || user.displayName} · auto-saved to your account`;

    unsubResources = subscribeUserCollection(
      'resources',
      user.uid,
      (rows) => {
        savedResources = rows;
        renderSavedLibrary();
      },
      () => showAuthBanner('Could not load saved resources. Try reloading or signing in again.')
    );

    unsubReviewers = subscribeUserCollection(
      'reviewers',
      user.uid,
      (rows) => {
        savedReviewers = rows;
        renderSavedLibrary();
        populateQuizFilter();
      },
      () => showAuthBanner('Could not load saved reviewers.')
    );

    unsubAttempts = subscribeUserCollection(
      'quizAttempts',
      user.uid,
      (rows) => {
        savedAttempts = rows;
        renderAttemptsList();
      },
      () => {}
    );
  } else {
    authBtn.classList.remove('hidden');
    userChip.classList.add('hidden');
    savedResources = [];
    savedReviewers = [];
    savedAttempts = [];
    document.getElementById('uploadSaveHint').textContent =
      'Sign in with Google on save to keep your reviewers and quizzes synced.';
    renderSavedLibrary();
    renderAttemptsList();
    populateQuizFilter();
  }
});

// =========================================================================
// 4. TAB NAVIGATION & TERM SWITCHING
// =========================================================================
const navButtons = document.querySelectorAll('#mainNav .nav-pill');
const iosTabButtons = document.querySelectorAll('#iosTabBar .ios-tab');
const tabPanels = ['home', 'talk', 'upload', 'subjects', 'calculators', 'formulas', 'quizzes', 'resources'];

function switchTab(tabName) {
  document.body.dataset.activeTab = tabName;
  navButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tabName));
  const iosActive =
    tabName === 'upload'
      ? 'subjects'
      : tabName === 'formulas'
        ? 'calculators'
        : tabName === 'resources'
          ? 'home'
          : tabName;
  iosTabButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.tab === iosActive));
  tabPanels.forEach((p) => document.getElementById(`panel-${p}`).classList.toggle('hidden', p !== tabName));
  playBibbleSound('tap');
  if (tabName === 'upload') {
    setMood('thinking', 'Hmp-hmp! Drop a PDF, DOCX, or TXT handout—or paste notes—for instant flashcards & a quiz!');
  } else if (tabName === 'calculators') {
    setMood('thinking', 'Hmp-hmp! Lab goggles on—all 11 BET calculators are ready!');
  } else if (tabName === 'formulas') {
    setMood('thinking', 'Formula & AutoCAD command bank ready—tap Copy on any card!');
  }
  if (window.innerWidth <= 920) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

navButtons.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
iosTabButtons.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
document.querySelectorAll('.dash-jump-btn').forEach((btn) =>
  btn.addEventListener('click', () => switchTab(btn.dataset.jump))
);
document.getElementById('brandBtn').addEventListener('click', () => switchTab('home'));

function renderDashboard() {
  const data = CURRICULUM[currentTerm];
  const sub = document.getElementById('dashSubtitle');
  if (sub) sub.textContent = `${data.name} · ${data.subjects.length} BET subjects ready to review.`;

  const list = document.getElementById('dashSubjectList');
  if (!list) return;
  list.innerHTML = '';
  data.subjects.forEach((s) => {
    const pack = getSubjectPack(s.code);
    const cards = getSubjectCards(s);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dash-subj-row';
    btn.innerHTML = `
      <div style="min-width:0;flex:1;">
        <div style="display:flex;align-items:center;gap:0.4rem;flex-wrap:wrap;margin-bottom:0.16rem;">
          <span class="tag-badge">${s.code}</span>
          <span style="font-size:0.7rem;font-weight:800;color:#6B5785;">${pack.handouts.length} files · ${cards.length} cards</span>
        </div>
        <div class="font-display" style="font-weight:700;font-size:0.88rem;color:#2A1740;line-height:1.25;">${s.title}</div>
      </div>
      <span class="dash-subj-chev" aria-hidden="true">›</span>
    `;
    btn.addEventListener('click', () => {
      switchTab('subjects');
      openSubjectDetail(s);
    });
    list.appendChild(btn);
  });
}

function populateUploadSubjects() {
  const sel = document.getElementById('uploadSubjectSelect');
  sel.innerHTML = '';
  ['second', 'third'].forEach((tKey) => {
    const grp = document.createElement('optgroup');
    grp.label = CURRICULUM[tKey].name;
    CURRICULUM[tKey].subjects.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = JSON.stringify({ term: tKey, code: s.code, title: s.title });
      opt.textContent = `${s.code} — ${s.short}`;
      if (tKey === currentTerm && grp.children.length === 0) opt.selected = true;
      grp.appendChild(opt);
    });
    sel.appendChild(grp);
  });
  const customOpt = document.createElement('option');
  customOpt.value = '__custom__';
  customOpt.textContent = '+ Add Custom Subject...';
  sel.appendChild(customOpt);
  document.getElementById('customSubjectRow').classList.add('hidden');
}

function applyTerm(termKey) {
  currentTerm = termKey;
  const data = CURRICULUM[termKey];
  document.getElementById('chipTermName').textContent = data.name;
  document.getElementById('subjectsHeading').textContent = data.heading;
  document.getElementById('termUnitsBadge').textContent = data.unitsBadge;
  renderDashboard();
  renderQuickChips();
  renderSubjectCards();
  populateUploadSubjects();
  populateQuizFilter();
  loadNextQuiz(true);
  renderResources();
  setMood('welcome', data.announcement);
}

document.getElementById('termSelect').addEventListener('change', (e) => applyTerm(e.target.value));

// =========================================================================
// 5. UPLOAD SUBJECT RESOURCE -> REVIEWER & QUIZ STUDIO
// =========================================================================
const uploadSubjectSelect = document.getElementById('uploadSubjectSelect');
const customSubjectRow = document.getElementById('customSubjectRow');
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('fileInput');
const uploadFileStatus = document.getElementById('uploadFileStatus');
const uploadTitleInput = document.getElementById('uploadTitleInput');
const uploadContentInput = document.getElementById('uploadContentInput');

uploadSubjectSelect.addEventListener('change', () => {
  customSubjectRow.classList.toggle('hidden', uploadSubjectSelect.value !== '__custom__');
});

async function handleFileExtraction(file) {
  if (!file) return;
  if (file.size > 6 * 1024 * 1024) {
    uploadFileStatus.textContent = 'File too large (max 6 MB).';
    setMood('panic', 'Whoa! Keep uploaded files under 6 MB so I can chew through them fast!');
    return;
  }
  uploadFileStatus.textContent = `Extracting text from ${file.name}...`;
  setMood('thinking', `Reading ${file.name} with my lab goggles on...`);

  try {
    const fd = new FormData();
    fd.append('file', file);
    const resp = await fetch('/api/extract-resource', { method: 'POST', body: fd });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || 'Extraction failed');
    }
    uploadedFileName = data.fileName;
    uploadContentInput.value = data.text;
    if (!uploadTitleInput.value.trim()) {
      uploadTitleInput.value = data.fileName.replace(/\.[^.]+$/, '').slice(0, 120);
    }
    uploadFileStatus.textContent = `✓ Extracted ${data.charCount.toLocaleString()} characters from ${data.fileName}`;
    setMood('celebrate', `Yip-a-loo!! Extracted ${data.charCount.toLocaleString()} chars from ${data.fileName}. Hit Generate to build your reviewer & quiz!`);
  } catch (err) {
    uploadFileStatus.textContent = err.message || 'Could not extract file text.';
    setMood('panic', err.message || 'Could not read that file—try pasting your notes directly!');
  }
}

dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fileInput.click();
  }
});
fileInput.addEventListener('change', () => {
  if (fileInput.files?.[0]) handleFileExtraction(fileInput.files[0]);
});
dropzone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropzone.classList.add('is-dragover');
});
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
dropzone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropzone.classList.remove('is-dragover');
  if (e.dataTransfer?.files?.[0]) handleFileExtraction(e.dataTransfer.files[0]);
});

document.getElementById('loadSampleNotesBtn').addEventListener('click', () => {
  uploadTitleInput.value = 'Acid-Base Buffers & Gravimetric Analysis Notes';
  uploadContentInput.value = [
    'Buffer Solution: An aqueous mixture of a weak acid and its conjugate base (or weak base and conjugate acid) that resists changes in pH upon adding small amounts of strong acid or base.',
    'Henderson-Hasselbalch Equation: pH = pKa + log10([A-]/[HA]), used to estimate the pH of a buffer solution when concentrations are known.',
    'Buffer Capacity: Maximum resistance to pH change occurs when [A-] equals [HA], meaning pH equals pKa.',
    'Equivalence Point: The theoretical point in a titration where the moles of titrant added are stoichiometrically equal to the moles of analyte.',
    'Endpoint: The observable physical change (such as indicator color shift) that signals the completion of a titration.',
    'Titration Error: The difference between the observed endpoint volume and the true equivalence point volume.',
    'Gravimetric Factor: The ratio of the formula weight of the analyte to the formula weight of the weighed precipitate multiplied by stoichiometric ratio.',
    'Peptization: The undesirable process in which a coagulated colloid returns to its dispersed state during washing with pure water.',
    'Digestion: Heating a freshly formed precipitate in its mother liquor to promote larger, purer crystal growth via Ostwald ripening.',
    'Beer-Lambert Law: A = ε b c, relating absorbance linearly to molar absorptivity, cuvette path length, and analyte concentration.',
  ].join('\n');
  uploadedFileName = '';
  uploadFileStatus.textContent = 'Sample notes loaded! Click "Save & Generate Reviewer + Quiz" below.';
  setMood('welcome', 'Sample Analytical Chem notes loaded—hit Generate to see your reviewer, flashcards & quiz!');
});

function renderActiveReviewer(rev) {
  activeGeneratedReviewer = rev;
  revFcIndex = 0;
  revFcFlipped = false;

  document.getElementById('revSubjTag').textContent = rev.subjectCode;
  document.getElementById('revTitle').textContent = rev.title;
  document.getElementById('revSummary').textContent = rev.summary;

  const list = document.getElementById('revConceptsList');
  list.innerHTML = '';
  (rev.keyConcepts || []).forEach((c) => {
    const row = document.createElement('div');
    row.style.cssText = 'background:#FAF5FF;border:1.5px solid #E1CEFA;border-radius:14px;padding:0.6rem 0.8rem;font-size:0.82rem;';
    const strong = document.createElement('strong');
    strong.style.color = '#2A1740';
    strong.textContent = c.term + ': ';
    const txt = document.createElement('span');
    txt.textContent = c.definition;
    row.appendChild(strong);
    row.appendChild(txt);
    list.appendChild(row);
  });

  renderRevFlashcard();
  document.getElementById('activeReviewerBox').classList.remove('hidden');
}

function renderRevFlashcard() {
  const cards = activeGeneratedReviewer?.flashcards || [];
  if (!cards.length) return;
  const card = cards[revFcIndex % cards.length];
  document.getElementById('revFcCounter').textContent = `${revFcIndex + 1} / ${cards.length}`;
  document.getElementById('revFcSide').textContent = revFcFlipped ? '✦ Answer (tap to flip back)' : 'Question (tap to reveal)';
  document.getElementById('revFcSide').style.color = revFcFlipped ? '#117A55' : '#D6337D';
  document.getElementById('revFcText').textContent = revFcFlipped ? card.a : card.q;
}

document.getElementById('revFlashcardBtn').addEventListener('click', (e) => {
  revFcFlipped = !revFcFlipped;
  renderRevFlashcard();
  playBibbleSound(revFcFlipped ? 'celebrate' : 'tap');
  if (revFcFlipped) {
    spawnSparkles(e.clientX, e.clientY);
    const cards = activeGeneratedReviewer?.flashcards || [];
    const card = cards[revFcIndex % Math.max(1, cards.length)];
    if (card) {
      setMood('celebrate', `Hmp-hmp! Answer: ${card.a}`);
    }
  }
});
document.getElementById('revDownloadBtn').addEventListener('click', () => {
  if (!activeGeneratedReviewer) return;
  const r = activeGeneratedReviewer;
  const md = [
    `# ${r.title} (${r.subjectCode})`,
    '',
    '## Study Summary',
    r.summary,
    '',
    '## Key Concepts & Formulas',
    ...(r.keyConcepts || []).map((c) => `- **${c.term}:** ${c.definition}`),
    '',
    '## Flashcards',
    ...(r.flashcards || []).map((f, i) => `${i + 1}. **Q:** ${f.q}\n   **A:** ${f.a}`),
    '',
  ].join('\n');
  const safeName = `${r.subjectCode}_${r.title}`.replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 60) + '_Reviewer.md';
  downloadTextFile(safeName, md);
  setMood('celebrate', `Downloaded ${safeName} so you can review or print offline!`);
});
document.getElementById('revFcPrev').addEventListener('click', () => {
  const len = activeGeneratedReviewer?.flashcards?.length || 1;
  revFcIndex = (revFcIndex - 1 + len) % len;
  revFcFlipped = false;
  renderRevFlashcard();
  playBibbleSound('tap');
});
document.getElementById('revFcNext').addEventListener('click', () => {
  const len = activeGeneratedReviewer?.flashcards?.length || 1;
  revFcIndex = (revFcIndex + 1) % len;
  revFcFlipped = false;
  renderRevFlashcard();
  playBibbleSound('tap');
});
document.getElementById('closeReviewerBtn').addEventListener('click', () => {
  document.getElementById('activeReviewerBox').classList.add('hidden');
});

document.getElementById('launchCustomQuizBtn').addEventListener('click', () => {
  if (!activeGeneratedReviewer?.quizQuestions?.length) return;
  startCustomQuiz(activeGeneratedReviewer);
});

function startCustomQuiz(reviewer) {
  quizPool = reviewer.quizQuestions.map((q) => ({
    ...q,
    subj: reviewer.subjectCode,
    term: reviewer.term,
  }));
  quizIdx = 0;
  quizCorrect = 0;
  quizTotal = 0;
  currentQuizLabel = reviewer.title;
  currentQuizSubjectCode = reviewer.subjectCode;
  document.getElementById('quizScoreText').textContent = 'Score: 0 / 0';
  const sel = document.getElementById('quizFilter');
  const val = `rev:${reviewer.id}`;
  if ([...sel.options].some((o) => o.value === val)) {
    sel.value = val;
  }
  switchTab('quizzes');
  loadNextQuiz(false);
  setMood('celebrate', `Custom quiz ready from "${reviewer.title}" (${quizPool.length} questions)! Let's go!`);
}

document.getElementById('generateReviewerBtn').addEventListener('click', async (e) => {
  const btn = e.currentTarget;
  let term = currentTerm;
  let subjectCode = 'CUSTOM-T';
  let subjectTitle = 'Custom Subject';

  if (uploadSubjectSelect.value === '__custom__') {
    term = 'custom';
    subjectCode = document.getElementById('customSubjCode').value.trim().slice(0, 40);
    subjectTitle = document.getElementById('customSubjTitle').value.trim().slice(0, 140);
    if (!subjectCode || !subjectTitle) {
      setMood('side_eye', 'Please fill in both your Custom Subject Code and Title first!', e);
      return;
    }
  } else {
    const parsed = JSON.parse(uploadSubjectSelect.value);
    term = parsed.term;
    subjectCode = parsed.code;
    subjectTitle = parsed.title;
  }

  const title = uploadTitleInput.value.trim().slice(0, 160);
  const content = uploadContentInput.value.trim().slice(0, 38000);

  if (!title) {
    setMood('side_eye', 'Give your resource a quick title so you can find it later!', e);
    return;
  }
  if (content.length < 30) {
    setMood('panic', 'I need at least a couple sentences of notes (30+ characters) to build a real reviewer & quiz!', e);
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Signing in & generating...';

  try {
    // Deferred Google Sign-In on save (never falls back to localStorage / guest IDs)
    const user = await ensureSignedIn();
    if (!user) {
      showAuthBanner('Sign in with Google to save your uploaded resource and generated reviewer.', true);
      btn.disabled = false;
      btn.textContent = '✦ Save & Generate Reviewer + Quiz';
      return;
    }

    const packet = generateStudyPacket({ title, subjectCode, content });
    const now = Date.now();

    const resourceId = await createUserDoc('resources', {
      ownerId: user.uid,
      term,
      subjectCode,
      subjectTitle,
      title,
      fileName: uploadedFileName.slice(0, 160),
      content,
      createdAt: now,
      updatedAt: now,
    });

    const reviewerDoc = {
      ownerId: user.uid,
      resourceId,
      term,
      subjectCode,
      title,
      summary: packet.summary,
      keyConcepts: packet.keyConcepts,
      flashcards: packet.flashcards,
      quizQuestions: packet.quizQuestions,
      createdAt: now,
    };

    const reviewerId = await createUserDoc('reviewers', reviewerDoc);
    renderActiveReviewer({ id: reviewerId, ...reviewerDoc });
    setMood(
      'celebrate',
      `Yip-a-loo!! Built ${packet.flashcards.length} flashcards & ${packet.quizQuestions.length} quiz questions from "${title}"!`,
      e
    );
  } catch (err) {
    if (err?.authCode) {
      showAuthBanner(`Sign-in popup could not complete (${err.authCode}).`, true);
    } else {
      showAuthBanner('Could not save your reviewer right now. Please try again.');
    }
    setMood('panic', 'Oops! Could not save—check your sign-in status and try again.');
  } finally {
    btn.disabled = false;
    btn.textContent = '✦ Save & Generate Reviewer + Quiz';
  }
});

function renderSavedLibrary() {
  const wrap = document.getElementById('savedLibraryList');
  const countEl = document.getElementById('libraryCount');

  if (!currentUser) {
    countEl.textContent = 'Sign in to view';
    wrap.innerHTML =
      '<div class="soft-card" style="font-size:0.83rem;font-weight:700;color:#6B5785;text-align:center;">Sign in with Google or save your first uploaded handout above to build your personal BET reviewer library!</div>';
    return;
  }

  countEl.textContent = `${savedReviewers.length} reviewer${savedReviewers.length === 1 ? '' : 's'} · ${savedResources.length} resource${savedResources.length === 1 ? '' : 's'}`;

  if (savedReviewers.length === 0) {
    wrap.innerHTML =
      '<div class="soft-card" style="font-size:0.83rem;font-weight:700;color:#6B5785;text-align:center;">No saved reviewers yet! Upload a PDF/DOCX or click "Try sample Analytical Chem notes" above.</div>';
    return;
  }

  wrap.innerHTML = '';
  savedReviewers.forEach((rev) => {
    const card = document.createElement('div');
    card.className = 'soft-card';
    card.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.6rem;';

    const left = document.createElement('div');
    left.style.minWidth = '180px';
    left.style.flex = '1';
    const badge = document.createElement('span');
    badge.className = 'tag-badge';
    badge.textContent = rev.subjectCode;
    const h = document.createElement('div');
    h.className = 'font-display';
    h.style.cssText = 'font-weight:700;font-size:0.93rem;color:#2A1740;margin-top:0.25rem;';
    h.textContent = rev.title;
    const meta = document.createElement('div');
    meta.style.cssText = 'font-size:0.75rem;font-weight:700;color:#6B5785;';
    meta.textContent = `${rev.flashcards?.length || 0} flashcards · ${rev.quizQuestions?.length || 0} quiz Qs`;
    left.append(badge, h, meta);

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:0.35rem;flex-wrap:wrap;';

    const openBtn = document.createElement('button');
    openBtn.className = 'btn-chip';
    openBtn.style.cssText = 'padding:0.35rem 0.7rem;font-size:0.76rem;';
    openBtn.type = 'button';
    openBtn.textContent = 'Study';
    openBtn.addEventListener('click', () => {
      renderActiveReviewer(rev);
      setMood('thinking', `Opened "${rev.title}"! Flip the flashcards or launch the quiz.`);
    });

    const quizBtn = document.createElement('button');
    quizBtn.className = 'btn-berry';
    quizBtn.style.cssText = 'padding:0.35rem 0.75rem;font-size:0.76rem;';
    quizBtn.type = 'button';
    quizBtn.textContent = 'Quiz';
    quizBtn.addEventListener('click', () => startCustomQuiz(rev));

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-chip';
    delBtn.style.cssText = 'padding:0.35rem 0.6rem;font-size:0.76rem;color:#A11E5A;';
    delBtn.type = 'button';
    delBtn.title = 'Delete reviewer';
    delBtn.textContent = '🗑';
    delBtn.addEventListener('click', async () => {
      await removeUserDoc('reviewers', rev.id);
      if (rev.resourceId) {
        await removeUserDoc('resources', rev.resourceId).catch(() => {});
      }
      if (activeGeneratedReviewer?.id === rev.id) {
        document.getElementById('activeReviewerBox').classList.add('hidden');
      }
      setMood('welcome', `Removed "${rev.title}" from your library.`);
    });

    actions.append(openBtn, quizBtn, delBtn);
    card.append(left, actions);
    wrap.appendChild(card);
  });
}

// =========================================================================
// 6. TALK TO BIBBLE (SMART TUTOR + SEARCHES UPLOADED REVIEWERS!)
// =========================================================================
const chatLog = document.getElementById('chatLog');

function appendChat(sender, text, moodKey = null) {
  const div = document.createElement('div');
  if (sender === 'user') {
    div.style.cssText =
      'margin-left:auto;max-width:85%;background:#D6337D;color:#FFFFFF;border-radius:18px 18px 4px 18px;padding:0.65rem 0.95rem;font-size:0.88rem;font-weight:700;';
    div.textContent = text;
  } else {
    div.className = 'lilac-box';
    const p = document.createElement('p');
    p.style.margin = '0';
    p.textContent = text;
    div.appendChild(p);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText =
      'margin-top:0.4rem;background:none;border:0;padding:0;color:#6B5785;font-weight:800;font-size:0.76rem;text-decoration:underline;cursor:pointer;';
    btn.textContent = '🫧 Hmp-hmp!';
    btn.addEventListener('click', (e) => {
      setMood(moodKey || 'welcome', text, e);
    });
    div.appendChild(btn);
  }
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
  if (moodKey) setMood(moodKey, text);
}

function solveBibblePrompt(raw) {
  const q = raw.trim().toLowerCase();
  if (!q) return;
  appendChat('user', raw.trim());

  if (q.includes('open upload') || q.includes('upload')) {
    appendChat('bibble', 'Opening Upload & Study! Drop a PDF, DOCX, or TXT handout and I’ll generate flashcards and a quiz!', 'celebrate');
    setTimeout(() => switchTab('upload'), 350);
    return;
  }
  if (q.includes('quiz')) {
    appendChat('bibble', 'Yip-a-loo!! Launching a BET practice question for you right now!', 'celebrate');
    setTimeout(() => switchTab('quizzes'), 350);
    return;
  }

  // Molar mass query: e.g. "molar mass of H2SO4" or "MM Ca(OH)2"
  const mmMatch = raw.trim().match(/(?:molar\s*mass|molecular\s*weight|mw|mm)\s*(?:of\s*)?([A-Z][A-Za-z0-9()·*.\[\]]+)/i);
  if (mmMatch) {
    try {
      const res = computeMolarMass(mmMatch[1]);
      const top = res.breakdown.map((b) => `${b.element} ${b.percent.toFixed(1)}%`).join(', ');
      appendChat(
        'bibble',
        `Ooh, easy! The molar mass of ${res.formula} is ${res.molarMass.toFixed(2)} g/mol (${top}).`,
        'celebrate'
      );
      return;
    } catch {
      // Fall through to other handlers if token wasn't a valid formula
    }
  }

  // Search user's saved uploaded reviewers first!
  for (const rev of savedReviewers) {
    for (const c of rev.keyConcepts || []) {
      if (q.includes(c.term.toLowerCase()) && c.term.length >= 4) {
        appendChat('bibble', `From your uploaded "${rev.title}" (${rev.subjectCode}): ${c.term} — ${c.definition}`, 'celebrate');
        return;
      }
    }
  }

  const phMatch = q.match(/ph.*?([0-9]*\.?[0-9]+)\s*m/);
  if (q.includes('ph') && (q.includes('acetic') || phMatch)) {
    const c0 = phMatch ? parseFloat(phMatch[1]) : 0.1;
    const ka = 1.8e-5;
    const h = (-ka + Math.sqrt(ka * ka + 4 * ka * c0)) / 2;
    const ph = -Math.log10(h);
    appendChat('bibble', `For ${c0} M acetic acid (Kₐ = 1.8×10⁻⁵): [H⁺] = ${h.toExponential(2)} M, so the pH is ${ph.toFixed(2)}!`, 'celebrate');
    return;
  }

  const projMatch = q.match(/([0-9]*\.?[0-9]+)\s*m\/s.*?([0-9]*\.?[0-9]+)/);
  if (q.includes('projectile') || q.includes('range')) {
    const v0 = projMatch ? parseFloat(projMatch[1]) : 20;
    const deg = projMatch ? parseFloat(projMatch[2]) : 30;
    const rad = (deg * Math.PI) / 180;
    const R = (v0 * v0 * Math.sin(2 * rad)) / 9.81;
    const H = (v0 * v0 * Math.sin(rad) ** 2) / (2 * 9.81);
    const T = (2 * v0 * Math.sin(rad)) / 9.81;
    appendChat('bibble', `At v₀ = ${v0} m/s and ${deg}°: Range is ${R.toFixed(2)} m, max height is ${H.toFixed(2)} m, and flight time is ${T.toFixed(2)} s!`, 'celebrate');
    return;
  }

  if (q.includes('chain rule') || q.includes('derivative')) {
    appendChat('bibble', 'For the Chain Rule in MATH1-T, take the derivative of the outside function while keeping the inside untouched, then multiply by the derivative of the inside!', 'thinking');
    return;
  }
  if (q.includes('buffer')) {
    appendChat('bibble', 'A buffer resists pH changes using a weak acid paired with its conjugate base, like acetic acid and sodium acetate. Use pH = pKₐ + log₁₀([A⁻]/[HA])!', 'welcome');
    return;
  }
  if (q.includes('beer') || q.includes('lambert')) {
    appendChat('bibble', 'Beer–Lambert Law in ACHE2A-T is A = ε · b · c! Absorbance grows linearly with concentration, and A = 2 − log₁₀(%T).', 'thinking');
    return;
  }
  const chemMatch = q.match(/c(\d+)h(\d+)/i);
  if (q.includes('ihd') || q.includes('unsaturation') || chemMatch) {
    const C = chemMatch ? parseInt(chemMatch[1], 10) : 6;
    const H = chemMatch ? parseInt(chemMatch[2], 10) : 6;
    const ihd = (2 * C + 2 - H) / 2;
    appendChat('bibble', `For C${C}H${H}, IHD is (2(${C}) + 2 − ${H})/2 = ${ihd}! Each unit means 1 ring or 1 π bond.`, 'celebrate');
    return;
  }
  if (q.includes('bcc') || q.includes('fcc') || q.includes('crystal')) {
    appendChat('bibble', 'FMSE Crystal quick check: BCC has 2 atoms per unit cell with APF 0.68, while FCC has 4 atoms per cell and is close-packed at 0.74!', 'thinking');
    return;
  }
  if (q.includes('autocad') || q.includes('cad')) {
    appendChat('bibble', 'AutoCAD Lab essentials: L for Line, PL for Polyline, O for Offset, TR for Trim, F for Fillet, MI for Mirror, F3 for OSNAP, and F8 for ORTHO!', 'thinking');
    return;
  }

  // Search built-in 13-subject study packs (worked examples + flashcards)
  const keywords = q.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !['what', 'explain', 'tell', 'about', 'define', 'calculate', 'find', 'give', 'with', 'from', 'that', 'this', 'does', 'mean'].includes(w));
  if (keywords.length > 0) {
    for (const [code, pack] of Object.entries(SUBJECT_PACKS)) {
      for (const wp of pack.workedProblems || []) {
        const hay = `${wp.title} ${wp.problem} ${wp.answer}`.toLowerCase();
        if (keywords.some((kw) => hay.includes(kw))) {
          appendChat('bibble', `From ${code} (${wp.title}): ${wp.problem} Answer: ${wp.answer}. ${wp.steps[wp.steps.length - 1] || ''}`, 'thinking');
          return;
        }
      }
      for (const card of pack.extraCards || []) {
        const hay = `${card.q} ${card.a}`.toLowerCase();
        if (keywords.some((kw) => hay.includes(kw))) {
          appendChat('bibble', `From ${code}: ${card.q} — ${card.a}`, 'thinking');
          return;
        }
      }
    }
  }

  appendChat('bibble', 'Hmm, try asking me for the molar mass of H2SO4, pH of acetic acid, projectile range, chain rule, Beer–Lambert, IHD, BCC vs FCC, or any topic from your 13 BET subjects—or upload your notes in Upload & Study!', 'thinking');
}

function renderQuickChips() {
  const wrap = document.getElementById('quickChips');
  wrap.innerHTML = '';
  CURRICULUM[currentTerm].quickChips.forEach((c) => {
    const b = document.createElement('button');
    b.className = 'btn-chip';
    b.type = 'button';
    b.textContent = c.label;
    b.addEventListener('click', (e) => {
      spawnSparkles(e.clientX, e.clientY);
      solveBibblePrompt(c.text);
    });
    wrap.appendChild(b);
  });
}

document.getElementById('chatForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const inp = document.getElementById('chatInput');
  solveBibblePrompt(inp.value);
  inp.value = '';
});

document.querySelectorAll('.hear-last-btn').forEach((b) =>
  b.addEventListener('click', (e) => {
    setMood('welcome', 'Hmp-hmp!! Ready to study with you—pick any tool, handout, or quiz!', e);
  })
);

// =========================================================================
// 7. SUBJECTS, WORKED EXAMPLES, DOWNLOADABLE REVIEW FILES & 6 FLASHCARDS
// =========================================================================
function getSubjectPack(code) {
  return SUBJECT_PACKS[code] || { extraCards: [], workedProblems: [], handouts: [], links: [] };
}

function getSubjectCards(subj) {
  if (!subj) return [];
  const pack = getSubjectPack(subj.code);
  return [...(subj.cards || []), ...(pack.extraCards || [])];
}

function updateMasteryBar() {
  const subjects = CURRICULUM[currentTerm].subjects;
  let total = 0;
  let done = 0;
  subjects.forEach((s) => {
    const cards = getSubjectCards(s);
    total += cards.length;
    cards.forEach((_, idx) => {
      if (masteredCards.has(`${s.code}#${idx}`)) done++;
    });
  });
  const pct = total ? Math.round((done / total) * 100) : 0;
  const label = document.getElementById('masteryLabel');
  const fill = document.getElementById('masteryFill');
  if (label) label.textContent = `${done} / ${total} mastered (${pct}%)`;
  if (fill) fill.style.width = `${pct}%`;
  const dLabel = document.getElementById('dashMasteryLabel');
  const dFill = document.getElementById('dashMasteryFill');
  if (dLabel) dLabel.textContent = `${done} / ${total} (${pct}%)`;
  if (dFill) dFill.style.width = `${pct}%`;
}

const subTabButtons = document.querySelectorAll('.sub-tab');
const subPanels = ['notes', 'files', 'cards', 'links'];

function switchSubTab(name) {
  subTabButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.subtab === name));
  subPanels.forEach((p) => {
    const el = document.getElementById(`subpanel-${p}`);
    if (el) el.classList.toggle('hidden', p !== name);
  });
}
subTabButtons.forEach((b) =>
  b.addEventListener('click', () => {
    switchSubTab(b.dataset.subtab);
    playBibbleSound('tap');
  })
);

function renderFlashcard() {
  if (!activeSubject) return;
  const cards = getSubjectCards(activeSubject);
  const card = cards[fcIndex % cards.length];
  const cardKey = `${activeSubject.code}#${fcIndex}`;
  const isMastered = masteredCards.has(cardKey);

  document.getElementById('fcCounter').textContent = `${fcIndex + 1} / ${cards.length}`;
  document.getElementById('fcSideBadge').textContent = fcFlipped ? '✦ Answer (tap to flip back)' : 'Question (tap to reveal)';
  document.getElementById('fcSideBadge').style.color = fcFlipped ? '#117A55' : '#D6337D';
  document.getElementById('fcText').textContent = fcFlipped ? card.a : card.q;

  const mBtn = document.getElementById('fcMasterBtn');
  mBtn.textContent = isMastered ? '✓ Mastered' : '☆ Mark Mastered';
  mBtn.style.background = isMastered ? '#E3FCEF' : '#FFFFFF';
  mBtn.style.borderColor = isMastered ? '#16A37A' : '#DCC8F7';
  mBtn.style.color = isMastered ? '#117A55' : '#2A1740';
}

function openSubjectDetail(subj) {
  activeSubject = subj;
  fcIndex = 0;
  fcFlipped = false;
  const pack = getSubjectPack(subj.code);
  const cards = getSubjectCards(subj);

  document.getElementById('detailCode').textContent = subj.labCode ? `${subj.code} / ${subj.labCode}` : subj.code;
  document.getElementById('detailTitle').textContent = subj.title;
  document.getElementById('detailMeta').textContent = `${subj.units} · Prereq: ${subj.prereq}`;

  // Update flashcard count label on sub-tab
  const cardsTabBtn = document.querySelector('.sub-tab[data-subtab="cards"]');
  if (cardsTabBtn) cardsTabBtn.textContent = `🃏 Flashcards (${cards.length})`;
  const filesTabBtn = document.querySelector('.sub-tab[data-subtab="files"]');
  if (filesTabBtn) filesTabBtn.textContent = `📄 Review Files (${pack.handouts.length})`;

  // 1. Notes + Worked Examples
  const ul = document.getElementById('detailNotes');
  ul.innerHTML = '';
  subj.notes.forEach((n) => {
    const li = document.createElement('li');
    li.textContent = n;
    ul.appendChild(li);
  });

  const workedWrap = document.getElementById('detailWorkedList');
  workedWrap.innerHTML = '';
  pack.workedProblems.forEach((wp) => {
    const box = document.createElement('div');
    box.className = 'worked-box';
    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:0.4rem;margin-bottom:0.3rem;';
    const titleEl = document.createElement('strong');
    titleEl.style.color = '#2A1740';
    titleEl.textContent = wp.title;
    const tipBtn = document.createElement('button');
    tipBtn.type = 'button';
    tipBtn.className = 'btn-blush';
    tipBtn.style.cssText = 'padding:0.18rem 0.6rem;font-size:0.71rem;';
    tipBtn.textContent = '🫧 Bibble Tip';
    tipBtn.addEventListener('click', (e) => {
      setMood('thinking', `Hmp-hmp! ${wp.title}: ${wp.answer} — ${wp.steps[wp.steps.length - 1] || ''}`, e);
    });
    top.append(titleEl, tipBtn);

    const prob = document.createElement('div');
    prob.style.cssText = 'font-weight:700;color:#6B5785;margin-bottom:0.35rem;';
    prob.textContent = wp.problem;

    const ol = document.createElement('ol');
    ol.style.cssText = 'margin:0;padding-left:1.15rem;line-height:1.45;font-weight:600;color:#2A1740;';
    wp.steps.forEach((st) => {
      const li = document.createElement('li');
      li.textContent = st;
      ol.appendChild(li);
    });
    box.append(top, prob, ol);
    workedWrap.appendChild(box);
  });

  // 2. Built-In Downloadable Review Files
  const handoutsWrap = document.getElementById('detailHandoutsList');
  handoutsWrap.innerHTML = '';
  document.getElementById('handoutPreviewWrap').classList.add('hidden');
  pack.handouts.forEach((h) => {
    const card = document.createElement('div');
    card.className = 'worked-box';
    card.style.cssText = 'display:flex;flex-direction:column;gap:0.45rem;';

    const header = document.createElement('div');
    header.innerHTML = `<div style="font-weight:800;color:#2A1740;font-size:0.86rem;">📄 ${h.title}</div><div class="font-chem" style="font-size:0.72rem;color:#6B5785;">${h.fileName}</div>`;

    const btns = document.createElement('div');
    btns.style.cssText = 'display:flex;flex-wrap:wrap;gap:0.35rem;';

    const readBtn = document.createElement('button');
    readBtn.type = 'button';
    readBtn.className = 'btn-chip';
    readBtn.style.cssText = 'padding:0.25rem 0.65rem;font-size:0.73rem;';
    readBtn.textContent = '📖 Read Sheet';
    readBtn.addEventListener('click', () => {
      document.getElementById('handoutPreviewTitle').textContent = h.title;
      document.getElementById('handoutPreviewText').textContent = h.content;
      document.getElementById('handoutPreviewWrap').classList.remove('hidden');
      playBibbleSound('hmp');
    });

    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = 'btn-chip';
    dlBtn.style.cssText = 'padding:0.25rem 0.65rem;font-size:0.73rem;';
    dlBtn.textContent = '⬇ Download .md';
    dlBtn.addEventListener('click', () => {
      const md = `# ${h.title}\nSubject: ${subj.code} — ${subj.title}\n\n${h.content.split('\n').map((l) => `- ${l}`).join('\n')}\n`;
      downloadTextFile(h.fileName, md);
      setMood('celebrate', `Hmp-hmp! Downloaded ${h.fileName}!`);
    });

    const quizFromHandoutBtn = document.createElement('button');
    quizFromHandoutBtn.type = 'button';
    quizFromHandoutBtn.className = 'btn-berry';
    quizFromHandoutBtn.style.cssText = 'padding:0.25rem 0.7rem;font-size:0.73rem;';
    quizFromHandoutBtn.textContent = '✦ Quiz Me';
    quizFromHandoutBtn.addEventListener('click', () => {
      const packet = generateStudyPacket({ title: h.title, subjectCode: subj.code, content: h.content });
      startCustomQuiz({
        id: `handout_${h.fileName}`,
        title: h.title,
        subjectCode: subj.code,
        term: currentTerm,
        quizQuestions: packet.quizQuestions,
      });
    });

    btns.append(readBtn, dlBtn, quizFromHandoutBtn);
    card.append(header, btns);
    handoutsWrap.appendChild(card);
  });

  // 3. Direct Verified Links
  const linksWrap = document.getElementById('detailLinksList');
  linksWrap.innerHTML = '';
  pack.links.forEach((lk) => {
    const a = document.createElement('a');
    a.href = lk.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.className = 'worked-box';
    a.style.cssText = 'display:flex;justify-content:space-between;align-items:center;text-decoration:none;color:#2A1740;font-weight:800;';
    a.innerHTML = `<span>🔗 ${lk.label}</span><span style="color:#D6337D;">Open ↗</span>`;
    linksWrap.appendChild(a);
  });

  renderFlashcard();
  switchSubTab('notes');
  const detailBox = document.getElementById('subjectDetailBox');
  detailBox.classList.remove('hidden');
  setMood('thinking', `Hmp-hmp! Opened ${subj.short}—${pack.handouts.length} review files, ${cards.length} flashcards & worked examples ready!`);
  if (window.innerWidth <= 920) {
    setTimeout(() => detailBox.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }
}

document.getElementById('closeHandoutPreview').addEventListener('click', () => {
  document.getElementById('handoutPreviewWrap').classList.add('hidden');
});

function renderSubjectCards() {
  const grid = document.getElementById('subjectCardsGrid');
  grid.innerHTML = '';
  document.getElementById('subjectDetailBox').classList.add('hidden');
  CURRICULUM[currentTerm].subjects.forEach((s) => {
    const pack = getSubjectPack(s.code);
    const cards = getSubjectCards(s);
    const masteredCount = cards.filter((_, idx) => masteredCards.has(`${s.code}#${idx}`)).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'soft-card';
    btn.style.cssText = 'text-align:left;cursor:pointer;transition:transform 0.12s ease,border-color 0.12s ease;';
    btn.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;margin-bottom:0.35rem;">
        <span class="tag-badge">${s.code}</span>
        <span style="font-size:0.72rem;font-weight:800;color:#6B5785;">${s.units}</span>
      </div>
      <div class="font-display" style="font-weight:700;font-size:0.93rem;color:#2A1740;">${s.title}</div>
      <div style="font-size:0.73rem;font-weight:700;color:#6B5785;margin-top:0.3rem;">
        📄 ${pack.handouts.length} file${pack.handouts.length === 1 ? '' : 's'} · 🃏 ${masteredCount}/${cards.length} mastered · ${pack.workedProblems.length} solved →
      </div>
    `;
    btn.addEventListener('click', () => openSubjectDetail(s));
    grid.appendChild(btn);
  });
  updateMasteryBar();
}

document.getElementById('closeDetailBtn').addEventListener('click', () => {
  document.getElementById('subjectDetailBox').classList.add('hidden');
});
document.getElementById('flashcardBtn').addEventListener('click', (e) => {
  if (!activeSubject) return;
  const cards = getSubjectCards(activeSubject);
  fcFlipped = !fcFlipped;
  renderFlashcard();
  if (fcFlipped) {
    spawnSparkles(e.clientX, e.clientY);
    const card = cards[fcIndex % cards.length];
    setMood('celebrate', `Hmp-hmp! Answer: ${card.a}`);
  } else {
    playBibbleSound('tap');
  }
});
document.getElementById('fcMasterBtn').addEventListener('click', (e) => {
  if (!activeSubject) return;
  const key = `${activeSubject.code}#${fcIndex}`;
  if (masteredCards.has(key)) {
    masteredCards.delete(key);
    playBibbleSound('tap');
  } else {
    masteredCards.add(key);
    spawnSparkles(e.clientX, e.clientY);
    setMood('celebrate', 'Hmp-hmp-whee! Card mastered—your Flight of Spring bar just leveled up!', e);
  }
  renderFlashcard();
  updateMasteryBar();
});
document.getElementById('fcPrevBtn').addEventListener('click', () => {
  if (!activeSubject) return;
  const len = getSubjectCards(activeSubject).length;
  fcIndex = (fcIndex - 1 + len) % len;
  fcFlipped = false;
  renderFlashcard();
  playBibbleSound('tap');
});
document.getElementById('fcNextBtn').addEventListener('click', () => {
  if (!activeSubject) return;
  const len = getSubjectCards(activeSubject).length;
  fcIndex = (fcIndex + 1) % len;
  fcFlipped = false;
  renderFlashcard();
  playBibbleSound('tap');
});
document.getElementById('fcUploadForSubj').addEventListener('click', () => {
  if (activeSubject) {
    const targetVal = JSON.stringify({ term: currentTerm, code: activeSubject.code, title: activeSubject.title });
    uploadSubjectSelect.value = targetVal;
    customSubjectRow.classList.add('hidden');
  }
  switchTab('upload');
});

// Keyboard shortcuts when studying Subject Flashcards (Space = flip, Left/Right = navigate)
document.addEventListener('keydown', (e) => {
  const tag = (document.activeElement?.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  const cardsVisible = !document.getElementById('panel-subjects').classList.contains('hidden')
    && !document.getElementById('subjectDetailBox').classList.contains('hidden')
    && !document.getElementById('subpanel-cards').classList.contains('hidden');
  if (!cardsVisible || !activeSubject) return;
  if (e.code === 'Space') {
    e.preventDefault();
    document.getElementById('flashcardBtn').click();
  } else if (e.key === 'ArrowRight') {
    document.getElementById('fcNextBtn').click();
  } else if (e.key === 'ArrowLeft') {
    document.getElementById('fcPrevBtn').click();
  }
});

// =========================================================================
// 8. ALL 11 WORKING BET CALCULATORS
// =========================================================================
const calcTabs = document.querySelectorAll('.calc-tab');
const calcPanes = document.querySelectorAll('.calc-pane');
calcTabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.calc;
    calcTabs.forEach((b) => {
      b.classList.toggle('btn-berry', b === btn);
      b.classList.toggle('btn-chip', b !== btn);
    });
    calcPanes.forEach((p) => p.classList.toggle('hidden', p.id !== `calc-${target}`));
    playBibbleSound('tap');
  });
});

// 0. Molar Mass & Elemental % Composition Calculator
function runMolarMassCalc(evt = null, silent = false) {
  const formula = document.getElementById('molarFormulaInput').value;
  const out = document.getElementById('outMolar');
  const bd = document.getElementById('outMolarBreakdown');
  try {
    const res = computeMolarMass(formula);
    out.textContent = `Molar Mass of ${res.formula} = ${res.molarMass.toFixed(3)} g/mol`;
    bd.innerHTML = '';
    res.breakdown.forEach((b) => {
      const chip = document.createElement('span');
      chip.className = 'el-badge';
      chip.textContent = `${b.element}×${b.count}: ${b.mass.toFixed(2)} g (${b.percent.toFixed(1)}%)`;
      bd.appendChild(chip);
    });
    if (!silent) {
      setMood('celebrate', `The molar mass of ${res.formula} is ${res.molarMass.toFixed(2)} g/mol!`, evt, { dictate: true });
    }
  } catch (err) {
    out.textContent = err.message;
    bd.innerHTML = '';
    if (!silent) {
      setMood('panic', err.message, evt, { dictate: true });
    }
  }
}
document.getElementById('runMolarBtn').addEventListener('click', (e) => runMolarMassCalc(e));
document.getElementById('molarFormulaInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); runMolarMassCalc(e); }
});
document.querySelectorAll('.molar-preset').forEach((p) =>
  p.addEventListener('click', (e) => {
    document.getElementById('molarFormulaInput').value = p.dataset.formula;
    runMolarMassCalc(e);
  })
);

// 4b. Chromatography Column Efficiency Calculator
document.getElementById('runChromBtn').addEventListener('click', (e) => {
  const tm = parseFloat(document.getElementById('chrTm').value);
  const tr = parseFloat(document.getElementById('chrTr').value);
  const w = parseFloat(document.getElementById('chrW').value);
  const out = document.getElementById('outChrom');
  if (!(tm > 0) || !(tr > tm) || !(w > 0)) {
    out.textContent = 'Error: Ensure tᵣ > tₘ > 0 and peak width W > 0.';
    setMood('panic', 'Retention time must be greater than dead time, and peak width must be positive!', e, { dictate: true });
    return;
  }
  const kPrime = (tr - tm) / tm;
  const plates = 16 * Math.pow(tr / w, 2);
  const quality = kPrime >= 1 && kPrime <= 10 ? 'ideal 1–10 range!' : kPrime < 1 ? 'eluting too fast (< 1)' : 'long run time (> 10)';
  out.textContent = `k' = ${kPrime.toFixed(2)} (${quality}) · Theoretical Plates N = ${Math.round(plates).toLocaleString()}`;
  setMood('celebrate', `Column efficiency solved! Retention factor k prime is ${kPrime.toFixed(2)} with ${Math.round(plates).toLocaleString()} theoretical plates.`, e, { dictate: true });
});

document.getElementById('phMode').addEventListener('change', (e) => {
  const isBuf = e.target.value === 'buffer';
  document.getElementById('phWeakInputs').classList.toggle('hidden', isBuf);
  document.getElementById('phBufferInputs').classList.toggle('hidden', !isBuf);
});

document.getElementById('runPhBtn').addEventListener('click', (e) => {
  const mode = document.getElementById('phMode').value;
  const out = document.getElementById('outPh');
  if (mode === 'weak') {
    const c0 = parseFloat(document.getElementById('phC0').value);
    const ka = parseFloat(document.getElementById('phKa').value);
    if (!(c0 > 0) || !(ka > 0)) {
      out.textContent = 'Error: C₀ and Kₐ must be > 0!';
      setMood('panic', 'AAAHHH!! Molarity and Kₐ must be positive—you cannot take log₁₀ of zero or negatives!', e, { dictate: true });
      return;
    }
    const h = (-ka + Math.sqrt(ka * ka + 4 * ka * c0)) / 2;
    const ph = -Math.log10(h);
    const pct = ((h / c0) * 100).toFixed(2);
    out.textContent = `pH = ${ph.toFixed(2)} · pOH = ${(14 - ph).toFixed(2)} · [H⁺] = ${h.toExponential(2)} M (${pct}% ionized)`;
    setMood('celebrate', `Yip-a-loo!! Exact quadratic pH = ${ph.toFixed(2)} (${pct}% ionized)!`, e, { dictate: true });
  } else {
    const pka = parseFloat(document.getElementById('bufPka').value);
    const b = parseFloat(document.getElementById('bufBase').value);
    const a = parseFloat(document.getElementById('bufAcid').value);
    if (isNaN(pka) || !(b > 0) || !(a > 0)) {
      out.textContent = 'Error: [A⁻] and [HA] must both be > 0 M!';
      setMood('panic', 'Both conjugate base [A⁻] and acid [HA] must be positive!', e, { dictate: true });
      return;
    }
    const ph = pka + Math.log10(b / a);
    out.textContent = `Buffer pH = ${ph.toFixed(2)} · Ratio [A⁻]/[HA] = ${(b / a).toFixed(3)}`;
    setMood('celebrate', `Spotless Henderson–Hasselbalch buffer! pH = ${ph.toFixed(2)}!`, e, { dictate: true });
  }
});

document.getElementById('runDilBtn').addEventListener('click', (e) => {
  const vals = ['dilC1', 'dilV1', 'dilC2', 'dilV2'].map((id) => {
    const v = document.getElementById(id).value.trim();
    return v === '' ? null : parseFloat(v);
  });
  const out = document.getElementById('outDil');
  if (vals.filter((v) => v === null).length !== 1 || vals.some((v) => v !== null && !(v > 0))) {
    out.textContent = 'Leave exactly ONE box blank and enter positive numbers in the other 3.';
    setMood('side_eye', 'Side-eye check: leave ONE box blank so I know which variable to solve!', e, { dictate: true });
    return;
  }
  const [c1, v1, c2, v2] = vals;
  if (c1 === null) out.textContent = `C₁ = ${((c2 * v2) / v1).toFixed(4)} M`;
  else if (v1 === null) out.textContent = `V₁ = ${((c2 * v2) / c1).toFixed(2)} mL (add ${Math.max(0, v2 - (c2 * v2) / c1).toFixed(2)} mL solvent)`;
  else if (c2 === null) out.textContent = `C₂ = ${((c1 * v1) / v2).toFixed(4)} M`;
  else out.textContent = `V₂ = ${((c1 * v1) / c2).toFixed(2)} mL final volume`;
  setMood('celebrate', `Dilution solved! ${out.textContent}`, e, { dictate: true });
});

document.getElementById('runStatBtn').addEventListener('click', (e) => {
  const nums = document.getElementById('statTrials').value.split(/[\s,]+/).map(Number).filter((n) => !isNaN(n));
  const trueVal = parseFloat(document.getElementById('statTrue').value);
  const out = document.getElementById('outStat');
  if (nums.length < 2) {
    out.textContent = 'Enter at least 2 numeric trials separated by commas.';
    setMood('panic', 'I need at least 2 trials to compute sample standard deviation!', e, { dictate: true });
    return;
  }
  const n = nums.length;
  const mean = nums.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(nums.reduce((acc, x) => acc + (x - mean) ** 2, 0) / (n - 1));
  const rsd = mean !== 0 ? (sd / Math.abs(mean)) * 100 : 0;
  const errTxt = !isNaN(trueVal) && trueVal !== 0 ? ` · %Error = ${(((mean - trueVal) / trueVal) * 100).toFixed(2)}%` : '';
  out.textContent = `n = ${n} · Mean = ${mean.toFixed(4)} · SD = ${sd.toFixed(4)} · %RSD = ${rsd.toFixed(2)}%${errTxt}`;
  setMood(
    rsd < 2 ? 'celebrate' : 'side_eye',
    rsd < 2 ? `Tight lab precision! Mean is ${mean.toFixed(3)} with ${rsd.toFixed(2)}% RSD!` : `Heads up, %RSD is ${rsd.toFixed(2)}%—check for an outlier!`,
    e,
    { dictate: true }
  );
});

document.getElementById('runBeerBtn').addEventListener('click', (e) => {
  const eps = parseFloat(document.getElementById('beerEps').value);
  const b = parseFloat(document.getElementById('beerB').value);
  const A = parseFloat(document.getElementById('beerA').value);
  const out = document.getElementById('outBeer');
  if (!(eps > 0) || !(b > 0) || A < 0 || isNaN(A)) {
    out.textContent = 'Error: ε > 0, b > 0, and A ≥ 0 required.';
    setMood('panic', 'Absorbance cannot be negative and ε, b must be positive!', e, { dictate: true });
    return;
  }
  const c = A / (eps * b);
  const pctT = Math.pow(10, -A) * 100;
  out.textContent = `c = ${c.toExponential(3)} mol/L (${(c * 1e6).toFixed(2)} µM) · %T = ${pctT.toFixed(2)}%`;
  setMood(
    A > 1.5 ? 'side_eye' : 'celebrate',
    A > 1.5 ? 'A > 1.5 may deviate from linearity—consider diluting!' : `Clean UV-Vis reading: ${(c * 1e6).toFixed(2)} µM and ${pctT.toFixed(1)}% transmittance.`,
    e,
    { dictate: true }
  );
});

document.getElementById('runProjBtn').addEventListener('click', (e) => {
  const v0 = parseFloat(document.getElementById('projV').value);
  const deg = parseFloat(document.getElementById('projDeg').value);
  const y0 = parseFloat(document.getElementById('projY0').value) || 0;
  const out = document.getElementById('outProj');
  if (!(v0 > 0) || deg < 0 || deg > 90 || y0 < 0) {
    out.textContent = 'Error: Use v₀ > 0, 0° ≤ θ ≤ 90°, y₀ ≥ 0.';
    setMood('panic', 'Check launch angle (0°–90°) and positive speed v₀!', e, { dictate: true });
    return;
  }
  const g = 9.81;
  const rad = (deg * Math.PI) / 180;
  const vx = v0 * Math.cos(rad);
  const vy = v0 * Math.sin(rad);
  const tFlight = (vy + Math.sqrt(vy * vy + 2 * g * y0)) / g;
  const range = vx * tFlight;
  const maxH = y0 + (vy * vy) / (2 * g);
  out.textContent = `Range R = ${range.toFixed(2)} m · Max Height H = ${maxH.toFixed(2)} m · Flight Time T = ${tFlight.toFixed(2)} s`;
  setMood('celebrate', `Bullseye!! Range is ${range.toFixed(2)} meters, max height ${maxH.toFixed(2)} meters, in ${tFlight.toFixed(2)} seconds!`, e, { dictate: true });
});

document.getElementById('runCalcBtn').addEventListener('click', (e) => {
  const a = parseFloat(document.getElementById('polyA').value) || 0;
  const b = parseFloat(document.getElementById('polyB').value) || 0;
  const c = parseFloat(document.getElementById('polyC').value) || 0;
  const d = parseFloat(document.getElementById('polyD').value) || 0;
  const x = parseFloat(document.getElementById('polyX').value) || 0;
  const x1 = parseFloat(document.getElementById('polyX1').value) || 0;
  const x2 = parseFloat(document.getElementById('polyX2').value) || 0;
  const df = 3 * a * x * x + 2 * b * x + c;
  const d2f = 6 * a * x + 2 * b;
  const F = (t) => (a / 4) * t ** 4 + (b / 3) * t ** 3 + (c / 2) * t ** 2 + d * t;
  const area = F(x2) - F(x1);
  document.getElementById('outCalc').textContent = `f'(${x}) = ${df.toFixed(3)} · f''(${x}) = ${d2f.toFixed(3)} · ∫[${x1}→${x2}] f(x)dx = ${area.toFixed(4)}`;
  setMood('celebrate', `Calculus crushed!! First derivative is ${df.toFixed(2)}, and the definite integral equals ${area.toFixed(3)}!`, e, { dictate: true });
});

document.getElementById('runIhdBtn').addEventListener('click', (e) => {
  const C = parseInt(document.getElementById('ihdC').value, 10) || 0;
  const H = parseInt(document.getElementById('ihdH').value, 10) || 0;
  const N = parseInt(document.getElementById('ihdN').value, 10) || 0;
  const X = parseInt(document.getElementById('ihdX').value, 10) || 0;
  const out = document.getElementById('outIhd');
  if (C <= 0) {
    out.textContent = 'Error: Organic molecules need C ≥ 1!';
    setMood('panic', 'Organic Chemistry needs Carbon (C ≥ 1)!', e, { dictate: true });
    return;
  }
  const ihd = (2 * C + 2 + N - H - X) / 2;
  if (ihd < 0 || !Number.isInteger(ihd)) {
    out.textContent = `IHD = ${ihd} (Impossible neutral molecule — check H/N count!)`;
    setMood('side_eye', 'Half-integer or negative IHD violates valence!', e, { dictate: true });
    return;
  }
  const hint = ihd === 0 ? 'Fully saturated acyclic alkane!' : ihd >= 4 ? 'Likely contains a benzene ring (IHD ≥ 4)!' : `${ihd} total rings + π bonds.`;
  out.textContent = `IHD = ${ihd} → ${hint}`;
  setMood('celebrate', `IHD is ${ihd}! ${hint}`, e, { dictate: true });
});

document.getElementById('runFmseBtn').addEventListener('click', (e) => {
  const F = parseFloat(document.getElementById('fmseF').value);
  const A = parseFloat(document.getElementById('fmseA').value);
  const L0 = parseFloat(document.getElementById('fmseL0').value);
  const dL = parseFloat(document.getElementById('fmseDL').value);
  const out = document.getElementById('outFmse');
  if (!(A > 0) || !(L0 > 0) || !(dL > 0) || isNaN(F)) {
    out.textContent = 'Error: A, L₀, and ΔL must be > 0.';
    setMood('panic', 'Cannot divide by zero—check area A and length L₀!', e, { dictate: true });
    return;
  }
  const sigma = (F * 1000) / A;
  const strain = dL / L0;
  const E = sigma / strain / 1000;
  out.textContent = `σ = ${sigma.toFixed(1)} MPa · ε = ${strain.toFixed(5)} (${(strain * 100).toFixed(2)}%) · E = ${E.toFixed(1)} GPa`;
  setMood('celebrate', `Materials Science solid! Stress is ${sigma.toFixed(1)} megapascals and Young's modulus is ${E.toFixed(1)} gigapascals.`, e, { dictate: true });
});

document.getElementById('runHrBtn').addEventListener('click', (e) => {
  const age = parseFloat(document.getElementById('hrAge').value);
  const rest = parseFloat(document.getElementById('hrRest').value);
  if (!(age > 5 && age < 110) || !(rest > 30 && rest < 140)) {
    setMood('panic', 'Check your age and resting heart rate!', e, { dictate: true });
    return;
  }
  const mhr = 220 - age;
  const z60 = Math.round((mhr - rest) * 0.6 + rest);
  const z80 = Math.round((mhr - rest) * 0.8 + rest);
  document.getElementById('outHr').textContent = `Max: ${mhr} bpm · Aerobic: ${z60}–${z80} bpm`;
  setMood('celebrate', `PATHFIT2 zone ready: aim for ${z60} to ${z80} beats per minute!`, e, { dictate: true });
});

document.getElementById('runConvBtn').addEventListener('click', (e) => {
  const v = parseFloat(document.getElementById('convVal').value);
  const t = document.getElementById('convType').value;
  const out = document.getElementById('outConv');
  if (isNaN(v)) return;
  if (t === 'c2k') {
    const k = v + 273.15;
    if (k < 0) {
      out.textContent = 'Below 0 Kelvin!';
      setMood('panic', 'AAAHHH!! Nothing can go below 0 Kelvin!', e, { dictate: true });
      return;
    }
    out.textContent = `${v} °C = ${k.toFixed(2)} K`;
  } else if (t === 'atm2kpa') out.textContent = `${v} atm = ${(v * 101.325).toFixed(3)} kPa`;
  else if (t === 'mm2in') out.textContent = `${v} mm = ${(v / 25.4).toFixed(4)} in`;
  else out.textContent = `${v} m real → ${((v * 1000) / 50).toFixed(1)} mm on 1:50 CAD paper`;
  setMood('thinking', `Converted: ${out.textContent}`, e, { dictate: true });
});

// =========================================================================
// 9. FORMULA BANK
// =========================================================================
function renderFormulas(query = '') {
  const q = query.trim().toLowerCase();
  const list = document.getElementById('formulaList');
  list.innerHTML = '';
  FORMULAS.filter(
    (f) => !q || f.subj.toLowerCase().includes(q) || f.name.toLowerCase().includes(q) || f.expr.toLowerCase().includes(q) || f.tip.toLowerCase().includes(q)
  ).forEach((f) => {
    const card = document.createElement('div');
    card.className = 'soft-card';
    card.style.cssText = 'display:flex;flex-direction:column;gap:0.4rem;';
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;">
        <div><span class="tag-badge">${f.subj}</span> <strong class="font-display" style="font-size:0.9rem;color:#2A1740;">${f.name}</strong></div>
        <button class="copy-f-btn btn-chip" style="padding:0.2rem 0.6rem;font-size:0.72rem;" type="button">Copy</button>
      </div>
      <div class="font-chem" style="background:#FFFFFF;border:1.5px solid #E1CEFA;border-radius:12px;padding:0.5rem 0.7rem;font-size:0.82rem;font-weight:700;color:#2A1740;">${f.expr}</div>
      <div style="font-size:0.76rem;font-weight:700;color:#6B5785;">✦ ${f.tip}</div>
    `;
    card.querySelector('.copy-f-btn').addEventListener('click', (e) => {
      if (navigator.clipboard) navigator.clipboard.writeText(`${f.name}: ${f.expr}`).catch(() => {});
      e.currentTarget.textContent = 'Copied!';
      setTimeout(() => { e.currentTarget.textContent = 'Copy'; }, 1000);
      playBibbleSound('tap');
    });
    list.appendChild(card);
  });
}
document.getElementById('formulaSearch').addEventListener('input', (e) => renderFormulas(e.target.value));

// =========================================================================
// 10. INTERACTIVE QUIZ ENGINE (BUILT-IN + CUSTOM UPLOADED QUIZZES + SAVED SCORES)
// =========================================================================
function populateQuizFilter() {
  const sel = document.getElementById('quizFilter');
  const prev = sel.value;
  const subjs = [...new Set(BUILTIN_QUIZZES.filter((q) => q.term === currentTerm).map((q) => q.subj))];

  sel.innerHTML = '';
  const optAll = document.createElement('option');
  optAll.value = 'all';
  optAll.textContent = `All ${CURRICULUM[currentTerm].name}`;
  sel.appendChild(optAll);

  subjs.forEach((s) => {
    const o = document.createElement('option');
    o.value = s;
    o.textContent = s;
    sel.appendChild(o);
  });

  if (savedReviewers.length > 0) {
    const grp = document.createElement('optgroup');
    grp.label = 'My Uploaded Quizzes';
    savedReviewers.forEach((r) => {
      if (r.quizQuestions?.length) {
        const o = document.createElement('option');
        o.value = `rev:${r.id}`;
        o.textContent = `★ ${r.subjectCode}: ${r.title.slice(0, 32)}`;
        grp.appendChild(o);
      }
    });
    sel.appendChild(grp);
  }

  const optBoth = document.createElement('option');
  optBoth.value = 'both';
  optBoth.textContent = 'All Terms Combined';
  sel.appendChild(optBoth);

  if ([...sel.options].some((o) => o.value === prev)) sel.value = prev;
}

function buildQuizPool() {
  const filter = document.getElementById('quizFilter').value;
  if (filter.startsWith('rev:')) {
    const revId = filter.slice(4);
    const rev = savedReviewers.find((r) => r.id === revId);
    if (rev?.quizQuestions?.length) {
      quizPool = rev.quizQuestions.map((q) => ({ ...q, subj: rev.subjectCode, term: rev.term }));
      currentQuizLabel = rev.title;
      currentQuizSubjectCode = rev.subjectCode;
      quizIdx = 0;
      return;
    }
  }
  if (filter === 'both') {
    quizPool = [...BUILTIN_QUIZZES];
    currentQuizLabel = 'All BET Terms';
    currentQuizSubjectCode = 'BET-ALL';
  } else if (filter === 'all') {
    quizPool = BUILTIN_QUIZZES.filter((q) => q.term === currentTerm);
    currentQuizLabel = CURRICULUM[currentTerm].name;
    currentQuizSubjectCode = currentTerm.toUpperCase();
  } else {
    quizPool = BUILTIN_QUIZZES.filter((q) => q.subj === filter);
    currentQuizLabel = filter;
    currentQuizSubjectCode = filter;
  }
  quizIdx = 0;
}

function updateMissedBtn() {
  const btn = document.getElementById('retryMissedBtn');
  if (!btn) return;
  if (missedQuizItems.length > 0) {
    btn.classList.remove('hidden');
    btn.textContent = `↻ Drill Missed (${missedQuizItems.length})`;
  } else {
    btn.classList.add('hidden');
  }
}

function loadNextQuiz(resetPool = false) {
  if (resetPool || quizPool.length === 0) buildQuizPool();
  const item = quizPool[quizIdx % quizPool.length];
  if (!item) return;
  currentQuizItem = item;
  quizAnswered = false;
  document.getElementById('quizTag').textContent = item.subj;
  document.getElementById('quizQuestion').textContent = item.q;
  document.getElementById('quizFeedback').classList.add('hidden');
  const wrap = document.getElementById('quizOptions');
  wrap.innerHTML = '';

  item.opts.forEach((optText, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-chip';
    b.style.cssText = 'width:100%;justify-content:flex-start;text-align:left;border-radius:16px;padding:0.65rem 0.9rem;';
    b.textContent = `${String.fromCharCode(65 + i)}) ${optText}`;
    b.addEventListener('click', (e) => {
      if (quizAnswered) return;
      quizAnswered = true;
      quizTotal++;
      const fb = document.getElementById('quizFeedback');
      fb.classList.remove('hidden');
      const letter = String.fromCharCode(65 + item.ans);
      const rightText = item.opts[item.ans];

      if (i === item.ans) {
        quizCorrect++;
        streak++;
        missedQuizItems = missedQuizItems.filter((m) => m.q !== item.q);
        updateMissedBtn();
        b.style.background = '#E3FCEF';
        b.style.borderColor = '#16A37A';
        fb.style.background = '#E3FCEF';
        fb.style.color = '#117A55';
        fb.textContent = `✓ Hmp-hmp-whee!! Right answer (${letter}: ${rightText}). ${item.exp}`;
        setMood('celebrate', `Hmp-hmp-whee!! Right answer is ${letter}! ${item.exp}`, e);
      } else {
        streak = 0;
        if (!missedQuizItems.some((m) => m.q === item.q)) {
          missedQuizItems.push(item);
        }
        updateMissedBtn();
        b.style.background = '#FFE6EE';
        b.style.borderColor = '#D6337D';
        const rightBtn = wrap.children[item.ans];
        if (rightBtn) {
          rightBtn.style.background = '#E3FCEF';
          rightBtn.style.borderColor = '#16A37A';
        }
        fb.style.background = '#FFE6EE';
        fb.style.color = '#A11E5A';
        fb.textContent = `✕ Hmmmph! Right answer: ${letter}) ${rightText}. ${item.exp}`;
        setMood('side_eye', `Hmmmph! Right answer is ${letter}: ${rightText}. ${item.exp}`, e);
      }
      streakBadge.textContent = `🍓 Streak: ${streak}`;
      document.getElementById('quizScoreText').textContent = `Score: ${quizCorrect} / ${quizTotal}`;
    });
    wrap.appendChild(b);
  });
}

document.getElementById('retryMissedBtn').addEventListener('click', (e) => {
  if (missedQuizItems.length === 0) return;
  quizPool = [...missedQuizItems];
  quizIdx = 0;
  quizCorrect = 0;
  quizTotal = 0;
  currentQuizLabel = 'Missed Questions Drill';
  currentQuizSubjectCode = 'DRILL';
  document.getElementById('quizScoreText').textContent = 'Score: 0 / 0';
  loadNextQuiz(false);
  setMood('thinking', `Hmp-hmp! Let’s crush those ${missedQuizItems.length} missed questions together!`, e);
});

document.getElementById('quizRevealBtn').addEventListener('click', (e) => {
  if (!currentQuizItem) return;
  const letter = String.fromCharCode(65 + currentQuizItem.ans);
  const rightText = currentQuizItem.opts[currentQuizItem.ans];
  const fb = document.getElementById('quizFeedback');
  fb.classList.remove('hidden');
  fb.style.background = '#F3E8FF';
  fb.style.color = '#2A1740';
  fb.textContent = `💡 Right Answer: ${letter}) ${rightText} — ${currentQuizItem.exp}`;
  setMood('thinking', `Hmp-hmp! Right answer: ${letter}) ${rightText}. ${currentQuizItem.exp}`, e);
});

document.getElementById('quizFilter').addEventListener('change', () => {
  quizCorrect = 0;
  quizTotal = 0;
  document.getElementById('quizScoreText').textContent = 'Score: 0 / 0';
  loadNextQuiz(true);
});
document.getElementById('nextQuizBtn').addEventListener('click', () => {
  quizIdx++;
  loadNextQuiz(false);
  playBibbleSound('hmp');
});

document.getElementById('saveScoreBtn').addEventListener('click', async (e) => {
  if (quizTotal === 0) {
    setMood('side_eye', 'Answer at least 1 question first before saving your score!', e);
    return;
  }
  try {
    const user = await ensureSignedIn();
    if (!user) {
      showAuthBanner('Sign in with Google to save your quiz score.', true);
      return;
    }
    await createUserDoc('quizAttempts', {
      ownerId: user.uid,
      subjectCode: currentQuizSubjectCode.slice(0, 40),
      sourceTitle: currentQuizLabel.slice(0, 160),
      score: quizCorrect,
      total: quizTotal,
      createdAt: Date.now(),
    });
    setMood('celebrate', `Saved score ${quizCorrect}/${quizTotal} for ${currentQuizLabel}!`, e);
  } catch (err) {
    if (err?.authCode) showAuthBanner(`Sign-in popup could not complete (${err.authCode}).`, true);
    else showAuthBanner('Could not save quiz score.');
  }
});

function renderAttemptsList() {
  const wrap = document.getElementById('attemptsList');
  if (!currentUser || savedAttempts.length === 0) {
    wrap.innerHTML =
      '<div style="font-size:0.8rem;font-weight:700;color:#6B5785;">Answer questions and tap "Save Score" to keep your quiz history here!</div>';
    return;
  }
  wrap.innerHTML = '';
  savedAttempts.slice(0, 8).forEach((a) => {
    const pct = Math.round((a.score / Math.max(1, a.total)) * 100);
    const row = document.createElement('div');
    row.className = 'soft-card';
    row.style.cssText = 'padding:0.55rem 0.8rem;display:flex;justify-content:space-between;align-items:center;font-size:0.8rem;font-weight:700;';
    const left = document.createElement('span');
    left.textContent = `${a.subjectCode} · ${a.sourceTitle}`;
    const right = document.createElement('span');
    right.className = 'font-chem';
    right.style.color = pct >= 75 ? '#117A55' : '#D6337D';
    right.textContent = `${a.score}/${a.total} (${pct}%)`;
    row.append(left, right);
    wrap.appendChild(row);
  });
}

// =========================================================================
// 11. VERIFIED RESOURCES & POMODORO TIMER
// =========================================================================
function renderResources() {
  const list = document.getElementById('resourceList');
  list.innerHTML = '';
  const ordered = [
    ...VERIFIED_RESOURCES.filter((r) => r.term === currentTerm),
    ...VERIFIED_RESOURCES.filter((r) => r.term !== currentTerm),
  ];
  ordered.forEach((r) => {
    const a = document.createElement('a');
    a.href = r.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.className = 'soft-card';
    a.style.cssText = 'display:block;text-decoration:none;color:inherit;';
    a.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;margin-bottom:0.3rem;">
        <span class="tag-badge">${r.subj}</span>
        <span style="font-size:0.72rem;font-weight:800;color:#6B5785;">${r.term === 'second' ? '2nd Term' : '3rd Term'} ↗</span>
      </div>
      <div class="font-display" style="font-weight:700;font-size:0.93rem;color:#2A1740;">${r.title}</div>
      <div style="font-size:0.78rem;font-weight:600;color:#6B5785;margin-top:0.2rem;">${r.desc}</div>
    `;
    list.appendChild(a);
  });
}

let pomoSeconds = 25 * 60;
let pomoTimer = null;
let pomoIsBreak = false;

function updatePomoClock() {
  const m = String(Math.floor(pomoSeconds / 60)).padStart(2, '0');
  const s = String(pomoSeconds % 60).padStart(2, '0');
  document.getElementById('pomoClock').textContent = `${m}:${s}`;
}

document.getElementById('pomoStartBtn').addEventListener('click', (e) => {
  if (pomoTimer) {
    clearInterval(pomoTimer);
    pomoTimer = null;
    e.currentTarget.textContent = 'Resume';
    return;
  }
  e.currentTarget.textContent = 'Pause';
  playBibbleSound('tap');
  pomoTimer = setInterval(() => {
    if (pomoSeconds > 0) {
      pomoSeconds--;
      updatePomoClock();
    } else {
      clearInterval(pomoTimer);
      pomoTimer = null;
      document.getElementById('pomoStartBtn').textContent = 'Start';
      setMood('sleepy', 'Time’s up!! Nighty-nighty—drink water and take a 5-minute break!');
    }
  }, 1000);
});

document.getElementById('pomoBreakBtn').addEventListener('click', (e) => {
  clearInterval(pomoTimer);
  pomoTimer = null;
  pomoIsBreak = !pomoIsBreak;
  pomoSeconds = pomoIsBreak ? 5 * 60 : 25 * 60;
  document.getElementById('pomoLabel').textContent = pomoIsBreak ? 'Hydration Break' : 'Focus Timer';
  e.currentTarget.textContent = pomoIsBreak ? '25m Focus' : '5m Break';
  document.getElementById('pomoStartBtn').textContent = 'Start';
  updatePomoClock();
  setMood(
    pomoIsBreak ? 'sleepy' : 'welcome',
    pomoIsBreak ? '5-minute break mode! Step away from the formulas and hydrate!' : '25-minute focus sprint ready—let’s conquer this term!',
    e
  );
});

document.getElementById('pomoResetBtn').addEventListener('click', () => {
  clearInterval(pomoTimer);
  pomoTimer = null;
  pomoSeconds = pomoIsBreak ? 5 * 60 : 25 * 60;
  document.getElementById('pomoStartBtn').textContent = 'Start';
  updatePomoClock();
});

// =========================================================================
// 12. INSTALLABLE APP (PWA) + OFFLINE SERVICE WORKER
// =========================================================================
let deferredInstallPrompt = null;
const installAppBtn = document.getElementById('installAppBtn');
const resourcesInstallBtn = document.getElementById('resourcesInstallBtn');
const installModal = document.getElementById('installModal');
const closeInstallModal = document.getElementById('closeInstallModal');
const nativeInstallWrap = document.getElementById('nativeInstallWrap');
const nativeInstallBtn = document.getElementById('nativeInstallBtn');
const inAppBrowserTip = document.getElementById('inAppBrowserTip');
const copyAppLinkBtn = document.getElementById('copyAppLinkBtn');

const isStandaloneApp =
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

if (isStandaloneApp) {
  installAppBtn?.classList.add('hidden');
}

function isInAppBrowser() {
  const ua = navigator.userAgent || '';
  return /FBAN|FBAV|Messenger|Instagram|TikTok|BytedanceWebview|Line\//i.test(ua);
}

async function triggerNativeInstall() {
  if (!deferredInstallPrompt) return false;
  deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  nativeInstallWrap?.classList.add('hidden');
  if (choice?.outcome === 'accepted') {
    installModal?.classList.add('hidden');
    installAppBtn?.classList.add('hidden');
    setMood('celebrate', 'Hmp-hmp-whee!! Bibble’s BET Reviewer is installing to your home screen!');
  }
  return true;
}

function openInstallDialog() {
  playBibbleSound('hmp');
  if (deferredInstallPrompt) {
    nativeInstallWrap?.classList.remove('hidden');
  } else {
    nativeInstallWrap?.classList.add('hidden');
  }
  if (isInAppBrowser()) {
    inAppBrowserTip?.classList.remove('hidden');
  } else {
    inAppBrowserTip?.classList.add('hidden');
  }
  installModal?.classList.remove('hidden');
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (!isStandaloneApp) {
    installAppBtn?.classList.remove('hidden');
    nativeInstallWrap?.classList.remove('hidden');
  }
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  installModal?.classList.add('hidden');
  installAppBtn?.classList.add('hidden');
  setMood('celebrate', 'Hmp-hmp-whee!! Bibble’s BET Reviewer app is now installed on your device!');
});

installAppBtn?.addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    await triggerNativeInstall();
  } else {
    openInstallDialog();
  }
});

resourcesInstallBtn?.addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    await triggerNativeInstall();
  } else {
    openInstallDialog();
  }
});

nativeInstallBtn?.addEventListener('click', () => triggerNativeInstall());
closeInstallModal?.addEventListener('click', () => installModal?.classList.add('hidden'));
installModal?.addEventListener('click', (e) => {
  if (e.target === installModal) installModal.classList.add('hidden');
});

copyAppLinkBtn?.addEventListener('click', () => {
  const link = 'https://bibble-cheme-hub.cloud.run';
  if (navigator.clipboard) navigator.clipboard.writeText(link).catch(() => {});
  copyAppLinkBtn.textContent = '✓ Link Copied!';
  playBibbleSound('celebrate');
  setTimeout(() => {
    copyAppLinkBtn.textContent = '📋 Copy App Link';
  }, 1800);
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// =========================================================================
// INIT
// =========================================================================
document.body.dataset.activeTab = 'home';
renderFormulas('');
runMolarMassCalc(null, true);
applyTerm('second');
