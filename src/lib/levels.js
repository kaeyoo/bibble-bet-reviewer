/**
 * Part F: StudyBibble XP, Bibble Levels, Accessories, and Level-Up Celebration.
 * Level formula: total XP needed to reach level n = 50 * n * (n - 1).
 */

import { SPRITES } from '../data/curriculum.js';
import { iconSvg } from './icons.js';

export const XP_REWARDS = {
  flashcard: 2,
  quizCorrect: 5,
  dailyQuest: 30,
  calcRun: 3,
  focusMin: 1,
  streakDay: 10,
  mockExam: 40,
  labBase: 50,
};

export const ACCESSORY_MILESTONES = [
  { level: 5, id: 'flower_clip', name: 'Tiny flower clip', desc: 'A blush Fairytopia blossom clipped beside Bibble’s hair tuft.' },
  { level: 10, id: 'goggles_band', name: 'Lab goggles headband', desc: 'Crisp violet safety goggles perched on Bibble’s head.' },
  { level: 20, id: 'flower_crown', name: 'Small flower crown', desc: 'A braided pastel meadow crown for dedicated ChemE scholars.' },
  { level: 30, id: 'golden_aura', name: 'Golden sparkle aura', desc: 'Shimmering golden stardust floating around Bibble.' },
];

export function xpForLevel(n) {
  if (n <= 1) return 0;
  return 50 * n * (n - 1);
}

export function getLevelTitle(level = 1) {
  if (level >= 30) return 'Grand Fairy Engineer';
  if (level >= 20) return 'Alchemy Specialist';
  if (level >= 10) return 'Process Scholar';
  if (level >= 5) return 'Fairy Chemist';
  return 'Lab Apprentice';
}

export function computeLevelInfo(xp = 0) {
  const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
  let level = 1;
  while (xpForLevel(level + 1) <= safeXp) level++;
  const floorXp = xpForLevel(level);
  const nextXp = xpForLevel(level + 1);
  const intoLevel = safeXp - floorXp;
  const span = Math.max(1, nextXp - floorXp);
  const pct = Math.min(100, Math.round((intoLevel / span) * 100));
  const unlocked = ACCESSORY_MILESTONES.filter((a) => level >= a.level);
  const nextAccessory = ACCESSORY_MILESTONES.find((a) => level < a.level) || null;
  const latestAccessory = unlocked.length ? unlocked[unlocked.length - 1] : null;
  return {
    level,
    title: getLevelTitle(level),
    xp: safeXp,
    floorXp,
    nextXp,
    intoLevel,
    span,
    pct,
    unlocked,
    latestAccessory,
    nextAccessory,
  };
}

export function renderAccessoryOverlaySvg(level = 1) {
  if (level >= 30) {
    return `<svg class="bibble-acc-svg acc-aura" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="none" stroke="#F7D060" stroke-width="2" stroke-dasharray="4 4" opacity="0.85"/>
      <path d="M12 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#F7D060"/>
      <path d="M52 12l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#DF88E1"/>
      <path d="M50 48l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#F7D060"/>
    </svg>`;
  }
  if (level >= 20) {
    return `<svg class="bibble-acc-svg acc-crown" viewBox="0 0 64 26" aria-hidden="true">
      <path d="M10 18Q32 8 54 18" fill="none" stroke="#A9D3B5" stroke-width="3" stroke-linecap="round"/>
      <circle cx="18" cy="14" r="4" fill="#F6B8D0"/><circle cx="18" cy="14" r="1.5" fill="#F7D060"/>
      <circle cx="32" cy="11" r="4.5" fill="#DF88E1"/><circle cx="32" cy="11" r="1.8" fill="#F7D060"/>
      <circle cx="46" cy="14" r="4" fill="#8FC9D4"/><circle cx="46" cy="14" r="1.5" fill="#F7D060"/>
    </svg>`;
  }
  if (level >= 10) {
    return `<svg class="bibble-acc-svg acc-goggles" viewBox="0 0 64 24" aria-hidden="true">
      <rect x="10" y="6" width="18" height="12" rx="6" fill="#E3F3F6" stroke="#7A3FA8" stroke-width="2.5"/>
      <rect x="36" y="6" width="18" height="12" rx="6" fill="#E3F3F6" stroke="#7A3FA8" stroke-width="2.5"/>
      <path d="M28 12h8" stroke="#7A3FA8" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`;
  }
  if (level >= 5) {
    return `<svg class="bibble-acc-svg acc-clip" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="7" r="4" fill="#F6B8D0"/>
      <circle cx="20" cy="12" r="4" fill="#DF88E1"/>
      <circle cx="18" cy="19" r="4" fill="#F6B8D0"/>
      <circle cx="10" cy="19" r="4" fill="#DF88E1"/>
      <circle cx="8" cy="12" r="4" fill="#F6B8D0"/>
      <circle cx="14" cy="14" r="3" fill="#F7D060"/>
    </svg>`;
  }
  return '';
}

export function showLevelUpPopup(newLevel, newAccessory, { playFx } = {}) {
  let modal = document.getElementById('levelUpModal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'levelUpModal';
    modal.className = 'modal-backdrop hidden';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'levelUpTitle');
    document.body.appendChild(modal);
  }

  const confettiPieces = [
    [12, 12, '#F7D060', 18],
    [84, 16, '#DF88E1', -24],
    [24, 6, '#8FC9D4', 40],
    [70, 8, '#F6B8D0', -15],
    [90, 38, '#F7D060', 55],
    [8, 42, '#A9D3B5', -35],
    [48, 4, '#DF88E1', 12],
    [60, 20, '#8FC9D4', -48],
  ]
    .map(
      ([l, t, c, rot]) =>
        `<span class="lvl-confetti" style="left:${l}%;top:${t}%;background:${c};--rot:${rot}deg;" aria-hidden="true"></span>`
    )
    .join('');

  modal.innerHTML = `
    <div class="modal-card levelup-card">
      ${confettiPieces}
      <div class="levelup-sprite-wrap">
        <img src="${SPRITES.trophy || SPRITES.celebrate}" alt="" class="levelup-sprite" />
        ${renderAccessoryOverlaySvg(newLevel)}
      </div>
      <div class="overline">Level up!</div>
      <h2 id="levelUpTitle" class="levelup-title">Bibble reached Level ${newLevel}!</h2>
      <p class="caption">${
        newAccessory
          ? `You unlocked a new accessory: <strong>${newAccessory.name}</strong>! ${newAccessory.desc}`
          : 'Keep studying to unlock new Fairytopia accessories and badges.'
      }</p>
      <button id="levelUpCloseBtn" class="btn-yellow" type="button">
        <span>Yay! Keep studying</span>
        ${iconSvg('arrowRight', 16)}
      </button>
    </div>
  `;

  modal.classList.remove('hidden');
  if (playFx) playFx('berry');

  const close = () => {
    modal.classList.add('hidden');
    modal.removeEventListener('click', onBackdrop);
    document.removeEventListener('keydown', onEsc);
  };
  const onBackdrop = (e) => {
    if (e.target === modal) close();
  };
  const onEsc = (e) => {
    if (e.key === 'Escape') close();
  };
  modal.querySelector('#levelUpCloseBtn')?.addEventListener('click', close);
  modal.addEventListener('click', onBackdrop);
  document.addEventListener('keydown', onEsc);
}
