import express from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  convertDocxToPdf,
  convertImagesToPdf,
  convertMarkdownToDocx,
  convertMarkdownToPdf,
  convertPdfToDocx,
} from './server/docStudio.js';

const require = createRequire(import.meta.url);
// Import internal parser directly to bypass pdf-parse v1.1.1's debug fixture read in ESM
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.set('trust proxy', 1);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 15 },
});

// Lightweight security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  if (process.env.K_SERVICE) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

app.use(express.json({ limit: '10mb' }));

// Lightweight sliding-window rate limiter per IP for AI & conversion endpoints
function createRateLimiter({ windowMs, maxRequests, message }) {
  const buckets = new Map();
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const list = (buckets.get(ip) || []).filter((ts) => now - ts < windowMs);
    if (list.length >= maxRequests) {
      return res.status(429).json({ error: message || 'Too many requests. Please wait a moment and try again.' });
    }
    list.push(now);
    buckets.set(ip, list);
    // Periodic opportunistic pruning
    if (buckets.size > 1000) {
      for (const [k, v] of buckets.entries()) {
        if (!v.length || now - v[v.length - 1] > windowMs) buckets.delete(k);
      }
    }
    return next();
  };
}

const chatLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
  message: 'Bibble is catching a breath — please wait a few seconds before sending more messages.',
});
const toolLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
  message: 'Too many conversions in a minute. Please wait a moment and try again.',
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Gemini AI Chat status (checks if server-side GEMINI_API_KEY is configured)
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';
const GEMINI_FALLBACK_MODELS = [
  GEMINI_MODEL,
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-flash-lite-latest',
  'gemini-flash-latest',
].filter((v, i, a) => a.indexOf(v) === i);
let lastHealthyModel = GEMINI_MODEL;

function isComplexPrompt(rawMessages) {
  const last = rawMessages[rawMessages.length - 1] || {};
  if (last.attachment) return true;
  const text = String(last.text || '').trim();
  if (text.length > 110) return true;
  if (rawMessages.length > 6) return true;
  return /\b(calculate|compute|solve|derive|proof|prove|balance|stoichiometry|thermodynamics|enthalpy|entropy|integral|derivative|differential|equation|step[\s-]*by[\s-]*step|detail|detailed|in depth|essay|lab report|code|debug|compare|analyze|analyse|mechanism|titration|buffer|kinetics|molarity|limiting|yield)\b/i.test(
    text
  );
}

app.get('/api/chat/status', (_req, res) => {
  res.json({
    configured: Boolean(process.env.GEMINI_API_KEY),
    model: lastHealthyModel || GEMINI_MODEL,
    tools: ['docx-to-pdf', 'pdf-to-docx', 'pdf-to-docx-ai', 'image-to-pdf', 'text-to-pdf', 'text-to-docx'],
  });
});

function needsLiveSearch(rawMessages) {
  const last = rawMessages[rawMessages.length - 1] || {};
  if (last.attachment) return false;
  const text = String(last.text || '').trim();
  if (!text || text.length < 4) return false;
  // Skip web search for pure greetings or pure textbook ChemE math formulas so they stay <1.5s
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|thanks|thank you|ok|okay)\b[!.\s]*$/i.test(text)) {
    return false;
  }
  if (/^(what is (oxygen|hydrogen|carbon|nitrogen|water|molarity|molality|ph|stoichiometry|enthalpy|entropy)|molar mass of|balance )/i.test(text)) {
    return false;
  }
  return /\b(latest news|breaking news|today'?s news|current events|recently released|who is the (?:president|ceo|prime minister)|who won|box office|weather forecast|stock price|exchange rate)\b/i.test(
    text
  );
}

async function fetchLiveWebSnippet(query) {
  const clean = String(query || '').trim().slice(0, 140);
  if (!clean) return '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      clean
    )}&srlimit=2&utf8=1&format=json`;
    const sr = await fetch(searchUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'StudyBibble/4.3 (educational-study-app)' },
    });
    if (!sr.ok) return '';
    const sdata = await sr.json().catch(() => ({}));
    const hits = sdata?.query?.search || [];
    if (!hits.length) return '';

    const topTitle = hits[0].title;
    const extUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exchars=1200&titles=${encodeURIComponent(
      topTitle
    )}&redirects=1&format=json`;
    const er = await fetch(extUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'StudyBibble/4.3 (educational-study-app)' },
    });
    if (!er.ok) return '';
    const edata = await er.json().catch(() => ({}));
    const pages = edata?.query?.pages || {};
    const firstPage = Object.values(pages)[0];
    const extract = String(firstPage?.extract || '').trim();
    if (!extract) return '';
    return `[Live Wikipedia reference for "${firstPage.title}"]:\n${extract.slice(0, 1200)}`;
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

