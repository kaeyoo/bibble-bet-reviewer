import fs from 'node:fs';
import path from 'node:path';
import mammoth from 'mammoth';
import PDFDocument from 'pdfkit';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

export function safeBaseName(name, fallback = 'studybibble-document') {
  const base = path.basename(String(name || fallback), path.extname(String(name || ''))).trim();
  const cleaned = base.replace(/[^a-zA-Z0-9._ -]+/g, '_').replace(/\s+/g, '_').slice(0, 80);
  return cleaned || fallback;
}

const FONT_CANDIDATES = {
  regular: [
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
    '/usr/share/fonts/truetype/freefont/FreeSans.ttf',
  ],
  bold: [
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
    '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf',
  ],
  mono: [
    '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',
    '/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf',
  ],
};

function findExistingPath(candidates) {
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p;
    } catch {
      // ignore
    }
  }
  return null;
}

const UNICODE_FONTS = {
  regular: findExistingPath(FONT_CANDIDATES.regular),
  bold: findExistingPath(FONT_CANDIDATES.bold),
  mono: findExistingPath(FONT_CANDIDATES.mono),
};

function registerPdfFonts(doc) {
  const hasUnicode = Boolean(UNICODE_FONTS.regular && UNICODE_FONTS.bold);
  if (hasUnicode) {
    doc.registerFont('SB-Regular', UNICODE_FONTS.regular);
    doc.registerFont('SB-Bold', UNICODE_FONTS.bold);
    doc.registerFont('SB-Mono', UNICODE_FONTS.mono || UNICODE_FONTS.regular);
    return { regular: 'SB-Regular', bold: 'SB-Bold', mono: 'SB-Mono', unicode: true };
  }
  return { regular: 'Helvetica', bold: 'Helvetica-Bold', mono: 'Courier', unicode: false };
}

function sanitizePdfText(str, hasUnicode = false) {
  const raw = String(str || '').replace(/\u0000/g, '');
  if (hasUnicode) {
    // Strip surrogate-pair emojis unsupported by DejaVu while keeping all math, Greek, arrows, sub/superscripts
    return raw.replace(/[\uD800-\uDFFF]/g, '');
  }
  return raw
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

function drawSafePdfFooters(doc, fonts, label = 'StudyBibble') {
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(i);
    const savedBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc
      .font(fonts.regular)
      .fontSize(8.5)
      .fillColor('#6A5A86')
      .text(
        sanitizePdfText(`${label} · Page ${i + 1} of ${range.count}`, fonts.unicode),
        doc.page.margins.left,
        doc.page.height - 28,
        {
          width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
          align: 'right',
          lineBreak: false,
        }
      );
    doc.page.margins.bottom = savedBottom;
  }
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\u0000/g, '');
}

// ---------------------------------------------------------------------------
// 1. RICH WORD (.docx) BUILDER HELPERS
// ---------------------------------------------------------------------------

const DOCX_FONT = 'Calibri';
const DOCX_MONO = 'Consolas';
const COLOR_INK = '1F1933';
const COLOR_HEAD1 = '2A1F4A';
const COLOR_HEAD2 = '6E38A6';
const COLOR_MUTED = '6A5A86';
const COLOR_BORDER = 'D4C2E4';
const COLOR_HEADER_BG = 'EFE5FA';
const COLOR_ZEBRA_BG = 'FAF7FD';
const COLOR_CALLOUT_BG = 'F5EEFC';
const COLOR_CALLOUT_BORDER = '9A4EC9';

const SUB_MAP = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '₊': '+', '₋': '-' };
const SUP_MAP = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-' };

function buildChemistryRuns(text, baseStyle = {}) {
  const runs = [];
  const str = String(text || '');
  let buf = '';
  const flush = () => {
    if (buf) {
      runs.push(new TextRun({ font: DOCX_FONT, size: 22, color: COLOR_INK, ...baseStyle, text: buf }));
      buf = '';
    }
  };
  for (const ch of str) {
    if (SUB_MAP[ch]) {
      flush();
      runs.push(new TextRun({ font: DOCX_FONT, size: 22, color: COLOR_INK, ...baseStyle, text: SUB_MAP[ch], subScript: true }));
    } else if (SUP_MAP[ch]) {
      flush();
      runs.push(new TextRun({ font: DOCX_FONT, size: 22, color: COLOR_INK, ...baseStyle, text: SUP_MAP[ch], superScript: true }));
    } else {
      buf += ch;
    }
  }
  flush();
  return runs.length ? runs : [new TextRun({ font: DOCX_FONT, size: 22, color: COLOR_INK, ...baseStyle, text: '' })];
}

function parseInlineMarkdownToRuns(line, baseStyle = {}) {
  const runs = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let m;
  const src = String(line || '');
  while ((m = re.exec(src)) !== null) {
    if (m.index > last) {
      runs.push(...buildChemistryRuns(src.slice(last, m.index), baseStyle));
    }
    const tok = m[0];
    if (tok.startsWith('**') && tok.endsWith('**')) {
      runs.push(...buildChemistryRuns(tok.slice(2, -2), { ...baseStyle, bold: true }));
    } else if (tok.startsWith('*') && tok.endsWith('*')) {
      runs.push(...buildChemistryRuns(tok.slice(1, -1), { ...baseStyle, italics: true }));
    } else if (tok.startsWith('`') && tok.endsWith('`')) {
      runs.push(
        new TextRun({
          font: DOCX_MONO,
          size: 20,
          color: '5B2D90',
          shading: { type: ShadingType.CLEAR, fill: 'F3ECFA' },
          text: ` ${tok.slice(1, -1)} `,
        })
      );
    }
    last = re.lastIndex;
  }
  if (last < src.length) {
    runs.push(...buildChemistryRuns(src.slice(last), baseStyle));
  }
  return runs.length ? runs : [new TextRun({ font: DOCX_FONT, size: 22, color: COLOR_INK, ...baseStyle, text: src })];
}

