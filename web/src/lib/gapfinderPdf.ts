import { jsPDF } from 'jspdf';
import { RESOURCES } from '@mbq/shared';
import { bestAnswer, improveTips, type Card, type Level } from '@mbq/shared';

/* Builds the GapFinder results as a real, text-based PDF (selectable text, clickable links),
   laid out as a report rather than a picture of the diagram, so it prints well. */

type RGB = [number, number, number];
const INK: RGB = [29, 32, 39], MUTED: RGB = [93, 100, 112], PURPLE: RGB = [107, 76, 230], NIGHT: RGB = [27, 30, 38];
const FILL: Record<Level, RGB> = { strong: [95, 194, 181], partly: [236, 185, 79], missing: [239, 130, 100] };
const SOFT: Record<Level, RGB> = { strong: [234, 247, 245], partly: [253, 246, 228], missing: [253, 238, 233] };
const LABEL: Record<Level, string> = { strong: 'Strong', partly: 'Partly there', missing: 'Missing' };

const PAGE_W = 612, PAGE_H = 792, M = 50, W = PAGE_W - 2 * M, FOOT = 40;

/** The PDF's built-in font only covers basic Latin, so swap typographic characters for plain ones. */
function plain(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '') // é → e, ë → e
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-').replace(/·/g, '/').replace(/…/g, '...')
    .replace(/[^\x20-\x7e]/g, '');
}

