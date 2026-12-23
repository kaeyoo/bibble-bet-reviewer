/**
 * Part D: Unified Dashboard Renderer (all progress in one place).
 * Lightweight pure SVG charts, empty states with Bibble sprites, 13 badges,
 * 118-element mini periodic table collector, lab records, exams + study plans, and sync status.
 */

import { SPRITES, CURRICULUM } from '../data/curriculum.js';
import { SUBJECT_PACKS } from '../data/subjectHandouts.js';
import { PERIODIC_ELEMENTS } from '../data/periodicTable.js';
import { iconSvg } from './icons.js';
import {
  computeDayStreak,
  computeBestStreak,
  getWeeklyStudyMinutes,
  getLast84Days,
  computeBadges,
  daysUntilLocal,
  saveProgress,
} from './progressStore.js';
import { computeLevelInfo, renderAccessoryOverlaySvg } from './levels.js';
import { collectUnifiedFlashcards, countDueCards } from './srs.js';
import { getTodayExamPlanItems, enableBrowserReminderForExam } from './studyPlans.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatSyncTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function renderDashboardView({
  root,
  progress,
  currentTerm,
  currentUser,
  userReviewers,
  allAttempts,
  missedQuestions,
  callbacks,
}) {
  if (!root) return;

  const levelInfo = computeLevelInfo(progress.xp || 0);
  const streak = computeDayStreak(progress);
  const bestStreak = computeBestStreak(progress);
  const weeklyMin = getWeeklyStudyMinutes(progress);
  const goalMin = progress.weeklyGoalMin || 300;
  const goalPct = Math.min(100, Math.round((weeklyMin / Math.max(1, goalMin)) * 100));

  const allCards = collectUnifiedFlashcards({
    curriculum: CURRICULUM,
    termKey: currentTerm,
    reviewers: userReviewers,
    aiFlashcards: progress.aiFlashcards || [],
  });
  const dueCount = countDueCards(progress, allCards);

  const days84 = getLast84Days(progress);
  const hasAnyActivity = days84.some((d) => d.active);

  const termData = CURRICULUM[currentTerm] || CURRICULUM.second;
  const subjects = termData.subjects || [];
  const masteredSet = new Set(progress.masteredCards || []);

  // Subject mastery (combining built-in + extraCards flashcard mastery + quiz average)
  const subjectBars = subjects.map((s) => {
    const allSubjCards = [...(s.cards || []), ...(SUBJECT_PACKS?.[s.code]?.extraCards || [])];
    const cardsTotal = allSubjCards.length || 1;
    const cardsMastered = allSubjCards.filter((_, i) => masteredSet.has(`${s.code}#${i}`)).length;
    const fcPct = Math.round((cardsMastered / cardsTotal) * 100);
    const subjAttempts = allAttempts.filter((a) => a.subjectCode === s.code && a.total > 0);
    const quizAvg = subjAttempts.length
      ? Math.round(
          (subjAttempts.reduce((acc, a) => acc + (a.score / a.total) * 100, 0) / subjAttempts.length)
        )
      : null;
    const combined = quizAvg != null ? Math.round((fcPct + quizAvg) / 2) : fcPct;
    return { code: s.code, short: s.short || s.title, pct: combined, fcPct, quizAvg };
  });

  // Quiz score trend (last 20 attempts, filterable by subject)
  const selectedTrendSubj = root.dataset.trendFilter || 'ALL';
  const filteredAttempts = (allAttempts || [])
    .filter((a) => a && a.total > 0 && (selectedTrendSubj === 'ALL' || a.subjectCode === selectedTrendSubj))
    .slice(0, 20)
    .reverse();

  let trendSvgHtml = '';
  if (filteredAttempts.length >= 2) {
    const W = 520;
    const H = 136;
    const padX = 24;
    const padY = 18;
    const pts = filteredAttempts.map((a, idx) => {
      const pct = Math.max(0, Math.min(100, Math.round((a.score / a.total) * 100)));
      const x = padX + (idx / (filteredAttempts.length - 1)) * (W - padX * 2);
      const y = H - padY - (pct / 100) * (H - padY * 2);
      return { x, y, pct, label: a.subjectCode || 'Quiz' };
    });
    const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const area = `${padX},${H - padY} ${poly} ${pts[pts.length - 1].x.toFixed(1)},${H - padY}`;
    trendSvgHtml = `
      <svg class="dash-trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Quiz score trend across last ${filteredAttempts.length} attempts">
        <line x1="${padX}" y1="${padY}" x2="${W - padX}" y2="${padY}" class="dash-grid-line"/>
        <line x1="${padX}" y1="${H / 2}" x2="${W - padX}" y2="${H / 2}" class="dash-grid-line"/>
        <line x1="${padX}" y1="${H - padY}" x2="${W - padX}" y2="${H - padY}" class="dash-grid-line"/>
        <text x="4" y="${padY + 4}" class="dash-axis-txt">100%</text>
        <text x="4" y="${H / 2 + 4}" class="dash-axis-txt">50%</text>
        <text x="4" y="${H - padY + 4}" class="dash-axis-txt">0%</text>
        <polygon points="${area}" class="dash-trend-area"/>
        <polyline points="${poly}" class="dash-trend-line"/>
        ${pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" class="dash-trend-dot"><title>${esc(p.label)}: ${p.pct}%</title></circle>`).join('')}
      </svg>
    `;
  } else {
    trendSvgHtml = `
      <div class="dash-empty">
        <img src="${SPRITES.nap_book || SPRITES.sleepy}" alt="" />
        <div>Take at least 2 quizzes or mock exams to see your score trend climb!</div>
      </div>
    `;
  }

  // Weak topics (top 5 by miss count from missedQuestions + mockExams)
  const missByTopic = new Map();
  (missedQuestions || []).forEach((q) => {
    const key = q.subjectCode || 'General';
    const cur = missByTopic.get(key) || { topic: key, misses: 0 };
    cur.misses += 1;
    missByTopic.set(key, cur);
  });
  (progress.mockExams || []).forEach((m) => {
    Object.entries(m.topicBreakdown || {}).forEach(([topic, info]) => {
      const missed = (info.total || 0) - (info.correct || 0);
      if (missed > 0) {
        const cur = missByTopic.get(topic) || { topic, misses: 0 };
        cur.misses += missed;
        missByTopic.set(topic, cur);
      }
    });
  });
  const weakTopics = Array.from(missByTopic.values())
    .sort((a, b) => b.misses - a.misses)
    .slice(0, 5);

  // Exams & today's study-plan items
  const todayPlans = getTodayExamPlanItems(progress);
  const todayPlanByExam = new Map(todayPlans.map((p) => [p.exam.id, p.step]));
  const sortedExams = [...(progress.exams || [])].sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  // Lab record
  const labRuns = progress.labRuns || [];
  const bestLabByExp = new Map();
  labRuns.forEach((r) => {
    const cur = bestLabByExp.get(r.expId);
    if (!cur || (r.score || 0) > (cur.score || 0)) bestLabByExp.set(r.expId, r);
  });

  // Badges + Element Collector mini table
  const badges = computeBadges(progress, allAttempts.length);
  const viewedSet = new Set(progress.viewedElements || []);

  // Chat history summary
  const chatCount = (progress.chatSessions || []).length;

  // Sync status
  const syncText = currentUser
    ? `Synced to your Google account (${esc(currentUser.email || 'signed in')})${
        progress.lastSyncedAt ? ` at ${formatSyncTime(progress.lastSyncedAt)}` : ''
      }`
    : 'Saved on this device · Sign in with Google to sync across devices';
  const progressSub = document.getElementById('progressSub');
  if (progressSub) progressSub.textContent = currentUser
    ? `Synced to your Google account${progress.lastSyncedAt ? ` at ${formatSyncTime(progress.lastSyncedAt)}` : ''}`
    : 'Saved on this device';

  // Ring geometry for weekly study goal
  const ringR = 22;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - goalPct / 100);

  const profileName = currentUser
    ? currentUser.displayName || currentUser.email?.split('@')[0] || 'Student'
    : 'Guest Student';
  const profileSub = currentUser
    ? `${currentUser.email || 'Google Account'} · Cloud sync active`
    : 'Saved on this device · Sign in with Google to sync across devices';
  const profileAvatar = currentUser?.photoURL || SPRITES.welcome;

  root.innerHTML = `
    <!-- 0. PROFILE & ACCOUNT MANAGEMENT MODULE -->
    <div id="dashProfileCard" class="surface-card dash-profile-card">
      <div class="dash-profile-left">
        <div class="dash-profile-avatar-wrap">
          <img src="${esc(profileAvatar)}" alt="${esc(profileName)}" class="dash-profile-avatar" referrerpolicy="no-referrer" />
          ${!currentUser ? renderAccessoryOverlaySvg(levelInfo.level) : ''}
        </div>
        <div class="min-w-0 flex-1">
          <div class="row-gap-6" style="flex-wrap:wrap;">
            <span class="card-title">${esc(profileName)}</span>
            <span class="chip-soft">Lv ${levelInfo.level} · ${esc(levelInfo.title)}</span>
          </div>
          <div class="caption" style="margin-top:2px;">${esc(profileSub)}</div>
        </div>
      </div>
      <div class="dash-profile-actions">
        ${
          currentUser
            ? `<button id="dashSignOutBtn" class="outline-chip-btn btn-sm" type="button">Sign out</button>`
            : `<button id="dashSignInBtn" class="btn-primary btn-sm" type="button">${iconSvg('user', 15)}<span>Sign in with Google</span></button>`
        }
      </div>
    </div>

    <!-- 1. TOP ROW OF 4 STAT CARDS -->
    <div class="dash-stats-4">
      <div class="surface-card dash-stat-card">
        <div class="dash-stat-top">
          <div>
            <div class="caption">Bibble level</div>
            <div class="dash-stat-val">Level ${levelInfo.level}</div>
          </div>
          <div class="dash-sprite-badge">
            <img src="${SPRITES.trophy || SPRITES.celebrate}" alt="" />
            ${renderAccessoryOverlaySvg(levelInfo.level)}
          </div>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${levelInfo.pct}%;"></div></div>
        <div class="caption font-mono">${levelInfo.intoLevel} / ${levelInfo.span} XP · ${levelInfo.latestAccessory ? esc(levelInfo.latestAccessory.name) : `Next perk at Lv ${levelInfo.nextAccessory?.level || 5}`}</div>
      </div>

      <div class="surface-card dash-stat-card">
        <div class="dash-stat-top">
          <div>
            <div class="caption">Study streak</div>
            <div class="dash-stat-val">${streak} ${streak === 1 ? 'day' : 'days'}</div>
          </div>
          <div class="dash-sprite-badge">
            <img src="${SPRITES.lantern || SPRITES.spark}" alt="" />
          </div>
        </div>
        <div class="caption">Best streak: <strong>${bestStreak} ${bestStreak === 1 ? 'day' : 'days'}</strong></div>
      </div>

      <div class="surface-card dash-stat-card">
        <div class="dash-stat-top">
          <div>
            <div class="caption">This week</div>
            <div class="dash-stat-val">${weeklyMin} min</div>
          </div>
          <svg class="dash-ring-svg" viewBox="0 0 56 56" aria-hidden="true">
            <circle cx="28" cy="28" r="${ringR}" class="dash-ring-track"/>
            <circle cx="28" cy="28" r="${ringR}" class="dash-ring-fill ${goalPct >= 100 ? 'is-complete' : ''}" stroke-dasharray="${ringC.toFixed(1)}" stroke-dashoffset="${ringOffset.toFixed(1)}"/>
            <text x="28" y="32" text-anchor="middle" class="dash-ring-txt">${goalPct}%</text>
          </svg>
        </div>
        <div class="row-between">
          <span class="caption">Goal: ${goalMin} min</span>
          <button id="dashEditGoalBtn" class="link-btn" type="button">Edit goal</button>
        </div>
        <div id="dashGoalEditor" class="dash-goal-editor hidden">
          <input id="dashGoalInput" class="bet-input" type="number" min="30" max="3000" step="15" value="${goalMin}" aria-label="Weekly study goal in minutes" />
          <button id="dashGoalSaveBtn" class="btn-primary btn-xs" type="button">Save</button>
        </div>
      </div>

      <div class="surface-card dash-stat-card">
        <div class="dash-stat-top">
          <div>
            <div class="caption">Flashcards due today</div>
            <div class="dash-stat-val">${dueCount}</div>
          </div>
          <div class="dash-sprite-badge">
            <img src="${SPRITES.flashcards || SPRITES.welcome}" alt="" />
          </div>
        </div>
        <button id="dashReviewDueBtn" class="btn-secondary btn-sm" type="button">${dueCount > 0 ? 'Review now' : 'Browse decks'}</button>
      </div>
    </div>

    <!-- 2 & 3. ACTIVITY HEATMAP + MASTERY PER SUBJECT -->
    <div class="dash-grid-2">
      <div class="surface-card stack-12">
        <div class="section-row">
          <h2 class="section-title">Activity heatmap (12 weeks)</h2>
          <span class="caption font-mono">${(() => { const n = days84.filter((d) => d.active).length; return `${n} active ${n === 1 ? 'day' : 'days'}`; })()}</span>
        </div>
        ${
          hasAnyActivity
            ? `<div class="dash-heatmap" role="img" aria-label="12-week study activity heatmap">
                ${days84
                  .map(
                    (d) =>
                      `<span class="hm-cell l${d.level}${d.isToday ? ' is-today' : ''}" title="${d.key}: ${d.minutes} min${d.active ? ' (active)' : ''}"></span>`
                  )
                  .join('')}
              </div>
              <div class="hm-legend">
                <span class="caption">Less</span>
                <span class="hm-cell l0"></span><span class="hm-cell l1"></span><span class="hm-cell l2"></span><span class="hm-cell l3"></span>
                <span class="caption">More</span>
              </div>`
            : `<div class="dash-empty">
                <img src="${SPRITES.nap_book || SPRITES.sleepy}" alt="" />
                <div>Study a card, run the focus timer, or complete a lab to light up your 12-week heatmap!</div>
              </div>`
        }
      </div>

      <div class="surface-card stack-12">
        <div class="section-row">
          <h2 class="section-title">Mastery per subject</h2>
          <span class="caption">${esc(termData.name)}</span>
        </div>
        <div class="stack-8">
          ${subjectBars
            .map(
              (sb) => `
            <button class="dash-mastery-row" data-practice-subj="${esc(sb.code)}" type="button" title="Open Practice filtered to ${esc(sb.short)}">
              <span class="dash-mastery-name">${esc(sb.short)}</span>
              <span class="progress-track flex-1"><span class="progress-fill" style="width:${sb.pct}%;"></span></span>
              <span class="dash-mastery-pct font-mono">${sb.pct}%</span>
            </button>`
            )
            .join('')}
        </div>
      </div>
    </div>

    <!-- 4 & 5. QUIZ SCORE TREND + WEAK TOPICS -->
    <div class="dash-grid-2">
      <div class="surface-card stack-12">
        <div class="section-row" style="flex-wrap:wrap;gap:8px;">
          <h2 class="section-title">Quiz score trend</h2>
          <select id="dashTrendSubjSelect" class="bet-select bet-select-sm" aria-label="Filter quiz score trend by subject">
            <option value="ALL">All subjects</option>
            ${subjects
              .map(
                (s) =>
                  `<option value="${esc(s.code)}" ${selectedTrendSubj === s.code ? 'selected' : ''}>${esc(s.short)}</option>`
              )
              .join('')}
          </select>
        </div>
        ${trendSvgHtml}
      </div>

      <div class="surface-card stack-12">
        <div class="section-row">
          <h2 class="section-title">Weak topics</h2>
          ${
            weakTopics.length
              ? `<button id="dashDrillWeakBtn" class="btn-secondary btn-sm" type="button">Drill these</button>`
              : ''
          }
        </div>
        ${
          weakTopics.length
            ? `<div class="stack-8">
                ${weakTopics
                  .map(
                    (w) => `
                  <div class="dash-weak-row">
                    <span class="dash-weak-name">${esc(w.topic)}</span>
                    <span class="chip-soft font-mono">${w.misses} missed</span>
                  </div>`
                  )
                  .join('')}
              </div>`
            : `<div class="dash-empty">
                <img src="${SPRITES.celebrate}" alt="" />
                <div>No weak topics yet! Missed quiz and mock-exam questions will appear here for focused drills.</div>
              </div>`
        }
      </div>
    </div>

    <!-- 6. EXAMS & LABS (ONLY HOME OF EXAMS) -->
    <div class="surface-card stack-12">
      <div class="section-row">
        <div class="row-gap-8">
          <span class="icon-tile tint-rose">${iconSvg('calendar', 18)}</span>
          <div>
            <h2 class="section-title">Exams &amp; labs</h2>
            <div class="caption">Countdown, daily study plan, and 7 / 3 / 1-day reminders</div>
          </div>
        </div>
        <button id="dashAddExamBtn" class="btn-secondary btn-sm" type="button">+ Add exam</button>
      </div>
      ${
        sortedExams.length
          ? `<div class="stack-8">
              ${sortedExams
                .map((ex) => {
                  const days = daysUntilLocal(ex.date);
                  const badge =
                    days == null
                      ? ''
                      : days < 0
                        ? 'Past'
                        : days === 0
                          ? 'Today'
                          : days === 1
                            ? 'Tomorrow'
                            : `${days} days`;
                  const pillCls =
                    days == null
                      ? ''
                      : days < 0
                        ? 'is-past'
                        : days === 0
                          ? 'is-today'
                          : days <= 3
                            ? 'is-soon'
                            : '';
                  const step = todayPlanByExam.get(ex.id);
                  return `
                    <div class="dash-exam-row">
                      <div class="min-w-0 flex-1">
                        <div class="row-gap-8" style="flex-wrap:wrap;">
                          <strong>${esc(ex.title)}</strong>
                          <span class="chip-soft">${esc(ex.subj || 'General')}</span>
                          <span class="countdown-pill ${pillCls}">${badge}</span>
                        </div>
                        <div class="caption">${esc(ex.type || 'Exam')} · Due ${esc(ex.date)}</div>
                        ${
                          step
                            ? `<div class="dash-plan-line">${iconSvg('target', 14)}<span>Today: ${esc(step.label)}</span></div>`
                            : ''
                        }
                      </div>
                      <div class="row-gap-6">
                        <button class="outline-chip-btn btn-sm dash-remind-btn" data-exam-id="${esc(ex.id)}" type="button" title="Enable browser reminder">
                          ${iconSvg('bell', 14)}<span>${ex.reminderEnabled ? 'Reminded' : 'Remind me'}</span>
                        </button>
                        <button class="row-icon-del dash-del-exam-btn" data-exam-id="${esc(ex.id)}" type="button" aria-label="Delete exam">${iconSvg('trash', 15)}</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
          : `<div class="dash-empty">
              <img src="${SPRITES.exam_clock || SPRITES.thinking}" alt="" />
              <div>Add an upcoming exam or lab report to auto-generate a day-by-day study plan!</div>
            </div>`
      }
    </div>

    <!-- 7. LAB RECORD -->
    <div class="surface-card stack-12">
      <div class="section-row">
        <div class="row-gap-8">
          <span class="icon-tile tint-mint">${iconSvg('flask', 18)}</span>
          <div>
            <h2 class="section-title">Lab record</h2>
            <div class="caption">${bestLabByExp.size} of 6 virtual lab experiments completed</div>
          </div>
        </div>
        <button id="dashOpenLabBtn" class="btn-secondary btn-sm" type="button">Open 3D Lab</button>
      </div>
      ${
        labRuns.length
          ? `<div class="stack-8">
              ${Array.from(bestLabByExp.values())
                .map(
                  (run) => `
                <div class="dash-lab-row">
                  <div class="min-w-0 flex-1">
                    <strong>${esc(run.title)}</strong>
                    <div class="caption">Best score: <strong>${run.score}/100</strong> · Mode: ${esc(run.mode || 'Guided')} · Last run ${new Date(run.createdAt || Date.now()).toLocaleDateString()}</div>
                  </div>
                  <button class="outline-chip-btn btn-sm dash-lab-report-btn" data-run-id="${esc(run.id)}" type="button">
                    ${iconSvg('fileText', 14)}<span>Lab report</span>
                  </button>
                </div>`
                )
                .join('')}
            </div>`
          : `<div class="dash-empty">
              <img src="${SPRITES.lab_coat || SPRITES.thinking}" alt="" />
              <div>Complete an experiment in Lab &gt; Experiments to record your scores and lab reports here!</div>
            </div>`
      }
    </div>

    <!-- 8. BADGES & 118-ELEMENT COLLECTOR MINI PERIODIC TABLE -->
    <div class="surface-card stack-12">
      <div class="section-row">
        <h2 class="section-title">Badges (${badges.filter((b) => b.earned).length} / ${badges.length})</h2>
        <span class="caption">Earn XP &amp; unlock Fairytopia perks</span>
      </div>
      <div class="dash-badges-grid">
        ${badges
          .map(
            (b) => `
          <div class="badge-tile ${b.earned ? 'is-earned' : 'is-locked'}">
            <span class="icon-tile ${b.tint}">${iconSvg(b.icon, 18)}</span>
            <div class="min-w-0">
              <div class="card-title">${esc(b.name)}</div>
              <div class="caption">${esc(b.desc)}</div>
            </div>
          </div>`
          )
          .join('')}
      </div>

      <div class="dash-collector-box">
        <div class="section-row">
          <div>
            <div class="card-title">Element Collector</div>
            <div class="caption">${viewedSet.size} / 118 elements discovered in the periodic table</div>
          </div>
          <button id="dashOpenPeriodicBtn" class="outline-chip-btn btn-sm" type="button">Explore table</button>
        </div>
        <div class="mini-pt-grid" role="img" aria-label="${viewedSet.size} of 118 elements collected">
          ${PERIODIC_ELEMENTS.map(
            (el) =>
              `<button type="button" class="mini-pt-cell ${viewedSet.has(el.z) ? 'is-found' : ''}" data-open-el="${el.z}" title="${el.z} ${el.symbol} — ${esc(el.name)}${viewedSet.has(el.z) ? ' (Collected)' : ''}">${el.symbol}</button>`
          ).join('')}
        </div>
      </div>
    </div>

    <!-- 9. CHAT SUMMARY + SYNC STATUS -->
    <div class="dash-grid-2">
      <div class="surface-card row-between">
        <div class="row-gap-12 min-w-0">
          <span class="icon-tile tint-lilac">${iconSvg('history', 18)}</span>
          <div class="min-w-0">
            <div class="card-title">Bibble study chats</div>
            <div class="caption">${chatCount} saved ${chatCount === 1 ? 'conversation' : 'conversations'} in the chat drawer</div>
          </div>
        </div>
        <button id="dashOpenChatsBtn" class="btn-secondary btn-sm" type="button">Open chats</button>
      </div>

      <div class="surface-card row-between">
        <div class="row-gap-12 min-w-0">
          <span class="icon-tile tint-mint">${iconSvg('shield', 18)}</span>
          <div class="min-w-0">
            <div class="card-title">Sync status</div>
            <div class="caption">${syncText}</div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Wire Dashboard actions (accessible inline weekly goal editor instead of window.prompt)
  const goalEditor = root.querySelector('#dashGoalEditor');
  const goalInput = root.querySelector('#dashGoalInput');
  root.querySelector('#dashEditGoalBtn')?.addEventListener('click', () => {
    if (!goalEditor) return;
    goalEditor.classList.toggle('hidden');
    if (!goalEditor.classList.contains('hidden')) goalInput?.focus();
  });
  const commitGoal = () => {
    const raw = parseInt(goalInput?.value, 10);
    if (!Number.isFinite(raw) || raw < 30 || raw > 3000) {
      if (callbacks.showToast) callbacks.showToast('Please enter a weekly study goal between 30 and 3,000 minutes.');
      goalInput?.focus();
      return;
    }
    progress.weeklyGoalMin = raw;
    saveProgress(progress);
    if (callbacks.showToast) callbacks.showToast(`Weekly goal updated to ${raw} min!`);
    if (callbacks.onRefresh) callbacks.onRefresh();
  };
  root.querySelector('#dashGoalSaveBtn')?.addEventListener('click', commitGoal);
  goalInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitGoal();
    }
  });

  root.querySelector('#dashReviewDueBtn')?.addEventListener('click', () => {
    callbacks.onOpenPractice('flashcards');
  });

  root.querySelectorAll('[data-practice-subj]').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onOpenPractice('flashcards', btn.dataset.practiceSubj);
    });
  });

  root.querySelector('#dashTrendSubjSelect')?.addEventListener('change', (e) => {
    root.dataset.trendFilter = e.target.value;
    if (callbacks.onRefresh) callbacks.onRefresh();
  });

  root.querySelector('#dashDrillWeakBtn')?.addEventListener('click', () => {
    callbacks.onOpenPractice('missed');
  });

  root.querySelector('#dashAddExamBtn')?.addEventListener('click', () => {
    callbacks.onAddExam();
  });

  root.querySelectorAll('.dash-remind-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const ex = (progress.exams || []).find((x) => x.id === btn.dataset.examId);
      if (!ex) return;
      const res = await enableBrowserReminderForExam(ex);
      if (res.ok) {
        ex.reminderEnabled = true;
        saveProgress(progress);
      }
      if (callbacks.showToast) callbacks.showToast(res.reason);
      if (callbacks.onRefresh) callbacks.onRefresh();
    });
  });

  root.querySelectorAll('.dash-del-exam-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      callbacks.onDeleteExam(btn.dataset.examId);
    });
  });

  root.querySelector('#dashOpenLabBtn')?.addEventListener('click', () => {
    callbacks.onOpenLab('experiments');
  });

  root.querySelectorAll('.dash-lab-report-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const run = labRuns.find((r) => r.id === btn.dataset.runId);
      if (run && callbacks.onOpenLabReport) callbacks.onOpenLabReport(run);
    });
  });

  root.querySelector('#dashOpenPeriodicBtn')?.addEventListener('click', () => {
    callbacks.onOpenLab('periodic');
  });

  root.querySelectorAll('[data-open-el]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const z = parseInt(btn.dataset.openEl, 10);
      if (z && callbacks.onOpenElement) callbacks.onOpenElement(z);
    });
  });

  root.querySelector('#dashSignInBtn')?.addEventListener('click', () => {
    if (callbacks.onSignIn) callbacks.onSignIn();
  });

  root.querySelector('#dashSignOutBtn')?.addEventListener('click', () => {
    if (callbacks.onSignOut) callbacks.onSignOut();
  });

  root.querySelector('#dashOpenChatsBtn')?.addEventListener('click', () => {
    callbacks.onOpenChatHistory();
  });
}
