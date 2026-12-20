// Extracts plain text from uploaded study files entirely in the browser,
// so the app needs no server and can run on free static hosting.
// The PDF and DOCX libraries are loaded only when a file of that type is picked.

const MAX_BYTES = 6 * 1024 * 1024;
const MAX_CHARS = 38000;
const TEXT_EXTS = ['.txt', '.md', '.csv', '.json', '.tsv'];

function extOf(name) {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i).toLowerCase() : '';
}

async function pdfToText(buffer) {
  const pdfjs = await import('pdfjs-dist');
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages = [];
  for (let n = 1; n <= pdf.numPages; n += 1) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    let line = '';
    const lines = [];
    for (const item of content.items) {
      line += item.str;
      if (item.hasEOL) { lines.push(line); line = ''; } else if (item.str) line += ' ';
    }
    if (line) lines.push(line);
    pages.push(lines.join('\n'));
    if (pages.join('\n').length > MAX_CHARS) break;
  }
  return pages.join('\n\n');
}

async function docxToText(buffer) {
  const mammoth = await import('mammoth');
  const result = await (mammoth.default || mammoth).extractRawText({ arrayBuffer: buffer });
  return result?.value || '';
}

export async function extractTextFromFile(file) {
  const fileName = String(file.name || 'uploaded-notes.txt').slice(0, 160);
  if (file.size > MAX_BYTES) {
    throw new Error('That file is over 6 MB. Try a smaller file or paste the text instead.');
  }
  const ext = extOf(fileName);
  let extracted;
  try {
    if (ext === '.pdf' || file.type === 'application/pdf') {
      extracted = await pdfToText(await file.arrayBuffer());
    } else if (ext === '.docx' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      extracted = await docxToText(await file.arrayBuffer());
    } else if (TEXT_EXTS.includes(ext) || (file.type || '').startsWith('text/')) {
      extracted = await file.text();
    } else {
      throw new Error('Unsupported file type. Upload a PDF, DOCX, TXT, MD, or CSV file.');
    }
  } catch (err) {
    if (err?.message?.startsWith('Unsupported')) throw err;
    console.error('File extraction error:', err);
    throw new Error('Could not read that file. Try saving it as a plain PDF, DOCX, or TXT and upload again.');
  }

  const text = extracted
    .replace(/\r\n/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_CHARS);

  if (text.length < 20) {
    throw new Error('Could not find readable text in this file. If it is a scanned image PDF, paste the text directly instead.');
  }
  return { fileName, text, charCount: text.length };
}
