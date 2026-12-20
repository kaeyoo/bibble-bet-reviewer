# Bibble's BET Reviewer

A playful, tactile **2005 *Barbie: Fairytopia* Bibble-themed** Chemical Engineering Technology (TUP BET) reviewer, downloadable study library, and engineering calculator web & mobile app.

- **Live App (Custom Domain):** https://bibble-cheme-hub.cloud.run
- **Cloud Run URL:** https://bibble-bet-reviewer-32147238394.asia-south1.run.app
- **Installable PWA:** Works offline on **iPhone (Safari → Add to Home Screen)**, **Android (Chrome → Install App)**, and **Desktop**.

---

## Features & Modules

| Module | What It Does |
| --- | --- |
| **Home, Daily Quest & Study Feed** | Clean native mobile-first landing screen (`Hi, lab fairy!`) featuring the **Talk to Bibble** berry hero card, a guided 4-step **Daily Quest**, a 2×3 **Study Modules** launcher with crisp Lucide outline icons, and a personalized **Study Feed**. |
| **19 TUP BET Subjects (3 Terms)** | Covers **First Term** (`CHET-T / CHETL-T`, `FEM-T`, `OTB-T`, `PATHFIT1-T`, `GEC1-T`, `NSTP1-T`), **Second Term** (`ACHE1A-T`, `MATH1-T`, `PHYSTECH-T`, `PATHFIT2-T`, `GEC5-T`, `NSTP2-T`), and **Third Term** (`ACHE2A-T`, `MATH2-T`, `OCHE131-LEC-T`, `FMSE-T`, `CAD1L-T`, `GEC6-T`, `PATHFIT3-T`). Includes worked step-by-step problems, downloadable `.md` review sheets, swipeable flip flashcards, and grouped lecture + lab links. |
| **89 Verified Interactive Resources** | Searchable, filterable library across all 3 terms with `~X min` duration pills, Save / Mark Done tracking, broken-link reporting, and an in-app **Simulation Viewer** (`#sim`) for PhET, MolView, and Desmos (links audited with `scripts/check-links.mjs`). |
| **Upload & Study Studio** | Upload `.pdf`, `.docx`, `.txt`, `.md`, `.csv`, or `.json` lecture notes (or paste text) to automatically extract key concepts, formulas, flashcards, downloadable `.md` reviewers, and custom quizzes synced to your account. |
| **11 ChemE & BET Calculators + Formula Bank** | Molar Mass & Elemental `%` Composition (supports parentheses & hydrates), Weak Acid Quadratic pH & Henderson–Hasselbalch Buffer, Dilution/Titration, Lab Error & SD, Beer–Lambert UV-Vis, HPLC/GC Chromatography (`k'`, `N`), 2D Projectile Motion, Polynomial Derivative & Definite Integral, Organic Chem IHD, FMSE Stress/Strain/Young's Modulus, Unit/CAD/Heart Rate converters, and a searchable 31-entry **Formula Bank** with 1-tap copy. |
| **Practice Quizzes** | Built-in 52-question TUP quiz bank + custom decks from uploaded notes, `Check → Next question` flow with Bibble explanations, automatic score saving, and **Missed Questions Drill**. |
| **Progress & Streaks** | 28-day 4-week study streak calendar, per-subject mastery bars, SVG quiz score history chart, 6 earned/locked badges, and offline PWA install settings. |
| **Talk to Bibble & Fairytopia FX** | Floating Bibble FAB bottom sheet on mobile (`390×844`) and docked right panel on desktop (`≥1024px`) backed by 6 custom transparent 2005 *Barbie: Fairytopia* Bibble sprites and pure `"hmp-hmp!"` Web Audio FX. |

---

## Tech Stack & Project Structure

- **Frontend:** Vite + Vanilla JS + Fredoka/Nunito Typography + Lucide Outline SVG Icons + Fairytopia Palette CSS + PWA (`manifest.webmanifest` & offline `sw.js`)
- **Backend:** Express (`server.js`) with `multer`, `pdf-parse`, and `mammoth` for document extraction
- **Auth & Data:** Firebase Google Sign-In + Firestore (`bibble-bet-db`) with owner-scoped security rules (`firestore.rules`)
- **Hosting:** Google Cloud Run (`asia-south1`) mapped to `bibble-cheme-hub.cloud.run`

```text
bibble-bet-reviewer/
├── index.html                   # v2.0 native mobile-first app shell, 5-tab nav, sheets & modals
├── server.js                    # Express server + PDF/DOCX extractor + static PWA headers
├── firestore.rules              # Owner-scoped Firestore security rules
├── firebase-blueprint.json      # Schema & security design reference
├── scripts/
│   └── check-links.mjs          # Automated HTTP verifier for all 89 interactive resources
├── public/
│   ├── manifest.webmanifest     # PWA manifest (standalone, icons, colors)
│   ├── sw.js                    # Offline-capable service worker (bibble-bet-app-v2)
│   ├── icons/                   # Bibble home-screen icons (180, 192, 512, maskable)
│   └── sprites/                 # 6 custom transparent 512×512 Fairytopia Bibble PNGs
├── src/
│   ├── main.js                  # Hash router, Home/Quest/Feed, Subjects, Practice, Tools, Progress, Talk
│   ├── styles.css               # 18-token Fairytopia palette + 390px mobile & >=1024px desktop layout
│   ├── firebase.js              # Firebase Auth & Firestore helpers
│   ├── data/
│   │   ├── curriculum.js        # Unified 3-term TUP BET curriculum, formulas, quizzes & Daily Quests
│   │   ├── first-term-data.js   # First Term TUP BET subjects, quizzes & formulas
│   │   ├── all-resources-data.js# 89 verified interactive study links across all 3 terms
│   │   └── subjectHandouts.js   # Study packs, worked problems, .md handouts & extra flashcards (19 subjects)
│   └── lib/
│       ├── bibbleVoice.js       # Pure Fairytopia Bibble "hmp-hmp!" Web Audio FX engine
│       ├── calculators.js       # 11 ChemE & BET calculator catalog + exact solvers
│       ├── icons.js             # Crisp Lucide outline SVG icon library (1.75px stroke)
│       ├── molarMass.js         # IUPAC chemical formula parser & elemental % calculator
│       ├── progressStore.js     # LocalStorage streaks, 28-day calendar, mastery, saved resources & badges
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
npm start        # Run Express server serving dist/ + /api/extract-resource
```

---

## Documenting Every Update

Every update to this project is documented in [**`CHANGELOG.md`**](./CHANGELOG.md) following [Keep a Changelog](https://keepachangelog.com/) and Semantic Versioning (`MAJOR.MINOR.PATCH`):

1. Add your changes under `## [Unreleased]` in `CHANGELOG.md` using `Added`, `Changed`, `Fixed`, or `Removed`.
2. Use Conventional Commit prefixes (`feat:`, `fix:`, `style:`, `docs:`, `refactor:`) so `git log` reads as a clean history.
3. On release/deploy, move `[Unreleased]` entries under a new version heading (e.g. `## [1.7.0] - YYYY-MM-DD`) and tag the commit (`git tag v1.7.0`).
4. GitHub Actions ([`.github/workflows/ci-and-docs.yml`](./.github/workflows/ci-and-docs.yml)) verifies the production build, server syntax, DOM IDs, PWA assets, and reminds contributors to update `CHANGELOG.md` on every PR.