function makeStyledWordTable(headers = [], rows = []) {
  const allRows = [];
  const colCount = Math.max(
    headers.length,
    ...rows.map((r) => (Array.isArray(r) ? r.length : 0)),
    1
  );
  const colWidthPct = Math.floor(100 / colCount);

  const cellBorders = {
    top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
    right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER },
  };

  if (headers.length) {
    allRows.push(
      new TableRow({
        tableHeader: true,
        children: Array.from({ length: colCount }, (_, idx) => {
          const text = String(headers[idx] ?? '').trim();
          return new TableCell({
            width: { size: colWidthPct, type: WidthType.PERCENTAGE },
            shading: { type: ShadingType.CLEAR, fill: COLOR_HEADER_BG },
            borders: cellBorders,
            margins: { top: 100, bottom: 100, left: 130, right: 130 },
            children: [
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: parseInlineMarkdownToRuns(text, { bold: true, size: 20, color: COLOR_HEAD1 }),
              }),
            ],
          });
        }),
      })
    );
  }

  rows.forEach((row, rIdx) => {
    const arr = Array.isArray(row) ? row : [String(row ?? '')];
    allRows.push(
      new TableRow({
        children: Array.from({ length: colCount }, (_, idx) => {
          const text = String(arr[idx] ?? '').trim();
          return new TableCell({
            width: { size: colWidthPct, type: WidthType.PERCENTAGE },
            shading: rIdx % 2 === 1 ? { type: ShadingType.CLEAR, fill: COLOR_ZEBRA_BG } : undefined,
            borders: cellBorders,
            margins: { top: 80, bottom: 80, left: 130, right: 130 },
            children: [
              new Paragraph({
                spacing: { before: 10, after: 10 },
                children: parseInlineMarkdownToRuns(text, { size: 20, color: COLOR_INK }),
              }),
            ],
          });
        }),
      })
    );
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: allRows,
  });
}

function makeCalloutParagraph(label, text) {
  const children = [];
  if (label) {
    children.push(new TextRun({ font: DOCX_FONT, size: 21, bold: true, color: COLOR_HEAD2, text: `${label}: ` }));
  }
  children.push(...parseInlineMarkdownToRuns(text, { size: 21, color: COLOR_INK }));
  return new Paragraph({
    shading: { type: ShadingType.CLEAR, fill: COLOR_CALLOUT_BG },
    border: {
      left: { style: BorderStyle.SINGLE, size: 18, color: COLOR_CALLOUT_BORDER, space: 10 },
    },
    indent: { left: 180, right: 140 },
    spacing: { before: 120, after: 140, line: 276 },
    children,
  });
}

function wrapInStyledDocument({ title, subtitle, children, modeLabel = 'StudyBibble Document Studio' }) {
  const headerPara = new Paragraph({
    alignment: AlignmentType.RIGHT,
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER, space: 4 },
    },
    children: [
      new TextRun({
        font: DOCX_FONT,
        size: 17,
        color: COLOR_MUTED,
        text: `${title || 'StudyBibble Document'}  ·  ${modeLabel}`,
      }),
    ],
  });

  const footerPara = new Paragraph({
    alignment: AlignmentType.RIGHT,
    border: {
      top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDER, space: 4 },
    },
    children: [
      new TextRun({ font: DOCX_FONT, size: 17, color: COLOR_MUTED, text: 'StudyBibble  ·  Page ' }),
      new TextRun({ font: DOCX_FONT, size: 17, color: COLOR_MUTED, children: [PageNumber.CURRENT] }),
      new TextRun({ font: DOCX_FONT, size: 17, color: COLOR_MUTED, text: ' of ' }),
      new TextRun({ font: DOCX_FONT, size: 17, color: COLOR_MUTED, children: [PageNumber.TOTAL_PAGES] }),
    ],
  });

  const body = [];
  if (title) {
    body.push(
      new Paragraph({
        heading: HeadingLevel.TITLE,
        spacing: { before: 0, after: subtitle ? 80 : 180 },
        border: subtitle
          ? undefined
          : { bottom: { style: BorderStyle.SINGLE, size: 8, color: COLOR_CALLOUT_BORDER, space: 6 } },
        children: [new TextRun({ font: DOCX_FONT, size: 36, bold: true, color: COLOR_HEAD1, text: title })],
      })
    );
  }
  if (subtitle) {
    body.push(
      new Paragraph({
        spacing: { before: 0, after: 200 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR_BORDER, space: 6 } },
        children: [new TextRun({ font: DOCX_FONT, size: 20, italics: true, color: COLOR_MUTED, text: subtitle })],
      })
    );
  }

  return new Document({
    creator: 'StudyBibble Document Studio',
    title: title || 'StudyBibble Document',
    styles: {
      default: {
        document: {
          run: { font: DOCX_FONT, size: 22, color: COLOR_INK },
          paragraph: { spacing: { after: 120, line: 276 } },
        },
        heading1: {
          run: { font: DOCX_FONT, size: 30, bold: true, color: COLOR_HEAD1 },
          paragraph: { spacing: { before: 260, after: 120 }, keepNext: true },
        },
        heading2: {
          run: { font: DOCX_FONT, size: 26, bold: true, color: COLOR_HEAD2 },
          paragraph: { spacing: { before: 220, after: 100 }, keepNext: true },
        },
        heading3: {
          run: { font: DOCX_FONT, size: 23, bold: true, color: COLOR_HEAD1 },
          paragraph: { spacing: { before: 160, after: 80 }, keepNext: true },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 }, // 0.75 in crisp margins
          },
        },
        headers: { default: new Header({ children: [headerPara] }) },
        footers: { default: new Footer({ children: [footerPara] }) },
        children: [...body, ...children],
      },
    ],
  });
}

