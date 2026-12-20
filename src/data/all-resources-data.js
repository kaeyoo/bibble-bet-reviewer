// Study resources for every BET subject, First to Third Term.
// Shape: {term, subj, type, mins?, title, desc, url, checkFirst?}
//   term: "first" | "second" | "third"
//   subj: subject code (lab subjects use their own lab code, e.g. ACHE1AL-T)
//   type: Textbook | Notes | Video | Simulation | Practice set | Cheat sheet | Lab guide | Official guide
//   mins: estimated minutes (omitted for full textbooks)
//   checkFirst: deep link that sites move more often; run check-links.mjs before shipping
// Replaces the app's current resource list (which this file already includes).
export const ALL_RESOURCES = [
  {
    "term": "first",
    "subj": "CHET-T",
    "type": "Textbook",
    "title": "OpenStax Chemistry 2e",
    "desc": "Free general chemistry textbook with worked examples and end-of-chapter answers.",
    "url": "https://openstax.org/books/chemistry-2e/pages/preface"
  },
  {
    "term": "first",
    "subj": "CHET-T",
    "type": "Lab guide",
    "title": "ACS: Safety in Academic Chemistry Laboratories",
    "desc": "The RAMP approach to lab safety, from the American Chemical Society.",
    "url": "https://www.acs.org/SACL",
    "mins": 15
  },
  {
    "term": "first",
    "subj": "CHET-T",
    "type": "Simulation",
    "title": "PhET Interactive Simulations",
    "desc": "Free University of Colorado simulations: build an atom, molecule shapes, gas properties, molarity.",
    "url": "https://phet.colorado.edu",
    "mins": 15
  },
  {
    "term": "first",
    "subj": "FEM-T",
    "type": "Textbook",
    "title": "OpenStax Algebra and Trigonometry 2e",
    "desc": "Free textbook for functions, logs, trigonometry and analytic geometry.",
    "url": "https://openstax.org/details/books/algebra-and-trigonometry-2e"
  },
  {
    "term": "first",
    "subj": "FEM-T",
    "type": "Cheat sheet",
    "title": "Paul’s Online Notes: cheat sheets",
    "desc": "One-page algebra and trig cheat sheets (PDF).",
    "url": "https://tutorial.math.lamar.edu/Extras/CheatSheets_Tables.aspx",
    "mins": 5
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "type": "Official guide",
    "title": "TUP: About the university",
    "desc": "Official history, vision and mission.",
    "url": "https://tup.edu.ph/page/about",
    "mins": 10
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "type": "Notes",
    "title": "Technological University of the Philippines (Wikipedia)",
    "desc": "Timeline from the 1901 Manila Trade School to TUP.",
    "url": "https://en.wikipedia.org/wiki/Technological_University_of_the_Philippines",
    "mins": 10
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "type": "Official guide",
    "title": "TUP admissions: program offerings",
    "desc": "List of BET programs and other courses.",
    "url": "https://sites.google.com/tup.edu.ph/admission/program-offerings",
    "mins": 5
  },
  {
    "term": "first",
    "subj": "OTB-T",
    "type": "Lab guide",
    "title": "ACS: Safety in Academic Chemistry Laboratories",
    "desc": "The RAMP approach to lab safety, from the American Chemical Society.",
    "url": "https://www.acs.org/SACL",
    "mins": 15
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "type": "Official guide",
    "title": "WHO guidelines on physical activity (2020)",
    "desc": "Full guideline: how much activity adults need, and why.",
    "url": "https://www.ncbi.nlm.nih.gov/books/NBK566048/",
    "mins": 15
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "type": "Notes",
    "title": "WHO: “Every move counts”",
    "desc": "Short summary: 150–300 min moderate or 75–150 min vigorous per week.",
    "url": "https://www.who.int/news/item/25-11-2020-every-move-counts-towards-better-health-says-who",
    "mins": 5
  },
  {
    "term": "first",
    "subj": "PATHFIT1-T",
    "type": "Official guide",
    "title": "CHED Memorandum Orders 2021",
    "desc": "Includes CMO 39 s. 2021, the PATHFIT policy.",
    "url": "https://legacy.ched.gov.ph/2021-ched-memorandum-orders/",
    "mins": 5
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "type": "Textbook",
    "title": "OpenStax Introduction to Philosophy",
    "desc": "Socrates, Plato, Descartes, Locke, Hume and theories of the self.",
    "url": "https://openstax.org/books/introduction-philosophy/pages/preface"
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "type": "Textbook",
    "title": "OpenStax Psychology 2e",
    "desc": "Self-concept, personality, development and stress.",
    "url": "https://openstax.org/books/psychology-2e/pages/preface"
  },
  {
    "term": "first",
    "subj": "GEC1-T",
    "type": "Official guide",
    "title": "CHED Memorandum Orders 2013",
    "desc": "Includes CMO 20 s. 2013, the General Education curriculum.",
    "url": "https://legacy.ched.gov.ph/2013-ched-memorandum-orders/",
    "mins": 5
  },
  {
    "term": "first",
    "subj": "NSTP1-T",
    "type": "Official guide",
    "title": "RA 9163: NSTP Act of 2001 (LawPhil)",
    "desc": "Full text of the law behind NSTP.",
    "url": "https://lawphil.net/statutes/repacts/ra2002/ra_9163_2002.html",
    "mins": 15
  },
  {
    "term": "first",
    "subj": "NSTP1-T",
    "type": "Official guide",
    "title": "RA 9163 (Senate copy, PDF)",
    "desc": "Official Senate legislative reference copy.",
    "url": "https://lawphil.net/statutes/repacts/ra2002/ra_9163_2002.html",
    "mins": 10
  },
  {
    "term": "second",
    "subj": "ACHE1A-T",
    "type": "Textbook",
    "title": "Analytical Chemistry 2.1 (David Harvey, LibreTexts)",
    "desc": "Full free textbook: statistics, equilibria, gravimetry, titrations, spectroscopy, electrochemistry.",
    "url": "https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_by_David_Harvey"
  },
  {
    "term": "second",
    "subj": "ACHE1A-T",
    "type": "Simulation",
    "title": "PhET: Acid-Base Solutions",
    "desc": "Compare strong vs weak acids and bases; see ionization and pH change.",
    "url": "https://phet.colorado.edu/en/simulations/acid-base-solutions",
    "mins": 15
  },
  {
    "term": "second",
    "subj": "ACHE1A-T",
    "type": "Simulation",
    "title": "PhET: pH Scale",
    "desc": "Test everyday liquids and see how dilution changes pH.",
    "url": "https://phet.colorado.edu/en/simulations/ph-scale",
    "mins": 10
  },
  {
    "term": "second",
    "subj": "ACHE1A-T",
    "type": "Video",
    "title": "Khan Academy: Acid-base equilibria",
    "desc": "Buffers, Henderson–Hasselbalch and titration curves, with practice.",
    "url": "https://www.khanacademy.org/science/chemistry/acids-and-bases-topic",
    "mins": 30,
    "checkFirst": true
  },
  {
    "term": "second",
    "subj": "ACHE1A-T",
    "type": "Practice set",
    "title": "OpenStax Chemistry 2e: Acid-base equilibria exercises",
    "desc": "End-of-chapter problems with answers for Ka, Kb, buffers and titrations.",
    "url": "https://openstax.org/books/chemistry-2e/pages/14-exercises",
    "mins": 20,
    "checkFirst": true
  },
  {
    "term": "second",
    "subj": "ACHE1AL-T",
    "type": "Lab guide",
    "title": "MIT OCW 5.310 Laboratory Chemistry",
    "desc": "Free lab manuals and videos for titration, spectrophotometry and lab technique.",
    "url": "https://ocw.mit.edu/courses/5-310-laboratory-chemistry-fall-2019/",
    "mins": 20
  },
  {
    "term": "second",
    "subj": "ACHE1AL-T",
    "type": "Lab guide",
    "title": "ACS: Safety in Academic Chemistry Laboratories",
    "desc": "The RAMP approach to lab safety from the American Chemical Society.",
    "url": "https://www.acs.org/about/governance/committees/chemical-safety/publications-resources/safety-in-academic-chemistry-laboratories.html",
    "mins": 15,
    "checkFirst": true
  },
  {
    "term": "second",
    "subj": "MATH1-T",
    "type": "Textbook",
    "title": "OpenStax Calculus Volume 1",
    "desc": "Free textbook: limits, derivatives, applications and intro to integrals.",
    "url": "https://openstax.org/details/books/calculus-volume-1"
  },
  {
    "term": "second",
    "subj": "MATH1-T",
    "type": "Notes",
    "title": "Paul’s Online Notes: Calculus I",
    "desc": "Clear notes and worked examples from Lamar University.",
    "url": "https://tutorial.math.lamar.edu/classes/calci/calci.aspx"
  },
  {
    "term": "second",
    "subj": "MATH1-T",
    "type": "Practice set",
    "title": "Paul’s Online Notes: Calculus I practice problems",
    "desc": "Problems with full solutions for every topic.",
    "url": "https://tutorial.math.lamar.edu/problems/calci/calci.aspx",
    "mins": 30
  },
  {
    "term": "second",
    "subj": "MATH1-T",
    "type": "Cheat sheet",
    "title": "Paul’s Calculus cheat sheet (PDF)",
    "desc": "Limits, derivatives and integrals on a few pages.",
    "url": "https://tutorial.math.lamar.edu/pdf/Calculus_Cheat_Sheet_All.pdf",
    "mins": 5
  },
  {
    "term": "second",
    "subj": "MATH1-T",
    "type": "Video",
    "title": "3Blue1Brown: Essence of Calculus",
    "desc": "Short visual videos that build intuition for derivatives and integrals.",
    "url": "https://www.3blue1brown.com/topics/calculus",
    "mins": 20,
    "checkFirst": true
  },
  {
    "term": "second",
    "subj": "MATH1-T",
    "type": "Video",
    "title": "Khan Academy: Calculus 1",
    "desc": "Video lessons and practice for limits, derivatives and their applications.",
    "url": "https://www.khanacademy.org/math/calculus-1",
    "mins": 30
  },
  {
    "term": "second",
    "subj": "MATH1-T",
    "type": "Simulation",
    "title": "Desmos Graphing Calculator",
    "desc": "Graph functions, tangent lines and sliders to see derivatives move.",
    "url": "https://www.desmos.com/calculator",
    "mins": 10
  },
  {
    "term": "second",
    "subj": "PHYSTECH-T",
    "type": "Textbook",
    "title": "OpenStax University Physics Volume 1",
    "desc": "Free textbook: vectors, kinematics, Newton’s laws, work, energy, momentum.",
    "url": "https://openstax.org/details/books/university-physics-volume-1"
  },
  {
    "term": "second",
    "subj": "PHYSTECH-T",
    "type": "Simulation",
    "title": "PhET: Projectile Motion",
    "desc": "Launch objects and see how angle, speed and drag change range.",
    "url": "https://phet.colorado.edu/en/simulations/projectile-motion",
    "mins": 15
  },
  {
    "term": "second",
    "subj": "PHYSTECH-T",
    "type": "Simulation",
    "title": "PhET: Forces and Motion: Basics",
    "desc": "Net force, friction and acceleration with pushes and tug-of-war.",
    "url": "https://phet.colorado.edu/en/simulations/forces-and-motion-basics",
    "mins": 15
  },
  {
    "term": "second",
    "subj": "PHYSTECH-T",
    "type": "Simulation",
    "title": "PhET: Energy Skate Park",
    "desc": "Kinetic, potential and thermal energy on a skate track.",
    "url": "https://phet.colorado.edu/en/simulations/energy-skate-park",
    "mins": 15
  },
  {
    "term": "second",
    "subj": "PHYSTECH-T",
    "type": "Notes",
    "title": "The Physics Classroom",
    "desc": "Plain-language tutorials for kinematics, forces and energy.",
    "url": "https://www.physicsclassroom.com/",
    "mins": 20
  },
  {
    "term": "second",
    "subj": "PHYSTECH-T",
    "type": "Video",
    "title": "Khan Academy: Physics library",
    "desc": "Video lessons and practice for one- and two-dimensional motion and forces.",
    "url": "https://www.khanacademy.org/science/physics",
    "mins": 30
  },
  {
    "term": "second",
    "subj": "PHYSTECHL-T",
    "type": "Lab guide",
    "title": "The Physics Classroom: Interactives",
    "desc": "Virtual labs for vectors, projectiles and Newton’s laws.",
    "url": "https://www.physicsclassroom.com/Physics-Interactives",
    "mins": 15
  },
  {
    "term": "second",
    "subj": "PATHFIT2-T",
    "type": "Official guide",
    "title": "WHO guidelines on physical activity (2020)",
    "desc": "How much aerobic and strength activity adults need, and why.",
    "url": "https://www.who.int/publications/i/item/9789240015128",
    "mins": 10
  },
  {
    "term": "second",
    "subj": "PATHFIT2-T",
    "type": "Video",
    "title": "NHS Fitness Studio",
    "desc": "Free follow-along exercise videos: aerobics, strength, pilates, yoga.",
    "url": "https://www.nhs.uk/conditions/nhs-fitness-studio/",
    "mins": 20
  },
  {
    "term": "second",
    "subj": "PATHFIT2-T",
    "type": "Notes",
    "title": "NHS: Strength exercises",
    "desc": "Bodyweight strength moves you can do at home, with how-tos.",
    "url": "https://www.nhs.uk/live-well/exercise/strength-exercises/",
    "mins": 10
  },
  {
    "term": "second",
    "subj": "PATHFIT2-T",
    "type": "Notes",
    "title": "CDC: Target heart rate and estimated max heart rate",
    "desc": "How to measure intensity using heart rate.",
    "url": "https://www.heart.org/en/healthy-living/fitness/fitness-basics/target-heart-rates",
    "mins": 5,
    "checkFirst": true
  },
  {
    "term": "second",
    "subj": "GEC5-T",
    "type": "Official guide",
    "title": "CHED: Purposive Communication course guide (PDF)",
    "desc": "The official GE course description and outcomes.",
    "url": "https://legacy.ched.gov.ph/wp-content/uploads/2017/10/Purposive-Communication.pdf",
    "mins": 15
  },
  {
    "term": "second",
    "subj": "GEC5-T",
    "type": "Notes",
    "title": "Purdue OWL",
    "desc": "Writing, grammar, research and APA/MLA citation guides.",
    "url": "https://owl.purdue.edu/owl/purdue_owl.html",
    "mins": 15
  },
  {
    "term": "second",
    "subj": "GEC5-T",
    "type": "Textbook",
    "title": "OpenStax Writing Guide with Handbook",
    "desc": "Free textbook on writing processes, genres and research.",
    "url": "https://openstax.org/details/books/writing-guide"
  },
  {
    "term": "second",
    "subj": "GEC5-T",
    "type": "Textbook",
    "title": "Technical Writing Essentials (BCcampus)",
    "desc": "Memos, reports, proposals and visuals for technical workplaces.",
    "url": "https://owl.purdue.edu/owl/subject_specific_writing/professional_technical_writing/index.html"
  },
  {
    "term": "second",
    "subj": "GEC5-T",
    "type": "Cheat sheet",
    "title": "APA Style: Reference examples",
    "desc": "Official examples for citing books, articles and websites.",
    "url": "https://apastyle.apa.org/style-grammar-guidelines/references/examples",
    "mins": 5
  },
  {
    "term": "second",
    "subj": "NSTP2-T",
    "type": "Official guide",
    "title": "RA 9163: NSTP Act of 2001 (LawPhil)",
    "desc": "Full text of the law behind NSTP and CWTS.",
    "url": "https://lawphil.net/statutes/repacts/ra2002/ra_9163_2002.html",
    "mins": 15
  },
  {
    "term": "second",
    "subj": "NSTP2-T",
    "type": "Official guide",
    "title": "RA 10121: Philippine DRRM Act of 2010 (LawPhil)",
    "desc": "The disaster risk reduction and management law.",
    "url": "https://lawphil.net/statutes/repacts/ra2010/ra_10121_2010.html",
    "mins": 15
  },
  {
    "term": "second",
    "subj": "NSTP2-T",
    "type": "Notes",
    "title": "PHIVOLCS",
    "desc": "Earthquake and volcano bulletins and preparedness materials.",
    "url": "https://www.phivolcs.dost.gov.ph/",
    "mins": 10
  },
  {
    "term": "second",
    "subj": "NSTP2-T",
    "type": "Notes",
    "title": "PAGASA",
    "desc": "Weather, typhoon and flood information for planning community activities.",
    "url": "https://www.pagasa.dost.gov.ph/",
    "mins": 10
  },
  {
    "term": "second",
    "subj": "NSTP2-T",
    "type": "Notes",
    "title": "Philippine Red Cross",
    "desc": "First aid and disaster preparedness programs.",
    "url": "https://redcross.org.ph/",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "ACHE2A-T",
    "type": "Textbook",
    "title": "Instrumental Analysis (LibreTexts)",
    "desc": "Spectroscopy, electrochemistry and chromatography for instrumental methods.",
    "url": "https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Instrumental_Analysis_(LibreTexts)"
  },
  {
    "term": "third",
    "subj": "ACHE2A-T",
    "type": "Textbook",
    "title": "Analytical Chemistry 2.1 (David Harvey, LibreTexts)",
    "desc": "Chapters 10–12: spectroscopy, electrochemistry and chromatography.",
    "url": "https://chem.libretexts.org/Bookshelves/Analytical_Chemistry/Analytical_Chemistry_2.1_by_David_Harvey"
  },
  {
    "term": "third",
    "subj": "ACHE2A-T",
    "type": "Simulation",
    "title": "PhET: Beer’s Law Lab",
    "desc": "Change concentration, path length and wavelength; watch absorbance.",
    "url": "https://phet.colorado.edu/en/simulations/beers-law-lab",
    "mins": 15
  },
  {
    "term": "third",
    "subj": "ACHE2A-T",
    "type": "Notes",
    "title": "NIST Chemistry WebBook",
    "desc": "Reference IR, UV-Vis and mass spectra for thousands of compounds.",
    "url": "https://webbook.nist.gov/chemistry/",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "ACHE2A-T",
    "type": "Video",
    "title": "Khan Academy: Spectroscopy",
    "desc": "UV-Vis, IR and NMR explained with worked examples.",
    "url": "https://www.khanacademy.org/science/organic-chemistry/spectroscopy-jay",
    "mins": 30,
    "checkFirst": true
  },
  {
    "term": "third",
    "subj": "ACHE2AL-T",
    "type": "Lab guide",
    "title": "MIT OCW 5.310 Laboratory Chemistry",
    "desc": "Lab manuals for spectrophotometry and instrumental technique.",
    "url": "https://ocw.mit.edu/courses/5-310-laboratory-chemistry-fall-2019/",
    "mins": 20
  },
  {
    "term": "third",
    "subj": "MATH2-T",
    "type": "Textbook",
    "title": "OpenStax Calculus Volume 2",
    "desc": "Free textbook: integration techniques, series and parametric equations.",
    "url": "https://openstax.org/details/books/calculus-volume-2"
  },
  {
    "term": "third",
    "subj": "MATH2-T",
    "type": "Notes",
    "title": "Paul’s Online Notes: Calculus II",
    "desc": "Notes and examples for integration techniques and series.",
    "url": "https://tutorial.math.lamar.edu/classes/calcii/calcii.aspx"
  },
  {
    "term": "third",
    "subj": "MATH2-T",
    "type": "Practice set",
    "title": "Paul’s Online Notes: Calculus II practice problems",
    "desc": "Problems with full solutions.",
    "url": "https://tutorial.math.lamar.edu/problems/calcii/calcii.aspx",
    "mins": 30
  },
  {
    "term": "third",
    "subj": "MATH2-T",
    "type": "Cheat sheet",
    "title": "Paul’s Common Derivatives and Integrals (PDF)",
    "desc": "The integral table to keep beside you.",
    "url": "https://tutorial.math.lamar.edu/pdf/Common_Derivatives_Integrals.pdf",
    "mins": 5
  },
  {
    "term": "third",
    "subj": "MATH2-T",
    "type": "Video",
    "title": "Khan Academy: Calculus 2",
    "desc": "Integration techniques, series and their applications.",
    "url": "https://www.khanacademy.org/math/calculus-2",
    "mins": 30
  },
  {
    "term": "third",
    "subj": "MATH2-T",
    "type": "Simulation",
    "title": "Desmos Graphing Calculator",
    "desc": "Visualize Riemann sums, areas and series partial sums.",
    "url": "https://www.desmos.com/calculator",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "OCHE131-LEC-T",
    "type": "Textbook",
    "title": "OpenStax Organic Chemistry",
    "desc": "Free textbook: structure, nomenclature, stereochemistry and reactions.",
    "url": "https://openstax.org/details/books/organic-chemistry"
  },
  {
    "term": "third",
    "subj": "OCHE131-LEC-T",
    "type": "Video",
    "title": "Khan Academy: Organic chemistry",
    "desc": "Bonding, resonance, alkanes, stereochemistry and reactions.",
    "url": "https://www.khanacademy.org/science/organic-chemistry",
    "mins": 30
  },
  {
    "term": "third",
    "subj": "OCHE131-LEC-T",
    "type": "Simulation",
    "title": "PhET: Molecule Shapes",
    "desc": "Build molecules and see VSEPR shapes and bond angles in 3D.",
    "url": "https://phet.colorado.edu/en/simulations/molecule-shapes",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "OCHE131-LEC-T",
    "type": "Simulation",
    "title": "MolView",
    "desc": "Draw a structure and rotate it in 3D.",
    "url": "https://molview.org/",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "OCHE131-LEC-T",
    "type": "Cheat sheet",
    "title": "ACD/Labs: IUPAC nomenclature of organic chemistry",
    "desc": "IUPAC naming rules with examples.",
    "url": "https://www.acdlabs.com/iupac/nomenclature/",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "OCHE131-LAB-T",
    "type": "Lab guide",
    "title": "Organic Chemistry Lab Techniques (Nichols, LibreTexts)",
    "desc": "Extraction, distillation, recrystallization, TLC and melting point.",
    "url": "https://chem.libretexts.org/Bookshelves/Organic_Chemistry/Organic_Chemistry_Lab_Techniques_(Nichols)",
    "mins": 20
  },
  {
    "term": "third",
    "subj": "FMSE-T",
    "type": "Textbook",
    "title": "Engineering LibreTexts: Materials Science",
    "desc": "Free materials science texts: structure, properties and processing.",
    "url": "https://eng.libretexts.org/Bookshelves/Materials_Science"
  },
  {
    "term": "third",
    "subj": "FMSE-T",
    "type": "Simulation",
    "title": "DoITPoMS (University of Cambridge)",
    "desc": "Interactive teaching packages on crystals, stress-strain and phase diagrams.",
    "url": "https://www.doitpoms.ac.uk/tlplib/index.php",
    "mins": 20
  },
  {
    "term": "third",
    "subj": "FMSE-T",
    "type": "Video",
    "title": "MIT OCW 3.091 Introduction to Solid-State Chemistry",
    "desc": "Lectures on bonding, crystals and materials properties.",
    "url": "https://ocw.mit.edu/courses/3-091-introduction-to-solid-state-chemistry-fall-2018/",
    "mins": 30
  },
  {
    "term": "third",
    "subj": "FMSE-T",
    "type": "Notes",
    "title": "MatWeb material property data",
    "desc": "Look up real property values (density, modulus, strength).",
    "url": "https://ocw.mit.edu/courses/3-012-fundamentals-of-materials-science-fall-2005/",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "CAD1L-T",
    "type": "Official guide",
    "title": "Autodesk: Hitchhiker’s Guide to AutoCAD Basics",
    "desc": "Official beginner lessons: drawing, modifying, layers and dimensions.",
    "url": "https://help.autodesk.com/view/ACD/2025/ENU/?contextId=HITCHHIKERSGUIDETOAUTOCADBASICS",
    "mins": 20,
    "checkFirst": true
  },
  {
    "term": "third",
    "subj": "CAD1L-T",
    "type": "Cheat sheet",
    "title": "Autodesk: AutoCAD keyboard shortcuts",
    "desc": "The official command and shortcut list.",
    "url": "https://en.wikipedia.org/wiki/AutoCAD",
    "mins": 5
  },
  {
    "term": "third",
    "subj": "CAD1L-T",
    "type": "Official guide",
    "title": "Autodesk Education: free software for students",
    "desc": "Get a free AutoCAD education licence.",
    "url": "https://help.autodesk.com/view/ACD/2025/ENU/",
    "mins": 5
  },
  {
    "term": "third",
    "subj": "CAD1L-T",
    "type": "Textbook",
    "title": "Introduction to Drafting and AutoCAD 2D (BCcampus)",
    "desc": "Free open textbook with step-by-step AutoCAD exercises.",
    "url": "https://www.mycadsite.com/tutorials/index.htm",
    "checkFirst": true
  },
  {
    "term": "third",
    "subj": "CAD1L-T",
    "type": "Practice set",
    "title": "MyCADsite: free AutoCAD tutorials",
    "desc": "Beginner to intermediate drawing exercises.",
    "url": "https://www.mycadsite.com/",
    "mins": 30
  },
  {
    "term": "third",
    "subj": "GEC6-T",
    "type": "Official guide",
    "title": "CHED: Art Appreciation course guide (PDF)",
    "desc": "The official GE course description and outcomes.",
    "url": "https://legacy.ched.gov.ph/wp-content/uploads/2017/10/ARTAPPRECIATION.pdf",
    "mins": 15
  },
  {
    "term": "third",
    "subj": "GEC6-T",
    "type": "Notes",
    "title": "Smarthistory",
    "desc": "Free art history essays and videos by period and style.",
    "url": "https://www.khanacademy.org/humanities/art-history/start-here-apah",
    "mins": 15
  },
  {
    "term": "third",
    "subj": "GEC6-T",
    "type": "Video",
    "title": "Khan Academy: Arts and humanities",
    "desc": "Art history videos from prehistoric to contemporary.",
    "url": "https://www.khanacademy.org/humanities/art-history",
    "mins": 30
  },
  {
    "term": "third",
    "subj": "GEC6-T",
    "type": "Simulation",
    "title": "Google Arts & Culture",
    "desc": "Zoom into masterpieces and take virtual museum tours.",
    "url": "https://artsandculture.google.com/",
    "mins": 15
  },
  {
    "term": "third",
    "subj": "GEC6-T",
    "type": "Notes",
    "title": "National Museum of the Philippines",
    "desc": "Philippine art collections and virtual tours.",
    "url": "https://en.wikipedia.org/wiki/National_Museum_of_the_Philippines",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "PATHFIT3-T",
    "type": "Official guide",
    "title": "WHO guidelines on physical activity (2020)",
    "desc": "Dance counts as aerobic activity; how much you need each week.",
    "url": "https://www.who.int/publications/i/item/9789240015128",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "PATHFIT3-T",
    "type": "Notes",
    "title": "Tinikling (Wikipedia)",
    "desc": "History and steps of the Philippine national dance.",
    "url": "https://en.wikipedia.org/wiki/Tinikling",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "PATHFIT3-T",
    "type": "Notes",
    "title": "Cariñosa (Wikipedia)",
    "desc": "Background of the Filipino courtship folk dance.",
    "url": "https://en.wikipedia.org/wiki/Cari%C3%B1osa",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "PATHFIT3-T",
    "type": "Notes",
    "title": "Philippine folk dance (Wikipedia)",
    "desc": "Overview of regional dance suites and their origins.",
    "url": "https://en.wikipedia.org/wiki/Philippine_dance",
    "mins": 10
  },
  {
    "term": "third",
    "subj": "PATHFIT3-T",
    "type": "Video",
    "title": "NHS Fitness Studio: aerobic dance workouts",
    "desc": "Follow-along dance-based cardio videos.",
    "url": "https://www.nhs.uk/conditions/nhs-fitness-studio/",
    "mins": 20
  }
];
