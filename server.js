import express from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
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
  limits: { fileSize: 10 * 1024 * 1024 },
});

app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Gemini AI Chat status (checks if server-side GEMINI_API_KEY is configured)
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_FALLBACK_MODELS = [
  GEMINI_MODEL,
  'gemini-2.5-flash',
  'gemini-flash-latest',
  'gemini-2.0-flash',
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
].filter((v, i, a) => a.indexOf(v) === i);

app.get('/api/chat/status', (_req, res) => {
  res.json({
    configured: Boolean(process.env.GEMINI_API_KEY),
    model: GEMINI_MODEL,
    tools: ['docx-to-pdf', 'pdf-to-docx', 'image-to-pdf', 'text-to-pdf', 'text-to-docx'],
  });
});

// Helper: sanitize safe download filename
function safeBaseName(name, fallback = 'studybibble-document') {
  const base = path.basename(String(name || fallback), path.extname(String(name || ''))).trim();
  const cleaned = base.replace(/[^a-zA-Z0-9._ -]+/g, '_').replace(/\s+/g, '_').slice(0, 80);
  return cleaned || fallback;
}

// Helper: strip HTML entities & convert mammoth HTML into structured PDF blocks
function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\u0000/g, '');
}

function htmlToDocBlocks(html) {
  const blocks = [];
  const normalized = String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/tr>/gi, '\n')
    .replace(/<\/t[dh]>/gi, '  |  ');

  const re = /<(h1|h2|h3|h4|p|li|blockquote|pre)[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(normalized)) !== null) {
    const tag = m[1].toLowerCase();
    const text = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').trim();
    if (!text) continue;
    blocks.push({ tag, text });
  }
  return blocks;
}

function sanitizePdfText(str) {
  // Helvetica in PDFKit supports WinAnsi; normalize fancy Unicode symbols cleanly so they never turn into garbled glyphs
  return String(str || '')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/↔/g, '<->')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/≈/g, '~=')
    .replace(/×/g, 'x')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/•/g, '-')
    .replace(/Δ/g, 'Delta ')
    .replace(/π/g, 'pi')
    .replace(/θ/g, 'theta')
    .replace(/λ/g, 'lambda')
    .replace(/μ/g, 'u')
    .replace(/σ/g, 'sigma')
    .replace(/°/g, ' deg ')
    .replace(/[₀₁₂₃₄₅₆₇₈₉]/g, (c) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c)))
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '^' + String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)))
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
}

function buildPdfBuffer({ title, blocks }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 56, bottom: 56, left: 56, right: 56 },
      bufferPages: true,
      info: {
        Title: sanitizePdfText(title || 'StudyBibble Document'),
        Creator: 'StudyBibble Converter',
      },
    });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    if (title) {
      doc.font('Helvetica-Bold').fontSize(17).fillColor('#2A1F4A').text(sanitizePdfText(title), { align: 'left' });
      doc.moveDown(0.4);
      doc.moveTo(56, doc.y).lineTo(539, doc.y).lineWidth(1).strokeColor('#DFB5E6').stroke();
      doc.moveDown(0.7);
    }

    for (const blk of blocks) {
      const txt = sanitizePdfText(blk.text);
      if (!txt.trim()) continue;
      if (blk.tag === 'h1') {
        doc.moveDown(0.5);
        doc.font('Helvetica-Bold').fontSize(15).fillColor('#2A1F4A').text(txt);
        doc.moveDown(0.25);
      } else if (blk.tag === 'h2') {
        doc.moveDown(0.4);
        doc.font('Helvetica-Bold').fontSize(13).fillColor('#7A3FA8').text(txt);
        doc.moveDown(0.2);
      } else if (blk.tag === 'h3' || blk.tag === 'h4') {
        doc.moveDown(0.3);
        doc.font('Helvetica-Bold').fontSize(11.5).fillColor('#2A1F4A').text(txt);
        doc.moveDown(0.15);
      } else if (blk.tag === 'li') {
        doc.font('Helvetica').fontSize(10.5).fillColor('#1F1933').text(`  -  ${txt}`, { lineGap: 3 });
        doc.moveDown(0.18);
      } else {
        doc.font('Helvetica').fontSize(10.5).fillColor('#1F1933').text(txt, { lineGap: 3.5 });
        doc.moveDown(0.45);
      }
    }

    // Subtle footer with page numbers
    const range = doc.bufferedPageRange();
    for (let i = 0; i < range.count; i++) {
      doc.switchToPage(i);
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#6A5A86')
        .text(`StudyBibble · Page ${i + 1} of ${range.count}`, 56, doc.page.height - 36, {
          width: doc.page.width - 112,
          align: 'right',
        });
    }

    doc.end();
  });
}