// ---------------------------------------------------------------------------
// 2. LAYOUT-PRESERVING PDF -> WORD ENGINE (pdfjs-dist geometry + docx OOXML)
// ---------------------------------------------------------------------------

function detectFontFlags(fontName = '', fontFamily = '') {
  const combined = `${fontName} ${fontFamily}`.toLowerCase();
  return {
    bold: /bold|black|heavy|demi|semibold|extrabold|medi/.test(combined),
    italics: /italic|oblique/.test(combined),
    mono: /mono|courier|consolas|code/.test(combined),
  };
}

function median(nums) {
  if (!nums.length) return 11;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function extractLinesFromPage(textContent, viewportWidth) {
  const styles = textContent.styles || {};
  const rawItems = (textContent.items || [])
    .filter((it) => typeof it.str === 'string' && it.str.length > 0)
    .map((it) => {
      const tr = it.transform || [12, 0, 0, 12, 0, 0];
      const fontSize = Math.max(6, Math.round(Math.hypot(tr[0], tr[1]) * 10) / 10 || Math.abs(tr[3]) || 11);
      const x = tr[4] || 0;
      const y = tr[5] || 0;
      const width = Number(it.width) || it.str.length * fontSize * 0.5;
      const styleInfo = styles[it.fontName] || {};
      const flags = detectFontFlags(it.fontName, styleInfo.fontFamily);
      return { str: it.str, x, y, width, fontSize, ...flags };
    });

  if (!rawItems.length) return [];

  // Sort top-to-bottom (higher PDF y first), then left-to-right
  rawItems.sort((a, b) => b.y - a.y || a.x - b.x);

  const lines = [];
  for (const item of rawItems) {
    const tol = Math.max(2.5, item.fontSize * 0.45);
    let target = lines.find((ln) => Math.abs(ln.y - item.y) <= tol);
    if (!target) {
      target = { y: item.y, items: [], maxFont: item.fontSize, minX: item.x, maxX: item.x + item.width };
      lines.push(target);
    }
    target.items.push(item);
    target.maxFont = Math.max(target.maxFont, item.fontSize);
    target.minX = Math.min(target.minX, item.x);
    target.maxX = Math.max(target.maxX, item.x + item.width);
  }

  // Sort items within each line left-to-right and segment into horizontal columns when wide gaps exist
  return lines
    .sort((a, b) => b.y - a.y)
    .map((ln) => {
      ln.items.sort((a, b) => a.x - b.x);
      const segments = [];
      let curSeg = null;
      for (const it of ln.items) {
        if (!curSeg) {
          curSeg = { x: it.x, endX: it.x + it.width, items: [it] };
          segments.push(curSeg);
        } else {
          const gap = it.x - curSeg.endX;
          const colGapThreshold = Math.max(18, ln.maxFont * 2.1);
          if (gap > colGapThreshold) {
            curSeg = { x: it.x, endX: it.x + it.width, items: [it] };
            segments.push(curSeg);
          } else {
            // Insert space if there is a visible word gap
            const prev = curSeg.items[curSeg.items.length - 1];
            if (gap > ln.maxFont * 0.18 && !prev.str.endsWith(' ') && !it.str.startsWith(' ')) {
              curSeg.items.push({ ...it, str: ' ', width: gap });
            }
            curSeg.items.push(it);
            curSeg.endX = Math.max(curSeg.endX, it.x + it.width);
          }
        }
      }

      const fullText = segments
        .map((seg) => seg.items.map((i) => i.str).join('').trim())
        .filter(Boolean)
        .join('   ')
        .trim();

      const nonEmptyChars = ln.items.reduce((acc, i) => acc + i.str.trim().length, 0);
      const boldChars = ln.items.reduce((acc, i) => acc + (i.bold ? i.str.trim().length : 0), 0);

      return {
        y: ln.y,
        minX: ln.minX,
        maxX: ln.maxX,
        viewportWidth,
        fontSize: ln.maxFont,
        isMostlyBold: nonEmptyChars > 0 && boldChars / nonEmptyChars >= 0.72,
        segments,
        text: fullText,
      };
    })
    .filter((ln) => ln.text.length > 0);
}

function itemsToDocxRuns(items, fontSizePt) {
  const halfPts = Math.max(16, Math.min(48, Math.round(fontSizePt * 2)));
  const merged = [];
  for (const it of items) {
    const prev = merged[merged.length - 1];
    if (prev && prev.bold === it.bold && prev.italics === it.italics && prev.mono === it.mono) {
      prev.str += it.str;
    } else {
      merged.push({ str: it.str, bold: it.bold, italics: it.italics, mono: it.mono });
    }
  }
  const out = [];
  for (const seg of merged) {
    out.push(
      ...buildChemistryRuns(seg.str, {
        font: seg.mono ? DOCX_MONO : DOCX_FONT,
        size: halfPts,
        bold: seg.bold,
        italics: seg.italics,
      })
    );
  }
  return out;
}

function isBulletLine(text) {
  return /^[•◦▪▫●○‣⁃\-–—*]\s+/.test(text);
}

function isNumberedLine(text) {
  return /^(?:\d{1,3}[.)]|[a-zA-Z][.)]|\([a-zA-Z0-9]{1,3}\))\s+/.test(text);
}

function isEquationLike(text) {
  return /[=→←↔≤≥≈±∑∫√]/.test(text) && text.length < 110;
}

