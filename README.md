# StudyBibble

A playful, tactile **2005 *Barbie: Fairytopia* Bibble-themed** Chemical Engineering Technology (TUP BET) AI study hub, downloadable reviewer, interactive periodic table, and engineering calculator web & mobile app.

- **Live App (Custom Domain):** https://bibble-cheme-hub.cloud.run
- **Cloud Run URL:** https://bibble-bet-reviewer-32147238394.asia-south1.run.app
- **Installable PWA:** Works offline on **iPhone (Safari → Add to Home Screen)**, **Android (Chrome → Install App)**, and **Desktop**.

---

## Features & Modules

| Module | What It Does |
| --- | --- |
| **Home, Daily Quest & Exam Countdown** | Clean native mobile-first landing screen (`Hi, lab fairy!`) featuring the **Talk to Bibble** berry hero card, a guided 4-step **Daily Quest**, a 2×3 **Study Modules** launcher, **Upcoming Exams & Labs Countdown**, a personalized **Study Feed**, and a **Starlight Night Mode** toggle. |
| **19 TUP BET Subjects (3 Terms)** | Covers **First Term** (`CHET-T / CHETL-T`, `FEM-T`, `OTB-T`, `PATHFIT1-T`, `GEC1-T`, `NSTP1-T`), **Second Term** (`ACHE1A-T`, `MATH1-T`, `PHYSTECH-T`, `PATHFIT2-T`, `GEC5-T`, `NSTP2-T`), and **Third Term** (`ACHE2A-T`, `MATH2-T`, `OCHE131-LEC-T`, `FMSE-T`, `CAD1L-T`, `GEC6-T`, `PATHFIT3-T`). Includes worked step-by-step problems, downloadable `.md` review sheets, swipeable flip flashcards, and grouped lecture + lab links. |
| **89 Verified Interactive Resources** | Searchable, filterable library across all 3 terms with `~X min` duration pills, Save / Mark Done tracking, broken-link reporting, and an in-app **Simulation Viewer** (`#sim`) for PhET, MolView, and Desmos (links audited with `scripts/check-links.mjs`). |
| **Upload & Study Studio** | Upload `.pdf`, `.docx`, `.txt`, `.md`, `.csv`, or `.json` lecture notes (or paste text) to automatically extract key concepts, formulas, flashcards, downloadable `.md` reviewers, and custom quizzes synced to your account. |
| **12 ChemE Calculators, Periodic Table & Formulas** | **Equation Balancer & `%` Yield** (exact rational Gaussian elimination), Molar Mass & `%` Composition, Weak Acid Quadratic pH & Buffer, Dilution/Titration, Lab Error & SD, Beer–Lambert UV-Vis, HPLC/GC Chromatography, 2D Projectile Motion, Derivative/Integral, Organic IHD, FMSE Stress/Strain, Unit/CAD Converter, an **Interactive 118-Element Periodic Table** (with 1-tap `Use in Molar Mass` & `Ask Bibble`), and a 31-entry **Formula Bank**. |
| **Practice Quizzes** | Built-in 52-question TUP quiz bank + custom decks from uploaded notes, `Check → Next question` flow with Bibble explanations, automatic score saving, and **Missed Questions Drill**. |
| **Progress, Chat History & Saved Cards** | 28-day study streak calendar, per-subject mastery bars, SVG quiz score history chart, **Bibble Chat History** (synced locally & Firestore when signed in), **Saved Bibble Flashcards**, **Exam & Lab Countdown**, 6 badges, and PWA install settings. |
| **Talk to Bibble AI & 12-Voice Fairytopia FX** | Floating Bibble chat window (mobile sheet & desktop `400×580` popover with `×` & `Esc`), powered by live Gemini AI with PDF/DOCX/TXT upload, camera photo capture, clean Unicode chemistry/math formatting, **1-tap Copy & Save to Flashcard**, **Chat History drawer**, 6 transparent Bibble sprites, and 12 *Fairytopia*/*Mermaidia* Web Audio vocal reactions. |

---

## Tech Stack & Project Structure

- **Frontend:** Vite + Vanilla JS + Fredoka/Nunito Typography + Lucide Outline SVG Icons + Light & Starlight Night Mode CSS + PWA (`manifest.webmanifest` & offline `sw.js`)
- **Backend & AI:** Express (`server.js`) serving the production `dist/` bundle plus `/api/chat` (Gemini AI proxy with multimodal image & document support)
- **File reading:** PDF (`pdfjs-dist`) and DOCX (`mammoth`) text extraction runs in the browser (`src/lib/extractText.js`)
- **Auth & Data:** Firebase Google Sign-In + Firestore (`bibble-bet-db`) with owner-scoped security rules (`firestore.rules`) for `resources`, `reviewers`, `quizAttempts`, and `chatSessions`.
- **Hosting:** Google Cloud Run (`asia-south1`) mapped to `bibble-cheme-hub.cloud.run`

```text
bibble-bet-reviewer/
├── index.html                   # StudyBibble v3.0 native mobile-first shell, 5-tab nav, sheets & modals
├── firebase.json                # Firebase Hosting + Firestore rules config
├── server.js                    # Express server for Cloud Run (static dist/ + Gemini /api/chat proxy)
├── firestore.rules              # Owner-scoped Firestore rules (resources, reviewers, quizAttempts, chatSessions)
├── firebase-blueprint.json      # Schema & security design reference
├── scripts/
│   └── check-links.mjs          # Automated HTTP verifier for all 89 interactive resources
├── public/
│   ├── manifest.webmanifest     # StudyBibble PWA manifest (standalone, icons, colors)
│   ├── sw.js                    # Offline-capable service worker (studybibble-v3.0.0)
│   ├── icons/                   # StudyBibble home-screen icons (180, 192, 512, maskable)
│   └── sprites/                 # 6 custom transparent 512×512 Fairytopia Bibble PNGs
├── src/
│   ├── main.js                  # Hash router, Home/Quest/Exams, Subjects, Practice, Tools/Periodic, Progress, Talk
│   ├── styles.css               # Light + Starlight Night Mode tokens, 390px mobile & >=1024px desktop layout
│   ├── firebase.js              # Firebase Auth & Firestore CRUD helpers (including setUserDoc for chatSessions)
│   ├── data/
│   │   ├── curriculum.js        # Unified 3-term TUP BET curriculum, formulas, quizzes & Daily Quests
│   │   ├── first-term-data.js   # First Term TUP BET subjects, quizzes & formulas
│   │   ├── all-resources-data.js# 89 verified interactive study links across all 3 terms
│   │   ├── periodicTable.js     # Complete 118-element IUPAC periodic table dataset
│   │   └── subjectHandouts.js   # Study packs, worked problems, .md handouts & extra flashcards (19 subjects)
│   └── lib/
│       ├── bibbleVoice.js       # 12-voice Fairytopia/Mermaidia Web Audio vocal tract synth engine
│       ├── calculators.js       # 12 ChemE & BET calculators including exact Equation Balancer & % Yield
│       ├── extractText.js       # In-browser PDF/DOCX/TXT text extraction for Upload & Talk to Bibble
│       ├── icons.js             # Crisp Lucide outline SVG icon library (1.75px stroke)
│       ├── molarMass.js         # IUPAC chemical formula parser & elemental % calculator
│       ├── progressStore.js     # LocalStorage theme, streaks, chats, AI flashcards, exams, mastery & badges
│       └── reviewerGenerator.js # Lecture note parser -> summary, flashcards & quiz generator
├── CHANGELOG.md                 # Full chronological record of every update & release
└── .github/
    ├── pull_request_template.md # Update documentation checklist for every PR
    └── workflows/ci-and-docs.yml# Build check + CHANGELOG documentation verification
```

---

## Local Development

```bash
npm install
npm run dev      # Local Vite dev server
npm run build    # Build production bundle into dist/
npm start        # Run Express server serving dist/ (Cloud Run)
npm run check-links   # Check every study resource link
```

---

## Free Deploy: Firebase Hosting (no credit card)

The app is fully static, so Firebase Hosting can serve it for free. The project is a Google AI Studio **Starter tier** project, and its `bibble-bet-db` Firestore database already runs free under the "AI shared quota" (Firestore → bibble-bet-db), so there is no database to create.

**One-time setup**
1. In the [Firebase console](https://console.firebase.google.com/), open project `elite-pager-1klwk`.
2. **Authentication → Settings → Authorized domains:** check that `elite-pager-1klwk.web.app` and `elite-pager-1klwk.firebaseapp.com` are listed (Firebase adds them automatically).
3. On your computer (Node 18+), in this folder:

```bash
npm install
npx firebase-tools@latest login
```

**Deploy (every update)**

```bash
npm run deploy:firebase
```

This builds the site and deploys it plus `firestore.rules` (to `bibble-bet-db`). The app goes live at https://elite-pager-1klwk.web.app.

Once that site works, stop the Cloud Run service (Cloud Run → service → Delete) so it can't bill you.

---

## Documenting Every Update

Every update to this project is documented in [**`CHANGELOG.md`**](./CHANGELOG.md) following [Keep a Changelog](https://keepachangelog.com/) and Semantic Versioning (`MAJOR.MINOR.PATCH`):

1. Add your changes under `## [Unreleased]` in `CHANGELOG.md` using `Added`, `Changed`, `Fixed`, or `Removed`.
2. Use Conventional Commit prefixes (`feat:`, `fix:`, `style:`, `docs:`, `refactor:`) so `git log` reads as a clean history.
3. On release/deploy, move `[Unreleased]` entries under a new version heading (e.g. `## [1.7.0] - YYYY-MM-DD`) and tag the commit (`git tag v1.7.0`).
4. GitHub Actions ([`.github/workflows/ci-and-docs.yml`](./.github/workflows/ci-and-docs.yml)) verifies the production build, server syntax, DOM IDs, PWA assets, and reminds contributors to update `CHANGELOG.md` on every PR.
