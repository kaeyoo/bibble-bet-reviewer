# Changelog

All notable changes and updates to **Bibble's BET Reviewer** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

_Add upcoming features, fixes, or study-pack updates here before tagging the next release._

---

## [1.6.0] - 2026-12-20

### Added
- **Clean iOS Home Dashboard (`#panel-home`)** as the default landing view (`Hi, lab fairy!`) featuring:
  - Live **Term Mastery** rainbow progress bar synced with Subject flashcards.
  - Quick **Review Subjects** and **Practice Quiz** CTAs.
  - Clean 2×3 **Study Modules** launcher (`Talk to Bibble`, `Upload Notes`, `Calculators`, `Formula Bank`, `Quizzes`, `Study Links`).
  - **Pick a Subject** iOS chevron list (`›`) opening directly into any subject's detail view.
- Mobile `← Home` back pills on secondary modules (`Upload`, `Formulas`, `Links`) and quick cross-link pills (`📤 Upload Notes` in Subjects, `∑ Formula Bank` in Calculators).
- Project documentation suite (`README.md`, `CHANGELOG.md`, PR update template, and GitHub Actions CI + docs workflow).

### Changed
- Upgraded the fixed iOS bottom tab bar (`#iosTabBar`) to **5 spacious tabs** (`Home`, `Subjects`, `Tools`, `Quiz`, `Talk`) for zero label truncation on `360px–390px` phones.

### Fixed
- Eliminated horizontal info overflow across **all 8 modules** (verified `0` overflowing elements at `390×844` across Home, Upload, Subjects + Detail + Review Files, Tools + all calculators, Formula Bank, Quiz, Talk, and Study Links).
- Fixed mobile top bar right-edge clipping, Calculus integral limit flex wrapping, Formula Bank `Copy` button wrapping, and default browser focus outline on bottom tabs.

---

## [1.5.0] - 2026-12-20

### Added
- **Native iOS-style mobile layout** (preserving 100% of Fairytopia Bibble styling and desktop two-column stage):
  - Single-row frosted translucent iOS top bar (`Bibble` + Term selector + compact `🫧` FX toggle + `Sign in`).
  - Fixed iOS bottom navigation bar with crisp line SVG icons, blush active pills, and `env(safe-area-inset-bottom)` padding.
  - Compact side-by-side Bibble hero banner on Home and ultra-sleek 1-row Bibble tip strip on study modules.

### Fixed
- Removed duplicate mini Bibble header inside `.console-card` on mobile screens.
- Added `16px` mobile input sizing to prevent iOS Safari/Messenger automatic pinch-zoom on focus.

---

## [1.4.0] - 2026-12-20

### Added
- **Installable Offline-Capable PWA** so Bibble's BET Reviewer can be downloaded as a standalone app on iPhone, Android, and Desktop:
  - Custom square Bibble home-screen icons (`apple-touch-icon.png` 180×180, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`).
  - `public/manifest.webmanifest` (`display: standalone`, Fairytopia lavender/blush theme colors).
  - Offline-capable Service Worker (`public/sw.js`) precaching the app shell, sprites, and icons with network-first updates.
  - In-app **`⬇ Install App`** button and install helper modal supporting 1-tap Chrome/Android installs, iOS Safari `Add to Home Screen` steps, and Messenger/TikTok in-app browser copy-link helper.
- Express MIME and no-cache headers for `/manifest.webmanifest` and `/sw.js` in `server.js`.

---

## [1.3.0] - 2026-12-20

### Changed
- Replaced spoken browser TTS/AI voice and microphone dictation with a pure **2005 *Barbie: Fairytopia* Bibble `"hmp-hmp!"` Web Audio sound effects engine** (`src/lib/bibbleVoice.js`).
- Added distinct formant-shaped puffball reactions per mood (`welcome` double `"hmp-hmp!"`, `celebrate` `"hmp-hmp-whee!"` + fairy sparkle, `side_eye` pouty `"hmmmph!"`, `thinking` `"hmm? hmp!"`, `panic` dramatic wobble, `sleepy` cozy purr).
- Replaced voice controls with a single **`🫧 Sound FX: on / off`** toggle, **`💡 Show Answer & Explain`** in Quizzes, and **`🫧 Bibble Tip`** / **`🫧 Hmp-hmp!`** buttons.

---

## [1.2.0] - 2026-12-20

### Added
- Mapped free custom domain **`https://bibble-cheme-hub.cloud.run`** on Cloud Run and authorized it for Firebase Google Sign-In.
- **Full 13-Subject Study Packs (`src/data/subjectHandouts.js`):**
  - 4 subject sub-tabs (`Notes & Examples`, `Review Files`, `Flashcards (6)`, `Links`).
  - Downloadable `.md` review handout sheets with in-app preview and one-click **Instant Quiz** generation.
  - Worked step-by-step sample problems for every subject.
  - Expanded flashcards from 3 to **6 per subject (78 total)** with `Space` / `←` / `→` keyboard shortcuts and **🌈 Flight of Spring** mastery progress bar.
- **2 New ChemE Calculators:**
  - **Molar Mass & Elemental `%` Composition (`src/lib/molarMass.js`)** supporting parentheses (`Ca(OH)2`, `Al2(SO4)3`) and hydrates (`CuSO4*5H2O`), plus `"molar mass of <formula>"` chat queries.
  - **HPLC/GC Chromatography Column Efficiency** (`k'` and theoretical plates `N`).
- **Missed Questions Quiz Drill (`↻ Drill Missed`)** and `.md` export for generated reviewers.

---

## [1.1.0] - 2026-12-20

### Added
- **Upload & Study Studio (`server.js` + `src/lib/reviewerGenerator.js`):**
  - Drag-and-drop upload for `.pdf`, `.docx`, `.txt`, `.md`, `.csv`, and `.json` files (up to 6 MB) using `multer`, `pdf-parse`, and `mammoth`.
  - Automatic extraction of study summaries, key concepts & formulas, flip flashcards, and multiple-choice quiz questions.
  - Per-user Firestore persistence for uploaded resources, generated reviewers, and quiz score history.

---

## [1.0.0] - 2026-12-20

### Added
- Initial live release of **Bibble's BET Reviewer** deployed to Google Cloud Run (`asia-south1`) with Firebase Google Auth and audited owner-scoped Firestore rules (`firestore.rules`).
- Custom tactile Fairytopia Bibble UI (`#FDF6FF` nav, `#E7D5FF` lavender stage, `#D6337D` berry 3D push buttons) and **6 original transparent Bibble sprites**.
- Full TUP BET Second Term & Third Term curriculum, 9 core BET calculators, Formula & AutoCAD bank, built-in quizzes, verified textbook resources, and Focus/Break Pomodoro timer.