function buildPageElementsFromLines(lines, bodySize) {
  const elements = [];
  let i = 0;

  // Estimate left/right margins for paragraph-wrapping detection
  const leftMargin = lines.length ? Math.min(...lines.map((l) => l.minX)) : 50;
  const rightEdge = lines.length ? Math.max(...lines.map((l) => l.maxX)) : 540;
  const contentWidth = Math.max(200, rightEdge - leftMargin);

  while (i < lines.length) {
    const ln = lines[i];

    // 1. Detect multi-column table block (2+ consecutive lines with >=2 aligned segments)
    if (ln.segments.length >= 2 && ln.segments.length <= 8) {
      const tableLines = [ln];
      let j = i + 1;
      while (j < lines.length && lines[j].segments.length >= 2 && lines[j].segments.length <= 8) {
        const yGap = lines[j - 1].y - lines[j].y;
        if (yGap > bodySize * 3.4) break;
        tableLines.push(lines[j]);
        j++;
      }
      if (tableLines.length >= 2) {
        const rawRows = tableLines.map((tl) =>
          tl.segments.map((seg) => seg.items.map((x) => x.str).join('').trim())
        );
        const firstBold = tableLines[0].isMostlyBold || tableLines[0].fontSize >= bodySize * 1.04;
        const headers = firstBold ? rawRows[0] : [];
        const dataRows = firstBold ? rawRows.slice(1) : rawRows;
        elements.push(makeStyledWordTable(headers, dataRows));
        elements.push(new Paragraph({ spacing: { before: 60, after: 100 }, children: [] }));
        i = j;
        continue;
      }
    }

    // 2. Detect headings (by relative font size or short bold section titles)
    const sizeRatio = ln.fontSize / Math.max(8, bodySize);
    const isCentered = Math.abs((ln.minX + ln.maxX) / 2 - ln.viewportWidth / 2) < ln.viewportWidth * 0.14;
    const isShortTitle = ln.text.length <= 120 && !/[.,;]$/.test(ln.text);

    if (sizeRatio >= 1.38 && isShortTitle) {
      elements.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment: isCentered ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { before: 240, after: 100 },
          children: [new TextRun({ font: DOCX_FONT, size: 30, bold: true, color: COLOR_HEAD1, text: ln.text })],
        })
      );
      i++;
      continue;
    }

    if ((sizeRatio >= 1.16 || (ln.isMostlyBold && sizeRatio >= 1.03 && ln.text.length <= 90)) && isShortTitle && !isBulletLine(ln.text)) {
      elements.push(
        new Paragraph({
          heading: sizeRatio >= 1.2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
          alignment: isCentered ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { before: 180, after: 80 },
          children: [
            new TextRun({
              font: DOCX_FONT,
              size: sizeRatio >= 1.2 ? 26 : 23,
              bold: true,
              color: sizeRatio >= 1.2 ? COLOR_HEAD2 : COLOR_HEAD1,
              text: ln.text,
            }),
          ],
        })
      );
      i++;
      continue;
    }

    // 3. Bullet items (join continuation lines indented past bullet)
    if (isBulletLine(ln.text)) {
      const cleanedItems = ln.segments.flatMap((s) => s.items);
      const firstStr = cleanedItems[0]?.str || '';
      const strippedFirst = firstStr.replace(/^[•◦▪▫●○‣⁃\-–—*]\s*/, '');
      const runItems = [{ ...cleanedItems[0], str: strippedFirst }, ...cleanedItems.slice(1)];
      let j = i + 1;
      while (j < lines.length) {
        const nxt = lines[j];
        const yGap = lines[j - 1].y - nxt.y;
        if (
          yGap > bodySize * 1.9 ||
          isBulletLine(nxt.text) ||
          isNumberedLine(nxt.text) ||
          nxt.fontSize / bodySize >= 1.15 ||
          nxt.segments.length >= 2 ||
          nxt.minX < ln.minX - 6
        ) {
          break;
        }
        runItems.push({ str: ' ', bold: false, italics: false, mono: false }, ...nxt.segments.flatMap((s) => s.items));
        j++;
      }
      elements.push(
        new Paragraph({
          bullet: { level: Math.min(2, Math.max(0, Math.floor((ln.minX - leftMargin) / 22))) },
          spacing: { before: 30, after: 65, line: 270 },
          children: itemsToDocxRuns(runItems, bodySize),
        })
      );
      i = j;
      continue;
    }

    // 4. Numbered list items
    if (isNumberedLine(ln.text)) {
      const runItems = [...ln.segments.flatMap((s) => s.items)];
      let j = i + 1;
      while (j < lines.length) {
        const nxt = lines[j];
        const yGap = lines[j - 1].y - nxt.y;
        if (
          yGap > bodySize * 1.9 ||
          isBulletLine(nxt.text) ||
          isNumberedLine(nxt.text) ||
          nxt.fontSize / bodySize >= 1.15 ||
          nxt.segments.length >= 2
        ) {
          break;
        }
        runItems.push({ str: ' ', bold: false, italics: false, mono: false }, ...nxt.segments.flatMap((s) => s.items));
        j++;
      }
      elements.push(
        new Paragraph({
          indent: { left: 360, hanging: 240 },
          spacing: { before: 30, after: 75, line: 270 },
          children: itemsToDocxRuns(runItems, bodySize),
        })
      );
      i = j;
      continue;
    }

    // 5. Standalone centered equation / formula callout
    if (isEquationLike(ln.text) && isCentered) {
      elements.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          shading: { type: ShadingType.CLEAR, fill: COLOR_CALLOUT_BG },
          spacing: { before: 100, after: 120 },
          children: itemsToDocxRuns(ln.segments.flatMap((s) => s.items), bodySize * 1.05),
        })
      );
      i++;
      continue;
    }

    // 6. Prose paragraph — ONLY merge consecutive wrapped lines when the previous line reaches near right edge
    const paraItems = [...ln.segments.flatMap((s) => s.items)];
    let j = i + 1;
    while (j < lines.length) {
      const prev = lines[j - 1];
      const nxt = lines[j];
      const yGap = prev.y - nxt.y;
      const prevFillRatio = (prev.maxX - leftMargin) / contentWidth;
      const startsNewPara =
        yGap > bodySize * 1.85 ||
        prevFillRatio < 0.72 ||
        isBulletLine(nxt.text) ||
        isNumberedLine(nxt.text) ||
        isEquationLike(prev.text) ||
        nxt.fontSize / bodySize >= 1.15 ||
        nxt.segments.length >= 2 ||
        (nxt.minX - leftMargin > 16 && prev.minX - leftMargin <= 8); // first-line indent
      if (startsNewPara) break;
      const endsWithHyphen = /-$/.test(prev.text) && !/\s-$/.test(prev.text);
      if (endsWithHyphen) {
        const lastIt = paraItems[paraItems.length - 1];
        if (lastIt) lastIt.str = lastIt.str.replace(/-$/, '');
      } else {
        paraItems.push({ str: ' ', bold: false, italics: false, mono: false });
      }
      paraItems.push(...nxt.segments.flatMap((s) => s.items));
      j++;
    }

    elements.push(
      new Paragraph({
        alignment: isCentered && j === i + 1 ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { before: 20, after: 120, line: 276 },
        children: itemsToDocxRuns(paraItems, bodySize),
      })
    );
    i = j;
  }

  return elements;
}