// Gemini AI Chat proxy for "Talk to Bibble" (handles complex multi-step STEM/general questions + files/images)
app.post('/api/chat', async (req, res) => {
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

    const ctxInfo = req.body?.context || {};
    const termLabel = String(ctxInfo.term || 'TUP BET').slice(0, 60);
    const activeSubj = ctxInfo.activeSubject ? String(ctxInfo.activeSubject).slice(0, 120) : '';
    const uploadedHints = String(ctxInfo.uploadedSummary || '').slice(0, 2200);
    const studentName = ctxInfo.studentName ? String(ctxInfo.studentName).slice(0, 48) : '';

    const systemText = [
      'You are Bibble, a super-intelligent, playful, deeply knowledgeable AI study companion inspired by the fluffy 2005 Barbie: Fairytopia mascot, built inside StudyBibble for Chemical Engineering Technology (BET) university students.',
      'You can answer ANY question — including complex, multi-step university-level problems in Chemical Engineering (material & energy balances, thermodynamics, stoichiometry, analytical chemistry, equilibrium, kinetics, unit operations, fluid mechanics, transport phenomena), calculus & differential equations, physics, AutoCAD, programming/debugging, essay/lab report writing, attached PDFs/DOCX/images, or everyday topics.',
      'You also work alongside built-in StudyBibble document tools: users can tap the Tools button in chat (or attach a file and ask to convert) for Word (.docx) to PDF, PDF to Word (.docx), Photo to PDF, or exporting your reply as a PDF.',
      'Reasoning & depth guidelines:',
      '- For complex or multi-step STEM, math, or engineering questions: break the solution down clearly into **Given**, **Formula / Principle**, **Step-by-step Solution** (explicitly tracking units and significant figures at every step), and **Final Answer** with a quick sanity check.',
      '- Double-check all arithmetic, unit conversions, molar masses, derivatives, and balanced equations carefully before giving the final number.',
      '- Start occasionally (not every single reply) with a cute short Fairytopia interjection like "Hmp-hmp!" or "Yip-a-loo!" when it fits naturally, then deliver clear, thorough, high-accuracy explanations.',
      '- STRICT FORMATTING: NEVER use dollar signs ($ or $$) or LaTeX syntax (\\text{}, \\frac{}{}, \\rightarrow, _{}, ^{}) anywhere in your reply. Always write clean readable Unicode math and chemical formulas directly (e.g., 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂, pH = -log[H⁺], V₁M₁ = V₂M₂, ∫ x² dx = x³/3 + C, ΔH = ΣH_products − ΣH_reactants, ×, ÷, ±, °C).',
      '- Structure answers cleanly with bold headers, bullet points, or numbered steps so they read effortlessly on both mobile and desktop screens. Do not cut short a complex explanation—finish every step cleanly.',
      '- Match the user language naturally (English, Filipino, or Taglish).',
      `Current student context:${studentName ? ` Student = ${studentName},` : ''} Term = ${termLabel}${activeSubj ? `, Active Subject = ${activeSubj}` : ''}.`,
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
            temperature: 0.45,
            maxOutputTokens: 4096,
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

// ==================== BIBBLE DOCUMENT CONVERTER TOOLS ====================

// 1. Word (.docx) -> PDF
app.post('/api/tools/docx-to-pdf', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please upload a Word (.docx) file.' });
    const ext = path.extname(req.file.originalname || '').toLowerCase();
    if (ext !== '.docx' && !String(req.file.mimetype || '').includes('wordprocessingml')) {
      return res.status(400).json({ error: 'Please upload a valid .docx Word document.' });
    }
    const htmlRes = await mammoth.convertToHtml({ buffer: req.file.buffer });
    let blocks = htmlToDocBlocks(htmlRes?.value || '');
    if (!blocks.length) {
      const raw = await mammoth.extractRawText({ buffer: req.file.buffer });
      blocks = String(raw?.value || '')
        .split(/\n{2,}/)
        .map((t) => ({ tag: 'p', text: t.trim() }))
        .filter((b) => b.text);
    }
    if (!blocks.length) {
      return res.status(422).json({ error: 'This Word file appears to be empty.' });
    }
    const base = safeBaseName(req.file.originalname, 'converted-word');
    const pdfBuf = await buildPdfBuffer({ title: base.replace(/_/g, ' '), blocks });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${base}.pdf"`);
    res.setHeader('X-Converted-Filename', `${base}.pdf`);
    return res.send(pdfBuf);
  } catch (err) {
    console.error('DOCX->PDF error:', err);
    return res.status(500).json({ error: 'Could not convert this Word document to PDF. Ensure it is a valid .docx file.' });
  }
});

// 2. PDF -> Word (.docx)
app.post('/api/tools/pdf-to-docx', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please upload a PDF file.' });
    const ext = path.extname(req.file.originalname || '').toLowerCase();
    if (ext !== '.pdf' && req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ error: 'Please upload a valid .pdf file.' });
    }
    const parsed = await pdfParse(req.file.buffer);
    const rawText = String(parsed?.text || '').replace(/\r\n/g, '\n').trim();
    if (rawText.length < 5) {
      return res.status(422).json({ error: 'No selectable text found in this PDF (scanned image PDFs need OCR).' });
    }
    const base = safeBaseName(req.file.originalname, 'converted-pdf');
    const paragraphs = rawText
      .split(/\n{2,}/)
      .map((chunk) => chunk.replace(/\s*\n\s*/g, ' ').trim())
      .filter(Boolean);

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              text: base.replace(/_/g, ' '),
              heading: HeadingLevel.HEADING_1,
              spacing: { after: 200 },
            }),
            ...paragraphs.map(
              (line) =>
                new Paragraph({
                  children: [new TextRun({ text: line, size: 22 })],
                  spacing: { after: 140 },
                })
            ),
          ],
        },
      ],
    });
    const docxBuf = await Packer.toBuffer(doc);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${base}.docx"`);
    res.setHeader('X-Converted-Filename', `${base}.docx`);
    return res.send(docxBuf);
  } catch (err) {
    console.error('PDF->DOCX error:', err);
    return res.status(500).json({ error: 'Could not convert this PDF to Word (.docx).' });
  }
});

