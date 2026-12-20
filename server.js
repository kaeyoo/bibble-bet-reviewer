import express from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
// Import internal parser directly to bypass pdf-parse v1.1.1's debug fixture read in ESM
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
});

app.use(express.json({ limit: '8mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Gemini AI Chat status (checks if server-side GEMINI_API_KEY is configured)
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_MODELS = [GEMINI_MODEL, 'gemini-flash-latest', 'gemini-flash-lite-latest'].filter(
  (v, i, a) => a.indexOf(v) === i
);

app.get('/api/chat/status', (_req, res) => {
  res.json({
    configured: Boolean(process.env.GEMINI_API_KEY),
    model: GEMINI_MODEL,
  });
});

// Gemini AI Chat proxy for "Talk to Bibble" (answers ANY question + attached files/images!)
app.post('/api/chat', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'Server Gemini API key is not configured yet.',
        code: 'NO_SERVER_KEY',
      });
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages.slice(-16) : [];
    if (!rawMessages.length) {
      return res.status(400).json({ error: 'Please send a question for Bibble.' });
    }

    const ctxInfo = req.body?.context || {};
    const termLabel = String(ctxInfo.term || 'TUP BET').slice(0, 60);
    const activeSubj = ctxInfo.activeSubject ? String(ctxInfo.activeSubject).slice(0, 120) : '';
    const uploadedHints = String(ctxInfo.uploadedSummary || '').slice(0, 1800);

    const systemText = [
      "You are Bibble, a playful, super-helpful, brilliant AI study companion inspired by the fluffy 2005 Barbie: Fairytopia mascot, built inside Bibble's BET Reviewer for TUP Chemical Engineering Technology students.",
      'Like Gemini AI, you can answer ANY question the user asks—Chemical Engineering, chemistry, math, calculus, physics, AutoCAD, essays, coding, Tagalog/Taglish/English questions, study tips, attached PDFs/DOCX/notes/images, or everyday general knowledge.',
      'Style guidelines:',
      '- Start occasionally (not every single reply) with a cute short Fairytopia interjection like "Hmp-hmp!" or "Yip-a-loo!" when it fits naturally, then give a clear, accurate, well-structured answer.',
      '- For STEM/ChemE calculations, show clean step-by-step formulas, units, and exact final numbers.',
      '- STRICT FORMATTING: NEVER use dollar signs ($ or $$) or LaTeX syntax (\\text{}, \\frac{}{}, \\rightarrow, _{}, ^{}) anywhere in your reply. Always write plain readable Unicode formulas directly (e.g., 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂, pH = -log[H⁺], V₁M₁ = V₂M₂, ×, ÷, Δ, ±, °C).',
      '- Keep answers concise and easy to read on a mobile screen (use short paragraphs, bullet points, or numbered steps; avoid walls of text unless the user asks for a deep dive).',
      '- Match the user language naturally (English, Filipino, or Taglish).',
      `Current student context: Term = ${termLabel}${activeSubj ? `, Active Subject = ${activeSubj}` : ''}.`,
      uploadedHints ? `Student uploaded notes summary (reference if relevant):\n${uploadedHints}` : '',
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
          text: `[Attached file: ${fname}]\n${att.text.slice(0, 28000)}\n[End of attached file]`,
        });
      }
      const msgText = String(m.text || '').slice(0, 6000);
      if (msgText) parts.push({ text: msgText });
      if (!parts.length) parts.push({ text: 'Please analyze the attached file.' });
      return {
        role: m.role === 'model' ? 'model' : 'user',
        parts,
      };
    });

    let lastStatus = 502;
    let lastErr = 'Could not reach Gemini AI right now.';

    for (const modelName of GEMINI_FALLBACK_MODELS) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemText }] },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1024,
          },
        }),
      });

      const data = await upstream.json().catch(() => ({}));
      if (upstream.ok) {
        const reply = (data?.candidates?.[0]?.content?.parts || [])
          .map((p) => p.text || '')
          .join('')
          .trim();
        if (reply) {
          return res.json({ ok: true, reply, model: modelName });
        }
      }

      lastStatus = upstream.status;
      lastErr = data?.error?.message || `Gemini API returned ${upstream.status}`;
      // Retry next fallback only on model availability / rate-limit / server issues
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

// Extract plain text from uploaded PDF, DOCX, TXT, MD, CSV, or JSON study materials
app.post('/api/extract-resource', upload.single('file'), async (req, res) => {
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
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Bibble's BET Reviewer running at http://localhost:${PORT}`);
});
