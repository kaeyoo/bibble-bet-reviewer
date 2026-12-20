// First Term data for Bibble's BET Reviewer.
// Same shapes as the existing Second/Third Term data in the app bundle.
// Values marked "CONFIRM" are unknown: replace them with the numbers from the official curriculum.

// 1) Add as a new key next to `second` and `third` in the terms object:
export const FIRST_TERM = {
  "name": "First Term",
  "heading": "First Term Subjects",
  "unitsBadge": "CONFIRM",
  "announcement": "First Term it is! 6 subjects: Chemistry (Lec & Lab), Foundation Math, Orientation to BET, PATHFIT 1, Understanding the Self, NSTP 1.",
  "quickChips": [
    {
      "label": "Upload notes → Quiz!",
      "text": "open upload"
    },
    {
      "label": "Quiz me!",
      "text": "quiz me"
    },
    {
      "label": "Molar mass of H2SO4",
      "text": "molar mass of H2SO4"
    },
    {
      "label": "Limiting reagent?",
      "text": "Explain limiting reagent"
    },
    {
      "label": "Solve 2x² − 3x − 2 = 0",
      "text": "solve 2x^2 - 3x - 2 = 0"
    },
    {
      "label": "BMI of 60 kg, 1.6 m",
      "text": "BMI 60 kg 1.6 m"
    }
  ],
  "subjects": [
    {
      "code": "CHET-T",
      "short": "Chemistry (CHET)",
      "title": "Chemistry for Engineering Technologists (Lec & Lab)",
      "units": "CONFIRM",
      "prereq": "None",
      "labCode": "CHETL-T",
      "notes": [
        "Matter & Measurement: SI units, unit conversion, significant figures (leading zeros never count), accuracy vs precision.",
        "Atoms & Periodic Table: protons/neutrons/electrons, isotopes, electron configuration, periodic trends (radius, ionization energy, electronegativity).",
        "Bonding & Shape: ionic vs covalent, Lewis structures, VSEPR (NH₃ trigonal pyramidal, H₂O bent, CH₄ tetrahedral), bond polarity.",
        "The Mole & Stoichiometry: n = m/M, balancing equations, limiting reagent, theoretical and percent yield.",
        "Gases & Solutions: PV = nRT, combined gas law, molarity, C₁V₁ = C₂V₂.",
        "Thermochemistry & Lab Safety: q = mcΔT, exo/endothermic, glassware, GHS pictograms and the 16-section Safety Data Sheet."
      ],
      "cards": [
        {
          "q": "What is the limiting reagent?",
          "a": "The reactant that is used up first. It sets the maximum amount of product (theoretical yield)."
        },
        {
          "q": "How many sig figs are in 0.004050?",
          "a": "4. Leading zeros never count; the zero after the 5 does."
        },
        {
          "q": "Volume of 1 mol of ideal gas at 0 °C and 1 atm?",
          "a": "22.4 L (V = nRT/P = 0.08206 × 273.15 / 1)."
        }
      ]
    },
    {
      "code": "FEM-T",
      "short": "Foundation Math (FEM)",
      "title": "CONFIRM full title of FEM-T (math foundation for Calculus 1 and Physics)",
      "units": "CONFIRM",
      "prereq": "None",
      "notes": [
        "Algebra Review: exponents, radicals, factoring (GCF, difference of squares, trinomials), rational expressions.",
        "Equations & Inequalities: linear, quadratic (formula and discriminant), absolute value, interval notation.",
        "Functions: domain and range, composition, inverses, transformations of graphs.",
        "Exponential & Log Functions: log rules, change of base, solving exponential equations.",
        "Trigonometry: radians, unit circle, special angles, identities (sin²θ + cos²θ = 1).",
        "Analytic Geometry: slope, line equations, distance, circles and conics."
      ],
      "cards": [
        {
          "q": "What does the discriminant b² − 4ac tell you?",
          "a": "Positive: 2 real roots. Zero: 1 real root. Negative: no real roots (2 complex)."
        },
        {
          "q": "Change of base formula?",
          "a": "log_b(x) = ln x / ln b."
        },
        {
          "q": "Convert degrees to radians?",
          "a": "Multiply by π/180. Example: 60° = π/3."
        }
      ]
    },
    {
      "code": "OTB-T",
      "short": "Orientation to BET",
      "title": "Orientation to Bachelor of Engineering Technology",
      "units": "2 Units",
      "prereq": "None",
      "notes": [
        "TUP History: 1901 Manila Trade School (Act No. 74) → 1910 PSAT → 1959 PCAT (RA 2237) → 1978 TUP (PD 1518).",
        "Engineer vs Technologist vs Technician: Washington, Sydney and Dublin Accords (International Engineering Alliance).",
        "BET Programs & Careers: what technologists do (apply, operate, test, improve established technology).",
        "Academic Rules: student handbook, grading system, attendance and retention.",
        "Study Skills: SMART goals, time blocking, active recall and spaced repetition.",
        "Safety Culture: RAMP (Recognize, Assess, Minimize, Prepare) for labs and workshops."
      ],
      "cards": [
        {
          "q": "When was the Manila Trade School founded?",
          "a": "1901, through Act No. 74 of the Philippine Commission."
        },
        {
          "q": "Which decree made the school TUP?",
          "a": "Presidential Decree 1518 (June 11, 1978)."
        },
        {
          "q": "Which accord covers engineering technologist programs?",
          "a": "The Sydney Accord. Washington = engineers, Dublin = technicians."
        }
      ]
    },
    {
      "code": "PATHFIT1-T",
      "short": "PATHFIT 1",
      "title": "Movement Competency Training",
      "units": "2 Units",
      "prereq": "None",
      "notes": [
        "Fitness Components: health-related (cardio endurance, strength, muscular endurance, flexibility, body composition) vs skill-related (agility, balance, coordination, power, reaction time, speed).",
        "Fundamental Movement Patterns: squat, hinge, lunge, push, pull, rotate, carry.",
        "Posture & Body Mechanics: neutral spine, bracing, safe lifting.",
        "FITT Principle: Frequency, Intensity, Time, Type.",
        "Fitness Testing: BMI, pre-test and post-test; warm-up and cool-down.",
        "WHO Guidelines: 150–300 min moderate or 75–150 min vigorous per week, plus strength training 2+ days."
      ],
      "cards": [
        {
          "q": "Health-related or skill-related: flexibility?",
          "a": "Health-related. Agility, balance and reaction time are skill-related."
        },
        {
          "q": "What does FITT stand for?",
          "a": "Frequency, Intensity, Time, Type."
        },
        {
          "q": "BMI formula and normal range?",
          "a": "BMI = kg / m². WHO adult normal range is 18.5–24.9."
        }
      ]
    },
    {
      "code": "GEC1-T",
      "short": "Understanding the Self",
      "title": "Understanding the Self",
      "units": "3 Units",
      "prereq": "None",
      "notes": [
        "Philosophical Self: Socrates (know thyself), Plato (reason, spirit, appetite), Descartes (cogito), Locke (memory), Hume (bundle), Kant, Ryle, Merleau-Ponty (embodied).",
        "Sociological & Anthropological Self: Mead’s “I” and “Me”, culture and identity.",
        "Psychological Self: William James (I-self and Me-self), Carl Rogers (real vs ideal self).",
        "Western vs Eastern Self & Filipino Self: individualism vs collectivism, kapwa (Sikolohiyang Pilipino).",
        "Aspects of the Self: physical, sexual, material, spiritual, political and digital self.",
        "Managing the Self: metacognition, goal setting, stress management."
      ],
      "cards": [
        {
          "q": "Who said “I think, therefore I am”?",
          "a": "René Descartes (cogito, ergo sum)."
        },
        {
          "q": "Hume’s view of the self?",
          "a": "A bundle of perceptions; no permanent self beyond experiences."
        },
        {
          "q": "Mead’s “I” vs “Me”?",
          "a": "“I” is the spontaneous self; “Me” is the social self formed from others’ expectations."
        }
      ]
    },
    {
      "code": "NSTP1-T",
      "short": "NSTP 1 (CWTS1)",
      "title": "National Service Training Program 1 (NS1/CWTS1)",
      "units": "(3) Units",
      "prereq": "None",
      "notes": [
        "RA 9163 (NSTP Act of 2001): approved January 23, 2002; runs two semesters.",
        "Three Components: ROTC (military), LTS (literacy and numeracy), CWTS (civic welfare).",
        "Citizenship & Nation Building: values, rights and responsibilities.",
        "Human Rights, Gender Sensitivity & Drug Prevention: RA 9165 (Comprehensive Dangerous Drugs Act).",
        "Environment & Disaster Awareness: preparedness basics leading into NSTP 2.",
        "National Service Reserve Corps: LTS and CWTS graduates (Section 11)."
      ],
      "cards": [
        {
          "q": "What law created NSTP?",
          "a": "RA 9163, the NSTP Act of 2001."
        },
        {
          "q": "The three NSTP components?",
          "a": "ROTC, LTS (Literacy Training Service) and CWTS (Civic Welfare Training Service)."
        },
        {
          "q": "Where do LTS and CWTS graduates go?",
          "a": "The National Service Reserve Corps (Section 11 of RA 9163)."
        }
      ]
    }
  ]
};