// 3. Image (PNG/JPG) -> PDF
app.post('/api/tools/image-to-pdf', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please upload a PNG or JPG image.' });
    const mime = String(req.file.mimetype || '').toLowerCase();
    if (!/^image\/(png|jpeg|jpg)$/.test(mime)) {
      return res.status(400).json({ error: 'Please upload a PNG or JPEG image for Photo → PDF conversion.' });
    }
    const base = safeBaseName(req.file.originalname, 'studybibble-photo');
    const pdfBuf = await new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 36 });
      const chunks = [];
      doc.on('data', (c) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      doc.image(req.file.buffer, 36, 36, {
        fit: [doc.page.width - 72, doc.page.height - 90],
        align: 'center',
        valign: 'center',
      });
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#6A5A86')
        .text('Converted by StudyBibble', 36, doc.page.height - 32, {
          width: doc.page.width - 72,
          align: 'right',
        });
      doc.end();
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${base}.pdf"`);
    res.setHeader('X-Converted-Filename', `${base}.pdf`);
    return res.send(pdfBuf);
  } catch (err) {
    console.error('Image->PDF error:', err);
    return res.status(500).json({ error: 'Could not convert this image to PDF. Try a PNG or JPG photo.' });
  }
});

// 4. Text / Bibble Reply -> PDF or Word (.docx)
app.post('/api/tools/text-to-pdf', async (req, res) => {
  try {
    const title = String(req.body?.title || 'StudyBibble Notes').slice(0, 120);
    const text = String(req.body?.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Please provide text to convert to PDF.' });
    const blocks = text.split(/\n+/).map((raw) => {
      const line = raw.trim();
      if (/^#{1,2}\s+/.test(line)) return { tag: 'h2', text: line.replace(/^#+\s+/, '') };
      if (/^#{3,}\s+/.test(line)) return { tag: 'h3', text: line.replace(/^#+\s+/, '') };
      if (/^[-*•]\s+/.test(line)) return { tag: 'li', text: line.replace(/^[-*•]\s+/, '').replace(/\*\*/g, '') };
      return { tag: 'p', text: line.replace(/\*\*/g, '') };
    });
    const base = safeBaseName(title, 'studybibble-notes');
    const pdfBuf = await buildPdfBuffer({ title, blocks });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${base}.pdf"`);
    res.setHeader('X-Converted-Filename', `${base}.pdf`);
    return res.send(pdfBuf);
  } catch (err) {
    console.error('Text->PDF error:', err);
    return res.status(500).json({ error: 'Could not generate PDF right now.' });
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
  console.log(`StudyBibble running at http://localhost:${PORT}`);
});