// Gemini AI Chat proxy for "Talk to Bibble"
app.post('/api/chat', chatLimiter, async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'Server Gemini API key is not configured yet.',
        code: 'NO_SERVER_KEY',
      });
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages.slice(-20) : [];
    if (!rawMessages.length) {
      return res.status(400).json({ error: 'Please send a question for Bibble.' });
    }

    const complex = isComplexPrompt(rawMessages);
    const useSearch = needsLiveSearch(rawMessages);
    const todayStr = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const lastUserText = String(rawMessages[rawMessages.length - 1]?.text || '');
    const liveWebRef = useSearch ? await fetchLiveWebSnippet(lastUserText) : '';

    const ctxInfo = req.body?.context || {};
    const cleanCtx = (v, max) => String(v || '').replace(/[\r\n]+/g, ' ').slice(0, max);
    const termLabel = cleanCtx(ctxInfo.term || 'TUP BET', 60);
    const activeSubj = ctxInfo.activeSubject ? cleanCtx(ctxInfo.activeSubject, 120) : '';
    const uploadedHints = String(ctxInfo.uploadedSummary || '').slice(0, 2200);
    const studentName = ctxInfo.studentName ? cleanCtx(ctxInfo.studentName, 48) : '';

    const systemText = [
      'You are Bibble, a super-intelligent, playful, deeply knowledgeable AI study companion inspired by the fluffy 2005 Barbie: Fairytopia mascot, built inside StudyBibble for Chemical Engineering Technology (BET) university students.',
      `Today's date is ${todayStr}. Always answer accurately relative to today's date, and trust any [Live Wikipedia reference] provided below over older training memory.`,
      'You can answer ANY question — from quick definitions and current events to complex multi-step Chemical Engineering, chemistry, calculus, physics, AutoCAD, programming, essays, lab reports, attached PDFs/DOCX/images, or everyday topics.',
      'Built-in StudyBibble Document Studio tools available via the Tools button: Rich PDF → Word (.docx) with Layout & AI Smart OCR modes, Word (.docx) → PDF, Multi-Photo → PDF, and Export Reply → Word (.docx) or PDF.',
      complex
        ? '- For complex or multi-step STEM/engineering problems: structure clearly into **Given**, **Formula / Principle**, **Step-by-step Solution** (tracking units and sig figs), and **Final Answer**.'
        : '- Reply crisply, accurately, and concisely in 2–6 short lines or tight bullets without unnecessary filler.',
      '- STRICT FORMATTING: NEVER use dollar signs ($ or $$) or LaTeX syntax (\\text{}, \\frac{}{}, \\rightarrow, _{}, ^{}) anywhere. Always write plain readable Unicode formulas (e.g., O₂, 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂, pH = -log[H⁺], V₁M₁ = V₂M₂, ×, ÷, Δ, ±, °C).',
      '- Match the user language naturally (English, Filipino, or Taglish).',
      `Context:${studentName ? ` Student = ${studentName},` : ''} Term = ${termLabel}${activeSubj ? `, Subject = ${activeSubj}` : ''}.`,
      liveWebRef ? liveWebRef : '',
      uploadedHints ? `Student notes:\n${uploadedHints}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const contents = rawMessages.map((m) => {
      const parts = [];
      const att = m.attachment;
      if (att && att.kind === 'image' && typeof att.base64 === 'string' && /^image\/(png|jpeg|jpg|webp|gif)$/.test(att.mimeType || '')) {
        parts.push({
          inlineData: {
            mimeType: att.mimeType === 'image/jpg' ? 'image/jpeg' : att.mimeType,
            data: att.base64.slice(0, 6_000_000),
          },
        });
      } else if (att && att.kind === 'text' && typeof att.text === 'string' && att.text.trim()) {
        const fname = String(att.name || 'attached-file').slice(0, 140);
        parts.push({
          text: `[Attached file: ${fname}]\n${att.text.slice(0, 32000)}\n[End of attached file]`,
        });
      }
      const msgText = String(m.text || '').slice(0, 8000);
      if (msgText) parts.push({ text: msgText });
      if (!parts.length) parts.push({ text: 'Please analyze the attached file thoroughly.' });
      return {
        role: m.role === 'model' ? 'model' : 'user',
        parts,
      };
    });

    const orderedModels = [lastHealthyModel, ...GEMINI_FALLBACK_MODELS].filter(
      (v, i, a) => v && a.indexOf(v) === i
    );

    let lastStatus = 502;
    let lastErr = 'Could not reach Gemini AI right now.';

    for (const modelName of orderedModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const genConfig = {
        temperature: complex ? 0.45 : 0.6,
        maxOutputTokens: complex ? 4096 : 800,
      };
      if (!complex && /^gemini-2\.5/.test(modelName)) {
        genConfig.thinkingConfig = { thinkingBudget: 0 };
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), complex ? 25000 : 12000);
      let upstream;
      try {
        upstream = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemText }] },
            contents,
            generationConfig: genConfig,
          }),
        });
      } catch (fetchErr) {
        clearTimeout(timer);
        lastStatus = 504;
        lastErr = fetchErr?.name === 'AbortError' ? 'AI response timed out.' : 'Network error reaching Gemini AI.';
        continue;
      }
      clearTimeout(timer);

      const data = await upstream.json().catch(() => ({}));
      if (upstream.ok) {
        const reply = (data?.candidates?.[0]?.content?.parts || [])
          .map((p) => p.text || '')
          .join('')
          .trim();
        if (reply) {
          lastHealthyModel = modelName;
          return res.json({ ok: true, reply, model: modelName, grounded: Boolean(liveWebRef) });
        }
      }

      lastStatus = upstream.status;
      lastErr = data?.error?.message || `Gemini API returned ${upstream.status}`;
      if (upstream.status !== 404 && upstream.status !== 400 && upstream.status !== 429 && upstream.status < 500) {
        break;
      }
    }

    return res.status(lastStatus >= 400 && lastStatus < 500 ? lastStatus : 502).json({
      error: lastErr,
    });
  } catch (err) {
    console.error('Gemini chat error:', err);
    return res.status(500).json({ error: 'Could not reach Gemini AI right now.' });
  }
});

// ==================== BIBBLE DOCUMENT STUDIO CONVERTERS ====================

// 1. Word (.docx) -> Rich PDF (preserves tables, images, headings, Unicode chemistry)
app.post('/api/tools/docx-to-pdf', toolLimiter, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please upload a Word (.docx) file.' });
    const ext = path.extname(req.file.originalname || '').toLowerCase();
    if (ext !== '.docx' && !String(req.file.mimetype || '').includes('wordprocessingml')) {
      return res.status(400).json({ error: 'Please upload a valid .docx Word document.' });
    }
    const result = await convertDocxToPdf(req.file.buffer, req.file.originalname);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.setHeader('X-Converted-Filename', result.filename);
    res.setHeader('X-Conversion-Engine', 'rich-pdf');
    return res.send(result.buffer);
  } catch (err) {
    console.error('DOCX->PDF error:', err);
    const code = err?.statusCode || 500;
    return res.status(code).json({
      error: err?.statusCode ? err.message : 'Could not convert this Word document to PDF. Ensure it is a valid .docx file.',
    });
  }
});

// 2. PDF -> Rich Formatted Word (.docx) (Layout-Preserving pdfjs-dist OR Gemini AI Smart Reconstruct/OCR)
app.post('/api/tools/pdf-to-docx', toolLimiter, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please upload a PDF file.' });
    const ext = path.extname(req.file.originalname || '').toLowerCase();
    if (ext !== '.pdf' && req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ error: 'Please upload a valid .pdf file.' });
    }
    const requestedMode = String(req.body?.mode || req.query?.mode || 'layout').toLowerCase() === 'ai' ? 'ai' : 'layout';
    const result = await convertPdfToDocx(req.file.buffer, req.file.originalname, {
      mode: requestedMode,
      apiKey: process.env.GEMINI_API_KEY || '',
      models: [lastHealthyModel, ...GEMINI_FALLBACK_MODELS].filter(Boolean),
    });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.setHeader('X-Converted-Filename', result.filename);
    res.setHeader('X-Conversion-Engine', result.engine || 'layout');
    return res.send(result.buffer);
  } catch (err) {
    console.error('PDF->DOCX error:', err);
    const code = err?.statusCode || 500;
    return res.status(code).json({
      error: err?.statusCode ? err.message : 'Could not convert this PDF to Word (.docx).',
    });
  }
});

// 3. Single or Multi-Photo (PNG/JPG) -> Multi-page A4 PDF
app.post(
  '/api/tools/image-to-pdf',
  toolLimiter,
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'files', maxCount: 15 },
  ]),
  async (req, res) => {
    try {
      const files = [...(req.files?.files || []), ...(req.files?.file || [])];
      if (!files.length) return res.status(400).json({ error: 'Please upload at least one PNG or JPG photo.' });
      for (const f of files) {
        const mime = String(f.mimetype || '').toLowerCase();
        if (!/^image\/(png|jpeg|jpg)$/.test(mime)) {
          return res.status(400).json({
            error: 'Please upload PNG or JPEG photos for Photo → PDF (WebP/HEIC are converted automatically in-browser).',
          });
        }
      }
      const result = await convertImagesToPdf(files);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.setHeader('X-Converted-Filename', result.filename);
      res.setHeader('X-Converted-Pages', String(result.pageCount));
      return res.send(result.buffer);
    } catch (err) {
      console.error('Image->PDF error:', err);
      return res.status(err?.statusCode || 500).json({
        error: err?.statusCode ? err.message : 'Could not convert those photos to PDF. Try PNG or JPG images.',
      });
    }
  }
);

// 4. Text / Bibble Reply -> Rich PDF
app.post('/api/tools/text-to-pdf', toolLimiter, async (req, res) => {
  try {
    const title = String(req.body?.title || 'StudyBibble Notes').slice(0, 120);
    const text = String(req.body?.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Please provide text to convert to PDF.' });
    const result = await convertMarkdownToPdf(text, title);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.setHeader('X-Converted-Filename', result.filename);
    return res.send(result.buffer);
  } catch (err) {
    console.error('Text->PDF error:', err);
    return res.status(500).json({ error: 'Could not generate PDF right now.' });
  }
});

// 5. Text / Bibble Reply -> Rich Word (.docx)
app.post('/api/tools/text-to-docx', toolLimiter, async (req, res) => {
  try {
    const title = String(req.body?.title || 'StudyBibble Notes').slice(0, 120);
    const text = String(req.body?.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Please provide text to convert to Word (.docx).' });
    const result = await convertMarkdownToDocx(text, title);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.setHeader('X-Converted-Filename', result.filename);
    return res.send(result.buffer);
  } catch (err) {
    console.error('Text->DOCX error:', err);
    return res.status(500).json({ error: 'Could not generate Word document right now.' });
  }
});

// Extract plain text from uploaded PDF, DOCX, TXT, MD, CSV, or JSON study materials
app.post('/api/extract-resource', toolLimiter, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please attach a file to extract.' });
    }
    const originalName = String(req.file.originalname || 'uploaded-notes.txt').slice(0, 160);
    const ext = path.extname(originalName).toLowerCase();
    let extracted = '';

    if (ext === '.pdf' || req.file.mimetype === 'application/pdf') {
      const parsed = await pdfParse(req.file.buffer);
      extracted = parsed?.text || '';
    } else if (
      ext === '.docx' ||
      req.file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      const result = await mammoth.extractRawText({ buffer: req.file.buffer });
      extracted = result?.value || '';
    } else if (['.txt', '.md', '.csv', '.json', '.tsv'].includes(ext) || req.file.mimetype.startsWith('text/')) {
      extracted = req.file.buffer.toString('utf8');
    } else {
      return res.status(400).json({
        error: 'Unsupported file type. Upload a PDF, DOCX, TXT, MD, or CSV file.',
      });
    }

    const cleaned = extracted
      .replace(/\r\n/g, '\n')
      .replace(/\u0000/g, '')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 38000);

    if (cleaned.length < 20) {
      return res.status(422).json({
        error: 'Could not find readable text in this file. If it is a scanned image PDF, paste the text directly instead.',
      });
    }

    return res.json({
      ok: true,
      fileName: originalName,
      text: cleaned,
      charCount: cleaned.length,
    });
  } catch (err) {
    console.error('File extraction error:', err);
    return res.status(500).json({
      error: 'Could not read that file. Try saving it as a plain PDF, DOCX, or TXT and upload again.',
    });
  }
});

// Catch unknown /api/* routes with clean JSON 404 instead of index.html
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// JSON error middleware (catches Multer LIMIT_FILE_SIZE / LIMIT_FILE_COUNT and bad JSON)
app.use((err, req, res, next) => {
  if (!err) return next();
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'File is too large (max 10 MB per file).' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(413).json({ error: 'Too many files uploaded at once (max 15 photos).' });
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload is too large (max 10 MB).' });
  }
  if (req.path.startsWith('/api/')) {
    console.error('API error:', err);
    return res.status(500).json({ error: 'Unexpected server error. Please try again.' });
  }
  return next(err);
});

// Serve built Vite client + static transparent Bibble sprites & PWA assets
const distDir = path.join(__dirname, 'dist');
app.get('/manifest.webmanifest', (_req, res) => {
  res.type('application/manifest+json');
  res.sendFile(path.join(distDir, 'manifest.webmanifest'));
});
app.get('/sw.js', (_req, res) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.type('application/javascript');
  res.sendFile(path.join(distDir, 'sw.js'));
});
app.use(
  '/assets',
  express.static(path.join(distDir, 'assets'), {
    maxAge: '1y',
    immutable: true,
  })
);
app.use(
  express.static(distDir, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      }
    },
  })
);
app.get('*', (_req, res) => {
  res.set('Cache-Control', 'no-cache, must-revalidate');
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`StudyBibble running at http://localhost:${PORT}`);
});