// 2) Append to the quiz bank (items shaped {term, subj, q, opts, ans, exp}; ans is the 0-based index):
export const FIRST_TERM_QUIZ = [
  {
    "term": "first",
    "subj": "CHET-T",
    "q": "How many significant figures are in 0.004050?",
    "opts": [
      "4",
      "6",
      "3",
      "2"
    ],
    "ans": 0,
    "exp": "Leading zeros never count; the trailing zero after the 5 does: 4, 0, 5, 0."
  },
  {
    "term": "first",
    "subj": "CHET-T",
    "q": "VSEPR shape of NH₃:",
    "opts": [
      "Trigonal planar",
      "Tetrahedral",
      "Bent",
      "Trigonal pyramidal"
    ],
    "ans": 3,
    "exp": "Four electron domains, one of them a lone pair."
  },
  {
    "term": "first",
    "subj": "CHET-T",
    "q": "Molar mass of H₂SO₄ is about:",
    "opts": [
      "49.0 g/mol",
      "82.1 g/mol",
      "98.1 g/mol",
      "96.1 g/mol"
    ],
    "ans": 2,
    "exp": "2(1.008) + 32.06 + 4(16.00) ≈ 98.1 g/mol."
  },
  {
    "term": "first",
    "subj": "CHET-T",
    "q": "Volume of 1 mol of ideal gas at 0 °C and 1 atm:",
    "opts": [
      "8.31 L",
      "22.4 L",
      "24.5 L",
      "1.00 L"
    ],
    "ans": 1,
    "exp": "V = nRT/P = (0.08206)(273.15)/1 = 22.4 L."
  },
  {
    "term": "first",
    "subj": "CHET-T",
    "q": "25.0 mL of 6.0 M HCl diluted to 150 mL gives:",
    "opts": [
      "1.0 M",
      "0.60 M",
      "36 M",
      "2.5 M"
    ],
    "ans": 0,
    "exp": "C₂ = 6.0 × 25.0 / 150 = 1.0 M."
  },
  {
    "term": "first",
    "subj": "CHET-T",
    "q": "Which bond is the most polar?",
    "opts": [
      "H–Cl",
      "H–Br",
      "H–I",
      "H–F"
    ],
    "ans": 3,
    "exp": "F has the biggest electronegativity difference with H."
  },
  {
    "term": "first",
    "subj": "FEM-T",
    "q": "log₂ 32 =",
    "opts": [
      "16",
      "6",
      "5",
      "4"
    ],
    "ans": 2,
    "exp": "2⁵ = 32."
  },
  {
    "term": "first",
    "subj": "FEM-T",
    "q": "Discriminant of x² + 2x + 5:",
    "opts": [
      "4, two real roots",
      "−16, so no real roots",
      "16, two real roots",
      "0, one real root"
    ],
    "ans": 1,
    "exp": "b² − 4ac = 4 − 20 = −16."
  },
  {
    "term": "first",
    "subj": "FEM-T",
    "q": "sin 30° =",
    "opts": [
      "1/2",
      "√3/2",
      "√2/2",
      "1"
    ],
    "ans": 0,
    "exp": "A special angle worth memorizing."
  },
  {
    "term": "first",
    "subj": "FEM-T",
    "q": "Slope of the line through (1, 2) and (3, 8):",
    "opts": [
      "6",
      "1/3",
      "2",
      "3"
    ],
    "ans": 3,
    "exp": "(8 − 2)/(3 − 1) = 3."
  },
  {
    "term": "first",
    "subj": "FEM-T",
    "q": "π/3 radians in degrees:",
    "opts": [
      "90°",
      "120°",
      "60°",
      "30°"
    ],
    "ans": 2,
    "exp": "π/3 × 180/π = 60°."
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "q": "TUP traces its roots to the Manila Trade School, founded in:",
    "opts": [
      "1978",
      "1901",
      "1910",
      "1959"
    ],
    "ans": 1,
    "exp": "Act No. 74 of the Philippine Commission, 1901."
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "q": "The school became the Technological University of the Philippines through:",
    "opts": [
      "PD 1518 (1978)",
      "RA 2237 (1959)",
      "Act No. 74 (1901)",
      "RA 7722 (1994)"
    ],
    "ans": 0,
    "exp": "Presidential Decree 1518, June 11, 1978."
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "q": "The international accord for engineering technologist programs is the:",
    "opts": [
      "Washington Accord",
      "Dublin Accord",
      "Bologna Accord",
      "Sydney Accord"
    ],
    "ans": 3,
    "exp": "Washington covers engineers; Dublin covers technicians."
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "q": "Compared with an engineer, an engineering technologist mainly focuses on:",
    "opts": [
      "Only theoretical design",
      "Signing and sealing plans",
      "Applying and implementing established technology",
      "Pure scientific research"
    ],
    "ans": 2,
    "exp": "Technologists apply, operate, test and improve existing technology."
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "q": "In RAMP, the “P” stands for:",
    "opts": [
      "Purchase PPE",
      "Prepare for emergencies",
      "Protect equipment",
      "Plan experiments"
    ],
    "ans": 1,
    "exp": "Recognize, Assess, Minimize, Prepare."
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "q": "Which is a health-related fitness component?",
    "opts": [
      "Flexibility",
      "Agility",
      "Reaction time",
      "Coordination"
    ],
    "ans": 0,
    "exp": "The other three are skill-related."
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "q": "In FITT, “I” stands for:",
    "opts": [
      "Interval",
      "Inclusion",
      "Isometric",
      "Intensity"
    ],
    "ans": 3,
    "exp": "Frequency, Intensity, Time, Type."
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "q": "BMI of a 60 kg person who is 1.60 m tall:",
    "opts": [
      "26.0",
      "19.8",
      "23.4",
      "37.5"
    ],
    "ans": 2,
    "exp": "60 / 1.60² = 23.4 kg/m²."
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "q": "WHO recommends adults do moderate activity for at least:",
    "opts": [
      "300 minutes per day",
      "150 minutes per week",
      "60 minutes per week",
      "30 minutes per month"
    ],
    "ans": 1,
    "exp": "150–300 min moderate (or 75–150 min vigorous) each week."
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "q": "Estimated maximum heart rate of a 20-year-old:",
    "opts": [
      "200 bpm",
      "220 bpm",
      "180 bpm",
      "240 bpm"
    ],
    "ans": 0,
    "exp": "220 − 20 = 200 bpm."
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "q": "“I think, therefore I am” is from:",
    "opts": [
      "Plato",
      "David Hume",
      "John Locke",
      "René Descartes"
    ],
    "ans": 3,
    "exp": "Cogito, ergo sum: the thinking self is the one certainty."
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "q": "Who said the self is just a “bundle of perceptions”?",
    "opts": [
      "Socrates",
      "St. Augustine",
      "David Hume",
      "Immanuel Kant"
    ],
    "ans": 2,
    "exp": "Hume found no permanent self beyond experiences."
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "q": "Plato divided the soul into:",
    "opts": [
      "I and Me",
      "Reason, spirit and appetite",
      "Id, ego and superego",
      "Mind, body and spirit"
    ],
    "ans": 1,
    "exp": "Id, ego and superego is Freud."
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "q": "Carl Rogers’ “incongruence” is a gap between:",
    "opts": [
      "Real self and ideal self",
      "Mind and body",
      "I and Me",
      "Self and kapwa"
    ],
    "ans": 0,
    "exp": "A big gap brings anxiety."
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "q": "“Kapwa” in Sikolohiyang Pilipino means:",
    "opts": [
      "Debt of gratitude",
      "Shame",
      "Inner self only",
      "Shared self with others"
    ],
    "ans": 3,
    "exp": "Utang na loob is debt of gratitude; hiya is shame."
  },
  {
    "term": "first",
    "subj": "NSTP1-T",
    "q": "NSTP was established by:",
    "opts": [
      "RA 10121",
      "RA 9165",
      "RA 9163",
      "RA 7077"
    ],
    "ans": 2,
    "exp": "RA 9163 is the NSTP Act of 2001."
  },
  {
    "term": "first",
    "subj": "NSTP1-T",
    "q": "Which NSTP component teaches reading, writing and numeracy?",
    "opts": [
      "NSRC",
      "LTS",
      "CWTS",
      "ROTC"
    ],
    "ans": 1,
    "exp": "Literacy Training Service."
  },
  {
    "term": "first",
    "subj": "NSTP1-T",
    "q": "CWTS stands for:",
    "opts": [
      "Civic Welfare Training Service",
      "Community Work Training Service",
      "Civil Welfare Teaching Service",
      "Citizen Welfare Training System"
    ],
    "ans": 0,
    "exp": "It covers activities for the general welfare of citizens."
  },
  {
    "term": "first",
    "subj": "NSTP1-T",
    "q": "Graduates of CWTS and LTS become part of the:",
    "opts": [
      "Citizen Armed Forces",
      "Philippine National Police",
      "Sangguniang Kabataan",
      "National Service Reserve Corps"
    ],
    "ans": 3,
    "exp": "Section 11 of RA 9163."
  }
];

