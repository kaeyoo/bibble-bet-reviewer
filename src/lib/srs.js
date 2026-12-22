/**
 * Part E: Unified SM-2 Spaced Repetition Smart Flashcards Engine.
 * Strictly uses local calendar dates (YYYY-MM-DD) — never toISOString().
 */

import { localDateKey } from './progressStore.js';
import { SUBJECT_PACKS } from '../data/subjectHandouts.js';

export function defaultCardState() {
  return {
    ease: 2.5,
    interval: 0,
    due: localDateKey(0),
    reps: 0,
    lapses: 0,
  };
}

export function getCardSrs(srsMap, cardId) {
  const cur = srsMap?.[cardId];
  if (!cur || typeof cur !== 'object') return defaultCardState();
  return {
    ease: typeof cur.ease === 'number' ? Math.max(1.3, cur.ease) : 2.5,
    interval: typeof cur.interval === 'number' ? Math.max(0, cur.interval) : 0,
    due: typeof cur.due === 'string' ? cur.due : localDateKey(0),
    reps: typeof cur.reps === 'number' ? Math.max(0, cur.reps) : 0,
    lapses: typeof cur.lapses === 'number' ? Math.max(0, cur.lapses) : 0,
  };
}

export function isCardDue(srsMap, cardId, today = localDateKey(0)) {
  const st = getCardSrs(srsMap, cardId);
  return st.due <= today;
}

export function computeNextInterval(st, rating) {
  const ease = Math.max(1.3, st.ease || 2.5);
  const curInt = st.interval || 0;
  const reps = st.reps || 0;

  if (rating === 'again') {
    return {
      ease: Math.max(1.3, Number((ease - 0.2).toFixed(2))),
      interval: 0,
      due: localDateKey(0),
      reps: 0,
      lapses: (st.lapses || 0) + 1,
      requeue: true,
    };
  }
  if (rating === 'hard') {
    const nextInt = curInt <= 0 ? 1 : Math.max(1, Math.round(curInt * 1.2));
    return {
      ease: Math.max(1.3, Number((ease - 0.15).toFixed(2))),
      interval: nextInt,
      due: localDateKey(nextInt),
      reps: reps + 1,
      lapses: st.lapses || 0,
      requeue: false,
    };
  }
  if (rating === 'easy') {
    const nextInt = reps === 0 ? 4 : Math.max(2, Math.round((curInt || 2) * ease * 1.3));
    return {
      ease: Number((ease + 0.15).toFixed(2)),
      interval: nextInt,
      due: localDateKey(nextInt),
      reps: reps + 1,
      lapses: st.lapses || 0,
      requeue: false,
    };
  }
  // 'good' (SM-2: first review 1 day, second 3 days, then interval * ease)
  let nextInt = 1;
  if (reps === 0) nextInt = 1;
  else if (reps === 1) nextInt = 3;
  else nextInt = Math.max(4, Math.round(curInt * ease));
  return {
    ease: Number(ease.toFixed(2)),
    interval: nextInt,
    due: localDateKey(nextInt),
    reps: reps + 1,
    lapses: st.lapses || 0,
    requeue: false,
  };
}

export function formatIntervalLabel(days) {
  if (!days || days <= 0) return 'Under 1 min';
  if (days === 1) return '1 day';
  if (days < 30) return `${days} days`;
  const months = (days / 30).toFixed(1).replace(/\.0$/, '');
  return `${months} mo`;
}

export function previewRatingLabels(st) {
  return {
    again: 'Under 1 min',
    hard: formatIntervalLabel(computeNextInterval(st, 'hard').interval),
    good: formatIntervalLabel(computeNextInterval(st, 'good').interval),
    easy: formatIntervalLabel(computeNextInterval(st, 'easy').interval),
  };
}

export function rateSrsCard(progress, cardId, rating) {
  if (!progress.srs || typeof progress.srs !== 'object') progress.srs = {};
  const prev = getCardSrs(progress.srs, cardId);
  const next = computeNextInterval(prev, rating);
  progress.srs[cardId] = {
    ease: next.ease,
    interval: next.interval,
    due: next.due,
    reps: next.reps,
    lapses: next.lapses,
  };
  // Keep masteredCards synced: mastered when interval >= 21 days
  if (!Array.isArray(progress.masteredCards)) progress.masteredCards = [];
  if (next.interval >= 21 && !progress.masteredCards.includes(cardId)) {
    progress.masteredCards.push(cardId);
  } else if (rating === 'again' && progress.masteredCards.includes(cardId)) {
    progress.masteredCards = progress.masteredCards.filter((id) => id !== cardId);
  }
  return next;
}

export function collectUnifiedFlashcards({
  curriculum,
  termKey = null,
  reviewers = [],
  aiFlashcards = [],
  subjectFilter = 'ALL',
}) {
  const out = [];
  const termsToScan = termKey && curriculum[termKey] ? [termKey] : Object.keys(curriculum);

  for (const tk of termsToScan) {
    const termData = curriculum[tk];
    if (!termData?.subjects) continue;
    for (const s of termData.subjects) {
      if (subjectFilter !== 'ALL' && s.code !== subjectFilter) continue;
      const mergedCards = [...(s.cards || []), ...(SUBJECT_PACKS?.[s.code]?.extraCards || [])];
      mergedCards.forEach((c, idx) => {
        out.push({
          id: `${s.code}#${idx}`,
          q: c.q,
          a: c.a,
          subjectCode: s.code,
          subjectShort: s.short || s.title,
          termKey: tk,
          sourceType: 'subject',
          sourceLabel: `${s.short || s.code} · Built-in`,
        });
      });
    }
  }

  // Uploaded reviewer flashcards
  (reviewers || []).forEach((rev) => {
    const subjCode = rev.subjectCode || 'CUSTOM';
    if (subjectFilter !== 'ALL' && subjCode !== subjectFilter) return;
    if (termKey && rev.term && rev.term !== 'custom' && rev.term !== termKey) return;
    (rev.flashcards || []).forEach((c, idx) => {
      out.push({
        id: `rev:${rev.id || rev.title}#${idx}`,
        q: c.q || c.front || '',
        a: c.a || c.back || '',
        subjectCode: subjCode,
        subjectShort: rev.title || subjCode,
        termKey: rev.term || 'custom',
        sourceType: 'reviewer',
        sourceLabel: `My notes · ${rev.title || subjCode}`,
      });
    });
  });

  // Saved from Bibble chat
  (aiFlashcards || []).forEach((c) => {
    const subjCode = c.subj || 'Bibble Chat';
    if (subjectFilter !== 'ALL' && subjCode !== subjectFilter) return;
    out.push({
      id: `ai:${c.id}`,
      q: c.q,
      a: c.a,
      subjectCode: subjCode,
      subjectShort: subjCode,
      termKey: 'chat',
      sourceType: 'chat',
      sourceLabel: `Saved from Bibble chat · ${subjCode}`,
    });
  });

  return out.filter((c) => c.q && c.a);
}

export function countDueCards(progress, cards) {
  const today = localDateKey(0);
  return cards.filter((c) => isCardDue(progress.srs, c.id, today)).length;
}
