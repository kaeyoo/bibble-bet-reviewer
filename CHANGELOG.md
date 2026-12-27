# Changelog

All notable changes and updates to **StudyBibble** (formerly *Bibble's BET Reviewer*) are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

_Add upcoming features, fixes, or study-pack updates here before tagging the next release._

---

## [7.0.0] - 2026-12-27

### Changed
- **Floating 5-Module Apple Liquid-Glass Dock (`Home · Study · Bibble AI · Lab · Profile`):**
  - Rebuilt bottom navigation as a detached frosted floating Apple capsule with **Bibble AI** centered in the middle (`#dockBibbleBtn`), **Library + Practice** merged cleanly into **Study** (`Library | Practice` switcher), **Lab**, and a dedicated **Profile** tab (`#screen-profile`) containing Profile, Google Cloud Sync, Focus Timer, and all Settings inline.
- **Apple Contextual Screen Headers (Removed Mobile Brand & Timer Bar):**
  - Removed the persistent `"StudyBibble"` brand bar and Focus Timer pill from the mobile top header; each module now opens directly with its clean Apple Large Title (`Good evening, Name.` on Home, `Study`, `Lab`, `Profile`) and a single circular Spotlight Search (`🔍`) trigger.
- **Zero-Redundancy Polish Across Search, Home & Onboarding:**
  - Removed duplicate `×` headers and redundant `Term:` / `Subject:` dropdowns from Global Search; moved Mobile Search into an on-demand frosted Apple Spotlight overlay (`#spotlightModal`) so zero duplicate search bars stack on screen.
  - Removed the redundant `"Ask Bibble"` hero card on Home (Bibble AI lives in the center of the floating dock), converted `Today's focus` and `Continue` rows to authentic Apple Inset Grouped rows with subtle indented hairlines (fixing merging squares), fixed `"Expand"` text wrapping (`For your term` / `Show`), and updated `"Add an exam in Progress"` copy.
  - Tightened Onboarding to 4 zero-redundancy Apple steps (Name First → Clean Term picker with inline subject/calc counts → 5-Module Floating Dock → Profile & Sync).

---

## [6.2.0] - 2026-12-27

### Changed
- **4-Tab Apple Navigation (`Home · Library · Practice · Lab`):** Merged `Dashboard` cleanly into `Home` via an Apple `Today | Progress` segmented control so the bottom navigation stays calm at exactly 4 tabs while keeping 100% of analytics, exam countdowns, and 4th-year OJT access.
- **Global Year & Term Picker Moved Exclusively to Settings:** Removed the top `.context-bar` dropdown from the main UI; Year & Term is now managed inside **Settings** (and during **Onboarding**) using a frosted **Apple Bottom Picker Sheet** (`#applePickerModal`) instead of raw OS `<select>` dialogs.
- **Zero Harsh Divider Lines & Authentic Apple HIG Polish:** Removed decorative sky sparkles, heavy card/header divider borders, glowing gradient hero hype copy, and the overlapping floating mobile FAB (Bibble AI now sits cleanly in the Top Bar on Mobile and Sidebar on Desktop). Switched to true Apple system grouped surfaces (`#F2F2F7` / `#FFFFFF` Light, `#000000` / `#1C1C1E` OLED Dark).
- **Name-First Apple Onboarding & App Tour (`#onboardingModal`):** Step 1 greets the student and asks for their preferred name first (independent of login; Google Cloud Sync lives cleanly in Settings), Step 2 provides an Apple-style 4-Year segmented & checkmark Term picker with live unlock preview, and Steps 3–5 tour the 4 tabs, Active Recall/Lab/Bibble AI, and Settings.

### Fixed
- **Strict Year & Term Validation Across All Modules:** Fixed `populateUploadSubjects()` (Library → My Notes), `populateExamSubjects()` (Add Exam Deadline), and Global Search term/subject filters so selecting any Year & Term (e.g. `1st Year · 1st Term`) strictly restricts subject pickers to that term's subjects only, replacing native OS radio popups with the frosted Apple Picker Sheet.

---

## [6.1.0] - 2026-12-27

### Added
- **Dedicated Apple HIG Settings Sheet (`#settingsModal` in `index.html`, `src/main.js`, `src/styles-apple-hig.css`, `src/lib/icons.js`):**
  - Accessible from the Top Bar Settings/Profile button (both Mobile & Desktop), the Desktop Sidebar `Settings` button, and the Dashboard header.
  - Features an Apple ID-style **Profile & Google Cloud Sync** card, an Inset Grouped **Preferences** section (**Light / Dark** segmented theme picker, authentic iOS green **Bibble Sound Effects** switch, and synced **Current Year & Term** selector), and a **Guide & App** section (**App Tour & Onboarding**, **Install StudyBibble App**, **Data Privacy Policy RA 10173**, and **Terms & Conditions**).
- **Apple-Style 5-Step Onboarding & Interactive App Tour (`#onboardingModal` in `index.html`, `src/main.js`, `src/styles-apple-hig.css`):**
  - Guided 5-step Apple Welcome sheet with live **Year & Term Unlock Preview** (showing exact subjects, calculators, and adaptive modules), crisp Apple feature highlight rows, live tab preview behind the translucent sheet, an interactive **Try Dark Mode** toggle on Step 5, paging dots, and keyboard arrow navigation.

### Fixed
- **Library → My Notes Upload Text Crush:** Stacked the `Generate reviewer + quiz` button cleanly above `#uploadSaveHint` and added global `.row-between` flex-wrap & `min-width: 0` guards so mobile captions never wrap into 1-character vertical columns.
- **Practice 4-Tab Mobile Clipping:** Converted `.seg-control.seg-4` to a 4-column CSS grid with crisp Apple labels (`Quiz`, `Cards`, `Missed`, `Mock`) and compact pill badges so all four tabs fit cleanly down to `320px` phones with zero clipping.
- **Top Bar, Home & Dashboard Information Overload:** Removed Moon/Speaker/Department pill clutter from the Top Bar (now Timer + Settings/Profile only), streamlined Home into 3 calm scannable blocks with a collapsible `Recommended for your term` disclosure, and collapsed bulky Dashboard sections (`Virtual lab record`, `Badges & Element Collector`) into Apple progressive disclosures while moving non-analytics settings/legal cards into Settings.

---

## [6.0.0] - 2026-12-27

### Changed
- **Apple Human Interface Guidelines (HIG) UI/UX Rebuild (`src/styles-apple-hig.css`, `index.html`, `src/main.js`, `public/manifest.webmanifest`, `public/sw.js`):**
  - Rebuilt the entire visual system around Apple HIG principles (**Clarity, Deference, Depth, Translucent Vibrancy, and 44pt+ Touch Targets**) while 100% preserving the Bibble mascot (all 34 sprites), Fairytopia Orchid/Aqua/Blush/Meadow palette, and every feature.
  - **Cross-Platform System Typography:** Native `SF Pro Display` / `SF Pro Text` on iOS/iPadOS/macOS with crisp `Inter` / `Roboto` fallback on Android & Desktop Web, Apple Large Titles (`clamp(28px, 3.2vw, 34px)` with tight negative tracking), and tabular numerals on timers/DTR/calculators.
  - **Translucent Vibrancy Navigation & Surfaces:** Frosted glass sticky top bar, Spotlight-style Global Search, macOS/iPadOS translucent source-list sidebar (`>= 1024px`), iOS frosted bottom tab bar (`< 1024px`, safe-area aware for both iPhone Home Indicator and Android Gesture Navigation), and inset grouped cards with crisp hairline separators.
  - **Authentic Apple Controls & Sheets:** Recessed `UISegmentedControl`, Filled/Tinted/Gray button hierarchy with Apple spring micro-interactions, iMessage-style frosted Talk to Bibble sheet, iOS presentation bottom sheets with top grabber pills on phones, Dynamic-Island-inspired floating capsule toast, and dynamic Light (`#F6F3F8`) / Elevated Starlight Dark (`#0D0A16`) `theme-color` syncing for iOS Safari & Android Chrome.

---

## [5.1.0] - 2026-12-23

### Added
- **Single Grouped Year & Term Selector + Strict Adaptive Visibility (`src/lib/termFeatures.js`, `index.html`, `src/main.js`):**
  - Replaced dual dropdowns with a single grouped Year & Term selector (`1st Year`, `2nd Year`, `3rd Year`, `4th Year · Capstone & OJT`).
  - Strictly hides non-applicable modules, Lab tabs, calculators, formulas, dictionary categories, and Global Search entries for the selected Year & Term so every screen stays calm and uncluttered (OJT Hub is shown exclusively in 4th Year).
- **5 New Adaptive Year 1–4 Engineering Tools (`src/lib/engTools.js`, `src/lib/calculators.js`):**
  - **ChemE Unit Converter (Calculator #20):** Pressure (`bar/psi/atm/kPa/mmHg`), Energy (`kJ/BTU/kcal/kWh`), Flow (`L/min/L/s/m³/h/GPM`), Viscosity (`cP/Pa·s`), and Temperature (`°C/°F/K/°R`) across all years.
  - **Saturated Steam, Carbon Steel Pipe Schedule 40 & Antoine Vapor Pressure Solver (`Y2T1+`).**
  - **Interactive NFPA 704 Hazard Diamond, 9 GHS Pictograms & HAZOP Guideword Matrix (`Y2T2+`).**
  - **P&ID & ISA-5.1 Instrumentation Tag Decoder (`FIC-101`, `TT-204`, `PRV-301`, `PAHH`) (`Y3T1+`).**
  - **4th-Year Capstone 5-Chapter Tracker, Proposal Builder & Plant Economics Calculator (ROI, Payback & Break-Even) (`Y3T3–Y4T1`).**
- **Clear 4-Step Process Flow & New-User Onboarding Guide (`#onboardingModal`, `public/sprites/bibble_tour_guide.webp`):**
  - Added a new custom on-model **Tour Guide Bibble** sprite (`bibble_tour_guide.{png,webp}`), a dismissible 4-step workflow bar on Home, and a 4-step interactive Welcome Guide auto-shown for new installers (and re-openable anytime from Sidebar or Dashboard).
- **Practice Quiz Round Completion Summary (`#quizRoundSummary`):**
  - Finishing a Practice Quiz deck now displays a completion score card with direct "Drill missed" and "Start new round" actions.

### Fixed
- **Mock Exam UI & Strict Submission Validation (`src/lib/practiceModes.js`, `src/styles.css`):**
  - Fixed vertically stacked `"Mis\nsed"` / `"Cor\nrect"` status pills on mobile Answer Review with unbroken semantic `.review-status-pill` badges.
  - Replaced premature full-width `"Submit exam"` on Q1 with **`Next question →`** (`Prev` + `Next`), showing **`Submit exam`** on the final question and strictly blocking submission when any question is unanswered (highlighting unanswered dots and jumping straight to the first unanswered question).
  - Auto-hidden the floating Bibble FAB during active timed exams (`body.in-exam-mode`) and increased mobile main bottom clearance (`120px`) so controls are never overlapped, plus added an inline `"Exit exam"` confirmation guard.
- **App-Wide Validation Deep-Scan (`src/lib/ojtHub.js`, `src/main.js`, `src/lib/dashboardView.js`):**
  - Added OJT Hub guards against future DTR/Journal dates, >16h shift typos, duplicate shifts/companies, invalid HR emails, accidental <15-min Clock-Out, and accidental 1-tap deletes (2-tap `"Confirm?"`).
  - Added inline validation errors to the Exam Countdown modal (no past dates/duplicates), Reviewer Upload form (min 30 chars + custom subject code check), Calculator inputs (`.is-invalid` field highlighting), and Dashboard Weekly Goal (`30–3000 min/week`).
  - Fixed stale `"All 3 Terms (89)"` chip in Library Resources to show dynamic term-scoped counts.

---

## [5.0.0] - 2026-12-22

### Added
- **Complete 4-Year TUP BET Chemical Engineering Technology Trisemester Curriculum (`src/data/years2to4-data.js`, `src/data/years2to4-resources.js`, `src/data/curriculum.js`, `src/data/subjectHandouts.js`):**
  - Expanded StudyBibble from 1st Year (3 terms) to all **4 Years · 11 Terms** (`1st Year 1st–3rd Term`, `2nd Year 1st–3rd Term`, `3rd Year 1st–3rd Term`, `4th Year 1st Term`, and `4th Year 2nd Term · OJT 720h`), including `TERO331-T` (lecture) + `TERO331L-T` (lab) and `SIT-OJT-T` (6 units · 720 hours).
  - Added full study packs (notes, worked examples, flashcards, quizzes, formula banks, daily quests) and curated authoritative free STEM/ChemE/Philippine regulatory resources for every Year 2–4 and OJT subject.
- **Paired Year + Term Selector & Fresh Companion Persona per Term (`index.html`, `src/main.js`, `src/styles.css`):**
  - Added paired `[1st–4th Year ▾]` and `[Term ▾]` dropdowns in the sidebar/header plus a quick-jump **OJT Hub · 720h** pill.
  - Switching Year/Term dynamically refreshes Bibble's welcoming companion sprite, headline, tagline, milestone strip, quick chat chips, subjects, flashcards, quizzes, and resources.
- **4 New Custom On-Model Bibble Sprites (`public/sprites/`, `public/sw.js`):**
  - Added `bibble_ojt_hardhat`, `bibble_process_control`, `bibble_capstone_grad`, and `bibble_scholar_dict` (512×512 transparent `.png` + `.webp`, precached in `studybibble-v5.0.0`).
- **6 New Year 2–4 ChemE Calculators (`src/lib/calculators.js` — 19 Total):**
  - Added **Thermo & Energy Balance**, **Fluids, Reynolds & Pump Power**, **Heat Exchanger LMTD & Arrhenius**, **Process Control & PID Tuning (Ziegler–Nichols)**, **Nuclear Decay & Half-Life**, and **Wastewater BOD₅ / Biogas / Terotechnology MTBF & OEE**.
- **Searchable A–Z ChemE & BET Technical Dictionary (`src/data/chemeDictionary.js`, `src/lib/globalSearch.js`):**
  - Added a 5th Lab tab (**Dictionary**) with 80+ A–Z chemical engineering, instrumentation, polymer, environmental, nuclear, safety, and OJT terms, category filters, formulas, and full Global Search (`Ctrl+K`) indexing.
- **720-Hour OJT Command Center (`src/lib/ojtStore.js`, `src/lib/ojtHub.js`, `src/firebase.js`):**
  - End-to-end `SIT-OJT-T` workspace: Philippine ChemE HTE Company Directory (12 companies), Application Pipeline tracker, Live Clock-In/Out + manual **720-Hour DTR Tracker** with ETA, **Daily Engineering Journal**, **TUP OJT Documentation Vault** (11 checklist items), and 1-tap **Word (`.docx`) / PDF** exports for DTR, Journal, and Final Narrative Report Draft.
  - Added cross-device cloud sync for OJT data under owner-isolated `/ojtProfiles/{userId}`.
- **Data Privacy Policy (RA 10173) & Terms and Conditions (`index.html`, `src/main.js`, `src/styles.css`):**
  - Added an accessible Legal & Compliance modal (`#legalModal`) reachable from both the Desktop Sidebar and Dashboard.

### Security
- **Firestore Rules (`firestore.rules`):**
  - Expanded `isValidTerm()` to all 11 Year/Term keys + `custom`, added strict owner-only `/ojtProfiles/{userId}` with schema & size bounds and monotonic `updatedAt`, enforced integer timestamps (`is int`), and blocked slash-injection in `reviewers.resourceId`.

---

## [4.3.0] - 2026-12-22

### Added
- **Rich PDF ↔ Word Document Studio (`server/docStudio.js`, `server.js`, `index.html`, `src/main.js`):**
  - Replaced plain-text PDF → Word extraction with a dual-engine converter:
    - **Fast Layout-Preserving PDF → Word (`mode=layout`):** Uses `pdfjs-dist` text geometry (`x`/`y` coordinates, font sizes, bold/italic/monospace flags, column grid alignment) to reconstruct H1/H2/H3 headings, styled OOXML tables, bullet/numbered lists, equation callouts, explicit page breaks, headers, and page numbers.
    - **AI Smart Reconstruct & Auto-OCR (`mode=ai`):** Uses Gemini structured JSON reconstruction for complex multi-column papers, formulas, and scanned/image PDFs (with automatic fallback to layout engine).
  - Upgraded **DOCX → PDF** to preserve tables, embedded images, and full Unicode chemistry/math symbols (`→`, `⇌`, `°C`, `Δ`, `±`, `₂`, `⁴`) via DejaVu Sans fonts with safe footers (eliminating blank trailing pages).
  - Added **1-Tap Bibble Reply → Word (`.docx`)** export alongside PDF export, **Multi-Photo → PDF** (up to 15 photos with WebP-to-JPEG conversion), and a 6-tool **Bibble Document Studio** popover.
- **ChemE / TUP BET STEM & Lab Upgrades (`src/lib/molarMass.js`, `src/lib/calculators.js`, `src/lib/virtualLab.js`, `src/main.js`):**
  - Expanded Molar Mass calculator to all **118 IUPAC elements** with Unicode subscript normalization, fractional hydrate splitting (`CaSO₄·0.5H₂O`), and bracket validation, plus a new **g ↔ mol ↔ Particles** converter mode.
  - Added **Dixon's Q-Test (95%, n=3–10)** to Lab Statistics, **Nernst Equation** to Electrochemistry/Chromatography, **Ideal & Combined Gas Law (`PV = nRT`)** calculator (13 calculators total), exact `Kw` weak-acid solver, and **Limiting Reagent** + BigInt-rational redox balancing.
  - Added **Weak Acid (`CH₃COOH + NaOH`) vs Strong Acid** mode, a **Live SVG Titration Curve (`pH` vs `mL`)**, **Discard & Retry Trial**, and **Lab Report → Statistics Calculator prefill** to the Virtual Lab.
  - Added a classic **18-Column IUPAC Periodic Table** toggle and **Periodic Trend Heatmaps** (Electronegativity, Ionization Energy, Atomic Radius, Melting Point).

### Fixed
- **Critical Bugs, Data Sync & Security (`firestore.rules`, `src/firebase.js`, `src/lib/progressStore.js`, `src/main.js`, `server.js`):**
  - Fixed `const progress` crash when saving Smart Flashcards, inline goal editing, and cloud progress sync (`let progress` / `let masteredSet` with in-place cloud hydrate before writes).
  - Hardened `firestore.rules` with schema validation on `userProgress/{userId}`, monotonic `updatedAt` guards, and schema alignment for `/resources`, `/reviewers`, and `/quizAttempts`.
  - Fixed Daily Quest local-timezone date drift, persisted `missedQuizItems` across reloads, unlocked 57 `extraCards` across SRS/Dashboard/Global Search, fixed single-save quiz attempts, added deleted-exam tombstones (`deletedExamIds`), and removed 4 orphaned DOM IDs to restore CI green status.
  - Added per-IP rate limiting, security headers, Multer JSON error responses, and fixed default `GEMINI_MODEL` to `gemini-2.5-flash-lite` in `server.js`.
- **Virtual Lab 2D/3D, Audio & Element Popup (`src/lib/virtualLab3d.js`, `src/lib/interactiveLabStage.js`, `src/lib/bibbleVoice.js`, `src/lib/elementPopup.js`):**
  - Fixed 3D flask liquid color updates, burette meniscus camera framing, WebGL context-loss recovery, and background RAF pausing; upgraded 2D SVG pointer coordinates (`getScreenCTM().inverse()`), step guards, projectile flight lock, and keyboard accessibility.
  - Fixed `computeValenceElectrons` (e.g., `Pd`), offline element fallback facts, swipe-down scroll guard, and `AudioContext` master compressor / polyphony safety.
- **Mobile 390px, Dark Mode WCAG Contrast & PWA (`src/styles.css`, `public/sw.js`, `public/manifest.webmanifest`):**
  - Fixed mobile Global Search z-index stacking, Missed Drill pass/fail option colors, dark-mode badge/toast contrast, desktop `.top-bar-inner` alignment, `88dvh` mobile chat sheet, `orientation: "any"` manifest, and navigation-only Service Worker fallback (`studybibble-v4.3.0`).

---

## [4.2.0] - 2026-12-21

### Added
- **Direct-Manipulation Interactive Lab Bench (`src/lib/interactiveLabStage.js`, `src/lib/virtualLab.js`):**
  - Users now perform every experiment directly **on the live lab bench** across all 6 Virtual Lab simulations (with an optional **3D Studio View** toggle):
    - **Acid–Base Titration:** Drag PPE onto Bibble, mount the 50 mL burette onto the ring stand clamp, drag & pour NaOH to rinse/fill, tap the burette tip to purge the air bubble, open the eye-level Meniscus Zoom loupe, pipette 25 mL HCl & Phenolphthalein into the flask, pour NaOH dropwise/slow/fast with animated droplets & live phenolphthalein color transitions, and physically drag the Erlenmeyer flask side-to-side to swirl it.
    - **Standard Solution Preparation:** Drag the weighing boat onto the analytical balance pan, press the working **TARE** button (`0.0000 g`), scoop KHP 3× watching live digital grams climb, transfer to the 250 mL volumetric flask, and dilute to the etched meniscus mark with the wash bottle.
    - **Beer–Lambert Spectrophotometry:** Dilute 3 blue CuSO₄ standards with the pipette, load the H₂O blank & press **ZERO (`0.000`)**, load the CuSO₄ cuvette by its frosted sides (avoiding the smudged decoy) to fire the 635 nm beam, and fit the calibration curve.
    - **Buffer & pH Meter:** Drag the glass pH electrode into pH 4.00, 7.00, and 10.00 calibration beakers, mix 1:1 acetic acid + sodium acetate (`pH 4.76`), and challenge with HCl/NaOH droppers.
    - **Projectile Launcher:** Physically drag the cannon barrel across the protractor to aim `30°`, `45°`, and `60°` and tap **FIRE** to watch animated parabolic trajectories land along the meter track.
    - **Lab Safety Tour:** Equip PPE on Bibble, inspect volumetric & analytical instruments, cap the open acid bottle by dragging the cap onto it, pull down the fume-hood sash, and clear the aisle box.
  - Clicking **Show me** renders a pulsing dashed drag-path guide directly across the bench apparatus.

---

## [4.1.0] - 2026-12-21

### Fixed
- **Mobile Header, Term & Search Cleanliness (`index.html`, `src/lib/globalSearch.js`, `src/styles.css`):**
  - Removed the cluttered Google account / Sign out chip from the mobile header bar and merged **Profile & Account Management** cleanly into a dedicated card at the top of **Dashboard** (`#dashProfileCard`), with a compact top-bar avatar/profile button and level pill jumping straight there.
  - Placed the Global Search bar cleanly underneath the Term selector and removed the redundant `"Second Term ×"` inline chip inside the input box so the search placeholder stays clean and readable on phones.
  - Fixed `"Level 2 undefined"` and streak mismatch in the Jarvis-style Home briefing by adding Fairytopia ChemE rank titles to `computeLevelInfo()` (`src/lib/levels.js`) and reading `computeDayStreak(progress)`.
  - Locked the 3D Virtual Lab camera (`src/lib/virtualLab3d.js`) to a rock-steady fixed studio perspective controlled solely by camera preset buttons (`Bench`, `Burette close-up`, `Balance display`, `Spectrophotometer`) so touching the 3D bench never wobbles or orbits on mobile.

### Added
- **Branded Launch Splash Screen (`index.html`):**
  - Added an instant first-paint `#appSplash` splash screen (Light & Starlight Dark aware) featuring Bibble in a glowing Fairytopia halo, bold **StudyBibble** title, **"Your Fairytopia ChemE Study Companion"** tagline, and shimmer loader.
- **Enhanced Bibble AI Chat + Built-in File Converter Tools (`server.js`, `src/main.js`, `index.html`):**
  - Upgraded `/api/chat` to `gemini-2.5-flash` (with resilient fallback chain) and `4096` output tokens with structured multi-step STEM/ChemE reasoning (`Given → Principle → Step-by-Step Solution → Final Answer`) while preserving clean Unicode formatting with zero `$` LaTeX.
  - Added real server-side document converter endpoints (`pdfkit` + `docx` + `mammoth` + `pdf-parse`): **Word (`.docx`) → PDF**, **PDF → Word (`.docx`)**, **Photo → PDF**, and **1-tap Bibble reply → PDF**, accessible via both the new **Bibble Quick Tools** button in chat and natural-language requests (e.g., attaching a `.docx` and typing *"convert to pdf"*).
- **Guided Touch Drag-and-Drop Virtual Lab (`src/lib/virtualLab.js`):**
  - Added a tactile Pointer-Event guided **Touch & Mouse Drag-and-Drop Workbench** for every experiment step (with floating drag ghost, pulsing dashed target drop zone, decoy technique choices, and keyboard accessibility fallback) plus a **touch-draggable Burette Stopcock Valve** and **Flask Swirl pad** for titration.

---

## [4.0.0] - 2026-12-21

### Added
- **Floating 118-Element Periodic Table Pop-up (`src/lib/elementPopup.js`, `src/data/elements-extra.json`):**
  - Clicking any element in the Periodic Table opens a floating `<dialog id="elementDialog">` window (bottom sheet on mobile) with an explicit `Esc ×` close button, zero background scroll jump, Prev/Next keyboard & swipe navigation, and Copy facts.
  - Features category-matched animated Bibble sprites visibly holding a miniature tile of the clicked element (`Z`, symbol, name) with ambient sparkle/glow/spark/bubble effects and tap-for-fun-fact speech bubbles.
  - Powered by a lazy-loaded PubChem dataset (`elements-extra.json`, 21.8 KB gzipped) showing atomic mass, phase, density, melting/boiling points (K & °C), electronegativity, 1st ionization energy (kJ/mol & eV), electron affinity, atomic radius, oxidation states, valence electrons, animated SVG Bohr shell model, discovery story, industrial ChemE uses, hazards, and collector progress (`viewedElements`).
- **14 New On-Model Bibble Sprites & 141-Prompt Catalog (`public/sprites/`, `docs/bibble-sprite-prompts.md`):**
  - Added all 10 Periodic Table category-host Bibble sprites (`balloon_float`, `spark_startled`, `magnifier_detective`, `metal_ingot`, `crystal_gaze`, `leaf_breath`, `chalk_bones`, `stardust_sparkle`, `glow_vial`, `atom_hug`) and 4 Virtual Lab poses (`lab_coat`, `burette_titration`, `safety_stop`, `lab_success`) in optimized transparent WebP/PNG (`public/sw.js` `studybibble-v4.0.0`).
  - Wired all 118 element sprite paths via `public/sprites/elements/manifest.json` with instant category-host fallback and saved the complete 141-prompt catalog + contact sheet (`docs/bibble-sprites-sheet.png`).
- **5-Tab Information Architecture & Jarvis-Style Home (`index.html`, `src/main.js`):**
  - Streamlined navigation into **Home**, **Library** (`Subjects` | `My notes` | `Resources`), **Practice** (`Quiz` | `Flashcards` | `Missed` | `Mock exam`), **Lab** (`Experiments` | `Calculators` | `Periodic table` | `Formulas`), and **Dashboard** with automatic redirects for legacy `#subjects`, `#tools`, `#progress`, `#formulas`, `#upload`, and `#resources` hashes.
  - Added a Jarvis-style personalized time-of-day welcome (`Good morning/afternoon/evening, <FirstName>.`) and live study briefing line on Home whenever signed in with Google, plus Today's plan, Continue where you left off, and Study feed.
- **Always-Visible Global Search (`src/lib/globalSearch.js`):**
  - Instant fuzzy search (`Ctrl+K` / `Cmd+K` / `/`) across all Subjects, Notes, Cards, Quizzes, Formulas, Elements, Calculators, and Experiments with type chips, Term/Subject filters synced to `#termSelect`, keyboard navigation, and recent searches.
- **Interactive 3D Virtual Chemistry Lab (`src/lib/virtualLab.js`, `src/lib/virtualLab3d.js`):**
  - Lazy-loaded Three.js (`three@0.170.0`) 3D lab bench (with crisp 2D SVG fallback) featuring 6 guided experiments: Lab safety & apparatus tour, Standard solution preparation, Acid–base titration (3 randomized NaOH trials + phenolphthalein pH chemistry), Beer–Lambert spectrophotometry, Buffer & pH meter, and Projectile launcher.
  - Includes a 5-task first-time tutorial, safety/equipment locks, "Show me" ghost demo, live auto-filled data tables, 50/30/20 scoring, and copyable/printable lab reports.
- **SM-2 Spaced Repetition, Missed Drill & Timed Mock Exam (`src/lib/srs.js`, `src/lib/practiceModes.js`):**
  - Unified SM-2 spaced repetition across built-in decks, uploaded reviewers, and saved Bibble chat cards (`Again` / `Hard` / `Good` / `Easy`), automatic Missed Questions Drill, and a Timed Mock Exam simulator with topic breakdown and full answer review.
- **Unified Progress Dashboard, Levels, Study Plans & Cloud Sync (`src/lib/dashboardView.js`, `src/lib/progressStore.js`, `src/lib/levels.js`, `src/lib/studyPlans.js`, `firestore.rules`):**
  - Upgraded progress storage to `bibble_bet_progress_v3` (with automatic migration from `v2`), local-timezone 12-week study heatmap, subject mastery bars, SVG quiz trend chart, weak-topic radar, 13 badges + 118-element collector grid, XP/leveling with Bibble avatar accessories, auto-generated exam study plans with 7/3/1/0-day reminder banners, and owner-scoped Firestore `userProgress/{userId}` real-time cloud sync.

---

## [3.1.0] - 2026-12-20

### Fixed
- **Desktop Layout Alignment (`>=1024px`):**
  - Replaced the conflicting `1360px` / `1200px` / `780px` wrappers with a full-height left-edge sticky sidebar (`x = 0`, `232px` at `1024–1279px`, `256px` at `>=1280px`) and a single `64px` translucent top bar right of the sidebar.
  - Moved the brand mark, full-width term picker, 5 navigation tabs, `"Bibble's corner"` quick-chat mini card, and full-width bottom account row into the sidebar on desktop via `matchMedia('(min-width: 1024px)')` slot reparenting (zero duplicate IDs), hiding `.context-bar` on desktop.
  - Left-aligned `.app-main` (`max-width: 1120px`, exact `48px` gap from sidebar) and upgraded the Home **Study modules** grid to 3 columns at `>=1280px`.
  - Moved `#talkSheet` outside `.app-shell`'s stacking context so `#talkBackdrop` never occludes the floating chat window's Close button.

### Changed
- **"Bibble in Fairytopia" Morning Meadow Theme:**
  - Applied the airy morning meadow palette (`--bibble-orchid`, `--bibble-orchid-deep`, `--bibble-aqua`, `--sky-blush`, `--sky-pink`, `--meadow`, `--meadow-deep`, `--fairy-glow`, `--ink`) and updated PWA `theme_color` to `#FFF6F9`.
  - Added original lightweight rolling meadow SVG illustrations (`public/bg/meadow.svg` & `public/bg/meadow-night.svg`, `<3 KB` each), miniature sidebar meadow strip, and twinkling top-right 4-point sparkles behind opaque white/dark cards.
  - Restyled all cards, cycling 44px pastel module icon tiles, hero aqua glow & sparkles, aqua/meadow Daily Quest ring, Talk to Bibble bubbles, white/aqua-ring FAB, sentence-case kickers, and Starlight Night Mode (meadow at night).
  - Polished mobile `<1024px`: single-row Install StudyBibble banner (`>=360px`), non-sticky `48px` context bar, `16px` FAB clearance above the bottom tab bar, full visible `StudyBibble` brand title at `360px`/`390px`, and `44px+` tap targets.
  - Bumped Service Worker cache (`public/sw.js`) to `studybibble-v3.1.0` and precached both meadow SVGs.

---

## [3.0.0] - 2026-12-20

### Changed
- **Rebranded to `StudyBibble`** across page title, top app bar, PWA manifest (`public/manifest.webmanifest`), iOS home-screen title, install banner & modal, camera capture modal, AI system prompt, server logs, and documentation (`README.md`, `CHANGELOG.md`).
- Updated Service Worker cache (`public/sw.js`) to `studybibble-v3.0.0`.

### Added
- **Bibble Chat History (Local + Firestore Sync):**
  - Conversations with Bibble automatically save locally and sync to owner-scoped Firestore `chatSessions` (`firestore.rules`, `src/firebase.js`) when signed in with Google.
  - Browse, resume, start fresh, or delete past study chats from both the collapsible **History drawer** inside Talk to Bibble and the **Bibble chat history** card in the Progress tab.
- **Save Bibble Replies to Flashcards + 1-Tap Copy:**
  - Compact **Copy** and **Save card** actions beneath every Bibble AI reply turn explanations into flip-to-review flashcards saved in **Progress → Saved Bibble flashcards**.
- **Interactive 118-Element Periodic Table (`src/data/periodicTable.js`):**
  - Added as a dedicated 3rd segment in **Tools** (`Calculators (12)` | `Periodic Table` | `Formulas`) with unified search, category filter chips, full IUPAC atomic mass, electron configuration, phase, and 1-tap **Use in Molar Mass** & **Ask Bibble** actions.
- **Chemical Equation Balancer & `%` Yield Calculator (`src/lib/calculators.js`):**
  - 12th ChemE calculator featuring an exact rational Gaussian-elimination stoichiometric equation balancer (handles redox reactions, parentheses, and hydrates) plus a `% Yield` calculator mode.
- **Exam & Lab Deadline Countdown:**
  - Track upcoming exams, quizzes, lab reports, and assignments with live `"Today!"`, `"Tomorrow!"`, and `"X days left"` badges on both **Home** and **Progress**.
- **Starlight Night Mode (`#themeToggleBtn`):**
  - Moon/Sun button in the top app bar toggles a soft Fairytopia deep-plum dark theme persisted in `localStorage`.
- **Bibble Bestie Badge (`src/lib/progressStore.js`):**
  - Earn the `Bibble Bestie` badge by asking Bibble 5+ study questions or saving 2+ chat sessions.

---

## [2.3.2] - 2026-12-20

### Added
- **Camera Photo Capture Button Beside Attach File (`index.html`, `src/main.js`, `src/styles.css`, `src/lib/icons.js`):**
  - Added a Camera icon button (`#chatCameraBtn`) right beside the paperclip attach button in Talk to Bibble.
  - Opens the native rear camera (`capture="environment"`) directly on mobile phones and a live webcam capture modal with **Snap photo** on desktop (with automatic fallback to photo picker).
  - Automatically compresses high-resolution camera photos to lightweight JPEG (max 1600px) in-browser so 12MP phone shots upload fast and reliably for Bibble to read and solve.

### Removed
- Removed the **Gemini API Key** icon button and key drawer from Talk to Bibble so the chat header stays clean and distraction-free.
- Bumped Service Worker cache (`public/sw.js`) to `bibble-bet-app-v2.3.2`.

---

## [2.3.1] - 2026-12-20

### Fixed
- **Eliminated all remaining `$` / `$$` LaTeX signs in Talk to Bibble output (`src/main.js`, `server.js`):**
  - Added handling for multiline `$...$` blocks, backtick-wrapped `` `$...$` `` formulas, inline `$$...$$` inside bullet lists, escaped `\$`, and orphaned LaTeX `$` delimiters (while preserving real currency amounts like `$10`).
  - Strengthened the Gemini system prompt to strictly output clean Unicode formulas instead of `$` / `$$` LaTeX.
- Removed `"GEMINI AI"` from the Home dashboard Bibble hero header (`BIBBLE'S CORNER`) and cleaned up the Talk header subtitle.
- Bumped Service Worker cache (`public/sw.js`) to `bibble-bet-app-v2.3.1`.

---

## [2.3.0] - 2026-12-20

### Added
- **Upload Files & Images Inside Talk to Bibble (`index.html`, `src/main.js`, `server.js`, `src/styles.css`):**
  - Added a paperclip attach button inside the **Talk to Bibble** chat input bar supporting **PDF, DOCX, TXT, MD, CSV, JSON** (extracted in-browser via `src/lib/extractText.js`) and **PNG, JPG, WEBP** photos/screenshots (multimodal Gemini `inlineData`).
  - Added a removable attachment preview chip above the chat input and file/thumbnail badges inside sent chat bubbles so students can ask Bibble to solve, explain, or summarize uploaded files and problem photos directly.

### Fixed
- **Clean Chemistry & Math Formatting in Talk to Bibble (`src/main.js`, `src/styles.css`, `server.js`):**
  - Converted raw LaTeX output (`$$...$$`, `$...$`, `\text{...}`, `\ce{...}`, `\frac{a}{b}`, `\rightarrow`, `_{12}`, `^{2+}`) into crisp styled equation cards, real HTML subscripts/superscripts (`6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂`), and clean Unicode math symbols.
  - Rendered Markdown headings (`### ...`), horizontal rules, and fenced code blocks cleanly instead of showing literal `###`.
  - Updated Gemini system prompt to prefer clean Unicode chemistry/math notation directly.
  - Bumped Service Worker cache (`public/sw.js`) to `bibble-bet-app-v2.3`.

---

## [2.2.1] - 2026-12-20

### Fixed
- Upgraded **Talk to Bibble** Gemini AI backend (`server.js`) and client (`src/main.js`) from deprecated `gemini-2.5-flash` to **`gemini-3.5-flash-lite`** with automatic fallback to `gemini-flash-latest` / `gemini-flash-lite-latest`.
- Activated `GEMINI_API_KEY` on Cloud Run (`bibble-bet-reviewer`) so every user on `https://bibble-cheme-hub.cloud.run` gets instant Gemini AI answers inside the floating Bibble window.
- Bumped Service Worker cache (`public/sw.js`) to `bibble-bet-app-v2.2.1`.

---

## [2.2.0] - 2026-12-20

### Added
- **Gemini AI Inside Talk to Bibble (`server.js`, `src/main.js`, `index.html`, `src/styles.css`):**
  - Powered the existing **Talk to Bibble** window with **Gemini 2.5 Flash** (`POST /api/chat`, `GET /api/chat/status`) so Bibble can answer **any question** (ChemE, chemistry, calculus, physics, AutoCAD, essays, Tagalog/Taglish/English, general knowledge) with multi-turn memory and automatic awareness of the active term, subject, and uploaded study notes.
  - Upgraded desktop (`≥1024px`) from a fixed right column to a **floating Bibble AI chat window** toggled by the bottom-right floating 3D Bibble button, complete with a visible **`×` Close button**, **`Escape` key** shortcut, and backdrop dismiss.
  - Added **New Chat** (`refresh`) and **AI Key** (`keyRound`) buttons in the Talk header with a collapsible optional Google AI Studio key drawer (stored only in browser `localStorage`) so full Gemini AI works even on static hosting or without a server key, alongside graceful offline ChemE solver fallback and safe Markdown formatting (bold, inline code/formulas, bullet & numbered lists).
- **Bibble × Chemical Engineering Theme Animations (`src/styles.css`, `index.html`, `src/main.js`):**
  - Rising translucent pastel ChemE bubbles, floating benzene-ring SVG, and Erlenmeyer flask silhouettes inside the Berry Hero card.
  - Animated **bubbling Erlenmeyer flask** thinking indicator while Bibble mixes up a Gemini AI response.
  - Rotating atomic orbital accent + reagent flash on the Calculator Berry Result card, iridescent liquid shimmer on mastery progress bars, floating Bibble hover + pastel aura ring on the FAB, squash-and-stretch Bibble poke hops, and 60fps pastel berry/hexagon/sparkle celebration particle bursts on correct quiz answers, calculator solves, and Bibble pokes (fully respecting `prefers-reduced-motion`).
- **12-Voice Authentic Fairytopia Bibble Audio Engine (`src/lib/bibbleVoice.js`):**
  - Rebuilt Web Audio synthesis with a parallel 3-formant vocal tract (F1/F2/F3), vowel shaping, rolled tongue-trill AM, lip-pop plosives, and subtle pitch jitter for 12 distinct *Fairytopia* / *Mermaidia*-inspired voice reactions across every touch (`tap` 3-variant cycle, `hmp`, `giggle`, `celebrate` "yip-a-loo!", `side_eye` "eh-eh-eh!", `chatter`, `curious` bubbling flask, `sparkle`, `berry` "nom-nom-yip!", `panic` Mermaidia opera vibrato, `sleepy` purr-sigh, and a hidden Mermaidia deep voice-berry Easter egg when poking Bibble).

### Changed
- Bumped Service Worker cache (`public/sw.js`) to `bibble-bet-app-v2.2`.

---

## [2.1.0] - 2026-12-20

### Added
- **Free Firebase Hosting setup:** `firebase.json` (serves `dist/`, SPA rewrite, `sw.js` no-cache, long-cache `/assets`), `npm run build:firebase` and `npm run deploy:firebase`. Deploy steps are in the README.
- `npm run check-links` script for `scripts/check-links.mjs` (verified `81/81` links HTTP 200).

### Changed
- Upload & Study reads PDF (`pdfjs-dist`) and DOCX (`mammoth`) files in the browser (`src/lib/extractText.js`) instead of calling the server's `/api/extract-resource`, so the app needs no server. The PDF and DOCX libraries load only when a file is picked.
- Firebase Hosting builds use the existing `bibble-bet-db` Firestore database (free under the project's AI shared quota), and `firebase deploy` sends `firestore.rules` to that database.
- Bumped Service Worker cache (`public/sw.js`) to `bibble-bet-app-v2.1`.

### Fixed
- Firestore rules now accept First Term (`term: 'first'`) uploads, reviewers and quiz attempts; deployed live to `bibble-bet-db`.
- Floating Bibble button no longer covers quiz answers, calculator results or sticky action buttons: it hides on Practice and sub-screens on phones, and a **Talk** icon in the top bar opens the chat from every screen.
- Tab screens get extra bottom space so the last card scrolls clear of the floating Bibble button.
- Resource cards: the "Report broken link" flag sits in the card corner instead of wrapping onto its own row.
- Subjects: removed the units chip that repeated the "SY 2627 · 16 Units (+3 NSTP)" line.

---

## [2.0.0] - 2026-12-20

### Added
- **Native Mobile-First App Shell & Design System (`390×844` → Desktop `≥1024px`):**
  - Real Google Fonts **Fredoka** (display headings) + **Nunito** (body text) with monospace reserved for chemical formulas and calculator readouts.
  - Crisp **Lucide outline SVG icon set** (`src/lib/icons.js`, `1.75px` stroke inside 40px tinted rounded-square tiles) replacing all UI emojis while keeping the exact 18 Fairytopia palette tokens + `#F7D060` pale-yellow hero CTA.
  - **5-Tab Primary Navigation** (`Home`, `Subjects`, `Practice`, `Tools`, `Progress`) rendered as a fixed bottom tab bar on mobile and a `220px` left sidebar on desktop, alongside a centered `720px` reading column and a `350px` docked right **Talk to Bibble** panel on desktop (`≥1024px`).
  - **Floating 56px 3D Bibble FAB** on mobile opening the **Talk to Bibble** bottom sheet, plus a top-bar **Focus Timer** pill opening the study-sprint bottom sheet.
  - Hash routing across all screens and sub-screens (`#home`, `#quest`, `#subjects`, `#subject/<CODE>`, `#upload`, `#reviewer`, `#resources`, `#sim`, `#practice`, `#tools`, `#calc/<ID>`, `#formulas`, `#progress`).
- **First Term TUP BET Curriculum (`src/data/first-term-data.js`):**
  - Added all 6 First Term subjects (`CHET-T` / `CHETL-T`, `FEM-T`, `OTB-T`, `PATHFIT1-T`, `GEC1-T`, `NSTP1-T`) with study packs, `.md` handouts, flashcards, formulas, and quizzes (now **19 total subjects across 3 terms**, 31 formulas, 52 built-in quizzes), displaying `—` cleanly wherever TUP catalog units/prerequisites are unconfirmed.
- **89 Verified Interactive Study Resources (`src/data/all-resources-data.js`) & In-App Simulation Viewer:**
  - Verified all external links via `scripts/check-links.mjs` (`81/81` unique URLs returning HTTP 200), filterable by subject and type, with Lab resources grouped under their parent lecture subject, `~X min` duration pills, Save / Mark Done / Report Broken controls, and an in-app simulation viewer (`#sim`) for PhET, MolView, and Desmos.
- **Daily Quest (`#quest`):** Guided 5-minute 4-step study lesson per term (Bibble's Rule berry card, Worked Example with flow diagram, Bibble's Tip, and 3 practice questions with celebration).
- **Study Feed on Home:** Dismissible/actionable mixed study cards driven by the active term and user progress.
- **Progress Tab (`#progress`):** Totals summary, 28-day 4-week study streak calendar, per-subject mastery progress bars, SVG quiz score history chart, Missed Questions drill launcher, 6 earned/locked badges, and PWA Install App row (`src/lib/progressStore.js`).

### Changed
- Updated official TUP BET curriculum titles and prerequisites (`PATHFIT2-T`, `PATHFIT3-T`, `FMSE-T`, `OCHE131-LEC-T`) to match TUP course sheets.
- Refactored all 11 ChemE/BET calculators into `src/lib/calculators.js` with dedicated sub-screen views (`#calc/<ID>`), presets, and berry gradient result cards.
- Bumped Service Worker cache (`public/sw.js`) to `bibble-bet-app-v2`.

### Fixed
- Positioned the Practice tab's `Check` / `Next question` sticky action bar cleanly above the mobile bottom tab bar (`y: 716..768`) and lifted the Bibble FAB so nothing is occluded on `390×844` phones.
- Aligned desktop sticky `.context-bar`, sidebar, and docked right **Talk to Bibble** panel (`114px` top offset, `calc(100dvh - 114px)`) so the chat input and send button fit completely inside `1280×800` screens.
- Prevented `Flashcards` tab truncation, `Drill` button wrapping, mobile top-bar brand truncation, and duplicate term filter chips in Formula Bank; verified `0` horizontal overflow at `360×800`, `390×844`, and `1280×800`.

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