// 3) Append to the formula bank (items shaped {subj, name, expr, tip}):
export const FIRST_TERM_FORMULAS = [
  {
    "subj": "CHET-T",
    "name": "Moles from mass",
    "expr": "n = m / M",
    "tip": "M = molar mass in g/mol."
  },
  {
    "subj": "CHET-T",
    "name": "Ideal Gas Law",
    "expr": "PV = nRT",
    "tip": "R = 8.314 J/(mol·K) = 0.08206 L·atm/(mol·K). T in kelvin."
  },
  {
    "subj": "CHET-T",
    "name": "Combined Gas Law",
    "expr": "P₁V₁/T₁ = P₂V₂/T₂",
    "tip": "Temperatures in kelvin."
  },
  {
    "subj": "CHET-T",
    "name": "Percent Yield",
    "expr": "% yield = (actual / theoretical) × 100",
    "tip": "Theoretical yield comes from the limiting reagent."
  },
  {
    "subj": "CHET-T",
    "name": "Heat",
    "expr": "q = mcΔT",
    "tip": "Water c = 4.184 J/(g·°C)."
  },
  {
    "subj": "FEM-T",
    "name": "Quadratic Formula",
    "expr": "x = [−b ± √(b² − 4ac)] / 2a",
    "tip": "The discriminant b² − 4ac tells how many real roots."
  },
  {
    "subj": "FEM-T",
    "name": "Slope & Point-Slope",
    "expr": "m = (y₂ − y₁)/(x₂ − x₁);  y − y₁ = m(x − x₁)",
    "tip": ""
  },
  {
    "subj": "FEM-T",
    "name": "Log Rules",
    "expr": "log(ab) = log a + log b;  log(aⁿ) = n·log a",
    "tip": "Change of base: log_b x = ln x / ln b."
  },
  {
    "subj": "FEM-T",
    "name": "Pythagorean Identity",
    "expr": "sin²θ + cos²θ = 1",
    "tip": ""
  },
  {
    "subj": "FEM-T",
    "name": "Circle",
    "expr": "(x − h)² + (y − k)² = r²",
    "tip": "Centre (h, k), radius r."
  },
  {
    "subj": "OTB-T",
    "name": "SMART Goals",
    "expr": "Specific · Measurable · Achievable · Relevant · Time-bound",
    "tip": ""
  },
  {
    "subj": "OTB-T",
    "name": "RAMP Lab Safety",
    "expr": "Recognize · Assess · Minimize · Prepare",
    "tip": "ACS lab-safety framework."
  },
  {
    "subj": "PATHFIT1-T",
    "name": "BMI",
    "expr": "BMI = mass (kg) / height (m)²",
    "tip": "WHO adults: <18.5 under, 18.5–24.9 normal, 25–29.9 over, 30+ obese."
  },
  {
    "subj": "PATHFIT1-T",
    "name": "Max Heart Rate",
    "expr": "HRmax ≈ 220 − age",
    "tip": ""
  },
  {
    "subj": "PATHFIT1-T",
    "name": "FITT Principle",
    "expr": "Frequency · Intensity · Time · Type",
    "tip": "Plan any exercise program with it."
  }
];