/** Builds the report. Kept separate from the download so it can be tested. */
export function buildResultsPdf(cards: Card[], name = '', now = new Date()): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  let y = M;

  const font = (size: number, style: 'normal' | 'bold' = 'normal', color: RGB = INK) => {
    doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(...color);
  };
  const ensure = (h: number) => { if (y + h > PAGE_H - M - FOOT) { doc.addPage(); y = M; } };
  /** Wrapped paragraph at x, moving y down. */
  const para = (text: string, size: number, style: 'normal' | 'bold' = 'normal', color: RGB = INK, x = M, width = W - (x - M), gap = 4) => {
    font(size, style, color);
    const lines = doc.splitTextToSize(plain(text), width) as string[];
    const lh = size * 1.3;
    for (const line of lines) { ensure(lh); doc.text(line, x, y + size); y += lh; }
    y += gap;
  };
  const link = (text: string, url: string, x: number, size = 10) => {
    font(size, 'bold', PURPLE);
    const lines = doc.splitTextToSize(plain(text), W - (x - M)) as string[];
    for (const line of lines) {
      ensure(size * 1.3);
      doc.textWithLink(line, x, y + size, { url });
      y += size * 1.3;
    }
  };
  const heading = (text: string, color: RGB = INK) => { ensure(40); y += 8; para(text, 15, 'bold', color, M, W, 6); };

  const strong = cards.filter(c => c.level === 'strong');
  const partly = cards.filter(c => c.level === 'partly');
  const missing = cards.filter(c => c.level === 'missing');
  const date = now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  // ---------- Title ----------
  doc.setFillColor(...PURPLE); doc.rect(0, 0, PAGE_W, 92, 'F');
  const title = plain(name ? `${name}'s GapFinder results` : 'Your GapFinder results');
  font(24, 'bold', [255, 255, 255]); doc.text(doc.splitTextToSize(title, W)[0] as string, M, 48);
  font(11, 'normal', [235, 230, 255]); doc.text(plain(`8th grade / ${date}`), M, 70);
  y = 118;

  // ---------- Summary ----------
  doc.setFillColor(...NIGHT); doc.roundedRect(M, y, W, 84, 8, 8, 'F');
  font(10, 'normal', [201, 204, 214]); doc.text('You vs what colleges look for', M + 16, y + 22);
  font(20, 'bold', [255, 255, 255]); doc.text(`${strong.length} of ${cards.length} areas strong`, M + 16, y + 46);
  const barX = M + 16, barW = W - 32, barY = y + 56;
  let bx = barX;
  for (const [n, lvl] of [[strong.length, 'strong'], [partly.length, 'partly'], [missing.length, 'missing']] as [number, Level][]) {
    if (!n) continue;
    const w = (barW * n) / cards.length;
    doc.setFillColor(...FILL[lvl]); doc.rect(bx, barY, w, 6, 'F'); bx += w;
  }
  font(9, 'normal', [201, 204, 214]); doc.text(`${partly.length} partly there / ${missing.length} missing`, M + 16, y + 76);
  y += 102;

  // ---------- Missing / improve / strengths ----------
  heading("What you're missing", [194, 83, 58]);
  if (missing.length) missing.forEach(c => para(`-  ${c.area.title}`, 11, 'normal', INK, M + 6, W - 6, 1));
  else para('Nothing is missing. Nice work.', 11);

  heading('How to improve', PURPLE);
  const tips = improveTips(cards);
  if (tips.length) tips.forEach((t, i) => para(`${i + 1}.  ${t}`, 11, 'normal', INK, M + 6, W - 6, 3));
  else para('You are strong in every area. Keep it up.', 11);

  heading('Your strengths', [47, 143, 131]);
  if (strong.length) strong.forEach(c => para(`-  ${c.area.title}`, 11, 'normal', INK, M + 6, W - 6, 1));
  else para('Everyone starts somewhere. Try one step above this month.', 11);

  // ---------- Area by area ----------
  doc.addPage(); y = M;
  para('Area by area', 18, 'bold', INK, M, W, 2);
  para('How to make each area green, with resources from colleges, experts, and college students.', 10.5, 'normal', MUTED, M, W, 10);

  for (const card of cards) {
    const { area, level } = card;
    ensure(120);
    // Colored band with the status and the area title
    doc.setFillColor(...FILL[level]); doc.roundedRect(M, y, W, 40, 6, 6, 'F');
    font(9, 'bold', INK); doc.text(LABEL[level].toUpperCase(), M + 12, y + 15);
    font(14, 'bold', INK); doc.text(plain(area.title), M + 12, y + 32);
    y += 50;
    para(`What colleges look for: ${area.look}`, 10.5, 'bold', INK, M, W, 2);
    para(area.note, 9.5, 'normal', MUTED, M, W, 0);
    link(`Source: ${area.src[0]}`, area.src[1], M, 9.5);
    y += 6;

    for (const x of card.qs) {
      const done = x.score === 2, skipped = x.score === null;
      ensure(50);
      const top = y;
      para(x.q.q, 10.5, 'bold', INK, M + 14, W - 14, 1);
      para(`You: ${x.label}${done ? '  (already green)' : ''}`, 10, 'normal', INK, M + 14, W - 14, 1);
      if (skipped) para('Not counted in your score.', 10, 'normal', MUTED, M + 14, W - 14, 1);
      if (!done && !skipped) {
        para(`Green answer: ${bestAnswer(x.q)}`, 10, 'normal', INK, M + 14, W - 14, 1);
        para(`What to do: ${x.q.tip}`, 10, 'bold', PURPLE, M + 14, W - 14, 1);
      }
      // Marker down the left edge of the question (green done, grey not counted, coral to do)
      const mark: RGB = done ? FILL.strong : skipped ? [184, 188, 198] : FILL.missing;
      if (y > top) { doc.setFillColor(...mark); doc.rect(M, top + 2, 4, Math.max(8, y - top - 4), 'F'); }
      y += 6;
    }

    const res = RESOURCES[area.id] || [];
    if (res.length) {
      ensure(40);
      para('Resources', 11, 'bold', INK, M, W, 2);
      for (const r of res) {
        ensure(36);
        link(r.name, r.url, M + 14, 10);
        para(`${r.by}. ${r.why}`, 9.5, 'normal', MUTED, M + 14, W - 14, 4);
      }
    }
    doc.setFillColor(...SOFT[level]); doc.rect(M, y + 4, W, 2, 'F');
    y += 22;
  }

  // ---------- Footer on every page ----------
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    font(8.5, 'normal', MUTED);
    doc.text('GapFinder. Notes quote college and Washington state pages. Rules change every year, so check the links and talk with your counselor.',
      M, PAGE_H - 30, { maxWidth: W - 60 });
    doc.text(`Page ${i} of ${pages}`, PAGE_W - M, PAGE_H - 30, { align: 'right' });
  }

  return doc;
}

export async function downloadResultsPdf(cards: Card[], name = ''): Promise<void> {
  const now = new Date();
  const who = plain(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  buildResultsPdf(cards, name, now).save(`gapfinder-results-${who ? who + '-' : ''}${now.toISOString().slice(0, 10)}.pdf`);
}
