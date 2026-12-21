# Bibble sprite image prompts (for the Antigravity / Neon agent)

## How to run these

Paste this whole file into Antigravity and say:

"Generate each sprite below with your image tool. Use `public/sprites/bibble_welcome_flask.png` and `public/sprites/bibble_thinking_goggles.png` as the character and style reference for every image. Make them one at a time. Save each to `public/sprites/` with the exact file name, as a 512x512 transparent PNG (also export a WebP under 120 KB). After each one, compare it side by side with the reference sprites. If it fails the 'Same Bibble' check, regenerate it before moving on."

## Style lock (include with every prompt)

Use the same character as the reference images: Bibble, a small round fuzzy fairy creature, rendered in the same soft 3D animated-film style.

- **Fur:** plush, fluffy, pale aqua-blue fur all over (about #8FC9D4), soft and slightly glowing at the edges.
- **Hair:** a big fluffy tuft of orchid-pink and lavender hair on top of the head (about #DF88E1).
- **Body:** round belly with soft violet-purple spots (about #A77AC0), short stubby arms with tiny 3-finger hands, short legs with rounded violet feet.
- **Face:** big round deep-blue eyes with long lashes and a white highlight, small pink triangle nose, small furry pointed ears on the sides of the head.
- **Wings:** two small translucent, iridescent fairy wings on the back, pale pink-lilac.
- **Light and framing:** soft, even studio lighting from the front left, gentle ambient occlusion, no harsh shadows. Full body, centered, facing the viewer or at a slight three-quarter angle, about 8% empty padding around the character.
- **Output:** transparent background. No ground shadow, no floor, no scenery, no text, no watermark, no border.
- **Props:** small, cute, simple, in the same soft 3D style, with pastel colors that match the palette.
- **Avoid:** realistic animal anatomy, human body proportions, extra fingers or limbs, a different face shape, harsh outlines, a flat 2D cartoon style, an anime style, dark or gritty lighting, and any background.

## Same Bibble check (every image must pass)

- The face, eyes, nose, ears and hair tuft look the same as in the reference.
- Fur is aqua-blue, the spots are violet, the feet are violet and the wings are small.
- It is the same soft 3D render, full body, with a transparent background.
- The props are small, and never bigger than Bibble's body.

---

## Group 1. Periodic table hosts by category (element pop-up fallback)

1. `bibble_balloon_float.png`: Bibble floating in the air with its eyes half-closed in a sleepy, relaxed smile. It holds the string of a round pastel lavender party balloon above its head, and its feet dangle. Calm and dreamy. For noble gases.
2. `bibble_spark_startled.png`: Bibble jumping back in surprise, eyes wide, mouth open in a small "O", hair tuft puffed up. A tiny cute orange-yellow spark or flame pops in front of it. Arms up, one foot lifted. For alkali metals.
3. `bibble_magnifier_detective.png`: Bibble leaning forward with one eye squinting suspiciously, peering through a round brass-and-glass magnifying glass held in one hand. A playful sleuth expression. For halogens.
4. `bibble_metal_ingot.png`: Bibble standing proudly with a big smile, holding up a small shiny silver-gray metal bar in both hands above its chest, with a tiny pastel wrench tucked under one arm. For transition and post-transition metals.
5. `bibble_crystal_gaze.png`: Bibble holding a glittering faceted lilac-and-aqua crystal in both hands, looking at it in amazement with sparkling eyes and an open smile. Small light glints come off the crystal. For metalloids.
6. `bibble_leaf_breath.png`: Bibble taking a deep happy breath with its eyes closed and cheeks puffed. A small green leaf floats beside it and three tiny clear bubbles rise up. Fresh and calm. For nonmetals.
7. `bibble_chalk_bones.png`: Bibble holding a white chalk stick like a pointer and giving a cheerful wink, with a tiny milk-bottle charm hanging from a ribbon around its waist. For alkaline earth metals.
8. `bibble_stardust_sparkle.png`: Bibble twirling happily on one foot with its arms out, surrounded by small pastel golden and pink sparkles and star dust. Joyful. For lanthanides.
9. `bibble_glow_vial.png`: Bibble with a nervous, toothy grin and sweat-drop eyebrows, holding a small glass vial of softly glowing green liquid at arm's length with both hands. Cautious, still cute. For actinides and radioactive elements.
10. `bibble_atom_hug.png`: Bibble happily hugging a big cute atom model about the size of its body: a soft pink nucleus with three pastel aqua orbit rings and little electron balls. Eyes closed in a warm smile. Default and loading state.

## Group 2. Virtual Lab assistant

11. `bibble_lab_coat.png`: Bibble wearing a tiny white lab coat with rolled sleeves and clear safety goggles over its eyes, giving a confident thumbs up. Ready for the lab. Lab home and intro.
12. `bibble_burette_titration.png`: Bibble in goggles, carefully turning the tap of a tall glass burette with one hand while watching a small conical flask of pale pink liquid below. Concentrating, tongue slightly out. Titration steps.
13. `bibble_pouring_beaker.png`: Bibble in goggles, carefully pouring clear aqua liquid from a small glass beaker into a graduated cylinder, eyes focused at the liquid level. Measuring steps.
14. `bibble_safety_stop.png`: Bibble in goggles holding up one hand in a friendly "stop" gesture, with a serious but cute face and a small yellow warning triangle sign in the other hand. Safety mistakes and warnings.
15. `bibble_lab_success.png`: Bibble in a lab coat and goggles pushed up on its head, cheering with both arms up, holding a glowing pink flask in one hand. Small sparkles around it. Experiment complete.

## Group 3. Dashboard, levels and study

16. `bibble_trophy_levelup.png`: Bibble holding up a small shiny golden trophy with both hands, eyes shining, big open smile, a few pastel confetti pieces around it. Level up and badge earned.
17. `bibble_streak_lantern.png`: Bibble proudly holding a small round lantern with a warm, cute orange flame inside, smiling. For the study streak.
18. `bibble_study_books.png`: Bibble sitting on a small stack of three pastel books, reading an open book in its lap with a pencil behind its ear, focused and calm. Focus timer and study time.
19. `bibble_flashcards_fan.png`: Bibble holding a fan of five small pastel flashcards in one hand like playing cards, and pointing at one with the other hand, with a curious smile. Smart flashcards and due cards.
20. `bibble_exam_clock.png`: Bibble holding a round pastel alarm clock, looking determined with a small confident smile and a tiny pencil in its other hand. Exam prep and mock exams.

## Group 4. App states

21. `bibble_telescope_search.png`: Bibble looking through a small pastel brass telescope, one eye closed, curious expression. Global search.
22. `bibble_nap_book.png`: Bibble curled up asleep on an open oversized book, with a tiny "z" floating above. Empty states ("nothing here yet").
23. `bibble_unplugged_confused.png`: Bibble holding an unplugged cute cable in each hand, head tilted, confused and puzzled. Offline and error states.

## Group 5. Element sprites: Bibble holding each element (118)

Every element gets its own Bibble, holding something that shows what that element really looks like. The pop-up shows this image (Part B).

### Template prompt (fill in the prop and expression from the table)

"Using the style lock above: Bibble, full body, standing and facing the viewer, with a {expression}. It holds {prop} in front of its chest with both hands, so the object is clearly visible and takes up about a quarter of the image. The object is small, simple and cute, but true to what the real element looks like (color, shine, state). No text, letters, numbers or symbols written anywhere; the app adds the element symbol as a badge. Transparent background."

### Rules for all 118

- **Same base pose** for all of them, so they feel like one set: Bibble standing, both hands holding the object at chest height. Only the object, the expression and small details change. Generate them from the same reference sprite.
- **Safe handling only.** Reactive, toxic or radioactive elements are always inside a sealed jar, ampoule or shielded capsule, never touching Bibble's fur. Alkali metals sit in oil. The only bare-handed exception is gallium (it really does melt in your hand and is low hazard).
- **No glowing green "toxic goo" clichés.** Show radioactive elements as sealed capsules with a soft glow, and uranium as uranium glass under UV, as in the table.
- **Output:** 384x384 transparent WebP, under 40 KB each, saved to `public/sprites/elements/` with the file name from the table.
- **Work in batches by category** (noble gases, alkali metals, and so on). After each batch, put the images side by side with the reference sprite and redo any that fail the "Same Bibble" check or show the wrong object.

### The 118 elements

| Z | Symbol | Element | File | Bibble holds | Expression | Animation in the pop-up |
|---|---|---|---|---|---|---|
| 1 | H | Hydrogen | `bibble-el-001-h.webp` | a small sealed glass sphere filled with invisible gas that glows a soft pink-violet | curious, delighted smile | soft glow pulse |
| 2 | He | Helium | `bibble-el-002-he.webp` | a floating pale-peach party balloon on a string | calm, dreamy smile | gentle float |
| 3 | Li | Lithium | `bibble-el-003-li.webp` | a small jar of clear oil with a soft silvery-gray metal chunk inside | excited but careful, eyebrows raised | shine sweep |
| 4 | Be | Beryllium | `bibble-el-004-be.webp` | a thin steel-gray metal disc | cheerful wink | shine sweep |
| 5 | B | Boron | `bibble-el-005-b.webp` | a lumpy dark brown-black crystalline chunk | amazed, sparkling eyes | shine sweep |
| 6 | C | Carbon | `bibble-el-006-c.webp` | a sparkling clear diamond in one hand and a dark gray graphite pencil lead in the other | curious, delighted smile | sparkles |
| 7 | N | Nitrogen | `bibble-el-007-n.webp` | a small silver thermos flask with frosty white vapor curling out of the top | curious, delighted smile | cold vapor drift |
| 8 | O | Oxygen | `bibble-el-008-o.webp` | a small glass dewar of pale blue liquid oxygen with a little cold vapor | curious, delighted smile | cold vapor drift |
| 9 | F | Fluorine | `bibble-el-009-f.webp` | a sealed glass bulb with a faint pale-yellow gas and a small warning tag | curious, slightly suspicious look | soft glow pulse |
| 10 | Ne | Neon | `bibble-el-010-ne.webp` | a glowing orange-red neon glass tube bent into a small heart shape | calm, dreamy smile | soft glow pulse |
| 11 | Na | Sodium | `bibble-el-011-na.webp` | a small jar of oil holding a soft silvery cube with a freshly cut shiny face | excited but careful, eyebrows raised | shine sweep |
| 12 | Mg | Magnesium | `bibble-el-012-mg.webp` | a curled shiny silver ribbon of magnesium | cheerful wink | shine sweep |
| 13 | Al | Aluminium | `bibble-el-013-al.webp` | a crumpled shiny ball of aluminium foil | happy, relaxed smile | shine sweep |
| 14 | Si | Silicon | `bibble-el-014-si.webp` | a round shiny blue-gray silicon wafer with a rainbow sheen | amazed, sparkling eyes | sparkles |
| 15 | P | Phosphorus | `bibble-el-015-p.webp` | a small glass dish of dark red phosphorus powder | curious, delighted smile | shine sweep |
| 16 | S | Sulfur | `bibble-el-016-s.webp` | a cluster of bright lemon-yellow sulfur crystals | curious, delighted smile | sparkles |
| 17 | Cl | Chlorine | `bibble-el-017-cl.webp` | a sealed glass bulb filled with pale yellow-green gas | curious, slightly suspicious look | soft glow pulse |
| 18 | Ar | Argon | `bibble-el-018-ar.webp` | a glowing lavender-violet gas discharge tube | calm, dreamy smile | soft glow pulse |
| 19 | K | Potassium | `bibble-el-019-k.webp` | a small jar of oil holding a soft silvery metal chunk, with a tiny lilac flame charm | excited but careful, eyebrows raised | shine sweep |
| 20 | Ca | Calcium | `bibble-el-020-ca.webp` | a dull silver-white metal chunk next to a small white seashell | cheerful wink | shine sweep |
| 21 | Sc | Scandium | `bibble-el-021-sc.webp` | a silvery metal chunk with a faint yellowish tint | proud big smile | shine sweep |
| 22 | Ti | Titanium | `bibble-el-022-ti.webp` | a shiny gray titanium bar with a rainbow-anodized end | proud big smile | shine sweep |
| 23 | V | Vanadium | `bibble-el-023-v.webp` | a silvery-gray metal chunk with a blue-gray sheen | proud big smile | shine sweep |
| 24 | Cr | Chromium | `bibble-el-024-cr.webp` | a mirror-bright chrome-plated sphere | proud big smile | shine sweep |
| 25 | Mn | Manganese | `bibble-el-025-mn.webp` | a few brittle gray-white metal pieces | proud big smile | shine sweep |
| 26 | Fe | Iron | `bibble-el-026-fe.webp` | a dark gray iron nail and a small iron bolt | proud big smile | shine sweep |
| 27 | Co | Cobalt | `bibble-el-027-co.webp` | a silvery-blue metal chunk and a tiny cobalt-blue glass bottle | proud big smile | shine sweep |
| 28 | Ni | Nickel | `bibble-el-028-ni.webp` | a shiny silvery nickel disc like a big coin | proud big smile | shine sweep |
| 29 | Cu | Copper | `bibble-el-029-cu.webp` | a shiny reddish-orange coil of copper wire | proud big smile | shine sweep |
| 30 | Zn | Zinc | `bibble-el-030-zn.webp` | a bluish-silver metal plate with a crystalline spangle pattern | proud big smile | shine sweep |
| 31 | Ga | Gallium | `bibble-el-031-ga.webp` | a silvery metal piece melting into a shiny puddle in its palm | happy, relaxed smile | slow melt drip |
| 32 | Ge | Germanium | `bibble-el-032-ge.webp` | a shiny gray-white faceted crystal chunk | amazed, sparkling eyes | sparkles |
| 33 | As | Arsenic | `bibble-el-033-as.webp` | a sealed glass jar with a gray metallic crystal inside and a small warning tag | amazed, sparkling eyes | shine sweep |
| 34 | Se | Selenium | `bibble-el-034-se.webp` | a few dark gray, slightly red glassy pieces | curious, delighted smile | shine sweep |
| 35 | Br | Bromine | `bibble-el-035-br.webp` | a sealed glass ampoule of dark red-brown liquid with orange-brown vapor above it | curious, slightly suspicious look | liquid slosh |
| 36 | Kr | Krypton | `bibble-el-036-kr.webp` | a glowing whitish-blue gas discharge tube | calm, dreamy smile | soft glow pulse |
| 37 | Rb | Rubidium | `bibble-el-037-rb.webp` | a sealed glass ampoule with a soft silvery metal inside | excited but careful, eyebrows raised | shine sweep |
| 38 | Sr | Strontium | `bibble-el-038-sr.webp` | a silvery-yellow metal chunk in oil, with a tiny red firework sparkle | cheerful wink | tiny sparks |
| 39 | Y | Yttrium | `bibble-el-039-y.webp` | a silvery metal chunk | proud big smile | shine sweep |
| 40 | Zr | Zirconium | `bibble-el-040-zr.webp` | a gray-white metal bar | proud big smile | shine sweep |
| 41 | Nb | Niobium | `bibble-el-041-nb.webp` | a gray metal ring anodized blue and purple | proud big smile | shine sweep |
| 42 | Mo | Molybdenum | `bibble-el-042-mo.webp` | a gray metal chunk | proud big smile | shine sweep |
| 43 | Tc | Technetium | `bibble-el-043-tc.webp` | a small sealed shielded capsule with a softly glowing window (radioactive) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 44 | Ru | Ruthenium | `bibble-el-044-ru.webp` | a hard silvery-white metal pellet | proud big smile | shine sweep |
| 45 | Rh | Rhodium | `bibble-el-045-rh.webp` | a mirror-shiny silver metal sphere | proud big smile | shine sweep |
| 46 | Pd | Palladium | `bibble-el-046-pd.webp` | a small silvery-white metal ingot | proud big smile | shine sweep |
| 47 | Ag | Silver | `bibble-el-047-ag.webp` | a shiny silver spoon and a silver coin | proud big smile | shine sweep |
| 48 | Cd | Cadmium | `bibble-el-048-cd.webp` | a sealed jar with a silvery-blue metal piece and a small warning tag | proud big smile | shine sweep |
| 49 | In | Indium | `bibble-el-049-in.webp` | a soft silvery metal wire that it is bending into a loop | happy, relaxed smile | shine sweep |
| 50 | Sn | Tin | `bibble-el-050-sn.webp` | a small shiny tin can | happy, relaxed smile | shine sweep |
| 51 | Sb | Antimony | `bibble-el-051-sb.webp` | a brittle silvery-gray crystalline chunk | amazed, sparkling eyes | shine sweep |
| 52 | Te | Tellurium | `bibble-el-052-te.webp` | a brittle silvery-white metalloid chunk | amazed, sparkling eyes | shine sweep |
| 53 | I | Iodine | `bibble-el-053-i.webp` | a sealed jar of shiny purple-black crystals with soft violet vapor | curious, slightly suspicious look | soft glow pulse |
| 54 | Xe | Xenon | `bibble-el-054-xe.webp` | a glowing bright blue gas discharge tube | calm, dreamy smile | soft glow pulse |
| 55 | Cs | Caesium | `bibble-el-055-cs.webp` | a sealed glass ampoule of soft golden metal | excited but careful, eyebrows raised | shine sweep |
| 56 | Ba | Barium | `bibble-el-056-ba.webp` | a silvery metal chunk with a tiny green firework sparkle | cheerful wink | tiny sparks |
| 57 | La | Lanthanum | `bibble-el-057-la.webp` | a silvery metal chunk | joyful, starry-eyed smile | shine sweep |
| 58 | Ce | Cerium | `bibble-el-058-ce.webp` | a flint lighter wheel throwing tiny bright sparks | joyful, starry-eyed smile | tiny sparks |
| 59 | Pr | Praseodymium | `bibble-el-059-pr.webp` | a silvery metal chunk with a light green coating | joyful, starry-eyed smile | shine sweep |
| 60 | Nd | Neodymium | `bibble-el-060-nd.webp` | a strong silvery disc magnet with paperclips stuck to it | joyful, starry-eyed smile | paperclip wiggle |
| 61 | Pm | Promethium | `bibble-el-061-pm.webp` | a small sealed shielded capsule glowing pale blue-green (radioactive) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 62 | Sm | Samarium | `bibble-el-062-sm.webp` | a silvery metal chunk | joyful, starry-eyed smile | shine sweep |
| 63 | Eu | Europium | `bibble-el-063-eu.webp` | a silvery metal chunk and a tiny bead glowing red like a phosphor | joyful, starry-eyed smile | soft glow pulse |
| 64 | Gd | Gadolinium | `bibble-el-064-gd.webp` | a silvery metal chunk | joyful, starry-eyed smile | shine sweep |
| 65 | Tb | Terbium | `bibble-el-065-tb.webp` | a silvery metal chunk and a tiny bead glowing green like a phosphor | joyful, starry-eyed smile | soft glow pulse |
| 66 | Dy | Dysprosium | `bibble-el-066-dy.webp` | a silvery metal chunk next to a small magnet | joyful, starry-eyed smile | paperclip wiggle |
| 67 | Ho | Holmium | `bibble-el-067-ho.webp` | a silvery metal chunk | joyful, starry-eyed smile | shine sweep |
| 68 | Er | Erbium | `bibble-el-068-er.webp` | a silvery metal chunk and a small pink glass bead | joyful, starry-eyed smile | shine sweep |
| 69 | Tm | Thulium | `bibble-el-069-tm.webp` | a silvery-gray metal chunk | joyful, starry-eyed smile | shine sweep |
| 70 | Yb | Ytterbium | `bibble-el-070-yb.webp` | a silvery metal chunk | joyful, starry-eyed smile | shine sweep |
| 71 | Lu | Lutetium | `bibble-el-071-lu.webp` | a silvery-white metal chunk | joyful, starry-eyed smile | shine sweep |
| 72 | Hf | Hafnium | `bibble-el-072-hf.webp` | a gray metal chunk | proud big smile | shine sweep |
| 73 | Ta | Tantalum | `bibble-el-073-ta.webp` | a blue-gray metal chunk | proud big smile | shine sweep |
| 74 | W | Tungsten | `bibble-el-074-w.webp` | an old-style light bulb with a glowing tungsten filament | proud big smile | soft glow pulse |
| 75 | Re | Rhenium | `bibble-el-075-re.webp` | a silvery-white metal chunk | proud big smile | shine sweep |
| 76 | Os | Osmium | `bibble-el-076-os.webp` | a small blue-silver metal crystal that is surprisingly heavy, Bibble straining a little to lift it | proud big smile | shine sweep |
| 77 | Ir | Iridium | `bibble-el-077-ir.webp` | a silvery metal chunk | proud big smile | shine sweep |
| 78 | Pt | Platinum | `bibble-el-078-pt.webp` | a shiny platinum ring | proud big smile | shine sweep |
| 79 | Au | Gold | `bibble-el-079-au.webp` | a shiny gold nugget | proud big smile | sparkles |
| 80 | Hg | Mercury | `bibble-el-080-hg.webp` | a sealed glass vial of shiny silver liquid | proud big smile | liquid slosh |
| 81 | Tl | Thallium | `bibble-el-081-tl.webp` | a sealed jar with a silvery metal piece and a small warning tag | happy, relaxed smile | shine sweep |
| 82 | Pb | Lead | `bibble-el-082-pb.webp` | a dull gray lead weight, held with effort | happy, relaxed smile | shine sweep |
| 83 | Bi | Bismuth | `bibble-el-083-bi.webp` | an iridescent rainbow staircase-shaped bismuth crystal | happy, relaxed smile | sparkles |
| 84 | Po | Polonium | `bibble-el-084-po.webp` | a small sealed shielded capsule with a glowing window (radioactive) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 85 | At | Astatine | `bibble-el-085-at.webp` | a small sealed shielded capsule with a glowing window (radioactive) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 86 | Rn | Radon | `bibble-el-086-rn.webp` | a sealed glass tube with a faint glow, with a radiation symbol tag | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 87 | Fr | Francium | `bibble-el-087-fr.webp` | a tiny glowing atom floating inside a sealed shielded capsule | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 88 | Ra | Radium | `bibble-el-088-ra.webp` | a small sealed capsule glowing a soft pale blue | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 89 | Ac | Actinium | `bibble-el-089-ac.webp` | a small sealed capsule glowing a soft pale blue | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 90 | Th | Thorium | `bibble-el-090-th.webp` | a silvery metal pellet in a sealed shielded case | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 91 | Pa | Protactinium | `bibble-el-091-pa.webp` | a silvery metal pellet in a sealed shielded case | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 92 | U | Uranium | `bibble-el-092-u.webp` | a uranium-glass marble glowing bright green under a tiny UV lamp | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 93 | Np | Neptunium | `bibble-el-093-np.webp` | a silvery metal pellet in a sealed shielded case | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 94 | Pu | Plutonium | `bibble-el-094-pu.webp` | a small sealed capsule with a pellet glowing warm orange-red from its own heat | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 95 | Am | Americium | `bibble-el-095-am.webp` | a round white smoke detector | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 96 | Cm | Curium | `bibble-el-096-cm.webp` | a small sealed capsule with a faint violet glow | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 97 | Bk | Berkelium | `bibble-el-097-bk.webp` | a tiny glowing speck inside a sealed lab capsule | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 98 | Cf | Californium | `bibble-el-098-cf.webp` | a small sealed capsule with a soft glow and a tiny neutron symbol icon | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 99 | Es | Einsteinium | `bibble-el-099-es.webp` | a tiny glowing speck inside a sealed lab capsule | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 100 | Fm | Fermium | `bibble-el-100-fm.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 101 | Md | Mendelevium | `bibble-el-101-md.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 102 | No | Nobelium | `bibble-el-102-no.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 103 | Lr | Lawrencium | `bibble-el-103-lr.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 104 | Rf | Rutherfordium | `bibble-el-104-rf.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 105 | Db | Dubnium | `bibble-el-105-db.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 106 | Sg | Seaborgium | `bibble-el-106-sg.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 107 | Bh | Bohrium | `bibble-el-107-bh.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 108 | Hs | Hassium | `bibble-el-108-hs.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 109 | Mt | Meitnerium | `bibble-el-109-mt.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 110 | Ds | Darmstadtium | `bibble-el-110-ds.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 111 | Rg | Roentgenium | `bibble-el-111-rg.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 112 | Cn | Copernicium | `bibble-el-112-cn.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 113 | Nh | Nihonium | `bibble-el-113-nh.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 114 | Fl | Flerovium | `bibble-el-114-fl.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 115 | Mc | Moscovium | `bibble-el-115-mc.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 116 | Lv | Livermorium | `bibble-el-116-lv.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 117 | Ts | Tennessine | `bibble-el-117-ts.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |
| 118 | Og | Oganesson | `bibble-el-118-og.webp` | a single tiny glowing atom floating inside a sealed glass lab capsule (only a few atoms have ever been made) | nervous, careful grin, holding it at arm's length | soft glow pulse |

## Levels (optional, for Bibble levels)

Instead of new sprites, show levels with small accessories drawn in CSS/SVG on top of any sprite:
- Level 1: no accessory.
- Level 5: a tiny flower clip.
- Level 10: lab goggles headband.
- Level 20: a small flower crown.
- Level 30: a golden sparkle aura.

If you would rather have full images, generate each accessory version from `bibble_welcome_flask.png` with the same style lock, named `bibble_level_05.png`, `bibble_level_10.png`, `bibble_level_20.png` and `bibble_level_30.png`.

## After generating

- Add every file to the sprite map object (for example `balloon: "/sprites/bibble_balloon_float.png"`) and to the service worker precache list.
- Make a contact sheet `docs/bibble-sprites-sheet.png` with all old and new pose sprites in one row, and `docs/bibble-elements-sheet.png` with the 118 element sprites in periodic-table layout, so you can see that they match.
- Don't precache the 118 element sprites (too big for the offline install). Load them on demand and let the service worker cache each one after it has been viewed.