async function convertPdfViaGeminiAi(buffer, baseTitle, { apiKey, models = [] }) {
  if (!apiKey) return null;
  const pdfBase64 = buffer.toString('base64');
  // Limit inline PDF payload size to ~8 MB base64 for fast Gemini turnaround
  if (pdfBase64.length > 10_500_000) return null;

  const prompt = [
    'Convert this PDF faithfully into a rich, structured Microsoft Word document JSON AST.',
    'Preserve ALL headings, paragraphs, bold/italic emphasis, chemical formulas/equations (using Unicode subscripts/superscripts like H₂O, SO₄²⁻, ΔH°, →), bullet lists, numbered lists, callout boxes, and EVERY table with exact headers and rows.',
    'Perform accurate OCR if any pages are scanned images or handwritten notes.',
    'Return ONLY valid JSON matching this schema:',
    '{',
    '  "title": "Document title",',
    '  "subtitle": "Optional subtitle or course/date line",',
    '  "blocks": [',
    '    { "type": "h1" | "h2" | "h3", "text": "..." },',
    '    { "type": "paragraph", "text": "Supports **bold**, *italic*, `code`, and Unicode H₂O" },',
    '    { "type": "bullet", "items": ["...", "..."] },',
    '    { "type": "numbered", "items": ["...", "..."] },',
    '    { "type": "table", "headers": ["Col 1", "Col 2"], "rows": [["a", "b"]] },',
    '    { "type": "callout", "label": "Key Formula / Note", "text": "..." },',
    '    { "type": "pageBreak" }',
    '  ]',
    '}',
  ].join('\n');

  const candidateModels = models.length ? models : ['gemini-2.5-flash', 'gemini-flash-latest'];
  for (const modelName of candidateModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35000);
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        modelName
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { inlineData: { mimeType: 'application/pdf', data: pdfBase64 } },
                { text: prompt },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.15,
            maxOutputTokens: 8192,
            responseMimeType: 'application/json',
          },
        }),
      });
      clearTimeout(timer);
      if (!upstream.ok) continue;
      const data = await upstream.json().catch(() => ({}));
      const rawJson = (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
      if (!rawJson) continue;
      const ast = JSON.parse(rawJson.replace(/^```json\s*/i, '').replace(/```\s*$/, ''));
      if (!ast || !Array.isArray(ast.blocks) || !ast.blocks.length) continue;

      const children = [];
      for (const blk of ast.blocks) {
        if (!blk || !blk.type) continue;
        if (blk.type === 'h1') {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_1,
              children: parseInlineMarkdownToRuns(blk.text, { size: 30, bold: true, color: COLOR_HEAD1 }),
            })
          );
        } else if (blk.type === 'h2') {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_2,
              children: parseInlineMarkdownToRuns(blk.text, { size: 26, bold: true, color: COLOR_HEAD2 }),
            })
          );
        } else if (blk.type === 'h3') {
          children.push(
            new Paragraph({
              heading: HeadingLevel.HEADING_3,
              children: parseInlineMarkdownToRuns(blk.text, { size: 23, bold: true, color: COLOR_HEAD1 }),
            })
          );
        } else if (blk.type === 'paragraph' && blk.text) {
          children.push(
            new Paragraph({
              spacing: { before: 20, after: 120, line: 276 },
              children: parseInlineMarkdownToRuns(blk.text),
            })
          );
        } else if (blk.type === 'bullet' && Array.isArray(blk.items)) {
          blk.items.forEach((item) => {
            if (!String(item || '').trim()) return;
            children.push(
              new Paragraph({
                bullet: { level: 0 },
                spacing: { before: 20, after: 65, line: 270 },
                children: parseInlineMarkdownToRuns(item),
              })
            );
          });
        } else if (blk.type === 'numbered' && Array.isArray(blk.items)) {
          blk.items.forEach((item, idx) => {
            if (!String(item || '').trim()) return;
            children.push(
              new Paragraph({
                indent: { left: 360, hanging: 240 },
                spacing: { before: 20, after: 65, line: 270 },
                children: [
                  new TextRun({ font: DOCX_FONT, size: 22, bold: true, color: COLOR_HEAD2, text: `${idx + 1}. ` }),
                  ...parseInlineMarkdownToRuns(item),
                ],
              })
            );
          });
        } else if (blk.type === 'table' && (Array.isArray(blk.headers) || Array.isArray(blk.rows))) {
          children.push(makeStyledWordTable(blk.headers || [], blk.rows || []));
          children.push(new Paragraph({ spacing: { before: 60, after: 100 }, children: [] }));
        } else if (blk.type === 'callout' && blk.text) {
          children.push(makeCalloutParagraph(blk.label || 'Note', blk.text));
        } else if (blk.type === 'pageBreak') {
          children.push(new Paragraph({ children: [new PageBreak()] }));
        }
      }

      if (!children.length) continue;
      const doc = wrapInStyledDocument({
        title: String(ast.title || baseTitle).slice(0, 140),
        subtitle: ast.subtitle ? String(ast.subtitle).slice(0, 180) : 'AI Smart Reconstructed Word Document',
        children,
        modeLabel: 'AI Smart Word',
      });
      const docxBuf = await Packer.toBuffer(doc);
      return { buffer: docxBuf, engine: 'ai', pages: null };
    } catch {
      clearTimeout(timer);
      continue;
    }
  }
  return null;
}

