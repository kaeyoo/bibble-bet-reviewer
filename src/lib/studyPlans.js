/**
 * Part G: Exam Study Plan Generator & Reminders (7 / 3 / 1 day banners + Notification API).
 * Strictly uses local dates via progressStore helpers.
 */

import { localDateKey, daysUntilLocal, parseLocalDate } from './progressStore.js';

export function buildStudyPlanForExam(exam, curriculum) {
  if (!exam || !exam.date) return [];
  const daysLeft = daysUntilLocal(exam.date);
  if (daysLeft == null || daysLeft < 0) return [];

  // Locate matching subject topics
  let topics = [];
  for (const tk of Object.keys(curriculum || {})) {
    const subj = (curriculum[tk]?.subjects || []).find(
      (s) => s.code === exam.subj || s.short === exam.subj
    );
    if (subj) {
      topics = (subj.notes || []).map((n) => n.split(':')[0].trim());
      break;
    }
  }
  if (!topics.length) {
    topics = ['Core concepts & definitions', 'Worked problems & equations', 'Formula sheet review'];
  }

  const plan = [];
  const totalDays = Math.min(21, Math.max(1, daysLeft + 1));

  for (let offset = 0; offset < totalDays; offset++) {
    const date = localDateKey(offset);
    const remainingAfter = daysLeft - offset;

    if (remainingAfter === 0) {
      plan.push({
        date,
        type: 'exam',
        label: `Exam day: quick formula warm-up for ${exam.title}`,
        action: 'lab-formulas',
      });
    } else if (remainingAfter === 1) {
      plan.push({
        date,
        type: 'light',
        label: `Light review: flashcards & weak topics for ${exam.subj || exam.title}`,
        action: 'flashcards',
      });
    } else if (remainingAfter === 2) {
      plan.push({
        date,
        type: 'mock',
        label: `Timed mock exam (20 q) for ${exam.subj || exam.title}`,
        action: 'mock',
      });
    } else {
      const topic = topics[offset % topics.length];
      plan.push({
        date,
        type: 'study',
        label: `Review "${topic}" + due flashcards`,
        action: 'flashcards',
      });
    }
  }
  return plan;
}

export function syncAllStudyPlans(progress, curriculum) {
  if (!progress.studyPlans || typeof progress.studyPlans !== 'object') {
    progress.studyPlans = {};
  }
  const activeIds = new Set();
  (progress.exams || []).forEach((ex) => {
    if (!ex || !ex.id || !ex.date) return;
    activeIds.add(ex.id);
    const prevMap = new Map((progress.studyPlans[ex.id] || []).map((p) => [p.date, p.done]));
    progress.studyPlans[ex.id] = buildStudyPlanForExam(ex, curriculum).map((step) => ({
      ...step,
      done: Boolean(prevMap.get(step.date)),
    }));
  });
  Object.keys(progress.studyPlans).forEach((id) => {
    if (!activeIds.has(id)) delete progress.studyPlans[id];
  });
  return progress.studyPlans;
}

export function getTodayExamPlanItems(progress) {
  const today = localDateKey(0);
  const items = [];
  (progress.exams || []).forEach((ex) => {
    const days = daysUntilLocal(ex.date);
    if (days == null || days < 0) return;
    const plan = progress.studyPlans?.[ex.id] || [];
    const todayStep = plan.find((p) => p.date === today) || plan[0];
    if (todayStep) {
      items.push({ exam: ex, daysLeft: days, step: todayStep });
    }
  });
  return items.sort((a, b) => a.daysLeft - b.daysLeft);
}

export function getExamReminderBanners(progress) {
  const banners = [];
  (progress.exams || []).forEach((ex) => {
    const days = daysUntilLocal(ex.date);
    if (days == null || days < 0) return;
    if (days === 0 || days === 1 || days === 3 || days === 7) {
      const urgency =
        days === 0 ? 'Today!' : days === 1 ? 'Tomorrow (1 day left)' : `${days} days left`;
      banners.push({
        exam: ex,
        daysLeft: days,
        urgency,
        message: `${ex.title} (${ex.subj || 'General'}) — ${urgency}.`,
      });
    }
  });
  return banners.sort((a, b) => a.daysLeft - b.daysLeft);
}

export async function enableBrowserReminderForExam(exam) {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, reason: 'Browser notifications are not supported on this device.' };
  }
  let perm = Notification.permission;
  if (perm === 'default') {
    perm = await Notification.requestPermission();
  }
  if (perm !== 'granted') {
    return { ok: false, reason: 'Notification permission was declined.' };
  }
  const days = daysUntilLocal(exam.date);
  const when = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
  try {
    new Notification(`StudyBibble Reminder: ${exam.title}`, {
      body: `${exam.subj || 'Study'} is ${when} (${exam.date}). Check Today's plan on StudyBibble!`,
      icon: '/icons/icon-192.png',
    });
  } catch {
    // Fallback silently if Notification constructor is restricted in service-worker-only mobile browsers
  }
  return { ok: true, reason: `Reminders enabled for ${exam.title}!` };
}