// 4) Append to the study resources list (items shaped {term, subj, title, desc, url}):
export const FIRST_TERM_RESOURCES = [
  {
    "term": "first",
    "subj": "CHET-T",
    "title": "OpenStax Chemistry 2e",
    "desc": "Free general chemistry textbook with worked examples and end-of-chapter answers.",
    "url": "https://openstax.org/books/chemistry-2e/pages/preface"
  },
  {
    "term": "first",
    "subj": "CHET-T",
    "title": "ACS: Safety in Academic Chemistry Laboratories",
    "desc": "The RAMP approach to lab safety, from the American Chemical Society.",
    "url": "https://www.acs.org/SACL"
  },
  {
    "term": "first",
    "subj": "CHET-T",
    "title": "PhET Interactive Simulations",
    "desc": "Free University of Colorado simulations: build an atom, molecule shapes, gas properties, molarity.",
    "url": "https://phet.colorado.edu"
  },
  {
    "term": "first",
    "subj": "FEM-T",
    "title": "OpenStax Algebra and Trigonometry 2e",
    "desc": "Free textbook for functions, logs, trigonometry and analytic geometry.",
    "url": "https://openstax.org/details/books/algebra-and-trigonometry-2e"
  },
  {
    "term": "first",
    "subj": "FEM-T",
    "title": "Paul’s Online Notes: cheat sheets",
    "desc": "One-page algebra and trig cheat sheets (PDF).",
    "url": "https://tutorial.math.lamar.edu/Extras/CheatSheets_Tables.aspx"
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "title": "TUP: About the university",
    "desc": "Official history, vision and mission.",
    "url": "https://tup.edu.ph/page/about"
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "title": "Technological University of the Philippines (Wikipedia)",
    "desc": "Timeline from the 1901 Manila Trade School to TUP.",
    "url": "https://en.wikipedia.org/wiki/Technological_University_of_the_Philippines"
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "title": "TUP admissions: program offerings",
    "desc": "List of BET programs and other courses.",
    "url": "https://sites.google.com/tup.edu.ph/admission/program-offerings"
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "title": "ACS: Safety in Academic Chemistry Laboratories",
    "desc": "The RAMP approach to lab safety, from the American Chemical Society.",
    "url": "https://www.acs.org/SACL"
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "title": "WHO guidelines on physical activity (2020)",
    "desc": "Full guideline: how much activity adults need, and why.",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK566048/"
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "title": "WHO: “Every move counts”",
    "desc": "Short summary: 150–300 min moderate or 75–150 min vigorous per week.",
    "url": "https://www.who.int/news/item/25-11-2020-every-move-counts-towards-better-health-says-who"
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "title": "CHED Memorandum Orders 2021",
    "desc": "Includes CMO 39 s. 2021, the PATHFIT policy.",
    "url": "https://legacy.ched.gov.ph/2021-ched-memorandum-orders/"
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "title": "OpenStax Introduction to Philosophy",
    "desc": "Socrates, Plato, Descartes, Locke, Hume and theories of the self.",
    "url": "https://openstax.org/books/introduction-philosophy/pages/preface"
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "title": "OpenStax Psychology 2e",
    "desc": "Self-concept, personality, development and stress.",
    "url": "https://openstax.org/books/psychology-2e/pages/preface"
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "title": "CHED Memorandum Orders 2013",
    "desc": "Includes CMO 20 s. 2013, the General Education curriculum.",
    "url": "https://legacy.ched.gov.ph/2013-ched-memorandum-orders/"
  },
  {
    "term": "first",
    "subj": "NSTP1-T",
    "title": "RA 9163: NSTP Act of 2001 (LawPhil)",
    "desc": "Full text of the law behind NSTP.",
    "url": "https://lawphil.net/statutes/repacts/ra2002/ra_9163_2002.html"
  },
  {
    "term": "first",
    "subj": "NSTP1-T",
    "title": "RA 9163 (Senate copy, PDF)",
    "desc": "Official Senate legislative reference copy.",
    "url": "https://ldr.senate.gov.ph/sites/default/files/2024-04/RA9163.pdf"
  }
];

