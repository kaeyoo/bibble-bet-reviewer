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

app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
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