export async function convertPdfToDocx(buffer, originalName, { mode = 'layout', apiKey = '', models = [] } = {}) {
  const base = safeBaseName(originalName, 'converted-pdf');
  const displayTitle = base.replace(/_/g, ' ');

  if (mode === 'ai' && apiKey) {
    const aiResult = await convertPdfViaGeminiAi(buffer, displayTitle, { apiKey, models });
    if (aiResult) return { ...aiResult, filename: `${base}.docx` };
  }

  // Tier 1: Local layout-preserving pdfjs-dist extraction
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
    isEvalSupported: false,
  });
  const pdf = await loadingTask.promise;
  const pageCount = Math.min(pdf.numPages || 0, 40);

  const pagesLines = [];
  const allFontSizes = [];
  let totalChars = 0;

  for (let p = 1; p <= pageCount; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();
    const lines = extractLinesFromPage(textContent, viewport.width || 612);
    lines.forEach((ln) => {
      totalChars += ln.text.length;
      if (ln.text.length > 25) allFontSizes.push(ln.fontSize);
    });
    pagesLines.push(lines);
  }

  await pdf.destroy();

  // Scanned PDF auto-OCR fallback using Gemini when no selectable text exists
  if (totalChars < 20) {
    if (apiKey) {
      const ocrResult = await convertPdfViaGeminiAi(buffer, displayTitle, { apiKey, models });
      if (ocrResult) return { ...ocrResult, filename: `${base}.docx` };
    }
    const err = new Error('No selectable text found in this PDF (scanned image PDFs need AI Smart Reconstruct mode).');
    err.statusCode = 422;
    throw err;
  }

  const bodySize = median(allFontSizes);
  const children = [];

  pagesLines.forEach((lines, idx) => {
    if (idx > 0 && lines.length) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
    children.push(...buildPageElementsFromLines(lines, bodySize));
  });

  const doc = wrapInStyledDocument({
    title: displayTitle,
    subtitle: `${pageCount} page${pageCount === 1 ? '' : 's'} · Layout-preserved Word output`,
    children,
    modeLabel: 'Layout-Preserved Word',
  });

  const docxBuf = await Packer.toBuffer(doc);
  return {
    buffer: docxBuf,
    filename: `${base}.docx`,
    engine: 'layout',
    pages: pageCount,
  };
}

// ---------------------------------------------------------------------------
// 3. MARKDOWN / BIBBLE REPLY -> RICH WORD (.docx) & PDF
// ---------------------------------------------------------------------------

function parseMarkdownToBlocks(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', text: codeLines.join('\n') });
      continue;
    }

    // Markdown pipe table
    if (trimmed.includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      const splitRow = (row) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());
      const headers = splitRow(trimmed);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Headings
    if (/^#\s+/.test(trimmed)) {
      blocks.push({ type: 'h1', text: trimmed.replace(/^#\s+/, '') });
      i++;
      continue;
    }
    if (/^##\s+/.test(trimmed)) {
      blocks.push({ type: 'h2', text: trimmed.replace(/^##\s+/, '') });
      i++;
      continue;
    }
    if (/^#{3,6}\s+/.test(trimmed)) {
      blocks.push({ type: 'h3', text: trimmed.replace(/^#{3,6}\s+/, '') });
      i++;
      continue;
    }

    // Blockquote / callout
    if (/^>\s?/.test(trimmed)) {
      const qLines = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'callout', text: qLines.join(' ') });
      continue;
    }

    // Bullet item
    if (/^[-*•]\s+/.test(trimmed)) {
      blocks.push({ type: 'li', text: trimmed.replace(/^[-*•]\s+/, '') });
      i++;
      continue;
    }

    // Numbered item
    const numMatch = trimmed.match(/^(\d+[.)])\s+(.*)$/);
    if (numMatch) {
      blocks.push({ type: 'ol', marker: numMatch[1], text: numMatch[2] });
      i++;
      continue;
    }

    blocks.push({ type: 'p', text: trimmed });
    i++;
  }
  return blocks;
}

export async function convertMarkdownToDocx(text, title = 'StudyBibble Notes') {
  const base = safeBaseName(title, 'studybibble-notes');
  const blocks = parseMarkdownToBlocks(text);
  const children = [];

  for (const blk of blocks) {
    if (blk.type === 'h1') {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: parseInlineMarkdownToRuns(blk.text, { size: 30, bold: true, color: COLOR_HEAD1 }),
        })
      );
    } else if (blk.type === 'h2') {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          children: parseInlineMarkdownToRuns(blk.text, { size: 26, bold: true, color: COLOR_HEAD2 }),
        })
      );
    } else if (blk.type === 'h3') {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_3,
          children: parseInlineMarkdownToRuns(blk.text, { size: 23, bold: true, color: COLOR_HEAD1 }),
        })
      );
    } else if (blk.type === 'li') {
      children.push(
        new Paragraph({
          bullet: { level: 0 },
          spacing: { before: 20, after: 65, line: 270 },
          children: parseInlineMarkdownToRuns(blk.text),
        })
      );
    } else if (blk.type === 'ol') {
      children.push(
        new Paragraph({
          indent: { left: 360, hanging: 240 },
          spacing: { before: 20, after: 65, line: 270 },
          children: [
            new TextRun({ font: DOCX_FONT, size: 22, bold: true, color: COLOR_HEAD2, text: `${blk.marker} ` }),
            ...parseInlineMarkdownToRuns(blk.text),
          ],
        })
      );
    } else if (blk.type === 'table') {
      children.push(makeStyledWordTable(blk.headers, blk.rows));
      children.push(new Paragraph({ spacing: { before: 60, after: 100 }, children: [] }));
    } else if (blk.type === 'callout') {
      children.push(makeCalloutParagraph('Bibble Note', blk.text));
    } else if (blk.type === 'code') {
      children.push(
        new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: 'F4EFFA' },
          indent: { left: 180, right: 180 },
          spacing: { before: 80, after: 120, line: 240 },
          children: [new TextRun({ font: DOCX_MONO, size: 19, color: '3D2466', text: blk.text })],
        })
      );
    } else {
      children.push(
        new Paragraph({
          spacing: { before: 20, after: 120, line: 276 },
          children: parseInlineMarkdownToRuns(blk.text),
        })
      );
    }
  }

  const doc = wrapInStyledDocument({
    title: String(title || 'StudyBibble Notes').slice(0, 120),
    subtitle: 'Exported from StudyBibble AI Study Companion',
    children,
    modeLabel: 'Bibble Study Notes',
  });
  const docxBuf = await Packer.toBuffer(doc);
  return { buffer: docxBuf, filename: `${base}.docx` };
}