// 5) Merge into the per-subject extras map (keyed by subject code: extraCards, workedProblems):
export const FIRST_TERM_EXTRAS = {
  "CHET-T": {
    "extraCards": [
      {
        "q": "VSEPR shape of NH₃?",
        "a": "Trigonal pyramidal: four electron domains, one of them a lone pair."
      },
      {
        "q": "How many sections does a GHS Safety Data Sheet have?",
        "a": "16 standard sections."
      },
      {
        "q": "Specific heat of water?",
        "a": "c = 4.184 J/(g·°C). Use it in q = mcΔT."
      }
    ],
    "workedProblems": [
      {
        "title": "Limiting Reagent",
        "problem": "4.00 g H₂ reacts with 16.0 g O₂ (2H₂ + O₂ → 2H₂O). How much water forms?",
        "steps": [
          "Moles: H₂ = 4.00 / 2.016 = 1.98 mol; O₂ = 16.0 / 32.00 = 0.500 mol.",
          "O₂ needs 2 × 0.500 = 1.00 mol H₂, and 1.98 mol is available, so O₂ is limiting.",
          "Water = 2 × 0.500 = 1.00 mol × 18.02 g/mol = 18.0 g H₂O."
        ]
      },
      {
        "title": "Combined Gas Law",
        "problem": "A gas at 1.00 atm, 2.00 L and 300 K is heated to 450 K and compressed to 1.50 L. Find the new pressure.",
        "steps": [
          "Rearrange P₁V₁/T₁ = P₂V₂/T₂ to P₂ = P₁ × (V₁/V₂) × (T₂/T₁).",
          "P₂ = 1.00 × (2.00 / 1.50) × (450 / 300).",
          "P₂ = 1.00 × 1.333 × 1.5 = 2.00 atm."
        ]
      }
    ]
  },
  "FEM-T": {
    "extraCards": [
      {
        "q": "sin 30°, cos 60°, tan 45°?",
        "a": "1/2, 1/2 and 1."
      },
      {
        "q": "Inverse of f(x) = eˣ?",
        "a": "f⁻¹(x) = ln x."
      }
    ],
    "workedProblems": [
      {
        "title": "Exponential Equation",
        "problem": "Solve 3^(2x) = 81.",
        "steps": [
          "Write 81 as a power of 3: 81 = 3⁴.",
          "Equal bases, so equal exponents: 2x = 4.",
          "x = 2."
        ]
      },
      {
        "title": "Quadratic by Formula",
        "problem": "Solve 2x² − 3x − 2 = 0.",
        "steps": [
          "a = 2, b = −3, c = −2. Discriminant = 9 + 16 = 25.",
          "x = (3 ± 5) / 4.",
          "x = 2 or x = −1/2."
        ]
      }
    ]
  },
  "OTB-T": {
    "extraCards": [
      {
        "q": "What does RAMP stand for?",
        "a": "Recognize hazards, Assess risks, Minimize risks, Prepare for emergencies."
      },
      {
        "q": "What makes a goal SMART?",
        "a": "Specific, Measurable, Achievable, Relevant, Time-bound."
      }
    ]
  },
  "PATHFIT1-T": {
    "extraCards": [
      {
        "q": "Estimated max heart rate?",
        "a": "HRmax ≈ 220 − age."
      },
      {
        "q": "Main pattern in a deadlift?",
        "a": "The hip hinge: bend at the hips with a neutral spine."
      }
    ]
  },
  "GEC1-T": {
    "extraCards": [
      {
        "q": "Rogers’ incongruence?",
        "a": "A gap between real self and ideal self, which causes anxiety."
      },
      {
        "q": "What is kapwa?",
        "a": "Shared self or shared identity with others, the core of Sikolohiyang Pilipino."
      }
    ]
  },
  "NSTP1-T": {
    "extraCards": [
      {
        "q": "How long is NSTP?",
        "a": "Two semesters (one academic year)."
      }
    ]
  }
};
