/**
 * StudyBibble OJT Command Center UI (SIT-OJT-T · 720 Hours)
 * End-to-end monitoring:
 *  1. Find Company (curated PH ChemE HTE directory + fit checklist)
 *  2. Applications Pipeline (Shortlisted -> Applied -> Interview -> MOA -> Accepted)
 *  3. Live Clock-In/Out DTR & 720-Hour Progress Monitor + Word/PDF export
 *  4. Daily Engineering Journal & Weekly Accomplishment Log + Word/PDF export
 *  5. TUP OJT Documentation Vault & Final Narrative Report Draft export
 */

import { SPRITES } from '../data/curriculum.js';
import { iconSvg } from './icons.js';
import { localDateKey } from './progressStore.js';
import {
  OJT_DOC_ITEMS,
  PH_CHEME_COMPANIES,
  APP_STATUSES,
  saveOjtState,
  computeDtrHours,
  computeOjtStats,
} from './ojtStore.js';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nowHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function createOjtHubController({
  getOjtState,
  getCurrentUser,
  playFx,
  awardXp,
  showToast,
  exportDocument, // (format: 'docx'|'pdf', markdownText, title)
  askBibble,      // (promptText)
}) {
  let activeTab = 'dtr'; // 'companies' | 'apps' | 'dtr' | 'journal' | 'docs'
  let industryFilter = 'All';
  let companySearch = '';
  let liveClockInterval = null;

  function buildDtrMarkdown(state) {
    const st = computeOjtStats(state);
    const p = state.profile || {};
    const lines = [
      `# Daily Time Record (DTR) — Supervised Industrial Training (SIT-OJT-T)`,
      '',
      `- **Student:** ${getCurrentUser()?.displayName || 'TUP BET Chemical Engineering Technology Student'}`,
      `- **Host Training Establishment (HTE):** ${p.companyName || '___________________________'}`,
      `- **Department / Unit:** ${p.department || '___________________________'}`,
      `- **Immediate Supervisor:** ${p.supervisorName || '___________________________'}`,
      `- **Total Hours Logged:** **${st.totalHours} / ${st.target} hours (${st.pct}%)**`,
      '',
      '## Time Log Summary',
      '',
      '| Date | Time In | Time Out | Break (min) | Net Hours | Remarks / Assigned Area |',
      '| --- | --- | --- | --- | --- | --- |',
      ...(state.dtrLogs || []).map(
        (r) =>
          `| ${r.date} | ${r.timeIn} | ${r.timeOut} | ${r.breakMin ?? 60} | ${Number(r.hours).toFixed(2)} h | ${String(r.remarks || 'Regular OJT duty').replace(/\|/g, '/')} |`
      ),
      '',
      `> **Cumulative Total:** ${st.totalHours} hours completed across ${st.daysLogged} logged workdays (${st.remainingHours} hours remaining).`,
      '',
      '---',
      '',
      '**Certified Correct By:** ___________________________  (Supervisor Signature over Printed Name & Date)',
    ];
    return lines.join('\n');
  }

  function buildJournalMarkdown(state) {
    const p = state.profile || {};
    const st = computeOjtStats(state);
    const lines = [
      `# OJT Daily & Weekly Accomplishment Journal (SIT-OJT-T)`,
      '',
      `- **Host Company:** ${p.companyName || '___________________________'}`,
      `- **Department:** ${p.department || '___________________________'}`,
      `- **Hours Completed:** ${st.totalHours} / ${st.target} hrs`,
      '',
      '## Daily Engineering Log Entries',
      '',
    ];
    if (!(state.journals || []).length) {
      lines.push('_No journal entries logged yet._');
    } else {
      state.journals.forEach((j) => {
        lines.push(`### ${j.date}${j.weekNo ? ` — Week ${j.weekNo}` : ''}`);
        if (j.tasks) lines.push(`- **Tasks Performed:** ${j.tasks}`);
        if (j.equipment) lines.push(`- **Equipment / Processes Observed:** ${j.equipment}`);
        if (j.safety) lines.push(`- **Safety & PPE Practiced:** ${j.safety}`);
        if (j.learnings) lines.push(`- **ChemE Key Learnings:** ${j.learnings}`);
        if (j.photoNote) lines.push(`- **Documentation / Evidence Ref:** ${j.photoNote}`);
        lines.push('');
      });
    }
    lines.push('---', '', '**Reviewed By:** ___________________________ (Plant Supervisor / OJT Coordinator)');
    return lines.join('\n');
  }

  function buildNarrativeDraftMarkdown(state) {
    const p = state.profile || {};
    const st = computeOjtStats(state);
    const completedDocs = OJT_DOC_ITEMS.filter((it) => state.docs?.[it.id]?.status === 'done');
    const lines = [
      `# Supervised Industrial Training (SIT-OJT-T) — Final Narrative Report Draft`,
      '',
      '## 1. Student & Host Training Establishment Profile',
      `- **Program:** Bachelor of Engineering Technology major in Chemical Engineering Technology (TUP)`,
      `- **Student:** ${getCurrentUser()?.displayName || '[Your Full Name]'}`,
      `- **Host Company (HTE):** ${p.companyName || '[Company Name]'}`,
      `- **Assigned Department:** ${p.department || '[Department / Plant Unit]'}`,
      `- **Immediate Supervisor:** ${p.supervisorName || '[Supervisor Name]'} (${p.supervisorEmail || 'Contact'})`,
      `- **Training Period:** ${p.startDate || '[Start Date]'} — Present (${st.totalHours} / ${st.target} hours logged, ${st.pct}%)`,
      '',
      '## 2. Executive Summary of Industrial Training',
      `During my Supervised Industrial Training at ${p.companyName || 'the host establishment'}, I completed ${st.totalHours} hours across ${st.daysLogged} duty days, applying TUP BET Chemical Engineering Technology coursework in laboratory analysis, unit operations, process safety, and industrial documentation.`,
      '',
      '## 3. Summary of Daily Accomplishments & Key Learnings',
      ...(state.journals || []).slice(0, 25).flatMap((j) => [
        `### ${j.date}${j.weekNo ? ` (Week ${j.weekNo})` : ''}`,
        `- **Activities:** ${j.tasks || '—'}`,
        j.equipment ? `- **Processes / Equipment:** ${j.equipment}` : '',
        j.learnings ? `- **Engineering Takeaway:** ${j.learnings}` : '',
        '',
      ]).filter((x) => x !== ''),
      '## 4. OJT Requirements & Documentation Checklist',
      ...OJT_DOC_ITEMS.map((it) => {
        const s = state.docs?.[it.id]?.status || 'todo';
        const mark = s === 'done' ? '[DONE]' : s === 'in_progress' ? '[IN PROGRESS]' : '[PENDING]';
        return `- ${mark} **${it.label}** (${it.phase})${state.docs?.[it.id]?.note ? ` — ${state.docs[it.id].note}` : ''}`;
      }),
      '',
      `> Completed ${completedDocs.length} of ${OJT_DOC_ITEMS.length} official TUP OJT documentation items.`,
    ];
    return lines.join('\n');
  }

  function clearLiveClock() {
    if (liveClockInterval) {
      clearInterval(liveClockInterval);
      liveClockInterval = null;
    }
  }

  function render() {
    const root = document.getElementById('ojtHubRoot');
    if (!root) return;
    clearLiveClock();

    const state = getOjtState();
    const st = computeOjtStats(state);
    const p = state.profile || {};

    const subtabs = [
      { id: 'companies', label: 'Find Company', icon: 'building' },
      { id: 'apps', label: `Applications (${st.appsActive})`, icon: 'briefcase' },
      { id: 'dtr', label: `DTR (${st.totalHours}h)`, icon: 'clock' },
      { id: 'journal', label: `Journal (${st.journalsCount})`, icon: 'book' },
      { id: 'docs', label: `Docs (${st.docsDone}/${st.docsTotal})`, icon: 'clipboardCheck' },
    ];

    root.innerHTML = `
      <!-- Hero OJT 720-Hour Command Banner -->
      <div class="surface-card ojt-hero-card">
        <div class="ojt-hero-top">
          <img src="${SPRITES.ojt_hardhat}" alt="OJT Hardhat Bibble" class="ojt-hero-sprite" />
          <div class="min-w-0 flex-1">
            <div class="overline">SIT-OJT-T · 4th Year · 6 Units</div>
            <h2 class="section-title" style="margin:2px 0 4px;">${p.companyName ? esc(p.companyName) : '720-Hour OJT Command Center'}</h2>
            <p class="caption">${p.department ? `${esc(p.department)} · ` : ''}${st.remainingHours > 0 ? `${st.remainingHours} hrs left · ~${st.weeksLeft} wks at ${st.weeklyPace}h/wk` : '720-Hour Target Completed! Ready for final clearance!'}</p>
          </div>
          <div class="ojt-pct-badge font-mono">
            <strong>${st.pct}%</strong>
            <small>${st.totalHours}/${st.target}h</small>
          </div>
        </div>
        <div class="ojt-progress-track" role="progressbar" aria-valuenow="${st.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="OJT 720-hour completion progress">
          <div class="ojt-progress-fill" style="width:${st.pct}%;"></div>
        </div>
        <div class="ojt-kpi-strip">
          <div class="ojt-kpi-pill"><span>Days logged</span><strong>${st.daysLogged}</strong></div>
          <div class="ojt-kpi-pill"><span>Journals</span><strong>${st.journalsCount}</strong></div>
          <div class="ojt-kpi-pill"><span>Applications</span><strong>${st.appsActive}</strong></div>
          <div class="ojt-kpi-pill"><span>TUP Docs</span><strong>${st.docsDone}/${st.docsTotal}</strong></div>
        </div>
      </div>

      <!-- 5-Tab OJT Workflow Switcher -->
      <div class="ojt-subtabs" role="tablist" aria-label="OJT workflow sections">
        ${subtabs
          .map(
            (t) => `
          <button type="button" class="filter-chip ojt-tab-btn ${activeTab === t.id ? 'is-active' : ''}" data-ojt-tab="${t.id}" role="tab" aria-selected="${activeTab === t.id}">
            ${iconSvg(t.icon, 14)}<span>${t.label}</span>
          </button>`
          )
          .join('')}
      </div>

      <!-- Active Tab Body -->
      <div id="ojtTabBody" class="stack-12"></div>
    `;

    root.querySelectorAll('[data-ojt-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.ojtTab;
        playFx('tap');
        render();
      });
    });

    const body = root.querySelector('#ojtTabBody');
    if (activeTab === 'companies') renderCompaniesTab(body, state);
    else if (activeTab === 'apps') renderApplicationsTab(body, state);
    else if (activeTab === 'dtr') renderDtrTab(body, state);
    else if (activeTab === 'journal') renderJournalTab(body, state);
    else renderDocsTab(body, state);
  }

  // ==================== TAB 1: FIND THE RIGHT COMPANY ====================
  function renderCompaniesTab(wrap, state) {
    const industries = ['All', ...Array.from(new Set(PH_CHEME_COMPANIES.map((c) => c.industry)))];
    const q = companySearch.trim().toLowerCase();
    const list = PH_CHEME_COMPANIES.filter((c) => {
      if (industryFilter !== 'All' && c.industry !== industryFilter) return false;
      if (q && !`${c.name} ${c.industry} ${c.location} ${c.roles} ${c.tip}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const trackedNames = new Set((state.applications || []).map((a) => a.company.toLowerCase()));

    wrap.innerHTML = `
      <div class="surface-card stack-12">
        <div class="row-between">
          <div>
            <div class="overline">Step 1 · Company Finder</div>
            <div class="card-title">Curated Philippine ChemE &amp; BET Host Companies (HTEs)</div>
          </div>
          <button id="ojtAskCoverBtn" class="btn-secondary btn-xs" type="button">${iconSvg('sparkles', 13)}<span>AI Cover Letter</span></button>
        </div>
        <div class="search-field">
          ${iconSvg('search', 16)}
          <input id="ojtCompanySearch" class="search-input" type="text" value="${esc(companySearch)}" placeholder="Search company, location, HPLC, water, refinery…" aria-label="Search OJT companies" />
        </div>
        <div class="chip-scroller">
          ${industries.map((ind) => `<button type="button" class="filter-chip ${industryFilter === ind ? 'is-active' : ''}" data-ojt-ind="${esc(ind)}">${esc(ind)}</button>`).join('')}
        </div>
        <div class="ojt-company-grid">
          ${list
            .map((c) => {
              const saved = trackedNames.has(c.name.toLowerCase());
              return `
              <div class="ojt-company-card">
                <div class="row-between">
                  <span class="chip-soft">${esc(c.industry)}</span>
                  <span class="caption">${esc(c.location)}</span>
                </div>
                <div class="card-title" style="margin-top:4px;">${esc(c.name)}</div>
                <div class="caption"><strong>Roles:</strong> ${esc(c.roles)}</div>
                <div class="ojt-tip-box">${esc(c.tip)}</div>
                <div class="row-gap-8" style="margin-top:6px;">
                  <button type="button" class="${saved ? 'btn-secondary' : 'btn-primary'} btn-xs" data-shortlist-co="${esc(c.id)}" ${saved ? 'disabled' : ''}>
                    ${saved ? `${iconSvg('check', 13)}<span>In Applications</span>` : `${iconSvg('plus', 13)}<span>Shortlist &amp; Track</span>`}
                  </button>
                  <button type="button" class="outline-chip-btn btn-xs" data-prep-co="${esc(c.name)}">
                    ${iconSvg('messageCircle', 13)}<span>Interview Prep</span>
                  </button>
                </div>
              </div>`;
            })
            .join('')}
        </div>
      </div>
    `;

    wrap.querySelector('#ojtAskCoverBtn')?.addEventListener('click', () => {
      askBibble('Draft a tailored OJT application email and cover letter for a TUP BET Chemical Engineering Technology student applying for a 720-hour Supervised Industrial Training (SIT-OJT-T) slot.');
    });
    const sInput = wrap.querySelector('#ojtCompanySearch');
    sInput?.addEventListener('input', (e) => {
      companySearch = e.target.value;
      renderCompaniesTab(wrap, state);
      const nextEl = wrap.querySelector('#ojtCompanySearch');
      if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(companySearch.length, companySearch.length); }
    });
    wrap.querySelectorAll('[data-ojt-ind]').forEach((b) => {
      b.addEventListener('click', () => {
        industryFilter = b.dataset.ojtInd;
        playFx('tap');
        renderCompaniesTab(wrap, state);
      });
    });
    wrap.querySelectorAll('[data-shortlist-co]').forEach((b) => {
      b.addEventListener('click', () => {
        const co = PH_CHEME_COMPANIES.find((x) => x.id === b.dataset.shortlistCo);
        if (!co) return;
        state.applications = [
          {
            id: `app_${Date.now()}`,
            company: co.name,
            industry: co.industry,
            location: co.location,
            role: co.roles.split(',')[0].trim(),
            status: 'Shortlisted',
            contact: '',
            notes: co.tip,
            updatedAt: Date.now(),
          },
          ...(state.applications || []),
        ].slice(0, 40);
        saveOjtState(state);
        playFx('berry', b);
        awardXp(10, `Shortlisted OJT company: ${co.name}`);
        showToast(`Added ${co.name.split('(')[0].trim()} to Applications!`);
        render();
      });
    });
    wrap.querySelectorAll('[data-prep-co]').forEach((b) => {
      b.addEventListener('click', () => {
        askBibble(`Prepare 6 technical ChemE/BET + HR interview questions with model answers for an OJT applicant at ${b.dataset.prepCo}.`);
      });
    });
  }

  // ==================== TAB 2: APPLICATION PIPELINE ====================
  function renderApplicationsTab(wrap, state) {
    const apps = state.applications || [];
    wrap.innerHTML = `
      <div class="surface-card stack-12">
        <div class="overline">Step 2 · Application Pipeline</div>
        <div class="card-title">Add Company Application</div>
        <form id="ojtAddAppForm" class="ojt-form-grid">
          <input name="company" class="bet-input" type="text" placeholder="Company name (e.g. Unilab)" required maxlength="120" />
          <input name="role" class="bet-input" type="text" placeholder="Role / Dept (e.g. QA/QC Lab Intern)" maxlength="100" />
          <input name="location" class="bet-input" type="text" placeholder="Location (e.g. Laguna / NCR)" maxlength="80" />
          <input name="contact" class="bet-input" type="text" placeholder="HR Email or Contact Person" maxlength="100" />
          <select name="status" class="bet-select">
            ${APP_STATUSES.map((s) => `<option value="${s}">${s}</option>`).join('')}
          </select>
          <button type="submit" class="btn-primary">${iconSvg('plus', 15)}<span>Add Application</span></button>
        </form>
      </div>

      <div class="stack-8">
        ${
          !apps.length
            ? `<div class="surface-card center-card">
                <img src="${SPRITES.ojt_hardhat}" alt="Bibble OJT" class="mascot-sm" />
                <div class="card-title">No OJT applications tracked yet</div>
                <div class="caption">Shortlist a company from Find Company or add one above to monitor interviews &amp; MOA status.</div>
              </div>`
            : apps
                .map(
                  (a) => `
              <div class="surface-card ojt-app-row">
                <div class="row-between" style="gap:8px; flex-wrap:wrap;">
                  <div class="min-w-0 flex-1">
                    <div class="card-title">${esc(a.company)}</div>
                    <div class="caption">${esc(a.role || 'ChemE / BET Intern')}${a.location ? ` · ${esc(a.location)}` : ''}${a.contact ? ` · ${esc(a.contact)}` : ''}</div>
                  </div>
                  <div class="row-gap-8">
                    <select class="bet-select bet-select-sm" data-app-status="${esc(a.id)}" aria-label="Application status">
                      ${APP_STATUSES.map((s) => `<option value="${s}" ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                    <button type="button" class="outline-chip-btn btn-xs" data-set-active-co="${esc(a.id)}" title="Set as active OJT company">Set Active</button>
                    <button type="button" class="row-icon-del" data-del-app="${esc(a.id)}" aria-label="Delete application">${iconSvg('trash', 15)}</button>
                  </div>
                </div>
              </div>`
                )
                .join('')
        }
      </div>
    `;

    wrap.querySelector('#ojtAddAppForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const company = String(fd.get('company') || '').trim();
      if (company.length < 2) {
        showToast('Enter a valid company name (at least 2 characters).');
        return;
      }
      if ((state.applications || []).some((a) => String(a.company || '').trim().toLowerCase() === company.toLowerCase())) {
        showToast(`${company} is already in your Application Pipeline.`);
        return;
      }
      const contact = String(fd.get('contact') || '').trim().slice(0, 100);
      if (contact.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
        showToast('Please enter a valid HR email address.');
        return;
      }
      const appObj = {
        id: `app_${Date.now()}`,
        company: company.slice(0, 120),
        role: String(fd.get('role') || 'ChemE Intern').trim().slice(0, 100) || 'ChemE Intern',
        location: String(fd.get('location') || '').trim().slice(0, 80),
        contact,
        status: String(fd.get('status') || 'Shortlisted'),
        updatedAt: Date.now(),
      };
      state.applications = [appObj, ...(state.applications || [])].slice(0, 40);
      if (appObj.status === 'Accepted' && !state.profile.companyName) {
        state.profile.companyName = appObj.company;
        state.profile.department = appObj.role;
      }
      saveOjtState(state);
      playFx('berry');
      showToast(`Saved application: ${appObj.company}`);
      render();
    });

    wrap.querySelectorAll('[data-app-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const target = (state.applications || []).find((x) => x.id === sel.dataset.appStatus);
        if (!target) return;
        target.status = sel.value;
        target.updatedAt = Date.now();
        if (sel.value === 'Accepted') {
          state.profile.companyName = target.company;
          if (!state.profile.department) state.profile.department = target.role || '';
          playFx('celebrate');
          showToast(`Congrats!! Set ${target.company} as your active OJT company!`);
        } else {
          playFx('tap');
        }
        saveOjtState(state);
        render();
      });
    });

    wrap.querySelectorAll('[data-set-active-co]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = (state.applications || []).find((x) => x.id === btn.dataset.setActiveCo);
        if (!target) return;
        state.profile.companyName = target.company;
        state.profile.department = target.role || state.profile.department;
        saveOjtState(state);
        playFx('berry', btn);
        showToast(`Active OJT HTE set to ${target.company}`);
        render();
      });
    });

    wrap.querySelectorAll('[data-del-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.armed !== '1') {
          btn.dataset.armed = '1';
          btn.classList.add('is-armed-del');
          btn.textContent = 'Confirm?';
          playFx('tap');
          setTimeout(() => {
            if (btn.isConnected && btn.dataset.armed === '1') {
              btn.dataset.armed = '0';
              btn.classList.remove('is-armed-del');
              btn.innerHTML = iconSvg('trash', 15);
            }
          }, 3500);
          return;
        }
        state.applications = (state.applications || []).filter((x) => x.id !== btn.dataset.delApp);
        saveOjtState(state);
        playFx('tap');
        showToast('Application removed.');
        render();
      });
    });
  }

  // ==================== TAB 3: LIVE DTR & 720-HR TRACKER ====================
  let pendingShortClockOut = false;

  function renderDtrTab(wrap, state) {
    const p = state.profile || {};
    const active = state.activeClockIn;
    const logs = state.dtrLogs || [];
    const today = localDateKey();

    wrap.innerHTML = `
      <!-- Live Clock-In / Clock-Out Bar -->
      <div class="surface-card ojt-clock-card">
        <div class="row-between" style="flex-wrap:wrap; gap:10px;">
          <div>
            <div class="overline">Step 3 · Live Daily Time Record (DTR)</div>
            <div class="card-title">${active ? `On Duty since ${esc(active.timeIn)} (${esc(active.date)})` : 'Ready to Clock In for Today’s Shift'}</div>
            <div id="ojtLiveElapsed" class="caption">${active ? 'Calculating shift time…' : 'Tap Clock In when you arrive at your plant/lab, or log a past shift manually below.'}</div>
          </div>
          <div class="row-gap-8">
            ${
              active
                ? `<button id="ojtClockOutBtn" class="btn-primary" type="button">${iconSvg('checkCircle', 16)}<span>Clock Out &amp; Save DTR</span></button>`
                : `<button id="ojtClockInBtn" class="btn-primary" type="button">${iconSvg('play', 16)}<span>Clock In Now</span></button>`
            }
          </div>
        </div>
        ${
          active && pendingShortClockOut
            ? `<div class="form-error-msg row-between" style="flex-wrap:wrap;gap:8px;" role="alert">
                <span>This shift is under 15 minutes. Cancel without logging, or log 0.25h minimum?</span>
                <div class="row-gap-6">
                  <button id="ojtCancelShiftBtn" class="outline-chip-btn btn-xs" type="button">Cancel shift</button>
                  <button id="ojtForceSaveShiftBtn" class="btn-primary btn-xs" type="button">Save 0.25h</button>
                </div>
              </div>`
            : ''
        }
      </div>

      <!-- Manual DTR Entry + Export Buttons -->
      <div class="surface-card stack-12">
        <div class="row-between" style="flex-wrap:wrap; gap:8px;">
          <div class="card-title">Log Shift Manually</div>
          <div class="row-gap-8">
            <button id="ojtExportDtrDocx" class="btn-secondary btn-xs" type="button">${iconSvg('book', 13)}<span>DTR → Word</span></button>
            <button id="ojtExportDtrPdf" class="btn-secondary btn-xs" type="button">${iconSvg('fileText', 13)}<span>DTR → PDF</span></button>
          </div>
        </div>
        <form id="ojtManualDtrForm" class="ojt-form-grid">
          <label class="field-label"><span>Date</span><input name="date" class="bet-input" type="date" value="${today}" max="${today}" required /></label>
          <label class="field-label"><span>Time In</span><input name="timeIn" class="bet-input" type="time" value="08:00" required /></label>
          <label class="field-label"><span>Time Out</span><input name="timeOut" class="bet-input" type="time" value="17:00" required /></label>
          <label class="field-label"><span>Break (min)</span><input name="breakMin" class="bet-input" type="number" min="0" max="240" value="60" /></label>
          <label class="field-label" style="grid-column:1/-1;"><span>Remarks / Area Assigned</span><input name="remarks" class="bet-input" type="text" placeholder="e.g. QA/QC Lab titration & moisture tests" maxlength="160" /></label>
          <button type="submit" class="btn-primary" style="grid-column:1/-1;">${iconSvg('plus', 15)}<span>Add DTR Entry</span></button>
        </form>
      </div>

      <!-- Company & Target Settings -->
      <details class="surface-card ojt-settings-details">
        <summary class="card-title" style="cursor:pointer;">OJT Placement Details &amp; Supervisor Info</summary>
        <form id="ojtProfileForm" class="ojt-form-grid" style="margin-top:10px;">
          <label class="field-label"><span>Host Company (HTE)</span><input name="companyName" class="bet-input" type="text" value="${esc(p.companyName || '')}" placeholder="e.g. Unilab / DOST-ITDI" maxlength="120" /></label>
          <label class="field-label"><span>Department / Unit</span><input name="department" class="bet-input" type="text" value="${esc(p.department || '')}" placeholder="e.g. QA/QC Analytical Lab" maxlength="100" /></label>
          <label class="field-label"><span>Supervisor Name</span><input name="supervisorName" class="bet-input" type="text" value="${esc(p.supervisorName || '')}" placeholder="Engr. / Chem. ..." maxlength="100" /></label>
          <label class="field-label"><span>Target Hours (default 720)</span><input name="targetHours" class="bet-input" type="number" min="100" max="2000" value="${p.targetHours || 720}" /></label>
          <label class="field-label"><span>Weekly Target Hours</span><input name="weeklyTargetHrs" class="bet-input" type="number" min="8" max="60" value="${p.weeklyTargetHrs || 40}" /></label>
          <label class="field-label"><span>Start Date</span><input name="startDate" class="bet-input" type="date" value="${esc(p.startDate || '')}" /></label>
          <button type="submit" class="btn-secondary" style="grid-column:1/-1;">Save Placement Details</button>
        </form>
      </details>

      <!-- DTR History Table -->
      <div class="surface-card stack-8">
        <div class="card-title">Logged DTR Entries (${logs.length})</div>
        ${
          !logs.length
            ? `<div class="caption">No shifts logged yet. Clock in or add your first workday above!</div>`
            : `<div class="ojt-table-wrap">
                <table class="ojt-table">
                  <thead><tr><th>Date</th><th>In–Out</th><th>Net Hrs</th><th>Remarks</th><th></th></tr></thead>
                  <tbody>
                    ${logs
                      .map(
                        (r) => `
                      <tr>
                        <td class="font-mono">${esc(r.date)}</td>
                        <td class="font-mono">${esc(r.timeIn)}–${esc(r.timeOut)}</td>
                        <td><strong>${Number(r.hours).toFixed(2)}h</strong></td>
                        <td>${esc(r.remarks || 'Regular duty')}</td>
                        <td><button type="button" class="row-icon-del" data-del-dtr="${esc(r.id)}" aria-label="Delete DTR entry">${iconSvg('trash', 14)}</button></td>
                      </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;

    if (active) {
      const updateElapsed = () => {
        const el = wrap.querySelector('#ojtLiveElapsed');
        if (!el) return;
        const mins = Math.max(0, Math.floor((Date.now() - (active.startedAt || Date.now())) / 60000));
        const hrs = Math.floor(mins / 60);
        const rem = mins % 60;
        el.textContent = `Active shift running: ${hrs}h ${rem}m elapsed (60m lunch break auto-deducted for shifts ≥ 5h).`;
      };
      updateElapsed();
      liveClockInterval = setInterval(updateElapsed, 30000);
    }

    const commitClockOut = () => {
      const a = state.activeClockIn;
      if (!a) return;
      const tOut = nowHHMM();
      const rawHrs = computeDtrHours(a.timeIn, tOut, 0);
      const breakMin = rawHrs >= 5 ? 60 : 0;
      const netHrs = Math.min(16, Math.max(0.25, computeDtrHours(a.timeIn, tOut, breakMin)));
      state.dtrLogs = [
        {
          id: `dtr_${Date.now()}`,
          date: a.date || localDateKey(),
          timeIn: a.timeIn,
          timeOut: tOut,
          breakMin,
          hours: netHrs,
          remarks: state.profile?.department ? `${state.profile.department} shift` : 'Regular OJT duty',
          updatedAt: Date.now(),
        },
        ...(state.dtrLogs || []),
      ].slice(0, 150);
      state.activeClockIn = null;
      pendingShortClockOut = false;
      saveOjtState(state);
      awardXp(15, 'Logged OJT shift');
      playFx('celebrate');
      showToast(`Clocked out! +${netHrs.toFixed(2)} hrs added to your 720-hr DTR.`);
      render();
    };

    wrap.querySelector('#ojtClockInBtn')?.addEventListener('click', () => {
      pendingShortClockOut = false;
      state.activeClockIn = { date: localDateKey(), timeIn: nowHHMM(), startedAt: Date.now() };
      saveOjtState(state);
      playFx('berry');
      showToast(`Clocked in at ${state.activeClockIn.timeIn}! Stay safe on duty.`);
      render();
    });

    wrap.querySelector('#ojtClockOutBtn')?.addEventListener('click', () => {
      const a = state.activeClockIn;
      if (!a) return;
      const elapsedMin = Math.floor((Date.now() - (a.startedAt || Date.now())) / 60000);
      if (elapsedMin < 15 && !pendingShortClockOut) {
        pendingShortClockOut = true;
        playFx('side_eye');
        render();
        return;
      }
      commitClockOut();
    });

    wrap.querySelector('#ojtCancelShiftBtn')?.addEventListener('click', () => {
      state.activeClockIn = null;
      pendingShortClockOut = false;
      saveOjtState(state);
      playFx('tap');
      showToast('Short shift cancelled — nothing logged.');
      render();
    });

    wrap.querySelector('#ojtForceSaveShiftBtn')?.addEventListener('click', commitClockOut);

    wrap.querySelector('#ojtManualDtrForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const date = String(fd.get('date') || localDateKey());
      const timeIn = String(fd.get('timeIn') || '08:00');
      const timeOut = String(fd.get('timeOut') || '17:00');
      const breakMin = Math.max(0, Math.min(240, Number(fd.get('breakMin')) || 0));
      if (date > localDateKey()) {
        showToast('Cannot log DTR hours for a future date.');
        return;
      }
      const hours = computeDtrHours(timeIn, timeOut, breakMin);
      if (!(hours > 0)) {
        showToast('Check Time In/Out & break — net hours must be > 0.');
        return;
      }
      if (hours > 16) {
        showToast('Single shift exceeds 16 net hours — double-check AM/PM or break minutes.');
        return;
      }
      if ((state.dtrLogs || []).some((x) => x.date === date && x.timeIn === timeIn && x.timeOut === timeOut)) {
        showToast(`Duplicate shift already logged for ${date} (${timeIn}–${timeOut}).`);
        return;
      }
      state.dtrLogs = [
        {
          id: `dtr_${Date.now()}`,
          date,
          timeIn,
          timeOut,
          breakMin,
          hours,
          remarks: String(fd.get('remarks') || '').trim().slice(0, 160) || 'Regular OJT duty',
          updatedAt: Date.now(),
        },
        ...(state.dtrLogs || []),
      ]
        .sort((x, y) => String(y.date).localeCompare(String(x.date)))
        .slice(0, 150);
      saveOjtState(state);
      awardXp(12, 'Logged OJT DTR entry');
      playFx('berry');
      showToast(`Logged ${hours.toFixed(2)} hrs for ${date}!`);
      render();
    });

    wrap.querySelector('#ojtProfileForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const rawTarget = Number(fd.get('targetHours'));
      const rawWeekly = Number(fd.get('weeklyTargetHrs'));
      if (!Number.isFinite(rawTarget) || rawTarget < 100 || rawTarget > 2000) {
        showToast('Target OJT hours must be between 100 and 2,000 hours.');
        return;
      }
      if (!Number.isFinite(rawWeekly) || rawWeekly < 8 || rawWeekly > 60) {
        showToast('Weekly target hours must be between 8 and 60 hours/week.');
        return;
      }
      state.profile.companyName = String(fd.get('companyName') || '').trim().slice(0, 120);
      state.profile.department = String(fd.get('department') || '').trim().slice(0, 100);
      state.profile.supervisorName = String(fd.get('supervisorName') || '').trim().slice(0, 100);
      state.profile.targetHours = Math.round(rawTarget);
      state.profile.weeklyTargetHrs = Math.round(rawWeekly);
      state.profile.startDate = String(fd.get('startDate') || '').slice(0, 16);
      saveOjtState(state);
      playFx('tap');
      showToast('OJT placement details saved!');
      render();
    });

    wrap.querySelectorAll('[data-del-dtr]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.armed !== '1') {
          b.dataset.armed = '1';
          b.classList.add('is-armed-del');
          b.textContent = 'Confirm?';
          playFx('tap');
          setTimeout(() => {
            if (b.isConnected && b.dataset.armed === '1') {
              b.dataset.armed = '0';
              b.classList.remove('is-armed-del');
              b.innerHTML = iconSvg('trash', 14);
            }
          }, 3500);
          return;
        }
        state.dtrLogs = (state.dtrLogs || []).filter((x) => x.id !== b.dataset.delDtr);
        saveOjtState(state);
        playFx('tap');
        showToast('DTR entry deleted.');
        render();
      });
    });

    wrap.querySelector('#ojtExportDtrDocx')?.addEventListener('click', () => {
      exportDocument('docx', buildDtrMarkdown(state), 'StudyBibble_OJT_DTR');
    });
    wrap.querySelector('#ojtExportDtrPdf')?.addEventListener('click', () => {
      exportDocument('pdf', buildDtrMarkdown(state), 'StudyBibble_OJT_DTR');
    });
  }

  // ==================== TAB 4: DAILY ENGINEERING JOURNAL ====================
  function renderJournalTab(wrap, state) {
    const journals = state.journals || [];
    const nextWeek = Math.max(1, Math.ceil(((state.dtrLogs || []).length + 1) / 5));
    const today = localDateKey();

    wrap.innerHTML = `
      <div class="surface-card stack-12">
        <div class="row-between" style="flex-wrap:wrap; gap:8px;">
          <div>
            <div class="overline">Step 4 · Daily &amp; Weekly Journal</div>
            <div class="card-title">Log Today’s Plant / Lab Accomplishment</div>
          </div>
          <div class="row-gap-8">
            <button id="ojtExportJournalDocx" class="btn-secondary btn-xs" type="button">${iconSvg('book', 13)}<span>Journal → Word</span></button>
            <button id="ojtExportJournalPdf" class="btn-secondary btn-xs" type="button">${iconSvg('fileText', 13)}<span>Journal → PDF</span></button>
          </div>
        </div>
        <form id="ojtJournalForm" class="stack-8">
          <div class="ojt-form-grid">
            <label class="field-label"><span>Date</span><input name="date" class="bet-input" type="date" value="${today}" max="${today}" required /></label>
            <label class="field-label"><span>OJT Week #</span><input name="weekNo" class="bet-input" type="number" min="1" max="40" value="${nextWeek}" /></label>
          </div>
          <label class="field-label"><span>Tasks Performed Today (min 8 chars)</span><textarea name="tasks" class="bet-textarea" rows="2" placeholder="e.g. Prepared 0.1 M NaOH standard, ran 6 wastewater BOD5 samples, assisted operator on boiler blowdown…" required minlength="8" maxlength="600"></textarea></label>
          <div class="ojt-form-grid">
            <label class="field-label"><span>Equipment / Processes Observed</span><input name="equipment" class="bet-input" type="text" placeholder="e.g. UV-Vis, pH meter, 2-TPH fire-tube boiler" maxlength="200" /></label>
            <label class="field-label"><span>Safety &amp; PPE Practiced</span><input name="safety" class="bet-input" type="text" placeholder="e.g. Lab coat, nitrile gloves, fume hood, SDS check" maxlength="200" /></label>
          </div>
          <label class="field-label"><span>Key ChemE Takeaway / Reflection</span><input name="learnings" class="bet-input" type="text" placeholder="What classroom concept clicked in the real plant today?" maxlength="300" /></label>
          <label class="field-label"><span>Photo / Evidence Note (NDA-safe reference)</span><input name="photoNote" class="bet-input" type="text" placeholder="e.g. Photo #12 — QA glassware bench (supervisor approved)" maxlength="160" /></label>
          <button type="submit" class="btn-primary">${iconSvg('plus', 15)}<span>Save Daily Journal</span></button>
        </form>
      </div>

      <div class="stack-8">
        ${
          !journals.length
            ? `<div class="surface-card center-card"><div class="caption">No journal entries yet — write 2–3 sentences at the end of each shift so your Final Narrative Report writes itself!</div></div>`
            : journals
                .map(
                  (j) => `
              <div class="surface-card stack-6">
                <div class="row-between">
                  <div class="row-gap-8">
                    <span class="chip-soft font-mono">${esc(j.date)}</span>
                    ${j.weekNo ? `<span class="overline">Week ${esc(j.weekNo)}</span>` : ''}
                  </div>
                  <button type="button" class="row-icon-del" data-del-journal="${esc(j.id)}" aria-label="Delete journal">${iconSvg('trash', 14)}</button>
                </div>
                <p style="margin:2px 0; font-size:14px; font-weight:700;">${esc(j.tasks)}</p>
                ${j.equipment ? `<div class="caption"><strong>Equipment:</strong> ${esc(j.equipment)}</div>` : ''}
                ${j.safety ? `<div class="caption"><strong>Safety/PPE:</strong> ${esc(j.safety)}</div>` : ''}
                ${j.learnings ? `<div class="ojt-tip-box"><strong>ChemE Takeaway:</strong> ${esc(j.learnings)}</div>` : ''}
                ${j.photoNote ? `<div class="caption"><strong>Evidence:</strong> ${esc(j.photoNote)}</div>` : ''}
              </div>`
                )
                .join('')
        }
      </div>
    `;

    wrap.querySelector('#ojtJournalForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const date = String(fd.get('date') || localDateKey());
      const tasks = String(fd.get('tasks') || '').trim();
      if (date > localDateKey()) {
        showToast('Cannot log a journal entry for a future date.');
        return;
      }
      if (tasks.length < 8) {
        showToast('Write at least 8 characters describing your tasks performed today.');
        return;
      }
      const weekNo = Math.max(1, Math.min(40, Math.round(Number(fd.get('weekNo')) || 1)));
      state.journals = [
        {
          id: `jrn_${Date.now()}`,
          date,
          weekNo,
          tasks: tasks.slice(0, 600),
          equipment: String(fd.get('equipment') || '').trim().slice(0, 200),
          safety: String(fd.get('safety') || '').trim().slice(0, 200),
          learnings: String(fd.get('learnings') || '').trim().slice(0, 300),
          photoNote: String(fd.get('photoNote') || '').trim().slice(0, 160),
          updatedAt: Date.now(),
        },
        ...(state.journals || []),
      ]
        .sort((x, y) => String(y.date).localeCompare(String(x.date)))
        .slice(0, 150);
      saveOjtState(state);
      awardXp(15, 'Saved OJT Daily Journal');
      playFx('berry');
      showToast('Daily OJT Journal saved!');
      render();
    });

    wrap.querySelectorAll('[data-del-journal]').forEach((b) => {
      b.addEventListener('click', () => {
        if (b.dataset.armed !== '1') {
          b.dataset.armed = '1';
          b.classList.add('is-armed-del');
          b.textContent = 'Confirm?';
          playFx('tap');
          setTimeout(() => {
            if (b.isConnected && b.dataset.armed === '1') {
              b.dataset.armed = '0';
              b.classList.remove('is-armed-del');
              b.innerHTML = iconSvg('trash', 14);
            }
          }, 3500);
          return;
        }
        state.journals = (state.journals || []).filter((x) => x.id !== b.dataset.delJournal);
        saveOjtState(state);
        playFx('tap');
        showToast('Journal entry deleted.');
        render();
      });
    });

    wrap.querySelector('#ojtExportJournalDocx')?.addEventListener('click', () => {
      exportDocument('docx', buildJournalMarkdown(state), 'StudyBibble_OJT_Journal');
    });
    wrap.querySelector('#ojtExportJournalPdf')?.addEventListener('click', () => {
      exportDocument('pdf', buildJournalMarkdown(state), 'StudyBibble_OJT_Journal');
    });
  }

  // ==================== TAB 5: DOCUMENTATION VAULT & NARRATIVE REPORT ====================
  function renderDocsTab(wrap, state) {
    const phases = ['Pre-Deployment', 'During OJT', 'Post-Deployment'];

    wrap.innerHTML = `
      <div class="surface-card stack-12">
        <div class="row-between" style="flex-wrap:wrap; gap:8px;">
          <div>
            <div class="overline">Step 5 · Documentation &amp; Final Report</div>
            <div class="card-title">Export Complete OJT Narrative Report Draft</div>
            <div class="caption">Bundles your HTE profile, 720-hr progress, daily journals, and checklist into an editable Word or PDF report!</div>
          </div>
          <div class="row-gap-8">
            <button id="ojtExportReportDocx" class="btn-primary btn-xs" type="button">${iconSvg('book', 13)}<span>Narrative → Word (.docx)</span></button>
            <button id="ojtExportReportPdf" class="btn-secondary btn-xs" type="button">${iconSvg('fileText', 13)}<span>Narrative → PDF</span></button>
          </div>
        </div>
      </div>

      ${phases
        .map((phase) => {
          const items = OJT_DOC_ITEMS.filter((it) => it.phase === phase);
          return `
          <div class="surface-card stack-8">
            <div class="overline">${phase} Requirements</div>
            ${items
              .map((it) => {
                const cur = state.docs?.[it.id] || { status: 'todo', note: '' };
                return `
                <div class="ojt-doc-row ${cur.status === 'done' ? 'is-done' : ''}">
                  <div class="min-w-0 flex-1">
                    <div class="card-title" style="font-size:14.5px;">${esc(it.label)}</div>
                    <div class="caption">${esc(it.tip)}</div>
                  </div>
                  <select class="bet-select bet-select-sm" data-doc-status="${esc(it.id)}" aria-label="Status for ${esc(it.label)}">
                    <option value="todo" ${cur.status === 'todo' ? 'selected' : ''}>To Do</option>
                    <option value="in_progress" ${cur.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                    <option value="done" ${cur.status === 'done' ? 'selected' : ''}>Done ✓</option>
                  </select>
                </div>`;
              })
              .join('')}
          </div>`;
        })
        .join('')}
    `;

    wrap.querySelectorAll('[data-doc-status]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const id = sel.dataset.docStatus;
        if (!state.docs[id]) state.docs[id] = { status: 'todo', note: '' };
        state.docs[id].status = sel.value;
        saveOjtState(state);
        if (sel.value === 'done') {
          awardXp(10, `Completed OJT doc: ${id}`);
          playFx('berry');
        } else {
          playFx('tap');
        }
        render();
      });
    });

    wrap.querySelector('#ojtExportReportDocx')?.addEventListener('click', () => {
      exportDocument('docx', buildNarrativeDraftMarkdown(state), 'StudyBibble_OJT_Narrative_Report');
    });
    wrap.querySelector('#ojtExportReportPdf')?.addEventListener('click', () => {
      exportDocument('pdf', buildNarrativeDraftMarkdown(state), 'StudyBibble_OJT_Narrative_Report');
    });
  }

  return {
    render,
    setTab: (tab) => {
      if (['companies', 'apps', 'dtr', 'journal', 'docs'].includes(tab)) {
        activeTab = tab;
        render();
      }
    },
    cleanup: clearLiveClock,
  };
}
