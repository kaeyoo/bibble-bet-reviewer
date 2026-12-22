/**
 * Parts E & G: Practice Modes Controller
 * - Unified SM-2 Smart Flashcards (Subject cards + Uploaded reviewers + Bibble chat cards)
 * - Missed Questions Drill
 * - Timed Mock Exam (subject, 10/20/40 questions, 90s/q timer, post-exam review + topic breakdown)
 */

import { SPRITES, CURRICULUM, BUILTIN_QUIZZES } from '../data/curriculum.js';
import { iconSvg } from './icons.js';
import {
  collectUnifiedFlashcards,
  getCardSrs,
  isCardDue,
  previewRatingLabels,
  rateSrsCard,
} from './srs.js';
import { XP_REWARDS } from './levels.js';
import { localDateKey, recordActivityToday, saveProgress } from './progressStore.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createPracticeModesController({
  getProgress,
  getCurrentTerm,
  getUserReviewers,
  getMissedQuestions,
  addMissedQuestion,
  removeMissedQuestion,
  playFx,
  awardXp,
  showToast,
  onStatsChanged,
}) {
  // ===== SM-2 Flashcards state =====
  let srsSubjFilter = 'ALL';
  let srsDueOnly = true;
  let srsQueue = [];
  let srsIdx = 0;
  let srsRevealed = false;
  let srsReviewedCount = 0;

  function buildSrsQueue() {
    const progress = getProgress();
    const cards = collectUnifiedFlashcards({
      curriculum: CURRICULUM,
      termKey: getCurrentTerm(),
      reviewers: getUserReviewers(),
      aiFlashcards: progress.aiFlashcards || [],
      subjectFilter: srsSubjFilter,
    });
    const today = localDateKey(0);
    const list = srsDueOnly ? cards.filter((c) => isCardDue(progress.srs, c.id, today)) : cards;
    srsQueue = [...list];
    srsIdx = 0;
    srsRevealed = false;
    srsReviewedCount = 0;
  }

  function setSubjectFilter(code) {
    srsSubjFilter = code || 'ALL';
    buildSrsQueue();
  }

  function renderSmartFlashcards() {
    const chipWrap = document.getElementById('srsSubjChips');
    const stage = document.getElementById('srsStageWrap');
    const dueBtn = document.getElementById('srsModeDueBtn');
    const allBtn = document.getElementById('srsModeAllBtn');
    if (!chipWrap || !stage) return;

    const progress = getProgress();
    const termKey = getCurrentTerm();
    const termData = CURRICULUM[termKey] || CURRICULUM.second;
    const allTermCards = collectUnifiedFlashcards({
      curriculum: CURRICULUM,
      termKey,
      reviewers: getUserReviewers(),
      aiFlashcards: progress.aiFlashcards || [],
    });
    const today = localDateKey(0);
    const totalDue = allTermCards.filter((c) => isCardDue(progress.srs, c.id, today)).length;

    if (dueBtn && allBtn) {
      dueBtn.classList.toggle('is-active', srsDueOnly);
      allBtn.classList.toggle('is-active', !srsDueOnly);
      dueBtn.textContent = `Due today (${totalDue})`;
      allBtn.textContent = `All cards (${allTermCards.length})`;
      dueBtn.onclick = () => {
        srsDueOnly = true;
        playFx('tap');
        buildSrsQueue();
        renderSmartFlashcards();
      };
      allBtn.onclick = () => {
        srsDueOnly = false;
        playFx('tap');
        buildSrsQueue();
        renderSmartFlashcards();
      };
    }

    // Subject filter chips
    const subjOptions = [
      { code: 'ALL', label: 'All decks' },
      ...(termData.subjects || []).map((s) => ({ code: s.code, label: s.short })),
    ];
    if ((progress.aiFlashcards || []).length) {
      subjOptions.push({ code: 'Bibble Chat', label: 'Saved from chat' });
    }
    chipWrap.innerHTML = '';
    subjOptions.forEach((opt) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `filter-chip ${srsSubjFilter === opt.code ? 'is-active' : ''}`;
      b.textContent = opt.label;
      b.addEventListener('click', () => {
        srsSubjFilter = opt.code;
        playFx('tap');
        buildSrsQueue();
        renderSmartFlashcards();
      });
      chipWrap.appendChild(b);
    });

    const card = srsQueue[srsIdx];
    if (!card) {
      stage.innerHTML = `
        <div class="surface-card center-card stack-10">
          <img src="${SPRITES.celebrate}" alt="" class="mascot-md" />
          <div class="card-title">${srsReviewedCount > 0 ? 'Session complete!' : 'All caught up!'}</div>
          <p class="caption">${
            srsDueOnly
              ? `Zero flashcards due today${srsReviewedCount ? ` (you reviewed ${srsReviewedCount} cards!)` : ''}. Switch to "All cards" to study ahead.`
              : 'No flashcards match this filter yet. Save cards from Bibble chat or upload notes in Library.'
          }</p>
          ${
            srsDueOnly && allTermCards.length
              ? `<button id="srsStudyAheadBtn" class="btn-secondary btn-sm" type="button">Study all ${allTermCards.length} cards</button>`
              : ''
          }
        </div>
      `;
      stage.querySelector('#srsStudyAheadBtn')?.addEventListener('click', () => {
        srsDueOnly = false;
        buildSrsQueue();
        renderSmartFlashcards();
      });
      return;
    }

    const cardState = getCardSrs(progress.srs, card.id);
    const labels = previewRatingLabels(cardState);
    const isMastered = (cardState.interval || 0) >= 21 || (progress.masteredCards || []).includes(card.id);

    stage.innerHTML = `
      <div class="section-row">
        <span class="caption">Card ${srsIdx + 1} of ${srsQueue.length}${srsReviewedCount ? ` · ${srsReviewedCount} reviewed` : ''}</span>
        <div class="row-gap-6">
          <span class="chip-soft">${isMastered ? 'Mastered' : `Interval: ${cardState.interval || 0}d · Ease ${cardState.ease.toFixed(2)}`}</span>
          ${card.sourceType === 'chat' ? `<button id="srsDeleteAiCardBtn" class="outline-chip-btn btn-xs" type="button" title="Delete saved Bibble flashcard">${iconSvg('trash', 13)}<span>Delete</span></button>` : ''}
        </div>
      </div>

      <button id="srsFlipCardBtn" class="surface-card srs-card ${srsRevealed ? 'is-revealed' : ''}" type="button" aria-label="${srsRevealed ? 'Flashcard answer revealed' : 'Reveal flashcard answer'}">
        <span class="srs-source-tag">${esc(card.sourceLabel)}</span>
        <div class="srs-q">${esc(card.q)}</div>
        ${
          srsRevealed
            ? `<div class="srs-divider"></div><div class="srs-a">${esc(card.a)}</div>`
            : `<span class="srs-tap-hint">Tap to reveal answer (or press Space)</span>`
        }
      </button>

      ${
        srsRevealed
          ? `<div class="srs-rate-grid" role="group" aria-label="Rate how well you remembered this card (keys 1-4)">
              <button class="srs-rate-btn r-again" data-rate="again" type="button"><strong>Again</strong><small>${labels.again} · 1</small></button>
              <button class="srs-rate-btn r-hard" data-rate="hard" type="button"><strong>Hard</strong><small>${labels.hard} · 2</small></button>
              <button class="srs-rate-btn r-good" data-rate="good" type="button"><strong>Good</strong><small>${labels.good} · 3</small></button>
              <button class="srs-rate-btn r-easy" data-rate="easy" type="button"><strong>Easy</strong><small>${labels.easy} · 4</small></button>
            </div>`
          : `<div class="row-between">
              <button id="srsRevealBtn" class="btn-primary flex-1" type="button">Show answer</button>
            </div>`
      }
    `;

    const doReveal = () => {
      if (srsRevealed) return;
      srsRevealed = true;
      playFx('tap');
      renderSmartFlashcards();
    };
    stage.querySelector('#srsFlipCardBtn')?.addEventListener('click', doReveal);
    stage.querySelector('#srsRevealBtn')?.addEventListener('click', doReveal);

    stage.querySelector('#srsDeleteAiCardBtn')?.addEventListener('click', () => {
      const rawId = card.id.replace(/^ai:/, '');
      progress.aiFlashcards = (progress.aiFlashcards || []).filter((c) => String(c.id) !== rawId);
      saveProgress(progress);
      srsQueue.splice(srsIdx, 1);
      srsRevealed = false;
      playFx('tap');
      if (onStatsChanged) onStatsChanged();
      renderSmartFlashcards();
    });

    const handleRate = (rating) => {
      const next = rateSrsCard(progress, card.id, rating);
      recordActivityToday(progress);
      saveProgress(progress);
      awardXp(XP_REWARDS.flashcard, 'Flashcard review');
      playFx(rating === 'again' ? 'wrong' : rating === 'easy' ? 'happy' : 'berry');
      srsReviewedCount++;

      if (next.requeue) {
        const requeued = srsQueue.splice(srsIdx, 1)[0];
        const insertAt = Math.min(srsQueue.length, srsIdx + 2);
        srsQueue.splice(insertAt, 0, requeued);
      } else {
        srsIdx++;
      }
      srsRevealed = false;
      if (onStatsChanged) onStatsChanged();
      renderSmartFlashcards();
    };

    stage.querySelectorAll('[data-rate]').forEach((btn) => {
      btn.addEventListener('click', () => handleRate(btn.dataset.rate));
    });

    // Attach single active keyboard shortcut handler for Space (flip) and 1-4 (rate)
    if (window._sbSrsKeyHandler) {
      document.removeEventListener('keydown', window._sbSrsKeyHandler);
    }
    window._sbSrsKeyHandler = (e) => {
      const panel = document.getElementById('practicePanelFlashcards');
      const screen = document.getElementById('screen-practice');
      if (!panel || panel.classList.contains('hidden') || !screen || !screen.classList.contains('is-active')) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
      if (e.code === 'Space' && !srsRevealed) {
        e.preventDefault();
        doReveal();
      } else if (srsRevealed) {
        const keyMap = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
        if (keyMap[e.key]) {
          e.preventDefault();
          handleRate(keyMap[e.key]);
        }
      }
    };
    document.addEventListener('keydown', window._sbSrsKeyHandler);
  }

  // ===== Missed Questions Drill (Part C) =====
  let missedIdx = 0;
  let missedSelected = -1;
  let missedChecked = false;

  function renderMissedDrill() {
    const wrap = document.getElementById('missedDrillWrap');
    if (!wrap) return;
    const list = getMissedQuestions() || [];
    if (!list.length) {
      wrap.innerHTML = `
        <div class="surface-card center-card stack-10">
          <img src="${SPRITES.celebrate}" alt="" class="mascot-md" />
          <div class="card-title">Zero missed questions!</div>
          <p class="caption">Every question you miss in Practice Quizzes or Mock Exams lands here so you can master it.</p>
        </div>
      `;
      return;
    }
    if (missedIdx >= list.length) missedIdx = 0;
    const item = list[missedIdx];

    wrap.innerHTML = `
      <div class="surface-card stack-12">
        <div class="section-row">
          <span class="overline">Missed drill · ${missedIdx + 1} of ${list.length}</span>
          <span class="chip-soft">${esc(item.subjectCode || 'Review')}</span>
        </div>
        <h2 class="quiz-question-title">${esc(item.q)}</h2>
        <div class="stack-8">
          ${(item.opts || [])
            .map((opt, i) => {
              let cls = 'quiz-option';
              if (missedChecked) {
                if (i === item.ans) cls += ' is-correct';
                else if (i === missedSelected) cls += ' is-wrong';
              } else if (i === missedSelected) {
                cls += ' is-selected';
              }
              return `<button class="${cls}" data-mopt="${i}" type="button" ${missedChecked ? 'disabled' : ''}>
                <span class="opt-letter">${String.fromCharCode(65 + i)}</span>
                <span class="flex-1">${esc(opt)}</span>
              </button>`;
            })
            .join('')}
        </div>
        ${
          missedChecked
            ? `<div class="tip-box">
                <span class="tip-ico">${iconSvg(missedSelected === item.ans ? 'checkCircle' : 'sparkles', 18)}</span>
                <div>
                  <div class="tip-title">${missedSelected === item.ans ? 'Cleared from missed queue! (+5 XP)' : 'Keep drilling this one'}</div>
                  <div class="body-text">${esc(item.exp || `Correct answer: ${item.opts?.[item.ans] || ''}`)}</div>
                </div>
              </div>`
            : ''
        }
        <div class="row-between">
          <button id="missedActionBtn" class="btn-primary" type="button" ${!missedChecked && missedSelected < 0 ? 'disabled' : ''}>
            ${missedChecked ? 'Next missed question' : 'Check answer'}
          </button>
        </div>
      </div>
    `;

    wrap.querySelectorAll('[data-mopt]').forEach((b) => {
      b.addEventListener('click', () => {
        if (missedChecked) return;
        missedSelected = parseInt(b.dataset.mopt, 10);
        playFx('tap');
        renderMissedDrill();
      });
    });

    wrap.querySelector('#missedActionBtn')?.addEventListener('click', () => {
      if (!missedChecked) {
        if (missedSelected < 0) return;
        missedChecked = true;
        if (missedSelected === item.ans) {
          playFx('happy');
          awardXp(XP_REWARDS.quizCorrect, 'Missed drill mastered');
        } else {
          playFx('wrong');
        }
        renderMissedDrill();
      } else {
        if (missedSelected === item.ans) {
          removeMissedQuestion(item.q);
        } else {
          missedIdx = (missedIdx + 1) % Math.max(1, list.length);
        }
        missedSelected = -1;
        missedChecked = false;
        if (onStatsChanged) onStatsChanged();
        renderMissedDrill();
      }
    });
  }

  // ===== Timed Mock Exam (Part G) =====
  let mockState = {
    phase: 'setup', // 'setup' | 'running' | 'review'
    subjectCode: 'ALL',
    length: 10,
    secondsPerQ: 90,
    questions: [],
    answers: [],
    currentIdx: 0,
    remainingSec: 0,
    startedAt: 0,
    timerId: null,
    lastResult: null,
  };

  function stopMockTimer() {
    if (mockState.timerId) {
      clearInterval(mockState.timerId);
      mockState.timerId = null;
    }
  }

  function gatherMockPool(subjectCode) {
    const termKey = getCurrentTerm();
    const pool = [];
    const builtins = Array.isArray(BUILTIN_QUIZZES) ? BUILTIN_QUIZZES : [];
    builtins.forEach((q) => {
      if (!q || !q.q) return;
      if (q.term && q.term !== termKey) return;
      const code = q.subj || q.subjectCode || 'General';
      if (subjectCode !== 'ALL' && code !== subjectCode) return;
      pool.push({
        ...q,
        subj: code,
        subjectCode: code,
        topic: q.topic || code,
      });
    });
    // Also include reviewer quiz questions!
    (getUserReviewers() || []).forEach((rev) => {
      const code = rev.subjectCode || 'CUSTOM';
      if (subjectCode !== 'ALL' && code !== subjectCode) return;
      (rev.quizQuestions || []).forEach((q) => {
        pool.push({
          q: q.q || q.question,
          opts: q.opts || q.options || [],
          ans: typeof q.ans === 'number' ? q.ans : q.answerIndex ?? 0,
          exp: q.exp || q.explanation || '',
          subj: code,
          subjectCode: code,
          topic: rev.title || code,
        });
      });
    });
    return pool.filter((q) => q.q && Array.isArray(q.opts) && q.opts.length >= 2);
  }

  function finishMockExam() {
    stopMockTimer();
    const qs = mockState.questions;
    const ans = mockState.answers;
    let score = 0;
    const topicBreakdown = {};
    qs.forEach((q, idx) => {
      const t = q.topic || q.subjectCode || 'General';
      if (!topicBreakdown[t]) topicBreakdown[t] = { correct: 0, total: 0 };
      topicBreakdown[t].total++;
      if (ans[idx] === q.ans) {
        score++;
        topicBreakdown[t].correct++;
      } else {
        addMissedQuestion(q);
      }
    });
    const total = Math.max(1, qs.length);
    const pct = Math.round((score / total) * 100);
    const durationSec = Math.max(1, Math.round((Date.now() - mockState.startedAt) / 1000));
    const progress = getProgress();
    const result = {
      id: `mock_${Date.now()}`,
      subjectCode: mockState.subjectCode,
      subjectTitle: mockState.subjectCode === 'ALL' ? `${CURRICULUM[getCurrentTerm()]?.name || 'Term'} Mixed` : mockState.subjectCode,
      score,
      total,
      pct,
      durationSec,
      topicBreakdown,
      createdAt: Date.now(),
    };
    if (!Array.isArray(progress.mockExams)) progress.mockExams = [];
    progress.mockExams.unshift(result);
    progress.mockExams = progress.mockExams.slice(0, 40);
    if (!Array.isArray(progress.localAttempts)) progress.localAttempts = [];
    progress.localAttempts.unshift({
      subjectCode: result.subjectCode,
      sourceTitle: `Mock Exam (${total}q)`,
      score,
      total,
      createdAt: result.createdAt,
    });
    recordActivityToday(progress);
    saveProgress(progress);
    awardXp(XP_REWARDS.mockExam, 'Mock exam completed');
    playFx(pct >= 75 ? 'happy' : 'berry');
    mockState.lastResult = result;
    mockState.phase = 'review';
    if (onStatsChanged) onStatsChanged();
    renderMockExam();
  }

  function startMockExam(subjectCode, length, secondsPerQ) {
    const pool = gatherMockPool(subjectCode);
    if (!pool.length) {
      showToast('No quiz questions available for this subject yet. Upload notes or pick All subjects!');
      return;
    }
    let chosen = shuffle(pool);
    // Repeat shuffled pool only if user asks for more questions than unique bank size, capped at pool.length if smaller
    if (chosen.length > length) {
      chosen = chosen.slice(0, length);
    }
    stopMockTimer();
    mockState = {
      phase: 'running',
      subjectCode,
      length: chosen.length,
      secondsPerQ,
      questions: chosen,
      answers: new Array(chosen.length).fill(-1),
      currentIdx: 0,
      remainingSec: chosen.length * secondsPerQ,
      startedAt: Date.now(),
      timerId: null,
      lastResult: null,
    };
    mockState.timerId = setInterval(() => {
      mockState.remainingSec = Math.max(0, mockState.remainingSec - 1);
      const clock = document.getElementById('mockExamClock');
      if (clock) {
        const m = Math.floor(mockState.remainingSec / 60);
        const s = mockState.remainingSec % 60;
        clock.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      }
      if (mockState.remainingSec <= 0) {
        finishMockExam();
      }
    }, 1000);
    playFx('berry');
    renderMockExam();
  }

  function renderMockExam() {
    const wrap = document.getElementById('mockExamWrap');
    if (!wrap) return;
    const progress = getProgress();
    const termData = CURRICULUM[getCurrentTerm()] || CURRICULUM.second;

    if (mockState.phase === 'setup') {
      const recent = (progress.mockExams || []).slice(0, 4);
      wrap.innerHTML = `
        <div class="surface-card stack-12">
          <div class="row-gap-12">
            <img src="${SPRITES.exam_clock || SPRITES.thinking}" alt="" class="mascot-sm" />
            <div>
              <div class="overline">Timed exam simulator</div>
              <h2 class="section-title">Mock exam</h2>
              <p class="caption">No hints until the end. Missed items go straight into your Missed drill.</p>
            </div>
          </div>

          <div class="grid-3-inputs">
            <div class="field-group">
              <label for="mockSubjSelect" class="field-label">Subject</label>
              <select id="mockSubjSelect" class="bet-select">
                <option value="ALL">All ${esc(termData.name)} subjects</option>
                ${(termData.subjects || [])
                  .map(
                    (s) =>
                      `<option value="${esc(s.code)}" ${mockState.subjectCode === s.code ? 'selected' : ''}>${esc(s.code)} · ${esc(s.short)}</option>`
                  )
                  .join('')}
              </select>
            </div>

            <div class="field-group">
              <label for="mockLenSelect" class="field-label">Length</label>
              <select id="mockLenSelect" class="bet-select">
                <option value="10" ${mockState.length === 10 ? 'selected' : ''}>10 questions</option>
                <option value="20" ${mockState.length === 20 ? 'selected' : ''}>20 questions</option>
                <option value="40" ${mockState.length === 40 ? 'selected' : ''}>40 questions</option>
              </select>
            </div>

            <div class="field-group">
              <label for="mockPaceSelect" class="field-label">Time limit</label>
              <select id="mockPaceSelect" class="bet-select">
                <option value="90" selected>90s / question (standard)</option>
                <option value="60">60s / question (fast)</option>
                <option value="120">120s / question (relaxed)</option>
              </select>
            </div>
          </div>

          <button id="startMockExamBtn" class="btn-primary" type="button">
            ${iconSvg('play', 16)}<span>Start timed mock exam</span>
          </button>
        </div>

        ${
          recent.length
            ? `<div class="surface-card stack-8">
                <h3 class="section-title">Recent mock exams</h3>
                ${recent
                  .map(
                    (m) => `
                  <div class="dash-weak-row">
                    <span><strong>${esc(m.subjectTitle)}</strong> · ${m.score}/${m.total} (${Math.round((m.durationSec || 0) / 60)} min)</span>
                    <span class="chip-soft font-mono">${m.pct}%</span>
                  </div>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      `;

      wrap.querySelector('#startMockExamBtn')?.addEventListener('click', () => {
        const subj = wrap.querySelector('#mockSubjSelect').value;
        const len = parseInt(wrap.querySelector('#mockLenSelect').value, 10) || 10;
        const pace = parseInt(wrap.querySelector('#mockPaceSelect').value, 10) || 90;
        startMockExam(subj, len, pace);
      });
      return;
    }

    if (mockState.phase === 'running') {
      const q = mockState.questions[mockState.currentIdx];
      const answeredCount = mockState.answers.filter((a) => a >= 0).length;
      const m = Math.floor(mockState.remainingSec / 60);
      const s = mockState.remainingSec % 60;
      const timeStr = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

      wrap.innerHTML = `
        <div class="surface-card stack-12">
          <div class="section-row">
            <span class="overline">Question ${mockState.currentIdx + 1} of ${mockState.questions.length} · ${answeredCount} answered</span>
            <span class="streak-chip font-mono">${iconSvg('clock', 14)}<span id="mockExamClock">${timeStr}</span></span>
          </div>

          <div class="mock-q-pills">
            ${mockState.questions
              .map(
                (_, i) =>
                  `<button class="mock-q-dot ${i === mockState.currentIdx ? 'is-now' : ''} ${mockState.answers[i] >= 0 ? 'is-answered' : ''}" data-mq="${i}" type="button">${i + 1}</button>`
              )
              .join('')}
          </div>

          <h2 class="quiz-question-title">${esc(q.q)}</h2>

          <div class="stack-8">
            ${(q.opts || [])
              .map(
                (opt, i) => `
              <button class="quiz-option ${mockState.answers[mockState.currentIdx] === i ? 'is-selected' : ''}" data-mchoice="${i}" type="button">
                <span class="opt-letter">${String.fromCharCode(65 + i)}</span>
                <span class="flex-1">${esc(opt)}</span>
              </button>`
              )
              .join('')}
          </div>

          <div class="row-between" style="flex-wrap:wrap;gap:8px;">
            <div class="row-gap-8">
              <button id="mockPrevBtn" class="outline-chip-btn btn-sm" type="button" ${mockState.currentIdx <= 0 ? 'disabled' : ''}>Prev</button>
              <button id="mockNextBtn" class="btn-secondary btn-sm" type="button" ${mockState.currentIdx >= mockState.questions.length - 1 ? 'disabled' : ''}>Next</button>
            </div>
            <button id="mockSubmitBtn" class="btn-primary btn-sm" type="button">Submit exam</button>
          </div>
        </div>
      `;

      wrap.querySelectorAll('[data-mq]').forEach((b) => {
        b.addEventListener('click', () => {
          mockState.currentIdx = parseInt(b.dataset.mq, 10);
          playFx('tap');
          renderMockExam();
        });
      });
      wrap.querySelectorAll('[data-mchoice]').forEach((b) => {
        b.addEventListener('click', () => {
          mockState.answers[mockState.currentIdx] = parseInt(b.dataset.mchoice, 10);
          playFx('tap');
          renderMockExam();
        });
      });
      wrap.querySelector('#mockPrevBtn')?.addEventListener('click', () => {
        if (mockState.currentIdx > 0) {
          mockState.currentIdx--;
          renderMockExam();
        }
      });
      wrap.querySelector('#mockNextBtn')?.addEventListener('click', () => {
        if (mockState.currentIdx < mockState.questions.length - 1) {
          mockState.currentIdx++;
          renderMockExam();
        }
      });
      wrap.querySelector('#mockSubmitBtn')?.addEventListener('click', () => {
        finishMockExam();
      });
      return;
    }

    // Review phase
    const res = mockState.lastResult;
    const topics = Object.entries(res?.topicBreakdown || {});
    wrap.innerHTML = `
      <div class="surface-card stack-12">
        <div class="row-gap-12">
          <img src="${res.pct >= 75 ? SPRITES.celebrate : SPRITES.thinking}" alt="" class="mascot-md" />
          <div>
            <div class="overline">Mock exam complete · +${XP_REWARDS.mockExam} XP</div>
            <h2 class="page-title">${res.score} / ${res.total} (${res.pct}%)</h2>
            <p class="caption">Finished in ${Math.floor(res.durationSec / 60)}m ${res.durationSec % 60}s · Missed questions added to your Missed drill.</p>
          </div>
        </div>

        <div class="stack-8">
          <h3 class="section-title">Per-topic breakdown</h3>
          ${topics
            .map(([t, info]) => {
              const p = Math.round((info.correct / Math.max(1, info.total)) * 100);
              return `<div class="dash-weak-row">
                <span><strong>${esc(t)}</strong></span>
                <span class="chip-soft font-mono">${info.correct}/${info.total} (${p}%)</span>
              </div>`;
            })
            .join('')}
        </div>

        <button id="mockResetBtn" class="btn-primary" type="button">Take another mock exam</button>
      </div>

      <div class="surface-card stack-12">
        <h3 class="section-title">Full answer review</h3>
        ${mockState.questions
          .map((q, i) => {
            const picked = mockState.answers[i];
            const ok = picked === q.ans;
            return `<div class="mock-review-item ${ok ? 'is-ok' : 'is-bad'}">
              <div class="row-between">
                <strong>Q${i + 1}. ${esc(q.q)}</strong>
                <span class="chip-soft">${ok ? 'Correct' : 'Missed'}</span>
              </div>
              <div class="caption">Your answer: <strong>${picked >= 0 ? esc(q.opts[picked]) : 'Unanswered'}</strong></div>
              ${!ok ? `<div class="caption">Correct answer: <strong>${esc(q.opts[q.ans])}</strong></div>` : ''}
              ${q.exp ? `<div class="caption">${esc(q.exp)}</div>` : ''}
            </div>`;
          })
          .join('')}
      </div>
    `;

    wrap.querySelector('#mockResetBtn')?.addEventListener('click', () => {
      mockState.phase = 'setup';
      renderMockExam();
    });
  }

  return {
    buildSrsQueue,
    setSubjectFilter,
    renderSmartFlashcards,
    renderMissedDrill,
    renderMockExam,
    startMockForSubject: (code) => {
      mockState.phase = 'setup';
      mockState.subjectCode = code || 'ALL';
      renderMockExam();
    },
  };
}