// ---------------------------------------------------------------------------
// 4. RICH DOCX -> PDF & MARKDOWN -> PDF (Tables, Images, Unicode, Safe Footers)
// ---------------------------------------------------------------------------

function extractMammothBlocks(html) {
  const blocks = [];
  const src = String(html || '');
  // Tokenize top-level tables, headings, paragraphs, list items, blockquotes, pre, and embedded images
  const tokenRe = /<(table|h1|h2|h3|h4|p|li|blockquote|pre)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = tokenRe.exec(src)) !== null) {
    const tag = m[1].toLowerCase();
    const inner = m[2];

    if (tag === 'table') {
      const rowMatches = [...inner.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
      const rows = rowMatches
        .map((rm) =>
          [...rm[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((cm) =>
            decodeHtmlEntities(cm[1].replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''))
              .replace(/[ \t]+/g, ' ')
              .trim()
          )
        )
        .filter((r) => r.length > 0);
      if (rows.length) {
        blocks.push({ type: 'table', headers: rows[0], rows: rows.slice(1) });
      }
      continue;
    }

    // Check for embedded raster images inside paragraph
    const imgMatch = inner.match(/<img\b[^>]*src="data:image\/(png|jpeg|jpg);base64,([^"]+)"[^>]*>/i);
    if (imgMatch) {
      try {
        blocks.push({ type: 'image', buffer: Buffer.from(imgMatch[2], 'base64') });
      } catch {
        // ignore invalid image
      }
    }

    const plain = decodeHtmlEntities(
      inner.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
    )
      .replace(/[ \t]+/g, ' ')
      .trim();
    if (!plain) continue;

    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      blocks.push({ type: tag === 'h4' ? 'h3' : tag, text: plain });
    } else if (tag === 'li') {
      blocks.push({ type: 'li', text: plain });
    } else if (tag === 'blockquote') {
      blocks.push({ type: 'callout', text: plain });
    } else if (tag === 'pre') {
      blocks.push({ type: 'code', text: plain });
    } else {
      blocks.push({ type: 'p', text: plain });
    }
  }
  return blocks;
}

function drawPdfTable(doc, fonts, headers = [], rows = []) {
  const allRows = headers.length ? [headers, ...rows] : rows;
  if (!allRows.length) return;
  const colCount = Math.max(...allRows.map((r) => r.length), 1);
  const availWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const colW = availWidth / colCount;
  const startX = doc.page.margins.left;

  allRows.forEach((row, rIdx) => {
    const isHeader = headers.length > 0 && rIdx === 0;
    const fontName = isHeader ? fonts.bold : fonts.regular;
    const fontSize = isHeader ? 9.5 : 9;
    doc.font(fontName).fontSize(fontSize);

    const cellHeights = Array.from({ length: colCount }, (_, cIdx) => {
      const txt = sanitizePdfText(String(row[cIdx] ?? '').replace(/\*\*/g, ''), fonts.unicode);
      return doc.heightOfString(txt || ' ', { width: colW - 12 }) + 10;
    });
    const rowH = Math.max(20, ...cellHeights);

    if (doc.y + rowH > doc.page.height - doc.page.margins.bottom - 12) {
      doc.addPage();
    }

    const y = doc.y;
    for (let cIdx = 0; cIdx < colCount; cIdx++) {
      const x = startX + cIdx * colW;
      const txt = sanitizePdfText(String(row[cIdx] ?? '').replace(/\*\*/g, ''), fonts.unicode);
      if (isHeader) {
        doc.rect(x, y, colW, rowH).fillAndStroke('#EFE5FA', '#D4C2E4');
      } else if (rIdx % 2 === 0) {
        doc.rect(x, y, colW, rowH).fillAndStroke('#FAF7FD', '#D4C2E4');
      } else {
        doc.rect(x, y, colW, rowH).strokeColor('#D4C2E4').lineWidth(0.6).stroke();
      }
      doc
        .font(fontName)
        .fontSize(fontSize)
        .fillColor(isHeader ? '#2A1F4A' : '#1F1933')
        .text(txt, x + 6, y + 5, { width: colW - 12 });
    }
    doc.y = y + rowH;
  });
  doc.moveDown(0.5);
}

