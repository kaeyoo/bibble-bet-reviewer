# Bibble's BET Reviewer

A playful, tactile **2005 *Barbie: Fairytopia* Bibble-themed** Chemical Engineering Technology (TUP BET) reviewer, downloadable study library, and engineering calculator web & mobile app.

- **Live App (Custom Domain):** https://bibble-cheme-hub.cloud.run
- **Cloud Run URL:** https://bibble-bet-reviewer-32147238394.asia-south1.run.app
- **Installable PWA:** Works offline on **iPhone (Safari → Add to Home Screen)**, **Android (Chrome → Install App)**, and **Desktop**.

---

## Features & Modules

| Module | What It Does |
| --- | --- |
| **🏠 Home Dashboard** | Clean iOS-style landing page with live **🌈 Term Mastery** progress bar, quick module launcher, and direct **Pick a Subject** list. |
| **📚 13 TUP BET Subjects** | Covers both **Second Term** (`ACHE1A-T`, `MATH1-T`, `PHYSTECH-T`, `PATHFIT2-T`, `GEC5-T`, `NSTP2-T`) and **Third Term** (`ACHE2A-T`, `MATH2-T`, `OCHE131-LEC-T`, `FMSE-T`, `CAD1L-T`, `GEC6-T`, `PATHFIT3-T`). Each subject includes worked step-by-step problems, downloadable `.md` review handouts, 6 flip flashcards (78 total), and direct verified links. |
| **📤 Upload & Study Studio** | Upload `.pdf`, `.docx`, `.txt`, `.md`, `.csv`, or `.json` lecture notes (or paste text) to automatically extract key concepts, formulas, flashcards, downloadable `.md` reviewers, and custom quizzes synced to your account. |
| **🧮 11 ChemE & BET Calculators** | Molar Mass & Elemental `%` Composition (supports parentheses & hydrates like `CuSO4*5H2O`), Weak Acid Quadratic pH & Henderson–Hasselbalch Buffer, Dilution/Titration, Lab Error & SD, Beer–Lambert UV-Vis, HPLC/GC Chromatography (`k'`, `N`), 2D Projectile Motion, Polynomial Derivative & Definite Integral, Organic Chem IHD, FMSE Stress/Strain/Young's Modulus, and Unit / CAD 1:50 / Heart Rate converters. |
| **∑ Formula & AutoCAD Bank** | Searchable reference cards with 1-tap `Copy` for formulas and AutoCAD shortcuts. |
| **⚡ Interactive Quizzes** | Built-in TUP decks, instant quizzes from any subject handout or uploaded file, score history sync, and **↻ Missed Questions Drill**. |
| **💬 Talk to Bibble** | Interactive ChemE study buddy that computes molar masses, pH, projectile range, IHD, and searches both built-in study packs and your uploaded notes. |
| **🫧 Fairytopia Bibble FX** | Synthesized Web Audio puffball `"hmp-hmp!"` sound effects per mood alongside 6 custom transparent Bibble sprites (`welcome`, `thinking`, `celebrate`, `side_eye`, `panic`, `sleepy`). |

---

## Tech Stack & Project Structure

- **Frontend:** Vite + Vanilla JS + Custom Tactile CSS (`#FDF6FF` / `#E7D5FF` / `#D6337D`) + PWA (`manifest.webmanifest` & offline `sw.js`)
- **Backend:** Express (`server.js`) with `multer`, `pdf-parse`, and `mammoth` for document extraction
- **Auth & Data:** Firebase Google Sign-In + Firestore (`bibble-bet-db`) with owner-scoped security rules (`firestore.rules`)
- **Hosting:** Google Cloud Run (`asia-south1`) mapped to `bibble-cheme-hub.cloud.run`

```text
bibble-bet-reviewer/
├── index.html                   # App shell, 8 module panels, iOS 5-tab bar, PWA modal
├── server.js                    # Express server + PDF/DOCX extractor + static PWA headers
├── firestore.rules              # Owner-scoped Firestore security rules
├── firebase-blueprint.json      # Schema & security design reference
├── public/
│   ├── manifest.webmanifest     # PWA manifest (standalone, icons, colors)
│   ├── sw.js                    # Offline-capable service worker
│   ├── icons/                   # Bibble home-screen icons (180, 192, 512, maskable)
│   └── sprites/                 # 6 custom transparent 512×512 Fairytopia Bibble PNGs
├── src/
│   ├── main.js                  # App state, Dashboard, Upload, Subjects, Calculators, Quizzes, PWA
│   ├── styles.css               # Tactile Bibble theme + clean native iOS layout + overflow guards
│   ├── firebase.js              # Firebase Auth & Firestore helpers
│   ├── data/
│   │   ├── curriculum.js        # TUP BET 2nd & 3rd Term curriculum, formulas, built-in quizzes
│   │   └── subjectHandouts.js   # Study packs, worked problems, .md handouts & extra flashcards
│   └── lib/
│       ├── bibbleVoice.js       # Pure Fairytopia Bibble "hmp-hmp!" Web Audio FX engine
│       ├── molarMass.js         # IUPAC chemical formula parser & elemental % calculator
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
