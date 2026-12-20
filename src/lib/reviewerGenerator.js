/**
 * Smart Client-Side Reviewer, Flashcard & Quiz Generator
 * Turns uploaded/pasted BET lecture notes, PDF extracts, and handouts into:
 * - Structured Study Summary
 * - Key Concepts & Formulas (term/definition pairs)
 * - Active-Recall Flip Flashcards
 * - Multiple-Choice Practice Quiz Questions with realistic distractors
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'were',
  'have', 'has', 'had', 'been', 'will', 'would', 'could', 'should', 'into',
  'about', 'which', 'when', 'where', 'what', 'there', 'their', 'they', 'them',
  'then', 'than', 'also', 'such', 'these', 'those', 'more', 'most', 'very',
  'each', 'other', 'some', 'only', 'used', 'using', 'between', 'under', 'over',
  'after', 'before', 'while', 'during', 'because', 'through', 'where', 'does',
  'done', 'make', 'made', 'both', 'many', 'much', 'same', 'well', 'even',
]);

function cleanLine(str) {
  return String(str || '')
    .replace(/^[\s•●▪◦\-*–—>]+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(str, max) {
  const s = String(str || '').trim();
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
}

function splitSentences(text) {
  const rawLines = text
    .split(/\n+/)
    .map(cleanLine)
    .filter((l) => l.length >= 18);

  const sentences = [];
  for (const line of rawLines) {
    // Keep formula/definition lines whole; split long prose paragraphs into sentences
    if (line.length <= 210 || line.includes(':') || line.includes('=')) {
      sentences.push(line);
    } else {
      const parts = line
        .split(/(?<=[.!?])\s+(?=[A-Z0-9(])/)
        .map((p) => p.trim())
        .filter((p) => p.length >= 22);
      sentences.push(...parts);
    }
  }
  return sentences;
}

function extractConcepts(text) {
  const lines = text
    .split(/\n+/)
    .map(cleanLine)
    .filter((l) => l.length >= 12);

  const concepts = [];
  const seenTerms = new Set();

  const pushConcept = (term, def) => {
    const t = truncate(term.replace(/[:\-–—]+$/, '').trim(), 70);
    const d = truncate(def.trim(), 280);
    const key = t.toLowerCase();
    if (t.length < 2 || d.length < 10 || seenTerms.has(key)) return;
    seenTerms.add(key);
    concepts.push({ term: t, definition: d });
  };

  for (const line of lines) {
    // Pattern 1: "Term: definition" or "Term - definition" or "Term – definition"
    const colonMatch = line.match(/^([A-Za-z0-9()/%°µΔΣλσρπ.,'’\-\s]{2,64}?)(?:\s*:\s+|\s+[–—-]\s+)(.{12,})$/);
    if (colonMatch) {
      const left = colonMatch[1].trim();
      const right = colonMatch[2].trim();
      if (left.split(/\s+/).length <= 8 && !/^https?$/i.test(left)) {
        pushConcept(left, right);
        continue;
      }
    }

    // Pattern 2: "X is defined as Y" / "X refers to Y" / "X is a/an/the Y"
    const defMatch = line.match(
      /^([A-Z][A-Za-z0-9()/%°\-\s]{2,52}?)\s+(?:is defined as|refers to|represents|measures|states that|is the|is a|is an|are)\s+(.{14,})$/
    );
    if (defMatch && defMatch[1].split(/\s+/).length <= 7) {
      pushConcept(defMatch[1], defMatch[2]);
      continue;
    }

    // Pattern 3: Equation / formula lines (contains "=" with short expression)
    if (line.includes('=') && line.length <= 160) {
      const eqParts = line.split('=');
      if (eqParts.length >= 2 && eqParts[0].trim().length <= 45) {
        pushConcept(`Formula (${eqParts[0].trim()})`, line);
      }
    }
  }

  // Fallback for prose-only documents: pick informative sentences & extract their lead topic phrase
  if (concepts.length < 5) {
    const sentences = splitSentences(text);
    for (const s of sentences) {
      if (concepts.length >= 12) break;
      const words = s
        .replace(/[^A-Za-z0-9\s\-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 4 && !STOP_WORDS.has(w.toLowerCase()));
      if (words.length >= 2) {
        const label = words.slice(0, 3).join(' ');
        pushConcept(label, s);
      }
    }
  }

  return concepts.slice(0, 24);
}

function shuffleWithAnswer(correctText, distractors) {
  const unique = [];
  const seen = new Set([correctText.toLowerCase()]);
  for (const d of distractors) {
    const c = truncate(d, 150);
    if (c && !seen.has(c.toLowerCase())) {
      seen.add(c.toLowerCase());
      unique.push(c);
    }
    if (unique.length === 3) break;
  }

  const fallbacks = [
    'None of the listed relationships apply under standard conditions',
    'It remains constant and completely independent of system variables',
    'It only occurs at absolute zero (0 K) with zero mass transfer',
    'Both parameters cancel out identically before measurement',
  ];
  for (const fb of fallbacks) {
    if (unique.length >= 3) break;
    if (!seen.has(fb.toLowerCase())) {
      seen.add(fb.toLowerCase());
      unique.push(fb);
    }
  }

  const options = [truncate(correctText, 150), ...unique.slice(0, 3)];
  // Deterministic-ish Fisher-Yates shuffle
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  const ansIdx = options.indexOf(truncate(correctText, 150));
  return { opts: options, ans: ansIdx >= 0 ? ansIdx : 0 };
}

export function generateStudyPacket({ title, subjectCode, content }) {
  const text = String(content || '').trim();
  const sentences = splitSentences(text);
  const concepts = extractConcepts(text);

  // Build crisp executive summary from top distinct sentences
  const summaryLines = sentences.slice(0, 4).map((s) => truncate(s, 260));
  const summary = truncate(
    summaryLines.length
      ? summaryLines.join(' ')
      : `Study reviewer generated for ${title} (${subjectCode}).`,
    2600
  );

  // Build Flip Flashcards (up to 16)
  const flashcards = concepts.slice(0, 16).map((c) => {
    const isFormula = c.term.startsWith('Formula (');
    return {
      q: isFormula
        ? `What is the key equation for ${c.term.replace(/^Formula \((.*)\)$/, '$1')}?`
        : `Define or explain: ${c.term}`,
      a: c.definition,
    };
  });

  if (flashcards.length === 0) {
    flashcards.push({
      q: `What is the core focus of "${truncate(title, 80)}"?`,
      a: truncate(summary, 280),
    });
  }

  // Build Multiple-Choice Quiz Questions (up to 12)
  const quizQuestions = [];
  const allDefs = concepts.map((c) => c.definition);
  const allTerms = concepts.map((c) => c.term);

  concepts.slice(0, 12).forEach((c, idx) => {
    if (idx % 2 === 0) {
      // Ask definition given term
      const distractors = allDefs.filter((_, j) => j !== idx);
      const { opts, ans } = shuffleWithAnswer(c.definition, distractors);
      quizQuestions.push({
        q: truncate(`Which statement best describes "${c.term}"?`, 200),
        opts,
        ans,
        exp: truncate(`${c.term}: ${c.definition}`, 280),
      });
    } else {
      // Ask term given definition
      const distractors = allTerms.filter((_, j) => j !== idx);
      const { opts, ans } = shuffleWithAnswer(c.term, distractors);
      quizQuestions.push({
        q: truncate(`Which concept matches: "${truncate(c.definition, 150)}"?`, 220),
        opts,
        ans,
        exp: truncate(`Correct match: ${c.term} — ${c.definition}`, 280),
      });
    }
  });

  // Add cloze/keyword question from sentences if quiz is small
  if (quizQuestions.length < 4) {
    for (const s of sentences) {
      if (quizQuestions.length >= 6) break;
      const keywords = s
        .replace(/[^A-Za-z0-9\s\-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 5 && !STOP_WORDS.has(w.toLowerCase()));
      if (keywords.length >= 3) {
        const target = keywords[Math.floor(keywords.length / 2)];
        const blanked = s.replace(new RegExp(`\\b${target}\\b`), '_____');
        if (blanked !== s) {
          const distractors = keywords.filter((w) => w.toLowerCase() !== target.toLowerCase());
          const { opts, ans } = shuffleWithAnswer(target, [...distractors, ...allTerms]);
          quizQuestions.push({
            q: truncate(`Fill in the blank: ${blanked}`, 220),
            opts,
            ans,
            exp: truncate(`Original note: ${s}`, 280),
          });
        }
      }
    }
  }

  return {
    summary,
    keyConcepts: concepts.slice(0, 24),
    flashcards: flashcards.slice(0, 20),
    quizQuestions: quizQuestions.slice(0, 15),
  };
}