export function buildRichPdfBuffer({ title, blocks, footerLabel = 'StudyBibble' }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 52, bottom: 52, left: 52, right: 52 },
      bufferPages: true,
      info: {
        Title: sanitizePdfText(title || 'StudyBibble Document', false),
        Creator: 'StudyBibble Document Studio',
      },
    });
    const fonts = registerPdfFonts(doc);
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    if (title) {
      doc.font(fonts.bold).fontSize(17).fillColor('#2A1F4A').text(sanitizePdfText(title, fonts.unicode), { align: 'left' });
      doc.moveDown(0.35);
      doc
        .moveTo(doc.page.margins.left, doc.y)
        .lineTo(doc.page.width - doc.page.margins.right, doc.y)
        .lineWidth(1.2)
        .strokeColor('#C898E4')
        .stroke();
      doc.moveDown(0.7);
    }

    const cleanMd = (t) => sanitizePdfText(String(t || '').replace(/\*\*/g, '').replace(/`([^`]+)`/g, '$1'), fonts.unicode);

    for (const blk of blocks) {
      if (blk.type === 'table') {
        drawPdfTable(doc, fonts, blk.headers, blk.rows);
        continue;
      }
      if (blk.type === 'image' && blk.buffer) {
        try {
          if (doc.y > doc.page.height - 200) doc.addPage();
          doc.image(blk.buffer, {
            fit: [doc.page.width - 104, 240],
            align: 'center',
          });
          doc.moveDown(0.5);
        } catch {
          // skip unsupported image buffer
        }
        continue;
      }
      const txt = cleanMd(blk.text);
      if (!txt.trim()) continue;
      if (blk.type === 'h1') {
        doc.moveDown(0.45);
        doc.font(fonts.bold).fontSize(14.5).fillColor('#2A1F4A').text(txt);
        doc.moveDown(0.2);
      } else if (blk.type === 'h2') {
        doc.moveDown(0.35);
        doc.font(fonts.bold).fontSize(12.5).fillColor('#6E38A6').text(txt);
        doc.moveDown(0.18);
      } else if (blk.type === 'h3') {
        doc.moveDown(0.25);
        doc.font(fonts.bold).fontSize(11).fillColor('#2A1F4A').text(txt);
        doc.moveDown(0.12);
      } else if (blk.type === 'li') {
        doc.font(fonts.regular).fontSize(10.2).fillColor('#1F1933').text(`  •  ${txt}`, { lineGap: 3 });
        doc.moveDown(0.16);
      } else if (blk.type === 'ol') {
        doc.font(fonts.regular).fontSize(10.2).fillColor('#1F1933').text(`  ${blk.marker || '1.'}  ${txt}`, { lineGap: 3 });
        doc.moveDown(0.16);
      } else if (blk.type === 'callout') {
        const startY = doc.y;
        const boxW = doc.page.width - doc.page.margins.left - doc.page.margins.right;
        doc.font(fonts.regular).fontSize(10);
        const h = doc.heightOfString(txt, { width: boxW - 22 }) + 14;
        if (startY + h > doc.page.height - doc.page.margins.bottom) doc.addPage();
        const y = doc.y;
        doc.rect(doc.page.margins.left, y, boxW, h).fill('#F5EEFC');
        doc.rect(doc.page.margins.left, y, 4, h).fill('#9A4EC9');
        doc.fillColor('#2A1F4A').text(txt, doc.page.margins.left + 14, y + 7, { width: boxW - 22 });
        doc.y = y + h + 8;
      } else if (blk.type === 'code') {
        doc.font(fonts.mono).fontSize(9.2).fillColor('#3D2466').text(txt, { lineGap: 2 });
        doc.moveDown(0.35);
      } else {
        doc.font(fonts.regular).fontSize(10.2).fillColor('#1F1933').text(txt, { lineGap: 3.2 });
        doc.moveDown(0.4);
      }
    }

    drawSafePdfFooters(doc, fonts, footerLabel);
    doc.end();
  });
}

export async function convertDocxToPdf(buffer, originalName) {
  const htmlRes = await mammoth.convertToHtml(
    { buffer },
    {
      convertImage: mammoth.images.imgElement((image) =>
        image.read('base64').then((b64) => ({ src: `data:${image.contentType};base64,${b64}` }))
      ),
    }
  );
  let blocks = extractMammothBlocks(htmlRes?.value || '');
  if (!blocks.length) {
    const raw = await mammoth.extractRawText({ buffer });
    blocks = String(raw?.value || '')
      .split(/\n{2,}/)
      .map((t) => ({ type: 'p', text: t.trim() }))
      .filter((b) => b.text);
  }
  if (!blocks.length) {
    const err = new Error('This Word file appears to be empty.');
    err.statusCode = 422;
    throw err;
  }
  const base = safeBaseName(originalName, 'converted-word');
  const pdfBuf = await buildRichPdfBuffer({ title: base.replace(/_/g, ' '), blocks });
  return { buffer: pdfBuf, filename: `${base}.pdf` };
}

export async function convertMarkdownToPdf(text, title = 'StudyBibble Notes') {
  const base = safeBaseName(title, 'studybibble-notes');
  const blocks = parseMarkdownToBlocks(text);
  const pdfBuf = await buildRichPdfBuffer({ title, blocks });
  return { buffer: pdfBuf, filename: `${base}.pdf` };
}

export async function convertImagesToPdf(files = [], fallbackName = 'studybibble-photo') {
  const validFiles = files.filter((f) => f && f.buffer);
  if (!validFiles.length) {
    const err = new Error('Please upload at least one PNG or JPEG photo.');
    err.statusCode = 400;
    throw err;
  }
  const base = safeBaseName(validFiles[0].originalname, fallbackName);
  const pdfBuf = await new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 36, bufferPages: true });
    const fonts = registerPdfFonts(doc);
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    validFiles.forEach((file, idx) => {
      if (idx > 0) doc.addPage();
      doc.image(file.buffer, 36, 36, {
        fit: [doc.page.width - 72, doc.page.height - 86],
        align: 'center',
        valign: 'center',
      });
    });

    drawSafePdfFooters(doc, fonts, 'Converted by StudyBibble');
    doc.end();
  });
  return { buffer: pdfBuf, filename: `${base}.pdf`, pageCount: validFiles.length };
}
